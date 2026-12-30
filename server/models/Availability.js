import { Schema, model } from 'mongoose'

const schema = new Schema({
  doctorId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  days: [{ type: Number, min: 0, max: 6 }], // Sunday = 0
  start: { type: String, required: true }, // HH:mm in India
  end: { type: String, required: true }
})
export default model('Availability', schema)
