import { useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { ArrowUpRight, Copy } from "lucide-react";
import { Reveal, Eyebrow, Scramble } from "./Reveal";
import { API, PROFILE } from "@/lib/site";

const field = "w-full border-b border-white/15 bg-transparent py-4 text-lg outline-none placeholder:text-zinc-500 focus:border-lime transition-colors duration-200";

export const Contact = () => {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  // Contact form -> saved to MongoDB via POST /api/contact (read them at /inbox)
  const submit = async (ev) => {
    ev.preventDefault();
    setBusy(true);
    try {
      await axios.post(`${API}/contact`, form);
      setForm({ name: "", email: "", message: "" });
      toast.success("Message sent — I'll get back to you soon.");
    } catch { toast.error("Please check your details and try again."); } finally { setBusy(false); }
  };

  const copy = () => { navigator.clipboard?.writeText(PROFILE.email); toast.success("Email copied"); };

  return (
    <section id="contact" data-testid="contact-section" className="relative overflow-hidden border-t border-white/10">
      <div className="mx-auto grid max-w-7xl gap-16 px-5 py-32 sm:px-8 lg:grid-cols-12 lg:py-40">
        <div className="lg:col-span-6">
          <Eyebrow>(07) — Contact</Eyebrow>
          <Reveal><h2 className="mt-6 font-display text-6xl font-bold leading-[0.9] tracking-tight sm:text-8xl"><Scramble text="Let's build" /><br /><span className="text-lime"><Scramble text="something." delay={0.3} /></span></h2></Reveal>
          <button data-testid="contact-email-copy-btn" onClick={copy}
            className="group mt-12 flex items-center gap-3 font-display text-2xl text-zinc-200 transition-colors duration-200 hover:text-lime sm:text-3xl">
            {PROFILE.email} <Copy className="h-5 w-5 opacity-60 group-hover:opacity-100" />
          </button>
          <div className="mt-10 flex flex-wrap gap-3">
            {PROFILE.socials.map((s) => (
              <a key={s.id} data-testid={`social-link-${s.id}`} href={s.href} target="_blank" rel="noreferrer"
                className="glitch group flex items-center gap-2 rounded-full border border-white/15 px-5 py-2.5 text-sm transition-colors duration-200 hover:border-lime hover:text-lime">
                {s.label} <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:rotate-45" />
              </a>
            ))}
          </div>
        </div>
        <Reveal className="lg:col-span-6">
          <form onSubmit={submit} className="space-y-2">
            <input data-testid="contact-name-input" required maxLength={80} value={form.name} onChange={set("name")} placeholder="Your name" className={field} />
            <input data-testid="contact-email-input" required type="email" value={form.email} onChange={set("email")} placeholder="Your email" className={field} />
            <textarea data-testid="contact-message-input" required rows={5} maxLength={4000} value={form.message} onChange={set("message")} placeholder="Tell me about your idea…" className={`${field} resize-none`} />
            <button data-testid="contact-submit-btn" disabled={busy}
              className="glitch group mt-8 flex w-full items-center justify-between rounded-full bg-lime px-8 py-5 text-lg font-semibold text-black transition-transform duration-300 hover:scale-[1.02] disabled:opacity-50">
              {busy ? "Sending…" : "Send message"} <ArrowUpRight className="h-6 w-6 transition-transform duration-300 group-hover:rotate-45" />
            </button>
          </form>
        </Reveal>
      </div>
    </section>
  );
};
