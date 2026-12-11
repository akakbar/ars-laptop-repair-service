/**
 * Layout — application shell: persistent sidebar + topbar + routed outlet.
 * Responsive: sidebar collapses to an overlay below 880px (PRD UI-01/UI-02).
 */

import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Wrench,
  Package,
  Users,
  Settings as SettingsIcon,
  LogOut,
  Menu,
  X,
  Search,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import BrandLogo from './icons/BrandLogo'
import { Input } from './ui/Input'

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/repairs', label: 'Repairs', icon: Wrench, end: false },
  { to: '/inventory', label: 'Inventory', icon: Package, end: false },
  { to: '/clients', label: 'Clients', icon: Users, end: false },
  { to: '/settings', label: 'Settings', icon: SettingsIcon, end: false },
]

const TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/repairs': 'Service Queue',
  '/repairs/new': 'New Repair Job',
  '/inventory': 'Inventory',
  '/clients': 'Client Directory',
  '/settings': 'Settings',
}

export default function Layout() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [search, setSearch] = useState('')

  // Close the mobile sidebar on route change.
  useEffect(() => {
    setSidebarOpen(false)
  }, [location.pathname])

  // Global "/" hotkey focuses the search box (PRD DASH-06).
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const typing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      if (e.key === '/' && !typing) {
        e.preventDefault()
        const el = document.getElementById('global-search')
        el?.focus()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const title =
    TITLES[location.pathname] ??
    (location.pathname.startsWith('/repairs/edit/')
      ? 'Edit Repair Job'
      : location.pathname.startsWith('/invoice/')
        ? 'Invoice'
        : 'ARS')

  const onSubmitSearch = (e: React.FormEvent) => {
    e.preventDefault()
    navigate(`/repairs?search=${encodeURIComponent(search.trim())}`)
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar__brand">
          <BrandLogo size={36} />
          <div className="sidebar__brand-text">
            <strong>ARS Repair</strong>
            <span>Service Manager</span>
          </div>
          <button
            type="button"
            className="sidebar__close-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar__nav" aria-label="Main navigation">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `nav-item ${isActive ? 'active' : ''}`
              }
            >
              <Icon />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar__footer">
          <button
            className="nav-item"
            onClick={async () => {
              await logout()
              navigate('/login')
            }}
            aria-label="Logout"
          >
            <LogOut />
            Logout
          </button>
        </div>
      </aside>

      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'show' : ''}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden
      />

      <div className="main">
        <header className="topbar">
          <button
            className="topbar__menu-btn"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label="Toggle navigation menu"
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="topbar__title">{title}</div>
          <form
            onSubmit={onSubmitSearch}
            className="topbar__search flex items-center gap-2"
          >
            <div className="flex items-center gap-2 flex-1">
              <Search size={16} className="text-muted" />
              <Input
                isSearchPill
                id="global-search"
                placeholder="Search jobs…  (press /)"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Global search"
              />
            </div>
          </form>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
