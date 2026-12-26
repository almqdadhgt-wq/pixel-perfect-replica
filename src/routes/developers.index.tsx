import { createFileRoute } from "@tanstack/react-router";
import { DevelopersPage } from "@/components/nexora/marketplace";
import { pageHead } from "@/lib/catalog";
export const Route = createFileRoute("/developers/")({
  head: () => pageHead("Developers"),
  component: Page,
});
function Page() {
  return <DevelopersPage />;
}
