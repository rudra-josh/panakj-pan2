import React, { useEffect, useState } from 'react';
import { Link, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import api from './services/api';
import SellerPortal from './SellerPortal';
import DeliveryPortal from './DeliveryPortal';
import PortalAuthGuard from './components/PortalAuthGuard';


const FALLBACK_PRODUCT_IMAGE = '/images/meetha_paan.png';

function handleImageError(e) {
  e.currentTarget.onerror = null;
  e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
}

function mapApiProduct(p) {
  return {
    id: p.id,
    name: p.name,
    description: p.description || 'Authentic fresh Paan made with premium gulkand and digestive spices.',
    price: Number(p.price) || 0,
    category: p.category_name || p.category || 'Paan',
    image: p.image_url || p.image || FALLBACK_PRODUCT_IMAGE,
    image_url: p.image_url || p.image || FALLBACK_PRODUCT_IMAGE,
    tag: p.tag || 'Fresh Specialty',
    rating: p.rating || 4.9
  };
}


function Layout({ children, cartCount, fetchCart, shopStatus }) {

  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showAppSwitcher, setShowAppSwitcher] = useState(false);
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch (e) {
      return null;
    }
  });

  useEffect(() => {
    function syncUser() {
      try {
        setUser(JSON.parse(localStorage.getItem('user') || 'null'));
      } catch (e) { }
    }
    window.addEventListener('storage', syncUser);
    syncUser();
    return () => window.removeEventListener('storage', syncUser);
  }, [location.pathname]);

  // PWA Web-to-App Install Prompt Handling
  const [deferredPrompt, setDeferredPrompt] = useState(null);

  useEffect(() => {
    function handleBeforeInstallPrompt(e) {
      e.preventDefault();
      setDeferredPrompt(e);
    }
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  async function handleInstallApp() {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    } else {
      alert('📲 To Install Pankaj Paan App on Phone:\n\n🍎 iPhone (iOS Safari):\n1. Tap the Share button (📤) at the bottom.\n2. Tap "Add to Home Screen" (➕).\n\n🤖 Android (Chrome):\n1. Tap the menu (⋮) at top right.\n2. Tap "Install App" or "Add to Home Screen".');
    }
  }

  // Interactive Clickable Share Modal Handling
  const [showShareModal, setShowShareModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [copiedToast, setCopiedToast] = useState(false);

  function handleShareWebsite() {
    setShowShareModal(true);
  }

  function copyLinkToClipboard() {
    navigator.clipboard.writeText(window.location.origin).then(() => {
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 3000);
    }).catch(() => {
      alert('🔗 Shareable Link: ' + window.location.origin);
    });
  }

  function logout() {
    localStorage.clear();
    setUser(null);
    if (fetchCart) fetchCart();
    setMenuOpen(false);
    navigate('/login');
  }

  const closeMenu = () => setMenuOpen(false);

  const isPortalView = location.pathname === '/seller' || location.pathname === '/delivery' || location.pathname === '/admin';

  return (
    <>
      <header style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        width: '100%',
        zIndex: 1200,
        boxShadow: '0 4px 30px rgba(0, 0, 0, 0.5)'
      }}>
        {!isPortalView && (
          <div style={{
            background: shopStatus === 'CLOSED' ? '#d93838' : '#2e7d32',
            color: '#fff',
            padding: shopStatus === 'CLOSED' ? '10px 20px' : '6px 16px',
            textAlign: 'center',
            fontWeight: 'bold',
            fontSize: shopStatus === 'CLOSED' ? '14px' : '12px',
            letterSpacing: '0.5px'
          }}>
            {shopStatus === 'CLOSED'
              ? '🔴 SHOP IS CURRENTLY CLOSED — We are not accepting new delivery orders right now. Please check back later!'
              : '🟢 STORE IS OPEN — Delivering Fresh Paan & Refreshers in Botad (30-Min Express)!'}
          </div>
        )}

        <nav className="nav" style={{ position: 'relative', top: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', flexWrap: 'nowrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            <Link to="/" className="brand" onClick={closeMenu} style={{ display: 'flex', alignItems: 'center', gap: '8px', textDecoration: 'none', flexShrink: 0 }}>
              <img
                src="/images/app_logo.png"
                alt="Pankaj Pan Logo"
                style={{
                  height: '34px',
                  maxHeight: '34px',
                  width: 'auto',
                  borderRadius: '6px',
                  objectFit: 'contain',
                  flexShrink: 0
                }}
              />
              <div className="brand-text-container" style={{ flexShrink: 0 }}>
                <div className="brand-title-text" style={{ fontSize: '18px', lineHeight: '1.1', color: 'var(--royal-gold)', fontWeight: 'bold', fontFamily: 'var(--font-heading)', whiteSpace: 'nowrap' }}>
                  PANKAJ PAN CORNAR
                </div>
                <div className="brand-subtext" style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: '500', letterSpacing: '1px', whiteSpace: 'nowrap' }}>
                  {location.pathname === '/seller'
                    ? 'SELLER TERMINAL'
                    : location.pathname === '/delivery'
                      ? 'DELIVERY APP'
                      : 'BOTAD HAVELI CHOK'}
                </div>
              </div>
            </Link>

            {!isPortalView && (
              <div className="header-shop-status" style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '11px',
                fontWeight: 'bold',
                padding: '2px 8px',
                borderRadius: '20px',
                background: shopStatus === 'CLOSED' ? 'rgba(217, 56, 56, 0.2)' : 'rgba(76, 175, 80, 0.2)',
                color: shopStatus === 'CLOSED' ? '#ff8a8a' : '#4caf50',
                border: `1px solid ${shopStatus === 'CLOSED' ? '#d93838' : '#4caf50'}`,
                whiteSpace: 'nowrap',
                flexShrink: 0
              }}>
                <span style={{
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%',
                  background: shopStatus === 'CLOSED' ? '#d93838' : '#4caf50',
                  display: 'inline-block'
                }}></span>
                <span>{shopStatus === 'CLOSED' ? 'Closed' : 'Open'}</span>
              </div>
            )}
          </div>


          {!isPortalView && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
              {user ? (
                <span
                  className="user-badge"
                  style={{
                    cursor: 'default',
                    background: 'rgba(255, 255, 255, 0.08)',
                    border: '1px solid rgba(229, 193, 88, 0.3)',
                    borderRadius: '20px',
                    color: 'var(--royal-gold)',
                    padding: '6px 14px',
                    fontWeight: 'bold',
                    fontSize: '13px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    whiteSpace: 'nowrap',
                    userSelect: 'none',
                    width: 'auto',
                    height: 'auto'
                  }}
                >
                  👤
                  <span>{user.name ? user.name.split(' ')[0] : 'Buyer'}</span>
                </span>
              ) : (
                <Link
                  to="/login"
                  className="button"
                  style={{
                    padding: '6px 14px',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    textDecoration: 'none',
                    borderRadius: '20px'
                  }}
                >
                  🔑 Login
                </Link>
              )}
            </div>
          )}

          {/* Desktop Nav - simple links for customers, hidden on mobile and staff portals */}
          {!isPortalView ? (
            <div className="navlinks desktop-navlinks">
              <Link to="/" className={location.pathname === '/' ? 'active' : ''} onClick={closeMenu}>Home</Link>
              <Link to="/products" className={location.pathname === '/products' ? 'active' : ''} onClick={closeMenu}>Menu & Order</Link>
              {user && (
                <Link to="/cart" className={location.pathname === '/cart' ? 'active' : ''} onClick={closeMenu}>
                  🛒 Cart {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
                </Link>
              )}
              {user && <Link to="/orders" className={location.pathname === '/orders' ? 'active' : ''} onClick={closeMenu}>My Orders</Link>}
              <button
                type="button"
                className="button button-outline-gold"
                style={{ padding: '6px 14px', fontSize: '13px' }}
                onClick={() => { closeMenu(); setShowHelpModal(true); }}
              >
                📞 Support
              </button>
              {!user ? (
                <Link to="/login" className="button button-outline-gold" style={{ padding: '8px 18px' }} onClick={closeMenu}>Login</Link>
              ) : (
                <button className="button button-secondary" style={{ padding: '8px 16px', fontSize: '13px' }} onClick={logout}>
                  Logout ({user.name?.split(' ')[0] || 'Buyer'})
                </button>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {(!user || user.role === 'admin' || user.role === 'customer') && (
                <Link
                  to="/products"
                  className="button button-outline-gold"
                  style={{ padding: '6px 14px', fontSize: '12px', textDecoration: 'none', borderRadius: '20px' }}
                >
                  🛍️ Buyer Storefront
                </Link>
              )}
            </div>
          )}

          {/* Mobile Dropdown - user details card for customer view only */}
          {!isPortalView && menuOpen && (
            <div className="navlinks open mobile-dropdown">
              <div style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid var(--royal-gold)', borderRadius: '12px', padding: '14px', marginBottom: '4px' }}>
                <div style={{ fontSize: '11px', color: 'var(--royal-gold)', fontWeight: 'bold', letterSpacing: '1px', marginBottom: '8px' }}>
                  👤 LOGGED IN BUYER DETAILS
                </div>
                {user ? (
                  <div>
                    <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#fff', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span>{user.name || 'Buyer Customer'}</span>
                    </div>
                    <div style={{ fontSize: '13px', color: '#E6F4EA', marginBottom: '3px' }}>
                      ✉️ Email: <span style={{ color: '#fff', fontWeight: 'bold' }}>{user.email || 'No email'}</span>
                    </div>
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '3px' }}>
                      📞 Phone: <span style={{ color: '#4caf50', fontWeight: 'bold' }}>{user.phone || 'Not Provided'}</span>
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--royal-gold)', marginTop: '4px' }}>
                      📍 Botad PIN: 364710 (Express 30-Min Zone)
                    </div>
                  </div>
                ) : (
                  <div>
                    <div style={{ fontSize: '14px', color: '#fff', fontWeight: 'bold', marginBottom: '4px' }}>
                      👤 Guest Customer (Not Logged In)
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      Login to track orders & manage account.
                    </div>
                  </div>
                )}
              </div>

              {user && (
                <Link to="/orders" className="button button-outline-gold" style={{ padding: '8px 14px', fontSize: '13px', textAlign: 'center', textDecoration: 'none' }} onClick={closeMenu}>
                  📋 My Past Orders
                </Link>
              )}
              <button type="button" className="button button-outline-gold" style={{ padding: '8px 14px', fontSize: '13px', background: 'rgba(33,150,243,0.15)', borderColor: '#2196f3', color: '#2196f3' }}
                onClick={() => { closeMenu(); setShowAppSwitcher(true); }}>
                🔐 Seller & Delivery Staff Hub
              </button>
              {!user ? (
                <Link to="/login" className="button" style={{ padding: '10px 18px', textAlign: 'center', fontWeight: 'bold', textDecoration: 'none' }} onClick={closeMenu}>
                  🔑 Customer Login / Register
                </Link>
              ) : (
                <button className="button button-secondary" style={{ padding: '8px 16px', fontSize: '13px', color: '#ff4d4d', borderColor: '#ff4d4d' }} onClick={logout}>
                  🚪 Logout ({user.name || 'User'})
                </button>
              )}
            </div>
          )}
        </nav>
      </header>

      <main className="container" style={{ paddingTop: isPortalView ? '90px' : (shopStatus === 'CLOSED' ? '155px' : '135px') }}>{children}</main>

      {/* 3 Dedicated Apps Switcher Hub Modal */}
      {showAppSwitcher && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.85)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2000, padding: '16px' }} onClick={() => setShowAppSwitcher(false)}>
          <div className="card" style={{ maxWidth: '520px', width: '100%', border: '2px solid var(--royal-gold)', boxShadow: '0 0 40px rgba(229,193,88,0.3)', color: '#fff' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <h2 style={{ color: 'var(--royal-gold)', fontSize: '24px', marginBottom: '6px' }}>📱 Select Dedicated App Portal</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
                Launch any of the 3 dedicated apps (Buyer, Seller, or Delivery Partner):
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '20px' }}>
              {/* App 1: Buyer App */}
              <Link
                to="/products"
                style={{ textDecoration: 'none', background: '#F7FAF8', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '14px 18px', display: 'flex', alignItems: 'center', gap: '16px', transition: 'var(--transition)' }}
                onClick={() => setShowAppSwitcher(false)}
              >
                <div style={{ fontSize: '32px', background: 'rgba(229,193,88,0.15)', width: '54px', height: '54px', borderRadius: '12px', display: 'grid', placeItems: 'center' }}>🛍️</div>
                <div style={{ flex: 1 }}>
                  <h4 style={{ color: 'var(--royal-gold)', fontSize: '16px', margin: '0 0 2px 0' }}>1. Buyer Storefront App</h4>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Browse royal menu, place orders & 1-click repeat order</span>
                </div>
                <span style={{ color: 'var(--royal-gold)', fontSize: '18px' }}>➔</span>
              </Link>

              {/* App 2: Seller KDS App (Staff Only) */}
              {(user?.role === 'seller' || user?.role === 'admin') && (
                <div
                  style={{ cursor: 'pointer', background: '#F7FAF8', border: '1px solid #4caf50', borderRadius: '12px', padding: '14px 18px', display: 'flex', alignItems: 'center', gap: '16px', transition: 'var(--transition)' }}
                  onClick={() => {
                    setShowAppSwitcher(false);
                    navigate('/seller');
                  }}
                >
                  <div style={{ fontSize: '32px', background: 'rgba(76,175,80,0.15)', width: '54px', height: '54px', borderRadius: '12px', display: 'grid', placeItems: 'center' }}>🧑‍🍳</div>
                  <div style={{ flex: 1 }}>
                    <h4 style={{ color: '#4caf50', fontSize: '16px', margin: '0 0 2px 0' }}>2. Seller Kitchen KDS App</h4>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Merchant KDS tickets & product management</span>
                  </div>
                  <span style={{ color: '#4caf50', fontSize: '18px' }}>➔</span>
                </div>
              )}

              {/* App 3: Delivery Partner App (Staff Only) */}
              {(user?.role === 'delivery' || user?.role === 'admin') && (
                <div
                  style={{ cursor: 'pointer', background: '#F7FAF8', border: '1px solid #ff9800', borderRadius: '12px', padding: '14px 18px', display: 'flex', alignItems: 'center', gap: '16px', transition: 'var(--transition)' }}
                  onClick={() => {
                    setShowAppSwitcher(false);
                    navigate('/delivery');
                  }}
                >
                  <div style={{ fontSize: '32px', background: 'rgba(255,152,0,0.15)', width: '54px', height: '54px', borderRadius: '12px', display: 'grid', placeItems: 'center' }}>🛵</div>
                  <div style={{ flex: 1 }}>
                    <h4 style={{ color: '#ff9800', fontSize: '16px', margin: '0 0 2px 0' }}>3. Delivery Partner App</h4>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Assigned deliveries & COD collection</span>
                  </div>
                  <span style={{ color: '#ff9800', fontSize: '18px' }}>➔</span>
                </div>
              )}

              {/* App 4: Admin Control Center (Admin Only) */}
              {user?.role === 'admin' && (
                <div
                  style={{ cursor: 'pointer', background: '#F7FAF8', border: '1px solid var(--royal-gold)', borderRadius: '12px', padding: '14px 18px', display: 'flex', alignItems: 'center', gap: '16px', transition: 'var(--transition)' }}
                  onClick={() => {
                    setShowAppSwitcher(false);
                    navigate('/admin');
                  }}
                >
                  <div style={{ fontSize: '32px', background: 'rgba(229,193,88,0.15)', width: '54px', height: '54px', borderRadius: '12px', display: 'grid', placeItems: 'center' }}>🛡️</div>
                  <div style={{ flex: 1 }}>
                    <h4 style={{ color: 'var(--royal-gold)', fontSize: '16px', margin: '0 0 2px 0' }}>4. Admin Control Center</h4>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Full store products, orders & staff roles</span>
                  </div>
                  <span style={{ color: 'var(--royal-gold)', fontSize: '18px' }}>➔</span>
                </div>
              )}
            </div>

            <button
              type="button"
              className="button button-secondary"
              style={{ width: '100%', padding: '10px' }}
              onClick={() => setShowAppSwitcher(false)}
            >
              Close ✕
            </button>
          </div>
        </div>
      )}

      {/* Interactive Clickable Share Link Modal */}
      {showShareModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.88)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2100, padding: '16px' }} onClick={() => setShowShareModal(false)}>
          <div className="card" style={{ maxWidth: '480px', width: '100%', border: '2px solid var(--royal-gold)', boxShadow: '0 0 45px rgba(229,193,88,0.4)', color: '#fff', textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ fontSize: '38px', marginBottom: '6px' }}>📲</div>
            <h2 style={{ color: 'var(--royal-gold)', fontSize: '22px', marginBottom: '6px' }}>Share Pankaj Paan Parlour</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginBottom: '16px' }}>
              Tap any button or link below to open directly on your mobile phone:
            </p>

            {/* Mobile Touch Clickable Link Box */}
            <div style={{ background: 'rgba(0,0,0,0.5)', border: '2px solid var(--royal-gold)', padding: '14px', borderRadius: '12px', marginBottom: '16px', wordBreak: 'break-all' }}>
              <span style={{ fontSize: '11px', color: '#e5c158', display: 'block', fontWeight: 'bold', marginBottom: '6px' }}>👉 TAP TO OPEN CLICKABLE LINK ON MOBILE:</span>
              <a
                href={window.location.href}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: '#ffffff', fontSize: '16px', fontWeight: 'bold', textDecoration: 'underline', display: 'block', background: 'rgba(229,193,88,0.2)', padding: '10px 14px', borderRadius: '8px', border: '1px solid #e5c158' }}
              >
                {window.location.href}
              </a>
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '16px' }}>
              <a
                href={`https://wa.me/?text=${encodeURIComponent("🍃 Order authentic fresh Meetha Paan, Belgian Chocolate Paan & Fire Paan delivered in 30 mins in Botad! 🚀\n" + window.location.href)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="button"
                style={{ background: '#25D366', color: '#fff', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '14px', fontSize: '16px', fontWeight: 'bold', minHeight: '48px', borderRadius: '10px' }}
              >
                🟢 1-Click Open in WhatsApp ➔
              </a>

              {navigator.share && (
                <button
                  type="button"
                  className="button"
                  style={{ background: 'rgba(229,193,88,0.25)', border: '1px solid var(--royal-gold)', color: 'var(--royal-gold)', padding: '12px', fontSize: '14px', fontWeight: 'bold', minHeight: '44px' }}
                  onClick={() => {
                    navigator.share({
                      title: 'Pankaj Paan Parlour',
                      text: 'Order authentic fresh Paan in Botad!',
                      url: window.location.href
                    }).catch(() => { });
                  }}
                >
                  📱 Trigger Phone Native Share Options
                </button>
              )}

              <button
                type="button"
                className="button button-outline-gold"
                style={{ padding: '12px', fontSize: '14px', background: copiedToast ? 'rgba(76,175,80,0.2)' : 'transparent', color: copiedToast ? '#4caf50' : 'var(--royal-gold)', borderColor: copiedToast ? '#4caf50' : 'var(--royal-gold)', minHeight: '44px' }}
                onClick={copyLinkToClipboard}
              >
                {copiedToast ? '✓ Link Copied to Mobile Clipboard!' : '📋 Copy Mobile Link to Clipboard'}
              </button>
            </div>

            <button
              type="button"
              className="button button-secondary"
              style={{ width: '100%', padding: '10px' }}
              onClick={() => setShowShareModal(false)}
            >
              Close ✕
            </button>
          </div>
        </div>
      )}

      {/* Interactive Buyer Help & Support Modal */}
      {showHelpModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.88)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 2200,
            padding: '16px'
          }}
          onClick={() => setShowHelpModal(false)}
        >
          <div
            className="card"
            style={{
              maxWidth: '480px',
              width: '100%',
              border: '2px solid var(--royal-gold)',
              boxShadow: '0 0 45px rgba(229,193,88,0.4)',
              color: '#fff',
              textAlign: 'center'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ fontSize: '42px', marginBottom: '8px' }}>📞</div>
            <h2 style={{ color: 'var(--royal-gold)', fontSize: '24px', marginBottom: '4px' }}>Buyer Help & Support</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginBottom: '20px' }}>
              Need assistance with your Paan order, delivery status, or special requests? Contact Trupeshbhai Joshi directly!
            </p>

            <div style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '16px', marginBottom: '20px', textAlign: 'left' }}>
              <div style={{ fontSize: '15px', fontWeight: 'bold', color: 'var(--royal-gold)', marginBottom: '6px' }}>
                👤 Contact Person: Trupeshbhai Joshi
              </div>
              <div style={{ fontSize: '13px', color: 'var(--text-main)', marginBottom: '4px' }}>
                🏪 <strong>Shop Name:</strong> Pankaj Pan Cornar
              </div>
              <div style={{ fontSize: '13px', color: 'var(--text-main)', marginBottom: '4px' }}>
                📞 <strong>Mobile Number:</strong> <a href="tel:9824884683" style={{ color: 'var(--royal-gold)', fontWeight: 'bold', textDecoration: 'underline' }}>+91 9824884683</a>
              </div>
              <div style={{ fontSize: '13px', color: 'var(--text-main)', marginBottom: '4px' }}>
                💬 <strong>WhatsApp Number:</strong> <a href="https://wa.me/919824884683" target="_blank" rel="noopener noreferrer" style={{ color: '#25D366', fontWeight: 'bold', textDecoration: 'underline' }}>+91 9824884683</a>
              </div>
              <div style={{ fontSize: '13px', color: 'var(--text-main)', marginBottom: '4px' }}>
                📍 <strong>Address:</strong> Haveli Chok - Dindayal Chok, Botad, Gujarat (364710)
              </div>
              <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                🕒 <strong>Express Delivery:</strong> 9:00 AM – 11:30 PM (Daily)
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px' }}>
              <a
                href="tel:9824884683"
                className="button"
                style={{ background: 'linear-gradient(135deg, #2e7d32 0%, #1b5e20 100%)', color: '#fff', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '14px', fontSize: '16px', fontWeight: 'bold', borderRadius: '10px' }}
              >
                📞 Call Trupeshbhai Joshi (+91 9824884683)
              </a>

              <a
                href={`https://wa.me/919824884683?text=${encodeURIComponent("Hello Trupeshbhai, I have a query regarding my Paan order on Pankaj Pan Cornar app.")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="button"
                style={{ background: '#25D366', color: '#fff', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '14px', fontSize: '16px', fontWeight: 'bold', borderRadius: '10px' }}
              >
                💬 WhatsApp Trupeshbhai on 9824884683
              </a>
            </div>

            <button
              type="button"
              className="button button-secondary"
              style={{ width: '100%', padding: '10px' }}
              onClick={() => setShowHelpModal(false)}
            >
              Close ✕
            </button>
          </div>
        </div>
      )}

      {/* Floating Help Button for Buyers */}
      {!isPortalView && (
        <button
          type="button"
          onClick={() => setShowHelpModal(true)}
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            zIndex: 1100,
            background: 'linear-gradient(135deg, #0d422d 0%, #062c1d 100%)',
            color: 'var(--royal-gold)',
            border: '2px solid var(--royal-gold)',
            borderRadius: '30px',
            padding: '10px 18px',
            fontWeight: 'bold',
            fontSize: '14px',
            boxShadow: '0 8px 25px rgba(0, 0, 0, 0.5), 0 0 15px rgba(229, 193, 88, 0.3)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer'
          }}
          aria-label="Buyer Help Support"
        >
          <span style={{ fontSize: '18px' }}>📞</span> Buyer Help
        </button>
      )}

      {!isPortalView && (
        <footer className="footer">
          <div className="footer-grid">
            <div className="footer-col">
              <h4>🍃 Pankaj Paan Parlour</h4>
              <p>pankaj pan [haveli chok -dindayal chok Botad.]</p>
            </div>
            <div className="footer-col">
              <h4>Quick Links</h4>
              <Link to="/products">Browse Menu</Link>
              <Link to="/orders">Track Order</Link>
              <Link to="/login">Customer Login</Link>
            </div>
            <div className="footer-col">
              <h4>Supported Delivery PINs</h4>
              <p>📍 364710 (Botad, Gujarat)</p>
              <p>⚡ Express 30-Minute Home Delivery</p>
            </div>
            <div className="footer-col">
              <h4>Contact Us</h4>
              <p>📞 Phone: +91 9842884683</p>
              <p>✉️ Email: rudrajoshi651@gmail.com</p>
              <p>⏰ Hours: 10:00 AM - 09:30 PM Daily</p>
            </div>
          </div>
          <div className="footer-bottom">
            &copy; {new Date().getFullYear()} Pankaj Paan Parlour. All rights reserved. Made for authentic taste.
          </div>
        </footer>
      )}

      {/* Mobile Bottom Navigation Dock */}
      {!isPortalView && (
        <div className="mobile-bottom-nav">
          <Link to="/" className={`mobile-nav-item ${location.pathname === '/' ? 'active' : ''}`} onClick={closeMenu}>
            <span className="mobile-nav-icon">🏠</span>
            <span>Home</span>
          </Link>
          <Link to="/products" className={`mobile-nav-item ${location.pathname === '/products' ? 'active' : ''}`} onClick={closeMenu}>
            <span className="mobile-nav-icon">🍃</span>
            <span>Menu</span>
          </Link>
          <Link to="/cart" className={`mobile-nav-item ${location.pathname === '/cart' ? 'active' : ''}`} onClick={closeMenu} style={{ position: 'relative' }}>
            <span className="mobile-nav-icon">🛒</span>
            <span>Cart</span>
            {cartCount > 0 && <span className="mobile-cart-badge">{cartCount}</span>}
          </Link>
          <Link to="/orders" className={`mobile-nav-item ${location.pathname === '/orders' ? 'active' : ''}`} onClick={closeMenu}>
            <span className="mobile-nav-icon">📋</span>
            <span>Orders</span>
          </Link>
          <button
            type="button"
            className="mobile-nav-item"
            style={{ background: 'none', border: 'none', cursor: 'pointer' }}
            onClick={() => { closeMenu(); setShowHelpModal(true); }}
          >
            <span className="mobile-nav-icon">📞</span>
            <span>Support</span>
          </button>
          {user ? (
            <button
              type="button"
              className="mobile-nav-item"
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ff4d4d' }}
              onClick={logout}
            >
              <span className="mobile-nav-icon">🚩</span>
              <span>Logout</span>
            </button>
          ) : (
            <Link to="/login" className={`mobile-nav-item ${location.pathname === '/login' ? 'active' : ''}`} onClick={closeMenu}>
              <span className="mobile-nav-icon">🔑</span>
              <span>Login</span>
            </Link>
          )}
        </div>
      )}
    </>
  );
}


function Home({ shopStatus }) {
  const navigate = useNavigate();
  const [pin, setPin] = useState('');
  const [pinStatus, setPinStatus] = useState('');
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [totalProductsCount, setTotalProductsCount] = useState(0);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [featuredError, setFeaturedError] = useState('');

  const validPins = ['364710'];

  async function loadFeaturedProducts() {
    setFeaturedLoading(true);
    setFeaturedError('');
    try {
      const { data } = await api.get('/products');
      const items = Array.isArray(data) ? data.map(mapApiProduct) : [];
      setTotalProductsCount(items.length);
      setFeaturedProducts(items.slice(0, 3));
    } catch (err) {
      setFeaturedError(err.userMessage || 'Unable to load specialties right now.');
    } finally {
      setFeaturedLoading(false);
    }
  }

  useEffect(() => {
    loadFeaturedProducts();
  }, []);

  function checkDelivery(e) {
    e.preventDefault();
    if (validPins.includes(pin.trim())) {
      setPinStatus('✅ Great news! Instant 30-minute home delivery is available in Botad (PIN 364710).');
    } else {
      setPinStatus('❌ Service is not available for this PIN code. Delivery is only available in Botad (PIN: 364710).');
    }
  }

  return (
    <>
      <section className="hero-container">
        <img src="/images/hero_banner.png" alt="Pankaj Paan Parlour Banner" className="hero-banner-img" />
        <div className="hero-overlay">
          {/* LIVE SHOP STATUS CARD ON HOME HERO */}
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: shopStatus === 'CLOSED' ? 'rgba(217, 56, 56, 0.25)' : 'rgba(76, 175, 80, 0.25)',
            border: `1px solid ${shopStatus === 'CLOSED' ? '#ff4d4d' : '#4caf50'}`,
            padding: '6px 14px',
            borderRadius: '30px',
            marginBottom: '14px',
            fontSize: '13px',
            fontWeight: 'bold',
            color: shopStatus === 'CLOSED' ? '#ff8a8a' : '#4caf50',
            backdropFilter: 'blur(8px)'
          }}>
            <span style={{
              width: '9px',
              height: '9px',
              borderRadius: '50%',
              background: shopStatus === 'CLOSED' ? '#ff4d4d' : '#4caf50',
              boxShadow: shopStatus === 'CLOSED' ? '0 0 10px #ff4d4d' : '0 0 10px #4caf50'
            }}></span>
            {shopStatus === 'CLOSED' ? '🔴 STORE IS CURRENTLY CLOSED (Orders Paused)' : '🟢 STORE IS OPEN & ACCEPTING ORDERS (Botad Express)'}
          </div>

          <div className="hero-badge">🌿 100% Organic Betel Leaves & Pankaj Special Gulkand</div>
          <h1 className="hero-title">Authentic Pankaj Paan,<br />Delivered Fresh to Your Door</h1>
          <p className="hero-subtitle">
            Experience handcrafted Meetha Paan, Belgian Chocolate Paan, and exotic Fire Paan prepared fresh under hygienic conditions.
          </p>
          <div className="hero-actions">
            <Link to="/products" className="button">
              <span>View Full Menu & Order</span> ➔
            </Link>
            <a href="#delivery-check" className="button button-secondary">Check Delivery Area</a>
          </div>
        </div>
      </section>


      {/* Feature Highlights Bar */}
      <div className="features-grid">
        <div className="feature-box">
          <div className="feature-icon">🌿</div>
          <div className="feature-text">
            <h4>Fresh Organic Leaves</h4>
            <p>Handpicked premium betel leaves washed & sanitized.</p>
          </div>
        </div>
        <div className="feature-box">
          <div className="feature-icon">⚡</div>
          <div className="feature-text">
            <h4>30-Min Fast Delivery</h4>
            <p>Hot/cold temperature sealed protective packaging.</p>
          </div>
        </div>
        <div className="feature-box">
          <div className="feature-icon">👑</div>
          <div className="feature-text">
            <h4>Royal Gulkand & Spices</h4>
            <p>Authentic saffron, pure silver vark & Gulkand.</p>
          </div>
        </div>
        <div className="feature-box">
          <div className="feature-icon">💵</div>
          <div className="feature-text">
            <h4>Cash on Delivery</h4>
            <p>Pay conveniently when your order arrives.</p>
          </div>
        </div>
      </div>

      {/* PIN Eligibility Checker */}
      <div id="delivery-check" className="pin-checker-card">
        <div style={{ fontSize: '28px' }}>📍</div>
        <div style={{ flex: 1 }}>
          <h4 style={{ marginBottom: '4px', fontSize: '18px' }}>Check Instant Home Delivery Availability</h4>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Enter your 6-digit postal PIN code to confirm express delivery slot</p>
        </div>
        <form onSubmit={checkDelivery} style={{ display: 'flex', gap: '10px', width: '100%', maxWidth: '360px' }}>
          <input
            type="text"
            placeholder="e.g. 364710"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            maxLength={6}
          />
          <button type="submit" className="button button-outline-gold" style={{ whiteSpace: 'nowrap' }}>Check PIN</button>
        </form>
      </div>

      {pinStatus && <div className="notice" style={{ marginBottom: '40px' }}>{pinStatus}</div>}

      {/* Best Sellers Showcase */}
      <div style={{ marginBottom: '40px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ fontSize: '32px', color: 'var(--royal-gold)' }}>Pankaj Signature Specialties</h2>
          <p style={{ color: 'var(--text-muted)' }}>Our customer favorite handcrafted paan creations</p>
        </div>
        <Link to="/products" className="button button-secondary" style={{ padding: '8px 20px', fontSize: '14px' }}>
          View All Items{totalProductsCount > 0 ? ` (${totalProductsCount})` : ''}
        </Link>
      </div>

      {featuredLoading ? (
        <div className="notice" style={{ textAlign: 'center', marginBottom: '30px' }}>
          ⏳ Loading fresh menu specialties from server...
        </div>
      ) : featuredError ? (
        <div className="notice" style={{ textAlign: 'center', marginBottom: '30px' }}>
          ⚠️ {featuredError}{' '}
          <button type="button" className="button button-outline-gold" style={{ marginLeft: '10px', padding: '6px 14px', fontSize: '13px' }} onClick={loadFeaturedProducts}>
            Retry
          </button>
        </div>
      ) : (
        <div className="grid">
          {featuredProducts.map((p) => (
            <div className="product-card" key={p.id}>
              <div className="product-img-wrapper">
                <img src={p.image} alt={p.name} onError={handleImageError} />
                <span className="product-tag">{p.tag}</span>
              </div>
              <div className="product-content">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <span style={{ fontSize: '12px', color: 'var(--royal-gold)', fontWeight: '600' }}>{p.category}</span>
                  <span style={{ fontSize: '13px', color: '#ffc107' }}>⭐ {p.rating}</span>
                </div>
                <h3 className="product-title">{p.name}</h3>
                <p className="product-desc">{p.description}</p>
                <div className="product-footer">
                  <span className="product-price">₹{p.price.toFixed(2)}</span>
                  <button className="button" style={{ padding: '8px 16px', fontSize: '13px' }} onClick={() => navigate('/products')}>
                    Order Now
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function Auth({ mode }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [regStep, setRegStep] = useState(1);
  const [regOtp, setRegOtp] = useState('');
  const [regMsg, setRegMsg] = useState('');
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetStep, setResetStep] = useState(1);
  const [resetMsg, setResetMsg] = useState('');
  const [resetErr, setResetErr] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [lockedUntil, setLockedUntil] = useState(null);
  const [lockSecondsLeft, setLockSecondsLeft] = useState(0);

  useEffect(() => {
    if (!lockedUntil) {
      setLockSecondsLeft(0);
      return;
    }
    const updateCountdown = () => {
      const diff = Math.ceil((lockedUntil - Date.now()) / 1000);
      if (diff <= 0) {
        setLockedUntil(null);
        setLockSecondsLeft(0);
        setMessage('');
      } else {
        setLockSecondsLeft(diff);
      }
    };
    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);
    return () => clearInterval(timer);
  }, [lockedUntil]);

  useEffect(() => {
    setMessage('');
    setRegStep(1);
    setRegOtp('');
    setRegMsg('');
  }, [mode]);

  async function handleSendRegisterOtp(e) {
    if (e) e.preventDefault();
    if (!form.name || !form.email || !form.password) {
      setMessage('Name, email, and password are required.');
      return;
    }
    if (form.password.length < 6) {
      setMessage('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    setMessage('');
    setRegMsg('');
    try {
      const { data } = await api.post('/auth/send-register-otp', { email: form.email, name: form.name });
      setRegStep(2);
      setRegMsg(data.message || 'OTP verification code sent to your email address.');
    } catch (err) {
      const errMsg = err.response?.data?.message || err.message || 'Failed to send verification code. Please check your email.';
      setMessage(errMsg);
    } finally {
      setLoading(false);
    }
  }

  async function handleSendResetOtp(e) {
    e.preventDefault();
    if (!resetEmail || !resetEmail.includes('@')) {
      setResetErr('Please enter a valid email address.');
      return;
    }
    setResetLoading(true);
    setResetErr('');
    setResetMsg('');
    try {
      const { data } = await api.post('/auth/forgot-password', { email: resetEmail });
      setResetMsg(data.message || 'OTP verification code sent to your email!');
      setResetStep(2);
    } catch (err) {
      const errMsg = err.response?.data?.message || err.response?.data?.error || (err.response?.status === 404 ? 'No account registered with this email address.' : err.message || 'Failed to send OTP code.');
      setResetErr(errMsg);
    } finally {
      setResetLoading(false);
    }
  }

  async function handleVerifyResetOtp(e) {
    e.preventDefault();
    if (!resetOtp) {
      setResetErr('Please enter the 6-digit OTP code.');
      return;
    }
    if (!resetNewPassword || resetNewPassword.length < 6) {
      setResetErr('New password must be at least 6 characters.');
      return;
    }
    setResetLoading(true);
    setResetErr('');
    setResetMsg('');
    try {
      const { data } = await api.post('/auth/reset-password', {
        email: resetEmail,
        otp: resetOtp,
        newPassword: resetNewPassword
      });
      alert(data.message || 'Password reset successfully! You can now log in.');
      setShowResetModal(false);
    } catch (err) {
      const errMsg = err.response?.data?.message || err.response?.data?.error || (err.response?.status === 404 ? 'User not found. Please try again.' : err.message || 'Failed to reset password.');
      setResetErr(errMsg);
    } finally {
      setResetLoading(false);
    }
  }

  async function submit(e) {
    e.preventDefault();
    if (mode === 'register' && regStep === 1) {
      return handleSendRegisterOtp(e);
    }

    setLoading(true);
    setMessage('');
    try {
      const url = mode === 'login' ? '/auth/login' : '/auth/register';
      const payload = mode === 'login' ? form : { ...form, otp: regOtp };
      const { data } = await api.post(url, payload);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      window.dispatchEvent(new Event('storage'));
      if (data.user?.role === 'seller') navigate('/seller');
      else if (data.user?.role === 'delivery') navigate('/delivery');
      else if (data.user?.role === 'admin') navigate('/admin');
      else navigate('/');
    } catch (err) {
      const defaultMsg = mode === 'login'
        ? 'Authentication failed. Please check credentials.'
        : 'Registration failed. Please check your OTP code or try again.';
      if (err.response?.status === 429 && err.response?.data?.lockedUntil) {
        setLockedUntil(err.response.data.lockedUntil);
      }
      setMessage(err.response?.data?.message || err.message || defaultMsg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: '440px', margin: '40px auto' }}>
      <div className="card" style={{ position: 'relative' }}>
        <h2 className="form-title">
          {mode === 'login' ? 'Welcome Back' : (regStep === 1 ? 'Create Royal Account' : 'Verify Your Email')}
        </h2>
        <p style={{ textAlign: 'center', color: 'var(--text-muted)', marginBottom: '20px', fontSize: '14px' }}>
          {mode === 'login'
            ? 'Log in to order your favorite paan and track orders.'
            : (regStep === 1
              ? 'Register to enjoy fast home delivery.'
              : `We sent a 6-digit verification code to ${form.email}`)}
        </p>

        {regMsg && (
          <div style={{
            background: 'rgba(5, 150, 105, 0.12)',
            border: '1px solid rgba(5, 150, 105, 0.3)',
            color: '#047857',
            padding: '12px 14px',
            borderRadius: '8px',
            fontSize: '13px',
            marginBottom: '16px',
            textAlign: 'center'
          }}>
            {regMsg}
          </div>
        )}

        <form onSubmit={submit} autoComplete="off">
          {mode === 'register' ? (
            regStep === 1 ? (
              <>
                <input
                  className="input-field"
                  placeholder="Full Name"
                  autoComplete="new-password"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
                <input
                  className="input-field"
                  placeholder="Phone Number (e.g. 9904266899)"
                  autoComplete="new-password"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
                <input
                  className="input-field"
                  type="email"
                  placeholder="Email Address"
                  autoComplete="new-password"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
                <input
                  className="input-field"
                  type="password"
                  placeholder="Password (min 6 chars)"
                  autoComplete="new-password"
                  required
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
                <button className="button" style={{ width: '100%', marginTop: '12px' }} disabled={loading}>
                  {loading ? 'Sending OTP Code...' : 'Send Verification OTP'}
                </button>
              </>
            ) : (
              <>
                <div style={{ textAlign: 'center', marginBottom: '14px' }}>
                  <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                    Registering as <strong>{form.name}</strong> ({form.email})
                  </span>
                </div>
                <input
                  className="input-field"
                  placeholder="Enter 6-Digit Verification OTP"
                  required
                  maxLength={6}
                  value={regOtp}
                  onChange={(e) => setRegOtp(e.target.value)}
                  style={{ textAlign: 'center', fontSize: '20px', letterSpacing: '6px', fontWeight: 'bold' }}
                />
                <button className="button" style={{ width: '100%', marginTop: '12px' }} disabled={loading}>
                  {loading ? 'Verifying & Registering...' : 'Verify OTP & Create Account'}
                </button>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '12px', fontSize: '13px' }}>
                  <button
                    type="button"
                    onClick={() => { setRegStep(1); setMessage(''); }}
                    style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', textDecoration: 'underline' }}
                  >
                    ← Edit Registration Details
                  </button>
                  <button
                    type="button"
                    onClick={handleSendRegisterOtp}
                    disabled={loading}
                    style={{ background: 'none', border: 'none', color: 'var(--royal-gold)', cursor: 'pointer', textDecoration: 'underline' }}
                  >
                    Resend OTP
                  </button>
                </div>
              </>
            )
          ) : (
            <>
              <input
                className="input-field"
                type="text"
                placeholder="Email or Login ID"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
              <input
                className="input-field"
                type="password"
                placeholder="Password"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <div style={{ textAlign: 'right', marginTop: '6px', marginBottom: '10px' }}>
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(form.email || '');
                    setResetStep(1);
                    setResetErr('');
                    setResetMsg('');
                    setShowResetModal(true);
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--royal-gold)',
                    cursor: 'pointer',
                    fontSize: '13px',
                    fontWeight: '500',
                    textDecoration: 'underline'
                  }}
                >
                  Forgot Password?
                </button>
              </div>
              <button className="button" style={{ width: '100%', marginTop: '4px' }} disabled={loading || lockSecondsLeft > 0}>
                {lockSecondsLeft > 0
                  ? `Locked (${Math.floor(lockSecondsLeft / 60)}m ${lockSecondsLeft % 60}s)`
                  : loading
                    ? 'Please wait...'
                    : 'Sign In'}
              </button>
            </>
          )}
        </form>

        {message && <div className="error" style={{ marginTop: '14px' }}>{message}</div>}

        <div style={{ marginTop: '24px', textAlign: 'center', fontSize: '14px', color: 'var(--text-muted)' }}>
          {mode === 'login' ? (
            <>Don't have an account? <Link to="/register" style={{ color: 'var(--royal-gold)', fontWeight: '600' }}>Register now</Link></>
          ) : (
            <>Already registered? <Link to="/login" style={{ color: 'var(--royal-gold)', fontWeight: '600' }}>Sign In</Link></>
          )}
        </div>
      </div>


      {/* Password Reset Modal */}
      {showResetModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(8px)',
          zIndex: 2000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div style={{
            background: 'var(--card-bg, #1a2232)',
            color: 'var(--text-main, #fff)',
            borderRadius: '20px',
            maxWidth: '420px',
            width: '100%',
            padding: '28px 24px',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.6)',
            position: 'relative',
            border: '1px solid var(--royal-gold, #d4af37)'
          }}>
            <button
              onClick={() => setShowResetModal(false)}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                background: 'none',
                border: 'none',
                fontSize: '20px',
                cursor: 'pointer',
                color: 'var(--text-muted)'
              }}
            >
              ✕
            </button>

            <h3 style={{ color: 'var(--royal-gold, #d4af37)', marginTop: 0, marginBottom: '8px' }}>
              🔑 Reset Password
            </h3>

            {resetErr && <div className="error" style={{ marginBottom: '12px' }}>{resetErr}</div>}
            {resetMsg && <div style={{ background: 'rgba(46,125,50,0.2)', color: '#2e7d32', padding: '10px', borderRadius: '8px', marginBottom: '12px', fontSize: '13px' }}>{resetMsg}</div>}

            {resetStep === 1 ? (
              <form onSubmit={handleSendResetOtp}>
                <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '14px' }}>
                  Enter your registered email address. We will send a 6-digit OTP verification code to reset your password.
                </p>
                <input
                  className="input-field"
                  type="email"
                  placeholder="Email Address"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  style={{ marginBottom: '16px', width: '100%' }}
                />
                <button className="button" style={{ width: '100%' }} disabled={resetLoading}>
                  {resetLoading ? 'Sending OTP...' : 'Send OTP Code'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyResetOtp}>
                <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '14px' }}>
                  OTP code sent to {resetEmail}. Enter the code and your new password below.
                </p>
                <input
                  className="input-field"
                  type="text"
                  placeholder="6-Digit OTP Code"
                  required
                  maxLength={6}
                  value={resetOtp}
                  onChange={(e) => setResetOtp(e.target.value)}
                  style={{ marginBottom: '12px', width: '100%' }}
                />
                <input
                  className="input-field"
                  type="password"
                  placeholder="New Password (min 6 chars)"
                  required
                  value={resetNewPassword}
                  onChange={(e) => setResetNewPassword(e.target.value)}
                  style={{ marginBottom: '16px', width: '100%' }}
                />
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button type="button" className="button button-outline-gold" style={{ flex: 1 }} onClick={() => setResetStep(1)}>
                    Resend OTP
                  </button>
                  <button className="button" style={{ flex: 2 }} disabled={resetLoading}>
                    {resetLoading ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}


function Products({ fetchCart, shopStatus }) {
  const [dbProducts, setDbProducts] = useState([]);
  const [customProducts, setCustomProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');

  async function fetchProducts(isInitial = false) {
    if (isInitial) {
      setLoading(true);
    }
    try {
      const stored = JSON.parse(localStorage.getItem('custom_products') || '[]');
      setCustomProducts(Array.isArray(stored) ? stored : []);
    } catch (e) { }

    try {
      const r = await api.get('/products');
      if (Array.isArray(r.data)) {
        setDbProducts(r.data);
      }
      setLoadError('');
    } catch (err) {
      setLoadError(err.userMessage || 'Unable to load menu from the server. Please retry.');
    } finally {
      if (isInitial) {
        setLoading(false);
      }
    }
  }

  // Live Auto-polling for new menu additions every 3s
  useEffect(() => {
    fetchProducts(true);
    const interval = setInterval(() => fetchProducts(false), 3000);
    function handleStorage(e) {
      if (e.key === 'custom_products') fetchProducts(false);
    }
    window.addEventListener('storage', handleStorage);
    return () => {
      clearInterval(interval);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const allSellerItems = [
    ...customProducts.map((cp) => mapApiProduct(cp)),
    ...dbProducts.map((p) => mapApiProduct(p))
  ];

  const displayProducts = [];
  const namesSeen = new Set();
  for (const item of allSellerItems) {
    const key = String(item.name || '').toLowerCase();
    if (key && !namesSeen.has(key)) {
      namesSeen.add(key);
      displayProducts.push(item);
    }
  }

  const categories = [
    'All',
    ...Array.from(new Set(displayProducts.map((p) => p.category).filter(Boolean)))
  ];

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [modalActiveImg, setModalActiveImg] = useState('');

  const filteredProducts = displayProducts.filter((p) => {
    const matchesCat = activeCategory === 'All' || p.category === activeCategory;
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.description.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  function add(product, e) {
    if (e) e.stopPropagation();
    if (shopStatus === 'CLOSED') {
      setMessage('🔴 Shop is currently CLOSED. Orders are paused.');
      setTimeout(() => setMessage(''), 3000);
      return;
    }

    // 1. Instant local cart update (0ms latency UI response)
    try {
      const guestCart = JSON.parse(localStorage.getItem('guest_cart') || '[]');
      const idx = guestCart.findIndex((i) => i.id === product.id || i.name === product.name);
      if (idx >= 0) {
        guestCart[idx].quantity = (guestCart[idx].quantity || 1) + 1;
      } else {
        guestCart.push({ ...product, quantity: 1 });
      }
      localStorage.setItem('guest_cart', JSON.stringify(guestCart));
    } catch (err) { }

    setMessage(`✅ "${product.name}" added to cart!`);
    if (fetchCart) fetchCart();

    // 2. Non-blocking backend API sync if token exists
    if (localStorage.getItem('token')) {
      api.post('/cart', { product_id: product.id, quantity: 1 }).catch(() => { });
    }

    setTimeout(() => setMessage(''), 3000);
  }

  function addAllItemsToCart() {
    if (shopStatus === 'CLOSED') {
      setMessage('🔴 Shop is currently CLOSED. Orders are paused.');
      setTimeout(() => setMessage(''), 3000);
      return;
    }

    try {
      const guestCart = JSON.parse(localStorage.getItem('guest_cart') || '[]');
      const cartMap = new Map();
      guestCart.forEach((item) => {
        if (item && (item.id || item.name)) {
          cartMap.set(item.id || item.name, { ...item });
        }
      });

      displayProducts.forEach((p) => {
        const key = p.id || p.name;
        if (cartMap.has(key)) {
          const existing = cartMap.get(key);
          existing.quantity = (existing.quantity || 1) + 1;
        } else {
          cartMap.set(key, { ...p, quantity: 1 });
        }

        if (localStorage.getItem('token') && p.id) {
          api.post('/cart', { product_id: p.id, quantity: 1 }).catch(() => { });
        }
      });

      const updatedGuestCart = Array.from(cartMap.values());
      localStorage.setItem('guest_cart', JSON.stringify(updatedGuestCart));
      setMessage(`⚡ Automatically added ALL ${displayProducts.length} menu items to cart!`);
      if (fetchCart) fetchCart();
    } catch (err) {
      setMessage('Could not add items to cart.');
    }
    setTimeout(() => setMessage(''), 3500);
  }

  return (
    <>
      <div className="catalog-header">
        <div className="catalog-title-row">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: '36px', color: 'var(--royal-gold)', margin: 0 }}>Our Royal Menu</h1>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '12px',
                fontWeight: 'bold',
                padding: '4px 12px',
                borderRadius: '20px',
                background: shopStatus === 'CLOSED' ? 'rgba(217, 56, 56, 0.2)' : 'rgba(76, 175, 80, 0.2)',
                color: shopStatus === 'CLOSED' ? '#ff8a8a' : '#4caf50',
                border: `1px solid ${shopStatus === 'CLOSED' ? '#d93838' : '#4caf50'}`
              }}>
                <span style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: shopStatus === 'CLOSED' ? '#d93838' : '#4caf50',
                  display: 'inline-block'
                }}></span>
                {shopStatus === 'CLOSED' ? '🔴 STORE CLOSED' : '🟢 STORE OPEN'}
              </span>
            </div>
            <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Explore our range of authentic fresh paan & sweet refreshers</p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="button button-outline-gold"
              disabled={shopStatus === 'CLOSED'}
              style={{
                padding: '8px 16px',
                fontSize: '13px',
                fontWeight: 'bold',
                background: 'rgba(229,193,88,0.15)',
                borderColor: 'var(--royal-gold)',
                color: 'var(--royal-gold)'
              }}
              onClick={addAllItemsToCart}
            >
              ⚡ Add All Menu Items to Cart
            </button>
            <div className="search-box">
              <span className="search-icon">🔍</span>
              <input
                type="text"
                placeholder="Search Paan or flavours..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="categories">
          {categories.map((c) => (
            <button
              key={c}
              className={`chip ${activeCategory === c ? 'active' : ''}`}
              onClick={() => setActiveCategory(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {message && <div className="notice" style={{ marginBottom: '20px' }}>{message}</div>}

      {loadError && (
        <div className="notice" style={{ marginBottom: '20px', textAlign: 'center' }}>
          ⚠️ {loadError}{' '}
          <button
            type="button"
            className="button button-outline-gold"
            style={{ marginLeft: '10px', padding: '6px 14px', fontSize: '13px' }}
            onClick={() => fetchProducts(true)}
          >
            Retry
          </button>
        </div>
      )}

      {loading && displayProducts.length === 0 ? (
        <div className="notice" style={{ textAlign: 'center', marginBottom: '30px' }}>
          ⏳ Loading fresh menu from server...
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="notice" style={{ textAlign: 'center', marginBottom: '30px' }}>
          No menu items matched your filter.
        </div>
      ) : (
      <div className="grid">
        {filteredProducts.map((p) => (
          <div
            className="product-card"
            key={p.id}
            style={{ cursor: 'pointer', transition: 'transform 0.2s ease, box-shadow 0.2s ease' }}
            onClick={() => {
              setSelectedProduct(p);
              setModalActiveImg(p.image_url || p.image);
            }}
          >
            <div className="product-img-wrapper">
              <img src={p.image} alt={p.name} onError={handleImageError} />
              <span className="product-tag">{p.tag || 'Fresh'}</span>
            </div>
            <div className="product-content">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '12px', color: 'var(--royal-gold)', fontWeight: '600' }}>{p.category}</span>
                <span style={{ fontSize: '13px', color: '#ffc107' }}>⭐ {p.rating || 5.0}</span>
              </div>
              <h3 className="product-title">{p.name}</h3>
              <p className="product-desc">{p.description}</p>
              <div className="product-footer">
                <span className="product-price">₹{Number(p.price).toFixed(2)}</span>
                <button
                  className="button"
                  disabled={shopStatus === 'CLOSED'}
                  style={{
                    padding: '8px 18px',
                    fontSize: '13px',
                    opacity: shopStatus === 'CLOSED' ? 0.6 : 1,
                    background: shopStatus === 'CLOSED' ? '#555' : undefined,
                    cursor: shopStatus === 'CLOSED' ? 'not-allowed' : 'pointer'
                  }}
                  onClick={(e) => add(p, e)}
                >
                  {shopStatus === 'CLOSED' ? '🔒 Shop Closed' : '+ Add to Cart'}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
      )}

      {/* Interactive Product Detail Quick View Modal */}
      {selectedProduct && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.85)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 1000,
            padding: '20px'
          }}
          onClick={() => setSelectedProduct(null)}
        >
          <div
            className="card"
            style={{
              maxWidth: '520px',
              width: '100%',
              border: '2px solid var(--royal-gold)',
              boxShadow: '0 0 40px rgba(229,193,88,0.3)',
              position: 'relative'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              style={{
                position: 'absolute',
                top: '14px',
                right: '16px',
                background: 'none',
                border: 'none',
                color: '#fff',
                fontSize: '20px',
                cursor: 'pointer'
              }}
              onClick={() => setSelectedProduct(null)}
            >
              ✕
            </button>

            <div style={{ textAlign: 'center', marginBottom: '16px' }}>
              <img
                src={modalActiveImg || selectedProduct.image_url || selectedProduct.image || FALLBACK_PRODUCT_IMAGE}
                alt={selectedProduct.name}
                onError={handleImageError}
                style={{ width: '100%', height: '220px', objectFit: 'cover', borderRadius: '12px', marginBottom: '10px', border: '2px solid var(--royal-gold)' }}
              />

              {/* Multiple Product Photos Gallery Thumbnails */}
              {selectedProduct.images && selectedProduct.images.length > 1 && (
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', marginBottom: '12px', overflowX: 'auto', padding: '4px' }}>
                  {selectedProduct.images.map((img, idx) => (
                    <img
                      key={idx}
                      src={img}
                      alt={`${selectedProduct.name} view ${idx + 1}`}
                      onClick={() => setModalActiveImg(img)}
                      style={{
                        width: '52px',
                        height: '52px',
                        borderRadius: '8px',
                        objectFit: 'cover',
                        cursor: 'pointer',
                        border: (modalActiveImg || selectedProduct.image_url || selectedProduct.image) === img ? '2px solid var(--royal-gold)' : '1px solid var(--border-color)',
                        boxShadow: (modalActiveImg || selectedProduct.image_url || selectedProduct.image) === img ? '0 0 10px rgba(229,193,88,0.5)' : 'none'
                      }}
                    />
                  ))}
                </div>
              )}
              <span className="product-tag" style={{ position: 'static', display: 'inline-block', marginBottom: '8px' }}>
                {selectedProduct.category}
              </span>
              <h2 style={{ fontSize: '26px', color: 'var(--royal-gold)', marginBottom: '8px' }}>{selectedProduct.name}</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '14px', lineHeight: '1.5', marginBottom: '16px' }}>
                {selectedProduct.description}
              </p>
              <div style={{ fontSize: '24px', fontWeight: 'bold', color: 'var(--royal-gold)', marginBottom: '20px' }}>
                ₹{Number(selectedProduct.price).toFixed(2)}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                className="button"
                style={{ flex: 1 }}
                onClick={(e) => {
                  add(selectedProduct, e);
                  setSelectedProduct(null);
                }}
              >
                + Add to Cart (₹{Number(selectedProduct.price).toFixed(2)})
              </button>
              <button
                className="button button-outline-gold"
                onClick={() => setSelectedProduct(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Cart({ fetchCart }) {

  const [items, setItems] = useState([]);
  const navigate = useNavigate();


  async function load() {
    let guestItems = [];
    try {
      guestItems = JSON.parse(localStorage.getItem('guest_cart') || '[]');
      if (!Array.isArray(guestItems)) guestItems = [];
    } catch (e) {
      guestItems = [];
    }

    let apiItems = [];
    if (localStorage.getItem('token')) {
      try {
        const { data } = await api.get('/cart');
        if (Array.isArray(data)) {
          apiItems = data;
        }
      } catch (err) { }
    }

    const itemMap = new Map();
    [...guestItems, ...apiItems].forEach((item) => {
      if (!item) return;
      const key = item.id || item.product_id || item.name;
      if (!key) return;
      if (itemMap.has(key)) {
        const existing = itemMap.get(key);
        existing.quantity = (existing.quantity || 1) + (item.quantity || 1);
      } else {
        itemMap.set(key, { ...item, quantity: item.quantity || 1 });
      }
    });

    const combined = Array.from(itemMap.values());
    setItems(combined);
    if (fetchCart) fetchCart();
  }

  useEffect(() => {
    load();
  }, []);

  async function remove(id, name, productId) {
    const targetName = name || '';
    const targetId = id;
    const targetProductId = productId || targetId;

    // 1. Instantly filter out item from local state
    setItems((prev) =>
      prev.filter((item) => {
        if (targetProductId && (item.product_id === targetProductId || item.id === targetProductId)) return false;
        if (targetId && (item.id === targetId || item.product_id === targetId)) return false;
        if (targetName && item.name === targetName) return false;
        return true;
      })
    );

    // 2. Filter out item from guest_cart in localStorage
    try {
      const guestItems = JSON.parse(localStorage.getItem('guest_cart') || '[]');
      const filteredGuest = guestItems.filter((item) => {
        if (targetProductId && (item.product_id === targetProductId || item.id === targetProductId)) return false;
        if (targetId && (item.id === targetId || item.product_id === targetId)) return false;
        if (targetName && item.name === targetName) return false;
        return true;
      });
      localStorage.setItem('guest_cart', JSON.stringify(filteredGuest));
    } catch (e) { }

    // 3. Delete item from database API cart if logged in
    if (localStorage.getItem('token')) {
      try {
        const delId = targetProductId || targetId;
        if (delId) await api.delete(`/cart/${delId}`);
      } catch (err) { }
    }

    // 4. Immediately trigger navbar cart badge update
    if (fetchCart) fetchCart();
  }

  function updateQty(id, name, delta, productId) {
    const targetName = name || '';
    const targetId = id;
    const targetProductId = productId || targetId;

    let targetItem = items.find((item) =>
      (targetProductId && (item.product_id === targetProductId || item.id === targetProductId)) ||
      (targetId && (item.id === targetId || item.product_id === targetId)) ||
      (targetName && item.name === targetName)
    );
    if (!targetItem) return;

    const newQty = (targetItem.quantity || 1) + delta;
    if (newQty <= 0) {
      remove(targetId, targetName, targetProductId);
      return;
    }

    // Update state
    setItems((prev) =>
      prev.map((item) => {
        if (
          (targetProductId && (item.product_id === targetProductId || item.id === targetProductId)) ||
          (targetId && (item.id === targetId || item.product_id === targetId)) ||
          (targetName && item.name === targetName)
        ) {
          return { ...item, quantity: newQty };
        }
        return item;
      })
    );

    // Update guest_cart in localStorage
    try {
      const guestItems = JSON.parse(localStorage.getItem('guest_cart') || '[]');
      const updatedGuest = guestItems.map((item) => {
        if (
          (targetProductId && (item.product_id === targetProductId || item.id === targetProductId)) ||
          (targetId && (item.id === targetId || item.product_id === targetId)) ||
          (targetName && item.name === targetName)
        ) {
          return { ...item, quantity: newQty };
        }
        return item;
      });
      localStorage.setItem('guest_cart', JSON.stringify(updatedGuest));
    } catch (e) { }

    // Update server cart if logged in
    const pId = targetProductId || targetItem.product_id || targetId;
    if (localStorage.getItem('token') && pId) {
      api.post('/cart', { product_id: pId, quantity: delta }).catch(() => { });
    }

    if (fetchCart) fetchCart();
  }

  async function clearAll() {
    setItems([]);
    localStorage.removeItem('guest_cart');
    if (localStorage.getItem('token')) {
      try {
        await api.delete('/cart/clear/all');
      } catch (e) { }
    }
    if (fetchCart) fetchCart();
  }

  async function addAllSampleItems() {
    try {
      let dbProds = [];
      try {
        const { data } = await api.get('/products');
        if (Array.isArray(data)) dbProds = data;
      } catch (e) { }

      const allProds = dbProds.map((p) => ({
        id: p.id,
        name: p.name,
        price: Number(p.price) || 50,
        image_url: p.image_url || FALLBACK_PRODUCT_IMAGE
      }));

      const itemMap = new Map();
      items.forEach((i) => {
        const k = i.id || i.product_id || i.name;
        if (k) itemMap.set(k, { ...i });
      });

      allProds.forEach((p) => {
        const k = p.id || p.name;
        if (itemMap.has(k)) {
          const existing = itemMap.get(k);
          existing.quantity = (existing.quantity || 1) + 1;
        } else {
          itemMap.set(k, { ...p, quantity: 1 });
        }
        if (localStorage.getItem('token') && p.id) {
          api.post('/cart', { product_id: p.id, quantity: 1 }).catch(() => { });
        }
      });

      const updated = Array.from(itemMap.values());
      setItems(updated);
      localStorage.setItem('guest_cart', JSON.stringify(updated));
      if (fetchCart) fetchCart();
    } catch (err) { }
  }

  const rawTotal = items.reduce((s, i) => s + Number(i.price) * i.quantity, 0);
  const deliveryFee = rawTotal > 0 ? 30 : 0;
  const finalTotal = rawTotal + deliveryFee;

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', paddingBottom: '60px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '36px', color: 'var(--royal-gold)', marginBottom: '4px' }}>Your Shopping Cart</h1>
          <p style={{ color: 'var(--text-muted)' }}>Review items before placing your delivery order</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="button button-outline-gold"
            style={{ padding: '6px 14px', fontSize: '13px', background: 'rgba(229,193,88,0.15)', borderColor: 'var(--royal-gold)', color: 'var(--royal-gold)' }}
            onClick={addAllSampleItems}
          >
            ⚡ Add All Menu Items to Cart
          </button>
          {items.length > 0 && (
            <button
              type="button"
              className="button button-secondary"
              style={{ padding: '6px 14px', fontSize: '13px', color: '#ff4d4d', borderColor: 'rgba(255,77,77,0.4)', background: 'rgba(217,56,56,0.15)' }}
              onClick={clearAll}
            >
              🗑️ Clear Entire Cart
            </button>
          )}
          {items.length > 0 && (
            <div style={{ background: 'rgba(229,193,88,0.15)', border: '1px solid var(--royal-gold)', color: 'var(--royal-gold)', padding: '6px 16px', borderRadius: '20px', fontSize: '13px', fontWeight: 'bold' }}>
              🛒 Cart: {items.reduce((sum, i) => sum + Number(i.quantity || 1), 0)} Items
            </div>
          )}
        </div>
      </div>

      {!items.length ? (
        <div className="card" style={{ textAlign: 'center', padding: '60px 20px' }}>
          <div style={{ fontSize: '64px', marginBottom: '16px' }}>🍃</div>
          <h2 style={{ marginBottom: '8px' }}>Your cart is currently empty</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>Add some fresh Royal Paan items to get started!</p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <Link to="/products" className="button">Browse Menu Now</Link>
            <button
              type="button"
              className="button button-outline-gold"
              style={{ background: 'rgba(229,193,88,0.15)' }}
              onClick={addAllSampleItems}
            >
              ⚡ Automatically Add All Menu Items to Cart
            </button>
          </div>
        </div>
      ) : (
        <div className="cart-grid-container" style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: '24px', alignItems: 'start' }}>
          <div>
            {items.map((i) => {
              const pid = i.product_id || i.id;
              return (
                <div className="card cart-item-card" key={pid || i.name} style={{ display: 'flex', gap: '16px', alignItems: 'center', padding: '16px 20px', marginBottom: '16px' }}>
                  <div style={{ width: '60px', height: '60px', borderRadius: '12px', background: '#061811', overflow: 'hidden', flexShrink: 0 }}>
                    <img src={i.image_url || '/images/meetha_paan.png'} alt={i.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <div style={{ flex: 1, minWidth: '140px' }}>
                    <h4 style={{ fontSize: '17px', marginBottom: '4px' }}>{i.name}</h4>
                    <div style={{ color: 'var(--royal-gold)', fontWeight: '600', fontSize: '14px' }}>₹{Number(i.price).toFixed(2)}</div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                    <button
                      className="button button-secondary cart-qty-btn"
                      style={{ width: '28px', height: '28px', minWidth: '28px', minHeight: '28px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', borderRadius: '6px', lineHeight: 1 }}
                      onClick={() => updateQty(i.id, i.name, -1, pid)}
                    >
                      -
                    </button>
                    <span style={{ fontWeight: 'bold', fontSize: '15px', minWidth: '24px', textAlign: 'center' }}>{i.quantity}</span>
                    <button
                      className="button button-secondary cart-qty-btn"
                      style={{ width: '28px', height: '28px', minWidth: '28px', minHeight: '28px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', borderRadius: '6px', lineHeight: 1 }}
                      onClick={() => updateQty(i.id, i.name, 1, pid)}
                    >
                      +
                    </button>
                  </div>

                  <div style={{ fontSize: '17px', fontWeight: '700', color: 'var(--royal-gold)', minWidth: '80px', textAlign: 'right', flexShrink: 0 }}>
                    ₹{(Number(i.price) * i.quantity).toFixed(2)}
                  </div>

                  <button
                    className="button button-secondary"
                    style={{ padding: '6px 12px', minHeight: '32px', fontSize: '12px', color: '#ff4d4d', borderColor: 'rgba(255,77,77,0.3)', flexShrink: 0 }}
                    onClick={() => remove(i.id, i.name, pid)}
                  >
                    🗑️ Remove
                  </button>
                </div>
              );
            })}
          </div>

          <div style={{ position: 'sticky', top: '145px' }}>
            <div className="card">
              <h3 style={{ fontSize: '20px', marginBottom: '16px', color: 'var(--royal-gold)' }}>Order Summary</h3>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', fontSize: '14px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Items Subtotal</span>
                <span style={{ fontWeight: '600' }}>₹{rawTotal.toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px', fontSize: '14px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Delivery Fee</span>
                <span style={{ fontWeight: '600' }}>₹{deliveryFee.toFixed(2)}</span>
              </div>

              <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '16px', fontWeight: '600' }}>Total Amount</span>
                <span style={{ fontSize: '24px', fontWeight: '700', color: 'var(--royal-gold)', fontFamily: 'var(--font-body)' }}>
                  ₹{finalTotal.toFixed(2)}
                </span>
              </div>

              <button className="button" style={{ width: '100%' }} onClick={() => navigate('/checkout')}>
                Proceed to Checkout ➔
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Checkout({ shopStatus, cart = [], fetchCart }) {
  const userObj = JSON.parse(localStorage.getItem('user') || '{}');
  const [form, setForm] = useState({
    customer_name: '',
    phone: '',
    address_line: '',
    city: '',
    state: '',
    pincode: ''
  });
  const [paymentMethod, setPaymentMethod] = useState('COD'); // 'COD' or 'ONLINE_UPI'
  const [onlinePaidConfirmed, setOnlinePaidConfirmed] = useState(true);
  const [transactionRef, setTransactionRef] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationMsg, setLocationMsg] = useState('');
  const [checkoutItems, setCheckoutItems] = useState([]);
  const navigate = useNavigate();

  async function handleUseLiveLocation() {
    if (!navigator.geolocation) {
      setLocationMsg('❌ Geolocation is not supported by your browser.');
      return;
    }
    setLocating(true);
    setLocationMsg('📡 Detecting your live GPS location...');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&addressdetails=1`,
            { headers: { Accept: 'application/json' } }
          );
          const data = await res.json();
          const addr = data?.address || {};
          const parts = [
            addr.house_number,
            addr.road || addr.pedestrian || addr.street,
            addr.neighbourhood || addr.suburb || addr.hamlet || addr.residential
          ].filter(Boolean);
          const streetLine = parts.length
            ? parts.join(', ')
            : (data?.display_name ? data.display_name.split(',').slice(0, 3).join(',').trim() : `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);

          const detectedCity = addr.city || addr.town || addr.village || addr.state_district || addr.county || '';
          const detectedState = addr.state || '';
          const detectedPin = (addr.postcode || '').replace(/\s+/g, '');

          setForm((prev) => ({
            ...prev,
            address_line: streetLine,
            city: detectedCity || prev.city,
            state: detectedState || prev.state,
            pincode: detectedPin || prev.pincode
          }));
          const isBotadCity = detectedCity.trim().toLowerCase() === 'botad';
          const isValidPin = detectedPin === '364710';
          if (!isBotadCity || !isValidPin) {
            setLocationMsg('⚠️ Service is not available at your detected location. Delivery is only available in Botad (PIN: 364710).');
          } else {
            setLocationMsg('✅ Live address filled! Delivery available in Botad (364710).');
          }
        } catch (err) {
          setForm((prev) => ({
            ...prev,
            address_line: prev.address_line || `GPS: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`
          }));
          setLocationMsg('⚠️ Got GPS coordinates, but could not fetch street name. Please enter address manually.');
        } finally {
          setLocating(false);
        }
      },
      (err) => {
        setLocating(false);
        if (err.code === 1) {
          setLocationMsg('❌ Location permission denied. Please allow location access in your browser.');
        } else {
          setLocationMsg('❌ Could not get live location. Please enter your address manually.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }

  async function getCartItems() {
    let guestItems = [];
    try {
      guestItems = JSON.parse(localStorage.getItem('guest_cart') || '[]');
      if (!Array.isArray(guestItems)) guestItems = [];
    } catch (e) { }

    let apiItems = [];
    if (localStorage.getItem('token')) {
      try {
        const { data } = await api.get('/cart');
        if (Array.isArray(data)) apiItems = data;
      } catch (err) { }
    }

    const itemMap = new Map();
    [...guestItems, ...(cart || []), ...apiItems].forEach((i) => {
      if (!i) return;
      const key = i.id || i.product_id || i.name;
      if (!key) return;
      if (!itemMap.has(key)) {
        itemMap.set(key, {
          product_id: i.product_id || i.id,
          id: i.id || i.product_id,
          name: i.name,
          price: Number(i.price) || 0,
          quantity: i.quantity || 1,
          image_url: i.image_url || i.image || '/images/meetha_paan.png'
        });
      }
    });

    return Array.from(itemMap.values());
  }

  useEffect(() => {
    getCartItems().then((fetched) => {
      setCheckoutItems(fetched);
    });
  }, []);

  async function submit(e) {
    e.preventDefault();
    if (shopStatus === 'CLOSED') {
      setMessage('🔴 SHOP IS CLOSED by Sellers Pankajbhai Joshi / Trupeshbhai Joshi. New orders cannot be placed at this time.');
      return;
    }

    const cartItems = checkoutItems.length ? checkoutItems : await getCartItems();

    if (!cartItems.length) {
      setMessage('🛒 Your cart is empty! Please add items from our menu before placing an order.');
      return;
    }

    if (form.city.trim().toLowerCase() !== 'botad' || form.pincode.trim() !== '364710') {
      setMessage('🔴 Service is not available. Delivery is ONLY available in Botad (PIN: 364710).');
      return;
    }

    setLoading(true);

    const calculatedTotal = cartItems.reduce((sum, i) => sum + Number(i.price) * (i.quantity || 1), 0) + 30;

    const finalPayMethod = 'COD';
    const finalPayStatus = 'PENDING';
    const finalTxRef = null;

    const tempOrderId = Math.floor(100 + Math.random() * 900);
    const newOrder = {
      id: tempOrderId,
      customer_name: form.customer_name || userObj.name || 'Botad Customer',
      phone: form.phone || userObj.phone || 'Contact Not Provided',
      email: form.email || userObj.email || 'buyer@gmail.com',
      address_line: form.address_line,
      city: form.city,
      state: form.state,
      pincode: form.pincode,
      total_amount: calculatedTotal,
      items: cartItems,
      status: 'PENDING',
      payment_method: finalPayMethod,
      payment_status: finalPayStatus,
      transaction_ref: finalTxRef,
      created_at: new Date().toISOString()
    };

    let finalId = null;
    const payload = { ...form, payment_method: finalPayMethod, transaction_ref: finalTxRef, items: cartItems };

    try {
      const { data } = await api.post('/orders', payload);
      if (data && data.orderId) {
        finalId = data.orderId;
        newOrder.id = data.orderId;
      }
    } catch (err) {
      const errMsg = err.response?.data?.message || err.userMessage || 'Please login to place your order.';
      setMessage(`❌ Order failed: ${errMsg}`);
      setLoading(false);
      return;
    }

    // Clear cart & stale local order cache; live orders come from backend API
    localStorage.removeItem('guest_cart');
    localStorage.removeItem('all_placed_orders');

    if (fetchCart) fetchCart();

    setMessage(`🎉 Order #${finalId} placed successfully! Payment mode: Cash on Delivery (COD).`);

    setTimeout(() => navigate('/orders'), 1500);
    setLoading(false);
  }

  // Pre-calculate cart total for checkout bill preview
  const previewTotal = checkoutItems.length
    ? checkoutItems.reduce((sum, i) => sum + Number(i.price) * (i.quantity || 1), 0) + 30
    : 0;

  return (
    <div style={{ maxWidth: '640px', margin: '20px auto' }}>
      <div className="card">
        <h2 className="form-title">Delivery & Checkout</h2>
        <div style={{ background: 'rgba(229,193,88,0.12)', border: '1px solid var(--royal-gold)', borderRadius: '10px', padding: '8px 14px', marginBottom: '16px', textAlign: 'center', fontSize: '12px', fontWeight: 'bold', color: 'var(--royal-gold)' }}>
          📍 EXPRESS DELIVERY ZONE: Only available in Botad (PIN Code: 364710). Delivery to other areas is disabled.
        </div>
        <p style={{ textAlign: 'center', color: 'var(--text-muted)', marginBottom: '20px', fontSize: '14px' }}>
          Full Bill Amount: <strong style={{ color: '#4caf50', fontSize: '18px' }}>₹{previewTotal.toFixed(2)}</strong> (Includes ₹30 Express Delivery Fee)
        </p>

        {/* Payment Method (Cash on Delivery Only) */}
        <div style={{ marginBottom: '24px' }}>
          <label style={{ fontSize: '14px', color: 'var(--royal-gold)', fontWeight: 'bold', display: 'block', marginBottom: '10px' }}>
            💳 Payment Method:
          </label>
          <div
            style={{
              border: '2px solid var(--royal-gold)',
              background: 'rgba(229,193,88,0.15)',
              padding: '16px 20px',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '14px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div style={{ fontSize: '28px' }}>💵</div>
              <div>
                <strong style={{ display: 'block', fontSize: '15px', color: 'var(--text-main)' }}>Cash on Delivery (COD)</strong>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Pay cash to delivery rider upon drop-off in Botad</span>
              </div>
            </div>
            <span style={{ background: '#4caf50', color: '#fff', fontSize: '11px', fontWeight: 'bold', padding: '4px 10px', borderRadius: '20px' }}>
              ✓ ACTIVE
            </span>
          </div>
        </div>

        <form onSubmit={submit} autoComplete="off">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '14px' }} className="seller-grid-2col">
            <div>
              <label style={{ fontSize: '13px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Buyer Full Name</label>
              <input
                className="input-field"
                placeholder="e.g. Ramesh Patel"
                autoComplete="new-password"
                required
                value={form.customer_name}
                onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
              />
            </div>
            <div>
              <label style={{ fontSize: '13px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Buyer Phone Number</label>
              <input
                className="input-field"
                placeholder="e.g. 9876543210"
                autoComplete="new-password"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
            <label style={{ fontSize: '13px', color: 'var(--text-muted)', margin: 0 }}>Street Address / Flat No.</label>
            <button
              type="button"
              className="button button-outline-gold"
              style={{ padding: '6px 12px', fontSize: '12px' }}
              onClick={handleUseLiveLocation}
              disabled={locating}
            >
              {locating ? '📡 Detecting Location...' : '📍 Use Live Location (Auto-Fill Address)'}
            </button>
          </div>
          {locationMsg && (
            <div style={{ fontSize: '12px', marginBottom: '10px', padding: '8px 12px', borderRadius: '8px', background: locationMsg.startsWith('✅') ? 'rgba(76,175,80,0.12)' : 'rgba(212,175,55,0.12)', color: locationMsg.startsWith('✅') ? '#1b5e20' : 'var(--text-main)', border: '1px solid var(--border-color)' }}>
              {locationMsg}
            </div>
          )}
          <input
            className="input-field"
            placeholder="e.g. 102, Shivalik Heights, Main Road"
            autoComplete="new-password"
            required
            value={form.address_line}
            onChange={(e) => setForm({ ...form, address_line: e.target.value })}
          />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label style={{ fontSize: '13px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>City</label>
              <input
                className="input-field"
                placeholder="e.g. Botad"
                autoComplete="new-password"
                required
                value={form.city}
                style={{
                  borderColor: !form.city.trim() ? undefined : form.city.trim().toLowerCase() === 'botad' ? '#4caf50' : '#ff4d4d',
                  borderWidth: form.city.trim() ? '2px' : undefined
                }}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
              {form.city.trim() && form.city.trim().toLowerCase() !== 'botad' && (
                <span style={{ fontSize: '11px', color: '#c62828', fontWeight: 'bold', display: 'block', marginTop: '2px' }}>
                  ❌ Service not available outside Botad
                </span>
              )}
            </div>
            <div>
              <label style={{ fontSize: '13px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>PIN Code</label>
              <input
                className="input-field"
                placeholder="e.g. 364710"
                autoComplete="new-password"
                required
                value={form.pincode}
                style={{
                  borderColor: form.pincode.trim() === '364710' ? '#4caf50' : '#ff4d4d',
                  borderWidth: '2px'
                }}
                onChange={(e) => setForm({ ...form, pincode: e.target.value })}
              />
              <span style={{ fontSize: '11px', color: form.pincode.trim() === '364710' ? '#2e7d32' : '#c62828', fontWeight: 'bold', display: 'block', marginTop: '2px' }}>
                {form.pincode.trim() === '364710' ? '✓ Express Delivery Available (364710)' : '❌ Service is not available for this PIN code (Botad 364710 Only)'}
              </span>
            </div>
          </div>

          <label style={{ fontSize: '13px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>State</label>
          <input
            className="input-field"
            placeholder="e.g. Gujarat"
            autoComplete="new-password"
            required
            value={form.state}
            onChange={(e) => setForm({ ...form, state: e.target.value })}
          />

          {((form.city.trim() && form.city.trim().toLowerCase() !== 'botad') || (form.pincode.trim() && form.pincode.trim() !== '364710')) && (
            <div style={{ marginTop: '16px', background: 'rgba(217,56,56,0.1)', border: '1px solid #d93838', padding: '12px', borderRadius: '10px', color: '#b71c1c', textAlign: 'center', fontSize: '13px', fontWeight: 'bold' }}>
              🚫 Service is not available. Delivery is ONLY available in Botad (PIN Code: 364710).
            </div>
          )}

          <button className="button" style={{ width: '100%', marginTop: '16px', background: (form.city.trim().toLowerCase() === 'botad' && form.pincode.trim() === '364710') ? 'var(--accent-red)' : '#555', color: '#fff', fontSize: '15px', padding: '14px', cursor: (form.city.trim().toLowerCase() === 'botad' && form.pincode.trim() === '364710') ? 'pointer' : 'not-allowed' }} disabled={loading || form.city.trim().toLowerCase() !== 'botad' || form.pincode.trim() !== '364710'}>
            {loading ? 'Confirming Order...' : (form.city.trim().toLowerCase() === 'botad' && form.pincode.trim() === '364710') ? '💵 Place Cash on Delivery Order' : '🔒 Service Not Available (Botad 364710 Only)'}
          </button>
        </form>

        {message && <div className="notice" style={{ marginTop: '20px' }}>{message}</div>}
      </div>
    </div>
  );
}

function OrderTimeline({ status }) {
  const steps = [
    { key: 'PENDING', label: 'Placed' },
    { key: 'ACCEPTED', label: 'Accepted' },
    { key: 'PREPARING', label: 'Preparing Paan' },
    { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
    { key: 'DELIVERED', label: 'Delivered' }
  ];

  const currentIndex = steps.findIndex((s) => s.key === status);
  const activeIdx = currentIndex >= 0 ? currentIndex : 0;
  const progressPercent = (activeIdx / (steps.length - 1)) * 100;

  return (
    <div className="timeline-track">
      <div className="timeline-line"></div>
      <div className="timeline-line-active" style={{ width: `${progressPercent}%` }}></div>
      {steps.map((step, idx) => {
        const isDone = idx <= activeIdx;
        return (
          <div className="timeline-step" key={step.key}>
            <div className={`step-node ${isDone ? 'completed' : ''}`}>
              {isDone ? '✓' : idx + 1}
            </div>
            <span className={`step-label ${isDone ? 'active' : ''}`}>{step.label}</span>
          </div>
        );
      })}
    </div>
  );
}

function Orders() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [now, setNow] = useState(Date.now());

  async function handleRepeatOrder(order) {
    const itemsList = order.items && Array.isArray(order.items) ? order.items : [];
    if (!itemsList.length) return;

    try {
      // Add items to guest_cart in localStorage
      const existingGuest = JSON.parse(localStorage.getItem('guest_cart') || '[]');
      const updatedGuest = [...existingGuest];

      for (const item of itemsList) {
        const itemName = item.name || item.product_name || 'Royal Paan Item';
        const idx = updatedGuest.findIndex((i) => i.name === itemName || (i.id && item.id && i.id === item.id));
        if (idx >= 0) {
          updatedGuest[idx].quantity += (item.quantity || 1);
        } else {
          updatedGuest.push({
            id: item.product_id || item.id || Math.floor(Date.now() + Math.random() * 1000),
            name: itemName,
            price: Number(item.price || 60),
            quantity: item.quantity || 1,
            image_url: item.image_url || item.image || '/images/meetha_paan.png'
          });
        }
      }

      localStorage.setItem('guest_cart', JSON.stringify(updatedGuest));

      // Also try API sync if user is logged in
      for (const item of itemsList) {
        if (item.product_id) {
          try {
            await api.post('/cart/items', { product_id: item.product_id, quantity: item.quantity || 1 });
          } catch (e) { }
        }
      }
    } catch (e) { }

    alert(`🎉 Successfully added ${itemsList.length} items from Order #${order.id} back to your Shopping Cart!`);
    navigate('/cart');
  }

  // Ticker for live 2-minute cancellation window countdown
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  async function fetchOrders() {
    try {
      const { data } = await api.get('/orders/my');
      const dbOrders = Array.isArray(data) ? data : [];
      setOrders(dbOrders);
      localStorage.removeItem('all_placed_orders');
    } catch (err) {
      setOrders([]);
    }
  }

  // Real-time polling every 3 seconds & storage listener
  useEffect(() => {
    fetchOrders().finally(() => setLoading(false));
    const interval = setInterval(fetchOrders, 3000);
    function handleStorage(e) {
      if (e.key === 'all_placed_orders') fetchOrders();
    }
    window.addEventListener('storage', handleStorage);
    return () => {
      clearInterval(interval);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  async function cancelOrder(id) {
    if (!window.confirm(`Are you sure you want to cancel Order #${id}?`)) return;

    try {
      await api.patch(`/orders/${id}/status`, { status: 'CANCELLED' });
    } catch (err) { }

    try {
      const existing = JSON.parse(localStorage.getItem('all_placed_orders') || '[]');
      const updated = existing.map((o) => (o.id === id ? { ...o, status: 'CANCELLED' } : o));
      localStorage.setItem('all_placed_orders', JSON.stringify(updated));
    } catch (e) { }

    fetchOrders();
  }

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '36px', color: 'var(--royal-gold)', marginBottom: '4px' }}>My Orders</h1>
          <p style={{ color: 'var(--text-muted)' }}>Track your active paan deliveries and past orders in real time</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span className="live-pulse-badge">
            <span className="pulse-dot"></span> REAL-TIME CONNECTED
          </span>
          <button
            className="button button-outline-gold"
            style={{ padding: '6px 14px', fontSize: '12px' }}
            onClick={fetchOrders}
          >
            🔄 Refresh
          </button>
        </div>
      </div>

      {loading ? (
        <p style={{ color: 'var(--text-muted)', margin: '30px 0' }}>Connecting to live order service...</p>
      ) : !orders.length ? (
        <div className="card" style={{ textAlign: 'center', padding: '50px 20px' }}>
          <div style={{ fontSize: '48px', marginBottom: '12px' }}>📦</div>
          <h3 style={{ marginBottom: '8px' }}>No orders placed yet</h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>Place an order from our Royal Menu to test real-time tracking.</p>
          <Link to="/products" className="button">Order Paan Now</Link>
        </div>
      ) : (
        orders.map((o) => {
          const createdAt = new Date(o.created_at || Date.now()).getTime();
          const elapsedMs = now - createdAt;
          const remainingSec = Math.max(0, Math.floor((120000 - elapsedMs) / 1000));
          const canCancel = remainingSec > 0 && o.status !== 'CANCELLED' && o.status !== 'DELIVERED';

          return (
            <div className="card" key={o.id} style={{ border: o.status !== 'DELIVERED' && o.status !== 'CANCELLED' ? '1px solid var(--royal-gold)' : '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <h3 style={{ fontSize: '22px', color: 'var(--royal-gold)' }}>Order #{o.id}</h3>
                    {o.status !== 'DELIVERED' && o.status !== 'CANCELLED' && (
                      <span className="live-pulse-badge" style={{ fontSize: '11px', padding: '2px 8px' }}>
                        <span className="pulse-dot"></span> LIVE IN PROGRESS
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    Placed on {new Date(o.created_at || Date.now()).toLocaleString()}
                  </span>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontSize: '24px', fontWeight: '700', color: 'var(--royal-gold)', fontFamily: 'var(--font-body)' }}>
                    ₹{Number(o.total_amount).toFixed(2)}
                  </span>
                  <div style={{ fontSize: '12px', color: o.payment_method === 'ONLINE_UPI' ? '#4caf50' : 'var(--text-muted)', fontWeight: 'bold' }}>
                    {o.payment_method === 'ONLINE_UPI' ? '📲 ONLINE UPI PAID (8153079013)' : '💵 Cash on Delivery'}
                  </div>
                  {o.transaction_ref && (
                    <div style={{ fontSize: '11px', color: '#4caf50' }}>Ref: {o.transaction_ref}</div>
                  )}
                </div>
              </div>

              <OrderTimeline status={o.status} />

              <div style={{ background: 'rgba(20,107,58,0.07)', border: '1px solid rgba(20,107,58,0.2)', padding: '14px 18px', borderRadius: '12px', fontSize: '13px', color: 'var(--text-main)', marginTop: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <div>📍 <strong>Address:</strong> {o.address_line}, {o.city}, {o.state} - {o.pincode}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  {canCancel && (
                    <button
                      className="button button-secondary"
                      style={{ padding: '4px 12px', fontSize: '12px', color: '#ff4d4d', borderColor: 'rgba(255,77,77,0.4)' }}
                      onClick={() => cancelOrder(o.id)}
                    >
                      🚫 Cancel Order ({Math.floor(remainingSec / 60)}m {remainingSec % 60}s left)
                    </button>
                  )}
                  {!canCancel && o.status !== 'CANCELLED' && o.status !== 'DELIVERED' && (
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.05)', padding: '4px 8px', borderRadius: '6px' }}>
                      🔒 Cancellation Closed (&gt;2 mins)
                    </span>
                  )}
                  <button
                    className="button button-outline-gold"
                    style={{ padding: '4px 12px', fontSize: '12px', background: 'rgba(76,175,80,0.15)', borderColor: '#2e7d32', color: '#1b5e20' }}
                    onClick={() => handleRepeatOrder(o)}
                  >
                    🔄 Repeat Order
                  </button>
                  <button
                    className="button button-outline-gold"
                    style={{ padding: '4px 12px', fontSize: '12px' }}
                    onClick={() => setSelectedInvoice(o)}
                  >
                    🧾 View & Print GST Invoice Bill
                  </button>
                  <strong style={{ color: o.status === 'CANCELLED' ? '#c62828' : '#8C6400', fontSize: '13px', background: o.status === 'CANCELLED' ? 'rgba(255,77,77,0.15)' : 'rgba(212,175,55,0.2)', border: o.status === 'CANCELLED' ? '1px solid #ef9a9a' : '1px solid rgba(184,134,11,0.4)', padding: '4px 10px', borderRadius: '6px' }}>
                    {o.status}
                  </strong>
                </div>
              </div>
            </div>
          );
        })
      )}


      {/* GST Tax Invoice Bill Modal */}
      {selectedInvoice && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.85)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 2000,
          padding: '10px'
        }}>
          <div className="invoice-modal-card" style={{
            background: '#fff',
            color: '#111',
            width: '100%',
            maxWidth: '480px',
            maxHeight: '90vh',
            overflowY: 'auto',
            borderRadius: '16px',
            padding: '16px 14px',
            boxShadow: '0 10px 40px rgba(0,0,0,0.5)',
            fontFamily: 'system-ui, -apple-system, sans-serif',
            boxSizing: 'border-box'
          }}>
            <div style={{ textAlign: 'center', borderBottom: '2px dashed #ccc', paddingBottom: '12px', marginBottom: '12px' }}>
              <img
                src="/images/app_logo.png"
                alt="Pankaj Pan Cornar Logo"
                style={{ height: '48px', width: 'auto', borderRadius: '8px', display: 'block', margin: '0 auto 6px', border: '1px solid #062c1d' }}
              />
              <h2 style={{ margin: 0, color: '#062c1d', fontSize: '20px', fontFamily: 'serif', fontWeight: 'bold', wordBreak: 'break-word' }}>
                PANKAJ PAN CORNAR
              </h2>
              <div style={{ fontSize: '11px', color: '#062c1d', fontWeight: 'bold', marginTop: '2px' }}>
                Proprietors & Sellers: Pankajbhai Joshi & Trupeshbhai Joshi
              </div>
              <div style={{ fontSize: '10px', color: '#666', marginTop: '2px' }}>
                Haveli Chok - Dindayal Chok Botad | Phone: +91 99042 66899
              </div>
              <div style={{ marginTop: '8px', background: '#062c1d', color: '#e5c158', display: 'inline-block', padding: '4px 12px', borderRadius: '6px', fontSize: '11px', fontWeight: 'bold', letterSpacing: '0.5px' }}>
                ORDER BILL & CASH RECEIPT
              </div>
            </div>

            {/* Bill Meta Details - Responsive Grid */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '8px',
              marginBottom: '12px',
              fontSize: '11px',
              background: '#f8f9fa',
              padding: '10px',
              borderRadius: '8px',
              border: '1px solid #eee'
            }}>
              <div>
                <strong>Bill No:</strong> #BILL-{selectedInvoice.id}<br />
                <strong>Date & Time:</strong> {new Date(selectedInvoice.created_at || Date.now()).toLocaleString()}
              </div>
              <div>
                <strong>Sellers:</strong> Pankajbhai & Trupeshbhai Joshi<br />
                <strong>Status:</strong> <span style={{ color: selectedInvoice.status === 'DELIVERED' ? '#2e7d32' : '#d32f2f', fontWeight: 'bold' }}>{selectedInvoice.status}</span><br />
                <strong>Payment Mode:</strong> {selectedInvoice.payment_method === 'ONLINE_UPI' ? 'Prepaid Online UPI' : 'Cash on Delivery (COD)'}<br />
                <strong>Delivery PIN:</strong> 364710 (Botad Zone)
              </div>
            </div>

            {/* Billed To Address */}
            <div style={{
              background: '#f8f9fa',
              padding: '10px 12px',
              borderRadius: '8px',
              marginBottom: '12px',
              fontSize: '11px',
              border: '1px solid #eee',
              wordBreak: 'break-word',
              overflowWrap: 'anywhere'
            }}>
              <strong style={{ color: '#062c1d', fontSize: '12px' }}>BILLED TO:</strong><br />
              👤 Customer: <strong>{selectedInvoice.customer_name || 'Valued Guest'}</strong><br />
              📞 Buyer Phone: <strong>{selectedInvoice.phone || 'Contact Not Provided'}</strong><br />
              📍 Address: {selectedInvoice.address_line}, {selectedInvoice.city}, {selectedInvoice.state} - {selectedInvoice.pincode}
            </div>

            {/* Itemized Table - 100% Mobile Responsive */}
            <div style={{ width: '100%', overflowX: 'auto', marginBottom: '12px', borderRadius: '6px', border: '1px solid #eee' }}>
              <table style={{ width: '100%', tableLayout: 'fixed', borderCollapse: 'collapse', fontSize: '11px' }}>
                <thead>
                  <tr style={{ background: '#062c1d', color: '#fff', textAlign: 'left' }}>
                    <th style={{ padding: '6px 8px', width: '44%', wordBreak: 'break-word' }}>Item Description</th>
                    <th style={{ padding: '6px 4px', width: '12%', textAlign: 'center' }}>Qty</th>
                    <th style={{ padding: '6px 4px', width: '22%', textAlign: 'right' }}>Rate</th>
                    <th style={{ padding: '6px 8px', width: '22%', textAlign: 'right' }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {(selectedInvoice.items && selectedInvoice.items.length ? selectedInvoice.items : [
                    { name: 'Royal Shahi Meetha Paan', price: 60, quantity: 1 },
                    { name: 'Belgian Chocolate Paan', price: 80, quantity: 1 }
                  ]).map((item, idx) => (
                    <tr key={idx} style={{ background: idx % 2 === 0 ? '#fff' : '#fafafa' }}>
                      <td style={{ padding: '6px 8px', borderBottom: '1px solid #eee', wordBreak: 'break-word', fontWeight: '500' }}>{item.name}</td>
                      <td style={{ padding: '6px 4px', textAlign: 'center', borderBottom: '1px solid #eee' }}>{item.quantity || 1}</td>
                      <td style={{ padding: '6px 4px', textAlign: 'right', borderBottom: '1px solid #eee' }}>₹{Number(item.price || 60).toFixed(2)}</td>
                      <td style={{ padding: '6px 8px', textAlign: 'right', borderBottom: '1px solid #eee', fontWeight: 'bold' }}>₹{(Number(item.price || 60) * (item.quantity || 1)).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Subtotal & Total Summary */}
            <div style={{ background: '#f8f9fa', padding: '10px 12px', borderRadius: '8px', marginBottom: '14px', fontSize: '11px', border: '1px solid #eee' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                <span>Items Subtotal:</span>
                <span>₹{(Number(selectedInvoice.total_amount) > 30 ? Number(selectedInvoice.total_amount) - 30 : Number(selectedInvoice.total_amount)).toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px', color: '#666' }}>
                <span>Express Delivery Charge:</span>
                <span>₹30.00</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '2px solid #062c1d', paddingTop: '6px', marginTop: '6px', fontSize: '14px', fontWeight: 'bold' }}>
                <span>TOTAL AMOUNT DUE:</span>
                <span style={{ color: '#d93838' }}>₹{Number(selectedInvoice.total_amount).toFixed(2)}</span>
              </div>
            </div>

            {/* Responsive Action Buttons */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '8px' }}>
              <button
                style={{ padding: '10px', background: '#4caf50', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '12px', minHeight: '42px' }}
                onClick={() => {
                  const inv = selectedInvoice;
                  setSelectedInvoice(null);
                  handleRepeatOrder(inv);
                }}
              >
                🔄 Repeat Order
              </button>
              <button
                style={{ padding: '10px', background: '#062c1d', color: '#e5c158', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '12px', minHeight: '42px' }}
                onClick={() => window.print()}
              >
                🖨️ Print / Save PDF
              </button>
              <button
                style={{ padding: '10px', background: '#eee', color: '#333', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '12px', minHeight: '42px' }}
                onClick={() => setSelectedInvoice(null)}
              >
                Close ✕
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

function AdminDashboard({ user, onLogout }) {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [deliveryPartners, setDeliveryPartners] = useState([]);
  const [newProduct, setNewProduct] = useState({
    name: '',
    description: '',
    price: '',
    category_id: '',
    stock: '50',
    image_url: ''
  });
  const [newStaff, setNewStaff] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'seller'
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function load() {
    try {
      const [o, p, c, u, d] = await Promise.all([
        api.get('/orders/admin/all'),
        api.get('/products?all=true'),
        api.get('/products/categories'),
        api.get('/auth/users'),
        api.get('/orders/delivery-partners')
      ]);
      setOrders(Array.isArray(o.data) ? o.data : []);
      setProducts(Array.isArray(p.data) ? p.data : []);
      setCategories(Array.isArray(c.data) ? c.data : []);
      setUsersList(Array.isArray(u.data) ? u.data : []);
      setDeliveryPartners(Array.isArray(d.data) ? d.data : []);
      setError('');
    } catch (e) {
      setError(e.response?.data?.message || e.userMessage || 'Admin privileges required.');
    }
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, 5000);
    return () => clearInterval(interval);
  }, []);

  async function addProduct(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/products', {
        name: newProduct.name.trim(),
        description: newProduct.description.trim(),
        price: Number(newProduct.price),
        category_id: newProduct.category_id ? Number(newProduct.category_id) : null,
        stock: Number(newProduct.stock || 50),
        image_url: newProduct.image_url.trim()
      });
      setNewProduct({ name: '', description: '', price: '', category_id: '', stock: '50', image_url: '' });
      setMessage('✅ New product added successfully!');
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not add product.');
    }
  }

  async function toggleProductAvailability(p) {
    setError('');
    const nextAvail = !(p.is_available === 1 || p.is_available === true);
    try {
      await api.patch(`/products/${p.id}/stock`, {
        is_available: nextAvail,
        stock: p.stock ?? 50
      });
      setMessage(`Updated availability for "${p.name}".`);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update product.');
    }
  }

  async function updateStatus(id, status) {
    setError('');
    try {
      await api.patch(`/orders/${id}/status`, { status });
      setMessage(`Order #${id} status updated to ${status}`);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update order status.');
    }
  }

  async function assignOrderRider(id, riderId) {
    setError('');
    try {
      await api.patch(`/orders/${id}/assign`, {
        delivery_user_id: riderId ? Number(riderId) : null
      });
      setMessage(`Delivery partner updated for Order #${id}.`);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not assign delivery partner.');
    }
  }

  async function removeProduct(id) {
    setError('');
    try {
      await api.delete(`/products/${id}`);
      setMessage('Product deleted.');
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete product.');
    }
  }

  async function deleteAdminOrder(id) {
    if (!window.confirm(`🗑️ Are you sure you want to delete Order #${id} permanently?`)) return;
    setError('');
    try {
      await api.delete(`/orders/${id}`);
      setMessage(`Order #${id} deleted.`);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete order.');
    }
  }

  async function clearAllAdminOrders() {
    if (!window.confirm('💥 Are you sure you want to DELETE ALL database orders?')) return;
    setError('');
    try {
      await api.delete('/orders/admin/clear-all');
      setMessage('All database orders deleted.');
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not clear orders.');
    }
  }

  async function handleCreateStaff(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post('/auth/staff', newStaff);
      setMessage(`✅ Created ${newStaff.role} account for ${newStaff.email}`);
      setNewStaff({ name: '', email: '', password: '', phone: '', role: 'seller' });
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create staff user.');
    }
  }

  async function handleRoleChange(userId, role) {
    setError('');
    try {
      await api.patch(`/auth/users/${userId}/role`, { role });
      setMessage(`Updated user #${userId} role to ${role}.`);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update role.');
    }
  }

  const totalRevenue = orders.reduce((s, o) => s + Number(o.total_amount), 0);
  const pendingCount = orders.filter((o) => o.status !== 'DELIVERED' && o.status !== 'CANCELLED').length;

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '36px', color: 'var(--royal-gold)', marginBottom: '4px' }}>Admin Control Center</h1>
          <p style={{ color: 'var(--text-muted)' }}>
            Signed in as <strong>{user.name}</strong> ({user.email}) | Role: <strong>{user.role}</strong>
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <span className="live-pulse-badge">
            <span className="pulse-dot"></span> LIVE AUTO-POLLING ACTIVE
          </span>
          <button className="button button-secondary" style={{ padding: '6px 14px', fontSize: '12px' }} onClick={onLogout}>
            Sign Out 🔒
          </button>
        </div>
      </div>

      {message && <div className="notice" style={{ marginTop: '16px' }}>{message}</div>}
      {error && <div className="error" style={{ marginTop: '16px' }}>{error}</div>}

      {/* Admin Stats Grid */}
      <div className="stats-grid" style={{ marginTop: '20px' }}>
        <div className="stat-card">
          <div className="stat-number">₹{totalRevenue.toFixed(2)}</div>
          <div className="stat-title">Total Gross Revenue</div>
        </div>
        <div className="stat-card">
          <div className="stat-number">{orders.length}</div>
          <div className="stat-title">Total Orders Placed</div>
        </div>
        <div className="stat-card">
          <div className="stat-number">{pendingCount}</div>
          <div className="stat-title">Active Pending Orders</div>
        </div>
        <div className="stat-card">
          <div className="stat-number">{products.length}</div>
          <div className="stat-title">Catalog Products</div>
        </div>
      </div>

      <div className="admin-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        {/* Add Product Form */}
        <div className="card">
          <h2 style={{ fontSize: '20px', marginBottom: '16px', color: 'var(--royal-gold)' }}>Add New Product</h2>
          <form onSubmit={addProduct}>
            <input
              className="input-field"
              placeholder="Product Name (e.g. Kashmiri Meetha Paan)"
              required
              value={newProduct.name}
              onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
            />
            <input
              className="input-field"
              placeholder="Description"
              value={newProduct.description}
              onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <input
                className="input-field"
                type="number"
                step="0.01"
                placeholder="Price in ₹ (e.g. 70)"
                required
                value={newProduct.price}
                onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
              />
              <input
                className="input-field"
                type="number"
                min="0"
                placeholder="Stock (e.g. 50)"
                value={newProduct.stock}
                onChange={(e) => setNewProduct({ ...newProduct, stock: e.target.value })}
              />
            </div>
            <select
              className="input-field"
              style={{ background: 'var(--primary-emerald)' }}
              value={newProduct.category_id}
              onChange={(e) => setNewProduct({ ...newProduct, category_id: e.target.value })}
            >
              <option value="">Select Category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <input
              className="input-field"
              placeholder="Image URL (optional)"
              value={newProduct.image_url}
              onChange={(e) => setNewProduct({ ...newProduct, image_url: e.target.value })}
            />
            <button className="button" style={{ width: '100%' }}>Add Product to Menu</button>
          </form>
        </div>

        {/* Existing Products List */}
        <div className="card">
          <h2 style={{ fontSize: '20px', marginBottom: '16px', color: 'var(--royal-gold)' }}>Current Menu Products</h2>
          {!products.length ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>No products found in database.</p>
          ) : (
            products.map((p) => {
              const available = p.is_available === 1 || p.is_available === true;
              return (
                <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.06)', gap: '8px', flexWrap: 'wrap' }}>
                  <div>
                    <strong style={{ fontSize: '15px' }}>{p.name}</strong>
                    <div style={{ fontSize: '13px', color: 'var(--royal-gold)' }}>
                      ₹{Number(p.price).toFixed(2)} • Stock: {p.stock ?? 50}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      className="button button-outline-gold"
                      style={{ padding: '4px 10px', fontSize: '12px', color: available ? '#4caf50' : '#ff8a8a' }}
                      onClick={() => toggleProductAvailability(p)}
                    >
                      {available ? 'Available' : 'Unavailable'}
                    </button>
                    <button
                      className="button button-secondary"
                      style={{ padding: '4px 12px', fontSize: '12px', color: 'var(--accent-red)', borderColor: 'rgba(217,56,56,0.3)' }}
                      onClick={() => removeProduct(p.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Staff & Role Management */}
      <div className="admin-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginTop: '24px' }}>
        <div className="card">
          <h2 style={{ fontSize: '20px', marginBottom: '16px', color: 'var(--royal-gold)' }}>Create Staff Account</h2>
          <form onSubmit={handleCreateStaff}>
            <input
              className="input-field"
              placeholder="Staff Name"
              required
              value={newStaff.name}
              onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })}
            />
            <input
              className="input-field"
              type="text"
              placeholder="Staff Login ID or Email"
              required
              value={newStaff.email}
              onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })}
            />
            <input
              className="input-field"
              placeholder="Phone Number"
              value={newStaff.phone}
              onChange={(e) => setNewStaff({ ...newStaff, phone: e.target.value })}
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <input
                className="input-field"
                type="password"
                placeholder="Password (min 6 chars)"
                required
                value={newStaff.password}
                onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })}
              />
              <select
                className="input-field"
                style={{ background: 'var(--primary-emerald)', color: '#fff' }}
                value={newStaff.role}
                onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value })}
              >
                <option value="seller">Seller</option>
                <option value="delivery">Delivery Partner</option>
              </select>
            </div>
            <button className="button" style={{ width: '100%' }}>Create Staff User</button>
          </form>
        </div>

        <div className="card">
          <h2 style={{ fontSize: '20px', marginBottom: '16px', color: 'var(--royal-gold)' }}>Users & Roles ({usersList.length})</h2>
          {!usersList.length ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>No users found.</p>
          ) : (
            usersList.map((u) => (
              <div key={u.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid rgba(20,107,58,0.14)', gap: '8px', flexWrap: 'wrap' }}>
                <div>
                  <strong style={{ fontSize: '14px', color: 'var(--text-main)' }}>{u.name}</strong>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    ID: <strong>{u.email}</strong>
                  </div>
                  {(u.role === 'seller' || u.role === 'delivery') && u.staff_password && (
                    <div style={{ fontSize: '12px', color: '#8C6400', marginTop: '2px', background: 'rgba(212,175,55,0.15)', display: 'inline-block', padding: '2px 8px', borderRadius: '6px', border: '1px solid rgba(184,134,11,0.35)' }}>
                      🔑 Password: <strong>{u.staff_password}</strong>
                    </div>
                  )}
                </div>
                {u.email?.toLowerCase() === 'rudra' ? (
                  <span style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--royal-gold)', padding: '6px 10px', border: '1px solid var(--border-color)', borderRadius: '8px' }}>
                    Primary Admin
                  </span>
                ) : (
                  <select
                    value={u.role}
                    onChange={(e) => handleRoleChange(u.id, e.target.value)}
                    style={{
                      background: 'var(--primary-emerald)',
                      color: '#fff',
                      border: '1px solid var(--border-color)',
                      padding: '6px 10px',
                      borderRadius: '8px',
                      fontSize: '13px'
                    }}
                  >
                    <option value="customer">customer</option>
                    <option value="seller">seller</option>
                    <option value="delivery">delivery</option>
                  </select>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Orders List */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '40px 0 20px', flexWrap: 'wrap', gap: '12px' }}>
        <h2 style={{ fontSize: '24px', color: 'var(--royal-gold)', margin: 0 }}>Live Customer Orders</h2>
        <button
          className="button button-secondary"
          style={{ padding: '6px 16px', fontSize: '12px', background: 'rgba(217,56,56,0.25)', color: '#ff8a8a', border: '1px solid #ff4d4d' }}
          onClick={clearAllAdminOrders}
        >
          💥 Delete All Database Orders
        </button>
      </div>
      {!orders.length ? (
        <div className="card"><p style={{ color: 'var(--text-muted)' }}>No customer orders placed yet.</p></div>
      ) : (
        orders.map((o) => (
          <div className="card" key={o.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', border: o.status !== 'DELIVERED' ? '1px solid var(--royal-gold)' : '1px solid var(--border-color)' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                <h3 style={{ fontSize: '18px', color: 'var(--royal-gold)' }}>Order #{o.id} - {o.customer_name || 'Customer'}</h3>
                {o.status !== 'DELIVERED' && <span className="live-pulse-badge" style={{ fontSize: '11px', padding: '2px 8px' }}><span className="pulse-dot"></span> LIVE</span>}
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{o.phone || o.email} | Address: {o.address_line}, {o.city} ({o.pincode})</p>
              <strong style={{ fontSize: '15px', color: 'var(--royal-gold)' }}>₹{Number(o.total_amount).toFixed(2)} ({o.payment_method})</strong>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <select
                value={o.assigned_delivery_id || ''}
                onChange={(e) => assignOrderRider(o.id, e.target.value)}
                style={{
                  background: 'var(--primary-emerald)',
                  color: '#fff',
                  border: '1px solid var(--border-color)',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  fontSize: '13px'
                }}
              >
                <option value="">Assign Rider...</option>
                {deliveryPartners.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
              <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Status:</span>
              <select
                value={o.status}
                onChange={(e) => updateStatus(o.id, e.target.value)}
                style={{
                  background: 'var(--primary-emerald)',
                  color: 'var(--royal-gold)',
                  border: '1px solid var(--border-color)',
                  padding: '8px 14px',
                  borderRadius: '8px',
                  fontFamily: 'var(--font-body)',
                  fontSize: '14px',
                  fontWeight: '600'
                }}
              >
                {['PENDING', 'ACCEPTED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <button
                className="button button-secondary"
                style={{ padding: '6px 12px', fontSize: '12px', background: 'rgba(217,56,56,0.2)', color: '#ff4d4d', border: '1px solid #ff4d4d' }}
                onClick={() => deleteAdminOrder(o.id)}
              >
                🗑️ Delete Order
              </button>
            </div>
          </div>
        ))
      )}
    </>
  );
}

function Admin() {
  return (
    <PortalAuthGuard
      portal="admin"
      allowedRoles={['admin']}
      icon="🛡️"
      title="Admin Control Center"
      subtitle="Sign in with your authorized Administrator account"
    >
      {({ user, onLogout }) => <AdminDashboard user={user} onLogout={onLogout} />}
    </PortalAuthGuard>
  );
}

function BuyerOnlyRoute({ children }) {
  let user = null;
  try {
    user = JSON.parse(localStorage.getItem('user') || 'null');
  } catch (_) {}
  if (user?.role === 'seller') return <Navigate to="/seller" replace />;
  if (user?.role === 'delivery') return <Navigate to="/delivery" replace />;
  return children;
}

export default function App() {
  const [cartCount, setCartCount] = useState(0);
  const [shopStatus, setShopStatus] = useState(
    () => localStorage.getItem('shop_status') || 'OPEN'
  );

  async function fetchCart() {
    let guestCart = [];
    try {
      guestCart = JSON.parse(localStorage.getItem('guest_cart') || '[]');
      if (!Array.isArray(guestCart)) guestCart = [];
    } catch (e) {
      guestCart = [];
    }

    let apiItems = [];
    if (localStorage.getItem('token')) {
      try {
        const { data } = await api.get('/cart');
        if (Array.isArray(data)) apiItems = data;
      } catch (err) { }
    }

    const itemMap = new Map();
    [...guestCart, ...apiItems].forEach((item) => {
      if (!item) return;
      const key = item.product_id || item.id || item.name;
      if (!key) return;
      if (itemMap.has(key)) {
        const existing = itemMap.get(key);
        existing.quantity = (existing.quantity || 1) + (item.quantity || 1);
      } else {
        itemMap.set(key, { ...item, quantity: item.quantity || 1 });
      }
    });

    // Count total sum of all items in cart (total quantity of items)
    let totalItemsCount = 0;
    itemMap.forEach((item) => {
      totalItemsCount += Number(item.quantity || 1);
    });

    setCartCount(totalItemsCount);
  }

  useEffect(() => {
    fetchCart();

    function syncShopStatus() {
      const current = localStorage.getItem('shop_status') || 'OPEN';
      setShopStatus((prev) => (prev !== current ? current : prev));
    }

    function handleStorage(e) {
      if (e.key === 'guest_cart') fetchCart();
      if (!e || e.key === 'shop_status' || e.key === 'shop_status_ping' || !e.key) {
        syncShopStatus();
      }
    }

    const interval = setInterval(syncShopStatus, 3000);
    window.addEventListener('storage', handleStorage);
    window.addEventListener('shop_status_change', syncShopStatus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('shop_status_change', syncShopStatus);
    };
  }, []);



  return (
    <Layout cartCount={cartCount} fetchCart={fetchCart} shopStatus={shopStatus}>
      <Routes>
        <Route path="/" element={<BuyerOnlyRoute><Home shopStatus={shopStatus} /></BuyerOnlyRoute>} />

        <Route path="/products" element={<BuyerOnlyRoute><Products fetchCart={fetchCart} shopStatus={shopStatus} /></BuyerOnlyRoute>} />
        <Route path="/login" element={<Auth mode="login" />} />
        <Route path="/register" element={<Auth mode="register" />} />
        <Route path="/cart" element={<BuyerOnlyRoute><Cart fetchCart={fetchCart} /></BuyerOnlyRoute>} />
        <Route path="/checkout" element={<BuyerOnlyRoute><Checkout shopStatus={shopStatus} cart={[]} fetchCart={fetchCart} /></BuyerOnlyRoute>} />
        <Route path="/orders" element={<BuyerOnlyRoute><Orders /></BuyerOnlyRoute>} />
        <Route path="/seller" element={<SellerPortal />} />
        <Route path="/delivery" element={<DeliveryPortal />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<BuyerOnlyRoute><Home shopStatus={shopStatus} /></BuyerOnlyRoute>} />
      </Routes>
    </Layout>
  );
}




