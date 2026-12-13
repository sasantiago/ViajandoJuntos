/** Consultas de rutas y su presentación. */
import { consultar, uno } from "./db";
import { co2EvitadoKg, TARIFA_PASAJE } from "./fuentes";
import { diasLegibles, horaLegible, parseDias, sumarMinutos } from "./tiempo";
import { distanciaKm, nombreZona } from "./zonas";

export type Ruta = {
  id: number;
  conductor_id: number;
  conductor: string;
  vehiculo: string | null;
  placa: string | null;
  origen_zona: string;
  destino_zona: string;
  origen_ref: string | null;
  destino_ref: string | null;
  dias: string;
  hora_salida: string;
  duracion_min: number;
  cupos: number;
  auto_acepta: number;
  activa: number;
  es_prueba: number;
  // calculados
  diasLista: number[];
  diasTxt: string;
  origenNombre: string;
  destinoNombre: string;
  horaTxt: string;
  llegada: string;
  llegadaTxt: string;
  km: number | null;
  co2Kg: number | null;
  aporte: number;
  semanaInicio?: string;
  disponibles?: number;
};

const SQL_RUTA = `
  SELECT r.*, u.nombre AS conductor, v.descripcion AS vehiculo, v.placa AS placa
  FROM rutas r
  JOIN usuarios u ON u.id = r.conductor_id
  LEFT JOIN vehiculos v ON v.id = r.vehiculo_id`;

/** Reservas que ocupan cupo en una semana (pendientes y aceptadas). */
export async function cuposOcupados(rutaId: number, semanaInicio: string): Promise<number> {
  const f = await uno<{ n: number }>(
    "SELECT COUNT(*) AS n FROM reservas WHERE ruta_id = ? AND semana_inicio = ? AND estado IN ('pendiente', 'aceptada')",
    [rutaId, semanaInicio],
  );
  return Number(f?.n ?? 0);
}

async function enriquecer(f: any, semanaInicio?: string): Promise<Ruta> {
  const diasLista = parseDias(f.dias);
  const km = distanciaKm(f.origen_zona, f.destino_zona);
  const llegada = sumarMinutos(f.hora_salida, f.duracion_min);
  const r: Ruta = {
    ...f,
    diasLista,
    diasTxt: diasLegibles(diasLista),
    origenNombre: nombreZona(f.origen_zona),
    destinoNombre: nombreZona(f.destino_zona),
    horaTxt: horaLegible(f.hora_salida),
    llegada,
    llegadaTxt: horaLegible(llegada),
    km,
    co2Kg: co2EvitadoKg(km),
    aporte: TARIFA_PASAJE,
  };
  if (semanaInicio) {
    r.semanaInicio = semanaInicio;
    r.disponibles = Math.max(0, r.cupos - (await cuposOcupados(r.id, semanaInicio)));
  }
  return r;
}

export async function obtenerRuta(id: number, semanaInicio?: string): Promise<Ruta | null> {
  const f = await uno(SQL_RUTA + " WHERE r.id = ?", [id]);
  return f ? enriquecer(f, semanaInicio) : null;
}

export async function listarRutas(semanaInicio?: string, filtro: { conductorId?: number } = {}): Promise<Ruta[]> {
  const where = ["r.activa = 1"];
  const params: unknown[] = [];
  if (filtro.conductorId) {
    where.push("r.conductor_id = ?");
    params.push(filtro.conductorId);
  }
  const filas = await consultar(`${SQL_RUTA} WHERE ${where.join(" AND ")} ORDER BY r.hora_salida, r.id`, params);
  return Promise.all(filas.map((f) => enriquecer(f, semanaInicio)));
}
