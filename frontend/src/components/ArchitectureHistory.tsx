import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useSessionBridge } from "../context/SessionBridge";
import { readArchitectureChats } from "../architectureChatHistory";

export default function ArchitectureHistory() {
  const { user } = useAuth();
  const owner = user?.uid || "guest";
  const bridge = useSessionBridge();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState(() => readArchitectureChats(owner));
  useEffect(() => {
    const sync = () => setSessions(readArchitectureChats(owner));
    sync();
    window.addEventListener("architecture-chats-changed", sync);
    return () => window.removeEventListener("architecture-chats-changed", sync);
  }, [owner]);
  return <div className="sb-history"><small>Recent chats · this browser</small>
    {sessions.length === 0 && <div className="sb-empty">No architecture chats yet.</div>}
    {sessions.map(s => <button className="sb-hist-item" key={s.id} onClick={() => { bridge.select(s.id); navigate("/learning"); }}><span className="sb-hist-title">{s.title}</span></button>)}
  </div>;
}
