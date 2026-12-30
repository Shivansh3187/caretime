import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { login, logout, register } from '../controllers/auth.js'

const router = Router()
const limit = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 20, skipSuccessfulRequests: true,
  message: { error: 'Too many attempts. Please try again in 15 minutes.' }
})
router.post('/register', limit, register)
router.post('/login', limit, login)
router.post('/logout', logout)
router.get('/me', (req, res) => res.json(req.session.user ?? null))
export default router
