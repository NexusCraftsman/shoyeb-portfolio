import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

const SCENES = [
  { id: 1, kicker: "Think", title: "Models that understand.", text: "Language, context, intent — the foundation every intelligent product stands on." },
  { id: 2, kicker: "Connect", title: "Systems that reason.", text: "Agents, memory and tools wired together so AI can take real action." },
  { id: 3, kicker: "Ship", title: "Products that feel alive.", text: "Fast, reliable experiences that put intelligence in people's hands." },
];

const Scene = ({ s, i, progress }) => {
  const a = 0.18 + i * 0.27;
  const opacity = useTransform(progress, [a - 0.1, a, a + 0.17, a + 0.27], [0, 1, 1, i === 2 ? 1 : 0]);
  const y = useTransform(progress, [a - 0.1, a, a + 0.27], [60, 0, -60]);
  return (
    <motion.div style={{ opacity, y }} data-testid={`storytelling-scene-${s.id}`}
      className="absolute inset-x-0 bottom-0 px-5 pb-14 sm:px-10 sm:pb-16">
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-lime">0{s.id} / {s.kicker}</p>
      <h3 className="mt-4 font-display text-4xl font-bold leading-[0.95] tracking-tight sm:text-6xl lg:text-7xl">{s.title}</h3>
      <p className="mt-4 max-w-md text-sm text-zinc-300 sm:text-base">{s.text}</p>
    </motion.div>
  );
};

export const Story = () => {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const scale = useTransform(scrollYProgress, [0, 0.2], [0.62, 1]);
  const radius = useTransform(scrollYProgress, [0, 0.2], [48, 0]);
  const imgScale = useTransform(scrollYProgress, [0, 1], [1.3, 1]);
  const headOpacity = useTransform(scrollYProgress, [0, 0.12], [1, 0]);
  const bar = useTransform(scrollYProgress, [0.1, 1], ["0%", "100%"]);

  return (
    <section ref={ref} id="craft" data-testid="storytelling-section" className="relative h-[340vh]">
      <div className="sticky top-0 flex h-[100svh] items-center justify-center overflow-hidden">
        <motion.h2 style={{ opacity: headOpacity }}
          className="pointer-events-none absolute top-[8%] z-10 px-5 text-center font-display text-4xl font-bold tracking-tight sm:text-6xl">
          How I build <span className="text-lime">intelligence</span>
        </motion.h2>
        <motion.div style={{ scale, borderRadius: radius }} className="relative h-full w-full overflow-hidden">
          <motion.img style={{ scale: imgScale }} src="/img/hall.jpg" alt="Glowing AI server hall" decoding="async" className="h-full w-full object-cover will-change-transform" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/50 to-transparent" />
          {SCENES.map((s, i) => <Scene key={s.id} s={s} i={i} progress={scrollYProgress} />)}
          <div data-testid="storytelling-progress-indicator" className="absolute right-5 top-1/2 h-40 w-[2px] -translate-y-1/2 bg-white/15 sm:right-10">
            <motion.div style={{ height: bar }} className="w-full bg-lime" />
          </div>
        </motion.div>
      </div>
    </section>
  );
};
