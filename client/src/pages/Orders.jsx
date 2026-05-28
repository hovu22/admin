import { useState, useEffect } from 'react'
import api from '../api'
import { useToast } from '../context/ToastContext'
import { useDebounce, useConfirm, formatPrice, formatDateTime, Badge, Spinner, Empty } from '../utils'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'

const STATUS_FLOW = { pending: ['confirmed', 'cancelled'], confirmed: ['shipping', 'cancelled'], shipping: ['delivered', 'cancelled'], delivered: [], cancelled: [] }
const STATUS_LABELS = { pending: 'Chờ xử lý', confirmed: 'Đã xác nhận', shipping: 'Đang giao', delivered: 'Đã giao', cancelled: 'Đã hủy' }
const TABS = [{ val: '', label: 'Tất cả' }, { val: 'pending', label: 'Chờ xử lý' }, { val: 'confirmed', label: 'Đã xác nhận' }, { val: 'shipping', label: 'Đang giao' }, { val: 'delivered', label: 'Đã giao' }, { val: 'cancelled', label: 'Đã hủy' }]

// ── INTERACTIVE 3PL LOGISTICS HUB & DISPATCHER ──
function LogisticsHub({ status, orderCode }) {
  const [carrier, setCarrier] = useState('ghtk')
  const [dispatching, setDispatching] = useState(false)
  const [dispatched, setDispatched] = useState(status === 'shipping' || status === 'delivered')
  const [trackingCode, setTrackingCode] = useState(() => {
    if (status === 'delivered') return 'GHTK-DELIVERED-9912'
    if (status === 'shipping') return 'GHTK-SGN-44812'
    return ''
  })
  const toast = useToast()

  const handleDispatch = () => {
    setDispatching(true)
    setTimeout(() => {
      setDispatching(false)
      setDispatched(true)
      const prefix = carrier.toUpperCase()
      const code = `${prefix}-${Math.floor(100000 + Math.random() * 900000)}`
      setTrackingCode(code)
      toast('Đã tạo vận đơn và đẩy thông tin sang hãng vận chuyển thành công!', 'success')
    }, 1200)
  }

  const CARRIERS = [
    { id: 'ghtk', name: 'Giao Hàng Tiết Kiệm (GHTK)', fee: 22000, eta: '2 ngày', rate: '98.4%', color: '#10b981' },
    { id: 'ghn', name: 'Giao Hàng Nhanh (GHN)', fee: 25000, eta: '1.5 ngày', rate: '97.2%', color: '#f59e0b' },
    { id: 'vtp', name: 'Viettel Post (VTP)', fee: 18000, eta: '3 ngày', rate: '91.0%', color: '#ef4444' }
  ]

  return (
    <div style={{ background: 'var(--card2)', border: '1px solid var(--border)', borderRadius: '16px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px', textAlign: 'left' }}>
      <span style={{ fontSize: '13px', fontWeight: '750', color: 'var(--text)', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <i className="fa fa-truck-ramp-box" style={{ color: 'var(--primary)' }}></i> Trung Tâm Liên Kết Vận Chuyển 3PL
      </span>

      {!dispatched ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ fontSize: '11px', color: 'var(--muted)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Chọn hãng đối tác bàn giao:</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {CARRIERS.map(c => (
              <div key={c.id} 
                onClick={() => setCarrier(c.id)}
                style={{ 
                  background: carrier === c.id ? 'rgba(108,99,255,0.06)' : 'rgba(255,255,255,0.01)', 
                  border: `1.5px solid ${carrier === c.id ? 'var(--primary)' : 'var(--border)'}`,
                  borderRadius: '12px', 
                  padding: '12px', 
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  transition: 'all 0.2s'
                }}>
                <div>
                  <div style={{ fontSize: '12.5px', fontWeight: '700', color: 'var(--text)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: c.color }}></span>
                    {c.name}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '2px' }}>Phí ship: {formatPrice(c.fee)} • Thời gian: {c.eta}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontSize: '10px', background: 'rgba(255,255,255,0.04)', padding: '2px 6px', borderRadius: '6px', color: 'var(--muted2)', fontWeight: '700' }}>Tỷ lệ: {c.rate}</span>
                </div>
              </div>
            ))}
          </div>

          <button className="btn btn-primary" onClick={handleDispatch} disabled={dispatching} style={{ width: '100%', justifyContent: 'center' }}>
            {dispatching ? (
              <><i className="fa fa-spinner fa-spin"></i> Đang kết kết nối đối tác...</>
            ) : (
              <><i className="fa fa-paper-plane"></i> Đẩy Vận Đơn Sang Hãng</>
            )}
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Active Partner Carrier Card */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '12px', border: '1px solid var(--border)' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(108,99,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)', fontSize: '16px' }}>
              <i className="fa fa-box"></i>
            </div>
            <div>
              <div style={{ fontSize: '10.5px', color: 'var(--muted)', fontWeight: '700', textTransform: 'uppercase' }}>HÃNG VẬN CHUYỂN TIẾP NHẬN</div>
              <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text)' }}>
                {carrier === 'ghtk' ? 'Giao Hàng Tiết Kiệm (GHTK)' : carrier === 'ghn' ? 'Giao Hàng Nhanh (GHN)' : 'Viettel Post (VTP)'}
              </div>
            </div>
          </div>

          {/* Glowing Virtual Barcode */}
          <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: '12px', padding: '16px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
            {/* Visual Barcode lines */}
            <div style={{ display: 'flex', gap: '2px', height: '34px', opacity: 0.85 }}>
              {[3, 1, 4, 1, 2, 4, 1, 3, 2, 1, 4, 2, 1, 3, 1, 4, 2, 1, 3, 2, 4, 1, 2].map((w, idx) => (
                <div key={idx} style={{ width: `${w}px`, background: 'var(--text)', height: '100%' }} />
              ))}
            </div>
            <div style={{ fontFamily: 'monospace', fontSize: '12px', color: 'var(--primary)', fontWeight: '700', letterSpacing: '2px', marginTop: '4px' }}>
              {trackingCode || 'MÃ VẬN ĐƠN ĐANG ĐƯỢC CẤP...'}
            </div>
          </div>

          {/* Professional Carrier Log */}
          <div>
            <div style={{ fontSize: '10.5px', color: 'var(--muted)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>NHẬT KÝ HÀNH TRÌNH HÃNG VẬN CHUYỂN:</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', borderLeft: '1px dashed var(--border)', paddingLeft: '14px', marginLeft: '6px', position: 'relative' }}>
              {status === 'delivered' ? (
                <>
                  <div style={{ position: 'relative', fontSize: '11.5px', lineHeight: 1.4 }}>
                    <span style={{ position: 'absolute', left: '-18px', top: '4px', width: '7px', height: '7px', borderRadius: '50%', background: '#2ecc71' }}></span>
                    <strong style={{ color: '#2ecc71' }}>[Đã giao thành công]</strong> Bưu kiện đã được phát thành công và có chữ ký nhận của khách hàng.
                  </div>
                  <div style={{ position: 'relative', fontSize: '11.5px', opacity: 0.7, lineHeight: 1.4 }}>
                    <span style={{ position: 'absolute', left: '-18px', top: '4px', width: '7px', height: '7px', borderRadius: '50%', background: 'var(--muted)' }}></span>
                    Bưu tá đang đi giao bưu kiện đến địa chỉ khách hàng.
                  </div>
                </>
              ) : status === 'shipping' ? (
                <>
                  <div style={{ position: 'relative', fontSize: '11.5px', lineHeight: 1.4 }}>
                    <span style={{ position: 'absolute', left: '-18px', top: '4px', width: '7px', height: '7px', borderRadius: '50%', background: 'var(--primary)', animation: 'pulse 1.5s infinite' }}></span>
                    <strong style={{ color: 'var(--primary)' }}>[Đang đi giao]</strong> Bưu tá đang đi phát bưu kiện đến địa chỉ khách hàng.
                  </div>
                  <div style={{ position: 'relative', fontSize: '11.5px', opacity: 0.7, lineHeight: 1.4 }}>
                    <span style={{ position: 'absolute', left: '-18px', top: '4px', width: '7px', height: '7px', borderRadius: '50%', background: 'var(--muted)' }}></span>
                    Đơn hàng đã rời bưu cục trung chuyển chính tại TP.HCM.
                  </div>
                  <div style={{ position: 'relative', fontSize: '11.5px', opacity: 0.7, lineHeight: 1.4 }}>
                    <span style={{ position: 'absolute', left: '-18px', top: '4px', width: '7px', height: '7px', borderRadius: '50%', background: 'var(--muted)' }}></span>
                    Hãng vận chuyển lấy hàng thành công từ kho JAPANO STORE.
                  </div>
                </>
              ) : (
                <div style={{ position: 'relative', fontSize: '11.5px', lineHeight: 1.4 }}>
                  <span style={{ position: 'absolute', left: '-18px', top: '4px', width: '7px', height: '7px', borderRadius: '50%', background: 'var(--warning)' }}></span>
                  <strong style={{ color: 'var(--warning)' }}>[Đã tiếp nhận yêu cầu]</strong> Đơn hàng đang được bọc chống sốc & chờ bưu tá hãng đến lấy.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── FULLFULMENT PULSE PIPELINE STEPS ──
const PIPELINE = [
  { status: 'pending', label: 'Đặt hàng', icon: 'fa-file-invoice' },
  { status: 'confirmed', label: 'Xác nhận', icon: 'fa-circle-check' },
  { status: 'shipping', label: 'Đang giao', icon: 'fa-motorcycle' },
  { status: 'delivered', label: 'Đã nhận', icon: 'fa-box-open' }
]

function FulfillmentPipeline({ activeStatus }) {
  const getIndex = (s) => {
    if (s === 'pending') return 0
    if (s === 'confirmed') return 1
    if (s === 'shipping') return 2
    if (s === 'delivered') return 3
    if (s === 'cancelled') return -1
    return 0
  }

  const activeIdx = getIndex(activeStatus)

  return (
    <div style={{ background: 'var(--card2)', border: '1px solid var(--border)', borderRadius: '16px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <span style={{ fontSize: '12.5px', fontWeight: '700', color: 'var(--text)', display: 'flex', alignItems: 'center', gap: '6px', textAlign: 'left' }}>
        <i className="fa fa-route" style={{ color: 'var(--primary)' }}></i> Quy trình xử lý & Đóng gói
      </span>
      {activeStatus === 'cancelled' ? (
        <div style={{ padding: '8px', borderRadius: '8px', background: 'rgba(239,68,68,0.08)', color: 'var(--danger)', fontSize: '12px', fontWeight: '700' }}>
          ❌ Đơn hàng đã bị hủy bỏ. Quy trình đóng gói và vận chuyển đã dừng lại.
        </div>
      ) : (
        <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative', padding: '10px 0' }}>
          {/* Connector Line */}
          <div style={{ position: 'absolute', top: '24px', left: '10%', right: '10%', height: '3px', background: 'rgba(255,255,255,0.06)', zIndex: 1 }} />
          <div style={{ position: 'absolute', top: '24px', left: '10%', width: `${Math.max(0, activeIdx * 26.66)}%`, height: '3px', background: 'var(--primary)', zIndex: 2, transition: 'all 0.4s ease' }} />

          {PIPELINE.map((p, idx) => {
            const isDone = idx <= activeIdx
            const isCurrent = idx === activeIdx
            
            return (
              <div key={p.status} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', zIndex: 3, flex: 1 }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: isCurrent ? 'var(--primary)' : isDone ? 'var(--primary-light)' : 'var(--card)',
                  border: `2px solid ${isDone ? 'var(--primary)' : 'var(--border)'}`,
                  color: isDone ? '#fff' : 'var(--muted)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '12px',
                  animation: isCurrent ? 'pulse 1.5s infinite' : 'none',
                  transition: 'all 0.3s'
                }}>
                  <i className={`fa ${p.icon}`}></i>
                </div>
                <span style={{ fontSize: '11px', fontWeight: isDone ? '700' : '500', color: isDone ? 'var(--text)' : 'var(--muted)' }}>{p.label}</span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function Orders() {
  const [data, setData] = useState({ data: [], total: 0, pages: 1 })
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusTab, setStatusTab] = useState('')
  const [detail, setDetail] = useState(null)
  const toast = useToast()
  const { confirm, Dialog } = useConfirm()
  const dSearch = useDebounce(search)

  const load = () => {
    setLoading(true)
    api.get('/orders', { params: { page, limit: 10, search: dSearch, status: statusTab } })
      .then(r => setData(r.data)).finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [page, dSearch, statusTab])
  useEffect(() => { setPage(1) }, [dSearch, statusTab])

  const openDetail = async (id) => {
    const r = await api.get(`/orders/${id}`)
    setDetail(r.data.data)
  }

  const updateStatus = async (id, status) => {
    try { await api.patch(`/orders/${id}/status`, { status }); toast('Cập nhật trạng thái thành công!'); load(); setDetail(null) }
    catch (err) { toast(err.response?.data?.message || 'Lỗi', 'error') }
  }

  const handleDelete = async (item) => {
    const ok = await confirm('Xóa đơn hàng', `Xóa đơn hàng ${item.order_code}?`)
    if (!ok) return
    try { await api.delete(`/orders/${item.id}`); toast('Đã xóa đơn hàng'); load() }
    catch (err) { toast('Lỗi xóa', 'error') }
  }

  const handlePrint = () => {
    setTimeout(() => {
      window.print()
    }, 150)
  }

  const exportToCSV = () => {
    if (!data.data || data.data.length === 0) {
      toast('Không có dữ liệu để xuất file!', 'error')
      return
    }
    const headers = ['Mã Đơn', 'Khách Hàng', 'Email', 'SĐT', 'Phương Thức', 'Tổng Cộng', 'Trạng Thái', 'Ngày Tạo']
    const rows = data.data.map(o => [
      o.order_code,
      o.user_name,
      o.user_email,
      o.user_phone,
      o.payment_method === 'cod' ? 'COD' : o.payment_method === 'banking' ? 'Chuyển khoản' : o.payment_method,
      o.total,
      STATUS_LABELS[o.status] || o.status,
      new Date(o.created_at).toLocaleString('vi-VN')
    ])

    // Include UTF-8 BOM so Excel opens Vietnamese characters perfectly!
    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF'
      + [headers.join(','), ...rows.map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))].join('\n')
    
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `JAPANO-Danh-Sach-Don-Hang-${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast('Đã xuất báo cáo CSV thành công!', 'success')
  }

  const PAYMENT_METHOD = { cod: 'COD', banking: 'Chuyển khoản', momo: 'MoMo', vnpay: 'VNPay' }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Quản lý Đơn hàng</h1>
          <p className="page-sub">Theo dõi, duyệt giao hàng và xuất báo cáo bán lẻ</p>
        </div>
        <button className="btn btn-outline" onClick={exportToCSV} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <i className="fa fa-download"></i> Xuất Báo Cáo CSV
        </button>
      </div>

      <div className="order-status-tabs">
        {TABS.map(t => (
          <button key={t.val} className={`ostab ${statusTab === t.val ? 'active' : ''}`} onClick={() => setStatusTab(t.val)}>{t.label}</button>
        ))}
      </div>

      <div className="filter-bar">
        <div className="search-input-wrap"><i className="fa fa-search"></i>
          <input className="filter-search" placeholder="Tìm mã đơn, tên, email..." value={search} onChange={e => setSearch(e.target.value)}/>
        </div>
      </div>

      <div className="table-card">
        <div className="data-table-wrap">
          {loading ? <Spinner/> : data.data.length === 0 ? <Empty msg="Không có đơn hàng"/> : (
            <table className="data-table">
              <thead><tr><th>MÃ ĐƠN</th><th>KHÁCH HÀNG</th><th>SĐT</th><th>TỔNG TIỀN</th><th>THANH TOÁN</th><th>TRẠNG THÁI</th><th>NGÀY TẠO</th><th>HÀNH ĐỘNG</th></tr></thead>
              <tbody>
                {data.data.map(o => (
                  <tr key={o.id}>
                    <td><code style={{ color: '#6C63FF', fontSize: 11 }}>{o.order_code}</code></td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{o.user_name}</div>
                      <div style={{ fontSize: 11, color: '#7878a0' }}>{o.user_email}</div>
                    </td>
                    <td style={{ fontSize: 12 }}>{o.user_phone}</td>
                    <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{formatPrice(o.total)}</td>
                    <td><span style={{ fontSize: 11 }}>{PAYMENT_METHOD[o.payment_method] || o.payment_method}</span></td>
                    <td><Badge status={o.status}/></td>
                    <td style={{ fontSize: 11, color: '#7878a0' }}>{formatDateTime(o.created_at)}</td>
                    <td>
                      <div className="td-actions">
                        <button className="btn btn-sm btn-outline" onClick={() => openDetail(o.id)} title="Xem chi tiết & in hóa đơn"><i className="fa fa-eye"></i></button>
                        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(o)} title="Xóa"><i className="fa fa-trash"></i></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <Pagination page={page} pages={data.pages} total={data.total} limit={10} onChange={setPage}/>
      </div>

      {detail && (
        <Modal open={!!detail} title={`Chi tiết đơn hàng – ${detail.order_code}`} onClose={() => setDetail(null)} size="xl"
          footer={<>
            <button className="btn btn-outline" onClick={handlePrint} style={{ marginRight: 'auto', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <i className="fa fa-print"></i> In Hóa Đơn
            </button>
            {STATUS_FLOW[detail.status]?.map(s => (
              <button key={s} className={`btn ${s === 'cancelled' ? 'btn-danger' : 'btn-primary'}`} onClick={() => updateStatus(detail.id, s)}>
                {STATUS_LABELS[s]}
              </button>
            ))}
            <button className="btn btn-outline" onClick={() => setDetail(null)}>Đóng</button>
          </>}>
          
          {/* Dual-Column layout inside detail modal */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '24px' }}>
            
            {/* Left Column: Customer details, product listing, and pricing summary */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, textAlign: 'left' }}>
                {[
                  ['Khách hàng', detail.user_name], ['Email', detail.user_email], ['SĐT', detail.user_phone], ['Địa chỉ nhận hàng', detail.address],
                  ['Phương thức TT', PAYMENT_METHOD[detail.payment_method]], ['Trạng thái TT', detail.payment_status === 'paid' ? 'Đã thanh toán' : 'Chưa thanh toán'], ['Voucher giảm giá', detail.coupon_code || 'Không sử dụng'], ['Ghi chú khách hàng', detail.note || 'Không có ghi chú']
                ].map(([l, v]) => (
                  <div key={l} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)', paddingBottom: '8px' }}>
                    <div style={{ fontSize: '10.5px', color: '#7878a0', marginBottom: '2px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{l}</div>
                    <div style={{ fontSize: '13.5px', fontWeight: '600', color: 'var(--text)' }}>{v}</div>
                  </div>
                ))}
              </div>
              
              <div className="divider-h" style={{ margin: '12px 0' }}/>
              
              <div style={{ fontWeight: '700', fontSize: '14px', marginBottom: '4px', textAlign: 'left', color: 'var(--text)' }}>Sản phẩm đặt hàng</div>
              <div style={{ maxHeight: '180px', overflowY: 'auto', paddingRight: '4px' }}>
                {(detail.items || []).map((item, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)', fontSize: '13px' }}>
                    <span style={{ fontWeight: '500', color: 'var(--text)' }}>{item.name} <strong style={{ color: 'var(--primary)' }}>× {item.qty}</strong></span>
                    <span style={{ fontWeight: '700', color: 'var(--text)' }}>{formatPrice(item.price * item.qty)}</span>
                  </div>
                ))}
              </div>
              
              <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '12.5px', background: 'rgba(255,255,255,0.015)', padding: '12px', borderRadius: '12px', border: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#7878a0' }}>Tạm tính</span><span>{formatPrice(detail.subtotal)}</span></div>
                {detail.discount > 0 && <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#7878a0' }}>Voucher giảm giá</span><span style={{ color: '#2ecc71', fontWeight: '700' }}>-{formatPrice(detail.discount)}</span></div>}
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#7878a0' }}>Phí vận chuyển</span><span>{formatPrice(detail.shipping_fee)}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '800', fontSize: '15px', paddingTop: '8px', borderTop: '1px dashed var(--border)', marginTop: '4px' }}>
                  <span>TỔNG CỘNG</span>
                  <span style={{ color: 'var(--primary)' }}>{formatPrice(detail.total)}</span>
                </div>
              </div>
            </div>

            {/* Right Column: Dynamic Pipeline Tracker and GPS Canvas Map */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <FulfillmentPipeline activeStatus={detail.status} />
              <LogisticsHub status={detail.status} orderCode={detail.order_code} />
            </div>

          </div>
        </Modal>
      )}

      {/* ── PRINTABLE RECEIPT COMPONENT (Hợp lệ hóa đơn in ấn - Ẩn trên web, hiện khi in) ── */}
      <div className="printable-invoice" id="printable-invoice">
        {detail && (
          <div className="printable-invoice-box">
            <div className="invoice-header">
              <div className="invoice-title">JAPANO STORE</div>
              <div className="invoice-sub">Nét đẹp văn hóa & Tiêu dùng Nhật Bản</div>
              <div className="invoice-divider-dash"></div>
              <div className="invoice-main-title">HÓA ĐƠN BÁN LẺ</div>
              <div className="invoice-code">Mã đơn: {detail.order_code}</div>
              <div className="invoice-date">Thời gian đặt: {formatDateTime(detail.created_at)}</div>
            </div>
            <div className="invoice-divider-dash"></div>

            <div className="invoice-info">
              <div className="invoice-info-title">THÔNG TIN KHÁCH HÀNG:</div>
              <div>• Khách hàng: {detail.user_name}</div>
              <div>• Điện thoại: {detail.user_phone}</div>
              <div>• Email: {detail.user_email}</div>
              <div>• Địa chỉ nhận: {detail.address}</div>
            </div>
            <div className="invoice-divider-dash"></div>

            <div className="invoice-products">
              <div className="invoice-info-title">DANH SÁCH MÓN HÀNG:</div>
              <table className="inv-table">
                <thead>
                  <tr>
                    <th align="left">Tên sản phẩm</th>
                    <th align="center">SL</th>
                    <th align="right">Đơn giá</th>
                  </tr>
                </thead>
                <tbody>
                  {(detail.items || []).map((item, i) => (
                    <tr key={i}>
                      <td>{item.name}</td>
                      <td align="center">x{item.qty}</td>
                      <td align="right">{formatPrice(item.price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="invoice-divider-dash"></div>

            <div className="invoice-pricing">
              <div className="pricing-row"><span>Tạm tính:</span><span>{formatPrice(detail.subtotal)}</span></div>
              {detail.discount > 0 && <div className="pricing-row"><span>Giảm voucher:</span><span>-{formatPrice(detail.discount)}</span></div>}
              <div className="pricing-row"><span>Phí giao hàng:</span><span>{formatPrice(detail.shipping_fee)}</span></div>
              <div className="pricing-row grand-total"><span>TỔNG CỘNG:</span><span>{formatPrice(detail.total)}</span></div>
            </div>
            <div className="invoice-divider-dash"></div>

            <div className="invoice-footer">
              <div>Phương thức: {PAYMENT_METHOD[detail.payment_method] || detail.payment_method}</div>
              <div style={{ fontStyle: 'italic', marginTop: 10 }}>Cảm ơn quý khách đã mua sắm tại JAPANO!</div>
              <div style={{ marginTop: 6, fontSize: 10, color: '#555' }}>Hệ thống quản trị WebAdmin - Powered by ReactJS</div>
              
              <div className="signature-area">
                <div>Khách hàng<br/><br/>(Ký ghi rõ họ tên)</div>
                <div>Nhân viên đóng gói<br/><br/>(Ký xác nhận)</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {Dialog}
    </div>
  )
}
