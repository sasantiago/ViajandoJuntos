import ListaFuentes from "@/components/ListaFuentes";
import { pesos, TARIFA_PASAJE } from "@/lib/fuentes";

export default function Reglas() {
  return (
    <>
      <h1>Cómo funciona y reglas de reserva</h1>
      <ol className="tarjeta reglas">
        <li>El conductor publica su ruta habitual con origen, destino, días, hora de salida y número de cupos.</li>
        <li>
          El pasajero busca rutas cercanas a su origen y destino y reserva un cupo para la semana siguiente. Las reservas están
          abiertas toda la semana y <b>cierran el domingo a las 6:00 p. m.</b>
        </li>
        <li>El conductor acepta la reserva y queda confirmada la semana. No se pueden reservar más cupos de los que tiene la ruta.</li>
        <li>
          Cada día, el pasajero confirma si viaja o no <b>hasta 2 horas antes de la hora de salida</b>.
        </li>
        <li>Si el pasajero marca «No voy», su cupo queda libre ese día y aparece en «Cupos libres de hoy» para otro pasajero.</li>
        <li>
          El pasajero aporta {pesos(TARIFA_PASAJE)} por viaje, lo mismo que un pasaje de transporte público. Puede pagar por fuera
          de la app y el conductor marca que recibió el pago.
        </li>
      </ol>
      <ListaFuentes />
    </>
  );
}
