import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "@/components/nexora/home";
import { pageHead } from "@/lib/catalog";
export const Route = createFileRoute("/")({
  head: () => pageHead("Discover your next obsession"),
  component: Page,
});
function Page() {
  return <HomePage />;
}
