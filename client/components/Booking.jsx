import { useState } from 'react'
import { api, useResource } from '../api'
import { addDays, dayKey, longDate, shortDate, format, clock } from '../dates'
import { Modal, Portrait, Status } from './Common'

export default function Booking({ doctor, user, close, login, booked }) {
  const [day, setDay] = useState(dayKey(doctor.nextSlot || Date.now()))
  const [slot, setSlot] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const available = useResource('/doctors/' + doctor.id + '/slots?date=' + day)
  const today = dayKey()

  function choose(value) {
    if (!value || value < today || value > '9999-12-31') return
    setDay(value)
    setSlot('')
    setError('')
  }

  async function submit() {
    if (!user) return login()
    setBusy(true)
    try {
      await api('/appointments', 'POST', { doctorId: doctor.id, startsAt: slot })
      booked()
    } catch (err) {
      setError(err.message)
      setSlot('')
      setBusy(false)
      available.reload()
    }
  }

  return <Modal title={slot ? 'Confirm appointment' : 'Book appointment'} close={close} busy={busy}>
    <div className="flex items-center gap-4 mb-5">
      <Portrait doctor={doctor} />
      <div><h3>{doctor.name}</h3><p className="specialty">{doctor.specialty}</p></div>
    </div>
    {slot ? <div className="grid gap-5">
      <div className="summary">
        <h3>{longDate(slot)}</h3>
        <p>{clock(slot)} – {clock(Date.parse(slot) + 1800000)} IST</p>
      </div>
      <button className="primary" onClick={submit} disabled={busy}>
        {busy ? 'Booking…' : user ? 'Confirm booking' : 'Log in to book'}
      </button>
      <button className="link" disabled={busy} onClick={() => setSlot('')}>Change time</button>
    </div> : <>
      <label className="flex items-center justify-between">Select date
        <input className="date" type="date" value={day} min={today} max="9999-12-31"
          onChange={e => choose(e.target.value)} />
      </label>
      <div className="grid grid-cols-5 gap-1.5 my-4">
        {Array.from({ length: 5 }, (_, i) => {
          const value = addDays(today, i)
          return <button key={value} className="choice" aria-pressed={day === value} onClick={() => choose(value)}>
            {i === 0 ? 'Today' : format(value, { weekday: 'short' })}<br />{shortDate(value)}
          </button>
        })}
      </div>
      <strong>Available times</strong> <span className="text-sm muted">· 30 min · IST</span>
      {error && <p role="alert">{error}</p>}
      <Status resource={available} />
      {available.data?.length === 0 && <p className="summary mt-3">No slots on this date. Try another day.</p>}
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mt-3">
        {available.data?.map(time => <button key={time} className="choice" onClick={() => setSlot(time)}>
          {clock(time)}</button>)}
      </div>
    </>}
  </Modal>
}
