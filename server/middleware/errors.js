import { ZodError } from 'zod'

export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export function handleError(error, req, res, next) {
  if (error instanceof ZodError) {
    return res.status(400).json({ error: error.issues[0].message })
  }
  if (error.code === 11000) {
    const message = error.keyPattern?.email
      ? 'This email is already registered.'
      : 'That time was just booked. Please choose another slot.'
    return res.status(409).json({ error: message })
  }
  if (error instanceof HttpError) return res.status(error.status).json({ error: error.message })
  if (error.status === 400 || error.status === 413) {
    return res.status(error.status).json({ error: 'Invalid or oversized JSON request.' })
  }
  console.error('Request failed', error.name, error.code)
  res.status(500).json({ error: 'Something went wrong. Please try again.' })
}
