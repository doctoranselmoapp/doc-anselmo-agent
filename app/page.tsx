import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, MessageCircle } from 'lucide-react'
import { PASE_DIAS, formatoPrecio } from '@/lib/pagos/config'

export default function Home(){
 return <div className="wrap portada">
  <div>
   <p className="rubro">Gestoría jubilatoria · Argentina</p>
   <h1>¿Ya te podés <em>jubilar?</em></h1>
   <p className="intro">Soy el Dr Anselmo. Contame dónde trabajaste y revisemos juntos tus aportes, qué te falta y cómo empezar el trámite.</p>
   <Link className="btn contratar" href="/contratar">Contratar asesoría por chat <ArrowRight/></Link>
   <p className="precio">{formatoPrecio()} · Pago único por {PASE_DIAS} días</p>
   <Link className="probar" href="/consulta"><MessageCircle size={20}/> Hacer una consulta gratis</Link>
  </div>
  <Image priority unoptimized src="/images/dr-anselmo.png" width={864} height={1152} alt="Dr Anselmo"/>
 </div>
}
