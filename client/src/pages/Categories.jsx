import { useState, useEffect } from 'react'
import api from '../api'
import { useToast } from '../context/ToastContext'
import { useDebounce, useConfirm, Badge, Spinner, Empty, slugify } from '../utils'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'

const INIT = { name: '', slug: '', description: '', status: 'active' }

export default function Categories() {
  const [data, setData] = useState({ data: [], total: 0, pages: 1 })
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [modal, setModal] = useState({ open: false, item: null })
  const [form, setForm] = useState(INIT)
  const [saving, setSaving] = useState(false)
  const [hasDraft, setHasDraft] = useState(false)
  const toast = useToast()
  const { confirm, Dialog } = useConfirm()
  const dSearch = useDebounce(search)

  const load = () => {
    setLoading(true)
    api.get('/categories', { params: { page, limit: 10, search: dSearch, status: statusFilter } })
      .then(r => setData(r.data)).finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [page, dSearch, statusFilter])
  useEffect(() => { setPage(1) }, [dSearch, statusFilter])

  const openAdd = () => { setForm(INIT); setModal({ open: true, item: null }) }
  // Draft persistence (keeps last add form until user clears)
  const DRAFT_KEY = 'wa_draft_category'
  useEffect(() => {
    const raw = localStorage.getItem(DRAFT_KEY)
    if (raw) {
      try { JSON.parse(raw); setHasDraft(true) } catch { localStorage.removeItem(DRAFT_KEY) }
    }
  }, [])
  const openEdit = (item) => { setForm({ name: item.name, slug: item.slug, description: item.description || '', status: item.status }); setModal({ open: true, item }) }

  const handleSave = async (e) => {
    e.preventDefault(); setSaving(true)
    try {
      if (modal.item) await api.put(`/categories/${modal.item.id}`, form)
      else await api.post('/categories', form)
      toast(modal.item ? 'Cập nhật danh mục thành công!' : 'Thêm danh mục thành công!')
      setModal({ open: false, item: null });
      // clear draft on successful save when it was a new item
      if (!modal.item) {
        localStorage.removeItem(DRAFT_KEY)
        setHasDraft(false)
      }
      load()
    } catch (err) { toast(err.response?.data?.message || 'Có lỗi xảy ra', 'error') }
    finally { setSaving(false) }
  }

  const handleDelete = async (item) => {
    const ok = await confirm('Xóa danh mục', `Xóa danh mục "${item.name}"?`)
    if (!ok) return
    try { await api.delete(`/categories/${item.id}`); toast('Đã xóa danh mục'); load() }
    catch (err) { toast(err.response?.data?.message || 'Lỗi xóa', 'error') }
  }

  const setField = (k, v) => setForm(p => {
    const n = { ...p, [k]: v }
    if (k === 'name') n.slug = slugify(v)
    // persist draft when adding (modal.item === null)
    try {
      if (!modal.item) {
        const draftCandidate = { ...JSON.parse(localStorage.getItem(DRAFT_KEY) || '{}'), ...n }
        localStorage.setItem(DRAFT_KEY, JSON.stringify(draftCandidate))
        setHasDraft(true)
      }
    } catch (e) {}
    return n
  })

  const clearDraft = () => { localStorage.removeItem(DRAFT_KEY); setHasDraft(false); toast('Đã xóa nháp danh mục'); }

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Quản lý Danh mục</h1><p className="page-sub">Thêm, sửa, xóa danh mục sản phẩm</p></div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-primary" onClick={() => {
            const raw = localStorage.getItem(DRAFT_KEY)
            if (raw) {
              try { setForm(JSON.parse(raw)); setModal({ open: true, item: null }); return }
              catch { localStorage.removeItem(DRAFT_KEY) }
            }
            openAdd()
          }}><i className="fa fa-plus"></i> Thêm danh mục</button>
          {hasDraft && (
            <button type="button" className="btn btn-outline" onClick={clearDraft}><i className="fa fa-trash"></i> Xóa nháp</button>
          )}
        </div>
      </div>
      <div className="filter-bar">
        <div className="search-input-wrap"><i className="fa fa-search"></i>
          <input className="filter-search" placeholder="Tìm danh mục..." value={search} onChange={e => setSearch(e.target.value)}/>
        </div>
        <select className="filter-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">Tất cả trạng thái</option>
          <option value="active">Hoạt động</option>
          <option value="inactive">Ẩn</option>
        </select> 
      </div>
      <div className="table-card">
        <div className="data-table-wrap">
          {loading ? <Spinner/> : data.data.length === 0 ? <Empty/> : (
            <table className="data-table">
              <thead><tr><th>#</th><th>TÊN DANH MỤC</th><th>SLUG</th><th>MÔ TẢ</th><th>TRẠNG THÁI</th><th>HÀNH ĐỘNG</th></tr></thead>
              <tbody>
                {data.data.map((c, i) => (
                  <tr key={c.id}>
                    <td style={{ color: '#7878a0', fontSize: 12 }}>{(page - 1) * 10 + i + 1}</td>
                    <td style={{ fontWeight: 600 }}>{c.name}</td>
                    <td><code style={{ fontSize: 12, color: '#6C63FF', background: 'rgba(108,99,255,0.1)', padding: '2px 8px', borderRadius: 6 }}>{c.slug}</code></td>
                    <td style={{ color: '#9898b8', fontSize: 12, maxWidth: 200 }}>{c.description || '–'}</td>
                    <td><Badge status={c.status}/></td>
                    <td>
                      <div className="td-actions">
                        <button className="btn btn-sm btn-outline" onClick={() => openEdit(c)}><i className="fa fa-pen"></i></button>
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

      <Modal open={modal.open} title={modal.item ? 'Sửa danh mục' : 'Thêm danh mục'} onClose={() => setModal({ open: false, item: null })}
        footer={<>
          <button type="button" className="btn btn-outline" onClick={() => setModal({ open: false, item: null })}>Hủy</button>
          <button type="button" className="btn btn-primary" onClick={handleSave} disabled={saving || !form.name || !form.slug}>{saving ? 'Đang lưu...' : 'Lưu'}</button>
        </>}>
        <form onSubmit={handleSave}>
          <div className="form-group">
            <label className="form-label">Tên danh mục *</label>
            <input name="name" aria-label="Tên danh mục" className="form-input" value={form.name} onChange={e => setField('name', e.target.value)} required/>
          </div>
          <div className="form-group">
            <label className="form-label">Slug *</label>
            <input name="slug" aria-label="Slug" className="form-input" value={form.slug} onChange={e => setField('slug', e.target.value)} required/>
          </div>
          <div className="form-group">
            <label className="form-label">Mô tả</label>
            <textarea className="form-textarea" value={form.description} onChange={e => setField('description', e.target.value)}/>
          </div>
          <div className="form-group">
            <label className="form-label">Trạng thái</label>
            <select name="status" aria-label="Trạng thái" className="form-select" value={form.status} onChange={e => setField('status', e.target.value)}>
              <option value="active">Hoạt động</option>
              <option value="inactive">Ẩn</option>
            </select>
          </div>
        </form>
      </Modal>
      {Dialog}
    </div>
  )
}
