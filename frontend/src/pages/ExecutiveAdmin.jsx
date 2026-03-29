import React, { useState, useEffect } from 'react'
import { executiveApi, calendarApi } from '../services/api'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

export default function ExecutiveAdmin() {
  const { user } = useAuth()
  const [executives, setExecutives] = useState([])
  const [syncStatus, setSyncStatus] = useState({})
  const [loading, setLoading]       = useState(true)
  const [showForm, setShowForm]     = useState(false)
  const [form, setForm]             = useState({ email:'', name:'', title:'', department:'' })
  const [submitting, setSubmitting] = useState(false)

  const load = async () => {
    try {
      const [execRes, statusRes] = await Promise.all([
        executiveApi.getAll(),
        calendarApi.syncStatus(),
      ])
      setExecutives(execRes.data)
      const statusMap = {}
      statusRes.data.forEach(s => { statusMap[s.email.toLowerCase()] = s })
      setSyncStatus(statusMap)
    } catch {
      toast.error('Failed to load executives')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const handleAdd = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await executiveApi.add(form)
      toast.success(`Added ${form.email}`)
      setForm({ email:'', name:'', title:'', department:'' })
      setShowForm(false)
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add executive')
    } finally {
      setSubmitting(false)
    }
  }

  const handleRemove = async (id, name) => {
    if (!window.confirm(`Remove ${name} from the calendar?`)) return
    try {
      await executiveApi.remove(id)
      toast.success(`Removed ${name}`)
      load()
    } catch {
      toast.error('Failed to remove executive')
    }
  }

  const handleSyncOne = async (id, email) => {
    try {
      await calendarApi.syncOne(id)
      toast.success(`Sync triggered for ${email}`)
    } catch {
      toast.error('Sync failed')
    }
  }

  if (loading) {
    return (
      <div style={{ display:'flex', justifyContent:'center', padding:80 }}>
        <div className="load-ring" />
      </div>
    )
  }

  return (
    <div style={styles.page}>
      <div style={styles.container}>

        {/* Page Header */}
        <div style={styles.pageHeader}>
          <div>
            <h1 style={styles.pageTitle}>Executive Management</h1>
            <p style={styles.pageSub}>Add or remove executives from the calendar visibility dashboard</p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowForm(s => !s)}>
            {showForm ? '✕ Cancel' : '+ Add Executive'}
          </button>
        </div>

        {/* Add Executive Form */}
        {showForm && (
          <div style={styles.formCard} className="fade-in">
            <div style={styles.formTitle}>Add New Executive</div>
            <form onSubmit={handleAdd} style={styles.formGrid}>
              <div className="form-group">
                <label className="form-label">Email Address *</label>
                <input
                  className="form-input"
                  type="email"
                  required
                  placeholder="jane.doe@mykaarma.com"
                  value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input
                  className="form-input"
                  type="text"
                  placeholder="Jane Doe"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Title</label>
                <input
                  className="form-input"
                  type="text"
                  placeholder="VP Engineering"
                  value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Department</label>
                <input
                  className="form-input"
                  type="text"
                  placeholder="Engineering"
                  value={form.department}
                  onChange={e => setForm(f => ({ ...f, department: e.target.value }))}
                />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Adding…' : 'Add Executive'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Sync All Button */}
        <div style={{ display:'flex', justifyContent:'flex-end', marginBottom:16 }}>
          <button
            className="btn btn-ghost"
            onClick={() => calendarApi.syncAll().then(() => toast.success('Full sync triggered!'))}
          >
            🔄 Sync All Calendars
          </button>
        </div>

        {/* Executive Table */}
        <div className="card">
          <div className="card-header">
            <h2>Tracked Executives ({executives.length})</h2>
            <span style={{ fontSize:12, color:'var(--text-muted)' }}>
              {executives.filter(e => e.isActive).length} active
            </span>
          </div>
          <div style={{ overflowX:'auto' }}>
            <table style={styles.table}>
              <thead>
                <tr style={{ background:'var(--bg-surface)' }}>
                  {['Executive','Title','Department','Last Synced','Status','Actions'].map(h => (
                    <th key={h} style={styles.th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {executives.map(exec => {
                  const status = syncStatus[exec.email?.toLowerCase()]
                  const initials = (exec.name || exec.email)
                    .split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()

                  return (
                    <tr key={exec.id} style={styles.tr}>
                      <td style={styles.td}>
                        <div style={styles.execCell}>
                          <div style={styles.initials}>{initials}</div>
                          <div>
                            <div style={styles.execName}>{exec.name || '—'}</div>
                            <div style={styles.execEmail}>{exec.email}</div>
                          </div>
                        </div>
                      </td>
                      <td style={styles.td}>{exec.title || '—'}</td>
                      <td style={styles.td}>{exec.department || '—'}</td>
                      <td style={styles.td}>
                        {status?.lastSyncedAt
                          ? new Date(status.lastSyncedAt).toLocaleString()
                          : <span style={{ color:'var(--text-muted)' }}>Never</span>}
                      </td>
                      <td style={styles.td}>
                        <span
                          className={`status-dot ${status?.lastSyncedAt ? 'green' : 'gray'}`}
                          style={{ marginRight:6 }}
                        />
                        <span style={{ fontSize:12 }}>
                          {status?.lastSyncedAt ? 'Synced' : 'Pending'}
                        </span>
                      </td>
                      <td style={styles.td}>
                        <div style={{ display:'flex', gap:6 }}>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleSyncOne(exec.id, exec.email)}
                            title="Sync this executive"
                          >
                            🔄
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleRemove(exec.id, exec.name || exec.email)}
                          >
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
                {executives.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign:'center', padding:40, color:'var(--text-muted)', fontSize:13 }}>
                      No executives tracked yet. Add one above.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <style>{`
        .load-ring {
          width: 44px; height: 44px;
          border: 4px solid var(--border);
          border-top-color: var(--primary);
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        tr:hover td { background: var(--primary-tint); }
      `}</style>
    </div>
  )
}

const styles = {
  page:       { minHeight:'calc(100vh - var(--navbar-height))', background:'var(--bg-surface)', padding:'28px 32px' },
  container:  { maxWidth:1100, margin:'0 auto' },
  pageHeader: { display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:24 },
  pageTitle:  { fontSize:24, fontWeight:900, color:'var(--text-primary)' },
  pageSub:    { fontSize:13, color:'var(--text-muted)', marginTop:4 },
  formCard: {
    background:'#fff',
    border:'1px solid var(--border)',
    borderRadius:12,
    padding:24,
    marginBottom:24,
    boxShadow:'var(--shadow-sm)',
  },
  formTitle:  { fontSize:16, fontWeight:700, color:'var(--text-primary)', marginBottom:16 },
  formGrid:   { display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0 20px' },
  table:      { width:'100%', borderCollapse:'collapse' },
  th:         { padding:'12px 16px', textAlign:'left', fontSize:11, fontWeight:700, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'0.5px', borderBottom:'1px solid var(--border)' },
  tr:         { transition:'background 0.15s' },
  td:         { padding:'14px 16px', fontSize:13, color:'var(--text-primary)', borderBottom:'1px solid var(--border)' },
  execCell:   { display:'flex', gap:10, alignItems:'center' },
  initials:   { width:36, height:36, borderRadius:'50%', background:'var(--primary)', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', fontSize:12, fontWeight:700, flexShrink:0 },
  execName:   { fontWeight:700, fontSize:13 },
  execEmail:  { fontSize:11, color:'var(--text-muted)', marginTop:2 },
}
