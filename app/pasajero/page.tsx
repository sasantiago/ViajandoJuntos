import { Suspense } from "react";
import ListaFuentes from "@/components/ListaFuentes";
import RutaCard from "@/components/RutaCard";
import TextoCitado from "@/components/TextoCitado";
import { buscarRutas, criteriosCompletos } from "@/lib/busqueda";
import { FUENTES, kg, pesos, TARIFA_PASAJE } from "@/lib/fuentes";
import { explicarRutas, extraerTrayecto, iaDisponible } from "@/lib/ia";
import { exigirUsuario } from "@/lib/sesion";
import { reservar } from "@/app/viajes/acciones";
import { cierreReservasMs, diasLegibles, fechaLegible, horaLegible, momentoLegible, semanaReservable } from "@/lib/tiempo";
import { nombreZona } from "@/lib/zonas";

const EJEMPLO = "Vivo en Suba, trabajo en Chapinero y entro a las 8 a. m. de lunes a viernes";

type Props = { searchParams: Promise<{ q?: string; previo?: string }> };

export default async function Pasajero({ searchParams }: Props) {
  const u = await exigirUsuario("pasajero");
  const { q = "", previo = "" } = await searchParams;
  // Si el pasajero responde una pregunta de la IA, se junta con lo que había escrito antes.
  const texto = [previo, q].map((s) => s.trim()).filter(Boolean).join(". ").slice(0, 600);

  return (
    <>
      <h1>Busca tu cupo semanal</h1>
      <p className="muted">
        Hola, {u.nombre.split(" ")[0]} <span className="etiqueta prueba">Perfil ficticio</span>
      </p>

      <form className="tarjeta" method="get" action="/pasajero">
        <label htmlFor="q">Cuéntanos tu trayecto con tus palabras</label>
        <textarea id="q" name="q" defaultValue={previo ? "" : q} placeholder={EJEMPLO} required maxLength={400} />
        <p className="muted">Ejemplo: «{EJEMPLO}».</p>
        <button className="btn" type="submit">
          Buscar cupo
        </button>
        {!iaDisponible() ? (
          <p className="muted">
            <span className="etiqueta">Modo sin IA</span> No hay clave de IA configurada: el trayecto se interpreta con reglas
            locales.
          </p>
        ) : null}
      </form>

      {texto ? (
        <Suspense fallback={<p className="tarjeta muted">Buscando rutas compatibles…</p>}>
          <Resultados texto={texto} pasajeroId={u.id} />
        </Suspense>
      ) : null}
    </>
  );
}

async function Resultados({ texto, pasajeroId }: { texto: string; pasajeroId: number }) {
  const { criterios, pregunta, origen } = await extraerTrayecto(texto);
  const faltan = criteriosCompletos(criterios);

  const entendi = (
    <div className="tarjeta">
      <div className="ruta-cab">
        <strong>Esto entendí de tu trayecto</strong>
        <span className={`etiqueta ${origen === "ia" ? "ia" : ""}`}>{origen === "ia" ? "Interpretado por IA" : "Reglas locales"}</span>
      </div>
      <ul className="datos">
        <li>
          <b>Origen:</b> {criterios.origen_zona ? nombreZona(criterios.origen_zona) : "—"}
        </li>
        <li>
          <b>Destino:</b> {criterios.destino_zona ? nombreZona(criterios.destino_zona) : "—"}
        </li>
        <li>
          <b>Días:</b> {criterios.dias.length ? diasLegibles(criterios.dias) : "—"}
        </li>
        <li>
          <b>Hora:</b>{" "}
          {criterios.hora ? `${criterios.tipo_hora === "salida" ? "salir a las" : "llegar a las"} ${horaLegible(criterios.hora)}` : "—"}
        </li>
      </ul>
      <p className="muted">«{texto}»</p>
    </div>
  );

  // Si falta un dato, se pregunta en lugar de adivinar.
  if (faltan.length > 0) {
    return (
      <>
        {entendi}
        <form className="tarjeta pregunta" method="get" action="/pasajero">
          <label htmlFor="resp">{pregunta || `Me falta saber: ${faltan.join(", ")}.`}</label>
          <input type="hidden" name="previo" value={texto} />
          <input id="resp" name="q" required maxLength={200} placeholder="Tu respuesta" />
          <p>
            <button className="btn" type="submit">
              Responder y buscar
            </button>
          </p>
        </form>
      </>
    );
  }

  const semana = semanaReservable();
  const coincidencias = await buscarRutas(criterios, semana, pasajeroId);

  if (coincidencias.length === 0) {
    return (
      <>
        {entendi}
        <div className="tarjeta">
          <strong>No hay cupos para ese trayecto.</strong>
          <p>
            No encontré rutas guardadas que coincidan en zona, días y horario. No voy a inventar opciones: prueba con otra hora o
            una zona cercana, o revisa más tarde.
          </p>
        </div>
      </>
    );
  }

  const explicacion = await explicarRutas(texto, coincidencias);
  return (
    <>
      {entendi}
      <h2>Rutas compatibles · semana del {fechaLegible(semana)}</h2>
      <p className="muted">Las reservas para esta semana cierran el {momentoLegible(cierreReservasMs(semana))}.</p>
      <p>
        <TextoCitado texto={explicacion.resumen} />{" "}
        {explicacion.origen === "ia" ? <span className="etiqueta ia">Generado por IA</span> : null}
      </p>
      <div className="grid dos">
        {coincidencias.map((c) => (
          <RutaCard key={c.ruta.id} r={c.ruta}>
            <div className="comparacion">
              <div>
                <span className="cifra">{pesos(c.ruta.aporte)}</span>
                <span className="muted">
                  aporte por viaje · igual al pasaje de {pesos(TARIFA_PASAJE)}{" "}
                  <a href={FUENTES.S1.url} target="_blank" rel="noopener noreferrer">
                    [S1]
                  </a>
                </span>
              </div>
              <div>
                <span className="cifra">{c.ruta.co2Kg !== null ? kg(c.ruta.co2Kg) : "—"}</span>
                <span className="muted">
                  CO₂ evitado aprox. por viaje ({c.ruta.km} km){" "}
                  <a href={FUENTES.S2.url} target="_blank" rel="noopener noreferrer">
                    [S2]
                  </a>
                </span>
              </div>
            </div>
            <details>
              <summary>Por qué encaja (calculado por la app)</summary>
              <ul className="datos">
                {c.motivos.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            </details>
            {explicacion.porRuta[c.ruta.id] ? (
              <p className="explicacion">
                <span className={`etiqueta ${explicacion.origen === "ia" ? "ia" : ""}`}>
                  {explicacion.origen === "ia" ? "Explicación generada por IA" : "Explicación automática"}
                </span>{" "}
                <TextoCitado texto={explicacion.porRuta[c.ruta.id]} />
              </p>
            ) : null}
            <form action={reservar}>
              <input type="hidden" name="ruta_id" value={c.ruta.id} />
              <input type="hidden" name="semana" value={semana} />
              <button className="btn exito" type="submit" disabled={(c.ruta.disponibles ?? 0) === 0}>
                {(c.ruta.disponibles ?? 0) === 0 ? "Sin cupos esta semana" : "Reservar la semana"}
              </button>
            </form>
          </RutaCard>
        ))}
      </div>
      {explicacion.origen === "ia" ? (
        <p className="muted">
          La explicación la redacta un modelo de IA usando solo las rutas guardadas y las fuentes citadas. Los datos de cada
          tarjeta (horarios, cupos, conductor) salen directamente de la base de datos. Verifica la información en la fuente
          oficial.
        </p>
      ) : null}
      <ListaFuentes />
    </>
  );
}
