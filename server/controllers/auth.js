import { promisify } from 'node:util'
import bcrypt from 'bcrypt'
import { z } from 'zod'
import User from '../models/User.js'
import { HttpError } from '../middleware/errors.js'

const credentials = z.strictObject({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  password: z.string().min(8, 'Use at least 8 characters.')
    .refine(value => Buffer.byteLength(value) <= 72, 'Password exceeds 72 bytes.')
})
const registration = credentials.extend({
  name: z.string().trim().min(2, 'Please enter your name.').max(60)
})

async function startSession(req, user) {
  await promisify(req.session.regenerate).call(req.session)
  req.session.user = { id: user.id, role: user.role, name: user.name }
  await promisify(req.session.save).call(req.session)
  return req.session.user
}

export async function register(req, res) {
  const { name, email, password } = registration.parse(req.body)
  const passwordHash = await bcrypt.hash(password, 12)
  const user = await User.create({ name, email, passwordHash, role: 'patient' })
  res.status(201).json(await startSession(req, user))
}

export async function login(req, res) {
  const { email, password } = credentials.parse(req.body)
  const user = await User.findOne({ email }).select('+passwordHash')
  if (!user || !await bcrypt.compare(password, user.passwordHash)) {
    throw new HttpError(401, 'Check your email and password.')
  }
  res.json(await startSession(req, user))
}

export async function logout(req, res) {
  await promisify(req.session.destroy).call(req.session)
  res.clearCookie('caretime.sid').sendStatus(204)
}
