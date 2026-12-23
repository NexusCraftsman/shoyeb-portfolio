import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";
import { PROFILE } from "@/lib/site";

export const Footer = () => {
  const [time, setTime] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(t); }, []);
  const top = () => (window.__lenis ? window.__lenis.scrollTo(0) : window.scrollTo({ top: 0, behavior: "smooth" }));

  return (
    <footer data-testid="footer-section" className="relative overflow-hidden border-t border-white/10 px-5 pt-16 sm:px-8">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 font-mono text-xs uppercase tracking-[0.2em] text-zinc-400">
        <span data-testid="footer-status-pill" className="flex items-center gap-2"><span className="pulse-dot h-2 w-2 rounded-full bg-lime" /> All systems online</span>
        <span data-testid="footer-clock">{time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })} local</span>
        <button data-testid="footer-back-to-top" onClick={top} className="flex items-center gap-2 transition-colors duration-200 hover:text-lime">
          Back to top <ArrowUp className="h-4 w-4" />
        </button>
      </div>
      <p className="mt-10 select-none text-center font-display text-[24vw] font-bold leading-[0.75] tracking-[-0.06em] text-white/[0.06]">
        {PROFILE.name.toUpperCase()}
      </p>
      <p className="pb-6 text-center font-mono text-xs text-zinc-400">© {time.getFullYear()} {PROFILE.name}. Built with curiosity.</p>
    </footer>
  );
};
