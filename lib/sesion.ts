import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { uno } from "./db";

/**
 * Sesión de prueba (F1-02): el jurado entra con un perfil ficticio, sin registrarse ni dar datos reales.
 * La cookie solo guarda el id del usuario de prueba.
 */
const COOKIE = "vj_uid";

export type Usuario = {
  id: number;
  nombre: string;
  es_pasajero: number;
  es_conductor: number;
  perfil_demo: string | null;
  es_prueba: number;
};

export async function usuarioActual(): Promise<Usuario | null> {
  const id = Number((await cookies()).get(COOKIE)?.value);
  if (!id) return null;
  return uno<Usuario>("SELECT * FROM usuarios WHERE id = ?", [id]);
}

export async function exigirUsuario(rol?: "pasajero" | "conductor"): Promise<Usuario> {
  const u = await usuarioActual();
  if (!u) redirect("/?entrar=1");
  if (rol === "conductor" && !u.es_conductor) redirect("/pasajero");
  return u;
}

export async function entrarComo(perfil: string): Promise<Usuario | null> {
  const u = await uno<Usuario>("SELECT * FROM usuarios WHERE perfil_demo = ? AND es_prueba = 1", [perfil]);
  if (!u) return null;
  (await cookies()).set(COOKIE, String(u.id), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7 });
  return u;
}

export async function salir() {
  (await cookies()).delete(COOKIE);
}
