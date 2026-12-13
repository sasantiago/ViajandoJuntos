/** Pasajeros por día y pago por fuera de la app (F1-11). */
import { consultar, ejecutar } from "./db";
import { TARIFA_PASAJE } from "./fuentes";
import { ErrorReserva } from "./reservas";
import { diaIso, lunesDe } from "./tiempo";

export type PasajeroDelDia = {
  pasajero_id: number;
  nombre: string;
  tipo: "semanal" | "cupo_del_dia";
  confirmacion: "voy" | "no_voy" | null;
  pago: "pendiente" | "recibido";
};

/** Quién viaja en una ruta un día: reservas aceptadas de esa semana que no marcaron "no voy", más quien tomó un cupo libre. */
export async function pasajerosDelDia(rutaId: number, fecha: string): Promise<PasajeroDelDia[]> {
  const semanales = await consultar<{ pasajero_id: number; nombre: string; confirmacion: "voy" | "no_voy" | null }>(
    `SELECT re.pasajero_id, u.nombre, c.estado AS confirmacion
     FROM reservas re
     JOIN usuarios u ON u.id = re.pasajero_id
     LEFT JOIN confirmaciones c ON c.reserva_id = re.id AND c.fecha = ?
     WHERE re.ruta_id = ? AND re.semana_inicio = ? AND re.estado = 'aceptada'
       AND (c.estado IS NULL OR c.estado = 'voy')
     ORDER BY u.nombre`,
    [fecha, rutaId, lunesDe(fecha)],
  );
  const delDia = await consultar<{ pasajero_id: number; nombre: string }>(
    `SELECT cl.tomado_por AS pasajero_id, u.nombre
     FROM cupos_libres cl JOIN usuarios u ON u.id = cl.tomado_por
     WHERE cl.ruta_id = ? AND cl.fecha = ? AND cl.tomado_por IS NOT NULL`,
    [rutaId, fecha],
  );
  const pagos = await consultar<{ pasajero_id: number; estado: "pendiente" | "recibido" }>(
    "SELECT pasajero_id, estado FROM pagos WHERE ruta_id = ? AND fecha = ?",
    [rutaId, fecha],
  );
  const pago = (id: number) => pagos.find((p) => p.pasajero_id === id)?.estado ?? "pendiente";
  return [
    ...semanales.map((s) => ({ ...s, tipo: "semanal" as const, pago: pago(s.pasajero_id) })),
    ...delDia.map((d) => ({ ...d, tipo: "cupo_del_dia" as const, confirmacion: "voy" as const, pago: pago(d.pasajero_id) })),
  ];
}

/** El conductor marca que recibió el pago de un pasajero por fuera de la app. */
export async function marcarPagoRecibido(conductorId: number, rutaId: number, pasajeroId: number, fecha: string) {
  const [ruta] = await consultar<{ id: number; dias: string }>("SELECT id, dias FROM rutas WHERE id = ? AND conductor_id = ?", [rutaId, conductorId]);
  if (!ruta) throw new ErrorReserva("Esa ruta no es tuya.");
  if (!ruta.dias.split(",").map(Number).includes(diaIso(fecha))) throw new ErrorReserva("Esa ruta no opera ese día.");
  const viajan = await pasajerosDelDia(rutaId, fecha);
  if (!viajan.some((p) => p.pasajero_id === pasajeroId)) throw new ErrorReserva("Ese pasajero no viaja contigo ese día.");
  await ejecutar(
    `INSERT INTO pagos (ruta_id, pasajero_id, fecha, monto, metodo, estado, marcado_en)
     VALUES (?, ?, ?, ?, 'fuera_de_la_app', 'recibido', NOW())
     ON DUPLICATE KEY UPDATE estado = 'recibido', marcado_en = NOW()`,
    [rutaId, pasajeroId, fecha, TARIFA_PASAJE],
  );
}

/** Estado de pago de los viajes de un pasajero, por "ruta|fecha". */
export async function pagosDelPasajero(pasajeroId: number, desde: string): Promise<Record<string, "pendiente" | "recibido">> {
  const filas = await consultar<{ ruta_id: number; fecha: string; estado: "pendiente" | "recibido" }>(
    "SELECT ruta_id, fecha, estado FROM pagos WHERE pasajero_id = ? AND fecha >= ?",
    [pasajeroId, desde],
  );
  return Object.fromEntries(filas.map((f) => [`${f.ruta_id}|${f.fecha}`, f.estado]));
}
