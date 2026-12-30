import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import { CalendarDays, CheckCircle2, Clock3, LogOut, Stethoscope } from 'lucide-react'
import '@fontsource-variable/manrope'
import './style.css'
import { api, useResource } from './api'
import { Status } from './components/Common'
import Auth from './components/Auth'
import Directory from './components/Directory'
import Booking from './components/Booking'
import Appointments from './components/Appointments'
import Hours from './components/Hours'

function App() {
  const session = useResource('/auth/me')
  const [account, setAccount] = useState()
  const user = account === undefined ? session.data : account
  const doctor = user?.role === 'doctor'
  const [page, setPage] = useState('')
  const home = doctor ? 'visits' : 'find'
  const current = page || home
  const [auth, setAuth] = useState('')
  const [booking, setBooking] = useState(null)
  const [message, setMessage] = useState('')
  const [warning, setWarning] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => setMessage(''), 3600)
    return () => clearTimeout(timer)
  }, [message])

  function reset() {
    setAccount(null)
    setPage('')
    setBooking(null)
    setAuth('')
  }

  useEffect(() => {
    function expire() {
      reset()
      setAuth('login')
      setWarning('Session expired. Log in again.')
    }
    window.addEventListener('sessionExpired', expire)
    return () => window.removeEventListener('sessionExpired', expire)
  }, [])

  async function logout() {
    try {
      await api('/auth/logout', 'POST')
      reset()
      setMessage('Logged out')
    } catch (error) { setWarning(error.message) }
  }

  function signedIn(person) {
    setAccount(person)
    setWarning('')
    if (person.role === 'doctor' || auth === 'visits') {
      setBooking(null)
      setPage('visits')
    } else if (!booking) {
      setMessage('Welcome, ' + person.name)
    }
    setAuth('')
  }

  if (session.loading || session.error) return <Status resource={session} />
  const tabs = doctor
    ? [['visits', 'Appointments', CalendarDays], ['hours', 'Working hours', Clock3]]
    : [['find', 'Find doctors', Stethoscope], ['visits', 'My appointments', CalendarDays]]

  return <>
    <header><div className="shell bar">
      <button className="brand" onClick={() => setPage(home)}><img src="/mark.svg" alt="" />Caretime</button>
      <nav>{tabs.map(([id, label, Icon]) =>
        <button key={id} aria-current={id === current ? 'page' : undefined}
          onClick={() => !user && id === 'visits' ? setAuth('visits') : setPage(id)}>
          <Icon size={19} />{label}
        </button>)}</nav>
      {user ? <div className="flex gap-2 items-center">
        <span className="avatar" title={user.name}>{user.name.replace('Dr. ', '')[0]}</span>
        <button className="plain" onClick={logout}><LogOut size={17} />Log out</button>
      </div> : <div className="flex items-center gap-3">
        <button className="plain" onClick={() => setAuth('login')}>Log in</button>
        <button className="primary" onClick={() => setAuth('signup')}>Sign up</button>
      </div>}
    </div></header>
    <main className="shell">
      {warning && <p role="alert">{warning}</p>}
      {current === 'find' && <Directory open={setBooking} />}
      {current === 'visits' && <Appointments user={user} notify={setMessage} find={() => setPage('find')} />}
      {current === 'hours' && <Hours notify={setMessage} />}
    </main>
    {booking && <Booking doctor={booking} user={user} close={() => setBooking(null)}
      login={() => setAuth('login')} booked={() => {
        setBooking(null)
        setPage('visits')
        setMessage('Appointment booked')
      }} />}
    {auth && <Auth register={auth === 'signup'} close={() => setAuth('')} onSuccess={signedIn} />}
    {message && <div role="status" className="toast"><CheckCircle2 size={20} />{message}</div>}
  </>
}

createRoot(document.getElementById('root')).render(<App />)
