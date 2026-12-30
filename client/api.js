import { useEffect, useState } from 'react'

export async function api(path, method = 'GET', data = {}) {
  const options = method === 'GET' ? {} : {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  }
  const response = await fetch('/api' + path, options)
  if (response.status === 204) return
  const body = await response.json().catch(() => { throw new Error('Could not reach the server.') })
  if (!response.ok) {
    const error = new Error(body.error)
    error.status = response.status
    if (error.status === 401 && path !== '/auth/login') window.dispatchEvent(new Event('sessionExpired'))
    throw error
  }
  return body
}

// Discard late responses when the user changes the date or leaves the page.
export function useResource(path) {
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState({})
  useEffect(() => {
    let active = true
    api(path).then(data => {
      if (active) setResult({ path, revision, data })
    }).catch(error => {
      if (active) setResult({ path, revision, error: error.message })
    })
    return () => { active = false }
  }, [path, revision])
  const current = result.path === path && result.revision === revision
  return {
    loading: !current, data: current ? result.data : undefined,
    error: current ? result.error : null, reload: () => setRevision(n => n + 1)
  }
}
