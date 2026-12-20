import { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Avatar } from '../common/Avatar';
import { LogOutIcon, MenuIcon, ShieldIcon, XIcon } from '../common/Icons';

export function Topbar() {
  const {
    activePage,
    setActivePage,
    setProfileMode,
    currentUser,
    requests,
    logoutUser,
  } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);

  const pendingIncoming = requests.filter(
    (r) => r.toUserId === currentUser.id && r.status === 'Pending Tutor Response'
  ).length;

  const isAdmin = currentUser.role === 'admin';

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth > 860) setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [menuOpen]);

  const go = (page) => {
    if (page === 'profile') setProfileMode('view');
    setActivePage(page);
    setMenuOpen(false);
  };

  if (isAdmin && activePage === 'admin') {
    return (
      <header className="figma-header admin-header">
        <div className="figma-logo-wrap" style={{ cursor: 'default' }}>
          <img
            src="/assets/skillswap-logo.png"
            alt="SkillSwap"
            className="figma-logo-img"
          />
        </div>

        <div className="admin-header-right">
          <span className="badge badge-blue" style={{ borderRadius: 7, padding: '5px 10px' }}>
            <ShieldIcon size={14} /> Admin
          </span>
          <strong className="admin-header-name">
            {currentUser.name}
          </strong>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => logoutUser('login')}
          >
            Log out
          </button>
        </div>
      </header>
    );
  }

  const navItems = [
    { id: 'discovery', label: 'Find a teacher' },
    { id: 'skills', label: 'My skills' },
    { id: 'learning', label: 'Learning', badge: pendingIncoming || null },
    { id: 'sessions', label: 'Sessions' },
    { id: 'progress', label: 'Progress' },
  ];

  return (
    <>
      <header className="figma-header">
        <button
          type="button"
          className="figma-logo-wrap"
          onClick={() => go('discovery')}
        >
          <img
            src="/assets/skillswap-logo.png"
            alt="SkillSwap"
            className="figma-logo-img"
          />
        </button>

        <nav className="figma-nav-links" aria-label="Primary navigation">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`figma-nav-btn ${activePage === item.id ? 'active' : ''}`}
              onClick={() => go(item.id)}
            >
              <span>{item.label}</span>
              {item.badge ? <span className="nav-badge">{item.badge}</span> : null}
            </button>
          ))}

          <div className="nav-divider" />

          <button
            type="button"
            className={`figma-nav-btn ${activePage === 'profile' ? 'active' : ''}`}
            onClick={() => go('profile')}
            style={{ padding: '4px 8px' }}
          >
            <span>My profile</span>
            <Avatar
              name={currentUser.name}
              src={currentUser.avatarUrl}
              color={currentUser.avatarColor}
              size={32}
            />
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => logoutUser('login')}
          >
            Log out
          </button>
        </nav>

        <div className="mobile-nav-controls">
          <button
            type="button"
            onClick={() => go('profile')}
            aria-label="My profile"
            style={{
              border: activePage === 'profile' ? '2px solid var(--primary-600)' : '2px solid transparent',
              borderRadius: '9999px',
              padding: 0,
              background: 'none',
              display: 'inline-flex',
              cursor: 'pointer',
            }}
          >
            <Avatar
              name={currentUser.name}
              src={currentUser.avatarUrl}
              color={currentUser.avatarColor}
              size={34}
            />
          </button>
          <button
            type="button"
            className="mobile-menu-toggle"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <XIcon size={20} /> : <MenuIcon size={20} />}
          </button>
        </div>
      </header>

      {menuOpen && (
        <>
          <div
            className="mobile-nav-backdrop"
            onClick={() => setMenuOpen(false)}
            aria-hidden="true"
          />
          <nav className="mobile-nav-drawer" aria-label="Mobile navigation">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`mobile-nav-item ${activePage === item.id ? 'active' : ''}`}
                onClick={() => go(item.id)}
              >
                <span>{item.label}</span>
                {item.badge ? <span className="nav-badge">{item.badge}</span> : null}
              </button>
            ))}

            <div className="mobile-nav-divider" />

            <button
              type="button"
              className={`mobile-nav-item ${activePage === 'profile' ? 'active' : ''}`}
              onClick={() => go('profile')}
            >
              <span className="flex-center" style={{ gap: 10 }}>
                <Avatar
                  name={currentUser.name}
                  src={currentUser.avatarUrl}
                  color={currentUser.avatarColor}
                  size={28}
                />
                <span>My profile</span>
              </span>
            </button>

            <button
              type="button"
              className="mobile-nav-item"
              onClick={() => {
                setMenuOpen(false);
                logoutUser('login');
              }}
              style={{ color: 'var(--text-muted)' }}
            >
              <span className="flex-center" style={{ gap: 10 }}>
                <LogOutIcon size={17} />
                <span>Log out</span>
              </span>
            </button>
          </nav>
        </>
      )}
    </>
  );
}
