"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { confirmarDia, tomarCupo } from "@/lib/diario";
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

/** F1-08: el pasajero marca "voy" o "no voy" para un día. */
export async function confirmar(formData: FormData) {
  const u = await exigirUsuario("pasajero");
  const estado = formData.get("estado") === "no_voy" ? "no_voy" : "voy";
  try {
    await confirmarDia(Number(formData.get("reserva_id")), u.id, String(formData.get("fecha") ?? ""), estado);
  } catch (e) {
    if (e instanceof ErrorReserva) aviso("error", e.message);
    throw e;
  }
  revalidatePath("/viajes");
  aviso("ok", estado === "voy" ? "Confirmado: vas ese día." : "Marcaste que no vas. Tu cupo de ese día queda libre para otro pasajero.");
}

/** F1-09: tomar un cupo libre solo por hoy. */
export async function tomar(formData: FormData) {
  const u = await exigirUsuario("pasajero");
  try {
    await tomarCupo(Number(formData.get("cupo_id")), u.id);
  } catch (e) {
    if (e instanceof ErrorReserva) redirect(`/hoy?error=${encodeURIComponent(e.message)}`);
    throw e;
  }
  revalidatePath("/hoy");
  aviso("ok", "¡Tomaste el cupo de hoy! Aparece en tus viajes.");
}
