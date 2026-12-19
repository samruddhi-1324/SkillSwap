import { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Avatar } from '../../components/common/Avatar';
import { StarRating } from '../../components/common/StarRating';
import { Modal } from '../../components/common/Modal';
import { EmptyState } from '../../components/common/EmptyState';
import {
  BookOpenIcon,
  CheckCircleIcon,
  ClockIcon,
  InfoIcon,
  MapPinIcon,
  SearchIcon,
} from '../../components/common/Icons';

export function DiscoveryPage() {
  const {
    peers,
    currentUser,
    reviews,
    createLearningRequest,
    setActivePage,
  } = useApp();

  const [query, setQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState('All'); // 'All' | 'Advanced'

  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [requestTarget, setRequestTarget] = useState(null);
  const [reqSkill, setReqSkill] = useState('');
  const [preferredSlot, setPreferredSlot] = useState('');
  const [reqNote, setReqNote] = useState('');
  const [confirmedRequest, setConfirmedRequest] = useState(null);

  const activePeers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return peers
      .filter((p) => p.status === 'Active')
      .filter((peer) => {
        const matchesQuery =
          !q ||
          peer.name.toLowerCase().includes(q) ||
          peer.headline.toLowerCase().includes(q) ||
          peer.skillsTeach.some(
            (s) =>
              s.name.toLowerCase().includes(q) ||
              s.description.toLowerCase().includes(q)
          );

        const matchesLevel =
          levelFilter === 'All' ||
          peer.skillsTeach.some((s) => s.level === levelFilter);

        return matchesQuery && matchesLevel;
      });
  }, [peers, query, levelFilter]);

  const openRequestModal = (teacher) => {
    setSelectedTeacher(null);
    setConfirmedRequest(null);
    setRequestTarget(teacher);
    setReqSkill(teacher.skillsTeach[0]?.name || '');
    setPreferredSlot(teacher.availability[0] || 'Sat 11:00 AM');
    setReqNote('');
  };

  const handleRequestSubmit = (e) => {
    e.preventDefault();
    const created = createLearningRequest({
      teacher: requestTarget,
      requestedSkill: reqSkill,
      preferredSlot,
      note:
        reqNote.trim() ||
        `Hi ${requestTarget.name}, I would like to learn ${reqSkill} from you.`,
    });
    setConfirmedRequest(created);
  };

  const resetFilters = () => {
    setQuery('');
    setLevelFilter('All');
  };

  return (
    <div className="stack-lg">
      <div className="page-header-block" style={{ marginBottom: 0 }}>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          style={{ padding: '4px 0', marginBottom: 6 }}
          onClick={() => setActivePage('skills')}
        >
          ← Back to my skills
        </button>
        <h1 className="page-h1">{query ? 'Teacher matches' : 'Find a teacher'}</h1>
        <p className="page-lead">
          {query
            ? 'Compare teachers by skill, proficiency, and relevant experience.'
            : 'Choose a skill you want to learn and find people who can teach it.'}
        </p>
      </div>

      {/* Search Card (matches Figma Find a teacher) */}
      <div className="card" style={{ padding: 19 }}>
        <div className="form-label" style={{ marginBottom: 8 }}>
          Skill to learn
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <SearchIcon
              size={17}
              color="var(--text-muted)"
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
              }}
            />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: 38 }}
              placeholder="Choose a skill to learn (e.g. Photography, Spanish, Ceramics)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <button
            type="button"
            className={query ? 'btn btn-secondary' : 'btn btn-primary'}
            onClick={() => {
              if (query) {
                resetFilters();
              } else if (currentUser.skillsLearn[0]) {
                setQuery(currentUser.skillsLearn[0].name);
              }
            }}
          >
            {query ? 'Clear search' : 'Find match'}
          </button>
        </div>
      </div>

      {/* From your learning goals (matches Figma) */}
      <div>
        <h2 style={{ margin: '0 0 10px', fontSize: 19, fontWeight: 700 }}>
          From your learning goals
        </h2>
        <div className="grid-3">
          {currentUser.skillsLearn.map((goal) => {
            const isSelected = query.toLowerCase() === goal.name.toLowerCase();
            return (
              <button
                key={goal.id}
                type="button"
                onClick={() => setQuery(isSelected ? '' : goal.name)}
                className="card"
                style={{
                  padding: 14,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  textAlign: 'left',
                  cursor: 'pointer',
                  borderColor: isSelected ? 'var(--primary-600)' : 'var(--border-subtle)',
                  backgroundColor: isSelected ? 'var(--bg-tint)' : 'var(--bg-surface)',
                }}
              >
                <div className="stat-icon">
                  <BookOpenIcon size={18} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{goal.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {goal.description}
                  </div>
                </div>
                <span style={{ color: 'var(--primary-600)', fontWeight: 600 }}>→</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Matches Header + Level Pills (matches Figma Photography matches) */}
      <div className="flex-between">
        <div>
          <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700 }}>
            {query ? `${query} matches` : 'All available teachers'}
          </h2>
          <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            {activePeers.length} {activePeers.length === 1 ? 'teacher' : 'teachers'} found
          </div>
        </div>

        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${levelFilter === 'All' ? 'active' : ''}`}
            onClick={() => setLevelFilter('All')}
          >
            All levels
          </button>
          <button
            type="button"
            className={`tab-btn ${levelFilter === 'Advanced' ? 'active' : ''}`}
            onClick={() => setLevelFilter('Advanced')}
          >
            Advanced only
          </button>
        </div>
      </div>

      {/* Teacher Match Cards or Empty State */}
      {activePeers.length === 0 ? (
        <EmptyState
          icon={SearchIcon}
          title="No matches found"
          description="No teachers matched your current skill search or level filter."
          actionLabel="Clear search"
          onAction={resetFilters}
        />
      ) : (
        <div className="grid-2">
          {activePeers.map((peer, idx) => {
            const primarySkill = peer.skillsTeach[0];
            return (
              <div
                key={peer.id}
                className="card"
                style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
              >
                <div className="flex-between" style={{ alignItems: 'flex-start' }}>
                  <div className="flex-center" style={{ gap: 12 }}>
                    <Avatar name={peer.name} color={peer.avatarColor} size={46} />
                    <div>
                      <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
                        {peer.name}
                      </h3>
                      <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                        {peer.headline}
                      </div>
                    </div>
                  </div>
                  {idx === 0 && <span className="badge badge-blue">Top match</span>}
                </div>

                <div
                  className="flex-center"
                  style={{ gap: 10, fontSize: 13, color: 'var(--text-muted)' }}
                >
                  <span className="badge badge-blue">
                    {primarySkill?.level || 'Intermediate'}
                  </span>
                  <span className="flex-center" style={{ gap: 5 }}>
                    <ClockIcon size={14} /> {peer.experience}
                  </span>
                </div>

                <div
                  style={{
                    padding: '9px 12px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-subtle)',
                    color: 'var(--primary-600)',
                    fontSize: 13,
                    fontWeight: 500,
                  }}
                >
                  ✓ {peer.learningPreferences}
                </div>

                <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ flex: 1 }}
                    onClick={() => setSelectedTeacher(peer)}
                  >
                    View profile →
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => openRequestModal(peer)}
                  >
                    Request session
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* How matching works info banner (matches Figma) */}
      <div className="info-banner">
        <div className="flex-center" style={{ gap: 8, marginBottom: 4 }}>
          <InfoIcon size={17} color="var(--primary-600)" />
          <strong>How matching works</strong>
        </div>
        <div style={{ fontSize: 13.5, color: 'var(--text-muted)', paddingLeft: 25 }}>
          Look for a teacher who offers your skill, has relevant experience, and can
          teach at your level.
        </div>
      </div>

      {/* Teacher Profile Modal */}
      <Modal
        isOpen={Boolean(selectedTeacher)}
        onClose={() => setSelectedTeacher(null)}
        title="Teacher profile"
        size="lg"
        footer={
          selectedTeacher && (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setSelectedTeacher(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => openRequestModal(selectedTeacher)}
              >
                Request a session
              </button>
            </>
          )
        }
      >
        {selectedTeacher && (
          <div className="stack-md">
            <div className="flex-center" style={{ gap: 14 }}>
              <Avatar
                name={selectedTeacher.name}
                color={selectedTeacher.avatarColor}
                size={60}
              />
              <div>
                <h3 style={{ margin: 0, fontSize: 20 }}>{selectedTeacher.name}</h3>
                <div style={{ color: 'var(--text-muted)', fontSize: 13.5 }}>
                  {selectedTeacher.headline}
                </div>
                <div
                  className="flex-center"
                  style={{ gap: 8, marginTop: 4, fontSize: 12.5, color: 'var(--text-muted)' }}
                >
                  <span className="flex-center" style={{ gap: 4 }}>
                    <MapPinIcon size={13} /> {selectedTeacher.location}
                  </span>
                  <span>•</span>
                  <StarRating value={selectedTeacher.rating} size={13} />
                  <span>
                    {selectedTeacher.rating} ({selectedTeacher.reviewCount} reviews)
                  </span>
                </div>
              </div>
            </div>

            <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              {selectedTeacher.bio}
            </p>

            <div>
              <div className="form-label" style={{ marginBottom: 8 }}>
                Skills offered
              </div>
              <div className="stack-sm">
                {selectedTeacher.skillsTeach.map((sk) => (
                  <div
                    key={sk.id}
                    style={{
                      padding: 12,
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div className="flex-between">
                      <strong>{sk.name}</strong>
                      <span className="badge badge-blue">{sk.level}</span>
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 3 }}>
                      {sk.description}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="form-label" style={{ marginBottom: 8 }}>
                Availability
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {selectedTeacher.availability.map((slot) => (
                  <span key={slot} className="badge badge-gray">
                    {slot}
                  </span>
                ))}
              </div>
            </div>

            {reviews.filter((r) => r.targetUserId === selectedTeacher.id).length > 0 && (
              <div>
                <div className="form-label" style={{ marginBottom: 8 }}>
                  Recent reviews
                </div>
                {reviews
                  .filter((r) => r.targetUserId === selectedTeacher.id)
                  .map((rev) => (
                    <div
                      key={rev.id}
                      style={{
                        padding: 10,
                        borderRadius: 'var(--radius-md)',
                        backgroundColor: 'var(--bg-subtle)',
                      }}
                    >
                      <div className="flex-between">
                        <strong>{rev.authorName}</strong>
                        <StarRating value={rev.rating} size={13} />
                      </div>
                      <p style={{ margin: '4px 0 0', fontSize: 13 }}>{rev.comment}</p>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Request Session Modal & Confirmation */}
      <Modal
        isOpen={Boolean(requestTarget)}
        onClose={() => {
          setRequestTarget(null);
          setConfirmedRequest(null);
        }}
        title={
          confirmedRequest
            ? 'Request sent'
            : `Request a session with ${requestTarget?.name || ''}`
        }
        footer={
          confirmedRequest ? (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setRequestTarget(null);
                  setConfirmedRequest(null);
                  setActivePage('learning');
                }}
              >
                View learning requests
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setRequestTarget(null);
                  setConfirmedRequest(null);
                }}
              >
                Done
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setRequestTarget(null)}
              >
                Cancel
              </button>
              <button type="submit" form="request-session-form" className="btn btn-primary">
                Send request
              </button>
            </>
          )
        }
      >
        {requestTarget && !confirmedRequest && (
          <form id="request-session-form" onSubmit={handleRequestSubmit}>
            <div className="form-group">
              <label className="form-label">Skill to learn</label>
              <select
                className="form-select"
                value={reqSkill}
                onChange={(e) => setReqSkill(e.target.value)}
              >
                {requestTarget.skillsTeach.map((sk) => (
                  <option key={sk.id} value={sk.name}>
                    {sk.name} ({sk.level})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Preferred time</label>
              <select
                className="form-select"
                value={preferredSlot}
                onChange={(e) => setPreferredSlot(e.target.value)}
              >
                {requestTarget.availability.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Message</label>
              <textarea
                rows={3}
                className="form-textarea"
                value={reqNote}
                onChange={(e) => setReqNote(e.target.value)}
                placeholder={`Introduce yourself and share what you'd like to practice...`}
              />
            </div>
          </form>
        )}

        {confirmedRequest && (
          <div style={{ textAlign: 'center', padding: '10px 6px' }}>
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: '9999px',
                backgroundColor: 'var(--success-50)',
                color: 'var(--success-600)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 12,
              }}
            >
              <CheckCircleIcon size={26} />
            </div>
            <h3 style={{ margin: '0 0 6px', fontSize: 18 }}>
              Request sent to {confirmedRequest.toUserName}
            </h3>
            <p style={{ margin: '0 0 12px', color: 'var(--text-muted)' }}>
              Your learning request for <strong>{confirmedRequest.requestedSkill}</strong>{' '}
              ({confirmedRequest.preferredSlot}) has been sent to {confirmedRequest.toUserName}.
            </p>
            <span className="badge badge-amber">Pending Tutor Response</span>
          </div>
        )}
      </Modal>
    </div>
  );
}
