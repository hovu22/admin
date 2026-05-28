export default function Pagination({ page, pages, total, limit, onChange }) {
  if (pages <= 1) return (
    <div className="pagination-wrap">
      <span className="pag-info">Tổng: {total} bản ghi</span>
    </div>
  )
  const start = (page - 1) * limit + 1
  const end = Math.min(page * limit, total)

  const getPages = () => {
    const arr = []
    if (pages <= 7) for (let i = 1; i <= pages; i++) arr.push(i)
    else {
      arr.push(1)
      if (page > 3) arr.push('...')
      for (let i = Math.max(2, page - 1); i <= Math.min(pages - 1, page + 1); i++) arr.push(i)
      if (page < pages - 2) arr.push('...')
      arr.push(pages)
    }
    return arr
  }

  return (
    <div className="pagination-wrap">
      <span className="pag-info">{start}–{end} / {total} bản ghi</span>
      <div className="pag-btns">
        <button type="button" className="pag-btn" disabled={page === 1} onClick={() => onChange(page - 1)}>
          <i className="fa fa-chevron-left"></i>
        </button>
        {getPages().map((p, i) =>
          p === '...'
            ? <span key={i} className="pag-btn" style={{ cursor: 'default' }}>…</span>
            : <button key={p} type="button" className={`pag-btn ${p === page ? 'active' : ''}`} onClick={() => onChange(p)}>{p}</button>
        )}
        <button type="button" className="pag-btn" disabled={page === pages} onClick={() => onChange(page + 1)}>
          <i className="fa fa-chevron-right"></i>
        </button>
      </div>
    </div>
  )
}
