/**
 * Constantes y utilidades de tiempo compartidas.
 *
 * Existen aparte porque tanto el detector de persistencia como el calculador
 * de plazos miden meses, y duplicar la definicion en ambos invita a que se
 * desincronicen.
 */

export const MS_DIA = 24 * 60 * 60 * 1000;

/** Mes promedio gregoriano. Suficiente para medir ventanas de meses. */
export const MS_MES = 30.436875 * MS_DIA;

/** Fecha en ISO 8601, solo la parte de fecha. */
export function iso(fecha) {
	return fecha.toISOString().slice(0, 10);
}

/** Meses transcurridos entre dos fechas, con decimales. */
export function mesesEntre(desde, hasta) {
	return (hasta.getTime() - desde.getTime()) / MS_MES;
}

/**
 * Suma meses de calendario. A diferencia de sumar milisegundos, respeta la
 * longitud real de cada mes, que es lo que exigen los plazos legales
 * ("seis meses desde el fallecimiento").
 */
export function sumarMeses(fecha, meses) {
	const d = new Date(fecha.getTime());
	d.setUTCMonth(d.getUTCMonth() + meses);
	return d;
}
