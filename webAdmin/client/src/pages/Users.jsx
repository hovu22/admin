import { useState, useEffect } from 'react'
import api from '../api'
import { useToast } from '../context/ToastContext'
import { useDebounce, useConfirm, formatPrice, formatDateTime, Badge, Spinner, Empty } from '../utils'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'

const INIT = { name: '', email: '', phone: '', address: '', status: 'active' }

export default function Users() {
  const [data, setData] = useState({ data: [], total: 0, pages: 1 })
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [modal, setModal] = useState({ open: false, item: null })
  const [detailModal, setDetailModal] = useState({ open: false, user: null })
  const [form, setForm] = useState(INIT)
  const [saving, setSaving] = useState(false)
  const toast = useToast()
  const { confirm, Dialog } = useConfirm()
  const dSearch = useDebounce(search)

  const load = () => {
    setLoading(true)
    api.get('/users', { params: { page, limit: 10, search: dSearch, status: statusFilter } })
      .then(r => setData(r.data)).finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [page, dSearch, statusFilter])
  useEffect(() => { setPage(1) }, [dSearch, statusFilter])

  const openAdd = () => { setForm(INIT); setModal({ open: true, item: null }) }
  const openEdit = (item) => { setForm({ name: item.name, email: item.email, phone: item.phone || '', address: item.address || '', status: item.status }); setModal({ open: true, item }) }
  const openDetail = async (id) => {
    const r = await api.get(`/users/${id}`)
    setDetailModal({ open: true, user: r.data.data })
  }

  const handleSave = async (e) => {
    e.preventDefault(); setSaving(true)
    try {
      if (modal.item) await api.put(`/users/${modal.item.id}`, form)
      else await api.post('/users', form)
      toast(modal.item ? 'Cập nhật người dùng thành công!' : 'Thêm người dùng thành công!')
      setModal({ open: false, item: null }); load()
    } catch (err) { toast(err.response?.data?.message || 'Có lỗi xảy ra', 'error') }
    finally { setSaving(false) }
  }

  const toggleStatus = async (item) => {
    const newStatus = item.status === 'active' ? 'banned' : 'active'
    const ok = await confirm(newStatus === 'banned' ? 'Khóa tài khoản' : 'Mở khóa', `${newStatus === 'banned' ? 'Khóa' : 'Mở khóa'} tài khoản ${item.name}?`)
    if (!ok) return
    try { await api.patch(`/users/${item.id}/status`, { status: newStatus }); toast('Cập nhật thành công!'); load() }
    catch { toast('Lỗi', 'error') }
  }

  const handleDelete = async (item) => {
    const ok = await confirm('Xóa người dùng', `Xóa người dùng "${item.name}"?`)
    if (!ok) return
    try { await api.delete(`/users/${item.id}`); toast('Đã xóa người dùng'); load() }
    catch (err) { toast(err.response?.data?.message || 'Lỗi', 'error') }
  }

  const sf = (k, v) => setForm(p => ({ ...p, [k]: v }))

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Quản lý Người dùng</h1><p className="page-sub">Xem và cập nhật thông tin khách hàng</p></div>
        <button className="btn btn-primary" onClick={openAdd}><i className="fa fa-user-plus"></i> Thêm người dùng</button>
      </div>
      <div className="filter-bar">
        <div className="search-input-wrap"><i className="fa fa-search"></i>
          <input className="filter-search" placeholder="Tìm tên, email, phone..." value={search} onChange={e => setSearch(e.target.value)}/>
        </div>
        <select className="filter-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">Tất cả</option>
          <option value="active">Hoạt động</option>
          <option value="banned">Bị khóa</option>
        </select>
      </div>
      <div className="table-card">
        <div className="data-table-wrap">
          {loading ? <Spinner/> : data.data.length === 0 ? <Empty/> : (
            <table className="data-table">
              <thead><tr><th>NGƯỜI DÙNG</th><th>LIÊN HỆ</th><th>ĐỊA CHỈ</th><th>ĐÃ MUA</th><th>CHI TIÊU</th><th>TRẠNG THÁI</th><th>HÀNH ĐỘNG</th></tr></thead>
              <tbody>
                {data.data.map(u => (
                  <tr key={u.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg,#6C63FF,#4ECDC4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 14, flexShrink: 0 }}>{u.name.charAt(0)}</div>
                        <div>
                          <div style={{ fontWeight: 600 }}>{u.name}</div>
                          <div style={{ fontSize: 11, color: '#7878a0' }}>ID #{u.id}</div>
                        </div>
                      </div>
                    </td>
                    <td><div style={{ fontSize: 13 }}>{u.email}</div><div style={{ fontSize: 11, color: '#7878a0' }}>{u.phone}</div></td>
                    <td style={{ fontSize: 12, color: '#9898b8', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.address || '–'}</td>
                    <td style={{ fontWeight: 600 }}>{u.order_count || 0} đơn</td>
                    <td style={{ fontWeight: 600, color: '#6C63FF' }}>{formatPrice(u.total_spent)}</td>
                    <td><Badge status={u.status}/></td>
                    <td>
                      <div className="td-actions">
                        <button className="btn btn-sm btn-outline" onClick={() => openDetail(u.id)} title="Xem chi tiết"><i className="fa fa-eye"></i></button>
                        <button className="btn btn-sm btn-outline" onClick={() => openEdit(u)} title="Sửa"><i className="fa fa-pen"></i></button>
                        <button className={`btn btn-sm ${u.status === 'active' ? 'btn-warning' : 'btn-success'}`} onClick={() => toggleStatus(u)} title={u.status === 'active' ? 'Khóa' : 'Mở khóa'}>
                          <i className={`fa ${u.status === 'active' ? 'fa-ban' : 'fa-unlock'}`}></i>
                        </button>
                        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(u)} title="Xóa"><i className="fa fa-trash"></i></button>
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

      <Modal open={modal.open} title={modal.item ? 'Sửa người dùng' : 'Thêm người dùng'} onClose={() => setModal({ open: false, item: null })}
        footer={<><button className="btn btn-outline" onClick={() => setModal({ open: false, item: null })}>Hủy</button><button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu'}</button></>}>
        <form onSubmit={handleSave}>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Họ tên *</label><input className="form-input" value={form.name} onChange={e => sf('name', e.target.value)} required/></div>
            <div className="form-group"><label className="form-label">Email *</label><input type="email" className="form-input" value={form.email} onChange={e => sf('email', e.target.value)} required/></div>
          </div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Số điện thoại</label><input className="form-input" value={form.phone} onChange={e => sf('phone', e.target.value)}/></div>
            <div className="form-group"><label className="form-label">Trạng thái</label>
              <select className="form-select" value={form.status} onChange={e => sf('status', e.target.value)}>
                <option value="active">Hoạt động</option><option value="banned">Khóa</option>
              </select>
            </div>
          </div>
          <div className="form-group"><label className="form-label">Địa chỉ</label><textarea className="form-textarea" value={form.address} onChange={e => sf('address', e.target.value)}/></div>
        </form>
      </Modal>

      {detailModal.user && (
        <Modal open={detailModal.open} title={`Thông tin – ${detailModal.user.name}`} onClose={() => setDetailModal({ open: false, user: null })} size="lg"
          footer={<button className="btn btn-outline" onClick={() => setDetailModal({ open: false, user: null })}>Đóng</button>}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
            {[['Email', detailModal.user.email], ['SĐT', detailModal.user.phone || '–'], ['Địa chỉ', detailModal.user.address || '–'], ['Trạng thái', <Badge key="s" status={detailModal.user.status}/>]].map(([l, v]) => (
              <div key={l}><div style={{ fontSize: 11, color: '#7878a0', marginBottom: 4 }}>{l}</div><div>{v}</div></div>
            ))}
          </div>
          <div className="divider-h"/>
          <div style={{ fontWeight: 600, marginBottom: 12 }}>Đơn hàng gần đây</div>
          {detailModal.user.orders?.length === 0 ? <Empty msg="Chưa có đơn hàng"/> : (
            <table className="mini-table">
              <thead><tr><th>MÃ ĐƠN</th><th>TỔNG TIỀN</th><th>TRẠNG THÁI</th><th>NGÀY</th></tr></thead>
              <tbody>
                {detailModal.user.orders?.map(o => (
                  <tr key={o.id}><td><code style={{ fontSize: 11, color: '#6C63FF' }}>{o.order_code}</code></td><td>{formatPrice(o.total)}</td><td><Badge status={o.status}/></td><td style={{ fontSize: 11, color: '#7878a0' }}>{formatDateTime(o.created_at)}</td></tr>
                ))}
              </tbody>
            </table>
          )}
        </Modal>
      )}
      {Dialog}
    </div>
  )
}
