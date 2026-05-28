import { NavLink, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'

const NAV = [
  { group: 'CHÍNH', items: [{ to: '/admin', label: 'Dashboard', icon: 'fa-chart-pie', end: true }] },
  { group: 'QUẢN LÝ', items: [
    { to: '/admin/products',   label: 'Sản phẩm',     icon: 'fa-box' },
    { to: '/admin/categories', label: 'Danh mục',     icon: 'fa-tags' },
    { to: '/admin/orders',     label: 'Đơn hàng',     icon: 'fa-bag-shopping' },
    { to: '/admin/users',      label: 'Người dùng',   icon: 'fa-users' },
    { to: '/admin/coupons',    label: 'Mã giảm giá',  icon: 'fa-ticket' },
    { to: '/admin/reviews',    label: 'Đánh giá',     icon: 'fa-star' },
    { to: '/admin/showcase',   label: 'Album 3D Thẻ', icon: 'fa-image-portrait' },
  ]},
  { group: 'HỆ THỐNG', items: [
    { to: '/admin/profile', label: 'Hồ sơ', icon: 'fa-user-gear' },
    { to: '/admin/settings', label: 'Cài đặt', icon: 'fa-gears' },
  ]},
]

export default function Sidebar({ collapsed, onToggle }) {
  const { admin, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  const initial = admin?.name?.charAt(0)?.toUpperCase() || 'A'

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-logo">
        <div className="logo-icon">⚡</div>
        <div className="logo-text">
          <span className="logo-name">WebAdmin</span>
          <span className="logo-ver">v2.0</span>
        </div>
        <button type="button" className="sidebar-toggle-btn" onClick={onToggle} title="Thu gọn">
          <i className="fa fa-angles-left"></i>
        </button>
      </div>

      <nav className="sidebar-nav">
        {NAV.map(group => (
          <div key={group.group}>
            <div className="nav-section-label">{group.group}</div>
            {group.items.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
              >
                <span className="nav-icon"><i className={`fa ${item.icon}`}></i></span>
                <span className="nav-text">{item.label}</span>
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="admin-mini">
          <div className="admin-avatar">{initial}</div>
          <div className="admin-info">
            <div className="admin-name">{admin?.name}</div>
            <div className="admin-role">{admin?.role}</div>
          </div>
        </div>
        <button type="button" className="btn-logout" onClick={handleLogout} title="Đăng xuất">
          <i className="fa fa-right-from-bracket"></i>
        </button>
      </div>
    </aside>
  )
}
