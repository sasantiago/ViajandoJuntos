-- Esquema MySQL de viajandoJuntos (compatible con MySQL 8 y MariaDB 10.6+).
-- Todas las personas, vehículos y rutas cargadas son datos ficticios de prueba.
SET NAMES utf8mb4;


CREATE TABLE IF NOT EXISTS usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  es_pasajero TINYINT(1) NOT NULL DEFAULT 1,
  es_conductor TINYINT(1) NOT NULL DEFAULT 0,
  perfil_demo VARCHAR(20) NULL UNIQUE,      -- 'pasajero' | 'pasajero2' | 'conductor': entrar sin registro
  es_prueba TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS vehiculos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  conductor_id INT NOT NULL,
  descripcion VARCHAR(100) NOT NULL,        -- p. ej. "Renault Logan gris"
  placa VARCHAR(10) NOT NULL,               -- placas ficticias
  es_prueba TINYINT(1) NOT NULL DEFAULT 1,
  FOREIGN KEY (conductor_id) REFERENCES usuarios(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS rutas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  conductor_id INT NOT NULL,
  vehiculo_id INT NULL,
  origen_zona VARCHAR(30) NOT NULL,
  destino_zona VARCHAR(30) NOT NULL,
  origen_ref VARCHAR(120) NULL,             -- punto de encuentro de referencia
  destino_ref VARCHAR(120) NULL,
  dias VARCHAR(20) NOT NULL,                -- días ISO separados por coma: 1=lunes ... 7=domingo
  hora_salida CHAR(5) NOT NULL,             -- HH:MM
  duracion_min INT NOT NULL DEFAULT 45,
  cupos INT NOT NULL,
  auto_acepta TINYINT(1) NOT NULL DEFAULT 0, -- los conductores ficticios aceptan solos (simulado)
  activa TINYINT(1) NOT NULL DEFAULT 1,
  es_prueba TINYINT(1) NOT NULL DEFAULT 1,
  creada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (cupos BETWEEN 1 AND 6),
  FOREIGN KEY (conductor_id) REFERENCES usuarios(id),
  FOREIGN KEY (vehiculo_id) REFERENCES vehiculos(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS reservas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ruta_id INT NOT NULL,
  pasajero_id INT NOT NULL,
  semana_inicio DATE NOT NULL,              -- lunes de la semana reservada
  estado ENUM('pendiente', 'aceptada', 'rechazada', 'cancelada') NOT NULL,
  creada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX ix_reservas_ruta_semana (ruta_id, semana_inicio),
  FOREIGN KEY (ruta_id) REFERENCES rutas(id),
  FOREIGN KEY (pasajero_id) REFERENCES usuarios(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS confirmaciones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  reserva_id INT NOT NULL,
  fecha DATE NOT NULL,
  estado ENUM('voy', 'no_voy') NOT NULL,
  actualizada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_confirmacion (reserva_id, fecha),
  FOREIGN KEY (reserva_id) REFERENCES reservas(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS cupos_libres (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ruta_id INT NOT NULL,
  fecha DATE NOT NULL,
  reserva_origen_id INT NOT NULL,
  tomado_por INT NULL,
  tomado_en TIMESTAMP NULL,
  UNIQUE KEY uq_cupo_libre (reserva_origen_id, fecha),
  FOREIGN KEY (ruta_id) REFERENCES rutas(id),
  FOREIGN KEY (reserva_origen_id) REFERENCES reservas(id),
  FOREIGN KEY (tomado_por) REFERENCES usuarios(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS pagos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ruta_id INT NOT NULL,
  pasajero_id INT NOT NULL,
  fecha DATE NOT NULL,
  monto INT NOT NULL,
  metodo VARCHAR(30) NOT NULL DEFAULT 'fuera_de_la_app',
  estado ENUM('pendiente', 'recibido') NOT NULL,
  marcado_en TIMESTAMP NULL,
  UNIQUE KEY uq_pago (ruta_id, pasajero_id, fecha),
  FOREIGN KEY (ruta_id) REFERENCES rutas(id),
  FOREIGN KEY (pasajero_id) REFERENCES usuarios(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
