import RutaCard from "@/components/RutaCard";
import { listarRutas } from "@/lib/rutas";
import { semanaReservable } from "@/lib/tiempo";

export const dynamic = "force-dynamic";

export default async function Rutas() {
  const semana = semanaReservable();
  const rutas = await listarRutas(semana);
  return (
    <>
      <h1>Rutas semanales</h1>
      <p className="muted">Todas las rutas, conductores y vehículos son ficticios y están marcados como datos de prueba.</p>
      <div className="grid dos">
        {rutas.map((r) => (
          <RutaCard key={r.id} r={r} />
        ))}
      </div>
    </>
  );
}
