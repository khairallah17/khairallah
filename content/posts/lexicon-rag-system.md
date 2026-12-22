---
title: "Building a production RAG system"
titleItalic: "from scratch"
date: 2026-06-21
tag: AI
tags: [fastapi, langchain, rag, chromadb, postgresql, docker, python]
description: "A deep technical walkthrough of the RAG backend behind Lexicon, covering the ingestion pipeline, vector retrieval, streaming inference, and every implementation decision that made the difference between a demo and a system that actually works."
---

Retrieval-Augmented Generation is one of those ideas that looks simple until
you build it. The concept fits in a sentence: embed your documents, store the
vectors, retrieve the most relevant chunks at query time, and pass them to a
language model. The reality involves a chain of interdependent decisions
(chunk size, embedding model, retrieval count, prompt design, streaming
architecture) where getting any one wrong degrades the quality of every
answer downstream.

This post is a full technical walkthrough of the RAG backend I built for
**Lexicon**, a document intelligence platform that lets users upload PDFs and
have cited, streaming conversations with their content. I will cover every
layer: how documents are parsed and chunked, how vectors are stored and
queried, how the prompt is constructed, and how the response streams back to
the client in real time.

---

## 1. What RAG Actually Does

A language model like GPT-4o has broad knowledge baked into its weights at
training time, but it knows nothing about your specific PDF. You could paste
the document directly into the prompt, but that breaks down quickly: a
200-page research paper is roughly 150,000 tokens, far beyond what fits in a
context window and expensive to send on every question.

RAG solves this with a two-phase approach:

**Offline (ingestion):** Break the document into small overlapping chunks.
Convert each chunk into a dense numeric vector (an *embedding*) using a
model that maps semantically similar text to nearby points in vector space.
Store those vectors in a database designed for fast nearest-neighbour search.

**Online (retrieval + generation):** When a question arrives, embed it with
the same model. Query the vector database for the chunks whose embeddings are
closest to the question embedding. Pass only those chunks (typically 3–5 out
of potentially thousands) to the language model as context.

```widget rag-flow
Question ──► Embed ──► Vector Search ──► Top-K Chunks
                                               │
                                               ▼
                              [System Prompt + Chunks + Question]
                                               │
                                               ▼
                                   LLM (GPT-4o) ──► Streamed Answer
```

The answer can cite specific pages because page number and chunk index travel
alongside each vector as metadata through the entire pipeline.

---

## 2. System Architecture

The backend is a FastAPI application backed by three separate stores:

```widget lexicon-architecture
┌─────────────────────────────────────────────────────────┐
│  FastAPI  (port 8000)                                   │
│                                                         │
│  /auth ──── JWT register / login / refresh              │
│  /documents ── upload → background ingestion            │
│  /collections ── named document groups                  │
│  /chat ──── session management + SSE streaming          │
│  /insights ── aggregate usage stats                     │
│                                                         │
│  ┌──────────────────────┐  ┌──────────────────────┐    │
│  │  Ingestion Service   │  │  RAG Chain Service   │    │
│  │  PyMuPDF → Chunk     │  │  Embed → Retrieve →  │    │
│  │  → Embed → Upsert    │  │  Prompt → Stream     │    │
│  └──────────┬───────────┘  └──────────┬───────────┘    │
└─────────────┼────────────────────────-┼────────────────┘
              │                         │
  ┌───────────▼──────────┐  ┌───────────▼─────────────────┐
  │  ChromaDB  (8001)    │  │  PostgreSQL  (5433)          │
  │  Embedding vectors   │  │  Users · Documents ·         │
  │  + chunk text        │  │  Collections · Sessions ·    │
  │  + page metadata     │  │  Messages                    │
  └──────────────────────┘  └─────────────────────────────┘
```

PostgreSQL handles relational data: users, ownership, session history. ChromaDB
handles the vector index and nearest-neighbour queries. The raw PDF files are
stored on local disk (swappable for S3 via a storage service abstraction).

The key insight is that these stores serve completely different access patterns
and neither can substitute for the other. PostgreSQL is excellent at joins and
foreign key constraints; it has no concept of semantic similarity. ChromaDB
can find the ten chunks most similar to a query vector in milliseconds; it
cannot enforce that a document belongs to a user.

### Project Layout

```widget file-tree
backend/
├── app/
│   ├── main.py           # FastAPI app, CORS, global exception handlers
│   ├── config.py         # Settings via pydantic-settings + @lru_cache
│   ├── dependencies.py   # Ownership-checked document fetch dependency
│   ├── routers/          # auth · documents · collections · chat · insights
│   ├── services/
│   │   ├── ingestion.py  # Background task: parse → chunk → embed → store
│   │   ├── rag_chain.py  # Async generator: retrieve → prompt → stream
│   │   └── storage.py    # StorageService ABC: LocalStorage / S3Storage
│   ├── db/
│   │   ├── database.py   # Async engine + session factory + get_db()
│   │   ├── models.py     # SQLAlchemy ORM models
│   │   └── chroma.py     # Lazy AsyncHttpClient singleton + delete helper
│   ├── schemas/          # Pydantic v2 request/response models
│   └── core/
│       ├── security.py   # bcrypt hash/verify, JWT mint/decode, get_current_user
│       └── exceptions.py # Typed HTTPException subclasses
├── alembic/              # Hand-authored async migrations
└── docker-compose.yml
```

---

## 3. Configuration and Settings

Every tuneable parameter is read from environment variables through a single
`Settings` class backed by Pydantic:

```python
from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    DATABASE_URL: str
    OPENAI_API_KEY: str
    SECRET_KEY: str                         # JWT signing key, min 32 chars
    CHROMA_HOST: str = "localhost"
    CHROMA_PORT: int = 8000
    CHUNK_SIZE: int = 800
    CHUNK_OVERLAP: int = 100
    EMBEDDING_MODEL: str = "text-embedding-3-small"
    LLM_MODEL: str = "gpt-4o"
    TOP_K_RESULTS: int = 4
    MAX_PDF_SIZE_MB: int = 20
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    model_config = SettingsConfigDict(env_file=".env")

@lru_cache
def get_settings() -> Settings:
    return Settings()
```

`@lru_cache` ensures the `.env` file is parsed exactly once per process. Every
router and service receives settings through `Depends(get_settings)` or a
direct `get_settings()` call, never through global imports. This makes the
values easy to override in tests.

---

## 4. The Database Layer

### Schema

Five tables with carefully designed cascade behaviour:

```widget delete-cascade
users
  ├── collections (CASCADE delete)
  └── documents (CASCADE delete)
        │  collection_id FK → collections (SET NULL on collection delete)
        └── chat_sessions (CASCADE delete)
              └── messages (CASCADE delete)
```

Deleting a user removes everything they own. Deleting a collection removes the
collection row and sets `collection_id = NULL` on its documents; the documents
themselves survive.

Every timestamp column uses `DateTime(timezone=True)` (TIMESTAMPTZ in Postgres)
and every Python callsite uses `datetime.now(timezone.utc)`:

```python
class Document(Base):
    __tablename__ = "documents"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    collection_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("collections.id", ondelete="SET NULL"), nullable=True, index=True
    )
    original_name: Mapped[str] = mapped_column(String, nullable=False)
    page_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    file_size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[DocStatus] = mapped_column(Enum(DocStatus), default=DocStatus.uploading)
    storage_path: Mapped[str] = mapped_column(String, nullable=False)
    chroma_collection_id: Mapped[str | None] = mapped_column(String, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    processed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
```

The `Message` model stores retrieved source passages as JSON alongside the
assistant reply:

```python
class Message(Base):
    __tablename__ = "messages"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    session_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("chat_sessions.id", ondelete="CASCADE"), index=True)
    role: Mapped[MessageRole] = mapped_column(Enum(MessageRole), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    sources: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
```

Storing sources as JSON on the message row is a deliberate denormalisation. A
separate `sources` table would require a join on every message fetch. Since
sources are always read with their message and never queried independently,
co-location is the right trade-off.

### Async Engine

```python
engine = create_async_engine(
    settings.DATABASE_URL,
    pool_pre_ping=True,      # reconnect after database restarts
    pool_size=10,
    max_overflow=20,
)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,  # critical — see §12
)

async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as session:
        yield session
```

### Migrations

Migrations are hand-authored Alembic scripts with an async engine configured
in `alembic/env.py`. Postgres DDL is transactional, so a failed migration rolls
back completely and leaves the schema unchanged, a property SQLite does not
share and a reason to test migrations against a real Postgres instance.

One trap to avoid: declaring `index=True` on a column inside `op.create_table()`
creates the index inline. Calling `op.create_index()` afterwards with the same
name raises `DuplicateTableError`. Use one approach, not both.

---

## 5. Authentication

The system uses two JWT tokens with different lifetimes:

- **Access token**: 30 minutes, sent as `Authorization: Bearer` on every
  request
- **Refresh token**: 7 days, used only to obtain a new access token

Both tokens carry a `"type"` claim so the server can reject a refresh token
presented to a protected route:

```python
def create_token(data: dict, expires_delta: timedelta, token_type: str) -> str:
    payload = {
        **data,
        "type": token_type,
        "exp": datetime.now(timezone.utc) + expires_delta,
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm="HS256")

def decode_token(token: str) -> dict:
    payload = jwt.decode(token, settings.SECRET_KEY, algorithms=["HS256"])
    if payload.get("type") != "access":
        raise InvalidTokenError()
    return payload
```

Passwords are hashed with `bcrypt` called directly, without the `passlib`
wrapper:

```python
import bcrypt

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode(), hashed.encode())
```

`passlib 1.7.4` is incompatible with `bcrypt 4.x`: it internally sends a
73-byte test password that `bcrypt 4.x` strictly rejects with a `ValueError`
at startup. Calling `bcrypt` directly sidesteps this entirely.

The `get_current_user` dependency handles the entire auth chain. Every protected
route simply declares it:

```python
async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    payload = decode_token(token)          # raises 401 on invalid/expired
    user = await db.get(User, payload["sub"])
    if not user or not user.is_active:
        raise InvalidTokenError()
    return user

@router.get("/me")
async def me(current_user: User = Depends(get_current_user)) -> UserResponse:
    return UserResponse.model_validate(current_user)
```

---

## 6. The Ingestion Pipeline

This is the most technically complex part of the system. When a PDF is uploaded,
the HTTP response returns immediately with `status: "processing"`. The heavy work
happens in a FastAPI background task so the upload endpoint stays responsive:

```python
@router.post("/upload", status_code=202)
async def upload_document(
    file: UploadFile,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UploadResponse:
    # Validate, save to disk, create DB record ...
    background_tasks.add_task(process_document, doc.id, db)
    return UploadResponse(id=doc.id, status="processing")
```

The pipeline runs through six steps.

### Step 1: Parse with PyMuPDF

```python
import fitz  # PyMuPDF

pdf = fitz.open(local_path)
raw_pages = []
for page_num, page in enumerate(pdf, start=1):
    text = page.get_text()
    if text.strip():
        raw_pages.append({"text": text, "page": page_num})
page_count = len(pdf)
```

PyMuPDF is chosen over `pdfplumber` and `pypdf` because it handles
multi-column layouts, embedded fonts, and compressed streams far more reliably.
The page number is captured here; it will travel through chunking, embedding,
and storage, ultimately appearing as the citation in the UI.

### Step 2: Chunk with RecursiveCharacterTextSplitter

A PDF page is rarely the right unit of retrieval. A dense 100-page annual report
might have a single page covering 15 distinct topics. Splitting by page forces
the model to ingest irrelevant content; smaller, semantically coherent chunks
keep retrieved passages focused.

```python
from langchain.text_splitter import RecursiveCharacterTextSplitter

splitter = RecursiveCharacterTextSplitter(
    chunk_size=800,
    chunk_overlap=100,
    separators=["\n\n", "\n", ". ", " ", ""],
)

chunks = []
metadatas = []

for page_data in raw_pages:
    page_chunks = splitter.split_text(page_data["text"])
    for idx, chunk in enumerate(page_chunks):
        chunks.append(chunk)
        metadatas.append({
            "doc_id": str(doc_id),
            "page_number": page_data["page"],
            "chunk_index": idx,
        })
```

`RecursiveCharacterTextSplitter` tries separators in order: paragraph breaks
first, then line breaks, then sentence endings, then word boundaries, then
characters. This hierarchy preserves as much semantic coherence as possible at
each split.

The 100-character overlap ensures that a sentence spanning a chunk boundary is
not lost: both adjacent chunks include it, so retrieval can find it regardless
of which chunk is returned.

**Why 800 characters?** I initially used 1500 and found retrieved passages were
too broad. The model received the right section but with enough surrounding
noise that citations were imprecise. At 800, each chunk typically corresponds
to 2–4 coherent paragraphs, which is the right density for a precise citation.
Smaller (400) made answers feel choppy because a single concept was split across
multiple chunks that were not always retrieved together.

### Step 3: Create the ChromaDB Collection

Each document gets its own ChromaDB collection. The name is derived
deterministically from the document UUID:

```python
collection_name = f"doc{str(doc_id).replace('-', '')}"

client = await get_chroma_client()
collection = await client.get_or_create_collection(
    name=collection_name,
    metadata={"hnsw:space": "cosine"},
)
```

`{"hnsw:space": "cosine"}` configures the HNSW index to use cosine similarity
rather than Euclidean distance. Cosine measures the *angle* between two vectors,
not their magnitude. This is the correct choice for text embeddings: a long
passage and a short passage expressing the same idea should be neighbours in
vector space, but their magnitudes (proportional to text length) differ, which
would push them apart under Euclidean distance.

Naming the collection after the document ID means the collection name can always
be reconstructed from the document record. No separate mapping table is needed.

### Step 4: Embed in Batches

Each chunk is converted into a 1536-dimensional vector using OpenAI's
`text-embedding-3-small`:

```python
from langchain_openai import OpenAIEmbeddings

embeddings_model = OpenAIEmbeddings(
    model=settings.EMBEDDING_MODEL,  # "text-embedding-3-small"
    api_key=settings.OPENAI_API_KEY,
)

BATCH_SIZE = 100

for batch_start in range(0, len(chunks), BATCH_SIZE):
    batch_chunks = chunks[batch_start : batch_start + BATCH_SIZE]
    batch_meta   = metadatas[batch_start : batch_start + BATCH_SIZE]

    vectors = await embeddings_model.aembed_documents(batch_chunks)

    await collection.add(
        embeddings=vectors,
        documents=batch_chunks,
        metadatas=batch_meta,
        ids=[f"{collection_name}_{batch_start + j}" for j in range(len(batch_chunks))],
    )
```

Batching at 100 chunks avoids hitting ChromaDB's per-request size limit. The
IDs are deterministic strings rather than UUIDs: given the collection name and
a batch/chunk offset, you can reconstruct any ID, which simplifies debugging and
idempotent re-ingestion.

**Why `text-embedding-3-small` over `text-embedding-ada-002`?** At the time of
writing, `3-small` outperforms `ada-002` on most retrieval benchmarks at
roughly the same cost per token. `text-embedding-3-large` produces higher-quality
embeddings but at 3x the cost and with a 3072-dimensional output that increases
ChromaDB storage and query latency. For a document Q&A workload, `3-small` sits
at the right point on the quality/cost curve.

### Step 5: Update Document Status

```python
document.status = DocStatus.ready
document.page_count = page_count
document.chroma_collection_id = collection_name
document.processed_at = datetime.now(timezone.utc)
await db.commit()
```

The status field is what the frontend polls on. It transitions through four
states: `uploading → processing → ready | failed`. Clients poll
`GET /documents/{id}` every 2 seconds until the status leaves `processing`.

### Step 6: Error Handling

If any step fails, the document transitions to `failed` and the partial
ChromaDB collection is deleted:

```python
except Exception as exc:
    logger.error("Ingestion failed for document %s: %s", doc_id, exc, exc_info=True)
    document.status = DocStatus.failed
    await db.commit()
    # Clean up any partial ChromaDB data
    if collection_name:
        await delete_collection(collection_name)
```

Leaving a partial collection in ChromaDB would cause stale vectors to pollute
future query results if the document were ever re-uploaded. Cleaning up on
failure keeps the vector store consistent with the database.

---

## 7. The RAG Chain: Retrieval and Generation

The entire RAG pipeline lives in a single async generator function that yields
Server-Sent Events as it executes:

```python
async def stream_rag_response(
    session_id: uuid.UUID,
    question: str,
    chroma_collection_id: str,
    db: AsyncSession,
) -> AsyncGenerator[str, None]:
    ...
```

### Step 1: Embed the Query

```python
embeddings_model = OpenAIEmbeddings(
    model=settings.EMBEDDING_MODEL,
    api_key=settings.OPENAI_API_KEY,
)
query_vector = await embeddings_model.aembed_query(question)
```

The query is embedded with the *same model* used during ingestion. This is
non-negotiable: if the query and the document chunks live in different embedding
spaces, nearest-neighbour search has no meaning.

### Step 2: Retrieve from ChromaDB

```python
client = await get_chroma_client()
collection = await client.get_collection(chroma_collection_id)

results = await collection.query(
    query_embeddings=[query_vector],
    n_results=settings.TOP_K_RESULTS,   # default: 4
    include=["documents", "metadatas", "distances"],
)

retrieved_docs  = results["documents"][0]
retrieved_metas = results["metadatas"][0]
retrieved_dists = results["distances"][0]
```

`TOP_K_RESULTS = 4` is a deliberate choice. Retrieving too few (1–2) risks
missing the answer if it spans multiple chunks. Retrieving too many (8–10)
floods the context window with loosely relevant material, diluting the signal
and increasing the chance of the model being distracted by tangential content.
Four sits at the inflection point on this tradeoff for typical document Q&A.

The distances are retrieved alongside the documents to enable a similarity
score threshold. If all retrieved chunks have low similarity (high distance)
to the query, it is a signal that the document may not contain an answer, and the
model should say so rather than hallucinate.

### Step 3: Build the Prompt

```python
context_blocks = []
for doc, meta in zip(retrieved_docs, retrieved_metas):
    page = meta.get("page_number", "?")
    context_blocks.append(f"[Page {page}]\n{doc}")

context = "\n\n---\n\n".join(context_blocks)

system_prompt = """You are a precise document analysis assistant.

Answer the user's question using ONLY the information in the context below.
For every factual claim you make, cite the source using [Page X] inline.
If the context does not contain enough information to answer, say so explicitly — do not guess.

Context:
{context}""".format(context=context)

messages = [
    SystemMessage(content=system_prompt),
    HumanMessage(content=question),
]
```

Three design choices in the prompt are worth explaining:

**"ONLY the information in the context"**: without this constraint the model
draws on its training knowledge to fill gaps, producing fluent answers that are
not grounded in the document. This is hallucination. Explicit constraint
eliminates it.

**Inline citation format `[Page X]`**: instructing the model to cite inline
after each claim (rather than in a references section at the end) means the
citation appears next to the assertion it supports, making it easy to verify.
The page number in the context block `[Page {page}]` is what the model reads
and reproduces.

**"Say so explicitly; do not guess"**: without this, the model produces
confident-sounding answers even when the context is insufficient. Explicit
instruction to acknowledge uncertainty produces calibrated outputs.

### Step 4: Stream the Response

```python
llm = ChatOpenAI(
    model=settings.LLM_MODEL,   # "gpt-4o"
    streaming=True,
    temperature=0,
    api_key=settings.OPENAI_API_KEY,
)

full_response = ""

async for chunk in llm.astream(messages):
    token = chunk.content
    if not token:
        continue
    full_response += token
    yield f"data: {json.dumps({'type': 'token', 'content': token})}\n\n"
```

`temperature=0` is intentional for document Q&A. We want the most probable
(most factually grounded) completion, not a creative one. Higher temperature
introduces variation that has no benefit when the task is factual retrieval.

`streaming=True` with `llm.astream()` yields chunks from the OpenAI API as they
arrive rather than waiting for the complete response. The first token typically
arrives within 300–500ms of the request, versus 5–15 seconds for a full response
on a long answer. The perceived latency difference for the user is significant.

### Step 5: Send Sources and Persist

After the full response is assembled, the retrieved sources are sent as a second
SSE event, then the complete exchange is written to the database:

```python
sources = [
    {
        "page": meta.get("page_number"),
        "chunk_text": doc,
        "score": round(1 - dist, 4),   # cosine distance → similarity score
    }
    for doc, meta, dist in zip(retrieved_docs, retrieved_metas, retrieved_dists)
]

yield f"data: {json.dumps({'type': 'sources', 'sources': sources})}\n\n"
yield "data: [DONE]\n\n"

# Persist both turns to the database
user_msg = Message(session_id=session_id, role=MessageRole.user, content=question)
asst_msg = Message(session_id=session_id, role=MessageRole.assistant,
                   content=full_response, sources=sources)
db.add_all([user_msg, asst_msg])
await db.commit()
```

The similarity score sent to the client is `1 - distance` because ChromaDB
returns cosine *distance* (lower = more similar), while the UI displays
cosine *similarity* (higher = more relevant). The conversion is a single
subtraction.

Sources are sent after the full response rather than before for one reason: the
retrieval results are known before generation begins, but sending them first
would require the client to buffer sources and match them to a response it has
not yet received. Sending after the response keeps the client-side state machine
simple: when the `sources` event arrives, the response text is complete.

### The SSE Wire Format

The endpoint returns a `StreamingResponse` with `media_type="text/event-stream"`:

```python
@router.post("/sessions/{session_id}/stream")
async def stream(
    session_id: uuid.UUID,
    body: ChatRequest,
    session: ChatSession = Depends(get_user_session),
    db: AsyncSession = Depends(get_db),
) -> StreamingResponse:
    return StreamingResponse(
        stream_rag_response(session_id, body.question, session.document.chroma_collection_id, db),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",   # disable Nginx buffering
        },
    )
```

The three frame types on the wire:

```
# One per token — arrives immediately as the LLM generates
data: {"type": "token", "content": "The annual revenue"}\n\n

# Sent once after the full response — contains all retrieved chunks
data: {"type": "sources", "sources": [{"page": 12, "chunk_text": "...", "score": 0.91}]}\n\n

# Stream terminator
data: [DONE]\n\n
```

`X-Accel-Buffering: no` disables Nginx's response buffering, which would
otherwise accumulate tokens and flush them in large batches, defeating the
purpose of streaming.

---

## 8. Ownership and Security

### IDOR Prevention

IDOR (Insecure Direct Object Reference) occurs when a user can access another
user's resources by guessing their ID. Even though document and session IDs are
UUIDs (hard to guess), that is not a security guarantee. Every endpoint that
accepts an ID from the client runs an explicit ownership check through a shared
dependency:

```python
async def get_user_document(
    doc_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Document:
    doc = await db.get(Document, doc_id)
    if doc is None:
        raise DocumentNotFoundError()     # 404
    if doc.user_id != current_user.id:
        raise DocumentOwnershipError()    # 403
    return doc
```

When the document does not exist, we return 404, not 403. Returning 403 for a
non-existent resource tells the attacker that the resource exists and they lack
access, which is itself an information leak. 404 reveals nothing.

Because this is a FastAPI dependency, any route that declares
`Depends(get_user_document)` gets the check automatically. There is no way to
accidentally add an endpoint that bypasses it.

### Exception Handling

The global exception handler logs full tracebacks internally but returns only
a generic message to the client:

```python
@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.error("Unhandled exception on %s %s", request.method, request.url, exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"},
    )
```

A raw Python exception message can reveal stack traces, file paths, and library
versions. Attackers use this information to identify known vulnerabilities in
specific library versions. The only safe policy is to log everything and
surface nothing.

---

## 9. Docker: Networking and Service Dependencies

The full stack runs under Docker Compose:

```yaml
services:
  api:
    build: .
    ports: ["8000:8000"]
    env_file: .env
    environment:
      # Override .env localhost values with Docker service names
      DATABASE_URL: postgresql+asyncpg://docai:docai@postgres:5432/docai
      CHROMA_HOST: chroma
      CHROMA_PORT: "8000"
    depends_on:
      postgres:
        condition: service_healthy
      chroma:
        condition: service_started

  postgres:
    image: postgres:16-alpine
    ports: ["5433:5432"]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U docai"]
      interval: 5s
      retries: 5

  chroma:
    image: chromadb/chroma:0.5.11
    ports: ["8001:8000"]
```

Two non-obvious details:

**Container networking vs. localhost.** Inside a Docker network, `localhost`
inside the API container refers to the API container itself, not to Postgres or
ChromaDB. Connection strings must use service names (`postgres`, `chroma`). The
`environment:` block in the API service overrides the `.env` file values at
runtime. `.env` keeps `localhost` URLs for running the API outside Docker
during development, and the `environment:` block replaces them inside Docker.
Both coexist without conflict.

**ChromaDB's internal port is 8000, not 8001.** The official ChromaDB image
exposes port 8000 inside the container. We map it to 8001 on the host
(`8001:8000`) to avoid collisions. `CHROMA_PORT` must match the *internal* port
(8000), not the host-mapped one. Mapping `8001:8001` instead leaves nothing
listening on 8001 inside the container and every connection silently fails.

The `service_healthy` condition on the Postgres dependency is important.
Without it, the API may start before Postgres is ready to accept connections
and crash on the first database query. The healthcheck polls `pg_isready` every
5 seconds; only after 5 consecutive successes does it report healthy.

---

## 10. Testing Strategy

The test suite uses an in-memory SQLite database via `aiosqlite`, so tests run
with zero external dependencies (no Postgres, no ChromaDB, no OpenAI):

```python
TEST_DB_URL = "sqlite+aiosqlite:///:memory:"
_test_engine = create_async_engine(TEST_DB_URL)

@pytest_asyncio.fixture(scope="session", autouse=True)
async def create_tables():
    async with _test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with _test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)

@pytest_asyncio.fixture
async def db():
    async with AsyncSession(_test_engine, expire_on_commit=False) as session:
        yield session
```

The `get_db` dependency is overridden in every test module:

```python
app.dependency_overrides[get_db] = lambda: test_session
```

ChromaDB and OpenAI calls are replaced with `AsyncMock`:

```python
@pytest.fixture(autouse=True)
def mock_chroma(mocker):
    mocker.patch("app.db.chroma.get_chroma_client", new_callable=AsyncMock)

@pytest.fixture(autouse=True)
def mock_openai(mocker):
    mocker.patch("app.services.ingestion.OpenAIEmbeddings")
    mocker.patch("app.services.rag_chain.ChatOpenAI")
```

This approach verifies that the routing, authentication, ownership checks,
and database interactions are all correct (the parts most likely to contain
bugs) without requiring any live infrastructure.

---

## 11. Key Lessons

**The embedding model determines retrieval quality more than any other variable.**
All tuning at the chunk or prompt level is bounded by the quality of the
embeddings. `text-embedding-3-small` produces embeddings where semantically
similar text genuinely clusters together in vector space; lower-quality models
do not, and no amount of retrieval tuning compensates.

**Chunk size is the most impactful RAG hyperparameter.** At 1500-character
chunks, retrieved passages are too broad: the model receives the right section
but diluted with surrounding noise, producing imprecise citations. At 400
characters, a single concept is often split across chunks that are not always
retrieved together. 800 characters with 100-character overlap is the sweet spot
for typical dense document Q&A.

**`expire_on_commit=False` is mandatory for async SQLAlchemy.** The default
behaviour of expiring ORM attributes after a `commit()` causes implicit lazy
loads on next attribute access. In async mode, lazy loading is not supported;
it raises `MissingGreenlet`. The fix is `expire_on_commit=False` at the session
factory level, not a workaround per query.

**Timezone-aware datetimes everywhere, without exception.** Mixing
`TIMESTAMP WITHOUT TIME ZONE` columns with timezone-aware Python `datetime`
objects raises a `DataError` on the first write. The correct configuration is
`DateTime(timezone=True)` on every SQLAlchemy column and
`datetime.now(timezone.utc)` in every Python callsite. Migrating an existing
schema requires `ALTER COLUMN ... TYPE TIMESTAMP WITH TIME ZONE USING ... AT TIME ZONE 'UTC'`.

**`passlib 1.7.4` and `bcrypt 4.x` are silently incompatible.** `passlib`
sends a 73-byte internal test password that `bcrypt 4.x` rejects with a
`ValueError` at startup. The fix is to remove `passlib` and call `bcrypt`
directly. This is the kind of dependency conflict that does not appear in
tests (which mock auth) and only surfaces in production.

**Cosine similarity, not Euclidean distance, for text embeddings.** Euclidean
distance penalises longer chunks because more words produce a larger vector
magnitude, increasing distance regardless of semantic content. Cosine
normalises by magnitude and measures only the angle between vectors,
corresponding directly to semantic relatedness. Always configure ChromaDB with
`{"hnsw:space": "cosine"}`.

**`X-Accel-Buffering: no` is required for SSE behind a reverse proxy.** Without
it, Nginx (and most other reverse proxies) buffers the response until a flush
threshold is reached, delivering tokens in large bursts rather than one at a
time. The header disables this buffering and restores the intended streaming
behaviour.

**Temperature 0 for factual retrieval.** Higher temperature introduces
variation that has no benefit when the task is to accurately report what is
in a document. `temperature=0` selects the most probable token at each step,
which, for a well-constrained factual prompt, is also the most accurate.

---

## Conclusion

RAG is not magic: it is a careful pipeline where every step has a measurable
impact on output quality. Parsing quality determines what text the embeddings
represent. Chunk size determines how focused each retrieval unit is. The
embedding model determines how well semantic similarity maps to vector proximity.
Retrieval count determines the signal-to-noise ratio of the context. Prompt
design determines whether the model respects the context or supplements it with
hallucination. Streaming architecture determines whether the system feels
responsive or slow.

Getting each of these right is the work. The good news is that each variable
can be tuned and measured independently, which makes the system predictable to
improve.

The full source code is available on GitHub.
