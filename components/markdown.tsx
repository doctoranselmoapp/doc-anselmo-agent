import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { safeHttpHref } from '@/lib/safe-url'
export function Respuesta({ text }: { text: string }) {
  return (
    <div className="markdown">
      <Markdown
        remarkPlugins={[remarkGfm]}
        skipHtml
        components={{
          img: () => null,
          a: ({ children, href }) => {
            const url = safeHttpHref(href)
            return url ? (
              <a href={url} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            ) : (
              <span>{children}</span>
            )
          },
          table: ({ children }) => (
            <div tabIndex={0} role="region" aria-label="Tabla de la respuesta" className="table-wrap">
              <table>{children}</table>
            </div>
          ),
          th: ({ children }) => <th scope="col">{children}</th>,
          h1: ({ children }) => <h3>{children}</h3>,
          h2: ({ children }) => <h3>{children}</h3>,
        }}
      >
        {text}
      </Markdown>
    </div>
  )
}
