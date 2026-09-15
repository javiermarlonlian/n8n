/**
 * Protocolo de adquisicion: de caso detectado a inmueble inscrito.
 *
 * El detector produce candidatos; esto es lo que hay que hacer con ellos.
 * Cada fase declara quien actua, que documento produce y que condicion hay
 * que cumplir para pasar a la siguiente. Las fases estan ordenadas por una
 * razon: adelantar un paso cuesta dinero o invalida el siguiente.
 *
 * Dos advertencias estructurales, que son las que mas veces hacen descarrilar
 * una operacion de este tipo:
 *
 *   1. La declaracion de herederos abintestato la instan los llamados a la
 *      herencia (art. 55 Ley del Notariado), no el comprador. Sin un heredero
 *      dispuesto a comparecer no hay titulo sucesorio y no hay nada que
 *      comprar. El modelo de negocio consiste en convencerle y financiarle el
 *      expediente, no en tramitarlo por tu cuenta.
 *   2. El Registro no inscribe sin acreditar la presentacion del ISD
 *      (art. 254 Ley Hipotecaria), incluso cuando se alega prescripcion:
 *      hay que presentar y alegarla, no omitir.
 */

/** Quien ejecuta cada paso. */
export const ACTORES = {
	INVERSOR: 'Inversor',
	ABOGADO: 'Abogado de sucesiones',
	NOTARIO: 'Notaria',
	TASADOR: 'Tasador',
	CAMPO: 'Persona en destino',
	FISCAL: 'Asesor fiscal o gestoria',
	HEREDERO: 'Heredero (imprescindible su voluntad)',
};

/**
 * Fases del expediente. `estado` coincide con el valor almacenado en
 * caso.estado, para que la base de datos y el protocolo no se separen.
 */
export const FASES = [
	{
		estado: 'nuevo',
		orden: 1,
		nombre: 'Cribado documental',
		actor: ACTORES.INVERSOR,
		acciones: [
			'Leer el expediente generado y comprobar que el municipio, la isla y el tipo de acto encajan con tu cartera.',
			'Descartar sin mas tramite lo que no encaje: cada fase siguiente cuesta dinero.',
		],
		entregable: 'Decision de estudiar o descartar',
		puerta:
			'El caso supera el umbral de meses y esta en un municipio de interes.',
		coste: 'Ninguno',
		plazo: 'Minutos',
	},
	{
		estado: 'verificacion_registral',
		orden: 2,
		nombre: 'Verificacion registral',
		actor: ACTORES.ABOGADO,
		acciones: [
			'Solicitar nota simple con acreditacion del interes legitimo referida a este expediente concreto (plantilla 01).',
			'Comprobar titularidad, descripcion, cargas, hipotecas, embargos y anotaciones preventivas.',
			'Comprobar si la finca esta inmatriculada: mucha finca rustica en La Palma, El Hierro, La Gomera e interior de Tenerife y Gran Canaria no lo esta.',
		],
		entregable: 'Nota simple y hoja de cargas',
		puerta:
			'Existe finca identificada, el causante consta como titular y las cargas no absorben el valor.',
		coste: 'Unos 9-15 € por nota simple (orientativo)',
		plazo: '1-3 dias',
		nota:
			'Esta es la primera fase que cuesta dinero y la que mas casos descarta. ' +
			'No se contacta con nadie antes de tenerla: sin finca o con cargas que ' +
			'superan el valor, no hay operacion.',
	},
	{
		estado: 'identificacion_sucesoria',
		orden: 3,
		nombre: 'Identificacion sucesoria',
		actor: ACTORES.ABOGADO,
		acciones: [
			'Pedir certificado literal de defuncion.',
			'Con el, pedir el certificado del Registro de Actos de Ultima Voluntad y el de contratos de seguro de cobertura de fallecimiento (modelo 790).',
			'Determinar si la sucesion es testada o intestada: cambia por completo quienes son los llamados.',
		],
		entregable: 'Certificados de defuncion, ultimas voluntades y seguros',
		puerta:
			'Se sabe si hay testamento y, con ello, a quien hay que dirigirse.',
		coste: 'Unos 4 € la tasa del modelo 790; defuncion, gratuita o casi',
		plazo: '1-3 semanas',
		nota:
			'El certificado de ultimas voluntades no se expide hasta 15 dias ' +
			'habiles despues del fallecimiento y exige el de defuncion. Dirigirse ' +
			'a quien no es llamado no sirve de nada y ademas es un problema de ' +
			'proteccion de datos.',
	},
	{
		estado: 'titulo_sucesorio',
		orden: 4,
		nombre: 'Titulo sucesorio',
		actor: ACTORES.NOTARIO,
		acciones: [
			'Si hay testamento: obtener copia autorizada (solo la obtienen los herederos o quien acredite interes).',
			'Si no hay testamento: acta de notoriedad de declaracion de herederos abintestato (arts. 55 y 56 Ley del Notariado).',
			'Identificar a todos los coherederos y sus cuotas.',
		],
		entregable: 'Testamento o acta de notoriedad de declaracion de herederos',
		puerta: 'Hay herederos determinados con quienes contratar.',
		coste: 'Arancel notarial; confirmar con tu notaria',
		plazo: '1-3 meses',
		bloqueante: true,
		nota:
			'Punto critico del modelo: el acta la instan los llamados a la ' +
			'herencia, no el comprador. Sin un heredero dispuesto a comparecer no ' +
			'hay titulo sucesorio. Confirma con tu notaria si en tu caso cabe ' +
			'instarla acreditando otro interes legitimo, porque de la respuesta ' +
			'depende que puedas mover el expediente por ti mismo.',
	},
	{
		estado: 'valoracion',
		orden: 5,
		nombre: 'Valoracion y pasivo',
		actor: `${ACTORES.TASADOR} + ${ACTORES.CAMPO} + ${ACTORES.FISCAL}`,
		acciones: [
			'Inspeccion fisica: estado, ocupacion, arrendatarios, accesos. Un inmueble ocupado cambia la operacion entera.',
			'Tasacion o comparables defendibles.',
			'Certificado de deuda de IBI, basura y plusvalia en el ayuntamiento o el consorcio insular.',
			'Certificado de deuda de comunidad (art. 9.1.e LPH), si hay propiedad horizontal.',
			'Cuantificar el ISD segun grupo de parentesco y comprobar si esta prescrito.',
		],
		entregable: 'Valoracion con pasivo cuantificado y oferta calculada',
		puerta: 'El neto tras pasivo e ITP es positivo y justifica el margen.',
		coste: 'Tasacion y desplazamiento; confirmar',
		plazo: '2-4 semanas',
		nota:
			'En las herencias que nadie reclama los llamados suelen ser de los ' +
			'Grupos III y IV, sin la bonificacion canaria del 99,9 % de los Grupos ' +
			'I y II. El pasivo puede superar al activo: es la causa habitual de que ' +
			'no se acepte, y hay que conocerlo antes de ofrecer nada.',
	},
	{
		estado: 'contacto_heredero',
		orden: 6,
		nombre: 'Contacto y asesoramiento',
		actor: `${ACTORES.ABOGADO} + ${ACTORES.INVERSOR}`,
		acciones: [
			'Carta postal con la informacion del art. 14 RGPD incorporada (plantilla 03). Nunca correo electronico ni llamada en frio.',
			'Explicarle sus cuatro opciones enteras, incluida la de no vender.',
			'Destacar la aceptacion a beneficio de inventario (arts. 1010 y ss. CC): responde solo hasta el valor de la herencia.',
			'Recomendarle expresamente que consulte con un abogado propio.',
			'Anotar el envio en la traza del expediente.',
		],
		entregable: 'Carta enviada y anotada; respuesta del heredero',
		puerta: 'El heredero responde y esta dispuesto a actuar.',
		coste: 'Envio postal certificado',
		plazo: '2-6 semanas',
		nota:
			'El art. 21 LSSI excluye el correo comercial no solicitado y el ' +
			'art. 66.1.b de la Ley 11/2022 la llamada comercial sin ' +
			'consentimiento. El canal limpio es el postal o la via del abogado o ' +
			'la notaria.',
	},
	{
		estado: 'requerimiento_1005',
		orden: 7,
		nombre: 'Requerimiento notarial (solo si no responde)',
		actor: ACTORES.NOTARIO,
		acciones: [
			'Acta notarial de requerimiento para que acepte o repudie en 30 dias naturales (art. 1005 CC, plantilla 02).',
			'Advertir al requerido de que el silencio produce aceptacion pura y simple, con responsabilidad por deudas.',
		],
		entregable: 'Acta de requerimiento y su resultado',
		puerta:
			'El heredero acepta, acepta a beneficio de inventario, repudia, o ' +
			'transcurren 30 dias y se entiende aceptada.',
		coste: 'Arancel notarial; confirmar',
		plazo: '30 dias mas la notificacion',
		opcional: true,
		nota:
			'Requiere acreditar la condicion de interesado. Un comprador sin ' +
			'relacion previa con la herencia puede no serlo; una via habitual es ' +
			'adquirir antes los derechos de un coheredero o un credito contra la ' +
			'herencia. Consultalo con tu abogado antes de instarlo.',
	},
	{
		estado: 'escritura',
		orden: 8,
		nombre: 'Escritura de cesion',
		actor: ACTORES.NOTARIO,
		acciones: [
			'Aceptacion de la herencia por el heredero, preferentemente a beneficio de inventario.',
			'Escritura publica de cesion de derechos hereditarios (art. 1280.4 CC).',
			'Notificar la venta a los coherederos para que empiece a correr el retracto.',
		],
		entregable: 'Escritura publica de cesion',
		puerta:
			'Escritura firmada y transcurrido el mes del retracto de coherederos ' +
			'sin ejercicio (art. 1067 CC).',
		coste: 'Arancel notarial segun valor; confirmar',
		plazo: '1 dia la firma; 1 mes el retracto',
		nota:
			'La venta de derechos hereditarios implica aceptacion tacita de la ' +
			'herencia (art. 1000.1 CC). El retracto del art. 1067 dura un mes ' +
			'desde que los coherederos conocen la venta: la notificacion es un ' +
			'paso deliberado, no algo que se improvise.',
	},
	{
		estado: 'liquidacion_fiscal',
		orden: 9,
		nombre: 'Liquidacion fiscal',
		actor: ACTORES.FISCAL,
		acciones: [
			'ISD del heredero, aunque se alegue prescripcion: hay que presentar y alegarla.',
			'Plusvalia municipal (IIVTNM) de la transmision mortis causa.',
			'ITP del cesionario: 6,5 % tipo general en Canarias, mas AJD 0,75 %.',
		],
		entregable: 'Autoliquidaciones presentadas',
		puerta: 'Presentacion acreditada ante el Registro.',
		coste: 'Los propios impuestos',
		plazo: '1-2 semanas',
		nota:
			'El art. 254 LH impide inscribir sin acreditar la presentacion de los ' +
			'impuestos. Omitir el ISD por creerlo prescrito bloquea la ' +
			'inscripcion: se presenta y se alega la prescripcion.',
	},
	{
		estado: 'inscripcion',
		orden: 10,
		nombre: 'Inscripcion registral',
		actor: ACTORES.ABOGADO,
		acciones: [
			'Presentar la cadena completa: defuncion, ultimas voluntades, titulo sucesorio, aceptacion, escritura de cesion y acreditacion fiscal.',
			'Si la finca no esta inmatriculada, expediente de dominio (arts. 203 y 205 LH).',
			'Atender la calificacion del registrador y subsanar.',
		],
		entregable: 'Inscripcion a tu favor',
		puerta: 'Finca inscrita.',
		coste: 'Arancel registral segun valor; confirmar',
		plazo: '15 dias a varios meses si hay que inmatricular',
	},
	{
		estado: 'cerrado',
		orden: 11,
		nombre: 'Cerrado',
		actor: ACTORES.INVERSOR,
		acciones: ['Archivar el expediente conservando la traza de RGPD.'],
		entregable: 'Expediente cerrado',
		puerta: '—',
		coste: '—',
		plazo: '—',
	},
];

/**
 * Via alternativa cuando no hay herederos: el Estado hereda por ley y un
 * particular no puede ser adjudicatario. La compra solo llega por subasta.
 */
export const FASES_SUBASTA = [
	{
		estado: 'seguimiento_subasta',
		orden: 1,
		nombre: 'Comparecencia en el expediente del Estado',
		actor: ACTORES.ABOGADO,
		acciones: [
			'Comparecer en el procedimiento de la Delegacion de Economia y Hacienda dentro del mes de publicacion (art. 20.6 Ley 33/2003).',
			'Conocer el inventario de bienes y los tiempos del expediente.',
		],
		entregable: 'Comparecencia y copia del inventario',
		puerta: 'Se conoce el bien y el calendario previsto.',
		plazo: 'El mes de publicacion del acuerdo',
	},
	{
		estado: 'seguimiento_subasta',
		orden: 2,
		nombre: 'Preparacion de la puja',
		actor: `${ACTORES.INVERSOR} + ${ACTORES.ABOGADO}`,
		acciones: [
			'Alta en el Portal de Subastas del BOE con certificado digital.',
			'Constituir el deposito exigido.',
			'Estudiar las cargas ANTERIORES: no se extinguen con la adjudicacion, a diferencia de la deuda que se ejecuta.',
			'Fijar precio maximo por escrito antes de que abra la puja.',
		],
		entregable: 'Alta, deposito y limite de puja fijado',
		puerta: 'Cargas anteriores asumibles y limite fijado.',
		plazo: '20 dias naturales de puja',
		nota:
			'La adjudicacion libera de la deuda ejecutada, no de las cargas ' +
			'previas. Es el error mas caro de este mercado.',
	},
	{
		estado: 'inscripcion',
		orden: 3,
		nombre: 'Adjudicacion e inscripcion',
		actor: ACTORES.ABOGADO,
		acciones: [
			'Pago del resto del precio en plazo.',
			'Obtener la certificacion o el auto de adjudicacion.',
			'Liquidar ITP y AJD e inscribir.',
		],
		entregable: 'Inscripcion a tu favor',
		puerta: 'Finca inscrita.',
		plazo: '1-3 meses',
	},
];

/** Valores validos de caso.estado, en el orden del protocolo. */
export const ESTADOS = [
	...FASES.map((f) => f.estado),
	'seguimiento_subasta',
	'descartado',
];

/**
 * Fase actual y siguiente accion de un caso.
 *
 * @param {string} estado Valor de caso.estado.
 * @param {'herederos_que_no_aceptan'|'sin_herederos_conocidos'} escenario
 */
export function siguientePaso(estado, escenario) {
	if (estado === 'descartado' || estado === 'cerrado') {
		return { fase: null, siguiente: null, terminado: true };
	}

	if (escenario === 'sin_herederos_conocidos') {
		const idx = FASES_SUBASTA.findIndex((f) => f.estado === estado);
		const fase = idx === -1 ? FASES_SUBASTA[0] : FASES_SUBASTA[idx];
		const siguiente = FASES_SUBASTA[(idx === -1 ? 0 : idx) + 1] ?? null;
		return { fase, siguiente, terminado: false, via: 'subasta' };
	}

	const idx = FASES.findIndex((f) => f.estado === estado);
	const fase = idx === -1 ? FASES[0] : FASES[idx];
	// El requerimiento del art. 1005 es opcional: solo se entra si el
	// heredero no responde, asi que no se propone como paso natural.
	let siguienteIdx = (idx === -1 ? 0 : idx) + 1;
	while (FASES[siguienteIdx]?.opcional) siguienteIdx++;

	return {
		fase,
		siguiente: FASES[siguienteIdx] ?? null,
		alternativa: FASES.find((f) => f.opcional && f.orden > fase.orden) ?? null,
		terminado: false,
		via: 'cesion',
	};
}
