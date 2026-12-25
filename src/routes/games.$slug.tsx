import { createFileRoute } from "@tanstack/react-router";
import { CreatorGamePage } from "@/components/nexora/game-publishing";
import { pageHead } from "@/lib/catalog";

export const Route = createFileRoute("/games/$slug")({
  head: ({ params }) => pageHead(params.slug),
  component: Page,
});
function Page() {
  const { slug } = Route.useParams();
  return <CreatorGamePage slug={slug} />;
}
