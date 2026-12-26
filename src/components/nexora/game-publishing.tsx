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
import { getPublicProjects } from "@/lib/nexora-api";
import type { Project } from "@/lib/catalog";
import { NEXORA_API_URL } from "@/lib/nexora-api";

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

async function api<T>(path: string, token?: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set("Accept", "application/json");
  if (init?.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(NEXORA_API_URL + path, { ...init, headers, credentials: "omit" });
  const result = await response.json();
  if (!response.ok || !result.ok) throw new Error(result.error?.message || "Request failed.");
  return result.data as T;
}

export function GamesHubPage() {
  const [games, setGames] = useState<CreatorGame[]>([]);
  const [legacyGames, setLegacyGames] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    Promise.all([
      api<CreatorGame[]>("/api/games/catalog"),
      getPublicProjects({ type: "game", limit: 50 }),
    ])
      .then(([items, projects]) => {
        if (active) {
          setGames(items);
          setLegacyGames(projects);
        }
      })
      .catch(() => {
        if (active) toast.error("Could not load all game listings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  return (
    <>
      <PageTitle
        title="Games marketplace"
        description="Discover browser games and Android releases published by independent creators."
        action={
          <Link className="button" to="/submit-game">
            <Plus size={16} /> Submit a game
          </Link>
        }
      />
      <div className="platform-panel">
        <div className="collection-actions">
          <b>
            <Globe2 size={17} /> Browser games
          </b>
          <span className="tiny">Play in a sandboxed frame</span>
        </div>
        <div className="collection-actions">
          <b>
            <Smartphone size={17} /> Android games
          </b>
          <span className="tiny">Download release packages from the creator</span>
        </div>
      </div>
      {loading ? (
        <Empty title="Loading games" description="Reading the public creator-game catalogue." />
      ) : games.length ? (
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
                  <span className="tiny">{game.category}</span>
                  <span className="tiny">v{game.version}</span>
                </div>
                <h3>{game.title}</h3>
                <p>{game.description}</p>
                <div className="tag-list">
                  {(game.platform === "both"
                    ? ["Browser", "Android"]
                    : [game.platform === "web" ? "Browser" : "Android"]
                  ).map((x) => (
                    <span key={x}>{x}</span>
                  ))}
                </div>
                <div className="collection-actions">
                  <span className="tiny">by @{game.username || "creator"}</span>
                  <Link className="button small" to="/games/$slug" params={{ slug: game.slug }}>
                    Open game
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <Empty
          title="No creator games published yet"
          description="Be the first to publish a browser game or an Android release on NEXORA."
        >
          <Link className="button" to="/submit-game">
            Submit the first game
          </Link>
        </Empty>
      )}
      {legacyGames.length > 0 && (
        <section>
          <h2 className="subheading">Other published NEXORA games</h2>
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
                  Open project page
                </Link>
              </article>
            ))}
          </div>
        </section>
      )}
      <div className="demo-notice">
        <ShieldCheck size={16} /> Browser games run in a restricted iframe. Android APKs are
        downloaded from HTTPS links; NEXORA does not install or execute APK files.
      </div>
    </>
  );
}

export function SubmitGamePage() {
  const [token] = useState(() =>
    typeof window === "undefined" ? "" : sessionStorage.getItem("nexora_token") || "",
  );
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
  async function loadMine() {
    if (!token) return;
    try {
      setMine(await api<CreatorGame[]>("/api/creator/games", token));
    } catch {
      /* sign-in may have expired */
    }
  }
  useEffect(() => {
    void loadMine();
  }, [token]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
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
      toast.success("Your game is now listed in the NEXORA marketplace.");
      setTitle("");
      setDescription("");
      setWebUrl("");
      setAndroidUrl("");
      setIconUrl("");
      await loadMine();
      window.location.assign("/games/" + game.slug);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not publish this game.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageTitle
        title="Publish a game"
        description="List a browser game, an Android release, or both under your creator account."
      />
      {!token ? (
        <div className="platform-panel">
          <h2>Sign in required</h2>
          <p>Create an account or sign in before publishing a game.</p>
          <Link className="button" to="/login">
            Sign in
          </Link>
        </div>
      ) : (
        <form className="platform-panel profile-form" onSubmit={submit}>
          <label>
            Game title
            <input
              required
              minLength={3}
              maxLength={80}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="My awesome game"
            />
          </label>
          <label>
            Description
            <textarea
              required
              minLength={20}
              maxLength={4000}
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe gameplay, controls and features."
            />
          </label>
          <label>
            Category
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {[
                "Action",
                "Adventure",
                "Arcade",
                "Puzzle",
                "Racing",
                "RPG",
                "Strategy",
                "Other",
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Target platform
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value as "web" | "android" | "both")}
            >
              <option value="web">Browser game</option>
              <option value="android">Android game</option>
              <option value="both">Browser + Android</option>
            </select>
          </label>
          {(platform === "web" || platform === "both") && (
            <label>
              Playable browser URL
              <input
                required
                type="url"
                inputMode="url"
                placeholder="https://your-game.example"
                value={webUrl}
                onChange={(e) => setWebUrl(e.target.value)}
              />
              <small>Use a hosted HTML5/WebGL game URL. It will open in a sandboxed frame.</small>
            </label>
          )}
          {(platform === "android" || platform === "both") && (
            <label>
              Android APK download URL
              <input
                required
                type="url"
                inputMode="url"
                placeholder="https://downloads.example/game.apk"
                value={androidUrl}
                onChange={(e) => setAndroidUrl(e.target.value)}
              />
              <small>
                HTTPS link to a release you control. The package is not uploaded to NEXORA storage.
              </small>
            </label>
          )}
          <label>
            Version
            <input
              required
              maxLength={24}
              pattern="[0-9A-Za-z][0-9A-Za-z.+_-]{0,23}"
              value={version}
              onChange={(e) => setVersion(e.target.value)}
            />
          </label>
          <label>
            Icon or cover image URL (optional)
            <input
              type="url"
              placeholder="https://"
              value={iconUrl}
              onChange={(e) => setIconUrl(e.target.value)}
            />
          </label>
          <div className="demo-notice">
            <UploadCloud size={16} /> Only HTTPS URLs are accepted. Do not link to files you do not
            own or have permission to distribute.
          </div>
          <button className="button" type="submit" disabled={busy}>
            {busy ? "Publishing…" : "Publish game"}
          </button>
        </form>
      )}
      {mine.length > 0 && (
        <section className="platform-panel">
          <h2>Your published games</h2>
          {mine.map((game) => (
            <div className="collection-actions" key={game.slug}>
              <b>{game.title}</b>
              <span className="tiny">
                {game.platform} · v{game.version}
              </span>
              <Link to="/games/$slug" params={{ slug: game.slug }}>
                View
              </Link>
            </div>
          ))}
        </section>
      )}
    </>
  );
}

export function CreatorGamePage({ slug }: { slug: string }) {
  const [game, setGame] = useState<CreatorGame | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    api<CreatorGame>("/api/games/catalog/" + encodeURIComponent(slug))
      .then((item) => {
        if (active) setGame(item);
      })
      .catch(() => {
        if (active) setGame(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);
  if (loading)
    return <Empty title="Loading game" description="Loading its public release information." />;
  if (!game) return <DetailPage slug={slug} />;
  return (
    <>
      <PageTitle
        title={game.title}
        description={game.description}
        action={
          <Link to="/games" className="button outline">
            All games
          </Link>
        }
      />
      <div className="platform-panel">
        <div className="collection-actions">
          <span>
            {game.category} · v{game.version}
          </span>
          <span>by @{game.username}</span>
        </div>
        {game.web_url && (
          <>
            <h2>
              <Globe2 size={18} /> Play in browser
            </h2>
            <div className="game-frame-wrap">
              <iframe
                title={game.title + " browser game"}
                src={game.web_url}
                sandbox="allow-scripts allow-forms allow-pointer-lock"
                referrerPolicy="no-referrer"
                allow="fullscreen; gamepad"
                allowFullScreen
              />
            </div>
            <p className="tiny">
              The game is isolated in a sandbox. Some games requiring unrestricted browser
              permissions may not work.
            </p>
            <a
              className="button outline"
              href={game.web_url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink size={15} /> Open in a new tab
            </a>
          </>
        )}
        {game.android_url && (
          <div className="platform-panel">
            <h2>
              <Smartphone size={18} /> Android release
            </h2>
            <p>
              Version {game.version}. Download is provided by the creator through an external HTTPS
              host.
            </p>
            <a
              className="button"
              href={game.android_url}
              target="_blank"
              rel="noopener noreferrer"
              referrerPolicy="no-referrer"
            >
              <Smartphone size={16} /> Download Android package
            </a>
            <p className="tiny">
              NEXORA does not verify or install this APK. Check its publisher and permissions before
              installing.
            </p>
          </div>
        )}
      </div>
    </>
  );
}
