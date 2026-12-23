import { useEffect, useState } from "react";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { ChevronUp, Lightbulb } from "lucide-react";
import { Reveal, Eyebrow, Scramble } from "./Reveal";
import { API } from "@/lib/site";

const voterId = () => {
  let v = localStorage.getItem("voter_id");
  if (!v) { v = crypto.randomUUID(); localStorage.setItem("voter_id", v); }
  return v;
};
const input = "w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 outline-none placeholder:text-zinc-500 focus:border-lime";

const IdeaCard = ({ idea, voted, onVote }) => (
  <motion.div layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} data-testid="idea-card"
    className="flex gap-4 rounded-2xl border border-white/10 bg-[#0c0d12] p-5">
    <button data-testid={`idea-vote-${idea.id}`} onClick={() => onVote(idea)} disabled={voted}
      className={`flex h-16 w-14 shrink-0 flex-col items-center justify-center rounded-xl border transition-colors duration-200 ${voted ? "border-lime bg-lime/10 text-lime" : "border-white/15 text-zinc-200 hover:border-lime hover:text-lime"}`}>
      <ChevronUp className="h-5 w-5" /><span className="font-mono text-sm">{idea.votes}</span>
    </button>
    <div className="min-w-0">
      <h4 className="font-display text-lg font-semibold leading-snug">{idea.title}</h4>
      {idea.details && <p className="mt-1 text-sm leading-relaxed text-zinc-300">{idea.details}</p>}
      <p className="mt-2 font-mono text-xs text-zinc-400">— {idea.name}</p>
    </div>
  </motion.div>
);

export const Ideas = () => {
  const [ideas, setIdeas] = useState([]);
  const [voted, setVoted] = useState(() => JSON.parse(localStorage.getItem("voted_ideas") || "[]"));
  const [form, setForm] = useState({ name: "", title: "", details: "" });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  // Idea Lab: loads ideas (most votes first) from GET /api/ideas
  useEffect(() => {
    axios.get(`${API}/ideas`).then((r) => setIdeas(Array.isArray(r.data) ? r.data : [])).catch(() => setIdeas([]));
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || form.title.trim().length < 3) return toast.error("Add your name and an idea");
    setBusy(true);
    try {
      const { data } = await axios.post(`${API}/ideas`, form);
      setIdeas((p) => [...p, data]);
      setForm({ name: "", title: "", details: "" });
      toast.success("Idea launched into the lab");
    } catch { toast.error("Couldn't send your idea. Try again."); } finally { setBusy(false); }
  };

  // Upvote: one vote per browser, enforced by the backend
  const vote = async (idea) => {
    try {
      const { data } = await axios.post(`${API}/ideas/${idea.id}/vote`, { voter: voterId() });
      setIdeas((p) => p.map((i) => (i.id === idea.id ? { ...i, votes: data?.votes ?? i.votes } : i)).sort((a, b) => b.votes - a.votes));
      const next = [...voted, idea.id];
      setVoted(next); localStorage.setItem("voted_ideas", JSON.stringify(next));
    } catch { toast.error("Vote didn't go through"); }
  };

  return (
    <section id="ideas" data-testid="ideas-section" className="mx-auto max-w-7xl px-5 py-32 sm:px-8 lg:py-40">
      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Eyebrow>(05) — Idea lab</Eyebrow>
          <Reveal><h2 className="mt-6 font-display text-5xl font-bold leading-[0.95] tracking-tight sm:text-6xl"><Scramble text="What AI should we " /><span className="text-ice"><Scramble text="create next?" delay={0.3} /></span></h2></Reveal>
          <p className="mt-6 max-w-md text-zinc-300">Pitch me an AI you wish existed. Vote up the ideas you love — the best ones might get built.</p>
          <form onSubmit={submit} className="mt-8 space-y-3">
            <input data-testid="idea-name-input" maxLength={40} value={form.name} onChange={set("name")} placeholder="Your name" className={input} />
            <input data-testid="idea-title-input" maxLength={80} value={form.title} onChange={set("title")} placeholder="Your AI idea in one line" className={input} />
            <textarea data-testid="idea-details-input" maxLength={600} rows={3} value={form.details} onChange={set("details")} placeholder="What would it do? Who is it for? (optional)" className={`${input} resize-none`} />
            <button data-testid="idea-submit-btn" disabled={busy}
              className="glitch flex w-full items-center justify-center gap-2 rounded-xl bg-lime py-3.5 font-semibold text-black transition-transform duration-200 hover:scale-[1.02] disabled:opacity-50">
              <Lightbulb className="h-4 w-4" /> {busy ? "Sending…" : "Share my idea"}
            </button>
          </form>
        </div>
        <div data-testid="ideas-list" data-lenis-prevent className="max-h-[680px] space-y-3 overflow-y-auto pr-1 lg:col-span-7">
          {ideas.length === 0 && <p data-testid="ideas-empty" className="rounded-2xl border border-dashed border-white/15 p-8 text-zinc-400">No ideas yet — be the first to pitch the next big AI.</p>}
          <AnimatePresence>
            {ideas.map((i) => <IdeaCard key={i.id} idea={i} voted={voted.includes(i.id)} onVote={vote} />)}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
};
