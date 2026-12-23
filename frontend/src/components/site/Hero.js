import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useScroll, useSpring, useTransform } from "framer-motion";
import { ArrowDownRight, Sparkles } from "lucide-react";
import { MaskLine } from "./Reveal";
import { EASE, PROFILE, scrollToId } from "@/lib/site";

const WORDS = ["think", "talk", "reason", "create"];

const RotatingWord = () => {
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((v) => (v + 1) % WORDS.length), 2200); return () => clearInterval(t); }, []);
  return (
    <span data-testid="hero-rotating-word" className="relative inline-block h-[1.625em] w-[4.1em] overflow-hidden align-bottom font-semibold text-lime">
      <AnimatePresence initial={false}>
        <motion.span key={WORDS[i]} className="absolute left-0 top-0 leading-[1.625]" initial={{ y: "100%", opacity: 0 }} animate={{ y: 0, opacity: 1 }}
          exit={{ y: "-100%", opacity: 0 }} transition={{ duration: 0.6, ease: EASE }}>{WORDS[i]}</motion.span>
      </AnimatePresence>
    </span>
  );
};

const Magnetic = ({ children }) => {
  const x = useSpring(0, { stiffness: 200, damping: 15 });
  const y = useSpring(0, { stiffness: 200, damping: 15 });
  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left - r.width / 2) * 0.3);
    y.set((e.clientY - r.top - r.height / 2) * 0.3);
  };
  return <motion.div style={{ x, y }} onMouseMove={move} onMouseLeave={() => { x.set(0); y.set(0); }}>{children}</motion.div>;
};

export const Hero = () => {
  const ref = useRef(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [12, -12]), { stiffness: 80, damping: 18 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-14, 14]), { stiffness: 80, damping: 18 });
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const orbY = useTransform(scrollYProgress, [0, 1], ["0%", "35%"]);
  const orbScale = useTransform(scrollYProgress, [0, 1], [1, 1.25]);
  const textY = useTransform(scrollYProgress, [0, 1], ["0%", "-30%"]);
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };

  return (
    <section ref={ref} id="top" data-testid="hero-section" onMouseMove={onMove}
      className="relative min-h-[100svh] overflow-hidden grid-bg" style={{ perspective: 1200 }}>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_70%_40%,rgba(212,255,58,0.10),transparent_70%)]" />
      <motion.div style={{ y: orbY, scale: orbScale, rotateX: rx, rotateY: ry }}
        className="absolute right-[-20%] top-[14%] w-[110vw] max-w-[760px] sm:right-[-6%] sm:w-[62vw] lg:top-[8%]">
        <motion.div animate={{ y: [0, -22, 0] }} transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }} className="relative">
        <div className="orbit absolute inset-[6%] rounded-full border border-dashed border-white/15"><span className="absolute left-1/2 top-0 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-lime shadow-[0_0_20px_#d4ff3a]" /></div>
        <div className="orbit-rev absolute inset-[-2%] rounded-full border border-white/[0.07]"><span className="absolute bottom-[14%] left-[7%] h-2 w-2 rounded-full bg-[#5ce1ff] shadow-[0_0_16px_#5ce1ff]" /></div>
        <motion.img src="/img/orb.jpg" alt="Glowing neural sphere"
          initial={{ opacity: 0, scale: 0.8, filter: "blur(20px)" }}
          animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
          transition={{ duration: 2, ease: EASE, delay: 0.3 }}
          className="relative w-full mix-blend-screen [mask-image:radial-gradient(circle,black_55%,transparent_72%)]" />
        </motion.div>
      </motion.div>

      <motion.div style={{ y: textY, opacity: fade }}
        className="relative z-10 mx-auto flex min-h-[100svh] max-w-7xl flex-col justify-end px-5 pb-16 pt-32 sm:px-8 lg:pb-24">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2, duration: 1 }}
          data-testid="hero-availability-badge"
          className="mb-8 inline-flex w-fit items-center gap-3 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 font-mono text-xs uppercase tracking-[0.2em] text-zinc-300 backdrop-blur-md">
          <span className="pulse-dot h-2 w-2 rounded-full bg-lime" /> Open to new conversations
        </motion.div>
        <h1 data-testid="hero-title" className="font-display text-[17vw] font-bold leading-[0.86] tracking-[-0.05em] sm:text-[13vw] lg:text-[11.5rem]">
          <MaskLine delay={0.35}>Hi, I'm</MaskLine>
          <MaskLine delay={0.5}><span className="text-lime">{PROFILE.name}</span><span className="text-ice">.</span></MaskLine>
        </h1>
        <div className="mt-10 flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1, duration: 1, ease: EASE }}
            className="max-w-md text-base leading-relaxed text-zinc-300 sm:text-lg">
            {PROFILE.role} teaching machines to <RotatingWord /> alongside people.
            Scroll in — or ask my AI twin anything.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.3, duration: 1, ease: EASE }}
            className="flex flex-wrap gap-3">
            <Magnetic><button data-testid="hero-cta-chat" onClick={() => scrollToId("echo")}
              className="glitch group flex items-center gap-2 rounded-full bg-lime px-6 py-3.5 font-semibold text-black transition-transform duration-300 hover:scale-[1.04]">
              <Sparkles className="h-4 w-4" /> Chat with AI Shoyeb
            </button></Magnetic>
            <Magnetic><button data-testid="hero-cta-contact" onClick={() => scrollToId("contact")}
              className="glitch group flex items-center gap-2 rounded-full border border-white/20 px-6 py-3.5 font-semibold transition-colors duration-300 hover:bg-white hover:text-black">
              Get in touch <ArrowDownRight className="h-4 w-4 transition-transform duration-300 group-hover:rotate-[-45deg]" />
            </button></Magnetic>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
};
