import React, { useEffect, useState } from 'react'
import { api, HeadersArg } from '../lib/api'

type Props = {
  headers: HeadersArg
}

export const AdminPanel: React.FC<Props> = ({ headers }) => {
  const [content, setContent] = useState('')
  const [counts, setCounts] = useState<{ run_id: string; count: number }[]>([])
  const [recent, setRecent] = useState<any[]>([])
  const [loadingRecent, setLoadingRecent] = useState(false)

  async function loadCounts() {
    try {
      const d = await api.get('/api/feedback/counts', headers)
      setCounts(d)
    } catch {}
  }

  async function loadRecent() {
    setLoadingRecent(true)
    try {
      const d = await api.get('/api/feedback/recent?limit=20', headers)
      setRecent(d)
    } catch {}
    finally { setLoadingRecent(false) }
  }

  useEffect(() => { loadCounts(); loadRecent() }, [headers['x-role'], headers['x-tenant'], headers['x-username']])

  const createMaster = async () => {
    if (!content.trim()) return
    try {
      await api.postJson('/api/admin/prompts/new-version', { content }, headers)
      setContent('')
      alert('Created new master version')
    } catch (e: any) {
      alert(e.message)
    }
  }

  return (
    <div>
      <h4>Feedback counts</h4>
      <button onClick={loadCounts}>Refresh</button>
      <ul>
        {counts.map(c => (
          <li key={c.run_id}><b>{c.run_id}</b>: {c.count}</li>
        ))}
      </ul>

      <h4>Recent feedbacks</h4>
      <button onClick={loadRecent}>Refresh</button>
      {loadingRecent && <div style={{ fontSize: 12, color: '#666' }}>Loading...</div>}
      <ul>
        {recent.map((f: any) => (
          <li key={f.id}>
            <b>{f.user?.username || 'unknown'}</b> on <code>{f.run_id}</code>: {f.message}
            <span style={{ color: '#888', marginLeft: 6 }}>{new Date(f.created_at).toLocaleString()}</span>
          </li>
        ))}
        {recent.length === 0 && !loadingRecent && <li style={{ color: '#666' }}>No feedbacks</li>}
      </ul>

      <h4>Launch new master prompt version</h4>
      <textarea rows={4} value={content} onChange={e => setContent(e.target.value)} placeholder="New master prompt content" />
      <br />
      <button onClick={createMaster} disabled={!content.trim()}>Create</button>
    </div>
  )
}

