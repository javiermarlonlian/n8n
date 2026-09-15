#!/usr/bin/env node
/**
 * Genera el expediente en Markdown de uno o varios casos.
 *
 *   node bin/dossier.mjs --casos data/casos.json --salida data/expedientes
 *   node bin/dossier.mjs --casos data/casos.json --clave garcia-jose-perez
 *
 * Opciones:
 *   --casos RUTA        JSON de casos (salida del backfill). Por defecto data/casos.json.
 *   --abintestato RUTA  JSON de datos de abintestato por clave, si se dispone.
 *   --clave CLAVE       Genera solo ese caso; por defecto, todos.
 *   --salida DIR        Directorio de salida. Por defecto data/expedientes.
 *   --meses N           Umbral del criterio. Por defecto 24.
 *   --valores RUTA      JSON {clave: {valorInmueble, isd, plusvalia, ...}} para valorar.
 *
 * Los importes de la valoracion no se estiman: en una herencia sin aceptar el
 * pasivo es el dato que decide y adivinarlo produce ofertas insostenibles.
 * Se aportan en --valores conforme los confirme el asesor.
 */

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { construirDossier, valorar } from '../src/dossier.js';
import { dossierAMarkdown } from '../src/dossier-markdown.js';

function arg(nombre, porDefecto) {
	const i = process.argv.indexOf(`--${nombre}`);
	return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : porDefecto;
}

const RUTA_CASOS = arg('casos', 'data/casos.json');
const RUTA_ABINTESTATO = arg('abintestato', 'data/abintestato.json');
const RUTA_VALORES = arg('valores', '');
const CLAVE = arg('clave', '');
const SALIDA = arg('salida', 'data/expedientes');
const MESES = Number(arg('meses', '24'));

async function leerJsonOpcional(ruta, porDefecto) {
	if (!ruta || !existsSync(ruta)) return porDefecto;
	return JSON.parse(await readFile(ruta, 'utf8'));
}

function nombreDeArchivo(clave) {
	return `${clave.replace(/[^a-z0-9-]/gi, '_').slice(0, 80)}.md`;
}

async function main() {
	if (!existsSync(RUTA_CASOS)) {
		process.stderr.write(
			`No existe ${RUTA_CASOS}. Ejecuta primero:\n` +
				`  node bin/backfill.mjs --desde 2019-01-01 --meses ${MESES}\n`,
		);
		process.exit(1);
	}

	const casos = JSON.parse(await readFile(RUTA_CASOS, 'utf8'));
	// Indexado por clave de causante; el backfill de abintestatos lo produce.
	const abintestatos = await leerJsonOpcional(RUTA_ABINTESTATO, {});
	const valores = await leerJsonOpcional(RUTA_VALORES, {});

	const seleccion = CLAVE ? casos.filter((c) => c.clave === CLAVE) : casos;
	if (seleccion.length === 0) {
		process.stderr.write(
			CLAVE ? `Sin caso con clave ${CLAVE}.\n` : 'Sin casos que procesar.\n',
		);
		process.exit(1);
	}

	await mkdir(SALIDA, { recursive: true });

	let conFechaFallecimiento = 0;
	for (const caso of seleccion) {
		const abintestato = abintestatos[caso.clave] ?? null;
		if (abintestato?.fechaFallecimiento) conFechaFallecimiento++;

		const dossier = construirDossier(caso, abintestato, { mesesCriterio: MESES });
		const cifras = valores[caso.clave];
		const valoracion = cifras ? valorar(cifras) : null;

		await writeFile(
			path.join(SALIDA, nombreDeArchivo(caso.clave)),
			dossierAMarkdown(dossier, valoracion),
		);
	}

	process.stderr.write(
		`${seleccion.length} expediente(s) en ${path.resolve(SALIDA)}\n` +
			`  con fecha de fallecimiento: ${conFechaFallecimiento}\n` +
			`  sin ella: ${seleccion.length - conFechaFallecimiento} ` +
			'(hace falta el certificado de defuncion para aplicar el criterio)\n',
	);
}

main().catch((err) => {
	process.stderr.write(`Error: ${err.stack}\n`);
	process.exit(1);
});
