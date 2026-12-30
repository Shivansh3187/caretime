import { Schema, model } from 'mongoose'

// doctorId always means the doctor's User id, including on appointments.
const schema = new Schema({
  doctorId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  specialty: { type: String, required: true },
  experience: { type: Number, required: true },
  portrait: { type: Number, required: true }
})
export default model('Doctor', schema)
