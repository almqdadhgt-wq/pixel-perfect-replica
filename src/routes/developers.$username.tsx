import { createFileRoute } from "@tanstack/react-router";
import { DeveloperPage } from "@/components/nexora/marketplace";
import { pageHead } from "@/lib/catalog";
export const Route = createFileRoute("/developers/$username")({
  head: ({ params }) => pageHead(params.username),
  component: Page,
});
function Page() {
  const { username } = Route.useParams();
  return <DeveloperPage username={username} />;
}
