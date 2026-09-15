#!/usr/bin/env node
/**
 * Construccion del corpus historico.
 *
 * Detectar una no aceptacion sostenida 24 meses exige historia: con solo el
 * boletin de hoy no hay ventana que medir. Este script recorre los sumarios
 * diarios del BOE en un rango de fechas, cachea cada respuesta en disco y
 * emite el corpus de eventos y los casos persistentes detectados.
 *
 *   node bin/backfill.mjs --desde 2019-01-01 --hasta 2026-09-15 --meses 24
 *
 * Opciones:
 *   --desde YYYY-MM-DD   Inicio del rango (por defecto, hace 6 anos).
 *   --hasta YYYY-MM-DD   Fin del rango (por defecto, hoy).
 *   --meses N            Ventana minima de no aceptacion (por defecto 24).
 *   --salida DIR         Directorio de salida (por defecto ./data).
 *   --cache DIR          Cache de sumarios (por defecto ./data/cache).
 *   --pausa MS           Espera entre peticiones (por defecto 1200).
 *   --todo-espana        No filtrar por Canarias.
 *
 * Uso responsable: el BOE sirve estos datos gratuitamente. La pausa por
 * defecto y la cache en disco existen para no castigar su infraestructura;
 * no las bajes sin motivo. Re-ejecutar sobre la cache no genera trafico.
 */

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import {
	BOE_SUMARIO_URL,
	aFechaBoe,
	extraerAnuncios,
	rangoFechas,
} from '../src/parse-sumario.js';
import { procesarAnuncios } from '../src/pipeline.js';
import { detectarPersistentes } from '../src/persistence.js';
import { puntuar } from '../src/score.js';

function arg(nombre, porDefecto) {
	const i = process.argv.indexOf(`--${nombre}`);
	return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : porDefecto;
}
const flag = (nombre) => process.argv.includes(`--${nombre}`);

const hoy = new Date().toISOString().slice(0, 10);
const haceSeisAnios = new Date(Date.now() - 6 * 365.25 * 24 * 3600 * 1000)
	.toISOString()
	.slice(0, 10);

const DESDE = arg('desde', haceSeisAnios);
const HASTA = arg('hasta', hoy);
const MESES = Number(arg('meses', '24'));
const SALIDA = arg('salida', 'data');
const CACHE = arg('cache', path.join(SALIDA, 'cache'));
const PAUSA = Number(arg('pausa', '1200'));
const SOLO_CANARIAS = !flag('todo-espana');

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

/** Descarga un sumario con cache en disco y reintentos con espera creciente. */
async function traerSumario(fechaISO) {
	const destino = path.join(CACHE, `${aFechaBoe(fechaISO)}.json`);
	if (existsSync(destino)) {
		return JSON.parse(await readFile(destino, 'utf8'));
	}

	const url = `${BOE_SUMARIO_URL}/${aFechaBoe(fechaISO)}`;
	for (let intento = 0; intento < 4; intento++) {
		try {
			const res = await fetch(url, { headers: { Accept: 'application/json' } });
			// 404: dia sin sumario (festivo). Se cachea como vacio.
			if (res.status === 404) {
				await writeFile(destino, '{}');
				return {};
			}
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			const json = await res.json();
			await writeFile(destino, JSON.stringify(json));
			await dormir(PAUSA);
			return json;
		} catch (err) {
			const espera = 2000 * 2 ** intento;
			process.stderr.write(
				`  ! ${fechaISO}: ${err.message}; reintento en ${espera / 1000}s\n`,
			);
			await dormir(espera);
		}
	}
	process.stderr.write(`  x ${fechaISO}: omitido tras 4 intentos\n`);
	return {};
}

async function main() {
	await mkdir(CACHE, { recursive: true });

	const fechas = rangoFechas(DESDE, HASTA);
	process.stderr.write(
		`Rango ${DESDE} -> ${HASTA} (${fechas.length} sumarios). ` +
			`Ventana minima: ${MESES} meses. ` +
			`Ambito: ${SOLO_CANARIAS ? 'Canarias' : 'Espana'}.\n`,
	);

	const eventos = [];
	const sinCausante = [];
	let anunciosTotales = 0;

	for (let i = 0; i < fechas.length; i++) {
		const fecha = fechas[i];
		const json = await traerSumario(fecha);
		const anuncios = extraerAnuncios(json, fecha);
		anunciosTotales += anuncios.length;

		const r = procesarAnuncios(anuncios, { soloCanarias: SOLO_CANARIAS });
		eventos.push(...r.eventos);
		sinCausante.push(...r.sinCausante);

		if ((i + 1) % 50 === 0 || i === fechas.length - 1) {
			process.stderr.write(
				`  ${i + 1}/${fechas.length} dias | ${anunciosTotales} anuncios | ` +
					`${eventos.length} eventos | ${sinCausante.length} sin causante\n`,
			);
		}
	}

	const casos = detectarPersistentes(eventos, { mesesMinimos: MESES }).map(
		(caso) => ({ ...caso, ...puntuar(caso) }),
	);
	casos.sort((a, b) => b.puntos - a.puntos);

	await mkdir(SALIDA, { recursive: true });
	await writeFile(
		path.join(SALIDA, 'eventos.json'),
		JSON.stringify(eventos, null, 2),
	);
	await writeFile(
		path.join(SALIDA, 'sin-causante.json'),
		JSON.stringify(sinCausante, null, 2),
	);
	await writeFile(path.join(SALIDA, 'casos.json'), JSON.stringify(casos, null, 2));

	const csv = [
		'puntos;causante;provincia;isla;municipio;primera;ultima;meses;anios;eventos;tipos;revisar_isd;via',
		...casos.map((c) =>
			[
				c.puntos,
				c.causante,
				c.provincia,
				c.isla,
				c.municipio,
				c.primeraAparicion,
				c.ultimaAparicion,
				c.ventanaMeses,
				c.aniosDistintos,
				c.numEventos,
				c.tipos.join('|'),
				c.revisarPrescripcionISD ? 'SI' : '',
				c.viaSugerida,
			]
				.map((v) => String(v ?? '').replaceAll(';', ','))
				.join(';'),
		),
	].join('\n');
	await writeFile(path.join(SALIDA, 'casos.csv'), `﻿${csv}`, 'utf8');

	process.stderr.write(
		`\nResultado\n` +
			`  anuncios leidos      ${anunciosTotales}\n` +
			`  eventos con causante ${eventos.length}\n` +
			`  anuncios sin causante ${sinCausante.length} (requieren lectura del PDF)\n` +
			`  casos >= ${MESES} meses  ${casos.length}\n` +
			`  salida               ${path.resolve(SALIDA)}/casos.csv\n`,
	);
}

main().catch((err) => {
	process.stderr.write(`Error: ${err.stack}\n`);
	process.exit(1);
});
