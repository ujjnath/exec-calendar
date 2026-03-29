import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Navbar from './components/Navbar'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
import ExecutiveAdmin from './pages/ExecutiveAdmin'
import SubscriptionSettings from './pages/SubscriptionSettings'

function PrivateRoute({ children, adminOnly = false }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="app-loading"><div className="spinner" /></div>
  if (!user)   return <Navigate to="/login" replace />
  if (adminOnly && user.role !== 'ADMIN') return <Navigate to="/dashboard" replace />
  return children
}

export default function App() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh', background:'var(--bg-surface)' }}>
        <div className="load-ring" />
      </div>
    )
  }

  return (
    <>
      {user && <Navbar />}
      <div style={{ paddingTop: user ? 'var(--navbar-height)' : 0 }}>
        <Routes>
          <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <Login />} />
          <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
          <Route path="/admin/executives" element={<PrivateRoute adminOnly><ExecutiveAdmin /></PrivateRoute>} />
          <Route path="/settings/subscriptions" element={<PrivateRoute><SubscriptionSettings /></PrivateRoute>} />
          <Route path="*" element={<Navigate to={user ? '/dashboard' : '/login'} />} />
        </Routes>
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
      `}</style>
    </>
  )
}
