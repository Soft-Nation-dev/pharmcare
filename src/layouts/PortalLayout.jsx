import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Activity, Boxes, Building2, CheckCircle2, ChevronDown, ChevronRight, ClipboardList, FileCheck2, Flag, LayoutDashboard, LogOut, MapPin, Menu, Search, Settings, Shield, UserRound, Users, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { initialsFor } from '../utils/format.js'

const navigation = {
  customer: [
    { label: 'Overview', path: '/', icon: LayoutDashboard },
    { label: 'Find medicine', path: '/medicines', icon: Search },
    { label: 'Compare prices', path: '/price-comparison', icon: Activity },
    { label: 'Nearby pharmacies', path: '/pharmacies', icon: MapPin },
    { label: 'My profile', path: '/profile', icon: Settings },
  ],
  pharmacy: [
    { label: 'Overview', path: '/pharmacy/dashboard', icon: LayoutDashboard },
    { label: 'Inventory', path: '/pharmacy/inventory', icon: Boxes },
    { label: 'Pharmacy profile', path: '/pharmacy/profile', icon: Building2 },
    { label: 'Verification', path: '/pharmacy/verification', icon: FileCheck2 },
  ],
  admin: [
    { label: 'Overview', path: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Registration requests', path: '/admin/requests', icon: ClipboardList },
    { label: 'Pharmacy listings', path: '/admin/pharmacies', icon: Building2 },
    { label: 'User accounts', path: '/admin/users', icon: Users },
    { label: 'Complaints & reports', path: '/admin/reports', icon: Flag },
  ],
}

const roleTitles = { customer: 'Customer space', pharmacy: 'Pharmacy portal', admin: 'Admin console' }
const publicNavigation = navigation.customer.filter(({ path }) => path !== '/profile')

export default function PortalLayout() {
  const location = useLocation()
  const { pathname } = location
  const navigate = useNavigate()
  const { user, logout: clearSession } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const [welcomeMessage, setWelcomeMessage] = useState('')
  const role = pathname.startsWith('/admin') ? 'admin' : pathname.startsWith('/pharmacy') ? 'pharmacy' : 'customer'
  const isPublicHome = role === 'customer' && pathname === '/'
  const isMedicineSearch = role === 'customer' && (pathname === '/medicines' || pathname === '/search-results')
  const isPharmacyMap = role === 'customer' && pathname === '/pharmacies'
  const isPublicHeroPage = isPublicHome || isMedicineSearch
  const isPublicImmersivePage = isPublicHeroPage || isPharmacyMap
  const displayName = user ? `${user.firstName} ${user.lastName}`.trim() : 'Guest visitor'
  const initials = initialsFor(displayName)

  useEffect(() => {
    const root = document.querySelector('.page-content')
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const selector = 'section, .medicine-tile, .pharmacy-card, .metric-card, .comparison-summary, .comparison-table-wrap, .info-panel, .verification-checks > *'
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible')
          observer.unobserve(entry.target)
        }
      })
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' })
    const register = (scope) => {
      if (scope.matches?.(selector)) {
        scope.classList.add('reveal-on-scroll')
        observer.observe(scope)
      }
      scope.querySelectorAll?.(selector).forEach((element) => {
        if (element.classList.contains('reveal-on-scroll')) return
        element.classList.add('reveal-on-scroll')
        observer.observe(element)
      })
    }
    register(root)
    const mutationObserver = new MutationObserver((records) => records.forEach((record) => record.addedNodes.forEach((node) => {
      if (node.nodeType === Node.ELEMENT_NODE) register(node)
    })))
    mutationObserver.observe(root, { childList: true, subtree: true })
    return () => {
      observer.disconnect()
      mutationObserver.disconnect()
    }
  }, [pathname])

  useEffect(() => {
    if (!menuOpen) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [menuOpen])

  useEffect(() => {
    setAccountMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!location.state?.signedIn) return undefined
    const firstName = location.state.firstName || user?.firstName || 'there'
    setWelcomeMessage(location.state.accountCreated
      ? `Welcome, ${firstName}. Your new account is active and ready to use.`
      : `Welcome back, ${firstName}. Your PharmCare account is ready.`)
    const timer = window.setTimeout(() => {
      setWelcomeMessage('')
      navigate(`${location.pathname}${location.search}${location.hash}`, { replace: true, state: null })
    }, 5200)
    return () => {
      window.clearTimeout(timer)
      setWelcomeMessage('')
    }
  }, [location.hash, location.pathname, location.search, location.state, navigate, user?.firstName])

  function dismissWelcome() {
    setWelcomeMessage('')
    navigate(`${location.pathname}${location.search}${location.hash}`, { replace: true, state: null })
  }

  function logout() {
    setAccountMenuOpen(false)
    clearSession()
    navigate(role === 'pharmacy' ? '/pharmacy/login' : role === 'admin' ? '/admin/login' : '/login', { replace: true })
  }

  return (
    <div className={`app-shell ${role === 'customer' ? 'public-shell' : ''} ${isPublicImmersivePage ? 'public-hero-shell' : ''} ${isPublicHome ? 'public-home-shell' : ''} ${isMedicineSearch ? 'public-search-shell' : ''} ${isPharmacyMap ? 'public-map-shell' : ''}`}>
      <span key={pathname} className="route-progress" aria-hidden="true" />
      {welcomeMessage && <div className="account-welcome-toast" role="status"><span><CheckCircle2 size={20} /></span><div><strong>Signed in successfully</strong><small>{welcomeMessage}</small></div><button type="button" aria-label="Dismiss welcome message" onClick={dismissWelcome}><X size={16} /></button></div>}
      {role !== 'customer' && <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
        <Link className="brand-lockup" to="/" onClick={() => setMenuOpen(false)}>
          <span className="brand-symbol"><img src={`${import.meta.env.BASE_URL}pharmcare-mark.svg`} alt="" /></span>
          <span>pharm<span>care</span><small>CARE, CLOSER</small></span>
        </Link>
        <div className="workspace-switcher">
          <span className={`workspace-icon ${role}`}><Shield size={17} /></span>
          <span><small>WORKSPACE</small><strong>{roleTitles[role]}</strong></span>
        </div>
        <div className="nav-caption">MENU</div>
        <nav className="side-nav" aria-label={`${roleTitles[role]} navigation`}>
          {navigation[role].map(({ label, path, icon: Icon, badge }) => (
            <NavLink key={path} to={path} end={path === '/'} onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Icon size={17} strokeWidth={1.8} /><span>{label}</span>{badge && <small>{badge}</small>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="support-note"><span className="support-orbit"><Activity size={17} /></span><strong>Here for your health</strong><p>Trusted local care, all in one place.</p><Link to="/pharmacies">Explore care <span>↗</span></Link></div>
          <div className="sidebar-user"><span className="avatar">{initials}</span><span><strong>{displayName}</strong><small>{user ? (role === 'admin' ? 'Administrator' : role === 'pharmacy' ? 'Pharmacy partner' : 'Personal account') : 'Browse without an account'}</small></span>{user ? <><button aria-label="Open profile" onClick={() => navigate(role === 'admin' ? '/admin/users' : role === 'pharmacy' ? '/pharmacy/profile' : '/profile')}><Settings size={16} /></button><button aria-label="Log out" onClick={logout}><LogOut size={16} /></button></> : <button aria-label="Sign in" onClick={() => navigate('/login')}><LogOut size={16} /></button>}</div>
        </div>
      </aside>}
      {role === 'customer' && <header className={`public-header ${isPublicImmersivePage ? 'hero-integrated-header' : ''}`}>
        {isPublicHome
          ? <span className="public-header-spacer" aria-hidden="true" />
          : <Link className="brand-lockup public-brand" to="/" onClick={() => setMenuOpen(false)}>
              <span className="public-brand-mark"><img src={`${import.meta.env.BASE_URL}pharmcare-mark.svg`} alt="" /></span>
              <span>pharm<span>care</span><small>THE LOCAL APOTHECARY</small></span>
            </Link>}
        <nav className={`public-nav ${menuOpen ? 'open' : ''}`} aria-label="Main navigation">
          {publicNavigation.map(({ label, path }) => <NavLink key={path} to={path} end={path === '/'} onClick={() => setMenuOpen(false)}>{label}</NavLink>)}
        </nav>
        <div className="public-actions">
          <span className="public-location"><MapPin size={15} /> Nigeria</span>
          {user ? <div className="public-account-wrap" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setAccountMenuOpen(false) }}>
            <button className="button public-account public-account-user" type="button" aria-expanded={accountMenuOpen} aria-haspopup="menu" onClick={() => setAccountMenuOpen((open) => !open)}><span className="public-account-avatar">{initials}</span><span className="public-account-copy"><small>MY ACCOUNT</small><strong>{user.firstName || displayName}</strong></span><ChevronDown size={15} /></button>
            {accountMenuOpen && <div className="public-account-menu" role="menu"><div className="public-account-identity"><span>{initials}</span><div><strong>{displayName}</strong><small>{user.email}</small></div></div><Link to="/profile" role="menuitem"><UserRound size={16} /> Profile & settings</Link><button type="button" role="menuitem" onClick={logout}><LogOut size={16} /> Sign out</button></div>}
          </div> : <Link className="button public-account" to="/login">Sign in</Link>}
          <button className="icon-button public-menu-button" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} aria-controls="pharmcare-mobile-menu" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={21} /> : <Menu size={21} />}</button>
        </div>
      </header>}
      {menuOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <div className="main-column">
        {role !== 'customer' && <header className="topbar">
          <button className="icon-button menu-button" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} aria-controls="pharmcare-mobile-menu" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={20} /> : <Menu size={20} />}</button>
          <div className="breadcrumb"><span>PharmCare</span><b>/</b><strong>{pathname === '/' ? 'Overview' : pathname.split('/').filter(Boolean).at(-1)?.replaceAll('-', ' ')}</strong></div>
          <div className="topbar-tools"><span className="location-label"><MapPin size={14} /> Nigeria</span><span className="topbar-avatar">{initials}</span></div>
        </header>}
        <main className="page-content page-transition"><Outlet /></main>
        <footer className="app-footer"><span>© 2026 PharmCare</span><span>Local care, made easier</span></footer>
      </div>
      {menuOpen && <div className="mobile-menu-backdrop" onClick={() => setMenuOpen(false)}>
        <aside id="pharmcare-mobile-menu" className="mobile-menu-drawer" aria-label="Mobile navigation" onClick={(event) => event.stopPropagation()}>
          <div className="mobile-menu-cover">
            <img className="mobile-menu-cover-art" src={`${import.meta.env.BASE_URL}pharmcare-hero-green.png`} alt="" aria-hidden="true" />
            <div className="mobile-menu-brand-row">
              <Link className="mobile-menu-brand" to="/" onClick={() => setMenuOpen(false)}>
                <img src={`${import.meta.env.BASE_URL}pharmcare-mark.svg`} alt="" />
                <span>pharm<span>care</span><small>CARE, CLOSER</small></span>
              </Link>
              <button className="mobile-menu-close" type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)}><X size={19} /></button>
            </div>
            <div className="mobile-menu-profile">
              <span className="mobile-menu-avatar">{initials}</span>
              <span className="mobile-menu-identity">
                <strong>{displayName}</strong>
                <small>{user ? roleTitles[role] : 'You are browsing as a guest'}</small>
              </span>
            </div>
          </div>
          <div className="mobile-menu-content">
            <span className="mobile-menu-label">GENERAL</span>
            <nav className="mobile-menu-links" aria-label="Main pages">
              {navigation[role].filter(({ path }) => path !== '/profile' && path !== '/pharmacy/profile').map(({ label, path, icon: Icon, badge }) => (
                <NavLink key={path} to={path} end={path === '/'} onClick={() => setMenuOpen(false)}>
                  <span className="mobile-menu-link-icon"><Icon size={18} strokeWidth={1.8} /></span>
                  <span className="mobile-menu-link-text">{label}</span>
                  {badge && <small className="mobile-menu-badge">{badge}</small>}
                  <ChevronRight className="mobile-menu-chevron" size={16} />
                </NavLink>
              ))}
            </nav>
            {navigation[role].some(({ path }) => path === '/profile' || path === '/pharmacy/profile') && <>
              <div className="mobile-menu-divider" />
              <span className="mobile-menu-label">PROFILE</span>
              <nav className="mobile-menu-links" aria-label="Profile pages">
                {navigation[role].filter(({ path }) => path === '/profile' || path === '/pharmacy/profile').map(({ label, path, icon: Icon }) => (
                  <NavLink key={path} to={path} onClick={() => setMenuOpen(false)}>
                    <span className="mobile-menu-link-icon"><Icon size={18} strokeWidth={1.8} /></span>
                    <span className="mobile-menu-link-text">{label}</span>
                    <ChevronRight className="mobile-menu-chevron" size={16} />
                  </NavLink>
                ))}
              </nav>
            </>}
          </div>
          <div className="mobile-menu-foot">
            {user
              ? <button className="mobile-menu-signout" type="button" onClick={logout}><LogOut size={17} /> Sign out</button>
              : <span className="mobile-menu-guest-note">Browsing PharmCare as a guest</span>}
            <div className="mobile-menu-cta-row">
              <Link className="mobile-menu-cta primary" to="/medicines" onClick={() => setMenuOpen(false)}>Find medicine <Search size={15} /></Link>
              <Link className="mobile-menu-cta secondary" to="/pharmacies" onClick={() => setMenuOpen(false)}>Nearby pharmacies <MapPin size={15} /></Link>
            </div>
            <small>Local care, made easier.</small>
          </div>
        </aside>
      </div>}

    </div>
  )
}
