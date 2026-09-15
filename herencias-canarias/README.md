# Herencias sin aceptar — Canarias

Detección, sobre boletines oficiales, de herencias que constan **sin aceptar
durante una ventana mínima de 24 meses** en las provincias de Las Palmas y
Santa Cruz de Tenerife.

## La premisa

No existe registro consultable de herencias no aceptadas. La no aceptación es
un hecho negativo, y la aceptación se formaliza ante notario: no es pública.
Desde la **Ley 15/2015**, además, la declaración de herederos abintestato es
notarial y no judicial, por lo que en España no hay nada equivalente a los
*probate dockets* estadounidenses que se puedan rastrear.

Lo que sí es público es **la huella que deja la no aceptación**. Cuando nadie
comparece, la Administración se ve obligada a dirigirse al causante fallecido
mediante fórmulas nominativas — «HEREDEROS DE …», «HERENCIA YACENTE DE …»,
«IGNORADOS HEREDEROS DE …» — y a notificar por edicto en boletín oficial al
resultar infructuosa la notificación personal (art. 112 LGT).

> Cada aparición de esas fórmulas es prueba pública de que, en esa fecha,
> nadie había aceptado la herencia.

De ahí el diseño: la señal fuerte no es la antigüedad de un edicto, sino la
**ventana entre la primera y la última aparición** del mismo causante sin que
medie un acto de cierre. Diez edictos del mismo mes son una sola campaña de
notificación; dos edictos separados 24 meses son una no aceptación sostenida y
documentada.

El embudo queda invertido respecto al modelo estadounidense, y eso es una
ventaja: cuando un caso aflora en el boletín, **la Administración ya ha hecho
la investigación de fallecimiento y titularidad, y la ha publicado**.

```
evento administrativo público  →  causante  →  ventana ≥ 24 meses  →  expediente
```

## El ancla: la fecha de fallecimiento

El criterio del negocio es «herencia no reclamada transcurridos N meses desde
el fallecimiento», y eso exige la fecha de la muerte. El Registro Civil no es
público, pero hay una vía por la que la Administración **publica el dato por
imperativo legal**: los anuncios de declaración administrativa de heredero
abintestato (art. 20 Ley 33/2003 y arts. 7 y ss. del RD 1373/2009) se publican
gratuitamente en el BOE, y su **cuerpo** contiene:

- el nombre del causante,
- su **fecha de fallecimiento**,
- el lugar del fallecimiento y su último domicilio,
- el número de expediente y la Delegación competente.

El título del anuncio no lleva nada de esto: hay que abrir el documento. Por
eso el flujo aparta estos anuncios en su propio cubo (`evento_sin_causante`),
abre el documento y extrae los campos (`src/abintestato.js`). Con la fecha de
fallecimiento en la mano, `src/plazos.js` calcula:

| Plazo | Base |
| --- | --- |
| Meses desde el fallecimiento y si cumple el criterio | — |
| Fin del plazo de presentación del ISD y su prórroga | art. 67 LGT y normativa del ISD |
| Prescripción estimada del ISD | art. 66 LGT (4 años) |
| Prescripción de la plusvalía municipal | ídem |
| Fechas de usucapión ordinaria y extraordinaria por un tercero | arts. 1957 y 1959 CC |
| Prescripción de la acción de petición de herencia | 30 años |

Para los casos sin anuncio de abintestato la fecha no consta, y el expediente
lo dice expresamente: hay que pedir el certificado de defunción. **Medir la
ventana entre edictos es un indicio; la fecha de fallecimiento es el
criterio.**

## Los dos escenarios, que no son el mismo negocio

El sistema los separa porque las vías son incompatibles:

**Sin herederos conocidos.** Si no hay herederos hasta el cuarto grado hereda
la Administración General del Estado por ley (arts. 956-958 CC). **Un
particular no puede ser adjudicatario**: no existe mecanismo para reclamar una
herencia vacante. La única vía es seguir el expediente del Estado y pujar
cuando enajene. La «adjudicación» a un privado solo existe en subasta.

**Herederos que existen y no han aceptado.** Aquí sí hay operación directa, y
es la mayoritaria. Se localiza a los llamados, se les asesora y se les compran
sus derechos en escritura pública. El sistema genera para cada caso las cuatro
opciones que hay que explicarles:

| Opción | Consecuencia |
| --- | --- |
| Renuncia (arts. 1008-1009 CC) | No recibe nada, no responde de nada |
| Aceptación pura y simple (art. 1003 CC) | Responde de las deudas con su patrimonio |
| **Aceptación a beneficio de inventario (arts. 1010 y ss. CC)** | Responde **solo hasta el valor de la herencia** |
| **Cesión onerosa de derechos (arts. 1000.1, 1067, 1280.4 CC)** | Vende su posición y cobra |

La tercera es la que resuelve la mayoría de los casos, y casi nadie la conoce:
el heredero no ha aceptado **por miedo al pasivo**, y el beneficio de
inventario elimina ese miedo. Ahí está el valor real que se le aporta, y es lo
que hace la operación defendible.

## El expediente

`bin/dossier.mjs` genera por caso un documento en Markdown que separa tres
cosas que conviene no mezclar:

1. **lo que consta** en fuente pública, con trazabilidad al anuncio de origen;
2. **lo que falta**, con la vía legal concreta para pedirlo y quién lo pide —
   diez diligencias, siete imprescindibles: nota simple, certificado de
   defunción, últimas voluntades, seguros de fallecimiento, acta de notoriedad
   de declaración de herederos, certificación catastral, deuda local, deuda de
   comunidad, inspección física y tasación;
3. **la valoración**, que descuenta el pasivo y el ITP antes de proponer
   oferta, y avisa cuando el pasivo absorbe el inmueble.

```bash
node bin/dossier.mjs --casos data/casos.json --abintestato data/abintestato.json \
                     --valores data/valores.json --salida data/expedientes
```

Los importes de la valoración **no se estiman**. En una herencia sin aceptar el
pasivo es el dato que decide, y adivinarlo produce ofertas que no se sostienen
ante una tasación. Se aportan en `--valores` conforme los confirme el asesor.

## Plantillas de documentos

En `plantillas/`, borradores para que los adapte el letrado:

1. **`01-solicitud-nota-simple.md`** — solicitud de publicidad formal con
   acreditación del interés legítimo (arts. 221 y 222.6 LH, art. 332 RH). La
   finalidad hay que concretarla: la prospección comercial no es interés
   legítimo y el registrador la deniega.
2. **`02-requerimiento-art-1005-cc.md`** — datos para el acta notarial de
   requerimiento de aceptación o repudiación. Incluye la advertencia que hay
   que trasladar al requerido: el silencio produce aceptación **pura y
   simple**, con responsabilidad por deudas. Ocultárselo expondría la
   operación a impugnación.
3. **`03-carta-primer-contacto.md`** — carta postal con la información del
   art. 14 RGPD incorporada, la explicación de sus cuatro opciones y la
   recomendación expresa de que consulte con un abogado propio.

## Qué detecta y con qué certeza

| Tipo de acto | Peso | Qué acredita |
|---|---|---|
| `ABINTESTATO_INCOACION` | 1,00 | El Estado abrió expediente por no haber comparecido heredero alguno (art. 20 Ley 33/2003). Certeza máxima |
| `SUBASTA` | 0,90 | Enajenación forzosa de inmueble ya identificado |
| `EMBARGO` | 0,85 | Traba sobre inmueble concreto. Antesala de la subasta |
| `NOTIF_COMPARECENCIA` | 0,80 | Notificación por edicto al fracasar la personal (art. 112 LGT) |
| `APREMIO` | 0,80 | Deuda impagada en vía ejecutiva |
| `JUDICIAL_YACENTE` | 0,75 | Procedimiento dirigido contra la herencia yacente |
| `DISCIPLINA_URBANISTICA` | 0,60 | Ruina u orden de ejecución. Indicio de abandono |

`ABINTESTATO_RESOLUCION` **cierra** el caso: los bienes ya se adjudicaron al
Estado y la vía pasa a ser la puja en su enajenación posterior.

Canarias carece de derecho civil propio, así que rige el Código Civil común y
la sucesión intestada sin herederos hasta el cuarto grado corresponde a la
**Administración General del Estado** (arts. 956-958 CC), no a la Comunidad
Autónoma. Los órganos competentes son las Delegaciones de Economía y Hacienda
de cada provincia.

## Qué NO hace

Esto importa más que lo anterior. El sistema **no**:

- **acredita titularidad.** Eso exige nota simple del Registro de la
  Propiedad, y el registrador debe calificar el interés legítimo
  (art. 222.6 LH y art. 332 RH). La DGSJFP ha denegado reiteradamente la
  publicidad formal solicitada para prospección comercial o estudio de
  mercado: no hay atajo ni API masiva;
- **confirma el fallecimiento.** El Registro Civil no es público y la
  certificación exige interés legítimo. Lo que el sistema tiene es el
  reconocimiento implícito de la propia Administración;
- **identifica herederos ni sus domicilios.** El padrón está protegido y el
  titular catastral es dato protegido que requiere certificado X.509 y
  habilitación;
- **valora cargas, arrendamientos ni ocupación.** Requieren nota simple e
  inspección física.

Y sobre todo **no permite adquirir una herencia vacante**: sin herederos
hereda el Estado por ley y un particular no puede ser adjudicatario. Esa vía
es siempre la subasta.

El flujo termina, por diseño, en una **puerta manual**. A partir de ahí el
trabajo es del despacho, caso por caso y con interés legítimo acreditado.

## Obligaciones al usar esto

- **Datos de fallecidos**: fuera del RGPD (Considerando 27; art. 3 LOPDGDD).
- **Datos de herederos vivos** que aparezcan en los edictos: sí protegidos.
  Necesitas base jurídica del **art. 6.1.f RGPD** con ponderación documentada,
  y cumplir el **deber de información del art. 14 RGPD en el plazo de un mes**
  desde la obtención. La tabla `traza_rgpd` existe para dejar esa huella.
- **«Fuente accesible al público» ya no es un concepto jurídico**: lo eliminó
  el RGPD. Un boletín oficial no habilita cualquier reutilización comercial.
- **Canal de contacto.** El art. 21 LSSI prohíbe el email comercial no
  solicitado y el art. 66.1.b de la Ley 11/2022 exige consentimiento para las
  llamadas comerciales. El contacto con el heredero debe ser **postal, o a
  través de abogado o notaría**. Nunca email ni llamada en frío.
- **Derecho *sui generis* de bases de datos** (art. 133 TRLPI): no extraigas
  masivamente de registradores.org, portales de esquelas o portales
  inmobiliarios, aunque cada dato suelto sea público.

## Dos apuntes jurídicos que cambian la economía del caso

**La interpellatio in iure (art. 1005 CC).** Cualquier interesado puede
requerir notarialmente al llamado a la herencia para que acepte o repudie en
**30 días naturales**; el silencio se entiende como **aceptación pura y
simple**. Es la herramienta que convierte una herencia dormida en un derecho
transmisible. Consúltalo con tu abogado: suele ser el paso que desatasca el
expediente.

**El retracto de coherederos (art. 1067 CC).** Si compras los derechos a un
coheredero, los demás pueden retraer en **un mes** desde que conocen la venta.
Planifica la notificación, no la improvises.

**Prescripción del ISD.** El campo `revisar_prescripcion_isd` se activa a los
54 meses (6 meses de plazo de autoliquidación + 4 años de prescripción,
arts. 66-67 LGT) **y solo cuando todos los actos observados son de tributos
locales** — IBI, plusvalía, basura. El motivo: la interrupción de la
prescripción opera por tributo y por administración (art. 68 LGT), así que un
apremio municipal de IBI no interrumpe el ISD, que gestiona la Comunidad
Autónoma. Es la diferencia entre un caso viable y uno con un pasivo que supera
al activo, porque en las herencias que nadie reclama los llamados suelen ser
de los Grupos III y IV, sin la bonificación canaria del 99,9% de los Grupos I
y II. Confírmalo siempre con tu asesor: es una señal, no un dictamen.

En el lado del comprador: **ITP del 6,5%** (tipo general en Canarias) más AJD
del 0,75%, con tipos reducidos según perfil y destino del inmueble.

## Del caso a la compra

`PROTOCOLO.md` es el procedimiento operativo: once fases, con quién actúa, qué
documento produce cada una y qué condición hay que cumplir para pasar a la
siguiente. Los estados coinciden con `caso.estado` en la base de datos y con
`src/protocolo.js`, de modo que **el expediente de cada caso dice siempre qué
toca hacer ahora** y quién lo hace.

Incluye las cinco preguntas que hay que llevar a la primera reunión con el
abogado y el notario. La primera condiciona el modelo entero: la declaración de
herederos la instan los llamados a la herencia, no el comprador, así que sin un
heredero dispuesto a comparecer no hay título sucesorio y no hay nada que
comprar.

Tres restricciones estructurales que el protocolo hace explícitas:

- el título sucesorio depende de la voluntad de un heredero (art. 55 Ley del
  Notariado);
- el Registro no inscribe sin acreditar la presentación del ISD (art. 254 LH),
  **también cuando está prescrito**: se presenta y se alega la prescripción;
- en subasta, las cargas **anteriores** no se extinguen con la adjudicación.

## Puesta en marcha

```bash
# 1. Esquema de datos
psql "$DATABASE_URL" -f schema.sql

# 2. Corpus histórico. Sin historia no hay ventana que medir.
#    ~2.400 sumarios; con la pausa por defecto, unas 50 minutos.
#    La caché en disco hace gratis cualquier re-ejecución.
node bin/backfill.mjs --desde 2019-01-01 --hasta "$(date +%F)" --meses 24

# 3. Revisa el volumen real antes de automatizar nada
head -30 data/casos.csv

# 4. Importa el flujo diario en n8n
#    n8n/workflow-herencias-canarias.json
```

En n8n hay que configurar la credencial de Postgres en los cuatro nodos de
base de datos y, si quieres aviso, enganchar un nodo Email, Telegram o Slack
detrás de «Informe». La zona horaria del flujo es `Atlantic/Canary`.

## Calibración

Lo primero es **medir el volumen real**, no suponerlo. Ejecuta el backfill y
mira `data/casos.csv` antes de decidir umbrales. Después:

- `MESES_MINIMOS` en el nodo «Detectar persistentes» (por defecto 24): subirlo
  reduce volumen y eleva certeza.
- El umbral de aviso en el nodo «Solo prioritarios» (por defecto 60 puntos):
  bájalo durante la calibración para ver qué descarta.
- `data/sin-causante.json` y la tabla `evento_sin_causante` recogen los
  anuncios con rastro de herencia cuyo causante va en el cuerpo del PDF y no
  en el título. **Son los de más valor** — ahí están los abintestatos — y solo
  requieren abrir el documento. No los ignores.

## Extensiones pendientes

El BOE es la fuente con API oficial, pero no la única ni la más rica para
Canarias. Por orden de valor:

1. **Alertas del Portal de Subastas del BOE** por provincia y tipo de bien.
   `subastas.boe.es` **no tiene API oficial** y su HTML cambia; suscríbete a
   las alertas y ábrelas con un nodo IMAP. Es más robusto que raspar.
2. **BOP de Las Palmas** y **BOP de Santa Cruz de Tenerife**: los edictos
   municipales de recaudación no siempre llegan al BOE.
3. **Consorcio de Tributos de Tenerife** y servicios de recaudación insulares.
4. **Página de Abintestatos del Ministerio de Hacienda**, por provincia.
5. **Servicios web libres del Catastro** para enriquecer con superficie, uso,
   año y geometría a partir de la referencia catastral. Recuerda: el titular
   es dato protegido y no viene por ahí.

## Estructura

```
src/tiempo.js          Constantes y aritmética de meses compartidas
src/normalize.js       Normalización y clave de agrupación por nombre
src/patterns.js        Detección de fórmulas de herencia sin aceptar
src/geo-canarias.js    88 municipios, 7 islas, 2 provincias
src/classify.js        Tipo de acto y vía de adquisición aplicable
src/parse-sumario.js   Lectura del sumario del BOE (tolerante a su esquema)
src/pipeline.js        Anuncio en bruto → evento indexable
src/persistence.js     Detector de la ventana ≥ 24 meses entre edictos
src/score.js           Priorización de casos
src/html-a-texto.js    Cuerpo del anuncio desde su HTML
src/fechas-es.js       Fechas en castellano administrativo
src/abintestato.js     Causante, FECHA DE FALLECIMIENTO, domicilio, expediente
src/plazos.js          Plazos anclados en el fallecimiento (ISD, usucapión)
src/dossier.js         Diligencias, opciones del heredero y valoración
src/protocolo.js       Fases de la adquisición, actores y puertas de fase
src/dossier-markdown.js Presentación del expediente
bin/backfill.mjs       Corpus histórico con caché en disco
bin/dossier.mjs        Genera los expedientes en Markdown
bin/build-workflow.mjs Inyecta src/ en los nodos Code del workflow
n8n/                   Plantilla y workflow generado (15 nodos)
plantillas/            Borradores de los tres documentos legales
schema.sql             Postgres: eventos, abintestatos, casos y traza RGPD
PROTOCOLO.md           Procedimiento operativo de adquisición
test/                  76 tests (node:test, sin dependencias)
```

`src/` es la única fuente de verdad. Los nodos Code del workflow se generan:

```bash
npm test               # 76 tests
npm run build:workflow # regenera n8n/workflow-herencias-canarias.json
```

## Advertencia

Ninguna salida de este sistema acredita titularidad, fallecimiento ni derecho
sucesorio alguno. Es un sistema de priorización de trabajo para un despacho,
no una fuente de verdad registral. Toda actuación sobre un caso concreto
requiere nota simple con interés legítimo acreditado, y la dirección del
abogado de sucesiones y de la notaría.
