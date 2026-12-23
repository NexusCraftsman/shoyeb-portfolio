import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { Eyebrow, Reveal, Scramble } from "./Reveal";
import { PROJECTS } from "@/lib/site";

const Block = ({ label, text }) => (
  <div>
    <p className="font-mono text-xs uppercase tracking-[0.25em] text-lime">{label}</p>
    <p className="mt-2 text-sm leading-relaxed text-zinc-200 sm:text-base">{text}</p>
  </div>
);

// One project: the card grows to full screen as you scroll, then the case study fades in
const Project = ({ p }) => {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const w = useTransform(scrollYProgress, [0, 0.55], ["62%", "100%"]);
  const h = useTransform(scrollYProgress, [0, 0.55], ["58%", "100%"]);
  const radius = useTransform(scrollYProgress, [0, 0.55], [32, 0]);
  const imgScale = useTransform(scrollYProgress, [0, 1], [1.35, 1]);
  const titleOp = useTransform(scrollYProgress, [0.25, 0.5], [1, 0]);
  const caseOp = useTransform(scrollYProgress, [0.55, 0.75], [0, 1]);
  const caseY = useTransform(scrollYProgress, [0.55, 0.8], [60, 0]);

  return (
    <div ref={ref} data-testid={`project-${p.id}`} className="relative h-[220vh]">
      <div className="sticky top-0 flex h-[100svh] items-center justify-center overflow-hidden">
        <motion.div style={{ width: w, height: h, borderRadius: radius }} className="relative min-w-[88%] overflow-hidden sm:min-w-0">
          <motion.img style={{ scale: imgScale }} src={p.img} alt={p.name} className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/55 to-[#050507]/10" />
          <motion.div style={{ opacity: titleOp }} className="absolute inset-x-0 bottom-0 p-6 sm:p-10">
            <p className="font-mono text-xs text-lime">{p.no} — {p.year}</p>
            <h3 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-5xl">{p.name}</h3>
          </motion.div>
          <motion.div style={{ opacity: caseOp, y: caseY }} data-testid={`project-case-${p.id}`}
            className="absolute inset-0 flex flex-col justify-end gap-8 p-6 pb-14 sm:p-12 lg:p-20">
            <div>
              <div className="flex flex-wrap gap-2">
                {p.tags.map((t) => <span key={t} className="rounded-full border border-white/20 bg-black/40 px-3 py-1 font-mono text-xs text-zinc-200 backdrop-blur-md">{t}</span>)}
              </div>
              <h3 className="mt-5 max-w-4xl font-display text-4xl font-bold leading-[0.95] tracking-tight sm:text-6xl lg:text-7xl">{p.name}</h3>
            </div>
            <div className="grid max-w-5xl gap-6 rounded-3xl border border-white/10 bg-black/50 p-6 backdrop-blur-xl sm:grid-cols-3 sm:p-8">
              <Block label="Problem" text={p.problem} />
              <Block label="Approach" text={p.approach} />
              <Block label="Result" text={p.result} />
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
};

export const Projects = () => (
  <section id="work" data-testid="projects-section" className="relative">
    <div className="mx-auto max-w-7xl px-5 pt-32 sm:px-8 lg:pt-40">
      <Eyebrow>(03) — Selected work</Eyebrow>
      <Reveal><h2 className="mt-6 font-display text-5xl font-bold leading-[0.95] tracking-tight sm:text-7xl"><Scramble text="Things I've built" /><span className="text-lime">.</span></h2></Reveal>
      <p className="mt-6 max-w-md text-zinc-300">Keep scrolling — each project opens into its full story.</p>
    </div>
    {PROJECTS.map((p) => <Project key={p.id} p={p} />)}
  </section>
);
