import { useEffect, useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Send } from "lucide-react";
import { Reveal, Eyebrow, Scramble } from "./Reveal";
import { API } from "@/lib/site";

const when = (iso) => new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });

const Note = ({ e, i }) => (
  <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: Math.min(i, 10) * 0.04 }}
    whileHover={{ y: -6, rotate: i % 2 ? 1 : -1 }} data-testid="guestbook-entry"
    className="mb-4 break-inside-avoid rounded-2xl border border-white/10 bg-[#0c0d12] p-5">
    <p className="text-sm leading-relaxed text-zinc-100 sm:text-base">“{e.message}”</p>
    <div className="mt-4 flex items-center justify-between font-mono text-xs text-zinc-400">
      <span className="text-lime">— {e.name}</span><span>{when(e.created_at)}</span>
    </div>
  </motion.div>
);

export const Guestbook = () => {
  const [entries, setEntries] = useState([]);
  const [form, setForm] = useState({ name: "", message: "" });
  const [busy, setBusy] = useState(false);

  // Guestbook: loads public notes from GET /api/guestbook
  useEffect(() => {
    axios.get(`${API}/guestbook`).then((r) => setEntries(Array.isArray(r.data) ? r.data : [])).catch(() => setEntries([]));
  }, []);

  const submit = async (ev) => {
    ev.preventDefault();
    if (!form.name.trim() || !form.message.trim()) return toast.error("Add your name and a note");
    setBusy(true);
    try {
      const { data } = await axios.post(`${API}/guestbook`, form);
      setEntries((p) => [data, ...p]);
      setForm({ name: "", message: "" });
      toast.success("Your note is on the wall");
    } catch { toast.error("Couldn't post your note. Try again."); } finally { setBusy(false); }
  };

  return (
    <section id="wall" data-testid="guestbook-section" className="mx-auto max-w-7xl px-5 py-32 sm:px-8 lg:py-40">
      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Eyebrow>(06) — The wall</Eyebrow>
          <Reveal><h2 className="mt-6 font-display text-5xl font-bold leading-[0.95] tracking-tight sm:text-6xl"><Scramble text="Leave your mark" /><span className="text-lime">.</span></h2></Reveal>
          <p className="mt-6 text-zinc-300">Say hi, drop an idea, share a thought. Every note is public.</p>
          <form onSubmit={submit} className="mt-8 space-y-3">
            <input data-testid="guestbook-name-input" maxLength={40} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Your name" className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 outline-none placeholder:text-zinc-500 focus:border-lime" />
            <textarea data-testid="guestbook-message-input" maxLength={280} rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Your note (280 characters)" className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 outline-none placeholder:text-zinc-500 focus:border-lime" />
            <button data-testid="guestbook-submit-btn" disabled={busy}
              className="glitch flex w-full items-center justify-center gap-2 rounded-xl bg-lime py-3.5 font-semibold text-black transition-transform duration-200 hover:scale-[1.02] disabled:opacity-50">
              <Send className="h-4 w-4" /> {busy ? "Posting…" : "Pin it to the wall"}
            </button>
          </form>
        </div>
        <div data-testid="guestbook-entries-list" data-lenis-prevent className="max-h-[640px] overflow-y-auto pr-1 columns-1 sm:columns-2 gap-4 lg:col-span-8">
          {entries.length === 0 && <p data-testid="guestbook-empty" className="rounded-2xl border border-dashed border-white/15 p-8 text-zinc-400">The wall is empty — be the first to write something.</p>}
          {entries.map((e, i) => <Note key={e.id} e={e} i={i} />)}
        </div>
      </div>
    </section>
  );
};
