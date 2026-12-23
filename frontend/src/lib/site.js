export const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
export const EASE = [0.16, 1, 0.3, 1];

export const scrollToId = (id) => {
  const el = document.getElementById(id);
  if (!el) return;
  if (window.__lenis) window.__lenis.scrollTo(el, { offset: -40 });
  else el.scrollIntoView({ behavior: "smooth" });
};

// Edit these to make the page yours
export const PROFILE = {
  name: "Shoyeb",
  role: "AI Engineer",
  email: "shoyeb@example.com",
  location: "[Your city]",
  socials: [
    { id: "github", label: "GitHub", href: "#" },
    { id: "linkedin", label: "LinkedIn", href: "#" },
    { id: "x", label: "X / Twitter", href: "#" },
  ],
};

export const MARQUEE = [
  "Large language models", "Autonomous agents", "Retrieval systems", "Machine learning",
  "Neural networks", "Prompt engineering", "Model evaluation", "Intelligent products",
];

// Placeholder projects — replace with your real work
export const PROJECTS = [
  { id: "agent", no: "01", name: "[Project name] — AI Assistant", year: "[Year]", img: "/img/agent.jpg",
    tags: ["LLMs", "Agents", "Voice"],
    problem: "[What problem did this solve, and for whom?]",
    approach: "[How you built it — models, tools, architecture.]",
    result: "[What happened after launch — impact, users, learnings.]" },
  { id: "rag", no: "02", name: "[Project name] — Knowledge Engine", year: "[Year]", img: "/img/rag.jpg",
    tags: ["RAG", "Search", "Embeddings"],
    problem: "[What problem did this solve, and for whom?]",
    approach: "[How you built it — models, tools, architecture.]",
    result: "[What happened after launch — impact, users, learnings.]" },
  { id: "vision", no: "03", name: "[Project name] — Vision System", year: "[Year]", img: "/img/vision.jpg",
    tags: ["Computer vision", "ML"],
    problem: "[What problem did this solve, and for whom?]",
    approach: "[How you built it — models, tools, architecture.]",
    result: "[What happened after launch — impact, users, learnings.]" },
];

export const SKILLS = [
  { id: "llm", title: "LLMs & Agents", text: "Designing assistants and agents that reason, use tools and get real work done.", span: "md:col-span-7", tag: "01" },
  { id: "rag", title: "Retrieval & Knowledge", text: "Grounding models in your own data so answers stay accurate.", span: "md:col-span-5", tag: "02" },
  { id: "ml", title: "Machine Learning", text: "From datasets to trained models to evaluations that actually mean something.", span: "md:col-span-4", tag: "03" },
  { id: "ship", title: "Shipping to Production", text: "APIs, pipelines and interfaces that put AI in front of real people.", span: "md:col-span-4", tag: "04" },
  { id: "python", title: "Python & Modern Stack", text: "Python first, plus the tooling that turns prototypes into products.", span: "md:col-span-4", tag: "05" },
];
