import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect } from 'react'
import api from './api'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import AdminLayout from './layouts/AdminLayout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Products from './pages/Products'
import Categories from './pages/Categories'
import Orders from './pages/Orders'
import Users from './pages/Users'
import Coupons from './pages/Coupons'
import Reviews from './pages/Reviews'
import Profile from './pages/Profile'
import Settings from './pages/Settings'
import Showcase from './pages/Showcase'

export default function App() {
  useEffect(() => {
    // 1. Try local storage cache for instant style apply
    const cachedColor = localStorage.getItem('theme_color')
    if (cachedColor) {
      document.documentElement.style.setProperty('--primary', cachedColor)
    }

    // 2. Sync with database
    api.get('/settings/public')
      .then(r => {
        const color = r.data.data?.theme_color || '#7C3AED'
        document.documentElement.style.setProperty('--primary', color)
        localStorage.setItem('theme_color', color)
      })
      .catch(() => {})
  }, [])

  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/" element={<Login/>}/>
            <Route path="/admin" element={<AdminLayout/>}>
              <Route index element={<Dashboard/>}/>
              <Route path="products" element={<Products/>}/>
              <Route path="categories" element={<Categories/>}/>
              <Route path="orders" element={<Orders/>}/>
              <Route path="users" element={<Users/>}/>
              <Route path="coupons" element={<Coupons/>}/>
              <Route path="reviews" element={<Reviews/>}/>
              <Route path="profile" element={<Profile/>}/>
              <Route path="settings" element={<Settings/>}/>
              <Route path="showcase" element={<Showcase/>}/>
            </Route>
            <Route path="*" element={<Navigate to="/" replace/>}/>
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
