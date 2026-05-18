import type { PostFull, PostSummary } from "@/types/content";

export const POSTS_DB: Record<string, PostFull> = {
  "writing-a-non-blocking-http-server": {
    date: "2026.03.18",
    tag: "Systems",
    read: "12 min",
    title: "Writing a non-blocking",
    titleItalic: "HTTP server",
    lede: "There is a particular kind of clarity that comes from re-implementing something most developers take for granted. For me, that thing was an HTTP/1.1 server in C++ — and the lessons stuck harder than any framework tutorial ever has.",
    body: [
      { type: "h2", text: "The shape of the problem" },
      { type: "p", text: "Before any code, the problem looks deceptively small. Take bytes off a socket; assemble them into requests; produce responses. The protocol RFC is fewer than a hundred pages. How hard could it be?" },
      { type: "p", text: "Hard enough. The first thing you discover is that **HTTP isn't a request-response protocol** — it's a stream protocol that we *interpret* as request-response. Bytes arrive when they arrive. They might be a quarter of a header. They might be three pipelined requests at once. The server's job is to be a patient state machine that never assumes." },
      { type: "h2", text: "Choosing an event loop" },
      { type: "p", text: "I went with `epoll` on Linux. Not because it's the fastest — though it is — but because it forces you to think clearly about *who owns what state*. Every connection is a struct. Every read is a partial event. There is no thread to hide your sins behind." },
      { type: "code", text: `int epfd = epoll_create1(0);
struct epoll_event ev;
ev.events = EPOLLIN | EPOLLET;
ev.data.fd = listen_fd;
epoll_ctl(epfd, EPOLL_CTL_ADD, listen_fd, &ev);` },
      { type: "p", text: "Edge-triggered mode is unforgiving. If you read once and stop, you'll miss the rest of the buffer and your client will hang. The mantra becomes: **always drain.**" },
      { type: "quote", text: "A non-blocking server is mostly the practice of refusing to wait." },
      { type: "h2", text: "What I'd do differently" },
      { type: "p", text: "I tried to be clever about chunked transfer encoding too early. The grown-up move is to ship a working server with `Content-Length` first, then add chunking once the rest of the surface is stable. Premature generalization is the enemy of finishing." },
      { type: "ul", items: [
        "Build the simplest version end-to-end before optimizing any part",
        "Write tests against `curl` and a real browser early — not just unit tests",
        "When in doubt, log every state transition; remove later"
      ]},
      { type: "h2", text: "What stays with me" },
      { type: "p", text: "After all of it, the part I think about most isn't the algorithm. It's that **a webserver is a deeply social piece of software** — it has to cooperate with browsers and proxies and CDNs that have their own opinions. Reading the protocol is one thing. Negotiating with reality is another." }
    ]
  },
  "containers-without-magic": {
    date: "2026.02.04", tag: "DevOps", read: "8 min",
    title: "Containers,", titleItalic: "without the magic",
    lede: "If you've only ever used `docker compose up`, the abstraction does its job too well. Building Inception — which forbids Compose — was the moment containers stopped being magic and started being mechanism.",
    body: [
      { type: "h2", text: "What `docker run` is actually doing" },
      { type: "p", text: "A container is not a tiny VM. It's a regular Linux process, wrapped in **namespaces** (which limit what it can see) and **cgroups** (which limit what it can use). When you understand that, the rest of the system stops feeling mysterious." },
      { type: "p", text: "Inception asked me to set up NGINX, WordPress, and MariaDB as three separate containers, on a custom network, with TLS, persistent volumes, and no shortcuts. Each Dockerfile had to be hand-written. No `mysql:8` from Docker Hub." },
      { type: "h2", text: "The volume problem" },
      { type: "p", text: "Volumes are the part that breaks people. The mental model that worked for me: **a volume is a directory on the host that gets mounted into the container's filesystem**. That's it. The container thinks it owns the path; the host knows better." },
      { type: "code", text: `volumes:
  - /home/user/data/wordpress:/var/www/html
  - /home/user/data/mariadb:/var/lib/mysql` },
      { type: "p", text: "If your container writes to a path that isn't a volume, that data dies with the container. This is by design and it is the entire point." },
      { type: "h2", text: "TLS in twelve lines" },
      { type: "p", text: "Configuring NGINX for TLS-only with a self-signed cert is genuinely about a dozen lines. The hard part isn't the config — it's making peace with the fact that you, alone, are now responsible for a private key." },
      { type: "quote", text: "Tools you can't take apart will eventually own you." }
    ]
  },
  "interface-as-an-instrument": {
    date: "2025.12.10", tag: "Design", read: "6 min",
    title: "The interface as", titleItalic: "an instrument",
    lede: "The best software interfaces feel less like applications and more like instruments — tools that disappear into your hands and reward practice.",
    body: [
      { type: "h2", text: "The hand and the tool" },
      { type: "p", text: "There is a quiet difference between *using* software and *playing* it. A drawing app you use. A keyboard shortcut you learn. The first is consumption; the second is rehearsal. Software that asks for rehearsal almost always rewards it." },
      { type: "p", text: "I notice this most with terminals, modal editors, and music software. The learning curve is steep on purpose, because the ceiling is high on purpose." },
      { type: "h2", text: "What this means for product design" },
      { type: "p", text: "Most product UI optimizes for the first five minutes. That's correct, often — onboarding matters, and not every tool is for power users. But the cost of always optimizing for the first five minutes is that you build software that *no one* gets fluent in, because there's no fluency to attain." },
      { type: "ul", items: [
        "Keyboard shortcuts that match no one's mental model",
        "Settings pages that hide all the interesting controls",
        "Menus that flatten the state space until everything looks equally important"
      ]},
      { type: "quote", text: "An instrument is a contract: I will be hard to learn, and I will reward you for it." },
      { type: "p", text: "I don't know how to build instruments yet, exactly. But I know what they feel like, and that's where I want my work to live." }
    ]
  },
  "small-tools-large-leverage": {
    date: "2025.10.22", tag: "Workflow", read: "5 min",
    title: "Small tools,", titleItalic: "large leverage",
    lede: "The highest-ROI work a developer can do has nothing to do with frameworks. It's sharpening the seam between your shell, your editor, and your brain.",
    body: [
      { type: "h2", text: "The compounding curve" },
      { type: "p", text: "A new framework saves you weeks once. A better shell alias saves you ten seconds, every day, for the rest of your career. Do that math out and the shell wins, badly." },
      { type: "p", text: "I keep a small `~/.scripts` directory. Most of the files in it are under twenty lines. None of them would survive a code review. Together, they probably save me an hour a week." },
      { type: "h2", text: "What I keep close" },
      { type: "ul", items: [
        "`fzf` for fuzzy-finding everything — files, branches, history",
        "`rg` (ripgrep) for searching code at the speed of thought",
        "A custom `gco` that lists branches with `fzf` and checks one out",
        "`zoxide` so I never type a deep `cd` path again"
      ]},
      { type: "quote", text: "The shell is a programming language with the lowest-friction REPL ever invented." },
      { type: "p", text: "If you only do one thing this week: pick the action you do most often and shave three keystrokes off it." }
    ]
  },
  "what-42-taught-me": {
    date: "2025.08.30", tag: "Essay", read: "10 min",
    title: "What 42 taught me about", titleItalic: "learning hard things",
    lede: "A school with no teachers, no lectures, and no tuition. Three years in, here's what I think it actually teaches.",
    body: [
      { type: "h2", text: "Peer learning, taken seriously" },
      { type: "p", text: "At 1337 / 42, every project is graded by other students. The first time someone defends my code is the last time I want to ship something I haven't read carefully. That single mechanism — peer evaluation — does more to enforce craftsmanship than any teacher ever did." },
      { type: "h2", text: "Discomfort as curriculum" },
      { type: "p", text: "The school doesn't tell you how to do anything. You're handed a PDF, a deadline, and a peer group. The first month is brutal. The second month, something clicks: you stop expecting to be taught, and you start expecting to *find out*." },
      { type: "quote", text: "The skill isn't knowing things. It's the disposition to find out." },
      { type: "h2", text: "What didn't transfer" },
      { type: "p", text: "Some things 42 doesn't teach. Communication with non-technical stakeholders. Designing for users you'll never meet. The slow patience of maintaining a codebase someone else wrote. Those came from internships and side projects and, frankly, getting things wrong." }
    ]
  },
  "ray-casting-in-c": {
    date: "2025.05.14", tag: "Graphics", read: "9 min",
    title: "Ray-casting,", titleItalic: "from a single pixel",
    lede: "Building cub3D — a Wolfenstein-style 3D engine in pure C — was the closest I've come to feeling like I understood graphics from the metal up.",
    body: [
      { type: "h2", text: "The trick is the trick" },
      { type: "p", text: "Ray-casting feels like 3D, but it's really 2D wearing a costume. For each column of pixels on screen, you cast a single ray on a 2D map; the distance to the wall determines how tall to draw the slice. That's the whole engine. The rest is bookkeeping." },
      { type: "code", text: `for (int x = 0; x < SCREEN_W; x++) {
  double cameraX = 2.0 * x / SCREEN_W - 1.0;
  Ray ray = cast(player, cameraX);
  draw_slice(x, ray);
}` },
      { type: "h2", text: "The DDA algorithm" },
      { type: "p", text: "Digital Differential Analysis sounds intimidating; it's a five-line loop that walks a grid one cell at a time, choosing the nearer of two grid lines at each step. When you draw it on paper, it becomes obvious. When you draw it on paper *first*, the code writes itself." },
      { type: "quote", text: "A whiteboard is the cheapest debugger you'll ever own." }
    ]
  }
};

// Index used by /blog and the home page teaser
export const POSTS: PostSummary[] = Object.entries(POSTS_DB).map(([slug, p]) => ({
  slug,
  date: p.date,
  title: p.title,
  titleItalic: p.titleItalic,
  excerpt: p.lede.length > 160 ? p.lede.slice(0, 158).replace(/\s+\S*$/, "") + "…" : p.lede,
  tag: p.tag,
  read: p.read,
}));
