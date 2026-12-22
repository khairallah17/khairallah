---
title: "Building an AI support agent with"
titleItalic: "LangGraph, pgvector RAG, and a human approval gate"
date: 2026-07-16
tag: AI
tags: [langgraph, fastapi, pgvector, rag, nextjs, postgresql, docker, python, langchain]
description: "A technical walkthrough of an AI support ticket triage system: how the LangGraph agent pipeline works, why RAG beats a direct LLM call, what deterministic routing actually looks like in code, and the subtle bugs that only show up when you run the whole thing end-to-end."
---

Most AI-powered support tools fail in one of two ways. Either they are too
timid: they classify a ticket and stop, leaving the actual work to the human. Or they
are too aggressive: they generate and send replies automatically, until the day a
confidently wrong answer goes out and a customer relationship breaks.

The system I built threads that needle. A LangGraph agent classifies every
ticket, retrieves the most relevant knowledge base passages via pgvector, drafts a
grounded reply, and recommends an action. Nothing is ever sent to a customer
without a human explicitly clicking approve. The agent is a force multiplier.
The human owns the final call.

Source: [github.com/khairallah17/ai-agent-tickets-management](https://github.com/khairallah17/ai-agent-tickets-management)

---

## System Overview

```widget ticket-flow
POST /api/tickets
        │
        ▼
  FastAPI background task
        │
        ▼
┌───────────────────────────────────────────┐
│           LangGraph Agent                 │
│                                           │
│  classify → retrieve → draft_reply → route│
└───────────────────────────────────────────┘
        │
        ▼
  DraftReply (status: pending)
        │
        ▼
  Human Review UI
     ┌──┴──┐
  approve  escalate
     │        │
 resolved  escalated
```

The stack is FastAPI on the backend, Next.js 15 on the frontend, and PostgreSQL
with the pgvector extension for both relational data and vector search. There is
no separate vector database: pgvector lets you store embeddings in the same
Postgres instance as the rest of your data and query them with SQL.

---

## 1. Why a Multi-Step Agent Instead of One LLM Call

The first instinct when building a support automation tool is to send the ticket
to an LLM with a long system prompt and ask it to classify, search, draft, and
decide, all in one shot. This works in demos. It falls apart in production
because you cannot control what the model does at each step or inspect where it
went wrong when it does.

The alternative is an **agent graph**: a defined sequence of steps where each
step has a single responsibility and the output of each step is explicit data that
the next step reads. The framework for this is LangGraph.

Think of LangGraph like a pipeline in code: instead of one function that does
everything, you define small nodes that each do one thing, connect them with
edges, and declare a shared state object that flows between them.

```python
class AgentState(TypedDict):
    ticket_id: int
    subject: str
    body: str
    category: str | None
    priority: str | None
    sentiment: str | None
    retrieved_chunks: list[dict]
    draft: str | None
    confidence: float | None
    recommended_action: str | None
    steps: list[dict]          # trace of each node's output
```

Every node reads from this state and returns only the keys it changed. LangGraph
merges the updates and passes the new state to the next node. By the time the
last node runs, `steps` contains the full trace of what happened: what the
classifier decided, which passages were retrieved, what confidence the draft node
reported. That trace is what the human reviewer sees in the UI.

The graph is four nodes wired in a line:

```python
builder.add_node("classify", classify_node)
builder.add_node("retrieve", retrieve_node)
builder.add_node("draft_reply", draft_node)
builder.add_node("route", route_node)

builder.add_edge(START, "classify")
builder.add_edge("classify", "retrieve")
builder.add_edge("retrieve", "draft_reply")
builder.add_edge("draft_reply", "route")
builder.add_edge("route", END)
```

One naming constraint worth knowing: **LangGraph prohibits node names that
match field names in `AgentState`.** The draft node was originally named `"draft"`,
which collided with the `draft: str | None` state field and raised a `ValueError`
at graph compile time. Renaming the node to `"draft_reply"` resolved it. It is a
one-word constraint that is easy to miss and produces a confusing error if you do
not know to look for it.

The graph is compiled once at startup and reused for every ticket. Compilation
is expensive; the compiled graph is stateless between runs and safe to share
across requests.

---

## 2. What Each Node Does

### classify

The classify node sends the ticket subject and body to the LLM and expects back
a structured object. Not free-form text, but a typed response that matches a
Pydantic schema:

```python
class ClassifyOutput(BaseModel):
    category: Literal["billing", "technical", "account", "general"]
    priority: Literal["high", "normal", "low"]
    sentiment: Literal["positive", "neutral", "negative"]
    confidence: float
```

`with_structured_output(ClassifyOutput)` tells LangChain to use OpenAI's
function-calling API under the hood. The model cannot return free text; it must
fill in a JSON object matching the schema, or the call fails. No string parsing,
no regex extraction. Either the classification comes back valid or the runner's
error handler catches the exception.

### retrieve

After classification, the retrieve node searches the knowledge base for the
passages most likely to answer the ticket. This is where RAG comes in (more on
the mechanics in the next section). The node returns the top four most-relevant
chunks, each with a similarity score and a source title. These travel into the
draft node as grounding context.

### draft_reply

The draft node gets the original ticket and the retrieved chunks and produces a
reply. The prompt is strict: answer using only the information in the context
below; if the context does not cover the question, say so. This constraint is
what prevents hallucination. A model that is told to use only the provided context
does not fill gaps with plausible-sounding fabrication; it says the information
is not available.

The node also produces a confidence score. Unlike the classify node (where
determinism is the goal), the draft node runs at `temperature=0.3`, slightly
above zero, because a reply that reads naturally matters here. A zero-temperature
draft sounds mechanical.

### route

The route node decides what to recommend: auto-resolve, send to review, or
escalate. Critically, **this node makes no LLM call**. The decision is a
deterministic rule set:

```python
if sentiment == "negative" or priority == "high":
    action = "escalate"
elif confidence >= 0.80 and category in {"billing", "account", "general"}:
    action = "auto_resolve"
else:
    action = "needs_review"
```

Why hard-code this instead of asking the LLM? Because routing is a business rule,
not a judgment call. It should be fast, auditable, and consistent. An LLM-based
router would produce different answers on identical inputs and would be impossible
to reason about when something goes wrong.

The `technical` category is excluded from auto-resolve regardless of confidence.
Billing and account questions have bounded answers: the knowledge base either
covers them or it does not. Technical issues may involve diagnosing live
infrastructure, and the knowledge base is rarely complete enough to trust an
automated reply there.

The 0.80 threshold is conservative by design. LLM self-reported confidence is
weakly calibrated. A model that says 0.85 confident may be right only 65% of
the time. Pairing the threshold with a category allowlist means both conditions
must hold before auto-resolve fires.

---

## 3. RAG: Why the Agent Searches Before It Drafts

A language model knows a lot, but it does not know your company's specific
policies, your product's exact behaviour, or anything that changed after its
training cutoff. Asking it to answer a support ticket from general knowledge
produces fluent replies that are wrong about the details that matter.

The solution is RAG: Retrieval-Augmented Generation. Instead of asking the model
to answer from memory, you first retrieve the most relevant passages from your own
knowledge base and hand them to the model as context. The model's job becomes
"summarise and phrase what is in these passages" rather than "recall from
training." That is a much easier task and produces much more accurate results.

The way retrieval works at a high level: every document in your knowledge base is
broken into chunks, each chunk is converted into an embedding (a list of ~1500
numbers that encodes its meaning), and those numbers are stored in a database. When
a ticket arrives, the ticket text is converted into an embedding the same way. The
database finds the stored chunks whose embeddings are mathematically closest to the
ticket's embedding. "Closest" here means semantically similar, not word-match
similar. "I can't log in" and "unable to access my account" retrieve the same
result because they mean the same thing, even though they share no keywords.

### How the Knowledge Base Is Built

Documents are stored in two tables. `knowledge_documents` holds the original
content and metadata. `document_chunks` holds the individual chunks, each with
its embedding stored as a `vector(1536)` column via the pgvector extension.

The chunking uses tiktoken (the same tokenizer the embedding model uses
internally) to split on token boundaries rather than characters:

```python
def chunk_text(text: str, chunk_size: int = 500, overlap: int = 50) -> list[str]:
    enc = tiktoken.get_encoding("cl100k_base")
    tokens = enc.encode(text)
    chunks = []
    start = 0
    while start < len(tokens):
        end = min(start + chunk_size, len(tokens))
        chunks.append(enc.decode(tokens[start:end]))
        if end == len(tokens):
            break
        start += chunk_size - overlap
    return chunks
```

Token-based chunking gives predictable embedding costs and ensures chunk
boundaries land in sensible places. The 50-token overlap means the last 50 tokens
of each chunk repeat at the start of the next, so a sentence that crosses a
boundary is fully preserved in at least one chunk.

After chunking, all chunks are embedded in a single batch API call and written to
the database together. One detail matters here: `await db.flush()` must be called
after inserting the document row, before inserting the chunks. `flush()` sends
the `INSERT` to the database and assigns the document's auto-generated `id`
without committing the transaction. The chunk rows need that `id` as a foreign
key. Without the flush, `doc.id` is `None` and every chunk insert fails.

### How Retrieval Works

The similarity search uses pgvector's cosine distance operator directly in a
SQLAlchemy query:

```python
distance = DocumentChunk.embedding.cosine_distance(query_vector)

result = await db.execute(
    select(DocumentChunk, KnowledgeDocument.title, distance.label("dist"))
    .join(KnowledgeDocument)
    .order_by(distance)
    .limit(4)
)
```

Cosine distance measures the angle between two vectors, not their length. This
matters because a short chunk and a long chunk about the same topic will have
embeddings of different magnitudes but similar directions. Angle-based comparison
identifies them as related; length-based comparison would push them apart. The
score returned to the UI is `1 - distance` (cosine similarity), so higher means
more relevant.

The HNSW index on the embedding column makes this query fast even with thousands
of chunks. HNSW (Hierarchical Navigable Small World) is a graph-based approximate
nearest-neighbour structure. The alternative, IVFFlat, requires specifying the
number of clusters at index creation time and cannot be built on an empty table.
HNSW builds incrementally and maintains quality as rows are added, which is the
right choice for a knowledge base that grows over time.

---

## 4. The Runner: Connecting the Agent to the Database

When a ticket is submitted, the HTTP endpoint should return immediately, not
after waiting 10–20 seconds for four LLM calls to complete. FastAPI's
`BackgroundTasks` makes this straightforward: register the agent runner as a
task, return the 201 response, and let the task fire after the response is sent.

The subtlety is that **the background task cannot reuse the request's database
session**. By the time the background task fires, the request is over and the
session is closed. The runner must open its own:

```python
async def run_agent_on_ticket_task(ticket_id: int, settings: Settings) -> None:
    async with AsyncSessionLocal() as db:
        await run_agent_on_ticket(ticket_id, db, settings)
```

Inside `run_agent_on_ticket`, the ticket status is set to `"processing"` before
the graph runs and reset to `"new"` if anything throws an exception:

```python
ticket.status = "processing"
await db.commit()

try:
    final_state = await graph.ainvoke(initial_state, config={
        "configurable": {"db": db, "settings": settings}
    })
except Exception:
    ticket.status = "new"   # put it back in the queue
    await db.commit()
    raise
```

The `config["configurable"]` dict is how the database session and settings reach
the nodes. LangGraph nodes are pure functions: they receive `(state, config)` and
return updated state. FastAPI dependency injection does not work inside a node.
Passing context through `configurable` is the idiomatic LangGraph pattern.

After the graph completes, the runner writes a `DraftReply` and an `AgentRun`
row, updates the ticket with the classification results, and commits everything in
one transaction. The `AgentRun.steps` column stores the full trace as JSON: every
node's output, available for the reviewer to inspect.

---

## 5. The Human Review Layer

The review queue is a Next.js page that loads the ticket list on mount and lazily
fetches the full ticket detail when the reviewer clicks a row. The list endpoint
returns lightweight items, just enough for the sidebar. The detail endpoint returns the
full ticket with draft, citations, confidence, and agent trace.

```
GET /api/tickets          → TicketListItem[]   (sidebar)
GET /api/tickets/{id}     → TicketDetailResponse  (detail pane, loaded on click)
```

This split keeps the initial page load fast regardless of how many tickets are in
the queue. The detail fetch fires only for the ticket the reviewer actually opens.

The detail view shows the drafted reply, the confidence score, the list of
knowledge base passages that were used (with titles and relevance scores), and the
agent decision path: a step-by-step trace of what each node produced. The
reviewer can edit the draft inline, then approve or escalate. Approve sets the
draft status to `"sent"` and the ticket to `"resolved"`. Escalate sets the draft
to `"rejected"` and the ticket to `"escalated"`.

---

## 6. Bugs That Only Appear When You Run the Whole Thing

### The Timezone Mismatch

The stats endpoint queries tickets created in the last seven days using a cutoff
datetime built with `datetime.now(timezone.utc)`. This is timezone-aware. The
`created_at` column in the database was defined as `TIMESTAMP WITHOUT TIME ZONE`,
which is naive. When asyncpg tried to compare a timezone-aware Python value against a
naive Postgres column, it raised a `DataError` at runtime.

The immediate fix was `.replace(tzinfo=None)` on the cutoff before passing it
to the query. The correct long-term fix is `DateTime(timezone=True)` on every
timestamp column from the start. Mixing aware and naive datetimes compiles and
type-checks cleanly; it only breaks at runtime when the query executes, which
makes it one of the harder classes of bug to catch in development.

### The Schema Contract Drift

The backend is Python; the frontend is TypeScript. They agree on a data contract,
but nothing enforces that agreement automatically. Three fields silently
disagreed during integration:

- The 7-day chart expected `label` for the day name. The backend was returning
  `day`. The chart rendered with correct bar heights but blank labels.
- The KPI badge expected a `tone` string (`"ok"`, `"warn"`, `"bad"`). The backend
  was returning a hex color string. The badge rendered but showed the wrong color.
- The status breakdown expected `pct` for the percentage. The backend was
  returning `percentage`. The bars all rendered at zero.

None of these raised a type error on either side. The only way to find them was
to run the full stack and look at what rendered. Systematic fix: open both files
side by side and audit every field name against its counterpart.

### The File Upload Header Trap

The knowledge base supports uploading files directly: PDFs, Word documents,
Markdown. The frontend builds a `FormData` object and sends it to the upload
endpoint. A common mistake here is to manually set
`Content-Type: multipart/form-data` in the fetch call. This breaks every upload.

When the browser sends a `FormData`, it automatically sets `Content-Type` to
`multipart/form-data` and appends a `boundary` string, a unique delimiter that
separates the fields within the body. The server uses this boundary to parse the
request. Manually setting the header overrides the boundary, giving the server a
header that looks correct but a body it cannot parse. The fix is to not set
`Content-Type` at all and let the browser do it.

---

## Conclusion

The biggest lesson from this build is about where to place the human in the loop.
The answer is not "at the beginning" (give them raw tickets) or "not at all"
(fully automate). It is "at the last step": after all the mechanical work is
done, with full visibility into how the AI arrived at the draft, so the decision
to approve takes seconds instead of minutes.

That design principle (AI does the work, human owns the decision) is what makes
this kind of system trustworthy enough to actually deploy. Not because the AI is
always right, but because being wrong has a catch.

Source: [github.com/khairallah17/ai-agent-tickets-management](https://github.com/khairallah17/ai-agent-tickets-management)
