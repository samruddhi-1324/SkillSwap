import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { WEEKLY_SLOTS } from '../../data/mockData';
import { Avatar } from '../../components/common/Avatar';
import { Modal } from '../../components/common/Modal';
import { StarRating } from '../../components/common/StarRating';
import { EmptyState } from '../../components/common/EmptyState';
import {
  AwardIcon,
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

export function SessionsPage() {
  const {
    currentUser,
    sessions,
    toggleAvailability,
    markSessionCompleted,
    submitSessionReview,
    addToast,
  } = useApp();

  const [tab, setTab] = useState('upcoming'); // 'upcoming' | 'completed' | 'availability'
  const [reviewTarget, setReviewTarget] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [selectedTags, setSelectedTags] = useState(['Clear explanations']);
  const [reviewError, setReviewError] = useState('');

  const [certSession, setCertSession] = useState(null);

  const upcomingSessions = sessions.filter((s) => s.status === 'Upcoming');
  const completedSessions = sessions.filter((s) => s.status === 'Completed');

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
            className={`tab-btn ${tab === 'upcoming' ? 'active' : ''}`}
            onClick={() => setTab('upcoming')}
          >
            Upcoming ({upcomingSessions.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'completed' ? 'active' : ''}`}
            onClick={() => setTab('completed')}
          >
            Completed ({completedSessions.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'availability' ? 'active' : ''}`}
            onClick={() => setTab('availability')}
          >
            Teacher Availability ({currentUser.availability.length})
          </button>
        </div>
      </div>

      {tab === 'upcoming' && (
        <div className="stack-md">
          {upcomingSessions.length === 0 ? (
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
                          className={`badge ${
                            ses.role === 'Teacher' ? 'badge-blue' : 'badge-amber'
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
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => markSessionCompleted(ses.id)}
                    >
                      <CheckCircleIcon size={14} /> Mark Completed
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'completed' && (
        <div className="stack-md">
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
                  Certificate ID: <code>{ses.certificateId}</code>
                </span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setCertSession(ses)}
                  >
                    <AwardIcon size={14} /> View Certificate
                  </button>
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
                Click time slots below to toggle when learners can request sessions with
                you. Changes save automatically.
              </p>
            </div>
            <span className="badge badge-blue">
              {currentUser.availability.length} slots open
            </span>
          </div>

          <div className="grid-4" style={{ gap: 12 }}>
            {WEEKLY_SLOTS.map((slot) => {
              const active = currentUser.availability.includes(slot);
              return (
                <button
                  key={slot}
                  type="button"
                  onClick={() => toggleAvailability(slot)}
                  style={{
                    padding: '14px 16px',
                    borderRadius: 'var(--radius-md)',
                    border: active
                      ? '1.5px solid var(--primary-600)'
                      : '1px solid var(--border-subtle)',
                    backgroundColor: active ? 'var(--primary-50)' : 'var(--bg-subtle)',
                    color: active ? 'var(--primary-700)' : 'var(--text-secondary)',
                    fontWeight: active ? 600 : 500,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span className="flex-center" style={{ gap: 7 }}>
                    <ClockIcon size={15} /> {slot}
                  </span>
                  <span style={{ fontSize: 11.5 }}>
                    {active ? 'Open' : 'Unavailable'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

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
                      className={`btn btn-sm ${
                        selected ? 'btn-primary' : 'btn-secondary'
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

      {/* Digital Certificate Modal */}
      <Modal
        isOpen={Boolean(certSession)}
        onClose={() => setCertSession(null)}
        title="SkillSwap Completion Certificate"
        size="lg"
        footer={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              const content = [
                'SKILLSWAP CERTIFICATE OF COMPLETION',
                '===================================',
                `Recipient: ${currentUser.name}`,
                `Skill: ${certSession.skill}`,
                `Partner: ${certSession.partnerName}`,
                `Duration: ${certSession.duration}`,
                `Date: ${certSession.date}`,
                `Certificate ID: ${certSession.certificateId}`,
              ].join('\n');
              const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `${certSession.certificateId}.txt`;
              a.click();
              URL.revokeObjectURL(url);
              addToast('Certificate downloaded.');
              setCertSession(null);
            }}
          >
            Download Certificate
          </button>
        }
      >
        {certSession && (
          <div
            style={{
              border: '2px solid var(--primary-100)',
              borderRadius: 'var(--radius-lg)',
              padding: '32px 28px',
              textAlign: 'center',
              background:
                'linear-gradient(180deg, #ffffff 0%, var(--primary-50) 100%)',
            }}
          >
            <div
              style={{
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                color: 'var(--primary-600)',
              }}
            >
              SkillSwap Verified Exchange
            </div>
            <h2 style={{ margin: '10px 0 6px', fontSize: 24 }}>
              Certificate of Completion
            </h2>
            <p style={{ color: 'var(--text-muted)', margin: '0 0 18px' }}>
              This certifies that
            </p>
            <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-primary)' }}>
              {currentUser.name}
            </div>
            <p style={{ color: 'var(--text-secondary)', margin: '12px 0 20px' }}>
              successfully completed the peer-to-peer session in{' '}
              <strong>{certSession.skill}</strong> ({certSession.duration}) with{' '}
              <strong>{certSession.partnerName}</strong> on {certSession.date}.
            </p>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Certificate ID: {certSession.certificateId}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
