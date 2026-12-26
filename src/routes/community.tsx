import { createFileRoute } from "@tanstack/react-router";
import { PlatformPage } from "@/components/nexora/platform";
import { pageHead } from "@/lib/catalog";
export const Route = createFileRoute("/community")({
  head: () => pageHead("المجتمع"),
  component: Page,
});
function Page() {
  return <PlatformPage kind="community" />;
}
