/**
 * Intérprete local de respaldo: se usa solo si no hay clave de la API de Claude o si la llamada falla.
 * Reconoce zonas, días y hora con reglas simples. La pantalla avisa cuando se usa.
 */
import type { Criterios } from "./busqueda";
import { ZONAS } from "./zonas";

const DIAS_NOMBRE: [string, number][] = [
  ["lunes", 1],
  ["martes", 2],
  ["miercoles", 3],
  ["jueves", 4],
  ["viernes", 5],
  ["sabado", 6],
  ["domingo", 7],
];

export function normalizar(t: string): string {
  return t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ");
}

function zonasMencionadas(t: string): { id: string; pos: number }[] {
  const hallazgos: { id: string; pos: number }[] = [];
  for (const [id, z] of Object.entries(ZONAS)) {
    let mejor = -1;
    for (const alias of [normalizar(z.nombre), ...z.alias]) {
      const m = new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).exec(t);
      if (m && (mejor === -1 || m.index < mejor)) mejor = m.index;
    }
    if (mejor >= 0) hallazgos.push({ id, pos: mejor });
  }
  return hallazgos.sort((a, b) => a.pos - b.pos);
}

function dias(t: string): number[] {
  if (/todos los dias|toda la semana|diario/.test(t)) return [1, 2, 3, 4, 5, 6, 7];
  if (/entre semana|dias habiles|lunes a viernes|de lunes a viernes/.test(t)) return [1, 2, 3, 4, 5];
  if (/fines? de semana/.test(t)) return [6, 7];
  const rango = /(lunes|martes|miercoles|jueves|viernes|sabado|domingo) a (lunes|martes|miercoles|jueves|viernes|sabado|domingo)/.exec(t);
  if (rango) {
    const a = DIAS_NOMBRE.find(([n]) => n === rango[1])![1];
    const b = DIAS_NOMBRE.find(([n]) => n === rango[2])![1];
    return Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
  }
  return DIAS_NOMBRE.filter(([n]) => new RegExp(`\\b${n}s?\\b`).test(t)).map(([, d]) => d);
}

function hora(t: string): { hora: string; tipo: Criterios["tipo_hora"] } {
  const m = /(?:a las|las|a la|tipo|como a las)\s*(\d{1,2})(?:[:.h](\d{2}))?\s*(a\.? ?m\.?|p\.? ?m\.?|de la manana|de la tarde|de la noche)?/.exec(t);
  if (!m) return { hora: "", tipo: "" };
  let h = Number(m[1]);
  const min = m[2] ? Number(m[2]) : 0;
  const suf = m[3] ?? "";
  if (/p|tarde|noche/.test(suf) && h < 12) h += 12;
  if (/a\.? ?m|manana/.test(suf) && h === 12) h = 0;
  if (h > 23 || min > 59) return { hora: "", tipo: "" };
  const antes = t.slice(Math.max(0, m.index - 40), m.index);
  const tipo: Criterios["tipo_hora"] = /(salgo|salir|sale|recoj|recog)/.test(antes) ? "salida" : "llegada";
  return { hora: `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`, tipo };
}

export function interpretarLocal(texto: string): Criterios & { pregunta: string } {
  const t = normalizar(texto);
  const zonas = zonasMencionadas(t);
  let origen = "";
  let destino = "";
  // Palabras que suelen indicar el origen y el destino
  const marcaOrigen = /(vivo en|desde|salgo de|de mi casa en|resido en)\s/;
  const marcaDestino = /(trabajo en|estudio en|hasta|voy a|voy para|llegar a|entro en|oficina en|universidad en)\s/;
  for (const z of zonas) {
    const previo = t.slice(Math.max(0, z.pos - 20), z.pos);
    if (!origen && marcaOrigen.test(previo)) origen = z.id;
    else if (!destino && marcaDestino.test(previo)) destino = z.id;
  }
  const restantes = zonas.map((z) => z.id).filter((id) => id !== origen && id !== destino);
  if (!origen && restantes.length) origen = restantes.shift()!;
  if (!destino && restantes.length) destino = restantes.shift()!;

  const d = dias(t);
  const h = hora(t);
  const faltan: string[] = [];
  if (!origen) faltan.push("desde qué barrio o zona sales");
  if (!destino) faltan.push("a qué zona vas");
  if (d.length === 0) faltan.push("qué días viajas");
  if (!h.hora) faltan.push("a qué hora necesitas llegar o salir");
  return {
    origen_zona: origen,
    destino_zona: destino,
    dias: d,
    hora: h.hora,
    tipo_hora: h.tipo,
    pregunta: faltan.length ? `Para buscar bien me falta saber ${faltan.join(", ")}.` : "",
  };
}
