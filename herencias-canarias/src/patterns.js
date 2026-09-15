/**
 * Deteccion del rastro documental de una herencia sin aceptar.
 *
 * Premisa del metodo: la no-aceptacion de una herencia es un hecho negativo
 * y no consultable -- la aceptacion se formaliza ante notario y no es publica.
 * Lo que si es publico es la huella que deja: cuando nadie comparece, la
 * Administracion se ve obligada a dirigirse al causante fallecido mediante
 * formulas nominativas ("HEREDEROS DE ...", "HERENCIA YACENTE DE ...") y a
 * notificar por edicto en boletin oficial por imposibilidad de localizacion.
 *
 * Cada aparicion de esas formulas es, por tanto, prueba publica de que en esa
 * fecha la herencia seguia sin aceptar.
 */

import { normalizeText, pareceSociedad, stripAccents } from './normalize.js';

/**
 * Palabras que en un edicto marcan el final del nombre y el comienzo de la
 * descripcion del acto, del bien o del domicilio.
 */
const CORTE_NOMBRE =
	/\b(?:CON\s+(?:NIF|DNI|CIF|NIE)|NIF|DNI|CIF|NIE|EXPEDIENTE|EXPTE|POR\s+IMPORTE|IMPORTE|REFERENCIA\s+CATASTRAL|REF\s+CATASTRAL|TERMINO\s+MUNICIPAL|TERMINO|MUNICIPIO|PROVINCIA|ISLA|SITO|SITA|SITUADO|SITUADA|FINCA|BIEN\s+INMUEBLE|INMUEBLE|CALLE|PLAZA|AVENIDA|CARRETERA|CAMINO|POLIGONO|PARCELA|DOMICILIO|CLAVE\s+DE\s+LIQUIDACION|LIQUIDACION|DEUDA|PROCEDIMIENTO|CONCEPTO|IMPUESTO|ASI\s+COMO|Y\s+OTROS|Y\s+A\s+CUANTOS|CUYO\s+ULTIMO|EN\s+CONCEPTO|EN\s+RELACION|EN\s+VIRTUD|APREMIO|EMBARGO|NOTIFICACION|SUBASTA)\b/;

/** Tratamientos que preceden al nombre y no forman parte de el. */
const PREFIJO_TRATAMIENTO = /^(?:D|DON|DNA|DONA|DA|SR|SRA|SRES|VDA|VIUDA)\.?\s+/;

/**
 * Terminos que delatan que un segmento posterior a una coma describe el acto
 * o el bien, y no la continuacion de un nombre invertido.
 */
const SEGMENTO_NO_NOMBRE =
	/\b(?:REFERENCIA|CATASTRAL|TERMINO|MUNICIPAL|MUNICIPIO|PROVINCIA|ISLA|NIF|DNI|CIF|NIE|EXPEDIENTE|EXPTE|IMPORTE|DEUDA|CALLE|PLAZA|AVENIDA|FINCA|INMUEBLE|POLIGONO|PARCELA|SITO|SITA|DOMICILIO|CONCEPTO|IMPUESTO|APREMIO|EMBARGO|SUBASTA|LIQUIDACION|PROCEDIMIENTO|OTROS|CUANTOS)\b/;

/**
 * Marcadores nominativos. `peso` refleja cuanta certeza aporta la formula
 * sobre que existe un causante fallecido cuya herencia nadie ha aceptado.
 */
const MARCADORES = [
	{
		id: 'HERENCIA_YACENTE',
		peso: 1.0,
		re: /\bHERENCIA(?:S)?\s+YACENTE(?:S)?\s+(?:Y\s+(?:LOS\s+)?(?:IGNORADOS\s+|DESCONOCIDOS\s+)?HEREDEROS\s+(?:DESCONOCIDOS\s+)?)?(?:DE|DEL)\s+/g,
	},
	{
		id: 'HEREDEROS_DESCONOCIDOS',
		peso: 1.0,
		re: /\b(?:IGNORADOS|DESCONOCIDOS|INCIERTOS)\s+HEREDEROS\s+(?:DE|DEL)\s+/g,
	},
	{
		id: 'HEREDEROS_DESCONOCIDOS_POST',
		peso: 1.0,
		re: /\bHEREDEROS\s+(?:DESCONOCIDOS|IGNORADOS|INCIERTOS)\s+(?:DE|DEL)\s+/g,
	},
	{
		id: 'HEREDEROS_DE',
		peso: 0.8,
		re: /\b(?:HEREDEROS|HDROS|HROS|HDOS)\s*\.?\s+(?:DE|DEL)\s+/g,
	},
	{ id: 'CAUSAHABIENTES', peso: 0.8, re: /\bCAUSAHABIENTES\s+(?:DE|DEL)\s+/g },
	{ id: 'SUCESORES_DE', peso: 0.5, re: /\bSUCESORES\s+(?:DE|DEL)\s+/g },
	{ id: 'ABINTESTATO', peso: 1.0, re: /\bHEREDERO\s+ABINTESTATO\b/g },
];

/**
 * Normaliza conservando la puntuacion estructural. La coma es significativa:
 * separa la forma registral "APELLIDOS, NOMBRE" y, la segunda, cierra el
 * nombre y abre la descripcion del acto.
 */
function prepararTexto(texto) {
	return stripAccents(String(texto))
		.toUpperCase()
		.replace(/[^A-Z0-9,;:.()\-\/\s]/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

/** true si el segmento puede ser la continuacion de un nombre invertido. */
function esContinuacionDeNombre(segmento) {
	const limpio = segmento.trim();
	if (!limpio || /\d/.test(limpio)) return false;
	if (SEGMENTO_NO_NOMBRE.test(limpio)) return false;
	const tokens = limpio.split(' ').filter((t) => t.length > 1);
	return tokens.length >= 1 && tokens.length <= 3;
}

/**
 * Aisla el nombre del causante en el texto que sigue al marcador.
 * Acepta tanto "NOMBRE APELLIDOS" como la forma registral invertida
 * "APELLIDOS, NOMBRE", y descarta todo lo que venga despues.
 */
function limpiarNombre(bruto) {
	let resto = prepararTexto(bruto).slice(0, 140);
	resto = resto.replace(PREFIJO_TRATAMIENTO, '');

	const segmentos = resto.split(/[,;:.]/);
	let candidato = segmentos[0] ?? '';
	if (segmentos[1] && esContinuacionDeNombre(segmentos[1])) {
		candidato = `${candidato} ${segmentos[1]}`;
	}

	const corte = candidato.search(CORTE_NOMBRE);
	if (corte > 0) candidato = candidato.slice(0, corte);

	return normalizeText(candidato)
		.replace(/\s+\d[\d\s]*$/, '')
		.trim();
}

function nombreValido(nombre) {
	if (nombre.length < 5 || nombre.length > 80) return false;
	const tokens = nombre.split(' ').filter((t) => t.length > 1);
	if (tokens.length < 2 || tokens.length > 8) return false;
	if (pareceSociedad(nombre)) return false;
	return true;
}

/**
 * Extrae los causantes mencionados en el texto de un anuncio.
 *
 * @param {string} texto Titulo o cuerpo del anuncio.
 * @returns {{nombre: string, marcador: string, peso: number}[]}
 */
export function extraerCausantes(texto) {
	const plano = prepararTexto(texto);
	if (!plano) return [];

	/** @type {Map<string, {nombre: string, marcador: string, peso: number}>} */
	const hallados = new Map();

	for (const { id, peso, re } of MARCADORES) {
		re.lastIndex = 0;
		let m;
		while ((m = re.exec(plano)) !== null) {
			// El marcador de abintestato no va seguido del nombre: el causante
			// aparece en otra parte del anuncio y se resuelve por otro marcador.
			if (id === 'ABINTESTATO') {
				if (!hallados.has('__abintestato__')) {
					hallados.set('__abintestato__', {
						nombre: '',
						marcador: id,
						peso,
					});
				}
				continue;
			}

			const cola = plano.slice(m.index + m[0].length, m.index + m[0].length + 100);
			// El sufijo societario suele ir tras una coma ("MANUEL DIAZ, S.L."),
			// que limpiarNombre descarta. Hay que mirarlo antes de segmentar.
			if (pareceSociedad(cola.split(/[;:]/)[0])) continue;

			const nombre = limpiarNombre(cola);
			if (!nombreValido(nombre)) continue;

			const previo = hallados.get(nombre);
			if (!previo || previo.peso < peso) {
				hallados.set(nombre, { nombre, marcador: id, peso });
			}
		}
	}

	return [...hallados.values()].filter((h) => h.nombre !== '');
}

/** true si el texto contiene alguna formula de herencia sin aceptar. */
export function tieneRastroHerencia(texto) {
	const plano = prepararTexto(texto);
	return MARCADORES.some(({ re }) => {
		re.lastIndex = 0;
		return re.test(plano);
	});
}
