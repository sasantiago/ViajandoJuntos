/**
 * Paso 3 del flujo de IA: el emparejamiento lo hace el código sobre las rutas guardadas, sin IA.
 * Así la IA no puede inventar rutas, horarios ni precios.
 */
import { listarRutas, type Ruta } from "./rutas";
import { aMinutos, diasLegibles, horaLegible } from "./tiempo";
import { nombreZona, vecinas } from "./zonas";

export type Criterios = {
  origen_zona: string; // id de zona o ""
  destino_zona: string;
  dias: number[]; // 1 = lunes ... 7 = domingo
  hora: string; // HH:MM o ""
  tipo_hora: "llegada" | "salida" | "";
};

export type Coincidencia = {
  ruta: Ruta;
  puntaje: number;
  motivos: string[]; // razones calculadas por el código (no por la IA)
  diasComunes: number[];
};

const VENTANA_LLEGADA_ANTES = 60; // llegar hasta 60 min antes de la hora pedida
const VENTANA_LLEGADA_DESPUES = 5;
const VENTANA_SALIDA = 45;

export function criteriosCompletos(c: Criterios): string[] {
  const faltan: string[] = [];
  if (!c.origen_zona) faltan.push("origen");
  if (!c.destino_zona) faltan.push("destino");
  if (c.dias.length === 0) faltan.push("días");
  if (!c.hora) faltan.push("hora");
  return faltan;
}

export async function buscarRutas(c: Criterios, semana: string, excluirConductor?: number): Promise<Coincidencia[]> {
  const rutas = await listarRutas(semana);
  const vecOrigen = vecinas(c.origen_zona);
  const vecDestino = vecinas(c.destino_zona);
  const tipo = c.tipo_hora || "llegada";
  const res: Coincidencia[] = [];

  for (const r of rutas) {
    if (excluirConductor && r.conductor_id === excluirConductor) continue;
    const origenExacto = r.origen_zona === c.origen_zona;
    const destinoExacto = r.destino_zona === c.destino_zona;
    if (!origenExacto && !vecOrigen.has(r.origen_zona)) continue;
    if (!destinoExacto && !vecDestino.has(r.destino_zona)) continue;

    const diasComunes = r.diasLista.filter((d) => c.dias.includes(d));
    if (diasComunes.length === 0) continue;

    const pedida = aMinutos(c.hora);
    let diferencia: number;
    let motivoHora: string;
    if (tipo === "llegada") {
      const llegada = aMinutos(r.llegada);
      if (llegada < pedida - VENTANA_LLEGADA_ANTES || llegada > pedida + VENTANA_LLEGADA_DESPUES) continue;
      diferencia = pedida - llegada;
      motivoHora =
        diferencia >= 0
          ? `Llega aprox. a las ${r.llegadaTxt}, ${diferencia} min antes de tu hora (${horaLegible(c.hora)}).`
          : `Llega aprox. a las ${r.llegadaTxt}, ${-diferencia} min después de tu hora (${horaLegible(c.hora)}).`;
    } else {
      const salida = aMinutos(r.hora_salida);
      diferencia = salida - pedida;
      if (Math.abs(diferencia) > VENTANA_SALIDA) continue;
      motivoHora = `Sale a las ${r.horaTxt}; tú quieres salir a las ${horaLegible(c.hora)}.`;
    }

    const motivos = [
      origenExacto ? `Sale de tu zona (${r.origenNombre}).` : `Sale de una zona vecina a la tuya (${r.origenNombre}, cerca de ${nombreZona(c.origen_zona)}).`,
      destinoExacto ? `Llega a tu zona de destino (${r.destinoNombre}).` : `Llega a una zona vecina a tu destino (${r.destinoNombre}, cerca de ${nombreZona(c.destino_zona)}).`,
      diasComunes.length === c.dias.length
        ? `Opera todos los días que pediste (${diasLegibles(diasComunes)}).`
        : `Opera ${diasComunes.length} de los ${c.dias.length} días que pediste (${diasLegibles(diasComunes)}).`,
      motivoHora,
    ];
    if (r.disponibles === 0) motivos.push("No le quedan cupos para la próxima semana.");

    const puntaje =
      (origenExacto ? 30 : 10) +
      (destinoExacto ? 30 : 10) +
      Math.round((20 * diasComunes.length) / c.dias.length) +
      Math.max(0, 20 - Math.round(Math.abs(diferencia) / 3)) +
      ((r.disponibles ?? 0) > 0 ? 10 : -50);
    res.push({ ruta: r, puntaje, motivos, diasComunes });
  }
  return res.sort((a, b) => b.puntaje - a.puntaje).slice(0, 5);
}
