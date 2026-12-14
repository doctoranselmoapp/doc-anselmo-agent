import { limites } from '@/lib/plan'
export function SiteFooter() {
  return (
    <footer>
      <div className="wrap">
        <strong>Dr Anselmo · Beta gratuita</strong>
        <p>{limites} Es un asistente virtual independiente, sin afiliación oficial.</p>
        <p className="muted">Medimos las visitas de forma anónima y sin cookies: nunca guardamos tus datos ni tu caso.</p>
        <a href="/">Inicio</a> · <a href="/contratar/perfil">Revisar mi situación</a> ·{' '}
        <a href="/consulta#chat">Chat</a> · <a href="/jubilacion">Guías</a>
      </div>
    </footer>
  )
}
