"""Reloj de la app en hora de Colombia y reglas del ciclo semanal."""
from datetime import date, datetime, time, timedelta, timezone

# Colombia usa UTC-5 todo el año (sin horario de verano).
BOGOTA = timezone(timedelta(hours=-5), "America/Bogota")

DIAS = {1: "Lunes", 2: "Martes", 3: "Miércoles", 4: "Jueves", 5: "Viernes", 6: "Sábado", 7: "Domingo"}
DIAS_CORTOS = {1: "Lun", 2: "Mar", 3: "Mié", 4: "Jue", 5: "Vie", 6: "Sáb", 7: "Dom"}

HORA_CIERRE_RESERVAS = time(18, 0)  # domingo 6:00 p. m.
HORAS_ANTES_CONFIRMAR = 2


def ahora():
    return datetime.now(BOGOTA)


def hoy():
    return ahora().date()


def lunes_de(d: date) -> date:
    return d - timedelta(days=d.isoweekday() - 1)


def cierre_reservas(semana_inicio: date) -> datetime:
    """Las reservas de una semana cierran el domingo anterior a las 6:00 p. m."""
    domingo = semana_inicio - timedelta(days=1)
    return datetime.combine(domingo, HORA_CIERRE_RESERVAS, BOGOTA)


def semana_reservable(momento: datetime | None = None) -> date:
    """Lunes de la próxima semana que todavía acepta reservas."""
    momento = momento or ahora()
    siguiente = lunes_de(momento.date()) + timedelta(days=7)
    if momento >= cierre_reservas(siguiente):
        siguiente += timedelta(days=7)
    return siguiente


def dias_de_semana(semana_inicio: date, dias_iso):
    """Fechas de la semana que corresponden a los días de la ruta."""
    return [semana_inicio + timedelta(days=d - 1) for d in sorted(dias_iso)]


def limite_confirmacion(fecha: date, hora_salida: str) -> datetime:
    h, m = map(int, hora_salida.split(":"))
    return datetime.combine(fecha, time(h, m), BOGOTA) - timedelta(hours=HORAS_ANTES_CONFIRMAR)


def parse_dias(texto: str):
    return [int(x) for x in texto.split(",") if x.strip()]


def dias_legibles(dias_iso) -> str:
    dias = sorted(dias_iso)
    if dias == [1, 2, 3, 4, 5]:
        return "Lunes a viernes"
    if dias == [1, 2, 3, 4, 5, 6, 7]:
        return "Todos los días"
    if dias == [6, 7]:
        return "Fines de semana"
    return ", ".join(DIAS_CORTOS[d] for d in dias)


def fecha_legible(d: date) -> str:
    meses = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]
    return f"{DIAS[d.isoweekday()]} {d.day} {meses[d.month - 1]}"


def hora_legible(hhmm: str) -> str:
    h, m = map(int, hhmm.split(":"))
    sufijo = "a. m." if h < 12 else "p. m."
    h12 = h % 12 or 12
    return f"{h12}:{m:02d} {sufijo}"


def sumar_minutos(hhmm: str, minutos: int) -> str:
    h, m = map(int, hhmm.split(":"))
    total = (h * 60 + m + minutos) % (24 * 60)
    return f"{total // 60:02d}:{total % 60:02d}"
