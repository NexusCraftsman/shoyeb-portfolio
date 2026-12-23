import { motion, useScroll, useSpring } from "framer-motion";
import { Logo } from "./Logo";
import { EASE, scrollToId } from "@/lib/site";

const LINKS = [["about", "About"], ["work", "Work"], ["echo", "Echo"], ["ideas", "Ideas"], ["wall", "Wall"], ["contact", "Contact"]];

export const Nav = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 25 });
  return (
  <>
  <motion.div data-testid="scroll-progress" style={{ scaleX }} className="fixed inset-x-0 top-0 z-[70] h-[2px] origin-left bg-gradient-to-r from-[#d4ff3a] to-[#5ce1ff]" />
  <motion.header
    initial={{ y: -80, opacity: 0 }}
    animate={{ y: 0, opacity: 1 }}
    transition={{ duration: 1, ease: EASE, delay: 0.8 }}
    className="fixed inset-x-0 top-4 z-50 px-4"
  >
    <nav className="mx-auto flex max-w-6xl items-center justify-between rounded-full border border-white/10 bg-[#050507]/75 py-2 pl-3 pr-2 backdrop-blur-xl">
      <button data-testid="nav-logo" onClick={() => window.scrollTo({ top: 0 })} className="flex items-center gap-3">
        <Logo className="h-9 w-9" />
        <span className="font-display text-lg font-semibold tracking-tight">shoyeb<span className="text-lime">.ai</span></span>
      </button>
      <div className="hidden items-center gap-1 md:flex">
        {LINKS.map(([id, label]) => (
          <button key={id} data-testid={`nav-link-${id}`} onClick={() => scrollToId(id)}
            className="glitch rounded-full px-4 py-2 text-sm text-zinc-300 transition-colors duration-200 hover:bg-white/5 hover:text-white">
            {label}
          </button>
        ))}
      </div>
      <button data-testid="nav-cta-echo" onClick={() => scrollToId("echo")}
        className="glitch rounded-full bg-lime px-5 py-2.5 text-sm font-semibold text-black transition-transform duration-300 hover:scale-[1.04]">
        Talk to my AI
      </button>
    </nav>
  </motion.header>
  </>
  );
};
