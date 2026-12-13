"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ErrorReserva, reservarSemana } from "@/lib/reservas";
import { exigirUsuario } from "@/lib/sesion";

function aviso(tipo: "ok" | "error", texto: string): never {
  redirect(`/viajes?${tipo}=${encodeURIComponent(texto)}`);
}

/** F1-07: reservar un cupo para la semana. */
export async function reservar(formData: FormData) {
  const u = await exigirUsuario("pasajero");
  const rutaId = Number(formData.get("ruta_id"));
  const semana = String(formData.get("semana") ?? "");
  let resultado;
  try {
    resultado = await reservarSemana(rutaId, u.id, semana);
  } catch (e) {
    if (e instanceof ErrorReserva) aviso("error", e.message);
    throw e;
  }
  revalidatePath("/viajes");
  aviso(
    "ok",
    resultado.estado === "aceptada"
      ? "¡Listo! El conductor aceptó tu reserva para la semana."
      : "Reserva enviada. Queda pendiente hasta que el conductor la acepte.",
  );
}
