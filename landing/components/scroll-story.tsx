'use client'

import Image from 'next/image'
import { useRef, type ReactNode } from 'react'
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'motion/react'
import { AnselmoMessage, UserMessage } from '@/components/anselmo-message'
import { Button } from '@/components/ui/button'

const FADE = 0.05
const LISTEN_START = 0.33
const HANDLE_START = 0.66

function useWindowOpacity(progress: MotionValue<number>, start: number, end: number) {
  const stops: { at: number; opacity: number }[] = []
  if (start > 0) stops.push({ at: start - FADE, opacity: 0 }, { at: start, opacity: 1 })
  else stops.push({ at: 0, opacity: 1 })
  if (end < 1) stops.push({ at: end - FADE, opacity: 1 }, { at: end, opacity: 0 })
  else stops.push({ at: 1, opacity: 1 })
  return useTransform(
    progress,
    stops.map(stop => stop.at),
    stops.map(stop => stop.opacity),
  )
}

type StoryChapterProps = {
  progress: MotionValue<number>
  from: number
  to: number
  tone: string
  children: ReactNode
}

function StoryChapter({ progress, from, to, tone, children }: StoryChapterProps) {
  const opacity = useWindowOpacity(progress, from, to)
  const pointerEvents = useTransform(opacity, value => (value > 0.5 ? 'auto' : 'none'))
  return (
    <motion.div
      style={{ opacity, pointerEvents }}
      className={`absolute inset-0 z-10 flex flex-col justify-end px-6 pb-12 md:justify-center md:px-16 md:pb-0 ${tone}`}
    >
      <div className="md:max-w-[52%]">{children}</div>
    </motion.div>
  )
}

type RevealOnScrollProps = {
  progress: MotionValue<number>
  from: number
  to: number
  reduceMotion: boolean
  children: ReactNode
}

function RevealOnScroll({ progress, from, to, reduceMotion, children }: RevealOnScrollProps) {
  const opacity = useTransform(progress, [from, to], [0, 1])
  const y = useTransform(progress, [from, to], [reduceMotion ? 0 : 16, 0])
  return <motion.div style={{ opacity, y }}>{children}</motion.div>
}

export function ScrollStory() {
  const storyRef = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion()
  const { scrollYProgress: progress } = useScroll({
    target: storyRef,
    offset: ['start start', 'end end'],
  })

  const listenOpacity = useWindowOpacity(progress, LISTEN_START, HANDLE_START)
  const handleOpacity = useWindowOpacity(progress, HANDLE_START, 1)
  const portraitY = useTransform(progress, [0, 1], [0, -90])
  const portraitOpacity = useTransform(progress, [0.6, 0.7], [1, 0])
  const chatY = useTransform(progress, [0, 1], [40, -160])
  const deskOpacity = useTransform(progress, [0.6, 0.8], [0, 1])
  const deskY = useTransform(progress, [0.6, 1], [80, -60])
  const deskGrayscale = useTransform(progress, [0.7, 0.98], [1, 0])
  const deskFilter = useTransform(deskGrayscale, value => `grayscale(${value})`)

  return (
    <div ref={storyRef} className="relative h-[300svh]">
      <section aria-label="Presentación de Anselmo" className="sticky top-16 h-[calc(100svh-4rem)] overflow-hidden bg-background">
        <motion.div aria-hidden className="absolute inset-0 bg-celeste" style={{ opacity: listenOpacity }} />
        <motion.div aria-hidden className="absolute inset-0 bg-foreground" style={{ opacity: handleOpacity }} />

        <motion.div
          aria-hidden
          className="absolute inset-0"
          style={{ opacity: deskOpacity, y: reduceMotion ? 0 : deskY, filter: deskFilter }}
        >
          <Image src="/images/escritorio.png" alt="" fill sizes="100vw" className="object-cover" />
          <div className="absolute inset-0 bg-foreground/55" />
        </motion.div>

        <motion.div
          className="absolute inset-x-8 top-6 h-[42%] overflow-hidden rounded-t-full md:inset-x-auto md:top-10 md:right-12 md:bottom-8 md:h-auto md:w-[min(32vw,400px)]"
          style={{ opacity: portraitOpacity, y: reduceMotion ? 0 : portraitY }}
        >
          <Image
            src="/images/dr-anselmo.png"
            alt="Anselmo, asistente virtual de jubilaciones"
            fill
            priority
            sizes="(min-width: 768px) 400px, 100vw"
            className="object-cover object-top"
          />
        </motion.div>

        <motion.div
          style={{ opacity: listenOpacity, y: reduceMotion ? 0 : chatY }}
          className="pointer-events-none absolute inset-x-6 top-[40%] z-20 flex flex-col gap-3 md:top-auto md:right-auto md:bottom-16 md:left-[60%] md:w-[min(28vw,320px)]"
        >
          <RevealOnScroll progress={progress} from={0.36} to={0.4} reduceMotion={Boolean(reduceMotion)}>
            <UserMessage>¿Ya me puedo jubilar?</UserMessage>
          </RevealOnScroll>
          <RevealOnScroll progress={progress} from={0.42} to={0.46} reduceMotion={Boolean(reduceMotion)}>
            <AnselmoMessage>Contame tu edad y tus años de aportes.</AnselmoMessage>
          </RevealOnScroll>
          <RevealOnScroll progress={progress} from={0.48} to={0.52} reduceMotion={Boolean(reduceMotion)}>
            <UserMessage>63 años y 27 de aportes.</UserMessage>
          </RevealOnScroll>
        </motion.div>

        <StoryChapter progress={progress} from={0} to={LISTEN_START} tone="text-foreground">
          <h1 className="text-5xl font-semibold tracking-tight text-balance md:text-6xl">Hola, soy Anselmo.</h1>
          <p className="mt-5 text-xl text-pretty text-muted-foreground md:text-2xl">
            ¿Ya te podés jubilar? Te lo digo en 30 segundos.
          </p>
          <Button size="lg" className="mt-8 h-12 px-6 text-base" nativeButton={false} render={<a href="#chat" />}>
            Probar con mi caso
          </Button>
        </StoryChapter>

        <StoryChapter progress={progress} from={LISTEN_START} to={HANDLE_START} tone="text-foreground">
          <h2 className="text-5xl font-semibold tracking-tight text-balance md:text-6xl">Primero te escucho.</h2>
        </StoryChapter>

        <StoryChapter progress={progress} from={HANDLE_START} to={1} tone="text-background">
          <h2 className="text-5xl font-semibold tracking-tight text-balance md:text-6xl">
            Después te guío paso a paso.
          </h2>
          <p className="mt-6 text-xl text-pretty text-background/85 md:text-2xl">
            Te digo qué revisar en Mi ANSES, qué papeles juntar y qué alternativas vigentes tenés hoy.
          </p>
          <Button size="lg" className="mt-8 h-12 px-6 text-base" nativeButton={false} render={<a href="#chat" />}>
            Hablemos
          </Button>
        </StoryChapter>
      </section>
    </div>
  )
}
