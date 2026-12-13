import mysql from "mysql2/promise";

// Un solo pool por proceso (en desarrollo Next recarga módulos, por eso se guarda en globalThis).
const g = globalThis as unknown as { __vjPool?: mysql.Pool };

export function pool(): mysql.Pool {
  if (!g.__vjPool) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("Falta la variable DATABASE_URL (conexión a MySQL).");
    g.__vjPool = mysql.createPool({
      uri: url,
      connectionLimit: 5,
      dateStrings: true, // DATE llega como 'YYYY-MM-DD', sin conversiones de zona horaria
      timezone: "-05:00",
      multipleStatements: false,
    });
  }
  return g.__vjPool;
}

export type Fila = mysql.RowDataPacket;

export async function consultar<T = Fila>(sql: string, params: unknown[] = []): Promise<T[]> {
  const [filas] = await pool().query<Fila[]>(sql, params);
  return filas as unknown as T[];
}

export async function uno<T = Fila>(sql: string, params: unknown[] = []): Promise<T | null> {
  const filas = await consultar<T>(sql, params);
  return filas[0] ?? null;
}

export async function ejecutar(sql: string, params: unknown[] = []) {
  const [res] = await pool().execute<mysql.ResultSetHeader>(sql, params as any[]);
  return res;
}

/** Ejecuta una función dentro de una transacción con su propia conexión. */
export async function transaccion<T>(fn: (con: mysql.PoolConnection) => Promise<T>): Promise<T> {
  const con = await pool().getConnection();
  try {
    await con.beginTransaction();
    const res = await fn(con);
    await con.commit();
    return res;
  } catch (e) {
    await con.rollback();
    throw e;
  } finally {
    con.release();
  }
}
