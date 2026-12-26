import { createFileRoute } from "@tanstack/react-router";
import { ArcadePage } from "@/components/nexora/arcade";
import { pageHead } from "@/lib/catalog";

export const Route = createFileRoute("/arcade")({
  head: () => pageHead("NEXORA Arcade"),
  component: ArcadePage,
});
