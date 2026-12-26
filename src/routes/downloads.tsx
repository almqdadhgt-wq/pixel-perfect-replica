import { createFileRoute } from "@tanstack/react-router";
import { LibraryPage } from "@/components/nexora/library";
import { pageHead } from "@/lib/catalog";
export const Route = createFileRoute("/downloads")({
  head: () => pageHead("Downloads"),
  component: Page,
});
function Page() {
  return <LibraryPage mode={"downloads"} />;
}
