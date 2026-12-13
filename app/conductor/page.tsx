import FormRuta from "@/components/FormRuta";
import RutaCard from "@/components/RutaCard";
import { solicitudesPendientes } from "@/lib/reservas";
import { listarRutas, obtenerRuta } from "@/lib/rutas";
import { exigirUsuario } from "@/lib/sesion";
import { fechaLegible, semanaReservable } from "@/lib/tiempo";
import { opcionesZonas } from "@/lib/zonas";
import { despublicarRuta, responderSolicitud } from "./acciones";

type Props = { searchParams: Promise<{ ok?: string; error?: string }> };

export default async function Conductor({ searchParams }: Props) {
  const u = await exigirUsuario("conductor");
  const { ok, error } = await searchParams;
  const solicitudes = await solicitudesPendientes(u.id);
  const conRuta = await Promise.all(solicitudes.map(async (s) => ({ s, ruta: await obtenerRuta(s.ruta_id, s.semana_inicio) })));
  const semana = semanaReservable();
  const rutas = await listarRutas(semana, { conductorId: u.id });
  return (
    <>
      <h1>Panel del conductor</h1>
      <p className="muted">
        {u.nombre} · perfil ficticio de prueba <span className="etiqueta prueba">Dato de prueba</span>
      </p>

      {ok ? <div className="flash flash-ok">{ok}</div> : null}
      {error ? <div className="flash flash-error">{error}</div> : null}

      <h2>Solicitudes de reserva</h2>
      {conRuta.length === 0 ? <p className="muted">No tienes solicitudes pendientes.</p> : null}
      <div className="grid dos">
        {conRuta.map(({ s, ruta }) => (
          <div key={s.id} className="tarjeta">
            <strong>{s.pasajero}</strong> <span className="etiqueta prueba">Dato de prueba</span>
            <p>
              Quiere un cupo en <b>{ruta?.origenNombre} → {ruta?.destinoNombre}</b> ({ruta?.horaTxt}) la semana del{" "}
              {fechaLegible(s.semana_inicio)}.
              <br />
              <span className="muted">
                Cupos ocupados: {ruta ? ruta.cupos - (ruta.disponibles ?? 0) : "?"} de {ruta?.cupos}
              </span>
            </p>
            <form action={responderSolicitud} className="acciones">
              <input type="hidden" name="reserva_id" value={s.id} />
              <button className="btn exito chico" type="submit" name="decision" value="aceptar">
                Aceptar
              </button>
              <button className="btn peligro chico" type="submit" name="decision" value="rechazar">
                Rechazar
              </button>
            </form>
          </div>
        ))}
      </div>

      <h2>Mis rutas</h2>
      {rutas.length === 0 ? <p className="muted">Todavía no has publicado rutas.</p> : null}
      <div className="grid dos">
        {rutas.map((r) => (
          <RutaCard key={r.id} r={r}>
            <form action={despublicarRuta}>
              <input type="hidden" name="ruta_id" value={r.id} />
              <button className="btn peligro chico" type="submit">
                Despublicar
              </button>
            </form>
          </RutaCard>
        ))}
      </div>

      <FormRuta zonas={opcionesZonas()} />
    </>
  );
}
