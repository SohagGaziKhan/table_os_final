import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Card, Tabs, TextField, TextAreaField, SelectField, CheckField, Modal, PageHeader, money, useConfirm, useToast } from '../../components/ui.jsx'
import { ThemePicker } from '../../components/ThemeSwitcher.jsx'
import { useStore } from '../../state/StoreContext.jsx'
import { useForm } from '../../components/useForm.js'
import { required, phone as phoneRule, email as emailRule, url as urlRule, nonNegative, positive, integer } from '../../lib/validate.js'

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const SECTIONS = ['Restaurant', 'Hours', 'Payment', 'Tax & service', 'Orders', 'Tables & QR', 'Website', 'Social', 'Appearance']
const optUrl = (v) => (v ? urlRule(v) : '')

function SaveBar({ onSave, onReset, dirty }) {
  return <div className="mt-4 flex gap-2"><button className="btn-primary" onClick={onSave}>Save changes</button><button className="btn-ghost" disabled={!dirty} onClick={onReset}>Reset</button></div>
}

export default function SettingsPage() {
  const { settings, saveSettings, resetDemo } = useStore()
  const toast = useToast()
  const confirm = useConfirm()
  const [tab, setTab] = useState('Restaurant')
  const [sched, setSched] = useState(settings.schedule)
  const [holidays, setHolidays] = useState(settings.holidays)
  const [hol, setHol] = useState({ date: '', label: '' })
  const [bulk, setBulk] = useState({ open: settings.hours.open, close: settings.hours.close })
  const [vat, setVat] = useState(settings.vat)
  const [extra, setExtra] = useState(settings.extraCharge)
  const f = useForm({
    name: settings.name, tagline: settings.tagline, phone: settings.phone, email: settings.email, address: settings.address, about: settings.about,
    open: settings.hours.open, close: settings.hours.close, closedDays: settings.hours.closedDays,
    payMode: settings.payMode, cash: settings.payMethods.cash, card: settings.payMethods.card, bkash: settings.payMethods.bkash,
    taxRate: settings.taxRate, serviceRate: settings.serviceRate,
    delayMin: settings.order.delayMin, autoAccept: settings.order.autoAccept, allowGuestOrdering: settings.order.allowGuestOrdering,
    defaultSeats: settings.table.defaultSeats, cleaningRequired: settings.table.cleaningRequired,
    baseUrl: settings.qr.baseUrl, showWifi: settings.qr.showWifi, wifiName: settings.qr.wifiName,
    heroTitle: settings.website.heroTitle, showGallery: settings.website.showGallery, showBranches: settings.website.showBranches,
    facebook: settings.social.facebook, instagram: settings.social.instagram, tiktok: settings.social.tiktok,
    pFacebook: settings.publicity.platforms.Facebook, pInstagram: settings.publicity.platforms.Instagram, pTikTok: settings.publicity.platforms.TikTok, minViews: settings.publicity.minViews, requirePublic: settings.publicity.requirePublic,
  }, {
    name: [(v) => required(v, 'Restaurant name')], phone: [phoneRule], email: [emailRule], address: [(v) => required(v, 'Address')],
    open: [(v) => required(v, 'Opening time')], close: [(v) => required(v, 'Closing time')],
    taxRate: [(v) => nonNegative(v, 'Tax'), (v) => (Number(v) > 50 ? 'Tax cannot exceed 50%' : '')], serviceRate: [(v) => nonNegative(v, 'Service charge'), (v) => (Number(v) > 30 ? 'Service charge cannot exceed 30%' : '')],
    delayMin: [(v) => positive(v, 'Delay threshold'), (v) => integer(v, 'Delay threshold')], defaultSeats: [(v) => positive(v, 'Seats'), (v) => integer(v, 'Seats')],
    baseUrl: [(v) => urlRule(v)], facebook: [optUrl], instagram: [optUrl], tiktok: [optUrl], minViews: [(v) => nonNegative(v, 'Minimum views')],
  })
  const v = f.values
  const save = () => {
    if (!f.check()) { toast.error('Please fix the highlighted fields'); return }
    if (!(v.cash || v.card || v.bkash)) { toast.error('Enable at least one payment method'); setTab('Payment'); return }
    const badDay = DAYS.find((d) => !sched[d].closed && sched[d].open >= sched[d].close)
    if (badDay) { toast.error(`${badDay}: closing time must be after opening time`); setTab('Hours'); return }
    if (Number(vat.rate) < 0 || Number(vat.rate) > 50 || Number(extra.rate) < 0 || Number(extra.rate) > 30) { toast.error('VAT must be 0–50% and additional charge 0–30%'); setTab('Tax & service'); return }
    saveSettings({
      ...settings, schedule: sched, holidays, vat: { ...vat, rate: Number(vat.rate) }, extraCharge: { ...extra, rate: Number(extra.rate) }, name: v.name.trim(), tagline: v.tagline, phone: v.phone, email: v.email, address: v.address, about: v.about,
      hours: { open: sched.Monday.open, close: sched.Monday.close, closedDays: DAYS.filter((d) => sched[d].closed).join(', ') || 'None' }, payMode: v.payMode, payMethods: { cash: v.cash, card: v.card, bkash: v.bkash },
      taxRate: Number(v.taxRate), serviceRate: Number(v.serviceRate),
      order: { delayMin: Number(v.delayMin), autoAccept: v.autoAccept, allowGuestOrdering: v.allowGuestOrdering }, table: { defaultSeats: Number(v.defaultSeats), cleaningRequired: v.cleaningRequired },
      qr: { baseUrl: v.baseUrl.replace(/\/$/, ''), showWifi: v.showWifi, wifiName: v.wifiName }, website: { heroTitle: v.heroTitle, showGallery: v.showGallery, showBranches: v.showBranches },
      social: { facebook: v.facebook, instagram: v.instagram, tiktok: v.tiktok }, publicity: { platforms: { Facebook: v.pFacebook, Instagram: v.pInstagram, TikTok: v.pTikTok }, minViews: Number(v.minViews), requirePublic: v.requirePublic },
    })
    toast.success('Settings saved')
  }
  const reset = () => f.reset()
  const bar = <SaveBar onSave={save} onReset={reset} dirty />
  const T = (label, key, extra = {}) => <TextField label={label} value={v[key]} onChange={f.set(key)} error={f.errors[key]} {...extra} />
  const C = (label, key) => <CheckField label={label} checked={v[key]} onChange={f.set(key)} />

  return (
    <>
      <div className="mx-auto max-w-3xl"><PageHeader title="Restaurant Settings" subtitle="Changes apply across the owner, waiter, chef and customer experiences" />
      <Tabs tabs={SECTIONS} value={tab} onChange={setTab} /></div>
      <Card className="mx-auto max-w-3xl">
        {tab === 'Restaurant' && <div className="grid gap-3 sm:grid-cols-2">{T('Restaurant name', 'name')}{T('Tagline', 'tagline')}{T('Phone', 'phone')}{T('Email', 'email', { type: 'email' })}<TextField className="sm:col-span-2" label="Address" value={v.address} onChange={f.set('address')} error={f.errors.address} /><TextAreaField className="sm:col-span-2" label="About" value={v.about} onChange={f.set('about')} /></div>}
        {tab === 'Hours' && <div className="space-y-5">
          <div><h3 className="mb-2 font-bold">Weekly schedule</h3>
            <div className="mb-3 flex flex-wrap items-end gap-2 rounded-lg bg-ink-100/60 p-3"><TextField label="Same opening time" type="time" value={bulk.open} onChange={(e) => setBulk({ ...bulk, open: e.target.value })} /><TextField label="Same closing time" type="time" value={bulk.close} onChange={(e) => setBulk({ ...bulk, close: e.target.value })} />
              <button className="btn-ghost" onClick={() => { if (bulk.open >= bulk.close) return toast.error('Closing time must be after opening time'); setSched((s) => Object.fromEntries(DAYS.map((d) => [d, { ...s[d], open: bulk.open, close: bulk.close }]))); toast.success('Applied to every day — press Save changes to keep it') }}>Apply to all days</button>
              <button className="btn-ghost" onClick={() => { if (bulk.open >= bulk.close) return toast.error('Closing time must be after opening time'); setSched((s) => Object.fromEntries(DAYS.map((d) => [d, ['Friday', 'Saturday'].includes(d) ? s[d] : { ...s[d], open: bulk.open, close: bulk.close }]))) }}>Apply to Sun–Thu</button></div>
            <ul className="space-y-2">{DAYS.map((d) => (
              <li key={d} className="grid grid-cols-[6.5rem_1fr] items-center gap-2 sm:grid-cols-[8rem_auto_1fr_1fr]"><span className="font-medium">{d}</span>
                <CheckField label="Closed" checked={sched[d].closed} onChange={(e) => setSched((s) => ({ ...s, [d]: { ...s[d], closed: e.target.checked } }))} />
                <input type="time" className="input" aria-label={`${d} opens`} disabled={sched[d].closed} value={sched[d].open} onChange={(e) => setSched((s) => ({ ...s, [d]: { ...s[d], open: e.target.value } }))} />
                <input type="time" className="input" aria-label={`${d} closes`} disabled={sched[d].closed} value={sched[d].close} onChange={(e) => setSched((s) => ({ ...s, [d]: { ...s[d], close: e.target.value } }))} /></li>))}</ul></div>
          <div><h3 className="mb-2 font-bold">Holidays / closed days</h3>
            <div className="mb-2 flex flex-wrap items-end gap-2"><TextField label="Date" type="date" value={hol.date} onChange={(e) => setHol({ ...hol, date: e.target.value })} /><TextField label="Reason" value={hol.label} onChange={(e) => setHol({ ...hol, label: e.target.value })} />
              <button className="btn-ghost" onClick={() => { if (!hol.date) return toast.error('Choose a date'); if (holidays.some((h) => h.date === hol.date)) return toast.error('That date is already listed'); setHolidays([...holidays, { ...hol, label: hol.label.trim() || 'Closed' }].sort((a, b) => a.date.localeCompare(b.date))); setHol({ date: '', label: '' }) }}>Add</button></div>
            {holidays.length === 0 ? <p className="text-sm text-ink-500">No holidays added.</p> : <ul className="space-y-1">{holidays.map((h) => <li key={h.date} className="flex items-center justify-between rounded-lg bg-ink-100/60 px-3 py-2 text-sm"><span>{h.date} — {h.label}</span><button className="btn-ghost btn-sm" aria-label={`Remove ${h.date}`} onClick={() => setHolidays(holidays.filter((x) => x.date !== h.date))}>Remove</button></li>)}</ul>}</div></div>}
        {tab === 'Payment' && <div className="space-y-2"><p>Payment policy (Pay First / Pay Later) and all payment methods now live on their own page.</p><Link to="/owner/payment" className="btn-primary">Open Payment Settings</Link></div>}
        {tab === 'Tax & service' && <div className="grid gap-3 sm:grid-cols-2">{T('Tax (%)', 'taxRate', { type: 'number', min: 0 })}{T('Service charge (%)', 'serviceRate', { type: 'number', min: 0 })}
          <TextField label="VAT name" value={vat.name} onChange={(e) => setVat({ ...vat, name: e.target.value })} /><TextField label="VAT (%)" type="number" min={0} value={vat.rate} onChange={(e) => setVat({ ...vat, rate: e.target.value })} hint="Added to every bill after tax and service (only when prices exclude tax)." />
          <TextAreaField className="sm:col-span-2" label="Tax description" value={vat.description} onChange={(e) => setVat({ ...vat, description: e.target.value })} />
          <SelectField label="Prices include tax?" value={vat.included ? 'in' : 'ex'} onChange={(e) => setVat({ ...vat, included: e.target.value === 'in' })} options={[{ value: 'ex', label: 'Tax excluded (added at checkout)' }, { value: 'in', label: 'Tax included in menu prices' }]} />
          <TextField label="Additional charge name" value={extra.name} onChange={(e) => setExtra({ ...extra, name: e.target.value })} /><TextField label="Additional charge (%)" type="number" min={0} value={extra.rate} onChange={(e) => setExtra({ ...extra, rate: e.target.value })} />
          <TextAreaField className="sm:col-span-2" label="Government tax information (BIN / TIN / notes)" value={vat.govInfo} onChange={(e) => setVat({ ...vat, govInfo: e.target.value })} />
          <p className="text-sm text-ink-500 sm:col-span-2">Rates are entered by you — none are assumed. Example: a {money(1000)} bill → tax {money(1000 * (Number(v.taxRate) || 0) / 100)}, service {money(1000 * (Number(v.serviceRate) || 0) / 100)}.</p></div>}
        {tab === 'Orders' && <div className="space-y-3">{T('Mark orders delayed after (minutes)', 'delayMin', { type: 'number', min: 1 })}{C('Allow guest QR ordering without login', 'allowGuestOrdering')}{C('Auto-accept orders in kitchen', 'autoAccept')}</div>}
        {tab === 'Tables & QR' && <div className="grid gap-3 sm:grid-cols-2">{T('Default seats per table', 'defaultSeats', { type: 'number', min: 1 })}{T('QR base URL', 'baseUrl', { placeholder: 'https://yourrestaurant.com' })}<div className="space-y-2 sm:col-span-2">{C('Require cleaning before a table becomes available', 'cleaningRequired')}{C('Suggest Wi-Fi on the QR menu (optional for guests)', 'showWifi')}</div>{T('Wi-Fi name', 'wifiName')}</div>}
        {tab === 'Website' && <div className="space-y-3">{T('Homepage headline', 'heroTitle')}{C('Show gallery page', 'showGallery')}{C('Show branches page', 'showBranches')}</div>}
        {tab === 'Social' && <div className="space-y-6"><div className="grid gap-3 sm:grid-cols-2">{T('Facebook page', 'facebook')}{T('Instagram page', 'instagram')}{T('TikTok page', 'tiktok')}</div>
          <div><h3 className="mb-2 font-bold">Social publicity rules</h3><fieldset className="mb-3"><legend className="label mb-1">Platforms customers can post on</legend><div className="flex flex-wrap gap-4">{C('Facebook', 'pFacebook')}{C('Instagram', 'pInstagram')}{C('TikTok', 'pTikTok')}</div></fieldset>
            <div className="grid gap-3 sm:grid-cols-2">{T('Minimum reactions / views', 'minViews', { type: 'number', min: 0 })}<div className="flex items-end">{C('Posts must be public', 'requirePublic')}</div></div></div></div>}
        {tab === 'Appearance' && <div><p className="mb-3 text-sm text-ink-500">Theme presets change colours, typography, corner radius and shadows everywhere. Applies instantly.</p><ThemePicker />
          <div className="mt-6 border-t border-ink-100 pt-4"><h3 className="mb-1 font-bold">Demo data</h3><p className="mb-2 text-sm text-ink-500">Everything in this demo is stored in your browser only.</p>
            <button className="btn-ghost" onClick={async () => { if (await confirm({ title: 'Reset demo data?', message: 'This restores all demo orders, menu, customers and settings.', confirmLabel: 'Reset' })) { resetDemo(); toast.success('Demo data reset') } }}>Reset demo data</button></div></div>}
        {tab !== 'Appearance' && bar}
      </Card>
    </>
  )
}
export { Modal }
