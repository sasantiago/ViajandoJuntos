/** Reglas de la reserva semanal (F1-07). */
import { consultar, transaccion } from "./db";
import { ahoraMs, cierreReservasMs, semanaReservable } from "./tiempo";

export class ErrorReserva extends Error {}

/**
 * Crea la reserva de un cupo para toda la semana.
 * - Solo para la próxima semana reservable; las reservas cierran el domingo a las 6:00 p. m.
 * - Bloquea la fila de la ruta para que dos reservas simultáneas no sobrevendan cupos.
 * - Los conductores ficticios con auto_acepta aceptan solos; el conductor de prueba acepta a mano.
 */
export async function reservarSemana(rutaId: number, pasajeroId: number, semanaPedida: string) {
  const semana = semanaReservable();
  if (semanaPedida !== semana || ahoraMs() >= cierreReservasMs(semana)) {
    throw new ErrorReserva("Las reservas para esa semana ya cerraron (domingo 6:00 p. m.). Busca de nuevo para reservar la siguiente.");
  }
  return transaccion(async (con) => {
    const [[ruta]] = (await con.query("SELECT id, conductor_id, cupos, auto_acepta, activa FROM rutas WHERE id = ? FOR UPDATE", [rutaId])) as any;
    if (!ruta || !ruta.activa) throw new ErrorReserva("Esa ruta ya no está disponible.");
    if (ruta.conductor_id === pasajeroId) throw new ErrorReserva("No puedes reservar en tu propia ruta.");
    const [[ya]] = (await con.query(
      "SELECT id FROM reservas WHERE ruta_id = ? AND pasajero_id = ? AND semana_inicio = ? AND estado IN ('pendiente', 'aceptada')",
      [rutaId, pasajeroId, semana],
    )) as any;
    if (ya) throw new ErrorReserva("Ya tienes una reserva en esta ruta para esa semana.");
    const [[{ n }]] = (await con.query(
      "SELECT COUNT(*) AS n FROM reservas WHERE ruta_id = ? AND semana_inicio = ? AND estado IN ('pendiente', 'aceptada')",
      [rutaId, semana],
    )) as any;
    if (Number(n) >= ruta.cupos) throw new ErrorReserva("Ya no quedan cupos en esta ruta para esa semana.");
    const estado = ruta.auto_acepta ? "aceptada" : "pendiente";
    await con.query("INSERT INTO reservas (ruta_id, pasajero_id, semana_inicio, estado) VALUES (?, ?, ?, ?)", [rutaId, pasajeroId, semana, estado]);
    return { estado, semana };
  });
}

/** El conductor acepta o rechaza una reserva pendiente de una de sus rutas. Rechazar libera el cupo. */
export async function responderReserva(reservaId: number, conductorId: number, aceptar: boolean) {
  return transaccion(async (con) => {
    const [[r]] = (await con.query(
      `SELECT re.id, re.estado FROM reservas re JOIN rutas ru ON ru.id = re.ruta_id
       WHERE re.id = ? AND ru.conductor_id = ? FOR UPDATE`,
      [reservaId, conductorId],
    )) as any;
    if (!r) throw new ErrorReserva("No encontré esa reserva en tus rutas.");
    if (r.estado !== "pendiente") throw new ErrorReserva("Esa reserva ya fue respondida.");
    await con.query("UPDATE reservas SET estado = ? WHERE id = ?", [aceptar ? "aceptada" : "rechazada", reservaId]);
  });
}

export type ReservaVista = {
  id: number;
  ruta_id: number;
  semana_inicio: string;
  estado: "pendiente" | "aceptada" | "rechazada" | "cancelada";
  pasajero: string;
  pasajero_id: number;
};

export async function reservasDelPasajero(pasajeroId: number, desdeSemana: string) {
  return consultar<ReservaVista>(
    `SELECT re.id, re.ruta_id, re.semana_inicio, re.estado, u.nombre AS pasajero, u.id AS pasajero_id
     FROM reservas re JOIN usuarios u ON u.id = re.pasajero_id
     WHERE re.pasajero_id = ? AND re.semana_inicio >= ? AND re.estado IN ('pendiente', 'aceptada', 'rechazada')
     ORDER BY re.semana_inicio, re.id`,
    [pasajeroId, desdeSemana],
  );
}

export async function solicitudesPendientes(conductorId: number) {
  return consultar<ReservaVista>(
    `SELECT re.id, re.ruta_id, re.semana_inicio, re.estado, u.nombre AS pasajero, u.id AS pasajero_id
     FROM reservas re JOIN rutas ru ON ru.id = re.ruta_id JOIN usuarios u ON u.id = re.pasajero_id
     WHERE ru.conductor_id = ? AND re.estado = 'pendiente'
     ORDER BY re.semana_inicio, re.id`,
    [conductorId],
  );
}
