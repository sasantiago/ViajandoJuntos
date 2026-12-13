import FormRuta from "@/components/FormRuta";
import RutaCard from "@/components/RutaCard";
import { listarRutas } from "@/lib/rutas";
import { exigirUsuario } from "@/lib/sesion";
import { semanaReservable } from "@/lib/tiempo";
import { opcionesZonas } from "@/lib/zonas";
import { despublicarRuta } from "./acciones";

export default async function Conductor() {
  const u = await exigirUsuario("conductor");
  const semana = semanaReservable();
  const rutas = await listarRutas(semana, { conductorId: u.id });
  return (
    <>
      <h1>Panel del conductor</h1>
      <p className="muted">
        {u.nombre} · perfil ficticio de prueba <span className="etiqueta prueba">Dato de prueba</span>
      </p>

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
