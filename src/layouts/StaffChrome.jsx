import { useEffect } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { cx } from '../components/ui.jsx'
import { useStore } from '../state/StoreContext.jsx'
import { tr } from '../data/i18n.js'

/* Shared mobile chrome for Waiter, Chef and custom roles (below lg only; desktop sidebar is unchanged). */
export function StaffMobileBar({ audience, user, onProfile, onMenu, showMenu }) {
  const { settings, notifications } = useStore()
  const unread = notifications.filter((n) => n.audience === audience && !n.read).length
  const base = audience.startsWith('role') ? `/role/${audience.split(':')[1]}` : `/${audience}`
  return (
    <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-ink-100 bg-white/95 px-3 py-2 backdrop-blur lg:hidden">
      <Link to="/" className="flex min-w-0 items-center gap-2" aria-label={`${settings.name} home`}>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-600 font-bold text-white">{settings.name[0]}</span>
        <span className="truncate font-display text-base font-bold">{settings.name}</span>
      </Link>
      <div className="flex items-center gap-1">
        <Link to={audience.startsWith('role') ? base : `${base}/notifications`} className="btn-ghost relative min-h-[44px] min-w-[44px] justify-center" aria-label={`Notifications, ${unread} unread`}>🔔
          {unread > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-[20px] place-items-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">{unread}</span>}</Link>
        {showMenu && <button className="btn-ghost min-h-[44px] min-w-[44px] justify-center" onClick={onMenu} aria-label="Open menu">☰</button>}
        <button className="min-h-[44px] min-w-[44px] rounded-full p-1" onClick={onProfile} aria-label="Open profile menu" aria-haspopup="dialog"><span className="grid h-9 w-9 place-items-center rounded-full bg-ink-900 text-sm font-bold text-white" aria-hidden>{user[0]}</span></button>
      </div>
    </header>
  )
}

/* items: [{to, label, icon, end?}] — exactly five for Waiter/Chef; `onMore` renders a "More" button as the last slot. */
export function StaffBottomNav({ items, label, onMore }) {
  const { lang } = useStore()
  const n = items.length + (onMore ? 1 : 0)
  return (
    <nav className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-ink-100 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label={label}>
      <ul className={cx('grid', n === 6 ? 'grid-cols-6' : n === 5 ? 'grid-cols-5' : n === 4 ? 'grid-cols-4' : n === 3 ? 'grid-cols-3' : 'grid-cols-2')}>
        {items.map((it) => (
          <li key={it.to}><NavLink to={it.to} end={it.end} className={({ isActive }) => cx('flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold', isActive ? 'text-brand-700' : 'text-ink-500')}>
            {({ isActive }) => <><span className="text-xl leading-none" aria-hidden>{it.icon}</span><span className="max-w-full truncate px-0.5">{tr(lang, it.label)}</span>{isActive && <span className="sr-only"> (current page)</span>}</>}</NavLink></li>))}
        {onMore && <li><button className="flex min-h-[56px] w-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-ink-500" onClick={onMore}><span className="text-xl leading-none" aria-hidden>☰</span>{tr(lang, 'More')}</button></li>}
      </ul>
    </nav>
  )
}

export function StaffProfileDrawer({ open, onClose, user, roleLabel, profilePath, onLogout }) {
  const { lang, setLang, mode, setMode } = useStore()
  const navigate = useNavigate()
  useEffect(() => { if (!open) return; const h = (e) => e.key === 'Escape' && onClose(); addEventListener('keydown', h); return () => removeEventListener('keydown', h) }, [open, onClose])
  const go = (to) => { onClose(); navigate(to) }
  return (
    <div className={cx('no-print fixed inset-0 z-50 lg:hidden', open ? '' : 'pointer-events-none')} aria-hidden={!open}>
      <div className={cx('absolute inset-0 bg-ink-900/50 transition-opacity duration-200', open ? 'opacity-100' : 'opacity-0')} onClick={onClose} />
      <aside role="dialog" aria-modal="true" aria-label="Profile menu" className={cx('absolute right-0 top-0 flex h-full w-[86vw] max-w-sm flex-col bg-white shadow-soft transition-transform duration-200', open ? 'translate-x-0' : 'translate-x-full')}>
        <div className="flex items-center gap-3 border-b border-ink-100 p-4">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-ink-900 font-bold text-white" aria-hidden>{user[0]}</span>
          <div className="min-w-0 flex-1"><p className="truncate font-bold">{user}</p><p className="text-xs text-ink-500">{roleLabel}</p></div>
          <button className="btn-ghost min-h-[44px] min-w-[44px] justify-center" onClick={onClose} aria-label="Close menu">✕</button>
        </div>
        <div className="flex-1 space-y-1 overflow-y-auto p-3">
          {profilePath && <button className="flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-semibold hover:bg-ink-100" onClick={() => go(profilePath)}><span aria-hidden>👤</span>{tr(lang, `${roleLabel} Profile`)}</button>}
          <button className="flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-medium hover:bg-ink-100" onClick={() => go('/site')}><span aria-hidden>🏡</span>{tr(lang, 'Home — public restaurant website')}</button>
          <p className="px-2 pb-1 pt-4 text-xs font-bold uppercase tracking-wide text-ink-500">{tr(lang, 'Preferences')}</p>
          <div className="space-y-3 px-2">
            <label className="block text-sm font-medium">{tr(lang, 'Language')}
              <select className="input mt-1" value={lang} onChange={(e) => setLang(e.target.value)}><option value="en">English</option><option value="bn">বাংলা (menu labels only)</option></select></label>
            <div role="group" aria-label="Theme mode" className="grid grid-cols-2 gap-2">
              <button className={cx('btn-ghost min-h-[44px] justify-center', mode === 'light' && 'ring-2 ring-brand-500')} aria-pressed={mode === 'light'} onClick={() => setMode('light')}>☀️ {tr(lang, 'Light')}</button>
              <button className={cx('btn-ghost min-h-[44px] justify-center', mode === 'dark' && 'ring-2 ring-brand-500')} aria-pressed={mode === 'dark'} onClick={() => setMode('dark')}>🌙 {tr(lang, 'Dark')}</button></div>
          </div>
        </div>
        <div className="border-t border-ink-100 p-3"><button className="btn-danger min-h-[44px] w-full justify-center" onClick={() => { onClose(); onLogout?.(); navigate('/') }}>{tr(lang, 'Log out')}</button></div>
      </aside>
    </div>
  )
}
