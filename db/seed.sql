SET NAMES utf8mb4;
-- Datos de prueba de viajandoJuntos (F1-03). TODO es ficticio: personas, placas y rutas.
-- Aplicar después de db/schema.sql. En Think4Ever se cargan pidiéndoselo a Claude Code por MCP.
-- Las fechas son relativas al día de carga (hora de Colombia, UTC-5): reservas de la semana en curso
-- para poder probar la confirmación diaria, y solicitudes para la próxima semana reservable.
-- Usuarios 1-10 son conductores (1 = Carlos, conductor de prueba); 11-15 son pasajeros (11 = Laura, pasajera de prueba; 12 = Miguel, segundo pasajero de prueba).

INSERT INTO usuarios (id, nombre, es_pasajero, es_conductor, perfil_demo) VALUES
  (1, 'Carlos Rojas', 1, 1, 'conductor'),
  (2, 'Diana Méndez', 1, 1, NULL),
  (3, 'Jorge Patiño', 1, 1, NULL),
  (4, 'Natalia Cárdenas', 1, 1, NULL),
  (5, 'Felipe Ortiz', 1, 1, NULL),
  (6, 'Mónica Silva', 1, 1, NULL),
  (7, 'Ricardo Peña', 1, 1, NULL),
  (8, 'Paola Ruiz', 1, 1, NULL),
  (9, 'Sebastián Mora', 1, 1, NULL),
  (10, 'Camila Herrera', 1, 1, NULL),
  (11, 'Laura Gómez', 1, 0, 'pasajero'),
  (12, 'Miguel Torres', 1, 0, 'pasajero2'),
  (13, 'Valentina Díaz', 1, 0, NULL),
  (14, 'Juan Pablo León', 1, 0, NULL),
  (15, 'Sara Quintero', 1, 0, NULL);

INSERT INTO vehiculos (id, conductor_id, descripcion, placa) VALUES
  (1, 1, 'Mazda 2 azul', 'PRB-101'),
  (2, 2, 'Renault Logan gris', 'PRB-102'),
  (3, 3, 'Chevrolet Onix blanco', 'PRB-103'),
  (4, 4, 'Kia Picanto rojo', 'PRB-104'),
  (5, 5, 'Toyota Corolla negro', 'PRB-105'),
  (6, 6, 'Suzuki Swift verde', 'PRB-106'),
  (7, 7, 'Nissan Versa plata', 'PRB-107'),
  (8, 8, 'Volkswagen Gol blanco', 'PRB-108'),
  (9, 9, 'Hyundai Accent gris', 'PRB-109'),
  (10, 10, 'Renault Sandero azul', 'PRB-110');

INSERT INTO rutas (id, conductor_id, vehiculo_id, origen_zona, destino_zona, origen_ref, destino_ref, dias, hora_salida, duracion_min, cupos, auto_acepta) VALUES
  (1, 2, 2, 'suba', 'chapinero', 'Av. Suba con Calle 116', 'Calle 72 con Carrera 7', '1,2,3,4,5', '07:00', 50, 3, 1),
  (2, 3, 3, 'suba', 'chapinero', 'Portal de Suba (parqueadero)', 'Calle 63 con Carrera 13', '1,2,3,4,5', '06:40', 55, 4, 1),
  (3, 4, 4, 'suba', 'centro', 'Niza, Calle 127 con Av. Boyacá', 'Universidad de los Andes', '1,2,3,4,5', '06:30', 60, 3, 1),
  (4, 5, 5, 'usaquen', 'centro', 'Unicentro', 'Las Aguas', '1,2,3,4,5', '07:00', 45, 3, 1),
  (5, 6, 6, 'engativa', 'salitre', 'Minuto de Dios', 'Gran Estación', '1,2,3,4,5', '07:15', 35, 3, 1),
  (6, 7, 7, 'kennedy', 'chapinero', 'Plaza de las Américas', 'Calle 72 con Carrera 11', '1,2,3,4,5', '06:30', 60, 4, 1),
  (7, 8, 8, 'bosa', 'puente_aranda', 'Portal Sur', 'Zona Industrial, Carrera 30', '1,2,3,4,5', '06:00', 40, 3, 1),
  (8, 9, 9, 'fontibon', 'chapinero', 'Hayuelos', 'Zona G', '1,2,3,4,5', '07:00', 50, 3, 1),
  (9, 2, 2, 'chapinero', 'suba', 'Calle 72 con Carrera 7', 'Av. Suba con Calle 116', '1,2,3,4,5', '18:00', 50, 3, 1),
  (10, 4, 4, 'centro', 'suba', 'Universidad de los Andes', 'Niza, Calle 127', '1,2,3,4,5', '17:30', 60, 3, 1),
  (11, 5, 5, 'usaquen', 'chapinero', 'Santa Bárbara', 'Calle 72', '1,2,3,4,5,6', '07:30', 30, 2, 1),
  (12, 9, 9, 'teusaquillo', 'usaquen', 'Galerías', 'Cedritos', '1,2,3,4,5', '07:10', 40, 3, 1),
  (13, 1, 1, 'suba', 'barrios_unidos', 'Colina Campestre', 'Calle 80 con Carrera 30', '1,2,3,4,5', '07:20', 30, 3, 0),
  (14, 1, 1, 'chapinero', 'suba', 'Calle 63 con Carrera 13', 'Prado Veraniego', '1,2,3,4,5,6,7', '19:00', 50, 3, 0),
  (15, 10, 10, 'salitre', 'kennedy', 'Corferias', 'Castilla', '1,2,3,4,5,6,7', '18:30', 35, 3, 1);

-- Reservas: 1-6 semana en curso (aceptadas); 7-9 próxima semana (7 y 8 esperan que Carlos las acepte).
INSERT INTO reservas (id, ruta_id, pasajero_id, semana_inicio, estado) VALUES
  (1, 1, 11, (DATE(UTC_TIMESTAMP() - INTERVAL 5 HOUR) - INTERVAL WEEKDAY(DATE(UTC_TIMESTAMP() - INTERVAL 5 HOUR)) DAY), 'aceptada'),
  (2, 14, 11, (DATE(UTC_TIMESTAMP() - INTERVAL 5 HOUR) - INTERVAL WEEKDAY(DATE(UTC_TIMESTAMP() - INTERVAL 5 HOUR)) DAY), 'aceptada'),
  (3, 14, 15, (DATE(UTC_TIMESTAMP() - INTERVAL 5 HOUR) - INTERVAL WEEKDAY(DATE(UTC_TIMESTAMP() - INTERVAL 5 HOUR)) DAY), 'aceptada'),
  (4, 1, 15, (DATE(UTC_TIMESTAMP() - INTERVAL 5 HOUR) - INTERVAL WEEKDAY(DATE(UTC_TIMESTAMP() - INTERVAL 5 HOUR)) DAY), 'aceptada'),
  (5, 15, 13, (DATE(UTC_TIMESTAMP() - INTERVAL 5 HOUR) - INTERVAL WEEKDAY(DATE(UTC_TIMESTAMP() - INTERVAL 5 HOUR)) DAY), 'aceptada'),
  (6, 15, 14, (DATE(UTC_TIMESTAMP() - INTERVAL 5 HOUR) - INTERVAL WEEKDAY(DATE(UTC_TIMESTAMP() - INTERVAL 5 HOUR)) DAY), 'aceptada'),
  (7, 13, 14, ((DATE(UTC_TIMESTAMP() - INTERVAL 5 HOUR) - INTERVAL WEEKDAY(DATE(UTC_TIMESTAMP() - INTERVAL 5 HOUR)) DAY) + INTERVAL IF(WEEKDAY(DATE(UTC_TIMESTAMP() - INTERVAL 5 HOUR)) = 6 AND HOUR(UTC_TIMESTAMP() - INTERVAL 5 HOUR) >= 18, 14, 7) DAY), 'pendiente'),
  (8, 14, 15, ((DATE(UTC_TIMESTAMP() - INTERVAL 5 HOUR) - INTERVAL WEEKDAY(DATE(UTC_TIMESTAMP() - INTERVAL 5 HOUR)) DAY) + INTERVAL IF(WEEKDAY(DATE(UTC_TIMESTAMP() - INTERVAL 5 HOUR)) = 6 AND HOUR(UTC_TIMESTAMP() - INTERVAL 5 HOUR) >= 18, 14, 7) DAY), 'pendiente'),
  (9, 2, 13, ((DATE(UTC_TIMESTAMP() - INTERVAL 5 HOUR) - INTERVAL WEEKDAY(DATE(UTC_TIMESTAMP() - INTERVAL 5 HOUR)) DAY) + INTERVAL IF(WEEKDAY(DATE(UTC_TIMESTAMP() - INTERVAL 5 HOUR)) = 6 AND HOUR(UTC_TIMESTAMP() - INTERVAL 5 HOUR) >= 18, 14, 7) DAY), 'aceptada');

-- Valentina (reserva 5) no va hoy en la ruta diaria Salitre → Kennedy: su cupo queda libre hoy.
INSERT INTO confirmaciones (reserva_id, fecha, estado) VALUES (5, DATE(UTC_TIMESTAMP() - INTERVAL 5 HOUR), 'no_voy');

INSERT INTO cupos_libres (ruta_id, fecha, reserva_origen_id) VALUES (15, DATE(UTC_TIMESTAMP() - INTERVAL 5 HOUR), 5);

-- Un pago por fuera ya marcado como recibido (Sara, ayer, ruta 14).
INSERT INTO pagos (ruta_id, pasajero_id, fecha, monto, estado, marcado_en) VALUES (14, 15, DATE(UTC_TIMESTAMP() - INTERVAL 5 HOUR) - INTERVAL 1 DAY, 3550, 'recibido', NOW());
