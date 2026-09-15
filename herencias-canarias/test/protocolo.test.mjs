import assert from 'node:assert/strict';
import test from 'node:test';
import { ESTADOS, FASES, FASES_SUBASTA, siguientePaso } from '../src/protocolo.js';

test('los estados del protocolo cubren todas las fases', () => {
	for (const fase of FASES) {
		assert.ok(ESTADOS.includes(fase.estado), `falta ${fase.estado}`);
	}
	assert.ok(ESTADOS.includes('descartado'));
	assert.ok(ESTADOS.includes('seguimiento_subasta'));
});

test('las fases estan ordenadas sin huecos', () => {
	const ordenes = FASES.map((f) => f.orden);
	assert.deepEqual(
		ordenes,
		[...ordenes].sort((a, b) => a - b),
		'deben venir ordenadas',
	);
	assert.deepEqual(ordenes, Array.from({ length: FASES.length }, (_, i) => i + 1));
});

test('avanza por la via de cesion y salta la fase opcional', () => {
	const r = siguientePaso('contacto_heredero', 'herederos_que_no_aceptan');
	// El requerimiento del art. 1005 solo se usa si el heredero no responde,
	// asi que no es el paso natural.
	assert.equal(r.siguiente.estado, 'escritura');
	assert.equal(r.alternativa.estado, 'requerimiento_1005');
});

test('la verificacion registral precede a cualquier contacto', () => {
	const registral = FASES.find((f) => f.estado === 'verificacion_registral');
	const contacto = FASES.find((f) => f.estado === 'contacto_heredero');
	assert.ok(registral.orden < contacto.orden);
});

test('la liquidacion fiscal precede a la inscripcion', () => {
	// El art. 254 LH impide inscribir sin acreditar la presentacion.
	const fiscal = FASES.find((f) => f.estado === 'liquidacion_fiscal');
	const registro = FASES.find((f) => f.estado === 'inscripcion');
	assert.ok(fiscal.orden < registro.orden);
	assert.match(fiscal.nota, /254/);
});

test('el titulo sucesorio esta marcado como bloqueante', () => {
	const titulo = FASES.find((f) => f.estado === 'titulo_sucesorio');
	assert.equal(titulo.bloqueante, true);
	// Es el punto critico: lo instan los llamados, no el comprador.
	assert.match(titulo.nota, /instan los llamados/);
});

test('sin herederos deriva a la via de subasta', () => {
	const r = siguientePaso('nuevo', 'sin_herederos_conocidos');
	assert.equal(r.via, 'subasta');
	assert.equal(r.fase, FASES_SUBASTA[0]);
	assert.equal(r.siguiente, FASES_SUBASTA[1]);
});

test('la via de subasta advierte de las cargas anteriores', () => {
	const puja = FASES_SUBASTA.find((f) => /puja/i.test(f.nombre));
	assert.match(puja.nota, /cargas previas|cargas anteriores/i);
});

test('los estados terminales no proponen siguiente paso', () => {
	for (const estado of ['cerrado', 'descartado']) {
		const r = siguientePaso(estado, 'herederos_que_no_aceptan');
		assert.equal(r.terminado, true);
		assert.equal(r.siguiente, null);
	}
});

test('un estado desconocido arranca desde la primera fase', () => {
	const r = siguientePaso('lo-que-sea', 'herederos_que_no_aceptan');
	assert.equal(r.fase.estado, 'nuevo');
});

test('toda fase declara actor, entregable y puerta', () => {
	for (const fase of [...FASES, ...FASES_SUBASTA]) {
		assert.ok(fase.actor, `${fase.nombre} sin actor`);
		assert.ok(fase.entregable, `${fase.nombre} sin entregable`);
		assert.ok(fase.puerta, `${fase.nombre} sin puerta`);
		assert.ok(fase.acciones.length > 0, `${fase.nombre} sin acciones`);
	}
});
