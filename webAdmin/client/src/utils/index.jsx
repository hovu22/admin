import { useState, useEffect, useCallback } from 'react'

export function useConfirm() {
  const [state, setState] = useState({ open: false, title: '', msg: '', resolve: null })

  const confirm = useCallback((title, msg) => new Promise(resolve => {
    setState({ open: true, title, msg, resolve })
  }), [])

  const handle = (val) => { state.resolve?.(val); setState(s => ({ ...s, open: false })) }

  const Dialog = state.open ? (
    <div className="modal-overlay open" onClick={() => handle(false)}>
      <div className="modal confirm-modal" onClick={e => e.stopPropagation()}>
        <div className="confirm-icon"><i className="fa fa-triangle-exclamation"></i></div>
        <h3 className="confirm-title">{state.title}</h3>
        <p className="confirm-msg">{state.msg}</p>
        <div className="confirm-actions">
          <button className="btn btn-outline" onClick={() => handle(false)}>Hủy bỏ</button>
          <button className="btn btn-danger" onClick={() => handle(true)}>Xác nhận</button>
        </div>
      </div>
    </div>
  ) : null

  return { confirm, Dialog }
}

export function useDebounce(value, delay = 400) {
  const [debouncedValue, setDebouncedValue] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debouncedValue
}

export function formatPrice(n) {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n || 0)
}

export function formatDate(s) {
  if (!s) return '–'
  return new Date(s).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export function formatDateTime(s) {
  if (!s) return '–'
  return new Date(s).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export function slugify(s) {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd').replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-')
}

export const STATUS_LABELS = {
  active: 'Hoạt động', inactive: 'Ẩn', published: 'Hiển thị', hidden: 'Đã ẩn',
  pending: 'Chờ xử lý', confirmed: 'Đã xác nhận', shipping: 'Đang giao',
  delivered: 'Đã giao', cancelled: 'Đã hủy', paid: 'Đã thanh toán', banned: 'Bị khóa'
}

export function Badge({ status }) {
  return <span className={`badge badge-${status}`}>{STATUS_LABELS[status] || status}</span>
}

export function Stars({ rating }) {
  return <span className="stars">{'★'.repeat(rating)}{'☆'.repeat(5 - rating)}</span>
}

export function Spinner() {
  return (
    <div className="loading-state">
      <i className="fa fa-spinner fa-spin"></i>
      <span>Đang tải dữ liệu...</span>
    </div>
  )
}

export function Empty({ msg = 'Không có dữ liệu' }) {
  return (
    <div className="empty-state">
      <i className="fa fa-inbox"></i>
      <span>{msg}</span>
    </div>
  )
}
