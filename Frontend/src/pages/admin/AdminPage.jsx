import { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Avatar } from '../../components/common/Avatar';
import { StarRating } from '../../components/common/StarRating';
import {
  AlertCircleIcon,
<<<<<<< HEAD
  AwardIcon,
=======
>>>>>>> origin/master
  BookOpenIcon,
  CalendarIcon,
  ClockIcon,
  SearchIcon,
  ShieldIcon,
  StarIcon,
  UsersIcon,
} from '../../components/common/Icons';
<<<<<<< HEAD
import {
  SKILL_CATEGORIES,
  SKILL_SUBCATEGORIES_BY_CATEGORY,
} from '../../data/mockData';
=======
>>>>>>> origin/master

const ADMIN_NAV = [
  { id: 'overview', label: 'Overview', icon: ShieldIcon },
  { id: 'users', label: 'Users', icon: UsersIcon },
  { id: 'skills', label: 'Skills', icon: BookOpenIcon },
<<<<<<< HEAD
  { id: 'rewards', label: 'Course rewards', icon: AwardIcon },
=======
>>>>>>> origin/master
  { id: 'requests', label: 'Learning requests', icon: CalendarIcon },
  { id: 'reports', label: 'Reports', icon: AlertCircleIcon },
  { id: 'reviews', label: 'Reviews', icon: StarIcon },
  { id: 'activity', label: 'Activity log', icon: ClockIcon },
];

export function AdminPage() {
  const {
    currentUser,
    peers,
    requests,
    reviews,
    adminReports,
    activityLog,
<<<<<<< HEAD
    courseRewardRules,
=======
>>>>>>> origin/master
    toggleUserStatus,
    updateSkillModeration,
    resolveReport,
    toggleReviewVisibility,
<<<<<<< HEAD
    updateCourseRewardRule,
    adminUpdateRequestStatus,
=======
>>>>>>> origin/master
  } = useApp();

  const [tab, setTab] = useState('overview');
  const [userSearch, setUserSearch] = useState('');
  const [requestStatusFilter, setRequestStatusFilter] = useState('All');
  const [logCategoryFilter, setLogCategoryFilter] = useState('All');
<<<<<<< HEAD
  const [rewardDrafts, setRewardDrafts] = useState({});
  const [newRewardCategory, setNewRewardCategory] = useState(SKILL_CATEGORIES[0]);
  const [newRewardCourse, setNewRewardCourse] = useState(
    (SKILL_SUBCATEGORIES_BY_CATEGORY[SKILL_CATEGORIES[0]] || [])[0] || ''
  );
  const [newRewardPoints, setNewRewardPoints] = useState(60);
=======
>>>>>>> origin/master

  const allUsers = useMemo(() => [currentUser, ...peers], [currentUser, peers]);

  const allSkills = useMemo(() => {
    const list = [];
    allUsers.forEach((user) => {
      user.skillsTeach.forEach((sk) =>
        list.push({ ...sk, ownerId: user.id, ownerName: user.name })
      );
      user.skillsLearn.forEach((sk) =>
        list.push({ ...sk, ownerId: user.id, ownerName: user.name })
      );
    });
    return list;
  }, [allUsers]);

  const openReportsCount = adminReports.filter((r) => r.status === 'Open').length;
  const flaggedReviewsCount = reviews.filter((r) => r.moderationStatus === 'Hidden').length;
  const skillsToReviewCount = allSkills.filter((s) => s.status !== 'Approved').length;
  const accountsToReviewCount = allUsers.filter((u) => u.status === 'Suspended').length;
  const pendingRequestsCount = requests.filter(
    (r) => r.status === 'Pending Tutor Response'
  ).length;

  const filteredUsers = allUsers.filter(
    (u) =>
      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase())
  );

  const filteredRequests = requests.filter(
    (r) => requestStatusFilter === 'All' || r.status === requestStatusFilter
  );

  const filteredLogs = activityLog.filter(
    (l) => logCategoryFilter === 'All' || l.category === logCategoryFilter
  );

  return (
    <div className="admin-workspace">
      {/* Figma Admin Left Sidebar */}
      <aside className="admin-sidebar">
        <div className="admin-sidebar-label">WORKSPACE</div>
        {ADMIN_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`admin-nav-item ${tab === item.id ? 'active' : ''}`}
              onClick={() => setTab(item.id)}
            >
              <Icon size={16} />
              <span>{item.label}</span>
              {item.id === 'reports' && openReportsCount > 0 ? (
                <span className="nav-badge">{openReportsCount}</span>
              ) : null}
            </button>
          );
        })}
      </aside>

      {/* Admin Main Content */}
      <main className="admin-main">
        {tab === 'overview' && (
          <div className="stack-lg">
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
                See which queues need attention and review recent administrative activity.
              </p>
            </div>

            <div className="grid-4">
              <div className="stat-card">
                <div className="stat-icon">
                  <AlertCircleIcon size={17} />
                </div>
                <div className="stat-value">{openReportsCount}</div>
                <div className="stat-label">Open reports</div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: 0, justifyContent: 'flex-start' }}
                  onClick={() => setTab('reports')}
                >
                  Open queue →
                </button>
              </div>

              <div className="stat-card">
                <div className="stat-icon">
                  <StarIcon size={17} />
                </div>
                <div className="stat-value">{flaggedReviewsCount}</div>
                <div className="stat-label">Flagged reviews</div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: 0, justifyContent: 'flex-start' }}
                  onClick={() => setTab('reviews')}
                >
                  Open queue →
                </button>
              </div>

              <div className="stat-card">
                <div className="stat-icon">
                  <BookOpenIcon size={17} />
                </div>
                <div className="stat-value">{skillsToReviewCount}</div>
                <div className="stat-label">Skills to review</div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: 0, justifyContent: 'flex-start' }}
                  onClick={() => setTab('skills')}
                >
                  Open queue →
                </button>
              </div>

              <div className="stat-card">
                <div className="stat-icon">
                  <UsersIcon size={17} />
                </div>
                <div className="stat-value">{accountsToReviewCount}</div>
                <div className="stat-label">Accounts to review</div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: 0, justifyContent: 'flex-start' }}
                  onClick={() => setTab('users')}
                >
                  Open queue →
                </button>
              </div>
            </div>

            <div className="grid-2" style={{ alignItems: 'start' }}>
              <div className="card">
                <h2 className="card-title" style={{ marginBottom: 14 }}>
                  Review queues
                </h2>
                <div className="stack-sm">
                  {[
                    {
                      title: 'Reports',
                      desc: 'Resolve safety and session issues.',
                      count: openReportsCount,
                      target: 'reports',
                      Icon: AlertCircleIcon,
                    },
                    {
                      title: 'Learning requests',
                      desc: 'Review pending or disputed requests.',
                      count: pendingRequestsCount,
                      target: 'requests',
                      Icon: CalendarIcon,
                    },
                    {
                      title: 'Reviews',
                      desc: 'Check feedback reported by members.',
                      count: flaggedReviewsCount,
                      target: 'reviews',
                      Icon: StarIcon,
                    },
                  ].map((q) => (
                    <button
                      key={q.title}
                      type="button"
                      onClick={() => setTab(q.target)}
                      className="flex-between"
                      style={{
                        width: '100%',
                        padding: '10px 8px',
                        border: 'none',
                        background: 'transparent',
                        borderRadius: 'var(--radius-md)',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <div className="flex-center" style={{ gap: 12 }}>
                        <div className="stat-icon">
                          <q.Icon size={16} />
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                            {q.title}
                          </div>
                          <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                            {q.desc}
                          </div>
                        </div>
                      </div>
                      <span className="badge badge-blue">{q.count}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="card">
                <h2 className="card-title" style={{ marginBottom: 14 }}>
                  Recent decisions
                </h2>
                <div className="stack-sm">
                  {activityLog.slice(0, 3).map((item) => (
                    <div
                      key={item.id}
                      style={{
                        padding: '10px 0',
                        borderBottom: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                        {item.action}
                      </div>
                      <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                        {item.target} • {item.actor}
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: '10px 0 0' }}
                  onClick={() => setTab('activity')}
                >
                  View activity log →
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'users' && (
          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Users ({filteredUsers.length})</h2>
                <p className="card-subtitle">Manage member accounts and verification status.</p>
              </div>
              <div style={{ position: 'relative', width: 280 }}>
                <SearchIcon
                  size={15}
                  color="var(--text-light)"
                  style={{
                    position: 'absolute',
                    left: 10,
                    top: '50%',
                    transform: 'translateY(-50%)',
                  }}
                />
                <input
                  type="text"
                  className="form-input"
                  style={{ paddingLeft: 32 }}
                  placeholder="Search users..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Location</th>
                    <th>Sessions</th>
                    <th>Rating</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <div className="flex-center" style={{ gap: 10 }}>
                          <Avatar
                            name={u.name}
                            src={u.avatarUrl}
                            color={u.avatarColor}
                            size={32}
                          />
                          <div>
                            <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                              {u.name}
                            </div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                              {u.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>{u.location}</td>
                      <td>{u.sessionsCompleted}</td>
                      <td>{u.rating} ★</td>
                      <td>
                        <span
                          className={`badge ${
                            u.status === 'Active' ? 'badge-green' : 'badge-red'
                          }`}
                        >
                          {u.status}
                        </span>
                      </td>
                      <td>
                        {u.id === currentUser.id ? (
                          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            Member
                          </span>
                        ) : (
                          <button
                            type="button"
                            className={`btn btn-sm ${
                              u.status === 'Active' ? 'btn-danger' : 'btn-primary'
                            }`}
                            onClick={() => toggleUserStatus(u.id)}
                          >
                            {u.status === 'Active' ? 'Suspend' : 'Activate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'skills' && (
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Platform skills ({allSkills.length})</h2>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Skill</th>
                    <th>Category</th>
                    <th>Mode</th>
                    <th>Owner</th>
                    <th>Status</th>
                    <th>Moderation</th>
                  </tr>
                </thead>
                <tbody>
                  {allSkills.map((sk) => (
                    <tr key={sk.id}>
                      <td>
                        <strong style={{ color: 'var(--text-primary)' }}>{sk.name}</strong>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {sk.level}
                        </div>
                      </td>
                      <td>{sk.category}</td>
                      <td>
                        <span
                          className={`badge ${
                            sk.mode === 'teach' ? 'badge-blue' : 'badge-amber'
                          }`}
                        >
                          {sk.mode === 'teach' ? 'Teach' : 'Learn'}
                        </span>
                      </td>
                      <td>{sk.ownerName}</td>
                      <td>
                        <span
                          className={`badge ${
                            sk.status === 'Flagged'
                              ? 'badge-red'
                              : sk.status === 'Pending'
                                ? 'badge-amber'
                                : 'badge-green'
                          }`}
                        >
                          {sk.status || 'Approved'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() =>
                              updateSkillModeration(sk.ownerId, sk.id, 'Approved')
                            }
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() =>
                              updateSkillModeration(sk.ownerId, sk.id, 'Flagged')
                            }
                          >
                            Flag
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

<<<<<<< HEAD
        {tab === 'rewards' && (
          <div className="stack-lg">
            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Assign Course Reward Points</h2>
                  <p className="card-subtitle">
                    Configure how many reward points learners and teachers earn when completing a course session.
                  </p>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newRewardCourse) return;
                  updateCourseRewardRule(newRewardCourse, newRewardCategory, newRewardPoints, true);
                }}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr 140px auto',
                  gap: 12,
                  alignItems: 'end',
                  marginBottom: 20,
                  paddingBottom: 18,
                  borderBottom: '1px solid var(--border-subtle)',
                }}
              >
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Category</label>
                  <select
                    className="form-select"
                    value={newRewardCategory}
                    onChange={(e) => {
                      const cat = e.target.value;
                      const subs = SKILL_SUBCATEGORIES_BY_CATEGORY[cat] || [];
                      setNewRewardCategory(cat);
                      setNewRewardCourse(subs[0] || '');
                    }}
                  >
                    {SKILL_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Course / Subcategory</label>
                  <select
                    className="form-select"
                    value={newRewardCourse}
                    onChange={(e) => setNewRewardCourse(e.target.value)}
                  >
                    {(SKILL_SUBCATEGORIES_BY_CATEGORY[newRewardCategory] || []).map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Reward points</label>
                  <input
                    type="number"
                    min={0}
                    max={1000}
                    className="form-input"
                    value={newRewardPoints}
                    onChange={(e) => setNewRewardPoints(Number(e.target.value))}
                  />
                </div>

                <button type="submit" className="btn btn-primary">
                  Save rule
                </button>
              </form>

              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Course / Skill</th>
                      <th>Category</th>
                      <th>Reward points</th>
                      <th>Status</th>
                      <th>Update</th>
                    </tr>
                  </thead>
                  <tbody>
                    {courseRewardRules.map((rule) => {
                      const draftPts =
                        rewardDrafts[rule.id] !== undefined
                          ? rewardDrafts[rule.id]
                          : rule.rewardPoints;
                      return (
                        <tr key={rule.id}>
                          <td>
                            <strong style={{ color: 'var(--text-primary)' }}>
                              {rule.courseName}
                            </strong>
                          </td>
                          <td>{rule.category}</td>
                          <td>
                            <input
                              type="number"
                              min={0}
                              max={1000}
                              className="form-input"
                              style={{ width: 110 }}
                              value={draftPts}
                              onChange={(e) =>
                                setRewardDrafts((prev) => ({
                                  ...prev,
                                  [rule.id]: e.target.value,
                                }))
                              }
                            />
                          </td>
                          <td>
                            <span
                              className={`badge ${
                                rule.active ? 'badge-green' : 'badge-amber'
                              }`}
                            >
                              {rule.active ? 'Active' : 'Paused'}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() =>
                                  updateCourseRewardRule(
                                    rule.courseName,
                                    rule.category,
                                    draftPts,
                                    rule.active
                                  )
                                }
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() =>
                                  updateCourseRewardRule(
                                    rule.courseName,
                                    rule.category,
                                    draftPts,
                                    !rule.active
                                  )
                                }
                              >
                                {rule.active ? 'Pause' : 'Activate'}
                              </button>
                            </div>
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

=======
>>>>>>> origin/master
        {tab === 'requests' && (
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">
                Learning requests ({filteredRequests.length})
              </h2>
              <select
                className="form-select"
                style={{ width: 200 }}
                value={requestStatusFilter}
                onChange={(e) => setRequestStatusFilter(e.target.value)}
              >
                <option value="All">All statuses</option>
                <option value="Pending Tutor Response">Pending Tutor Response</option>
                <option value="Swap Proposed">Swap Proposed</option>
                <option value="Payment Proposed">Payment Proposed</option>
                <option value="Accepted">Accepted</option>
                <option value="Payment Completed">Payment Completed</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Tutor</th>
                    <th>Requested skill</th>
                    <th>Tutor proposal</th>
                    <th>Slot</th>
                    <th>Status</th>
<<<<<<< HEAD
                    <th>Actions</th>
=======
>>>>>>> origin/master
                  </tr>
                </thead>
                <tbody>
                  {filteredRequests.map((req) => (
                    <tr key={req.id}>
                      <td>{req.fromUserName}</td>
                      <td>{req.toUserName}</td>
                      <td>
                        <strong>{req.requestedSkill}</strong>
                      </td>
                      <td>
                        {req.proposalType === 'swap'
                          ? `Swap: ${req.proposedSwapSkill}`
                          : req.proposalType === 'paid'
                            ? `Paid: ₹${req.proposedFee}`
                            : 'Awaiting tutor'}
                      </td>
                      <td>{req.preferredSlot}</td>
                      <td>
                        <span
                          className={`badge ${
                            req.status === 'Accepted' || req.status === 'Payment Completed'
                              ? 'badge-green'
                              : req.status === 'Pending Tutor Response'
                                ? 'badge-amber'
                                : req.status === 'Rejected'
                                  ? 'badge-red'
                                  : 'badge-blue'
                          }`}
                        >
                          {req.status}
                        </span>
                      </td>
<<<<<<< HEAD
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => adminUpdateRequestStatus(req.id, 'Accepted')}
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => adminUpdateRequestStatus(req.id, 'Rejected')}
                          >
                            Reject
                          </button>
                        </div>
                      </td>
=======
>>>>>>> origin/master
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'reports' && (
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Reports queue</h2>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Target</th>
                    <th>Reporter</th>
                    <th>Reason</th>
                    <th>Severity</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {adminReports.map((rep) => (
                    <tr key={rep.id}>
                      <td>
                        <strong style={{ color: 'var(--text-primary)' }}>
                          {rep.targetName}
                        </strong>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {rep.targetType} • {rep.createdAt}
                        </div>
                      </td>
                      <td>{rep.reporterName}</td>
                      <td style={{ maxWidth: 280 }}>{rep.reason}</td>
                      <td>
                        <span
                          className={`badge ${
                            rep.severity === 'High'
                              ? 'badge-red'
                              : rep.severity === 'Medium'
                                ? 'badge-amber'
                                : 'badge-gray'
                          }`}
                        >
                          {rep.severity}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            rep.status === 'Open'
                              ? 'badge-red'
                              : rep.status === 'Resolved'
                                ? 'badge-green'
                                : 'badge-gray'
                          }`}
                        >
                          {rep.status}
                        </span>
                      </td>
                      <td>
                        {rep.status === 'Open' ? (
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => resolveReport(rep.id, 'Resolved')}
                            >
                              Resolve
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => resolveReport(rep.id, 'Dismissed')}
                            >
                              Dismiss
                            </button>
                          </div>
                        ) : (
                          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            Closed
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'reviews' && (
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Reviews moderation ({reviews.length})</h2>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Author → Target</th>
                    <th>Skill</th>
                    <th>Rating</th>
                    <th>Comment</th>
                    <th>Visibility</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {reviews.map((rev) => (
                    <tr key={rev.id}>
                      <td>
                        <strong>{rev.authorName}</strong> → {rev.targetUserName}
                      </td>
                      <td>{rev.skill}</td>
                      <td>
                        <StarRating value={rev.rating} size={13} />
                      </td>
                      <td style={{ maxWidth: 280 }}>{rev.comment}</td>
                      <td>
                        <span
                          className={`badge ${
                            rev.moderationStatus === 'Visible'
                              ? 'badge-green'
                              : 'badge-gray'
                          }`}
                        >
                          {rev.moderationStatus}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => toggleReviewVisibility(rev.id)}
                        >
                          {rev.moderationStatus === 'Visible' ? 'Hide' : 'Restore'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'activity' && (
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Activity log ({filteredLogs.length})</h2>
              <select
                className="form-select"
                style={{ width: 170 }}
                value={logCategoryFilter}
                onChange={(e) => setLogCategoryFilter(e.target.value)}
              >
                <option value="All">All categories</option>
                <option value="Auth">Auth</option>
                <option value="Skills">Skills</option>
                <option value="Requests">Requests</option>
                <option value="Sessions">Sessions</option>
                <option value="Moderation">Moderation</option>
              </select>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Category</th>
                    <th>Actor</th>
                    <th>Action</th>
                    <th>Target</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.map((log) => (
                    <tr key={log.id}>
                      <td style={{ whiteSpace: 'nowrap' }}>{log.timestamp}</td>
                      <td>
                        <span className="badge badge-blue">{log.category}</span>
                      </td>
                      <td>
                        <strong>{log.actor}</strong>
                      </td>
                      <td>{log.action}</td>
                      <td>{log.target}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
