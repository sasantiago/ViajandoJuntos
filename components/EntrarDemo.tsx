import { entrar } from "@/app/acciones-sesion";

/** Botones para entrar con perfiles ficticios, sin registro (F1-02). */
export default function EntrarDemo() {
  return (
    <div className="tarjeta entrar">
      <div className="acciones">
        <form action={entrar}>
          <input type="hidden" name="perfil" value="pasajero" />
          <button className="btn" type="submit">
            Entrar como pasajero de prueba
          </button>
        </form>
        <form action={entrar}>
          <input type="hidden" name="perfil" value="conductor" />
          <button className="btn secundario" type="submit">
            Entrar como conductor de prueba
          </button>
        </form>
      </div>
      <p className="muted">
        Los perfiles son ficticios: no necesitas registrarte ni dar datos reales. Pasajera de prueba: Laura Gómez.
        Conductor de prueba: Carlos Rojas.
      </p>
      <form action={entrar}>
        <input type="hidden" name="perfil" value="pasajero2" />
        <button className="enlace" type="submit">
          Entrar como un segundo pasajero de prueba (Miguel Torres)
        </button>{" "}
        <span className="muted">para tomar cupos libres del día.</span>
      </form>
    </div>
  );
}
