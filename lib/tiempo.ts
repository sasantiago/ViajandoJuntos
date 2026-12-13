/**
 * Reloj de la app en hora de Colombia y reglas del ciclo semanal.
 * Colombia usa UTC-5 todo el año (sin horario de verano), así que basta con desplazar 5 horas.
 * Las fechas se manejan como texto 'YYYY-MM-DD'.
 */

const OFFSET_MS = 5 * 60 * 60 * 1000;
export const HORAS_ANTES_CONFIRMAR = 2;

export const DIAS: Record<number, string> = { 1: "Lunes", 2: "Martes", 3: "Miércoles", 4: "Jueves", 5: "Viernes", 6: "Sábado", 7: "Domingo" };
export const DIAS_CORTOS: Record<number, string> = { 1: "Lun", 2: "Mar", 3: "Mié", 4: "Jue", 5: "Vie", 6: "Sáb", 7: "Dom" };
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** Momento actual (ms). Se puede fijar con DEMO_AHORA=2026-12-14T07:00 para probar. */
export function ahoraMs(): number {
  const fijo = process.env.DEMO_AHORA;
  return fijo ? bogotaAMs(fijo.slice(0, 10), fijo.slice(11, 16) || "00:00") : Date.now();
}

/** Convierte fecha y hora de Bogotá a milisegundos epoch. */
export function bogotaAMs(fecha: string, hora = "00:00"): number {
  const [y, m, d] = fecha.split("-").map(Number);
  const [hh, mm] = hora.split(":").map(Number);
  return Date.UTC(y, m - 1, d, hh, mm) + OFFSET_MS;
}

/** Fecha 'YYYY-MM-DD' en Bogotá para un momento dado. */
export function fechaDe(ms: number): string {
  return new Date(ms - OFFSET_MS).toISOString().slice(0, 10);
}

export function hoy(): string {
  return fechaDe(ahoraMs());
}

export function sumarDias(fecha: string, n: number): string {
  const [y, m, d] = fecha.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** Día ISO de la semana: 1 = lunes ... 7 = domingo. */
export function diaIso(fecha: string): number {
  const [y, m, d] = fecha.split("-").map(Number);
  const w = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return w === 0 ? 7 : w;
}

export function lunesDe(fecha: string): string {
  return sumarDias(fecha, 1 - diaIso(fecha));
}

/** Las reservas de una semana cierran el domingo anterior a las 6:00 p. m. */
export function cierreReservasMs(semanaInicio: string): number {
  return bogotaAMs(sumarDias(semanaInicio, -1), "18:00");
}

/** Lunes de la próxima semana que todavía acepta reservas. */
export function semanaReservable(ms = ahoraMs()): string {
  let siguiente = sumarDias(lunesDe(fechaDe(ms)), 7);
  if (ms >= cierreReservasMs(siguiente)) siguiente = sumarDias(siguiente, 7);
  return siguiente;
}

/** Fechas de la semana en las que opera la ruta. */
export function fechasDeSemana(semanaInicio: string, dias: number[]): string[] {
  return [...dias].sort().map((d) => sumarDias(semanaInicio, d - 1));
}

/** Hasta cuándo se puede confirmar o cancelar el viaje de un día (2 horas antes de la salida). */
export function limiteConfirmacionMs(fecha: string, horaSalida: string): number {
  return bogotaAMs(fecha, horaSalida) - HORAS_ANTES_CONFIRMAR * 60 * 60 * 1000;
}

export function parseDias(texto: string): number[] {
  return texto.split(",").filter(Boolean).map(Number);
}

export function diasLegibles(dias: number[]): string {
  const k = [...dias].sort().join(",");
  if (k === "1,2,3,4,5") return "Lunes a viernes";
  if (k === "1,2,3,4,5,6,7") return "Todos los días";
  if (k === "6,7") return "Fines de semana";
  return [...dias].sort().map((d) => DIAS_CORTOS[d]).join(", ");
}

export function fechaLegible(fecha: string): string {
  const [, m, d] = fecha.split("-").map(Number);
  return `${DIAS[diaIso(fecha)]} ${d} ${MESES[m - 1]}`;
}

export function horaLegible(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "a. m." : "p. m."}`;
}

export function sumarMinutos(hhmm: string, minutos: number): string {
  const [h, m] = hhmm.split(":").map(Number);
  const t = (((h * 60 + m + minutos) % 1440) + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}

export function aMinutos(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function momentoLegible(ms: number): string {
  const f = fechaDe(ms);
  const hhmm = new Date(ms - OFFSET_MS).toISOString().slice(11, 16);
  return `${fechaLegible(f)}, ${horaLegible(hhmm)}`;
}
