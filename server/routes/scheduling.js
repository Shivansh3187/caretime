import { Router } from 'express'
import { requireRole, requireUser } from '../middleware/auth.js'
import { directory, slots, myHours, saveHours } from '../controllers/doctors.js'
import { list, book, cancel, complete } from '../controllers/appointments.js'

const router = Router()
const doctor = requireRole('doctor')
const patient = requireRole('patient')

router.get('/doctors', directory)
router.get('/doctors/:id/slots', slots)
router.get('/availability', doctor, myHours)
router.put('/availability', doctor, saveHours)
router.get('/appointments', requireUser, list)
router.post('/appointments', patient, book)
router.patch('/appointments/:id/cancel', patient, cancel)
router.patch('/appointments/:id/complete', doctor, complete)
export default router
