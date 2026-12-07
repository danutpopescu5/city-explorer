import express from 'express'
import cors from 'cors'
import { pool } from './db.js'
import { jurnal } from './jurnal.js'
import statisticiRouter from './rute/statistici.js'
import jurnalRouter from './rute/jurnal.js'
import auth from './rute/auth.js'
import { cereToken } from './autentificare.js'

const app = express()
const PORT = process.env.PORT || 3000

// Jurnalul plasat inainte de cors() pentru a prinde si cererile preflight OPTIONS
app.use(jurnal)

// Afisare fiecare cerere primita in consola serverului pentru depanare
app.use((req, res, next) => {
  console.log(req.method, req.originalUrl)
  next()
})

app.use(cors())
app.use(express.json())

// Exercitiul 1c: Ruta de ecou
app.all('/api/ecou/:id', (req, res) => {
  res.json({ params: req.params, query: req.query, body: req.body })
})

// Exercitiul 5a: Ruta de cautare cu parametru
app.get('/api/destinatii/caut', async (req, res) => {
  const oras = req.query.oras
  const [randuri] = await pool.query(
    'SELECT id, oras, tara, zile, vizitat FROM destinatii WHERE oras = ?',
    [oras],
  )
  res.json(randuri.map((d) => ({ ...d, id: String(d.id), vizitat: Boolean(d.vizitat) })))
})

// Exercitiul 1b: Citire toate destinatiile
app.get('/api/destinatii', async (req, res) => {
  const [randuri] = await pool.query(
    'SELECT id, oras, tara, zile, vizitat FROM destinatii ORDER BY id',
  )
  res.json(randuri.map((d) => ({ ...d, id: String(d.id), vizitat: Boolean(d.vizitat) })))
})

// Exercitiul 2: Adaugare destinatie cu validare pe server
app.post('/api/destinatii', cereToken, async (req, res) => {
  const { oras, tara, zile } = req.body ?? {}

  if (
    typeof oras !== 'string' || !oras.trim() ||
    typeof tara !== 'string' || !tara.trim() ||
    typeof zile !== 'number' || !Number.isInteger(zile) || zile < 1 || zile > 30
  ) {
    return res.status(400).json({ eroare: 'Date invalide.' })
  }

  const [rezultat] = await pool.query(
    'INSERT INTO destinatii (oras, tara, zile, vizitat) VALUES (?, ?, ?, ?)',
    [oras.trim(), tara.trim(), zile, false],
  )

  res.status(201).json({
    id: String(rezultat.insertId),
    oras: oras.trim(),
    tara: tara.trim(),
    zile,
    vizitat: false,
  })
})

// Exercitiul 3a: Modificare vizitat cu verificare affectedRows
app.patch('/api/destinatii/:id', cereToken, async (req, res) => {
  const id = Number(req.params.id)
  const { vizitat } = req.body ?? {}

  const [rezultat] = await pool.query(
    'UPDATE destinatii SET vizitat = ? WHERE id = ?',
    [Boolean(vizitat), id],
  )

  if (rezultat.affectedRows === 0) {
    return res.status(404).json({ eroare: 'Destinația nu există.' })
  }

  const [randuri] = await pool.query(
    'SELECT id, oras, tara, zile, vizitat FROM destinatii WHERE id = ?',
    [id],
  )

  const d = randuri[0]
  res.json({ ...d, id: String(d.id), vizitat: Boolean(d.vizitat) })
})

// Stergere destinatie protejata cu token
app.delete('/api/destinatii/:id', cereToken, async (req, res) => {
  const id = Number(req.params.id)
  const [rezultat] = await pool.query('DELETE FROM destinatii WHERE id = ?', [id])

  if (rezultat.affectedRows === 0) {
    return res.status(404).json({ eroare: 'Destinația nu există.' })
  }

  res.status(204).end()
})

// Rute de autentificare (Lab 6)
app.use('/api/auth', auth)

// Exercitiul 3c: Panou de statistici
app.use('/api/statistici', statisticiRouter)

// Exercitiul 4b: Jurnal de cereri
app.use('/api/jurnal', jurnalRouter)

app.listen(PORT, () => {
  console.log(`API pornit pe http://localhost:${PORT}`)
})
