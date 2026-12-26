import { createFileRoute } from "@tanstack/react-router";
import { DetailPage } from "@/components/nexora/marketplace";
import { pageHead, projects } from "@/lib/catalog";
export const Route = createFileRoute("/projects/$slug")({
  head: ({ params }) =>
    pageHead(projects.find((p) => p.id === params.slug)?.title ?? "Project not found"),
  component: Page,
});
function Page() {
  const { slug } = Route.useParams();
  return <DetailPage slug={slug} />;
}
