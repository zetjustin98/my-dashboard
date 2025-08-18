import React, { useEffect, useState } from 'react'
import { api, HeadersArg } from '../lib/api'
import type { Role } from '../App'

type Props = {
  headers: HeadersArg
  role: Role
  tenant: string | null
}

export const PromptPanel: React.FC<Props> = ({ headers, role, tenant }) => {
  const [data, setData] = useState<any>(null)
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const d = await api.get('/api/prompts', headers)
      setData(d)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [headers['x-role'], headers['x-tenant'], headers['x-username']])

  const customize = async () => {
    try {
      await api.postJson('/api/prompts/customize', { content }, headers)
      setContent('')
      await load()
      alert('Customized')
    } catch (e: any) {
      alert(e.message)
    }
  }

  if (loading) return <p>Loading...</p>
  if (error) return <p style={{ color: 'red' }}>{error}</p>
  if (!data) return null

  if (role === 'orgs') {
    return (
      <div>
        <p><b>Tenant:</b> {tenant}</p>
        <pre style={{ background: '#f6f8fa', padding: 8 }}>{data.prompt?.content || 'No prompt found'}</pre>
        <div style={{ marginTop: 8 }}>
          <textarea value={content} onChange={e => setContent(e.target.value)} rows={4} placeholder="Customize prompt..." />
          <br />
          <button onClick={customize} disabled={!content.trim()}>Save Customization</button>
        </div>
      </div>
    )
  }

  // admin overview
  return (
    <div>
      <h4>Master (latest)</h4>
      <pre style={{ background: '#f6f8fa', padding: 8 }}>{data.master?.content || 'No master'}</pre>
      <h4>Tenants</h4>
      <ul>
        {data.tenants?.map((t: any) => (
          <li key={t.tenant}>
            <b>{t.tenant}:</b> <code>v{t.current?.version ?? '-'}</code>
          </li>
        ))}
      </ul>
    </div>
  )
}
