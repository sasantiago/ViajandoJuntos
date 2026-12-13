import FormRuta from "@/components/FormRuta";
import RutaCard from "@/components/RutaCard";
import Link from "next/link";
import { pasajerosDelDia } from "@/lib/pagos";
import { solicitudesPendientes } from "@/lib/reservas";
import { listarRutas, obtenerRuta } from "@/lib/rutas";
import { exigirUsuario } from "@/lib/sesion";
import { diaIso, fechaLegible, hoy, lunesDe, semanaReservable, sumarDias } from "@/lib/tiempo";
import { opcionesZonas } from "@/lib/zonas";
import { despublicarRuta, pagoRecibido, responderSolicitud } from "./acciones";

type Props = { searchParams: Promise<{ ok?: string; error?: string; dia?: string }> };

export default async function Conductor({ searchParams }: Props) {
  const u = await exigirUsuario("conductor");
  const { ok, error, dia: diaParam } = await searchParams;
  const hoyF = hoy();
  const lunes = lunesDe(hoyF);
  const semanaDias = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
  const dia = diaParam && semanaDias.includes(diaParam) ? diaParam : hoyF;
  const solicitudes = await solicitudesPendientes(u.id);
  const conRuta = await Promise.all(solicitudes.map(async (s) => ({ s, ruta: await obtenerRuta(s.ruta_id, s.semana_inicio) })));
  const semana = semanaReservable();
  const rutas = await listarRutas(semana, { conductorId: u.id });
  const rutasDelDia = rutas.filter((r) => r.diasLista.includes(diaIso(dia)));
  const pasajerosPorRuta = await Promise.all(rutasDelDia.map(async (r) => ({ r, pasajeros: await pasajerosDelDia(r.id, dia) })));
  return (
    <>
      <h1>Panel del conductor</h1>
      <p className="muted">
        {u.nombre} · perfil ficticio de prueba <span className="etiqueta prueba">Dato de prueba</span>
      </p>

      {ok ? <div className="flash flash-ok">{ok}</div> : null}
      {error ? <div className="flash flash-error">{error}</div> : null}

      <h2 id="pasajeros">Pasajeros por día</h2>
      <div className="selector-dias">
        {semanaDias.map((d) => (
          <Link key={d} href={`/conductor?dia=${d}#pasajeros`} className={d === dia ? "activo" : ""}>
            {d === hoyF ? "Hoy" : fechaLegible(d).split(" ").slice(0, 2).join(" ")}
          </Link>
        ))}
      </div>
      {pasajerosPorRuta.length === 0 ? <p className="muted">No tienes rutas ese día.</p> : null}
      <div className="grid dos">
        {pasajerosPorRuta.map(({ r, pasajeros }) => (
          <div key={r.id} className="tarjeta">
            <strong>
              {r.origenNombre} → {r.destinoNombre}
            </strong>{" "}
            <span className="muted">
              · {fechaLegible(dia)}, {r.horaTxt}
            </span>
            {pasajeros.length === 0 ? <p className="muted">Nadie viaja contigo en esta ruta ese día.</p> : null}
            <table>
              <tbody>
                {pasajeros.map((p) => (
                  <tr key={p.pasajero_id}>
                    <td>
                      {p.nombre}
                      <div className="muted">
                        {p.tipo === "cupo_del_dia" ? "Cupo del día" : "Reserva semanal"} ·{" "}
                        {p.confirmacion === "voy" ? "confirmó que va" : "sin confirmar"}
                      </div>
                    </td>
                    <td className="botones-dia">
                      {p.pago === "recibido" ? (
                        <span className="etiqueta ok">Pago recibido</span>
                      ) : (
                        <form action={pagoRecibido}>
                          <input type="hidden" name="ruta_id" value={r.id} />
                          <input type="hidden" name="pasajero_id" value={p.pasajero_id} />
                          <input type="hidden" name="fecha" value={dia} />
                          <button className="btn chico" type="submit">
                            Pago recibido
                          </button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>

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
