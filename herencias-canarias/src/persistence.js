/**
 * Detector de persistencia: identifica causantes cuya herencia consta sin
 * aceptar a lo largo de una ventana temporal minima.
 *
 * Fundamento del metodo. No existe registro consultable de herencias no
 * aceptadas, pero si existe prueba publica de lo contrario: cada vez que la
 * Administracion se dirige por edicto a los "herederos de" o a la "herencia
 * yacente de" una persona, esta acreditando que en esa fecha nadie habia
 * comparecido. Dos apariciones separadas 24 meses o mas, sin evento de cierre
 * entre ellas, son prueba documentada de una no aceptacion sostenida.
 *
 * Por eso la senal fuerte es la VENTANA entre la primera y la ultima
 * aparicion, no la antiguedad de un solo edicto: diez edictos del mismo mes
 * son una sola campana de notificacion, no persistencia.
 */

import { personKey, nifFragment } from './normalize.js';
import { TIPOS } from './classify.js';

const MS_MES = 30.436875 * 24 * 60 * 60 * 1000;

/**
 * Plazo tras el cual el ISD puede estar prescrito: 6 meses de plazo de
 * autoliquidacion (art. 67 LGT y normativa del ISD) mas 4 anos de
 * prescripcion (art. 66 LGT). Se cuenta desde el fallecimiento; aqui se
 * aproxima desde la primera aparicion, que es necesariamente posterior,
 * por lo que la estimacion es conservadora.
 */
const MESES_PRESCRIPCION_ISD = 54;

/**
 * Tributos cuya gestion NO corresponde a la administracion competente del
 * ISD. Una actuacion sobre ellos no interrumpe la prescripcion del ISD
 * (art. 68 LGT: la interrupcion opera por tributo y administracion).
 */
const TRIBUTOS_NO_ISD = /\bIBI\b|BIENES\s+INMUEBLES|PLUSVALIA|IIVTNM|IVTM|BASURA|RESIDUOS|AGUA|IAE/i;

/**
 * Nombre canonico del causante para mostrar: se prefiere la forma natural
 * "NOMBRE APELLIDOS" sobre la registral "APELLIDOS, NOMBRE" y, entre las
 * de igual forma, la mas completa.
 */
function elegirNombre(nombres) {
	const sinComa = nombres.filter((n) => !n.includes(','));
	const candidatos = sinComa.length > 0 ? sinComa : nombres;
	return [...candidatos].sort((a, b) => b.length - a.length)[0];
}

/**
 * Dato geografico del caso. No todos los edictos nombran el municipio
 * -- alguno solo deja deducir la provincia por la referencia catastral --,
 * asi que el caso se queda con el valor mas especifico visto en cualquiera
 * de sus eventos, y con el mas frecuente si hay discrepancia.
 */
function agregarGeo(eventos) {
	const masFrecuente = (campo) => {
		const cuenta = new Map();
		for (const ev of eventos) {
			const valor = ev[campo];
			if (valor) cuenta.set(valor, (cuenta.get(valor) ?? 0) + 1);
		}
		let mejor = '';
		let max = 0;
		for (const [valor, n] of cuenta) {
			if (n > max) {
				mejor = valor;
				max = n;
			}
		}
		return mejor;
	};
	return {
		provincia: masFrecuente('provincia'),
		isla: masFrecuente('isla'),
		municipio: masFrecuente('municipio'),
	};
}

function mesesEntre(desde, hasta) {
	return (hasta.getTime() - desde.getTime()) / MS_MES;
}

/**
 * @typedef {object} Evento
 * @property {string} id            Identificador del anuncio (BOE-B-..., o hash).
 * @property {string} fecha         ISO 8601.
 * @property {string} causante      Nombre extraido.
 * @property {string} titulo        Texto del anuncio.
 * @property {string} tipo          Clave de TIPOS.
 * @property {string} [provincia]
 * @property {string} [isla]
 * @property {string} [municipio]
 * @property {string} [fuente]
 * @property {string} [url]
 */

/**
 * Agrupa eventos por causante y evalua la persistencia de cada grupo.
 *
 * @param {Evento[]} eventos
 * @param {{mesesMinimos?: number, ahora?: Date, exigirCierre?: boolean}} [opciones]
 *        mesesMinimos: ventana minima acreditada. Por defecto 24.
 *        exigirCierre: si false, no descarta casos con evento de cierre.
 * @returns {object[]} Casos ordenados por ventana descendente.
 */
export function detectarPersistentes(eventos, opciones = {}) {
	const mesesMinimos = opciones.mesesMinimos ?? 24;
	const ahora = opciones.ahora ?? new Date();
	const exigirCierre = opciones.exigirCierre !== false;

	/** @type {Map<string, {clave: string, nombres: Set<string>, nifs: Set<string>, eventos: Evento[], vistos: Set<string>}>} */
	const grupos = new Map();

	for (const ev of eventos) {
		const clave = personKey(ev.causante ?? '');
		if (!clave) continue;
		const fecha = new Date(ev.fecha);
		if (Number.isNaN(fecha.getTime())) continue;

		if (!grupos.has(clave)) {
			grupos.set(clave, {
				clave,
				nombres: new Set(),
				nifs: new Set(),
				eventos: [],
				vistos: new Set(),
			});
		}
		const g = grupos.get(clave);

		// Dedupe por identificador de anuncio.
		const huella = ev.id || `${ev.fecha}|${ev.titulo}`;
		if (g.vistos.has(huella)) continue;
		g.vistos.add(huella);

		g.nombres.add(ev.causante);
		const nif = nifFragment(ev.titulo ?? '');
		if (nif) g.nifs.add(nif);
		g.eventos.push({ ...ev, _fecha: fecha });
	}

	const casos = [];

	for (const g of grupos.values()) {
		g.eventos.sort((a, b) => a._fecha - b._fecha);
		const primera = g.eventos[0]._fecha;
		const ultima = g.eventos[g.eventos.length - 1]._fecha;

		const eventosCierre = g.eventos.filter((e) => TIPOS[e.tipo]?.cierre);
		if (exigirCierre && eventosCierre.length > 0) continue;

		const ventanaMeses = mesesEntre(primera, ultima);
		const mesesDesdePrimera = mesesEntre(primera, ahora);
		if (ventanaMeses < mesesMinimos) continue;

		const anios = new Set(g.eventos.map((e) => e._fecha.getUTCFullYear()));
		const tipos = [...new Set(g.eventos.map((e) => e.tipo))];
		const pesoMax = Math.max(...g.eventos.map((e) => TIPOS[e.tipo]?.peso ?? 0.3));

		// Solo actos de administraciones ajenas al ISD dejan corriendo su
		// prescripcion; si hay actos del Estado o de la CCAA, no se afirma nada.
		const soloTributosLocales = g.eventos.every((e) =>
			TRIBUTOS_NO_ISD.test(e.titulo ?? ''),
		);

		const ultimoEvento = g.eventos[g.eventos.length - 1];
		const geo = agregarGeo(g.eventos);

		casos.push({
			clave: g.clave,
			causante: elegirNombre([...g.nombres]),
			nombresVistos: [...g.nombres],
			nifFragmentos: [...g.nifs],
			primeraAparicion: primera.toISOString().slice(0, 10),
			ultimaAparicion: ultima.toISOString().slice(0, 10),
			ventanaMeses: Math.round(ventanaMeses),
			mesesDesdePrimera: Math.round(mesesDesdePrimera),
			numEventos: g.eventos.length,
			aniosDistintos: anios.size,
			tipos,
			pesoMax,
			provincia: geo.provincia,
			isla: geo.isla,
			municipio: geo.municipio,
			viaSugerida: TIPOS[ultimoEvento.tipo]?.via ?? '',
			revisarPrescripcionISD:
				mesesDesdePrimera >= MESES_PRESCRIPCION_ISD && soloTributosLocales,
			eventos: g.eventos.map(({ _fecha, ...resto }) => resto),
		});
	}

	return casos.sort((a, b) => b.ventanaMeses - a.ventanaMeses);
}

export { MESES_PRESCRIPCION_ISD };
