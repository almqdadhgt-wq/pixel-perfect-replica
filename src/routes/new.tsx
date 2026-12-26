import { createFileRoute } from "@tanstack/react-router";
import { CatalogPage } from "@/components/nexora/marketplace";
import { pageHead } from "@/lib/catalog";
export const Route = createFileRoute("/new")({
  validateSearch: (
    s: Record<string, unknown>,
  ): { q?: string; category?: string; sort?: string; page?: number; type?: string } => ({
    ...(typeof s["q"] === "string" ? { q: s["q"] } : {}),
    ...(typeof s["category"] === "string" ? { category: s["category"] } : {}),
    ...(typeof s["sort"] === "string" ? { sort: s["sort"] } : {}),
    ...(typeof s["type"] === "string" ? { type: s["type"] } : {}),
    ...(Number.isFinite(Number(s["page"])) ? { page: Number(s["page"]) } : {}),
  }),
  head: () => pageHead("Recently published"),
  component: Page,
});
function Page() {
  return <CatalogPage title={"Recently published"} defaultSort={"newest"} />;
}
