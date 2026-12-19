import { useCallback, useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Avatar } from '../../components/common/Avatar';
import { StarRating } from '../../components/common/StarRating';
import { EmptyState } from '../../components/common/EmptyState';
import {
  AwardIcon,
  BookOpenIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  PlusIcon,
  SearchIcon,
  ShieldIcon,
  StarIcon,
  TrashIcon,
  UsersIcon,
} from '../../components/common/Icons';
import {
  SKILL_CATEGORIES,
  SKILL_SUBCATEGORIES_BY_CATEGORY,
} from '../../data/mockData';

const ADMIN_NAV = [
  { id: 'overview', label: 'Overview', icon: ShieldIcon },
  { id: 'users', label: 'Users', icon: UsersIcon },
  { id: 'skills', label: 'Skills catalog', icon: BookOpenIcon },
  { id: 'requests', label: 'Learning requests', icon: CalendarIcon },
  { id: 'sessions', label: 'Sessions', icon: ClockIcon },
  { id: 'payments', label: 'Payments', icon: CheckCircleIcon },
  { id: 'badges', label: 'Badges', icon: AwardIcon },
  { id: 'reviews', label: 'Reviews', icon: StarIcon },
];

const BADGE_LEVEL_STYLE = {
  GOLD: { bg: '#fef3c7', color: '#92400e', label: 'Gold' },
  SILVER: { bg: '#e2e8f0', color: '#334155', label: 'Silver' },
  BRONZE: { bg: '#ffedd5', color: '#9a3412', label: 'Bronze' },
};

const REQUEST_STATUS_CLASS = {
  PENDING: 'badge-amber',
  ACCEPTED: 'badge-green',
  COMPLETED: 'badge-green',
  REJECTED: 'badge-red',
  CANCELLED: 'badge-red',
  EXPIRED: 'badge-gray',
};

const SESSION_STATUS_CLASS = {
  SCHEDULED: 'badge-blue',
  IN_PROGRESS: 'badge-amber',
  COMPLETED: 'badge-green',
  PENDING_CONFIRMATION: 'badge-amber',
  PENDING_PAYMENT: 'badge-amber',
  CANCELLED: 'badge-red',
  NO_SHOW: 'badge-red',
  EXPIRED: 'badge-gray',
};

const PAYMENT_STATUS_CLASS = {
  SUCCESS: 'badge-green',
  PENDING: 'badge-amber',
  FAILED: 'badge-red',
  CANCELLED: 'badge-red',
  REFUNDED: 'badge-gray',
};

const fmt12 = (t) => {
  if (!t) return '';
  const [hs, ms] = String(t).slice(0, 5).split(':');
  let h = Number(hs);
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${String(h).padStart(2, '0')}:${ms} ${ap}`;
};

const fmtDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? String(iso).slice(0, 10) : d.toLocaleDateString('en-CA');
};

export function AdminPage() {
  const { currentUser, apiRequest, addToast } = useApp();

  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [adminUsers, setAdminUsers] = useState([]);
  const [skillsCatalog, setSkillsCatalog] = useState([]);
  const [adminRequests, setAdminRequests] = useState([]);
  const [adminSessions, setAdminSessions] = useState([]);
  const [adminPayments, setAdminPayments] = useState([]);
  const [badgesCatalog, setBadgesCatalog] = useState([]);
  const [awardedBadges, setAwardedBadges] = useState([]);
  const [adminReviews, setAdminReviews] = useState([]);

  // Filters
  const [userSearch, setUserSearch] = useState('');
  const [skillSearch, setSkillSearch] = useState('');
  const [skillCategoryFilter, setSkillCategoryFilter] = useState('All');
  const [requestStatusFilter, setRequestStatusFilter] = useState('All');
  const [sessionStatusFilter, setSessionStatusFilter] = useState('All');

  // Create skill form
  const defaultAdminCategory = SKILL_CATEGORIES[0];
  const [newSkillCategory, setNewSkillCategory] = useState(defaultAdminCategory);
  const [newSkillCustomCategory, setNewSkillCustomCategory] = useState('');
  const [newSkillSubcategory, setNewSkillSubcategory] = useState(
    (SKILL_SUBCATEGORIES_BY_CATEGORY[defaultAdminCategory] || [])[0] || '__custom__'
  );
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillDesc, setNewSkillDesc] = useState('');
  const [skillSaving, setSkillSaving] = useState(false);

  const availableAdminSubcategories =
    newSkillCategory === '__other__'
      ? []
      : SKILL_SUBCATEGORIES_BY_CATEGORY[newSkillCategory] || [];

  // Create badge form
  const [newBadgeName, setNewBadgeName] = useState('');
  const [newBadgeDesc, setNewBadgeDesc] = useState('');
  const [badgeSaving, setBadgeSaving] = useState(false);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [
        st,
        us,
        sk,
        rq,
        se,
        py,
        bg,
        ub,
        rv,
      ] = await Promise.all([
        apiRequest('/admin/stats').catch(() => null),
        apiRequest('/admin/users').catch(() => []),
        apiRequest('/skills').catch(() => []),
        apiRequest('/admin/requests').catch(() => []),
        apiRequest('/admin/sessions').catch(() => []),
        apiRequest('/admin/payments').catch(() => []),
        apiRequest('/badges').catch(() => []),
        apiRequest('/admin/user-badges').catch(() => []),
        apiRequest('/admin/reviews').catch(() => []),
      ]);
      setStats(st);
      setAdminUsers(Array.isArray(us) ? us : []);
      setSkillsCatalog(Array.isArray(sk) ? sk : []);
      setAdminRequests(Array.isArray(rq) ? rq : []);
      setAdminSessions(Array.isArray(se) ? se : []);
      setAdminPayments(Array.isArray(py) ? py : []);
      setBadgesCatalog(Array.isArray(bg) ? bg : []);
      setAwardedBadges(Array.isArray(ub) ? ub : []);
      setAdminReviews(Array.isArray(rv) ? rv : []);
    } finally {
      setLoading(false);
    }
  }, [apiRequest]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const userNameMap = useMemo(() => {
    const map = new Map();
    adminUsers.forEach((u) => map.set(Number(u.user_id), u.name));
    return map;
  }, [adminUsers]);

  const skillNameMap = useMemo(() => {
    const map = new Map();
    skillsCatalog.forEach((s) => map.set(Number(s.skill_id), s.skill_name));
    return map;
  }, [skillsCatalog]);

  const getUserName = (id) => userNameMap.get(Number(id)) || `User #${id}`;
  const getSkillName = (id) => skillNameMap.get(Number(id)) || `Skill #${id}`;

  const filteredUsers = adminUsers.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (u.name || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.role || '').toLowerCase().includes(q)
    );
  });

  const filteredSkills = skillsCatalog.filter((s) => {
    const q = skillSearch.trim().toLowerCase();
    const matchesQ =
      !q ||
      (s.skill_name || '').toLowerCase().includes(q) ||
      (s.description || '').toLowerCase().includes(q);
    const matchesCat =
      skillCategoryFilter === 'All' || s.category === skillCategoryFilter;
    return matchesQ && matchesCat;
  });

  const filteredRequests = adminRequests.filter(
    (r) => requestStatusFilter === 'All' || r.request_status === requestStatusFilter
  );

  const filteredSessions = adminSessions.filter(
    (s) => sessionStatusFilter === 'All' || s.session_status === sessionStatusFilter
  );

  const pendingReqCount = adminRequests.filter((r) => r.request_status === 'PENDING').length;

  const handleToggleRole = async (user) => {
    const nextRole = user.role === 'ADMIN' ? 'USER' : 'ADMIN';
    try {
      await apiRequest(`/admin/users/${user.user_id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: nextRole }),
      });
      addToast(`Updated ${user.name}'s role to ${nextRole}.`);
      await loadAdminData();
    } catch (err) {
      addToast(err.message || 'Could not update role.', 'error');
    }
  };

  const handleCreateSkill = async (e) => {
    e.preventDefault();
    const resolvedCategory =
      newSkillCategory === '__other__' ? newSkillCustomCategory.trim() : newSkillCategory;
    const resolvedSkillName =
      newSkillSubcategory === '__custom__' ? newSkillName.trim() : newSkillSubcategory;
    if (!resolvedCategory) {
      addToast('Please enter a custom category name.', 'error');
      return;
    }
    if (!resolvedSkillName) {
      addToast('Please select a subcategory or enter a custom skill name.', 'error');
      return;
    }
    setSkillSaving(true);
    try {
      await apiRequest('/skills', {
        method: 'POST',
        body: JSON.stringify({
          skill_name: resolvedSkillName,
          category: resolvedCategory,
          description: newSkillDesc.trim() || null,
        }),
      });
      addToast(`Added skill "${resolvedSkillName}" to ${resolvedCategory}.`);
      setNewSkillName('');
      setNewSkillCustomCategory('');
      setNewSkillDesc('');
      await loadAdminData();
    } catch (err) {
      addToast(err.message || 'Could not add skill.', 'error');
    } finally {
      setSkillSaving(false);
    }
  };

  const handleDeleteSkill = async (skill) => {
    try {
      await apiRequest(`/skills/${skill.skill_id}`, { method: 'DELETE' });
      addToast(`Deleted "${skill.skill_name}".`);
      await loadAdminData();
    } catch (err) {
      addToast(err.message || 'Could not delete skill.', 'error');
    }
  };

  const handleCreateBadge = async (e) => {
    e.preventDefault();
    if (!newBadgeName.trim()) {
      addToast('Badge name is required.', 'error');
      return;
    }
    setBadgeSaving(true);
    try {
      await apiRequest('/badges', {
        method: 'POST',
        body: JSON.stringify({
          badge_name: newBadgeName.trim(),
          description: newBadgeDesc.trim() || null,
          points: 0,
        }),
      });
      addToast(`Created badge "${newBadgeName.trim()}".`);
      setNewBadgeName('');
      setNewBadgeDesc('');
      await loadAdminData();
    } catch (err) {
      addToast(err.message || 'Could not create badge.', 'error');
    } finally {
      setBadgeSaving(false);
    }
  };

  const handleDeleteBadge = async (badge) => {
    try {
      await apiRequest(`/badges/${badge.badge_id}`, { method: 'DELETE' });
      addToast(`Deleted badge "${badge.badge_name}".`);
      await loadAdminData();
    } catch (err) {
      addToast(err.message || 'Could not delete badge.', 'error');
    }
  };

  const totalRevenue = Number(stats?.total_revenue ?? 0);

  return (
    <div className="admin-workspace">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-label">ADMIN WORKSPACE</div>
        {ADMIN_NAV.map((item) => {
          const Icon = item.icon;
          const badgeCount =
            item.id === 'requests' ? pendingReqCount : 0;
          return (
            <button
              key={item.id}
              type="button"
              className={`admin-nav-item ${tab === item.id ? 'active' : ''}`}
              onClick={() => setTab(item.id)}
            >
              <Icon size={16} />
              <span>{item.label}</span>
              {badgeCount > 0 ? <span className="nav-badge">{badgeCount}</span> : null}
            </button>
          );
        })}
      </aside>

      <main className="admin-main">
        {/* OVERVIEW */}
        {tab === 'overview' && (
          <div className="stack-lg">
            <div className="flex-between" style={{ flexWrap: 'wrap', gap: 12 }}>
              <div>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    color: 'var(--primary-600)',
                    textTransform: 'uppercase',
                    marginBottom: 4,
                  }}
                >
                  ADMIN WORKSPACE
                </div>
                <h1 className="page-h1">Platform overview</h1>
                <p className="page-lead">
                  Live SkillSwap statistics across users, skill catalog, SWAP/PAID requests, sessions, payments, badges, and reviews.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={loadAdminData}
                disabled={loading}
              >
                {loading ? 'Refreshing...' : 'Refresh data'}
              </button>
            </div>

            <div className="grid-4">
              <div className="stat-card">
                <div className="stat-icon">
                  <UsersIcon size={17} />
                </div>
                <div className="stat-value">{stats?.total_users ?? adminUsers.length}</div>
                <div className="stat-label">Registered users</div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: 0, justifyContent: 'flex-start' }}
                  onClick={() => setTab('users')}
                >
                  Manage users →
                </button>
              </div>

              <div className="stat-card">
                <div className="stat-icon">
                  <BookOpenIcon size={17} />
                </div>
                <div className="stat-value">{stats?.total_skills ?? skillsCatalog.length}</div>
                <div className="stat-label">Catalog skills</div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: 0, justifyContent: 'flex-start' }}
                  onClick={() => setTab('skills')}
                >
                  Manage catalog →
                </button>
              </div>

              <div className="stat-card">
                <div className="stat-icon">
                  <CalendarIcon size={17} />
                </div>
                <div className="stat-value">{stats?.total_requests ?? adminRequests.length}</div>
                <div className="stat-label">
                  Requests ({stats?.swap_requests ?? 0} Swap · {stats?.paid_requests ?? 0} Paid)
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: 0, justifyContent: 'flex-start' }}
                  onClick={() => setTab('requests')}
                >
                  View requests →
                </button>
              </div>

              <div className="stat-card">
                <div className="stat-icon">
                  <CheckCircleIcon size={17} />
                </div>
                <div className="stat-value">₹{totalRevenue.toLocaleString('en-IN')}</div>
                <div className="stat-label">
                  Revenue ({stats?.successful_payments ?? 0} paid)
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: 0, justifyContent: 'flex-start' }}
                  onClick={() => setTab('payments')}
                >
                  View payments →
                </button>
              </div>
            </div>

            <div className="grid-4">
              <div className="stat-card">
                <div className="stat-value">{stats?.scheduled_sessions ?? 0}</div>
                <div className="stat-label">Scheduled sessions</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{stats?.completed_sessions ?? 0}</div>
                <div className="stat-label">Completed sessions</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{awardedBadges.length}</div>
                <div className="stat-label">Badges awarded</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{adminReviews.length}</div>
                <div className="stat-label">Submitted reviews</div>
              </div>
            </div>

            <div className="grid-2" style={{ alignItems: 'start' }}>
              <div className="card">
                <div className="flex-between" style={{ marginBottom: 12 }}>
                  <h2 className="card-title">Recent learning requests</h2>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setTab('requests')}
                  >
                    See all →
                  </button>
                </div>
                {adminRequests.length === 0 ? (
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>
                    No learning requests yet.
                  </p>
                ) : (
                  <div className="stack-sm">
                    {adminRequests.slice(0, 5).map((req) => (
                      <div
                        key={req.request_id}
                        className="flex-between"
                        style={{
                          padding: '8px 0',
                          borderBottom: '1px solid var(--border-subtle)',
                          gap: 8,
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: 13.5 }}>
                            {getSkillName(req.skill_id)}
                            {req.offered_skill_id ? ` ↔ ${getSkillName(req.offered_skill_id)}` : ''}
                          </div>
                          <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                            {getUserName(req.learner_id)} → {getUserName(req.teacher_id)}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <span className="badge badge-blue">{req.request_type}</span>
                          <span className={`badge ${REQUEST_STATUS_CLASS[req.request_status] || 'badge-gray'}`}>
                            {req.request_status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="card">
                <div className="flex-between" style={{ marginBottom: 12 }}>
                  <h2 className="card-title">Recent payments</h2>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setTab('payments')}
                  >
                    See all →
                  </button>
                </div>
                {adminPayments.length === 0 ? (
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>
                    No paid transactions yet.
                  </p>
                ) : (
                  <div className="stack-sm">
                    {adminPayments.slice(0, 5).map((p) => (
                      <div
                        key={p.payment_id}
                        className="flex-between"
                        style={{
                          padding: '8px 0',
                          borderBottom: '1px solid var(--border-subtle)',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 13.5 }}>
                            ₹{Number(p.amount).toLocaleString('en-IN')} ({p.currency})
                          </div>
                          <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                            {getUserName(p.payer_id)} → {getUserName(p.payee_id)} • {p.gateway_name}
                          </div>
                        </div>
                        <span className={`badge ${PAYMENT_STATUS_CLASS[p.payment_status] || 'badge-gray'}`}>
                          {p.payment_status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* USERS */}
        {tab === 'users' && (
          <div className="stack-lg">
            <div className="flex-between" style={{ flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h1 className="page-h1">Users ({adminUsers.length})</h1>
                <p className="page-lead">
                  View all registered users and manage administrator roles.
                </p>
              </div>
              <div style={{ position: 'relative', width: 280 }}>
                <SearchIcon
                  size={15}
                  color="var(--text-muted)"
                  style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }}
                />
                <input
                  type="text"
                  className="form-input"
                  style={{ paddingLeft: 32 }}
                  placeholder="Search by name, email, role..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Email</th>
                      <th>Location</th>
                      <th>Role</th>
                      <th>Joined</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((u) => {
                      const isSelf = String(u.user_id) === String(currentUser?.id);
                      return (
                        <tr key={u.user_id}>
                          <td>
                            <div className="flex-center" style={{ gap: 10 }}>
                              <Avatar name={u.name} size={32} />
                              <strong>{u.name}</strong>
                            </div>
                          </td>
                          <td>{u.email}</td>
                          <td>{u.location || '—'}</td>
                          <td>
                            <span className={`badge ${u.role === 'ADMIN' ? 'badge-amber' : 'badge-blue'}`}>
                              {u.role}
                            </span>
                          </td>
                          <td>{fmtDate(u.created_at)}</td>
                          <td>
                            {isSelf ? (
                              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Current admin</span>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => handleToggleRole(u)}
                              >
                                {u.role === 'ADMIN' ? 'Set as USER' : 'Make ADMIN'}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* SKILLS CATALOG */}
        {tab === 'skills' && (
          <div className="stack-lg">
            <div>
              <h1 className="page-h1">Skills catalog ({skillsCatalog.length})</h1>
              <p className="page-lead">
                Add or remove skills available in SkillSwap. Known skills are validated against their canonical category.
              </p>
            </div>

            <form className="card" onSubmit={handleCreateSkill}>
              <h2 className="card-title" style={{ marginBottom: 12 }}>Add new skill</h2>
              <div className="grid-3" style={{ gap: 12 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Category</label>
                  <select
                    className="form-select"
                    value={newSkillCategory}
                    onChange={(e) => {
                      const nextCat = e.target.value;
                      const subs =
                        nextCat === '__other__'
                          ? []
                          : SKILL_SUBCATEGORIES_BY_CATEGORY[nextCat] || [];
                      setNewSkillCategory(nextCat);
                      if (nextCat !== '__other__') setNewSkillCustomCategory('');
                      setNewSkillSubcategory(
                        nextCat === '__other__' ? '__custom__' : subs[0] || '__custom__'
                      );
                      setNewSkillName('');
                    }}
                  >
                    {SKILL_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                    <option value="__other__">Other</option>
                  </select>
                  {newSkillCategory === '__other__' && (
                    <input
                      type="text"
                      className="form-input"
                      style={{ marginTop: 8 }}
                      value={newSkillCustomCategory}
                      onChange={(e) => setNewSkillCustomCategory(e.target.value)}
                      placeholder="Enter custom category..."
                    />
                  )}
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Subcategory / Skill</label>
                  <select
                    className="form-select"
                    value={newSkillSubcategory}
                    onChange={(e) => {
                      setNewSkillSubcategory(e.target.value);
                      if (e.target.value !== '__custom__') setNewSkillName('');
                    }}
                  >
                    {availableAdminSubcategories.map((sub) => (
                      <option key={sub} value={sub}>{sub}</option>
                    ))}
                    <option value="__custom__">Other</option>
                  </select>
                  {newSkillSubcategory === '__custom__' && (
                    <input
                      type="text"
                      className="form-input"
                      style={{ marginTop: 8 }}
                      value={newSkillName}
                      onChange={(e) => setNewSkillName(e.target.value)}
                      placeholder="Enter custom skill name..."
                    />
                  )}
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Description</label>
                  <input
                    type="text"
                    className="form-input"
                    value={newSkillDesc}
                    onChange={(e) => setNewSkillDesc(e.target.value)}
                    placeholder="Short catalog description"
                  />
                </div>
              </div>
              <div style={{ marginTop: 12 }}>
                <button type="submit" className="btn btn-primary btn-sm" disabled={skillSaving}>
                  <PlusIcon size={14} /> {skillSaving ? 'Adding...' : 'Add skill'}
                </button>
              </div>
            </form>

            <div className="flex-between" style={{ flexWrap: 'wrap', gap: 10 }}>
              <input
                type="text"
                className="form-input"
                style={{ maxWidth: 280 }}
                placeholder="Search skills..."
                value={skillSearch}
                onChange={(e) => setSkillSearch(e.target.value)}
              />
              <select
                className="form-select"
                style={{ maxWidth: 220 }}
                value={skillCategoryFilter}
                onChange={(e) => setSkillCategoryFilter(e.target.value)}
              >
                <option value="All">All categories</option>
                {SKILL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Skill</th>
                      <th>Category</th>
                      <th>Description</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSkills.map((sk) => (
                      <tr key={sk.skill_id}>
                        <td>#{sk.skill_id}</td>
                        <td><strong>{sk.skill_name}</strong></td>
                        <td><span className="badge badge-blue">{sk.category || 'General'}</span></td>
                        <td style={{ color: 'var(--text-muted)', fontSize: 12.5 }}>{sk.description || '—'}</td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDeleteSkill(sk)}
                          >
                            <TrashIcon size={13} /> Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* LEARNING REQUESTS */}
        {tab === 'requests' && (
          <div className="stack-lg">
            <div className="flex-between" style={{ flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h1 className="page-h1">Learning requests ({adminRequests.length})</h1>
                <p className="page-lead">All SWAP and PAID learning requests across the platform.</p>
              </div>
              <select
                className="form-select"
                style={{ maxWidth: 190 }}
                value={requestStatusFilter}
                onChange={(e) => setRequestStatusFilter(e.target.value)}
              >
                <option value="All">All statuses</option>
                {['PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED', 'COMPLETED', 'EXPIRED'].map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>

            {filteredRequests.length === 0 ? (
              <EmptyState icon={CalendarIcon} title="No matching requests" description="No learning requests match the selected filter." />
            ) : (
              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Learner</th>
                        <th>Teacher</th>
                        <th>Skill</th>
                        <th>Type</th>
                        <th>Planned</th>
                        <th>Status</th>
                        <th>Created</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRequests.map((r) => (
                        <tr key={r.request_id}>
                          <td>#{r.request_id}</td>
                          <td>{getUserName(r.learner_id)}</td>
                          <td>{getUserName(r.teacher_id)}</td>
                          <td>
                            <strong>{getSkillName(r.skill_id)}</strong>
                            {r.offered_skill_id && (
                              <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                                {' '}↔ {getSkillName(r.offered_skill_id)}
                              </span>
                            )}
                          </td>
                          <td><span className="badge badge-blue">{r.request_type}</span></td>
                          <td>{r.planned_sessions_count || 3} sessions</td>
                          <td>
                            <span className={`badge ${REQUEST_STATUS_CLASS[r.request_status] || 'badge-gray'}`}>
                              {r.request_status}
                            </span>
                          </td>
                          <td>{fmtDate(r.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* SESSIONS */}
        {tab === 'sessions' && (
          <div className="stack-lg">
            <div className="flex-between" style={{ flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h1 className="page-h1">Sessions ({adminSessions.length})</h1>
                <p className="page-lead">Scheduled, in-progress, completed, and cancelled learning sessions.</p>
              </div>
              <select
                className="form-select"
                style={{ maxWidth: 210 }}
                value={sessionStatusFilter}
                onChange={(e) => setSessionStatusFilter(e.target.value)}
              >
                <option value="All">All statuses</option>
                {['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'PENDING_CONFIRMATION', 'PENDING_PAYMENT', 'CANCELLED', 'NO_SHOW', 'EXPIRED'].map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>

            {filteredSessions.length === 0 ? (
              <EmptyState icon={ClockIcon} title="No matching sessions" description="No learning sessions match the selected filter." />
            ) : (
              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Skill</th>
                        <th>Teacher</th>
                        <th>Learner</th>
                        <th>Date</th>
                        <th>Time</th>
                        <th>Mode</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredSessions.map((s) => (
                        <tr key={s.session_id}>
                          <td>#{s.session_id}</td>
                          <td><strong>{getSkillName(s.session_skill_id)}</strong></td>
                          <td>{getUserName(s.teacher_id)}</td>
                          <td>{getUserName(s.learner_id)}</td>
                          <td>{s.session_date}</td>
                          <td>{fmt12(s.start_time)} – {fmt12(s.end_time)}</td>
                          <td>{s.session_mode}</td>
                          <td>
                            <span className={`badge ${SESSION_STATUS_CLASS[s.session_status] || 'badge-gray'}`}>
                              {s.session_status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* PAYMENTS */}
        {tab === 'payments' && (
          <div className="stack-lg">
            <div className="flex-between" style={{ flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h1 className="page-h1">Payments &amp; Revenue</h1>
                <p className="page-lead">All paid tutoring transactions (SWAP requests never generate payments).</p>
              </div>
              <div className="card" style={{ padding: '10px 16px' }}>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Total revenue</div>
                <strong style={{ fontSize: 20 }}>₹{totalRevenue.toLocaleString('en-IN')}</strong>
              </div>
            </div>

            {adminPayments.length === 0 ? (
              <EmptyState icon={CheckCircleIcon} title="No payments yet" description="Paid tutoring checkout transactions will appear here." />
            ) : (
              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Request</th>
                        <th>Payer</th>
                        <th>Payee</th>
                        <th>Amount</th>
                        <th>Gateway</th>
                        <th>Reference</th>
                        <th>Status</th>
                        <th>Paid On</th>
                      </tr>
                    </thead>
                    <tbody>
                      {adminPayments.map((p) => (
                        <tr key={p.payment_id}>
                          <td>#{p.payment_id}</td>
                          <td>#{p.request_id}</td>
                          <td>{getUserName(p.payer_id)}</td>
                          <td>{getUserName(p.payee_id)}</td>
                          <td><strong>₹{Number(p.amount).toLocaleString('en-IN')}</strong></td>
                          <td>{p.gateway_name || '—'}</td>
                          <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{p.transaction_reference || '—'}</td>
                          <td>
                            <span className={`badge ${PAYMENT_STATUS_CLASS[p.payment_status] || 'badge-gray'}`}>
                              {p.payment_status}
                            </span>
                          </td>
                          <td>{fmtDate(p.paid_at || p.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* BADGES */}
        {tab === 'badges' && (
          <div className="stack-lg">
            <div>
              <h1 className="page-h1">Skill Badges ({badgesCatalog.length})</h1>
              <p className="page-lead">
                Manage achievement badges. Bronze, Silver, and Gold skill badges are awarded automatically when teachers confirm a learner&apos;s proficiency after completing all course sessions.
              </p>
            </div>

            <form className="card" onSubmit={handleCreateBadge}>
              <h2 className="card-title" style={{ marginBottom: 12 }}>Create custom badge</h2>
              <div className="grid-2" style={{ gap: 12 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Badge name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={newBadgeName}
                    onChange={(e) => setNewBadgeName(e.target.value)}
                    placeholder="e.g. Mentor of the Month"
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Description</label>
                  <input
                    type="text"
                    className="form-input"
                    value={newBadgeDesc}
                    onChange={(e) => setNewBadgeDesc(e.target.value)}
                    placeholder="Achievement description"
                  />
                </div>
              </div>
              <div style={{ marginTop: 12 }}>
                <button type="submit" className="btn btn-primary btn-sm" disabled={badgeSaving}>
                  <PlusIcon size={14} /> {badgeSaving ? 'Creating...' : 'Create badge'}
                </button>
              </div>
            </form>

            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Badge</th>
                      <th>Level</th>
                      <th>Description</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {badgesCatalog.map((b) => {
                      const st = b.badge_level ? BADGE_LEVEL_STYLE[b.badge_level] : null;
                      return (
                        <tr key={b.badge_id}>
                          <td><strong>{b.badge_name}</strong></td>
                          <td>
                            {st ? (
                              <span className="badge" style={{ backgroundColor: st.bg, color: st.color }}>
                                {st.label}
                              </span>
                            ) : (
                              <span className="badge badge-gray">General</span>
                            )}
                          </td>
                          <td style={{ color: 'var(--text-muted)', fontSize: 12.5 }}>{b.description || '—'}</td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeleteBadge(b)}
                            >
                              <TrashIcon size={13} /> Delete
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card">
              <h2 className="card-title" style={{ marginBottom: 12 }}>
                Awarded badges ({awardedBadges.length})
              </h2>
              {awardedBadges.length === 0 ? (
                <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>
                  No badges awarded to users yet.
                </p>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>User</th>
                        <th>Badge</th>
                        <th>Level</th>
                        <th>Verified Proficiency</th>
                        <th>Awarded On</th>
                      </tr>
                    </thead>
                    <tbody>
                      {awardedBadges.map((ub) => {
                        const st = ub.badge_level ? BADGE_LEVEL_STYLE[ub.badge_level] : null;
                        return (
                          <tr key={ub.user_badge_id}>
                            <td><strong>{ub.user_name}</strong></td>
                            <td>{ub.badge_name}</td>
                            <td>
                              {st ? (
                                <span className="badge" style={{ backgroundColor: st.bg, color: st.color }}>
                                  {st.label}
                                </span>
                              ) : '—'}
                            </td>
                            <td>{ub.achieved_proficiency || '—'}</td>
                            <td>{fmtDate(ub.awarded_at)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* REVIEWS */}
        {tab === 'reviews' && (
          <div className="stack-lg">
            <div>
              <h1 className="page-h1">Reviews ({adminReviews.length})</h1>
              <p className="page-lead">All learner feedback submitted after completed courses.</p>
            </div>

            {adminReviews.length === 0 ? (
              <EmptyState icon={StarIcon} title="No reviews yet" description="Learner reviews will appear here after completed courses are rated." />
            ) : (
              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Reviewer</th>
                        <th>Tutor Reviewed</th>
                        <th>Session</th>
                        <th>Rating</th>
                        <th>Comment</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {adminReviews.map((rev) => (
                        <tr key={rev.review_id}>
                          <td><strong>{rev.reviewer_name}</strong></td>
                          <td>{rev.reviewee_name}</td>
                          <td>#{rev.session_id}</td>
                          <td><StarRating value={rev.rating} size={13} /></td>
                          <td style={{ maxWidth: 320 }}>{rev.comment || '—'}</td>
                          <td>{fmtDate(rev.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
