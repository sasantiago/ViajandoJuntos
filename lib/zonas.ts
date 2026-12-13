/**
 * Zonas de Bogotá usadas para emparejar rutas.
 * Las coordenadas son centros aproximados, solo para estimar distancias en el prototipo. No son datos oficiales.
 */

export type Zona = { nombre: string; lat: number; lon: number; alias: string[] };

export const ZONAS: Record<string, Zona> = {
  usaquen: { nombre: "Usaquén", lat: 4.703, lon: -74.03, alias: ["usaquen", "santa barbara", "cedritos", "unicentro", "toberin"] },
  suba: { nombre: "Suba", lat: 4.741, lon: -74.084, alias: ["suba", "niza", "colina", "prado veraniego", "alhambra"] },
  engativa: { nombre: "Engativá", lat: 4.707, lon: -74.111, alias: ["engativa", "minuto de dios", "boyaca real", "normandia", "alamos"] },
  chapinero: { nombre: "Chapinero", lat: 4.645, lon: -74.062, alias: ["chapinero", "zona g", "zona rosa", "calle 72", "calle 63", "javeriana", "lourdes"] },
  barrios_unidos: { nombre: "Barrios Unidos", lat: 4.667, lon: -74.078, alias: ["barrios unidos", "calle 80", "polo club", "siete de agosto", "7 de agosto"] },
  teusaquillo: { nombre: "Teusaquillo", lat: 4.636, lon: -74.088, alias: ["teusaquillo", "galerias", "campin", "universidad nacional", "palermo"] },
  salitre: { nombre: "Salitre / Calle 26", lat: 4.653, lon: -74.108, alias: ["salitre", "calle 26", "ciudad salitre", "corferias", "gran estacion"] },
  centro: { nombre: "Centro", lat: 4.6, lon: -74.073, alias: ["centro", "candelaria", "santa fe", "las aguas", "los andes", "san victorino"] },
  fontibon: { nombre: "Fontibón", lat: 4.678, lon: -74.141, alias: ["fontibon", "modelia", "hayuelos", "aeropuerto", "zona franca"] },
  kennedy: { nombre: "Kennedy", lat: 4.627, lon: -74.15, alias: ["kennedy", "americas", "castilla", "timiza", "banderas"] },
  puente_aranda: { nombre: "Puente Aranda", lat: 4.615, lon: -74.11, alias: ["puente aranda", "zona industrial", "carrera 30", "ricaurte"] },
  bosa: { nombre: "Bosa", lat: 4.618, lon: -74.19, alias: ["bosa", "portal sur", "porvenir"] },
};

const FACTOR_VIA = 1.3; // la distancia por calle es mayor que en línea recta

export function nombreZona(id: string): string {
  return ZONAS[id]?.nombre ?? id;
}

function lineaRectaKm(a: string, b: string): number {
  const za = ZONAS[a], zb = ZONAS[b];
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(zb.lat - za.lat), dLon = rad(zb.lon - za.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(za.lat)) * Math.cos(rad(zb.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Distancia aproximada por vía entre dos zonas (km, 1 decimal). */
export function distanciaKm(a: string, b: string): number | null {
  if (!ZONAS[a] || !ZONAS[b]) return null;
  if (a === b) return 3;
  return Math.round(lineaRectaKm(a, b) * FACTOR_VIA * 10) / 10;
}

/** Zonas cercanas (en línea recta) a la zona dada, sin incluirla. */
export function vecinas(id: string, radioKm = 5): Set<string> {
  if (!ZONAS[id]) return new Set();
  return new Set(Object.keys(ZONAS).filter((z) => z !== id && lineaRectaKm(id, z) <= radioKm));
}

export function opcionesZonas(): { id: string; nombre: string }[] {
  return Object.entries(ZONAS)
    .map(([id, z]) => ({ id, nombre: z.nombre }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}
