import { exigirUsuario } from "@/lib/sesion";

export default async function Pasajero() {
  const u = await exigirUsuario("pasajero");
  return (
    <>
      <h1>Hola, {u.nombre.split(" ")[0]}</h1>
      <p className="muted">
        Estás usando un perfil ficticio de prueba <span className="etiqueta prueba">Dato de prueba</span>
      </p>
    </>
  );
}
