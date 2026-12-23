import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { Reveal, Eyebrow } from "./Reveal";
import { PROFILE } from "@/lib/site";

const WORDS = "I'm an AI engineer who turns raw models into things people can actually feel — tools that listen, reason and help. I care about the space where intelligence meets craft.".split(" ");

const Word = ({ word, progress, range }) => {
  const opacity = useTransform(progress, range, [0.18, 1]);
  return <motion.span style={{ opacity }} className="mr-[0.25em] inline-block">{word}</motion.span>;
};

export const About = () => {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.45"] });
  return (
    <section id="about" data-testid="about-section" className="relative mx-auto max-w-7xl px-5 py-32 sm:px-8 lg:py-48">
      <div className="grid gap-16 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <Eyebrow>(01) — About me</Eyebrow>
          <Reveal className="mt-10 space-y-4 font-mono text-sm text-zinc-400">
            <p data-testid="about-role">Role <span className="block text-base text-white">{PROFILE.role}</span></p>
            <p>Based in <span className="block text-base text-white">{PROFILE.location}</span></p>
            <p>Status <span className="flex items-center gap-2 text-base text-white"><span className="pulse-dot h-2 w-2 rounded-full bg-lime" /> Building</span></p>
          </Reveal>
        </div>
        <p ref={ref} data-testid="about-bio-text"
          className="font-display text-3xl font-medium leading-[1.15] tracking-tight sm:text-5xl lg:col-span-9 lg:text-6xl">
          {WORDS.map((w, i) => (
            <Word key={i} word={w} progress={scrollYProgress} range={[i / WORDS.length, (i + 1) / WORDS.length]} />
          ))}
        </p>
      </div>
    </section>
  );
};
