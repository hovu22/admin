import { useState, useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const TITLES = {
  '/admin': 'Dashboard', '/admin/products': 'Quản lý Sản phẩm', '/admin/categories': 'Quản lý Danh mục',
  '/admin/orders': 'Quản lý Đơn hàng', '/admin/users': 'Quản lý Khách hàng',
  '/admin/coupons': 'Quản lý Mã giảm giá', '/admin/reviews': 'Phản hồi & Đánh giá', '/admin/profile': 'Hồ sơ cá nhân'
}

export default function Topbar({ onMenuClick }) {
  const { admin } = useAuth()
  const { pathname } = useLocation()
  const title = TITLES[pathname] || 'Hệ thống Admin'
  const initial = admin?.name?.charAt(0)?.toUpperCase() || 'A'

  // Dark/Light Theme state
  const [isLight, setIsLight] = useState(() => document.body.classList.contains('light'))

  const toggleTheme = () => {
    const nextLight = !isLight
    setIsLight(nextLight)
    if (nextLight) {
      document.body.classList.add('light')
    } else {
      document.body.classList.remove('light')
    }
  }

  // Notifications state
  const [notifications, setNotifications] = useState([
    { id: 1, text: 'Đơn hàng mới #WA-9921 đang chờ xác nhận.', type: 'order', unread: true, time: 'Vừa xong' },
    { id: 2, text: 'Sản phẩm "Bàn phím cơ AKKO" sắp hết hàng (chỉ còn 2 chiếc).', type: 'stock', unread: true, time: '5 phút trước' },
    { id: 3, text: 'Đánh giá 1 sao mới từ khách hàng cần duyệt ẩn.', type: 'review', unread: true, time: '12 phút trước' },
    { id: 4, text: 'Thành viên mới "Nguyễn Hữu Đạt" vừa đăng ký tài khoản.', type: 'user', unread: false, time: '1 giờ trước' },
    { id: 5, text: 'Chiến dịch Voucher hè đã kết thúc thời gian chạy.', type: 'coupon', unread: false, time: '3 giờ trước' }
  ])
  const [showNotif, setShowNotif] = useState(false)
  const notifRef = useRef(null)

  const unreadCount = notifications.filter(n => n.unread).length

  const markAllRead = () => {
    setNotifications(p => p.map(n => ({ ...n, unread: false })))
  }

  const markSingleRead = (id) => {
    setNotifications(p => p.map(n => n.id === id ? { ...n, unread: false } : n))
  }

  const deleteNotif = (id, e) => {
    e.stopPropagation()
    setNotifications(p => p.filter(n => n.id !== id))
  }

  // Click outside to close notification dropdown
  useEffect(() => {
    const handler = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotif(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button type="button" className="mobile-menu-btn" onClick={onMenuClick}>
          <i className="fa fa-bars"></i>
        </button>
        <div className="page-breadcrumb">
          <span className="breadcrumb-home">Hệ thống</span>
          <i className="fa fa-chevron-right breadcrumb-sep"></i>
          <span>{title}</span>
        </div>
      </div>
      <div className="topbar-right">
        {/* Dynamic Theme Switcher */}
        <button type="button" className="topbar-btn" onClick={toggleTheme} title={isLight ? "Chuyển sang Chế độ Tối" : "Chuyển sang Chế độ Sáng"}>
          <i className={`fa ${isLight ? 'fa-moon' : 'fa-sun'}`} style={{ color: isLight ? '#9898b8' : '#f39c12' }}></i>
        </button>

        {/* Real-time Notification Dropdown */}
        <div style={{ position: 'relative' }} ref={notifRef}>
          <button type="button" className="topbar-btn" onClick={() => setShowNotif(!showNotif)} title="Thông báo hệ thống">
            <i className="fa fa-bell"></i>
            {unreadCount > 0 && (
              <span style={{
                position: 'absolute',
                top: '5px',
                right: '5px',
                background: 'var(--danger)',
                color: '#fff',
                fontSize: '9px',
                fontWeight: '800',
                padding: '2px 5px',
                borderRadius: '10px',
                lineHeight: 1,
                boxShadow: '0 0 8px var(--danger)',
                animation: 'pulse 1.5s infinite'
              }}>
                {unreadCount}
              </span>
            )}
          </button>

          {showNotif && (
            <div className="notif-dropdown" style={{
              position: 'absolute',
              right: 0,
              top: '48px',
              width: '340px',
              background: 'var(--card)',
              border: '1px solid var(--border2)',
              borderRadius: '16px',
              boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
              zIndex: 1000,
              overflow: 'hidden',
              backdropFilter: 'blur(20px)',
              animation: 'slideIn 0.25s ease'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 18px', borderBottom: '1px solid var(--border)' }}>
                <span style={{ fontSize: '13.5px', fontWeight: '700', color: 'var(--text)' }}>Thông báo ({unreadCount} mới)</span>
                  {unreadCount > 0 && (
                  <button type="button" onClick={markAllRead} style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: '11px', fontWeight: '600', cursor: 'pointer' }}>
                    Đọc tất cả
                  </button>
                )}
              </div>
              <div style={{ maxHeight: '280px', overflowY: 'auto' }}>
                {notifications.length === 0 ? (
                  <div style={{ padding: '30px 20px', textAlign: 'center', color: 'var(--muted)', fontSize: '12px' }}>
                    <i className="fa fa-bell-slash" style={{ fontSize: '24px', marginBottom: '8px', opacity: 0.5 }}></i>
                    <div>Không có thông báo mới nào</div>
                  </div>
                ) : (
                  notifications.map(n => {
                    const iconMap = { order: 'fa-bag-shopping', stock: 'fa-box', review: 'fa-star', user: 'fa-users', coupon: 'fa-ticket' }
                    const colorMap = { order: '#FF6B6B', stock: '#FF8E53', review: '#f39c12', user: '#2ecc71', coupon: '#4facfe' }
                    return (
                      <div key={n.id} onClick={() => markSingleRead(n.id)} style={{
                        display: 'flex',
                        gap: '12px',
                        padding: '12px 16px',
                        borderBottom: '1px solid var(--border)',
                        background: n.unread ? 'rgba(108,99,255,0.06)' : 'transparent',
                        cursor: 'pointer',
                        transition: 'background 0.2s',
                        alignItems: 'flex-start'
                      }}>
                        <div style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '8px',
                          background: `rgba(${parseInt(colorMap[n.type]?.slice(1,3), 16) || 108}, ${parseInt(colorMap[n.type]?.slice(3,5), 16) || 99}, ${parseInt(colorMap[n.type]?.slice(5,7), 16) || 255}, 0.15)`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: colorMap[n.type] || 'var(--primary)',
                          fontSize: '13px',
                          flexShrink: 0
                        }}>
                          <i className={`fa ${iconMap[n.type] || 'fa-info'}`}></i>
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: '11.5px', color: 'var(--text)', lineHeight: 1.4, fontWeight: n.unread ? '600' : '400', textAlign: 'left' }}>
                            {n.text}
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                            <span style={{ fontSize: '10px', color: 'var(--muted)' }}>{n.time}</span>
                            <button type="button" onClick={(e) => deleteNotif(n.id, e)} style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: '10px' }} title="Xóa thông báo">
                              <i className="fa fa-trash-can"></i>
                            </button>
                          </div>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          )}
        </div>

        <div className="topbar-admin">
          <div className="ta-avatar">{initial}</div>
          <div className="ta-info">
            <div className="ta-name">{admin?.name}</div>
            <div className="ta-role">Quản trị cấp cao</div>
          </div>
        </div>
      </div>
    </header>
  )
}
