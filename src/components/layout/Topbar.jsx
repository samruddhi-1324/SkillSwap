import { useApp } from '../../context/AppContext';
import { Avatar } from '../common/Avatar';
import { ShieldIcon } from '../common/Icons';

export function Topbar() {
  const {
    activePage,
    setActivePage,
    setProfileMode,
    currentUser,
    requests,
    logoutUser,
  } = useApp();

  const pendingIncoming = requests.filter(
    (r) => r.toUserId === currentUser.id && r.status === 'Pending Tutor Response'
  ).length;

  const isAdmin = currentUser.role === 'admin';

  const go = (page) => {
    if (page === 'profile') setProfileMode('view');
    setActivePage(page);
  };

  if (isAdmin && activePage === 'admin') {
    return (
      <header className="figma-header" style={{ padding: '0 24px' }}>
        <div className="figma-logo-wrap" style={{ cursor: 'default' }}>
          <img
            src="/assets/skillswap-logo.png"
            alt="SkillSwap"
            className="figma-logo-img"
          />
        </div>

        <div className="flex-center" style={{ gap: 12 }}>
          <span className="badge badge-blue" style={{ borderRadius: 7, padding: '5px 10px' }}>
            <ShieldIcon size={14} /> Admin
          </span>
          <strong style={{ fontSize: 13, color: 'var(--text-primary)' }}>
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

        <div
          style={{
            width: 1,
            height: 22,
            backgroundColor: 'var(--border-subtle)',
            margin: '0 6px',
          }}
        />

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
    </header>
  );
}
