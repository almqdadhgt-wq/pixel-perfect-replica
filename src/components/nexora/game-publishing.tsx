import { useEffect, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  Gamepad2,
  Globe2,
  Smartphone,
  Plus,
  ExternalLink,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";
import { PageTitle, Empty } from "./layout";
import { DetailPage } from "./marketplace";
import { useAccount } from "./auth";
import { useDemo } from "./state";
import { getPublicProjects, NEXORA_API_URL } from "@/lib/nexora-api";
import type { Project } from "@/lib/catalog";

type CreatorGame = {
  slug: string;
  title: string;
  description: string;
  category: string;
  platform: "web" | "android" | "both";
  web_url: string | null;
  android_url: string | null;
  version: string;
  icon_url: string | null;
  username?: string;
  display_name?: string;
  status?: string;
};

type ApiResult<T> = {
  ok: boolean;
  data: T;
  error?: { message?: string };
};

async function api<T>(path: string, token?: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set("Accept", "application/json");
  if (init?.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(NEXORA_API_URL + path, {
    ...init,
    headers,
    credentials: "omit",
  });
  const result = (await response.json()) as ApiResult<T>;
  if (!response.ok || !result.ok) {
    throw new Error(result.error?.message || `Request failed (${response.status}).`);
  }
  return result.data;
}

function categoryLabel(category: string, ar: boolean) {
  if (!ar) return category;
  const labels: Record<string, string> = {
    Action: "أكشن",
    Adventure: "مغامرات",
    Arcade: "أركيد",
    Puzzle: "ألغاز",
    Racing: "سباقات",
    RPG: "لعب أدوار",
    Strategy: "استراتيجية",
    Other: "أخرى",
  };
  return labels[category] ?? category;
}

export function GamesHubPage() {
  const { lang } = useDemo();
  const ar = lang === "ar";
  const [games, setGames] = useState<CreatorGame[]>([]);
  const [legacyGames, setLegacyGames] = useState<Project[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let active = true;
    setLoadState("loading");
    setErrorMessage("");
    Promise.all([
      api<CreatorGame[]>("/api/games/catalog"),
      getPublicProjects({ type: "game", limit: 50 }),
    ])
      .then(([items, projects]) => {
        if (active) {
          setGames(items);
          setLegacyGames(projects);
          setLoadState("ready");
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : ar
                ? "تعذر الاتصال بكتالوج الألعاب."
                : "Could not connect to the games catalogue.",
          );
          setLoadState("error");
        }
      });
    return () => {
      active = false;
    };
  }, [ar, refresh]);

  return (
    <>
      <PageTitle
        title={ar ? "سوق الألعاب" : "Games marketplace"}
        description={
          ar
            ? "اكتشف ألعاب المتصفح وإصدارات أندرويد التي نشرها أصحابها."
            : "Discover browser games and Android releases published by independent creators."
        }
        action={
          <Link className="button" to="/submit-game">
            <Plus size={16} /> {ar ? "انشر لعبة" : "Submit a game"}
          </Link>
        }
      />
      <div className="platform-panel">
        <div className="collection-actions">
          <b>
            <Globe2 size={17} /> {ar ? "ألعاب المتصفح" : "Browser games"}
          </b>
          <span className="tiny">{ar ? "تعمل داخل إطار معزول" : "Play in a sandboxed frame"}</span>
        </div>
        <div className="collection-actions">
          <b>
            <Smartphone size={17} /> {ar ? "ألعاب أندرويد" : "Android games"}
          </b>
          <span className="tiny">
            {ar ? "روابط التنزيل يضيفها أصحاب الألعاب" : "Download links are supplied by creators"}
          </span>
        </div>
      </div>
      {loadState === "loading" ? (
        <Empty
          title={ar ? "جارٍ تحميل الألعاب" : "Loading games"}
          description={
            ar
              ? "نقرأ الكتالوج الفعلي من Cloudflare."
              : "Reading the live game catalogue from Cloudflare."
          }
        />
      ) : loadState === "error" ? (
        <Empty
          title={ar ? "تعذر تحميل كتالوج الألعاب" : "Games catalogue unavailable"}
          description={errorMessage}
        >
          <button className="button" onClick={() => setRefresh((value) => value + 1)}>
            {ar ? "إعادة المحاولة" : "Retry"}
          </button>
        </Empty>
      ) : games.length || legacyGames.length ? (
        <>
          {games.length > 0 && (
            <div className="project-grid catalog-grid">
              {games.map((game) => (
                <article className="project-card" key={game.slug}>
                  <div className="project-card-art">
                    {game.icon_url ? (
                      <img src={game.icon_url} alt="" loading="lazy" />
                    ) : (
                      <Gamepad2 size={42} />
                    )}
                  </div>
                  <div className="project-card-content">
                    <div className="collection-actions">
                      <span className="tiny">{categoryLabel(game.category, ar)}</span>
                      <span className="tiny">v{game.version}</span>
                    </div>
                    <h3>{game.title}</h3>
                    <p>{game.description}</p>
                    <div className="tag-list">
                      {(game.platform === "both"
                        ? [ar ? "المتصفح" : "Browser", "Android"]
                        : [game.platform === "web" ? (ar ? "المتصفح" : "Browser") : "Android"]
                      ).map((label) => (
                        <span key={label}>{label}</span>
                      ))}
                    </div>
                    <div className="collection-actions">
                      <span className="tiny">@{game.username || (ar ? "مطور" : "creator")}</span>
                      <Link className="button small" to="/games/$slug" params={{ slug: game.slug }}>
                        {ar ? "افتح اللعبة" : "Open game"}
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
          {legacyGames.length > 0 && (
            <section>
              <h2 className="subheading">
                {ar ? "ألعاب NEXORA المنشورة الأخرى" : "Other published NEXORA games"}
              </h2>
              <div className="project-grid catalog-grid">
                {legacyGames.map((project) => (
                  <article className="platform-panel" key={project.id}>
                    <h3>{project.title}</h3>
                    <p>{project.description}</p>
                    <Link
                      className="button outline small"
                      to="/games/$slug"
                      params={{ slug: project.slug || project.id }}
                    >
                      {ar ? "صفحة المشروع" : "Open project page"}
                    </Link>
                  </article>
                ))}
              </div>
            </section>
          )}
        </>
      ) : (
        <Empty
          title={ar ? "لا توجد ألعاب منشورة بعد" : "No games published yet"}
          description={
            ar
              ? "الكتالوج الفعلي فارغ حالياً. ستظهر الألعاب بعد نشرها عبر واجهة NEXORA."
              : "The live catalogue is currently empty. Games appear here after they are published through the NEXORA API."
          }
        >
          <Link className="button" to="/submit-game">
            {ar ? "انشر أول لعبة" : "Submit the first game"}
          </Link>
        </Empty>
      )}
      <div className="demo-notice">
        <ShieldCheck size={16} />
        {ar
          ? "ألعاب المتصفح تعمل داخل إطار مقيّد. روابط ملفات APK خارجية؛ لا ترفع NEXORA الملفات أو تفحصها أو تثبّتها حالياً."
          : "Browser games run in a restricted iframe. APK links are external; NEXORA does not host, scan, or install those files yet."}
      </div>
    </>
  );
}

export function SubmitGamePage() {
  const { token, user, ready } = useAccount();
  const { lang } = useDemo();
  const ar = lang === "ar";
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Arcade");
  const [platform, setPlatform] = useState<"web" | "android" | "both">("web");
  const [webUrl, setWebUrl] = useState("");
  const [androidUrl, setAndroidUrl] = useState("");
  const [version, setVersion] = useState("1.0.0");
  const [iconUrl, setIconUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [mine, setMine] = useState<CreatorGame[]>([]);
  const [mineStatus, setMineStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [mineError, setMineError] = useState("");

  useEffect(() => {
    if (!ready) return;
    if (!token) {
      setMine([]);
      setMineStatus("idle");
      return;
    }
    let active = true;
    setMineStatus("loading");
    api<CreatorGame[]>("/api/creator/games", token)
      .then((items) => {
        if (active) {
          setMine(items);
          setMineStatus("ready");
          setMineError("");
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setMineStatus("error");
          setMineError(
            error instanceof Error
              ? error.message
              : ar
                ? "تعذر تحميل ألعابك."
                : "Could not load your games.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, [ar, ready, token]);

  async function refreshMine() {
    if (!token) return;
    try {
      const items = await api<CreatorGame[]>("/api/creator/games", token);
      setMine(items);
      setMineStatus("ready");
      setMineError("");
    } catch (error) {
      setMineStatus("error");
      setMineError(
        error instanceof Error
          ? error.message
          : ar
            ? "تعذر تحديث القائمة."
            : "Could not refresh your list.",
      );
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || busy) return;
    setBusy(true);
    try {
      const game = await api<{ slug: string }>("/api/creator/games", token, {
        method: "POST",
        body: JSON.stringify({
          title,
          description,
          category,
          platform,
          webUrl,
          androidUrl,
          version,
          iconUrl,
        }),
      });
      toast.success(
        ar
          ? "تم نشر بيانات اللعبة عبر واجهة NEXORA."
          : "The game listing was published through the NEXORA API.",
      );
      setTitle("");
      setDescription("");
      setWebUrl("");
      setAndroidUrl("");
      setIconUrl("");
      await refreshMine();
      window.location.assign("/games/" + encodeURIComponent(game.slug));
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : ar
            ? "تعذر نشر بيانات اللعبة."
            : "Could not publish the game listing.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (!ready) {
    return (
      <Empty
        title={ar ? "جارٍ التحقق من الحساب" : "Checking account"}
        description={ar ? "نراجع جلسة الدخول." : "Verifying your account session."}
      />
    );
  }

  return (
    <>
      <PageTitle
        title={ar ? "انشر لعبة" : "Publish a game"}
        description={
          ar
            ? "أرسل بيانات لعبة المتصفح أو إصدار أندرويد أو كليهما إلى كتالوج NEXORA."
            : "Submit a browser game, an Android release, or both to the NEXORA catalogue."
        }
      />
      {!user ? (
        <div className="platform-panel">
          <h2>{ar ? "يلزم تسجيل الدخول" : "Sign in required"}</h2>
          <p>
            {ar
              ? "أنشئ حساباً أو سجّل الدخول قبل نشر لعبة."
              : "Create an account or sign in before publishing a game."}
          </p>
          <Link className="button" to="/login">
            {ar ? "تسجيل الدخول" : "Sign in"}
          </Link>
        </div>
      ) : (
        <form className="platform-panel profile-form" onSubmit={submit}>
          <label>
            {ar ? "اسم اللعبة" : "Game title"}
            <input
              required
              minLength={3}
              maxLength={80}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={ar ? "اسم لعبتك" : "My game"}
            />
          </label>
          <label>
            {ar ? "الوصف" : "Description"}
            <textarea
              required
              minLength={20}
              maxLength={4000}
              rows={5}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder={
                ar
                  ? "اشرح أسلوب اللعب والتحكم والميزات."
                  : "Describe gameplay, controls and features."
              }
            />
          </label>
          <label>
            {ar ? "التصنيف" : "Category"}
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              {[
                "Action",
                "Adventure",
                "Arcade",
                "Puzzle",
                "Racing",
                "RPG",
                "Strategy",
                "Other",
              ].map((value) => (
                <option key={value} value={value}>
                  {categoryLabel(value, ar)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {ar ? "المنصة المستهدفة" : "Target platform"}
            <select
              value={platform}
              onChange={(event) => setPlatform(event.target.value as "web" | "android" | "both")}
            >
              <option value="web">{ar ? "لعبة متصفح" : "Browser game"}</option>
              <option value="android">{ar ? "لعبة أندرويد" : "Android game"}</option>
              <option value="both">{ar ? "المتصفح وأندرويد" : "Browser + Android"}</option>
            </select>
          </label>
          {(platform === "web" || platform === "both") && (
            <label>
              {ar ? "رابط تشغيل اللعبة في المتصفح" : "Playable browser URL"}
              <input
                required
                type="url"
                inputMode="url"
                placeholder="https://"
                value={webUrl}
                onChange={(event) => setWebUrl(event.target.value)}
              />
              <small>
                {ar
                  ? "أدخل رابط لعبة HTML5/WebGL مستضافة. ستُفتح داخل إطار معزول."
                  : "Use a hosted HTML5/WebGL game URL. It opens in a sandboxed frame."}
              </small>
            </label>
          )}
          {(platform === "android" || platform === "both") && (
            <label>
              {ar ? "رابط تنزيل APK لأندرويد" : "Android APK download URL"}
              <input
                required
                type="url"
                inputMode="url"
                placeholder="https://"
                value={androidUrl}
                onChange={(event) => setAndroidUrl(event.target.value)}
              />
              <small>
                {ar
                  ? "رابط HTTPS لإصدار تملك حق توزيعه. لا تُرفع الحزمة إلى تخزين NEXORA."
                  : "HTTPS link to a release you control. The package is not uploaded to NEXORA storage."}
              </small>
            </label>
          )}
          <label>
            {ar ? "الإصدار" : "Version"}
            <input
              required
              maxLength={24}
              pattern="[0-9A-Za-z][0-9A-Za-z.+_-]{0,23}"
              value={version}
              onChange={(event) => setVersion(event.target.value)}
            />
          </label>
          <label>
            {ar ? "رابط الأيقونة أو الغلاف (اختياري)" : "Icon or cover image URL (optional)"}
            <input
              type="url"
              placeholder="https://"
              value={iconUrl}
              onChange={(event) => setIconUrl(event.target.value)}
            />
          </label>
          <div className="demo-notice">
            <UploadCloud size={16} />
            {ar
              ? "هذا نموذج روابط وليس رفع ملفات. لا تضف إلا روابط HTTPS لملفات أو ألعاب تملك حق توزيعها."
              : "This form accepts links, not file uploads. Add only HTTPS URLs for games or files you are allowed to distribute."}
          </div>
          <button className="button" type="submit" disabled={busy}>
            {busy ? (ar ? "جارٍ النشر…" : "Publishing…") : ar ? "نشر اللعبة" : "Publish game"}
          </button>
        </form>
      )}
      {mineStatus === "loading" && (
        <p className="tiny">{ar ? "جارٍ تحميل ألعابك…" : "Loading your games…"}</p>
      )}
      {mineStatus === "error" && (
        <div role="alert" className="demo-notice form-error">
          {mineError}
          <button className="button outline small" onClick={() => void refreshMine()}>
            {ar ? "إعادة المحاولة" : "Retry"}
          </button>
        </div>
      )}
      {mineStatus === "ready" && (
        <section className="platform-panel">
          <h2>{ar ? "ألعابك المنشورة" : "Your published games"}</h2>
          {mine.length ? (
            mine.map((game) => (
              <div className="collection-actions" key={game.slug}>
                <b>{game.title}</b>
                <span className="tiny">
                  {ar
                    ? `${game.platform === "web" ? "المتصفح" : game.platform === "android" ? "أندرويد" : "المتصفح وأندرويد"} · الإصدار ${game.version}`
                    : `${game.platform} · v${game.version}`}
                </span>
                <Link to="/games/$slug" params={{ slug: game.slug }}>
                  {ar ? "عرض" : "View"}
                </Link>
              </div>
            ))
          ) : (
            <p className="tiny">
              {ar
                ? "لم تنشر ألعاباً من هذا الحساب بعد."
                : "You have not published any games from this account yet."}
            </p>
          )}
        </section>
      )}
    </>
  );
}

export function CreatorGamePage({ slug }: { slug: string }) {
  const { lang } = useDemo();
  const ar = lang === "ar";
  const [game, setGame] = useState<CreatorGame | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);
    api<CreatorGame>("/api/games/catalog/" + encodeURIComponent(slug))
      .then((item) => {
        if (active) setGame(item);
      })
      .catch(() => {
        if (active) {
          setGame(null);
          setFailed(true);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <Empty
        title={ar ? "جارٍ تحميل اللعبة" : "Loading game"}
        description={
          ar ? "نقرأ معلومات الإصدار المنشور." : "Loading its public release information."
        }
      />
    );
  }
  if (!game) {
    if (failed) return <DetailPage slug={slug} />;
    return (
      <Empty
        title={ar ? "اللعبة غير موجودة" : "Game not found"}
        description={
          ar ? "لا توجد لعبة منشورة بهذا العنوان." : "No published game matches this address."
        }
      />
    );
  }

  return (
    <>
      <PageTitle
        title={game.title}
        description={game.description}
        action={
          <Link to="/games" className="button outline">
            {ar ? "كل الألعاب" : "All games"}
          </Link>
        }
      />
      <div className="platform-panel">
        <div className="collection-actions">
          <span>
            {categoryLabel(game.category, ar)} · {ar ? "الإصدار" : "v"}
            {game.version}
          </span>
          <span>@{game.username}</span>
        </div>
        {game.web_url && (
          <>
            <h2>
              <Globe2 size={18} /> {ar ? "اللعب في المتصفح" : "Play in browser"}
            </h2>
            <div className="game-frame-wrap">
              <iframe
                title={game.title + (ar ? " لعبة متصفح" : " browser game")}
                src={game.web_url}
                sandbox="allow-scripts allow-forms allow-pointer-lock"
                referrerPolicy="no-referrer"
                allow="fullscreen; gamepad"
                allowFullScreen
              />
            </div>
            <p className="tiny">
              {ar
                ? "اللعبة معزولة داخل إطار مقيّد. قد لا تعمل بعض الألعاب التي تتطلب صلاحيات متصفح واسعة."
                : "The game is isolated in a sandbox. Some games requiring unrestricted browser permissions may not work."}
            </p>
            <a
              className="button outline"
              href={game.web_url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink size={15} /> {ar ? "فتح في علامة تبويب جديدة" : "Open in a new tab"}
            </a>
          </>
        )}
        {game.android_url && (
          <div className="platform-panel">
            <h2>
              <Smartphone size={18} /> {ar ? "إصدار أندرويد" : "Android release"}
            </h2>
            <p>
              {ar
                ? `الإصدار ${game.version}. يوفر المطور رابط التنزيل من استضافة HTTPS خارجية.`
                : `Version ${game.version}. Download is provided by the creator through an external HTTPS host.`}
            </p>
            <a
              className="button"
              href={game.android_url}
              target="_blank"
              rel="noopener noreferrer"
              referrerPolicy="no-referrer"
            >
              <Smartphone size={16} /> {ar ? "تنزيل حزمة أندرويد" : "Download Android package"}
            </a>
            <p className="tiny">
              {ar
                ? "لا تفحص NEXORA هذا الملف أو تثبّته. تحقق من الناشر والأذونات ومصدر الملف قبل التعامل معه."
                : "NEXORA does not verify or install this APK. Check its publisher and permissions before installing."}
            </p>
          </div>
        )}
      </div>
    </>
  );
}
