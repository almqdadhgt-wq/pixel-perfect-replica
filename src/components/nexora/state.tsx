import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { toast } from "sonner";
export type Draft = {
  id: string;
  title: string;
  description: string;
  type: string;
  category: string;
  version: string;
  url: string;
  status: string;
};
export type Review = { id: string; project: string; text: string; rating: number; helpful: number };
type DemoState = {
  favorites: string[];
  toggleFavorite: (id: string) => void;
  follows: string[];
  toggleFollow: (name: string) => void;
  collections: { id: string; name: string; items: string[]; public: boolean }[];
  setCollections: React.Dispatch<
    React.SetStateAction<{ id: string; name: string; items: string[]; public: boolean }[]>
  >;
  drafts: Draft[];
  setDrafts: React.Dispatch<React.SetStateAction<Draft[]>>;
  reviews: Review[];
  setReviews: React.Dispatch<React.SetStateAction<Review[]>>;
  profile: { name: string; username: string; bio: string };
  setProfile: React.Dispatch<React.SetStateAction<{ name: string; username: string; bio: string }>>;
  demo: boolean;
  enterDemo: () => void;
  exitDemo: () => void;
  lang: string;
  setLang: (value: string) => void;
};
const Context = createContext<DemoState | null>(null);
export function DemoProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState({ name: "", username: "", bio: "" });
  const [favorites, setFavorites] = useState<string[]>([]);
  const [follows, setFollows] = useState<string[]>([]);
  const [collections, setCollections] = useState<DemoState["collections"]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [demo, setDemo] = useState(false);
  const [lang, setLangState] = useState("ar");
  useEffect(() => {
    try {
      const value = localStorage.getItem("nexora-language");
      if (value === "ar" || value === "en") setLangState(value);
    } catch {
      // Keep the server-rendered Arabic default when browser storage is unavailable.
    }
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);
  const setLang = (value: string) => {
    setLangState(value);
    try {
      localStorage.setItem("nexora-language", value);
    } catch {
      // The language still changes for this session when storage is unavailable.
    }
  };
  const toggleFavorite = (id: string) => {
    setFavorites((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };
  const toggleFollow = (name: string) => {
    setFollows((prev) => (prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]));
  };
  return (
    <Context.Provider
      value={{
        profile,
        setProfile,
        favorites,
        toggleFavorite,
        follows,
        toggleFollow,
        collections,
        setCollections,
        drafts,
        setDrafts,
        reviews,
        setReviews,
        demo,
        enterDemo: () => {
          setDemo(true);
          toast.success("تم فتح مساحة التجربة. التغييرات لهذه الجلسة فقط.");
        },
        exitDemo: () => setDemo(false),
        lang,
        setLang,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useDemo() {
  const value = useContext(Context);
  if (!value) throw new Error("DemoProvider is required");
  return value;
}
const dictionary: Record<string, string> = {
  Home: "الرئيسية",
  Explore: "استكشف",
  Games: "الألعاب",
  Applications: "التطبيقات",
  Projects: "المشاريع",
  Developers: "المطورون",
  Community: "المجتمع",
  Discover: "اكتشف",
  Trending: "الرائج",
  "Recently added": "أضيفت مؤخرًا",
  "Android apps": "تطبيقات أندرويد",
  "Web apps": "تطبيقات الويب",
  "Desktop apps": "تطبيقات سطح المكتب",
  "Developer tools": "أدوات المطورين",
  "My library": "مكتبتي",
  Favorites: "المفضلة",
  Collections: "المجموعات",
  Following: "المتابَعون",
  Downloads: "التنزيلات",
  History: "السجل",
  "Developer studio": "استوديو المطور",
  Settings: "الإعدادات",
  "Help & support": "المساعدة والدعم",
  "Publish project": "انشر مشروعًا",
  "Explore now": "استكشف الآن",
  "Featured games": "ألعاب مميزة",
  "Trending now": "الرائج الآن",
  "Popular applications": "تطبيقات شائعة",
  "Featured developers": "مطورون مميزون",
  "View all": "عرض الكل",
  "Your next obsession starts here.": "تجربتك القادمة تبدأ هنا.",
  "Discover extraordinary games, powerful apps, and bold ideas from independent creators around the world.":
    "اكتشف ألعابًا استثنائية وتطبيقات قوية وأفكارًا جريئة من مبدعين مستقلين حول العالم.",
  "Play. Discover. Create.": "العب. اكتشف. أبدع.",
  "Recently published": "نُشرت مؤخرًا",
  "Sign in": "تسجيل الدخول",
  Arcade: "ساحة اللعب",
  Messages: "الرسائل",
};
export function useText() {
  const { lang } = useDemo();
  return (text: string) => (lang === "ar" ? (dictionary[text] ?? text) : text);
}
