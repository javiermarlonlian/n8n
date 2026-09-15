import assert from 'node:assert/strict';
import test from 'node:test';
import { extraerAnuncios } from '../src/parse-sumario.js';
import { procesarAnuncios } from '../src/pipeline.js';
import { detectarPersistentes } from '../src/persistence.js';
import { puntuar } from '../src/score.js';

/** Sumario minimo con un anuncio, en la forma que devuelve la API del BOE. */
function sumario(identificador, titulo, departamento = 'AYUNTAMIENTOS') {
	return {
		data: {
			sumario: {
				diario: {
					seccion: {
						codigo: '5',
						nombre: 'Anuncios',
						departamento: { nombre: departamento, item: { identificador, titulo } },
					},
				},
			},
		},
	};
}

const dias = [
	[
		'2021-03-10',
		sumario(
			'BOE-B-2021-11001',
			'Anuncio del Ayuntamiento de Guia de Isora de notificacion por comparecencia del Impuesto sobre Bienes Inmuebles a HEREDEROS DE D. JUAN ANTONIO RODRIGUEZ MELIAN con NIF ***1234**',
		),
	],
	[
		'2023-07-04',
		sumario(
			'BOE-B-2023-22002',
			'Anuncio del Consorcio de Tributos de Tenerife de providencia de apremio del IBI a HEREDEROS DE RODRIGUEZ MELIAN, JUAN ANTONIO, termino municipal de Guia de Isora',
		),
	],
	[
		'2025-11-18',
		sumario(
			'BOE-B-2025-33003',
			'Anuncio del Consorcio de Tributos de Tenerife de diligencia de embargo de bien inmueble por IBI a la HERENCIA YACENTE Y HEREDEROS DESCONOCIDOS DE D. JUAN ANTONIO RODRIGUEZ MELIAN, referencia catastral 38023A017001230000AB',
		),
	],
	// Ruido que debe filtrarse: fuera de Canarias, y sin rastro de herencia.
	[
		'2024-02-06',
		sumario(
			'BOE-B-2024-44004',
			'Anuncio del Ayuntamiento de Alcobendas de notificacion a herederos de Manuel Lopez Ruiz',
		),
	],
	[
		'2024-02-07',
		sumario(
			'BOE-B-2024-44005',
			'Anuncio del Ayuntamiento de Arona de formalizacion del contrato de suministro de material de oficina',
		),
	],
];

test('cadena completa: sumarios del BOE -> caso persistente puntuado', () => {
	const eventos = [];
	let descartados = 0;

	for (const [fecha, json] of dias) {
		const anuncios = extraerAnuncios(json, fecha);
		const r = procesarAnuncios(anuncios);
		eventos.push(...r.eventos);
		descartados += r.descartados;
	}

	// Se retienen los tres de Canarias con rastro de herencia; se van los dos de ruido.
	assert.equal(eventos.length, 3);
	assert.equal(descartados, 2);

	const casos = detectarPersistentes(eventos, {
		ahora: new Date('2026-09-15T00:00:00Z'),
	}).map((c) => ({ ...c, ...puntuar(c) }));

	assert.equal(casos.length, 1);
	const caso = casos[0];

	assert.equal(caso.causante, 'JUAN ANTONIO RODRIGUEZ MELIAN');
	assert.equal(caso.municipio, 'GUIA DE ISORA');
	assert.equal(caso.isla, 'TENERIFE');
	assert.equal(caso.provincia, 'SANTA CRUZ DE TENERIFE');
	assert.equal(caso.primeraAparicion, '2021-03-10');
	assert.equal(caso.ultimaAparicion, '2025-11-18');
	assert.equal(caso.ventanaMeses, 56);
	assert.equal(caso.aniosDistintos, 3);
	assert.deepEqual(caso.tipos, ['NOTIF_COMPARECENCIA', 'APREMIO', 'EMBARGO']);
	assert.deepEqual(caso.nifFragmentos, ['1234']);
	// Todos los actos son de tributos locales: no interrumpen el ISD.
	assert.equal(caso.revisarPrescripcionISD, true);
	assert.ok(caso.puntos > 60, `puntuacion inesperada: ${caso.puntos}`);

	// Conserva la trazabilidad hasta el anuncio original, exigible ante
	// un registrador o la AEPD.
	assert.deepEqual(
		caso.eventos.map((e) => e.id),
		['BOE-B-2021-11001', 'BOE-B-2023-22002', 'BOE-B-2025-33003'],
	);
});
