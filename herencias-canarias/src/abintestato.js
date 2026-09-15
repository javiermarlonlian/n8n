/**
 * Extraccion de datos del cuerpo de un anuncio de abintestato.
 *
 * Es la pieza de mayor valor del sistema. Los procedimientos de declaracion
 * administrativa de heredero abintestato (art. 20 Ley 33/2003 y arts. 7 y ss.
 * del RD 1373/2009) se publican gratuitamente en el BOE, y su cuerpo contiene
 * lo que ninguna otra fuente publica da:
 *
 *   - el nombre del causante,
 *   - su FECHA DE FALLECIMIENTO,
 *   - el lugar del fallecimiento y su ultimo domicilio,
 *   - el numero de expediente y la Delegacion competente.
 *
 * La fecha de fallecimiento es el ancla que permite aplicar el criterio real
 * del negocio -- herencia no reclamada transcurridos N meses desde la muerte --
 * y calcular con propiedad los plazos del ISD. El Registro Civil no es
 * publico, pero aqui la Administracion publica el dato por imperativo legal.
 *
 * El titulo del anuncio no lleva estos datos: hay que leer el documento. De
 * ahi que el pipeline aparte estos anuncios en su propio cubo en lugar de
 * descartarlos.
 */

import { leerFecha, leerFechaTras } from './fechas-es.js';
import { normalizeText, stripAccents } from './normalize.js';
import { localizar } from './geo-canarias.js';

/** El causante aparece tras la formula de declaracion. */
const RE_CAUSANTE =
	/HEREDER[OA]\s+ABINTESTATO\s+(?:DE\s+)?(?:D[OÑN]?[AN]?\.?\s+|DONA\s+|DON\s+)?([A-ZÁÉÍÓÚÑÜ'\-\s]{5,80}?)(?=\s*,|\s+CON\s+(?:DNI|NIF|NIE)|\s+FALLECID|\s*$)/;

/** Variante de los anuncios que nombran primero al causante. */
const RE_CAUSANTE_ALT =
	/(?:CAUSANTE|FINAD[OA]|DIFUNT[OA])\s*:?\s*(?:D[OÑN]?[AN]?\.?\s+)?([A-ZÁÉÍÓÚÑÜ'\-\s]{5,80}?)(?=\s*,|\s+CON\s+(?:DNI|NIF|NIE)|\s+FALLECID|\s*$)/;

/**
 * Redaccion habitual de las resoluciones: "declaracion de heredero
 * abintestato y adjudicacion de los bienes y derechos de la herencia de
 * D. NOMBRE". El causante queda lejos de la formula de abintestato.
 */
const RE_CAUSANTE_HERENCIA =
	/(?:LA\s+)?HERENCIA\s+(?:DE|DEL)\s+(?:D[OÑN]?[AN]?\.?\s+|DONA\s+|DON\s+)?([A-ZÁÉÍÓÚÑÜ'\-\s]{5,80}?)(?=\s*,|\s+CON\s+(?:DNI|NIF|NIE)|\s+FALLECID|\s*$)/;

/**
 * Terminos que delatan que la captura arrastro texto del acto en lugar de
 * un nombre de persona.
 */
const RE_NO_ES_NOMBRE =
	/\b(?:ADJUDICACION|BIENES|DERECHOS|HERENCIA|PROCEDIMIENTO|DECLARACION|ADMINISTRACION|ESTADO|FAVOR|PATRIMONIO|RESOLUCION|ACUERDO|EXPEDIENTE|DELEGACION|HACIENDA|ECONOMIA)\b/;

const RE_FALLECIDO = /FALLECID[OA](?:\s*\/\s*A)?\s+(?:EN\s+[^,]{2,60}\s+)?EL(?:\s+DIA)?/;
const RE_FECHA_DEFUNCION_ALT = /FECHA\s+(?:DE\s+)?(?:FALLECIMIENTO|DEFUNCION)\s*:?/;
const RE_LUGAR = /FALLECID[OA](?:\s*\/\s*A)?\s+EN\s+([A-ZÁÉÍÓÚÑÜ'\-\s.]{2,60}?)(?=\s+EL\b|\s*,)/;
const RE_DOMICILIO =
	/(?:ULTIMO\s+DOMICILIO|DOMICILIO\s+(?:CONOCIDO|EN\s+VIDA))\s*(?:EN|:)?\s*([A-ZÁÉÍÓÚÑÜ0-9'\-\s.,\/º°]{4,120}?)(?=\s*(?:\.|;|\bAL\b|\bY\s+AL\b|\bEN\s+CUYO\b|\bSE\s+HACE\b|$))/;
const RE_DNI = /\b(?:DNI|NIF|NIE)\s*(?:N[UÚ]M(?:ERO)?\.?)?\s*:?\s*([0-9XYZ][0-9A-Z*.\-]{5,12})/;
const RE_EXPEDIENTE = /\bEXP(?:EDIENTE|TE)?\.?\s*(?:N[UÚ]M(?:ERO)?\.?|N[ºO°]\.?)?\s*:?\s*([A-Z0-9][A-Z0-9\/\-.]{3,30})/;
const RE_DELEGACION = /DELEGACION\s+DE\s+ECONOMIA\s+Y\s+HACIENDA\s+(?:DE\s+|EN\s+)?([A-ZÁÉÍÓÚÑÜ'\-\s]{3,40}?)(?=\s*[,.;]|\s+SOBRE|\s+DE\s+ACUERDO|\s*$)/;

/** Fase del procedimiento: determina si el caso sigue abierto. */
const RE_RESOLUCION =
	/\b(?:RESOLUCION|SE\s+RESUELVE|DECLARA(?:R|NDO)?\s+(?:A\s+LA\s+)?ADMINISTRACION|ADJUDICACION\s+DE\s+LOS\s+BIENES|ADJUDICANDO)\b/;
const RE_INCOACION =
	/\b(?:INCOACION|ACUERDO\s+DE\s+(?:INICIO|INCOACION)|SE\s+HA\s+INICIADO|INICIO\s+DEL?\s+PROCEDIMIENTO)\b/;

function limpiar(valor) {
	return normalizeText(valor ?? '').trim();
}

function limpiarDireccion(valor) {
	return stripAccents(String(valor ?? ''))
		.toUpperCase()
		.replace(/\s+/g, ' ')
		.replace(/[.,;]+$/, '')
		.trim();
}

/** true si la captura parece de verdad el nombre de una persona fisica. */
function causanteValido(nombre) {
	if (!nombre) return false;
	if (RE_NO_ES_NOMBRE.test(nombre)) return false;
	const tokens = nombre.split(' ').filter((t) => t.length > 1);
	return tokens.length >= 2 && tokens.length <= 8;
}

/**
 * Prueba las tres redacciones por orden de especificidad y devuelve la
 * primera captura que supera la validacion.
 */
function primerCausanteValido(plano) {
	for (const re of [RE_CAUSANTE, RE_CAUSANTE_HERENCIA, RE_CAUSANTE_ALT]) {
		const nombre = limpiar(plano.match(re)?.[1]);
		if (causanteValido(nombre)) return nombre;
	}
	return '';
}

/**
 * @typedef {object} DatosAbintestato
 * @property {string} causante
 * @property {string} documento          DNI/NIF tal como lo publica el anuncio.
 * @property {string} fechaFallecimiento ISO 8601, o '' si no consta.
 * @property {string} lugarFallecimiento
 * @property {string} ultimoDomicilio
 * @property {string} expediente
 * @property {string} delegacion
 * @property {'incoacion'|'resolucion'|'indeterminada'} fase
 * @property {string[]} faltantes        Campos que no se pudieron extraer.
 */

/**
 * Lee el cuerpo de un anuncio de abintestato.
 *
 * @param {string} cuerpo Texto del anuncio (del HTML o del PDF ya extraido).
 * @returns {DatosAbintestato}
 */
export function leerAbintestato(cuerpo) {
	const plano = stripAccents(String(cuerpo ?? ''))
		.toUpperCase()
		.replace(/\s+/g, ' ');

	const causante = primerCausanteValido(plano);

	const fechaFallecimiento =
		leerFechaTras(plano, RE_FALLECIDO) ||
		leerFechaTras(plano, RE_FECHA_DEFUNCION_ALT) ||
		'';

	const lugarFallecimiento = limpiar(plano.match(RE_LUGAR)?.[1]);
	const ultimoDomicilio = limpiarDireccion(plano.match(RE_DOMICILIO)?.[1]);
	const documento = (plano.match(RE_DNI)?.[1] ?? '').trim();
	const expediente = (plano.match(RE_EXPEDIENTE)?.[1] ?? '')
		.trim()
		.replace(/[.,;]+$/, '');
	const delegacion = limpiar(plano.match(RE_DELEGACION)?.[1]);

	// El orden importa: un anuncio de resolucion suele recordar la incoacion
	// previa, asi que la resolucion manda si aparecen las dos formulas.
	let fase = 'indeterminada';
	if (RE_RESOLUCION.test(plano)) fase = 'resolucion';
	else if (RE_INCOACION.test(plano)) fase = 'incoacion';

	// La localizacion se toma del domicilio y del lugar de fallecimiento, que
	// son los datos del causante. La Delegacion queda fuera: es una oficina
	// provincial y su nombre -- "SANTA CRUZ DE TENERIFE" -- se impondria sobre
	// el municipio real por ser mas largo. Solo sirve de respaldo provincial.
	const geo = localizar(`${ultimoDomicilio} ${lugarFallecimiento}`);
	const respaldo = geo.enCanarias ? geo : localizar(delegacion);

	const faltantes = [];
	if (!causante) faltantes.push('causante');
	if (!fechaFallecimiento) faltantes.push('fechaFallecimiento');
	if (!ultimoDomicilio) faltantes.push('ultimoDomicilio');
	if (!expediente) faltantes.push('expediente');

	return {
		causante,
		documento,
		fechaFallecimiento,
		lugarFallecimiento,
		ultimoDomicilio,
		expediente,
		delegacion,
		fase,
		provincia: geo.provincia || respaldo.provincia,
		isla: geo.isla,
		municipio: geo.municipio,
		faltantes,
	};
}

/** Detecta si un texto es un anuncio de abintestato antes de intentar leerlo. */
export function esAbintestato(texto) {
	return /HEREDER[OA]\s+ABINTESTATO/.test(
		stripAccents(String(texto ?? '')).toUpperCase(),
	);
}

/** Fecha de publicacion util cuando el anuncio no declara la del fallecimiento. */
export function fechaDeReferencia(datos, fechaAnuncio) {
	return datos.fechaFallecimiento || leerFecha(fechaAnuncio) || '';
}
