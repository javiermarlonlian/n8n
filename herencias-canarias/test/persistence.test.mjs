import assert from 'node:assert/strict';
import test from 'node:test';
import { detectarPersistentes } from '../src/persistence.js';
import { puntuar } from '../src/score.js';

const AHORA = new Date('2026-09-15T00:00:00Z');

const ev = (id, fecha, causante, tipo, titulo = 'IBI', extra = {}) => ({
	id,
	fecha,
	causante,
	tipo,
	titulo,
	...extra,
});

test('detecta una no aceptacion sostenida mas de 24 meses', () => {
	const casos = detectarPersistentes(
		[
			ev('1', '2021-03-10', 'JUAN ANTONIO RODRIGUEZ MELIAN', 'NOTIF_COMPARECENCIA'),
			ev('2', '2023-07-02', 'RODRIGUEZ MELIAN, JUAN ANTONIO', 'APREMIO'),
			ev('3', '2025-11-18', 'JUAN ANTONIO RODRIGUEZ MELIAN', 'EMBARGO'),
		],
		{ ahora: AHORA },
	);
	assert.equal(casos.length, 1);
	assert.equal(casos[0].ventanaMeses, 56);
	assert.equal(casos[0].aniosDistintos, 3);
	assert.equal(casos[0].numEventos, 3);
	// Muestra la forma natural del nombre, no la registral con coma.
	assert.equal(casos[0].causante, 'JUAN ANTONIO RODRIGUEZ MELIAN');
});

test('descarta el caso ya adjudicado al Estado', () => {
	const eventos = [
		ev('1', '2022-01-05', 'MARIA PEREZ HERNANDEZ', 'ABINTESTATO_INCOACION'),
		ev('2', '2025-02-05', 'MARIA PEREZ HERNANDEZ', 'ABINTESTATO_RESOLUCION'),
	];
	assert.equal(detectarPersistentes(eventos, { ahora: AHORA }).length, 0);
	// Salvo que se pida explicitamente conservarlos.
	assert.equal(
		detectarPersistentes(eventos, { ahora: AHORA, exigirCierre: false }).length,
		1,
	);
});

test('una campana de notificacion del mismo mes no es persistencia', () => {
	const casos = detectarPersistentes(
		[
			ev('1', '2024-05-01', 'PEDRO GOMEZ SANTANA', 'NOTIF_COMPARECENCIA'),
			ev('2', '2024-05-20', 'PEDRO GOMEZ SANTANA', 'NOTIF_COMPARECENCIA'),
		],
		{ ahora: AHORA },
	);
	assert.equal(casos.length, 0);
});

test('respeta el umbral de meses configurado', () => {
	const eventos = [
		ev('1', '2024-01-10', 'ANA SUAREZ DIAZ', 'NOTIF_COMPARECENCIA'),
		ev('2', '2025-03-10', 'ANA SUAREZ DIAZ', 'APREMIO'),
	];
	assert.equal(detectarPersistentes(eventos, { ahora: AHORA }).length, 0);
	assert.equal(
		detectarPersistentes(eventos, { ahora: AHORA, mesesMinimos: 12 }).length,
		1,
	);
});

test('deduplica el mismo anuncio repetido', () => {
	const casos = detectarPersistentes(
		[
			ev('BOE-B-1', '2021-01-01', 'LUIS MARTIN CABRERA', 'APREMIO'),
			ev('BOE-B-1', '2021-01-01', 'LUIS MARTIN CABRERA', 'APREMIO'),
			ev('BOE-B-2', '2024-01-01', 'LUIS MARTIN CABRERA', 'APREMIO'),
		],
		{ ahora: AHORA },
	);
	assert.equal(casos[0].numEventos, 2);
});

test('marca revision del ISD solo si los actos son de tributos locales', () => {
	const soloLocales = detectarPersistentes(
		[
			ev('1', '2019-01-10', 'ROSA NAVARRO LEON', 'APREMIO', 'Apremio IBI'),
			ev('2', '2024-01-10', 'ROSA NAVARRO LEON', 'EMBARGO', 'Embargo por IBI'),
		],
		{ ahora: AHORA },
	);
	assert.equal(soloLocales[0].revisarPrescripcionISD, true);

	const conEstado = detectarPersistentes(
		[
			ev('1', '2019-01-10', 'ROSA NAVARRO LEON', 'APREMIO', 'Apremio IBI'),
			ev('2', '2024-01-10', 'ROSA NAVARRO LEON', 'APREMIO', 'Liquidacion del Impuesto sobre Sucesiones'),
		],
		{ ahora: AHORA },
	);
	assert.equal(conEstado[0].revisarPrescripcionISD, false);
});

test('ignora registros sin nombre util o sin fecha valida', () => {
	const casos = detectarPersistentes(
		[
			ev('1', '2020-01-01', 'X', 'APREMIO'),
			ev('2', 'no-es-fecha', 'PABLO RUIZ GIL', 'APREMIO'),
			ev('3', '2020-01-01', '', 'APREMIO'),
		],
		{ ahora: AHORA },
	);
	assert.equal(casos.length, 0);
});

test('la homonimia penaliza y el expediente del Estado premia', () => {
	const base = {
		pesoMax: 0.8,
		ventanaMeses: 48,
		aniosDistintos: 3,
		tipos: ['NOTIF_COMPARECENCIA'],
		municipio: 'ARONA',
		nifFragmentos: ['1234'],
		revisarPrescripcionISD: false,
	};
	const limpio = puntuar(base).puntos;
	const homonimo = puntuar({ ...base, nifFragmentos: ['1234', '5678'] }).puntos;
	const abintestato = puntuar({
		...base,
		tipos: ['ABINTESTATO_INCOACION'],
		pesoMax: 1,
	}).puntos;

	assert.ok(homonimo < limpio, 'la homonimia debe restar');
	assert.ok(abintestato > limpio, 'el expediente del Estado debe sumar');
	assert.ok(limpio >= 0 && limpio <= 100);
});
