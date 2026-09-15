/**
 * Lectura de fechas escritas en castellano administrativo.
 *
 * Los anuncios no usan un formato unico: "el dia 3 de marzo de 2021",
 * "el 03/03/2021", "el 3-3-21". Esta pieza existe porque la fecha de
 * fallecimiento es el ancla de todo el calculo de plazos y no puede
 * depender de que el boletin la escriba de una forma concreta.
 */

import { stripAccents } from './normalize.js';

const MESES = {
	ENERO: 1,
	FEBRERO: 2,
	MARZO: 3,
	ABRIL: 4,
	MAYO: 5,
	JUNIO: 6,
	JULIO: 7,
	AGOSTO: 8,
	SEPTIEMBRE: 9,
	SETIEMBRE: 9,
	OCTUBRE: 10,
	NOVIEMBRE: 11,
	DICIEMBRE: 12,
};

const RE_LITERAL = new RegExp(
	`\\b(\\d{1,2})\\s+DE\\s+(${Object.keys(MESES).join('|')})\\s+DE\\s+(\\d{4})\\b`,
);
const RE_NUMERICA = /\b(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})\b/;
const RE_ISO = /\b(\d{4})-(\d{2})-(\d{2})\b/;

/** Descarta fechas imposibles y las que quedan fuera de un rango plausible. */
function valida(anio, mes, dia) {
	if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;
	if (anio < 1900 || anio > 2100) return null;
	const d = new Date(Date.UTC(anio, mes - 1, dia));
	if (d.getUTCMonth() !== mes - 1 || d.getUTCDate() !== dia) return null;
	return d.toISOString().slice(0, 10);
}

/**
 * Primera fecha reconocible del texto, en ISO 8601.
 *
 * @param {string} texto
 * @returns {string} 'YYYY-MM-DD' o '' si no hay ninguna.
 */
export function leerFecha(texto) {
	if (typeof texto !== 'string') return '';
	const plano = stripAccents(texto).toUpperCase();

	const iso = plano.match(RE_ISO);
	if (iso) {
		const f = valida(Number(iso[1]), Number(iso[2]), Number(iso[3]));
		if (f) return f;
	}

	const literal = plano.match(RE_LITERAL);
	if (literal) {
		const f = valida(Number(literal[3]), MESES[literal[2]], Number(literal[1]));
		if (f) return f;
	}

	const num = plano.match(RE_NUMERICA);
	if (num) {
		let anio = Number(num[3]);
		// Ano de dos digitos: los boletines antiguos lo usan. 50 como corte
		// mantiene 1950-2049, rango donde caben todos los fallecimientos utiles.
		if (anio < 100) anio += anio < 50 ? 2000 : 1900;
		const f = valida(anio, Number(num[2]), Number(num[1]));
		if (f) return f;
	}

	return '';
}

/**
 * Fecha que sigue a una expresion concreta, util para desambiguar cuando el
 * anuncio contiene varias ("fallecido el X", "acuerdo de fecha Y").
 *
 * @param {string} texto
 * @param {RegExp} anclaje Expresion que precede a la fecha buscada.
 * @param {number} [alcance] Caracteres a inspeccionar tras el anclaje.
 */
export function leerFechaTras(texto, anclaje, alcance = 60) {
	if (typeof texto !== 'string') return '';
	const plano = stripAccents(texto).toUpperCase();
	const m = plano.match(anclaje);
	if (!m || m.index === undefined) return '';
	return leerFecha(plano.slice(m.index + m[0].length, m.index + m[0].length + alcance));
}
