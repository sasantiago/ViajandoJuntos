import Link from "next/link";
import RutaCard from "@/components/RutaCard";
import { reservasDelPasajero } from "@/lib/reservas";
import { obtenerRuta } from "@/lib/rutas";
import { exigirUsuario } from "@/lib/sesion";
import { fechaLegible, hoy, lunesDe } from "@/lib/tiempo";

const ESTADOS: Record<string, [string, string]> = {
  pendiente: ["Esperando al conductor", "pend"],
  aceptada: ["Aceptada", "ok"],
  rechazada: ["Rechazada por el conductor", "mal"],
};

type Props = { searchParams: Promise<{ ok?: string; error?: string }> };

export default async function MisViajes({ searchParams }: Props) {
  const u = await exigirUsuario("pasajero");
  const { ok, error } = await searchParams;
  const semanaActual = lunesDe(hoy());
  const reservas = await reservasDelPasajero(u.id, semanaActual);
  const conRuta = await Promise.all(reservas.map(async (r) => ({ r, ruta: await obtenerRuta(r.ruta_id, r.semana_inicio) })));

  return (
    <>
      <h1>Mis viajes</h1>
      {ok ? <div className="flash flash-ok">{ok}</div> : null}
      {error ? <div className="flash flash-error">{error}</div> : null}
      {conRuta.length === 0 ? (
        <p className="tarjeta">
          No tienes reservas. <Link href="/pasajero">Busca un cupo</Link>.
        </p>
      ) : null}
      <div className="grid dos">
        {conRuta.map(({ r, ruta }) =>
          ruta ? (
            <RutaCard key={r.id} r={ruta}>
              <p>
                <b>Semana del {fechaLegible(r.semana_inicio)}</b>{" "}
                <span className={`etiqueta ${ESTADOS[r.estado]?.[1] ?? ""}`}>{ESTADOS[r.estado]?.[0] ?? r.estado}</span>
              </p>
            </RutaCard>
          ) : null,
        )}
      </div>
    </>
  );
}
