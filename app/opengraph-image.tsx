import { ImageResponse } from 'next/og'

export const alt = 'Dr Anselmo: ¿ya me puedo jubilar? Orientación previsional independiente en Argentina'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#faf8f2',
          color: '#172b3a',
          padding: 64,
          borderLeft: '24px solid #174e77',
        }}
      >
        <div style={{ display: 'flex', fontSize: 34, fontWeight: 700, color: '#174e77' }}>Dr Anselmo</div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontSize: 30, color: '#405566', marginBottom: 18 }}>Revisá tus aportes en 2 minutos</div>
          <div style={{ display: 'flex', fontSize: 62, fontWeight: 700, lineHeight: 1.12 }}>¿Ya me puedo jubilar?</div>
        </div>
        <div style={{ display: 'flex', fontSize: 28, color: '#405566' }}>
          Orientación previsional independiente · Gratis · dr-anselmo.apps.grok.bot
        </div>
      </div>
    ),
    size,
  )
}
