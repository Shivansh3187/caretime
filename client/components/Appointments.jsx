import { useEffect, useState } from 'react'
import { CalendarDays, CalendarCheck2 } from 'lucide-react'
import { api, useResource } from '../api'
import { longDate, clock } from '../dates'
import { Modal, Status } from './Common'

export default function Appointments({ user, notify, find }) {
  const doctor = user.role === 'doctor'
  const visits = useResource('/appointments')
  const [tab, setTab] = useState('Upcoming')
  const [selected, setSelected] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15000)
    window.addEventListener('focus', visits.reload)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', visits.reload)
    }
  }, [])

  function category(visit) {
    if (visit.status === 'cancelled') return 'Cancelled'
    if (visit.status === 'completed' || Date.parse(visit.startsAt) <= now) return 'Past'
    return 'Upcoming'
  }
  const rows = (visits.data || []).filter(item => category(item) === tab)
  if (tab !== 'Upcoming') rows.reverse()
  const operation = doctor ? 'complete' : 'cancel'
  const other = doctor ? 'patientId' : 'doctorId'

  async function confirm() {
    setBusy(true)
    try {
      await api('/appointments/' + selected._id + '/' + operation, 'PATCH')
      notify(doctor ? 'Visit completed' : 'Appointment cancelled')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
      setSelected(null)
      visits.reload()
    }
  }

  return <section className="dashboard">
    <h1>{doctor ? 'Appointment schedule' : 'My appointments'}</h1>
    <p className="muted mt-2">{user.name} · All times in IST</p>
    <div className="tabs">
      {['Upcoming', 'Past', 'Cancelled'].map(name =>
        <button key={name} aria-pressed={tab === name} onClick={() => {
          setTab(name)
          setNow(Date.now())
          setError('')
          visits.reload()
        }}>{name}</button>)}
    </div>
    {error && <p role="alert">{error}</p>}
    <Status resource={visits} />
    {visits.data && !rows.length && <div className="state card flex-col">
      <CalendarDays size={32} />No {tab.toLowerCase()} appointments.
      {!doctor && <button className="link" onClick={find}>Find doctors</button>}
    </div>}
    <div className="grid gap-3">{rows.map(visit => {
      const actionable = visit.status === 'booked' && (doctor ? tab === 'Past' : tab === 'Upcoming')
      return <article className="card visit" key={visit._id}>
        <CalendarCheck2 className="text-teal-700" />
        <div className="grow">
          <h3>{visit[other].name}</h3>
          <p className="muted">{longDate(visit.startsAt)} · {clock(visit.startsAt)}</p>
        </div>
        <span className={'badge ' + visit.status}>{visit.status}</span>
        {actionable && <button className="secondary" onClick={() => { setSelected(visit); setError('') }}>
          {doctor ? 'Mark completed' : 'Cancel'}
        </button>}
      </article>
    })}</div>
    {selected && <Modal title={doctor ? 'Mark visit completed?' : 'Cancel appointment?'}
      close={() => setSelected(null)} busy={busy}>
      <p>{selected[other].name} · {longDate(selected.startsAt)} at {clock(selected.startsAt)} IST</p>
      <div className="flex justify-end mt-6 gap-3">
        <button className="plain" disabled={busy} onClick={() => setSelected(null)}>Go back</button>
        <button className="primary" disabled={busy} onClick={confirm}>
          {busy ? 'Saving…' : doctor ? 'Mark completed' : 'Yes, cancel'}
        </button>
      </div>
    </Modal>}
  </section>
}
