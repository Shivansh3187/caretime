import { z } from 'zod'
import Doctor from '../models/Doctor.js'
import Availability from '../models/Availability.js'
import { HttpError } from '../middleware/errors.js'
import { date, freeSlots, hours, id, indiaDate } from '../services/slots.js'

export async function getSchedule(doctorId) {
  const schedule = await Availability.findOne({ doctorId }).select('-_id -__v').lean()
  if (!schedule) throw new HttpError(404, 'Doctor schedule not found.')
  return schedule
}

export async function directory(req, res) {
  const { specialty } = z.strictObject({ specialty: z.string().trim().min(1).max(60).optional() }).parse(req.query)
  const doctors = await Doctor.find(specialty ? { specialty } : {}).sort('portrait').populate('doctorId', 'name')
  const result = await Promise.all(doctors.map(async profile => {
    const { doctorId: user, experience, specialty, portrait } = profile
    const schedule = await getSchedule(user.id)
    const [nextSlot] = await freeSlots(schedule, indiaDate(), 14)
    return { id: user.id, name: user.name, experience, specialty, portrait, nextSlot: nextSlot ?? null }
  }))
  res.json(result)
}

export async function slots(req, res) {
  const day = date.parse(req.query.date)
  const schedule = await getSchedule(id.parse(req.params.id))
  res.json(await freeSlots(schedule, day))
}

export async function myHours(req, res) {
  res.json(await getSchedule(req.user.id))
}

export async function saveHours(req, res) {
  const changes = hours.parse(req.body)
  const updated = await Availability.findOneAndUpdate({ doctorId: req.user.id }, changes,
    { returnDocument: 'after', runValidators: true }).select('-_id -__v')
  if (!updated) throw new HttpError(404, 'Doctor schedule not found.')
  res.json(updated)
}
