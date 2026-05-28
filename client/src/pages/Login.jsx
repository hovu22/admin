import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import api from '../api'

export default function Login() {
  const [form, setForm] = useState({ email: localStorage.getItem('wa_email') || '', password: '' })
  const [remember, setRemember] = useState(!!localStorage.getItem('wa_email'))
  const [loading, setLoading] = useState(false)
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')
  const { login } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('') 
    setLoading(true)
    try {
      const { data } = await api.post('/auth/login', form)
      if (data.success) {
        login(data.token, data.admin)
        if (remember) localStorage.setItem('wa_email', form.email)
        else localStorage.removeItem('wa_email')
        toast('Đăng nhập thành công!', 'success')
        navigate('/admin')
      }
    } catch (err) {
      const errMsg = err.response?.data?.message || 'Email hoặc mật khẩu không khớp!'
      setError(errMsg)
      toast(errMsg, 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <div className="bg-blobs">
        <div className="blob blob-1"></div>
        <div className="blob blob-2"></div>
        <div className="blob blob-3"></div>
      </div>
      <div className="bg-grid"></div>
      <div className="login-wrap">
        <div className="login-brand">
          <div className="brand-icon">⚡</div>
          <div className="brand-title">WebAdmin</div>
          <div className="brand-sub">Hệ thống quản trị thương mại điện tử</div>
          <div className="brand-stats">
            <div className="bstat"><div className="bstat-val">8</div><div className="bstat-lbl">Mô-đun</div></div>
            <div className="bstat"><div className="bstat-val">∞</div><div className="bstat-lbl">Dữ liệu</div></div>
            <div className="bstat"><div className="bstat-val">24/7</div><div className="bstat-lbl">Hoạt động</div></div>
          </div>
        </div>
        <div className="divider-vert"></div>
        <div className="login-card">
          <h2>Chào mừng trở lại 👋</h2>
          <p>Đăng nhập để quản lý hệ thống</p>
          
          {error && (
            <div className="login-error-alert">
              <i className="fa fa-triangle-exclamation"></i>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">ĐỊA CHỈ EMAIL</label>
              <div className="input-wrap">
                <input type="email" className="form-input" placeholder="admin@webadmin.com"
                  value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} required/>
                <i className="fa fa-envelope input-icon"></i>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">MẬT KHẨU</label>
              <div className="input-wrap">
                <input type={showPw ? 'text' : 'password'} className="form-input" placeholder="••••••••"
                  value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} required/>
                <i className="fa fa-lock input-icon"></i>
                <button type="button" className="toggle-pw" onClick={() => setShowPw(p => !p)}>
                  <i className={`fa ${showPw ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                </button>
              </div>
            </div>
            <div className="remember-row">
              <label><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)}/> Ghi nhớ đăng nhập</label>
            </div>
            <button type="submit" className="btn-login" disabled={loading}>
              {loading ? <><i className="fa fa-spinner fa-spin"></i> Đang đăng nhập...</> : <><i className="fa fa-right-to-bracket"></i> Đăng nhập</>}
            </button>
          </form>
          <div className="hint-box"><strong>Demo:</strong> admin@webadmin.com / Admin@123</div>
        </div>
      </div>
    </div>
  )
}
