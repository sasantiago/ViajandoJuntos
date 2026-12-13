import Link from "next/link";
import RutaCard from "@/components/RutaCard";
import { cuposTomados, diasDeReserva } from "@/lib/diario";
import { pagosDelPasajero } from "@/lib/pagos";
import { reservasDelPasajero } from "@/lib/reservas";
import { obtenerRuta } from "@/lib/rutas";
import { exigirUsuario } from "@/lib/sesion";
import { fechaLegible, hoy, lunesDe, momentoLegible } from "@/lib/tiempo";
import { confirmar } from "./acciones";

const ESTADOS: Record<string, [string, string]> = {
  pendiente: ["Esperando al conductor", "pend"],
  aceptada: ["Aceptada", "ok"],
  rechazada: ["Rechazada por el conductor", "mal"],
};

type Props = { searchParams: Promise<{ ok?: string; error?: string }> };

export default async function MisViajes({ searchParams }: Props) {
  const u = await exigirUsuario("pasajero");
  const { ok, error } = await searchParams;
  const hoyF = hoy();
  const reservas = await reservasDelPasajero(u.id, lunesDe(hoyF));
  const conRuta = await Promise.all(
    reservas.map(async (r) => {
      const ruta = await obtenerRuta(r.ruta_id);
      const dias = ruta && r.estado === "aceptada" ? await diasDeReserva(r, ruta) : [];
      return { r, ruta, dias };
    }),
  );
  const pagos = await pagosDelPasajero(u.id, lunesDe(hoyF));
  const etiquetaPago = (rutaId: number, fecha: string) =>
    pagos[`${rutaId}|${fecha}`] === "recibido" ? (
      <span className="etiqueta ok">Pago recibido</span>
    ) : (
      <span className="etiqueta pend">Pago pendiente</span>
    );
  const tomados = await Promise.all((await cuposTomados(u.id)).map(async (t) => ({ t, ruta: await obtenerRuta(t.ruta_id) })));

  return (
    <>
      <h1>Mis viajes</h1>
      {ok ? <div className="flash flash-ok">{ok}</div> : null}
      {error ? <div className="flash flash-error">{error}</div> : null}
      <p className="muted">
        Confirma cada día si vas, hasta 2 horas antes de la salida. Si marcas «No voy», tu cupo de ese día queda libre para otra
        persona.
      </p>

      {conRuta.length === 0 && tomados.length === 0 ? (
        <p className="tarjeta">
          No tienes reservas. <Link href="/pasajero">Busca un cupo</Link> o mira los <Link href="/hoy">cupos libres de hoy</Link>.
        </p>
      ) : null}

      {tomados.length > 0 ? (
        <>
          <h2>Cupos del día que tomaste</h2>
          <div className="grid dos">
            {tomados.map(({ t, ruta }) =>
              ruta ? (
                <RutaCard key={`t${t.id}`} r={ruta}>
                  <p>
                    <span className="etiqueta ok">Solo {fechaLegible(t.fecha)}</span> Sale a las {ruta.horaTxt} {etiquetaPago(t.ruta_id, t.fecha)}
                  </p>
                </RutaCard>
              ) : null,
            )}
          </div>
        </>
      ) : null}

      {conRuta.length > 0 ? <h2>Reservas semanales</h2> : null}
      <div className="grid dos">
        {conRuta.map(({ r, ruta, dias }) =>
          ruta ? (
            <RutaCard key={r.id} r={ruta}>
              <p>
                <b>Semana del {fechaLegible(r.semana_inicio)}</b>{" "}
                <span className={`etiqueta ${ESTADOS[r.estado]?.[1] ?? ""}`}>{ESTADOS[r.estado]?.[0] ?? r.estado}</span>
              </p>
              {dias.length > 0 ? (
                <table className="dias-viaje">
                  <tbody>
                    {dias.map((d) => (
                      <tr key={d.fecha} className={d.fecha === hoyF ? "hoy" : ""}>
                        <td>
                          <b>{d.fecha === hoyF ? "Hoy" : fechaLegible(d.fecha)}</b>
                          <div className="muted">
                            {d.estado === "voy" ? (
                              <span className="etiqueta ok">Voy</span>
                            ) : d.estado === "no_voy" ? (
                              <span className="etiqueta mal">No voy</span>
                            ) : (
                              <span className="etiqueta">Sin confirmar</span>
                            )}{" "}
                            {d.estado !== "no_voy" ? <>{etiquetaPago(r.ruta_id, d.fecha)} </> : null}
                            {d.cupoTomado
                              ? "Otro pasajero tomó tu cupo."
                              : d.editable
                                ? `Confirma hasta ${momentoLegible(d.limiteMs)}`
                                : "Ya pasó la hora límite."}
                          </div>
                        </td>
                        <td className="botones-dia">
                          <form action={confirmar}>
                            <input type="hidden" name="reserva_id" value={r.id} />
                            <input type="hidden" name="fecha" value={d.fecha} />
                            <button className="btn exito chico" name="estado" value="voy" disabled={!d.editable || d.estado === "voy"}>
                              Voy
                            </button>{" "}
                            <button className="btn peligro chico" name="estado" value="no_voy" disabled={!d.editable || d.estado === "no_voy"}>
                              No voy
                            </button>
                          </form>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : r.estado === "aceptada" ? (
                <p className="muted">No quedan días de viaje esta semana.</p>
              ) : null}
            </RutaCard>
          ) : null,
        )}
      </div>
    </>
  );
}
