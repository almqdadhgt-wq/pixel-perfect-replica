import { createFileRoute } from "@tanstack/react-router";
import { PlatformPage } from "@/components/nexora/platform";
import { pageHead } from "@/lib/catalog";
export const Route = createFileRoute("/notifications")({
  head: () => pageHead("الإشعارات"),
  component: Page,
});
function Page() {
  return <PlatformPage kind="notifications" />;
}
