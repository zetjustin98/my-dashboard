import React, { useEffect, useMemo, useState } from 'react'
import { api } from './lib/api'
import { UserSelector } from './components/UserSelector'
import { RunsTable } from './components/RunsTable'
import { PromptPanel } from './components/PromptPanel'
import { AdminPanel } from './components/AdminPanel'

export type Role = 'guest' | 'orgs' | 'admin'

export default function App() {
  const [role, setRole] = useState<Role>(() => (localStorage.getItem('role') as Role) || 'guest')
  const [tenant, setTenant] = useState<string | null>(() => localStorage.getItem('tenant'))
  const [username, setUsername] = useState<string>(() => localStorage.getItem('username') || 'guest')

  useEffect(() => {
    localStorage.setItem('role', role)
    if (tenant) localStorage.setItem('tenant', tenant); else localStorage.removeItem('tenant')
    localStorage.setItem('username', username)
  }, [role, tenant, username])

  const headers = useMemo(() => ({
    'x-role': role,
    'x-tenant': tenant || '',
    'x-username': username,
  }), [role, tenant, username])

  return (
    <div style={{ margin: '16px', fontFamily: 'sans-serif' }}>
      <h1>AI Runs Dashboard</h1>
      <UserSelector role={role} tenant={tenant} username={username}
        onChangeRole={setRole} onChangeTenant={setTenant} onChangeUsername={setUsername} />

      <section>
        <h2>Runs</h2>
        <RunsTable headers={headers} role={role} />
      </section>

      {role !== 'guest' && (
        <section>
          <h2>Prompts</h2>
          <PromptPanel headers={headers} role={role} tenant={tenant} />
        </section>
      )}

      {role === 'admin' && (
        <section>
          <h2>Admin</h2>
          <AdminPanel headers={headers} />
        </section>
      )}
    </div>
  )
}
