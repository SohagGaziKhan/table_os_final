import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Card, CheckField, DataTable, Modal, PageHeader, SelectField, Tabs, TextAreaField, TextField, cx, money, useConfirm, useToast } from '../../components/ui.jsx'
import { useStore } from '../../state/StoreContext.jsx'
import { uid } from '../../lib/util.js'

const Wrap = ({ title, subtitle, children }) => <div className="mx-auto max-w-4xl"><PageHeader title={title} subtitle={subtitle} />{children}</div>
const num = (v) => (v === '' ? '' : Number(v))
const SaveRow = ({ onSave }) => <div className="mt-4 flex gap-2"><button className="btn-primary" onClick={onSave}>Save changes</button></div>
const note = 'Saved in this browser only (demo) — no backend or live gateway is connected.'

/* ------------------------------ Payment Settings ------------------------------ */
const METHODS = [
  ['cash', 'Cash', 'cash'], ['card', 'Card', 'card'], ['mobile', 'Mobile Banking', 'mobile'], ['gateway', 'Online Payment Gateway', 'gateway'], ['bank', 'Bank Transfer', 'bank'],
]
export function PaymentSettingsPage() {
  const { settings, saveSettings } = useStore()
  const toast = useToast()
  const [policy, setPolicy] = useState(settings.payMode)
  const [on, setOn] = useState({ cash: settings.payMethods.cash, card: settings.payMethods.card, mobile: settings.payMethodsExt.mobile && settings.payMethods.bkash !== false ? settings.payMethods.bkash : settings.payMethodsExt.mobile, gateway: settings.payMethodsExt.gateway, bank: settings.payMethodsExt.bank })
  const [cfg, setCfg] = useState(settings.payConfig)
  const set = (m, k) => (e) => setCfg((c) => ({ ...c, [m]: { ...c[m], [k]: e.target.value } }))
  const save = () => {
    if (!Object.values(on).some(Boolean)) return toast.error('Enable at least one payment method')
    if (on.bank && !(cfg.bank.bank.trim() && cfg.bank.account.trim())) return toast.error('Bank transfer needs a bank name and account number')
    if (on.mobile && !cfg.mobile.number.trim()) return toast.error('Mobile banking needs a merchant number')
    saveSettings({ ...settings, payMode: policy, payMethods: { cash: on.cash, card: on.card, bkash: on.mobile }, payMethodsExt: { mobile: on.mobile, gateway: on.gateway, bank: on.bank }, payConfig: cfg })
    toast.success('Payment settings saved')
  }
  return (
    <Wrap title="Payment Settings" subtitle="One payment policy applies to both website orders and table QR orders">
      <Card className="mb-4">
        <h2 className="mb-2 font-bold">Global payment policy</h2>
        <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Payment policy">
          {[['first', 'Pay First', 'Website and QR orders must be paid before the kitchen receives them.'], ['later', 'Pay Later', 'Website and QR orders go to the kitchen after waiter verification; pay after the meal.']].map(([v, t, d]) => (
            <label key={v} className={cx('cursor-pointer rounded-xl border p-4', policy === v ? 'border-brand-500 ring-2 ring-brand-500' : 'border-ink-100')}>
              <input type="radio" name="policy" className="mr-2 accent-brand-600" checked={policy === v} onChange={() => setPolicy(v)} /><b>{t}</b><p className="mt-1 text-sm text-ink-500">{d}</p></label>))}
        </div>
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        {METHODS.map(([k, label]) => (
          <Card key={k}>
            <div className="mb-2 flex items-center justify-between"><h3 className="font-bold">{label}</h3><CheckField label={on[k] ? 'Enabled' : 'Disabled'} checked={on[k]} onChange={(e) => setOn((o) => ({ ...o, [k]: e.target.checked }))} /></div>
            {k === 'cash' && <TextField label="Note" value={cfg.cash.note} onChange={set('cash', 'note')} />}
            {k === 'card' && <TextField label="Note" value={cfg.card.note} onChange={set('card', 'note')} />}
            {k === 'mobile' && <div className="space-y-2"><TextField label="Provider" value={cfg.mobile.provider} onChange={set('mobile', 'provider')} /><TextField label="Merchant number" value={cfg.mobile.number} onChange={set('mobile', 'number')} /></div>}
            {k === 'gateway' && <div className="space-y-2"><TextField label="Provider" value={cfg.gateway.provider} onChange={set('gateway', 'provider')} /><p className="text-xs text-amber-700">Demo only: no gateway is connected, so no online payment is actually processed.</p></div>}
            {k === 'bank' && <div className="space-y-2"><TextField label="Bank name" value={cfg.bank.bank} onChange={set('bank', 'bank')} /><TextField label="Account number" value={cfg.bank.account} onChange={set('bank', 'account')} /><TextField label="Branch" value={cfg.bank.branch} onChange={set('bank', 'branch')} /></div>}
          </Card>))}
      </div>
      <SaveRow onSave={save} /><p className="mt-2 text-xs text-ink-500">{note}</p>
    </Wrap>
  )
}

/* ------------------------------ Delivery Settings ------------------------------ */
export function DeliverySettingsPage() {
  const { settings, saveSettings } = useStore()
  const toast = useToast(); const confirm = useConfirm()
  const [d, setD] = useState(settings.delivery)
  const [area, setArea] = useState(null)
  const f = (k) => (e) => setD((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : num(e.target.value) }))
  const save = () => {
    for (const [k, l] of [['charge', 'Delivery charge'], ['minOrder', 'Minimum order'], ['freeAbove', 'Free delivery threshold'], ['etaMin', 'Estimated delivery time']]) if (d[k] === '' || d[k] < 0) return toast.error(`${l} must be zero or more`)
    saveSettings({ ...settings, delivery: d }); toast.success('Delivery settings saved')
  }
  const saveArea = () => {
    const name = area.name.trim()
    if (!name) return toast.error('Area name is required')
    if (d.areas.some((a) => a.id !== area.id && a.name.toLowerCase() === name.toLowerCase())) return toast.error('This area already exists')
    if (area.charge === '' || area.charge < 0) return toast.error('Charge must be zero or more')
    setD((x) => ({ ...x, areas: x.areas.some((a) => a.id === area.id) ? x.areas.map((a) => (a.id === area.id ? { ...area, name } : a)) : [...x.areas, { ...area, name }] })); setArea(null)
  }
  return (
    <Wrap title="Delivery Settings" subtitle="Home delivery rules, serviced areas and charges">
      <Card className="mb-4"><div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2"><CheckField label="Home delivery is available" checked={d.enabled} onChange={f('enabled')} /></div>
        <TextField label="Default delivery charge" type="number" min={0} value={d.charge} onChange={f('charge')} />
        <TextField label="Minimum order amount" type="number" min={0} value={d.minOrder} onChange={f('minOrder')} />
        <TextField label="Free delivery above" type="number" min={0} value={d.freeAbove} onChange={f('freeAbove')} hint="0 disables free delivery" />
        <TextField label="Estimated delivery time (minutes)" type="number" min={0} value={d.etaMin} onChange={f('etaMin')} />
      </div></Card>
      <Card>
        <div className="mb-3 flex items-center justify-between"><h2 className="font-bold">Delivery areas</h2><button className="btn-primary btn-sm" onClick={() => setArea({ id: uid('a'), name: '', charge: d.charge })}>+ Add area</button></div>
        <DataTable rows={d.areas} searchKeys={['name']} empty="No delivery areas yet." columns={[{ key: 'name', label: 'Area', sortable: true }, { key: 'charge', label: 'Charge', sortable: true, render: (a) => money(a.charge) },
          { key: 'act', label: '', render: (a) => <div className="flex gap-2"><button className="btn-ghost btn-sm" onClick={() => setArea(a)}>Edit</button><button className="btn-ghost btn-sm" onClick={async () => { if (await confirm({ title: 'Remove area?', message: `Stop delivering to ${a.name}?`, confirmLabel: 'Remove' })) setD((x) => ({ ...x, areas: x.areas.filter((y) => y.id !== a.id) })) }}>Remove</button></div> }]} />
      </Card>
      <SaveRow onSave={save} /><p className="mt-2 text-xs text-ink-500">Area changes apply when you press Save changes. {note}</p>
      <Modal open={!!area} onClose={() => setArea(null)} title={area && d.areas.some((a) => a.id === area.id) ? 'Edit area' : 'Add area'} footer={<><button className="btn-ghost" onClick={() => setArea(null)}>Cancel</button><button className="btn-primary" onClick={saveArea}>Save area</button></>}>
        {area && <div className="space-y-3"><TextField label="Area name" value={area.name} onChange={(e) => setArea({ ...area, name: e.target.value })} /><TextField label="Delivery charge" type="number" min={0} value={area.charge} onChange={(e) => setArea({ ...area, charge: num(e.target.value) })} /></div>}
      </Modal>
    </Wrap>
  )
}

/* ------------------------------ Booking Settings ------------------------------ */
export function BookingSettingsPage() {
  const { settings, saveSettings, customRoles } = useStore()
  const toast = useToast()
  const [b, setB] = useState(settings.booking)
  const f = (k, n) => (e) => setB((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : n ? num(e.target.value) : e.target.value }))
  const save = () => {
    if (b.enabled && b.open >= b.close) return toast.error('Booking closing time must be after opening time')
    for (const [k, l] of [['slotMin', 'Slot length'], ['durationMin', 'Reservation duration'], ['maxGuests', 'Maximum guests'], ['maxPerSlot', 'Maximum bookings per slot']]) if (!(b[k] > 0)) return toast.error(`${l} must be greater than zero`)
    if (b.minAdvanceHours < 0 || b.cancelHoursBefore < 0) return toast.error('Hours cannot be negative')
    saveSettings({ ...settings, booking: b }); toast.success('Booking settings saved')
  }
  return (
    <Wrap title="Booking Settings" subtitle="Reservation rules for the public website and customer dashboard">
      <Card><div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2"><CheckField label="Accept table bookings" checked={b.enabled} onChange={f('enabled')} /></div>
        <TextField label="Booking opens" type="time" value={b.open} onChange={f('open')} /><TextField label="Booking closes" type="time" value={b.close} onChange={f('close')} />
        <TextField label="Time slot length (minutes)" type="number" min={15} value={b.slotMin} onChange={f('slotMin', 1)} /><TextField label="Reservation duration (minutes)" type="number" min={15} value={b.durationMin} onChange={f('durationMin', 1)} />
        <TextField label="Maximum guests per booking" type="number" min={1} value={b.maxGuests} onChange={f('maxGuests', 1)} /><TextField label="Maximum bookings per slot" type="number" min={1} value={b.maxPerSlot} onChange={f('maxPerSlot', 1)} />
        <TextField label="Minimum advance notice (hours)" type="number" min={0} value={b.minAdvanceHours} onChange={f('minAdvanceHours', 1)} /><TextField label="Free cancellation until (hours before)" type="number" min={0} value={b.cancelHoursBefore} onChange={f('cancelHoursBefore', 1)} />
        <SelectField label="Booking confirmation" value={b.confirmation} onChange={f('confirmation')} options={[{ value: 'manual', label: 'Manual — staff verify each booking' }, { value: 'auto', label: 'Automatic — confirm instantly' }]} />
        <SelectField label="Who verifies bookings" value={b.verifier} onChange={f('verifier')} options={['Owner', 'Waiter', ...customRoles.filter((r) => r.status === 'Active').map((r) => r.name)]} hint="Grant access to custom roles in Roles & Permissions." />
        <TextAreaField className="sm:col-span-2" label="Reservation rules shown to guests" value={b.rules} onChange={f('rules')} />
      </div><SaveRow onSave={save} /><p className="mt-2 text-xs text-ink-500">{note}</p></Card>
    </Wrap>
  )
}

/* ------------------------------ Website Customization ------------------------------ */
const readImage = (file, cb, toast) => { if (!file) return; if (!file.type.startsWith('image/')) return toast.error('Please choose an image'); if (file.size > 150 * 1024) return toast.error('Image must be under 150 KB'); const r = new FileReader(); r.onload = () => cb(r.result); r.readAsDataURL(file) }
const SEO_PAGES = ['Home', 'Menu', 'About', 'Contact']
export function WebsitePage() {
  const { settings, saveSettings } = useStore()
  const toast = useToast()
  const [tab, setTab] = useState('Pages')
  const [site, setSite] = useState(settings.site)
  const [hero, setHero] = useState(settings.website.heroTitle)
  const [drag, setDrag] = useState(null)
  const [seoPage, setSeoPage] = useState('Home')
  const move = (i, to) => setSite((s) => { if (to < 0 || to >= s.homeSections.length) return s; const a = [...s.homeSections]; const [x] = a.splice(i, 1); a.splice(to, 0, x); return { ...s, homeSections: a } })
  const save = () => {
    for (const p of SEO_PAGES) { const sl = site.seo[p].slug; if (!/^\/[a-z0-9/-]*$/.test(sl)) { setTab('SEO'); setSeoPage(p); return toast.error(`${p}: slug must start with / and use lowercase letters, numbers or hyphens`) } }
    if (!hero.trim()) return toast.error('Homepage headline is required')
    saveSettings({ ...settings, site, website: { ...settings.website, heroTitle: hero.trim() } }); toast.success('Website settings saved')
  }
  const seo = site.seo[seoPage]
  const setSeo = (k) => (e) => setSite((s) => ({ ...s, seo: { ...s.seo, [seoPage]: { ...s.seo[seoPage], [k]: e.target.value } } }))
  const img = (k, label) => (
    <div><p className="label mb-1">{label}</p>{site[k] ? <img src={site[k]} alt={`${label} preview`} className="mb-2 h-24 w-full rounded-lg object-contain ring-1 ring-ink-100" /> : <p className="mb-2 rounded-lg bg-ink-100/60 p-4 text-center text-xs text-ink-500">No image</p>}
      <input type="file" accept="image/*" aria-label={`${label} upload`} className="w-full max-w-full text-sm" onChange={(e) => readImage(e.target.files[0], (d) => setSite((s) => ({ ...s, [k]: d })), toast)} />
      {site[k] && <button className="btn-ghost btn-sm mt-1" onClick={() => setSite((s) => ({ ...s, [k]: '' }))}>Remove</button>}</div>)
  return (
    <Wrap title="Website Customization" subtitle="Control what the public website shows">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><Tabs tabs={['Pages', 'Homepage', 'Branding', 'SEO']} value={tab} onChange={setTab} /><Link to="/site" target="_blank" className="btn-ghost btn-sm">Preview website ↗</Link></div>
      <Card>
        {tab === 'Pages' && <div><p className="mb-2 text-sm text-ink-500">Hidden pages disappear from the website navigation and show a “not available” notice if opened directly.</p>
          <ul className="grid gap-1 sm:grid-cols-2">{Object.keys(site.pages).map((p) => <li key={p} className="flex min-h-[44px] items-center justify-between rounded-lg px-2 hover:bg-ink-100/50"><span>{p}</span>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5 accent-brand-600" disabled={p === 'Home'} checked={site.pages[p]} onChange={(e) => setSite((s) => ({ ...s, pages: { ...s.pages, [p]: e.target.checked } }))} aria-label={`Show ${p} page`} />{site.pages[p] ? 'Visible' : 'Hidden'}</label></li>)}</ul></div>}
        {tab === 'Homepage' && <div className="space-y-4"><TextField label="Homepage headline" value={hero} onChange={(e) => setHero(e.target.value)} />
          <div><p className="label mb-1">Sections — drag to reorder, or use the arrows</p>
            <ul className="space-y-2">{site.homeSections.map((s, i) => (
              <li key={s.id} draggable onDragStart={() => setDrag(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (drag !== null) move(drag, i); setDrag(null) }}
                className={cx('flex items-center gap-2 rounded-lg border border-ink-100 bg-white p-2', drag === i && 'opacity-50')}>
                <span aria-hidden className="cursor-grab px-1 text-ink-300">⋮⋮</span><span className="flex-1 font-medium">{s.label}</span>
                <button className="btn-ghost btn-sm" aria-label={`Move ${s.label} up`} disabled={i === 0} onClick={() => move(i, i - 1)}>↑</button>
                <button className="btn-ghost btn-sm" aria-label={`Move ${s.label} down`} disabled={i === site.homeSections.length - 1} onClick={() => move(i, i + 1)}>↓</button>
                <label className="flex items-center gap-1 text-sm"><input type="checkbox" className="h-5 w-5 accent-brand-600" checked={s.on} onChange={(e) => setSite((x) => ({ ...x, homeSections: x.homeSections.map((y) => (y.id === s.id ? { ...y, on: e.target.checked } : y)) }))} aria-label={`Show ${s.label}`} />{s.on ? <Badge tone="green">Shown</Badge> : <Badge tone="gray">Hidden</Badge>}</label></li>))}</ul></div></div>}
        {tab === 'Branding' && <div className="grid gap-4 sm:grid-cols-3">{img('logo', 'Restaurant logo')}{img('favicon', 'Favicon')}{img('banner', 'Banner image')}<p className="text-xs text-ink-500 sm:col-span-3">Images are stored in this browser (150 KB max each).</p></div>}
        {tab === 'SEO' && <div className="space-y-3"><SelectField label="Page" value={seoPage} onChange={(e) => setSeoPage(e.target.value)} options={SEO_PAGES} />
          <TextField label="Page title" value={seo.title} onChange={setSeo('title')} /><TextAreaField label="Meta description" value={seo.description} onChange={setSeo('description')} hint={`${seo.description.length}/160 characters`} />
          <TextField label="URL slug" value={seo.slug} onChange={setSeo('slug')} /><TextField label="Featured image URL" value={seo.image} onChange={setSeo('image')} /></div>}
      </Card>
      <SaveRow onSave={save} /><p className="mt-2 text-xs text-ink-500">{note}</p>
    </Wrap>
  )
}
