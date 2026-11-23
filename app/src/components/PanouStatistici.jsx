import { useEffect, useState } from 'react'
import { getStatistici } from '../api/statistici.js'

export default function PanouStatistici() {
  const [statistici, setStatistici] = useState(null)
  const [incarcare, setIncarcare] = useState(true)
  const [eroare, setEroare] = useState(null)
  const [prag, setPrag] = useState('3')
  const [tara, setTara] = useState('')

  useEffect(() => {
    async function incarca() {
      try {
        setIncarcare(true)
        const date = await getStatistici(prag, tara)
        setStatistici(date)
        setEroare(null)
      } catch (err) {
        setEroare(err.message)
      } finally {
        setIncarcare(false)
      }
    }
    incarca()
  }, [prag, tara])

  return (
    <section className="panou">
      <h2>Statistici</h2>
      <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '0.5rem' }}>
        <label>
          Cel puțin{' '}
          <input
            type="number"
            min="1"
            value={prag}
            onChange={(e) => setPrag(e.target.value)}
            style={{ width: '60px' }}
          />{' '}
          zile
        </label>
        <label>
          Țara{' '}
          <input
            type="text"
            placeholder="toate"
            value={tara}
            onChange={(e) => setTara(e.target.value)}
            style={{ width: '100px' }}
          />
        </label>
      </div>

      {incarcare && <p className="stare">Se încarcă statisticile...</p>}
      {eroare && !incarcare && <p className="stare eroare">Statistici indisponibile: {eroare}</p>}
      {!incarcare && !eroare && statistici && (
        statistici.destinatii === 0 ? (
          <p className="gol">Nicio destinație cu cel puțin {prag} zile.</p>
        ) : (
          <ul>
            <li>Destinații: {statistici.destinatii}</li>
            <li>Total zile: {statistici.zile}</li>
            <li>Media: {statistici.medie} zile</li>
          </ul>
        )
      )}
    </section>
  )
}
