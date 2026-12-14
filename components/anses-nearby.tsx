
'use client'

import { useState } from 'react'
import { MapPin, Search } from 'lucide-react'
import { ANSES_OFFICES_URL, ansesMapsUrl } from '@/lib/anses-offices'

export function AnsesNearby() {
  const [address, setAddress] = useState('')
  const [mapsUrl, setMapsUrl] = useState('')
  const [status, setStatus] = useState('')

  function searchAddress() {
    const query = address.trim()

    if (!query) {
      setMapsUrl('')
      setStatus('Escribí una dirección para buscar.')
      return
    }

    setMapsUrl(ansesMapsUrl({ address: query }))
    setStatus('Abrí el resultado para ver las oficinas cercanas.')
  }

  return (
    <section
      className="anses-nearby stack"
      aria-labelledby="anses-nearby-title"
    >
      <div>
        <h3 id="anses-nearby-title">
          Encontrá el ANSES más cerca de vos
        </h3>

        <p>
          Ingresá tu dirección, localidad o provincia para
          encontrar las oficinas de ANSES cercanas.
        </p>
      </div>

      <div className="anses-search">
        <label htmlFor="anses-address">
          Dirección

          <input
            id="anses-address"
            autoComplete="street-address"
            value={address}
            onChange={(event) => {
              setAddress(event.target.value)
              setMapsUrl('')
              setStatus('')
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                searchAddress()
              }
            }}
            placeholder="Calle, número, localidad y provincia"
          />
        </label>

        <button
          className="btn compact"
          type="button"
          onClick={searchAddress}
        >
          <Search />
          Buscar
        </button>
      </div>

      {status && (
        <p role="status" aria-live="polite">
          {status}
        </p>
      )}

      {mapsUrl && (
        <a
          className="btn outline compact"
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          <MapPin />
          Ver oficinas cercanas en Google Maps
        </a>
      )}

      <p className="muted">
        Al abrir el resultado, Google Maps recibe la dirección
        ingresada. Confirmá dirección y horario en el{' '}

        <a
          href={ANSES_OFFICES_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          listado oficial de oficinas de ANSES
        </a>.
      </p>
    </section>
  )
}
