import { emailContactoLegal } from '@/lib/site-legal'

/** Texto de contacto compartido entre Términos y Privacidad. */
export function LegalContact() {
  const mail = emailContactoLegal()
  if (mail) {
    return (
      <p>
        Consultas sobre el servicio, privacidad o datos personales: escribinos a{' '}
        <a href={'mailto:' + mail + '?subject=Consulta%20Dr%20Anselmo'}>{mail}</a>.
      </p>
    )
  }
  return (
    <p>
      Consultas sobre el servicio, privacidad o datos personales: el operador del sitio puede publicar un
      correo de contacto en la configuración de la app. Mientras no figure acá, podés plantear dudas de
      privacidad ante la Agencia de Acceso a la Información Pública (AAIP) si considerás que se trataron datos
      personales sin base legal.
    </p>
  )
}