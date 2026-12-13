/** Cifras públicas y textos que la app (y la IA) puede citar. Toda cifra pública muestra su fuente (RNF-05). */

export const TARIFA_PASAJE = 3550; // COP, tarifa TransMilenio/SITP 2026
export const FACTOR_CO2_KG_KM = 0.249; // kg CO2 por km de un carro de pasajeros típico (~400 g por milla)

export type Fuente = { id: string; titulo: string; entidad: string; url: string; texto: string };

export const FUENTES: Record<string, Fuente> = {
  S1: {
    id: "S1",
    titulo: "Tarifa de TransMilenio y SITP 2026: $3.550",
    entidad: "Alcaldía de Bogotá (bogota.gov.co)",
    url: "https://bogota.gov.co/mi-ciudad/movilidad/tarifa-sitp-transmilenio-transmizonal-y-transmicable-bogota-2026",
    texto:
      "La tarifa del pasaje de TransMilenio y SITP en Bogotá para 2026 es de $3.550. " +
      "En viajandoJuntos el pasajero paga un aporte fijo igual a ese pasaje por cada viaje.",
  },
  S2: {
    id: "S2",
    titulo: "Emisiones de un carro de pasajeros típico: ~400 g de CO₂ por milla (≈ 0,249 kg/km)",
    entidad: "Agencia de Protección Ambiental de EE. UU. (EPA)",
    url: "https://www.epa.gov/greenhouse-gas-emissions/greenhouse-gas-emissions-typical-passenger-vehicle",
    texto:
      "Un vehículo de pasajeros típico emite cerca de 400 gramos de CO2 por milla, unos 0,249 kg por km. " +
      "viajandoJuntos estima el CO2 evitado como la distancia aproximada del trayecto por ese factor, " +
      "suponiendo que el pasajero habría hecho el viaje en un carro propio. Es una aproximación.",
  },
  S3: {
    id: "S3",
    titulo: "Reglas de reserva de viajandoJuntos",
    entidad: "viajandoJuntos (reglas del prototipo)",
    url: "/reglas",
    texto:
      "El pasajero reserva un cupo para toda la semana siguiente; las reservas cierran el domingo a las 6:00 p. m. " +
      "El conductor acepta la reserva. Cada día el pasajero confirma si va o no hasta 2 horas antes de la hora de salida. " +
      "Si marca que no va, su cupo queda libre ese día y otro pasajero lo puede tomar. " +
      "El pago puede hacerse por fuera de la app y el conductor lo marca como recibido.",
  },
};

export function co2EvitadoKg(km: number | null): number | null {
  return km == null ? null : Math.round(km * FACTOR_CO2_KG_KM * 100) / 100;
}

export function pesos(valor: number): string {
  return "$" + valor.toLocaleString("es-CO").replace(/,/g, ".");
}

export function kg(valor: number): string {
  return valor.toLocaleString("es-CO", { maximumFractionDigits: 2 }) + " kg";
}
