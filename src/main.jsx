import React, { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Search, Sun, Moon, Plus, CalendarDays, Clock3, MapPin, ArrowUpRight, ChevronDown, X, ClipboardCheck, Sparkles, SlidersHorizontal, CalendarPlus, AlertCircle, ArrowRight, RefreshCw, CheckCircle2 } from 'lucide-react'
import { Analytics } from '@vercel/analytics/react'
import seedEvents from './data/events.json'
import './styles.css'

const API_URL = (import.meta.env.VITE_OD_API_URL || '').trim()
const dateAt = (date, time) => {
  const match = time.match(/(\d+):(\d+)\s*(AM|PM)/i)
  if (!match) return new Date(`${date}T10:00:00`)
  const [, hours, minutes, meridiem] = match
  let hour = Number(hours) % 12
  if (meridiem.toUpperCase() === 'PM') hour += 12
  return new Date(`${date}T${String(hour).padStart(2, '0')}:${minutes}:00`)
}
const calendarUrl = event => {
  const start = dateAt(event.date, event.startTime)
  const end = dateAt(event.date, event.endTime)
  const stamp = date => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const params = new URLSearchParams({ action: 'TEMPLATE', text: event.title, dates: `${stamp(start)}/${stamp(end)}`, details: `${event.organizer} · OD: ${event.odStatus}\n${event.proofNotes}`, location: 'Campus' })
  return `https://calendar.google.com/calendar/render?${params}`
}
const deadlineWarning = value => {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const until = new Date(`${value}T23:59:59`).getTime() - Date.now()
  return until >= 0 && until < 48 * 60 * 60 * 1000
}

function EventCard({ event }) {
  return <article className="event-card">
    <div className="card-main">
      <div className="event-date"><span className="date-month">{new Date(`${event.date}T12:00:00`).toLocaleDateString('en-IN', { month: 'short' }).toUpperCase()}</span><strong>{new Date(`${event.date}T12:00:00`).getDate()}</strong><span>{new Date(`${event.date}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'short' })}</span></div>
      <div className="event-content">
        <div className="event-topline"><span className="organizer">{event.organizer}</span>{deadlineWarning(event.registrationDeadline) && <span className="deadline"><AlertCircle size={13}/> Closes soon</span>}</div>
        <h2>{event.title}</h2>
        <div className="event-meta"><span><Clock3 size={15}/>{event.startTime} – {event.endTime}</span><span><MapPin size={15}/>{event.slot}</span></div>
        <div className="badges"><span className={`badge ${event.odStatus === 'Confirmed' ? 'confirmed' : 'pending'}`}><i/>{event.odStatus}</span><span className={`badge slot-${event.slot.toLowerCase().replace(' ', '-')}`}>{event.slot}</span>{(event.eligibility || []).map(item => <span key={item} className="badge eligibility">{item}</span>)}</div>
        <div className="proof"><ClipboardCheck size={16}/><p><b>OD proof</b>{event.proofNotes}</p></div>
        <div className="card-actions"><a className="button button-primary" href={event.registrationUrl || '#'} target="_blank" rel="noreferrer">Register <ArrowUpRight size={15}/></a><a className="button button-quiet" href={calendarUrl(event)} target="_blank" rel="noreferrer"><CalendarPlus size={15}/> Add to calendar</a></div>
      </div>
    </div>
  </article>
}

function EventSkeleton() {
  return <div className="skeleton-list" aria-label="Loading events" aria-busy="true">{[1, 2, 3].map(item => <div className="skeleton-card" key={item}><span/><div><i/><b/><em/><small/></div></div>)}</div>
}

function SubmitModal({ onClose, onSubmit }) {
  const [form, setForm] = useState({ title: '', organizer: '', date: '', startTime: '10:00 AM', endTime: '01:00 PM', slot: 'Morning', odStatus: 'Pending Approval', eligibility: 'All Years', registrationDeadline: '', registrationUrl: '', proofNotes: '' })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const change = event => setForm({ ...form, [event.target.name]: event.target.value })
  const submit = async event => {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    const newEvent = { ...form, id: `event-${Date.now()}`, eligibility: form.eligibility.split(',').map(value => value.trim()).filter(Boolean), reviewStatus: 'Draft' }
    try { await onSubmit(newEvent) } catch (submitError) { setError(submitError.message || 'Could not submit this event. Please try again.') } finally { setSubmitting(false) }
  }
  return <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && !submitting && onClose()}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-heading"><div><span className="eyebrow">CONTRIBUTE TO THE BOARD</span><h2 id="modal-title">Submit an event</h2><p>Your event will be sent for review before it appears on the board.</p></div><button className="icon-button" onClick={onClose} aria-label="Close" disabled={submitting}><X size={20}/></button></div><form className="event-form" onSubmit={submit}>
    <label className="span-2">Event title<input required name="title" value={form.title} onChange={change} placeholder="e.g. Annual project showcase"/></label>
    <label>Organizer<input required name="organizer" value={form.organizer} onChange={change} placeholder="Club or department"/></label><label>Date<input required type="date" name="date" value={form.date} onChange={change}/></label>
    <label>Start time<input required name="startTime" value={form.startTime} onChange={change} placeholder="10:00 AM"/></label><label>End time<input required name="endTime" value={form.endTime} onChange={change} placeholder="01:00 PM"/></label>
    <label>Time slot<select name="slot" value={form.slot} onChange={change}><option>Morning</option><option>Afternoon</option><option>Full Day</option></select></label><label>OD status<select name="odStatus" value={form.odStatus} onChange={change}><option>Pending Approval</option><option>Confirmed</option></select></label>
    <label>Eligibility <small>(comma separated)</small><input name="eligibility" value={form.eligibility} onChange={change}/></label><label>Registration deadline<input type="date" name="registrationDeadline" value={form.registrationDeadline} onChange={change}/></label>
    <label className="span-2">Registration link<input type="url" name="registrationUrl" value={form.registrationUrl} onChange={change} placeholder="https://"/></label><label className="span-2">OD proof instructions<textarea required name="proofNotes" value={form.proofNotes} onChange={change} rows="2" placeholder="What should attendees submit, and when?"/></label>
    {error && <div className="form-error span-2" role="alert"><AlertCircle size={16}/>{error}</div>}
    <div className="form-footer span-2"><button type="button" className="button button-quiet" onClick={onClose} disabled={submitting}>Cancel</button><button className="button button-primary" type="submit" disabled={submitting}>{submitting ? <><RefreshCw className="spin" size={15}/> Submitting…</> : <><Plus size={16}/> Submit for review</>}</button></div>
  </form></section></div>
}

function App() {
  const [events, setEvents] = useState([])
  const [loadState, setLoadState] = useState('loading')
  const [fallbackMessage, setFallbackMessage] = useState('')
  const [tab, setTab] = useState('Upcoming')
  const [slot, setSlot] = useState('All')
  const [department, setDepartment] = useState('All departments & years')
  const [query, setQuery] = useState('')
  const [modal, setModal] = useState(false)
  const [toast, setToast] = useState('')
  const [dark, setDark] = useState(() => localStorage.getItem('od-board-theme') === 'dark')

  const loadEvents = async () => {
    setLoadState('loading')
    if (!API_URL) {
      setEvents(seedEvents)
      setFallbackMessage('Showing the bundled event list. Add VITE_OD_API_URL to connect your live board.')
      setLoadState('fallback')
      return
    }
    try {
      const response = await fetch(API_URL, { method: 'GET' })
      if (!response.ok) throw new Error(`The event service returned ${response.status}.`)
      const data = await response.json()
      if (!Array.isArray(data)) throw new Error('The event service did not return an events array.')
      setEvents(data)
      setFallbackMessage('')
      setLoadState('live')
    } catch (error) {
      setEvents(seedEvents)
      setFallbackMessage(`The live board could not be reached (${error.message}). Showing the bundled event list instead.`)
      setLoadState('fallback-error')
    }
  }
  useEffect(() => { loadEvents() }, [])

  const departments = useMemo(() => [...new Set(events.flatMap(event => event.eligibility || []))].sort(), [events])
  const filtered = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10)
    return events.filter(event => {
      if (tab === 'Review Queue' ? event.reviewStatus !== 'Draft' : event.reviewStatus === 'Draft') return false
      if (tab === 'Upcoming' && event.date < today) return false
      if (tab === 'Past' && event.date >= today) return false
      if (slot !== 'All' && event.slot !== slot) return false
      if (department !== 'All departments & years' && !(event.eligibility || []).includes(department)) return false
      return `${event.title} ${event.organizer} ${event.proofNotes}`.toLowerCase().includes(query.toLowerCase().trim())
    }).sort((a, b) => tab === 'Past' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date))
  }, [events, tab, slot, department, query])
  const switchTheme = () => { const next = !dark; setDark(next); localStorage.setItem('od-board-theme', next ? 'dark' : 'light') }
  const submitEvent = async event => {
    if (!API_URL) throw new Error('The live API is not configured yet. Add VITE_OD_API_URL and restart the app to submit events.')
    const response = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(event) })
    if (!response.ok) throw new Error(`The event service returned ${response.status}. Please try again.`)
    const responseText = await response.text()
    if (responseText) {
      let result
      try { result = JSON.parse(responseText) } catch { result = null }
      if (result && (result.success === false || result.error)) throw new Error(result.error || 'The event service rejected the submission.')
    }
    setModal(false)
    setTab('Review Queue')
    setSlot('All')
    setDepartment('All departments & years')
    setQuery('')
    setToast('Submitted for review! It will appear once approved.')
    window.setTimeout(() => setToast(''), 4500)
    await loadEvents()
  }

  return <div className={dark ? 'app dark' : 'app'}>
    <Analytics />
    <header className="site-header"><a className="brand" href="#top"><span className="brand-mark"><CalendarDays size={20}/></span><span>OD<span className="brand-light">Board</span><small>CAMPUS EVENTS, SORTED.</small></span></a><div className="header-actions"><button className="icon-button theme-button" onClick={switchTheme} aria-label={`Switch to ${dark ? 'light' : 'dark'} mode`}>{dark ? <Sun size={18}/> : <Moon size={18}/>}<span>{dark ? 'Light mode' : 'Dark mode'}</span></button><button className="icon-button refresh-button" onClick={loadEvents} disabled={loadState === 'loading'} aria-label="Refresh events" title="Refresh events"><RefreshCw size={16} className={loadState === 'loading' ? 'spin' : ''}/></button><button className="button button-primary submit-button" onClick={() => setModal(true)}><Plus size={17}/> Submit event</button></div></header>
    <main id="top"><section className="hero"><div className="hero-copy"><div className="eyebrow"><span className="live-dot"/> YOUR CAMPUS, IN THE LOOP</div><h1>Make room for<br/><span>what matters.</span></h1><p>Discover campus events that count toward your attendance.<br className="desktop-break"/> Find your next thing, and know exactly where you stand on OD.</p><div className="hero-foot"><div className="avatar-stack"><span>✳</span><span>✦</span><span>◉</span></div><span>Made for campus life <b>·</b> Updated by your community</span></div></div><div className="hero-art" aria-hidden="true"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="hero-note"><span className="note-pin">✳</span><div className="note-date">THIS WEEK</div><strong>Show up.<br/>Get the OD.</strong><div className="note-rule"/><span className="note-meta"><span/> 6 events on the board</span></div><div className="hero-sticker sticker-one">YOUR TIME<br/>COUNTS <ArrowRight size={15}/></div><div className="hero-sticker sticker-two">✳</div></div></section>
    <section className="board-section"><div className="board-heading"><div><div className="eyebrow">THE NOTICE BOARD</div><h2>Find your next <span>yes.</span></h2></div><div className="event-count"><Sparkles size={16}/><span><b>{filtered.length}</b> {tab === 'Review Queue' ? 'drafts to review' : 'events to explore'}</span></div></div>
      {fallbackMessage && <div className={`source-banner ${loadState === 'fallback-error' ? 'source-error' : ''}`}><AlertCircle size={15}/><span>{fallbackMessage}</span>{loadState === 'fallback-error' && <button onClick={loadEvents} disabled={loadState === 'loading'}>Retry <RefreshCw size={12}/></button>}</div>}
      <div className="filter-panel"><div className="filter-top"><div className="search-wrap"><Search size={18}/><input aria-label="Search events" placeholder="Search events, clubs, or details..." value={query} onChange={event => setQuery(event.target.value)}/>{query && <button onClick={() => setQuery('')} aria-label="Clear search"><X size={15}/></button>}</div><label className="department-select"><SlidersHorizontal size={16}/><select value={department} onChange={event => setDepartment(event.target.value)} aria-label="Filter by department or year"><option>All departments &amp; years</option>{departments.map(item => <option key={item}>{item}</option>)}</select><ChevronDown size={15}/></label></div><div className="filter-bottom"><div className="tab-group">{['Upcoming', 'Past', 'Review Queue'].map(item => <button key={item} className={`tab ${tab === item ? 'active' : ''}`} onClick={() => setTab(item)}>{item === 'Review Queue' && <span className="draft-count">{events.filter(event => event.reviewStatus === 'Draft').length}</span>}{item}</button>)}</div><div className="slot-group">{['All', 'Morning', 'Afternoon', 'Full Day'].map(item => <button key={item} className={`slot-pill ${slot === item ? 'chosen' : ''}`} onClick={() => setSlot(item)}>{item}</button>)}</div></div></div>
      {loadState === 'loading' && events.length === 0 ? <EventSkeleton/> : filtered.length ? <div className="event-list">{filtered.map(event => <EventCard key={event.id} event={event}/>)}</div> : <div className="empty-state"><span className="empty-icon"><CalendarDays size={24}/></span><h3>{tab === 'Review Queue' ? 'Nothing waiting in the wings.' : 'No events found.'}</h3><p>{tab === 'Review Queue' ? 'Submitted events will show up here once the live board includes them.' : 'Try a different search or loosen up those filters.'}</p>{tab === 'Review Queue' && <button className="button button-primary" onClick={() => setModal(true)}><Plus size={16}/> Submit an event</button>}</div>}
      <div className="board-footer"><span>That’s the board for now.</span><span>Have something to add? <button onClick={() => setModal(true)}>Put it on the board <ArrowRight size={13}/></button></span></div>
    </section><footer className="site-footer"><span className="footer-brand">OD Board <span>·</span> Campus events, sorted.</span><span>Show up for what moves you.</span></footer></main>{modal && <SubmitModal onClose={() => setModal(false)} onSubmit={submitEvent} />}{toast && <div className="toast" role="status"><CheckCircle2 size={18}/>{toast}</div>}
  </div>
}

createRoot(document.getElementById('root')).render(<App />)
