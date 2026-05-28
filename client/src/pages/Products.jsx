import { useState, useEffect } from 'react'
import api from '../api'
import { useToast } from '../context/ToastContext'
import { useDebounce, useConfirm, formatPrice, formatDateTime, Badge, Spinner, Empty, slugify } from '../utils'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'

const INIT = { 
  name: '', 
  slug: '', 
  description: '', 
  price: '', 
  original_price: '', 
  stock: '', 
  category_id: '', 
  category: '', 
  subcategory: '', 
  badge: '', 
  story: '', 
  image: '', 
  brand: '', 
  status: 'active', 
  featured: false,
  style_use_case: '',
  visual_tags: ''
}

export default function Products() {
  const [data, setData] = useState({ data: [], total: 0, pages: 1 })
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [cats, setCats] = useState([])
  const [modal, setModal] = useState({ open: false, item: null })
  const [form, setForm] = useState(INIT)
  const [saving, setSaving] = useState(false)
  const [hasDraft, setHasDraft] = useState(false)
  const toast = useToast()
  const { confirm, Dialog } = useConfirm()
  const dSearch = useDebounce(search)

  const load = () => {
    setLoading(true)
    api.get('/products', { params: { page, limit: 10, search: dSearch, category_id: catFilter, status: statusFilter } })
      .then(r => setData(r.data)).finally(() => setLoading(false))
  }

  useEffect(() => { api.get('/categories/all').then(r => setCats(r.data.data)) }, [])
  useEffect(() => { load() }, [page, dSearch, catFilter, statusFilter])
  useEffect(() => { setPage(1) }, [dSearch, catFilter, statusFilter])

  const openAdd = () => { setForm(INIT); setModal({ open: true, item: null }) }
  // Draft persistence for product add
  const DRAFT_KEY = 'wa_draft_product'
  useEffect(() => {
    const raw = localStorage.getItem(DRAFT_KEY)
    if (raw) {
      try { JSON.parse(raw); setHasDraft(true) } catch { localStorage.removeItem(DRAFT_KEY) }
    }
  }, [])
  const openEdit = (item) => {
    let tagsStr = ''
    try {
      if (item.visual_tags) {
        const parsed = JSON.parse(item.visual_tags)
        if (Array.isArray(parsed)) tagsStr = parsed.join(', ')
        else tagsStr = item.visual_tags
      }
    } catch (e) {
      tagsStr = item.visual_tags || ''
    }

    setForm({ 
      name: item.name, 
      slug: item.slug, 
      description: item.description || '', 
      price: item.price, 
      original_price: item.original_price, 
      stock: item.stock, 
      category_id: item.category_id || '', 
      category: item.category || '',
      subcategory: item.subcategory || '',
      badge: item.badge || '',
      story: item.story || '',
      image: item.image || '',
      brand: item.brand || '', 
      status: item.status, 
      featured: !!item.featured,
      style_use_case: item.style_use_case || '',
      visual_tags: tagsStr
    })
    setModal({ open: true, item })
  }

  const handleSave = async (e) => {
    e.preventDefault(); setSaving(true)
    // Parse visual tags from comma-separated string to a database-aligned JSON array
    const tagsArr = form.visual_tags
      ? form.visual_tags.split(',').map(t => t.trim()).filter(Boolean)
      : []
    const payload = {
      ...form,
      visual_tags: JSON.stringify(tagsArr)
    }

    try {
      if (modal.item) await api.put(`/products/${modal.item.id}`, payload)
      else await api.post('/products', payload)
      toast(modal.item ? 'Cập nhật sản phẩm thành công!' : 'Thêm sản phẩm thành công!')
      setModal({ open: false, item: null });
      if (!modal.item) {
        localStorage.removeItem(DRAFT_KEY)
        setHasDraft(false)
      }
      load()
    } catch (err) { toast(err.response?.data?.message || 'Có lỗi xảy ra', 'error') }
    finally { setSaving(false) }
  }

  const handleDelete = async (item) => {
    const ok = await confirm('Xóa sản phẩm', `Bạn có chắc muốn xóa "${item.name}"?`)
    if (!ok) return
    try { await api.delete(`/products/${item.id}`); toast('Đã xóa sản phẩm'); load() }
    catch (err) { toast(err.response?.data?.message || 'Lỗi xóa', 'error') }
  }

  const setField = (k, v) => setForm(p => {
    const next = { ...p, [k]: v }
    if (k === 'name') next.slug = slugify(v)
    // persist draft when adding
    try {
      if (!modal.item) {
        const prev = JSON.parse(localStorage.getItem(DRAFT_KEY) || '{}')
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...prev, ...next }))
        setHasDraft(true)
      }
    } catch (e) {}
    return next
  })

  const clearDraft = () => { localStorage.removeItem(DRAFT_KEY); setHasDraft(false); toast('Đã xóa nháp sản phẩm'); }

  const exportToCSV = () => {
    if (!data.data || data.data.length === 0) {
      toast('Không có dữ liệu để xuất file!', 'error')
      return
    }
    const headers = ['Mã Sản Phẩm (Slug)', 'Tên Sản Phẩm', 'Giá Bán', 'Giá Gốc', 'Tồn Kho', 'Đã Bán', 'Danh Mục', 'Subcategory', 'Badge', 'Trạng Thái']
    const rows = data.data.map(p => [
      p.slug,
      p.name,
      p.price,
      p.original_price || 0,
      p.stock || 0,
      p.sold || 0,
      p.category_name || 'Chưa phân loại',
      p.subcategory || '',
      p.badge || '',
      p.status === 'active' ? 'Đang bán' : 'Ẩn'
    ])

    // Include UTF-8 BOM so Excel opens Vietnamese characters perfectly!
    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF'
      + [headers.join(','), ...rows.map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))].join('\n')
    
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `JAPANO-Danh-Sach-San-Pham-${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast('Đã xuất báo cáo CSV thành công!', 'success')
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Quản lý Sản phẩm</h1>
          <p className="page-sub">Gồm 60 sản phẩm của bạn nạp sẵn, tương thích 100% với MongoDB của User</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button type="button" className="btn btn-outline" onClick={exportToCSV} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <i className="fa fa-download"></i> Xuất Báo Cáo CSV
          </button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-primary" onClick={() => {
              const raw = localStorage.getItem(DRAFT_KEY)
              if (raw) {
                try { setForm(JSON.parse(raw)); setModal({ open: true, item: null }); return }
                catch { localStorage.removeItem(DRAFT_KEY); setHasDraft(false) }
              }
              openAdd()
            }}><i className="fa fa-plus"></i> Thêm sản phẩm</button>
            {hasDraft && (
              <button type="button" className="btn btn-outline" onClick={clearDraft}><i className="fa fa-trash"></i> Xóa nháp</button>
            )}
          </div>
        </div>
      </div>

      <div className="filter-bar">
        <div className="search-input-wrap"><i className="fa fa-search"></i>
          <input className="filter-search" placeholder="Tìm sản phẩm..." value={search} onChange={e => setSearch(e.target.value)}/>
        </div>
        <select className="filter-select" value={catFilter} onChange={e => setCatFilter(e.target.value)}>
          <option value="">Tất cả danh mục</option>
          {cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="filter-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">Tất cả trạng thái</option>
          <option value="active">Đang bán</option>
          <option value="inactive">Ngừng bán</option>
        </select>
      </div>

      <div className="table-card">
        <div className="data-table-wrap">
          {loading ? <Spinner/> : data.data.length === 0 ? <Empty/> : (
            <table className="data-table">
              <thead><tr><th>#</th><th>SẢN PHẨM</th><th>DANH MỤC</th><th>GIÁ</th><th>TỒN KHO</th><th>ĐÃ BÁN</th><th>TRẠNG THÁI</th><th>HÀNH ĐỘNG</th></tr></thead>
              <tbody>
                {data.data.map((p, i) => {
                  let tags = [];
                  try {
                    if (p.visual_tags) {
                      const parsed = JSON.parse(p.visual_tags);
                      if (Array.isArray(parsed)) tags = parsed;
                    }
                  } catch (e) {}

                  return (
                    <tr key={p.id}>
                      <td style={{ color: '#7878a0', fontSize: 12 }}>{(page - 1) * 10 + i + 1}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                          {p.image ? (
                            <img src={p.image} alt={p.name} style={{ width: '40px', height: '40px', borderRadius: '8px', objectFit: 'cover', border: '1px solid var(--border)' }} />
                          ) : (
                            <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: 'var(--card2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)' }}><i className="fa fa-image"></i></div>
                          )}
                          <div>
                            <div style={{ fontWeight: 700, maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text)' }} title={p.name}>{p.name}</div>
                            <div style={{ fontSize: 11, color: '#7878a0', display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                              <span style={{ fontFamily: 'monospace', background: 'rgba(255,255,255,0.06)', padding: '1px 4px', borderRadius: '4px', color: 'var(--primary)' }}>{p.slug}</span>
                              {p.badge && <span style={{ background: 'rgba(245,158,11,0.12)', color: 'var(--warning)', padding: '1px 5px', borderRadius: '4px', fontSize: '9px', fontWeight: '700' }}>{p.badge}</span>}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: '600', color: 'var(--text)' }}>{p.category_name || '–'}</div>
                          {p.subcategory && <div style={{ fontSize: 10, color: 'var(--muted)' }}>Sub: {p.subcategory}</div>}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--primary)' }}>{formatPrice(p.price)}</div>
                        {p.original_price > p.price && <div style={{ fontSize: 11, color: '#7878a0', textDecoration: 'line-through' }}>{formatPrice(p.original_price)}</div>}
                      </td>
                      <td><span style={{ fontWeight: 600 }}>{p.stock}</span></td>
                      <td>{p.sold}</td>
                      <td><Badge status={p.status}/></td>
                      <td>
                        <div className="td-actions">
                          <button className="btn btn-sm btn-outline" onClick={() => openEdit(p)} title="Sửa"><i className="fa fa-pen"></i></button>
                          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(p)} title="Xóa"><i className="fa fa-trash"></i></button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
        <Pagination page={page} pages={data.pages} total={data.total} limit={10} onChange={setPage}/>
      </div>

      <Modal open={modal.open} title={modal.item ? 'Sửa sản phẩm' : 'Thêm sản phẩm'} onClose={() => setModal({ open: false, item: null })} size="lg"
        footer={<>
          <button type="button" className="btn btn-outline" onClick={() => setModal({ open: false, item: null })}>Hủy</button>
          <button type="button" className="btn btn-primary" onClick={handleSave} disabled={saving || !form.name || !form.slug || !form.price}>{saving ? <><i className="fa fa-spinner fa-spin"></i> Đang lưu...</> : <><i className="fa fa-save"></i> Lưu</>}</button>
        </>}>
        <form onSubmit={handleSave}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Tên sản phẩm *</label>
              <input name="name" aria-label="Tên sản phẩm" className="form-input" value={form.name} onChange={e => setField('name', e.target.value)} required/>
            </div>
            <div className="form-group">
              <label className="form-label">Mã ID (Slug) *</label>
              <input name="slug" aria-label="Mã ID (Slug)" className="form-input" placeholder="e.g. p1, p2, or haori-linen" value={form.slug} onChange={e => setField('slug', e.target.value)} required/>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Giá bán *</label>
              <input type="number" className="form-input" value={form.price} onChange={e => setField('price', e.target.value)} required min="0"/>
            </div>
            <div className="form-group">
              <label className="form-label">Giá gốc</label>
              <input type="number" className="form-input" value={form.original_price} onChange={e => setField('original_price', e.target.value)} min="0"/>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Tồn kho</label>
              <input type="number" className="form-input" value={form.stock} onChange={e => setField('stock', e.target.value)} min="0"/>
            </div>
            <div className="form-group">
              <label className="form-label">Thương hiệu</label>
              <input className="form-input" value={form.brand} onChange={e => setField('brand', e.target.value)}/>
            </div>
          </div>
          
          {/* ── ALIGNED MONGODB SCHEMA FIELDS ── */}
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Category (User DB String)</label>
              <input className="form-input" placeholder="e.g. clothing, home-items, cards" value={form.category} onChange={e => setField('category', e.target.value)}/>
            </div>
            <div className="form-group">
              <label className="form-label">Subcategory (User DB String)</label>
              <input className="form-input" placeholder="e.g. japan-traditional, women-tops" value={form.subcategory} onChange={e => setField('subcategory', e.target.value)}/>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Đường dẫn ảnh (Image URL)</label>
              <input name="image" aria-label="Đường dẫn ảnh" className="form-input" placeholder="https://..." value={form.image} onChange={e => setField('image', e.target.value)}/>
              {form.image && (
                <div style={{ marginTop: 8 }}>
                  <img src={form.image} alt="preview" style={{ maxWidth: 160, maxHeight: 120, borderRadius: 8, objectFit: 'cover', border: '1px solid var(--border)' }} onError={e => e.target.style.display = 'none'} />
                </div>
              )}
            </div>
            <div className="form-group">
              <label className="form-label">Nhãn nổi bật (Badge)</label>
              <input className="form-input" placeholder="e.g. Traditional, Hot, New" value={form.badge} onChange={e => setField('badge', e.target.value)}/>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Style Use Case (Ngữ cảnh sử dụng)</label>
              <input className="form-input" placeholder="e.g. đi chơi, đi làm, đi học" value={form.style_use_case} onChange={e => setField('style_use_case', e.target.value)}/>
            </div>
            <div className="form-group">
              <label className="form-label">Visual Tags (Phân tách bằng dấu phẩy)</label>
              <input className="form-input" placeholder="e.g. trắng, tối giản, daily" value={form.visual_tags} onChange={e => setField('visual_tags', e.target.value)}/>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Nhóm danh mục Admin</label>
              <select className="form-select" value={form.category_id} onChange={e => setField('category_id', e.target.value)}>
                <option value="">Chưa chọn</option>
                {cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Trạng thái</label>
              <select className="form-select" value={form.status} onChange={e => setField('status', e.target.value)}>
                <option value="active">Đang bán</option>
                <option value="inactive">Ngừng bán</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Câu chuyện sản phẩm (Story)</label>
            <textarea className="form-textarea" rows={2} placeholder="Nhập câu chuyện truyền cảm hứng cho sản phẩm..." value={form.story} onChange={e => setField('story', e.target.value)}/>
          </div>

          <div className="form-group">
            <label className="form-label">Mô tả sản phẩm</label>
            <textarea name="description" aria-label="Mô tả sản phẩm" className="form-textarea" rows={2} value={form.description} onChange={e => setField('description', e.target.value)}/>
          </div>

          <label className="form-check">
            <input type="checkbox" checked={form.featured} onChange={e => setField('featured', e.target.checked)}/>
            Đánh dấu nổi bật
          </label>
        </form>
      </Modal>
      {Dialog}
    </div>
  )
}
