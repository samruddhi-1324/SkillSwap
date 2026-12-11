import { useApp } from '../../context/AppContext';
import { Avatar } from '../common/Avatar';
import {
  AwardIcon,
  BookOpenIcon,
  CalendarIcon,
  CompassIcon,
  LogOutIcon,
  MessageSquareIcon,
  ShieldIcon,
  UserIcon,
} from '../common/Icons';

export function Sidebar() {
  const {
    activePage,
    setActivePage,
    setProfileMode,
    currentUser,
    requests,
    sessions,
    adminReports,
    logoutUser,
  } = useApp();

  const pendingIncoming = requests.filter(
    (r) => r.toUserId === currentUser.id && r.status === 'Pending'
  ).length;
  const upcomingCount = sessions.filter((s) => s.status === 'Upcoming').length;
  const openReports = adminReports.filter((r) => r.status === 'Open').length;

  const mainNav = [
    { id: 'discovery', label: 'Discover Mentors', icon: CompassIcon },
    {
      id: 'learning',
      label: 'Learning & Chat',
      icon: MessageSquareIcon,
      badge: pendingIncoming || null,
    },
    {
      id: 'sessions',
      label: 'Sessions',
      icon: CalendarIcon,
      badge: upcomingCount || null,
    },
    { id: 'skills', label: 'My Skills', icon: BookOpenIcon },
    { id: 'progress', label: 'Progress & Rewards', icon: AwardIcon },
    { id: 'profile', label: 'My Profile', icon: UserIcon },
  ];

  const handleNav = (id) => {
    if (id === 'profile') setProfileMode('view');
    setActivePage(id);
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-logo">S</div>
        <div>
          <div className="brand-name">SkillSwap</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            Peer Skill Exchange
          </div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section-label">Workspace</div>
        {mainNav.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${activePage === item.id ? 'active' : ''}`}
              onClick={() => handleNav(item.id)}
            >
              <Icon size={18} />
              <span>{item.label}</span>
              {item.badge ? <span className="nav-badge">{item.badge}</span> : null}
            </button>
          );
        })}

        <div className="nav-section-label">Administration</div>
        <button
          type="button"
          className={`nav-item ${activePage === 'admin' ? 'active' : ''}`}
          onClick={() => handleNav('admin')}
        >
          <ShieldIcon size={18} />
          <span>Admin Console</span>
          {openReports ? <span className="nav-badge">{openReports}</span> : null}
        </button>
      </nav>

      <div className="sidebar-footer">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '8px 10px',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--bg-subtle)',
            marginBottom: 8,
          }}
        >
          <Avatar name={currentUser.name} color={currentUser.avatarColor} size={34} />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              style={{
                fontWeight: 600,
                fontSize: 13,
                color: 'var(--text-primary)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {currentUser.name}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
              {currentUser.rewardPoints} pts • ★ {currentUser.rating}
            </div>
          </div>
        </div>
        <button
          type="button"
          className="nav-item"
          onClick={() => logoutUser('login')}
          style={{ color: 'var(--text-muted)' }}
        >
          <LogOutIcon size={17} />
          <span>Account / Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
