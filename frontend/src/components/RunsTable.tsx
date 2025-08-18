import React, { useEffect, useState } from 'react'
import { api, HeadersArg } from '../lib/api'
import type { Role } from '../App'

type Props = {
  headers: HeadersArg
  role: Role
}

type Run = {
  run_id: string
  status?: string
  metrics?: Record<string, number>
  params?: Record<string, string>
}

export const RunsTable: React.FC<Props> = ({ headers, role }) => {
  const [runs, setRuns] = useState<Run[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [feedbacks, setFeedbacks] = useState<Record<string, string>>({})

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const data = await api.get('/api/runs', headers)
      setRuns(data)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [headers['x-role'], headers['x-tenant'], headers['x-username']])

  const submitFeedback = async (run_id: string) => {
    const msg = feedbacks[run_id]
    if (!msg?.trim()) return
    try {
      await api.postJson('/api/feedback', { run_id, message: msg }, headers)
      setFeedbacks(prev => ({ ...prev, [run_id]: '' }))
      alert('Feedback submitted')
    } catch (e: any) {
      alert(e.message)
    }
  }

  return (
    <div>
      {loading && <p>Loading...</p>}
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <table style={{ borderCollapse: 'collapse', width: '100%' }}>
        <thead>
          <tr>
            <th style={{ borderBottom: '1px solid #ccc', textAlign: 'left' }}>run_id</th>
            <th style={{ borderBottom: '1px solid #ccc', textAlign: 'left' }}>status</th>
            <th style={{ borderBottom: '1px solid #ccc', textAlign: 'left' }}>metrics</th>
            <th style={{ borderBottom: '1px solid #ccc', textAlign: 'left' }}>params</th>
            {role !== 'guest' && <th style={{ borderBottom: '1px solid #ccc', textAlign: 'left' }}>feedback</th>}
          </tr>
        </thead>
        <tbody>
          {runs.map(r => (
            <tr key={r.run_id}>
              <td style={{ borderBottom: '1px solid #eee' }}>{r.run_id}</td>
              <td style={{ borderBottom: '1px solid #eee' }}>{r.status || '-'}</td>
              <td style={{ borderBottom: '1px solid #eee' }}>
                {r.metrics ? Object.entries(r.metrics).slice(0, 5).map(([k, v]) => (
                  <div key={k}><b>{k}</b>: {v}</div>
                )) : '-'}
              </td>
              <td style={{ borderBottom: '1px solid #eee' }}>
                {r.params ? Object.entries(r.params).slice(0, 5).map(([k, v]) => (
                  <div key={k}><b>{k}</b>: {v}</div>
                )) : '-'}
              </td>
              {role !== 'guest' && (
                <td style={{ borderBottom: '1px solid #eee' }}>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      value={feedbacks[r.run_id] || ''}
                      onChange={e => setFeedbacks(prev => ({ ...prev, [r.run_id]: e.target.value }))}
                      placeholder="Write feedback"
                    />
                    <button onClick={() => submitFeedback(r.run_id)}>Send</button>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      <div style={{ marginTop: 8 }}>
        <button onClick={load}>Refresh</button>
      </div>
    </div>
  )
}
