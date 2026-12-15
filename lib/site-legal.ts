/** Correo de contacto para privacidad y términos (opcional en el entorno de publicación). */
export function emailContactoLegal(): string | null {
  const e = process.env.ANSELMO_CONTACT_EMAIL?.trim().toLowerCase()
  return e && e.includes('@') ? e : null
}