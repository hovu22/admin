import { useState, useEffect, useRef } from 'react'
import api from '../api'
import { useToast } from '../context/ToastContext'
import { Spinner, formatPrice } from '../utils'

export default function Settings() {
  const [config, setConfig] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [tab, setTab] = useState('store') // 'store', 'logistics', 'themes', 'banners', 'console', 'system'
  const toast = useToast()

  // Real-time banner preview slide index
  const [bannerSlide, setBannerSlide] = useState(0)
  const [newBannerUrl, setNewBannerUrl] = useState('')

  // Developer terminal states
  const [consoleInput, setConsoleInput] = useState('')
  const [consoleLogs, setConsoleLogs] = useState([
    '⚡ KHỞI ĐỘNG HỆ THỐNG CONSOLE QUẢN TRỊ VIÊN JAPANO...',
    '📡 Trạng thái: KẾT NỐI TRẠM LỆNH THÀNH CÔNG.',
    '💡 Gõ "help" để hiển thị tất cả các lệnh được hỗ trợ.'
  ])
  const terminalEndRef = useRef(null)

  // Mock server health states that bounce dynamically
  const [cpuUsage, setCpuUsage] = useState(8)
  const [ramUsage, setRamUsage] = useState(742)
  const [cpuHistory, setCpuHistory] = useState([5, 8, 12, 7, 9, 6, 8, 10, 8, 12, 14, 9])
  const [ramHistory, setRamHistory] = useState([740, 742, 745, 741, 743, 742, 742, 744, 745, 743, 746, 742])

  // Bounce metric stats in real-time
  useEffect(() => {
    if (tab !== 'console') return
    const interval = setInterval(() => {
      setCpuUsage(prev => {
        const next = Math.max(3, Math.min(28, prev + (Math.random() > 0.5 ? 2 : -2)))
        setCpuHistory(h => [...h.slice(1), next])
        return next
      })
      setRamUsage(prev => {
        const next = Math.max(735, Math.min(765, prev + (Math.random() > 0.5 ? 1 : -1)))
        setRamHistory(h => [...h.slice(1), next])
        return next
      })
    }, 1500)
    return () => clearInterval(interval)
  }, [tab])

  // Scroll to bottom of console logs on new entries
  useEffect(() => {
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [consoleLogs])

  const loadSettings = () => {
    setLoading(true)
    api.get('/settings')
      .then(r => {
        setConfig(r.data.data)
      })
      .catch(() => toast('Lỗi tải cấu hình hệ thống', 'error'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadSettings()
  }, [])

  const handleSave = async (e) => {
    if (e) e.preventDefault()
    setSaving(true)
    try {
      await api.put('/settings', config)
      toast('Đã lưu cấu hình hệ thống thành công!', 'success')
    } catch (err) {
      toast(err.response?.data?.message || 'Lỗi lưu cấu hình', 'error')
    } finally {
      setSaving(false)
    }
  }

  const setField = (key, val) => {
    setConfig(prev => ({ ...prev, [key]: val }))
  }

  const handleAddBanner = () => {
    if (!newBannerUrl.trim()) return
    const currentBanners = Array.isArray(config.banners) ? config.banners : []
    const updated = [...currentBanners, newBannerUrl.trim()]
    setField('banners', updated)
    setNewBannerUrl('')
    setBannerSlide(updated.length - 1)
    toast('Đã thêm ảnh banner mới!', 'success')
  }

  const handleRemoveBanner = (idx) => {
    const currentBanners = Array.isArray(config.banners) ? config.banners : []
    const updated = currentBanners.filter((_, i) => i !== idx)
    setField('banners', updated)
    setBannerSlide(0)
    toast('Đã gỡ ảnh banner!', 'info')
  }

  const handleConsoleSubmit = async (e) => {
    e.preventDefault()
    if (!consoleInput.trim()) return
    const input = consoleInput.trim()
    setConsoleLogs(prev => [...prev, `> ${input}`])
    setConsoleInput('')

    const cmd = input.toLowerCase()
    if (cmd === 'clear') {
      setConsoleLogs([])
      return
    }

    if (cmd === 'help') {
      setConsoleLogs(prev => [...prev, 
        '📋 DANH SÁCH LỆNH CONSOLE HỖ TRỢ:',
        '  💡 help       : Hiển thị bảng hướng dẫn này.',
        '  💡 system     : Tra cứu cấu hình máy chủ & thời gian hoạt động (uptime).',
        '  💡 db         : Thống kê chi tiết tổng số bản ghi thực tế của toàn bộ cơ sở dữ liệu.',
        '  💡 neofetch   : Renders logo thương hiệu JAPANO bằng mã vẽ ký tự ASCII cổ điển.',
        '  💡 clear      : Xóa trắng màn hình lịch sử console.'
      ])
      return
    }

    if (cmd === 'neofetch') {
      setConsoleLogs(prev => [...prev, 
        '       _                       _   ',
        '      | | __ _ _ __   __ _ _ __(_)__ ',
        '   _  | |/ _` | \'_ \\ / _` | \'__| / _ \\',
        '  | |_| | (_| | |_) | (_| | |  | | (_) |',
        '   \\___/ \\__,_| .__/ \\__,_|_|  |_|\\___/',
        '              |_|                      ',
        '  ---------------------------------------',
        '  CORE MODULES : Express Engine v4.21 / WAL Mode',
        '  DATABASE     : better-sqlite3 (SQLite v3.45)',
        '  COLOR THEME  : ' + (config.theme_color || '#7C3AED') + ' (Glow Accent Active)',
        '  UPTIME STATUS: Live Node.js Production Kernel'
      ])
      return
    }

    try {
      const response = await api.post('/settings/console', { command: input })
      if (response.data.success) {
        setConsoleLogs(prev => [...prev, ...response.data.output])
      }
    } catch (err) {
      setConsoleLogs(prev => [...prev, `❌ Lỗi: ${err.response?.data?.message || err.message}`])
    }
  }

  if (loading) return <Spinner />

  const TABS = [
    { id: 'store', name: '🏪 Cửa hàng', desc: 'Thông tin chung & liên hệ' },
    { id: 'logistics', name: '🚚 Vận chuyển & VIP', desc: 'Phí ship & tích điểm' },
    { id: 'themes', name: '🎨 Giao diện & Màu sắc', desc: 'Tùy chỉnh tông màu chủ đạo' },
    { id: 'banners', name: '🖼️ Slider Banners', desc: 'Quản lý ảnh trượt trang chủ' },
    { id: 'console', name: '💻 Trạm điều khiển', desc: 'Console lệnh & Sức khỏe' },
    { id: 'system', name: '🛡️ Hệ thống & Dữ liệu', desc: 'Bảo trì & Sao lưu dữ liệu' }
  ]

  const activeBanners = Array.isArray(config.banners) ? config.banners : []

  // Generate SVG paths for line charts dynamically
  const generateSvgPath = (history, minVal, maxVal, width, height) => {
    if (history.length === 0) return ''
    const stepX = width / (history.length - 1)
    const range = maxVal - minVal || 1
    return history.map((val, idx) => {
      const x = idx * stepX
      const y = height - ((val - minVal) / range) * height
      return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`
    }).join(' ')
  }

  const cpuPath = generateSvgPath(cpuHistory, 0, 30, 200, 50)
  const ramPath = generateSvgPath(ramHistory, 730, 770, 200, 50)

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Cấu hình Hệ thống & Cửa hàng</h1>
          <p className="page-sub">Quản lý tham số vận hành toàn bộ cửa hàng, phí giao hàng và ảnh biểu ngữ</p>
        </div>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? <><i className="fa fa-spinner fa-spin"></i> Đang lưu...</> : <><i className="fa fa-save"></i> Lưu cấu hình</>}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: '24px', alignItems: 'start' }}>
        
        {/* Left Sidebar Menu */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {TABS.map(t => (
            <button key={t.id} 
              onClick={() => setTab(t.id)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                padding: '14px 18px',
                borderRadius: '16px',
                background: tab === t.id ? 'linear-gradient(135deg, rgba(124, 58, 237, 0.15), rgba(59, 130, 246, 0.08))' : 'var(--card2)',
                border: `1.5px solid ${tab === t.id ? 'var(--primary)' : 'var(--border)'}`,
                color: tab === t.id ? '#fff' : 'var(--muted)',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)'
              }}
              className="vip-row-hover"
            >
              <span style={{ fontSize: '13.5px', fontWeight: '750', color: tab === t.id ? '#fff' : 'var(--text)' }}>{t.name}</span>
              <span style={{ fontSize: '10.5px', color: 'var(--muted)', marginTop: '4px' }}>{t.desc}</span>
            </button>
          ))}
        </div>

        {/* Right Settings Form Container */}
        <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: '24px', padding: '28px', backdropFilter: 'blur(20px)', minHeight: '400px' }}>
          
          {tab === 'store' && (
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ fontSize: '15px', fontWeight: '750', borderBottom: '1px solid var(--border)', paddingBottom: '12px', display: 'flex', gap: '8px', alignItems: 'center' }}>
                <i className="fa fa-shop" style={{ color: 'var(--primary)' }}></i> THÔNG TIN TRƯNG BÀY CỬA HÀNG (CMS PROFILE)
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Tên hiển thị cửa hàng *</label>
                  <input className="form-input" value={config.store_name} onChange={e => setField('store_name', e.target.value)} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Hotline chăm sóc khách hàng *</label>
                  <input className="form-input" value={config.store_hotline} onChange={e => setField('store_hotline', e.target.value)} required />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Email tiếp nhận liên hệ *</label>
                  <input type="email" className="form-input" value={config.store_email} onChange={e => setField('store_email', e.target.value)} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Địa chỉ trụ sở pháp lý</label>
                  <input className="form-input" value={config.store_address} onChange={e => setField('store_address', e.target.value)} />
                </div>
              </div>
            </form>
          )}

          {tab === 'logistics' && (
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ fontSize: '15px', fontWeight: '750', borderBottom: '1px solid var(--border)', paddingBottom: '12px', display: 'flex', gap: '8px', alignItems: 'center' }}>
                <i className="fa fa-truck-fast" style={{ color: 'var(--primary)' }}></i> CẤU HÌNH VẬN CHUYỂN & CHĂM SÓC KHÁCH HÀNG CRM
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Phí giao hàng mặc định (VNĐ) *</label>
                  <input type="number" className="form-input" value={config.shipping_default} onChange={e => setField('shipping_default', e.target.value)} required min="0" />
                </div>
                <div className="form-group">
                  <label className="form-label">Ngưỡng miễn phí giao hàng (VNĐ) *</label>
                  <input type="number" className="form-input" value={config.shipping_free_threshold} onChange={e => setField('shipping_free_threshold', e.target.value)} required min="0" />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Tỷ lệ tích lũy điểm thưởng VIP (%) *</label>
                  <input type="number" className="form-input" value={config.vip_point_rate} onChange={e => setField('vip_point_rate', e.target.value)} required min="0" max="100" />
                  <span style={{ fontSize: '10.5px', color: 'var(--muted)', marginTop: '4px', display: 'block' }}>Hệ thống tự động cộng dồn số điểm tương đương tỷ lệ này trên mỗi giá trị đơn thành công.</span>
                </div>
                <div className="form-group" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <div style={{ background: 'rgba(108,99,255,0.04)', border: '1px dashed rgba(108,99,255,0.3)', borderRadius: '14px', padding: '14px', textAlign: 'center', width: '100%' }}>
                    <span style={{ fontSize: '11px', color: 'var(--muted)', display: 'block' }}>💡 Ví dụ minh họa:</span>
                    <span style={{ fontSize: '12.5px', fontWeight: '700', color: '#fff', marginTop: '4px', display: 'block' }}>
                      Đơn {formatPrice(500000)} tích lũy điểm: <strong style={{ color: 'var(--primary)' }}>+{formatPrice(500000 * (Number(config.vip_point_rate) / 100))} điểm</strong>
                    </span>
                  </div>
                </div>
              </div>
            </form>
          )}

          {tab === 'themes' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', textAlign: 'left' }}>
              <div style={{ fontSize: '15px', fontWeight: '750', borderBottom: '1px solid var(--border)', paddingBottom: '12px', display: 'flex', gap: '8px', alignItems: 'center' }}>
                <i className="fa fa-palette" style={{ color: 'var(--primary)' }}></i> TÙY CHỈNH CHỦ ĐỀ & MÀU SẮC ĐỒ HỌA
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <label className="form-label" style={{ fontWeight: '700' }}>Chọn tông màu chủ đạo thương hiệu (Brand Primary Color):</label>
                
                {/* Visual Preset Palettes */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '12px' }}>
                  {[
                    { name: 'Tím Hoàng Gia', color: '#7C3AED', desc: 'Đẳng cấp & tinh tế' },
                    { name: 'Xanh Neon', color: '#00F2FE', desc: 'Công nghệ & tương lai' },
                    { name: 'Hồng Anh Đào', color: '#FF758C', desc: 'Ngọt ngào & cuốn hút' },
                    { name: 'Cam Hoàng Hôn', color: '#F59E0B', desc: 'Năng động & nổi bật' },
                    { name: 'Lục Bảo Ngọc', color: '#10B981', desc: 'Tự nhiên & tươi trẻ' }
                  ].map(preset => (
                    <button 
                      key={preset.color}
                      onClick={() => {
                        setField('theme_color', preset.color);
                        // Live update CSS variable immediately for immediate wow factor!
                        document.documentElement.style.setProperty('--primary', preset.color);
                        localStorage.setItem('theme_color', preset.color);
                        toast(`Đã áp dụng chủ đề ${preset.name}!`, 'success');
                      }}
                      style={{
                        background: 'var(--card2)',
                        border: `2px solid ${config.theme_color === preset.color ? preset.color : 'var(--border)'}`,
                        borderRadius: '16px',
                        padding: '14px',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '8px',
                        transition: 'all 0.25s'
                      }}
                      type="button"
                    >
                      <span style={{ width: '28px', height: '28px', borderRadius: '50%', background: preset.color, display: 'inline-block', boxShadow: `0 0 10px ${preset.color}` }}></span>
                      <div style={{ fontSize: '12.5px', fontWeight: '700', color: '#fff' }}>{preset.name}</div>
                      <div style={{ fontSize: '9.5px', color: 'var(--muted)' }}>{preset.desc}</div>
                    </button>
                  ))}
                </div>

                {/* Custom Color Picker input */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginTop: '16px', background: 'var(--card2)', border: '1px solid var(--border)', padding: '14px', borderRadius: '16px' }}>
                  <input 
                    type="color" 
                    value={config.theme_color || '#7C3AED'} 
                    onChange={e => {
                      setField('theme_color', e.target.value);
                      document.documentElement.style.setProperty('--primary', e.target.value);
                      localStorage.setItem('theme_color', e.target.value);
                    }}
                    style={{ width: '48px', height: '40px', border: 'none', borderRadius: '8px', cursor: 'pointer', background: 'none' }}
                  />
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: '750', color: '#fff' }}>Tự chỉnh màu sắc theo bảng mã Hex</div>
                    <div style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '2px' }}>Mã màu đang chọn: <strong style={{ color: config.theme_color || '#7C3AED', fontFamily: 'monospace' }}>{config.theme_color || '#7C3AED'}</strong></div>
                  </div>
                </div>

              </div>
            </div>
          )}

          {tab === 'banners' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ fontSize: '15px', fontWeight: '750', borderBottom: '1px solid var(--border)', paddingBottom: '12px', display: 'flex', gap: '8px', alignItems: 'center' }}>
                <i className="fa fa-images" style={{ color: 'var(--primary)' }}></i> QUẢN LÝ BIỂU NGỮ SLIDER HÌNH ẢNH TRANG CHỦ
              </div>

              {/* Real-time slider simulator */}
              {activeBanners.length > 0 ? (
                <div style={{ 
                  position: 'relative', 
                  width: '100%', 
                  height: '180px', 
                  borderRadius: '16px', 
                  overflow: 'hidden', 
                  border: '1.5px solid var(--border)' 
                }}>
                  <img src={activeBanners[bannerSlide]} alt="Banner Preview" style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'all 0.5s' }} />
                  
                  {/* Sliding controls overlay */}
                  <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, background: 'linear-gradient(0deg, rgba(0,0,0,0.6) 0%, transparent 60%)', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: '12px 20px', textAlign: 'left' }}>
                    <div style={{ fontSize: '10.5px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '1px', color: 'var(--primary)' }}>BẢN XEM TRƯỚC GIAO DIỆN DI ĐỘNG & WEB</div>
                    <div style={{ fontSize: '12px', color: '#fff', fontWeight: '600', marginTop: '2px' }}>Banner Slide #{bannerSlide + 1} / {activeBanners.length}</div>
                  </div>

                  {/* Left / Right arrows */}
                  <button 
                    onClick={() => setBannerSlide(p => (p === 0 ? activeBanners.length - 1 : p - 1))}
                    style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', background: 'rgba(0,0,0,0.5)', border: 'none', color: '#fff', width: '30px', height: '30px', borderRadius: '50%', cursor: 'pointer' }}>
                    <i className="fa fa-chevron-left"></i>
                  </button>
                  <button 
                    onClick={() => setBannerSlide(p => (p === activeBanners.length - 1 ? 0 : p + 1))}
                    style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'rgba(0,0,0,0.5)', border: 'none', color: '#fff', width: '30px', height: '30px', borderRadius: '50%', cursor: 'pointer' }}>
                    <i className="fa fa-chevron-right"></i>
                  </button>
                </div>
              ) : (
                <div style={{ padding: '40px 20px', background: 'var(--card2)', borderRadius: '16px', border: '1px dashed var(--border)', textAlign: 'center', color: 'var(--muted)' }}>
                  Chưa có ảnh banner nào được thiết lập. Hãy thêm mới đường dẫn ở dưới.
                </div>
              )}

              {/* Input for new banner */}
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <input 
                  className="form-input" 
                  placeholder="Dán đường dẫn hình ảnh của bạn vào đây (e.g. https://...)" 
                  value={newBannerUrl}
                  onChange={e => setNewBannerUrl(e.target.value)}
                />
                <button className="btn btn-primary" onClick={handleAddBanner} style={{ flexShrink: 0 }}>
                  <i className="fa fa-plus"></i> Thêm banner
                </button>
              </div>

              {/* List of active banners */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px' }}>
                <div style={{ fontSize: '11px', color: 'var(--muted)', fontWeight: '700', textTransform: 'uppercase' }}>Danh sách các banner đang hoạt động:</div>
                {activeBanners.map((url, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'var(--card2)', border: '1px solid var(--border)', padding: '8px 14px', borderRadius: '12px' }}>
                    <img src={url} alt="" style={{ width: '40px', height: '24px', borderRadius: '4px', objectFit: 'cover' }} />
                    <span style={{ fontSize: '11.5px', color: '#ccc', fontFamily: 'monospace', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', flex: 1, textAlign: 'left' }}>{url}</span>
                    <button className="btn btn-sm btn-outline btn-icon" onClick={() => setBannerSlide(idx)} title="Xem thử"><i className="fa fa-eye"></i></button>
                    <button className="btn btn-sm btn-danger btn-icon" onClick={() => handleRemoveBanner(idx)} title="Xóa"><i className="fa fa-trash-can"></i></button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'console' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', textAlign: 'left' }}>
              <div style={{ fontSize: '15px', fontWeight: '750', borderBottom: '1px solid var(--border)', paddingBottom: '12px', display: 'flex', gap: '8px', alignItems: 'center' }}>
                <i className="fa fa-terminal" style={{ color: 'var(--primary)' }}></i> TRẠM ĐIỀU KHIỂN & ĐỒ THỊ SỨC KHỎE HỆ THỐNG
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '20px', alignItems: 'start' }}>
                
                {/* Left side retro developer console */}
                <div style={{ 
                  background: '#0a0a14', 
                  border: '1.5px solid var(--border)', 
                  borderRadius: '20px', 
                  padding: '16px', 
                  boxShadow: 'inset 0 0 10px rgba(0,242,254,0.05)',
                  fontFamily: 'monospace',
                  fontSize: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  height: '320px'
                }}>
                  {/* Title bar */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #1a1a2e', paddingBottom: '6px', color: 'var(--muted)' }}>
                    <span>💻 JAPANO SH-SHELL KERNEL</span>
                    <span style={{ color: '#10B981' }}>● ONLINE</span>
                  </div>

                  {/* Terminal log logs container */}
                  <div style={{ 
                    flex: 1, 
                    overflowY: 'auto', 
                    display: 'flex', 
                    flexDirection: 'column', 
                    gap: '6px', 
                    textAlign: 'left',
                    color: '#00F2FE'
                  }}>
                    {consoleLogs.map((log, idx) => (
                      <div key={idx} style={{ 
                        whiteSpace: 'pre-wrap', 
                        color: log.startsWith('>') ? '#fff' : log.startsWith('❌') ? '#EF4444' : log.startsWith('💡') ? '#F59E0B' : '#00F2FE' 
                      }}>
                        {log}
                      </div>
                    ))}
                    <div ref={terminalEndRef} />
                  </div>

                  {/* Input form */}
                  <form onSubmit={handleConsoleSubmit} style={{ display: 'flex', gap: '8px' }}>
                    <span style={{ color: '#00F2FE', fontSize: '13px', fontWeight: '800' }}>$</span>
                    <input 
                      className="form-input" 
                      placeholder="Gõ lệnh (e.g. neofetch, system, db, help) và gõ Enter..."
                      value={consoleInput}
                      onChange={e => setConsoleInput(e.target.value)}
                      style={{ 
                        background: 'transparent', 
                        border: 'none', 
                        borderBottom: '1px solid var(--border)', 
                        color: '#fff', 
                        fontFamily: 'monospace',
                        padding: '4px 0',
                        fontSize: '12.5px',
                        outline: 'none',
                        borderRadius: '0'
                      }}
                    />
                  </form>
                </div>

                {/* Right side live monitoring gauges */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  
                  {/* CPU Live widget */}
                  <div style={{ background: 'var(--card2)', border: '1px solid var(--border)', borderRadius: '18px', padding: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--muted)', fontWeight: '750' }}>
                      <span>🖥️ HIỆU SUẤT VI XỬ LÝ (CPU)</span>
                      <span style={{ color: cpuUsage > 20 ? 'var(--danger)' : 'var(--primary)' }}>{cpuUsage}%</span>
                    </div>
                    
                    {/* Live SVG Wave line graph */}
                    <div style={{ height: '50px', marginTop: '10px', position: 'relative' }}>
                      <svg width="100%" height="100%" viewBox="0 0 200 50" preserveAspectRatio="none">
                        <defs>
                          <linearGradient id="cpuGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.4" />
                            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
                          </linearGradient>
                        </defs>
                        {/* Area */}
                        {cpuPath && (
                          <path 
                            d={`${cpuPath} L 200 50 L 0 50 Z`} 
                            fill="url(#cpuGrad)" 
                            transition="all 0.3s"
                          />
                        )}
                        {/* Line */}
                        <path 
                          d={cpuPath} 
                          fill="none" 
                          stroke="var(--primary)" 
                          strokeWidth="2.5" 
                          strokeLinecap="round"
                          transition="all 0.3s"
                        />
                      </svg>
                    </div>
                  </div>

                  {/* RAM Live widget */}
                  <div style={{ background: 'var(--card2)', border: '1px solid var(--border)', borderRadius: '18px', padding: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--muted)', fontWeight: '750' }}>
                      <span>💾 BỘ NHỚ RAM ĐANG BIND</span>
                      <span style={{ color: 'var(--primary)' }}>{ramUsage} MB</span>
                    </div>

                    {/* Live SVG Wave line graph */}
                    <div style={{ height: '50px', marginTop: '10px', position: 'relative' }}>
                      <svg width="100%" height="100%" viewBox="0 0 200 50" preserveAspectRatio="none">
                        <defs>
                          <linearGradient id="ramGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#00F2FE" stopOpacity="0.4" />
                            <stop offset="100%" stopColor="#00F2FE" stopOpacity="0" />
                          </linearGradient>
                        </defs>
                        {/* Area */}
                        {ramPath && (
                          <path 
                            d={`${ramPath} L 200 50 L 0 50 Z`} 
                            fill="url(#ramGrad)" 
                            transition="all 0.3s"
                          />
                        )}
                        {/* Line */}
                        <path 
                          d={ramPath} 
                          fill="none" 
                          stroke="#00F2FE" 
                          strokeWidth="2.5" 
                          strokeLinecap="round"
                          transition="all 0.3s"
                        />
                      </svg>
                    </div>
                  </div>

                </div>

              </div>
            </div>
          )}

          {tab === 'banners' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ fontSize: '15px', fontWeight: '750', borderBottom: '1px solid var(--border)', paddingBottom: '12px', display: 'flex', gap: '8px', alignItems: 'center' }}>
                <i className="fa fa-images" style={{ color: 'var(--primary)' }}></i> QUẢN LÝ BIỂU NGỮ SLIDER HÌNH ẢNH TRANG CHỦ
              </div>

              {/* Real-time slider simulator */}
              {activeBanners.length > 0 ? (
                <div style={{ 
                  position: 'relative', 
                  width: '100%', 
                  height: '180px', 
                  borderRadius: '16px', 
                  overflow: 'hidden', 
                  border: '1.5px solid var(--border)' 
                }}>
                  <img src={activeBanners[bannerSlide]} alt="Banner Preview" style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'all 0.5s' }} />
                  
                  {/* Sliding controls overlay */}
                  <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, background: 'linear-gradient(0deg, rgba(0,0,0,0.6) 0%, transparent 60%)', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: '12px 20px', textAlign: 'left' }}>
                    <div style={{ fontSize: '10.5px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '1px', color: 'var(--primary)' }}>BẢN XEM TRƯỚC GIAO DIỆN DI ĐỘNG & WEB</div>
                    <div style={{ fontSize: '12px', color: '#fff', fontWeight: '600', marginTop: '2px' }}>Banner Slide #{bannerSlide + 1} / {activeBanners.length}</div>
                  </div>

                  {/* Left / Right arrows */}
                  <button 
                    onClick={() => setBannerSlide(p => (p === 0 ? activeBanners.length - 1 : p - 1))}
                    style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', background: 'rgba(0,0,0,0.5)', border: 'none', color: '#fff', width: '30px', height: '30px', borderRadius: '50%', cursor: 'pointer' }}>
                    <i className="fa fa-chevron-left"></i>
                  </button>
                  <button 
                    onClick={() => setBannerSlide(p => (p === activeBanners.length - 1 ? 0 : p + 1))}
                    style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'rgba(0,0,0,0.5)', border: 'none', color: '#fff', width: '30px', height: '30px', borderRadius: '50%', cursor: 'pointer' }}>
                    <i className="fa fa-chevron-right"></i>
                  </button>
                </div>
              ) : (
                <div style={{ padding: '40px 20px', background: 'var(--card2)', borderRadius: '16px', border: '1px dashed var(--border)', textAlign: 'center', color: 'var(--muted)' }}>
                  Chưa có ảnh banner nào được thiết lập. Hãy thêm mới đường dẫn ở dưới.
                </div>
              )}

              {/* Input for new banner */}
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <input 
                  className="form-input" 
                  placeholder="Dán đường dẫn hình ảnh của bạn vào đây (e.g. https://...)" 
                  value={newBannerUrl}
                  onChange={e => setNewBannerUrl(e.target.value)}
                />
                <button className="btn btn-primary" onClick={handleAddBanner} style={{ flexShrink: 0 }}>
                  <i className="fa fa-plus"></i> Thêm banner
                </button>
              </div>

              {/* List of active banners */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px' }}>
                <div style={{ fontSize: '11px', color: 'var(--muted)', fontWeight: '700', textTransform: 'uppercase' }}>Danh sách các banner đang hoạt động:</div>
                {activeBanners.map((url, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'var(--card2)', border: '1px solid var(--border)', padding: '8px 14px', borderRadius: '12px' }}>
                    <img src={url} alt="" style={{ width: '40px', height: '24px', borderRadius: '4px', objectFit: 'cover' }} />
                    <span style={{ fontSize: '11.5px', color: '#ccc', fontFamily: 'monospace', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', flex: 1, textAlign: 'left' }}>{url}</span>
                    <button className="btn btn-sm btn-outline btn-icon" onClick={() => setBannerSlide(idx)} title="Xem thử"><i className="fa fa-eye"></i></button>
                    <button className="btn btn-sm btn-danger btn-icon" onClick={() => handleRemoveBanner(idx)} title="Xóa"><i className="fa fa-trash-can"></i></button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'system' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', textAlign: 'left' }}>
              <div style={{ fontSize: '15px', fontWeight: '750', borderBottom: '1px solid var(--border)', paddingBottom: '12px', display: 'flex', gap: '8px', alignItems: 'center' }}>
                <i className="fa fa-shield-halved" style={{ color: 'var(--primary)' }}></i> BẢO MẬT & TRẠNG THÁI MÁY CHỦ BẢO TRÌ
              </div>

              {/* Maintenance mode glowing warning card */}
              <div style={{ 
                background: config.maintenance_mode === 'true' ? 'rgba(239,68,68,0.06)' : 'rgba(255,255,255,0.015)',
                border: `1.5px dashed ${config.maintenance_mode === 'true' ? 'var(--danger)' : 'var(--border)'}`,
                borderRadius: '16px',
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ 
                      width: '34px', 
                      height: '34px', 
                      borderRadius: '8px', 
                      background: config.maintenance_mode === 'true' ? 'rgba(239,68,68,0.15)' : 'rgba(255,255,255,0.04)', 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center',
                      color: config.maintenance_mode === 'true' ? 'var(--danger)' : 'var(--muted)',
                      fontSize: '16px'
                    }}>
                      <i className="fa fa-screwdriver-wrench" style={{ animation: config.maintenance_mode === 'true' ? 'pulse 1.5s infinite' : 'none' }}></i>
                    </span>
                    <div>
                      <div style={{ fontSize: '13.5px', fontWeight: '750', color: '#fff' }}>CHẾ ĐỘ BẢO TRÌ NÂNG CẤP TOÀN HỆ THỐNG</div>
                      <div style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '2px' }}>Dành riêng cho các trường hợp cập nhật cấu trúc database lớn.</div>
                    </div>
                  </div>

                  {/* Switch container toggle */}
                  <label style={{ 
                    position: 'relative', 
                    display: 'inline-block', 
                    width: '50px', 
                    height: '26px', 
                    cursor: 'pointer' 
                  }}>
                    <input 
                      type="checkbox" 
                      checked={config.maintenance_mode === 'true'} 
                      onChange={e => setField('maintenance_mode', e.target.checked ? 'true' : 'false')}
                      style={{ opacity: 0, width: 0, height: 0 }} 
                    />
                    <span style={{
                      position: 'absolute',
                      top: 0, left: 0, right: 0, bottom: 0,
                      background: config.maintenance_mode === 'true' ? 'var(--danger)' : '#444',
                      borderRadius: '34px',
                      transition: '0.3s',
                      boxShadow: config.maintenance_mode === 'true' ? '0 0 12px var(--danger)' : 'none'
                    }}>
                      <span style={{
                        position: 'absolute',
                        left: '4px', bottom: '4px',
                        width: '18px', height: '18px',
                        background: '#fff',
                        borderRadius: '50%',
                        transition: '0.3s',
                        transform: config.maintenance_mode === 'true' ? 'translateX(24px)' : 'none'
                      }}></span>
                    </span>
                  </label>
                </div>

                {config.maintenance_mode === 'true' && (
                  <div style={{ fontSize: '12px', color: 'var(--danger)', fontWeight: '700', marginTop: '6px' }}>
                    🚨 CHÚ Ý: Toàn bộ cổng giao dịch phía Khách hàng sẽ bị khóa hoàn toàn. Khách hàng truy cập sẽ nhận được bảng thông báo bảo trì, ngoại trừ quản trị viên cấp cao đăng nhập WebAdmin.
                  </div>
                )}
              </div>

              {/* SQLite database backup downloader */}
              <div style={{ 
                background: 'rgba(255,255,255,0.015)',
                border: '1px solid var(--border)',
                borderRadius: '16px',
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px' }}>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <span style={{ 
                      width: '34px', 
                      height: '34px', 
                      borderRadius: '8px', 
                      background: 'rgba(124,58,237,0.12)', 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center',
                      color: 'var(--primary)',
                      fontSize: '16px'
                    }}>
                      <i className="fa fa-database"></i>
                    </span>
                    <div>
                      <div style={{ fontSize: '13.5px', fontWeight: '750', color: '#fff' }}>SAO LƯU CƠ SỞ DỮ LIỆU SQLITE</div>
                      <div style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '2px' }}>Tải bản lưu trữ toàn bộ sản phẩm, danh mục và hóa đơn về máy tính.</div>
                    </div>
                  </div>
                  <a 
                    href="/api/settings/backup" 
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-outline"
                    style={{ textDecoration: 'none' }}
                  >
                    <i className="fa fa-download"></i> Tải bản sao lưu .db
                  </a>
                </div>
              </div>

              {/* Server metrics layout */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginTop: '10px' }}>
                <div style={{ background: 'var(--card2)', border: '1px solid var(--border)', padding: '14px', borderRadius: '14px' }}>
                  <div style={{ fontSize: '10.5px', color: 'var(--muted)', fontWeight: '700' }}>CÔNG NGHỆ CHẠY MÁY CHỦ</div>
                  <div style={{ fontSize: '13.5px', fontWeight: '750', color: '#fff', marginTop: '4px' }}>Node.js & Express.js</div>
                </div>
                <div style={{ background: 'var(--card2)', border: '1px solid var(--border)', padding: '14px', borderRadius: '14px' }}>
                  <div style={{ fontSize: '10.5px', color: 'var(--muted)', fontWeight: '700' }}>CƠ SỞ DỮ LIỆU ĐANG BIND</div>
                  <div style={{ fontSize: '13.5px', fontWeight: '750', color: '#fff', marginTop: '4px' }}>better-sqlite3 (WAL Mode)</div>
                </div>
              </div>
            </div>
          )}

        </div>

      </div>

    </div>
  )
}
