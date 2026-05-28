import { useState, useEffect } from 'react'
import api from '../api'
import { useToast } from '../context/ToastContext'
import { useDebounce, useConfirm, formatDateTime, Badge, Stars, Spinner, Empty } from '../utils'
import Pagination from '../components/Pagination'

export default function Reviews() {
  const [data, setData] = useState({ data: [], total: 0, pages: 1 })
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [ratingFilter, setRatingFilter] = useState('')
  const toast = useToast()
  const { confirm, Dialog } = useConfirm()
  const dSearch = useDebounce(search)

  const load = () => {
    setLoading(true)
    api.get('/reviews', { params: { page, limit: 10, search: dSearch, status: statusFilter, rating: ratingFilter } })
      .then(r => setData(r.data)).finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [page, dSearch, statusFilter, ratingFilter])
  useEffect(() => { setPage(1) }, [dSearch, statusFilter, ratingFilter])

  const toggleStatus = async (item) => {
    const newStatus = item.status === 'published' ? 'hidden' : 'published'
    try { await api.patch(`/reviews/${item.id}/status`, { status: newStatus }); toast('Cập nhật thành công!'); load() }
    catch { toast('Lỗi', 'error') }
  }

  const handleDelete = async (item) => {
    const ok = await confirm('Xóa đánh giá', 'Xóa đánh giá này?')
    if (!ok) return
    try { await api.delete(`/reviews/${item.id}`); toast('Đã xóa đánh giá'); load() }
    catch { toast('Lỗi', 'error') }
  }

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Quản lý Đánh giá</h1><p className="page-sub">Kiểm duyệt đánh giá từ khách hàng</p></div>
      </div>
      <div className="filter-bar">
        <div className="search-input-wrap"><i className="fa fa-search"></i>
          <input className="filter-search" placeholder="Tìm người dùng, nội dung..." value={search} onChange={e => setSearch(e.target.value)}/>
        </div>
        <select className="filter-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">Tất cả</option><option value="published">Hiển thị</option><option value="hidden">Đã ẩn</option>
        </select>
        <select className="filter-select" value={ratingFilter} onChange={e => setRatingFilter(e.target.value)}>
          <option value="">Tất cả sao</option>
          {[5,4,3,2,1].map(n => <option key={n} value={n}>{'⭐'.repeat(n)} {n} sao</option>)}
        </select>
      </div>
      <div className="table-card">
        <div className="data-table-wrap">
          {loading ? <Spinner/> : data.data.length === 0 ? <Empty msg="Không có đánh giá"/> : (
            <table className="data-table">
              <thead><tr><th>NGƯỜI DÙNG</th><th>SẢN PHẨM</th><th>ĐÁNH GIÁ</th><th>NỘI DUNG</th><th>TRẠNG THÁI</th><th>NGÀY TẠO</th><th>HÀNH ĐỘNG</th></tr></thead>
              <tbody>
                {data.data.map(r => (
                  <tr key={r.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{r.user_name}</div>
                      <div style={{ fontSize: 11, color: '#7878a0' }}>{r.user_email}</div>
                    </td>
                    <td style={{ fontSize: 12, color: '#9898b8', maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.product_name}</td>
                    <td><Stars rating={r.rating}/></td>
                    <td style={{ maxWidth: 250, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 13, color: '#ccc' }}>{r.comment}</td>
                    <td><Badge status={r.status}/></td>
                    <td style={{ fontSize: 11, color: '#7878a0' }}>{formatDateTime(r.created_at)}</td>
                    <td>
                      <div className="td-actions">
                        <button className={`btn btn-sm ${r.status === 'published' ? 'btn-warning' : 'btn-success'}`} onClick={() => toggleStatus(r)} title={r.status === 'published' ? 'Ẩn' : 'Hiện'}>
                          <i className={`fa ${r.status === 'published' ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                        </button>
                        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(r)}><i className="fa fa-trash"></i></button>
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
      {Dialog}
    </div>
  )
}
