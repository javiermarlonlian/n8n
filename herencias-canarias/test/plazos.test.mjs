import assert from 'node:assert/strict';
import test from 'node:test';
import {
	calcularPlazos,
	plazoInterpellatio,
	plazoRetracto,
} from '../src/plazos.js';

const AHORA = new Date('2026-09-15T00:00:00Z');

test('aplica el criterio de meses desde el fallecimiento', () => {
	assert.equal(calcularPlazos('2025-06-01', { ahora: AHORA }).cumpleCriterio, false);
	assert.equal(calcularPlazos('2024-01-15', { ahora: AHORA }).cumpleCriterio, true);
	// Umbral configurable.
	assert.equal(
		calcularPlazos('2025-06-01', { ahora: AHORA, mesesCriterio: 12 }).cumpleCriterio,
		true,
	);
});

test('situa el ISD en su fase correcta', () => {
	// Plazo de presentacion: 6 meses desde el fallecimiento.
	assert.equal(
		calcularPlazos('2026-06-01', { ahora: AHORA }).isd.estado,
		'en_plazo_de_presentacion',
	);
	// Vencido pero dentro de los 4 anos de prescripcion.
	assert.equal(
		calcularPlazos('2024-01-15', { ahora: AHORA }).isd.estado,
		'vencido_no_prescrito',
	);
	// Pasados 6 meses + 4 anos.
	assert.equal(
		calcularPlazos('2021-03-03', { ahora: AHORA }).isd.estado,
		'posiblemente_prescrito',
	);
});

test('una actuacion de la administracion del ISD impide presumir prescripcion', () => {
	const p = calcularPlazos('2019-06-05', {
		ahora: AHORA,
		actosDeAdministracionDelIsd: true,
	});
	assert.equal(p.isd.estado, 'prescripcion_interrumpida');
	assert.ok(p.avisos.some((a) => /interrumpid/i.test(a)));
});

test('calcula las fechas de los plazos del ISD', () => {
	const p = calcularPlazos('2021-03-03', { ahora: AHORA });
	assert.equal(p.isd.finPlazoPresentacion, '2021-09-03');
	assert.equal(p.isd.finPlazoConProrroga, '2022-03-03');
	assert.equal(p.isd.prescripcionEstimada, '2025-09-03');
	assert.equal(p.isd.prescripcionConProrroga, '2026-03-03');
});

test('avisa de los plazos de usucapion de un tercero', () => {
	const diez = calcularPlazos('2014-01-01', { ahora: AHORA });
	assert.ok(diez.avisos.some((a) => /1957/.test(a)));
	const treinta = calcularPlazos('1990-04-10', { ahora: AHORA });
	assert.ok(treinta.avisos.some((a) => /1959/.test(a)));
	assert.equal(treinta.peticionHerenciaPosiblementePrescrita, true);
});

test('rechaza fechas ausentes, invalidas o futuras', () => {
	assert.equal(calcularPlazos(''), null);
	assert.equal(calcularPlazos('no-es-fecha'), null);
	assert.equal(calcularPlazos('2027-01-01', { ahora: AHORA }), null);
});

test('plazo del requerimiento del art. 1005 CC: 30 dias naturales', () => {
	const p = plazoInterpellatio('2026-09-15');
	assert.equal(p.vence, '2026-10-15');
	assert.match(p.efectoDelSilencio, /aceptacion pura y simple/);
	assert.equal(plazoInterpellatio(''), null);
});

test('plazo del retracto de coherederos: un mes', () => {
	assert.equal(plazoRetracto('2026-09-15').vence, '2026-10-15');
});
