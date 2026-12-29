import { createFileRoute } from "@tanstack/react-router";
import { AuthScreen } from "./login";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: "Sign up — Order Board" },
      { name: "description", content: "Create a Counter staff account for Order Board." },
      { property: "og:title", content: "Sign up — Order Board" },
      { property: "og:description", content: "Create a Counter staff account for Order Board." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <AuthScreen initialMode="signup" />,
});
