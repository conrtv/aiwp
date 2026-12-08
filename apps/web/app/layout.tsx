import type { Metadata } from "next";
import type { ReactNode } from "react";
import tokens from "@aisle/design-tokens";
import "./style.css";
import "./photography.css";

export const metadata: Metadata = {
  title: "AI Wedding Planner",
  description: "Your shared wedding plan and planning desk.",
};
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ backgroundColor: tokens.paper, color: tokens.ink }}>
        {children}
      </body>
    </html>
  );
}
