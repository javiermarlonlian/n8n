/**
 * Expediente por caso: lo que consta, lo que falta y como obtenerlo.
 *
 * El sistema no acredita titularidad ni fallecimiento; lo que hace es dejar
 * el trabajo del despacho preparado. Este modulo separa con claridad tres
 * cosas que conviene no mezclar nunca:
 *
 *   1. lo que consta en fuente publica, con su trazabilidad al anuncio;
 *   2. lo que falta, con la via legal concreta para pedirlo y quien lo pide;
 *   3. lo que solo puede decidir el abogado o el asesor fiscal.
 */

import { calcularPlazos } from './plazos.js';
import { TIPOS } from './classify.js';
import { siguientePaso } from './protocolo.js';

/**
 * Diligencias que no se pueden automatizar. El acceso a cada una esta
 * condicionado por su propia norma, y ese es el motivo por el que el flujo
 * termina aqui y sigue una persona.
 */
export const DILIGENCIAS = [
	{
		id: 'nota_simple',
		nombre: 'Nota simple del Registro de la Propiedad',
		base: 'art. 222.6 Ley Hipotecaria y art. 332 Reglamento Hipotecario',
		quien: 'Abogado, acreditando interes legitimo',
		aporta: 'Titularidad, descripcion de finca, cargas, hipotecas y anotaciones',
		nota:
			'El registrador califica el interes legitimo. La prospeccion comercial ' +
			'no lo es: la solicitud debe ir referida a un expediente concreto.',
		imprescindible: true,
	},
	{
		id: 'certificado_defuncion',
		nombre: 'Certificado literal de defuncion',
		base: 'Ley 20/2011 del Registro Civil',
		quien: 'Abogado o interesado con interes legitimo',
		aporta: 'Fecha y lugar del fallecimiento; confirma el dato del anuncio',
		nota: 'Necesario para pedir el certificado de ultimas voluntades.',
		imprescindible: true,
	},
	{
		id: 'ultimas_voluntades',
		nombre: 'Certificado del Registro de Actos de Ultima Voluntad',
		base: 'Anexo II del Reglamento Notarial; modelo 790',
		quien: 'Abogado o notaria',
		aporta: 'Si hay testamento y ante que notario se otorgo',
		nota:
			'Requiere certificado de defuncion y no se expide hasta 15 dias ' +
			'habiles despues del fallecimiento. Decide si la sucesion es ' +
			'testada o intestada, lo que cambia quienes son los llamados.',
		imprescindible: true,
	},
	{
		id: 'seguros_fallecimiento',
		nombre: 'Certificado de contratos de seguro de cobertura de fallecimiento',
		base: 'Ley 20/2005; modelo 790',
		quien: 'Abogado o notaria',
		aporta: 'Seguros de vida que pudieran formar parte del caudal',
		nota: 'Se pide junto al de ultimas voluntades. Barato y a veces decisivo.',
		imprescindible: false,
	},
	{
		id: 'declaracion_herederos',
		nombre: 'Acta de notoriedad de declaracion de herederos abintestato',
		base: 'arts. 55 y 56 Ley del Notariado, tras la Ley 15/2015',
		quien: 'Notaria',
		aporta: 'Determinacion de quienes son los herederos',
		nota:
			'Es notarial, no judicial. Sin ella no hay con quien contratar la ' +
			'cesion de derechos.',
		imprescindible: true,
	},
	{
		id: 'catastro',
		nombre: 'Certificacion catastral descriptiva y grafica',
		base: 'Texto refundido de la Ley del Catastro Inmobiliario',
		quien: 'Automatizable en su parte no protegida',
		aporta: 'Superficie, uso, ano de construccion y geometria de la parcela',
		nota:
			'El titular catastral es dato protegido y exige certificado y ' +
			'habilitacion: no viene por esta via.',
		imprescindible: false,
	},
	{
		id: 'deuda_local',
		nombre: 'Certificado de deuda de IBI, basura y plusvalia',
		base: 'Ley General Tributaria; ordenanzas municipales',
		quien: 'Ayuntamiento o consorcio insular de tributos',
		aporta: 'Pasivo tributario local acumulado con recargos e intereses',
		nota:
			'En una herencia sin aceptar el pasivo puede superar el valor del ' +
			'inmueble. Es la primera cifra que hay que conocer.',
		imprescindible: true,
	},
	{
		id: 'deuda_comunidad',
		nombre: 'Certificado de deuda con la comunidad de propietarios',
		base: 'art. 9.1.e Ley de Propiedad Horizontal',
		quien: 'Administrador de fincas',
		aporta: 'Cuotas impagadas, que afectan al adquirente',
		nota: 'Solo aplica a inmuebles en regimen de propiedad horizontal.',
		imprescindible: false,
	},
	{
		id: 'inspeccion',
		nombre: 'Inspeccion fisica del inmueble',
		base: '—',
		quien: 'Persona en destino',
		aporta: 'Estado de conservacion, ocupacion, arrendatarios, accesos',
		nota:
			'Nada de esto consta en ninguna fuente documental. Un inmueble ' +
			'ocupado cambia por completo la valoracion.',
		imprescindible: true,
	},
	{
		id: 'tasacion',
		nombre: 'Tasacion o valoracion comparativa',
		base: 'Orden ECO/805/2003 si se requiere tasacion homologada',
		quien: 'Tasador',
		aporta: 'Valor de mercado defendible',
		nota:
			'Necesaria para que la oferta al heredero sea justificable. Sin ella ' +
			'la operacion es atacable por lesion o por aprovechamiento.',
		imprescindible: true,
	},
];

/**
 * Opciones reales del heredero que no ha aceptado. Es el nucleo del
 * asesoramiento que se le ofrece: en la mayoria de los casos no ha aceptado
 * por miedo al pasivo, y desconoce que existe una via intermedia.
 */
export const OPCIONES_HEREDERO = [
	{
		id: 'renuncia',
		nombre: 'Renuncia pura y simple',
		base: 'arts. 1008 y 1009 CC',
		consecuencia:
			'No recibe nada y no responde de nada. La herencia pasa al ' +
			'siguiente llamado y, agotados los grados, al Estado.',
		cuandoConviene:
			'Solo si el pasivo supera con certeza al activo y no hay interes en ' +
			'el inmueble.',
	},
	{
		id: 'aceptacion_pura',
		nombre: 'Aceptacion pura y simple',
		base: 'art. 1003 CC',
		consecuencia:
			'Adquiere los bienes pero responde de las deudas tambien con su ' +
			'patrimonio personal.',
		cuandoConviene: 'Cuando el activo supera claramente al pasivo y esta verificado.',
	},
	{
		id: 'beneficio_inventario',
		nombre: 'Aceptacion a beneficio de inventario',
		base: 'arts. 1010 a 1034 CC',
		consecuencia:
			'Adquiere sin responder con su patrimonio personal: el limite es el ' +
			'valor de la herencia. Se pagan las deudas con el caudal y el ' +
			'sobrante queda para el heredero.',
		cuandoConviene:
			'Es la via que resuelve la mayoria de los casos: el heredero teme el ' +
			'pasivo y por eso no acepta. Con el beneficio de inventario puede ' +
			'aceptar, vender y quedarse el remanente sin arriesgar nada propio.',
		destacada: true,
	},
	{
		id: 'cesion_onerosa',
		nombre: 'Cesion onerosa de derechos hereditarios',
		base: 'arts. 1000.1, 1067 y 1280.4 CC',
		consecuencia:
			'Vende su derecho. La venta implica aceptacion tacita (art. 1000.1), ' +
			'exige escritura publica y abre el retracto de coherederos de un mes ' +
			'del art. 1067.',
		cuandoConviene:
			'Cuando el heredero quiere liquidez inmediata y no quiere tramitar ' +
			'nada. Es la operacion habitual del inversor.',
		destacada: true,
	},
];

/**
 * Valoracion del caso desde el pasivo hacia arriba.
 *
 * Deliberadamente no trae tipos ni cuotas por defecto: en una herencia sin
 * aceptar el pasivo es el dato que decide, y estimarlo a ciegas produce
 * ofertas que luego no se sostienen. Los importes los aporta el asesor.
 *
 * @param {object} p
 * @param {number} p.valorInmueble     Tasacion o comparables.
 * @param {number} [p.isd]             Cuota mas recargos e intereses.
 * @param {number} [p.plusvalia]       IIVTNM mortis causa.
 * @param {number} [p.deudaLocal]      IBI, basura y otros tributos locales.
 * @param {number} [p.deudaComunidad]
 * @param {number} [p.otrasCargas]     Hipotecas, embargos, anotaciones.
 * @param {number} [p.costesExpediente] Notaria, registro, abogado, gestoria.
 * @param {number} [p.itpTipo]         Tipo de ITP aplicable. Canarias: 0.065 general.
 * @param {number} [p.margenObjetivo]  Margen del inversor sobre el valor. 0.25 por defecto.
 */
export function valorar(p) {
	const valor = Number(p.valorInmueble) || 0;
	const pasivo =
		(Number(p.isd) || 0) +
		(Number(p.plusvalia) || 0) +
		(Number(p.deudaLocal) || 0) +
		(Number(p.deudaComunidad) || 0) +
		(Number(p.otrasCargas) || 0) +
		(Number(p.costesExpediente) || 0);

	const itpTipo = p.itpTipo ?? 0.065;
	const margen = p.margenObjetivo ?? 0.25;

	// El ITP lo paga el cesionario sobre lo que adquiere, no sobre el valor
	// bruto del inmueble; se aproxima sobre el neto disponible.
	const netoAntesDeItp = valor - pasivo;
	const itp = Math.max(0, netoAntesDeItp) * itpTipo;
	const neto = netoAntesDeItp - itp;

	const ofertaMaxima = Math.max(0, neto);
	const ofertaSugerida = Math.max(0, neto * (1 - margen));

	return {
		valorInmueble: valor,
		pasivoTotal: Math.round(pasivo),
		itpEstimado: Math.round(itp),
		netoDisponible: Math.round(neto),
		ofertaMaxima: Math.round(ofertaMaxima),
		ofertaSugerida: Math.round(ofertaSugerida),
		viable: neto > 0,
		advertencia:
			neto <= 0
				? 'El pasivo absorbe el valor del inmueble. Con estas cifras la ' +
					'unica salida razonable para el heredero es la renuncia, y para ' +
					'el inversor no hay operacion.'
				: '',
	};
}

/**
 * Monta el expediente de un caso.
 *
 * @param {object} caso        Salida de detectarPersistentes() mas puntuar().
 * @param {object} [abintestato] Salida de leerAbintestato(), si la hay.
 * @param {{ahora?: Date, mesesCriterio?: number, estado?: string}} [opciones]
 *        estado: valor de caso.estado, para situar el expediente en el
 *        protocolo y decir que toca hacer. Por defecto 'nuevo'.
 */
export function construirDossier(caso, abintestato = null, opciones = {}) {
	const fechaFallecimiento = abintestato?.fechaFallecimiento ?? '';

	// Si algun acto proviene de la administracion competente del ISD, su
	// prescripcion se ha interrumpido y no cabe presumirla.
	const actosDeAdministracionDelIsd = (caso.eventos ?? []).some((e) =>
		/SUCESIONES|DONACIONES|ISD|AGENCIA\s+TRIBUTARIA\s+CANARIA|HACIENDA\s+CANARIA/i.test(
			e.titulo ?? '',
		),
	);

	const plazos = calcularPlazos(fechaFallecimiento, {
		ahora: opciones.ahora,
		mesesCriterio: opciones.mesesCriterio ?? 24,
		actosDeAdministracionDelIsd,
	});

	const tipoPrincipal = (caso.tipos ?? [])
		.map((t) => ({ t, peso: TIPOS[t]?.peso ?? 0 }))
		.sort((a, b) => b.peso - a.peso)[0]?.t;

	const sinHerederos = (caso.tipos ?? []).some((t) => t.startsWith('ABINTESTATO'));
	const escenario = sinHerederos
		? 'sin_herederos_conocidos'
		: 'herederos_que_no_aceptan';

	const paso = siguientePaso(caso.estado ?? opciones.estado ?? 'nuevo', escenario);

	return {
		clave: caso.clave,
		causante: caso.causante,
		puntos: caso.puntos ?? null,

		constatado: {
			fechaFallecimiento: fechaFallecimiento || null,
			documento: abintestato?.documento || null,
			lugarFallecimiento: abintestato?.lugarFallecimiento || null,
			ultimoDomicilio: abintestato?.ultimoDomicilio || null,
			expedienteAbintestato: abintestato?.expediente || null,
			delegacion: abintestato?.delegacion || null,
			provincia: caso.provincia || abintestato?.provincia || null,
			isla: caso.isla || abintestato?.isla || null,
			municipio: caso.municipio || abintestato?.municipio || null,
			primeraAparicion: caso.primeraAparicion,
			ultimaAparicion: caso.ultimaAparicion,
			ventanaMeses: caso.ventanaMeses,
			numEventos: caso.numEventos,
			tipos: caso.tipos,
			trazabilidad: (caso.eventos ?? []).map((e) => ({
				id: e.id,
				fecha: e.fecha,
				tipo: e.tipo,
				url: e.url,
			})),
		},

		plazos,

		escenario,
		protocolo: paso,

		via: sinHerederos
			? {
					titulo: 'Compra al Estado en enajenacion posterior',
					detalle:
						'Sin herederos hasta el cuarto grado hereda la Administracion ' +
						'General del Estado por ley (arts. 956-958 CC). Un particular no ' +
						'puede ser adjudicatario: la unica via es seguir el expediente y ' +
						'pujar cuando el Estado enajene. Conviene comparecer en el ' +
						'expediente para conocer sus tiempos.',
				}
			: {
					titulo: TIPOS[tipoPrincipal]?.via ?? 'Cesion de derechos hereditarios',
					detalle:
						'Localizar a los llamados, ofrecerles asesoramiento sobre sus ' +
						'opciones y adquirir sus derechos en escritura publica. Si no ' +
						'responden, valorar el requerimiento notarial del art. 1005 CC.',
				},

		diligencias: DILIGENCIAS.map((d) => ({ ...d, estado: 'pendiente' })),
		opcionesDelHeredero: sinHerederos ? [] : OPCIONES_HEREDERO,

		limites: [
			'Ningun dato de este expediente acredita titularidad: hace falta nota ' +
				'simple con interes legitimo acreditado (art. 222.6 LH).',
			'La identidad de los herederos no consta y no puede deducirse de las ' +
				'fuentes usadas; la determina la notaria por acta de notoriedad.',
			'El contacto con el heredero debe ser postal o via abogado o notaria: ' +
				'el art. 21 LSSI y el art. 66.1.b de la Ley 11/2022 excluyen el ' +
				'correo y la llamada comercial no solicitados.',
			'Antes del primer contacto hay que cumplir el deber de informacion del ' +
				'art. 14 RGPD y anotarlo en la traza del expediente.',
		],
	};
}
