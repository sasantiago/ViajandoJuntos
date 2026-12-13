import { FUENTES } from "@/lib/fuentes";

/** Muestra un texto y convierte las citas [S1], [S2]... en enlaces a la fuente. */
export default function TextoCitado({ texto }: { texto: string }) {
  const partes = texto.split(/(\[S\d+\])/g);
  return (
    <>
      {partes.map((p, i) => {
        const id = /^\[(S\d+)\]$/.exec(p)?.[1];
        const f = id ? FUENTES[id] : undefined;
        if (!f) return <span key={i}>{p}</span>;
        return (
          <a key={i} href={f.url} target={f.url.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" title={f.titulo}>
            [{id}]
          </a>
        );
      })}
    </>
  );
}
