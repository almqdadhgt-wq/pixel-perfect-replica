import { createFileRoute } from "@tanstack/react-router";
import { GamesHubPage } from "@/components/nexora/game-publishing";
import { pageHead } from "@/lib/catalog";

export const Route = createFileRoute("/games/")({
  head: () => pageHead("Games marketplace"),
  component: GamesHubPage,
});
