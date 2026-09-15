/**
 * Normalizacion de texto de boletines oficiales.
 *
 * Los edictos escriben el mismo nombre de muchas formas distintas
 * ("D. JOSE PEREZ GARCIA", "PEREZ GARCIA, JOSE", "Jose Perez Garcia"),
 * por lo que agrupar por cadena literal produce falsos negativos.
 * La clave de agrupacion es el conjunto ordenado de tokens del nombre.
 */

const TRATAMIENTOS = [
	'DON',
	'DONA',
	'D',
	'DA',
	'DNA',
	'SR',
	'SRA',
	'SRES',
	'VDA',
	'VIUDA',
];

const PARTICULAS = ['DE', 'DEL', 'LA', 'LAS', 'LOS', 'Y', 'E', 'DA', 'DO'];

const SUFIJOS_SOCIETARIOS =
	/\b(S\.?\s?L\.?U?|S\.?\s?A\.?U?|S\.?\s?C\.?\s?P|S\.?\s?COOP|C\.?\s?B|A\.?\s?I\.?\s?E|U\.?\s?T\.?\s?E|LTD|GMBH|INC)\b/;

/** Quita tildes y diacriticos, preservando la N de "N con virgulilla" como N. */
export function stripAccents(texto) {
	return texto
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/Ñ|ñ/g, 'N');
}

/** Mayusculas, sin tildes, sin puntuacion, espacios colapsados. */
export function normalizeText(texto) {
	if (typeof texto !== 'string') return '';
	return stripAccents(texto)
		.toUpperCase()
		.replace(/[^A-Z0-9\s]/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

/** true si la cadena parece una razon social y no una persona fisica. */
export function pareceSociedad(nombre) {
	return SUFIJOS_SOCIETARIOS.test(normalizeText(nombre).replace(/\s/g, ' '));
}

/**
 * Reduce un nombre a sus tokens significativos: sin tratamientos,
 * sin particulas y sin iniciales sueltas.
 */
export function nameTokens(nombre) {
	const normalizado = normalizeText(nombre);
	if (!normalizado) return [];

	// "APELLIDO1 APELLIDO2, NOMBRE" -> "NOMBRE APELLIDO1 APELLIDO2"
	const conComa = stripAccents(String(nombre)).toUpperCase().split(',');
	const base =
		conComa.length === 2 && conComa[1].trim()
			? normalizeText(`${conComa[1]} ${conComa[0]}`)
			: normalizado;

	return base
		.split(' ')
		.filter((t) => t.length > 1)
		.filter((t) => !TRATAMIENTOS.includes(t))
		.filter((t) => !PARTICULAS.includes(t));
}

/**
 * Clave de agrupacion de una persona. Independiente del orden en que
 * el edicto haya escrito nombre y apellidos.
 */
export function personKey(nombre) {
	const tokens = nameTokens(nombre);
	if (tokens.length < 2) return '';
	return [...tokens].sort().join('-');
}

/**
 * Fragmento de NIF/NIE visible en un edicto. La Administracion publica
 * el documento parcialmente enmascarado (art. 112 LGT y criterios AEPD),
 * p. ej. "***1234**" o "42.***.123-X". Devuelve los digitos hallados,
 * que sirven para desambiguar homonimos.
 */
export function nifFragment(texto) {
	if (typeof texto !== 'string') return '';
	const candidatos = stripAccents(texto)
		.toUpperCase()
		.match(/[0-9*X.\-]{6,}/g);
	if (!candidatos) return '';
	for (const c of candidatos) {
		const digitos = c.replace(/\D/g, '');
		if (digitos.length >= 4 && digitos.length <= 9) return digitos;
	}
	return '';
}
