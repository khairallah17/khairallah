"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { WButton, WidgetFrame, useShouldAnimate } from "./kit";

// ---- shared stepper ---------------------------------------------------------

/**
 * Steps through `count` stages on a timer while the figure is on screen.
 * Clicking a stage (or pausing) hands control to the reader.
 */
function useStepper(count: number, ref: React.RefObject<Element | null>, ms = 1700, loop = true) {
  const { animate } = useShouldAnimate(ref);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    if (!playing || !animate) return;
    const id = window.setTimeout(() => {
      setStep((s) => {
        if (s + 1 < count) return s + 1;
        if (!loop) setPlaying(false);
        return loop ? 0 : s;
      });
    }, step === count - 1 ? ms * 1.8 : ms);
    return () => window.clearTimeout(id);
  }, [playing, animate, step, count, ms, loop]);
  return {
    step,
    playing: playing && animate,
    go: (i: number) => { setPlaying(false); setStep(i); },
    toggle: () => setPlaying((p) => !p),
    restart: () => { setStep(0); setPlaying(true); },
  };
}

function Node({ active, done, children, onClick, className }: { active?: boolean; done?: boolean; children: ReactNode; onClick?: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "relative rounded-[3px] border px-3 py-2 text-left font-mono text-[11px] leading-tight transition-[background-color,border-color,color,box-shadow] duration-300",
        active
          ? "border-accent bg-accent/10 text-ink shadow-[0_0_0_3px_color-mix(in_oklab,var(--color-accent)_14%,transparent)]"
          : done
            ? "border-ink/40 text-ink"
            : "border-rule text-muted hover:border-ink/40 hover:text-ink",
        className
      )}
    >
      {children}
    </button>
  );
}

function Arrow({ lit, vertical }: { lit?: boolean; vertical?: boolean }) {
  return (
    <span aria-hidden="true" className={cn("relative flex shrink-0 items-center justify-center", vertical ? "h-5 w-full" : "w-5 self-stretch")}>
      <span
        className={cn(
          "absolute transition-colors duration-300",
          vertical ? "top-0 left-1/2 h-full w-px" : "top-1/2 left-0 h-px w-full",
          lit ? "bg-accent" : "bg-rule"
        )}
      />
      <span
        className={cn(
          "absolute size-1.5 rotate-45 border-accent transition-opacity duration-300",
          vertical ? "bottom-px left-[calc(50%-2.5px)] border-r border-b" : "top-[calc(50%-3px)] right-px border-t border-r",
          lit ? "opacity-100" : "opacity-0"
        )}
      />
    </span>
  );
}

function PlayControls({ s }: { s: ReturnType<typeof useStepper> }) {
  return (
    <div className="flex flex-wrap gap-2">
      <WButton onClick={s.toggle} active={s.playing}>{s.playing ? "Pause" : "Play"}</WButton>
      <WButton onClick={s.restart}>Restart</WButton>
    </div>
  );
}

function Detail({ children, k }: { children: ReactNode; k: string }) {
  return (
    <div key={k} className="widget-detail mt-4 min-h-[112px] rounded-[3px] border border-rule-soft bg-bg-2/50 p-4 font-mono text-[11.5px] leading-relaxed text-ink-soft">
      {children}
    </div>
  );
}

// ---- 1. Support ticket agent ------------------------------------------------

type Ticket = {
  subject: string;
  category: "billing" | "technical" | "account" | "general";
  priority: "high" | "normal" | "low";
  sentiment: "positive" | "neutral" | "negative";
  confidence: number;
  passages: [string, number][];
  draft: string;
  reviewer: "approve" | "escalate";
};

const TICKETS: Ticket[] = [
  {
    subject: "Charged twice for my March invoice",
    category: "billing", priority: "normal", sentiment: "neutral", confidence: 0.91,
    passages: [["Refunds for duplicate charges", 0.89], ["Invoice cycles explained", 0.81], ["Payment methods", 0.74], ["Contacting billing", 0.7]],
    draft: "Sorry about the duplicate charge. Duplicate payments are refunded automatically within 5 business days [Refunds for duplicate charges]…",
    reviewer: "approve",
  },
  {
    subject: "API returns 502 on every request since this morning",
    category: "technical", priority: "high", sentiment: "negative", confidence: 0.62,
    passages: [["Status page and incidents", 0.78], ["Rate limits", 0.66], ["Retry with backoff", 0.64], ["Regional endpoints", 0.59]],
    draft: "Thanks for reporting this. The knowledge base does not describe this error for your region, so I can't confirm the cause…",
    reviewer: "escalate",
  },
  {
    subject: "How do I add a teammate to my workspace?",
    category: "account", priority: "low", sentiment: "positive", confidence: 0.74,
    passages: [["Inviting members", 0.92], ["Roles and permissions", 0.83], ["Seat limits by plan", 0.77], ["SSO setup", 0.61]],
    draft: "Happy to help! Open Settings → Members and choose Invite; teammates get an email link [Inviting members]…",
    reviewer: "approve",
  },
];

/** The post's routing rule, verbatim. */
function route(t: Ticket) {
  if (t.sentiment === "negative" || t.priority === "high") return "escalate";
  if (t.confidence >= 0.8 && ["billing", "account", "general"].includes(t.category)) return "auto_resolve";
  return "needs_review";
}

const TICKET_STEPS = ["POST /api/tickets", "background task", "classify", "retrieve", "draft_reply", "route", "DraftReply · pending", "Human review", "outcome"];

export function TicketFlow({ fallback }: { fallback?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const s = useStepper(TICKET_STEPS.length, ref, 1500);
  const [ti, setTi] = useState(0);
  const t = TICKETS[ti];
  const action = route(t);

  // Next sample ticket each time the run loops.
  const prev = useRef(s.step);
  useEffect(() => {
    if (prev.current === TICKET_STEPS.length - 1 && s.step === 0) setTi((i) => (i + 1) % TICKETS.length);
    prev.current = s.step;
  }, [s.step]);

  const detail: ReactNode[] = [
    <>Ticket received: <span className="text-ink">&ldquo;{t.subject}&rdquo;</span>. The endpoint returns <span className="text-pulse">202</span> immediately.</>,
    <>FastAPI schedules the agent run as a background task; the request does not wait for four LLM calls.</>,
    <>
      LLM with structured output →{" "}
      <span className="text-ink">{`{ category: "${t.category}", priority: "${t.priority}", sentiment: "${t.sentiment}" }`}</span>
    </>,
    <>
      pgvector top-4 by cosine similarity:
      <span className="mt-2 grid gap-1">
        {t.passages.map(([title, score]) => (
          <span key={title} className="grid grid-cols-[1fr_120px_36px] items-center gap-3">
            <span className="truncate text-ink">{title}</span>
            <span className="h-1 rounded-full bg-rule-soft"><span className="block h-full rounded-full bg-accent" style={{ width: `${score * 100}%` }} /></span>
            <span className="text-right tabular-nums">{score.toFixed(2)}</span>
          </span>
        ))}
      </span>
    </>,
    <>
      Grounded draft (temperature 0.3): <span className="text-ink">&ldquo;{t.draft}&rdquo;</span>
      <br />self-reported confidence <span className="text-accent">{t.confidence.toFixed(2)}</span>
    </>,
    <>
      No LLM call, just the rule:
      <span className="mt-2 block">
        <span className={cn(t.sentiment === "negative" || t.priority === "high" ? "text-accent" : "")}>
          sentiment == negative or priority == high → {String(t.sentiment === "negative" || t.priority === "high")}
        </span>
        <br />
        <span className={cn(action === "auto_resolve" ? "text-pulse" : "")}>
          confidence ≥ 0.80 and category ≠ technical → {String(t.confidence >= 0.8 && t.category !== "technical")}
        </span>
        <br />→ recommend <span className="text-ink">{action}</span>
      </span>
    </>,
    <>Draft stored with status <span className="text-ink">pending</span>, plus the full agent trace in <span className="text-ink">AgentRun.steps</span>.</>,
    <>The reviewer sees the draft, citations, confidence and the recommendation <span className="text-ink">{action}</span>, edits if needed, and decides.</>,
    t.reviewer === "approve" ? (
      <>Approved: draft → <span className="text-ink">sent</span>, ticket → <span className="text-pulse">resolved</span>.</>
    ) : (
      <>Escalated: draft → <span className="text-ink">rejected</span>, ticket → <span className="text-accent">escalated</span>.</>
    ),
  ];

  const n = (i: number, label: ReactNode, className?: string) => (
    <Node active={s.step === i} done={s.step > i} onClick={() => s.go(i)} className={className}>
      {label}
    </Node>
  );

  return (
    <WidgetFrame
      title="Ticket lifecycle · agent graph"
      tag="live"
      fallback={fallback}
      controls={
        <>
          <PlayControls s={s} />
          <div className="flex flex-wrap gap-2">
            {TICKETS.map((x, i) => (
              <WButton key={i} active={ti === i} onClick={() => { setTi(i); s.restart(); }}>
                {x.category}
              </WButton>
            ))}
          </div>
        </>
      }
      caption="Three sample tickets, routed with the post's own rule. Click any stage to inspect what it hands to the next one."
    >
      <div ref={ref} className="flex flex-col items-stretch gap-0">
        <div className="flex flex-wrap items-stretch gap-y-2">
          {n(0, "POST /api/tickets")}
          <Arrow lit={s.step > 0} />
          {n(1, "background task")}
        </div>
        <Arrow vertical lit={s.step > 1} />
        <div className="rounded-[3px] border border-dashed border-rule p-3">
          <div className="mb-2 font-mono text-[9px] tracking-[0.16em] text-muted uppercase">LangGraph agent · state passes left to right</div>
          <div className="flex flex-wrap items-stretch gap-y-2">
            {n(2, "classify")}
            <Arrow lit={s.step > 2} />
            {n(3, "retrieve")}
            <Arrow lit={s.step > 3} />
            {n(4, "draft_reply")}
            <Arrow lit={s.step > 4} />
            {n(5, <>route <span className="text-muted">· no LLM</span></>)}
          </div>
        </div>
        <Arrow vertical lit={s.step > 5} />
        <div className="flex flex-wrap items-stretch gap-y-2">
          {n(6, "DraftReply · pending")}
          <Arrow lit={s.step > 6} />
          {n(7, "Human review")}
          <Arrow lit={s.step > 7} />
          <div className="flex flex-col gap-1.5">
            <Node active={s.step === 8 && t.reviewer === "approve"} onClick={() => s.go(8)} className="py-1.5">approve → resolved</Node>
            <Node active={s.step === 8 && t.reviewer === "escalate"} onClick={() => s.go(8)} className="py-1.5">escalate → escalated</Node>
          </div>
        </div>
        <Detail k={`${ti}-${s.step}`}>
          <span className="mb-1.5 block text-[9px] tracking-[0.16em] text-muted uppercase">
            {String(s.step + 1).padStart(2, "0")} · {TICKET_STEPS[s.step]}
          </span>
          {detail[s.step]}
        </Detail>
      </div>
    </WidgetFrame>
  );
}

// ---- 2. RAG query flow ------------------------------------------------------

const QUESTION = "What learning rate did the authors use?";
const CHUNKS: [string, number, string][] = [
  ["p. 7", 0.86, "We train with Adam at a learning rate of 3e-4, decayed by cosine…"],
  ["p. 6", 0.79, "Hyperparameters were tuned on the validation split…"],
  ["p. 12", 0.71, "Table 4 lists optimiser settings for each ablation…"],
  ["p. 2", 0.52, "Prior work trains with SGD and momentum…"],
];
const ANSWER = "The authors train with Adam at a learning rate of 3e-4, decayed with a cosine schedule [Page 7].";
const RAG_STEPS = ["Question", "Embed", "Vector search", "Top-K chunks", "Prompt", "LLM", "Streamed answer"];

/** A fixed pseudo-embedding, drawn as bars. */
const VEC = Array.from({ length: 32 }, (_, i) => Math.sin(i * 2.17) * Math.cos(i * 0.61));

function Typewriter({ text, active }: { text: string; active: boolean }) {
  const [n, setN] = useState(active ? 0 : text.length);
  useEffect(() => {
    if (!active) { setN(text.length); return; }
    setN(0);
    const id = window.setInterval(() => setN((v) => (v >= text.length ? v : v + 2)), 28);
    return () => window.clearInterval(id);
  }, [active, text]);
  return (
    <>
      {text.slice(0, n)}
      {n < text.length && <span className="ml-px inline-block h-3 w-1.5 translate-y-0.5 animate-pulse bg-accent" />}
    </>
  );
}

export function RagFlow({ fallback }: { fallback?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const s = useStepper(RAG_STEPS.length, ref, 1600);
  const { animate } = useShouldAnimate(ref);

  const detail: ReactNode[] = [
    <>User asks: <span className="text-ink">&ldquo;{QUESTION}&rdquo;</span></>,
    <>
      text-embedding-3-small → 1,536 numbers (32 shown):
      <span className="mt-2 flex h-10 items-center gap-[3px]">
        {VEC.map((v, i) => (
          <span key={i} className="relative h-full w-1.5">
            <span
              className={cn("absolute left-0 w-full rounded-[1px] transition-all duration-500", v >= 0 ? "bottom-1/2 bg-accent" : "top-1/2 bg-ink/40")}
              style={{ height: `${Math.abs(v) * 50}%`, transitionDelay: `${i * 12}ms` }}
            />
          </span>
        ))}
      </span>
    </>,
    <>ChromaDB compares the query vector with every chunk vector in the document&apos;s collection by cosine distance and keeps the k = 4 nearest.</>,
    <span className="grid gap-1.5">
      {CHUNKS.map(([page, score, text]) => (
        <span key={page} className="grid grid-cols-[44px_1fr_36px] gap-3">
          <span className="text-accent">{page}</span>
          <span className="truncate">{text}</span>
          <span className="text-right tabular-nums text-ink">{score.toFixed(2)}</span>
        </span>
      ))}
    </span>,
    <>
      <span className="text-muted">[system]</span> Answer ONLY from the context. Cite as [Page X]. If the context is insufficient, say so.
      <br /><span className="text-muted">[context]</span> {CHUNKS.length} chunks with page numbers
      <br /><span className="text-muted">[user]</span> {QUESTION}
    </>,
    <>GPT-4o at temperature 0 generates token by token; each token is forwarded as an SSE event the moment it arrives.</>,
    <span className="text-ink">
      <Typewriter text={ANSWER} active={s.step === 6 && animate} />
    </span>,
  ];

  return (
    <WidgetFrame
      title="RAG query · question to cited answer"
      tag="live"
      fallback={fallback}
      controls={<PlayControls s={s} />}
      caption="One question through the online half of the pipeline. Page numbers ride along with every chunk as metadata, which is what makes the citation possible."
    >
      <div ref={ref}>
        <div className="flex flex-wrap items-stretch gap-y-2">
          {RAG_STEPS.map((label, i) => (
            <span key={label} className="flex items-stretch">
              {i > 0 && <Arrow lit={s.step >= i} />}
              <Node active={s.step === i} done={s.step > i} onClick={() => s.go(i)}>
                {label}
              </Node>
            </span>
          ))}
        </div>
        <Detail k={String(s.step)}>
          <span className="mb-1.5 block text-[9px] tracking-[0.16em] text-muted uppercase">
            {String(s.step + 1).padStart(2, "0")} · {RAG_STEPS[s.step]}
          </span>
          {detail[s.step]}
        </Detail>
      </div>
    </WidgetFrame>
  );
}

// ---- 3. Lexicon architecture --------------------------------------------------

type Flow = "upload" | "ask";
const FLOWS: Record<Flow, { path: string[]; notes: string[] }> = {
  upload: {
    path: ["documents", "ingest", "postgres", "chroma", "postgres"],
    notes: [
      "POST /documents validates the PDF, writes it to storage and returns immediately.",
      "Ingestion service (background task): PyMuPDF extracts text per page, then 800-character chunks with 100 overlap.",
      "Document row created in PostgreSQL with status processing, owned by the user.",
      "Chunks embedded in batches of 100 and upserted to ChromaDB with page metadata.",
      "Status flipped to ready (or failed, with the error) in PostgreSQL.",
    ],
  },
  ask: {
    path: ["chat", "postgres", "rag", "chroma", "rag", "chat", "postgres"],
    notes: [
      "POST /chat with a question for one document.",
      "Ownership check: the document must belong to the user, else 404.",
      "RAG chain embeds the question with the same model used at ingestion.",
      "ChromaDB returns the top-4 chunks by cosine distance, with page numbers.",
      "Prompt assembled from system rules, chunks and question; GPT-4o streams tokens.",
      "Tokens flow to the browser as SSE events, then a final sources event.",
      "The question, answer and sources are saved to the session history.",
    ],
  },
};

const ROUTERS: [string, string][] = [
  ["auth", "JWT register / login / refresh"],
  ["documents", "upload → background ingestion"],
  ["collections", "named document groups"],
  ["chat", "sessions + SSE streaming"],
  ["insights", "aggregate usage stats"],
];

export function LexiconArchitecture({ fallback }: { fallback?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [flow, setFlow] = useState<Flow>("upload");
  const f = FLOWS[flow];
  const s = useStepper(f.path.length, ref, 1700);
  const step = Math.min(s.step, f.path.length - 1);
  const activeId = f.path[step];
  const visited = new Set(f.path.slice(0, step));

  const box = (id: string, title: ReactNode, body: ReactNode, className?: string) => (
    <div
      className={cn(
        "rounded-[3px] border p-3 transition-[border-color,background-color,box-shadow] duration-300",
        activeId === id
          ? "border-accent bg-accent/10 shadow-[0_0_0_3px_color-mix(in_oklab,var(--color-accent)_14%,transparent)]"
          : visited.has(id)
            ? "border-ink/40"
            : "border-rule",
        className
      )}
    >
      <div className="font-mono text-[11px] text-ink">{title}</div>
      <div className="mt-1 font-mono text-[10.5px] leading-snug text-muted">{body}</div>
    </div>
  );

  return (
    <WidgetFrame
      title="Lexicon · system architecture"
      tag="live"
      fallback={fallback}
      controls={
        <>
          <div className="flex gap-2">
            <WButton active={flow === "upload"} onClick={() => { setFlow("upload"); s.restart(); }}>Upload a PDF</WButton>
            <WButton active={flow === "ask"} onClick={() => { setFlow("ask"); s.restart(); }}>Ask a question</WButton>
          </div>
          <PlayControls s={s} />
        </>
      }
      caption="One FastAPI process in front of two stores with completely different jobs. Switch between the two request paths to see which parts each one touches."
    >
      <div ref={ref}>
        <div className="rounded-[3px] border border-rule p-3">
          <div className="mb-2 font-mono text-[9px] tracking-[0.16em] text-muted uppercase">FastAPI · port 8000</div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
            {ROUTERS.map(([id, body]) => (
              <div key={id}>{box(id, `/${id}`, body, "h-full p-2")}</div>
            ))}
          </div>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {box("ingest", "Ingestion service", "PyMuPDF → chunk → embed → upsert")}
            {box("rag", "RAG chain service", "embed → retrieve → prompt → stream")}
          </div>
        </div>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {box("chroma", "ChromaDB · 8001", "embedding vectors + chunk text + page metadata")}
          {box("postgres", "PostgreSQL · 5433", "users · documents · collections · sessions · messages")}
        </div>
        <Detail k={`${flow}-${step}`}>
          <span className="mb-1.5 block text-[9px] tracking-[0.16em] text-muted uppercase">
            {flow} · {String(step + 1).padStart(2, "0")} / {String(f.path.length).padStart(2, "0")}
          </span>
          {f.notes[step]}
        </Detail>
      </div>
    </WidgetFrame>
  );
}

// ---- 4. Project layout (file tree) ------------------------------------------

type TreeNode = { name: string; comment?: string; children: TreeNode[] };

/** Parses `tree`-style output (├── └── │) into nodes; comments after # are kept. */
function parseTree(text: string): TreeNode {
  const lines = text.split("\n").filter((l) => l.trim());
  const root: TreeNode = { name: lines[0].trim(), children: [] };
  const stack: { depth: number; node: TreeNode }[] = [{ depth: -1, node: root }];
  for (const line of lines.slice(1)) {
    const m = line.match(/^([│\s]*)(?:├──|└──)\s+(.*)$/);
    if (!m) continue;
    const depth = Math.round(m[1].length / 4);
    const [name, ...comment] = m[2].split(/\s+#\s*/);
    const node: TreeNode = { name: name.trim(), comment: comment.join(" # ") || undefined, children: [] };
    while (stack[stack.length - 1].depth >= depth) stack.pop();
    stack[stack.length - 1].node.children.push(node);
    stack.push({ depth, node });
  }
  return root;
}

function TreeItem({ node, depth, open, toggle, path }: { node: TreeNode; depth: number; open: Set<string>; toggle: (p: string) => void; path: string }) {
  const isDir = node.children.length > 0 || node.name.endsWith("/");
  const expanded = open.has(path);
  return (
    <li>
      <button
        type="button"
        onClick={() => isDir && node.children.length && toggle(path)}
        className={cn(
          "group grid w-full grid-cols-[auto_1fr] items-baseline gap-x-4 rounded-[2px] py-[3px] pr-2 text-left transition-colors",
          isDir && node.children.length ? "cursor-pointer hover:bg-bg-2" : "cursor-default"
        )}
        style={{ paddingLeft: depth * 18 + 6 }}
        aria-expanded={isDir && node.children.length ? expanded : undefined}
      >
        <span className={cn("whitespace-nowrap", isDir ? "text-ink" : "text-ink-soft")}>
          <span className="inline-block w-4 text-muted">{isDir && node.children.length ? (expanded ? "▾" : "▸") : ""}</span>
          {node.name}
        </span>
        {node.comment && <span className="truncate text-muted group-hover:text-ink-soft">{node.comment}</span>}
      </button>
      {isDir && node.children.length > 0 && (
        <div className={cn("widget-tree-children", expanded && "is-open")}>
          <ul className="m-0 list-none overflow-hidden p-0">
            {node.children.map((c) => (
              <TreeItem key={c.name} node={c} depth={depth + 1} open={open} toggle={toggle} path={`${path}/${c.name}`} />
            ))}
          </ul>
        </div>
      )}
    </li>
  );
}

export function FileTree({ fallback = "" }: { fallback?: string }) {
  const root = useMemo(() => parseTree(fallback), [fallback]);
  const allDirs = useMemo(() => {
    const out: string[] = [];
    const walk = (n: TreeNode, p: string) => {
      if (n.children.length) out.push(p);
      n.children.forEach((c) => walk(c, `${p}/${c.name}`));
    };
    walk(root, root.name);
    return out;
  }, [root]);
  const [open, setOpen] = useState<Set<string>>(() => new Set([root.name, `${root.name}/app/`]));
  const toggle = (p: string) => setOpen((o) => { const n = new Set(o); if (n.has(p)) n.delete(p); else n.add(p); return n; });

  return (
    <WidgetFrame
      title="backend/ · project layout"
      fallback={fallback}
      controls={
        <div className="flex gap-2">
          <WButton onClick={() => setOpen(new Set(allDirs))}>Expand all</WButton>
          <WButton onClick={() => setOpen(new Set([root.name]))}>Collapse</WButton>
        </div>
      }
      caption="Click a folder to open or close it. Each comment says what that file is responsible for."
    >
      <ul className="m-0 list-none p-0 font-mono text-[12px]">
        <TreeItem node={root} depth={0} open={open} toggle={toggle} path={root.name} />
      </ul>
    </WidgetFrame>
  );
}

// ---- 5. Delete cascade --------------------------------------------------------

type Row = { id: string; table: "users" | "collections" | "documents" | "chat_sessions" | "messages"; parent?: string; collection?: string | null };

const SEED: Row[] = [
  { id: "u1", table: "users" },
  { id: "c1", table: "collections", parent: "u1" },
  { id: "c2", table: "collections", parent: "u1" },
  { id: "d1", table: "documents", parent: "u1", collection: "c1" },
  { id: "d2", table: "documents", parent: "u1", collection: "c1" },
  { id: "d3", table: "documents", parent: "u1", collection: null },
  { id: "s1", table: "chat_sessions", parent: "d1" },
  { id: "s2", table: "chat_sessions", parent: "d2" },
  { id: "s3", table: "chat_sessions", parent: "d3" },
  { id: "m1", table: "messages", parent: "s1" },
  { id: "m2", table: "messages", parent: "s1" },
  { id: "m3", table: "messages", parent: "s2" },
  { id: "m4", table: "messages", parent: "s3" },
  { id: "m5", table: "messages", parent: "s3" },
];

const TABLES: { key: Row["table"]; rule: string; depth: number }[] = [
  { key: "users", rule: "", depth: 0 },
  { key: "collections", rule: "CASCADE", depth: 1 },
  { key: "documents", rule: "CASCADE · collection_id SET NULL", depth: 1 },
  { key: "chat_sessions", rule: "CASCADE", depth: 2 },
  { key: "messages", rule: "CASCADE", depth: 3 },
];

/** Applies one DELETE with the schema's ON DELETE rules. Returns the rows deleted and nulled. */
function cascade(rows: Row[], id: string) {
  const deleted = new Set([id]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const r of rows) if (r.parent && deleted.has(r.parent) && !deleted.has(r.id)) { deleted.add(r.id); grew = true; }
  }
  const nulled = new Set(rows.filter((r) => r.table === "documents" && r.collection && deleted.has(r.collection) && !deleted.has(r.id)).map((r) => r.id));
  return { deleted, nulled };
}

export function DeleteCascade({ fallback }: { fallback?: string }) {
  const [rows, setRows] = useState(SEED);
  const [pending, setPending] = useState<{ deleted: Set<string>; nulled: Set<string>; target: string } | null>(null);

  const remove = (id: string) => {
    if (pending) return;
    const c = cascade(rows, id);
    setPending({ ...c, target: id });
    window.setTimeout(() => {
      setRows((rs) => rs.filter((r) => !c.deleted.has(r.id)).map((r) => (c.nulled.has(r.id) ? { ...r, collection: null } : r)));
      setPending(null);
    }, 1100);
  };

  const summary = pending
    ? `DELETE ${rows.find((r) => r.id === pending.target)?.table} ${pending.target}: ${pending.deleted.size} row${pending.deleted.size > 1 ? "s" : ""} deleted${pending.nulled.size ? `, ${pending.nulled.size} document${pending.nulled.size > 1 ? "s" : ""} set collection_id = NULL` : ""}`
    : "Click any row to delete it and watch the foreign keys respond.";

  return (
    <WidgetFrame
      title="Schema · ON DELETE behaviour"
      fallback={fallback}
      controls={
        <>
          <WButton onClick={() => { setPending(null); setRows(SEED); }}>Reset data</WButton>
          <span className="font-mono text-[11px] text-muted">{summary}</span>
        </>
      }
      caption="Deleting a collection only detaches its documents (SET NULL). Deleting a document or a user cascades all the way down to the messages."
    >
      <div className="grid gap-2 font-mono text-[11px]">
        {TABLES.map((t) => {
          const list = rows.filter((r) => r.table === t.key);
          return (
            <div key={t.key} className="grid grid-cols-[minmax(0,150px)_1fr] items-start gap-3" style={{ paddingLeft: t.depth * 14 }}>
              <div className="pt-1.5">
                <span className="text-ink">{t.depth > 0 && <span className="text-muted">└ </span>}{t.key}</span>
                {t.rule && <span className="block text-[9.5px] text-muted">{t.rule}</span>}
              </div>
              <div className="flex min-h-8 flex-wrap gap-1.5">
                {list.length === 0 && <span className="pt-1.5 text-muted">∅ empty</span>}
                {list.map((r) => {
                  const dying = pending?.deleted.has(r.id);
                  const nulling = pending?.nulled.has(r.id);
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => remove(r.id)}
                      className={cn(
                        "rounded-[3px] border px-2 py-1 text-left transition-all duration-500",
                        dying ? "scale-90 border-accent bg-accent/20 text-accent line-through opacity-40" : nulling ? "border-pulse bg-pulse/15" : "border-rule hover:border-ink"
                      )}
                    >
                      {r.id}
                      {r.parent && <span className="text-muted"> → {r.parent}</span>}
                      {r.table === "documents" && (
                        <span className={cn("block text-[9.5px]", nulling || r.collection === null ? "text-pulse" : "text-muted")}>
                          collection: {nulling ? "NULL" : r.collection ?? "NULL"}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </WidgetFrame>
  );
}
