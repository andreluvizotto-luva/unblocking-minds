import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cartão presente · +Unblocking",
  description: "Dê liberdade de presente: 4 meses de prática no +Unblocking (3 meses + 1 mês de bônus) por R$ 201.",
};

export default function PresenteLayout({ children }: { children: React.ReactNode }) {
  return children;
}
