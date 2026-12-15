import Link from 'next/link'
import { PASE_DIAS, PASE_LLM_POR_DIA, formatoPrecio } from '@/lib/pagos/config'
import { LegalContact } from '@/components/legal-contact'

export const metadata = { title: 'Política de privacidad | Dr Anselmo' }

export default function Privacidad() {
  return (
    <article className="narrow stack">
      <h1>Política de privacidad</h1>
      <p>
        Esta política describe cómo Dr Anselmo trata la información cuando usás el sitio y el chat. Está
        pensada para ser clara y alineada con lo que hace la aplicación hoy. Si algo cambia, actualizaremos
        esta página.
      </p>

      <h2>Quién opera el servicio</h2>
      <p>
        Dr Anselmo es un personaje y un agente de inteligencia artificial de orientación previsional. No es
        ANSES, una caja previsional ni un estudio jurídico. No accedemos a tus expedientes oficiales ni
        presentamos trámites en tu nombre.
      </p>

      <h2>Qué datos podés ingresar</h2>
      <p>
        Te pedimos que cuentes tu situación en términos generales (edad, años de aporte, régimen, provincia,
        etc.). No deberías enviar nombres, DNI, CUIL, claves, datos bancarios ni documentos. Si dictás, tu
        navegador puede usar el reconocimiento de voz del sistema o servicios del propio navegador; ese
        procesamiento ocurre en tu dispositivo o en los proveedores que elija tu navegador, no lo controlamos
        nosotros directamente.
      </p>

      <h2>Cómo usamos el chat</h2>
      <p>
        Para responder, el servidor procesa tus mensajes, combina fragmentos de una base de conocimiento local y
        envía contexto a un proveedor de modelos de lenguaje (Groq y, si hace falta por capacidad, Nebius
        Token Factory) para generar la respuesta. Ese proveedor puede conservar solicitudes según sus propias
        políticas; no vendemos tus mensajes ni los usamos para publicidad.
      </p>
      <p>
        No mantenemos una base de datos de conversaciones en el servidor. En esta pestaña del navegador se
        guardan hasta 60 mensajes recientes en almacenamiento de sesión para que puedas seguir después del
        pago o recargar la página. Podés borrar esa conversación con «Borrar conversación». Una preferencia de
        tamaño de letra puede guardarse en tu navegador (almacenamiento local).
      </p>

      <h2>Pagos</h2>
      <p>
        El cobro lo procesa Mercado Pago en su sitio o flujo seguro. Nosotros verificamos el identificador, el
        importe y el estado de la operación para habilitar el pase de acceso ({formatoPrecio()}, {PASE_DIAS}{' '}
        días corridos, hasta {PASE_LLM_POR_DIA} consultas al modelo por día por pago). Si recuperás el acceso en
        otro dispositivo, podés indicar el mail que usaste en Mercado Pago y el número de operación; ese mail
        solo se usa para contrastar con el pagador registrado en Mercado Pago, no lo guardamos en una base
        propia.
      </p>

      <h2>Cookies y límites técnicos</h2>
      <p>
        Usamos cookies técnicas firmadas (por ejemplo para la sesión del navegador, el checkout y el pase de
        pago). También hay contadores en memoria del servidor para limitar abusos y cupos diarios de consultas
        al modelo (por IP en el plan gratuito y por pago cuando corresponde). No usamos cookies de publicidad de
        terceros en el chat.
      </p>

      <h2>Analítica</h2>
      <p>
        Registramos eventos genéricos de navegación (por ejemplo, que se abrió una guía o un botón), sin el
        contenido de tu caso, sin cookies de analítica dedicadas, sin guardar tu dirección IP completa en ese
        registro ni identificadores personales en el evento.
      </p>

      <h2>Conservación</h2>
      <p>
        Lo que escribís en el chat permanece en tu navegador hasta que lo borrés o cerrás la sesión del
        navegador, salvo lo que el proveedor del modelo o el hosting retengan en sus logs propios. Las cookies
        de pago respetan el plazo del pase ({PASE_DIAS} días desde la aprobación del pago). Los límites de
        cupo y rate limiting en el servidor se reinician periódicamente y no constituyen un archivo permanente
        de tu historial.
      </p>

      <h2>Con quién no compartimos ni vendemos</h2>
      <p>
        No vendemos datos personales. No hay base de datos central de conversaciones que compartamos con
        terceros. Los proveedores mencionados (modelo de IA, Mercado Pago, hosting) intervienen solo para
        prestar el servicio que elegís usar.
      </p>

      <h2>Tus derechos (Argentina, Ley 25.326)</h2>
      <p>
        Tenés derecho de acceso, rectificación y supresión de tus datos personales cuando correspondan. Como
        gran parte del contenido del chat queda en tu dispositivo, borrar la conversación y las cookies del
        sitio suele ser el paso más directo. Para reclamos o consultas formales podés contactarnos y, en su
        caso, a la Agencia de Acceso a la Información Pública (AAIP), organismo de control de la Ley 25.326
        (más información en{' '}
        <a href="https://www.argentina.gob.ar/aaip" rel="noopener noreferrer">
          argentina.gob.ar/aaip
        </a>
        ).
      </p>

      <h2>Contacto</h2>
      <LegalContact />
      <p>
        Más información sobre el uso del servicio en los{' '}
        <Link href="/terminos">Términos y condiciones</Link>.
      </p>
    </article>
  )
}