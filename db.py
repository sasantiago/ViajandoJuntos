"""Base de datos SQLite: esquema y conexión."""
import os
import sqlite3

from flask import g

DB_PATH = os.environ.get("DATABASE_PATH", os.path.join(os.path.dirname(os.path.abspath(__file__)), "viajandojuntos.db"))

ESQUEMA = """
CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY,
    nombre TEXT NOT NULL,
    es_pasajero INTEGER NOT NULL DEFAULT 1,
    es_conductor INTEGER NOT NULL DEFAULT 0,
    perfil_demo TEXT,              -- 'pasajero' | 'conductor' | 'pasajero2' para entrar sin registro
    es_prueba INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS vehiculos (
    id INTEGER PRIMARY KEY,
    conductor_id INTEGER NOT NULL REFERENCES usuarios(id),
    descripcion TEXT NOT NULL,     -- p. ej. "Renault Logan gris"
    placa TEXT NOT NULL,           -- placas ficticias
    es_prueba INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS rutas (
    id INTEGER PRIMARY KEY,
    conductor_id INTEGER NOT NULL REFERENCES usuarios(id),
    vehiculo_id INTEGER REFERENCES vehiculos(id),
    origen_zona TEXT NOT NULL,
    destino_zona TEXT NOT NULL,
    origen_ref TEXT,               -- punto de encuentro de referencia
    destino_ref TEXT,
    dias TEXT NOT NULL,            -- días ISO separados por coma: 1=lunes ... 7=domingo
    hora_salida TEXT NOT NULL,     -- HH:MM
    duracion_min INTEGER NOT NULL DEFAULT 45,
    cupos INTEGER NOT NULL CHECK (cupos BETWEEN 1 AND 6),
    auto_acepta INTEGER NOT NULL DEFAULT 0,  -- conductores ficticios aceptan solos (simulado)
    activa INTEGER NOT NULL DEFAULT 1,
    es_prueba INTEGER NOT NULL DEFAULT 1,
    creada TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS reservas (
    id INTEGER PRIMARY KEY,
    ruta_id INTEGER NOT NULL REFERENCES rutas(id),
    pasajero_id INTEGER NOT NULL REFERENCES usuarios(id),
    semana_inicio TEXT NOT NULL,   -- lunes de la semana reservada (YYYY-MM-DD)
    estado TEXT NOT NULL CHECK (estado IN ('pendiente', 'aceptada', 'rechazada', 'cancelada')),
    creada TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS ix_reservas_ruta_semana ON reservas(ruta_id, semana_inicio);

CREATE TABLE IF NOT EXISTS confirmaciones (
    id INTEGER PRIMARY KEY,
    reserva_id INTEGER NOT NULL REFERENCES reservas(id),
    fecha TEXT NOT NULL,
    estado TEXT NOT NULL CHECK (estado IN ('voy', 'no_voy')),
    actualizada TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE (reserva_id, fecha)
);

CREATE TABLE IF NOT EXISTS cupos_libres (
    id INTEGER PRIMARY KEY,
    ruta_id INTEGER NOT NULL REFERENCES rutas(id),
    fecha TEXT NOT NULL,
    reserva_origen_id INTEGER NOT NULL REFERENCES reservas(id),
    tomado_por INTEGER REFERENCES usuarios(id),
    tomado_en TEXT,
    UNIQUE (reserva_origen_id, fecha)
);

CREATE TABLE IF NOT EXISTS pagos (
    id INTEGER PRIMARY KEY,
    ruta_id INTEGER NOT NULL REFERENCES rutas(id),
    pasajero_id INTEGER NOT NULL REFERENCES usuarios(id),
    fecha TEXT NOT NULL,
    monto INTEGER NOT NULL,
    metodo TEXT NOT NULL DEFAULT 'fuera_de_la_app',
    estado TEXT NOT NULL CHECK (estado IN ('pendiente', 'recibido')),
    marcado_en TEXT,
    UNIQUE (ruta_id, pasajero_id, fecha)
);
"""


def conectar(path=None):
    con = sqlite3.connect(path or DB_PATH, timeout=10, isolation_level=None)  # autocommit; transacciones explícitas
    con.row_factory = sqlite3.Row
    con.execute("PRAGMA foreign_keys = ON")
    return con


def get_db():
    if "db" not in g:
        g.db = conectar()
    return g.db


def cerrar_db(_exc=None):
    con = g.pop("db", None)
    if con is not None:
        con.close()


def crear_esquema(con):
    con.executescript(ESQUEMA)


def esta_vacia(con):
    return con.execute("SELECT COUNT(*) FROM usuarios").fetchone()[0] == 0
