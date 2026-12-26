import { createFileRoute } from "@tanstack/react-router";
import { PlatformPage } from "@/components/nexora/platform";
import { pageHead } from "@/lib/catalog";
export const Route = createFileRoute("/publish")({
  head: () => pageHead("انشر مشروعًا"),
  component: Page,
});
function Page() {
  return <PlatformPage kind="publish" />;
}
