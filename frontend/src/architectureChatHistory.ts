export type ArchitectureSession = { id: string; title: string; messages: { sender: string; text: string }[] };
const key = (owner: string) => `architecture-chat-history:v1:${owner}`;
export function readArchitectureChats(owner: string): ArchitectureSession[] {
  try {
    const data = JSON.parse(localStorage.getItem(key(owner)) || "[]");
    return Array.isArray(data) ? data.filter(s => typeof s.id === "string" && typeof s.title === "string" && Array.isArray(s.messages)).slice(0, 20) : [];
  } catch { return []; }
}
export function saveArchitectureChat(owner: string, session: ArchitectureSession) {
  const items = [session, ...readArchitectureChats(owner).filter(s => s.id !== session.id)].slice(0, 20);
  localStorage.setItem(key(owner), JSON.stringify(items));
  window.dispatchEvent(new Event("architecture-chats-changed"));
}
