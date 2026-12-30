import express from 'express'
import session from 'express-session'
import helmet from 'helmet'
import MongoStore from 'connect-mongo'
import mongoose from 'mongoose'
import { resolve } from 'node:path'
import { handleError } from './middleware/errors.js'
import auth from './routes/auth.js'
import scheduling from './routes/scheduling.js'

export function createApp({ uri, secret, production = false }) {
  if (!secret || secret.length < 32) throw new Error('Set a strong SESSION_SECRET in .env.')
  const app = express()
  if (production) app.set('trust proxy', 1)
  app.use(helmet({ strictTransportSecurity: production }))
  app.get('/healthz', (req, res) => {
    const ready = mongoose.connection.readyState === 1
    res.status(ready ? 200 : 503).json({ ready })
  })
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    // Browsers cannot submit JSON cross-origin without a successful preflight.
    if (req.method !== 'GET' && !req.is('application/json')) {
      return res.status(415).json({ error: 'Send an application/json request.' })
    }
    next()
  })
  app.use('/api', express.json({ limit: '10kb' }))
  const store = MongoStore.create({ mongoUrl: uri })
  app.locals.store = store
  app.use('/api', session({
    name: 'caretime.sid', secret, store, resave: false, saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', secure: production, maxAge: 8 * 60 * 60 * 1000 }
  }))
  app.use('/api/auth', auth)
  app.use('/api', scheduling)
  app.use('/api', (req, res) => res.status(404).json({ error: 'Unknown API route.' }))
  app.use(express.static(resolve('dist')))
  app.use(handleError)
  return app
}
