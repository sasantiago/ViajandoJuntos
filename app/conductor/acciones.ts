"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ejecutar, uno } from "@/lib/db";
import { marcarPagoRecibido } from "@/lib/pagos";
import { ErrorReserva, responderReserva } from "@/lib/reservas";
import { exigirUsuario } from "@/lib/sesion";
import { ZONAS } from "@/lib/zonas";

export type EstadoForm = { error?: string; ok?: string; n?: number; valores?: Record<string, string | string[]> };

/** F1-10: el conductor publica una ruta semanal (origen, destino, días, hora y cupos). */
export async function publicarRuta(_prev: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const u = await exigirUsuario("conductor");
  const n = (_prev.n ?? 0) + 1;
  // Si hay error, se devuelven los valores para no borrar lo que el conductor escribió.
  const valores = {
    origen: String(formData.get("origen") ?? ""),
    destino: String(formData.get("destino") ?? ""),
    origen_ref: String(formData.get("origen_ref") ?? ""),
    destino_ref: String(formData.get("destino_ref") ?? ""),
    dias: formData.getAll("dias").map(String),
    hora: String(formData.get("hora") ?? ""),
    duracion: String(formData.get("duracion") ?? ""),
    cupos: String(formData.get("cupos") ?? ""),
  };
  const fallo = (error: string): EstadoForm => ({ error, n, valores });
  const origen = String(formData.get("origen") ?? "");
  const destino = String(formData.get("destino") ?? "");
  const origenRef = String(formData.get("origen_ref") ?? "").trim().slice(0, 120);
  const destinoRef = String(formData.get("destino_ref") ?? "").trim().slice(0, 120);
  const dias = formData.getAll("dias").map(Number).filter((d) => Number.isInteger(d) && d >= 1 && d <= 7);
  const hora = String(formData.get("hora") ?? "");
  const duracion = Number(formData.get("duracion") ?? 45);
  const cupos = Number(formData.get("cupos") ?? 0);

  if (!ZONAS[origen] || !ZONAS[destino]) return fallo("Elige la zona de origen y la de destino.");
  if (origen === destino) return fallo("El origen y el destino deben ser zonas distintas.");
  if (dias.length === 0) return fallo("Marca al menos un día de la semana.");
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)) return fallo("Escribe la hora de salida (por ejemplo 07:00).");
  if (!Number.isInteger(duracion) || duracion < 10 || duracion > 180) return fallo("La duración debe estar entre 10 y 180 minutos.");
  if (!Number.isInteger(cupos) || cupos < 1 || cupos > 6) return fallo("Los cupos deben estar entre 1 y 6.");

  const vehiculo = await uno<{ id: number }>("SELECT id FROM vehiculos WHERE conductor_id = ? ORDER BY id LIMIT 1", [u.id]);
  await ejecutar(
    `INSERT INTO rutas (conductor_id, vehiculo_id, origen_zona, destino_zona, origen_ref, destino_ref,
                        dias, hora_salida, duracion_min, cupos, auto_acepta, es_prueba)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1)`,
    [u.id, vehiculo?.id ?? null, origen, destino, origenRef || null, destinoRef || null, [...new Set(dias)].sort().join(","), hora, duracion, cupos],
  );
  revalidatePath("/conductor");
  return { ok: "Ruta publicada. Ya aparece en la búsqueda de los pasajeros.", n };
}

/** Despublicar una ruta propia (deja de aparecer en búsquedas). */
export async function despublicarRuta(formData: FormData) {
  const u = await exigirUsuario("conductor");
  await ejecutar("UPDATE rutas SET activa = 0 WHERE id = ? AND conductor_id = ?", [Number(formData.get("ruta_id")), u.id]);
  revalidatePath("/conductor");
  redirect("/conductor");
}

/** F1-07: el conductor acepta o rechaza una reserva semanal. */
export async function responderSolicitud(formData: FormData) {
  const u = await exigirUsuario("conductor");
  const aceptar = formData.get("decision") === "aceptar";
  try {
    await responderReserva(Number(formData.get("reserva_id")), u.id, aceptar);
  } catch (e) {
    if (e instanceof ErrorReserva) redirect(`/conductor?error=${encodeURIComponent(e.message)}`);
    throw e;
  }
  revalidatePath("/conductor");
  redirect(`/conductor?ok=${encodeURIComponent(aceptar ? "Reserva aceptada: el cupo queda confirmado para la semana." : "Reserva rechazada: el cupo queda libre.")}`);
}

/** F1-11: el conductor marca que recibió el pago por fuera de la app. */
export async function pagoRecibido(formData: FormData) {
  const u = await exigirUsuario("conductor");
  const fecha = String(formData.get("fecha") ?? "");
  try {
    await marcarPagoRecibido(u.id, Number(formData.get("ruta_id")), Number(formData.get("pasajero_id")), fecha);
  } catch (e) {
    if (e instanceof ErrorReserva) redirect(`/conductor?dia=${fecha}&error=${encodeURIComponent(e.message)}#pasajeros`);
    throw e;
  }
  revalidatePath("/conductor");
  redirect(`/conductor?dia=${fecha}&ok=${encodeURIComponent("Pago marcado como recibido. El pasajero ya lo ve.")}#pasajeros`);
}
