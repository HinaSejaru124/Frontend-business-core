import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: "Tarifs pour les développeurs" };

export default function PricingLayout({ children }: { children: ReactNode }) {
  return children;
}
