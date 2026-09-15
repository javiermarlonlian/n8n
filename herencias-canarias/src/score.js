/**
 * Priorizacion de casos. La puntuacion ordena el trabajo del despacho;
 * no sustituye la due diligence, que exige nota simple e inspeccion.
 */

/**
 * @param {object} caso Salida de detectarPersistentes().
 * @returns {{puntos: number, motivos: string[]}}
 */
export function puntuar(caso) {
	const motivos = [];
	let puntos = 0;

	// Certeza del acto administrativo de mayor peso.
	puntos += caso.pesoMax * 30;
	motivos.push(`certeza del acto: +${(caso.pesoMax * 30).toFixed(0)}`);

	// Ventana acreditada de no aceptacion, saturada a 96 meses.
	const ventana = Math.min(caso.ventanaMeses, 96) / 96;
	puntos += ventana * 25;
	motivos.push(`ventana de ${caso.ventanaMeses} meses: +${(ventana * 25).toFixed(0)}`);

	// Anos distintos: separa persistencia real de campana puntual.
	const anios = Math.min(caso.aniosDistintos, 5) / 5;
	puntos += anios * 20;
	motivos.push(`${caso.aniosDistintos} anos distintos: +${(anios * 20).toFixed(0)}`);

	// Expediente del Estado: certeza maxima de que nadie comparecio.
	if (caso.tipos.includes('ABINTESTATO_INCOACION')) {
		puntos += 15;
		motivos.push('expediente de abintestato del Estado: +15');
	}

	// Un inmueble ya identificado ahorra la fase mas costosa.
	if (caso.tipos.some((t) => t === 'SUBASTA' || t === 'EMBARGO')) {
		puntos += 10;
		motivos.push('inmueble ya identificado y trabado: +10');
	}

	// Municipio concreto frente a mera provincia.
	if (caso.municipio) {
		puntos += 5;
		motivos.push(`municipio identificado (${caso.municipio}): +5`);
	}

	// NIF parcial: permite desambiguar homonimos ante el registro.
	if (caso.nifFragmentos.length === 1) {
		puntos += 5;
		motivos.push('fragmento de NIF unico: +5');
	}

	if (caso.revisarPrescripcionISD) {
		motivos.push('revisar posible prescripcion del ISD (no puntua)');
	}

	// Homonimia: varios NIF bajo la misma clave de nombre.
	if (caso.nifFragmentos.length > 1) {
		puntos -= 10;
		motivos.push('posible homonimia, varios NIF: -10');
	}

	return { puntos: Math.round(Math.max(0, Math.min(100, puntos))), motivos };
}
