/** Dos formas reales de la respuesta del sumario del BOE: niveles como
 *  arrays y niveles como objeto suelto. El parser debe soportar ambas. */

export const sumarioConArrays = {
	data: {
		sumario: {
			diario: [
				{
					seccion: [
						{
							codigo: '5',
							nombre: 'Anuncios',
							departamento: [
								{
									nombre: 'MINISTERIO DE HACIENDA',
									epigrafe: [
										{
											titulo: { texto: 'Otros anuncios oficiales' },
											item: [
												{
													identificador: 'BOE-B-2025-1',
													titulo:
														'Anuncio de la Delegacion de Economia y Hacienda de Santa Cruz de Tenerife sobre acuerdo de incoacion de procedimiento de declaracion administrativa de heredero abintestato a favor de la Administracion General del Estado',
													url_pdf: '/boe/dias/2025/09/15/pdfs/BOE-B-2025-1.pdf',
													url_html: '/diario_boe/txt.php?id=BOE-B-2025-1',
												},
											],
										},
									],
								},
							],
						},
					],
				},
			],
		},
	},
};

export const sumarioConObjetos = {
	data: {
		sumario: {
			diario: {
				seccion: {
					codigo: '5',
					nombre: 'Anuncios',
					departamento: {
						nombre: 'AYUNTAMIENTOS',
						item: {
							identificador: 'BOE-B-2025-2',
							titulo:
								'Anuncio del Ayuntamiento de Guia de Isora de notificacion por comparecencia a herederos de D. JUAN ANTONIO RODRIGUEZ MELIAN',
						},
					},
				},
			},
		},
	},
};
