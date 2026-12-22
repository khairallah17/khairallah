import type { Project } from "@/types/content";

export const PROJECTS: Project[] = [
  {
    n: "01",
    name: "AI support ticket triage agent",
    italic: "a LangGraph pipeline with a human approval gate",
    blurb:
      "Classifies incoming tickets, retrieves grounded context with pgvector, drafts a reply, and routes it through deterministic business rules: a human signs off before anything is sent.",
    stack: ["LangGraph", "FastAPI", "Next.js 15", "pgvector", "SQLAlchemy"],
    year: "2026",
    role: "AI Engineer",
    href: "https://github.com/khairallah17/ai-agent-tickets-management",
    pipeline: ["Ticket", "Classify", "Retrieve", "Draft", "Route", "Human"],
  },
  {
    n: "02",
    name: "Lexicon",
    italic: "your second brain for everything you read",
    blurb:
      "Upload a PDF, ask anything in plain English, get a streaming answer with a page-level citation you can verify in one click. Three-tier RAG over FastAPI, Postgres, and ChromaDB.",
    stack: ["FastAPI", "Next.js", "ChromaDB", "PostgreSQL", "GPT-4o"],
    year: "2026",
    role: "Full-stack AI",
    href: "https://github.com/khairallah17/doc-intelligence",
    pipeline: ["PDF", "Parse", "Chunk", "Embed", "Retrieve", "Stream"],
  },
];
