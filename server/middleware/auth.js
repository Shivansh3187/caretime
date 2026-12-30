import { HttpError } from './errors.js'

export function requireUser(req, res, next) {
  if (!req.session.user) throw new HttpError(401, 'Please log in to continue.')
  req.user = req.session.user
  next()
}

export function requireRole(role) {
  return [requireUser, (req, res, next) => {
    if (req.user.role !== role) throw new HttpError(403, 'This action is unavailable for your account.')
    next()
  }]
}
