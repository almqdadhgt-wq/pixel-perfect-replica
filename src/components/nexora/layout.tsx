import { useState, useEffect, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import {
  Home,
  Compass,
  TrendingUp,
  Clock3,
  Gamepad2,
  MessageCircle,
  Smartphone,
  Code2,
  Heart,
  Layers,
  Users,
  Download,
  History,
  LayoutDashboard,
  Settings,
  CircleHelp,
  Search,
  Bell,
  ChevronDown,
  Menu,
  PanelLeftClose,
  ArrowUpRight,
  Plus,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useDemo, useText } from "./state";
export function Brand() {
  return (
    <span className="brand">
      <span className="brand-symbol">N</span>
      <span>
        NEXORA<span className="brand-dot">.</span>
      </span>
    </span>
  );
}
const mainNav = [
  { label: "Home", to: "/", icon: Home },
  { label: "Discover", to: "/explore", icon: Compass },
  { label: "Trending", to: "/trending", icon: TrendingUp },
  { label: "Recently added", to: "/new", icon: Clock3 },
];
const browseNav = [
  { label: "Games", to: "/games", icon: Gamepad2 },
  { label: "Arcade", to: "/arcade", icon: Gamepad2 },
  { label: "Messages", to: "/messages", icon: MessageCircle },
  { label: "Applications", to: "/apps", icon: Smartphone },
  { label: "Projects", to: "/projects", icon: Code2 },
  { label: "Developers", to: "/developers", icon: Users },
  { label: "Community", to: "/community", icon: Layers },
];
const libraryNav = [
  { label: "Favorites", to: "/favorites", icon: Heart },
  { label: "Collections", to: "/collections", icon: Layers },
  { label: "Following", to: "/following", icon: Users },
  { label: "Downloads", to: "/downloads", icon: Download },
  { label: "History", to: "/history", icon: History },
];
export function Layout({ children }: { children: ReactNode }) {
  const [mobile, setMobile] = useState(false),
    [collapsed, setCollapsed] = useState(false),
    [ready, setReady] = useState(false),
    [q, setQ] = useState("");
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const state = useDemo();
  const ar = state.lang === "ar";
  const t = useText();
  useEffect(() => setReady(true), []);
  useEffect(() => setMobile(false), [pathname]);
  const navGroup = (items: typeof mainNav) =>
    items.map((item) => (
      <Link
        key={item.label}
        to={item.to}
        className={`side-link ${pathname.replace(/\/$/, "") === item.to.replace(/\/$/, "") ? "active" : ""}`}
        title={t(item.label)}
      >
        <item.icon size={18} />
        <span>{t(item.label)}</span>
      </Link>
    ));
  return (
    <div className={`app-shell ${collapsed ? "is-collapsed" : ""}`}>
      <a href="#main-content" className="skip-link">
        {ar ? "انتقل إلى المحتوى" : "Skip to content"}
      </a>
      <header className="topbar">
        <div className="top-brand">
          <button
            className="icon-button mobile-toggle"
            aria-label={ar ? "فتح قائمة التنقل" : "Open navigation"}
            aria-expanded={mobile}
            onClick={() => setMobile(!mobile)}
          >
            <Menu size={22} />
          </button>
          <Link to="/" aria-label={ar ? "الصفحة الرئيسية لـ NEXORA" : "NEXORA home"}>
            <Brand />
          </Link>
        </div>
        <nav className="top-nav">
          {navGroup(mainNav.slice(0, 2))}
          <Link to="/community">{t("Community")}</Link>
        </nav>
        <div className="top-actions">
          <button
            className="language-button"
            onClick={() => state.setLang(ar ? "en" : "ar")}
            aria-label={ar ? "تغيير اللغة" : "Change language"}
          >
            {ar ? "EN" : "العربية"}
          </button>
          <Link
            to="/search"
            className="icon-button"
            aria-label={ar ? "البحث في NEXORA" : "Search NEXORA"}
          >
            <Search size={20} />
          </Link>
          <Link
            to="/notifications"
            className="icon-button"
            aria-label={ar ? "الإشعارات" : "Notifications"}
          >
            <Bell size={19} />
          </Link>
          <span className="vertical-line" />
          <DropdownMenu>
            <DropdownMenuTrigger
              className="user-trigger"
              aria-label={ar ? "قائمة الحساب" : "Account menu"}
            >
              <span className="user-avatar">
                {state.profile.name ? state.profile.name.slice(0, 2) : "N"}
              </span>
              <ChevronDown size={13} />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link to="/profile">{ar ? "ملفي الشخصي" : "My profile"}</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/dashboard">{t("Developer studio")}</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/settings">{t("Settings")}</Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/login">{t("Sign in")}</Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
      {mobile && (
        <button
          className="nav-backdrop"
          aria-label={ar ? "إغلاق قائمة التنقل" : "Close navigation"}
          onClick={() => setMobile(false)}
        />
      )}
      <aside className={`sidebar ${mobile ? "mobile-open" : ""}`}>
        <form
          className="sidebar-search"
          onSubmit={(e) => {
            e.preventDefault();
            navigate({ to: "/search", search: { q } });
            setMobile(false);
          }}
        >
          <Search size={16} />
          <input
            aria-label={ar ? "بحث سريع" : "Quick search"}
            placeholder={ar ? "ابحث عن فكرة…" : "Find something…"}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </form>
        <nav aria-label={ar ? "التنقل الرئيسي" : "Main navigation"}>
          {navGroup(mainNav)}
          <div className="nav-label">{ar ? "اكتشف المنصة" : "EXPLORE"}</div>
          {navGroup(browseNav)}
          <div className="nav-label">{t("My library")}</div>
          {navGroup(libraryNav)}
          <div className="sidebar-divider" />
          {navGroup([
            { label: "Developer studio", to: "/dashboard", icon: LayoutDashboard },
            { label: "Settings", to: "/settings", icon: Settings },
            { label: "Help & support", to: "/help", icon: CircleHelp },
          ])}
        </nav>
        <div className="creator-card">
          <Plus size={21} />
          <b>{ar ? "لديك فكرة تستحق النشر؟" : "Have something to share?"}</b>
          <p>{ar ? "ابدأ بخطوة صغيرة." : "Start with a small step."}</p>
          <Link to="/publish" className="button small">
            {t("Publish project")}
            <ArrowUpRight size={14} />
          </Link>
          <Link to="/submit-game" className="button outline small">
            {ar ? "نشر لعبة" : "Publish a game"}
            <Gamepad2 size={14} />
          </Link>
        </div>
        <div className="sidebar-bottom">
          <span className="status-dot" />
          <span>{ar ? "بعض الميزات قيد التجهيز" : "Some features are still in development"}</span>
          <button
            className="icon-button"
            aria-label={ar ? "طي الشريط الجانبي" : "Collapse sidebar"}
            onClick={() => setCollapsed(!collapsed)}
          >
            <PanelLeftClose size={16} />
          </button>
        </div>
      </aside>
      <main className="main-content" id="main-content">
        {ready && (
          <span data-testid="app-ready" className="sr-only">
            {ar ? "جاهز" : "Ready"}
          </span>
        )}
        {children}
        <footer>
          <Link to="/" aria-label={ar ? "الصفحة الرئيسية لـ NEXORA" : "NEXORA footer home"}>
            <Brand />
          </Link>
          <span>{ar ? "صُنع للأفكار التي تستحق." : "For ideas worth making."}</span>
          <div>
            <Link to="/documentation">{ar ? "الدليل" : "Documentation"}</Link>
            <Link to="/guidelines">{ar ? "إرشادات المجتمع" : "Guidelines"}</Link>
            <Link to="/privacy">{ar ? "الخصوصية" : "Privacy"}</Link>
            <Link to="/terms">{ar ? "الشروط" : "Terms"}</Link>
            <Link to="/contact">{ar ? "التواصل" : "Contact"}</Link>
          </div>
          <small>
            © 2026 NEXORA ·{" "}
            {ar
              ? "API وقاعدة البيانات متصلتان، والحسابات والمحادثات الخاصة والجماعية تعمل. R2 ورفع الملفات والتحقق بالبريد واستعادة الحساب والبث الفوري وإيصالات القراءة والإشراف الكامل قيد التجهيز."
              : "API and database are connected, and accounts plus private/group chats are active. R2, file uploads, email verification, account recovery, live delivery, read receipts and full moderation are still pending."}
          </small>
        </footer>
      </main>
    </div>
  );
}
export function PageTitle({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  const t = useText();
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">NEXORA / {t("Discover")}</div>
        <h1>{t(title)}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}
export function DemoNotice() {
  const { lang } = useDemo();
  return (
    <div className="demo-notice">
      <span className="status-dot" />
      {lang === "ar"
        ? "الحسابات والمحادثات الخاصة والجماعية متصلة بـCloudflare. أما مسودات المشاريع والملف المحلي والمفضلة والمتابعات ومجموعات المكتبة فتظل في جلسة المتصفح ولا تتم مزامنتها مع D1."
        : "Accounts and private/group conversations use Cloudflare. Project drafts, the local profile, favorites, follows and library collections remain in this browser session and are not synced to D1."}
    </div>
  );
}
export function Empty({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <Layers size={34} />
      <h3>{title}</h3>
      <p>{description}</p>
      {children}
    </div>
  );
}
