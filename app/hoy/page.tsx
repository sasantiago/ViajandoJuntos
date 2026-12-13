import Link from "next/link";
import RutaCard from "@/components/RutaCard";
import { tomar } from "@/app/viajes/acciones";
import { cuposLibresDeHoy } from "@/lib/diario";
import { pesos } from "@/lib/fuentes";
import { obtenerRuta } from "@/lib/rutas";
import { exigirUsuario } from "@/lib/sesion";
import { fechaLegible, hoy } from "@/lib/tiempo";

type Props = { searchParams: Promise<{ error?: string }> };

/** F1-09: oferta de cupos libres del día. */
export default async function CuposDeHoy({ searchParams }: Props) {
  const u = await exigirUsuario("pasajero");
  const { error } = await searchParams;
  const cupos = await cuposLibresDeHoy(u.id);
  const conRuta = await Promise.all(cupos.map(async (c) => ({ c, ruta: await obtenerRuta(c.ruta_id) })));
  return (
    <>
      <h1>Cupos libres de hoy</h1>
      <p className="muted">
        {fechaLegible(hoy())}. Son cupos que otros pasajeros liberaron porque hoy no viajan. Los tomas solo por hoy.
      </p>
      {error ? <div className="flash flash-error">{error}</div> : null}
      {conRuta.length === 0 ? (
        <p className="tarjeta">
          Hoy no hay cupos libres por ahora. <Link href="/pasajero">Busca una ruta semanal</Link>.
        </p>
      ) : null}
      <div className="grid dos">
        {conRuta.map(({ c, ruta }) =>
          ruta ? (
            <RutaCard key={c.id} r={ruta}>
              <p>
                <span className="etiqueta ok">Cupo libre hoy</span> Sale a las <b>{ruta.horaTxt}</b> · aporte {pesos(ruta.aporte)}
              </p>
              <form action={tomar}>
                <input type="hidden" name="cupo_id" value={c.id} />
                <button className="btn exito" type="submit">
                  Tomar este cupo
                </button>
              </form>
            </RutaCard>
          ) : null,
        )}
      </div>
    </>
  );
}
