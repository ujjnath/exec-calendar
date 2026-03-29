import React from 'react'
import { calendarApi } from '../../services/api'
import toast from 'react-hot-toast'

// Mirror of Dashboard's named color map — keeps sidebar in sync
const EXEC_NAME_COLORS = {
  ujj:    { bg: '#DC2626', text: '#fff' }, // Red
  jeff:   { bg: '#16A34A', text: '#fff' }, // Green
  gaurav: { bg: '#CA8A04', text: '#fff' }, // Yellow/Amber
  kiran:  { bg: '#2563EB', text: '#fff' }, // Blue
}
const FALLBACK_PALETTE = [
  '#7C3AED','#DB2777','#0891B2','#EA580C','#65A30D','#0F766E',
]
function getExecColor(name, fallbackIdx) {
  if (name) {
    const first = name.trim().split(/\s+/)[0].toLowerCase()
    if (EXEC_NAME_COLORS[first]) return EXEC_NAME_COLORS[first]
  }
  return { bg: FALLBACK_PALETTE[fallbackIdx % FALLBACK_PALETTE.length], text: '#fff' }
}

// Consistent event-type badge colors (same as Dashboard)
const EVENT_TYPE_BADGE = [
  { label: 'PTO',     bg: '#FF6B00', icon: '🏖️' },
  { label: 'OOO',     bg: '#7B2FBE', icon: '🚫' },
  { label: 'TRAVEL',  bg: '#0284C7', icon: '✈️' },
  { label: 'HOLIDAY', bg: '#059669', icon: '🎉' },
]

const TYPE_ICONS = { PTO:'🏖️', OOO:'🚫', TRAVEL:'✈️', HOLIDAY:'🎉' }

export default function ExecutivePanel({ executives, preferences, onToggle, onSyncNow, syncing }) {
  const visibleCount = Object.values(preferences).filter(Boolean).length

  return (
    <div style={styles.panel}>
      {/* Panel Header */}
      <div style={styles.header}>
        <div>
          <div style={styles.headerTitle}>Executives</div>
          <div style={styles.headerSub}>{visibleCount} of {executives.length} visible</div>
        </div>
        <button
          className="btn btn-sm btn-primary"
          onClick={onSyncNow}
          disabled={syncing}
          style={{ fontSize: 11 }}
        >
          {syncing ? '⏳' : '🔄'} {syncing ? 'Syncing…' : 'Sync'}
        </button>
      </div>

      {/* Bulk toggles */}
      <div style={styles.bulkRow}>
        <button style={styles.bulkBtn} onClick={() => executives.forEach(e => onToggle(e.id, true))}>
          Select All
        </button>
        <button style={styles.bulkBtn} onClick={() => executives.forEach(e => onToggle(e.id, false))}>
          Clear All
        </button>
      </div>

      {/* Scrollable executive list */}
      <div style={styles.list}>
        {executives.map((exec, idx) => {
          const isVisible  = preferences[exec.id] !== false
          const initials   = exec.name
            ? exec.name.split(' ').map(n => n[0]).join('').slice(0, 2)
            : '??'
          const isSynced   = !!exec.lastSyncedAt
          const execColor  = getExecColor(exec.name, idx)

          return (
            <div
              key={exec.id}
              style={{ ...styles.row, opacity: isVisible ? 1 : 0.45 }}
              title={exec.email}
            >
              {/* Checkbox */}
              <input
                type="checkbox"
                checked={isVisible}
                onChange={e => onToggle(exec.id, e.target.checked)}
                style={styles.checkbox}
                id={`exec-${exec.id}`}
              />

              {/* Avatar — colored by named exec color */}
              {exec.photoUrl ? (
                <img src={exec.photoUrl} alt={exec.name} style={styles.avatar} />
              ) : (
                <div style={{ ...styles.avatarFallback, background: execColor.bg, color: execColor.text }}>{initials}</div>
              )}

              {/* Info */}
              <label htmlFor={`exec-${exec.id}`} style={styles.label}>
                <div style={styles.name}>{exec.name || exec.email}</div>
                <div style={styles.title}>{exec.title}</div>
                <div style={styles.dept}>{exec.department}</div>
              </label>

              {/* Sync indicator */}
              <span
                className={`status-dot ${isSynced ? 'green' : 'gray'}`}
                title={isSynced ? `Synced: ${exec.lastSyncedAt}` : 'Not yet synced'}
                style={{ flexShrink: 0 }}
              />
            </div>
          )
        })}
      </div>

      {/* Footer legend — event types, consistent across all executives */}
      <div style={styles.footer}>
        {EVENT_TYPE_BADGE.map(({ label, bg, icon }) => (
          <div key={label} style={styles.legendItem}>
            <span style={{ ...styles.legendDot, background: bg }} />
            <span>{icon} {label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

const styles = {
  panel:  { display:'flex', flexDirection:'column', height:'calc(100vh - var(--navbar-height))' },
  header: { padding:'16px 16px 12px', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', justifyContent:'space-between', flexShrink: 0 },
  headerTitle: { fontSize: 14, fontWeight: 700, color:'var(--text-primary)' },
  headerSub:   { fontSize: 11, color:'var(--text-muted)', marginTop: 2 },
  bulkRow: { display:'flex', gap: 8, padding:'8px 16px', borderBottom:'1px solid var(--border)', flexShrink: 0 },
  bulkBtn: { flex: 1, padding:'5px 0', background:'var(--bg-surface)', border:'1px solid var(--border)', borderRadius: 6, fontSize: 11, fontWeight: 700, color:'var(--text-secondary)', cursor:'pointer' },
  list:   { flex: 1, overflowY:'auto', padding:'8px 0' },
  row:    { display:'flex', alignItems:'center', gap: 8, padding:'8px 16px', transition:'background 0.15s', cursor:'pointer' },
  checkbox: { width: 15, height: 15, accentColor:'var(--primary)', flexShrink: 0, cursor:'pointer' },
  avatar: { width: 32, height: 32, borderRadius:'50%', flexShrink: 0, objectFit:'cover' },
  avatarFallback: {
    width: 32, height: 32, borderRadius:'50%', flexShrink: 0,
    background:'var(--primary)', color:'#fff',
    display:'flex', alignItems:'center', justifyContent:'center',
    fontSize: 11, fontWeight: 700,
  },
  label:  { flex: 1, cursor:'pointer', minWidth: 0 },
  name:   { fontSize: 12, fontWeight: 700, color:'var(--text-primary)', overflow:'hidden', whiteSpace:'nowrap', textOverflow:'ellipsis' },
  title:  { fontSize: 10, color:'var(--text-secondary)', overflow:'hidden', whiteSpace:'nowrap', textOverflow:'ellipsis' },
  dept:   { fontSize: 10, color:'var(--text-muted)', overflow:'hidden', whiteSpace:'nowrap', textOverflow:'ellipsis' },
  footer: { padding:'12px 16px', borderTop:'1px solid var(--border)', display:'flex', flexWrap:'wrap', gap: 8, flexShrink: 0 },
  legendItem: { display:'flex', alignItems:'center', gap: 4, fontSize: 10, color:'var(--text-muted)', fontWeight: 600 },
  legendDot:  { width: 8, height: 8, borderRadius:'50%', flexShrink: 0 },
}
