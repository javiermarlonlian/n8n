/**
 * Clasificacion del tipo de acto administrativo o judicial publicado.
 *
 * El tipo importa por dos razones: mide la certeza de que la herencia sigue
 * sin aceptar, y determina la via de adquisicion aplicable.
 */

import { normalizeText } from './normalize.js';

/**
 * `cierre: true` marca los eventos que extinguen el caso: la herencia ya
 * ha sido adjudicada y deja de ser una herencia sin aceptar.
 */
export const TIPOS = {
	ABINTESTATO_INCOACION: {
		peso: 1.0,
		cierre: false,
		via: 'Seguimiento del expediente del Estado (art. 20 LPAP)',
		descripcion:
			'El Estado ha abierto expediente por no haber comparecido heredero alguno. Certeza maxima de no aceptacion.',
	},
	ABINTESTATO_RESOLUCION: {
		peso: 0.9,
		cierre: true,
		via: 'Compra en enajenacion posterior del Estado',
		descripcion:
			'Bienes ya adjudicados a la Administracion General del Estado. El caso se cierra y pasa a seguimiento de subasta.',
	},
	SUBASTA: {
		peso: 0.9,
		cierre: false,
		via: 'Puja en subasta',
		descripcion: 'Enajenacion forzosa de inmueble. Titulo limpio.',
	},
	EMBARGO: {
		peso: 0.85,
		cierre: false,
		via: 'Seguimiento hasta subasta',
		descripcion:
			'Diligencia de embargo sobre inmueble. Antesala de la subasta.',
	},
	NOTIF_COMPARECENCIA: {
		peso: 0.8,
		cierre: false,
		via: 'Cesion de derechos hereditarios (arts. 1000 y 1067 CC)',
		descripcion:
			'Notificacion por edicto al haber resultado infructuosa la personal (art. 112 LGT). Nadie ha comparecido.',
	},
	APREMIO: {
		peso: 0.8,
		cierre: false,
		via: 'Cesion de derechos hereditarios',
		descripcion: 'Providencia de apremio por deuda impagada.',
	},
	JUDICIAL_YACENTE: {
		peso: 0.75,
		cierre: false,
		via: 'Cesion de derechos, previa identificacion judicial',
		descripcion:
			'Procedimiento judicial dirigido contra la herencia yacente o herederos desconocidos.',
	},
	DISCIPLINA_URBANISTICA: {
		peso: 0.6,
		cierre: false,
		via: 'Cesion de derechos; valorar coste de ejecucion',
		descripcion:
			'Orden de ejecucion, ruina o restauracion de la legalidad. Indicio de abandono.',
	},
	OTRO: {
		peso: 0.3,
		cierre: false,
		via: 'Por determinar',
		descripcion: 'Mencion a herederos sin acto identificable.',
	},
};

const REGLAS = [
	[
		'ABINTESTATO_RESOLUCION',
		/\b(?:RESOLUCION|RESUELVE)\b[\s\S]{0,140}\bABINTESTATO\b|\bABINTESTATO\b[\s\S]{0,140}\b(?:ADJUDICACION|ADJUDICANDO|DECLARACION\s+DE\s+HEREDERO\s+ABINTESTATO\s+Y\s+ADJUDICACION)\b/,
	],
	[
		'ABINTESTATO_INCOACION',
		/\bABINTESTATO\b[\s\S]{0,160}\b(?:INCOACION|INICIO|ACUERDO\s+DE\s+INCOACION|ACUERDO\s+DE\s+INICIO)\b|\b(?:INCOACION|ACUERDO\s+DE\s+INICIO)\b[\s\S]{0,160}\bABINTESTATO\b/,
	],
	['SUBASTA', /\bSUBASTA\b|\bENAJENACION\s+MEDIANTE\b|\bADJUDICACION\s+DIRECTA\b/],
	['EMBARGO', /\bEMBARGO\b|\bANOTACION\s+PREVENTIVA\s+DE\s+EMBARGO\b/],
	[
		'DISCIPLINA_URBANISTICA',
		/\bDECLARACION\s+DE\s+RUINA\b|\bORDEN\s+DE\s+EJECUCION\b|\bRESTAURACION\s+DE\s+LA\s+LEGALIDAD\b|\bDISCIPLINA\s+URBANISTICA\b|\bEDIFICACION\s+RUINOSA\b/,
	],
	[
		'JUDICIAL_YACENTE',
		/\bJUZGADO\b|\bPROCEDIMIENTO\s+ORDINARIO\b|\bJUICIO\s+MONITORIO\b|\bEJECUCION\s+HIPOTECARIA\b|\bDEMANDA\b/,
	],
	['APREMIO', /\bPROVIDENCIA\s+DE\s+APREMIO\b|\bVIA\s+EJECUTIVA\b|\bAPREMIO\b/],
	[
		'NOTIF_COMPARECENCIA',
		/\bNOTIFICACION\s+POR\s+COMPARECENCIA\b|\bCITACION\s+PARA\s+NOTIFICACION\b|\bART(?:ICULO)?\s*112\b|\bNOTIFICACION\s+COLECTIVA\b|\bNOTIFICACION\b/,
	],
];

/**
 * @param {string} texto Titulo y, si se dispone, cuerpo del anuncio.
 * @returns {{tipo: keyof TIPOS, peso: number, cierre: boolean, via: string}}
 */
export function clasificar(texto) {
	const plano = normalizeText(texto);
	for (const [tipo, re] of REGLAS) {
		if (re.test(plano)) {
			const meta = TIPOS[tipo];
			return { tipo, peso: meta.peso, cierre: meta.cierre, via: meta.via };
		}
	}
	const meta = TIPOS.OTRO;
	return { tipo: 'OTRO', peso: meta.peso, cierre: meta.cierre, via: meta.via };
}
