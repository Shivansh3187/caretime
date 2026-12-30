import { z } from 'zod'
import Appointment from '../models/Appointment.js'
import { id, checkBooking } from '../services/slots.js'
import { HttpError } from '../middleware/errors.js'
import { getSchedule } from './doctors.js'

const booking = z.strictObject({ doctorId: id, startsAt: z.iso.datetime({ offset: true }) })

export async function book(req, res) {
  const { doctorId, startsAt } = booking.parse(req.body)
  const instant = new Date(startsAt)
  const schedule = await getSchedule(doctorId)
  checkBooking(schedule, instant)
  // A second concurrent request fails at the unique index and becomes a 409.
  const appointment = await Appointment.create({ doctorId, patientId: req.user.id, startsAt: instant })
  res.status(201).json(appointment)
}

export async function list(req, res) {
  const owner = req.user.role === 'doctor' ? 'doctorId' : 'patientId'
  const appointments = await Appointment.find({ [owner]: req.user.id })
    .sort('startsAt').populate('doctorId patientId', 'name')
  res.json(appointments)
}

// Match owner, status and time in the same write so stale actions cannot undo a change.
async function transition(req, res, status) {
  z.strictObject({}).parse(req.body)
  const cancelling = status === 'cancelled'
  const owner = cancelling ? 'patientId' : 'doctorId'
  const appointment = await Appointment.findOneAndUpdate({
    _id: id.parse(req.params.id), [owner]: req.user.id, status: 'booked',
    startsAt: cancelling ? { $gt: new Date() } : { $lte: new Date() }
  }, { status }, { returnDocument: 'after' })
  if (!appointment) throw new HttpError(404, 'No eligible appointment found. Refresh your schedule.')
  res.json(appointment)
}

export const cancel = (req, res) => transition(req, res, 'cancelled')
export const complete = (req, res) => transition(req, res, 'completed')
