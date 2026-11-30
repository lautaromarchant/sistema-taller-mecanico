-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Servidor: 127.0.0.1
-- Tiempo de generación: 30-11-2026 a las 14:13:31
-- Versión del servidor: 10.4.32-MariaDB
-- Versión de PHP: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de datos: `taller_mecanico`
--

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `clientes`
--

CREATE TABLE `clientes` (
  `id_cliente` int(11) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `apellido` varchar(100) DEFAULT NULL,
  `dni` varchar(20) NOT NULL,
  `telefono` varchar(30) NOT NULL,
  `email` varchar(150) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `clientes`
--

INSERT INTO `clientes` (`id_cliente`, `nombre`, `apellido`, `dni`, `telefono`, `email`) VALUES
(1, 'Juan', 'Pérez', '25894682', '291-649-7651', 'juan.perez@gmail.com'),
(2, 'María', 'García', '32695425', '291-294-5245', 'mariagarcia@gmail.com'),
(3, 'Jorge', 'Pezzutti', '23459424', '291-146-4684', 'jorpez@gmail.com');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `detalle_repuestos`
--

CREATE TABLE `detalle_repuestos` (
  `id_detalle_repuesto` int(11) NOT NULL,
  `id_orden` int(11) NOT NULL,
  `id_repuesto` int(11) NOT NULL,
  `cantidad` int(11) NOT NULL DEFAULT 1,
  `precio_aplicado` decimal(10,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `detalle_repuestos`
--

INSERT INTO `detalle_repuestos` (`id_detalle_repuesto`, `id_orden`, `id_repuesto`, `cantidad`, `precio_aplicado`) VALUES
(1, 1, 1, 1, 8500.00),
(2, 1, 5, 1, 32000.00),
(3, 2, 2, 1, 24000.00),
(4, 3, 4, 2, 45000.00);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `detalle_servicios`
--

CREATE TABLE `detalle_servicios` (
  `id_detalle_servicio` int(11) NOT NULL,
  `id_orden` int(11) NOT NULL,
  `id_servicio` int(11) NOT NULL,
  `cantidad` int(11) NOT NULL DEFAULT 1,
  `precio_aplicado` decimal(10,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `detalle_servicios`
--

INSERT INTO `detalle_servicios` (`id_detalle_servicio`, `id_orden`, `id_servicio`, `cantidad`, `precio_aplicado`) VALUES
(1, 1, 1, 1, 14500.00),
(2, 2, 2, 1, 18000.00),
(3, 2, 4, 1, 22000.00),
(4, 3, 2, 1, 18000.00);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `mecanicos`
--

CREATE TABLE `mecanicos` (
  `id_mecanico` int(11) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `apellido` varchar(100) NOT NULL,
  `dni` varchar(20) NOT NULL,
  `especialidad` varchar(50) NOT NULL,
  `telefono` varchar(30) DEFAULT NULL,
  `email` varchar(150) DEFAULT NULL,
  `usuario` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `activo` tinyint(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `mecanicos`
--

INSERT INTO `mecanicos` (`id_mecanico`, `nombre`, `apellido`, `dni`, `especialidad`, `telefono`, `email`, `usuario`, `password`, `activo`) VALUES
(1, 'Jorge', 'Pezzutti', '21459782', 'Inyección Electrónica', '291-465-4968', 'jorpezzutti@gmail.com', 'jorpez', '$2y$10$9cCZN4kRdg5VSDBI89TLXeAmznfJSlREZ26frzOJJtGX4zXBFjwV.', 1),
(2, 'Flavio', 'Cardinal', '24684452', 'Instalación Eléctrica', '291-614-6551', 'flaviocardinal@gmail.com', 'flacar', 'cardinal123', 1),
(3, 'Martín', 'González', '38459276', 'Tren Delantero', '291-946-4968', 'martingonza@gmail.com', 'margon', 'incorrecta', 1),
(4, 'Lautaro', 'Marchant', '48165148', 'Configuración ECU', '291-535-3543', 'lautaromarchantortiz@gmail.com', 'laumar', 'marchant', 1),
(5, 'Jennifer', 'Robles', '48774069', 'Motor', '291-506-7381', 'jennrobles1106@gmail.com', 'jenrob', '135790', 1),
(6, 'Lautaro', 'Lopez', '48092415', 'Motor', '2916544598', 'lblopez@gmail.com', 'laupez', '$2y$10$lYtJnMkYLFqYdH60kmp7negh02CrBQo3Ea8c99e1LH9nmapvyvIVy', 1);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `ordenes_trabajo`
--

CREATE TABLE `ordenes_trabajo` (
  `id_orden` int(11) NOT NULL,
  `patente` varchar(15) NOT NULL,
  `id_mecanico` int(11) NOT NULL,
  `fecha_inicio` datetime DEFAULT NULL,
  `fecha_fin` datetime DEFAULT NULL,
  `estado` enum('Ingresado','En Arreglo','Esperando Repuesto','Listo para Entregar','Entregado','Cancelado') NOT NULL DEFAULT 'Ingresado',
  `notas_mecanico` varchar(1500) DEFAULT NULL,
  `mano_obra` decimal(10,2) NOT NULL DEFAULT 0.00,
  `metodo_pago` varchar(50) NOT NULL DEFAULT 'Efectivo',
  `cuotas` int(11) NOT NULL DEFAULT 1,
  `estado_pago` enum('Pendiente','Parcial','Pagado') NOT NULL DEFAULT 'Pendiente',
  `total` decimal(10,2) NOT NULL DEFAULT 0.00
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `ordenes_trabajo`
--

INSERT INTO `ordenes_trabajo` (`id_orden`, `patente`, `id_mecanico`, `fecha_inicio`, `fecha_fin`, `estado`, `notas_mecanico`, `mano_obra`, `metodo_pago`, `cuotas`, `estado_pago`, `total`) VALUES
(1, 'AH658KG', 1, '2026-11-04 18:18:00', '2026-11-16 13:18:00', 'Listo para Entregar', 'El cliente solicita cambio de aceite y filtros urgentes.', 5000.00, 'Transferencia', 1, 'Pagado', 72600.00),
(2, 'DEF456', 2, '2026-11-08 09:30:00', NULL, 'En Arreglo', 'Se realiza alineación. Se detecta desgaste en pastillas delanteras y se procede al cambio.', 6000.00, 'Tarjeta de Crédito', 3, 'Pendiente', 84700.00),
(3, 'GHI789', 3, '2026-11-12 14:15:00', NULL, 'Esperando Repuesto', 'Revisión de tren delantero. Se solicitan dos amortiguadores delanteros.', 12000.00, 'Efectivo', 1, 'Pendiente', 145200.00);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `proveedores`
--

CREATE TABLE `proveedores` (
  `id_proveedor` int(11) NOT NULL,
  `nombre_empresa` varchar(100) NOT NULL,
  `telefono` varchar(30) DEFAULT NULL,
  `direccion` varchar(150) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `proveedores`
--

INSERT INTO `proveedores` (`id_proveedor`, `nombre_empresa`, `telefono`, `direccion`, `email`) VALUES
(1, 'Autopartes Bahía', '291-450-0111', 'Av. Colón 1234', 'autopartesbb@gmail.com'),
(2, 'Distribuidora Repuestos Sur', '291-450-0222', 'Donado 567', 'distribuidora@repuestosur.com'),
(3, 'Recontra Puestos', '291-654-4582', 'Vieytes 2864', 'recontrapuestos@repuestos.com.ar');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `repuestos`
--

CREATE TABLE `repuestos` (
  `id_repuesto` int(11) NOT NULL,
  `id_proveedor` int(11) DEFAULT NULL,
  `nombre` varchar(100) NOT NULL,
  `precio` decimal(10,2) NOT NULL,
  `stock` int(11) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `repuestos`
--

INSERT INTO `repuestos` (`id_repuesto`, `id_proveedor`, `nombre`, `precio`, `stock`) VALUES
(1, 1, 'Filtro de Aceite', 8500.00, 15),
(2, 1, 'Pastillas de Freno Delanteras', 24000.00, 8),
(3, 2, 'Bujía Iridium', 6500.00, 20),
(4, 2, 'Amortiguador Delantero', 45000.00, 4),
(5, 3, 'Aceite Sintético 5W40 (4L)', 32000.00, 12);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `servicios`
--

CREATE TABLE `servicios` (
  `id_servicio` int(11) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `costo_base` decimal(10,2) NOT NULL,
  `descripcion` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `servicios`
--

INSERT INTO `servicios` (`id_servicio`, `nombre`, `costo_base`, `descripcion`) VALUES
(1, 'Cambio de Aceite y Filtros', 14500.00, 'Reemplazo de aceite de motor y filtro correspondiente'),
(2, 'Alineación y Balanceo', 18000.00, 'Alineación de tren delantero y balanceo de 4 ruedas'),
(3, 'Diagnóstico Computarizado ECU', 12000.00, 'Escaneo completo de fallas electrónicas y sensores'),
(4, 'Cambio de Frenos Delanteros', 22000.00, 'Desarme, limpieza y colocación de pastillas delanteras');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `vehiculos`
--

CREATE TABLE `vehiculos` (
  `patente` varchar(15) NOT NULL,
  `id_cliente` int(11) NOT NULL,
  `marca` varchar(50) NOT NULL,
  `modelo` varchar(50) NOT NULL,
  `anio` int(11) NOT NULL,
  `color` varchar(30) DEFAULT NULL,
  `kilometraje` varchar(100) NOT NULL,
  `nivel_combustible` int(11) DEFAULT NULL CHECK (`nivel_combustible` between 0 and 100),
  `estado_general` varchar(1500) NOT NULL,
  `inventario` varchar(1500) NOT NULL,
  `fotos` text NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `vehiculos`
--

INSERT INTO `vehiculos` (`patente`, `id_cliente`, `marca`, `modelo`, `anio`, `color`, `kilometraje`, `nivel_combustible`, `estado_general`, `inventario`, `fotos`) VALUES
('AH658KG', 1, 'Toyota', 'Hilux', 2023, 'Blanco', '35000 Kms.', 88, 'Carrocería en buen estado general, sin rayones visibles.', 'crique, matafuego, rueda de auxilio', 'uploads/fotos/ah658kg_6afb08488aa3c.jpg'),
('DEF456', 2, 'Volkswagen', 'Gol Trend', 2018, 'Gris', '126824 Kms.', 23, 'Ruido en el motor al regular, requiere revisión de frenos.', 'matafuego, cargador', 'uploads/fotos/def456.jpg'),
('GHI789', 3, 'Ford', 'Fiesta', 2015, 'Negro', '186358 Kms.', 10, 'Falta espejo retrovisor izquierdo. Trae golpe leve en puerta del conductor.', 'crique, rueda de auxilio', 'uploads/fotos/ghi789.jpg');

--
-- Índices para tablas volcadas
--

--
-- Indices de la tabla `clientes`
--
ALTER TABLE `clientes`
  ADD PRIMARY KEY (`id_cliente`),
  ADD UNIQUE KEY `uk_clientes_dni` (`dni`);

--
-- Indices de la tabla `detalle_repuestos`
--
ALTER TABLE `detalle_repuestos`
  ADD PRIMARY KEY (`id_detalle_repuesto`),
  ADD KEY `idx_det_rep_orden` (`id_orden`),
  ADD KEY `idx_det_rep_repuesto` (`id_repuesto`);

--
-- Indices de la tabla `detalle_servicios`
--
ALTER TABLE `detalle_servicios`
  ADD PRIMARY KEY (`id_detalle_servicio`),
  ADD KEY `idx_det_serv_orden` (`id_orden`),
  ADD KEY `idx_det_serv_servicio` (`id_servicio`);

--
-- Indices de la tabla `mecanicos`
--
ALTER TABLE `mecanicos`
  ADD PRIMARY KEY (`id_mecanico`),
  ADD UNIQUE KEY `uk_mecanicos_dni` (`dni`),
  ADD UNIQUE KEY `uk_mecanicos_usuario` (`usuario`);

--
-- Indices de la tabla `ordenes_trabajo`
--
ALTER TABLE `ordenes_trabajo`
  ADD PRIMARY KEY (`id_orden`),
  ADD KEY `idx_ordenes_patente` (`patente`),
  ADD KEY `idx_ordenes_mecanico` (`id_mecanico`);

--
-- Indices de la tabla `proveedores`
--
ALTER TABLE `proveedores`
  ADD PRIMARY KEY (`id_proveedor`);

--
-- Indices de la tabla `repuestos`
--
ALTER TABLE `repuestos`
  ADD PRIMARY KEY (`id_repuesto`),
  ADD KEY `idx_repuestos_proveedor` (`id_proveedor`);

--
-- Indices de la tabla `servicios`
--
ALTER TABLE `servicios`
  ADD PRIMARY KEY (`id_servicio`);

--
-- Indices de la tabla `vehiculos`
--
ALTER TABLE `vehiculos`
  ADD PRIMARY KEY (`patente`),
  ADD KEY `idx_vehiculos_cliente` (`id_cliente`);

--
-- AUTO_INCREMENT de las tablas volcadas
--

--
-- AUTO_INCREMENT de la tabla `clientes`
--
ALTER TABLE `clientes`
  MODIFY `id_cliente` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT de la tabla `detalle_repuestos`
--
ALTER TABLE `detalle_repuestos`
  MODIFY `id_detalle_repuesto` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT de la tabla `detalle_servicios`
--
ALTER TABLE `detalle_servicios`
  MODIFY `id_detalle_servicio` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT de la tabla `mecanicos`
--
ALTER TABLE `mecanicos`
  MODIFY `id_mecanico` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT de la tabla `ordenes_trabajo`
--
ALTER TABLE `ordenes_trabajo`
  MODIFY `id_orden` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT de la tabla `proveedores`
--
ALTER TABLE `proveedores`
  MODIFY `id_proveedor` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT de la tabla `repuestos`
--
ALTER TABLE `repuestos`
  MODIFY `id_repuesto` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT de la tabla `servicios`
--
ALTER TABLE `servicios`
  MODIFY `id_servicio` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- Restricciones para tablas volcadas
--

--
-- Filtros para la tabla `detalle_repuestos`
--
ALTER TABLE `detalle_repuestos`
  ADD CONSTRAINT `fk_det_rep_orden` FOREIGN KEY (`id_orden`) REFERENCES `ordenes_trabajo` (`id_orden`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_det_rep_repuesto` FOREIGN KEY (`id_repuesto`) REFERENCES `repuestos` (`id_repuesto`) ON UPDATE CASCADE;

--
-- Filtros para la tabla `detalle_servicios`
--
ALTER TABLE `detalle_servicios`
  ADD CONSTRAINT `fk_det_serv_orden` FOREIGN KEY (`id_orden`) REFERENCES `ordenes_trabajo` (`id_orden`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_det_serv_servicio` FOREIGN KEY (`id_servicio`) REFERENCES `servicios` (`id_servicio`) ON UPDATE CASCADE;

--
-- Filtros para la tabla `ordenes_trabajo`
--
ALTER TABLE `ordenes_trabajo`
  ADD CONSTRAINT `fk_ordenes_mecanico` FOREIGN KEY (`id_mecanico`) REFERENCES `mecanicos` (`id_mecanico`) ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_ordenes_vehiculo` FOREIGN KEY (`patente`) REFERENCES `vehiculos` (`patente`) ON UPDATE CASCADE;

--
-- Filtros para la tabla `repuestos`
--
ALTER TABLE `repuestos`
  ADD CONSTRAINT `fk_repuestos_proveedor` FOREIGN KEY (`id_proveedor`) REFERENCES `proveedores` (`id_proveedor`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Filtros para la tabla `vehiculos`
--
ALTER TABLE `vehiculos`
  ADD CONSTRAINT `fk_vehiculos_cliente` FOREIGN KEY (`id_cliente`) REFERENCES `clientes` (`id_cliente`) ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
