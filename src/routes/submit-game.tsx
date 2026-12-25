import { createFileRoute } from "@tanstack/react-router";
import { SubmitGamePage } from "@/components/nexora/game-publishing";
import { pageHead } from "@/lib/catalog";

export const Route = createFileRoute("/submit-game")({
  head: () => pageHead("Publish a game"),
  component: SubmitGamePage,
});
