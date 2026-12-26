import { useEffect, useState } from "react";
import { Link, useSearch, useNavigate } from "@tanstack/react-router";
import {
  Search,
  SlidersHorizontal,
  X,
  ArrowUpRight,
  Star,
  Heart,
  Play,
  Download,
  Share2,
  Flag,
  Check,
  Globe2,
  BadgeCheck,
  ChevronLeft,
  Image,
  Gamepad2,
} from "lucide-react";
import { toast } from "sonner";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { filterProjects, formatCount, type Project, type Developer } from "@/lib/catalog";
import {
  getPublicDeveloper,
  getPublicDevelopers,
  getPublicProject,
  getPublicProjects,
  getPublicReviews,
  type ApiReview,
} from "@/lib/nexora-api";
import { ProjectCard, DeveloperCard, AppIcon } from "./cards";
import { PageTitle, DemoNotice, Empty } from "./layout";
import { useDemo } from "./state";
export function Choose({
  value,
  onChange,
  options,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  label: string;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem value={o.value} key={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
export function CatalogPage({
  title,
  type = "all",
  defaultSort = "newest",
  initialCategory = "All",
}: {
  title: string;
  type?: string;
  defaultSort?: string;
  initialCategory?: string;
}) {
  const search = useSearch({ strict: false }) as {
    q?: string;
    category?: string;
    sort?: string;
    page?: number;
    type?: string;
  };
  const navigate = useNavigate();
  const q = search.q ?? "";
  const category = search.category ?? initialCategory;
  const sort = search.sort ?? defaultSort;
  const page = Math.max(1, search.page ?? 1);
  const selectedType = search.type ?? type;
  const [remoteProjects, setRemoteProjects] = useState<Project[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const update = (values: Record<string, string | number | undefined>) =>
    navigate({ to: ".", search: { ...search, ...values } });
  useEffect(() => {
    let active = true;
    setLoadState("loading");
    getPublicProjects({
      q,
      type: selectedType,
      category: category === "All" ? "" : category,
      page: 1,
      limit: 50,
    })
      .then((items) => {
        if (active) {
          setRemoteProjects(items);
          setLoadState("ready");
        }
      })
      .catch(() => {
        if (active) setLoadState("error");
      });
    return () => {
      active = false;
    };
  }, [q, category, selectedType]);
  const filtered = filterProjects(remoteProjects, q, category, selectedType, sort);
  const categories =
    type === "app"
      ? ["All", "Productivity", "Development", "Creativity", "Android", "Web", "Desktop"]
      : type === "project"
        ? ["All", "Developer tools", "Open source", "React", "TypeScript"]
        : ["All", "Action", "Adventure", "Racing", "RPG", "Strategy", "Puzzle", "Arcade"];
  return (
    <>
      <PageTitle
        title={title}
        description="Find independently made games, apps and projects published on NEXORA."
      />
      <div className="catalog-toolbar">
        <div className="search-field">
          <Search size={18} />
          <input
            aria-label="Search projects"
            placeholder="Search games, apps, projects, and creators..."
            value={q}
            onChange={(e) => update({ q: e.target.value, page: 1 })}
          />
          {q && (
            <button
              className="icon-button"
              aria-label="Clear search"
              onClick={() => update({ q: undefined, page: 1 })}
            >
              <X size={16} />
            </button>
          )}
        </div>
        <Choose
          label="Sort projects"
          value={sort}
          onChange={(v) => update({ sort: v, page: 1 })}
          options={[
            { value: "newest", label: "Newest first" },
            { value: "rating", label: "Highest rated" },
          ]}
        />
        {type === "all" && (
          <Choose
            label="Project type"
            value={selectedType}
            onChange={(v) => update({ type: v, page: 1 })}
            options={[
              { value: "all", label: "All project types" },
              { value: "game", label: "Games" },
              { value: "app", label: "Applications" },
              { value: "project", label: "Projects" },
            ]}
          />
        )}
      </div>
      <div className="filter-tabs">
        {categories.map((c) => (
          <button
            key={c}
            className={category === c ? "active" : ""}
            onClick={() => update({ category: c === "All" ? undefined : c, page: 1 })}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="results-heading">
        <span>
          {filtered.length} published projects {q && <>for “{q}”</>}
        </span>
        {(category !== "All" || q || selectedType !== type) && (
          <button
            onClick={() => update({ q: undefined, category: undefined, type: undefined, page: 1 })}
          >
            <X size={12} />
            Clear filters
          </button>
        )}
        <span>
          <Globe2 size={13} /> Live public catalog
        </span>
      </div>
      {loadState === "loading" ? (
        <Empty
          title="Loading the live catalog"
          description="Reading public listings from Cloudflare."
        />
      ) : loadState === "error" ? (
        <Empty
          title="Catalog unavailable"
          description="The public catalog API could not be reached. No sample listings are substituted."
        >
          <button className="button" onClick={() => update({ q, page })}>
            Retry
          </button>
        </Empty>
      ) : filtered.length ? (
        <div className="project-grid catalog-grid">
          {filtered.slice((page - 1) * 8, page * 8).map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
        </div>
      ) : (
        <Empty
          title="No published projects yet"
          description="The catalog shows only real projects that have passed review. There are no public listings matching these filters."
        >
          <button
            className="button"
            onClick={() => update({ q: undefined, category: undefined, type: undefined, page: 1 })}
          >
            Clear all filters
          </button>
        </Empty>
      )}
      {filtered.length > 8 && (
        <div className="pagination">
          <button
            className="button outline small"
            disabled={page === 1}
            onClick={() => update({ page: page - 1 })}
          >
            Previous
          </button>
          <span>
            Page {page} of {Math.ceil(filtered.length / 8)}
          </span>
          <button
            className="button outline small"
            disabled={page >= Math.ceil(filtered.length / 8)}
            onClick={() => update({ page: page + 1 })}
          >
            Next
          </button>
        </div>
      )}
      <DemoNotice />
    </>
  );
}
export function DevelopersPage() {
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<Developer[]>([]);
  const [status, setStatus] = useState("loading");
  useEffect(() => {
    let active = true;
    getPublicDevelopers(query)
      .then((result) => {
        if (active) {
          setItems(result);
          setStatus("ready");
        }
      })
      .catch(() => {
        if (active) setStatus("error");
      });
    return () => {
      active = false;
    };
  }, [query]);
  return (
    <>
      <PageTitle title="Meet the creators" description="Creators with public work on NEXORA." />
      <div className="search-field">
        <Search size={18} />
        <input
          aria-label="Search developers"
          placeholder="Search creators..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      {status === "loading" ? (
        <Empty
          title="Loading creators"
          description="Reading public creator profiles from Cloudflare."
        />
      ) : status === "error" ? (
        <Empty
          title="Creators unavailable"
          description="The creator directory could not be reached."
        />
      ) : items.length ? (
        <div className="developer-grid large">
          {items.map((d) => (
            <DeveloperCard key={d.username} developer={d} />
          ))}
        </div>
      ) : (
        <Empty
          title="No public creators yet"
          description="Creator profiles appear after a creator has at least one approved public project."
        />
      )}
      <DemoNotice />
    </>
  );
}
export function DeveloperPage({ username }: { username: string }) {
  const [profile, setProfile] = useState<{ developer: Developer; projects: Project[] } | null>(
    null,
  );
  const [status, setStatus] = useState("loading");
  const state = useDemo();
  useEffect(() => {
    let active = true;
    getPublicDeveloper(username)
      .then((value) => {
        if (active) {
          setProfile(value);
          setStatus("ready");
        }
      })
      .catch(() => {
        if (active) {
          setProfile(null);
          setStatus("missing");
        }
      });
    return () => {
      active = false;
    };
  }, [username]);
  if (status === "loading")
    return (
      <Empty
        title="Loading creator profile"
        description="Reading the public profile from Cloudflare."
      />
    );
  if (!profile)
    return (
      <Empty
        title="Creator not found"
        description="This creator has no public profile or it could not be loaded."
      />
    );
  const d = profile.developer;
  return (
    <>
      <div className="profile-banner">
        <span>BUILD SOMETHING EXTRAORDINARY.</span>
      </div>
      <div className="profile-head">
        <span className="developer-avatar large">{d.initials}</span>
        <div>
          <h1>
            {d.name}
            <BadgeCheck size={24} />
          </h1>
          <p>@{d.username} · Independent creator</p>
          <p>{d.bio || "No biography supplied."}</p>
        </div>
        <button className="button" onClick={() => state.toggleFollow(d.name)}>
          {state.follows.includes(d.name) ? "Following" : "Follow creator"}
        </button>
      </div>
      <div className="profile-stat-row">
        <span>
          <b>{d.followers}</b> followers
        </span>
        <span>
          <b>{d.projects}</b> projects
        </span>
      </div>
      <h2 className="subheading">Published creations</h2>
      {profile.projects.length ? (
        <div className="project-grid">
          {profile.projects.map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
        </div>
      ) : (
        <Empty
          title="No published creations"
          description="This creator has no public projects available."
        />
      )}
      <DemoNotice />
    </>
  );
}
export function DetailPage({ slug }: { slug: string }) {
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [relatedProjects, setRelatedProjects] = useState<Project[]>([]);
  const [publicReviews, setPublicReviews] = useState<ApiReview[]>([]);
  const [reviewsStatus, setReviewsStatus] = useState<"loading" | "ready" | "error">("loading");
  const [tab, setTab] = useState("Overview");
  const [modal, setModal] = useState("");
  const [text, setText] = useState("");
  const [rating, setRating] = useState(5);
  const [reason, setReason] = useState("");
  const state = useDemo();
  useEffect(() => {
    let active = true;
    setLoading(true);
    getPublicProject(slug)
      .then((item) => {
        if (active) setProject(item);
      })
      .catch(() => {
        if (active) setProject(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);
  useEffect(() => {
    let active = true;
    if (project) {
      getPublicProjects({ type: project.type, limit: 50 })
        .then((items) => {
          if (active)
            setRelatedProjects(items.filter((item) => item.id !== project.id).slice(0, 4));
        })
        .catch(() => {
          if (active) setRelatedProjects([]);
        });
    }
    return () => {
      active = false;
    };
  }, [project?.id, project?.type]);
  useEffect(() => {
    let active = true;
    if (!project) {
      setPublicReviews([]);
      setReviewsStatus("ready");
      return;
    }
    setReviewsStatus("loading");
    getPublicReviews(slug, 1, 50)
      .then((items) => {
        if (active) {
          setPublicReviews(items);
          setReviewsStatus("ready");
        }
      })
      .catch(() => {
        if (active) setReviewsStatus("error");
      });
    return () => {
      active = false;
    };
  }, [project?.id, slug]);
  if (loading)
    return (
      <Empty title="Loading project" description="Reading the published project from Cloudflare." />
    );
  if (!project)
    return (
      <Empty
        title="Project not found"
        description="This project is not publicly published or could not be loaded."
      >
        <Link to="/explore" className="button">
          Explore projects
        </Link>
      </Empty>
    );
  const d = project.developerUsername
    ? { username: project.developerUsername, name: project.developer }
    : null;
  const reviews = state.reviews.filter((r) => r.project === slug);
  return (
    <>
      <div className="breadcrumbs">
        <Link
          to={project.type === "game" ? "/games" : project.type === "app" ? "/apps" : "/projects"}
        >
          <ChevronLeft size={13} />
          {project.type === "game" ? "Games" : project.type === "app" ? "Applications" : "Projects"}
        </Link>
        <span>/</span>
        {project.title}
      </div>
      <div className="detail-cover">
        {project.image ? (
          <img src={project.image} alt={`${project.title} cover`} />
        ) : (
          <AppIcon project={project} />
        )}
        <span className="detail-cover-badge">{project.category}</span>
      </div>
      <div className="detail-header">
        <div>
          <div className="eyebrow">
            INDEPENDENT{" "}
            {project.type === "game" ? "GAME" : project.type === "app" ? "APPLICATION" : "PROJECT"}
          </div>
          <h1>{project.title}</h1>
          <div className="detail-meta">
            {d && (
              <Link to="/developers/$username" params={{ username: d.username }}>
                {d.name}
                <BadgeCheck size={13} />
              </Link>
            )}
            {project.rating === null ? (
              <span className="tiny">No ratings yet</span>
            ) : (
              <span className="rating">
                <Star size={13} fill="currentColor" />
                {project.rating}
              </span>
            )}
            <span>
              {formatCount(project.downloads)} {project.type === "game" ? "plays" : "downloads"}
            </span>
            <span>Version not supplied</span>
          </div>
        </div>
        <div className="detail-actions">
          <button className="button" onClick={() => setModal("availability")}>
            {project.type === "game" ? <Play size={16} /> : <Download size={16} />}{" "}
            {project.type === "game" ? "Play now" : "Download"}
          </button>
          <button
            className={`button outline ${state.favorites.includes(slug) ? "selected" : ""}`}
            aria-label="Add to favorites"
            onClick={() => state.toggleFavorite(slug)}
          >
            <Heart size={16} fill={state.favorites.includes(slug) ? "currentColor" : "none"} />
            {state.favorites.includes(slug) ? "Saved" : "Save"}
          </button>
          <button
            className="icon-button"
            aria-label="Share project"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(window.location.href);
                toast.success("Project link copied.");
              } catch {
                setModal("share");
              }
            }}
          >
            <Share2 size={18} />
          </button>
        </div>
      </div>
      <div className="filter-tabs detail-tabs">
        {["Overview", "Gallery", "Reviews", "Changelog"].map((v) => (
          <button className={tab === v ? "active" : ""} key={v} onClick={() => setTab(v)}>
            {v}
            {v === "Reviews" && <span>{reviews.length + publicReviews.length}</span>}
          </button>
        ))}
      </div>
      <div className="detail-body">
        <div className="detail-main">
          {tab === "Overview" && (
            <>
              <h2>About this {project.type}</h2>
              <p>{project.description}</p>
              <p>
                Published by {project.developer}. This page reflects the creator's public project
                information. A hosted download or playable package is shown only after a verified
                release is attached.
              </p>
              <h3>What makes it special</h3>
              <ul className="feature-list">
                {[
                  "A thoughtfully crafted independent experience",
                  "Designed for exploration and creativity",
                  "A growing community of passionate creators",
                ].map((v) => (
                  <li key={v}>
                    <Check size={16} />
                    {v}
                  </li>
                ))}
              </ul>
              <h3>Tags</h3>
              <div className="tag-list">
                {project.tags.map((tag) => (
                  <Link key={tag} to="/search" search={{ q: tag }}>
                    {tag}
                  </Link>
                ))}
              </div>
            </>
          )}
          {tab === "Gallery" && (
            <>
              <h2>Artwork gallery</h2>
              <p>
                Artwork supplied for this public project. It is not necessarily a gameplay
                screenshot.
              </p>
              {project.image ? (
                <button className="gallery-image" onClick={() => setModal("image")}>
                  <img src={project.image} alt={`${project.title} concept artwork`} />
                  <span>
                    <Image size={15} /> View full image
                  </span>
                </button>
              ) : (
                <Empty
                  title="No screenshots supplied"
                  description="Upload screenshots when publishing a real release."
                />
              )}
            </>
          )}
          {tab === "Reviews" && (
            <>
              <h2>Community reviews</h2>
              <p>
                Public reviews appear after moderator approval. Reviews you save below remain in
                this browser only.
              </p>
              {reviewsStatus === "loading" ? (
                <p className="tiny">Loading approved reviews…</p>
              ) : reviewsStatus === "error" ? (
                <p className="tiny">
                  Could not load public reviews. Local reviews remain available.
                </p>
              ) : publicReviews.length ? (
                publicReviews.map((review) => (
                  <article className="review-card" key={review.id}>
                    <b>
                      {review.displayName} · @{review.username}
                    </b>
                    <span className="rating">{"★".repeat(review.rating)}</span>
                    <p>{review.body}</p>
                    <span className="tiny">
                      {new Date(review.createdAt).toLocaleDateString(
                        state.lang === "ar" ? "ar" : "en",
                      )}
                    </span>
                  </article>
                ))
              ) : (
                <p className="tiny">No public reviews have been approved for this project yet.</p>
              )}
              <h3>Your local review</h3>
              <form
                className="review-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!text.trim()) return;
                  if (reviews.length) {
                    toast.error(
                      "You can add one review per project. Edit your existing review below.",
                    );
                    return;
                  }
                  state.setReviews((prev) => [
                    ...prev,
                    {
                      id: crypto.randomUUID(),
                      project: slug,
                      text: text.trim(),
                      rating,
                      helpful: 0,
                    },
                  ]);
                  setText("");
                  toast.success("Review saved in this browser.");
                }}
              >
                <div className="star-selector">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      type="button"
                      aria-label={`Rate ${n} stars`}
                      key={n}
                      onClick={() => setRating(n)}
                      className={rating >= n ? "selected" : ""}
                    >
                      <Star size={22} fill={rating >= n ? "currentColor" : "none"} />
                    </button>
                  ))}
                </div>
                <textarea
                  aria-label="Write a review"
                  placeholder="Share your experience..."
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  required
                  minLength={3}
                />
                <button className="button small">Save local review</button>
              </form>
              {reviews.map((r) => (
                <article className="review-card" key={r.id}>
                  <b>You · This browser</b>
                  <span className="rating">{"★".repeat(r.rating)}</span>
                  <p>{r.text}</p>
                  <div>
                    <button
                      onClick={() => {
                        const next = window.prompt("Edit your review", r.text);
                        if (next?.trim())
                          state.setReviews((prev) =>
                            prev.map((x) => (x.id === r.id ? { ...x, text: next.trim() } : x)),
                          );
                      }}
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => state.setReviews((prev) => prev.filter((x) => x.id !== r.id))}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </>
          )}
          {tab === "Changelog" && (
            <>
              <h2>Release history</h2>
              <span className="tiny">
                {new Date(project.date).toLocaleDateString(state.lang === "ar" ? "ar" : "en", {
                  dateStyle: "long",
                })}
              </span>
              <p>No versioned release notes have been published for this project.</p>
            </>
          )}
        </div>
        <aside className="detail-sidebar">
          <h3>Project information</h3>
          {[
            ["Developer", project.developer],
            ["Version", "Not supplied"],
            [
              "Platform",
              project.tags.includes("Android")
                ? "Android"
                : project.tags.includes("Desktop")
                  ? "Desktop"
                  : "Web browser",
            ],
            ["Released", project.date],
            ["License", "Not supplied"],
            ["Availability", "Public project page"],
          ].map(([k, v]) => (
            <div className="info-row" key={k}>
              <span>{k}</span>
              <b>{v}</b>
            </div>
          ))}
          <button className="report-link" onClick={() => setModal("report")}>
            <Flag size={13} />
            Report this project
          </button>
          <button
            className="button outline small"
            onClick={() => {
              if (!state.collections.length) {
                toast.error("Create a collection first in your library.");
                return;
              }
              setModal("collection");
            }}
          >
            Add to collection
          </button>
        </aside>
      </div>
      {relatedProjects.length > 0 && (
        <>
          <h2 className="subheading">More to discover</h2>
          <div className="project-grid">
            {relatedProjects.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        </>
      )}
      <DemoNotice />
      <Dialog open={!!modal} onOpenChange={(open) => !open && setModal("")}>
        <DialogContent>
          <DialogTitle>
            {modal === "availability"
              ? project.type === "game"
                ? "Game package not connected"
                : "Release not connected"
              : modal === "report"
                ? "Report project"
                : modal === "collection"
                  ? "Choose a collection"
                  : modal === "image"
                    ? "Concept artwork"
                    : "Share project"}
          </DialogTitle>
          <DialogDescription>
            {modal === "availability"
              ? "A public project page is available, but no verified release package is attached. Hosted downloads and game execution are not enabled yet."
              : modal === "report"
                ? "Reports are not yet delivered to moderators because account and moderation services are not connected."
                : modal === "collection"
                  ? "Add this project to a collection saved in this browser."
                  : modal === "image"
                    ? "Artwork attached to the public project record."
                    : "Copy this address to share the listing."}
          </DialogDescription>
          {modal === "availability" && (
            <Link to="/documentation" className="button outline">
              Read publishing documentation
            </Link>
          )}
          {modal === "image" && (
            <img className="modal-art" src={project.image} alt={`${project.title} artwork`} />
          )}{" "}
          {modal === "report" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                toast.success("Report noted locally; it has not been sent to moderation.");
                setModal("");
              }}
            >
              <textarea
                aria-label="Report reason"
                required
                minLength={10}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Describe the issue..."
              />
              <button className="button">Record demo report</button>
            </form>
          )}
          {modal === "collection" &&
            state.collections.map((c) => (
              <button
                className="button outline"
                key={c.id}
                onClick={() => {
                  state.setCollections((prev) =>
                    prev.map((x) =>
                      x.id === c.id ? { ...x, items: [...new Set([...x.items, slug])] } : x,
                    ),
                  );
                  toast.success(`Added to ${c.name} for this session.`);
                  setModal("");
                }}
              >
                {c.name}
              </button>
            ))}
          {modal === "share" && (
            <input
              readOnly
              aria-label="Project link"
              value={typeof window !== "undefined" ? window.location.href : ""}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
