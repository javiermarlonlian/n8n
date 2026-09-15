/**
 * Ambito territorial: las dos provincias canarias, sus islas y sus
 * 88 municipios. Canarias carece de derecho civil propio, por lo que rige
 * el Codigo Civil comun y la sucesion intestada sin herederos hasta el
 * cuarto grado corresponde a la Administracion General del Estado
 * (art. 956-958 CC y art. 20 Ley 33/2003), no a la Comunidad Autonoma.
 * El organo competente es por tanto la Delegacion de Economia y Hacienda
 * de cada provincia.
 */

import { normalizeText } from './normalize.js';

export const PROVINCIAS = ['LAS PALMAS', 'SANTA CRUZ DE TENERIFE'];

export const ISLAS = {
	TENERIFE: 'SANTA CRUZ DE TENERIFE',
	'LA PALMA': 'SANTA CRUZ DE TENERIFE',
	'LA GOMERA': 'SANTA CRUZ DE TENERIFE',
	'EL HIERRO': 'SANTA CRUZ DE TENERIFE',
	'GRAN CANARIA': 'LAS PALMAS',
	LANZAROTE: 'LAS PALMAS',
	FUERTEVENTURA: 'LAS PALMAS',
	'LA GRACIOSA': 'LAS PALMAS',
};

/** Municipio -> isla. */
export const MUNICIPIOS = {
	// Tenerife (31)
	ADEJE: 'TENERIFE',
	ARAFO: 'TENERIFE',
	ARICO: 'TENERIFE',
	ARONA: 'TENERIFE',
	'BUENAVISTA DEL NORTE': 'TENERIFE',
	CANDELARIA: 'TENERIFE',
	FASNIA: 'TENERIFE',
	GARACHICO: 'TENERIFE',
	'GRANADILLA DE ABONA': 'TENERIFE',
	'LA GUANCHA': 'TENERIFE',
	'GUIA DE ISORA': 'TENERIFE',
	GUIMAR: 'TENERIFE',
	'ICOD DE LOS VINOS': 'TENERIFE',
	'LA MATANZA DE ACENTEJO': 'TENERIFE',
	'LA OROTAVA': 'TENERIFE',
	'PUERTO DE LA CRUZ': 'TENERIFE',
	'LOS REALEJOS': 'TENERIFE',
	'EL ROSARIO': 'TENERIFE',
	'SAN CRISTOBAL DE LA LAGUNA': 'TENERIFE',
	'SAN JUAN DE LA RAMBLA': 'TENERIFE',
	'SAN MIGUEL DE ABONA': 'TENERIFE',
	'SANTA CRUZ DE TENERIFE': 'TENERIFE',
	'SANTA URSULA': 'TENERIFE',
	'SANTIAGO DEL TEIDE': 'TENERIFE',
	'EL SAUZAL': 'TENERIFE',
	'LOS SILOS': 'TENERIFE',
	TACORONTE: 'TENERIFE',
	'EL TANQUE': 'TENERIFE',
	TEGUESTE: 'TENERIFE',
	'LA VICTORIA DE ACENTEJO': 'TENERIFE',
	VILAFLOR: 'TENERIFE',
	// Gran Canaria (21)
	AGAETE: 'GRAN CANARIA',
	AGUIMES: 'GRAN CANARIA',
	'LA ALDEA DE SAN NICOLAS': 'GRAN CANARIA',
	ARTENARA: 'GRAN CANARIA',
	ARUCAS: 'GRAN CANARIA',
	FIRGAS: 'GRAN CANARIA',
	GALDAR: 'GRAN CANARIA',
	INGENIO: 'GRAN CANARIA',
	MOGAN: 'GRAN CANARIA',
	MOYA: 'GRAN CANARIA',
	'LAS PALMAS DE GRAN CANARIA': 'GRAN CANARIA',
	'SAN BARTOLOME DE TIRAJANA': 'GRAN CANARIA',
	'SANTA BRIGIDA': 'GRAN CANARIA',
	'SANTA LUCIA DE TIRAJANA': 'GRAN CANARIA',
	'SANTA MARIA DE GUIA': 'GRAN CANARIA',
	TEJEDA: 'GRAN CANARIA',
	TELDE: 'GRAN CANARIA',
	TEROR: 'GRAN CANARIA',
	VALLESECO: 'GRAN CANARIA',
	VALSEQUILLO: 'GRAN CANARIA',
	'VEGA DE SAN MATEO': 'GRAN CANARIA',
	// Lanzarote (7)
	ARRECIFE: 'LANZAROTE',
	HARIA: 'LANZAROTE',
	'SAN BARTOLOME': 'LANZAROTE',
	TEGUISE: 'LANZAROTE',
	TIAS: 'LANZAROTE',
	TINAJO: 'LANZAROTE',
	YAIZA: 'LANZAROTE',
	// Fuerteventura (6)
	ANTIGUA: 'FUERTEVENTURA',
	BETANCURIA: 'FUERTEVENTURA',
	'LA OLIVA': 'FUERTEVENTURA',
	PAJARA: 'FUERTEVENTURA',
	'PUERTO DEL ROSARIO': 'FUERTEVENTURA',
	TUINEJE: 'FUERTEVENTURA',
	// La Palma (14)
	BARLOVENTO: 'LA PALMA',
	'BRENA ALTA': 'LA PALMA',
	'BRENA BAJA': 'LA PALMA',
	'FUENCALIENTE DE LA PALMA': 'LA PALMA',
	GARAFIA: 'LA PALMA',
	'LOS LLANOS DE ARIDANE': 'LA PALMA',
	'EL PASO': 'LA PALMA',
	PUNTAGORDA: 'LA PALMA',
	PUNTALLANA: 'LA PALMA',
	'SAN ANDRES Y SAUCES': 'LA PALMA',
	'SANTA CRUZ DE LA PALMA': 'LA PALMA',
	TAZACORTE: 'LA PALMA',
	TIJARAFE: 'LA PALMA',
	'VILLA DE MAZO': 'LA PALMA',
	// La Gomera (6)
	AGULO: 'LA GOMERA',
	ALAJERO: 'LA GOMERA',
	HERMIGUA: 'LA GOMERA',
	'SAN SEBASTIAN DE LA GOMERA': 'LA GOMERA',
	'VALLE GRAN REY': 'LA GOMERA',
	VALLEHERMOSO: 'LA GOMERA',
	// El Hierro (3)
	FRONTERA: 'EL HIERRO',
	'EL PINAR DE EL HIERRO': 'EL HIERRO',
	VALVERDE: 'EL HIERRO',
};

/** Municipios ordenados de mas largo a mas corto: evita que "SAN BARTOLOME"
 *  capture antes que "SAN BARTOLOME DE TIRAJANA". */
const MUNICIPIOS_ORDENADOS = Object.keys(MUNICIPIOS).sort(
	(a, b) => b.length - a.length,
);

/** Referencia catastral cuyos dos primeros digitos son el codigo provincial. */
const RE_REF_CATASTRAL = /\b(\d{2})[0-9A-Z]{5,18}\b/g;

const PROV_POR_CODIGO = { 35: 'LAS PALMAS', 38: 'SANTA CRUZ DE TENERIFE' };

/**
 * Localiza un anuncio en Canarias.
 *
 * @param {string} texto
 * @returns {{enCanarias: boolean, provincia: string, isla: string, municipio: string, evidencia: string}}
 */
export function localizar(texto) {
	const plano = normalizeText(texto);
	const vacio = {
		enCanarias: false,
		provincia: '',
		isla: '',
		municipio: '',
		evidencia: '',
	};
	if (!plano) return vacio;

	for (const municipio of MUNICIPIOS_ORDENADOS) {
		if (plano.includes(municipio)) {
			const isla = MUNICIPIOS[municipio];
			return {
				enCanarias: true,
				provincia: ISLAS[isla],
				isla,
				municipio,
				evidencia: `municipio:${municipio}`,
			};
		}
	}

	for (const [isla, provincia] of Object.entries(ISLAS)) {
		if (plano.includes(isla)) {
			return {
				enCanarias: true,
				provincia,
				isla,
				municipio: '',
				evidencia: `isla:${isla}`,
			};
		}
	}

	for (const provincia of PROVINCIAS) {
		if (plano.includes(provincia)) {
			return {
				enCanarias: true,
				provincia,
				isla: '',
				municipio: '',
				evidencia: `provincia:${provincia}`,
			};
		}
	}

	// Ultimo recurso: codigo provincial de una referencia catastral.
	RE_REF_CATASTRAL.lastIndex = 0;
	let m;
	while ((m = RE_REF_CATASTRAL.exec(plano)) !== null) {
		const provincia = PROV_POR_CODIGO[Number(m[1])];
		if (provincia) {
			return {
				enCanarias: true,
				provincia,
				isla: '',
				municipio: '',
				evidencia: `refcat:${m[0]}`,
			};
		}
	}

	return vacio;
}

export const TOTAL_MUNICIPIOS = MUNICIPIOS_ORDENADOS.length;
