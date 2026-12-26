import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { LockKeyhole, MessageCircle, Plus, Send, Users, RefreshCw, LogOut } from "lucide-react";
import { toast } from "sonner";
import { PageTitle, Empty } from "./layout";
import { useDemo } from "./state";
import { accountRequest as request, useAccount, type Account } from "./auth";
type Conversation = {
  id: string;
  kind: "direct" | "group";
  title: string;
  role: string;
  last_message?: string;
};
type Message = {
  id: string;
  body: string;
  created_at: string;
  username: string;
  display_name: string;
};
export function AccountPage() {
  const { lang } = useDemo();
  const ar = lang === "ar";
  const auth = useAccount();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "register">("login"),
    [username, setUsername] = useState(""),
    [name, setName] = useState(""),
    [password, setPassword] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const data = await request<{ token: string; user: Account }>(
        `/api/auth/${mode}`,
        "",
        "POST",
        { username: username.trim().toLowerCase(), displayName: name.trim(), password },
      );
      auth.accept(data.token, data.user);
      setPassword("");
      toast.success(ar ? "تم تسجيل الدخول" : "Signed in");
      await navigate({ to: "/messages" });
    } catch (e) {
      setError(e instanceof Error ? e.message : ar ? "تعذر تسجيل الدخول" : "Sign-in failed");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageTitle
        title={
          ar
            ? mode === "login"
              ? "مرحبًا بعودتك."
              : "ابدأ رحلتك مع NEXORA."
            : mode === "login"
              ? "Welcome back."
              : "Join NEXORA."
        }
        description={
          ar
            ? "حسابك للمحادثات ونشر ألعابك. لا تشارك كلمة مرورك مع أحد."
            : "Your account for conversations and creator games."
        }
      />
      {auth.user ? (
        <section className="platform-panel">
          <h2>
            {ar ? "أنت مسجل الدخول باسم" : "Signed in as"} @{auth.user.username}
          </h2>
          <Link className="button" to="/messages">
            {ar ? "افتح الرسائل" : "Open messages"}
          </Link>
        </section>
      ) : (
        <form className="platform-panel publish-form account-form" onSubmit={submit}>
          <div className="profile-avatar">
            <LockKeyhole size={30} />
          </div>
          {mode === "register" && (
            <label>
              {ar ? "الاسم الظاهر" : "Display name"}
              <input
                required
                minLength={2}
                maxLength={60}
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
          )}
          <label>
            {ar ? "اسم المستخدم" : "Username"}
            <input
              required
              dir="ltr"
              minLength={3}
              maxLength={24}
              pattern="[A-Za-z0-9][A-Za-z0-9_-]{2,23}"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </label>
          <label>
            {ar ? "كلمة المرور" : "Password"}
            <input
              required
              type="password"
              minLength={12}
              maxLength={128}
              autoComplete={mode === "register" ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <p>
            {ar
              ? "12 حرفًا على الأقل. استعادة الحساب والتحقق بالبريد لم يتوفرا بعد؛ احتفظ بكلمة المرور بأمان."
              : "At least 12 characters. Account recovery and email verification are not available yet."}
          </p>
          {error && (
            <p role="alert" className="form-error">
              {error}
            </p>
          )}
          <button className="button" disabled={busy || !auth.ready} type="submit">
            {busy
              ? ar
                ? "جارٍ التحقق…"
                : "Checking…"
              : mode === "login"
                ? ar
                  ? "تسجيل الدخول"
                  : "Sign in"
                : ar
                  ? "إنشاء حساب"
                  : "Create account"}
          </button>
          <button
            className="button outline"
            type="button"
            onClick={() => {
              setMode(mode === "login" ? "register" : "login");
              setError("");
              setPassword("");
            }}
          >
            {mode === "login"
              ? ar
                ? "ليس لديك حساب؟ أنشئ حسابًا"
                : "Create a new account"
              : ar
                ? "لديك حساب؟ سجل الدخول"
                : "I already have an account"}
          </button>
        </form>
      )}
    </>
  );
}
export function MessagesPage() {
  const { lang } = useDemo();
  const ar = lang === "ar";
  const { token, user, ready, signOut } = useAccount();
  const [conversations, setConversations] = useState<Conversation[]>([]),
    [selected, setSelected] = useState(""),
    [messages, setMessages] = useState<Message[]>([]),
    [body, setBody] = useState(""),
    [kind, setKind] = useState<"direct" | "group">("direct"),
    [members, setMembers] = useState(""),
    [title, setTitle] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false),
    [conversationLoadError, setConversationLoadError] = useState(false),
    [messagesStatus, setMessagesStatus] = useState<"idle" | "loading" | "ready" | "error">("idle"),
    [invite, setInvite] = useState(""),
    [refresh, setRefresh] = useState(0);
  const report = (e: unknown) =>
    setError(e instanceof Error ? e.message : ar ? "تعذر إكمال الطلب" : "Request failed");
  useEffect(() => {
    if (!token) {
      setConversations([]);
      setMessages([]);
      setLoading(false);
      setConversationLoadError(false);
      setMessagesStatus("idle");
      return;
    }
    let active = true;
    setLoading(true);
    setConversationLoadError(false);
    setError("");
    request<Conversation[]>("/api/conversations", token)
      .then((items) => {
        if (active) {
          setConversations(items);
          setSelected((current) =>
            items.some((item) => item.id === current) ? current : items[0]?.id || "",
          );
          setError("");
        }
      })
      .catch((e) => {
        if (active) {
          setConversationLoadError(true);
          report(e);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, refresh]);
  useEffect(() => {
    setMessages([]);
    if (!token || !selected) {
      setMessagesStatus("idle");
      return;
    }
    let active = true;
    setMessagesStatus("loading");
    request<Message[]>(`/api/conversations/${encodeURIComponent(selected)}/messages`, token)
      .then((items) => {
        if (active) {
          setMessages(items);
          setMessagesStatus("ready");
          setError("");
        }
      })
      .catch((e) => {
        if (active) {
          setMessagesStatus("error");
          report(e);
        }
      });
    return () => {
      active = false;
    };
  }, [token, selected, refresh]);
  async function mutate(path: string, payload?: unknown) {
    if (busy) return false;
    setBusy(true);
    setError("");
    try {
      await request(path, token, "POST", payload);
      setRefresh((v) => v + 1);
      return true;
    } catch (e) {
      report(e);
      return false;
    } finally {
      setBusy(false);
    }
  }
  async function create(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const result = await request<{ id: string }>("/api/conversations", token, "POST", {
        kind,
        title: title.trim(),
        members: members
          .split(",")
          .map((x) => x.trim().replace(/^@/, ""))
          .filter(Boolean),
      });
      setSelected(result.id);
      setRefresh((v) => v + 1);
      setMembers("");
      setTitle("");
      setError("");
    } catch (e) {
      report(e);
    } finally {
      setBusy(false);
    }
  }
  if (!ready)
    return (
      <Empty
        title={ar ? "جارٍ التحقق من الحساب" : "Checking account"}
        description={ar ? "نراجع جلسة الدخول." : "Verifying your session."}
      />
    );
  if (!user)
    return (
      <>
        <PageTitle title={ar ? "الرسائل" : "Messages"} />
        <Empty
          title={ar ? "سجل الدخول لفتح رسائلك" : "Sign in to use messages"}
          description={
            ar
              ? "لا تُعرض المحادثات الخاصة إلا لصاحب الحساب."
              : "Private conversations require a verified account."
          }
        >
          <Link to="/login" className="button">
            {ar ? "تسجيل الدخول أو إنشاء حساب" : "Sign in or create account"}
          </Link>
        </Empty>
      </>
    );
  const active = conversations.find((c) => c.id === selected);
  return (
    <>
      <PageTitle
        title={ar ? "مساحتك للمحادثات." : "Messages & groups."}
        description={
          ar
            ? "محادثات فردية وجماعية محفوظة في حسابك. حدّث يدوياً لقراءة الرسائل الجديدة؛ " +
              "البث الفوري وإيصالات القراءة غير متاحين بعد."
            : "Private and group messages are saved to your account. Refresh manually for new messages; " +
              "live delivery and read receipts are not available yet."
        }
        action={
          <button
            className="button outline"
            onClick={() => setRefresh((v) => v + 1)}
            disabled={loading || busy}
          >
            <RefreshCw size={16} />
            {ar ? "تحديث الرسائل" : "Refresh messages"}
          </button>
        }
      />
      {error && (
        <div role="alert" className="demo-notice form-error">
          {error}
        </div>
      )}
      <section className="platform-panel publish-form">
        <h2>
          <Plus size={18} />
          {ar ? "ابدأ محادثة" : "Start a conversation"}
        </h2>
        <form onSubmit={create}>
          <label>
            {ar ? "نوع المحادثة" : "Conversation type"}
            <select value={kind} onChange={(e) => setKind(e.target.value as "direct" | "group")}>
              <option value="direct">{ar ? "محادثة خاصة" : "Private chat"}</option>
              <option value="group">{ar ? "مجموعة" : "Group"}</option>
            </select>
          </label>
          {kind === "group" && (
            <label>
              {ar ? "اسم المجموعة" : "Group name"}
              <input
                required
                minLength={2}
                maxLength={80}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
          )}
          <label>
            {ar
              ? kind === "group"
                ? "أسماء المستخدمين (افصل بينها بفاصلة)"
                : "اسم المستخدم الآخر"
              : "Member usernames"}
            <input
              required
              dir="ltr"
              value={members}
              onChange={(e) => setMembers(e.target.value)}
            />
          </label>
          <button type="submit" className="button" disabled={busy}>
            <Users size={16} />
            {ar ? "إنشاء المحادثة" : "Create conversation"}
          </button>
        </form>
      </section>
      <section className="platform-panel messages-layout">
        <aside className="messages-list">
          <h2>
            <MessageCircle size={18} />
            {ar ? "محادثاتك" : "Your conversations"}
          </h2>
          {loading ? (
            <p>{ar ? "جارٍ التحميل…" : "Loading…"}</p>
          ) : conversationLoadError ? (
            <div>
              <p>{ar ? "تعذر تحميل المحادثات." : "Could not load conversations."}</p>
              <button
                className="button outline small"
                onClick={() => setRefresh((value) => value + 1)}
              >
                {ar ? "إعادة المحاولة" : "Retry"}
              </button>
            </div>
          ) : conversations.length ? (
            conversations.map((c) => (
              <button
                key={c.id}
                className={selected === c.id ? "button" : "button outline"}
                onClick={() => setSelected(c.id)}
              >
                <b>{c.kind === "group" ? c.title : ar ? "محادثة خاصة" : "Private conversation"}</b>
                <small>{c.last_message || (ar ? "لا توجد رسائل بعد" : "No messages yet")}</small>
              </button>
            ))
          ) : (
            <p>{ar ? "ابدأ أول محادثة من الأعلى." : "Start your first conversation above."}</p>
          )}
        </aside>
        <section className="messages-thread">
          <h2>
            {active
              ? active.title || (ar ? "محادثة خاصة" : "Private conversation")
              : ar
                ? "اختر محادثة"
                : "Choose a conversation"}
          </h2>
          {active?.kind === "group" && (
            <div className="collection-actions">
              {["owner", "admin"].includes(active.role) && (
                <form
                  className="message-composer"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (
                      await mutate(`/api/conversations/${selected}/members`, {
                        username: invite.trim().replace(/^@/, ""),
                      })
                    )
                      setInvite("");
                  }}
                >
                  <input
                    aria-label={ar ? "دعوة مستخدم" : "Invite username"}
                    required
                    value={invite}
                    onChange={(e) => setInvite(e.target.value)}
                  />
                  <button className="button outline" disabled={busy}>
                    {ar ? "إضافة عضو" : "Add member"}
                  </button>
                </form>
              )}
              <button
                className="button outline small"
                disabled={busy}
                onClick={async () => {
                  if (window.confirm(ar ? "هل تريد مغادرة المجموعة؟" : "Leave this group?")) {
                    if (await mutate(`/api/conversations/${selected}/leave`)) setSelected("");
                  }
                }}
              >
                {ar ? "مغادرة المجموعة" : "Leave group"}
              </button>
            </div>
          )}
          <div className="message-history" aria-live="polite">
            {messagesStatus === "loading" ? (
              <p className="tiny">{ar ? "جارٍ تحميل الرسائل…" : "Loading messages…"}</p>
            ) : messagesStatus === "error" ? (
              <p className="tiny">
                {ar
                  ? "تعذر تحميل رسائل هذه المحادثة."
                  : "Could not load messages for this conversation."}
              </p>
            ) : messagesStatus === "idle" ? (
              <p className="tiny">
                {ar ? "اختر محادثة لعرض رسائلها." : "Choose a conversation to view its messages."}
              </p>
            ) : messages.length === 0 ? (
              <p className="tiny">
                {ar
                  ? "لا توجد رسائل في هذه المحادثة بعد."
                  : "There are no messages in this conversation yet."}
              </p>
            ) : (
              messages.map((m) => (
                <article className="review-card" key={m.id}>
                  <b>
                    {m.display_name} · @{m.username}
                  </b>
                  <p>{m.body}</p>
                  <span className="tiny">
                    {new Date(
                      m.created_at.endsWith("Z") ? m.created_at : m.created_at + "Z",
                    ).toLocaleString(ar ? "ar" : "en")}
                  </span>
                </article>
              ))
            )}
          </div>
          <form
            className="message-composer"
            onSubmit={async (e) => {
              e.preventDefault();
              if (
                body.trim() &&
                (await mutate(`/api/conversations/${selected}/messages`, { body: body.trim() }))
              )
                setBody("");
            }}
          >
            <textarea
              aria-label={ar ? "اكتب رسالة" : "Write a message"}
              placeholder={ar ? "اكتب رسالة…" : "Write a message…"}
              rows={2}
              maxLength={4000}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              disabled={!selected}
            />
            <button className="button" type="submit" disabled={busy || !selected || !body.trim()}>
              <Send size={16} />
              {ar ? "إرسال" : "Send"}
            </button>
          </form>
        </section>
      </section>
      <button
        className="button outline"
        onClick={async () => {
          try {
            await signOut();
          } catch {
            toast.error(
              ar
                ? "أُغلق الدخول هنا، لكن تعذر إلغاء الجلسة على الخدمة."
                : "Signed out here, but server revocation failed.",
            );
          }
        }}
      >
        <LogOut size={16} />
        {ar ? "تسجيل الخروج" : "Sign out"}
      </button>
    </>
  );
}
