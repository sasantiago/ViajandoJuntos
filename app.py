"""viajandoJuntos: carro compartido semanal en Bogotá (prototipo de hackatón)."""
import os
import secrets

from flask import Flask, render_template

import db
import fuentes
import modelo
import seed
import tiempo

app = Flask(__name__)
# La clave de sesión viene de una variable secreta; si no existe se genera una al arrancar.
app.secret_key = os.environ.get("FLASK_SECRET_KEY") or secrets.token_hex(32)
app.teardown_appcontext(db.cerrar_db)


def inicializar_db():
    con = db.conectar()
    db.crear_esquema(con)
    if db.esta_vacia(con):
        seed.cargar(con)
    con.close()


inicializar_db()


@app.context_processor
def utilidades_plantillas():
    return {"pesos": fuentes.pesos, "fecha_legible": tiempo.fecha_legible, "FUENTES": fuentes.FUENTES}


@app.template_filter("fecha_iso")
def fecha_iso(valor):
    from datetime import date
    return tiempo.fecha_legible(date.fromisoformat(str(valor)))


@app.route("/")
def home():
    return render_template("home.html")


@app.route("/rutas")
def rutas():
    semana = tiempo.semana_reservable()
    return render_template("rutas.html", rutas=modelo.todas(db.get_db(), semana), semana=semana)


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=os.environ.get("FLASK_DEBUG") == "1")
