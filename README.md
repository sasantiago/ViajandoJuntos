# viajandoJuntos

Carro compartido semanal en Bogotá por el precio de un pasaje. Prototipo para el Hack4thon 2.0 de Think4Ever (reto «Bogotá Sin Vueltas»).

> Prototipo de hackatón. No es un canal oficial de la Alcaldía de Bogotá ni de ninguna entidad pública. Todos los datos son ficticios.

## Stack

- Next.js (App Router, TypeScript)
- MySQL 8 (también funciona con MariaDB 10.6+)
- IA: API de Claude, con la clave guardada como variable secreta

## Base de datos

La app **no crea tablas ni carga datos por su cuenta**. En Think4Ever ese paso se hace pidiéndoselo a Claude Code por MCP (es parte de la evidencia del reto):

1. `db/schema.sql`: modelo de datos (usuarios, vehículos, rutas, reservas, confirmaciones, cupos libres, pagos).
2. `db/seed.sql`: 10 conductores, 15 rutas y pasajeros ficticios, marcados como datos de prueba. Las fechas son relativas al día de carga.

## Recorrido de prueba (Fase 1 · MVP)

1. **Inicio** (`/`): aviso de prototipo y botones para entrar con perfiles ficticios (F1-01, F1-02).
2. **Pasajera de prueba (Laura)** → «Buscar cupo»: escribe el trayecto, la IA lo interpreta y la app muestra rutas compatibles con aporte de $3.550, CO₂ evitado y fuentes (F1-04 a F1-06). «Reservar la semana» (F1-07).
3. **Mis viajes**: «Voy» / «No voy» por día, hasta 2 horas antes de la salida (F1-08). Laura ya tiene un viaje hoy a las 7:00 p. m. en los datos de prueba.
4. **Cupos de hoy**: al marcar «No voy», el cupo aparece aquí; entra como el segundo pasajero de prueba (Miguel) para tomarlo (F1-09).
5. **Conductor de prueba (Carlos)** → panel: pasajeros por día con «Pago recibido» (F1-11), solicitudes de reserva para aceptar o rechazar (F1-07) y formulario para publicar rutas (F1-10).

## Cómo funciona la IA

1. La API de Claude convierte el texto del pasajero en un JSON (zona de origen, zona de destino, días, hora). Si falta un dato, pregunta.
2. El código filtra las rutas guardadas por zona (exacta o vecina), días y franja horaria. Este paso no usa IA.
3. Una segunda llamada explica solo las rutas encontradas, con solo las fuentes de `lib/fuentes.ts` ([S1] tarifa, [S2] factor de CO₂, [S3] reglas). Se descartan explicaciones de rutas que la app no encontró.
4. La tarjeta muestra los datos tal como están guardados; la explicación va marcada como generada por IA.

Sin `ANTHROPIC_API_KEY`, o si la llamada falla, se usa un intérprete local de reglas y la pantalla dice «Modo sin IA».

## Variables de entorno

Copia `.env.example` a `.env.local` y llena los valores. Ninguna clave va en el código.

| Variable | Para qué |
|---|---|
| `DATABASE_URL` | Conexión a MySQL, p. ej. `mysql://usuario:clave@host:3306/viajandojuntos` |
| `ANTHROPIC_API_KEY` | Clave de la API de Claude (secreta) |
| `CLAUDE_MODEL` | Opcional; por defecto `claude-opus-5-5` |
| `DEMO_AHORA` | Opcional, solo para pruebas: fija la hora de la app, p. ej. `2026-12-14T07:00` |

## Correr en local

```bash
npm install
npm run dev
```
