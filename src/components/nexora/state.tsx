import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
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
export type Review = {
  id: string;
  project: string;
  text: string;
  rating: number;
  helpful: number;
};
type Collection = { id: string; name: string; items: string[]; public: boolean };
type Profile = { name: string; username: string; bio: string };
type DemoState = {
  favorites: string[];
  toggleFavorite: (id: string) => void;
  follows: string[];
  toggleFollow: (name: string) => void;
  collections: Collection[];
  setCollections: React.Dispatch<React.SetStateAction<Collection[]>>;
  drafts: Draft[];
  setDrafts: React.Dispatch<React.SetStateAction<Draft[]>>;
  reviews: Review[];
  setReviews: React.Dispatch<React.SetStateAction<Review[]>>;
  profile: Profile;
  setProfile: React.Dispatch<React.SetStateAction<Profile>>;
  demo: boolean;
  enterDemo: () => void;
  exitDemo: () => void;
  lang: string;
  setLang: (value: string) => void;
};

const STORAGE_KEYS = {
  profile: "nexora-profile-v1",
  favorites: "nexora-favorites-v1",
  follows: "nexora-follows-v1",
  collections: "nexora-collections-v1",
  drafts: "nexora-drafts-v1",
  reviews: "nexora-reviews-v1",
  language: "nexora-language",
};

function readStored<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const value = window.localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStored(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable or full; the in-memory UI should still work.
  }
}

const Context = createContext<DemoState | null>(null);

export function DemoProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile>({ name: "", username: "", bio: "" });
  const [favorites, setFavorites] = useState<string[]>([]);
  const [follows, setFollows] = useState<string[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [demo, setDemo] = useState(false);
  const [lang, setLangState] = useState("ar");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setProfile(readStored(STORAGE_KEYS.profile, { name: "", username: "", bio: "" }));
    setFavorites(readStored(STORAGE_KEYS.favorites, []));
    setFollows(readStored(STORAGE_KEYS.follows, []));
    setCollections(readStored(STORAGE_KEYS.collections, []));
    setDrafts(readStored(STORAGE_KEYS.drafts, []));
    setReviews(readStored(STORAGE_KEYS.reviews, []));
    const savedLanguage = window.localStorage.getItem(STORAGE_KEYS.language);
    if (savedLanguage === "ar" || savedLanguage === "en") setLangState(savedLanguage);
    setHydrated(true);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  useEffect(() => {
    if (!hydrated) return;
    writeStored(STORAGE_KEYS.profile, profile);
    writeStored(STORAGE_KEYS.favorites, favorites);
    writeStored(STORAGE_KEYS.follows, follows);
    writeStored(STORAGE_KEYS.collections, collections);
    writeStored(STORAGE_KEYS.drafts, drafts);
    writeStored(STORAGE_KEYS.reviews, reviews);
  }, [hydrated, profile, favorites, follows, collections, drafts, reviews]);

  const setLang = (value: string) => {
    setLangState(value);
    if (value === "ar" || value === "en") writeStored(STORAGE_KEYS.language, value);
  };
  const toggleFavorite = (id: string) => {
    setFavorites((previous) =>
      previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id],
    );
  };
  const toggleFollow = (name: string) => {
    setFollows((previous) =>
      previous.includes(name) ? previous.filter((item) => item !== name) : [...previous, name],
    );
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
          toast.success("تم فتح مساحة التجربة. تُحفظ المسودات محليًا في هذا المتصفح فقط.");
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
  "Discover extraordinary games, powerful apps, and bold ideas from independent creators around the world.": "اكتشف ألعابًا استثنائية وتطبيقات قوية وأفكارًا جريئة من مبدعين مستقلين حول العالم.",
  "Play. Discover. Create.": "العب. اكتشف. أبدع.",
  "Recently published": "نُشرت مؤخرًا",
  "Sign in": "تسجيل الدخول",
};

export function useText() {
  const { lang } = useDemo();
  return (text: string) => (lang === "ar" ? (dictionary[text] ?? text) : text);
}
