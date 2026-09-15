import assert from 'node:assert/strict';
import test from 'node:test';
import { localizar, TOTAL_MUNICIPIOS } from '../src/geo-canarias.js';

test('cubre los 88 municipios de Canarias', () => {
	assert.equal(TOTAL_MUNICIPIOS, 88);
});

test('resuelve municipio, isla y provincia', () => {
	const r = localizar('Finca sita en el termino municipal de Guia de Isora');
	assert.deepEqual(
		{ m: r.municipio, i: r.isla, p: r.provincia },
		{ m: 'GUIA DE ISORA', i: 'TENERIFE', p: 'SANTA CRUZ DE TENERIFE' },
	);
});

test('prefiere el municipio mas largo ante nombres solapados', () => {
	assert.equal(
		localizar('Subasta en San Bartolome de Tirajana').municipio,
		'SAN BARTOLOME DE TIRAJANA',
	);
	assert.equal(localizar('Subasta en San Bartolome, Lanzarote').isla, 'LANZAROTE');
});

test('cae a provincia cuando no hay municipio', () => {
	const r = localizar('Delegacion de Economia y Hacienda de Las Palmas');
	assert.equal(r.provincia, 'LAS PALMAS');
	assert.equal(r.municipio, '');
});

test('deduce la provincia del codigo de la referencia catastral', () => {
	assert.equal(
		localizar('Referencia catastral 38023A017001230000AB').provincia,
		'SANTA CRUZ DE TENERIFE',
	);
	assert.equal(localizar('Referencia catastral 35016A0010').provincia, 'LAS PALMAS');
});

test('excluye lo ajeno a Canarias', () => {
	assert.equal(localizar('Ayuntamiento de Alcobendas, Madrid').enCanarias, false);
	assert.equal(localizar('').enCanarias, false);
});
