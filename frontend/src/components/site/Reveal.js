import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { EASE } from "@/lib/site";

const GLYPHS = "abcdefghijklmnopqrstuvwxyz0123456789#%*/";

// Section-title effect: letters decode from random glyphs when the title scrolls into view
export const Scramble = ({ text, delay = 0 }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.15 });
  const [out, setOut] = useState(text);
  useEffect(() => {
    if (!inView) return undefined;
    let frame = 0, id;
    const total = 26;
    const start = setTimeout(() => {
      id = setInterval(() => {
        frame += 1;
        const done = Math.floor((frame / total) * text.length);
        setOut(text.split("").map((c, i) => (i < done || c === " " ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join(""));
        if (frame >= total) { clearInterval(id); setOut(text); }
      }, 40);
    }, delay * 1000);
    return () => { clearTimeout(start); clearInterval(id); };
  }, [inView, text, delay]);
  return <span ref={ref} aria-label={text}><span aria-hidden="true">{out}</span></span>;
};

export const Reveal = ({ children, delay = 0, className = "" }) => (
  <motion.div
    className={className}
    initial={{ opacity: 0.15, y: 48, filter: "blur(6px)" }}
    whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
    viewport={{ once: true, amount: 0.15 }}
    transition={{ duration: 1, ease: EASE, delay }}
  >
    {children}
  </motion.div>
);

export const MaskLine = ({ children, delay = 0, className = "" }) => (
  <span className={`block overflow-hidden pb-[0.08em] ${className}`}>
    <motion.span
      className="block"
      initial={{ y: "110%", rotate: 4 }}
      animate={{ y: "0%", rotate: 0 }}
      transition={{ duration: 1.2, ease: EASE, delay }}
    >
      {children}
    </motion.span>
  </span>
);

export const Eyebrow = ({ children, className = "" }) => (
  <p className={`font-mono text-xs uppercase tracking-[0.3em] text-lime ${className}`}>{children}</p>
);
