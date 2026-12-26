import { createFileRoute } from "@tanstack/react-router";
import { PlatformPage } from "@/components/nexora/platform";
import { pageHead } from "@/lib/catalog";
export const Route = createFileRoute("/terms")({
  head: () => pageHead("شروط الاستخدام"),
  component: Page,
});
function Page() {
  return <PlatformPage kind="terms" />;
}
