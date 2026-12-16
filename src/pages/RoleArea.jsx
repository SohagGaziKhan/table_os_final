import { Link, Navigate, useParams } from 'react-router-dom'
import DashboardLayout from '../layouts/DashboardLayout.jsx'
import { Card, PageHeader } from '../components/ui.jsx'
import { useStore } from '../state/StoreContext.jsx'
import { MODULES } from '../data/mock.js'
import { OrdersPage, TablesPage } from './shared.jsx'
import { BookingsPage, CustomersPage, StaffPage } from './owner/People.jsx'
import { MenuPage } from './owner/Menu.jsx'
import { InventoryPage } from './owner/Inventory.jsx'
import ReportsPage from './owner/Reports.jsx'
import { PaymentSettingsPage } from './owner/SettingsPages.jsx'
import { CampaignsPage } from './owner/Campaigns.jsx'

const PAGES = { orders: <OrdersPage mode="owner" />, bookings: <BookingsPage />, menu: <MenuPage />, inventory: <InventoryPage />, customers: <CustomersPage />, reports: <ReportsPage />, staff: <StaffPage />, payments: <PaymentSettingsPage />, campaigns: <CampaignsPage /> }

/* Dashboard generated entirely from the role's View permissions. Create/Edit/Delete limits are applied
   presentationally: modules without Edit hide primary/destructive buttons (see .role-readonly in index.css). */
function Guarded({ perms, children }) {
  const readOnly = !perms.e && !perms.c && !perms.d
  return (
    <div className={readOnly ? 'role-readonly' : !perms.d ? 'role-nodelete' : ''}>
      {readOnly && <p className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">View-only access: you can look at this module but not change it.</p>}
      {children}
    </div>)
}

const useRole = () => { const { id } = useParams(); const { customRoles } = useStore(); return customRoles.find((r) => r.id === id) }
const usable = (role) => role && role.status === 'Active'
const visibleMods = (role) => MODULES.filter((m) => role.perms[m.key]?.v && (m.key === 'tables' || PAGES[m.key]))

export function RoleShell() {
  const role = useRole()
  const { logout } = useStore()
  if (!usable(role)) return <main className="grid min-h-screen place-items-center px-4 text-center"><div><p className="text-xl font-bold">This role is not available</p><p className="mt-1 text-ink-500">It does not exist or has been deactivated.</p><Link to="/owner/roles" className="btn-primary mt-4">Back to roles</Link></div></main>
  const base = `/role/${role.id}`
  const nav = [{ to: base, label: 'Overview', icon: '📊', end: true }, ...visibleMods(role).map((m) => ({ to: `${base}/${m.key}`, label: m.label, icon: m.icon }))]
  return <DashboardLayout centered roleLabel={role.name} user={role.name} nav={nav} audience={`role:${role.id}`} staffShell={{ bottom: nav.slice(0, 4), more: true, menuButton: false, profile: null }} onLogout={logout} />
}

export function RoleHome() {
  const role = useRole(); if (!usable(role)) return null
  const mods = visibleMods(role); const base = `/role/${role.id}`
  return (<><PageHeader title={`${role.name} dashboard`} subtitle={role.desc || 'Modules available to this role'} />
    {mods.length === 0 ? <Card className="text-center text-ink-500">No modules have been assigned to this role yet.</Card> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{mods.map((m) => { const p = role.perms[m.key]; return <Link key={m.key} to={`${base}/${m.key}`} className="card transition hover:-translate-y-1 hover:shadow-lg"><p className="text-3xl" aria-hidden>{m.icon}</p><h2 className="mt-1 font-bold">{m.label}</h2><p className="text-xs text-ink-500">{['c', 'v', 'e', 'd'].filter((a) => p[a]).map((a) => ({ c: 'Create', v: 'View', e: 'Edit', d: 'Delete' })[a]).join(' · ')}</p></Link> })}</div>}</>)
}

export function RoleModule() {
  const role = useRole(); const { module } = useParams()
  if (!usable(role)) return null
  const m = visibleMods(role).find((x) => x.key === module)
  if (!m) return <Navigate to={`/role/${role.id}`} replace />
  const perms = role.perms[m.key]
  return <Guarded perms={perms}>{m.key === 'tables' ? <TablesPage manage={!!perms.e || !!perms.c} /> : PAGES[m.key]}</Guarded>
}
