"""Zonas de Bogotá usadas para emparejar rutas.

Las coordenadas son centros aproximados de cada zona, solo para estimar
distancias en el prototipo. No son datos oficiales.
"""
import math

# id: (nombre visible, lat, lon, palabras con que la gente la nombra)
ZONAS = {
    "usaquen": ("Usaquén", 4.7030, -74.0300, ["usaquen", "santa barbara", "cedritos", "unicentro", "toberin"]),
    "suba": ("Suba", 4.7410, -74.0840, ["suba", "niza", "colina", "prado veraniego", "alhambra"]),
    "engativa": ("Engativá", 4.7070, -74.1110, ["engativa", "minuto de dios", "boyaca real", "normandia", "alamos"]),
    "chapinero": ("Chapinero", 4.6450, -74.0620, ["chapinero", "zona g", "zona rosa", "calle 72", "calle 63", "javeriana", "lourdes"]),
    "barrios_unidos": ("Barrios Unidos", 4.6670, -74.0780, ["barrios unidos", "calle 80", "polo club", "siete de agosto", "7 de agosto"]),
    "teusaquillo": ("Teusaquillo", 4.6360, -74.0880, ["teusaquillo", "galerias", "campin", "nacional", "universidad nacional", "palermo"]),
    "salitre": ("Salitre / Calle 26", 4.6530, -74.1080, ["salitre", "calle 26", "ciudad salitre", "corferias", "gran estacion"]),
    "centro": ("Centro", 4.6000, -74.0730, ["centro", "candelaria", "la candelaria", "santa fe", "las aguas", "universidad de los andes", "andes", "san victorino"]),
    "fontibon": ("Fontibón", 4.6780, -74.1410, ["fontibon", "modelia", "hayuelos", "aeropuerto", "zona franca"]),
    "kennedy": ("Kennedy", 4.6270, -74.1500, ["kennedy", "americas", "castilla", "timiza", "banderas"]),
    "puente_aranda": ("Puente Aranda", 4.6150, -74.1100, ["puente aranda", "zona industrial", "carrera 30", "ricaurte"]),
    "bosa": ("Bosa", 4.6180, -74.1900, ["bosa", "portal sur", "porvenir"]),
}

FACTOR_VIA = 1.3  # la distancia por calle es mayor que la distancia en línea recta


def nombre(zona_id):
    return ZONAS[zona_id][0] if zona_id in ZONAS else zona_id


def _linea_recta_km(a, b):
    _, lat1, lon1, _ = ZONAS[a]
    _, lat2, lon2, _ = ZONAS[b]
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lon2 - lon1)
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(h))


def distancia_km(a, b):
    """Distancia aproximada por vía entre dos zonas (km, 1 decimal)."""
    if a not in ZONAS or b not in ZONAS:
        return None
    if a == b:
        return 3.0
    return round(_linea_recta_km(a, b) * FACTOR_VIA, 1)


def vecinas(zona_id, radio_km=5.0):
    """Zonas cercanas (en línea recta) a la zona dada, sin incluirla."""
    if zona_id not in ZONAS:
        return set()
    return {z for z in ZONAS if z != zona_id and _linea_recta_km(zona_id, z) <= radio_km}


def opciones():
    """Lista (id, nombre) ordenada para formularios."""
    return sorted(((z, v[0]) for z, v in ZONAS.items()), key=lambda x: x[1])
