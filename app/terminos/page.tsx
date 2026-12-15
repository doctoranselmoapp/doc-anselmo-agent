import Link from 'next/link'
import { LegalContact } from '@/components/legal-contact'
import { PASE_DIAS, PASE_LLM_POR_DIA, formatoPrecio } from '@/lib/pagos/config'

export const metadata = {title:'Términos y condiciones | Dr Anselmo'}
export default function Terminos(){
  return <article className="narrow stack">
    <h1>Términos y condiciones</h1>
    <h2>Quién te responde</h2>
    <p>Dr Anselmo es un personaje y un agente de inteligencia artificial. El nombre, el trato de doctor y el retrato identifican al servicio. No estás hablando con una persona ni con un profesional matriculado.</p>
    <p>La asesoría es independiente de ANSES y de las cajas previsionales. Te ayuda a interpretar requisitos y preparar gestiones. No accede a tu expediente, acredita aportes, presenta trámites, saca turnos ni te representa. Las estimaciones dependen de lo que cuentes y pueden contener errores o información desactualizada. No garantizamos la jubilación, un monto ni una fecha. Verificá cada decisión con tu organismo o un profesional.</p>
    <h2>Acceso y pago</h2>
    <p>El chat gratuito permite hasta 6 consultas al modelo cada 24 horas por dirección IP. Una red compartida puede compartir ese cupo. Por {formatoPrecio()} argentinos en un solo pago por Mercado Pago, tenés {PASE_DIAS} días corridos desde la aprobación, con hasta {PASE_LLM_POR_DIA} consultas al modelo cada 24 horas por pago. No hay renovación automática. Los intentos fallidos pueden consumir cupo.</p>
    <p>Aplicamos límites de frecuencia y capacidad. Puede haber interrupciones. Sin cupo o si el proveedor no está disponible, podés recibir una respuesta simulada o de respaldo basada en reglas locales. Los ejemplos simulados no son casos reales.</p>
    <p>Al vencer el pase volvés al acceso gratuito. Guardamos el acceso en una cookie firmada HttpOnly. Si cambiás de navegador o borrás las cookies, podés <a href="/pago/resultado">recuperar el acceso</a> con el número de operación. Mantenelo privado. Recuperar el pase no recupera el historial ni extiende el plazo. Para reclamos o solicitudes de devolución, abrí el detalle de la operación en Mercado Pago y usá sus opciones de ayuda. Se mantienen tus derechos como consumidor.</p>
    <h2>Datos y privacidad</h2>
    <p>Compartí solo datos generales, también si consultás por otra persona. No envíes nombres, DNI, CUIL, claves, datos bancarios ni documentos. El servidor procesa los mensajes y envía contexto a Groq o, si hace falta por capacidad, a Nebius Token Factory, para generar respuestas. Si dictás, tu navegador puede procesar la voz mediante servicios externos. Mercado Pago procesa el cobro y verificamos el identificador, importe y estado de la operación.</p>
    <p>No usamos una base de datos de conversaciones. Conservamos hasta 60 mensajes recientes en la sesión de esta pestaña para continuar después del pago. Usá «Borrar conversación» antes de dejar un dispositivo compartido. La preferencia de letra se guarda en el navegador. Las cookies técnicas y los contadores temporales sirven para validar sesiones y limitar abusos. Registramos eventos de navegación sin el contenido del caso. El alojamiento y los proveedores pueden conservar registros según sus propias políticas. Detalle en la <Link href="/privacidad">Política de privacidad</Link>.</p>
    <h2>Contacto</h2>
    <LegalContact />
  </article>
}
