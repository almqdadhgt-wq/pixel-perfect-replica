import { createFileRoute } from "@tanstack/react-router";
import { AccountPage } from "@/components/nexora/account-community";
import { pageHead } from "@/lib/catalog";

export const Route = createFileRoute("/login")({
  head: () => pageHead("تسجيل الدخول"),
  component: AccountPage,
});
