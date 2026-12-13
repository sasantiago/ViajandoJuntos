"""Datos de prueba ficticios (F1-03). Ninguna persona, placa ni ruta es real."""
from datetime import timedelta

import tiempo
from db import crear_esquema

LV = "1,2,3,4,5"
TODOS = "1,2,3,4,5,6,7"

CONDUCTORES = [
    # (nombre, perfil_demo, vehículo, placa ficticia)
    ("Carlos Rojas", "conductor", "Mazda 2 azul", "PRB-101"),
    ("Diana Méndez", None, "Renault Logan gris", "PRB-102"),
    ("Jorge Patiño", None, "Chevrolet Onix blanco", "PRB-103"),
    ("Natalia Cárdenas", None, "Kia Picanto rojo", "PRB-104"),
    ("Felipe Ortiz", None, "Toyota Corolla negro", "PRB-105"),
    ("Mónica Silva", None, "Suzuki Swift verde", "PRB-106"),
    ("Ricardo Peña", None, "Nissan Versa plata", "PRB-107"),
    ("Paola Ruiz", None, "Volkswagen Gol blanco", "PRB-108"),
    ("Sebastián Mora", None, "Hyundai Accent gris", "PRB-109"),
    ("Camila Herrera", None, "Renault Sandero azul", "PRB-110"),
]

PASAJEROS = [
    ("Laura Gómez", "pasajero"),
    ("Miguel Torres", "pasajero2"),
    ("Valentina Díaz", None),
    ("Juan Pablo León", None),
    ("Sara Quintero", None),
]

# (conductor, origen, destino, origen_ref, destino_ref, días, hora, duración, cupos, auto_acepta)
RUTAS = [
    ("Diana Méndez", "suba", "chapinero", "Av. Suba con Calle 116", "Calle 72 con Carrera 7", LV, "07:00", 50, 3, 1),
    ("Jorge Patiño", "suba", "chapinero", "Portal de Suba (parqueadero)", "Calle 63 con Carrera 13", LV, "06:40", 55, 4, 1),
    ("Natalia Cárdenas", "suba", "centro", "Niza, Calle 127 con Av. Boyacá", "Universidad de los Andes", LV, "06:30", 60, 3, 1),
    ("Felipe Ortiz", "usaquen", "centro", "Unicentro", "Las Aguas", LV, "07:00", 45, 3, 1),
    ("Mónica Silva", "engativa", "salitre", "Minuto de Dios", "Gran Estación", LV, "07:15", 35, 3, 1),
    ("Ricardo Peña", "kennedy", "chapinero", "Plaza de las Américas", "Calle 72 con Carrera 11", LV, "06:30", 60, 4, 1),
    ("Paola Ruiz", "bosa", "puente_aranda", "Portal Sur", "Zona Industrial, Carrera 30", LV, "06:00", 40, 3, 1),
    ("Sebastián Mora", "fontibon", "chapinero", "Hayuelos", "Zona G", LV, "07:00", 50, 3, 1),
    ("Diana Méndez", "chapinero", "suba", "Calle 72 con Carrera 7", "Av. Suba con Calle 116", LV, "18:00", 50, 3, 1),
    ("Natalia Cárdenas", "centro", "suba", "Universidad de los Andes", "Niza, Calle 127", LV, "17:30", 60, 3, 1),
    ("Felipe Ortiz", "usaquen", "chapinero", "Santa Bárbara", "Calle 72", "1,2,3,4,5,6", "07:30", 30, 2, 1),
    ("Sebastián Mora", "teusaquillo", "usaquen", "Galerías", "Cedritos", LV, "07:10", 40, 3, 1),
    ("Carlos Rojas", "suba", "barrios_unidos", "Colina Campestre", "Calle 80 con Carrera 30", LV, "07:20", 30, 3, 0),
    ("Carlos Rojas", "chapinero", "suba", "Calle 63 con Carrera 13", "Prado Veraniego", TODOS, "19:00", 50, 3, 0),
    ("Camila Herrera", "salitre", "kennedy", "Corferias", "Castilla", TODOS, "18:30", 35, 3, 1),
]


def cargar(con, momento=None):
    """Crea el esquema y carga los datos de prueba relativos a la fecha actual."""
    momento = momento or tiempo.ahora()
    crear_esquema(con)
    con.execute("BEGIN")
    ids = {}
    for nombre, demo, vehiculo, placa in CONDUCTORES:
        cur = con.execute(
            "INSERT INTO usuarios (nombre, es_pasajero, es_conductor, perfil_demo) VALUES (?, 1, 1, ?)",
            (nombre, demo),
        )
        ids[nombre] = cur.lastrowid
        con.execute("INSERT INTO vehiculos (conductor_id, descripcion, placa) VALUES (?, ?, ?)", (cur.lastrowid, vehiculo, placa))
    for nombre, demo in PASAJEROS:
        ids[nombre] = con.execute(
            "INSERT INTO usuarios (nombre, es_pasajero, es_conductor, perfil_demo) VALUES (?, 1, 0, ?)", (nombre, demo)
        ).lastrowid

    rutas = []
    for conductor, o, d, oref, dref, dias, hora, dur, cupos, auto in RUTAS:
        vid = con.execute("SELECT id FROM vehiculos WHERE conductor_id = ?", (ids[conductor],)).fetchone()[0]
        rutas.append(con.execute(
            """INSERT INTO rutas (conductor_id, vehiculo_id, origen_zona, destino_zona, origen_ref, destino_ref,
                                  dias, hora_salida, duracion_min, cupos, auto_acepta)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (ids[conductor], vid, o, d, oref, dref, dias, hora, dur, cupos, auto),
        ).lastrowid)

    semana_actual = tiempo.lunes_de(momento.date())
    proxima = tiempo.semana_reservable(momento)
    hoy = momento.date()

    def reservar(ruta_idx, pasajero, semana, estado):
        return con.execute(
            "INSERT INTO reservas (ruta_id, pasajero_id, semana_inicio, estado) VALUES (?, ?, ?, ?)",
            (rutas[ruta_idx], ids[pasajero], semana.isoformat(), estado),
        ).lastrowid

    # Semana en curso: Laura ya tiene viajes para mostrar la confirmación diaria.
    reservar(0, "Laura Gómez", semana_actual, "aceptada")
    reservar(13, "Laura Gómez", semana_actual, "aceptada")
    reservar(13, "Sara Quintero", semana_actual, "aceptada")
    reservar(0, "Sara Quintero", semana_actual, "aceptada")
    # Valentina no va hoy en la ruta diaria Salitre → Kennedy: su cupo queda libre hoy.
    r_val = reservar(14, "Valentina Díaz", semana_actual, "aceptada")
    con.execute("INSERT INTO confirmaciones (reserva_id, fecha, estado) VALUES (?, ?, 'no_voy')", (r_val, hoy.isoformat()))
    con.execute("INSERT INTO cupos_libres (ruta_id, fecha, reserva_origen_id) VALUES (?, ?, ?)", (rutas[14], hoy.isoformat(), r_val))
    reservar(14, "Juan Pablo León", semana_actual, "aceptada")

    # Próxima semana: solicitudes que Carlos (conductor de prueba) debe aceptar.
    reservar(12, "Juan Pablo León", proxima, "pendiente")
    reservar(13, "Sara Quintero", proxima, "pendiente")
    reservar(1, "Valentina Díaz", proxima, "aceptada")

    # Un pago por fuera ya marcado, para que se vea el estado "recibido".
    ayer = hoy - timedelta(days=1)
    con.execute(
        "INSERT INTO pagos (ruta_id, pasajero_id, fecha, monto, estado, marcado_en) VALUES (?, ?, ?, 3550, 'recibido', datetime('now'))",
        (rutas[13], ids["Sara Quintero"], ayer.isoformat()),
    )
    con.execute("COMMIT")


def reiniciar(con, momento=None):
    """Borra todo y vuelve a cargar los datos de prueba."""
    con.executescript(
        """DROP TABLE IF EXISTS pagos; DROP TABLE IF EXISTS cupos_libres; DROP TABLE IF EXISTS confirmaciones;
           DROP TABLE IF EXISTS reservas; DROP TABLE IF EXISTS rutas; DROP TABLE IF EXISTS vehiculos;
           DROP TABLE IF EXISTS usuarios;"""
    )
    cargar(con, momento)
