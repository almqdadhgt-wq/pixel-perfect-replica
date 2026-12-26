import { createFileRoute } from "@tanstack/react-router";
import { CollectionsPage } from "@/components/nexora/library";
import { pageHead } from "@/lib/catalog";
export const Route = createFileRoute("/collections")({
  head: () => pageHead("Collections"),
  component: Page,
});
function Page() {
  return <CollectionsPage />;
}
