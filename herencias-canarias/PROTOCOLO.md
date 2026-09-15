# Protocolo de adquisición

Cómo pasa un caso de detectado a inmueble inscrito, y qué hace cada uno de los
tres en cada paso. Las fases coinciden con los valores de `caso.estado` en la
base de datos y con `src/protocolo.js`, de modo que el expediente de cada caso
dice siempre qué toca hacer.

---

## Antes de nada: las tres cosas que hacen descarrilar estas operaciones

**1. El título sucesorio lo instan los llamados, no el comprador.**
La declaración de herederos abintestato es un acta de notoriedad notarial y,
conforme al art. 55 de la Ley del Notariado, la instan quienes se consideren
con derecho a suceder. Sin un heredero dispuesto a comparecer **no hay título
sucesorio y no hay nada que comprar**. Tu modelo de negocio consiste en
convencerle y financiarle el expediente, no en tramitarlo por tu cuenta.
Es la primera pregunta para tu notario.

**2. El Registro no inscribe sin acreditar la presentación del ISD.**
El art. 254 de la Ley Hipotecaria lo impide. Y esto vale **también cuando el
ISD está prescrito**: hay que presentar la autoliquidación y alegar la
prescripción, no omitirla. Dar por bueno «está prescrito, no presento» bloquea
la inscripción al final del proceso, cuando ya has gastado todo.

**3. En subasta, las cargas anteriores no se extinguen.**
La adjudicación libera de la deuda que se ejecuta, no de las cargas previas.
Es el error más caro de este mercado.

---

## Las dos vías, que no son el mismo negocio

| | Sin herederos conocidos | Herederos que no aceptan |
|---|---|---|
| Quién es el titular del derecho | La Administración General del Estado, por ley (arts. 956-958 CC) | Los llamados a la herencia |
| ¿Puedes adquirir directamente? | **No.** Un particular no puede ser adjudicatario de una herencia vacante | Sí, por cesión de derechos |
| Vía | Comparecer en el expediente y **pujar** cuando el Estado enajene | Localizar, asesorar y comprar en escritura pública |
| Plazo típico | Años, marcado por el Estado | 4-9 meses, marcado por ti |
| Dónde está el volumen | Pocos casos al año en Canarias | La mayoría |

---

## Vía principal: cesión de derechos hereditarios

### Fase 1 — Cribado documental · *tú*

Leer el expediente generado y comprobar municipio, isla y tipo de acto.
Descartar sin más trámite lo que no encaje.

**Puerta:** supera el umbral de meses y está en un municipio de interés.
**Coste:** ninguno. **Plazo:** minutos.

### Fase 2 — Verificación registral · *abogado*

Nota simple con acreditación del interés legítimo, referida a **este**
expediente (plantilla 01). Comprobar titularidad, cargas, hipotecas, embargos y
anotaciones. Comprobar si la finca está inmatriculada — mucha finca rústica en
La Palma, El Hierro, La Gomera e interior de Tenerife y Gran Canaria no lo está.

**Puerta:** existe finca, el causante consta como titular y las cargas no
absorben el valor.
**Coste:** unos 9-15 € por nota simple *(orientativo)*. **Plazo:** 1-3 días.

> Primera fase que cuesta dinero y la que más casos descarta. **No se contacta
> con nadie antes de tenerla.**

### Fase 3 — Identificación sucesoria · *abogado*

Certificado literal de defunción. Con él, certificado del Registro de Actos de
Última Voluntad y de contratos de seguro de cobertura de fallecimiento (modelo
790). Determinar si la sucesión es testada o intestada.

**Puerta:** se sabe si hay testamento y a quién hay que dirigirse.
**Coste:** unos 4 € la tasa del 790. **Plazo:** 1-3 semanas.

> Últimas voluntades no se expide hasta 15 días hábiles después del
> fallecimiento y exige el de defunción. Dirigirse a quien no es llamado no
> sirve de nada y además es un problema de protección de datos.

### Fase 4 — Título sucesorio · *notaría* ⚠ **bloqueante**

Con testamento: copia autorizada. Sin testamento: acta de notoriedad de
declaración de herederos (arts. 55-56 Ley del Notariado). Identificar a **todos**
los coherederos y sus cuotas.

**Puerta:** hay herederos determinados con quienes contratar.
**Coste:** arancel notarial, a confirmar. **Plazo:** 1-3 meses.

> Aquí se decide si la operación existe. Ver advertencia 1.

### Fase 5 — Valoración y pasivo · *tasador + persona en destino + asesor fiscal*

Inspección física (estado, ocupación, arrendatarios, accesos). Tasación o
comparables. Certificado de deuda de IBI, basura y plusvalía. Certificado de
deuda de comunidad (art. 9.1.e LPH). Cuantificar el ISD según grupo de
parentesco y comprobar prescripción.

**Puerta:** el neto tras pasivo e ITP es positivo y justifica el margen.
**Plazo:** 2-4 semanas.

> En las herencias que nadie reclama los llamados suelen ser de los **Grupos III
> y IV**, sin la bonificación canaria del 99,9 % de los Grupos I y II. El pasivo
> puede superar al activo: es la causa habitual de que no se acepte.

### Fase 6 — Contacto y asesoramiento · *abogado + tú*

Carta **postal** con la información del art. 14 RGPD (plantilla 03). Nunca
correo electrónico ni llamada en frío: art. 21 LSSI y art. 66.1.b de la Ley
11/2022. Explicarle sus cuatro opciones enteras, incluida la de no vender.
Destacar la **aceptación a beneficio de inventario** (arts. 1010 y ss. CC).
Recomendarle que consulte con un abogado propio. Anotar el envío en la traza.

**Puerta:** responde y está dispuesto a actuar. **Plazo:** 2-6 semanas.

### Fase 7 — Requerimiento notarial · *notaría* · **solo si no responde**

Acta de requerimiento para que acepte o repudie en **30 días naturales**
(art. 1005 CC, plantilla 02), advirtiéndole de que el silencio produce
aceptación **pura y simple**, con responsabilidad por deudas.

> Requiere acreditar la condición de interesado. Un comprador sin relación
> previa con la herencia puede no serlo; una vía habitual es adquirir antes los
> derechos de un coheredero o un crédito contra la herencia. **Consúltalo con
> tu abogado antes de instarlo.**

### Fase 8 — Escritura de cesión · *notaría*

Aceptación de la herencia, preferentemente a beneficio de inventario. Escritura
pública de cesión de derechos hereditarios (art. 1280.4 CC). **Notificar la
venta a los coherederos** para que empiece a correr el retracto.

**Puerta:** escritura firmada y transcurrido el mes del retracto (art. 1067 CC).
**Plazo:** 1 día la firma, 1 mes el retracto.

> La venta de derechos implica aceptación tácita (art. 1000.1 CC). La
> notificación del retracto es un paso deliberado, no algo que se improvise.

### Fase 9 — Liquidación fiscal · *asesor fiscal*

ISD del heredero — **aunque se alegue prescripción**. Plusvalía municipal de la
transmisión mortis causa. ITP del cesionario: **6,5 %** general en Canarias,
más AJD **0,75 %**.

**Puerta:** presentación acreditada ante el Registro. **Plazo:** 1-2 semanas.

### Fase 10 — Inscripción registral · *abogado*

Presentar la cadena completa: defunción, últimas voluntades, título sucesorio,
aceptación, escritura de cesión y acreditación fiscal. Si la finca no está
inmatriculada, expediente de dominio (arts. 203 y 205 LH). Atender la
calificación y subsanar.

**Plazo:** 15 días, o meses si hay que inmatricular.

### Fase 11 — Cerrado

Archivar conservando la traza de RGPD.

---

## Vía alternativa: subasta (escenario sin herederos)

1. **Comparecencia en el expediente del Estado** · *abogado* — dentro del mes
   de publicación del acuerdo (art. 20.6 Ley 33/2003). Conocer el inventario y
   el calendario.
2. **Preparación de la puja** · *tú + abogado* — alta en el Portal de Subastas
   del BOE con certificado digital, depósito, y **estudio de las cargas
   anteriores, que no se extinguen**. Fijar precio máximo por escrito antes de
   que abra la puja.
3. **Adjudicación e inscripción** · *abogado* — pago del resto en plazo,
   certificación de adjudicación, ITP y AJD, inscripción.

---

## Las cinco preguntas para la primera reunión

Llévalas literalmente. De las respuestas depende si el modelo funciona como lo
has planteado:

1. **¿Puedo instar yo la declaración de herederos abintestato acreditando
   interés legítimo, o solo pueden los llamados?** Si solo ellos, todo el
   modelo depende de convencer a un heredero, y hay que diseñar el incentivo
   (financiarle el expediente contra un derecho de adquisición preferente,
   por ejemplo).
2. **¿Sirve como «interesado» del art. 1005 CC un comprador sin relación previa
   con la herencia?** Si no, ¿la vía es adquirir antes un crédito contra la
   herencia o los derechos de un coheredero?
3. **¿Cómo instrumentamos la financiación del expediente al heredero** sin que
   el pacto resulte leonino ni anulable por aprovechamiento?
4. **¿Qué pasa si aparece un coheredero después de la escritura?** ¿Cómo se
   protege la adquisición frente a un retracto ejercitado tarde o a una acción
   de petición de herencia?
5. **¿Presentamos el ISD alegando prescripción, o hay riesgo de que la
   presentación reabra la comprobación?** Es la decisión fiscal más delicada
   del proceso.

---

## Economía del proceso

**Plazo total por caso:** 4-9 meses en la vía de cesión, contando el mes de
retracto y la inscripción.

**Estructura de coste:** el gasto va **por delante de la certeza**. Pagas nota
simple, certificados, acta de notoriedad, tasación y desplazamiento antes de
saber si el heredero va a vender. Por eso las puertas de fase existen: cada una
es una oportunidad de descartar barato.

El orden no es negociable. Adelantar el contacto con el heredero antes de la
nota simple te expone a ofrecer por algo que no existe o que está hipotecado;
adelantar la tasación antes del título sucesorio es pagar por valorar algo que
quizá no puedas comprar.

**Dimensiona la cartera, no el caso.** Con tasas de conversión bajas — muchos
herederos no responden, muchas fincas tienen cargas que las hacen inviables —
la operación solo funciona si trabajas varios expedientes en paralelo. De ahí
que el detector prime el volumen y el cribado barato sobre la precisión.

---

## Advertencia

Este protocolo ordena el trabajo; no sustituye la dirección jurídica. Los
plazos y costes son orientativos y deben confirmarse con tu abogado, tu notaría
y tu asesor fiscal. Ninguna salida del sistema acredita titularidad,
fallecimiento ni derecho sucesorio alguno.
