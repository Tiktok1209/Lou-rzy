import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider, CartProvider, ToastProvider } from './context/AppContext'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import Home from './pages/Home'
import Shop from './pages/Shop'
import ProductDetail from './pages/ProductDetail'
import Cart from './pages/Cart'
import Register from './pages/Register'
import Login from './pages/Login'
import Account from './pages/Account'
import Admin from './pages/Admin'
import { About, POPIANotice, Privacy, SizeGuide, NotFound } from './pages/StaticPages'

function Layout({ children, hideFooter }) {
  return (
    <div className="page-wrap">
      <Navbar />
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {children}
      </main>
      {!hideFooter && <Footer />}
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <Routes>
              <Route path="/" element={<Layout><Home /></Layout>} />
              <Route path="/shop" element={<Layout><Shop /></Layout>} />
              <Route path="/product/:id" element={<Layout><ProductDetail /></Layout>} />
              <Route path="/cart" element={<Layout><Cart /></Layout>} />
              <Route path="/register" element={<Layout><Register /></Layout>} />
              <Route path="/login" element={<Layout><Login /></Layout>} />
              <Route path="/account" element={<Layout><Account /></Layout>} />
              <Route path="/account/profile" element={<Layout><Account /></Layout>} />
              <Route path="/about" element={<Layout><About /></Layout>} />
              <Route path="/popia" element={<Layout><POPIANotice /></Layout>} />
              <Route path="/privacy" element={<Layout><Privacy /></Layout>} />
              <Route path="/size-guide" element={<Layout><SizeGuide /></Layout>} />
              <Route path="/admin" element={<Layout hideFooter><Admin /></Layout>} />
              <Route path="*" element={<Layout><NotFound /></Layout>} />
            </Routes>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}
