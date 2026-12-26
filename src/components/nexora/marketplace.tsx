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

function detailTabLabel(value: string, ar: boolean) {
  if (!ar) return value;
  const labels: Record<string, string> = {
    Overview: "نظرة عامة",
    Gallery: "المعرض",
    Reviews: "التقييمات",
    Changelog: "سجل الإصدارات",
  };
  return labels[value] ?? value;
}

function categoryText(value: string, ar: boolean) {
  if (!ar) return value;
  const labels: Record<string, string> = {
    All: "الكل",
    Action: "أكشن",
    Adventure: "مغامرات",
    Racing: "سباقات",
    RPG: "لعب أدوار",
    Strategy: "استراتيجية",
    Puzzle: "ألغاز",
    Arcade: "أركيد",
    Productivity: "إنتاجية",
    Development: "تطوير",
    Creativity: "إبداع",
    Android: "أندرويد",
    Web: "ويب",
    Desktop: "سطح المكتب",
    "Developer tools": "أدوات المطورين",
    "Open source": "مفتوح المصدر",
    React: "React",
    TypeScript: "TypeScript",
  };
  return labels[value] ?? value;
}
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
  const { lang } = useDemo();
  const ar = lang === "ar";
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
        description={
          ar
            ? "اكتشف الألعاب والتطبيقات والمشاريع المستقلة المنشورة على NEXORA."
            : "Find independently made games, apps and projects published on NEXORA."
        }
      />
      <div className="catalog-toolbar">
        <div className="search-field">
          <Search size={18} />
          <input
            aria-label={ar ? "البحث في المشاريع" : "Search projects"}
            placeholder={
              ar
                ? "ابحث عن ألعاب وتطبيقات ومشاريع ومطورين..."
                : "Search games, apps, projects, and creators..."
            }
            value={q}
            onChange={(e) => update({ q: e.target.value, page: 1 })}
          />
          {q && (
            <button
              className="icon-button"
              aria-label={ar ? "مسح البحث" : "Clear search"}
              onClick={() => update({ q: undefined, page: 1 })}
            >
              <X size={16} />
            </button>
          )}
        </div>
        <Choose
          label={ar ? "ترتيب المشاريع" : "Sort projects"}
          value={sort}
          onChange={(v) => update({ sort: v, page: 1 })}
          options={[
            { value: "newest", label: ar ? "الأحدث أولاً" : "Newest first" },
            { value: "rating", label: ar ? "الأعلى تقييماً" : "Highest rated" },
          ]}
        />
        {type === "all" && (
          <Choose
            label={ar ? "نوع المشروع" : "Project type"}
            value={selectedType}
            onChange={(v) => update({ type: v, page: 1 })}
            options={[
              { value: "all", label: ar ? "كل أنواع المشاريع" : "All project types" },
              { value: "game", label: ar ? "ألعاب" : "Games" },
              { value: "app", label: ar ? "تطبيقات" : "Applications" },
              { value: "project", label: ar ? "مشاريع" : "Projects" },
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
            {categoryText(c, ar)}
          </button>
        ))}
      </div>
      <div className="results-heading">
        <span>
          {ar
            ? `${filtered.length} مشروعاً منشوراً${q ? ` عن “${q}”` : ""}`
            : `${filtered.length} published projects${q ? ` for “${q}”` : ""}`}
        </span>
        {(category !== "All" || q || selectedType !== type) && (
          <button
            onClick={() => update({ q: undefined, category: undefined, type: undefined, page: 1 })}
          >
            <X size={12} />
            {ar ? "مسح عوامل التصفية" : "Clear filters"}
          </button>
        )}
        <span>
          <Globe2 size={13} /> {ar ? "الكتالوج العام المباشر" : "Live public catalog"}
        </span>
      </div>
      {loadState === "loading" ? (
        <Empty
          title={ar ? "جارٍ تحميل الكتالوج المباشر" : "Loading the live catalog"}
          description={
            ar ? "نقرأ القوائم العامة من Cloudflare." : "Reading public listings from Cloudflare."
          }
        />
      ) : loadState === "error" ? (
        <Empty
          title={ar ? "الكتالوج غير متاح" : "Catalog unavailable"}
          description={
            ar
              ? "تعذر الوصول إلى API الكتالوج العام. لن نعرض قوائم تجريبية بدلاً منها."
              : "The public catalog API could not be reached. No sample listings are substituted."
          }
        >
          <button className="button" onClick={() => update({ q, page })}>
            {ar ? "إعادة المحاولة" : "Retry"}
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
          title={ar ? "لا توجد مشاريع منشورة بعد" : "No published projects yet"}
          description={
            ar
              ? "يعرض الكتالوج المشاريع الحقيقية فقط. لا توجد قوائم عامة تطابق عوامل التصفية الحالية."
              : "The catalog shows only real projects that have passed review. There are no public listings matching these filters."
          }
        >
          <button
            className="button"
            onClick={() => update({ q: undefined, category: undefined, type: undefined, page: 1 })}
          >
            {ar ? "مسح كل عوامل التصفية" : "Clear all filters"}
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
            {ar ? "السابق" : "Previous"}
          </button>
          <span>
            {ar
              ? `الصفحة ${page} من ${Math.ceil(filtered.length / 8)}`
              : `Page ${page} of ${Math.ceil(filtered.length / 8)}`}
          </span>
          <button
            className="button outline small"
            disabled={page >= Math.ceil(filtered.length / 8)}
            onClick={() => update({ page: page + 1 })}
          >
            {ar ? "التالي" : "Next"}
          </button>
        </div>
      )}
      <DemoNotice />
    </>
  );
}
export function DevelopersPage() {
  const { lang } = useDemo();
  const ar = lang === "ar";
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
      <PageTitle
        title={ar ? "تعرّف على المبدعين" : "Meet the creators"}
        description={
          ar
            ? "المبدعون الذين لديهم أعمال عامة على NEXORA."
            : "Creators with public work on NEXORA."
        }
      />
      <div className="search-field">
        <Search size={18} />
        <input
          aria-label={ar ? "البحث عن المطورين" : "Search developers"}
          placeholder={ar ? "ابحث عن المبدعين..." : "Search creators..."}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      {status === "loading" ? (
        <Empty
          title={ar ? "جارٍ تحميل المبدعين" : "Loading creators"}
          description={
            ar
              ? "نقرأ ملفات المبدعين العامة من Cloudflare."
              : "Reading public creator profiles from Cloudflare."
          }
        />
      ) : status === "error" ? (
        <Empty
          title={ar ? "قائمة المبدعين غير متاحة" : "Creators unavailable"}
          description={
            ar ? "تعذر الوصول إلى دليل المبدعين." : "The creator directory could not be reached."
          }
        />
      ) : items.length ? (
        <div className="developer-grid large">
          {items.map((d) => (
            <DeveloperCard key={d.username} developer={d} />
          ))}
        </div>
      ) : (
        <Empty
          title={ar ? "لا يوجد مبدعون عامون بعد" : "No public creators yet"}
          description={
            ar
              ? "تظهر ملفات المبدعين بعد نشر مشروع عام واحد على الأقل واعتماده."
              : "Creator profiles appear after a creator has at least one approved public project."
          }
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
  const ar = state.lang === "ar";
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
        title={ar ? "جارٍ تحميل ملف المبدع" : "Loading creator profile"}
        description={
          ar ? "نقرأ الملف العام من Cloudflare." : "Reading the public profile from Cloudflare."
        }
      />
    );
  if (!profile)
    return (
      <Empty
        title={ar ? "لم يتم العثور على المبدع" : "Creator not found"}
        description={
          ar
            ? "لا يملك هذا المبدع ملفاً عاماً أو تعذر تحميله."
            : "This creator has no public profile or it could not be loaded."
        }
      />
    );
  const d = profile.developer;
  return (
    <>
      <div className="profile-banner">
        <span>{ar ? "اصنع شيئاً يستحق الاكتشاف." : "BUILD SOMETHING EXTRAORDINARY."}</span>
      </div>
      <div className="profile-head">
        <span className="developer-avatar large">{d.initials}</span>
        <div>
          <h1>
            {d.name}
            <BadgeCheck size={24} />
          </h1>
          <p>
            @{d.username} · {ar ? "مبدع مستقل" : "Independent creator"}
          </p>
          <p>{d.bio || (ar ? "لم يضف المبدع نبذة بعد." : "No biography supplied.")}</p>
        </div>
        <button className="button" onClick={() => state.toggleFollow(d.name)}>
          {state.follows.includes(d.name)
            ? ar
              ? "تتابعه (محلياً)"
              : "Following (local)"
            : ar
              ? "متابعة المبدع"
              : "Follow creator"}
        </button>
      </div>
      <div className="profile-stat-row">
        <span>
          <b>{d.followers}</b> {ar ? "متابعاً" : "followers"}
        </span>
        <span>
          <b>{d.projects}</b> {ar ? "مشروعاً" : "projects"}
        </span>
      </div>
      <h2 className="subheading">{ar ? "الأعمال المنشورة" : "Published creations"}</h2>
      {profile.projects.length ? (
        <div className="project-grid">
          {profile.projects.map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
        </div>
      ) : (
        <Empty
          title={ar ? "لا توجد أعمال منشورة" : "No published creations"}
          description={
            ar
              ? "لا توجد مشاريع عامة متاحة لهذا المبدع."
              : "This creator has no public projects available."
          }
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
  const ar = state.lang === "ar";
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
      <Empty
        title={ar ? "جارٍ تحميل المشروع" : "Loading project"}
        description={
          ar
            ? "نقرأ المشروع المنشور من Cloudflare."
            : "Reading the published project from Cloudflare."
        }
      />
    );
  if (!project)
    return (
      <Empty
        title={ar ? "لم يتم العثور على المشروع" : "Project not found"}
        description={
          ar
            ? "هذا المشروع غير منشور للعامة أو تعذر تحميله."
            : "This project is not publicly published or could not be loaded."
        }
      >
        <Link to="/explore" className="button">
          {ar ? "استكشف المشاريع" : "Explore projects"}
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
          {project.type === "game"
            ? ar
              ? "الألعاب"
              : "Games"
            : project.type === "app"
              ? ar
                ? "التطبيقات"
                : "Applications"
              : ar
                ? "المشاريع"
                : "Projects"}
        </Link>
        <span>/</span>
        {project.title}
      </div>
      <div className="detail-cover">
        {project.image ? (
          <img src={project.image} alt={ar ? `غلاف ${project.title}` : `${project.title} cover`} />
        ) : (
          <AppIcon project={project} />
        )}
        <span className="detail-cover-badge">{project.category}</span>
      </div>
      <div className="detail-header">
        <div>
          <div className="eyebrow">
            {ar ? "مستقل · " : "INDEPENDENT · "}
            {project.type === "game"
              ? ar
                ? "لعبة"
                : "GAME"
              : project.type === "app"
                ? ar
                  ? "تطبيق"
                  : "APPLICATION"
                : ar
                  ? "مشروع"
                  : "PROJECT"}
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
              <span className="tiny">{ar ? "لا توجد تقييمات بعد" : "No ratings yet"}</span>
            ) : (
              <span className="rating">
                <Star size={13} fill="currentColor" />
                {project.rating}
              </span>
            )}
            <span>
              {formatCount(project.downloads)}{" "}
              {project.type === "game" ? (ar ? "مرة لعب" : "plays") : ar ? "تنزيلاً" : "downloads"}
            </span>
            <span>{ar ? "لم يحدد الإصدار" : "Version not supplied"}</span>
          </div>
        </div>
        <div className="detail-actions">
          <button className="button" onClick={() => setModal("availability")}>
            {project.type === "game" ? <Play size={16} /> : <Download size={16} />}{" "}
            {project.type === "game" ? (ar ? "العب الآن" : "Play now") : ar ? "تنزيل" : "Download"}
          </button>
          <button
            className={`button outline ${state.favorites.includes(slug) ? "selected" : ""}`}
            aria-label={ar ? "إضافة إلى المفضلة" : "Add to favorites"}
            onClick={() => state.toggleFavorite(slug)}
          >
            <Heart size={16} fill={state.favorites.includes(slug) ? "currentColor" : "none"} />
            {state.favorites.includes(slug)
              ? ar
                ? "محفوظ محلياً"
                : "Saved locally"
              : ar
                ? "حفظ محلي"
                : "Save locally"}
          </button>
          <button
            className="icon-button"
            aria-label={ar ? "مشاركة المشروع" : "Share project"}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(window.location.href);
                toast.success(ar ? "تم نسخ رابط المشروع." : "Project link copied.");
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
            {detailTabLabel(v, ar)}
            {v === "Reviews" && <span>{reviews.length + publicReviews.length}</span>}
          </button>
        ))}
      </div>
      <div className="detail-body">
        <div className="detail-main">
          {tab === "Overview" && (
            <>
              <h2>
                {ar
                  ? project.type === "game"
                    ? "عن هذه اللعبة"
                    : project.type === "app"
                      ? "عن هذا التطبيق"
                      : "عن هذا المشروع"
                  : `About this ${project.type}`}
              </h2>
              <p>{project.description}</p>
              <p>
                {ar
                  ? `نشره ${project.developer}. تعرض هذه الصفحة معلومات المشروع العامة التي وفرها صاحبه. لا يظهر ملف تشغيل أو تنزيل مستضاف إلا بعد إرفاق إصدار موثّق.`
                  : `Published by ${project.developer}. This page reflects the creator's public project information. A hosted download or playable package is shown only after a verified release is attached.`}
              </p>
              <h3>{ar ? "وسوم المشروع" : "Project tags"}</h3>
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
              <h2>{ar ? "معرض الصور" : "Artwork gallery"}</h2>
              <p>
                {ar
                  ? "صور أرفقها صاحب المشروع، وقد لا تكون لقطات مباشرة من اللعب."
                  : "Artwork supplied for this public project. It is not necessarily a gameplay screenshot."}
              </p>
              {project.image ? (
                <button className="gallery-image" onClick={() => setModal("image")}>
                  <img
                    src={project.image}
                    alt={ar ? `صورة مرفقة لـ ${project.title}` : `${project.title} concept artwork`}
                  />
                  <span>
                    <Image size={15} /> {ar ? "عرض الصورة كاملة" : "View full image"}
                  </span>
                </button>
              ) : (
                <Empty
                  title={ar ? "لم تُرفق لقطات شاشة" : "No screenshots supplied"}
                  description={
                    ar
                      ? "يمكن إرفاق لقطات شاشة عند نشر إصدار فعلي."
                      : "Upload screenshots when publishing a real release."
                  }
                />
              )}
            </>
          )}
          {tab === "Reviews" && (
            <>
              <h2>{ar ? "تقييمات المجتمع" : "Community reviews"}</h2>
              <p>
                {ar
                  ? "تظهر التقييمات العامة بعد اعتمادها. التقييم الذي تحفظه أدناه يبقى في جلسة هذا المتصفح فقط ولا يُرسل إلى الخادم."
                  : "Public reviews appear after moderator approval. Reviews you save below remain in this browser session and are not sent to the server."}
              </p>
              {reviewsStatus === "loading" ? (
                <p className="tiny">
                  {ar ? "جارٍ تحميل التقييمات المعتمدة…" : "Loading approved reviews…"}
                </p>
              ) : reviewsStatus === "error" ? (
                <p className="tiny">
                  {ar
                    ? "تعذر تحميل التقييمات العامة. ما زالت التقييمات المحلية متاحة."
                    : "Could not load public reviews. Local reviews remain available."}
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
                <p className="tiny">
                  {ar
                    ? "لم تُعتمد تقييمات عامة لهذا المشروع بعد."
                    : "No public reviews have been approved for this project yet."}
                </p>
              )}
              <h3>{ar ? "تقييمك المحلي" : "Your local review"}</h3>
              <form
                className="review-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!text.trim()) return;
                  if (reviews.length) {
                    toast.error(
                      ar
                        ? "يمكنك إضافة تقييم واحد لكل مشروع. حرّر تقييمك الحالي أدناه."
                        : "You can add one review per project. Edit your existing review below.",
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
                  toast.success(
                    ar
                      ? "حُفظ التقييم في جلسة هذا المتصفح فقط."
                      : "Review saved in this browser session only.",
                  );
                }}
              >
                <div className="star-selector">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      type="button"
                      aria-label={ar ? `قيّم بـ ${n} نجوم` : `Rate ${n} stars`}
                      key={n}
                      onClick={() => setRating(n)}
                      className={rating >= n ? "selected" : ""}
                    >
                      <Star size={22} fill={rating >= n ? "currentColor" : "none"} />
                    </button>
                  ))}
                </div>
                <textarea
                  aria-label={ar ? "اكتب تقييماً" : "Write a review"}
                  placeholder={ar ? "شارك تجربتك..." : "Share your experience..."}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  required
                  minLength={3}
                />
                <button className="button small">
                  {ar ? "حفظ التقييم محلياً" : "Save local review"}
                </button>
              </form>
              {reviews.map((r) => (
                <article className="review-card" key={r.id}>
                  <b>{ar ? "أنت · هذه الجلسة" : "You · This browser session"}</b>
                  <span className="rating">{"★".repeat(r.rating)}</span>
                  <p>{r.text}</p>
                  <div>
                    <button
                      onClick={() => {
                        const next = window.prompt(ar ? "حرّر تقييمك" : "Edit your review", r.text);
                        if (next?.trim())
                          state.setReviews((prev) =>
                            prev.map((x) => (x.id === r.id ? { ...x, text: next.trim() } : x)),
                          );
                      }}
                    >
                      {ar ? "تعديل" : "Edit"}
                    </button>
                    <button
                      onClick={() => state.setReviews((prev) => prev.filter((x) => x.id !== r.id))}
                    >
                      {ar ? "حذف" : "Delete"}
                    </button>
                  </div>
                </article>
              ))}
            </>
          )}
          {tab === "Changelog" && (
            <>
              <h2>{ar ? "سجل الإصدارات" : "Release history"}</h2>
              <span className="tiny">
                {new Date(project.date).toLocaleDateString(state.lang === "ar" ? "ar" : "en", {
                  dateStyle: "long",
                })}
              </span>
              <p>
                {ar
                  ? "لم تُنشر ملاحظات إصدار لهذا المشروع بعد."
                  : "No versioned release notes have been published for this project."}
              </p>
            </>
          )}
        </div>
        <aside className="detail-sidebar">
          <h3>{ar ? "معلومات المشروع" : "Project information"}</h3>
          {[
            [ar ? "المطور" : "Developer", project.developer],
            [ar ? "الإصدار" : "Version", ar ? "لم يحدد" : "Not supplied"],
            [
              ar ? "المنصة" : "Platform",
              project.tags.includes("Android")
                ? "Android"
                : project.tags.includes("Desktop")
                  ? ar
                    ? "سطح المكتب"
                    : "Desktop"
                  : ar
                    ? "متصفح الويب"
                    : "Web browser",
            ],
            [ar ? "تاريخ النشر" : "Released", project.date],
            [ar ? "الترخيص" : "License", ar ? "لم يحدد" : "Not supplied"],
            [ar ? "التوفر" : "Availability", ar ? "صفحة مشروع عامة" : "Public project page"],
          ].map(([k, v]) => (
            <div className="info-row" key={k}>
              <span>{k}</span>
              <b>{v}</b>
            </div>
          ))}
          <button className="report-link" onClick={() => setModal("report")}>
            <Flag size={13} />
            {ar ? "الإبلاغ عن المشروع" : "Report this project"}
          </button>
          <button
            className="button outline small"
            onClick={() => {
              if (!state.collections.length) {
                toast.error(
                  ar
                    ? "أنشئ مجموعة أولاً في مكتبتك."
                    : "Create a collection first in your library.",
                );
                return;
              }
              setModal("collection");
            }}
          >
            {ar ? "إضافة إلى مجموعة محلية" : "Add to local collection"}
          </button>
        </aside>
      </div>
      {relatedProjects.length > 0 && (
        <>
          <h2 className="subheading">{ar ? "المزيد لاكتشافه" : "More to discover"}</h2>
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
                ? ar
                  ? "ملف تشغيل اللعبة غير مرتبط"
                  : "Game package not connected"
                : ar
                  ? "الإصدار غير مرتبط"
                  : "Release not connected"
              : modal === "report"
                ? ar
                  ? "الإبلاغ عن المشروع"
                  : "Report project"
                : modal === "collection"
                  ? ar
                    ? "اختر مجموعة"
                    : "Choose a collection"
                  : modal === "image"
                    ? ar
                      ? "الصورة المرفقة"
                      : "Concept artwork"
                    : ar
                      ? "مشاركة المشروع"
                      : "Share project"}
          </DialogTitle>
          <DialogDescription>
            {modal === "availability"
              ? ar
                ? "صفحة المشروع عامة، لكن لا يوجد ملف إصدار موثّق مرفق. استضافة التنزيلات وتشغيل ملفات اللعبة من NEXORA غير متاحين حالياً."
                : "A public project page is available, but no verified release package is attached. Hosted downloads and game execution are not enabled yet."
              : modal === "report"
                ? ar
                  ? "لا تُرسل البلاغات إلى المشرفين بعد؛ سير عمل الإشراف لم يُربط بعد."
                  : "Reports are not delivered to moderators yet; the moderation workflow is not connected."
                : modal === "collection"
                  ? ar
                    ? "أضف المشروع إلى مجموعة محفوظة في جلسة هذا المتصفح."
                    : "Add this project to a collection saved in this browser session."
                  : modal === "image"
                    ? ar
                      ? "الصورة المرفقة بسجل المشروع العام."
                      : "Artwork attached to the public project record."
                    : ar
                      ? "انسخ هذا العنوان لمشاركة صفحة المشروع."
                      : "Copy this address to share the listing."}
          </DialogDescription>
          {modal === "availability" && (
            <Link to="/documentation" className="button outline">
              {ar ? "اقرأ دليل النشر" : "Read publishing documentation"}
            </Link>
          )}
          {modal === "image" && (
            <img
              className="modal-art"
              src={project.image}
              alt={ar ? `صورة ${project.title}` : `${project.title} artwork`}
            />
          )}{" "}
          {modal === "report" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                toast.success(
                  ar
                    ? "سُجل البلاغ في هذه الجلسة فقط ولم يُرسل إلى الإشراف."
                    : "Report noted in this session only; it has not been sent to moderation.",
                );
                setModal("");
              }}
            >
              <textarea
                aria-label={ar ? "سبب البلاغ" : "Report reason"}
                required
                minLength={10}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={ar ? "اشرح المشكلة..." : "Describe the issue..."}
              />
              <button className="button">{ar ? "تسجيل بلاغ محلي" : "Record local report"}</button>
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
                  toast.success(
                    ar
                      ? `أُضيف إلى ${c.name} لهذه الجلسة.`
                      : `Added to ${c.name} for this session.`,
                  );
                  setModal("");
                }}
              >
                {c.name}
              </button>
            ))}
          {modal === "share" && (
            <input
              readOnly
              aria-label={ar ? "رابط المشروع" : "Project link"}
              value={typeof window !== "undefined" ? window.location.href : ""}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
