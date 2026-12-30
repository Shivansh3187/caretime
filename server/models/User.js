import { Schema, model } from 'mongoose'

const schema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true, unique: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, required: true, enum: ['patient', 'doctor'] }
})
export default model('User', schema)
