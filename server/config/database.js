import mongoose from 'mongoose'
import User from '../models/User.js'
import Doctor from '../models/Doctor.js'
import Availability from '../models/Availability.js'
import Appointment from '../models/Appointment.js'

export async function connectDatabase(uri) {
  if (!uri) throw new Error('Missing MONGODB_URI. Run npm run setup first.')
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 })
  // Never accept requests before the unique booking index exists.
  await Promise.all([User, Doctor, Availability, Appointment].map(model => model.init()))
}
