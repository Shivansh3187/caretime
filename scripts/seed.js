import 'dotenv/config'
import bcrypt from 'bcrypt'
import mongoose from 'mongoose'
import { connectDatabase } from '../server/config/database.js'
import User from '../server/models/User.js'
import Doctor from '../server/models/Doctor.js'
import Availability from '../server/models/Availability.js'
import Appointment from '../server/models/Appointment.js'

const doctors = [
  ['Dr. Ananya Rao', 'Cardiology', 12, '09:00', '17:00'],
  ['Dr. Arjun Mehta', 'General Medicine', 16, '10:00', '18:00'],
  ['Dr. Priya Nair', 'Dermatology', 14, '09:30', '16:30'],
  ['Dr. Vikram Shah', 'Orthopaedics', 24, '11:00', '19:00'],
  ['Dr. Maya Das', 'Paediatrics', 8, '09:00', '15:00'],
  ['Dr. Kabir Roy', 'Cardiology', 10, '10:30', '17:30']
]

async function account(name, email, role, password) {
  if (!password || password.length < 8 || Buffer.byteLength(password) > 72) {
    throw new Error('Check the demo passwords in .env (8–72 bytes).')
  }
  const passwordHash = await bcrypt.hash(password, 12)
  return User.findOneAndUpdate({ email, role }, { name, passwordHash }, { upsert: true, returnDocument: 'after' })
}

async function seedDemo() {
  const patient = await account('Riya Sen', 'patient@example.test', 'patient', process.env.DEMO_PATIENT_PASSWORD)
  await account('Dev Kapoor', 'dev@example.test', 'patient', process.env.DEMO_PATIENT_PASSWORD)

  for (const [portrait, [name, specialty, experience, start, end]] of doctors.entries()) {
    const email = portrait === 0 ? 'doctor@example.test' : 'doctor' + (portrait + 1) + '@example.test'
    const doctor = await account(name, email, 'doctor', process.env.DEMO_DOCTOR_PASSWORD)
    const doctorId = doctor._id
    await Doctor.updateOne({ doctorId }, { specialty, experience, portrait }, { upsert: true })
    // Keep any working hours that were edited through the dashboard.
    await Availability.updateOne({ doctorId }, {
      $setOnInsert: { days: [1, 2, 3, 4, 5, 6], start, end }
    }, { upsert: true })

    // A fixed past visit lets the interviewer try completion without waiting.
    if (portrait === 0) {
      const visit = { doctorId, patientId: patient._id, startsAt: new Date('2025-01-06T10:00:00+05:30') }
      await Appointment.updateOne(visit, { $setOnInsert: { status: 'booked' } }, { upsert: true })
    }
  }
  console.log('Seeded 6 fictional doctors and 2 patients.')
}

try {
  const hosted = process.env.NODE_ENV === 'production'
  const uri = process.env.MONGODB_URI
  if (hosted && (process.env.CARETIME_DEMO !== 'true' || URL.parse(uri)?.pathname !== '/caretime_demo')) {
    throw new Error('Hosted seed requires CARETIME_DEMO=true and a dedicated caretime_demo database.')
  }
  await connectDatabase(uri)
  if (hosted) {
    // Cloud restarts must preserve the existing accounts, hours and visits.
    const setup = mongoose.connection.collection('demo_setup')
    const marker = { _id: 'initial-seed' }
    if (!await setup.findOne(marker)) {
      await seedDemo()
      await setup.updateOne(marker, { $set: { completedAt: new Date() } }, { upsert: true })
    }
  } else {
    await seedDemo()
  }
} finally {
  await mongoose.disconnect()
}

