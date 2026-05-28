import { useState, useEffect } from 'react'
import api from '../api'
import { useToast } from '../context/ToastContext'
import { useDebounce, useConfirm, formatPrice, formatDate, Badge, Spinner, Empty } from '../utils'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'

const INIT = { code: '', name: '', type: 'percent', value: '', min_order: '', max_discount: '', usage_limit: '', start_date: '', end_date: '', status: 'active' }

export default function Coupons() {
  const [data, setData] = useState({ data: [], total: 0, pages: 1 })
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [modal, setModal] = useState({ open: false, item: null })
  const [form, setForm] = useState(INIT)
  const [saving, setSaving] = useState(false)
  const toast = useToast()
  const { confirm, Dialog } = useConfirm()
  const dSearch = useDebounce(search)

  const load = () => {
    setLoading(true)
    api.get('/coupons', { params: { page, limit: 10, search: dSearch, status: statusFilter } })
      .then(r => setData(r.data)).finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [page, dSearch, statusFilter])
  useEffect(() => { setPage(1) }, [dSearch, statusFilter])

  const openAdd = () => { setForm(INIT); setModal({ open: true, item: null }) }
  const openEdit = (item) => {
    setForm({ code: item.code, name: item.name, type: item.type, value: item.value, min_order: item.min_order || '', max_discount: item.max_discount || '', usage_limit: item.usage_limit || '', start_date: item.start_date?.slice(0, 10) || '', end_date: item.end_date?.slice(0, 10) || '', status: item.status })
    setModal({ open: true, item })
  }

  const handleSave = async (e) => {
    e.preventDefault(); setSaving(true)
    try {
      if (modal.item) await api.put(`/coupons/${modal.item.id}`, form)
      else await api.post('/coupons', form)
      toast(modal.item ? 'Cập nhật thành công!' : 'Tạo mã giảm giá thành công!')
      setModal({ open: false, item: null }); load()
    } catch (err) { toast(err.response?.data?.message || 'Có lỗi xảy ra', 'error') }
    finally { setSaving(false) }
  }

  const handleToggle = async (item) => {
    try { await api.patch(`/coupons/${item.id}/toggle`); toast('Cập nhật thành công!'); load() }
    catch { toast('Lỗi', 'error') }
  }

  const handleDelete = async (item) => {
    const ok = await confirm('Xóa mã giảm giá', `Xóa mã "${item.code}"?`)
    if (!ok) return
    try { await api.delete(`/coupons/${item.id}`); toast('Đã xóa mã giảm giá'); load() }
    catch { toast('Lỗi', 'error') }
  }

  const sf = (k, v) => setForm(p => ({ ...p, [k]: v }))

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Quản lý Mã giảm giá</h1><p className="page-sub">Tạo và quản lý voucher khuyến mãi</p></div>
        <button className="btn btn-primary" onClick={openAdd}><i className="fa fa-plus"></i> Tạo mã giảm giá</button>
      </div>
      <div className="filter-bar">
        <div className="search-input-wrap"><i className="fa fa-search"></i>
          <input className="filter-search" placeholder="Tìm mã, tên..." value={search} onChange={e => setSearch(e.target.value)}/>
        </div>
        <select className="filter-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">Tất cả</option>
          <option value="active">Đang hoạt động</option>
          <option value="inactive">Đã tắt</option>
        </select>
      </div>
      <div className="table-card">
        <div className="data-table-wrap">
          {loading ? <Spinner/> : data.data.length === 0 ? <Empty/> : (
            <table className="data-table">
              <thead><tr><th>MÃ</th><th>TÊN</th><th>LOẠI</th><th>GIÁ TRỊ</th><th>ĐƠN TỐI THIỂU</th><th>SỬ DỤNG</th><th>HẾT HẠN</th><th>TRẠNG THÁI</th><th>HÀNH ĐỘNG</th></tr></thead>
              <tbody>
                {data.data.map(c => (
                  <tr key={c.id}>
                    <td><span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#4ECDC4', background: 'rgba(78,205,196,0.1)', padding: '3px 8px', borderRadius: 6, fontSize: 13 }}>{c.code}</span></td>
                    <td style={{ fontWeight: 500 }}>{c.name}</td>
                    <td><Badge status={c.type}/></td>
                    <td style={{ fontWeight: 700, color: '#6C63FF' }}>{c.type === 'percent' ? `${c.value}%` : formatPrice(c.value)}</td>
                    <td>{formatPrice(c.min_order)}</td>
                    <td>
                      <div>{c.used_count}{c.usage_limit ? ` / ${c.usage_limit}` : ''}</div>
                      {c.usage_limit && <div style={{ width: 60, height: 4, background: 'var(--border)', borderRadius: 4, marginTop: 4 }}><div style={{ width: `${Math.min(100, (c.used_count / c.usage_limit) * 100)}%`, height: '100%', background: 'var(--primary)', borderRadius: 4 }}></div></div>}
                    </td>
                    <td style={{ fontSize: 12, color: '#9898b8' }}>{formatDate(c.end_date)}</td>
                    <td><Badge status={c.status}/></td>
                    <td>
                      <div className="td-actions">
                        <button className="btn btn-sm btn-outline" onClick={() => openEdit(c)}><i className="fa fa-pen"></i></button>
                        <button className={`btn btn-sm ${c.status === 'active' ? 'btn-warning' : 'btn-success'}`} onClick={() => handleToggle(c)} title={c.status === 'active' ? 'Tắt' : 'Bật'}>
                          <i className={`fa ${c.status === 'active' ? 'fa-toggle-on' : 'fa-toggle-off'}`}></i>
                        </button>
                        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(c)}><i className="fa fa-trash"></i></button>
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

      <Modal open={modal.open} title={modal.item ? 'Sửa mã giảm giá' : 'Tạo mã giảm giá'} onClose={() => setModal({ open: false, item: null })} size="lg"
        footer={<><button className="btn btn-outline" onClick={() => setModal({ open: false, item: null })}>Hủy</button><button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu'}</button></>}>
        <form onSubmit={handleSave}>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Mã coupon *</label><input className="form-input" style={{ textTransform: 'uppercase', fontFamily: 'monospace', letterSpacing: 2 }} value={form.code} onChange={e => sf('code', e.target.value.toUpperCase())} required/></div>
            <div className="form-group"><label className="form-label">Tên *</label><input className="form-input" value={form.name} onChange={e => sf('name', e.target.value)} required/></div>
          </div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Loại giảm giá</label>
              <select className="form-select" value={form.type} onChange={e => sf('type', e.target.value)}>
                <option value="percent">Phần trăm (%)</option>
                <option value="fixed">Số tiền cố định (VNĐ)</option>
              </select>
            </div>
            <div className="form-group"><label className="form-label">Giá trị *</label><input type="number" className="form-input" value={form.value} onChange={e => sf('value', e.target.value)} required min="0"/></div>
          </div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Đơn hàng tối thiểu (VNĐ)</label><input type="number" className="form-input" value={form.min_order} onChange={e => sf('min_order', e.target.value)} min="0"/></div>
            <div className="form-group"><label className="form-label">Giảm tối đa (VNĐ)</label><input type="number" className="form-input" value={form.max_discount} onChange={e => sf('max_discount', e.target.value)} min="0" placeholder="Không giới hạn"/></div>
          </div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Giới hạn sử dụng</label><input type="number" className="form-input" value={form.usage_limit} onChange={e => sf('usage_limit', e.target.value)} min="0" placeholder="Không giới hạn"/></div>
            <div className="form-group"><label className="form-label">Trạng thái</label>
              <select className="form-select" value={form.status} onChange={e => sf('status', e.target.value)}>
                <option value="active">Hoạt động</option>
                <option value="inactive">Tắt</option>
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Ngày bắt đầu</label><input type="date" className="form-input" value={form.start_date} onChange={e => sf('start_date', e.target.value)}/></div>
            <div className="form-group"><label className="form-label">Ngày hết hạn</label><input type="date" className="form-input" value={form.end_date} onChange={e => sf('end_date', e.target.value)}/></div>
          </div>
        </form>
      </Modal>
      {Dialog}
    </div>
  )
}
