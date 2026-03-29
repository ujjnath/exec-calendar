import React, { useState, useEffect, useCallback } from 'react'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import { format, startOfMonth, endOfMonth, addMonths } from 'date-fns'
import { calendarApi, executiveApi, preferenceApi, agentApi } from '../services/api'
import ExecutivePanel from '../components/ExecutivePanel/ExecutivePanel'
import AgentChat from '../components/AgentChat/AgentChat'
import toast from 'react-hot-toast'

// Event-type badge colors — consistent for every executive
const EVENT_TYPE_BADGE = {
  PTO:     { bg: '#FF6B00', label: 'PTO',  icon: '🏖️' },
  OOO:     { bg: '#7B2FBE', label: 'OOO',  icon: '🚫' },
  TRAVEL:  { bg: '#0284C7', label: 'TRV',  icon: '✈️' },
  HOLIDAY: { bg: '#059669', label: 'HOL',  icon: '🎉' },
  OTHER:   { bg: '#6B7280', label: 'OTH',  icon: '📅' },
}

// Named executive color assignments — Ujj=Red, Jeff=Green, Gaurav=Yellow, Kiran=Blue
const EXEC_NAME_COLORS = {
  ujj:    { bg: '#DC2626', border: '#991B1B', text: '#fff' }, // Red
  jeff:   { bg: '#16A34A', border: '#15803D', text: '#fff' }, // Green
  gaurav: { bg: '#CA8A04', border: '#A16207', text: '#fff' }, // Yellow/Amber
  kiran:  { bg: '#2563EB', border: '#1D4ED8', text: '#fff' }, // Blue
}

// Fallback palette for executives not listed above
const EXECUTIVE_PALETTE = [
  { bg: '#7C3AED', border: '#6D28D9', text: '#fff' }, // Violet
  { bg: '#DB2777', border: '#BE185D', text: '#fff' }, // Pink
  { bg: '#0891B2', border: '#0E7490', text: '#fff' }, // Cyan
  { bg: '#EA580C', border: '#C2410C', text: '#fff' }, // Orange
  { bg: '#65A30D', border: '#4D7C0F', text: '#fff' }, // Lime
  { bg: '#0F766E', border: '#115E59', text: '#fff' }, // Teal
]

// Returns the executive theme by matching the first name (case-insensitive)
function getExecTheme(execName, fallbackIndex) {
  if (execName) {
    const firstName = execName.trim().split(/\s+/)[0].toLowerCase()
    if (EXEC_NAME_COLORS[firstName]) return EXEC_NAME_COLORS[firstName]
  }
  return EXECUTIVE_PALETTE[fallbackIndex % EXECUTIVE_PALETTE.length]
}

// Returns a contrasting badge color relative to the exec's background
// Picks from the EVENT_TYPE_BADGE palette — ensures the badge bg ≠ exec bg
function getBadgeStyle(eventType, execBg) {
  const badge = EVENT_TYPE_BADGE[eventType] || EVENT_TYPE_BADGE.OTHER
  // If the badge color would be too close to the exec color, rotate to a safe alternative
  const safeColors = ['#FF6B00','#7B2FBE','#0284C7','#059669','#6B7280','#B45309','#BE123C']
  let chosen = badge.bg
  if (execBg && chosen.toLowerCase() === execBg.toLowerCase()) {
    chosen = safeColors.find(c => c.toLowerCase() !== execBg.toLowerCase()) || chosen
  }
  return { bg: chosen, text: '#fff' }
}

export default function Dashboard() {
  const [executives, setExecutives]     = useState([])
  const [events, setEvents]             = useState([])
  const [preferences, setPreferences]   = useState({})  // { execId: bool }
  const [loading, setLoading]           = useState(true)
  const [chatOpen, setChatOpen]         = useState(false)
  const [syncing, setSyncing]           = useState(false)
  const [currentRange, setCurrentRange] = useState({
    start: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
    end:   format(endOfMonth(addMonths(new Date(), 1)), 'yyyy-MM-dd'),
  })

  // Load executives and preferences
  useEffect(() => {
    Promise.all([executiveApi.getAll(), preferenceApi.getAll()])
      .then(([execRes, prefRes]) => {
        setExecutives(execRes.data)
        const prefMap = {}
        execRes.data.forEach(e => { prefMap[e.id] = true })  // default all visible
        prefRes.data.forEach(p => { prefMap[p.executiveId] = p.isVisible })
        setPreferences(prefMap)
      })
      .catch(() => toast.error('Failed to load executives'))
      .finally(() => setLoading(false))
  }, [])

  // Load events when range or preferences change
  useEffect(() => {
    fetchEvents()
  }, [currentRange, preferences])

  const fetchEvents = useCallback(() => {
    calendarApi.getEvents(currentRange.start, currentRange.end)
      .then(res => {
        const visibleExecIds = Object.entries(preferences)
          .filter(([, v]) => v).map(([k]) => Number(k))

        const visibleExecsSorted = executives
          .filter(ex => preferences[ex.id])
          .sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name))

        const fcEvents = res.data
          .filter(e => visibleExecIds.includes(e.executive?.id ?? e.executiveId))
          .map((e, idx) => {
            const type     = e.eventType || 'OTHER'
            const execId   = e.executive?.id ?? e.executiveId
            const execName = e.executive?.name || 'Unknown'

            // Resolve exec color by name first, then by sorted-index fallback
            const execIndex = visibleExecsSorted.findIndex(ex => ex.id === execId)
            const theme = getExecTheme(execName, execIndex >= 0 ? execIndex : idx)

            // Badge uses a color contrasting with the exec's bg
            const badge = getBadgeStyle(type, theme.bg)

            return {
              id:              String(e.id),
              title:           `${execName} - ${e.eventTitle || type}`,
              start:           e.startDate,
              end:             e.allDay
                ? format(new Date(e.endDate + 'T00:00:00').setDate(new Date(e.endDate + 'T00:00:00').getDate() + 1), 'yyyy-MM-dd')
                : e.endDate,
              allDay:          e.allDay,
              backgroundColor: theme.bg,
              borderColor:     theme.border,
              textColor:       theme.text,
              extendedProps:   {
                eventType:     type,
                executive:     execName,
                destination:   e.destination,
                badgeBg:       badge.bg,
                badgeText:     badge.text,
                originalTitle: e.eventTitle || type,
              },
            }
          })
        setEvents(fcEvents)
      })
      .catch(() => {})
  }, [currentRange, preferences])

  const handleToggleVisibility = useCallback((execId, isVisible) => {
    setPreferences(prev => ({ ...prev, [execId]: isVisible }))
    preferenceApi.setVisibility(execId, isVisible)
  }, [])

  const handleSyncNow = async () => {
    setSyncing(true)
    try {
      await calendarApi.syncAll()
      toast.success('Calendar sync triggered!')
      setTimeout(fetchEvents, 3000)
    } catch {
      toast.error('Sync failed')
    } finally {
      setSyncing(false)
    }
  }

  const handleDatesSet = (info) => {
    setCurrentRange({
      start: format(info.start, 'yyyy-MM-dd'),
      end:   format(info.end,   'yyyy-MM-dd'),
    })
  }

  const renderEventContent = (info) => {
    const { eventType, destination, badgeBg, badgeText, executive, originalTitle } = info.event.extendedProps
    const typeMeta = EVENT_TYPE_BADGE[eventType] || EVENT_TYPE_BADGE.OTHER
    const icon = typeMeta.icon

    return (
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          overflow: 'hidden',
          fontSize: 11,
          fontWeight: 700,
          width: '100%',
          paddingLeft: '5px',
        }}
      >
        <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', paddingRight: '4px' }}>
          {icon} {executive}: {originalTitle}{destination && <span style={{ opacity: 0.8 }}> → {destination}</span>}
        </div>

        {/* Badge uses contrasting color vs the exec's appointment bg */}
        <div style={{
          backgroundColor: badgeBg || '#6B7280',
          color: badgeText || '#fff',
          padding: '2px 5px',
          borderRadius: '4px',
          fontSize: '9px',
          fontWeight: '900',
          textTransform: 'uppercase',
          letterSpacing: '0.5px',
          flexShrink: 0,
          lineHeight: '1.2',
          marginLeft: '4px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.35)',
        }}>
          {typeMeta.label}
        </div>
      </div>
    )
  }

  const handleEventMount = (info) => {
    const { eventType, destination, executive, originalTitle } = info.event.extendedProps
    const icon = { PTO:'🏖️', OOO:'🚫', TRAVEL:'✈️', HOLIDAY:'🎉', OTHER:'📅' }[eventType] || '📅'
    const fullText = `${executive} [${eventType}] - ${icon} ${originalTitle}${destination ? ` → ${destination}` : ''}`
    info.el.setAttribute('title', fullText)
  }

  if (loading) return <div style={styles.loadWrap}><div className="load-ring" /></div>

  return (
    <div style={styles.page}>
      {/* Left sidebar — Executive Panel */}
      <aside style={styles.sidebar}>
        <ExecutivePanel
          executives={executives}
          preferences={preferences}
          onToggle={handleToggleVisibility}
          onSyncNow={handleSyncNow}
          syncing={syncing}
        />
      </aside>

      {/* Main calendar area */}
      <main style={styles.main}>
        <div style={styles.calHeader}>
          <div>
            <h1 style={styles.pageTitle}>Executive Calendar</h1>
            <p style={styles.pageSubtitle}>PTO · Travel · Out of Office — Leadership Team</p>
          </div>
          <div style={{ display:'flex', gap: 8, alignItems:'center' }}>
            {/* Executive color legend */}
            <div style={styles.legend}>
              {executives
                .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99) || a.name.localeCompare(b.name))
                .map((exec, idx) => {
                  const theme = getExecTheme(exec.name, idx)
                  return (
                    <span key={exec.id} style={styles.legendItem}>
                      <span style={{ ...styles.legendDot, background: theme.bg }} />
                      {exec.name?.split(' ')[0] || exec.email}
                    </span>
                  )
                })
              }
            </div>
            {/* Event-type badge legend — same for every executive */}
            <div style={{ ...styles.legend, marginLeft: 8, paddingLeft: 12, borderLeft: '1px solid var(--border)' }}>
              {Object.entries(EVENT_TYPE_BADGE).filter(([k]) => k !== 'OTHER').map(([type, meta]) => (
                <span key={type} style={styles.legendItem}>
                  <span style={{ ...styles.legendDot, background: meta.bg }} />
                  {meta.icon} {type}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div style={styles.calWrap}>
          <FullCalendar
            plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
            initialView="dayGridMonth"
            headerToolbar={{
              left:   'prev,next today',
              center: 'title',
              right:  'dayGridMonth,dayGridWeek',
            }}
            events={events}
            eventContent={renderEventContent}
            eventDidMount={handleEventMount}
            datesSet={handleDatesSet}
            height="calc(100vh - 200px)"
            eventDisplay="block"
            dayMaxEventRows={4}
            moreLinkClick="popover"
            style={{ fontFamily: 'Lato, sans-serif' }}
          />
        </div>
      </main>

      {/* AI Chat Widget */}
      <button
        style={styles.chatFab}
        onClick={() => setChatOpen(true)}
        title="Ask the AI Agent"
      >
        🤖
        <span style={styles.chatFabLabel}>Ask AI</span>
      </button>

      {chatOpen && <AgentChat onClose={() => setChatOpen(false)} />}

      <style>{`
        .load-ring {
          width: 44px; height: 44px;
          border: 4px solid var(--border);
          border-top-color: var(--primary);
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        .fc .fc-toolbar-title { font-family: Lato, sans-serif; font-size: 18px; font-weight: 700; color: var(--text-primary); }
        .fc .fc-button-primary { background: var(--primary) !important; border-color: var(--primary) !important; font-family: Lato, sans-serif !important; font-weight: 700 !important; }
        .fc .fc-button-primary:hover { background: var(--primary-hover) !important; border-color: var(--primary-hover) !important; }
        .fc .fc-daygrid-day-number { color: var(--text-primary); font-weight: 700; }
        .fc .fc-col-header-cell { background: var(--bg-dark); }
        .fc .fc-col-header-cell-cushion { color: #fff; font-weight: 700; font-size: 12px; }
        .fc .fc-day-today { background: var(--primary-tint) !important; }
      `}</style>
    </div>
  )
}

const styles = {
  page:      { display: 'flex', minHeight: 'calc(100vh - var(--navbar-height))' },
  loadWrap:  { display:'flex', alignItems:'center', justifyContent:'center', height:'80vh' },
  sidebar:   { width: 'var(--sidebar-width)', flexShrink: 0, background: '#fff', borderRight: '1px solid var(--border)', overflow:'hidden' },
  main:      { flex: 1, padding: '20px 24px', overflow: 'hidden' },
  calHeader: { display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom: 16 },
  pageTitle: { fontSize: 22, fontWeight: 900, color: 'var(--text-primary)' },
  pageSubtitle: { fontSize: 13, color: 'var(--text-muted)', marginTop: 2 },
  calWrap:   { background: '#fff', borderRadius: 12, padding: 16, border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' },
  legend:    { display:'flex', gap: 12, alignItems:'center', flexWrap:'wrap' },
  legendItem:{ display:'flex', alignItems:'center', gap: 5, fontSize: 12, color:'var(--text-secondary)', fontWeight: 600 },
  legendDot: { width: 10, height: 10, borderRadius: '50%', display:'inline-block' },
  chatFab: {
    position: 'fixed', bottom: 28, right: 28, zIndex: 200,
    background: 'var(--primary)', color: '#fff', border: 'none',
    borderRadius: 999, padding: '12px 20px',
    display: 'flex', alignItems:'center', gap: 8,
    fontSize: 22, cursor:'pointer', fontWeight: 700,
    boxShadow: '0 4px 20px rgba(239,109,34,0.40)',
    transition: 'all 0.18s',
  },
  chatFabLabel: { fontSize: 13 },
}
