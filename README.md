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

## Variables de entorno

Copia `.env.example` a `.env.local` y llena los valores. Ninguna clave va en el código.

| Variable | Para qué |
|---|---|
| `DATABASE_URL` | Conexión a MySQL, p. ej. `mysql://usuario:clave@host:3306/viajandojuntos` |
| `ANTHROPIC_API_KEY` | Clave de la API de Claude (secreta) |
| `CLAUDE_MODEL` | Opcional; por defecto `claude-opus-5-5` |

## Correr en local

```bash
npm install
npm run dev
```
