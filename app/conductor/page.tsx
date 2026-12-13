import { exigirUsuario } from "@/lib/sesion";

export default async function Conductor() {
  const u = await exigirUsuario("conductor");
  return (
    <>
      <h1>Panel del conductor</h1>
      <p className="muted">
        {u.nombre} · perfil ficticio de prueba <span className="etiqueta prueba">Dato de prueba</span>
      </p>
    </>
  );
}
