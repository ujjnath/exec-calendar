import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const navItems = [
    { to: '/dashboard', label: '📅 Dashboard' },
    ...(user?.role === 'ADMIN' ? [
      { to: '/admin/executives', label: '👥 Executives' },
    ] : []),
    { to: '/settings/subscriptions', label: '📧 Digest Settings' },
  ]

  return (
    <nav style={styles.nav}>
      {/* Logo */}
      <div style={styles.logo} onClick={() => navigate('/dashboard')}>
        <span style={styles.logoBox}>mk</span>
        <div>
          <div style={styles.logoTitle}>Executive Calendar</div>
          <div style={styles.logoSub}>myKaarma Leadership</div>
        </div>
      </div>

      {/* Nav links */}
      <div style={styles.links}>
        {navItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            style={({ isActive }) => ({
              ...styles.link,
              ...(isActive ? styles.linkActive : {}),
            })}
          >
            {item.label}
          </NavLink>
        ))}
      </div>

      {/* User */}
      <div style={styles.userArea}>
        {user?.pictureUrl && (
          <img src={user.pictureUrl} alt={user.name} style={styles.avatar} />
        )}
        <div style={{ lineHeight: 1.2 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>{user?.name}</div>
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)' }}>{user?.role}</div>
        </div>
        <button onClick={logout} style={styles.logoutBtn} title="Logout">↩</button>
      </div>
    </nav>
  )
}

const styles = {
  nav: {
    position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
    height: 'var(--navbar-height)',
    background: 'var(--bg-dark)',
    display: 'flex', alignItems: 'center',
    padding: '0 24px', gap: 32,
    boxShadow: '0 2px 12px rgba(0,0,0,0.2)',
  },
  logo: {
    display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', flexShrink: 0,
  },
  logoBox: {
    background: 'var(--primary)', color: '#fff',
    fontWeight: 900, fontSize: 18,
    padding: '5px 10px', borderRadius: 6,
    letterSpacing: '-0.5px',
  },
  logoTitle: { color: '#fff', fontWeight: 700, fontSize: 15, lineHeight: 1 },
  logoSub:   { color: 'rgba(255,255,255,0.5)', fontSize: 11, marginTop: 2 },
  links: { display: 'flex', gap: 4, flex: 1 },
  link: {
    padding: '6px 14px', borderRadius: 6,
    fontSize: 13, fontWeight: 700,
    color: 'rgba(255,255,255,0.65)',
    transition: 'all 0.15s',
  },
  linkActive: {
    background: 'rgba(239,109,34,0.18)',
    color: 'var(--primary)',
  },
  userArea: { display: 'flex', alignItems: 'center', gap: 10, marginLeft: 'auto' },
  avatar: { width: 32, height: 32, borderRadius: '50%', border: '2px solid var(--primary)' },
  logoutBtn: {
    background: 'rgba(255,255,255,0.08)', border: 'none',
    color: 'rgba(255,255,255,0.6)', width: 30, height: 30,
    borderRadius: 6, fontSize: 16, cursor: 'pointer',
    transition: 'all 0.15s',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
}
