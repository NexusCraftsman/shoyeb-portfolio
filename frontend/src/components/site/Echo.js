import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUp, Bot, Loader2, Mic, Square, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { VoiceRing, VoiceStrip } from "./Wave";
import { Reveal, Eyebrow, Scramble } from "./Reveal";
import { API } from "@/lib/site";

// Quick-question buttons shown next to the chat
const PRESETS = [
  ["who", "Who is Shoyeb?"],
  ["build", "What do you build?"],
  ["hire", "Can we work together?"],
];
const HELLO = { role: "assistant", content: "Hey — I'm Echo, Shoyeb's AI twin. Ask me anything about him or about AI." };

// AI CHAT (frontend): sends the visitor's message to POST /api/chat and reads the streamed reply word by word
const streamChat = async (body, onDelta) => {
  const res = await fetch(`${API}/chat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "", result = {};
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split("\n\n");
    buffer = events.pop();
    for (const e of events) {
      if (!e.startsWith("data: ")) continue;
      const m = JSON.parse(e.slice(6));
      if (m.delta) onDelta(m.delta);
      if (m.done) result = m;
      if (m.error) throw new Error(m.error);
    }
  }
  return result;
};

const BASE = process.env.REACT_APP_BACKEND_URL;

const VoiceBtn = ({ m, state, onPlay }) => (
  <button data-testid={`ai-chat-voice-btn-${m.id}`} onClick={() => onPlay(m)} aria-label="Hear Echo say this"
    className="mt-2 flex items-center gap-1.5 font-mono text-xs text-zinc-400 transition-colors duration-200 hover:text-lime">
    {state === "loading" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : state === "playing" ? <Square className="h-3.5 w-3.5 text-lime" /> : <Volume2 className="h-3.5 w-3.5" />}
    {state === "loading" ? "Tuning voice…" : state === "playing" ? "Speaking — tap to stop" : "Listen"}
  </button>
);

const Bubble = ({ m, last, busy, voice, onPlay }) => (
  <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed sm:text-base ${m.role === "user" ? "ml-auto bg-lime text-black" : "border border-white/10 bg-white/[0.04] text-zinc-100"}`}>
    <span className={last && busy && m.role === "assistant" ? "caret" : ""}>{m.content}</span>
    {m.id && <VoiceBtn m={m} state={voice.id === m.id ? voice.state : "idle"} onPlay={onPlay} />}
  </motion.div>
);

export const Echo = () => {
  const [msgs, setMsgs] = useState([HELLO]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [voice, setVoice] = useState({ id: null, state: "idle" });
  const [mic, setMic] = useState("idle");
  const box = useRef(null);
  const audio = useRef(null);
  const rec = useRef(null);
  const actx = useRef(null);
  const analyser = useRef(null);
  const source = useRef(null);
  const mode = mic === "recording" ? "listening" : voice.state === "playing" ? "speaking" : "idle";

  // VOICE VISUALIZER: routes mic or Echo's audio through an analyser so the wave follows the real sound
  const getCtx = () => {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!actx.current) actx.current = new AC();
    actx.current.resume();
    return actx.current;
  };
  const attach = (makeNode, toSpeakers) => {
    const ac = actx.current;
    if (!ac) return;
    try {
      source.current?.disconnect();
      const node = makeNode(ac);
      const an = ac.createAnalyser();
      an.fftSize = 256;
      an.smoothingTimeConstant = 0.75;
      node.connect(an);
      if (toSpeakers) an.connect(ac.destination);
      source.current = node;
      analyser.current = an;
    } catch { analyser.current = null; }
  };
  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [msgs]);
  useEffect(() => () => { audio.current?.pause(); rec.current?.stop(); }, []);

  // AI VOICE (frontend): asks POST /api/tts to turn a reply into speech, then plays the mp3
  const play = async (m, auto = false) => {
    audio.current?.pause();
    if (!auto && voice.id === m.id && voice.state !== "idle") { setVoice({ id: null, state: "idle" }); return; }
    getCtx();
    setVoice({ id: m.id, state: "loading" });
    try {
      const res = await fetch(`${API}/tts`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message_id: m.id }) });
      if (!res.ok) throw new Error();
      const { url } = await res.json();
      const a = new Audio(`${BASE}${url}`);
      a.crossOrigin = "anonymous";
      audio.current = a;
      attach((ac) => ac.createMediaElementSource(a), true);
      a.onended = () => setVoice({ id: null, state: "idle" });
      a.onplaying = () => setVoice({ id: m.id, state: "playing" });
      await a.play();
    } catch {
      setVoice({ id: null, state: "idle" });
      toast.error(auto ? "Tap Listen to hear Echo's answer." : "Echo's voice is unavailable right now. Try again.");
    }
  };

  const send = async (q, speak = false) => {
    const message = (q ?? text).trim();
    if (!message || busy) return;
    setText(""); setBusy(true);
    setMsgs((p) => [...p, { role: "user", content: message }, { role: "assistant", content: "" }]);
    const append = (d) => setMsgs((p) => [...p.slice(0, -1), { ...p[p.length - 1], content: p[p.length - 1].content + d }]);
    try {
      const done = await streamChat({ session_id: localStorage.getItem("echo_sid"), message }, append);
      if (done.session_id) localStorage.setItem("echo_sid", done.session_id);
      if (done.message_id) setMsgs((p) => [...p.slice(0, -1), { ...p[p.length - 1], id: done.message_id }]);
      if (done.message_id && speak) play({ id: done.message_id }, true);
    } catch (e) {
      append(e.message || "Echo is offline for a moment. Try again shortly.");
    } finally { setBusy(false); }
  };

  // TALK TO ECHO: records the mic, sends it to POST /api/transcribe, then asks Echo and speaks the answer
  const toggleMic = async () => {
    if (mic === "recording") { rec.current?.stop(); return; }
    if (mic !== "idle" || busy) return;
    getCtx();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      attach((ac) => ac.createMediaStreamSource(stream), false);
      const r = new MediaRecorder(stream);
      const chunks = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        clearTimeout(r.limit);
        setMic("transcribing");
        try {
          const fd = new FormData();
          fd.append("audio", new Blob(chunks, { type: "audio/webm" }), "recording.webm");
          const res = await fetch(`${API}/transcribe`, { method: "POST", body: fd });
          if (!res.ok) throw new Error();
          const { text: heard } = await res.json();
          setMic("idle");
          if (!heard) { toast("Didn't catch that — try again."); return; }
          send(heard, true);
        } catch { setMic("idle"); toast.error("Couldn't hear that. Try again."); }
      };
      rec.current = r;
      r.start();
      r.limit = setTimeout(() => r.state === "recording" && r.stop(), 30000);
      setMic("recording");
    } catch { toast.error("Microphone access is needed to talk to Echo."); }
  };
  return (
    <section id="echo" data-testid="ai-chat-section" className="relative mx-auto max-w-7xl px-5 py-32 sm:px-8 lg:py-40">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_40%_at_20%_50%,rgba(92,225,255,0.08),transparent_70%)]" />
      <div className="relative grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Eyebrow>(04) — Interact</Eyebrow>
          <Reveal><h2 className="mt-6 font-display text-5xl font-bold leading-[0.95] tracking-tight sm:text-7xl"><Scramble text="Meet " /><span className="text-ice"><Scramble text="Echo" delay={0.15} /></span><Scramble text=", my AI twin." delay={0.3} /></h2></Reveal>
          <Reveal delay={0.1}><p className="mt-6 max-w-md text-zinc-300">An AI version of me that's awake 24/7 — and it talks. Ask it anything — type, or tap the mic and just talk. Echo answers out loud.</p></Reveal>
          <div className="mt-8 flex flex-wrap gap-2">
            {PRESETS.map(([id, q]) => (
              <button key={id} data-testid={`ai-chat-preset-${id}`} disabled={busy} onClick={() => send(q)}
                className="glitch rounded-full border border-white/15 px-4 py-2 text-sm text-zinc-200 transition-colors duration-200 hover:border-lime hover:text-lime disabled:opacity-50">{q}</button>
            ))}
          </div>
        </div>
        <Reveal className="lg:col-span-7">
          <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#0c0d12]/90 shadow-[0_0_120px_-40px_rgba(212,255,58,0.35)] backdrop-blur-xl">
            <div className="flex items-center gap-2 border-b border-white/10 px-3 py-2">
              <VoiceRing analyserRef={analyser} mode={mode}>
                <span className={`relative flex h-9 w-9 items-center justify-center rounded-full text-black transition-colors duration-300 ${mode === "listening" ? "bg-[#5ce1ff]" : "bg-lime"}`}><Bot className="h-5 w-5" /></span>
              </VoiceRing>
              <div><p className="text-sm font-semibold">Echo</p><p data-testid="ai-chat-status" className="font-mono text-xs text-zinc-400">{mic === "recording" ? "listening…" : mic === "transcribing" ? "hearing you…" : busy ? "thinking…" : voice.state === "playing" ? "speaking…" : "online"}</p></div>
              <span className="pulse-dot ml-auto mr-3 h-2 w-2 rounded-full bg-lime" />
            </div>
            <VoiceStrip analyserRef={analyser} mode={mode} />
            <div ref={box} data-testid="ai-chat-messages-container" data-lenis-prevent className="flex h-[420px] flex-col gap-3 overflow-y-auto p-5">
              {msgs.map((m, i) => <Bubble key={i} m={m} last={i === msgs.length - 1} busy={busy} voice={voice} onPlay={play} />)}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex gap-2 border-t border-white/10 p-3">
              <button type="button" data-testid="ai-chat-mic-btn" onClick={toggleMic} disabled={busy || mic === "transcribing"}
                aria-label={mic === "recording" ? "Stop and send" : "Talk to Echo"}
                className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full border transition-colors duration-200 disabled:opacity-40 ${mic === "recording" ? "border-red-400 bg-red-500/20 text-red-300" : "border-white/15 text-zinc-200 hover:border-lime hover:text-lime"}`}>
                {mic === "recording" && <span className="absolute inset-0 animate-ping rounded-full border border-red-400/60" />}
                {mic === "transcribing" ? <Loader2 className="h-5 w-5 animate-spin" /> : mic === "recording" ? <Square className="h-4 w-4" /> : <Mic className="h-5 w-5" />}
              </button>
              <input data-testid="ai-chat-input" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000}
                placeholder={mic === "recording" ? "Listening… tap ■ to send" : "Ask Echo anything…"} className="min-w-0 flex-1 rounded-full bg-white/[0.05] px-5 py-3 text-sm outline-none placeholder:text-zinc-500 focus:ring-1 focus:ring-lime" />
              <button data-testid="ai-chat-send-btn" disabled={busy || !text.trim()}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-lime text-black transition-transform duration-200 hover:scale-105 disabled:opacity-40">
                <ArrowUp className="h-5 w-5" />
              </button>
            </form>
          </div>
        </Reveal>
      </div>
    </section>
  );
};
