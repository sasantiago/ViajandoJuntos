import type { Metadata, Viewport } from "next";
import Link from "next/link";
import Nav from "@/components/Nav";
import "./globals.css";

export const metadata: Metadata = {
  title: "viajandoJuntos",
  description: "Carro compartido semanal en Bogotá por el precio de un pasaje (prototipo de hackatón).",
};

export const dynamic = "force-dynamic";

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        {/* Aviso obligatorio del hackatón: siempre arriba, visible sin scroll */}
        <div className="aviso" role="note">
          <strong>Prototipo de hackatón.</strong> No es un canal oficial de la Alcaldía de Bogotá ni de ninguna entidad
          pública. Verifica la información en la fuente oficial.
        </div>
        <header className="topbar">
          <Link className="marca" href="/">
            viajando<span>Juntos</span>
          </Link>
          <Nav />
        </header>
        <main className="contenedor">{children}</main>
        <footer className="pie contenedor">viajandoJuntos · prototipo con datos ficticios de prueba.</footer>
      </body>
    </html>
  );
}
