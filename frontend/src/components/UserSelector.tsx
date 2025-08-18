import React from 'react'
import type { Role } from '../App'

type Props = {
  role: Role
  tenant: string | null
  username: string
  onChangeRole: (r: Role) => void
  onChangeTenant: (t: string | null) => void
  onChangeUsername: (u: string) => void
}

export const UserSelector: React.FC<Props> = ({ role, tenant, username, onChangeRole, onChangeTenant, onChangeUsername }) => {
  return (
    <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 12 }}>
      <label>
        Role:
        <select value={role} onChange={e => onChangeRole(e.target.value as Role)} style={{ marginLeft: 6 }}>
          <option value="guest">guest</option>
          <option value="orgs">orgs</option>
          <option value="admin">admin</option>
        </select>
      </label>

      <label>
        Username:
        <input value={username} onChange={e => onChangeUsername(e.target.value)} style={{ marginLeft: 6 }} placeholder="e.g. alice" />
      </label>

      {role !== 'guest' && (
        <label>
          Tenant:
          <input value={tenant || ''} onChange={e => onChangeTenant(e.target.value || null)} style={{ marginLeft: 6 }} placeholder="org_1" />
        </label>
      )}
    </div>
  )
}
