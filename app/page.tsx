export default function Inicio() {
  return (
    <>
      <section className="hero">
        <h1>Comparte el carro de todos los días por el precio de un pasaje</h1>
        <p className="lead">
          viajandoJuntos conecta en Bogotá a conductores y pasajeros que hacen la misma ruta cada semana. Reservas tu
          cupo para la semana, confirmas cada día si vas y viajas sentado y cómodo.
        </p>
      </section>

      <section className="pasos">
        <div className="paso">
          <span className="num">1</span>
          <h3>Cuenta tu trayecto</h3>
          <p>Escríbelo con tus palabras: «vivo en Suba y entro a las 8 a. m. en Chapinero».</p>
        </div>
        <div className="paso">
          <span className="num">2</span>
          <h3>Reserva la semana</h3>
          <p>Elige una ruta compatible y aparta tu cupo hasta el domingo a las 6:00 p. m.</p>
        </div>
        <div className="paso">
          <span className="num">3</span>
          <h3>Confirma cada día</h3>
          <p>Marca «Voy» o «No voy». Si no vas, tu cupo queda libre para otra persona ese día.</p>
        </div>
      </section>
    </>
  );
}
