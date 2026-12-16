import { useState } from 'react'
import { NavLink, Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { cx } from '../components/ui.jsx'
import { ModeToggle, ThemeSelect } from '../components/ThemeSwitcher.jsx'
import { useStore } from '../state/StoreContext.jsx'
import { CustomerBottomNav, CustomerMobileBar, CustomerProfileDrawer } from './CustomerChrome.jsx'
import { StaffBottomNav, StaffMobileBar, StaffProfileDrawer } from './StaffChrome.jsx'

// nav: [{to, label, icon, end?, hidden?}]   audience: notification audience key (owner|waiter|chef|customer:<id>)
export default function DashboardLayout({ roleLabel, user, nav, dark = false, audience, onLogout, customerShell = false, staffShell = null, centered = false }) {
  const [open, setOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [bell, setBell] = useState(false)
  const { notifications, markRead, markAllRead } = useStore()
  const navigate = useNavigate()
  const mine = notifications.filter((n) => n.audience === audience).slice(0, 12)
  const unread = notifications.filter((n) => n.audience === audience && !n.read).length
  const items = nav.filter((n) => !n.hidden)
  const { pathname } = useLocation()
  const [openGroups, setOpenGroups] = useState({})
  const isOn = (n) => (n.end ? pathname === n.to : pathname === n.to || pathname.startsWith(n.to + '/'))
  const link = (n, indent) => (
    <NavLink key={n.to} to={n.to} end={n.end} onClick={() => setOpen(false)}
      className={({ isActive }) => cx('flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium', indent && 'ml-4', isActive ? 'bg-brand-600 text-white' : dark ? 'text-ink-300 hover:bg-ink-800' : 'text-ink-700 hover:bg-ink-100')}>
      <span aria-hidden>{n.icon}</span>{n.label}
    </NavLink>)
  const renderNav = () => {
    const out = []; const seen = new Set()
    items.forEach((n) => {
      if (!n.group) { out.push(link(n)); return }
      if (seen.has(n.group)) return
      seen.add(n.group)
      const members = items.filter((x) => x.group === n.group)
      const expanded = openGroups[n.group] ?? members.some(isOn)
      out.push(
        <div key={`g-${n.group}`} role="group" aria-label={n.group}>
          <button className={cx('flex min-h-[44px] w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-semibold', members.some(isOn) ? 'text-brand-500' : dark ? 'text-ink-300 hover:bg-ink-800' : 'text-ink-700 hover:bg-ink-100')}
            aria-expanded={expanded} onClick={() => setOpenGroups((g) => ({ ...g, [n.group]: !expanded }))}>
            <span className="flex items-center gap-3"><span aria-hidden>{n.groupIcon}</span>{n.group}</span><span aria-hidden className="text-xs">{expanded ? '▾' : '▸'}</span></button>
          {expanded && <div className="ml-3 space-y-1 border-l border-ink-100 pl-1">{members.map((m) => link(m, false))}</div>}
        </div>)
    })
    return out
  }

  const side = (
    <nav className="flex h-full flex-col gap-1 overflow-y-auto p-3" aria-label={`${roleLabel} navigation`}>
      <Link to="/" className="mb-4 flex items-center gap-2 px-3 py-2 text-lg font-extrabold">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-white">T</span> TableOS
      </Link>
      {renderNav()}
    </nav>
  )

  return (
    <div className="min-h-screen lg:flex">
      <aside className={cx('no-print hidden w-64 shrink-0 lg:block', dark ? 'bg-ink-900 text-white' : 'bg-white shadow-soft')}>
        <div className="sticky top-0 h-screen">{side}</div>
      </aside>

      {open && (
        <div className="no-print fixed inset-0 z-40 lg:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-ink-900/50" />
          <aside className={cx('absolute left-0 top-0 h-full w-72 max-w-[85vw]', dark ? 'bg-ink-900 text-white' : 'bg-white')} onClick={(e) => e.stopPropagation()}>{side}</aside>
        </div>
      )}

      <div className="min-w-0 flex-1">
        {customerShell && <CustomerMobileBar onProfile={() => setProfileOpen(true)} />}
        {staffShell && <StaffMobileBar audience={audience} user={user} showMenu={staffShell.menuButton} onMenu={() => setOpen(true)} onProfile={() => setProfileOpen(true)} />}
        <header className={cx('no-print sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-ink-100 bg-white/90 px-3 py-3 backdrop-blur sm:px-4', (customerShell || staffShell) && 'hidden lg:flex')}>
          <div className="flex items-center gap-2 sm:gap-3">
            <button className="btn-ghost lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">☰</button>
            <span className="rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-800">{roleLabel}</span>
          </div>
          <div className="relative flex items-center gap-2 sm:gap-3">
            <ThemeSelect className="hidden sm:block" />
            <ModeToggle />
            <button className="btn-ghost relative" onClick={() => setBell(!bell)} aria-label={`Notifications (${unread} unread)`} aria-expanded={bell}>🔔
              {unread > 0 && <span className="absolute -right-1 -top-1 grid h-4 min-w-[16px] place-items-center rounded-full bg-red-600 px-1 text-[10px] text-white">{unread}</span>}
            </button>
            {bell && (
              <div className="absolute right-0 top-12 z-40 w-[min(20rem,calc(100vw-1.5rem))] rounded-xl bg-white p-3 text-sm shadow-soft ring-1 ring-ink-100">
                <div className="mb-2 flex items-center justify-between"><b>Notifications</b><button className="text-xs text-brand-700 hover:underline" onClick={() => markAllRead(audience)}>Mark all read</button></div>
                {mine.length === 0 && <p className="py-3 text-ink-500">You are all caught up.</p>}
                {mine.map((n) => <button key={n.id} onClick={() => markRead(n.id)} className={cx('block w-full border-b border-ink-100 py-2 text-left last:border-0', !n.read && 'font-semibold')}>{!n.read && <span className="mr-1 text-brand-600">●</span>}{n.text}</button>)}
                <Link to={audience.startsWith('customer') ? '/customer/notifications' : audience.startsWith('role') ? `/role/${audience.split(':')[1]}` : `/${audience}/notifications`} onClick={() => setBell(false)} className="mt-2 block text-center text-xs font-semibold text-brand-700 hover:underline">View all notifications</Link>
              </div>
            )}
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold leading-tight">{user}</p>
              {onLogout
                ? <button className="text-xs text-ink-500 hover:underline" onClick={() => { onLogout(); navigate('/') }}>Log out</button>
                : <Link to="/" className="text-xs text-ink-500 hover:underline">Switch role</Link>}
            </div>
            <div className="grid h-9 w-9 place-items-center rounded-full bg-ink-900 text-sm font-bold text-white">{user[0]}</div>
          </div>
        </header>
        <main className={cx('mx-auto w-full p-3 sm:p-6', (roleLabel === 'Owner' || centered) && 'max-w-7xl', (customerShell || staffShell) && 'pb-24 lg:pb-6')}><Outlet /></main>
      </div>
      {staffShell && <><StaffBottomNav label={`${roleLabel} quick navigation`} items={staffShell.bottom.filter((b) => !b.hidden)} onMore={staffShell.more ? () => setOpen(true) : undefined} /><StaffProfileDrawer open={profileOpen} onClose={() => setProfileOpen(false)} user={user} roleLabel={roleLabel} profilePath={staffShell.profile} onLogout={onLogout} /></>}
      {customerShell && <><CustomerBottomNav /><CustomerProfileDrawer open={profileOpen} onClose={() => setProfileOpen(false)} onLogout={onLogout} /></>}
    </div>
  )
}
