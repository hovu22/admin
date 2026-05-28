import { useState } from 'react'
import { Outlet, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Sidebar from '../components/Sidebar'
import Topbar from '../components/Topbar'

export default function AdminLayout() {
  const { admin, loading } = useAuth()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', flexDirection: 'column', gap: 16 }}>
      <div style={{ width: 50, height: 50, background: 'linear-gradient(135deg,#6C63FF,#4ECDC4)', borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>⚡</div>
      <p style={{ color: '#7878a0', fontSize: 14 }}>Đang tải...</p>
    </div>
  )

  if (!admin) return <Navigate to="/" replace/>

  return (
    <>
      {mobileOpen && <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 99 }} onClick={() => setMobileOpen(false)}/>}
      <Sidebar
        collapsed={collapsed}
        onToggle={() => setCollapsed(p => !p)}
        mobileOpen={mobileOpen}
      />
      <div className={`main-wrap${collapsed ? ' collapsed' : ''}`}>
        <Topbar onMenuClick={() => setMobileOpen(p => !p)}/>
        <main className="page-content">
          <Outlet/>
        </main>
      </div>
    </>
  )
}
