import { useState, useEffect, useCallback } from 'react'
import api from '../api'
import { useToast } from '../context/ToastContext'
import { useDebounce, useConfirm, formatPrice, formatDate, Badge, Spinner, Empty } from '../utils'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'

const createEmptyCoupon = () => ({
  code: '',
  name: '',
  type: 'percent',
  value: '',
  min_order: '',
  max_discount: '',
  usage_limit: '',
  start_date: '',
  end_date: '',
  status: 'active'
})

const normalizeCouponForm = (values) => ({
  ...values,
  code: values.code.trim().toUpperCase(),
  value: Number(values.value) || 0,
  min_order: Number(values.min_order) || 0,
  max_discount: values.max_discount ? Number(values.max_discount) : null,
  usage_limit: values.usage_limit ? Number(values.usage_limit) : null,
  start_date: values.start_date || null,
  end_date: values.end_date || null
})

export default function Coupons() {
  const [coupons, setCoupons] = useState({ data: [], total: 0, pages: 1 })
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [modal, setModal] = useState({ open: false, item: null })
  const [form, setForm] = useState(createEmptyCoupon())
  const [saving, setSaving] = useState(false)
  const toast = useToast()
  const { confirm, Dialog } = useConfirm()
  const debouncedSearch = useDebounce(search)

  const fetchCoupons = useCallback(() => {
    setLoading(true)
    api.get('/coupons', { params: { page, limit: 10, search: debouncedSearch, status: statusFilter } })
      .then((response) => setCoupons(response.data))
      .catch(() => toast('Không thể tải danh sách mã giảm giá.', 'error'))
      .finally(() => setLoading(false))
  }, [page, debouncedSearch, statusFilter, toast])

  useEffect(() => { fetchCoupons() }, [fetchCoupons])
  useEffect(() => { setPage(1) }, [debouncedSearch, statusFilter])

  const openAddModal = () => {
    setForm(createEmptyCoupon())
    setModal({ open: true, item: null })
  }

  const openEditModal = (coupon) => {
    setForm({
      code: coupon.code,
      name: coupon.name,
      type: coupon.type,
      value: coupon.value,
      min_order: coupon.min_order || '',
      max_discount: coupon.max_discount || '',
      usage_limit: coupon.usage_limit || '',
      start_date: coupon.start_date?.slice(0, 10) || '',
      end_date: coupon.end_date?.slice(0, 10) || '',
      status: coupon.status
    })
    setModal({ open: true, item: coupon })
  }

  const handleFormChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const saveCoupon = async (event) => {
    event.preventDefault()
    setSaving(true)

    const payload = normalizeCouponForm(form)

    try {
      if (modal.item) {
        await api.put(`/coupons/${modal.item.id}`, payload)
        toast('Cập nhật mã giảm giá thành công!')
      } else {
        await api.post('/coupons', payload)
        toast('Tạo mã giảm giá thành công!')
      }
      setModal({ open: false, item: null })
      fetchCoupons()
    } catch (err) {
      toast(err.response?.data?.message || 'Có lỗi xảy ra.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const toggleCoupon = async (coupon) => {
    try {
      await api.patch(`/coupons/${coupon.id}/toggle`)
      toast('Trạng thái đã được cập nhật.')
      fetchCoupons()
    } catch {
      toast('Không thể cập nhật trạng thái.', 'error')
    }
  }

  const deleteCoupon = async (coupon) => {
    const confirmed = await confirm('Xóa mã giảm giá', `Bạn có chắc muốn xóa mã '${coupon.code}' không?`)
    if (!confirmed) return

    try {
      await api.delete(`/coupons/${coupon.id}`)
      toast('Mã giảm giá đã được xóa.')
      fetchCoupons()
    } catch {
      toast('Không thể xóa mã giảm giá.', 'error')
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Quản lý Mã giảm giá</h1>
          <p className="page-sub">Tạo và quản lý voucher khuyến mãi</p>
        </div>
        <button className="btn btn-primary" onClick={openAddModal}>
          <i className="fa fa-plus"></i> Tạo mã giảm giá
        </button>
      </div>

      <div className="filter-bar">
        <div className="search-input-wrap">
          <i className="fa fa-search"></i>
          <input
            className="filter-search"
            placeholder="Tìm mã, tên..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="filter-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">Tất cả</option>
          <option value="active">Đang hoạt động</option>
          <option value="inactive">Đã tắt</option>
        </select>
      </div>

      <div className="table-card">
        <div className="data-table-wrap">
          {loading ? (
            <Spinner />
          ) : coupons.data.length === 0 ? (
            <Empty />
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>MÃ</th>
                  <th>TÊN</th>
                  <th>LOẠI</th>
                  <th>GIÁ TRỊ</th>
                  <th>ĐƠN TỐI THIỂU</th>
                  <th>SỬ DỤNG</th>
                  <th>HẾT HẠN</th>
                  <th>TRẠNG THÁI</th>
                  <th>HÀNH ĐỘNG</th>
                </tr>
              </thead>
              <tbody>
                {coupons.data.map((coupon) => (
                  <tr key={coupon.id}>
                    <td>
                      <span className="coupon-label">{coupon.code}</span>
                    </td>
                    <td className="table-strong">{coupon.name}</td>
                    <td>
                      <Badge status={coupon.type} />
                    </td>
                    <td className="table-strong">
                      {coupon.type === 'percent' ? `${coupon.value}%` : formatPrice(coupon.value)}
                    </td>
                    <td>{formatPrice(coupon.min_order)}</td>
                    <td>
                      <div>{coupon.used_count}{coupon.usage_limit ? ` / ${coupon.usage_limit}` : ''}</div>
                      {coupon.usage_limit ? (
                        <div className="progress-small">
                          <div className="progress-fill" style={{ width: `${Math.min(100, (coupon.used_count / coupon.usage_limit) * 100)}%` }} />
                        </div>
                      ) : null}
                    </td>
                    <td>{formatDate(coupon.end_date)}</td>
                    <td>
                      <Badge status={coupon.status} />
                    </td>
                    <td>
                      <div className="td-actions">
                        <button className="btn btn-sm btn-outline" onClick={() => openEditModal(coupon)}>
                          <i className="fa fa-pen"></i>
                        </button>
                        <button
                          className={`btn btn-sm ${coupon.status === 'active' ? 'btn-warning' : 'btn-success'}`}
                          onClick={() => toggleCoupon(coupon)}
                          title={coupon.status === 'active' ? 'Tắt' : 'Bật'}
                        >
                          <i className={`fa ${coupon.status === 'active' ? 'fa-toggle-on' : 'fa-toggle-off'}`} />
                        </button>
                        <button className="btn btn-sm btn-danger" onClick={() => deleteCoupon(coupon)}>
                          <i className="fa fa-trash" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <Pagination page={page} pages={coupons.pages} total={coupons.total} limit={10} onChange={setPage} />
      </div>

      <Modal
        open={modal.open}
        title={modal.item ? 'Sửa mã giảm giá' : 'Tạo mã giảm giá'}
        onClose={() => setModal({ open: false, item: null })}
        size="lg"
        footer={
          <>
            <button className="btn btn-outline" onClick={() => setModal({ open: false, item: null })}>
              Hủy
            </button>
            <button className="btn btn-primary" onClick={saveCoupon} disabled={saving}>
              {saving ? 'Đang lưu...' : 'Lưu'}
            </button>
          </>
        }
      >
        <form onSubmit={saveCoupon}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Mã coupon *</label>
              <input
                className="form-input"
                style={{ textTransform: 'uppercase', fontFamily: 'monospace', letterSpacing: 2 }}
                value={form.code}
                onChange={(e) => handleFormChange('code', e.target.value.toUpperCase())}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Tên *</label>
              <input className="form-input" value={form.name} onChange={(e) => handleFormChange('name', e.target.value)} required />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Loại giảm giá</label>
              <select className="form-select" value={form.type} onChange={(e) => handleFormChange('type', e.target.value)}>
                <option value="percent">Phần trăm (%)</option>
                <option value="fixed">Số tiền cố định (VNĐ)</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Giá trị *</label>
              <input
                type="number"
                className="form-input"
                value={form.value}
                onChange={(e) => handleFormChange('value', e.target.value)}
                required
                min="0"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Đơn hàng tối thiểu (VNĐ)</label>
              <input
                type="number"
                className="form-input"
                value={form.min_order}
                onChange={(e) => handleFormChange('min_order', e.target.value)}
                min="0"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Giảm tối đa (VNĐ)</label>
              <input
                type="number"
                className="form-input"
                value={form.max_discount}
                onChange={(e) => handleFormChange('max_discount', e.target.value)}
                min="0"
                placeholder="Không giới hạn"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Giới hạn sử dụng</label>
              <input
                type="number"
                className="form-input"
                value={form.usage_limit}
                onChange={(e) => handleFormChange('usage_limit', e.target.value)}
                min="0"
                placeholder="Không giới hạn"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Trạng thái</label>
              <select className="form-select" value={form.status} onChange={(e) => handleFormChange('status', e.target.value)}>
                <option value="active">Hoạt động</option>
                <option value="inactive">Tắt</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Ngày bắt đầu</label>
              <input
                type="date"
                className="form-input"
                value={form.start_date}
                onChange={(e) => handleFormChange('start_date', e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Ngày hết hạn</label>
              <input
                type="date"
                className="form-input"
                value={form.end_date}
                onChange={(e) => handleFormChange('end_date', e.target.value)}
              />
            </div>
          </div>
        </form>
      </Modal>

      {Dialog}
    </div>
  )
}
