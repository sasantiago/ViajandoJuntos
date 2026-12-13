"""Consultas de rutas y su presentación."""
import fuentes
import tiempo
import zonas

SQL_RUTA = """
SELECT r.*, u.nombre AS conductor, v.descripcion AS vehiculo, v.placa AS placa
FROM rutas r
JOIN usuarios u ON u.id = r.conductor_id
LEFT JOIN vehiculos v ON v.id = r.vehiculo_id
"""


def cupos_ocupados(con, ruta_id, semana_inicio):
    """Reservas que ocupan cupo en una semana (pendientes y aceptadas)."""
    return con.execute(
        "SELECT COUNT(*) FROM reservas WHERE ruta_id = ? AND semana_inicio = ? AND estado IN ('pendiente', 'aceptada')",
        (ruta_id, str(semana_inicio)),
    ).fetchone()[0]


def a_dict(con, fila, semana_inicio=None):
    """Convierte una fila de ruta en un dict listo para mostrar, con datos calculados."""
    r = dict(fila)
    dias = tiempo.parse_dias(r["dias"])
    km = zonas.distancia_km(r["origen_zona"], r["destino_zona"])
    r.update(
        dias_lista=dias,
        dias_txt=tiempo.dias_legibles(dias),
        origen_nombre=zonas.nombre(r["origen_zona"]),
        destino_nombre=zonas.nombre(r["destino_zona"]),
        hora_txt=tiempo.hora_legible(r["hora_salida"]),
        llegada=tiempo.sumar_minutos(r["hora_salida"], r["duracion_min"]),
        llegada_txt=tiempo.hora_legible(tiempo.sumar_minutos(r["hora_salida"], r["duracion_min"])),
        km=km,
        co2_kg=fuentes.co2_evitado_kg(km),
        aporte=fuentes.TARIFA_PASAJE,
        aporte_txt=fuentes.pesos(fuentes.TARIFA_PASAJE),
    )
    if semana_inicio is not None:
        r["semana_inicio"] = str(semana_inicio)
        r["disponibles"] = max(0, r["cupos"] - cupos_ocupados(con, r["id"], semana_inicio))
    return r


def obtener(con, ruta_id, semana_inicio=None):
    fila = con.execute(SQL_RUTA + " WHERE r.id = ?", (ruta_id,)).fetchone()
    return a_dict(con, fila, semana_inicio) if fila else None


def todas(con, semana_inicio=None, solo_activas=True):
    sql = SQL_RUTA + (" WHERE r.activa = 1" if solo_activas else "") + " ORDER BY r.hora_salida"
    return [a_dict(con, f, semana_inicio) for f in con.execute(sql)]
