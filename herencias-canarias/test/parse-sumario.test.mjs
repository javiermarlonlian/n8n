import assert from 'node:assert/strict';
import test from 'node:test';
import {
	aFechaBoe,
	aFechaIso,
	extraerAnuncios,
	rangoFechas,
} from '../src/parse-sumario.js';
import { sumarioConArrays, sumarioConObjetos } from './fixtures.js';

test('extrae anuncios cuando los niveles llegan como arrays', () => {
	const anuncios = extraerAnuncios(sumarioConArrays, '2025-09-15');
	assert.equal(anuncios.length, 1);
	assert.equal(anuncios[0].id, 'BOE-B-2025-1');
	assert.equal(anuncios[0].seccion, '5');
	assert.equal(anuncios[0].departamento, 'MINISTERIO DE HACIENDA');
	assert.equal(anuncios[0].fecha, '2025-09-15');
	assert.match(anuncios[0].titulo, /abintestato/);
});

test('extrae anuncios cuando los niveles llegan como objeto suelto', () => {
	const anuncios = extraerAnuncios(sumarioConObjetos, '2025-09-15');
	assert.equal(anuncios.length, 1);
	assert.equal(anuncios[0].id, 'BOE-B-2025-2');
	assert.equal(anuncios[0].departamento, 'AYUNTAMIENTOS');
});

test('no duplica un mismo identificador', () => {
	const duplicado = {
		a: { identificador: 'BOE-B-1', titulo: 'x' },
		b: { identificador: 'BOE-B-1', titulo: 'x' },
	};
	assert.equal(extraerAnuncios(duplicado, '2025-01-01').length, 1);
});

test('tolera respuestas vacias o malformadas sin lanzar', () => {
	assert.deepEqual(extraerAnuncios({}, '2025-01-01'), []);
	assert.deepEqual(extraerAnuncios(null, '2025-01-01'), []);
	assert.deepEqual(extraerAnuncios({ data: { sumario: {} } }, '2025-01-01'), []);
});

test('conversion de formatos de fecha', () => {
	assert.equal(aFechaBoe('2026-09-15'), '20260915');
	assert.equal(aFechaIso('20260915'), '2026-09-15');
});

test('el rango de fechas excluye domingos por defecto', () => {
	const septiembre = rangoFechas('2026-09-01', '2026-09-30');
	assert.ok(!septiembre.some((f) => new Date(`${f}T00:00:00Z`).getUTCDay() === 0));
	assert.equal(rangoFechas('2026-09-01', '2026-09-30', { incluirDomingos: true }).length, 30);
});
