import { useState } from 'react'
import { api, useResource } from '../api'
import { Status } from './Common'

const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const times = Array.from({ length: 48 }, (_, i) =>
  String(Math.floor(i / 2)).padStart(2, '0') + (i % 2 ? ':30' : ':00'))

function Editor({ schedule, notify }) {
  const [days, setDays] = useState(schedule.days)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  function toggle(day) {
    setDays(days.includes(day) ? days.filter(d => d !== day) : [...days, day])
  }
  async function save(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const values = Object.fromEntries(new FormData(event.currentTarget))
    try {
      await api('/availability', 'PUT', { ...values, days })
      notify('Working hours saved')
    } catch (err) {
      setError(err.message)
    } finally { setBusy(false) }
  }

  return <form className="card grid gap-6 p-6 mt-6 max-w-2xl" onSubmit={save}>
    <fieldset disabled={busy}>
      <legend className="font-bold mb-3">Working days</legend>
      <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
        {names.map((name, i) => <button className="choice" type="button" key={name}
          aria-pressed={days.includes(i)} onClick={() => toggle(i)}>{name}</button>)}
      </div>
    </fieldset>
    {!days.length && <p>All days closed. Saving will pause new bookings.</p>}
    <div className="grid grid-cols-2 gap-5">
      {['start', 'end'].map(key => <label key={key}>{key === 'start' ? 'Opens' : 'Closes'} (IST)
        <select disabled={busy} name={key} defaultValue={schedule[key]}>
          {times.map(time => <option key={time}>{time}</option>)}
        </select></label>)}
    </div>
    <p className="muted">These hours apply to every selected day. Existing appointments stay on your schedule.</p>
    {error && <p role="alert">{error}</p>}
    <button className="primary justify-self-start" disabled={busy}>{busy ? 'Saving…' : 'Save hours'}</button>
  </form>
}

export default function Hours({ notify }) {
  const schedule = useResource('/availability')
  return <section className="dashboard">
    <h1>Working hours</h1>
    <Status resource={schedule} />
    {schedule.data && <Editor schedule={schedule.data} notify={notify} />}
  </section>
}
