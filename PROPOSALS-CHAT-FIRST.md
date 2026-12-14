# Dr Anselmo por chat

## Una decisión en la portada

La portada presenta a Anselmo en primera persona, explica para qué sirve la asesoría y muestra el precio junto al botón de contratación. La consulta gratuita queda como opción secundaria. En pantallas chicas el retrato ocupa menos espacio para dejar visible la propuesta. Se usa el PNG original sin archivos derivados.

## Una conversación para cada caso

Eliminé el formulario de perfil y el recorrido por el mapa y el informe. Los enlaces históricos a esas pantallas llevan al chat. Las guías siguen disponibles desde la navegación y el sitemap enlaza a la página de contratación vigente.

Anselmo pregunta por la persona y su situación, aprovecha los datos que ya contó y pide lo que falta de a un dato. El motor interpreta respuestas cortas según la pregunta anterior y reúne actividades y jurisdicciones de distintos turnos. Los cálculos siguen en el motor de reglas. Se conservan el dictado, las fuentes, la impresión y la posibilidad de borrar la conversación.

El historial reciente se guarda en la sesión de la pestaña para poder volver del pago. El motor puede usar hasta 60 mensajes y Groq recibe los últimos 12 junto con el contexto del caso. El acceso se puede recuperar en otro dispositivo, pero la charla no se sincroniza. Sin proveedor o sin cupo, las respuestas locales se identifican como simuladas.

## Contratación y seguridad

El pago único de $ 9.900 habilita 21 días desde la aprobación. La duración centralizada determina la vigencia del pago y la expiración de la cookie firmada HttpOnly. Se conservan el identificador interno del producto, la referencia de checkout, la verificación con Mercado Pago y el webhook. El número de operación se solicita en un intercambio separado y se envía solo al endpoint de confirmación, fuera del historial y del modelo.

El pie enlaza los términos, que explican la identidad del agente, los límites del asesoramiento, el uso de datos, los cupos, los cobros y la recuperación. La gestoría consiste en ayudar a preparar el trámite. Anselmo no lo presenta en nombre de la persona.

## Ajustes después de probar el chat

Groq recibe los datos acumulados y responde en voseo. Si repite una pregunta básica ya contestada o introduce cifras, se aprovecha el segundo intento sin herramientas. Si falla la validación otra vez, el motor responde sin encabezado ni etiqueta de simulación. La etiqueta se reserva para cuando no hay respuesta del proveedor o se agotó el cupo.

El motor reconoce «tengo 54», «27 años frente al aula» y cantidades de hijos en palabras. Para períodos sucesivos como 18 de autónomo y antes 5 en dependencia, usa 23 años. Si la superposición es incierta evita sumarlos. Cuando corresponde, señala el posible reconocimiento por tareas de cuidado aunque todavía falte el total de aportes.

Enter envía y Shift+Enter agrega una línea. Ante un error, la pregunta se recupera con un botón para que no se mezcle con el borrador siguiente. El límite por IP es de 15 pedidos en una ventana de un minuto. Se mantienen las 6 consultas gratuitas diarias con modelo y el límite global.

Se retiraron los componentes sin uso del mapa, comparación, oficinas, selector de ejemplos e informe. Se restauraron los scripts y la configuración original de Next.

## Segunda prueba con Groq

Cuando el mensaje aporta datos y queda algo por completar, el servidor hace una sola pregunta en voseo antes de reservar cupo del modelo. Se mantiene el límite de pedidos por IP. En la prueba docente, «bonaerense» identifica la jurisdicción y los 27 años frente al aula cuentan como aportes declarados. Se pregunta por la caja sin dar por hecho que fue el IPS.

La charla omite las fichas simuladas y el bloque repetido de revisión docente. La orientación general usa un resumen breve del motor y evita aplicar la cuenta general a la docencia. Los perfiles de demostración conservan el desglose.

## Verificación

Las pruebas usan un proveedor interceptado en memoria. En el sandbox, los scripts originales de pnpm se bloquean al abrir el canal IPC de tsx. La suite se ejecutó directamente con Node y tsx. Turbopack tampoco pudo abrir un puerto para PostCSS, por lo que queda pendiente verificar el build fuera del sandbox.
