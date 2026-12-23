import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { Reveal, Eyebrow, Scramble } from "./Reveal";
import { SKILLS } from "@/lib/site";

const Card = ({ s, i }) => {
  const x = useMotionValue(0.5);
  const y = useMotionValue(0.5);
  const rx = useSpring(useTransform(y, [0, 1], [6, -6]), { stiffness: 150, damping: 20 });
  const ry = useSpring(useTransform(x, [0, 1], [-6, 6]), { stiffness: 150, damping: 20 });
  const glow = useTransform([x, y], ([a, b]) => `radial-gradient(400px circle at ${a * 100}% ${b * 100}%, rgba(212,255,58,0.14), transparent 60%)`);
  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left) / r.width);
    y.set((e.clientY - r.top) / r.height);
  };
  const big = i === 0;
  return (
    <Reveal delay={i * 0.08} className={`${s.span} col-span-1`}>
      <motion.div data-testid={`bento-card-${s.id}`} onMouseMove={move} onMouseLeave={() => { x.set(0.5); y.set(0.5); }}
        style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }}
        className={`group relative flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-[#0c0d12] p-7 sm:p-9 ${big ? "min-h-[340px]" : "min-h-[260px]"}`}>
        {big && <img src="/img/nodes.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-30 transition-opacity duration-700 group-hover:opacity-50" />}
        <motion.div style={{ background: glow }} className="pointer-events-none absolute inset-0" />
        <div className="relative flex items-start justify-between">
          <span className="font-mono text-xs text-lime">{s.tag}</span>
          <ArrowUpRight className="h-5 w-5 text-zinc-400 transition-transform duration-300 group-hover:rotate-45 group-hover:text-lime" />
        </div>
        <div className="relative">
          <h3 className={`font-display font-semibold tracking-tight ${big ? "text-4xl sm:text-5xl" : "text-2xl sm:text-3xl"}`}>{s.title}</h3>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-zinc-300">{s.text}</p>
        </div>
      </motion.div>
    </Reveal>
  );
};

export const Bento = () => (
  <section data-testid="skills-bento-section" className="mx-auto max-w-7xl px-5 py-32 sm:px-8 lg:py-40">
    <div className="mb-16 flex flex-col justify-between gap-6 md:flex-row md:items-end">
      <div>
        <Eyebrow>(02) — What I work with</Eyebrow>
        <Reveal><h2 className="mt-6 font-display text-5xl font-bold leading-[0.95] tracking-tight sm:text-7xl"><Scramble text="The toolkit" /><span className="text-lime">.</span></h2></Reveal>
      </div>
      <p className="max-w-sm text-zinc-400">The areas I spend my days in — from the model all the way to the product.</p>
    </div>
    <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
      {SKILLS.map((s, i) => <Card key={s.id} s={s} i={i} />)}
    </div>
  </section>
);
