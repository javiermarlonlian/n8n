/**
 * Extraccion del texto de un anuncio publicado en HTML.
 *
 * El cuerpo de los anuncios del BOE -- donde estan la fecha de fallecimiento
 * y el domicilio -- solo se obtiene abriendo el documento. La version HTML
 * evita depender de un extractor de PDF.
 */

const BLOQUES_A_ELIMINAR =
	/<(script|style|head|nav|header|footer|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi;

const ENTIDADES = {
	'&nbsp;': ' ',
	'&amp;': '&',
	'&lt;': '<',
	'&gt;': '>',
	'&quot;': '"',
	'&#39;': "'",
	'&apos;': "'",
	'&ordm;': 'º',
	'&ordf;': 'ª',
	'&deg;': '°',
	'&euro;': '\u20ac',
	'&laquo;': '\u00ab',
	'&raquo;': '\u00bb',
	'&mdash;': '\u2014',
	'&ndash;': '\u2013',
	'&hellip;': '\u2026',
};

/**
 * Diacriticos de las entidades con nombre (&oacute;, &Ntilde;, &ccedil;).
 * Enumerarlas una por una se olvida siempre de alguna -- y una sola
 * "&Uacute;ltimo" sin decodificar basta para que no se reconozca
 * "ultimo domicilio" y se pierda la direccion del causante. Se reconstruyen
 * componiendo la letra con su diacritico y normalizando a NFC.
 */
const DIACRITICOS = {
	acute: '\u0301',
	grave: '\u0300',
	circ: '\u0302',
	uml: '\u0308',
	tilde: '\u0303',
	ring: '\u030a',
	cedil: '\u0327',
};

const RE_ENTIDAD_ACENTUADA = new RegExp(
	`&([a-zA-Z])(${Object.keys(DIACRITICOS).join('|')});`,
	'g',
);

/**
 * @param {string} html
 * @returns {string} Texto plano con los espacios colapsados.
 */
export function htmlATexto(html) {
	if (typeof html !== 'string') return '';
	let texto = html.replace(BLOQUES_A_ELIMINAR, ' ');

	// Los saltos de bloque se convierten en espacio para no pegar palabras.
	texto = texto.replace(/<\/(p|div|br|li|tr|h[1-6])\s*\/?>/gi, ' ');
	texto = texto.replace(/<[^>]+>/g, ' ');

	for (const [entidad, caracter] of Object.entries(ENTIDADES)) {
		texto = texto.replaceAll(entidad, caracter);
	}

	texto = texto.replace(RE_ENTIDAD_ACENTUADA, (_, letra, diacritico) =>
		`${letra}${DIACRITICOS[diacritico]}`.normalize('NFC'),
	);
	// Entidades numericas restantes.
	texto = texto.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
	texto = texto.replace(/&#x([0-9a-f]+);/gi, (_, n) =>
		String.fromCodePoint(Number.parseInt(n, 16)),
	);

	return texto.replace(/\s+/g, ' ').trim();
}
