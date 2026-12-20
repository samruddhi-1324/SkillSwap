import { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { apiRequest, getAccessToken } from '../../api/client';
import { EmptyState } from '../../components/common/EmptyState';
import { Modal } from '../../components/common/Modal';
import { StarRating } from '../../components/common/StarRating';
import {
  AwardIcon,
  BookOpenIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
} from '../../components/common/Icons';

const BADGE_STYLE = {
  GOLD: { bg: '#fef3c7', color: '#92400e', label: 'Gold' },
  SILVER: { bg: '#e2e8f0', color: '#334155', label: 'Silver' },
  BRONZE: { bg: '#ffedd5', color: '#9a3412', label: 'Bronze' },
};

export function ProgressPage() {
  const {
    currentUser,
    sessions,
    requests,
    reviews,
    backendSessions,
    backendRequests,
    setActivePage,
    addToast,
    refreshBackendWorkspace,
  } = useApp();

  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [badgeTarget, setBadgeTarget] = useState(null);
  const [achievedLevel, setAchievedLevel] = useState('INTERMEDIATE');
  const [awarding, setAwarding] = useState(false);
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const loadOverview = () => {
    if (!getAccessToken()) return Promise.resolve();
    return apiRequest('/progress/overview')
      .then((data) => {
        setOverview(data);
      })
      .catch(() => {
        setOverview(null);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    if (!getAccessToken()) return;
    let cancelled = false;
    apiRequest('/progress/overview')
      .then((data) => {
        if (!cancelled) setOverview(data);
      })
      .catch(() => {
        if (!cancelled) setOverview(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [backendSessions.length, backendRequests.length]);

  const localCompletedSessions = sessions.filter((s) => s.status === 'Completed');
  const localUpcomingSessions = sessions.filter((s) => s.status === 'Upcoming');

  const overall = overview?.overall || {
    active_skills_count: currentUser.skillsLearn?.length || 0,
    completed_skills_count: 0,
    total_sessions_planned: localCompletedSessions.length + localUpcomingSessions.length,
    total_sessions_completed: localCompletedSessions.length,
    upcoming_sessions_count: localUpcomingSessions.length,
    pending_requests_count: requests.filter((r) => r.status === 'Pending Tutor Response').length,
  };

  const activeLearning = overview?.active_learning || [];
  const activeTeaching = overview?.active_teaching || [];
  const completedLearning = overview?.completed_learning || [];
  const earnedBadges = overview?.earned_badges || [];

  return (
    <div className="stack-lg">
      <div className="page-header-block" style={{ marginBottom: 0 }}>
        <h1 className="page-h1">Progress Overview</h1>
        <p className="page-lead">
          Track your active skill plans, completed courses, verified proficiency levels, and earned skill badges.
        </p>
      </div>

      {/* Overall Progress Stats */}
      <div className="grid-3" style={{ gap: 14 }}>
        <div className="card">
          <div className="stat-label">Skills Learning</div>
          <div className="stat-value">{overall.active_skills_count}</div>
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
            Active learning plans
          </div>
        </div>

        <div className="card">
          <div className="stat-label">Completed Skills</div>
          <div className="stat-value">{overall.completed_skills_count}</div>
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
            With verified proficiency
          </div>
        </div>

        <div className="card">
          <div className="stat-label">Sessions Progress</div>
          <div className="stat-value">
            {overall.total_sessions_completed} / {overall.total_sessions_planned}
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
            {overall.upcoming_sessions_count} upcoming • {overall.pending_requests_count} pending requests
          </div>
        </div>
      </div>

      {/* Active Learning */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Active Learning</h2>
            <p className="card-subtitle">
              Skills you are currently learning and your session completion progress.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setActivePage('sessions')}
          >
            Go to Sessions
          </button>
        </div>

        {loading ? (
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>Loading progress...</p>
        ) : activeLearning.length === 0 ? (
          <EmptyState
            icon={BookOpenIcon}
            title="No active learning plans"
            description="Send a learning request from Find a teacher to start a new skill plan."
            actionLabel="Find a teacher"
            onAction={() => setActivePage('discovery')}
          />
        ) : (
          <div className="grid-2" style={{ gap: 14 }}>
            {activeLearning.map((item) => (
              <div
                key={`${item.request_id}-${item.skill_id}`}
                style={{
                  padding: 14,
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-subtle)',
                }}
              >
                <div className="flex-between">
                  <strong style={{ fontSize: 15 }}>{item.skill_name}</strong>
                  <span className="badge badge-blue">{item.progress_percentage}%</span>
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
                  Teacher: <strong>{item.teacher_name}</strong> • {item.request_type}
                </div>
                <div
                  style={{
                    height: 8,
                    borderRadius: 999,
                    backgroundColor: '#e2e8f0',
                    overflow: 'hidden',
                    margin: '10px 0 8px',
                  }}
                >
                  <div
                    style={{
                      width: `${item.progress_percentage}%`,
                      height: '100%',
                      backgroundColor: 'var(--primary-600)',
                    }}
                  />
                </div>
                <div className="flex-between" style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                  <span>
                    {item.completed_sessions} completed • {item.remaining_sessions} remaining
                  </span>
                  {item.next_session_date && (
                    <span className="flex-center" style={{ gap: 4 }}>
                      <CalendarIcon size={12} /> Next: {item.next_session_date}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Active Teaching */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Active Teaching</h2>
            <p className="card-subtitle">
              Courses you are teaching. Once all planned sessions are completed, confirm your student&apos;s proficiency to award the course badge.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setActivePage('sessions')}
          >
            Go to Sessions
          </button>
        </div>

        {loading ? (
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>Loading teaching progress...</p>
        ) : activeTeaching.length === 0 ? (
          <EmptyState
            icon={AwardIcon}
            title="No active teaching courses"
            description="When learners accept and study skills you teach, those courses will appear here so you can award their completion badge."
          />
        ) : (
          <div className="grid-2" style={{ gap: 14 }}>
            {activeTeaching.map((item) => {
              const badgeStyle = item.awarded_badge_level
                ? BADGE_STYLE[item.awarded_badge_level] || BADGE_STYLE.BRONZE
                : null;
              return (
                <div
                  key={`teach-${item.request_id}-${item.skill_id}-${item.learner_id}`}
                  style={{
                    padding: 14,
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: 'var(--bg-subtle)',
                  }}
                >
                  <div className="flex-between">
                    <strong style={{ fontSize: 15 }}>{item.skill_name}</strong>
                    <span className={`badge ${item.all_completed ? 'badge-green' : 'badge-blue'}`}>
                      {item.progress_percentage}%
                    </span>
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
                    Student: <strong>{item.learner_name}</strong> • {item.request_type}
                  </div>
                  <div
                    style={{
                      height: 8,
                      borderRadius: 999,
                      backgroundColor: '#e2e8f0',
                      overflow: 'hidden',
                      margin: '10px 0 8px',
                    }}
                  >
                    <div
                      style={{
                        width: `${item.progress_percentage}%`,
                        height: '100%',
                        backgroundColor: item.all_completed ? '#059669' : 'var(--primary-600)',
                      }}
                    />
                  </div>
                  <div className="flex-between" style={{ fontSize: 12.5, color: 'var(--text-muted)', marginBottom: 10 }}>
                    <span>
                      {item.completed_sessions} / {item.planned_sessions} sessions completed
                    </span>
                    {item.next_session_date && (
                      <span className="flex-center" style={{ gap: 4 }}>
                        <CalendarIcon size={12} /> Next: {item.next_session_date}
                      </span>
                    )}
                  </div>
                  <div className="flex-between" style={{ gap: 8, flexWrap: 'wrap' }}>
                    {item.awarded_badge_name ? (
                      <span
                        className="badge"
                        style={{ backgroundColor: badgeStyle.bg, color: badgeStyle.color }}
                      >
                        Awarded: {item.awarded_badge_name}
                      </span>
                    ) : (
                      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {item.all_completed
                          ? 'Ready for badge award'
                          : `Complete ${item.remaining_sessions} more session(s) to unlock badge`}
                      </span>
                    )}
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ whiteSpace: 'normal', textAlign: 'left' }}
                      disabled={!item.all_completed}
                      onClick={() => {
                        setAchievedLevel(item.achieved_proficiency || 'INTERMEDIATE');
                        setBadgeTarget(item);
                      }}
                      title={
                        item.all_completed
                          ? `Award ${item.skill_name} badge to ${item.learner_name}`
                          : `Complete all ${item.planned_sessions} sessions first`
                      }
                    >
                      <AwardIcon size={14} />{' '}
                      {item.awarded_badge_name
                        ? `Update Badge (${item.learner_name})`
                        : `Award Badge to ${item.learner_name}`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Completed Learning Table & Cards */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Completed Learning</h2>
            <p className="card-subtitle">
              Completed skills, tutor-verified proficiency levels, and awarded badges.
            </p>
          </div>
        </div>

        {completedLearning.length === 0 ? (
          <EmptyState
            icon={CheckCircleIcon}
            title="No completed skills yet"
            description="Complete all planned sessions for a skill and have your tutor confirm your proficiency level."
          />
        ) : (
          <div className="stack-md">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Completed Skill</th>
                    <th>Teacher</th>
                    <th>Sessions</th>
                    <th>Level Achieved</th>
                    <th>Badge</th>
                    <th>Completed On</th>
                    <th>Review</th>
                  </tr>
                </thead>
                <tbody>
                  {completedLearning.map((item) => {
                    const style = BADGE_STYLE[item.badge_level] || BADGE_STYLE.BRONZE;
                    return (
                      <tr key={`${item.request_id}-${item.skill_id}`}>
                        <td>
                          <strong>{item.skill_name}</strong>
                        </td>
                        <td>{item.teacher_name}</td>
                        <td>
                          {item.completed_sessions} / {item.planned_sessions}
                        </td>
                        <td>
                          <span className="badge badge-blue">
                            {item.achieved_proficiency || 'Pending confirmation'}
                          </span>
                        </td>
                        <td>
                          {item.badge_name ? (
                            <span
                              className="badge"
                              style={{ backgroundColor: style.bg, color: style.color }}
                            >
                              {item.badge_name}
                            </span>
                          ) : (
                            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>—</span>
                          )}
                        </td>
                        <td>{item.completion_date || '—'}</td>
                        <td>
                          {item.rating ? (
                            <div className="flex-center" style={{ gap: 6 }}>
                              <StarRating value={item.rating} size={13} />
                              <span className="badge badge-green">Reviewed</span>
                            </div>
                          ) : item.review_session_id ? (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => {
                                setReviewTarget(item);
                                setReviewRating(5);
                                setReviewComment('');
                                setReviewError('');
                              }}
                            >
                              Leave Review
                            </button>
                          ) : (
                            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {completedLearning.some((c) => c.rating) && (
              <div className="stack-sm">
                <div className="form-label">Your Course Reviews</div>
                {completedLearning
                  .filter((c) => c.rating)
                  .map((c) => (
                    <div
                      key={`rev-${c.request_id}-${c.skill_id}`}
                      style={{
                        padding: 12,
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div className="flex-between">
                        <strong>
                          {c.skill_name} — {c.teacher_name}
                        </strong>
                        <StarRating value={c.rating} size={14} />
                      </div>
                      {c.review_comment && (
                        <p style={{ margin: '6px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
                          {c.review_comment}
                        </p>
                      )}
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Earned Badges */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Earned Skill Badges ({earnedBadges.length})</h2>
            <p className="card-subtitle">
              Bronze, Silver, and Gold badges awarded upon completing a skill plan and proficiency confirmation.
            </p>
          </div>
        </div>

        {earnedBadges.length === 0 ? (
          <div style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>
            No skill badges earned yet. Complete a skill learning plan to unlock your first badge.
          </div>
        ) : (
          <div className="grid-3" style={{ gap: 12 }}>
            {earnedBadges.map((ub) => {
              const style = BADGE_STYLE[ub.badge?.badge_level] || BADGE_STYLE.BRONZE;
              return (
                <div
                  key={ub.user_badge_id}
                  style={{
                    padding: 14,
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: 'var(--bg-subtle)',
                  }}
                >
                  <div className="flex-between" style={{ marginBottom: 6 }}>
                    <AwardIcon size={20} color={style.color} />
                    <span
                      className="badge"
                      style={{ backgroundColor: style.bg, color: style.color }}
                    >
                      {style.label}
                    </span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 14.5 }}>
                    {ub.badge?.badge_name}
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4 }}>
                    Proficiency: {ub.achieved_proficiency || 'Verified'}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {reviews.length > 0 && (
        <div className="card">
          <h2 className="card-title" style={{ marginBottom: 10 }}>
            Recent Feedback History
          </h2>
          <div className="stack-sm">
            {reviews.slice(0, 5).map((r) => (
              <div
                key={r.id}
                style={{
                  padding: 10,
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div className="flex-between">
                  <strong>
                    {r.skill} ({r.targetUserName})
                  </strong>
                  <span className="flex-center" style={{ gap: 4, fontSize: 12.5 }}>
                    <ClockIcon size={12} /> {r.createdAt}
                  </span>
                </div>
                <div style={{ margin: '4px 0' }}>
                  <StarRating value={r.rating} size={13} />
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{r.comment}</div>
              </div>
            ))}
          </div>
        </div>
      )}
      {/* Award Course Badge Modal */}
      <Modal
        isOpen={Boolean(badgeTarget)}
        onClose={() => setBadgeTarget(null)}
        title="Confirm Proficiency & Award Course Badge"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setBadgeTarget(null)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="progress-badge-award-form"
              className="btn btn-primary"
              disabled={awarding}
            >
              {awarding ? 'Awarding...' : 'Confirm & Award Badge'}
            </button>
          </>
        }
      >
        {badgeTarget && (
          <form
            id="progress-badge-award-form"
            onSubmit={async (e) => {
              e.preventDefault();
              setAwarding(true);
              try {
                const res = await apiRequest(
                  `/requests/${badgeTarget.request_id}/complete-skill`,
                  {
                    method: 'POST',
                    body: JSON.stringify({
                      skill_id: badgeTarget.skill_id,
                      learner_id: badgeTarget.learner_id,
                      achieved_proficiency: achievedLevel,
                    }),
                  }
                );
                addToast(
                  `Awarded ${res.badge?.badge_name || achievedLevel} to ${badgeTarget.learner_name}!`
                );
                setBadgeTarget(null);
                await loadOverview();
                if (refreshBackendWorkspace) refreshBackendWorkspace();
              } catch (err) {
                addToast(err.message, 'error');
              } finally {
                setAwarding(false);
              }
            }}
          >
            <p style={{ margin: '0 0 12px', fontSize: 13.5, color: 'var(--text-secondary)' }}>
              Confirm <strong>{badgeTarget.learner_name}&apos;s</strong> achieved proficiency in{' '}
              <strong>{badgeTarget.skill_name}</strong> ({badgeTarget.completed_sessions}/
              {badgeTarget.planned_sessions} sessions completed):
              <br />
              <strong>Beginner</strong> → Bronze Badge •{' '}
              <strong>Intermediate</strong> → Silver Badge •{' '}
              <strong>Advanced / Expert</strong> → Gold Badge
            </p>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Achieved proficiency level</label>
              <select
                className="form-select"
                value={achievedLevel}
                onChange={(e) => setAchievedLevel(e.target.value)}
              >
                <option value="BEGINNER">Beginner (Bronze Badge)</option>
                <option value="INTERMEDIATE">Intermediate (Silver Badge)</option>
                <option value="ADVANCED">Advanced (Gold Badge)</option>
                <option value="EXPERT">Expert (Gold Badge)</option>
              </select>
            </div>
          </form>
        )}
      </Modal>

      {/* Review Tutor Modal */}
      <Modal
        isOpen={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={`Review Tutor: ${reviewTarget?.teacher_name || ''}`}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setReviewTarget(null)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="progress-tutor-review-form"
              className="btn btn-primary"
              disabled={reviewSubmitting}
            >
              {reviewSubmitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </>
        }
      >
        {reviewTarget && (
          <form
            id="progress-tutor-review-form"
            onSubmit={async (e) => {
              e.preventDefault();
              setReviewError('');
              if (!reviewComment.trim()) {
                setReviewError('Please write a short review for your tutor.');
                return;
              }
              setReviewSubmitting(true);
              try {
                await apiRequest('/reviews', {
                  method: 'POST',
                  body: JSON.stringify({
                    session_id: reviewTarget.review_session_id,
                    rating: reviewRating,
                    comment: reviewComment.trim(),
                  }),
                });
                addToast(`Review submitted for ${reviewTarget.teacher_name}!`);
                setReviewTarget(null);
                await loadOverview();
                if (refreshBackendWorkspace) await refreshBackendWorkspace();
              } catch (err) {
                setReviewError(err.message || 'Could not submit review.');
              } finally {
                setReviewSubmitting(false);
              }
            }}
          >
            <div className="form-group">
              <label className="form-label">
                Rate {reviewTarget.teacher_name} for {reviewTarget.skill_name}
              </label>
              <div style={{ paddingTop: 4 }}>
                <StarRating value={reviewRating} onChange={setReviewRating} size={24} />
              </div>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Written feedback</label>
              <textarea
                rows={4}
                className={`form-textarea ${reviewError ? 'error' : ''}`}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder={`Share your experience learning ${reviewTarget.skill_name} from ${reviewTarget.teacher_name}...`}
              />
              {reviewError && <span className="form-error">{reviewError}</span>}
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
