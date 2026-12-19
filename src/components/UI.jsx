import { ArrowUpRight, Check, Clock3, ShieldCheck } from 'lucide-react'
import { formatNaira } from '../utils/format.js'

export function PageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action && <div className="heading-action">{action}</div>}
    </div>
  )
}

export function SectionHeading({ title, action }) {
  return <div className="section-heading"><h2>{title}</h2>{action}</div>
}

export function MetricCard({ label, value, note, icon: Icon, tone = 'green' }) {
  return (
    <article className="metric-card">
      <div className={`metric-icon ${tone}`}>{Icon && <Icon size={18} strokeWidth={1.8} />}</div>
      <div className="metric-label">{label}</div>
      <div className="metric-value">{value}</div>
      {note && <div className="metric-note">{note}</div>}
    </article>
  )
}

export function StatusPill({ children }) {
  const value = String(children ?? '')
  const tone = /verified|active|approved|in stock|resolved/i.test(value)
    ? 'success'
    : /review|pending|open|low|information/i.test(value)
      ? 'warning'
      : /reject|paused|expired|closed/i.test(value)
        ? 'danger'
        : 'neutral'
  return <span className={`status-pill ${tone}`}><span />{value}</span>
}

export function MedicineTile({ medicine, to, onClick }) {
  const content = (
    <>
      <div className={`medicine-art ${medicine.color}`}>{medicine.imageUrl ? <><img src={medicine.imageUrl} alt={`${medicine.brand} ${medicine.strength} pack`} loading="lazy" onError={(event) => { event.currentTarget.parentElement.classList.add("image-failed") }} /><span className="medicine-art-fallback">{medicine.image}</span></> : <span>{medicine.image}</span>}<i /></div>
      <div className="medicine-info">
        <div className="medicine-brand">{medicine.brand} · {medicine.strength}</div>
        <strong>{medicine.name}</strong>
        <span>{medicine.form} <b>·</b> {medicine.category}</span>
        <div className="medicine-bottom"><b>{formatNaira(medicine.price)}</b><span>View details <ArrowUpRight size={14} /></span></div>
      </div>
    </>
  )
  return to
    ? <a href={to} className="medicine-tile" onClick={(event) => { event.preventDefault(); onClick?.() }}>{content}</a>
    : <button className="medicine-tile" type="button" onClick={onClick}>{content}</button>
}

export function PharmacyMark({ pharmacy, size = 'normal' }) {
  return <span className={`pharmacy-mark ${pharmacy.color} ${size}`}>{pharmacy.initials}</span>
}

export function CheckItem({ children, done = true }) {
  return <div className={`check-item ${done ? 'done' : ''}`}><span>{done ? <Check size={13} /> : <Clock3 size={13} />}</span>{children}</div>
}

export function VerifiedMark() {
  return <span className="verified-mark"><ShieldCheck size={14} /> Verified</span>
}

export function SearchBox({ value, onChange, onSubmit, placeholder = 'Search medicines by name or brand' }) {
  return (
    <form className="search-box" onSubmit={onSubmit} role="search">
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} aria-label="Search medicines" />
      <button className="button primary" type="submit">Search</button>
    </form>
  )
}

export function EmptyState({ title, children }) {
  return <div className="empty-state"><div className="empty-dot" /><strong>{title}</strong><p>{children}</p></div>
}
