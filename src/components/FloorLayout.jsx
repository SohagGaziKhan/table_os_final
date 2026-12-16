import { useRef, useState } from 'react'
import { cx } from './ui.jsx'

const SIZES = { S: 56, M: 72, L: 96 }
const dot = { available: 'bg-emerald-100 border-emerald-500', occupied: 'bg-red-100 border-red-500', reserved: 'bg-amber-100 border-amber-500', billing: 'bg-sky-100 border-sky-500', cleaning: 'bg-violet-100 border-violet-500', cleaned: 'bg-violet-100 border-violet-500' }
const label = (s) => (['billing', 'cleaning', 'cleaned'].includes(s) ? 'Unavailable' : s === 'occupied' ? 'Occupied' : s === 'reserved' ? 'Reserved' : 'Available')
const defaultPos = (i) => ({ x: 12 + (i % 5) * 18, y: 18 + Math.floor(i / 5) * 30 })
const clamp = (n) => Math.min(94, Math.max(6, n))

/* Drag-and-drop floor plan. Positions are stored as percentages on the table (`pos`), shape/size in `shape`/`size`. */
export default function FloorLayout({ tables, onChange, editable }) {
  const box = useRef(null)
  const [sel, setSel] = useState('')
  const [drag, setDrag] = useState(null) // {id,x,y}
  const selected = tables.find((t) => t.id === sel)
  const place = (e) => { const r = box.current.getBoundingClientRect(); return { x: clamp(((e.clientX - r.left) / r.width) * 100), y: clamp(((e.clientY - r.top) / r.height) * 100) } }
  const start = (e, t) => { if (!editable) return; e.currentTarget.setPointerCapture(e.pointerId); setSel(t.id); setDrag({ id: t.id, ...place(e) }) }
  const move = (e) => { if (drag) setDrag({ id: drag.id, ...place(e) }) }
  const end = () => { if (!drag) return; const t = tables.find((x) => x.id === drag.id); onChange({ ...t, pos: { x: Math.round(drag.x), y: Math.round(drag.y) } }); setDrag(null) }
  const key = (e, t) => {
    const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key]
    if (!d || !editable) return
    e.preventDefault(); const p = t.pos || defaultPos(tables.indexOf(t)); onChange({ ...t, pos: { x: clamp(p.x + d[0]), y: clamp(p.y + d[1]) } })
  }
  return (
    <div>
      <div ref={box} className="relative h-72 touch-none overflow-hidden rounded-xl2 border-2 border-dashed border-ink-100 bg-ink-100/30 sm:h-96" onPointerMove={move} onPointerUp={end} role="group" aria-label="Floor layout">
        {tables.map((t, i) => {
          const p = drag?.id === t.id ? drag : t.pos || defaultPos(i); const s = SIZES[t.size || 'M']
          return (
            <button key={t.id} type="button" onPointerDown={(e) => start(e, t)} onKeyDown={(e) => key(e, t)} onClick={() => setSel(t.id)} onFocus={() => setSel(t.id)}
              aria-label={`Table ${t.name}, ${t.seats} seats, ${label(t.status)}${editable ? '. Drag or use arrow keys to move' : ''}`}
              style={{ left: `${p.x}%`, top: `${p.y}%`, width: t.shape === 'rect' ? s * 1.5 : s, height: s }}
              className={cx('absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center border-2 text-xs font-bold shadow-soft', editable && 'cursor-grab active:cursor-grabbing', dot[t.status] || dot.available, t.shape === 'round' ? 'rounded-full' : 'rounded-xl', sel === t.id && 'ring-2 ring-brand-500')}>
              <span className="text-sm">{t.name}</span><span className="font-normal text-ink-500">{t.seats}p</span></button>)
        })}
        {tables.length === 0 && <p className="absolute inset-0 grid place-items-center text-sm text-ink-500">No tables on this floor.</p>}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-500">{['Available', 'Occupied', 'Reserved', 'Unavailable'].map((l) => <span key={l}>{l}</span>)}<span>· Unavailable = billing / cleaning</span></div>
      {editable && selected && (
        <div className="mt-3 flex flex-wrap items-end gap-3 rounded-lg bg-ink-100/60 p-3 text-sm">
          <b>Table {selected.name}</b>
          <label>Shape <select className="input mt-1 w-auto" value={selected.shape || 'square'} onChange={(e) => onChange({ ...selected, shape: e.target.value })}><option value="square">Square</option><option value="round">Round</option><option value="rect">Rectangle</option></select></label>
          <label>Size <select className="input mt-1 w-auto" value={selected.size || 'M'} onChange={(e) => onChange({ ...selected, size: e.target.value })}><option value="S">Small</option><option value="M">Medium</option><option value="L">Large</option></select></label>
          <button className="btn-ghost btn-sm" onClick={() => onChange({ ...selected, pos: undefined })}>Reset position</button>
        </div>)}
    </div>
  )
}
