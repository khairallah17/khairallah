import type { Project } from "@/types/content";

export const PROJECTS: Project[] = [
  {
    n: "01",
    name: "Agentic ML platform",
    italic: "orchestration for enterprise workflows",
    blurb:
      "Multi-agent system on FastAPI + LangGraph: routes industrial requests across specialized agents, with vector retrieval, tool use, and observable traces.",
    stack: ["FastAPI", "LangGraph", "pgvector", "Redis", "Docker"],
    year: "2026",
    role: "AI Architect",
    href: "https://github.com/khairallah17",
  },
  {
    n: "02",
    name: "ML model-serving stack",
    italic: "containerized inference at scale",
    blurb:
      "Production pipeline that packages PyTorch + scikit models behind a typed FastAPI gateway, with autoscaling workers and GPU-aware batching.",
    stack: ["PyTorch", "FastAPI", "Docker", "Triton", "K8s"],
    year: "2025",
    role: "ML Engineer",
    href: "https://github.com/khairallah17",
  },
  {
    n: "03",
    name: "Document intelligence",
    italic: "structured data from messy PDFs",
    blurb:
      "RAG pipeline with layout-aware OCR, hybrid retrieval (BM25 + dense), and an LLM extractor that emits validated JSON for downstream systems.",
    stack: ["Python", "LlamaIndex", "Postgres", "Tesseract", "OpenAI"],
    year: "2025",
    role: "Full-stack AI",
    href: "https://github.com/khairallah17",
  },
  {
    n: "04",
    name: "webserv",
    italic: "an HTTP/1.1 server in C++",
    blurb:
      "Non-blocking I/O server with config parsing, CGI, virtual hosts, and chunked transfer — the systems foundation behind everything I build today.",
    stack: ["C++", "epoll", "HTTP/1.1", "CGI"],
    year: "2024",
    role: "Systems",
    href: "https://github.com/khairallah17",
  },
  {
    n: "05",
    name: "Inception",
    italic: "container orchestration from scratch",
    blurb:
      "Hand-rolled Docker images for NGINX, WordPress, and MariaDB on a custom network — the kind of fluency I rely on when shipping ML infra.",
    stack: ["Docker", "NGINX", "MariaDB", "Bash", "TLS"],
    year: "2024",
    role: "DevOps",
    href: "https://github.com/khairallah17",
  },
];
