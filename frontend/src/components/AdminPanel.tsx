import React, { useEffect, useState } from 'react'
import { api, HeadersArg } from '../lib/api'

type Props = {
  headers: HeadersArg
}

export const AdminPanel: React.FC<Props> = ({ headers }) => {
  const [content, setContent] = useState('')
  const [counts, setCounts] = useState<{ run_id: string; count: number }[]>([])

  async function loadCounts() {
    try {
      const d = await api.get('/api/feedback/counts', headers)
      setCounts(d)
    } catch {}
  }

  useEffect(() => { loadCounts() }, [headers['x-role'], headers['x-tenant'], headers['x-username']])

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

      <h4>Launch new master prompt version</h4>
      <textarea rows={4} value={content} onChange={e => setContent(e.target.value)} placeholder="New master prompt content" />
      <br />
      <button onClick={createMaster} disabled={!content.trim()}>Create</button>
    </div>
  )
}
