import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ShieldCheck,
  Trash2,
  FolderOpen,
  Save,
  UserRound,
  Globe2,
  LockKeyhole,
} from "lucide-react";
import { toast } from "sonner";
import { PageTitle, DemoNotice, Empty } from "./layout";
import { useDemo } from "./state";
import { validatePublish } from "@/lib/catalog";
import { getPublicCommunityPosts, type ApiCommunityPost } from "@/lib/nexora-api";

const pages: Record<string, { ar: string; en: string; description: string; english: string }> = {
  community: {
    ar: "المجتمع",
    en: "Community",
    description:
      "لا توجد منشورات معتمدة بعد. الحسابات تعمل، لكن إنشاء المنشورات العامة ينتظر اكتمال واجهة النشر والإشراف.",
    english:
      "No approved posts yet. Accounts are active, while public posting still needs its publishing and moderation workflow.",
  },
  login: {
    ar: "تسجيل الدخول",
    en: "Sign in",
    description:
      "يمكنك إنشاء حساب أو تسجيل الدخول من صفحة الحسابات. استخدم كلمة مرور فريدة ولا تشاركها مع أحد.",
    english:
      "Create an account or sign in to use messaging. Use a unique password and never share it.",
  },
  notifications: {
    ar: "الإشعارات",
    en: "Notifications",
    description: "لا توجد إشعارات فعلية بعد. خدمة الإشعارات والتنبيهات الفورية لم تُربط بعد.",
    english:
      "Live notifications are not implemented yet; the notification delivery service is still pending.",
  },
  messages: {
    ar: "الرسائل",
    en: "Messages",
    description:
      "الحسابات والمحادثات الخاصة والجماعية تعمل عبر Cloudflare API، وتُحفظ الرسائل في الخدمة. التحديث يتم يدوياً؛ البث عبر WebSocket وإيصالات القراءة والإشراف الكامل للمجموعات ما زالت قيد التجهيز.",
    english:
      "Account registration, sign-in, private conversations and group messaging are active through the Cloudflare API. Live WebSocket delivery, read receipts and full group moderation are still pending.",
  },
  help: {
    ar: "المساعدة",
    en: "Help",
    description:
      "تصفح الأقسام من القائمة، أو اقرأ دليل المنصة لمعرفة ما هو متاح وما ينتظر التشغيل.",
    english: "Browse the navigation or read the platform guide for current service availability.",
  },
  contact: {
    ar: "التواصل",
    en: "Contact",
    description:
      "لم يحدد مالك المنصة بريد الدعم بعد. لا يوجد نموذج يدّعي إرسال رسائل دون وجهة فعلية.",
    english:
      "The owner has not supplied a support address. No form pretends to send messages without a real destination.",
  },
  guidelines: {
    ar: "إرشادات المجتمع",
    en: "Community guidelines",
    description:
      "انشر فقط ما تملك حق توزيعه. احترم الآخرين، واذكر التراخيص والمصادر، ولا تشارك بيانات خاصة أو ملفات ضارة.",
    english:
      "Share only work you may distribute. Respect others, credit licenses and sources, and never share private data or malicious files.",
  },
  privacy: {
    ar: "الخصوصية",
    en: "Privacy",
    description:
      "هذه مسودة وليست سياسة قانونية نهائية. بيانات الحساب والمحادثات تستخدم Cloudflare، بينما تبقى المسودات وبطاقة الملف المحلي في جلسة المتصفح الحالية.",
    english:
      "This is a draft, not a final legal policy. Account and conversation data use Cloudflare; local drafts and the editable profile card remain in the current browser session.",
  },
  terms: {
    ar: "شروط الاستخدام",
    en: "Terms of use",
    description:
      "هذه ليست شروطاً قانونية نهائية. يمكن نشر بيانات الألعاب بروابط خارجية للمتصفح وأندرويد؛ أما استضافة الملفات وفحصها وتقديم التنزيلات من المنصة فلم تُفعّل بعد.",
    english:
      "These are not final legal terms. Creator listings can use external browser and Android links; direct file hosting, file scanning and platform-managed downloads are not enabled.",
  },
};

function PublishDraftPage() {
  const { drafts, setDrafts, lang } = useDemo();
  const ar = lang === "ar";
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("game");
  const [category, setCategory] = useState("General");
  const [version, setVersion] = useState("1.0.0");
  const [url, setUrl] = useState("");

  function saveDraft(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validation = validatePublish(title, description, version, url);
    if (validation) {
      const validationAr: Record<string, string> = {
        "Project name must be at least 3 characters.": "يجب ألا يقل اسم المشروع عن 3 أحرف.",
        "Description must be at least 20 characters.": "يجب ألا يقل الوصف عن 20 حرفاً.",
        "Use a version such as 1.0.0.": "استخدم رقم إصدار مثل 1.0.0.",
        "Use a valid HTTPS URL.": "أدخل رابط HTTPS صالحاً.",
      };
      toast.error(ar ? (validationAr[validation] ?? validation) : validation);
      return;
    }
    setDrafts((previous) => [
      {
        id: crypto.randomUUID(),
        title: title.trim(),
        description: description.trim(),
        type,
        category: category.trim(),
        version,
        url: url.trim(),
        status: "draft",
      },
      ...previous,
    ]);
    setTitle("");
    setDescription("");
    setType("game");
    setCategory("General");
    setVersion("1.0.0");
    setUrl("");
    toast.success(ar ? "تم حفظ المسودة في هذا المتصفح." : "Draft saved in this browser.");
  }

  return (
    <>
      <PageTitle
        title={ar ? "جهّز مشروعك" : "Prepare your project"}
        description={
          ar
            ? "أنشئ مسودة محلية قبل إرسالها للمراجعة."
            : "Create a local draft before a future review submission."
        }
      />
      <div className="demo-notice">
        <ShieldCheck size={16} />
        <span>
          {ar
            ? "هذه مسودة على هذا الجهاز فقط. الإرسال العام ورفع الملفات غير مفعّلين بعد."
            : "This draft is stored on this device only. Public submission and file uploads are not enabled yet."}
        </span>
      </div>
      <form className="platform-panel publish-form" onSubmit={saveDraft}>
        <label>
          {ar ? "اسم المشروع" : "Project name"}
          <input
            required
            minLength={3}
            maxLength={80}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
        <label>
          {ar ? "نوع المشروع" : "Project type"}
          <select value={type} onChange={(event) => setType(event.target.value)}>
            <option value="game">{ar ? "لعبة" : "Game"}</option>
            <option value="app">{ar ? "تطبيق" : "Application"}</option>
            <option value="project">{ar ? "مشروع أو أداة" : "Project or tool"}</option>
          </select>
        </label>
        <label>
          {ar ? "التصنيف" : "Category"}
          <input
            required
            maxLength={48}
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          />
        </label>
        <label>
          {ar ? "الوصف" : "Description"}
          <textarea
            required
            minLength={20}
            maxLength={4000}
            rows={6}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </label>
        <label>
          {ar ? "رقم الإصدار" : "Version"}
          <input
            required
            pattern="\\d+\\.\\d+\\.\\d+"
            value={version}
            onChange={(event) => setVersion(event.target.value)}
          />
        </label>
        <label>
          {ar ? "رابط المشروع (اختياري)" : "Project URL (optional)"}
          <input
            type="url"
            placeholder="https://"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
          />
        </label>
        <button className="button" type="submit">
          <Save size={16} />
          {ar ? "حفظ المسودة" : "Save draft"}
        </button>
      </form>
      <DemoNotice />
      <p className="tiny">
        {ar
          ? "لا ترفع ملفات تنفيذية إلى المنصة قبل تفعيل فحص الملفات ومراجعتها."
          : "Do not upload executable files until file scanning and moderation are enabled."}
      </p>
    </>
  );
}

function DashboardPage() {
  const { drafts, setDrafts, lang } = useDemo();
  const ar = lang === "ar";
  return (
    <>
      <PageTitle
        title={ar ? "استوديو المطور" : "Developer studio"}
        description={
          ar
            ? "مسوداتك المحفوظة محلياً على هذا الجهاز."
            : "Your drafts saved locally in this browser."
        }
        action={
          <Link to="/publish" className="button">
            <FolderOpen size={16} />
            {ar ? "مشروع جديد" : "New project"}
          </Link>
        }
      />
      {drafts.length ? (
        <div className="collection-grid">
          {drafts.map((draft) => (
            <article className="collection-card" key={draft.id}>
              <div className="collection-cover">
                <FolderOpen size={34} />
                <span>{ar ? "مسودة محلية" : "Local draft"}</span>
              </div>
              <div>
                <b>{draft.title}</b>
                <p>
                  {draft.type} · {draft.category} · {draft.version}
                </p>
                <p>{draft.description.slice(0, 140)}</p>
                <div className="collection-actions">
                  <span className="tiny">{ar ? "غير منشور" : "Not published"}</span>
                  <button
                    className="icon-button"
                    aria-label={ar ? "حذف المسودة" : "Delete draft"}
                    onClick={() =>
                      setDrafts((previous) => previous.filter((item) => item.id !== draft.id))
                    }
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <Empty
          title={ar ? "لا توجد مسودات بعد" : "No drafts yet"}
          description={
            ar
              ? "ابدأ بإنشاء أول مشروع واحفظه محلياً."
              : "Create your first project draft and save it locally."
          }
        >
          <Link to="/publish" className="button">
            {ar ? "إنشاء مسودة" : "Create a draft"}
          </Link>
        </Empty>
      )}
      <DemoNotice />
    </>
  );
}

function ProfilePage() {
  const { profile, setProfile, lang } = useDemo();
  const ar = lang === "ar";
  const [name, setName] = useState(profile.name);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);

  function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^[a-zA-Z0-9_-]{3,24}$/.test(username)) {
      toast.error(
        ar
          ? "اسم المستخدم يجب أن يتكون من 3 إلى 24 حرفاً أو رقماً."
          : "Username must contain 3–24 letters, numbers, underscores or hyphens.",
      );
      return;
    }
    setProfile({ name: name.trim(), username: username.trim(), bio: bio.trim() });
    toast.success(ar ? "تم حفظ الملف الشخصي في هذا المتصفح." : "Profile saved in this browser.");
  }

  return (
    <>
      <PageTitle
        title={ar ? "ملفي الشخصي" : "My profile"}
        description={ar ? "حرّر بطاقة ملفك المحلي." : "Edit your local profile card."}
      />
      <form className="platform-panel profile-form" onSubmit={saveProfile}>
        <label>
          {ar ? "الاسم الظاهر" : "Display name"}
          <input
            required
            maxLength={60}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label>
          {ar ? "اسم المستخدم" : "Username"}
          <input
            required
            maxLength={24}
            value={username}
            onChange={(event) => setUsername(event.target.value)}
          />
        </label>
        <label>
          {ar ? "نبذة" : "Bio"}
          <textarea
            rows={4}
            maxLength={300}
            value={bio}
            onChange={(event) => setBio(event.target.value)}
          />
        </label>
        <button className="button" type="submit">
          <UserRound size={16} />
          {ar ? "حفظ الملف" : "Save profile"}
        </button>
      </form>
      <div className="demo-notice">
        <LockKeyhole size={16} />
        {ar
          ? "هذا الملف محلي وليس حساباً عاماً."
          : "This profile is local and is not a public account."}
      </div>
    </>
  );
}

function SettingsPage() {
  const { lang, setLang } = useDemo();
  const ar = lang === "ar";
  return (
    <>
      <PageTitle
        title={ar ? "الإعدادات" : "Settings"}
        description={ar ? "خيارات الواجهة المحلية." : "Local interface preferences."}
      />
      <section className="platform-panel">
        <h2>
          <Globe2 size={18} />
          {ar ? "لغة الواجهة" : "Interface language"}
        </h2>
        <div className="filter-tabs">
          <button className={lang === "ar" ? "active" : ""} onClick={() => setLang("ar")}>
            العربية
          </button>
          <button className={lang === "en" ? "active" : ""} onClick={() => setLang("en")}>
            English
          </button>
        </div>
        <p className="tiny">
          {ar
            ? "يُحفظ اختيار اللغة في هذا المتصفح."
            : "Language preference is saved in this browser."}
        </p>
      </section>
    </>
  );
}

function CommunityPage() {
  const { lang } = useDemo();
  const ar = lang === "ar";
  const [posts, setPosts] = useState<ApiCommunityPost[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let active = true;
    setStatus("loading");
    getPublicCommunityPosts(1, 30)
      .then((items) => {
        if (active) {
          setPosts(items);
          setStatus("ready");
        }
      })
      .catch(() => {
        if (active) setStatus("error");
      });
    return () => {
      active = false;
    };
  }, [refresh]);

  return (
    <>
      <PageTitle
        title={ar ? "المجتمع" : "Community"}
        description={
          ar
            ? "منشورات عامة اعتمدت للمشاهدة من فريق الإشراف."
            : "Public posts approved for display by moderators."
        }
      />
      <div className="demo-notice">
        <ShieldCheck size={16} />
        <span>
          {ar
            ? "يعرض المجتمع المنشورات المعتمدة فقط. الحسابات تعمل، لكن نشر المنشورات العامة ينتظر اكتمال واجهة النشر والإشراف."
            : "Only approved posts are displayed. Accounts are active; public posting still awaits its publishing and moderation workflow."}
        </span>
      </div>
      {status === "loading" ? (
        <Empty
          title={ar ? "جارٍ تحميل المجتمع" : "Loading community"}
          description={
            ar ? "نقرأ المنشورات العامة من Cloudflare." : "Reading public posts from Cloudflare."
          }
        />
      ) : status === "error" ? (
        <Empty
          title={ar ? "تعذر تحميل المجتمع" : "Community unavailable"}
          description={
            ar
              ? "لم نتمكن من قراءة المنشورات العامة."
              : "The public community feed could not be reached."
          }
        >
          <button className="button outline" onClick={() => setRefresh((value) => value + 1)}>
            {ar ? "إعادة المحاولة" : "Retry"}
          </button>
        </Empty>
      ) : posts.length ? (
        <div className="community-feed">
          {posts.map((post) => (
            <article className="platform-panel" key={post.id}>
              <div className="collection-actions">
                <strong>{post.displayName}</strong>
                <span className="tiny">@{post.username}</span>
                <span className="tiny">
                  {new Date(post.createdAt).toLocaleString(ar ? "ar" : "en")}
                </span>
              </div>
              <p className="community-post-body">{post.body}</p>
            </article>
          ))}
        </div>
      ) : (
        <Empty
          title={ar ? "لا توجد منشورات معتمدة بعد" : "No approved posts yet"}
          description={
            ar
              ? "ستظهر هنا المنشورات التي يراجعها المشرفون ويعتمدونها."
              : "Posts will appear here after moderator review and approval."
          }
        />
      )}
      <DemoNotice />
    </>
  );
}

export function PlatformPage({ kind }: { kind: string }) {
  const { lang } = useDemo();
  const ar = lang === "ar";

  if (kind === "publish") return <PublishDraftPage />;
  if (kind === "dashboard") return <DashboardPage />;
  if (kind === "community") return <CommunityPage />;
  if (kind === "profile") return <ProfilePage />;
  if (kind === "settings") return <SettingsPage />;

  if (kind === "documentation") {
    return (
      <>
        <PageTitle
          title={ar ? "دليل المنصة" : "Platform guide"}
          description={
            ar
              ? "ما هو متاح الآن، وما يحتاج إلى تشغيل فعلي."
              : "What is available and what still needs live services."
          }
        />
        <article className="platform-panel info-article">
          <ShieldCheck size={25} />
          <h2>{ar ? "كتالوج حقيقي، بلا محتوى وهمي" : "A real catalog, without sample listings"}</h2>
          <p>
            {ar
              ? "أزيلت الألعاب والتطبيقات والمطورون الوهميون. الكتالوج يعرض المشاريع الحقيقية التي اعتمدها المشرفون فقط."
              : "Fictional games, apps and creators are removed. The catalog only displays real projects approved by moderators."}
          </p>
          <h2>{ar ? "الخدمات المتصلة" : "Connected services"}</h2>
          <p>
            {ar
              ? "واجهة API العامة منشورة على Cloudflare Workers ومتصلة بقاعدة D1 ومساحة KV. واجهات القراءة العامة تعرض المشاريع والمطورين المنشورين."
              : "The public API is deployed on Cloudflare Workers and connected to D1 and KV. Public read routes expose approved projects and creators."}
          </p>
          <h2>{ar ? "ما لم يكتمل بعد" : "What is not complete yet"}</h2>
          <ul>
            <li>
              {ar
                ? "الحسابات وتسجيل الدخول يعملان عبر API؛ مزامنة المسودات المحلية مع قاعدة البيانات لم تُنفذ بعد."
                : "Accounts and sign-in work through the API; syncing local drafts to the database is not implemented yet."}
            </li>
            <li>
              {ar
                ? "تفعيل R2 ورفع الملفات والتحقق من نوعها وحجمها وفحصها ومراجعتها قبل التنزيل."
                : "R2 storage, file uploads, type and size validation, scanning, moderation and controlled downloads."}
            </li>
            <li>
              {ar
                ? "التحقق من البريد واستعادة الحساب."
                : "Email verification and account recovery."}
            </li>
            <li>
              {ar
                ? "البث الفوري عبر WebSocket وإيصالات القراءة والإشعارات الفعلية والإشراف الكامل للمجموعات."
                : "Real-time WebSocket delivery, read receipts, live notifications and full group moderation."}
            </li>
            <li>
              {ar
                ? "المحادثات الخاصة والجماعية تعمل، ويمكن تحديث الرسائل يدوياً."
                : "Private and group conversations are active; messages are refreshed manually."}
            </li>
            <li>
              {ar
                ? "إعداد بيانات جهة التشغيل وسياسات الخصوصية والشروط."
                : "Supply operator details and finalize privacy and terms policies."}
            </li>
          </ul>
        </article>
        <DemoNotice />
      </>
    );
  }

  const page = pages[kind];
  if (!page)
    return (
      <Empty
        title={ar ? "الصفحة قيد التجهيز" : "Page in preparation"}
        description={ar ? "العمل لم يكتمل بعد." : "This work is not complete yet."}
      />
    );

  return (
    <>
      <PageTitle title={ar ? page.ar : page.en} />
      <Empty title={ar ? page.ar : page.en} description={ar ? page.description : page.english}>
        <Link to="/explore" className="button outline">
          {ar ? "استكشف المنصة" : "Explore the platform"}
        </Link>
      </Empty>
      <DemoNotice />
    </>
  );
}
