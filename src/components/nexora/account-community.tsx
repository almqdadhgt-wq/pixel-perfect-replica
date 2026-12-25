import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { LockKeyhole, MessageCircle, Plus, Send, Users } from "lucide-react";
import { toast } from "sonner";
import { PageTitle, Empty } from "./layout";
import { NEXORA_API_URL } from "@/lib/nexora-api";

type ApiResult<T> = { ok: true; data: T } | { ok: false; error?: { message?: string } };
type Conversation = { id: string; kind: "direct" | "group"; title: string; role: string; last_message?: string; last_message_at?: string };
type Message = { id: string; body: string; created_at: string; username: string; display_name: string };

async function request<T>(path: string, token: string, method = "GET", payload?: unknown): Promise<T> {
  const response = await fetch(NEXORA_API_URL + path, {
    method,
    headers: { Accept: "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(payload ? { "Content-Type": "application/json" } : {}) },
    body: payload ? JSON.stringify(payload) : undefined,
  });
  const result = (await response.json()) as ApiResult<T>;
  if (!response.ok || !result.ok) throw new Error(!result.ok ? result.error?.message || "Request failed" : "Request failed");
  return result.data;
}

export function AccountPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "register">("register");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    try {
      const data = await request<{ token: string; user: { username: string; displayName: string } }>(
        `/api/auth/${mode}`, "", "POST", { username, displayName, password },
      );
      sessionStorage.setItem("nexora_token", data.token);
      toast.success(mode === "register" ? "Account created." : "Signed in.");
      await navigate({ to: "/messages" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Account request failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageTitle title={mode === "register" ? "Create your NEXORA account" : "Welcome back"} description="Your account unlocks private messages, groups and community features." />
      <form className="platform-panel publish-form" onSubmit={submit}>
        {mode === "register" && <label>Display name<input value={displayName} onChange={(event) => setDisplayName(event.target.value)} minLength={2} maxLength={60} required autoComplete="name" /></label>}
        <label>Username<input value={username} onChange={(event) => setUsername(event.target.value)} minLength={3} maxLength={24} pattern="[A-Za-z0-9_-]+" required autoComplete="username" /></label>
        <label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={12} maxLength={128} required autoComplete={mode === "register" ? "new-password" : "current-password"} /></label>
        <p className="tiny">Use a unique password with at least 12 characters. Your password is hashed before it is stored.</p>
        <button className="button" disabled={busy} type="submit"><LockKeyhole size={16}/>{busy ? "Please wait…" : mode === "register" ? "Create account" : "Sign in"}</button>
        <button className="button outline" type="button" onClick={() => setMode(mode === "register" ? "login" : "register")}>{mode === "register" ? "I already have an account" : "Create a new account"}</button>
      </form>
    </>
  );
}

export function MessagesPage() {
  const [token, setToken] = useState("");
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selected, setSelected] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [body, setBody] = useState("");
  const [kind, setKind] = useState<"direct" | "group">("direct");
  const [members, setMembers] = useState("");
  const [title, setTitle] = useState("");
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(false);
  const [inviteUsername, setInviteUsername] = useState("");

  useEffect(() => { setToken(sessionStorage.getItem("nexora_token") || ""); }, []);

  async function loadConversations() {
    const data = await request<Conversation[]>("/api/conversations", token);
    setConversations(data);
    if (!selected && data[0]) setSelected(data[0].id);
  }

  useEffect(() => {
    if (!token) return;
    let active = true;
    request<Conversation[]>("/api/conversations", token).then((data) => {
      if (!active) return;
      setConversations(data);
      if (data[0]) setSelected((current) => current || data[0].id);
    }).catch((error) => toast.error(error instanceof Error ? error.message : "Could not load conversations."));
    return () => { active = false; };
  }, [token]);

  useEffect(() => {
    if (!token || !selected) { setMessages([]); return; }
    let active = true;
    const load = () => request<Message[]>(`/api/conversations/${encodeURIComponent(selected)}/messages`, token)
      .then((data) => { if (active) setMessages(data); })
      .catch((error) => { if (active) toast.error(error instanceof Error ? error.message : "Could not load messages."); });
    void load();
    const timer = window.setInterval(load, 5000);
    return () => { active = false; window.clearInterval(timer); };
  }, [token, selected]);

  async function createConversation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    try {
      const usernames = members.split(",").map((name) => name.trim().replace(/^@/, "")).filter(Boolean);
      const data = await request<{ id: string }>("/api/conversations", token, "POST", { kind, title, members: usernames });
      await loadConversations();
      setSelected(data.id);
      setMembers("");
      setTitle("");
      toast.success(kind === "group" ? "Group created." : "Conversation created.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create conversation.");
    } finally { setCreating(false); }
  }

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!body.trim() || !selected) return;
    try {
      await request<Message>(`/api/conversations/${encodeURIComponent(selected)}/messages`, token, "POST", { body });
      setBody("");
      const data = await request<Message[]>(`/api/conversations/${encodeURIComponent(selected)}/messages`, token);
      setMessages(data);
      await loadConversations();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Message could not be sent."); }
  }

  async function inviteMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || !inviteUsername.trim()) return;
    try {
      await request(`/api/conversations/${encodeURIComponent(selected)}/members`, token, "POST", { username: inviteUsername.trim().replace(/^@/, "") });
      setInviteUsername("");
      toast.success("Member added to the group.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not add member."); }
  }

  async function leaveConversation() {
    if (!selected) return;
    try {
      await request(`/api/conversations/${encodeURIComponent(selected)}/leave`, token, "POST");
      setSelected("");
      await loadConversations();
      toast.success("You left the conversation.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not leave conversation."); }
  }

  if (!token) return <><PageTitle title="Messages" description="Private conversations and group chats."/><Empty title="Sign in to use messages" description="Create an account or sign in to open your private conversations."><Link to="/login" className="button">Sign in or create account</Link></Empty></>;

  const active = conversations.find((conversation) => conversation.id === selected);
  return (
    <>
      <PageTitle title="Messages & groups" description="Private chats, group conversations and persistent message history." />
      <div className="platform-panel publish-form">
        <h2><Plus size={18}/>Start a conversation</h2>
        <form onSubmit={createConversation}>
          <label>Conversation type<select value={kind} onChange={(event) => setKind(event.target.value as "direct" | "group")}><option value="direct">Private chat</option><option value="group">Group</option></select></label>
          {kind === "group" && <label>Group name<input value={title} onChange={(event) => setTitle(event.target.value)} minLength={2} maxLength={80} required /></label>}
          <label>{kind === "group" ? "Member usernames (comma-separated)" : "Other user's username"}<input value={members} onChange={(event) => setMembers(event.target.value)} placeholder={kind === "group" ? "alex, sam, ..." : "username"} required /></label>
          <button className="button" type="submit" disabled={creating}><Users size={16}/>{creating ? "Creating…" : kind === "group" ? "Create group" : "Start private chat"}</button>
        </form>
      </div>
      <div className="platform-panel">
        <div className="messages-layout">
          <aside className="messages-list">
            <h2><MessageCircle size={18}/>Your conversations</h2>
            {conversations.length ? conversations.map((conversation) => <button key={conversation.id} className={selected === conversation.id ? "button" : "button outline"} onClick={() => setSelected(conversation.id)}><b>{conversation.kind === "group" ? conversation.title : "Private conversation"}</b><small>{conversation.last_message || "No messages yet"}</small></button>) : <p className="tiny">No conversations yet. Start one above.</p>}
          </aside>
          <section className="messages-thread">
            <h2>{active ? (active.kind === "group" ? active.title : "Private conversation") : "Choose a conversation"}</h2>
            {active?.kind === "group" && <div className="collection-actions">
              {["owner", "admin"].includes(active.role) && <form className="message-composer" onSubmit={inviteMember}>
                <input aria-label="Invite username" value={inviteUsername} onChange={(event) => setInviteUsername(event.target.value)} placeholder="Invite username" required />
                <button className="button outline" type="submit">Add member</button>
              </form>}
              <button className="button outline small" type="button" onClick={() => void leaveConversation()}>Leave group</button>
            </div>}
            <div className="message-history" aria-live="polite">
              {messages.length ? messages.map((message) => <article className="review-card" key={message.id}><b>{message.display_name} · @{message.username}</b><p>{message.body}</p><span className="tiny">{new Date(message.created_at + "Z").toLocaleString()}</span></article>) : <p className="tiny">Messages will appear here. This view refreshes automatically.</p>}
            </div>
            <form className="message-composer" onSubmit={sendMessage}><textarea value={body} onChange={(event) => setBody(event.target.value)} placeholder="Write a message…" maxLength={4000} rows={2} disabled={!selected}/><button className="button" type="submit" disabled={!selected || !body.trim()}><Send size={16}/>Send</button></form>
          </section>
        </div>
      </div>
      <button className="button outline" onClick={() => { sessionStorage.removeItem("nexora_token"); setToken(""); setConversations([]); setMessages([]); }}>Sign out</button>
    </>
  );
}
