import React, { useState, useEffect } from 'react'
import { subscriptionApi } from '../services/api'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

const PERIODICITY_OPTIONS = [
  { value: 'DAILY',  label: '📅 Daily (Mon–Fri, 7am)' },
  { value: 'WEEKLY', label: '📆 Weekly (Mon, 7am)' },
  { value: 'NONE',   label: '🔕 Unsubscribed' },
]

export default function SubscriptionSettings() {
  const { user } = useAuth()
  const [subs, setSubs]           = useState([])
  const [loading, setLoading]     = useState(true)
  const [showForm, setShowForm]   = useState(false)
  const [form, setForm]           = useState({ email:'', name:'', periodicity:'DAILY' })
  const [submitting, setSubmitting] = useState(false)

  const load = () => {
    subscriptionApi.getAll()
      .then(res => setSubs(res.data))
      .catch(() => toast.error('Failed to load subscriptions'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const handleAdd = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await subscriptionApi.add(form)
      toast.success(`Added ${form.email}`)
      setForm({ email:'', name:'', periodicity:'DAILY' })
      setShowForm(false)
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add subscription')
    } finally {
      setSubmitting(false)
    }
  }

  const handlePeriodicity = async (id, periodicity, email) => {
    try {
      await subscriptionApi.updatePeriodicity(id, periodicity)
      toast.success(`Updated ${email}`)
      load()
    } catch {
      toast.error('Failed to update')
    }
  }

  const handleDelete = async (id, email) => {
    if (!window.confirm(`Remove ${email} from digest list?`)) return
    try {
      await subscriptionApi.delete(id)
      toast.success('Removed')
      load()
    } catch {
      toast.error('Failed to remove')
    }
  }

  const handleSendNow = async () => {
    try {
      await subscriptionApi.sendNow()
      toast.success('Digest sent to all active subscribers!')
    } catch {
      toast.error('Failed to send digest')
    }
  }

  if (loading) return <div style={{ display:'flex', justifyContent:'center', padding:80 }}><div className="load-ring" /></div>

  const isAdmin = user?.role === 'ADMIN'

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <div style={styles.header}>
          <div>
            <h1 style={styles.title}>Digest Email Settings</h1>
            <p style={styles.sub}>Manage who receives the executive calendar digest and how often</p>
          </div>
          <div style={{ display:'flex', gap:10 }}>
            <button className="btn btn-ghost" onClick={handleSendNow} disabled={!isAdmin}>📧 Send Digest Now</button>
            {isAdmin && <button className="btn btn-primary" onClick={() => setShowForm(s => !s)}>+ Add Recipient</button>}
          </div>
        </div>

        {/* Info banner */}
        <div style={styles.infoBanner}>
          <span style={styles.infoIcon}>ℹ️</span>
          <span>
            The daily digest is sent at <strong>7:00 AM Mon–Fri</strong> and covers the next <strong>8 weeks</strong>
            of executive availability. Recipients can update their own frequency or unsubscribe via the link in each email.
          </span>
        </div>

        {/* Add Form */}
        {showForm && isAdmin && (
          <div style={styles.formCard} className="fade-in">
            <div style={styles.formTitle}>Add New Recipient</div>
            <form onSubmit={handleAdd} style={styles.formGrid}>
              <div className="form-group">
                <label className="form-label">Email Address *</label>
                <input className="form-input" type="email" required
                  placeholder="colleague@mykaarma.com"
                  value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" type="text"
                  placeholder="Jane Doe"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group" style={{ gridColumn:'1/-1' }}>
                <label className="form-label">Frequency</label>
                <select className="form-select"
                  value={form.periodicity}
                  onChange={e => setForm(f => ({ ...f, periodicity: e.target.value }))}>
                  {PERIODICITY_OPTIONS.filter(o => o.value !== 'NONE').map(o => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
              <button type="submit" className="btn btn-primary" disabled={submitting} style={{ gridColumn:'1/-1' }}>
                {submitting ? 'Adding…' : 'Add Recipient'}
              </button>
            </form>
          </div>
        )}

        {/* Subscriptions Table */}
        <div className="card">
          <div className="card-header">
            <h2>Recipients ({subs.length})</h2>
            <span style={{ fontSize:12, color:'var(--text-muted)' }}>
              {subs.filter(s => s.isActive).length} active
            </span>
          </div>
          <div style={{ overflowX:'auto' }}>
            <table style={styles.table}>
              <thead>
                <tr>
                  {['Recipient','Email','Frequency','Last Sent','Status','Actions'].map(h => (
                    <th key={h} style={styles.th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {subs.map(sub => (
                  <tr key={sub.id} style={{ opacity: sub.isActive ? 1 : 0.5 }}>
                    <td style={styles.td}>
                      <div style={{ fontWeight:700, fontSize:13 }}>{sub.name || '—'}</div>
                    </td>
                    <td style={styles.td}>
                      <span style={{ fontSize:12, color:'var(--text-secondary)' }}>{sub.email}</span>
                    </td>
                    <td style={styles.td}>
                      <select
                        className="form-select"
                        style={{ width:'auto', fontSize:12, padding:'4px 8px' }}
                        value={sub.periodicity}
                        onChange={e => handlePeriodicity(sub.id, e.target.value, sub.email)}>
                        {PERIODICITY_OPTIONS.map(o => (
                          <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                      </select>
                    </td>
                    <td style={styles.td}>
                      <span style={{ fontSize:12, color:'var(--text-muted)' }}>
                        {sub.lastSentAt ? new Date(sub.lastSentAt).toLocaleDateString() : 'Never sent'}
                      </span>
                    </td>
                    <td style={styles.td}>
                      <span className={`status-dot ${sub.isActive ? 'green' : 'gray'}`} style={{ marginRight:6 }} />
                      {sub.isActive ? 'Active' : 'Unsubscribed'}
                    </td>
                    <td style={styles.td}>
                      {isAdmin && (
                        <button className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(sub.id, sub.email)}>
                          Remove
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {subs.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign:'center', padding:32, color:'var(--text-muted)', fontSize:13 }}>
                      No subscriptions yet. Add the first recipient above.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

const styles = {
  page:      { minHeight:'calc(100vh - var(--navbar-height))', background:'var(--bg-surface)', padding:'28px 32px' },
  container: { maxWidth:900, margin:'0 auto' },
  header:    { display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:20 },
  title:     { fontSize:24, fontWeight:900, color:'var(--text-primary)' },
  sub:       { fontSize:13, color:'var(--text-muted)', marginTop:4 },
  infoBanner:{ background:'var(--accent-blue-tint)', border:'1px solid var(--accent-blue)', borderRadius:10, padding:'12px 18px', display:'flex', gap:10, alignItems:'center', fontSize:13, color:'var(--text-primary)', marginBottom:20 },
  infoIcon:  { fontSize:18, flexShrink:0 },
  formCard:  { background:'#fff', border:'1px solid var(--border)', borderRadius:12, padding:24, marginBottom:20, boxShadow:'var(--shadow-sm)' },
  formTitle: { fontSize:15, fontWeight:700, marginBottom:16 },
  formGrid:  { display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0 20px' },
  table:     { width:'100%', borderCollapse:'collapse' },
  th:        { padding:'11px 16px', textAlign:'left', fontSize:11, fontWeight:700, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'0.5px', borderBottom:'1px solid var(--border)', background:'var(--bg-surface)' },
  td:        { padding:'13px 16px', fontSize:13, borderBottom:'1px solid var(--border)' },
}
