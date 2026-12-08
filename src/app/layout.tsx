import "./globals.css";
import TemaSazonal from "@/components/TemaSazonal";
import { RegistrarSW } from "@/components/RegistrarSW";
import { PonteApp } from "@/components/PonteApp";

export const metadata = {
  title: "+Unblocking",
  description: "Prática diária de inglês, calibrada ao seu nível, pela Unblocking Minds",
  appleWebApp: { capable: true, title: "+Unblocking", statusBarStyle: "black-translucent" as const },
};

// viewport-fit=cover deixa o conteúdo ir até as bordas no iPhone com notch,
// tanto no PWA quanto no app das lojas; o tema pinta a barra do navegador.
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover" as const,
  themeColor: "#283758",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Poppins:wght@500;600;700;800&family=Caveat:wght@600;700&family=Work+Sans:wght@400;500;600&display=swap"
        />
      </head>
      <body>
        <RegistrarSW />
        <PonteApp />
        <TemaSazonal />
        {children}
      </body>
    </html>
  );
}
