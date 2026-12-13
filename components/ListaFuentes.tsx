import { FUENTES } from "@/lib/fuentes";

/** Fuentes de las cifras públicas, siempre visibles junto a los resultados (RNF-05). */
export default function ListaFuentes() {
  return (
    <section className="tarjeta fuentes">
      <h2>Fuentes</h2>
      <ol>
        {Object.values(FUENTES).map((f) => (
          <li key={f.id} id={f.id}>
            <b>[{f.id}]</b>{" "}
            <a href={f.url} target={f.url.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">
              {f.titulo}
            </a>{" "}
            <span className="muted">· {f.entidad}</span>
          </li>
        ))}
      </ol>
      <p className="muted">
        El CO₂ evitado es una aproximación: distancia estimada entre zonas × factor de emisión de un carro típico, suponiendo que
        el pasajero habría ido en su propio carro.
      </p>
    </section>
  );
}
