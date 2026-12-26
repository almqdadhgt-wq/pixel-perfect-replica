import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  ArrowLeft,
  Gamepad2,
  Smartphone,
  Code2,
  ShieldCheck,
  FolderOpen,
  Plus,
  Compass,
} from "lucide-react";
import { useDemo } from "./state";
import { getPublicProjects } from "@/lib/nexora-api";
import { type Project } from "@/lib/catalog";
import { ProjectCard } from "./cards";
export function HomePage() {
  const { lang, drafts } = useDemo();
  const ar = lang === "ar";
  const [published, setPublished] = useState<Project[]>([]);
  const [catalogStatus, setCatalogStatus] = useState<"loading" | "ready" | "error">("loading");
  useEffect(() => {
    let active = true;
    getPublicProjects({ limit: 6 })
      .then((items) => {
        if (active) {
          setPublished(items);
          setCatalogStatus("ready");
        }
      })
      .catch(() => {
        if (active) setCatalogStatus("error");
      });
    return () => {
      active = false;
    };
  }, []);
  return (
    <>
      <div className="editorial-topline">
        <span>NEXORA / {ar ? "مساحة للمبدعين" : "A space for creators"}</span>
        <span>{ar ? "بداية جديدة. محتوى حقيقي." : "A fresh start. Real creations."}</span>
      </div>
      <section className="editorial-hero">
        <div className="editorial-copy">
          <span className="editorial-kicker">
            <span className="status-dot" />
            {ar ? "لأفكار تستحق أن ترى النور" : "FOR IDEAS WORTH SHARING"}
          </span>
          <h1>
            {ar ? (
              <>
                اصنع شيئًا
                <br />
                يستحق <em>الاكتشاف.</em>
              </>
            ) : (
              <>
                Make something
                <br />
                worth <em>discovering.</em>
              </>
            )}
          </h1>
          <p>
            {ar
              ? "ألعاب مستقلة، تطبيقات مفيدة، ومشاريع صنعت بعناية. مساحة تجمع إبداعك بمن يبحث عنه — دون ضجيج، ودون أرقام وهمية."
              : "Independent games, useful apps, and thoughtfully made projects. A place for your work to find its people. No noise. No invented numbers."}
          </p>
          <div className="editorial-actions">
            <Link to="/publish" className="button">
              <Plus size={17} />
              {ar ? "ابدأ مشروعك" : "Start your project"}
            </Link>
            <Link to="/explore" className="button outline">
              {ar ? "استكشف المنصة" : "Explore the platform"}
              <ArrowUpRight size={17} />
            </Link>
          </div>
          <span className="hero-footnote">
            {published.length
              ? ar
                ? "مشاريع حقيقية منشورة ومتاحة للاستكشاف."
                : "Real published projects, ready to explore."
              : catalogStatus === "error"
                ? ar
                  ? "تعذر الاتصال بالكتالوج المنشور."
                  : "The live catalogue could not be reached."
                : catalogStatus === "ready"
                  ? ar
                    ? "الكتالوج ينتظر أول مشروع معتمد."
                    : "The catalog is waiting for its first approved project."
                  : ar
                    ? "جارٍ الاتصال بالكتالوج المنشور…"
                    : "Connecting to the live catalog…"}
          </span>
        </div>
        <div className="editorial-art" aria-hidden="true">
          <div className="art-caption">
            THE CREATOR'S WORKSPACE <span>01 — NEXORA</span>
          </div>
          <div className="art-sheet sheet-back" />
          <div className="art-sheet sheet-main">
            <span className="sheet-label">YOUR NEXT IDEA</span>
            <div className="abstract-mark">
              <i />
              <i />
              <i />
            </div>
            <div className="sheet-bottom">
              <span>MAKE IT YOURS.</span>
              <ArrowUpRight size={27} />
            </div>
          </div>
          <div className="art-stamp">
            <Code2 size={21} />
            <span>
              BUILT WITH
              <br />
              INTENTION
            </span>
          </div>
          <div className="art-baseline">
            <span>IDEA → CREATION → DISCOVERY</span>
            <span>✳</span>
          </div>
        </div>
      </section>
      <div className="home-section-title">
        <div>
          <span className="section-index">01 / {ar ? "اختر مسارك" : "FIND YOUR PATH"}</span>
          <h2>{ar ? "كل فكرة، لها مكان." : "Every idea belongs somewhere."}</h2>
        </div>
        <Link to="/explore">
          {ar ? "كل الأقسام" : "All categories"}
          <ArrowLeft size={16} />
        </Link>
      </div>
      <div className="path-grid">
        {[
          {
            to: "/games",
            icon: Gamepad2,
            n: "01",
            name: ar ? "ألعاب مستقلة" : "Independent games",
            copy: ar ? "عوالم جديدة، من صنع أصحابها." : "New worlds, made by their creators.",
            tag: "PLAY",
          },
          {
            to: "/apps",
            icon: Smartphone,
            n: "02",
            name: ar ? "تطبيقات مفيدة" : "Useful applications",
            copy: ar ? "أدوات تجعل يومك أبسط وأفضل." : "Tools for a simpler, better day.",
            tag: "SIMPLIFY",
          },
          {
            to: "/projects",
            icon: Code2,
            n: "03",
            name: ar ? "مشاريع وأدوات" : "Projects & tools",
            copy: ar ? "أفكار مفتوحة، تبني عليها فكرتك." : "Open ideas to build your own upon.",
            tag: "CREATE",
          },
        ].map((p) => (
          <Link to={p.to} className="path-card" key={p.to}>
            <div>
              <span>{p.n}</span>
              <p.icon size={27} />
            </div>
            <h3>{p.name}</h3>
            <p>{p.copy}</p>
            <div className="path-bottom">
              <span>{p.tag}</span>
              <ArrowUpRight size={20} />
            </div>
          </Link>
        ))}
      </div>
      {published.length ? (
        <section className="first-project">
          <div>
            <span className="section-index">
              02 / {ar ? "المشاريع المنشورة" : "PUBLISHED WORK"}
            </span>
            <h2>{ar ? "مشاريع تستحق الاكتشاف." : "Discover real work."}</h2>
            <p>
              {ar
                ? "مشاريع منشورة من أصحابها، بعد اعتمادها."
                : "Projects published by their creators and approved for discovery."}
            </p>
            <Link to="/explore" className="button outline">
              {ar ? "كل المشاريع" : "All projects"}
              <ArrowUpRight size={16} />
            </Link>
          </div>
          <div className="project-grid">
            {published.slice(0, 3).map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        </section>
      ) : (
        <section className="first-project">
          <div className="empty-illustration">
            <FolderOpen size={35} />
            <span>+</span>
          </div>
          <div>
            <span className="section-index">
              02 / {ar ? "المشاريع المنشورة" : "PUBLISHED WORK"}
            </span>
            <h2>
              {catalogStatus === "error"
                ? ar
                  ? "الكتالوج غير متاح مؤقتاً."
                  : "The catalogue is temporarily unavailable."
                : catalogStatus === "loading"
                  ? ar
                    ? "جارٍ تحميل المشاريع المنشورة."
                    : "Loading published projects."
                  : ar
                    ? "البداية لم تُكتب بعد."
                    : "The first chapter is yours."}
            </h2>
            <p>
              {catalogStatus === "error"
                ? ar
                  ? "تعذر جلب بيانات المشاريع من Cloudflare. لا نستبدلها بمحتوى تجريبي."
                  : "Project data could not be retrieved from Cloudflare. No sample listings are substituted."
                : catalogStatus === "loading"
                  ? ar
                    ? "ننتظر بيانات الكتالوج الفعلية من Cloudflare."
                    : "Waiting for the live catalogue data from Cloudflare."
                  : ar
                    ? "لن يظهر هنا إلا مشروع حقيقي منشور عبر API. كن جزءًا من البداية."
                    : "Only real projects returned by the API appear here. Be part of the beginning."}
            </p>
          </div>
          <Link to="/publish" className="button outline">
            {ar ? "جهّز أول مشروع" : "Prepare the first project"}
            <ArrowUpRight size={16} />
          </Link>
        </section>
      )}
      <section className="studio-invitation">
        <div>
          <span className="section-index">THE DEVELOPER STUDIO</span>
          <h2>
            {ar
              ? "من فكرة على الورق،\nإلى مشروع له جمهور."
              : "From a first idea,\nto something people love."}
          </h2>
          <p>
            {ar
              ? "رتّب تفاصيل مشروعك، جهّز وصفه وإصداره، وتابع مسوداتك من مساحة واحدة."
              : "Organize your project details, prepare a release, and keep your drafts in one workspace."}
          </p>
          <Link to="/dashboard" className="button">
            {ar ? "افتح الاستوديو" : "Open your studio"}
            <ArrowUpRight size={16} />
          </Link>
        </div>
        <div className="studio-preview">
          <div className="preview-top">
            <span>
              <Code2 size={16} /> YOUR WORKSPACE
            </span>
            <span className="preview-dot" />
          </div>
          <div className="preview-row">
            <FolderOpen size={23} />
            <div>
              <b>{ar ? "مسودات مشاريعك" : "Project drafts"}</b>
              <p>{ar ? "محفوظة خلال الجلسة فقط" : "Saved in this browser only"}</p>
            </div>
            <span className="preview-count">{drafts.length}</span>
          </div>
          <div className="preview-row">
            <ShieldCheck size={23} />
            <div>
              <b>{ar ? "النشر بعد المراجعة" : "Review before publishing"}</b>
              <p>
                {ar
                  ? "الحسابات تعمل؛ تخزين الملفات ورفعها عبر R2 قيد التجهيز"
                  : "Accounts are active; R2 file storage and uploads are still pending"}
              </p>
            </div>
          </div>
          <Link to="/documentation" className="preview-link">
            {ar ? "كيف تعمل المنصة؟" : "How does it work?"}
            <ArrowUpRight size={15} />
          </Link>
        </div>
      </section>
      <div className="honesty-note">
        <ShieldCheck size={17} />
        <p>
          {ar
            ? "تحديث البنية: واجهة API وقاعدة D1 وKV والحسابات والمحادثات الخاصة والجماعية تعمل. استضافة حزم الألعاب ورفع الملفات عبر R2 ما زالت قيد التجهيز."
            : "Infrastructure update: API, D1, KV, account sign-in and private/group messaging are active. Direct package hosting, file uploads and R2 are still being prepared."}
        </p>
        <Link to="/documentation">{ar ? "التفاصيل" : "Details"}</Link>
      </div>
    </>
  );
}
export function SectionHeading({
  title,
  subtitle,
  to,
  icon,
}: {
  title: string;
  subtitle: string;
  to: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="section-heading">
      <div>
        <h2>
          {icon}
          {title}
        </h2>
        <p>{subtitle}</p>
      </div>
      <Link to={to}>
        عرض الكل <ArrowUpRight size={14} />
      </Link>
    </div>
  );
}
