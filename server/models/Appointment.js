import { Schema, model } from 'mongoose'

const schema = new Schema({
  doctorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  patientId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  startsAt: { type: Date, required: true },
  status: { type: String, enum: ['booked', 'cancelled', 'completed'], default: 'booked' }
}, { timestamps: true })

// MongoDB arbitrates simultaneous inserts. History stays outside this index.
schema.index({ doctorId: 1, startsAt: 1 }, {
  unique: true,
  partialFilterExpression: { status: 'booked' }
})
schema.index({ patientId: 1, startsAt: 1 })
schema.index({ doctorId: 1, status: 1, startsAt: 1 })
export default model('Appointment', schema)
