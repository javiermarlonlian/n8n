import assert from 'node:assert/strict';
import test from 'node:test';
import { extraerCausantes, tieneRastroHerencia } from '../src/patterns.js';
import { personKey } from '../src/normalize.js';

test('detecta la formula "herederos de" y corta antes del NIF', () => {
	const [c] = extraerCausantes(
		'Notificacion por comparecencia a HEREDEROS DE D. JUAN ANTONIO RODRIGUEZ MELIAN con NIF ***1234** en procedimiento de apremio',
	);
	assert.equal(c.nombre, 'JUAN ANTONIO RODRIGUEZ MELIAN');
	assert.equal(c.marcador, 'HEREDEROS_DE');
});

test('detecta herencia yacente y corta antes de la referencia catastral', () => {
	const [c] = extraerCausantes(
		'Subasta del bien de la HERENCIA YACENTE Y HEREDEROS DESCONOCIDOS DE DONA MARIA CANDELARIA PEREZ HERNANDEZ, referencia catastral 38023A0170',
	);
	assert.equal(c.nombre, 'MARIA CANDELARIA PEREZ HERNANDEZ');
	assert.equal(c.peso, 1);
});

test('detecta ignorados herederos', () => {
	const [c] = extraerCausantes(
		'Notificacion a IGNORADOS HEREDEROS DE ANTONIO GOMEZ SANTANA, expediente 2024/117',
	);
	assert.equal(c.nombre, 'ANTONIO GOMEZ SANTANA');
});

test('descarta razones sociales tras "sucesores de"', () => {
	assert.deepEqual(
		extraerCausantes('Anuncio de licitacion de SUCESORES DE MANUEL DIAZ, S.L.'),
		[],
	);
});

test('el anuncio de abintestato se reconoce aunque no nombre al causante', () => {
	const texto =
		'Acuerdo de incoacion de procedimiento de declaracion administrativa de heredero abintestato a favor de la Administracion General del Estado';
	assert.equal(tieneRastroHerencia(texto), true);
	assert.deepEqual(extraerCausantes(texto), []);
});

test('un texto sin rastro de herencia no produce falsos positivos', () => {
	const texto = 'Anuncio de formalizacion de contrato de suministro de material';
	assert.equal(tieneRastroHerencia(texto), false);
	assert.deepEqual(extraerCausantes(texto), []);
});

test('no confunde "herederos" con el heredero unico ya identificado', () => {
	// Sin la preposicion "de" no hay causante que extraer.
	assert.deepEqual(extraerCausantes('Notificacion a los herederos comparecientes'), []);
});

test('variantes de escritura del mismo causante comparten clave', () => {
	const a = extraerCausantes('a HEREDEROS DE D. JOSE PEREZ GARCIA')[0];
	const b = extraerCausantes('a HERENCIA YACENTE DE PEREZ GARCIA, JOSE')[0];
	assert.equal(personKey(a.nombre), personKey(b.nombre));
});
