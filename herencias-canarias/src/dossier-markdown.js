/**
 * Presentacion del expediente en Markdown, para imprimir o pasar al despacho.
 */

const eur = (n) =>
	new Intl.NumberFormat('es-ES', {
		style: 'currency',
		currency: 'EUR',
		maximumFractionDigits: 0,
	}).format(n);

const ESTADOS_ISD = {
	en_plazo_de_presentacion: 'en plazo de presentacion',
	vencido_no_prescrito: 'vencido y no prescrito',
	prescrito_salvo_prorroga: 'prescrito salvo que hubiera prorroga',
	posiblemente_prescrito: 'posiblemente prescrito',
	prescripcion_interrumpida: 'prescripcion interrumpida',
};

/**
 * @param {object} dossier Salida de construirDossier().
 * @param {object} [valoracion] Salida de valorar(), si hay cifras.
 * @returns {string}
 */
export function dossierAMarkdown(dossier, valoracion = null) {
	const d = dossier;
	const c = d.constatado;
	const l = [];

	l.push(`# Expediente — ${d.causante}`);
	l.push('');
	l.push(`Clave interna: \`${d.clave}\``);
	if (d.puntos !== null) l.push(`Prioridad: **${d.puntos}/100**`);
	l.push(
		`Escenario: **${
			d.escenario === 'sin_herederos_conocidos'
				? 'sin herederos conocidos'
				: 'herederos que no han aceptado'
		}**`,
	);
	l.push('');

	l.push('## Via aplicable');
	l.push('');
	l.push(`**${d.via.titulo}**`);
	l.push('');
	l.push(d.via.detalle);
	l.push('');

	if (d.protocolo && !d.protocolo.terminado) {
		const { fase, siguiente, alternativa } = d.protocolo;
		l.push('## Que toca hacer ahora');
		l.push('');
		l.push(`**Fase ${fase.orden}. ${fase.nombre}** — ${fase.actor}`);
		l.push('');
		for (const accion of fase.acciones) l.push(`- [ ] ${accion}`);
		l.push('');
		l.push(`**Entregable:** ${fase.entregable}`);
		l.push('');
		l.push(`**Para pasar de fase:** ${fase.puerta}`);
		l.push('');
		if (fase.coste) l.push(`Coste: ${fase.coste} · Plazo: ${fase.plazo}`);
		l.push('');
		if (fase.nota) {
			l.push(`> ${fase.nota}`);
			l.push('');
		}
		if (siguiente) {
			l.push(`Despues: **${siguiente.nombre}** (${siguiente.actor}).`);
			l.push('');
		}
		if (alternativa) {
			l.push(
				`Si el heredero no responde: **${alternativa.nombre}** — ${alternativa.nota ?? ''}`,
			);
			l.push('');
		}
	}

	l.push('## Lo que consta en fuente publica');
	l.push('');
	const filas = [
		['Fecha de fallecimiento', c.fechaFallecimiento],
		['Documento', c.documento],
		['Lugar de fallecimiento', c.lugarFallecimiento],
		['Ultimo domicilio', c.ultimoDomicilio],
		['Municipio', c.municipio],
		['Isla', c.isla],
		['Provincia', c.provincia],
		['Expediente de abintestato', c.expedienteAbintestato],
		['Delegacion competente', c.delegacion],
		['Primera aparicion en boletin', c.primeraAparicion],
		['Ultima aparicion en boletin', c.ultimaAparicion],
		['Ventana sin aceptar', c.ventanaMeses ? `${c.ventanaMeses} meses` : null],
		['Actos publicados', c.numEventos ? String(c.numEventos) : null],
		['Tipos de acto', (c.tipos ?? []).join(', ') || null],
	];
	l.push('| Dato | Valor |');
	l.push('| --- | --- |');
	for (const [clave, valor] of filas) {
		l.push(`| ${clave} | ${valor ?? '_no consta_'} |`);
	}
	l.push('');

	if (d.plazos) {
		const p = d.plazos;
		l.push('## Plazos desde el fallecimiento');
		l.push('');
		l.push(
			`Han transcurrido **${p.mesesDesdeFallecimiento} meses** ` +
				`(${p.aniosDesdeFallecimiento} anos). ` +
				`Criterio de la cartera: ${p.cumpleCriterio ? '**cumple**' : 'no cumple'}.`,
		);
		l.push('');
		l.push(`- **ISD**: ${ESTADOS_ISD[p.isd.estado] ?? p.isd.estado}.`);
		l.push(`  - fin del plazo de presentacion: ${p.isd.finPlazoPresentacion}`);
		l.push(`  - con prorroga: ${p.isd.finPlazoConProrroga}`);
		l.push(`  - prescripcion estimada: ${p.isd.prescripcionEstimada}`);
		l.push(`- **Plusvalia municipal**: prescripcion estimada ${p.plusvalia.prescripcionEstimada}`);
		l.push(`- **Usucapion por tercero**: ordinaria desde ${p.usucapion.ordinariaDesde}, extraordinaria desde ${p.usucapion.extraordinariaDesde}`);
		l.push('');
		if (p.avisos.length > 0) {
			l.push('### Avisos');
			l.push('');
			for (const aviso of p.avisos) l.push(`- ${aviso}`);
			l.push('');
		}
	} else {
		l.push('## Plazos desde el fallecimiento');
		l.push('');
		l.push(
			'_No consta la fecha de fallecimiento._ Es el dato que falta para ' +
				'aplicar el criterio de la cartera y calcular los plazos del ISD. ' +
				'Solo la publican los anuncios de abintestato; en los demas casos hay ' +
				'que pedir el certificado de defuncion.',
		);
		l.push('');
	}

	if (valoracion) {
		l.push('## Valoracion');
		l.push('');
		l.push('| Concepto | Importe |');
		l.push('| --- | --- |');
		l.push(`| Valor del inmueble | ${eur(valoracion.valorInmueble)} |`);
		l.push(`| Pasivo total | −${eur(valoracion.pasivoTotal)} |`);
		l.push(`| ITP estimado | −${eur(valoracion.itpEstimado)} |`);
		l.push(`| **Neto disponible** | **${eur(valoracion.netoDisponible)}** |`);
		l.push(`| Oferta maxima al heredero | ${eur(valoracion.ofertaMaxima)} |`);
		l.push(`| Oferta sugerida | ${eur(valoracion.ofertaSugerida)} |`);
		l.push('');
		if (valoracion.advertencia) {
			l.push(`> ${valoracion.advertencia}`);
			l.push('');
		}
	}

	l.push('## Diligencias pendientes');
	l.push('');
	l.push('Ninguna se puede automatizar: cada una tiene su propia via de acceso.');
	l.push('');
	for (const dil of d.diligencias) {
		l.push(`### ${dil.imprescindible ? '◼' : '◻'} ${dil.nombre}`);
		l.push('');
		l.push(`- Base: ${dil.base}`);
		l.push(`- Lo pide: ${dil.quien}`);
		l.push(`- Aporta: ${dil.aporta}`);
		if (dil.nota) l.push(`- Nota: ${dil.nota}`);
		l.push('');
	}

	if (d.opcionesDelHeredero.length > 0) {
		l.push('## Opciones del heredero');
		l.push('');
		l.push(
			'Esto es lo que se le explica. En la mayoria de los casos no ha ' +
				'aceptado por miedo al pasivo y desconoce que existe una via ' +
				'intermedia.',
		);
		l.push('');
		for (const o of d.opcionesDelHeredero) {
			l.push(`### ${o.destacada ? '★ ' : ''}${o.nombre}`);
			l.push('');
			l.push(`- Base: ${o.base}`);
			l.push(`- Consecuencia: ${o.consecuencia}`);
			l.push(`- Cuando conviene: ${o.cuandoConviene}`);
			l.push('');
		}
	}

	l.push('## Limites de este expediente');
	l.push('');
	for (const limite of d.limites) l.push(`- ${limite}`);
	l.push('');

	if (c.trazabilidad.length > 0) {
		l.push('## Trazabilidad');
		l.push('');
		l.push('| Anuncio | Fecha | Tipo | Enlace |');
		l.push('| --- | --- | --- | --- |');
		for (const t of c.trazabilidad) {
			l.push(`| ${t.id} | ${t.fecha} | ${t.tipo} | ${t.url ?? ''} |`);
		}
		l.push('');
	}

	l.push('---');
	l.push('');
	l.push(
		'_Documento de trabajo interno. No acredita titularidad, fallecimiento ' +
			'ni derecho sucesorio alguno. Toda actuacion requiere la direccion del ' +
			'abogado de sucesiones y de la notaria._',
	);

	return l.join('\n');
}
