/**
 * Plazos calculados desde la fecha de fallecimiento.
 *
 * Es el criterio real del negocio: herencia no reclamada transcurridos N meses
 * desde la muerte. Hasta disponer de la fecha de fallecimiento -- que publican
 * los anuncios de abintestato -- solo podia medirse la ventana entre edictos,
 * que es un indicio, no el criterio.
 *
 * Todo lo que sigue es orientativo y esta pensado para priorizar trabajo. Los
 * plazos tributarios admiten prorroga, suspension e interrupcion, y cada caso
 * lo confirma el abogado y el asesor fiscal.
 */

import { MS_DIA, MS_MES, iso, sumarMeses } from './tiempo.js';

/** Plazo de presentacion del ISD: 6 meses desde el fallecimiento. */
const ISD_MESES_PRESENTACION = 6;
/** Prorroga potestativa de otros 6 meses. */
const ISD_MESES_PRORROGA = 6;
/** Prescripcion tributaria: 4 anos desde el fin del plazo (art. 66 LGT). */
const PRESCRIPCION_MESES = 48;

/** Usucapion de inmuebles: 10 anos con justo titulo y buena fe (art. 1957 CC). */
const USUCAPION_ORDINARIA_ANIOS = 10;
/** Usucapion extraordinaria, sin titulo ni buena fe (art. 1959 CC). */
const USUCAPION_EXTRAORDINARIA_ANIOS = 30;
/** La accion de peticion de herencia se entiende prescrita a los 30 anos. */
const PETICION_HERENCIA_ANIOS = 30;

/**
 * @typedef {object} Plazos
 * @property {string} fechaFallecimiento
 * @property {number} mesesDesdeFallecimiento
 * @property {number} aniosDesdeFallecimiento
 * @property {boolean} cumpleCriterio       Supera el umbral de meses pedido.
 * @property {object} isd
 * @property {object} plusvalia
 * @property {object} usucapion
 * @property {boolean} peticionHerenciaPosiblementePrescrita
 * @property {string[]} avisos
 */

/**
 * @param {string} fechaFallecimientoISO
 * @param {{ahora?: Date, mesesCriterio?: number, actosDeAdministracionDelIsd?: boolean}} [opciones]
 *        actosDeAdministracionDelIsd: si consta alguna actuacion notificada por
 *        la administracion competente del ISD, su prescripcion se ha
 *        interrumpido (art. 68 LGT) y no se afirma nada sobre ella.
 * @returns {Plazos|null} null si la fecha no es utilizable.
 */
export function calcularPlazos(fechaFallecimientoISO, opciones = {}) {
	if (!fechaFallecimientoISO) return null;
	const fallecimiento = new Date(`${fechaFallecimientoISO}T00:00:00Z`);
	if (Number.isNaN(fallecimiento.getTime())) return null;

	const ahora = opciones.ahora ?? new Date();
	const mesesCriterio = opciones.mesesCriterio ?? 24;
	const isdInterrumpido = opciones.actosDeAdministracionDelIsd === true;

	const transcurridoMs = ahora.getTime() - fallecimiento.getTime();
	if (transcurridoMs < 0) return null;

	const meses = transcurridoMs / MS_MES;
	const anios = meses / 12;

	const finPresentacionIsd = sumarMeses(fallecimiento, ISD_MESES_PRESENTACION);
	const finPresentacionProrroga = sumarMeses(
		fallecimiento,
		ISD_MESES_PRESENTACION + ISD_MESES_PRORROGA,
	);
	const prescripcionIsd = sumarMeses(
		finPresentacionIsd,
		PRESCRIPCION_MESES,
	);
	const prescripcionIsdConProrroga = sumarMeses(
		finPresentacionProrroga,
		PRESCRIPCION_MESES,
	);

	let estadoIsd;
	if (ahora < finPresentacionIsd) estadoIsd = 'en_plazo_de_presentacion';
	else if (ahora < prescripcionIsd) estadoIsd = 'vencido_no_prescrito';
	else if (ahora < prescripcionIsdConProrroga)
		estadoIsd = 'prescrito_salvo_prorroga';
	else estadoIsd = 'posiblemente_prescrito';

	if (isdInterrumpido) estadoIsd = 'prescripcion_interrumpida';

	const avisos = [];

	if (meses >= mesesCriterio) {
		avisos.push(
			`Han transcurrido ${Math.floor(meses)} meses desde el fallecimiento ` +
				`sin aceptacion acreditada (umbral: ${mesesCriterio}).`,
		);
	}

	if (estadoIsd === 'vencido_no_prescrito') {
		avisos.push(
			'El ISD esta vencido y no prescrito: el heredero arrastra cuota mas ' +
				'recargo e intereses. Es la causa habitual de que no acepte, y el ' +
				'pasivo debe entrar en la valoracion.',
		);
	}
	if (estadoIsd === 'posiblemente_prescrito' || estadoIsd === 'prescrito_salvo_prorroga') {
		avisos.push(
			'El ISD podria estar prescrito, lo que mejora mucho la economia del ' +
				'caso. Verificar que ninguna actuacion de la administracion ' +
				'competente interrumpio el plazo (art. 68 LGT); un apremio ' +
				'municipal de IBI no lo interrumpe.',
		);
	}
	if (estadoIsd === 'prescripcion_interrumpida') {
		avisos.push(
			'Consta actuacion de la administracion competente del ISD: la ' +
				'prescripcion se ha interrumpido y no cabe presumirla.',
		);
	}

	if (anios >= USUCAPION_EXTRAORDINARIA_ANIOS) {
		avisos.push(
			`Mas de ${USUCAPION_EXTRAORDINARIA_ANIOS} anos desde el fallecimiento: ` +
				'comprobar si un tercero posee el inmueble y pudo consumar ' +
				'usucapion extraordinaria (art. 1959 CC).',
		);
	} else if (anios >= USUCAPION_ORDINARIA_ANIOS) {
		avisos.push(
			`Mas de ${USUCAPION_ORDINARIA_ANIOS} anos: comprobar posesion de ` +
				'tercero con justo titulo y buena fe (art. 1957 CC).',
		);
	}

	if (anios >= PETICION_HERENCIA_ANIOS) {
		avisos.push(
			'La accion de peticion de herencia se entiende prescrita a los 30 ' +
				'anos: la posicion de los herederos puede estar muy debilitada, ' +
				'pero tambien la seguridad del titulo que se adquiera.',
		);
	}

	return {
		fechaFallecimiento: fechaFallecimientoISO,
		mesesDesdeFallecimiento: Math.floor(meses),
		aniosDesdeFallecimiento: Number(anios.toFixed(1)),
		cumpleCriterio: meses >= mesesCriterio,
		isd: {
			estado: estadoIsd,
			finPlazoPresentacion: iso(finPresentacionIsd),
			finPlazoConProrroga: iso(finPresentacionProrroga),
			prescripcionEstimada: iso(prescripcionIsd),
			prescripcionConProrroga: iso(prescripcionIsdConProrroga),
		},
		plusvalia: {
			// IIVTNM mortis causa: 6 meses prorrogables hasta un ano.
			finPlazoPresentacion: iso(finPresentacionIsd),
			finPlazoConProrroga: iso(sumarMeses(fallecimiento, 12)),
			prescripcionEstimada: iso(prescripcionIsd),
		},
		usucapion: {
			ordinariaDesde: iso(sumarMeses(fallecimiento, USUCAPION_ORDINARIA_ANIOS * 12)),
			extraordinariaDesde: iso(
				sumarMeses(fallecimiento, USUCAPION_EXTRAORDINARIA_ANIOS * 12),
			),
		},
		peticionHerenciaPosiblementePrescrita: anios >= PETICION_HERENCIA_ANIOS,
		avisos,
	};
}

/**
 * Plazo del requerimiento del art. 1005 CC: 30 dias naturales desde la
 * notificacion notarial, con el silencio valiendo aceptacion pura y simple.
 */
export function plazoInterpellatio(fechaNotificacionISO) {
	if (!fechaNotificacionISO) return null;
	const inicio = new Date(`${fechaNotificacionISO}T00:00:00Z`);
	if (Number.isNaN(inicio.getTime())) return null;
	return {
		notificado: fechaNotificacionISO,
		vence: iso(new Date(inicio.getTime() + 30 * MS_DIA)),
		efectoDelSilencio: 'aceptacion pura y simple (art. 1005 CC)',
	};
}

/** Retracto de coherederos: un mes desde que conocen la venta (art. 1067 CC). */
export function plazoRetracto(fechaNotificacionISO) {
	if (!fechaNotificacionISO) return null;
	const inicio = new Date(`${fechaNotificacionISO}T00:00:00Z`);
	if (Number.isNaN(inicio.getTime())) return null;
	return { notificado: fechaNotificacionISO, vence: iso(sumarMeses(inicio, 1)) };
}
