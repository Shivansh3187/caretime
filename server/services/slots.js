import { z } from 'zod'
import Appointment from '../models/Appointment.js'
import { HttpError } from '../middleware/errors.js'

const dayMs = 86400000
const halfHour = 30 * 60000
const offset = 330 * 60000 // IST is UTC+05:30 year-round

export const id = z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid identifier.')
export const date = z.iso.date().refine(value => value >= '2000-01-01' && value <= '9999-12-31', 'Invalid date.')
const time = z.string().regex(/^([01]\d|2[0-3]):(00|30)$/, 'Select a time on the hour or half hour.')
export const hours = z.strictObject({
  days: z.array(z.number().int().min(0).max(6)).max(7)
    .refine(values => new Set(values).size === values.length, 'Duplicate day.'),
  start: time, end: time
}).refine(value => value.start < value.end, 'Closing time must be after opening time.')

export function indiaDate(instant = Date.now()) {
  return new Date(Number(instant) + offset).toISOString().slice(0, 10)
}

function timestamp(day, time) {
  return Date.parse(day + 'T' + time + ':00+05:30')
}

// Fixed half-hour boundaries also prevent overlaps after a schedule change.
export function workingSlots(schedule, day) {
  const weekday = new Date(day + 'T00:00:00Z').getUTCDay()
  if (!schedule.days.includes(weekday)) return []
  const end = timestamp(day, schedule.end)
  const slots = []
  for (let value = timestamp(day, schedule.start); value + halfHour <= end; value += halfHour) {
    slots.push(value)
  }
  return slots
}

export function checkBooking(schedule, instant) {
  if (instant <= Date.now()) throw new HttpError(400, 'Select a future time.')
  if (!workingSlots(schedule, indiaDate(instant)).includes(instant.getTime())) {
    throw new HttpError(400, 'Choose a full 30-minute slot within working hours.')
  }
}

export async function freeSlots(schedule, day, count = 1) {
  const from = timestamp(day, '00:00')
  const bookings = await Appointment.find({
    doctorId: schedule.doctorId, status: 'booked',
    startsAt: { $gte: new Date(from), $lt: new Date(from + count * dayMs) }
  }).select('startsAt').lean()
  const busy = new Set(bookings.map(row => row.startsAt.getTime()))
  const result = []
  for (let i = 0; i < count; i++) {
    const current = indiaDate(from + i * dayMs)
    for (const slot of workingSlots(schedule, current)) {
      if (slot > Date.now() && !busy.has(slot)) result.push(new Date(slot))
    }
  }
  return result
}
