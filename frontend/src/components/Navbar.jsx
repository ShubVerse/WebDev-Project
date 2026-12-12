import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { GraduationCap, Menu, X, ArrowRight, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAuthenticated, isAdmin, user } = useAuth();
  const navigate = useNavigate();

  const dashboardPath = isAdmin ? '/admin' : '/student';

  return (
    <header className="pub-header">
      <div className="container pub-header-inner">
        <Link to="/" className="brand-logo" onClick={() => setMobileOpen(false)}>
          <span className="brand-mark">
            <GraduationCap size={20} />
          </span>
          <span>QuizCraft</span>
        </Link>

        <nav className="pub-nav" aria-label="Main navigation">
          <NavLink to="/" end className={({ isActive }) => `pub-nav-link ${isActive ? 'active' : ''}`}>
            Home
          </NavLink>
          <NavLink to="/about" className={({ isActive }) => `pub-nav-link ${isActive ? 'active' : ''}`}>
            About
          </NavLink>
          <NavLink to="/contact" className={({ isActive }) => `pub-nav-link ${isActive ? 'active' : ''}`}>
            Contact
          </NavLink>
        </nav>

        <div className="pub-nav-actions">
          {isAuthenticated ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigate(dashboardPath)}
            >
              <LayoutDashboard size={17} />
              <span>{user?.role === 'admin' ? 'Admin Console' : 'Dashboard'}</span>
            </button>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost">
                Sign In
              </Link>
              <Link to="/register" className="btn btn-primary">
                <span>Get Started</span>
                <ArrowRight size={16} />
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="mobile-menu-btn"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {mobileOpen && (
        <div
          style={{
            background: 'var(--color-surface)',
            borderBottom: '1px solid var(--color-border)',
            padding: '16px 24px 24px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <NavLink
            to="/"
            end
            className="pub-nav-link"
            onClick={() => setMobileOpen(false)}
          >
            Home
          </NavLink>
          <NavLink
            to="/about"
            className="pub-nav-link"
            onClick={() => setMobileOpen(false)}
          >
            About
          </NavLink>
          <NavLink
            to="/contact"
            className="pub-nav-link"
            onClick={() => setMobileOpen(false)}
          >
            Contact
          </NavLink>
          <div style={{ height: 1, background: 'var(--color-border)', marginBlock: 8 }} />
          {isAuthenticated ? (
            <Link
              to={dashboardPath}
              className="btn btn-primary"
              onClick={() => setMobileOpen(false)}
            >
              Go to Dashboard
            </Link>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <Link
                to="/login"
                className="btn btn-secondary"
                onClick={() => setMobileOpen(false)}
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="btn btn-primary"
                onClick={() => setMobileOpen(false)}
              >
                Create Free Account
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
