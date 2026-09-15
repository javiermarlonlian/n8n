import assert from 'node:assert/strict';
import test from 'node:test';
import { construirDossier, valorar, DILIGENCIAS, OPCIONES_HEREDERO } from '../src/dossier.js';

const AHORA = new Date('2026-09-15T00:00:00Z');

const caso = {
	clave: 'antonio-juan-melian-rodriguez',
	causante: 'JUAN ANTONIO RODRIGUEZ MELIAN',
	puntos: 72,
	provincia: 'SANTA CRUZ DE TENERIFE',
	isla: 'TENERIFE',
	municipio: 'GUIA DE ISORA',
	primeraAparicion: '2021-03-10',
	ultimaAparicion: '2025-11-18',
	ventanaMeses: 56,
	numEventos: 3,
	tipos: ['NOTIF_COMPARECENCIA', 'APREMIO', 'EMBARGO'],
	eventos: [
		{ id: 'BOE-B-2021-1', fecha: '2021-03-10', tipo: 'NOTIF_COMPARECENCIA', titulo: 'Apremio IBI', url: 'u1' },
	],
};

const abintestato = {
	fechaFallecimiento: '2021-03-03',
	documento: '43.123.456-X',
	lugarFallecimiento: 'GUIA DE ISORA',
	ultimoDomicilio: 'CALLE REAL 27',
	expediente: '38/2024/00017',
	delegacion: 'SANTA CRUZ DE TENERIFE',
};

test('distingue el escenario con herederos del escenario sin herederos', () => {
	const conHerederos = construirDossier(caso, abintestato, { ahora: AHORA });
	assert.equal(conHerederos.escenario, 'herederos_que_no_aceptan');
	assert.ok(conHerederos.opcionesDelHeredero.length > 0);

	const sinHerederos = construirDossier(
		{ ...caso, tipos: ['ABINTESTATO_INCOACION'] },
		abintestato,
		{ ahora: AHORA },
	);
	assert.equal(sinHerederos.escenario, 'sin_herederos_conocidos');
	// Sin herederos no hay nadie a quien asesorar ni de quien comprar.
	assert.equal(sinHerederos.opcionesDelHeredero.length, 0);
	assert.match(sinHerederos.via.titulo, /Estado/);
	assert.match(sinHerederos.via.detalle, /no puede ser adjudicatario/);
});

test('incorpora los plazos anclados en el fallecimiento', () => {
	const d = construirDossier(caso, abintestato, { ahora: AHORA });
	assert.equal(d.plazos.fechaFallecimiento, '2021-03-03');
	assert.equal(d.plazos.mesesDesdeFallecimiento, 66);
	assert.equal(d.plazos.cumpleCriterio, true);
});

test('sin datos de abintestato no hay plazos, pero si expediente', () => {
	const d = construirDossier(caso, null, { ahora: AHORA });
	assert.equal(d.plazos, null);
	assert.equal(d.constatado.fechaFallecimiento, null);
	assert.equal(d.constatado.municipio, 'GUIA DE ISORA');
	assert.ok(d.diligencias.length > 0);
});

test('un acto de la administracion del ISD bloquea la presuncion de prescripcion', () => {
	const d = construirDossier(
		{
			...caso,
			eventos: [{ id: 'x', fecha: '2024-01-01', tipo: 'APREMIO', titulo: 'Liquidación del Impuesto sobre Sucesiones y Donaciones' }],
		},
		abintestato,
		{ ahora: AHORA },
	);
	assert.equal(d.plazos.isd.estado, 'prescripcion_interrumpida');
});

test('conserva la trazabilidad hasta el anuncio de origen', () => {
	const d = construirDossier(caso, abintestato, { ahora: AHORA });
	assert.deepEqual(d.constatado.trazabilidad, [
		{ id: 'BOE-B-2021-1', fecha: '2021-03-10', tipo: 'NOTIF_COMPARECENCIA', url: 'u1' },
	]);
});

test('el expediente declara sus propios limites', () => {
	const d = construirDossier(caso, abintestato, { ahora: AHORA });
	assert.ok(d.limites.some((l) => /222\.6/.test(l)), 'debe citar el art. 222.6 LH');
	assert.ok(d.limites.some((l) => /art\. 14 RGPD/.test(l)));
	assert.ok(d.limites.some((l) => /LSSI/.test(l)));
});

test('las diligencias imprescindibles cubren titulo, sucesion, pasivo y posesion', () => {
	const ids = DILIGENCIAS.filter((d) => d.imprescindible).map((d) => d.id);
	for (const necesaria of [
		'nota_simple',
		'certificado_defuncion',
		'ultimas_voluntades',
		'declaracion_herederos',
		'deuda_local',
		'inspeccion',
		'tasacion',
	]) {
		assert.ok(ids.includes(necesaria), `falta ${necesaria}`);
	}
});

test('el beneficio de inventario figura como via destacada para el heredero', () => {
	const bi = OPCIONES_HEREDERO.find((o) => o.id === 'beneficio_inventario');
	assert.ok(bi.destacada);
	assert.match(bi.base, /1010/);
});

test('la valoracion descuenta pasivo e ITP antes de proponer oferta', () => {
	const v = valorar({
		valorInmueble: 120000,
		isd: 9000,
		plusvalia: 2500,
		deudaLocal: 7400,
		costesExpediente: 6000,
	});
	assert.equal(v.pasivoTotal, 24900);
	assert.ok(v.itpEstimado > 0);
	assert.ok(v.ofertaSugerida < v.ofertaMaxima);
	assert.equal(v.viable, true);
});

test('la valoracion avisa cuando el pasivo absorbe el inmueble', () => {
	const v = valorar({
		valorInmueble: 45000,
		isd: 18000,
		plusvalia: 3000,
		deudaLocal: 22000,
		costesExpediente: 6000,
	});
	assert.equal(v.viable, false);
	assert.equal(v.ofertaSugerida, 0);
	assert.match(v.advertencia, /renuncia/);
});

test('la valoracion no inventa pasivo ausente', () => {
	const v = valorar({ valorInmueble: 100000 });
	assert.equal(v.pasivoTotal, 0);
});

test('el expediente dice que toca hacer segun el estado del caso', async () => {
	const d = construirDossier({ ...caso, estado: 'verificacion_registral' }, abintestato, {
		ahora: AHORA,
	});
	assert.equal(d.protocolo.fase.estado, 'verificacion_registral');
	assert.equal(d.protocolo.siguiente.estado, 'identificacion_sucesoria');

	const { dossierAMarkdown } = await import('../src/dossier-markdown.js');
	const md = dossierAMarkdown(d);
	assert.match(md, /## Que toca hacer ahora/);
	assert.match(md, /Verificacion registral/);
	assert.match(md, /- \[ \] /, 'debe emitir casillas accionables');
});

test('un caso sin herederos recibe el protocolo de subasta', () => {
	const d = construirDossier(
		{ ...caso, tipos: ['ABINTESTATO_INCOACION'], estado: 'nuevo' },
		abintestato,
		{ ahora: AHORA },
	);
	assert.equal(d.protocolo.via, 'subasta');
	assert.match(d.protocolo.fase.nombre, /Comparecencia/);
});

test('un caso cerrado no propone pasos', () => {
	const d = construirDossier({ ...caso, estado: 'cerrado' }, abintestato, { ahora: AHORA });
	assert.equal(d.protocolo.terminado, true);
});
