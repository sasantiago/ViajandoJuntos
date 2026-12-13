"""viajandoJuntos: carro compartido semanal en Bogotá (prototipo de hackatón)."""
import os
import secrets

from flask import Flask, render_template

app = Flask(__name__)
# La clave de sesión viene de una variable secreta; si no existe se genera una al arrancar.
app.secret_key = os.environ.get("FLASK_SECRET_KEY") or secrets.token_hex(32)


@app.route("/")
def home():
    return render_template("home.html")


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=os.environ.get("FLASK_DEBUG") == "1")
