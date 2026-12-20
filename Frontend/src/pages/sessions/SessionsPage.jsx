import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { getAccessToken } from '../../api/client';
import { Avatar } from '../../components/common/Avatar';
import { Modal } from '../../components/common/Modal';
import { StarRating } from '../../components/common/StarRating';
import { EmptyState } from '../../components/common/EmptyState';
import {
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
} from '../../components/common/Icons';

const REVIEW_TAGS = [
  'Clear explanations',
  'Patient',
  'Hands-on',
  'Well-prepared',
  'Practical',
];

const DAY_TO_ENUM = {
  Mon: 'MONDAY',
  Tue: 'TUESDAY',
  Wed: 'WEDNESDAY',
  Thu: 'THURSDAY',
  Fri: 'FRIDAY',
  Sat: 'SATURDAY',
  Sun: 'SUNDAY',
};

export function SessionsPage() {
  const {
    currentUser,
    users,
    sessions,
    backendSessions,
    backendAvailability,
    backendCatalogSkills,
    toggleAvailability,
    apiCreateAvailability,
    apiDeleteAvailability,
    apiSessionAction,
    apiRescheduleSession,
    markSessionCompleted,
    submitSessionReview,
    addToast,
    setActivePage,
  } = useApp();

  const [tab, setTab] = useState('today'); // 'today' | 'upcoming' | 'pending' | 'completed' | 'cancelled' | 'availability'
  const [reviewTarget, setReviewTarget] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [selectedTags, setSelectedTags] = useState(['Clear explanations']);
  const [reviewError, setReviewError] = useState('');
  const [customDate, setCustomDate] = useState(() =>
    new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  );
  const [customStart, setCustomStart] = useState('18:00');
  const [customEnd, setCustomEnd] = useState('19:00');
  const [slotError, setSlotError] = useState('');

  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [reschedDate, setReschedDate] = useState(() =>
    new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  );
  const [reschedStart, setReschedStart] = useState('18:00');
  const [reschedDuration, setReschedDuration] = useState(60);

  const todayStr = new Date().toLocaleDateString('en-CA');
  const todaysBackendSessions = backendSessions.filter(
    (s) =>
      s.session_date === todayStr &&
      ['SCHEDULED', 'IN_PROGRESS'].includes(s.session_status)
  );
  const futureBackendSessions = backendSessions.filter(
    (s) =>
      s.session_date > todayStr &&
      ['SCHEDULED', 'IN_PROGRESS'].includes(s.session_status)
  );
  const completedBackendSessions = backendSessions.filter(
    (s) => s.session_status === 'COMPLETED'
  );
  const fmt12 = (t) => {
    if (!t) return '';
    const [hs, ms] = t.slice(0, 5).split(':');
    let h = Number(hs);
    const ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${String(h).padStart(2, '0')}:${ms} ${ap}`;
  };
  const getSkillName = (skillId) =>
    backendCatalogSkills.find((sk) => sk.skill_id === skillId)?.skill_name ||
    `Skill #${skillId}`;
  const getPartnerName = (ses) => {
    const otherId =
      String(ses.teacher_id) === String(currentUser.id)
        ? String(ses.learner_id)
        : String(ses.teacher_id);
    return users.find((u) => String(u.id) === otherId)?.name || `User #${otherId}`;
  };
  const isTeacherOf = (ses) => String(ses.teacher_id) === String(currentUser.id);

  const isOnline = Boolean(getAccessToken());
  const myLocalSessions = isOnline
    ? []
    : sessions.filter(
      (s) => s.studentId === currentUser.id || s.tutorId === currentUser.id
    );
  const upcomingSessions = myLocalSessions.filter((s) => s.status === 'Upcoming');
  const completedSessions = myLocalSessions.filter((s) => s.status === 'Completed');
  const pendingBackendSessions = backendSessions.filter((s) =>
    ['PENDING_CONFIRMATION', 'PENDING_PAYMENT'].includes(s.session_status)
  );
  const cancelledBackendSessions = backendSessions.filter((s) =>
    ['CANCELLED', 'EXPIRED', 'NO_SHOW'].includes(s.session_status)
  );

  const openReviewModal = (session) => {
    setReviewTarget(session);
    setRating(5);
    setComment('');
    setSelectedTags(['Clear explanations']);
    setReviewError('');
  };

  const toggleTag = (tag) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleReviewSubmit = (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      setReviewError('Please share a brief review of the session.');
      return;
    }
    submitSessionReview(reviewTarget.id, {
      rating,
      comment: comment.trim(),
      tags: selectedTags,
    });
    setReviewTarget(null);
  };

  return (
    <div className="stack-lg">
      <div className="page-header-block" style={{ marginBottom: 0 }}>
        <h1 className="page-h1">My sessions</h1>
        <p className="page-lead">
          Manage upcoming sessions, review completed ones, and set your teaching availability.
        </p>
      </div>

      <div className="flex-between">
        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${tab === 'today' ? 'active' : ''}`}
            onClick={() => setTab('today')}
          >
            Today&apos;s Sessions ({todaysBackendSessions.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'upcoming' ? 'active' : ''}`}
            onClick={() => setTab('upcoming')}
          >
            Upcoming ({upcomingSessions.length + futureBackendSessions.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'pending' ? 'active' : ''}`}
            onClick={() => setTab('pending')}
          >
            Pending ({pendingBackendSessions.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'completed' ? 'active' : ''}`}
            onClick={() => setTab('completed')}
          >
            Completed ({completedSessions.length + completedBackendSessions.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'cancelled' ? 'active' : ''}`}
            onClick={() => setTab('cancelled')}
          >
            Cancelled ({cancelledBackendSessions.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'availability' ? 'active' : ''}`}
            onClick={() => setTab('availability')}
          >
            Teacher Availability ({getAccessToken() ? backendAvailability.length : currentUser.availability.length})
          </button>
        </div>
      </div>

      {tab === 'today' && (
        <div className="stack-md">
          {todaysBackendSessions.length === 0 ? (
            <EmptyState
              icon={CalendarIcon}
              title="No sessions scheduled for today"
              description="Sessions scheduled for today's date will appear here."
            />
          ) : (
            todaysBackendSessions.map((ses) => {
              const amTeacher = isTeacherOf(ses);
              return (
              <div key={ses.session_id} className="card">
                <div className="flex-between">
                  <div>
                    <h3 style={{ margin: 0, fontSize: 16 }}>
                      {getSkillName(ses.session_skill_id)}{' '}
                      <span
                        className={`badge ${amTeacher ? 'badge-blue' : 'badge-amber'}`}
                        style={{ marginLeft: 6 }}
                      >
                        {amTeacher ? 'Teacher' : 'Learner'}
                      </span>
                    </h3>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
                      with <strong>{getPartnerName(ses)}</strong> • {ses.session_date} •{' '}
                      {fmt12(ses.start_time)} – {fmt12(ses.end_time)} • {ses.session_mode}
                    </div>
                  </div>
                  <span className="badge badge-green">{ses.session_status}</span>
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                  {ses.session_mode === 'ONLINE' && ses.meeting_link && (
                    <a
                      href={ses.meeting_link}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-primary btn-sm"
                    >
                      Join Session
                    </a>
                  )}
                  {ses.session_status === 'SCHEDULED' && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => apiSessionAction(ses.session_id, 'start')}
                    >
                      Start Session
                    </button>
                  )}
                  {amTeacher ? (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => apiSessionAction(ses.session_id, 'complete')}
                    >
                      <CheckCircleIcon size={14} /> Mark as Completed
                    </button>
                  ) : (
                    <span className="badge badge-gray">
                      Only {getPartnerName(ses)} (teacher) can mark completed
                    </span>
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setRescheduleTarget(ses)}
                  >
                    Reschedule
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => apiSessionAction(ses.session_id, 'cancel')}
                  >
                    Cancel
                  </button>
                </div>
              </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'upcoming' && (
        <div className="stack-md">
          {futureBackendSessions.map((ses) => {
            const amTeacher = isTeacherOf(ses);
            return (
            <div key={ses.session_id} className="card">
              <div className="flex-between">
                <div>
                  <h3 style={{ margin: 0, fontSize: 16 }}>
                    {getSkillName(ses.session_skill_id)}{' '}
                    <span
                      className={`badge ${amTeacher ? 'badge-blue' : 'badge-amber'}`}
                      style={{ marginLeft: 6 }}
                    >
                      {amTeacher ? 'Teacher' : 'Learner'}
                    </span>
                  </h3>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
                    with <strong>{getPartnerName(ses)}</strong> • {ses.session_date} •{' '}
                    {fmt12(ses.start_time)} – {fmt12(ses.end_time)} ({ses.session_mode})
                  </div>
                </div>
                <span className="badge badge-blue">{ses.session_status}</span>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                {amTeacher ? (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => apiSessionAction(ses.session_id, 'complete')}
                  >
                    <CheckCircleIcon size={14} /> Mark as Completed
                  </button>
                ) : (
                  <span className="badge badge-gray">
                    Only {getPartnerName(ses)} (teacher) can mark completed
                  </span>
                )}
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setRescheduleTarget(ses)}
                >
                  Reschedule
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => apiSessionAction(ses.session_id, 'cancel')}
                >
                  Cancel
                </button>
              </div>
            </div>
            );
          })}
          {upcomingSessions.length === 0 && futureBackendSessions.length === 0 ? (
            <EmptyState
              icon={CalendarIcon}
              title="No upcoming sessions"
              description="Accept a learning request or send a new swap request to schedule your next session."
            />
          ) : (
            upcomingSessions.map((ses) => (
              <div key={ses.id} className="card">
                <div className="flex-between">
                  <div className="flex-center" style={{ gap: 14 }}>
                    <Avatar name={ses.partnerName} size={46} />
                    <div>
                      <div className="flex-center" style={{ gap: 8 }}>
                        <h3 style={{ margin: 0, fontSize: 16 }}>{ses.skill}</h3>
                        <span
                          className={`badge ${ses.role === 'Teacher' ? 'badge-blue' : 'badge-amber'
                            }`}
                        >
                          {ses.role}
                        </span>
                      </div>
                      <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
                        with <strong>{ses.partnerName}</strong> • {ses.meetingTopic}
                      </div>
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 600 }}>
                      {ses.date} • {ses.time}
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                      Duration: {ses.duration}
                    </div>
                  </div>
                </div>

                <div
                  className="flex-between"
                  style={{
                    marginTop: 14,
                    paddingTop: 12,
                    borderTop: '1px solid var(--border-subtle)',
                  }}
                >
                  <span className="badge badge-green">Confirmed</span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {ses.role === 'Teacher' ? (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => markSessionCompleted(ses.id)}
                      >
                        <CheckCircleIcon size={14} /> Mark Completed
                      </button>
                    ) : (
                      <span className="badge badge-gray">
                        Waiting for teacher to mark completed
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'pending' && (
        <div className="stack-md">
          {pendingBackendSessions.length === 0 ? (
            <EmptyState
              icon={ClockIcon}
              title="No pending confirmations"
              description="Booking requests awaiting confirmation or payment will appear here."
            />
          ) : (
            pendingBackendSessions.map((ses) => (
              <div key={ses.session_id} className="card">
                <div className="flex-between">
                  <div>
                    <h3 style={{ margin: 0, fontSize: 16 }}>
                      Session #{ses.session_id} (Request #{ses.request_id})
                    </h3>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
                      {ses.session_date} • {ses.start_time} – {ses.end_time} ({ses.session_mode})
                    </div>
                  </div>
                  <span className="badge badge-amber">{ses.session_status}</span>
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                  {ses.session_status === 'PENDING_CONFIRMATION' && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => apiSessionAction(ses.session_id, 'confirm')}
                    >
                      Confirm Slot
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setRescheduleTarget(ses)}
                  >
                    Reschedule
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => apiSessionAction(ses.session_id, 'cancel')}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'cancelled' && (
        <div className="stack-md">
          {cancelledBackendSessions.length === 0 ? (
            <EmptyState
              icon={CalendarIcon}
              title="No cancelled sessions"
              description="Cancelled or expired sessions remain in your session history here."
            />
          ) : (
            cancelledBackendSessions.map((ses) => (
              <div key={ses.session_id} className="card">
                <div className="flex-between">
                  <div>
                    <h3 style={{ margin: 0, fontSize: 16 }}>
                      Session #{ses.session_id} (Request #{ses.request_id})
                    </h3>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
                      {ses.session_date} • {ses.start_time} – {ses.end_time}
                    </div>
                  </div>
                  <span className="badge badge-red">{ses.session_status}</span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'completed' && (
        <div className="stack-md">
          {completedBackendSessions.map((ses) => {
            const amTeacher = isTeacherOf(ses);
            return (
              <div key={ses.session_id} className="card">
                <div className="flex-between">
                  <div>
                    <h3 style={{ margin: 0, fontSize: 16 }}>
                      {getSkillName(ses.session_skill_id)}{' '}
                      <span
                        className={`badge ${amTeacher ? 'badge-blue' : 'badge-amber'}`}
                        style={{ marginLeft: 6 }}
                      >
                        {amTeacher ? 'Teacher' : 'Learner'}
                      </span>
                    </h3>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
                      with <strong>{getPartnerName(ses)}</strong> • {ses.session_date} •{' '}
                      {fmt12(ses.start_time)} – {fmt12(ses.end_time)}
                    </div>
                  </div>
                  <span className="badge badge-green">COMPLETED</span>
                </div>
                {amTeacher && (
                  <div style={{ marginTop: 10 }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setActivePage('progress')}
                    >
                      Manage Course Badge in Progress
                    </button>
                  </div>
                )}
              </div>
            );
          })}
          {completedSessions.map((ses) => (
            <div key={ses.id} className="card">
              <div className="flex-between">
                <div className="flex-center" style={{ gap: 14 }}>
                  <Avatar name={ses.partnerName} color="#059669" size={46} />
                  <div>
                    <div className="flex-center" style={{ gap: 8 }}>
                      <h3 style={{ margin: 0, fontSize: 16 }}>{ses.skill}</h3>
                      <span className="badge badge-green">Completed</span>
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
                      with <strong>{ses.partnerName}</strong> ({ses.role}) •{' '}
                      {ses.meetingTopic}
                    </div>
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 600 }}>{ses.date}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                    {ses.duration}
                  </div>
                </div>
              </div>

              <div
                className="flex-between"
                style={{
                  marginTop: 14,
                  paddingTop: 12,
                  borderTop: '1px solid var(--border-subtle)',
                }}
              >
                <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                  Completed on {ses.date}
                </span>
                <div style={{ display: 'flex', gap: 8 }}>
                  {ses.reviewed ? (
                    <span className="badge badge-blue">Review Submitted</span>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => openReviewModal(ses)}
                    >
                      Leave Review
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'availability' && (
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Weekly Teaching Availability</h2>
              <p className="card-subtitle">
                Add your available day, start time, and end time so learners can book sessions with you.
              </p>
            </div>
            <span className="badge badge-blue">
              {getAccessToken() ? backendAvailability.length : currentUser.availability.length} slots open
            </span>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!customDate) {
                setSlotError('Please select a date.');
                return;
              }
              if (customEnd <= customStart) {
                setSlotError('End time must be later than start time.');
                return;
              }
              setSlotError('');
              const dateObj = new Date(`${customDate}T00:00:00`);
              const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
              const dayShort = dayNames[dateObj.getDay()];
              const format12 = (hhmm) => {
                const [hStr, mStr] = hhmm.split(':');
                let h = Number(hStr);
                const ampm = h >= 12 ? 'PM' : 'AM';
                h = h % 12 || 12;
                return `${String(h).padStart(2, '0')}:${mStr} ${ampm}`;
              };
              const label = `${customDate} (${dayShort}) ${format12(customStart)} – ${format12(customEnd)}`;
              if (getAccessToken()) {
                try {
                  await apiCreateAvailability({
                    day_of_week: DAY_TO_ENUM[dayShort],
                    start_time: `${customStart}:00`,
                    end_time: `${customEnd}:00`,
                    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
                  });
                } catch (err) {
                  setSlotError(err.message);
                }
                return;
              }
              if (!currentUser.availability.includes(label)) {
                toggleAvailability(label);
              }
            }}
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr auto',
              gap: 10,
              alignItems: 'end',
              marginBottom: 18,
              paddingBottom: 16,
              borderBottom: '1px solid var(--border-subtle)',
            }}
          >
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Date</label>
              <input
                type="date"
                className="form-input"
                value={customDate}
                min={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setCustomDate(e.target.value)}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Start time</label>
              <input
                type="time"
                className="form-input"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">End time</label>
              <input
                type="time"
                className="form-input"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary">
              + Add slot
            </button>
          </form>
          {slotError && (
            <div className="form-error" style={{ marginBottom: 12 }}>
              {slotError}
            </div>
          )}

          {getAccessToken() ? (
            backendAvailability.length === 0 ? (
              <div style={{ fontSize: 13.5, color: 'var(--text-muted)', padding: '8px 0' }}>
                No availability slots added yet. Use the form above to add your teaching days and times.
              </div>
            ) : (
              <div className="grid-3" style={{ gap: 10 }}>
                {backendAvailability.map((av) => (
                  <div
                    key={av.availability_id}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 'var(--radius-md)',
                      border: '1.5px solid var(--primary-600)',
                      backgroundColor: 'var(--primary-50)',
                      color: 'var(--primary-700)',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <span className="flex-center" style={{ gap: 7, fontSize: 13.5 }}>
                      <ClockIcon size={15} /> {av.day_of_week}{' '}
                      {(() => {
                        const fmt = (t) => {
                          const [hs, ms] = t.slice(0, 5).split(':');
                          let h = Number(hs);
                          const ap = h >= 12 ? 'PM' : 'AM';
                          h = h % 12 || 12;
                          return `${String(h).padStart(2, '0')}:${ms} ${ap}`;
                        };
                        return `${fmt(av.start_time)} – ${fmt(av.end_time)}`;
                      })()}
                    </span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ padding: '2px 6px', fontSize: 12, color: 'var(--primary-700)' }}
                      onClick={() => apiDeleteAvailability(av.availability_id)}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )
          ) : currentUser.availability.length === 0 ? (
            <div style={{ fontSize: 13.5, color: 'var(--text-muted)', padding: '8px 0' }}>
              No availability slots added yet. Use the form above to add your teaching days and times.
            </div>
          ) : (
            <div className="grid-3" style={{ gap: 10 }}>
              {currentUser.availability.map((slot) => (
                <div
                  key={slot}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 'var(--radius-md)',
                    border: '1.5px solid var(--primary-600)',
                    backgroundColor: 'var(--primary-50)',
                    color: 'var(--primary-700)',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <span className="flex-center" style={{ gap: 7, fontSize: 13.5 }}>
                    <ClockIcon size={15} /> {slot}
                  </span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ padding: '2px 6px', fontSize: 12, color: 'var(--primary-700)' }}
                    onClick={() => toggleAvailability(slot)}
                    aria-label={`Remove ${slot}`}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Reschedule Modal */}
      <Modal
        isOpen={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title="Reschedule session"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setRescheduleTarget(null)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="reschedule-form"
              className="btn btn-primary"
            >
              Send Reschedule Request
            </button>
          </>
        }
      >
        {rescheduleTarget && (
          <form
            id="reschedule-form"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await apiRescheduleSession(rescheduleTarget.session_id, {
                  session_date: reschedDate,
                  start_time: `${reschedStart}:00`,
                  duration_minutes: Number(reschedDuration),
                });
                setRescheduleTarget(null);
              } catch (err) {
                addToast(err.message, 'error');
              }
            }}
          >
            <div className="form-group">
              <label className="form-label">New date</label>
              <input
                type="date"
                className="form-input"
                value={reschedDate}
                onChange={(e) => setReschedDate(e.target.value)}
              />
            </div>
            <div className="grid-2" style={{ gap: 12 }}>
              <div className="form-group">
                <label className="form-label">New start time</label>
                <input
                  type="time"
                  className="form-input"
                  value={reschedStart}
                  onChange={(e) => setReschedStart(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Duration</label>
                <select
                  className="form-select"
                  value={reschedDuration}
                  onChange={(e) => setReschedDuration(Number(e.target.value))}
                >
                  <option value={30}>30 minutes</option>
                  <option value={60}>60 minutes</option>
                  <option value={90}>90 minutes</option>
                </select>
              </div>
            </div>
          </form>
        )}
      </Modal>

      {/* Session Review Modal */}
      <Modal
        isOpen={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={`Review Session: ${reviewTarget?.skill || ''}`}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setReviewTarget(null)}
            >
              Cancel
            </button>
            <button type="submit" form="review-form" className="btn btn-primary">
              Submit Review
            </button>
          </>
        }
      >
        {reviewTarget && (
          <form id="review-form" onSubmit={handleReviewSubmit}>
            <div className="form-group">
              <label className="form-label">
                How was your session with {reviewTarget.partnerName}?
              </label>
              <div style={{ paddingTop: 4 }}>
                <StarRating value={rating} onChange={setRating} size={24} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Highlights</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {REVIEW_TAGS.map((tag) => {
                  const selected = selectedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      className={`btn btn-sm ${selected ? 'btn-primary' : 'btn-secondary'
                        }`}
                      onClick={() => toggleTag(tag)}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Written feedback</label>
              <textarea
                rows={4}
                className={`form-textarea ${reviewError ? 'error' : ''}`}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share what you learned or appreciated about the session..."
              />
              {reviewError && <span className="form-error">{reviewError}</span>}
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
