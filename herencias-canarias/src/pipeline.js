/**
 * Union de las piezas: de anuncio en bruto a evento indexable.
 *
 * Se usa igual desde el backfill historico y desde el nodo Code de n8n,
 * para que el corpus historico y el flujo diario apliquen exactamente los
 * mismos criterios.
 */

import { clasificar } from './classify.js';
import { localizar } from './geo-canarias.js';
import { extraerCausantes, tieneRastroHerencia } from './patterns.js';

/**
 * @param {object[]} anuncios Salida de extraerAnuncios().
 * @param {{soloCanarias?: boolean}} [opciones]
 * @returns {{eventos: object[], sinCausante: object[], descartados: number}}
 *   eventos: anuncios con causante identificado, listos para indexar.
 *   sinCausante: tienen rastro de herencia pero el nombre no esta en el
 *     titulo (tipico del abintestato, que lo lleva en el cuerpo del PDF).
 *     Requieren lectura del documento; no se descartan.
 */
export function procesarAnuncios(anuncios, opciones = {}) {
	const soloCanarias = opciones.soloCanarias !== false;
	const eventos = [];
	const sinCausante = [];
	let descartados = 0;

	for (const anuncio of anuncios) {
		const texto = `${anuncio.titulo ?? ''} ${anuncio.epigrafe ?? ''} ${anuncio.departamento ?? ''}`;

		if (!tieneRastroHerencia(texto)) {
			descartados++;
			continue;
		}

		const geo = localizar(texto);
		if (soloCanarias && !geo.enCanarias) {
			descartados++;
			continue;
		}

		const { tipo, peso, cierre, via } = clasificar(texto);
		const causantes = extraerCausantes(texto);

		const comun = {
			id: anuncio.id,
			fecha: anuncio.fecha,
			titulo: anuncio.titulo,
			fuente: anuncio.fuente ?? 'BOE',
			departamento: anuncio.departamento ?? '',
			url: anuncio.url ?? '',
			urlPdf: anuncio.urlPdf ?? '',
			tipo,
			peso,
			cierre,
			via,
			provincia: geo.provincia,
			isla: geo.isla,
			municipio: geo.municipio,
			evidenciaGeo: geo.evidencia,
		};

		if (causantes.length === 0) {
			sinCausante.push(comun);
			continue;
		}

		for (const c of causantes) {
			eventos.push({ ...comun, causante: c.nombre, marcador: c.marcador });
		}
	}

	return { eventos, sinCausante, descartados };
}
