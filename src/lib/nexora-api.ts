import type { Developer, Project } from "./catalog";

export const NEXORA_API_URL = "https://nexora-api.almqdadhgt-nexora.workers.dev";

type ApiProject = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  type: Project["type"];
  category: string;
  developer: string;
  developerUsername: string;
  coverKey: string | null;
  rating: number | null;
  ratingCount: number;
  publishedAt: string;
};

type ApiDeveloper = {
  username: string;
  name: string;
  bio: string;
  projects: number;
  followers: number;
};

async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(`${NEXORA_API_URL}${path}`, {
    method: "GET",
    headers: { Accept: "application/json" },
    credentials: "omit",
  });
  const body = (await response.json()) as
    | {
        ok: true;
        data: T;
        pagination?: { total: number; page: number; limit: number; totalPages: number };
      }
    | { ok: false; error?: { code?: string; message?: string } };

  if (!response.ok || !body.ok) {
    const message = !body.ok ? body.error?.message : undefined;
    throw new Error(message || `NEXORA API request failed (${response.status})`);
  }
  return body.data;
}

function toProject(item: ApiProject): Project {
  return {
    id: item.slug,
    slug: item.slug,
    title: item.title,
    developer: item.developer,
    developerUsername: item.developerUsername,
    type: item.type,
    category: item.category,
    image: "",
    rating: item.rating,
    downloads: null,
    tags: [],
    description: item.description || item.summary,
    date: item.publishedAt,
    color: "",
  };
}

function toDeveloper(item: ApiDeveloper): Developer {
  return {
    name: item.name,
    username: item.username,
    initials: item.name.trim().slice(0, 2).toUpperCase() || "N",
    color: "",
    bio: item.bio,
    followers: String(item.followers),
    projects: item.projects,
  };
}

export async function getPublicProjects(
  filters: {
    q?: string;
    type?: string;
    category?: string;
    page?: number;
    limit?: number;
  } = {},
): Promise<Project[]> {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.type && filters.type !== "all") params.set("type", filters.type);
  if (filters.category && filters.category !== "All") params.set("category", filters.category);
  params.set("page", String(filters.page ?? 1));
  params.set("limit", String(filters.limit ?? 50));
  const response = await apiGet<ApiProject[]>(`/api/projects?${params.toString()}`);
  return response.map(toProject);
}

export async function getPublicProject(slug: string): Promise<Project> {
  const item = await apiGet<ApiProject>(`/api/projects/${encodeURIComponent(slug)}`);
  return toProject(item);
}

export async function getPublicDevelopers(query = ""): Promise<Developer[]> {
  const params = new URLSearchParams({ page: "1", limit: "50" });
  if (query.trim()) params.set("q", query.trim());
  const response = await apiGet<ApiDeveloper[]>(`/api/developers?${params.toString()}`);
  return response.map(toDeveloper);
}

export async function getPublicDeveloper(username: string): Promise<{
  developer: Developer;
  projects: Project[];
}> {
  const item = await apiGet<Omit<ApiDeveloper, "projects"> & { projects: ApiProject[] }>(
    `/api/developers/${encodeURIComponent(username)}`,
  );
  return {
    developer: toDeveloper({ ...item, projects: item.projects.length }),
    projects: item.projects.map(toProject),
  };
}

export type ApiHealth = {
  ok: boolean;
  service: string;
  version: string;
  services: {
    api: string;
    database: string;
    cache: string;
    fileStorage: string;
  };
};

export async function getApiHealth(): Promise<ApiHealth> {
  const response = await fetch(`${NEXORA_API_URL}/api/health`, {
    method: "GET",
    headers: { Accept: "application/json" },
    credentials: "omit",
  });
  const body = (await response.json()) as ApiHealth;
  if (!response.ok || !body.ok) {
    throw new Error("NEXORA services are not fully available.");
  }
  return body;
}

export type ApiCommunityPost = {
  id: string;
  body: string;
  createdAt: string;
  username: string;
  displayName: string;
};

export type ApiReview = {
  id: string;
  rating: number;
  body: string;
  createdAt: string;
  username: string;
  displayName: string;
};

export async function getPublicCommunityPosts(page = 1, limit = 20): Promise<ApiCommunityPost[]> {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  return apiGet<ApiCommunityPost[]>(`/api/community/posts?${params.toString()}`);
}

export async function getPublicReviews(slug: string, page = 1, limit = 20): Promise<ApiReview[]> {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  return apiGet<ApiReview[]>(
    `/api/projects/${encodeURIComponent(slug)}/reviews?${params.toString()}`,
  );
}
