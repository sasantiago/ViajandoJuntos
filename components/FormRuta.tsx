"use client";

import { useActionState } from "react";
import { publicarRuta, type EstadoForm } from "@/app/conductor/acciones";

const DIAS = [
  [1, "Lun"],
  [2, "Mar"],
  [3, "Mié"],
  [4, "Jue"],
  [5, "Vie"],
  [6, "Sáb"],
  [7, "Dom"],
] as const;

export default function FormRuta({ zonas }: { zonas: { id: string; nombre: string }[] }) {
  const [estado, accion, enviando] = useActionState<EstadoForm, FormData>(publicarRuta, {});
  const v = estado.valores ?? {};
  const val = (k: string, porDefecto: string) => (typeof v[k] === "string" ? (v[k] as string) : porDefecto);
  const diasMarcados = Array.isArray(v.dias) ? v.dias.map(Number) : [1, 2, 3, 4, 5];
  return (
    <form action={accion} className="tarjeta" key={estado.n ?? 0}>
      <h2>Publicar una ruta semanal</h2>
      <div className="grid dos">
        <div>
          <label htmlFor="origen">Zona de origen</label>
          <select id="origen" name="origen" required defaultValue={val("origen", "")}>
            <option value="" disabled>
              Elige…
            </option>
            {zonas.map((z) => (
              <option key={z.id} value={z.id}>
                {z.nombre}
              </option>
            ))}
          </select>
          <label htmlFor="origen_ref">Punto de encuentro (opcional)</label>
          <input id="origen_ref" name="origen_ref" placeholder="Ej.: Av. Suba con Calle 116" maxLength={120} defaultValue={val("origen_ref", "")} />
        </div>
        <div>
          <label htmlFor="destino">Zona de destino</label>
          <select id="destino" name="destino" required defaultValue={val("destino", "")}>
            <option value="" disabled>
              Elige…
            </option>
            {zonas.map((z) => (
              <option key={z.id} value={z.id}>
                {z.nombre}
              </option>
            ))}
          </select>
          <label htmlFor="destino_ref">Punto de llegada (opcional)</label>
          <input id="destino_ref" name="destino_ref" placeholder="Ej.: Calle 72 con Carrera 7" maxLength={120} defaultValue={val("destino_ref", "")} />
        </div>
      </div>

      <label>Días que haces el recorrido</label>
      <div className="dias">
        {DIAS.map(([n, t]) => (
          <label key={n}>
            <input type="checkbox" name="dias" value={n} defaultChecked={diasMarcados.includes(n)} /> {t}
          </label>
        ))}
      </div>

      <div className="grid tres">
        <div>
          <label htmlFor="hora">Hora de salida</label>
          <input id="hora" name="hora" type="time" required defaultValue={val("hora", "07:00")} />
        </div>
        <div>
          <label htmlFor="duracion">Duración aprox. (min)</label>
          <input id="duracion" name="duracion" type="number" min={10} max={180} defaultValue={val("duracion", "45")} required />
        </div>
        <div>
          <label htmlFor="cupos">Cupos para pasajeros</label>
          <input id="cupos" name="cupos" type="number" min={1} max={6} defaultValue={val("cupos", "3")} required />
        </div>
      </div>

      {estado.error ? <div className="flash flash-error">{estado.error}</div> : null}
      {estado.ok ? <div className="flash flash-ok">{estado.ok}</div> : null}
      <p>
        <button className="btn" type="submit" disabled={enviando}>
          {enviando ? "Publicando…" : "Publicar ruta"}
        </button>
      </p>
    </form>
  );
}
