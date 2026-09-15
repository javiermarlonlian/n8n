-- Corpus de eventos y casos. Postgres 13+.
--
-- Dos tablas y una razon de ser: `evento` es el registro inmutable de cada
-- aparicion en un boletin oficial, y `caso` es la conclusion derivada de
-- agrupar esos eventos por causante. El corpus debe conservarse completo:
-- la ventana de no aceptacion solo puede medirse sobre historia acumulada,
-- y cada conclusion tiene que poder reconducirse al anuncio que la sostiene
-- si un registrador, un juzgado o la AEPD lo piden.

CREATE TABLE IF NOT EXISTS evento (
	id             TEXT PRIMARY KEY,          -- BOE-B-2025-12345
	fecha          DATE NOT NULL,
	fuente         TEXT NOT NULL DEFAULT 'BOE',
	titulo         TEXT NOT NULL,
	departamento   TEXT,
	url            TEXT,
	url_pdf        TEXT,
	tipo           TEXT NOT NULL,
	peso           NUMERIC(3,2) NOT NULL,
	cierre         BOOLEAN NOT NULL DEFAULT FALSE,
	causante       TEXT NOT NULL,
	clave_causante TEXT NOT NULL,             -- tokens ordenados; agrupa variantes
	marcador       TEXT,
	provincia      TEXT,
	isla           TEXT,
	municipio      TEXT,
	evidencia_geo  TEXT,
	capturado_en   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS evento_clave_idx ON evento (clave_causante);
CREATE INDEX IF NOT EXISTS evento_fecha_idx ON evento (fecha);
CREATE INDEX IF NOT EXISTS evento_municipio_idx ON evento (municipio);

-- Anuncios con rastro de herencia cuyo causante no figura en el titulo.
-- Tipico del abintestato, que lo lleva en el cuerpo del PDF. No se descartan:
-- son los casos de mayor valor y solo requieren leer el documento.
CREATE TABLE IF NOT EXISTS evento_sin_causante (
	id            TEXT PRIMARY KEY,
	fecha         DATE NOT NULL,
	titulo        TEXT NOT NULL,
	tipo          TEXT NOT NULL,
	url           TEXT,
	url_pdf       TEXT,
	provincia     TEXT,
	isla          TEXT,
	municipio     TEXT,
	revisado      BOOLEAN NOT NULL DEFAULT FALSE,
	capturado_en  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS caso (
	clave                    TEXT PRIMARY KEY,
	causante                 TEXT NOT NULL,
	nombres_vistos           TEXT[] NOT NULL DEFAULT '{}',
	nif_fragmentos           TEXT[] NOT NULL DEFAULT '{}',
	primera_aparicion        DATE NOT NULL,
	ultima_aparicion         DATE NOT NULL,
	ventana_meses            INTEGER NOT NULL,
	meses_desde_primera      INTEGER NOT NULL,
	num_eventos              INTEGER NOT NULL,
	anios_distintos          INTEGER NOT NULL,
	tipos                    TEXT[] NOT NULL DEFAULT '{}',
	provincia                TEXT,
	isla                     TEXT,
	municipio                TEXT,
	via_sugerida             TEXT,
	revisar_prescripcion_isd BOOLEAN NOT NULL DEFAULT FALSE,
	puntos                   INTEGER NOT NULL,
	motivos                  TEXT[] NOT NULL DEFAULT '{}',

	-- Gestion del expediente por el despacho.
	-- Fases del protocolo de adquisicion; ver PROTOCOLO.md y src/protocolo.js,
	-- que comparten estos valores. 'seguimiento_subasta' es la via del
	-- escenario sin herederos, donde hereda el Estado y solo cabe pujar.
	estado        TEXT NOT NULL DEFAULT 'nuevo'
		CHECK (estado IN ('nuevo','verificacion_registral','identificacion_sucesoria',
		                  'titulo_sucesorio','valoracion','contacto_heredero',
		                  'requerimiento_1005','escritura','liquidacion_fiscal',
		                  'inscripcion','cerrado','seguimiento_subasta','descartado')),
	notas         TEXT,
	actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS caso_puntos_idx ON caso (puntos DESC);
CREATE INDEX IF NOT EXISTS caso_estado_idx ON caso (estado);

-- Registro de tratamiento de datos personales. El art. 30 RGPD exige poder
-- acreditar que se trato, cuando y con que base juridica; esta tabla deja la
-- huella por caso, no solo la politica general.
CREATE TABLE IF NOT EXISTS traza_rgpd (
	id           BIGSERIAL PRIMARY KEY,
	clave_caso   TEXT REFERENCES caso (clave) ON DELETE CASCADE,
	accion       TEXT NOT NULL,  -- 'alta_automatica','consulta_registral','informacion_art14','contacto_postal','supresion'
	base_juridica TEXT,          -- p.ej. 'art. 6.1.f RGPD - interes legitimo (ponderacion de 2026-01-15)'
	detalle      TEXT,
	ocurrido_en  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS traza_caso_idx ON traza_rgpd (clave_caso);

-- Vista de trabajo: lo accionable, ordenado.
CREATE OR REPLACE VIEW caso_prioritario AS
SELECT clave, puntos, causante, municipio, isla, provincia,
       primera_aparicion, ultima_aparicion, ventana_meses, anios_distintos,
       num_eventos, tipos, via_sugerida, revisar_prescripcion_isd, estado
FROM caso
WHERE estado NOT IN ('descartado', 'cerrado')
ORDER BY puntos DESC, ventana_meses DESC;

-- Datos leidos del cuerpo de los anuncios de abintestato. Es la unica fuente
-- publica que da la FECHA DE FALLECIMIENTO, ancla del criterio de negocio
-- (herencia no reclamada transcurridos N meses desde la muerte) y de todo el
-- calculo de plazos del ISD. El titulo del anuncio no la lleva: hay que abrir
-- el documento.
CREATE TABLE IF NOT EXISTS abintestato (
	id                   TEXT PRIMARY KEY,   -- identificador del anuncio
	clave_causante       TEXT,               -- enlaza con caso.clave
	causante             TEXT,
	documento            TEXT,               -- DNI/NIF tal como lo publica el BOE
	fecha_fallecimiento  DATE,
	lugar_fallecimiento  TEXT,
	ultimo_domicilio     TEXT,
	expediente           TEXT,
	delegacion           TEXT,
	fase                 TEXT CHECK (fase IN ('incoacion','resolucion','indeterminada')),
	provincia            TEXT,
	isla                 TEXT,
	municipio            TEXT,
	faltantes            TEXT[] NOT NULL DEFAULT '{}',
	url                  TEXT,
	capturado_en         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS abintestato_clave_idx ON abintestato (clave_causante);
CREATE INDEX IF NOT EXISTS abintestato_defuncion_idx ON abintestato (fecha_fallecimiento);

-- Casos con fecha de fallecimiento conocida y el criterio ya aplicado.
-- 24 meses es el umbral de la cartera; cambialo aqui y en el nodo
-- "Detectar persistentes" a la vez.
CREATE OR REPLACE VIEW caso_con_fallecimiento AS
SELECT c.clave,
       c.puntos,
       c.causante,
       a.fecha_fallecimiento,
       (CURRENT_DATE - a.fecha_fallecimiento) / 30 AS meses_desde_fallecimiento,
       ((CURRENT_DATE - a.fecha_fallecimiento) / 30) >= 24 AS cumple_criterio,
       a.fase,
       a.expediente,
       COALESCE(c.municipio, a.municipio) AS municipio,
       COALESCE(c.isla, a.isla)           AS isla,
       COALESCE(c.provincia, a.provincia) AS provincia,
       a.ultimo_domicilio,
       c.ventana_meses,
       c.via_sugerida,
       c.estado
FROM caso c
JOIN abintestato a ON a.clave_causante = c.clave
WHERE c.estado NOT IN ('descartado', 'cerrado')
ORDER BY cumple_criterio DESC, c.puntos DESC;
