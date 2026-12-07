import { useState, useEffect } from 'react'
import { getDestinatii, postDestinatie, patchVizitat, stergeDestinatie } from './api/destinatii.js'
import { citesteSesiune, scrieSesiune, stergeSesiune } from './sesiune.js'
import { getNevizitate, totalZile } from './utils/destinatii.js'
import PaginaAutentificare from './components/PaginaAutentificare.jsx'
import BaraCont from './components/BaraCont.jsx'
import ListaDestinatii from './components/ListaDestinatii.jsx'
import FormularDestinatie from './components/FormularDestinatie.jsx'
import Rezumat from './components/Rezumat.jsx'
import Cautare from './components/Cautare.jsx'
import PanouStatistici from './components/PanouStatistici.jsx'
import './App.css'

function explica(error) {
  if (error.message.includes('401')) {
    return 'Serverul a refuzat operația: sesiunea nu este valabilă.'
  }

  return `Operația nu a reușit: ${error.message}`
}

export default function App() {
  const [sesiune, setSesiune] = useState(citesteSesiune)
  const [destinatii, setDestinatii] = useState([])
  const [incarcare, setIncarcare] = useState(true)
  const [eroare, setEroare] = useState(null)
  const [eroareOperatie, setEroareOperatie] = useState(null)
  const [seTrimite, setSeTrimite] = useState(false)
  const [cautare, setCautare] = useState('')

  useEffect(() => {
    async function incarca() {
      try {
        const date = await getDestinatii()
        setDestinatii(date)
      } catch (err) {
        setEroare(err.message)
      } finally {
        setIncarcare(false)
      }
    }
    incarca()
  }, [])

  if (!sesiune) {
    return (
      <PaginaAutentificare
        onIntrare={(token, email) => {
          const noua = { rol: 'utilizator', email, token }
          scrieSesiune(noua)
          setSesiune(noua)
          setEroareOperatie(null)
        }}
        onVizitator={() => {
          const noua = { rol: 'vizitator' }
          scrieSesiune(noua)
          setSesiune(noua)
          setEroareOperatie(null)
        }}
      />
    )
  }

  const autentificat = sesiune.rol === 'utilizator'

  function handleIesire() {
    stergeSesiune()
    setSesiune(null)
    setEroareOperatie(null)
  }

  async function handleToggle(id) {
    const tinta = destinatii.find((d) => d.id === id)
    if (!tinta) return

    setEroareOperatie(null)
    try {
      const salvata = await patchVizitat(id, !tinta.vizitat, sesiune.token)
      setDestinatii((curent) => curent.map((d) => (d.id === id ? salvata : d)))
    } catch (err) {
      setEroareOperatie(explica(err))
    }
  }

  async function handleSterge(id) {
    setEroareOperatie(null)
    try {
      await stergeDestinatie(id, sesiune.token)
      setDestinatii((curent) => curent.filter((d) => d.id !== id))
    } catch (err) {
      setEroareOperatie(explica(err))
    }
  }

  async function handleAdd(destinatieNoua) {
    setEroareOperatie(null)
    setSeTrimite(true)
    try {
      const salvata = await postDestinatie(destinatieNoua, sesiune.token)
      setDestinatii((curent) => [...curent, salvata])
      return true
    } catch (err) {
      setEroareOperatie(explica(err))
      return false
    } finally {
      setSeTrimite(false)
    }
  }

  const nevizitate = getNevizitate(destinatii)

  const text = cautare.trim().toLowerCase()
  const afisate = destinatii.filter(
    (d) =>
      d.oras.toLowerCase().includes(text) ||
      d.tara.toLowerCase().includes(text)
  )

  return (
    <main>
      <h1>City Explorer</h1>
      <BaraCont sesiune={sesiune} onIesire={handleIesire} />

      {eroareOperatie && <p className="stare eroare">{eroareOperatie}</p>}

      {incarcare && <p className="stare">Se încarcă destinațiile...</p>}

      {eroare && !incarcare && (
        <p className="stare eroare">Nu am putut încărca datele: {eroare}</p>
      )}

      {!incarcare && !eroare && (
        <>
          <Rezumat
            total={destinatii.length}
            nevizitate={nevizitate.length}
            zile={totalZile(nevizitate)}
          />

          {autentificat ? (
            <FormularDestinatie onAdd={handleAdd} seTrimite={seTrimite} />
          ) : (
            <p className="doar-citire">
              Ești vizitator. Intră în cont ca să adaugi, să marchezi sau să ștergi destinații.
            </p>
          )}

          <Cautare valoare={cautare} onChange={setCautare} />

          <PanouStatistici />

          {destinatii.length === 0 ? (
            <p className="gol">Nu există nicio destinație. Adaugă prima din formular.</p>
          ) : afisate.length === 0 ? (
            <p className="gol">Niciun rezultat pentru „{cautare}”.</p>
          ) : (
            <ListaDestinatii
              destinatii={afisate}
              onToggle={handleToggle}
              onSterge={handleSterge}
              autentificat={autentificat}
            />
          )}
        </>
      )}
    </main>
  )
}
