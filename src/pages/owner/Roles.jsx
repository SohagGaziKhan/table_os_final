import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Card, CheckField, Modal, PageHeader, SelectField, TextAreaField, TextField, cx, useConfirm, useToast } from '../../components/ui.jsx'
import { useStore } from '../../state/StoreContext.jsx'
import { MODULES, permissionLabels } from '../../data/mock.js'

const blank = () => ({ name: '', desc: '', status: 'Active', staff: [], perms: {} })
const ACTIONS = [['c', 'Create'], ['v', 'View'], ['e', 'Edit'], ['d', 'Delete']]

export function RolesPage() {
  const { permissions, savePermissions, customRoles, saveCustomRole, deleteCustomRole, staff } = useStore()
  const toast = useToast(); const confirm = useConfirm()
  const [draft, setDraft] = useState(permissions)
  const [role, setRole] = useState(null)
  const dirty = JSON.stringify(draft) !== JSON.stringify(permissions)
  const all = Object.keys(permissionLabels)
  const toggle = (r, perm) => setDraft((d) => ({ ...d, [r]: { ...d[r], [perm]: !d[r][perm] } }))
  const setPerm = (m, a, val) => setRole((r) => {
    const cur = { c: false, v: false, e: false, d: false, ...(r.perms[m] || {}), [a]: val }
    if (a !== 'v' && val) cur.v = true          // create/edit/delete imply view
    if (a === 'v' && !val) { cur.c = false; cur.e = false; cur.d = false }
    return { ...r, perms: { ...r.perms, [m]: cur } }
  })
  const save = () => {
    const res = saveCustomRole(role)
    if (!res.ok) return toast.error(res.error)
    toast.success('Role saved'); setRole(null)
  }
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Roles & Permissions" subtitle="Owner has full access. Customize Waiters and Chefs, or create your own roles."><button className="btn-ghost" disabled={!dirty} onClick={() => setDraft(permissions)}>Discard</button><button className="btn-primary" disabled={!dirty} onClick={() => { savePermissions(draft); toast.success('Permissions saved') }}>Save changes</button></PageHeader>
      <div className="grid gap-4 md:grid-cols-2">
        {['Waiter', 'Chef'].map((r) => (
          <Card key={r}><h2 className="mb-3 font-bold">{r}</h2>
            {all.map((p) => (
              <label key={p} className="flex min-h-[44px] items-center justify-between gap-3 border-b border-ink-100 text-sm last:border-0">{permissionLabels[p]}
                <input type="checkbox" className="h-5 w-5 accent-brand-600" checked={!!draft[r]?.[p]} onChange={() => toggle(r, p)} aria-label={`${r}: ${permissionLabels[p]}`} /></label>))}</Card>))}
      </div>
      <div className="mb-3 mt-8 flex items-center justify-between"><h2 className="text-xl font-bold">Custom roles</h2><button className="btn-primary" onClick={() => setRole(blank())}>+ Create role</button></div>
      {customRoles.length === 0 && <Card className="text-center text-ink-500">No custom roles yet. Create one to give staff a tailored dashboard.</Card>}
      <div className="grid gap-4 md:grid-cols-2">{customRoles.map((r) => {
        const mods = MODULES.filter((m) => r.perms[m.key]?.v)
        return (
          <Card key={r.id}>
            <div className="flex items-start justify-between gap-2"><div><h3 className="font-bold">{r.name}</h3><p className="text-sm text-ink-500">{r.desc || 'No description'}</p></div><Badge tone={r.status === 'Active' ? 'green' : 'gray'}>{r.status}</Badge></div>
            <p className="mt-2 text-xs text-ink-500">{mods.length} module{mods.length === 1 ? '' : 's'} · {r.staff.length} staff assigned</p>
            <div className="mt-1 flex flex-wrap gap-1">{mods.map((m) => <span key={m.key} className="rounded-full bg-brand-100 px-2 py-0.5 text-xs font-semibold text-brand-800">{m.label}</span>)}</div>
            <div className="mt-3 flex flex-wrap gap-2"><button className="btn-ghost btn-sm" onClick={() => setRole(JSON.parse(JSON.stringify(r)))}>Edit</button>
              <Link to={`/role/${r.id}`} className={cx('btn-ghost btn-sm', r.status !== 'Active' && 'pointer-events-none opacity-50')} aria-disabled={r.status !== 'Active'}>Open dashboard ↗</Link>
              <button className="btn-ghost btn-sm" onClick={async () => { if (await confirm({ title: 'Delete role?', message: `Delete “${r.name}”? Assigned staff lose this dashboard.`, confirmLabel: 'Delete' })) { deleteCustomRole(r.id); toast.success('Role deleted') } }}>Delete</button></div>
          </Card>)
      })}</div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Card><h2 className="mb-2 font-bold">Owner</h2><p className="text-sm text-ink-500">Full access to every module. Cannot be restricted.</p></Card>
        <Card><h2 className="mb-2 font-bold">Customer</h2><p className="text-sm text-ink-500">Guest QR ordering needs no login. Registered customers manage orders, bookings and campaigns.</p></Card>
      </div>
      <p className="mt-4 text-xs text-ink-500">Hiding menus in the interface is not a security boundary — a real backend must enforce these permissions. Here they are saved in this browser only.</p>

      <Modal open={!!role} onClose={() => setRole(null)} title={role?.id ? 'Edit role' : 'Create role'} footer={<><button className="btn-ghost" onClick={() => setRole(null)}>Cancel</button><button className="btn-primary" onClick={save}>Save role</button></>}>
        {role && <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2"><TextField label="Role name" value={role.name} onChange={(e) => setRole({ ...role, name: e.target.value })} /><SelectField label="Status" value={role.status} onChange={(e) => setRole({ ...role, status: e.target.value })} options={['Active', 'Inactive']} /></div>
          <TextAreaField label="Description" value={role.desc} onChange={(e) => setRole({ ...role, desc: e.target.value })} />
          <div><p className="label mb-1">Permissions</p>
            <div className="overflow-x-auto"><table className="w-full min-w-[420px] text-sm"><thead><tr className="text-left text-xs uppercase text-ink-500"><th className="py-1">Module</th>{ACTIONS.map(([, l]) => <th key={l} className="px-2 text-center">{l}</th>)}</tr></thead>
              <tbody>{MODULES.map((m) => <tr key={m.key} className="border-t border-ink-100"><td className="py-2">{m.icon} {m.label}</td>{ACTIONS.map(([a, l]) => <td key={a} className="px-2 text-center"><input type="checkbox" className="h-5 w-5 accent-brand-600" aria-label={`${m.label}: ${l}`} checked={!!role.perms[m.key]?.[a]} onChange={(e) => setPerm(m.key, a, e.target.checked)} /></td>)}</tr>)}</tbody></table></div>
            <p className="mt-1 text-xs text-ink-500">Create, Edit and Delete automatically include View. The role's menu shows only modules with View.</p></div>
          <div><p className="label mb-1">Assign staff</p>
            <div className="grid gap-1 sm:grid-cols-2">{staff.map((s) => <CheckField key={s.id} label={`${s.name} (${s.role})`} checked={role.staff.includes(s.id)} onChange={(e) => setRole({ ...role, staff: e.target.checked ? [...role.staff, s.id] : role.staff.filter((x) => x !== s.id) })} />)}</div></div>
        </div>}
      </Modal>
    </div>
  )
}
