/**
 * Lectura del sumario diario del BOE via su API oficial de datos abiertos.
 *
 *   GET https://www.boe.es/datosabiertos/api/boe/sumario/{YYYYMMDD}
 *   Accept: application/json
 *
 * La estructura anidada (diario > seccion > departamento > epigrafe > item)
 * no es estable: segun el dia, un nivel llega como objeto suelto o como
 * array, y algunos niveles faltan. En lugar de recorrer rutas fijas, se
 * recorre el arbol completo recogiendo todo nodo que tenga identificador y
 * titulo, arrastrando las etiquetas de seccion y departamento mas proximas.
 * Asi el parser sobrevive a los cambios de forma de la respuesta.
 */

export const BOE_SUMARIO_URL = 'https://www.boe.es/datosabiertos/api/boe/sumario';

/** Seccion V del BOE: "Anuncios". Es donde aparecen los edictos. */
export const SECCION_ANUNCIOS = '5';

function textoDe(valor) {
	if (typeof valor === 'string') return valor;
	if (valor && typeof valor === 'object') {
		if (typeof valor.texto === 'string') return valor.texto;
		if (typeof valor['#text'] === 'string') return valor['#text'];
		if (typeof valor._ === 'string') return valor._;
	}
	return '';
}

/**
 * Recorre la respuesta y devuelve los anuncios en forma plana.
 *
 * @param {object} json Cuerpo de la respuesta de la API.
 * @param {string} fechaISO Fecha del sumario, YYYY-MM-DD.
 * @returns {{id: string, fecha: string, titulo: string, seccion: string, departamento: string, url: string, urlPdf: string}[]}
 */
export function extraerAnuncios(json, fechaISO) {
	const salida = [];
	const vistos = new Set();

	function descender(nodo, ctx) {
		if (Array.isArray(nodo)) {
			for (const hijo of nodo) descender(hijo, ctx);
			return;
		}
		if (!nodo || typeof nodo !== 'object') return;

		const siguiente = { ...ctx };
		if (nodo.codigo || nodo.nombre) {
			const etiqueta = textoDe(nodo.nombre) || String(nodo.codigo ?? '');
			// El primer nivel con codigo/nombre es la seccion; el siguiente,
			// el departamento emisor.
			if (!siguiente.seccion) {
				siguiente.seccion = String(nodo.codigo ?? '');
				siguiente.seccionNombre = etiqueta;
			} else if (!siguiente.departamento) {
				siguiente.departamento = etiqueta;
			}
		}
		if (nodo.titulo && typeof nodo.titulo === 'object' && !nodo.identificador) {
			siguiente.epigrafe = textoDe(nodo.titulo);
		}

		const id = textoDe(nodo.identificador);
		const titulo = textoDe(nodo.titulo);
		if (id && titulo && !vistos.has(id)) {
			vistos.add(id);
			salida.push({
				id,
				fecha: fechaISO,
				titulo,
				seccion: siguiente.seccion ?? '',
				departamento: siguiente.departamento ?? '',
				epigrafe: siguiente.epigrafe ?? '',
				url: textoDe(nodo.url_html) || `https://www.boe.es/diario_boe/txt.php?id=${id}`,
				urlPdf: textoDe(nodo.url_pdf),
				fuente: 'BOE',
			});
		}

		for (const [clave, valor] of Object.entries(nodo)) {
			if (clave === 'identificador' || clave === 'titulo') continue;
			if (valor && typeof valor === 'object') descender(valor, siguiente);
		}
	}

	descender(json, {});
	return salida;
}

/** YYYY-MM-DD -> YYYYMMDD */
export function aFechaBoe(fechaISO) {
	return fechaISO.replaceAll('-', '');
}

/** YYYYMMDD -> YYYY-MM-DD */
export function aFechaIso(fechaBoe) {
	return `${fechaBoe.slice(0, 4)}-${fechaBoe.slice(4, 6)}-${fechaBoe.slice(6, 8)}`;
}

/** Lista de fechas ISO entre dos extremos, inclusive. Domingos excluidos:
 *  el BOE no publica sumario. */
export function rangoFechas(desdeISO, hastaISO, { incluirDomingos = false } = {}) {
	const fechas = [];
	const fin = new Date(`${hastaISO}T00:00:00Z`);
	for (
		let d = new Date(`${desdeISO}T00:00:00Z`);
		d <= fin;
		d.setUTCDate(d.getUTCDate() + 1)
	) {
		if (!incluirDomingos && d.getUTCDay() === 0) continue;
		fechas.push(d.toISOString().slice(0, 10));
	}
	return fechas;
}
