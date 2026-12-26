import { createFileRoute } from "@tanstack/react-router";
import { LibraryPage } from "@/components/nexora/library";
import { pageHead } from "@/lib/catalog";
export const Route = createFileRoute("/following")({
  head: () => pageHead("Following"),
  component: Page,
});
function Page() {
  return <LibraryPage mode={"following"} />;
}
