import { useState } from "react";
import axios from "axios";
import { Lock } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { API } from "@/lib/site";

export default function Inbox() {
  const [key, setKey] = useState(() => sessionStorage.getItem("inbox_key") || "");
  const [msgs, setMsgs] = useState(null);
  const [err, setErr] = useState("");

  const load = async (e) => {
    e?.preventDefault();
    setErr("");
    try {
      const { data } = await axios.get(`${API}/inbox`, { headers: { "X-Inbox-Key": key } });
      sessionStorage.setItem("inbox_key", key);
      setMsgs(Array.isArray(data) ? data : []);
    } catch { setErr("Wrong key"); setMsgs(null); }
  };

  return (
    <main data-testid="inbox-page" className="mx-auto min-h-screen max-w-3xl px-5 py-16">
      <div className="flex items-center gap-3"><Logo className="h-10 w-10" /><h1 className="font-display text-3xl font-bold">Private inbox</h1></div>
      {!msgs && (
        <form onSubmit={load} className="mt-10 flex gap-2">
          <input data-testid="inbox-key-input" type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder="Inbox key"
            className="flex-1 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 outline-none focus:border-lime" />
          <button data-testid="inbox-unlock-btn" className="flex items-center gap-2 rounded-xl bg-lime px-5 font-semibold text-black"><Lock className="h-4 w-4" /> Unlock</button>
        </form>
      )}
      {err && <p data-testid="inbox-error" className="mt-4 text-red-400">{err}</p>}
      {msgs && (
        <div data-testid="inbox-list" className="mt-10 space-y-4">
          {msgs.length === 0 && <p className="text-zinc-400">No messages yet.</p>}
          {msgs.map((m) => (
            <div key={m.id} data-testid="inbox-message" className="rounded-2xl border border-white/10 bg-[#0c0d12] p-5">
              <div className="flex flex-wrap justify-between gap-2 text-sm">
                <span className="font-semibold">{m.name} · <a className="text-lime" href={`mailto:${m.email}`}>{m.email}</a></span>
                <span className="font-mono text-xs text-zinc-400">{new Date(m.created_at).toLocaleString()}</span>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-zinc-200">{m.message}</p>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
