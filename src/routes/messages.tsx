import { createFileRoute } from "@tanstack/react-router";
import { MessagesPage } from "@/components/nexora/account-community";
import { pageHead } from "@/lib/catalog";

export const Route = createFileRoute("/messages")({
  head: () => pageHead("الرسائل"),
  component: MessagesPage,
});
