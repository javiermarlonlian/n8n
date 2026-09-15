import assert from 'node:assert/strict';
import test from 'node:test';
import { leerFecha, leerFechaTras } from '../src/fechas-es.js';

test('lee los formatos que usan los boletines', () => {
	assert.equal(leerFecha('el día 3 de marzo de 2021'), '2021-03-03');
	assert.equal(leerFecha('el 03/03/2021'), '2021-03-03');
	assert.equal(leerFecha('el 3-3-2021'), '2021-03-03');
	assert.equal(leerFecha('fecha 2021-03-03'), '2021-03-03');
	assert.equal(leerFecha('el 1 de setiembre de 2019'), '2019-09-01');
});

test('resuelve el ano de dos digitos', () => {
	assert.equal(leerFecha('el 3-3-21'), '2021-03-03');
	assert.equal(leerFecha('el 3-3-95'), '1995-03-03');
});

test('rechaza fechas imposibles y texto sin fecha', () => {
	assert.equal(leerFecha('el 31 de febrero de 2021'), '');
	assert.equal(leerFecha('el 45/13/2021'), '');
	assert.equal(leerFecha('sin fecha alguna'), '');
	assert.equal(leerFecha(null), '');
});

test('la lectura anclada distingue entre varias fechas del anuncio', () => {
	const texto =
		'Por acuerdo de fecha 12 de enero de 2024, fallecido el día 3 de marzo de 2021 en Arona';
	assert.equal(leerFecha(texto), '2024-01-12', 'sin ancla toma la primera');
	assert.equal(
		leerFechaTras(texto, /FALLECID[OA](?:\/A)?\s+EL(?:\s+DIA)?/),
		'2021-03-03',
	);
});

test('la lectura anclada no inventa fecha si el ancla no aparece', () => {
	assert.equal(leerFechaTras('texto cualquiera', /FALLECIDO\s+EL/), '');
});
