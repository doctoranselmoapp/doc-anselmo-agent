import { limites } from '@/lib/plan'
export function SiteFooter() {
  return (
    <footer>
      <div className="wrap">
        <strong>Dr Anselmo · Beta gratuita</strong>
        <p>{limites} Es un asistente virtual independiente, sin afiliación oficial.</p>
        <a href="/">Inicio</a> · <a href="/contratar/perfil">Revisar mi situación</a> ·{' '}
        <a href="/consulta#chat">Chat</a>
      </div>
    </footer>
  )
}
