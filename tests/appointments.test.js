import 'dotenv/config'
import { randomBytes } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest'
import request from 'supertest'
import { MongoMemoryServer } from 'mongodb-memory-server-core'
import bcrypt from 'bcrypt'
import mongoose from 'mongoose'
import { createApp } from '../server/app.js'
import { connectDatabase } from '../server/config/database.js'
import User from '../server/models/User.js'
import Doctor from '../server/models/Doctor.js'
import Availability from '../server/models/Availability.js'
import Appointment from '../server/models/Appointment.js'
import { indiaDate } from '../server/services/slots.js'

let mongo, app, alice, bob, doctor, otherDoctor, doctorId, patientId
const password = randomBytes(12).toString('hex')
const day = indiaDate(Date.now() + 2 * 86400000)
const at = time => day + 'T' + time + ':00+05:30'
const startsAt = at('09:00')
const book = (agent, time = startsAt) => agent.post('/api/appointments').send({ doctorId, startsAt: time })
const action = (agent, visit, operation) => agent.patch('/api/appointments/' + visit._id + '/' + operation).send({})
const slots = () => request(app).get('/api/doctors/' + doctorId + '/slots').query({ date: day })

async function login(name, role) {
  const email = name + '@example.test'
  const user = await User.create({ name, email, role, passwordHash: await bcrypt.hash(password, 4) })
  const agent = request.agent(app)
  const response = await agent.post('/api/auth/login').send({ email, password }).expect(200)
  expect(response.headers['set-cookie'][0]).toContain('HttpOnly')
  expect(response.body.id).toBe(user.id)
  return { agent, id: user.id }
}

beforeAll(async () => {
  const windows = 'C:/Program Files/MongoDB/Server/9.0/bin/mongod.exe'
  const systemBinary = process.env.MONGOMS_SYSTEM_BINARY || (existsSync(windows) ? windows : undefined)
  mongo = await MongoMemoryServer.create({ binary: { systemBinary } })
  const uri = mongo.getUri('isolated')
  await connectDatabase(uri)
  app = createApp({ uri, secret: randomBytes(40).toString('hex') })
  const first = await login('Alice', 'patient')
  alice = first.agent
  patientId = first.id
  bob = (await login('Bob', 'patient')).agent
  const dr = await login('Rao', 'doctor')
  doctor = dr.agent
  doctorId = dr.id
  otherDoctor = (await login('Das', 'doctor')).agent
  await Doctor.create({ doctorId, specialty: 'Cardiology', portrait: 0, experience: 10 })
})

beforeEach(async () => {
  await Appointment.deleteMany({})
  await Availability.updateOne({ doctorId }, {
    days: [0, 1, 2, 3, 4, 5, 6], start: '09:00', end: '10:00'
  }, { upsert: true })
})

afterAll(async () => {
  await app?.locals.store.close()
  await mongoose.disconnect()
  await mongo?.stop()
})

test('health check reports readiness without creating a session', async () => {
  const result = await request(app).get('/healthz').expect(200, { ready: true })
  expect(result.headers['set-cookie']).toBeUndefined()
})

test('hosted startup requires a dedicated demo DB, preserves accounts and sets HTTPS cookies', async () => {
  const uri = mongo.getUri('caretime_demo')
  const secret = randomBytes(32).toString('base64')
  const demoPassword = randomBytes(32).toString('base64')
  const env = {
    ...process.env, NODE_ENV: 'production', CARETIME_DEMO: 'true',
    MONGODB_URI: uri, DEMO_PATIENT_PASSWORD: demoPassword, DEMO_DOCTOR_PASSWORD: demoPassword
  }
  function runSeed(changes = {}) {
    execFileSync(process.execPath, ['scripts/seed.js'], {
      env: { ...env, ...changes }, stdio: 'pipe'
    })
  }
  expect(() => runSeed({ MONGODB_URI: mongo.getUri('isolated') })).toThrow(/dedicated caretime_demo/)
  expect(() => runSeed({ CARETIME_DEMO: 'false' })).toThrow(/CARETIME_DEMO=true/)
  runSeed()
  runSeed({ DEMO_DOCTOR_PASSWORD: randomBytes(32).toString('hex') })

  const db = mongoose.connection.getClient().db('caretime_demo')
  expect(await db.collection('doctors').countDocuments()).toBe(6)
  expect(await db.collection('users').countDocuments()).toBe(8)
  const dr = await db.collection('users').findOne({ email: 'doctor@example.test' })
  expect(await bcrypt.compare(demoPassword, dr.passwordHash)).toBe(true)

  const hosted = createApp({ uri: mongo.getUri('isolated'), secret, production: true })
  try {
    const result = await request(hosted).post('/api/auth/login')
      .set('X-Forwarded-Proto', 'https')
      .send({ email: 'Alice@example.test', password }).expect(200)
    expect(result.headers['set-cookie'][0]).toMatch(/HttpOnly; Secure; SameSite=Lax/)
  } finally {
    await hosted.locals.store.close()
  }
}, 30000)

test('register, restore session and log out without exposing password hashes', async () => {
  const agent = request.agent(app)
  const data = { name: 'Sara', email: 'sara@example.test', password }
  await agent.post('/api/auth/register').send({ ...data, role: 'doctor' }).expect(400)
  const result = await agent.post('/api/auth/register').send(data).expect(201)
  expect(result.body.role).toBe('patient')
  expect(result.body.passwordHash).toBeUndefined()
  await agent.get('/api/auth/me').expect(200, result.body)
  await agent.post('/api/auth/register').send(data).expect(409)
  await agent.post('/api/auth/logout').send({}).expect(204)
  await agent.get('/api/appointments').expect(401)
})

test('directory filters by specialty and only returns public details', async () => {
  const result = await request(app).get('/api/doctors?specialty=Cardiology').expect(200)
  expect(result.body[0].id).toBe(doctorId)
  expect(result.body[0].email).toBeUndefined()
  await request(app).get('/api/doctors?specialty=Dentistry').expect(200, [])
})

test('returns complete IST slots, stores UTC, and hides booked times', async () => {
  const utc = new Date(startsAt).toISOString()
  expect((await slots()).body).toEqual([utc, new Date(at('09:30')).toISOString()])
  const { body } = await book(alice).expect(201)
  expect(body).toMatchObject({ startsAt: utc, patientId, status: 'booked' })
  expect((await slots()).body).not.toContain(utc)
})

test('simultaneous patients get exactly one 201, one 409 and one active row', async () => {
  const results = await Promise.all([book(alice), book(bob)])
  expect(results.map(r => r.status).sort()).toEqual([201, 409])
  expect(await Appointment.countDocuments({ doctorId, startsAt, status: 'booked' })).toBe(1)
})

test('rejects past visits', async () => {
  await book(alice, '2020-01-01T09:00:00+05:30').expect(400)
})

test.each(['08:30', '09:15', '09:45', '10:00'])('rejects off-grid or out-of-hours time %s', async time => {
  await book(alice, at(time)).expect(400)
})

test('validates dates, hours, days off and schedule ownership', async () => {
  await request(app).get('/api/doctors/' + doctorId + '/slots?date=2028-02-31').expect(400)
  const closed = { days: [], start: '09:00', end: '10:00' }
  await alice.put('/api/availability').send(closed).expect(403)
  await otherDoctor.put('/api/availability').send({ ...closed, doctorId }).expect(400)
  await doctor.put('/api/availability').send({ ...closed, end: '08:00' }).expect(400)
  await doctor.put('/api/availability').send(closed).expect(200)
  await slots().expect(200, [])
  await book(alice).expect(400)
})

test('rejects identity overrides, anonymous and cross-account access', async () => {
  await book(request(app)).expect(401)
  await book(doctor).expect(403)
  await bob.post('/api/appointments').send({ startsAt, doctorId, patientId }).expect(400)
  const { body } = await book(alice).expect(201)
  await bob.get('/api/appointments').expect(200, [])
  await otherDoctor.get('/api/appointments').expect(200, [])
  await action(bob, body, 'cancel').expect(404)
  await action(doctor, body, 'cancel').expect(403)
  await action(doctor, body, 'complete').expect(404)
  expect((await doctor.get('/api/appointments')).body).toHaveLength(1)
})

test('cancellation retains history, frees the slot and permits rebooking', async () => {
  const { body } = await book(alice).expect(201)
  await action(alice, body, 'cancel').expect(200)
  await action(alice, body, 'cancel').expect(404)
  expect((await alice.get('/api/appointments')).body[0].status).toBe('cancelled')
  expect((await slots()).body).toContain(body.startsAt)
  await book(bob).expect(201)
  expect(await Appointment.countDocuments()).toBe(2)
})

test('only the assigned doctor can complete a started appointment, once', async () => {
  const visit = await Appointment.create({ patientId, doctorId, startsAt: new Date(Date.now() - 3600000) })
  await action(alice, visit, 'cancel').expect(404)
  await action(alice, visit, 'complete').expect(403)
  await action(otherDoctor, visit, 'complete').expect(404)
  const result = await action(doctor, visit, 'complete').expect(200)
  expect(result.body.status).toBe('completed')
  await action(doctor, visit, 'complete').expect(404)
})
