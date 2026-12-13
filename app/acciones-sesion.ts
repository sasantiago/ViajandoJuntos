"use server";

import { redirect } from "next/navigation";
import { entrarComo, salir } from "@/lib/sesion";

export async function entrar(formData: FormData) {
  const perfil = String(formData.get("perfil") ?? "");
  if (!["pasajero", "pasajero2", "conductor"].includes(perfil)) redirect("/");
  const u = await entrarComo(perfil);
  if (!u) redirect("/?error=sin-datos");
  redirect(perfil === "conductor" ? "/conductor" : "/pasajero");
}

export async function cerrarSesion() {
  await salir();
  redirect("/");
}
