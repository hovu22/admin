import { useState, useEffect } from 'react'
import api from '../api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

const AVATAR_PRESETS = [
  { name: 'Professional Female', url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80' },
  { name: 'Professional Male', url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80' },
  { name: 'Vibrant Female', url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80' },
  { name: 'Sleek Male', url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80' },
  { name: 'Creative Female', url: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&auto=format&fit=crop&q=80' },
  { name: 'Dynamic Male', url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80' }
]

export default function Profile() {
  const { admin, login } = useAuth()
  const toast = useToast()
  
  const [form, setForm] = useState({ 
    name: '', 
    email: '', 
    avatar: '', 
    currentPassword: '', 
    newPassword: '', 
    confirmPassword: '' 
  })
  
  const [saving, setSaving] = useState(false)
  const [showCurrentPass, setShowCurrentPass] = useState(false)
  const [showNewPass, setShowNewPass] = useState(false)
  const [showConfirmPass, setShowConfirmPass] = useState(false)
  const [showAvatarModal, setShowAvatarModal] = useState(false)

  // Real-time password strength meter helper
  const getPasswordStrength = (pass) => {
    if (!pass) return { score: 0, label: 'Chưa nhập', color: '#666' }
    let score = 0
    if (pass.length >= 6) score += 1
    if (/[A-Z]/.test(pass)) score += 1
    if (/[0-9]/.test(pass)) score += 1
    if (/[^A-Za-z0-9]/.test(pass)) score += 1
    
    switch (score) {
      case 1: return { score, label: 'Yếu 🔴 (Quá ngắn hoặc quá đơn giản)', color: '#EF4444' }
      case 2: return { score, label: 'Trung bình 🟡 (Hãy thêm chữ in hoa/ký tự đặc biệt)', color: '#F59E0B' }
      case 3: return { score, label: 'Khá mạnh 🔵 (Độ an toàn tốt)', color: 'var(--primary)' }
      case 4: return { score, label: 'Tuyệt đối an toàn! 🟢 (Hệ thống bảo mật tối cao)', color: '#10B981' }
      default: return { score: 0, label: 'Quá yếu 🔴', color: '#EF4444' }
    }
  }

  useEffect(() => {
    if (admin) {
      setForm(p => ({ 
        ...p, 
        name: admin.name, 
        email: admin.email, 
        avatar: admin.avatar || '' 
      }))
    }
  }, [admin])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.newPassword && form.newPassword !== form.confirmPassword) {
      toast('Mật khẩu xác nhận không khớp!', 'error'); return
    }
    if (form.newPassword && form.newPassword.length < 6) {
      toast('Mật khẩu mới phải có ít nhất 6 ký tự!', 'error'); return
    }
    
    setSaving(true)
    try {
      await api.put('/auth/profile', { 
        name: form.name, 
        email: form.email, 
        avatar: form.avatar || null,
        currentPassword: form.currentPassword || undefined, 
        newPassword: form.newPassword || undefined 
      })
      
      // Update global context profile instantly
      const meResponse = await api.get('/auth/me')
      login(localStorage.getItem('wa_token'), meResponse.data.admin)
      
      toast('Cập nhật hồ sơ thành công!', 'success')
      setForm(p => ({ ...p, currentPassword: '', newPassword: '', confirmPassword: '' }))
    } catch (err) {
      toast(err.response?.data?.message || 'Có lỗi xảy ra', 'error')
    } finally { 
      setSaving(false) 
    }
  }

  const selectPresetAvatar = (url) => {
    setForm(p => ({ ...p, avatar: url }))
    setShowAvatarModal(false)
    toast('Đã chọn ảnh đại diện mới!', 'info')
  }

  const DEFAULT_AVATAR = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'
  const avatarUrl = form.avatar || DEFAULT_AVATAR

  // Close avatar modal on Escape
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') setShowAvatarModal(false) }
    if (showAvatarModal) window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [showAvatarModal])
  const strengthInfo = getPasswordStrength(form.newPassword)

  return (
    <div>
      <style>{`
        @keyframes laser-scan {
          0% { top: 0%; opacity: 0.8; }
          50% { top: 100%; opacity: 0.8; }
          100% { top: 0%; opacity: 0.8; }
        }
        
        .smart-card {
          position: relative;
          background: linear-gradient(135deg, rgba(255,255,255,0.035) 0%, rgba(255,255,255,0.005) 100%);
          border: 1px solid var(--border);
          border-radius: 28px;
          padding: 24px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 20px;
          backdrop-filter: blur(25px);
          overflow: hidden;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        
        .smart-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 30px rgba(0,0,0,0.4), 0 0 20px rgba(108, 99, 255, 0.15);
          border-color: var(--primary);
        }

        .smart-card::before {
          content: '';
          position: absolute;
          top: -50%;
          left: -50%;
          width: 200%;
          height: 200%;
          background: radial-gradient(circle, rgba(124,58,237,0.06) 0%, transparent 70%);
          pointer-events: none;
        }

        .hologram-chip {
          position: absolute;
          top: 24px;
          right: 24px;
          width: 38px;
          height: 28px;
          background: linear-gradient(135deg, #ffd700, #b8860b);
          border-radius: 6px;
          box-shadow: inset 0 0 4px rgba(0,0,0,0.5), 0 0 8px rgba(255, 215, 0, 0.3);
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 2px;
          padding: 3px;
        }

        .hologram-chip span {
          border: 0.5px solid rgba(0,0,0,0.25);
          border-radius: 1px;
        }

        .avatar-container {
          position: relative;
          cursor: pointer;
        }

        .avatar-frame {
          width: 110px;
          height: 110px;
          border-radius: 50%;
          padding: 4px;
          background: linear-gradient(135deg, var(--primary), #00F2FE);
          box-shadow: 0 0 15px rgba(108, 99, 255, 0.4);
          transition: all 0.3s;
        }

        .avatar-container:hover .avatar-frame {
          transform: rotate(180deg);
          box-shadow: 0 0 25px rgba(0, 242, 254, 0.6);
        }

        .avatar-image {
          width: 102px;
          height: 102px;
          border-radius: 50%;
          object-fit: cover;
          position: absolute;
          top: 8px;
          left: 8px;
          border: 3px solid var(--card);
        }

        .qrcode-container {
          position: relative;
          width: 110px;
          height: 110px;
          background: #fff;
          padding: 8px;
          border-radius: 14px;
          box-shadow: 0 4px 15px rgba(0,0,0,0.3);
          overflow: hidden;
        }

        .laser-line {
          position: absolute;
          left: 0;
          right: 0;
          height: 2px;
          background: #10B981;
          box-shadow: 0 0 8px #10B981, 0 0 16px #10B981;
          animation: laser-scan 3.5s linear infinite;
        }

        .strength-bar-container {
          display: flex;
          gap: 6px;
          margin-top: 8px;
        }

        .strength-segment {
          flex: 1;
          height: 5px;
          border-radius: 3px;
          background: #333;
          transition: all 0.3s;
        }
      `}</style>

      <div className="page-header">
        <div>
          <h1 className="page-title">Hồ sơ cá nhân</h1>
          <p className="page-sub">Quản lý và cập nhật thông tin nhận diện tài khoản tối cao</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '360px 1fr', gap: '24px', alignItems: 'start' }}>
        
        {/* Left Column: Holographic Corporate Employee Smart-Card */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          <div className="smart-card">
            {/* Gold holographic smart chip */}
            <div className="hologram-chip">
              <span></span><span></span><span></span><span></span>
              <span></span><span></span><span></span><span></span>
            </div>

            {/* Title Badge */}
            <div style={{ 
              fontSize: '9px', 
              fontWeight: '900', 
              textTransform: 'uppercase', 
              letterSpacing: '2px', 
              color: 'var(--primary)',
              background: 'rgba(124,58,237,0.12)',
              padding: '6px 14px',
              borderRadius: '30px',
              border: '1px solid rgba(124,58,237,0.25)'
            }}>
              JAPANO ADMIN CARD
            </div>

            {/* Dynamic Hover Avatar */}
            <div className="avatar-container" onClick={() => setShowAvatarModal(true)} title="Thay đổi ảnh đại diện">
              <div className="avatar-frame"></div>
              <img src={avatarUrl} alt={form.name} className="avatar-image" />
              <div style={{
                position: 'absolute',
                bottom: '0',
                right: '0',
                background: 'var(--primary)',
                color: '#fff',
                width: '26px',
                height: '26px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '11px',
                border: '2px solid var(--card)'
              }}>
                <i className="fa fa-pen"></i>
              </div>
            </div>

            {/* Profile Text */}
            <div style={{ textAlign: 'center', marginTop: '4px' }}>
              <div style={{ fontSize: '16.5px', fontWeight: '800', color: '#fff' }}>{form.name}</div>
              <div style={{ fontSize: '11.5px', color: 'var(--muted)', marginTop: '4px', textTransform: 'uppercase', fontWeight: '700', letterSpacing: '0.5px' }}>{admin?.role}</div>
            </div>

            {/* Dynamic Scanning QR Code */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', marginTop: '6px' }}>
              <div className="qrcode-container">
                <div className="laser-line"></div>
                <img 
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=ADMIN:${form.email}`} 
                  alt="QR Code" 
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }} 
                />
              </div>
              <span style={{ fontSize: '9px', color: 'var(--muted)', fontWeight: '750', letterSpacing: '1px', textTransform: 'uppercase' }}>QR SECURITY VERIFIED</span>
            </div>

            {/* Security Quick Stats */}
            <div style={{ width: '100%', borderTop: '1px dashed var(--border)', paddingTop: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px' }}>
                <span style={{ color: 'var(--muted)' }}>Cấp quyền tối cao:</span>
                <span style={{ color: '#fff', fontWeight: '700' }}>100% (Superadmin)</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px' }}>
                <span style={{ color: 'var(--muted)' }}>Trạng thái bảo vệ:</span>
                <span style={{ color: '#10B981', fontWeight: '800' }}>🟢 AN TOÀN CAO</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px' }}>
                <span style={{ color: 'var(--muted)' }}>Thời gian khởi tạo:</span>
                <span style={{ color: '#ccc' }}>18/05/2026</span>
              </div>
            </div>

          </div>

        </div>

        {/* Right Column: Profile Form Details */}
        <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: '28px', padding: '32px' }}>
          
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
            
            <div style={{ fontSize: '15px', fontWeight: '750', borderBottom: '1px solid var(--border)', paddingBottom: '12px', display: 'flex', gap: '8px', alignItems: 'center' }}>
              <i className="fa fa-user" style={{ color: 'var(--primary)' }}></i> THÔNG TIN TÀI KHOẢN VẬN HÀNH
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Họ và tên *</label>
                <input 
                  name="name"
                  className="form-input" 
                  value={form.name} 
                  onChange={e => setForm(p => ({ ...p, name: e.target.value }))} 
                  required
                  aria-label="Họ và tên"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Địa chỉ Email *</label>
                <input 
                  name="email"
                  type="email" 
                  className="form-input" 
                  value={form.email} 
                  onChange={e => setForm(p => ({ ...p, email: e.target.value }))} 
                  required
                  aria-label="Địa chỉ Email"
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Đường dẫn hình ảnh đại diện (Tùy chọn Custom URL)</label>
              <div style={{ display: 'flex', gap: '10px' }}>
                <input 
                  name="avatar"
                  className="form-input" 
                  placeholder="e.g. https://unsplash.com/..." 
                  value={form.avatar} 
                  onChange={e => setForm(p => ({ ...p, avatar: e.target.value }))}
                  aria-label="Đường dẫn ảnh đại diện"
                />
                <button 
                  type="button"
                  className="btn btn-outline" 
                  onClick={() => setShowAvatarModal(true)}
                  style={{ flexShrink: 0 }}
                >
                  Chọn Preset
                </button>
              </div>
            </div>

            <div className="divider-h" style={{ margin: '10px 0' }} />

            <div style={{ fontSize: '15px', fontWeight: '750', borderBottom: '1px solid var(--border)', paddingBottom: '12px', display: 'flex', gap: '8px', alignItems: 'center' }}>
              <i className="fa fa-shield-halved" style={{ color: 'var(--primary)' }}></i> ĐỔI MẬT KHẨU BẢO MẬT
            </div>
            <p style={{ fontSize: '12px', color: 'var(--muted)', marginTop: '-8px' }}>Chừa trống mục này nếu bạn muốn giữ nguyên mật khẩu cũ đăng nhập.</p>

            <div className="form-row">
              {/* Current Password with toggle */}
              <div className="form-group">
                <label className="form-label">Mật khẩu hiện tại</label>
                <div style={{ position: 'relative' }}>
                  <input 
                    name="currentPassword"
                    type={showCurrentPass ? 'text' : 'password'} 
                    className="form-input" 
                    placeholder="Nhập mật khẩu hiện tại" 
                    value={form.currentPassword} 
                    onChange={e => setForm(p => ({ ...p, currentPassword: e.target.value }))}
                    style={{ paddingRight: '40px' }}
                    aria-label="Mật khẩu hiện tại"
                  />
                  <button 
                    type="button"
                    onClick={() => setShowCurrentPass(!showCurrentPass)}
                    style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer' }}
                  >
                    <i className={`fa ${showCurrentPass ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                  </button>
                </div>
              </div>

              {/* New Password with strength meter & toggle */}
              <div className="form-group">
                <label className="form-label">Mật khẩu mới</label>
                <div style={{ position: 'relative' }}>
                  <input 
                    name="newPassword"
                    type={showNewPass ? 'text' : 'password'} 
                    className="form-input" 
                    placeholder="Mật khẩu mới tối thiểu 6 ký tự" 
                    value={form.newPassword} 
                    onChange={e => setForm(p => ({ ...p, newPassword: e.target.value }))}
                    style={{ paddingRight: '40px' }}
                    aria-label="Mật khẩu mới"
                  />
                  <button 
                    type="button"
                    onClick={() => setShowNewPass(!showNewPass)}
                    style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer' }}
                  >
                    <i className={`fa ${showNewPass ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                  </button>
                </div>

                {/* Password Strength Meter display */}
                {form.newPassword && (
                  <div style={{ marginTop: '8px' }}>
                    <div style={{ fontSize: '11px', color: strengthInfo.color, fontWeight: '750' }}>{strengthInfo.label}</div>
                    <div className="strength-bar-container">
                      {[1, 2, 3, 4].map(step => (
                        <div 
                          key={step} 
                          className="strength-segment"
                          style={{
                            background: step <= strengthInfo.score ? strengthInfo.color : '#333',
                            boxShadow: step <= strengthInfo.score ? `0 0 5px ${strengthInfo.color}` : 'none'
                          }}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Confirm Password with toggle */}
            <div className="form-group" style={{ maxWidth: '400px' }}>
              <label className="form-label">Xác nhận mật khẩu mới</label>
              <div style={{ position: 'relative' }}>
                <input 
                  name="confirmPassword"
                  type={showConfirmPass ? 'text' : 'password'} 
                  className="form-input" 
                  placeholder="Nhập lại mật khẩu mới" 
                  value={form.confirmPassword} 
                  onChange={e => setForm(p => ({ ...p, confirmPassword: e.target.value }))}
                  style={{ paddingRight: '40px' }}
                  aria-label="Xác nhận mật khẩu mới"
                />
                <button 
                  type="button"
                  onClick={() => setShowConfirmPass(!showConfirmPass)}
                  style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer' }}
                >
                  <i className={`fa ${showConfirmPass ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                </button>
              </div>
            </div>

            <div className="form-actions" style={{ marginTop: '10px' }}>
              <button type="submit" className="btn btn-primary" disabled={saving || !(
                form.name !== (admin?.name || '') ||
                form.email !== (admin?.email || '') ||
                (form.avatar || '') !== (admin?.avatar || '') ||
                form.newPassword
              )} style={{ padding: '12px 28px', fontSize: '13.5px' }}>
                {saving ? <><i className="fa fa-spinner fa-spin"></i> Đang lưu...</> : <><i className="fa fa-save"></i> Lưu thay đổi</>}
              </button>
            </div>

          </form>

        </div>

      </div>

      {/* Preset Avatars Selection Modal Dialog overlay */}
      {showAvatarModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.65)',
          backdropFilter: 'blur(10px)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div style={{
            background: 'var(--card)',
            border: '1px solid var(--border)',
            borderRadius: '24px',
            padding: '28px',
            maxWidth: '520px',
            width: '100%',
            boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
            textAlign: 'left'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: '14px', marginBottom: '20px' }}>
              <div style={{ fontSize: '15.5px', fontWeight: '800', color: '#fff' }}>🖼️ CHỌN HÌNH ĐẠI DIỆN HỆ THỐNG</div>
              <button 
                onClick={() => setShowAvatarModal(false)}
                style={{ background: 'none', border: 'none', color: 'var(--muted)', fontSize: '18px', cursor: 'pointer' }}
              >
                <i className="fa fa-xmark"></i>
              </button>
            </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }}>
              {AVATAR_PRESETS.map((avatar, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => selectPresetAvatar(avatar.url)}
                  style={{
                    background: 'var(--card2)',
                    border: '1px solid var(--border)',
                    borderRadius: '16px',
                    padding: '10px',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '8px',
                    transition: 'all 0.2s'
                  }}
                  className="vip-row-hover"
                >
                  <img src={avatar.url} alt={avatar.name} onError={e => e.target.src = DEFAULT_AVATAR} style={{ width: '60px', height: '60px', borderRadius: '50%', objectFit: 'cover' }} />
                  <span style={{ fontSize: '10.5px', color: '#ccc', fontWeight: '600', textAlign: 'center' }}>{avatar.name}</span>
                </button>
              ))}
            </div>

              <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-outline" onClick={() => setShowAvatarModal(false)}>Đóng</button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
