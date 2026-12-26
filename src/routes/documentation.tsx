import { createFileRoute } from "@tanstack/react-router";
import { PlatformPage } from "@/components/nexora/platform";
import { pageHead } from "@/lib/catalog";
export const Route = createFileRoute("/documentation")({
  head: () => pageHead("دليل المنصة"),
  component: Page,
});
function Page() {
  return <PlatformPage kind="documentation" />;
}
