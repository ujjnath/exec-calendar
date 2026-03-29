import React from 'react'
import { authApi } from '../services/api'

// Named executive colors — mirrors Dashboard.jsx
const EXEC_NAME_COLORS = {
  ujj:    '#DC2626', // Red
  jeff:   '#16A34A', // Green
  gaurav: '#CA8A04', // Yellow/Amber
  kiran:  '#2563EB', // Blue
}
const FALLBACK_COLORS = ['#7C3AED','#DB2777','#0891B2','#EA580C','#65A30D','#0F766E']
function execAvatarColor(name, idx) {
  if (name) {
    const first = name.trim().split(/\s+/)[0].toLowerCase()
    if (EXEC_NAME_COLORS[first]) return EXEC_NAME_COLORS[first]
  }
  return FALLBACK_COLORS[idx % FALLBACK_COLORS.length]
}

// Consistent event-type badge colors
const BADGE_COLORS = {
  PTO: '#FF6B00', OOO: '#7B2FBE', TRAVEL: '#0284C7',
  Travel: '#0284C7', HOLIDAY: '#059669',
}

export default function Login() {
  return (
    <div style={styles.page}>
      {/* Background gradient */}
      <div style={styles.bgGrad} />

      <div style={styles.card} className="fade-in">
        {/* Logo */}
        <div style={styles.logoRow}>
          <span style={styles.logoBox}>mk</span>
          <div>
            <div style={styles.logoTitle}>myKaarma</div>
            <div style={styles.logoSub}>Executive Calendar</div>
          </div>
        </div>

        <h1 style={styles.heading}>Leadership Visibility Dashboard</h1>
        <p style={styles.subtitle}>
          Sign in with your myKaarma Google account to view executive PTO,
          travel, and out-of-office schedules across the leadership team.
        </p>

        {/* Feature pills */}
        <div style={styles.pills}>
          {['📅 Real-time PTO & Travel', '🤖 AI Agent Q&A', '📧 Daily Email Digest', '🔒 mykaarma.com only'].map(f => (
            <span key={f} style={styles.pill}>{f}</span>
          ))}
        </div>

        {/* Sign In button */}
        <a href="/oauth2/authorization/google" style={styles.googleBtn}>
          <svg width="20" height="20" viewBox="0 0 48 48" style={{ flexShrink: 0 }}>
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.29-8.16 2.29-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
          </svg>
          Sign in with Google
        </a>

        <p style={styles.note}>Access restricted to <strong>@mykaarma.com</strong> accounts</p>
      </div>

      {/* Decorative calendar preview */}
      <div style={styles.previewPanel} className="fade-in">
        <div style={styles.previewTitle}>Leadership at a glance</div>
        {[
          { name: 'Jeff Ranalli',   type: 'PTO',    days: 'Apr 14 – 18' },
          { name: 'Kiran Udeshi',   type: 'Travel', days: 'Apr 15 – 17' },
          { name: 'Gaurav Sharma',  type: 'OOO',    days: 'Apr 21'      },
          { name: 'Mark Bures',     type: 'Travel', days: 'May 5 – 7'  },
          { name: 'Mike Sailor',    type: 'PTO',    days: 'May 12 – 16' },
        ].map((item, i) => (
          <div key={i} style={styles.previewRow}>
            <div style={{ ...styles.previewAvatar, background: execAvatarColor(item.name, i) }}>
              {item.name.split(' ').map(n => n[0]).join('')}
            </div>
            <div style={{ flex: 1 }}>
              <div style={styles.previewName}>{item.name}</div>
              <div style={styles.previewDays}>{item.days}</div>
            </div>
            <span style={{ ...styles.previewBadge, background: BADGE_COLORS[item.type] || '#6B7280' }}>{item.type}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

const styles = {
  page: {
    minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'var(--bg-dark)', position: 'relative', overflow: 'hidden', gap: 48, padding: '40px 24px',
    flexWrap: 'wrap',
  },
  bgGrad: {
    position: 'absolute', inset: 0, pointerEvents: 'none',
    background: 'radial-gradient(ellipse at 20% 50%, rgba(239,109,34,0.15) 0%, transparent 60%), radial-gradient(ellipse at 80% 50%, rgba(3,119,179,0.10) 0%, transparent 60%)',
  },
  card: {
    background: '#fff', borderRadius: 20, padding: '48px 44px',
    maxWidth: 480, width: '100%', position: 'relative',
    boxShadow: '0 24px 64px rgba(0,0,0,0.3)',
  },
  logoRow:  { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 32 },
  logoBox:  { background: 'var(--primary)', color: '#fff', fontWeight: 900, fontSize: 22, padding: '6px 12px', borderRadius: 8, letterSpacing: '-0.5px' },
  logoTitle:{ color: 'var(--text-primary)', fontWeight: 900, fontSize: 18, lineHeight: 1 },
  logoSub:  { color: 'var(--text-muted)', fontSize: 12, marginTop: 3 },
  heading:  { fontSize: 24, fontWeight: 900, color: 'var(--text-primary)', lineHeight: 1.2, marginBottom: 12 },
  subtitle: { fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 24 },
  pills: { display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 32 },
  pill: {
    background: 'var(--bg-surface)', border: '1px solid var(--border)',
    borderRadius: 999, padding: '4px 12px', fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600,
  },
  googleBtn: {
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12,
    width: '100%', padding: '14px 24px',
    background: 'var(--primary)', color: '#fff',
    border: 'none', borderRadius: 10,
    fontSize: 15, fontWeight: 700, cursor: 'pointer',
    boxShadow: '0 4px 16px rgba(239,109,34,0.35)',
    transition: 'all 0.18s',
    textDecoration: 'none',
  },
  note: { textAlign: 'center', fontSize: 12, color: 'var(--text-muted)', marginTop: 16 },
  previewPanel: {
    background: 'rgba(255,255,255,0.05)', borderRadius: 16,
    border: '1px solid rgba(255,255,255,0.1)',
    padding: '28px 24px', maxWidth: 340, width: '100%',
    backdropFilter: 'blur(12px)',
  },
  previewTitle: { color: '#fff', fontWeight: 700, fontSize: 14, marginBottom: 20, opacity: 0.8 },
  previewRow: {
    display: 'flex', alignItems: 'center', gap: 12,
    padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.07)',
  },
  previewAvatar: {
    width: 36, height: 36, borderRadius: '50%',
    background: 'var(--primary)', color: '#fff',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 12, fontWeight: 700, flexShrink: 0,
  },
  previewName: { color: '#fff', fontSize: 13, fontWeight: 700 },
  previewDays: { color: 'rgba(255,255,255,0.5)', fontSize: 12, marginTop: 2 },
  previewBadge: {
    color: '#fff', borderRadius: 999, padding: '2px 10px',
    fontSize: 11, fontWeight: 700, flexShrink: 0,
  },
}
