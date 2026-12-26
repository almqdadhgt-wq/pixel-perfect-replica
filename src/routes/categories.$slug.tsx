import { createFileRoute } from "@tanstack/react-router";
import { CatalogPage } from "@/components/nexora/marketplace";
import { pageHead } from "@/lib/catalog";
export const Route = createFileRoute("/categories/$slug")({
  head: ({ params }) => pageHead(params.slug),
  component: Page,
});
function Page() {
  const { slug } = Route.useParams();
  return <CatalogPage title={slug} initialCategory={slug} />;
}
