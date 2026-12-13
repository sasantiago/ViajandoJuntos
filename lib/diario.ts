/** Confirmación diaria (F1-08) y cupos libres del día (F1-09). */
import { consultar, transaccion } from "./db";
import { ErrorReserva } from "./reservas";
import { ahoraMs, bogotaAMs, fechasDeSemana, hoy, limiteConfirmacionMs, lunesDe, parseDias } from "./tiempo";

export type DiaViaje = {
  reservaId: number;
  rutaId: number;
  fecha: string;
  estado: "voy" | "no_voy" | null;
  limiteMs: number;
  editable: boolean;
  cupoTomado: boolean; // si marcó "no voy" y otra persona ya tomó el cupo
};

/** Días de viaje de una reserva aceptada (desde hoy), con su confirmación. */
export async function diasDeReserva(reserva: { id: number; ruta_id: number; semana_inicio: string }, ruta: { dias: string; hora_salida: string }) {
  const desde = hoy();
  const fechas = fechasDeSemana(reserva.semana_inicio, parseDias(ruta.dias)).filter((f) => f >= desde);
  const conf = await consultar<{ fecha: string; estado: "voy" | "no_voy" }>("SELECT fecha, estado FROM confirmaciones WHERE reserva_id = ?", [reserva.id]);
  const libres = await consultar<{ fecha: string; tomado_por: number | null }>(
    "SELECT fecha, tomado_por FROM cupos_libres WHERE reserva_origen_id = ?",
    [reserva.id],
  );
  const ahora = ahoraMs();
  return fechas.map((fecha): DiaViaje => {
    const limiteMs = limiteConfirmacionMs(fecha, ruta.hora_salida);
    const tomado = libres.some((l) => l.fecha === fecha && l.tomado_por);
    return {
      reservaId: reserva.id,
      rutaId: reserva.ruta_id,
      fecha,
      estado: conf.find((c) => c.fecha === fecha)?.estado ?? null,
      limiteMs,
      editable: ahora < limiteMs && !tomado,
      cupoTomado: tomado,
    };
  });
}

/**
 * El pasajero marca "voy" o "no voy" para un día, hasta 2 horas antes de la salida.
 * "No voy" publica el cupo en la oferta del día; volver a "voy" lo retira si nadie lo ha tomado.
 */
export async function confirmarDia(reservaId: number, pasajeroId: number, fecha: string, estado: "voy" | "no_voy") {
  return transaccion(async (con) => {
    const [[r]] = (await con.query(
      `SELECT re.id, re.ruta_id, re.semana_inicio, re.estado, ru.dias, ru.hora_salida
       FROM reservas re JOIN rutas ru ON ru.id = re.ruta_id
       WHERE re.id = ? AND re.pasajero_id = ? FOR UPDATE`,
      [reservaId, pasajeroId],
    )) as any;
    if (!r) throw new ErrorReserva("No encontré esa reserva.");
    if (r.estado !== "aceptada") throw new ErrorReserva("Solo puedes confirmar días de una reserva aceptada por el conductor.");
    if (!fechasDeSemana(r.semana_inicio, parseDias(r.dias)).includes(fecha)) throw new ErrorReserva("Esa ruta no opera ese día.");
    if (ahoraMs() >= limiteConfirmacionMs(fecha, r.hora_salida)) {
      throw new ErrorReserva("Ya pasó la hora límite: se confirma hasta 2 horas antes de la salida.");
    }
    const [[libre]] = (await con.query("SELECT id, tomado_por FROM cupos_libres WHERE reserva_origen_id = ? AND fecha = ? FOR UPDATE", [
      reservaId,
      fecha,
    ])) as any;
    if (libre?.tomado_por) throw new ErrorReserva("Otro pasajero ya tomó tu cupo de ese día.");

    await con.query(
      `INSERT INTO confirmaciones (reserva_id, fecha, estado) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE estado = VALUES(estado)`,
      [reservaId, fecha, estado],
    );
    if (estado === "no_voy" && !libre) {
      await con.query("INSERT INTO cupos_libres (ruta_id, fecha, reserva_origen_id) VALUES (?, ?, ?)", [r.ruta_id, fecha, reservaId]);
    }
    if (estado === "voy" && libre) {
      await con.query("DELETE FROM cupos_libres WHERE id = ?", [libre.id]);
    }
  });
}

export type CupoLibre = { id: number; ruta_id: number; fecha: string; reserva_origen_id: number; tomado_por: number | null; hora_salida: string };

/** Cupos liberados hoy que todavía no tomó nadie y cuya ruta no ha salido. */
export async function cuposLibresDeHoy(paraUsuario: number): Promise<CupoLibre[]> {
  const fecha = hoy();
  const filas = await consultar<CupoLibre & { conductor_id: number; pasajero_origen: number }>(
    `SELECT cl.id, cl.ruta_id, cl.fecha, cl.reserva_origen_id, cl.tomado_por, ru.hora_salida,
            ru.conductor_id, re.pasajero_id AS pasajero_origen
     FROM cupos_libres cl
     JOIN rutas ru ON ru.id = cl.ruta_id
     JOIN reservas re ON re.id = cl.reserva_origen_id
     WHERE cl.fecha = ? AND cl.tomado_por IS NULL AND ru.activa = 1
     ORDER BY ru.hora_salida, cl.id`,
    [fecha],
  );
  const ahora = ahoraMs();
  return filas.filter((f) => f.conductor_id !== paraUsuario && f.pasajero_origen !== paraUsuario && bogotaAMs(f.fecha, f.hora_salida) > ahora);
}

/** Otro pasajero toma un cupo libre solo por ese día. La actualización es atómica: nadie más lo puede tomar. */
export async function tomarCupo(cupoId: number, pasajeroId: number) {
  return transaccion(async (con) => {
    const [[c]] = (await con.query(
      `SELECT cl.id, cl.fecha, cl.ruta_id, cl.tomado_por, ru.hora_salida, ru.conductor_id, re.pasajero_id AS pasajero_origen
       FROM cupos_libres cl JOIN rutas ru ON ru.id = cl.ruta_id JOIN reservas re ON re.id = cl.reserva_origen_id
       WHERE cl.id = ? FOR UPDATE`,
      [cupoId],
    )) as any;
    if (!c) throw new ErrorReserva("Ese cupo ya no existe.");
    if (c.tomado_por) throw new ErrorReserva("Otra persona tomó ese cupo primero.");
    if (c.fecha !== hoy()) throw new ErrorReserva("Ese cupo no es de hoy.");
    if (bogotaAMs(c.fecha, c.hora_salida) <= ahoraMs()) throw new ErrorReserva("Esa ruta ya salió.");
    if (c.conductor_id === pasajeroId || c.pasajero_origen === pasajeroId) throw new ErrorReserva("No puedes tomar ese cupo.");
    const [[ya]] = (await con.query("SELECT id FROM cupos_libres WHERE ruta_id = ? AND fecha = ? AND tomado_por = ?", [c.ruta_id, c.fecha, pasajeroId])) as any;
    if (ya) throw new ErrorReserva("Ya tienes un cupo en esa ruta hoy.");
    await con.query("UPDATE cupos_libres SET tomado_por = ?, tomado_en = NOW() WHERE id = ? AND tomado_por IS NULL", [pasajeroId, cupoId]);
  });
}

/** Cupos del día que el pasajero tomó (desde esta semana). */
export async function cuposTomados(pasajeroId: number) {
  return consultar<{ id: number; ruta_id: number; fecha: string }>(
    "SELECT id, ruta_id, fecha FROM cupos_libres WHERE tomado_por = ? AND fecha >= ? ORDER BY fecha",
    [pasajeroId, lunesDe(hoy())],
  );
}

