#!/usr/bin/env node
/**
 * Genera n8n/workflow-herencias-canarias.json a partir de la plantilla.
 *
 * Los nodos Code de n8n corren aislados y no pueden importar modulos del
 * proyecto, asi que la libreria se inyecta literalmente en el nodo. Este
 * script mantiene src/ como unica fuente de verdad: en lugar de duplicar la
 * logica en el JSON a mano, la concatena, le quita los import/export y la
 * sustituye por el marcador __LIB__ de la plantilla.
 *
 *   node bin/build-workflow.mjs
 */

import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Orden de concatenacion: las dependencias primero. */
const MODULOS = [
	'tiempo.js',
	'normalize.js',
	'classify.js',
	'geo-canarias.js',
	'patterns.js',
	'parse-sumario.js',
	'pipeline.js',
	'persistence.js',
	'score.js',
	'fechas-es.js',
	'html-a-texto.js',
	'abintestato.js',
	'plazos.js',
	'protocolo.js',
	'dossier.js',
];

/** Convierte un modulo ESM en codigo plano para un ambito compartido. */
function aplanar(codigo) {
	return codigo
		.replace(/import\s+(?:[\w*{][\s\S]*?)?from\s*'[^']*';\n?/g, '')
		.replace(/export\s*\{[^}]*\}\s*;\n?/g, '')
		.replace(/^export\s+(function|const|class)\s/gm, '$1 ')
		.trim();
}

async function main() {
	const partes = [];
	for (const modulo of MODULOS) {
		const codigo = await readFile(path.join(RAIZ, 'src', modulo), 'utf8');
		partes.push(`// ===== src/${modulo} =====\n${aplanar(codigo)}`);
	}
	const lib = partes.join('\n\n');

	// Falla temprano si la concatenacion no es JavaScript valido.
	try {
		new Function(`${lib}\nreturn typeof procesarAnuncios;`)();
	} catch (err) {
		process.stderr.write(`La libreria aplanada no compila: ${err.message}\n`);
		process.exit(1);
	}

	const plantillaRuta = path.join(RAIZ, 'n8n', 'workflow.template.json');
	const plantilla = await readFile(plantillaRuta, 'utf8');
	if (!plantilla.includes('__LIB__')) {
		process.stderr.write('La plantilla no contiene el marcador __LIB__\n');
		process.exit(1);
	}

	// JSON.stringify escapa saltos de linea y comillas para el campo jsCode.
	const libJson = JSON.stringify(lib).slice(1, -1);
	const salida = plantilla.replaceAll('__LIB__', libJson);

	JSON.parse(salida); // valida el JSON resultante

	const destino = path.join(RAIZ, 'n8n', 'workflow-herencias-canarias.json');
	await writeFile(destino, salida);
	process.stderr.write(
		`Generado ${path.relative(RAIZ, destino)} ` +
			`(${MODULOS.length} modulos, ${lib.split('\n').length} lineas de libreria)\n`,
	);
}

main().catch((err) => {
	process.stderr.write(`Error: ${err.stack}\n`);
	process.exit(1);
});
