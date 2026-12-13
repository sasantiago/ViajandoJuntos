/**
 * IA de viajandoJuntos (RAG pequeño):
 *  1. extraerTrayecto: el modelo convierte el texto del pasajero en un JSON (zonas, días, hora). Si falta algo, pregunta.
 *  2. (el código busca las rutas: lib/busqueda.ts)
 *  3. explicarRutas: el modelo explica SOLO las rutas encontradas usando SOLO las fuentes adjuntas.
 * La pantalla muestra los datos de la ruta tal como están guardados y marca el texto de la IA como generado por IA.
 * La clave va en la variable secreta ANTHROPIC_API_KEY; sin ella se usa el intérprete local de respaldo.
 */
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import type { Coincidencia, Criterios } from "./busqueda";
import { FUENTES, kg, pesos } from "./fuentes";
import { interpretarLocal } from "./interprete-local";
import { ZONAS } from "./zonas";

const MODELO = process.env.CLAUDE_MODEL || "claude-opus-5-5";
const IDS_ZONAS = Object.keys(ZONAS) as [string, ...string[]];

export type Origen = "ia" | "local";

let cliente: Anthropic | null = null;
function clienteIA(): Anthropic | null {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  cliente ??= new Anthropic({ timeout: 45_000, maxRetries: 1 });
  return cliente;
}

export function iaDisponible(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

// ---------- 1. Extracción ----------

const EsquemaTrayecto = z.object({
  origen_zona: z.enum([...IDS_ZONAS, "desconocida"]),
  destino_zona: z.enum([...IDS_ZONAS, "desconocida"]),
  dias: z.array(z.number().int()),
  hora: z.string(),
  tipo_hora: z.enum(["llegada", "salida", "desconocida"]),
  pregunta: z.string(),
});

const SISTEMA_EXTRACCION = `Extraes datos de un trayecto en Bogotá escrito por un pasajero de una app de carro compartido.
Devuelve solo el JSON pedido:
- origen_zona y destino_zona: una de estas zonas (id: nombre y barrios o lugares que incluye):
${Object.entries(ZONAS)
  .map(([id, z]) => `  ${id}: ${z.nombre} (${z.alias.join(", ")})`)
  .join("\n")}
  Si el lugar no corresponde claramente a una zona de la lista, usa "desconocida". No adivines.
- dias: números de día (1 = lunes ... 7 = domingo). "Entre semana" o "de lunes a viernes" = [1,2,3,4,5]. Si no lo dice, [].
- hora: en formato 24 h "HH:MM". Si no la dice, "".
- tipo_hora: "llegada" si es la hora a la que debe llegar o entrar; "salida" si es la hora a la que sale. Si no se sabe, "desconocida".
- pregunta: si falta origen, destino, días u hora, una sola pregunta corta y amable en español para pedir lo que falta. Si no falta nada, "".`;

export async function extraerTrayecto(texto: string): Promise<{ criterios: Criterios; pregunta: string; origen: Origen }> {
  const local = () => {
    const r = interpretarLocal(texto);
    return { criterios: r, pregunta: r.pregunta, origen: "local" as const };
  };
  const ia = clienteIA();
  if (!ia) return local();
  try {
    const resp = await ia.messages.parse({
      model: MODELO,
      max_tokens: 2000,
      output_config: { effort: "low", format: zodOutputFormat(EsquemaTrayecto) },
      system: SISTEMA_EXTRACCION,
      messages: [{ role: "user", content: texto }],
    });
    if (resp.stop_reason === "refusal" || !resp.parsed_output) return local();
    const o = resp.parsed_output;
    const criterios: Criterios = {
      origen_zona: o.origen_zona === "desconocida" ? "" : o.origen_zona,
      destino_zona: o.destino_zona === "desconocida" ? "" : o.destino_zona,
      dias: [...new Set(o.dias.filter((d) => d >= 1 && d <= 7))].sort(),
      hora: /^([01]\d|2[0-3]):[0-5]\d$/.test(o.hora) ? o.hora : "",
      tipo_hora: o.tipo_hora === "desconocida" ? "" : o.tipo_hora,
    };
    return { criterios, pregunta: o.pregunta, origen: "ia" };
  } catch (e) {
    console.error("Error en extracción con IA, se usa el intérprete local:", e instanceof Error ? e.message : e);
    return local();
  }
}

// ---------- 3. Explicación con fuentes ----------

const EsquemaExplicacion = z.object({
  resumen: z.string(),
  explicaciones: z.array(z.object({ ruta_id: z.number().int(), texto: z.string() })),
});

const SISTEMA_EXPLICACION = `Eres el asistente de viajandoJuntos, un prototipo de carro compartido en Bogotá.
Explicas al pasajero, en español claro y breve, por qué cada ruta encontrada encaja con su trayecto.
Reglas:
- Usa SOLO las rutas y las fuentes que vienen en el mensaje. No inventes rutas, horarios, precios ni cifras.
- Para cada ruta escribe 1 o 2 frases: por qué encaja (zona, días y hora) y su aporte frente al pasaje y el CO2 evitado aproximado.
- Cita las fuentes con su id entre corchetes, por ejemplo [S1] para la tarifa y [S2] para el CO2.
- Si algo no está en los datos, di que no lo sabes.
- "resumen": una frase para el pasajero sobre las opciones encontradas.`;

export async function explicarRutas(
  texto: string,
  coincidencias: Coincidencia[],
): Promise<{ resumen: string; porRuta: Record<number, string>; origen: Origen }> {
  const local = () => ({
    resumen: `Encontré ${coincidencias.length} ruta${coincidencias.length === 1 ? "" : "s"} compatible${coincidencias.length === 1 ? "" : "s"} con tu trayecto.`,
    porRuta: Object.fromEntries(
      coincidencias.map((c) => [
        c.ruta.id,
        `${c.motivos.slice(0, 2).join(" ")} Pagas ${pesos(c.ruta.aporte)}, lo mismo que un pasaje [S1], y evitas cerca de ${kg(c.ruta.co2Kg ?? 0)} de CO₂ por viaje [S2].`,
      ]),
    ),
    origen: "local" as const,
  });
  const ia = clienteIA();
  if (!ia || coincidencias.length === 0) return local();

  const rutas = coincidencias.map((c) => ({
    ruta_id: c.ruta.id,
    origen: `${c.ruta.origenNombre} (${c.ruta.origen_ref})`,
    destino: `${c.ruta.destinoNombre} (${c.ruta.destino_ref})`,
    dias: c.ruta.diasTxt,
    sale: c.ruta.horaTxt,
    llega_aprox: c.ruta.llegadaTxt,
    cupos_libres_proxima_semana: c.ruta.disponibles,
    aporte_por_viaje: pesos(c.ruta.aporte),
    distancia_aprox_km: c.ruta.km,
    co2_evitado_aprox_kg: c.ruta.co2Kg,
    motivos_calculados: c.motivos,
  }));
  const fuentes = Object.values(FUENTES).map((f) => `[${f.id}] ${f.titulo}. ${f.texto} (${f.entidad})`);
  const contenido = `Trayecto del pasajero: """${texto}"""

Rutas encontradas por la app (datos guardados):
${JSON.stringify(rutas, null, 2)}

Fuentes que puedes citar:
${fuentes.join("\n")}`;

  try {
    const resp = await ia.messages.parse({
      model: MODELO,
      max_tokens: 4000,
      output_config: { effort: "low", format: zodOutputFormat(EsquemaExplicacion) },
      system: SISTEMA_EXPLICACION,
      messages: [{ role: "user", content: contenido }],
    });
    if (resp.stop_reason === "refusal" || !resp.parsed_output) return local();
    const validos = new Set(coincidencias.map((c) => c.ruta.id));
    // Control: solo se aceptan explicaciones de rutas que la app encontró.
    const porRuta = Object.fromEntries(
      resp.parsed_output.explicaciones.filter((e) => validos.has(e.ruta_id)).map((e) => [e.ruta_id, e.texto]),
    );
    return { resumen: resp.parsed_output.resumen, porRuta, origen: "ia" };
  } catch (e) {
    console.error("Error en explicación con IA, se usa el texto local:", e instanceof Error ? e.message : e);
    return local();
  }
}
