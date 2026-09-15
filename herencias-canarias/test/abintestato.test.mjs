import assert from 'node:assert/strict';
import test from 'node:test';
import { esAbintestato, leerAbintestato } from '../src/abintestato.js';

const INCOACION =
	'Anuncio de la Delegación de Economía y Hacienda de Santa Cruz de Tenerife, ' +
	'sobre acuerdo de inicio de procedimiento de declaración administrativa de ' +
	'heredero abintestato a favor de la Administración General del Estado. Por ' +
	'acuerdo de fecha 12 de enero de 2024 se ha iniciado el procedimiento de ' +
	'declaración de la Administración General del Estado como heredera ' +
	'abintestato de D. JUAN ANTONIO RODRÍGUEZ MELIÁN, con DNI 43.123.456-X, ' +
	'fallecido en Guía de Isora el día 3 de marzo de 2021, con último domicilio ' +
	'en Calle Real 27, 38680 Guía de Isora. Expediente nº 38/2024/00017.';

const RESOLUCION =
	'Anuncio de la Resolución de la Dirección General de Patrimonio del Estado ' +
	'de declaración de heredero abintestato y adjudicación de los bienes y ' +
	'derechos de la herencia de D. PEDRO GOMEZ SANTANA, fallecido en Arrecife ' +
	'el 14/02/2018, último domicilio en Avenida Mararía 3, Arrecife. ' +
	'Expte 35/2020/0009.';

test('reconoce un anuncio de abintestato', () => {
	assert.equal(esAbintestato(INCOACION), true);
	assert.equal(esAbintestato('Anuncio de licitación de obras'), false);
});

test('extrae todos los campos de una incoacion', () => {
	const r = leerAbintestato(INCOACION);
	assert.equal(r.causante, 'JUAN ANTONIO RODRIGUEZ MELIAN');
	assert.equal(r.documento, '43.123.456-X');
	assert.equal(r.fechaFallecimiento, '2021-03-03');
	assert.equal(r.lugarFallecimiento, 'GUIA DE ISORA');
	assert.equal(r.ultimoDomicilio, 'CALLE REAL 27, 38680 GUIA DE ISORA');
	assert.equal(r.expediente, '38/2024/00017', 'sin el punto final');
	assert.equal(r.fase, 'incoacion');
	assert.deepEqual(r.faltantes, []);
});

test('la fecha extraida es la del fallecimiento, no la del acuerdo', () => {
	assert.equal(leerAbintestato(INCOACION).fechaFallecimiento, '2021-03-03');
});

test('el municipio es el del inmueble, no el de la Delegacion provincial', () => {
	const r = leerAbintestato(INCOACION);
	assert.equal(r.municipio, 'GUIA DE ISORA');
	assert.equal(r.isla, 'TENERIFE');
	assert.equal(r.provincia, 'SANTA CRUZ DE TENERIFE');
});

test('lee la redaccion de las resoluciones, que nombra al causante mas lejos', () => {
	const r = leerAbintestato(RESOLUCION);
	assert.equal(r.causante, 'PEDRO GOMEZ SANTANA');
	assert.equal(r.fechaFallecimiento, '2018-02-14');
	assert.equal(r.fase, 'resolucion');
	assert.equal(r.municipio, 'ARRECIFE');
});

test('no confunde el texto del acto con un nombre de persona', () => {
	const r = leerAbintestato(
		'declaración de heredero abintestato y adjudicación de los bienes y derechos de la herencia.',
	);
	assert.equal(r.causante, '');
	assert.ok(r.faltantes.includes('causante'));
});

test('cae a la provincia de la Delegacion si no hay domicilio', () => {
	const r = leerAbintestato(
		'Delegación de Economía y Hacienda de Las Palmas. Declaración de heredera ' +
			'abintestato de Dña. MARIA PEREZ SUAREZ, fallecida el 5 de junio de 2019.',
	);
	assert.equal(r.causante, 'MARIA PEREZ SUAREZ');
	assert.equal(r.provincia, 'LAS PALMAS');
	assert.ok(r.faltantes.includes('ultimoDomicilio'));
});

test('no lanza con entrada vacia', () => {
	const r = leerAbintestato('');
	assert.equal(r.causante, '');
	assert.equal(r.fase, 'indeterminada');
});

test('extrae el cuerpo del anuncio desde su version HTML', async () => {
	const { htmlATexto } = await import('../src/html-a-texto.js');
	const html =
		'<html><head><style>p{color:red}</style></head><body>' +
		'<div class="texto"><p>Declaraci&oacute;n de heredera abintestato de ' +
		'D&ntilde;a.&nbsp;ROSA NAVARRO LEON, fallecida el 9 de septiembre de 2017 ' +
		'en Tazacorte.</p><p>&Uacute;ltimo domicilio en Calle El Charco 5, Tazacorte.</p>' +
		'</div><script>var x=1</script></body></html>';
	const texto = htmlATexto(html);
	assert.ok(!texto.includes('color:red'), 'debe descartar el style');
	assert.ok(!texto.includes('var x'), 'debe descartar el script');

	const r = leerAbintestato(texto);
	assert.equal(r.causante, 'ROSA NAVARRO LEON');
	assert.equal(r.fechaFallecimiento, '2017-09-09');
	assert.equal(r.municipio, 'TAZACORTE');
});
