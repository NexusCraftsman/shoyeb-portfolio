import { Asterisk } from "lucide-react";
import { MARQUEE } from "@/lib/site";

export const Marquee = () => {
  const items = [...MARQUEE, ...MARQUEE];
  return (
    <div data-testid="tech-marquee" className="relative overflow-hidden border-y border-white/10 py-8">
      <div className="marquee-track flex w-max items-center">
        {items.map((t, i) => (
          <span key={i} className="flex items-center gap-10 pr-10 font-display text-4xl font-light tracking-tight text-zinc-400 sm:text-6xl">
            <span className={i % 2 ? "stroke-text" : ""}>{t}</span>
            <Asterisk className="h-8 w-8 text-lime" />
          </span>
        ))}
      </div>
    </div>
  );
};
