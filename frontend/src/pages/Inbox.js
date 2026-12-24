import { useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Lock, Trash2 } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { API } from "@/lib/site";

const Card = ({ children, testId }) => (
  <div data-testid={testId} className="rounded-2xl border border-white/10 bg-[#0c0d12] p-5">{children}</div>
);

const Messages = ({ msgs }) => (
  <div data-testid="inbox-list" className="space-y-4">
    {msgs.length === 0 && <p className="text-zinc-400">No messages yet.</p>}
    {msgs.map((m) => (
      <Card key={m.id} testId="inbox-message">
        <div className="flex flex-wrap justify-between gap-2 text-sm">
          <span className="font-semibold">{m.name} · <a className="text-lime" href={`mailto:${m.email}`}>{m.email}</a></span>
          <span className="font-mono text-xs text-zinc-400">{new Date(m.created_at).toLocaleString()}</span>
        </div>
        <p className="mt-3 whitespace-pre-wrap text-zinc-200">{m.message}</p>
      </Card>
    ))}
  </div>
);

const Pins = ({ pins, onDelete }) => (
  <div data-testid="inbox-pins-list" className="space-y-4">
    {pins.length === 0 && <p className="text-zinc-400">The wall is empty.</p>}
    {pins.map((p) => (
      <Card key={p.id} testId="inbox-pin">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-zinc-100">“{p.message}”</p>
            <p className="mt-2 font-mono text-xs text-zinc-400"><span className="text-lime">— {p.name}</span> · {new Date(p.created_at).toLocaleString()}</p>
          </div>
          <button data-testid={`inbox-pin-delete-${p.id}`} onClick={() => onDelete(p)}
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-red-400/40 px-3 py-1.5 text-sm text-red-300 transition-colors duration-200 hover:bg-red-500/15">
            <Trash2 className="h-4 w-4" /> Remove
          </button>
        </div>
      </Card>
    ))}
  </div>
);

export default function Inbox() {
  const [key, setKey] = useState(() => sessionStorage.getItem("inbox_key") || "");
  const [msgs, setMsgs] = useState(null);
  const [pins, setPins] = useState([]);
  const [tab, setTab] = useState("messages");
  const [err, setErr] = useState("");

  const load = async (e) => {
    e?.preventDefault();
    setErr("");
    try {
      const [m, g] = await Promise.all([
        axios.get(`${API}/inbox`, { headers: { "X-Inbox-Key": key } }),
        axios.get(`${API}/guestbook`, { params: { limit: 200 } }),
      ]);
      sessionStorage.setItem("inbox_key", key);
      setMsgs(Array.isArray(m.data) ? m.data : []);
      setPins(Array.isArray(g.data) ? g.data : []);
    } catch { setErr("Wrong key"); setMsgs(null); }
  };

  // Owner only: removes a wall pin via DELETE /api/guestbook/{id}
  const removePin = async (p) => {
    if (!window.confirm(`Remove "${p.message.slice(0, 60)}" by ${p.name} from the wall?`)) return;
    try {
      await axios.delete(`${API}/guestbook/${p.id}`, { headers: { "X-Inbox-Key": key } });
      setPins((list) => list.filter((x) => x.id !== p.id));
      toast.success("Pin removed from the wall");
    } catch { toast.error("Couldn't remove that pin"); }
  };

  const tabBtn = (id, label) => (
    <button data-testid={`inbox-tab-${id}`} onClick={() => setTab(id)}
      className={`rounded-full px-4 py-2 text-sm transition-colors duration-200 ${tab === id ? "bg-lime font-semibold text-black" : "border border-white/15 text-zinc-300 hover:text-white"}`}>
      {label}
    </button>
  );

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
        <>
          <div className="mt-10 mb-6 flex gap-2">
            {tabBtn("messages", `Messages (${msgs.length})`)}
            {tabBtn("wall", `Wall pins (${pins.length})`)}
          </div>
          {tab === "messages" ? <Messages msgs={msgs} /> : <Pins pins={pins} onDelete={removePin} />}
        </>
      )}
    </main>
  );
}
