import { useState } from 'react'
import { api } from '../api'
import { Modal } from './Common'

export default function Auth({ register, close, onSuccess }) {
  const [signup, setSignup] = useState(register)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const values = Object.fromEntries(new FormData(event.currentTarget))
    try {
      const user = await api(signup ? '/auth/register' : '/auth/login', 'POST', values)
      onSuccess(user)
    } catch (err) {
      setBusy(false)
      setError(err.message)
    }
  }

  return <Modal title={signup ? 'Create a patient account' : 'Log in to Caretime'} close={close} busy={busy}>
    <form onSubmit={submit} className="grid gap-4">
      <p className="muted">{signup ? 'Use fictional details for this demo.' : 'Patients and doctors can log in here.'}</p>
      {signup && <label>Full name<input name="name" required minLength={2} maxLength={60} autoComplete="name" /></label>}
      <label>Email<input name="email" type="email" required autoComplete="email" /></label>
      <label>Password<input name="password" type="password" required minLength={8}
        placeholder={signup ? 'At least 8 characters' : ''} autoComplete={signup ? 'new-password' : 'current-password'} /></label>
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Log in'}</button>
      <button type="button" className="link" disabled={busy} onClick={() => { setSignup(!signup); setError('') }}>
        {signup ? 'Already registered? Log in' : 'New patient? Sign up'}
      </button>
    </form>
  </Modal>
}
