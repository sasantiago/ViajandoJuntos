import type { Ruta } from "@/lib/rutas";
import { fechaLegible } from "@/lib/tiempo";

/** Tarjeta de ruta. Los datos salen tal cual de la base de datos, nunca del texto de la IA. */
export default function RutaCard({ r, children }: { r: Ruta; children?: React.ReactNode }) {
  return (
    <div className="tarjeta ruta">
      <div className="ruta-cab">
        <strong>
          {r.origenNombre} → {r.destinoNombre}
        </strong>
        {r.es_prueba ? <span className="etiqueta prueba">Dato de prueba</span> : null}
      </div>
      {r.origen_ref || r.destino_ref ? (
        <div className="muted">
          {r.origen_ref ?? r.origenNombre} → {r.destino_ref ?? r.destinoNombre}
        </div>
      ) : null}
      <ul className="datos">
        <li>
          <b>Días:</b> {r.diasTxt}
        </li>
        <li>
          <b>Sale:</b> {r.horaTxt} · <b>llega aprox.:</b> {r.llegadaTxt}
        </li>
        <li>
          <b>Conductor:</b> {r.conductor} · {r.vehiculo}
        </li>
        {r.disponibles !== undefined && r.semanaInicio ? (
          <li>
            <b>Cupos libres semana del {fechaLegible(r.semanaInicio)}:</b> {r.disponibles} de {r.cupos}
          </li>
        ) : null}
      </ul>
      {children}
    </div>
  );
}
