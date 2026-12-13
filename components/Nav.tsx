import Link from "next/link";
import { cerrarSesion } from "@/app/acciones-sesion";
import { usuarioActual } from "@/lib/sesion";

export default async function Nav() {
  let u = null;
  try {
    u = await usuarioActual();
  } catch {
    u = null; // sin base de datos la navegación sigue funcionando
  }
  return (
    <nav className="nav">
      {u ? (
        <>
          <Link href="/pasajero">Buscar cupo</Link>
          <Link href="/viajes">Mis viajes</Link>
          <Link href="/hoy">Cupos de hoy</Link>
          {u.es_conductor ? <Link href="/conductor">Conductor</Link> : null}
          <Link href="/rutas">Rutas</Link>
          <span className="quien">
            {u.nombre} <span className="etiqueta prueba">Perfil ficticio</span>
          </span>
          <form action={cerrarSesion}>
            <button className="enlace" type="submit">
              Salir
            </button>
          </form>
        </>
      ) : (
        <Link href="/rutas">Rutas</Link>
      )}
    </nav>
  );
}
