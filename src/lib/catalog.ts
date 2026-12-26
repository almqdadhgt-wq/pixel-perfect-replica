import hero from "@/assets/hero.asset.json";
import racing from "@/assets/racing.asset.json";
import fantasy from "@/assets/fantasy.asset.json";
import pixel from "@/assets/pixel.asset.json";
export const art = { hero: hero.url, racing: racing.url, fantasy: fantasy.url, pixel: pixel.url };
export type Project = {
  id: string;
  slug?: string;
  title: string;
  developer: string;
  developerUsername?: string;
  type: "game" | "app" | "project";
  category: string;
  image: string;
  rating: number | null;
  downloads: number | null;
  tags: string[];
  description: string;
  date: string;
  color: string;
};
// Public catalogs stay empty until verified, real listings are connected.
export const projects: Project[] = [];
export type Developer = {
  name: string;
  username: string;
  initials: string;
  color: string;
  bio: string;
  followers: string;
  projects: number;
};
export const developers: Developer[] = [];
export function filterProjects(
  items: Project[],
  query = "",
  category = "All",
  type = "all",
  sort = "popular",
) {
  const q = query.trim().toLowerCase();
  return items
    .filter(
      (p) =>
        (!q ||
          `${p.title} ${p.developer} ${p.tags.join(" ")} ${p.description}`
            .toLowerCase()
            .includes(q)) &&
        (category === "All" || p.category === category || p.tags.includes(category)) &&
        (type === "all" || p.type === type),
    )
    .sort((a, b) =>
      sort === "newest"
        ? b.date.localeCompare(a.date)
        : sort === "rating"
          ? (b.rating ?? -1) - (a.rating ?? -1)
          : (b.downloads ?? -1) - (a.downloads ?? -1),
    );
}
export function formatCount(value: number | null | undefined) {
  if (value == null) return "—";
  return value >= 1000 ? `${(value / 1000).toFixed(1)}K` : String(value);
}
export function validatePublish(name: string, description: string, version: string, url: string) {
  if (name.trim().length < 3) return "Project name must be at least 3 characters.";
  if (description.trim().length < 20) return "Description must be at least 20 characters.";
  if (!/^\d+\.\d+\.\d+$/.test(version)) return "Use a version such as 1.0.0.";
  if (url && !isSafeUrl(url)) return "Use a valid HTTPS URL.";
  return "";
}
export function isSafeUrl(url: string) {
  try {
    const u = new URL(url);
    return (
      u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      u.hostname !== "localhost" &&
      !/^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(u.hostname)
    );
  } catch {
    return false;
  }
}
export function pageHead(title: string) {
  const description = `${title} on NEXORA. Discover independent games, innovative applications, and the developers behind them.`;
  return {
    meta: [
      { title: `${title} — NEXORA` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} — NEXORA` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
