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
src/normalize.js      Normalización y clave de agrupación por nombre
src/patterns.js       Detección de fórmulas de herencia sin aceptar
src/geo-canarias.js   88 municipios, 7 islas, 2 provincias
src/classify.js       Tipo de acto y vía de adquisición aplicable
src/parse-sumario.js  Lectura del sumario del BOE (tolerante a su esquema)
src/pipeline.js       Anuncio en bruto → evento indexable
src/persistence.js    Detector de la ventana ≥ 24 meses
src/score.js          Priorización de casos
bin/backfill.mjs      Corpus histórico con caché en disco
bin/build-workflow.mjs Inyecta src/ en los nodos Code del workflow
n8n/                  Plantilla y workflow generado
schema.sql            Postgres: eventos, casos y traza RGPD
test/                 29 tests (node:test, sin dependencias)
```

`src/` es la única fuente de verdad. Los nodos Code del workflow se generan:

```bash
npm test               # 29 tests
npm run build:workflow # regenera n8n/workflow-herencias-canarias.json
```

## Advertencia

Ninguna salida de este sistema acredita titularidad, fallecimiento ni derecho
sucesorio alguno. Es un sistema de priorización de trabajo para un despacho,
no una fuente de verdad registral. Toda actuación sobre un caso concreto
requiere nota simple con interés legítimo acreditado, y la dirección del
abogado de sucesiones y de la notaría.
