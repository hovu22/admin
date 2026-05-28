import { useState, useEffect } from 'react'
import api from '../api'
import { useToast } from '../context/ToastContext'
import { Spinner, formatPrice } from '../utils'

export default function Showcase() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const toast = useToast()

  // 8 pockets inside our double-page binder book
  const [pockets, setPockets] = useState([
    { pocketId: 1, productId: 'p1' },
    { pocketId: 2, productId: 'p3' },
    { pocketId: 3, productId: 'p5' },
    { pocketId: 4, productId: 'p60' },
    { pocketId: 5, productId: 'p7' },
    { pocketId: 6, productId: 'p8' },
    { pocketId: 7, productId: 'p9' },
    { pocketId: 8, productId: 'p10' }
  ])

  const [activePocketIndex, setActivePocketIndex] = useState(null)
  const [showSelectModal, setShowSelectModal] = useState(false)

  // Hover 3D tilt coordinates state for all 8 card pockets
  const [tiltStates, setTiltStates] = useState(
    Array(8).fill({ rx: 0, ry: 0, hx: 50, hy: 50, active: false })
  )

  useEffect(() => {
    // Load products from database to extract collectible cards
    api.get('/products?limit=100')
      .then(r => {
        setProducts(r.data.data || [])
        
        // Match actual existing database IDs if available, else use default IDs
        const dbProds = r.data.data || []
        if (dbProds.length > 0) {
          const cardProducts = dbProds.filter(p => 
            p.category === 'cards' || 
            p.name.toLowerCase().includes('card') || 
            p.name.toLowerCase().includes('eevee') ||
            p.name.toLowerCase().includes('pikachu')
          )
          
          if (cardProducts.length > 0) {
            setPockets(prev => prev.map((p, idx) => {
              const matched = cardProducts[idx % cardProducts.length]
              return { ...p, productId: matched.id }
            }))
          }
        }
      })
      .catch(() => toast('Lỗi tải danh sách thẻ bài trưng bày', 'error'))
      .finally(() => setLoading(false))
  }, [])

  const handleMouseMove = (e, index) => {
    const card = e.currentTarget
    const rect = card.getBoundingClientRect()
    
    // Position of cursor relative to card
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    
    // Normalize coordinates from -0.5 to 0.5
    const normX = x / rect.width - 0.5
    const normY = y / rect.height - 0.5
    
    // Compute rotations (max 22 degrees)
    const rx = -normY * 25
    const ry = normX * 25
    
    // Highlight coordinates (0% to 100%)
    const hx = (x / rect.width) * 100
    const hy = (y / rect.height) * 100
    
    setTiltStates(prev => {
      const next = [...prev]
      next[index] = { rx, ry, hx, hy, active: true }
      return next
    })
  }

  const handleMouseLeave = (index) => {
    setTiltStates(prev => {
      const next = [...prev]
      next[index] = { rx: 0, ry: 0, hx: 50, hy: 50, active: false }
      return next
    })
  }

  const openCardSelector = (pocketIndex) => {
    setActivePocketIndex(pocketIndex)
    setShowSelectModal(true)
  }

  const assignCardToPocket = (productId) => {
    setPockets(prev => prev.map((p, idx) => {
      if (idx === activePocketIndex) {
        return { ...p, productId }
      }
      return p
    }))
    setShowSelectModal(false)
    toast('Đã xếp thẻ bài mới vào album trưng bày!', 'success')
  }

  if (loading) return <Spinner />

  return (
    <div>
      <style>{`
        .binder-layout {
          background: linear-gradient(135deg, #181829 0%, #0d0d18 100%);
          border: 1px solid var(--border);
          border-radius: 28px;
          padding: 32px;
          position: relative;
          overflow: hidden;
          box-shadow: 0 20px 50px rgba(0,0,0,0.5);
        }

        .binder-layout::before {
          content: '';
          position: absolute;
          inset: 0;
          background: radial-gradient(circle at 80% 20%, rgba(0, 242, 254, 0.05) 0%, transparent 60%);
          pointer-events: none;
        }

        .binder-book {
          display: grid;
          grid-template-columns: 1fr 10px 1fr;
          gap: 20px;
          background: #11111f;
          border: 8px solid #22223b;
          border-radius: 20px;
          padding: 24px;
          box-shadow: 0 15px 35px rgba(0,0,0,0.6);
          position: relative;
        }

        /* Binder ring binding line in the middle */
        .binder-rings {
          background: linear-gradient(90deg, #181824 0%, #333 50%, #181824 100%);
          height: 100%;
          border-radius: 4px;
          position: relative;
          box-shadow: inset 0 0 10px rgba(0,0,0,0.8);
        }

        .binder-rings::after {
          content: '🔗🔗🔗';
          position: absolute;
          top: 10%;
          bottom: 10%;
          left: 50%;
          transform: translateX(-50%);
          display: flex;
          flex-direction: column;
          justify-content: space-around;
          font-size: 15px;
          opacity: 0.75;
          color: #aaa;
          pointer-events: none;
        }

        .binder-page {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 16px;
          background: rgba(255,255,255,0.015);
          border: 1.5px solid rgba(255,255,255,0.03);
          border-radius: 14px;
          padding: 16px;
          position: relative;
        }

        .card-pocket {
          aspect-ratio: 2.5 / 3.5;
          background: rgba(255,255,255,0.01);
          border: 1px dashed rgba(255,255,255,0.08);
          border-radius: 12px;
          position: relative;
          cursor: pointer;
          display: flex;
          align-items: center;
          justifyContent: center;
          overflow: visible;
          padding: 4px;
          transition: all 0.3s;
        }

        .card-pocket:hover {
          border-color: var(--primary);
          background: rgba(108, 99, 255, 0.03);
        }

        .hologram-card {
          width: 100%;
          height: 100%;
          background-size: cover;
          background-position: center;
          border-radius: 10px;
          position: relative;
          overflow: hidden;
          box-shadow: 0 4px 10px rgba(0,0,0,0.4);
          transform-style: preserve-3d;
          transition: transform 0.1s ease-out, box-shadow 0.2s;
        }

        .hologram-card::after {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(115deg, 
            transparent 0%, 
            rgba(255, 255, 255, 0) 30%, 
            rgba(255, 255, 255, 0.35) 45%, 
            rgba(255, 255, 255, 0.8) 50%, 
            rgba(255, 255, 255, 0.35) 55%, 
            rgba(255, 255, 255, 0) 70%, 
            transparent 100%
          );
          background-size: 200% 200%;
          background-position: 0% 0%;
          mix-blend-mode: color-dodge;
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.25s;
        }

        .hologram-card.active::after {
          opacity: 0.6;
        }

        /* Foil rainbow texture sheen layer overlay */
        .foil-overlay {
          position: absolute;
          inset: 0;
          mix-blend-mode: overlay;
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.25s;
          background: linear-gradient(
            125deg,
            #ff00a0 0%,
            #ff00d0 15%,
            #9d00ff 30%,
            #002aff 45%,
            #00ff9d 60%,
            #a6ff00 75%,
            #ffd000 90%,
            #ff00a0 100%
          );
          background-size: 300% 300%;
        }

        .hologram-card.active .foil-overlay {
          opacity: 0.35;
        }

        .card-badge-vip {
          position: absolute;
          top: 8px;
          right: 8px;
          background: rgba(0,0,0,0.65);
          backdrop-filter: blur(4px);
          border: 1px solid var(--primary);
          color: #fff;
          font-size: 8px;
          font-weight: 800;
          padding: 3px 6px;
          border-radius: 4px;
          text-transform: uppercase;
          z-index: 10;
        }
      `}</style>

      <div className="page-header">
        <div>
          <h1 className="page-title">Album 3D Trưng Bày Thẻ Bài</h1>
          <p className="page-sub">Trưng bày và kiểm duyệt bộ sưu tập thẻ Pokémon Hologram cao cấp của Japano</p>
        </div>
      </div>

      <div className="binder-layout">
        
        {/* Top Info Banner */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <div style={{ textAlign: 'left' }}>
            <span style={{ fontSize: '11px', fontWeight: '850', textTransform: 'uppercase', letterSpacing: '2px', color: 'var(--primary)', background: 'rgba(124,58,237,0.12)', padding: '5px 12px', borderRadius: '30px', border: '1px solid rgba(124,58,237,0.2)' }}>
              💎 HOLOGRAPHIC 3D DISPLAY BINDER
            </span>
            <div style={{ fontSize: '13.5px', color: 'var(--muted)', marginTop: '8px' }}>Rê chuột lên thẻ bài để xem hiệu ứng lấp lánh phản chiếu Hologram và xoay 3D chân thực!</div>
          </div>
          <div style={{ background: 'var(--card2)', border: '1px solid var(--border)', borderRadius: '12px', padding: '10px 18px', textAlign: 'center' }}>
            <span style={{ fontSize: '10.5px', color: 'var(--muted)' }}>Tổng thẻ bài trong database:</span>
            <span style={{ fontSize: '14.5px', fontWeight: '800', color: '#fff', display: 'block', marginTop: '2px' }}>
              {products.filter(p => p.category === 'cards' || p.name.toLowerCase().includes('card')).length} thẻ bài
            </span>
          </div>
        </div>

        {/* 3D Binder Book Spread */}
        <div className="binder-book">
          
          {/* Left Page (4 pockets) */}
          <div className="binder-page">
            {pockets.slice(0, 4).map((pocket, idx) => {
              const prod = products.find(p => p.id === pocket.productId)
              const tilt = tiltStates[idx]
              return (
                <div 
                  key={pocket.pocketId} 
                  className="card-pocket"
                  onClick={() => openCardSelector(idx)}
                  onMouseMove={(e) => handleMouseMove(e, idx)}
                  onMouseLeave={() => handleMouseLeave(idx)}
                >
                  {prod ? (
                    <div 
                      className={`hologram-card ${tilt.active ? 'active' : ''}`}
                      style={{
                        backgroundImage: `url(${prod.image})`,
                        transform: `perspective(600px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale3d(1.02, 1.02, 1.02)`,
                        boxShadow: tilt.active 
                          ? `0 15px 30px rgba(0,0,0,0.5), 0 0 15px ${prod.price > 300000 ? 'rgba(0,242,254,0.3)' : 'rgba(124,58,237,0.2)'}`
                          : '0 4px 10px rgba(0,0,0,0.4)'
                      }}
                    >
                      {/* Foil layer shining sheen */}
                      <div 
                        className="foil-overlay"
                        style={{
                          backgroundPosition: `${tilt.hx}% ${tilt.hy}%`
                        }}
                      />
                      {prod.badge && <div className="card-badge-vip">{prod.badge}</div>}
                      
                      {/* Overlay card details */}
                      <div style={{
                        position: 'absolute',
                        bottom: 0, left: 0, right: 0,
                        background: 'linear-gradient(0deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.4) 60%, transparent 100%)',
                        padding: '10px',
                        textAlign: 'left'
                      }}>
                        <div style={{ fontSize: '11px', fontWeight: '800', color: '#fff', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>{prod.name}</div>
                        <div style={{ fontSize: '10px', color: 'var(--primary)', fontWeight: '750', marginTop: '2px' }}>{formatPrice(prod.price)}</div>
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', color: 'var(--muted)', fontSize: '11.5px', alignItems: 'center' }}>
                      <i className="fa fa-plus" style={{ fontSize: '18px' }}></i>
                      <span>Trống</span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* Binder spine / rings */}
          <div className="binder-rings"></div>

          {/* Right Page (4 pockets) */}
          <div className="binder-page">
            {pockets.slice(4, 8).map((pocket, idx) => {
              const actualIdx = idx + 4
              const prod = products.find(p => p.id === pocket.productId)
              const tilt = tiltStates[actualIdx]
              return (
                <div 
                  key={pocket.pocketId} 
                  className="card-pocket"
                  onClick={() => openCardSelector(actualIdx)}
                  onMouseMove={(e) => handleMouseMove(e, actualIdx)}
                  onMouseLeave={() => handleMouseLeave(actualIdx)}
                >
                  {prod ? (
                    <div 
                      className={`hologram-card ${tilt.active ? 'active' : ''}`}
                      style={{
                        backgroundImage: `url(${prod.image})`,
                        transform: `perspective(600px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale3d(1.02, 1.02, 1.02)`,
                        boxShadow: tilt.active 
                          ? `0 15px 30px rgba(0,0,0,0.5), 0 0 15px ${prod.price > 300000 ? 'rgba(0,242,254,0.3)' : 'rgba(124,58,237,0.2)'}`
                          : '0 4px 10px rgba(0,0,0,0.4)'
                      }}
                    >
                      {/* Foil layer shining sheen */}
                      <div 
                        className="foil-overlay"
                        style={{
                          backgroundPosition: `${tilt.hx}% ${tilt.hy}%`
                        }}
                      />
                      {prod.badge && <div className="card-badge-vip">{prod.badge}</div>}
                      
                      {/* Overlay card details */}
                      <div style={{
                        position: 'absolute',
                        bottom: 0, left: 0, right: 0,
                        background: 'linear-gradient(0deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.4) 60%, transparent 100%)',
                        padding: '10px',
                        textAlign: 'left'
                      }}>
                        <div style={{ fontSize: '11px', fontWeight: '800', color: '#fff', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>{prod.name}</div>
                        <div style={{ fontSize: '10px', color: 'var(--primary)', fontWeight: '750', marginTop: '2px' }}>{formatPrice(prod.price)}</div>
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', color: 'var(--muted)', fontSize: '11.5px', alignItems: 'center' }}>
                      <i className="fa fa-plus" style={{ fontSize: '18px' }}></i>
                      <span>Trống</span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>

        </div>

      </div>

      {/* Select Card Modal popup */}
      {showSelectModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.7)',
          backdropFilter: 'blur(10px)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div style={{
            background: 'var(--card)',
            border: '1px solid var(--border)',
            borderRadius: '24px',
            padding: '28px',
            maxWidth: '680px',
            width: '100%',
            maxHeight: '80vh',
            boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: '14px', marginBottom: '20px' }}>
              <div style={{ fontSize: '16px', fontWeight: '800', color: '#fff' }}>🎰 XẾP THẺ BÀI MỚI VÀO NGĂN #{activePocketIndex + 1}</div>
              <button 
                onClick={() => setShowSelectModal(false)}
                style={{ background: 'none', border: 'none', color: 'var(--muted)', fontSize: '20px', cursor: 'pointer' }}
              >
                <i className="fa fa-xmark"></i>
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', paddingRight: '4px' }}>
              {products.map(p => (
                <div 
                  key={p.id}
                  onClick={() => assignCardToPocket(p.id)}
                  style={{
                    background: 'var(--card2)',
                    border: '1.5px solid var(--border)',
                    borderRadius: '16px',
                    padding: '8px',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '6px',
                    transition: 'all 0.2s',
                    position: 'relative'
                  }}
                  className="vip-row-hover"
                >
                  <img src={p.image} alt={p.name} style={{ width: '100%', height: '110px', borderRadius: '10px', objectFit: 'cover' }} />
                  <div style={{ fontSize: '11.5px', color: '#fff', fontWeight: '750', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', width: '100%', textAlign: 'center' }}>{p.name}</div>
                  <div style={{ fontSize: '10.5px', color: 'var(--primary)', fontWeight: '750' }}>{formatPrice(p.price)}</div>
                </div>
              ))}
            </div>

            <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-outline" onClick={() => setShowSelectModal(false)}>Đóng</button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
