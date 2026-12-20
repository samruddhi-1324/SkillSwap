import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { getAccessToken } from '../../api/client';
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
    apiCreateBookingRequest,
    apiRequest,
    refreshBackendWorkspace,
    backendCatalogSkills,
    setActivePage,
  } = useApp();

  const [query, setQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState('All'); // 'All' | 'Advanced'

  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [teacherReviewsData, setTeacherReviewsData] = useState(null);
  const [requestTarget, setRequestTarget] = useState(null);

  useEffect(() => {
    if (!selectedTeacher || !getAccessToken()) return;
    const numericId = Number(selectedTeacher.id);
    if (!Number.isInteger(numericId) || numericId <= 0) return;
    let cancelled = false;
    apiRequest(`/reviews/users/${numericId}`)
      .then((data) => {
        if (!cancelled) setTeacherReviewsData(data);
      })
      .catch(() => {
        if (!cancelled) setTeacherReviewsData(null);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedTeacher, apiRequest]);
  const [reqSkill, setReqSkill] = useState('');
  const [requestType, setRequestType] = useState('SWAP');
  const [offeredSkillName, setOfferedSkillName] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [reqNote, setReqNote] = useState('');
  const [confirmedRequest, setConfirmedRequest] = useState(null);
  const [paymentStep, setPaymentStep] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('upi'); // 'upi' | 'card' | 'netbanking'
  const [upiId, setUpiId] = useState('student@upi');
  const [cardLast4, setCardLast4] = useState('4242');
  const [paymentAmountInput, setPaymentAmountInput] = useState('');
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);
  const [paymentReceipt, setPaymentReceipt] = useState(null);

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
    setPaymentStep(false);
    setPaymentReceipt(null);
    setPaymentMethod('upi');
    setPaymentSubmitting(false);
    setBookingError('');
    setRequestTarget(teacher);
    const firstSkill = teacher.skillsTeach[0];
    setReqSkill(firstSkill?.name || '');
    setPaymentAmountInput(
      firstSkill?.price != null && Number(firstSkill.price) > 0
        ? String(Number(firstSkill.price))
        : '500'
    );
    const defaultOffered = currentUser.skillsTeach[0]?.name || '';
    setOfferedSkillName(defaultOffered);
    setRequestType(defaultOffered ? 'SWAP' : 'PAID');
    setReqNote('');
  };

  const selectedTeacherSkillObj = requestTarget?.skillsTeach?.find(
    (s) => s.name.toLowerCase() === reqSkill.toLowerCase()
  );
  const fixedTutorPrice =
    selectedTeacherSkillObj?.price != null && Number(selectedTeacherSkillObj.price) > 0
      ? Number(selectedTeacherSkillObj.price)
      : null;

  const submitFinalRequest = async (withMockPayment = false) => {
    setBookingError('');
    const numericTeacherId = Number(requestTarget?.id);
    const matchedSkill = backendCatalogSkills.find(
      (s) => s.skill_name.toLowerCase() === reqSkill.toLowerCase()
    );
    const matchedOffered = backendCatalogSkills.find(
      (s) => s.skill_name.toLowerCase() === offeredSkillName.toLowerCase()
    );
    const teacherCourseSessions = Number(selectedTeacherSkillObj?.courseSessions) || 3;

    const amountToPay = fixedTutorPrice ?? Number(paymentAmountInput);
    if (withMockPayment && (!amountToPay || Number.isNaN(amountToPay) || amountToPay <= 0)) {
      setBookingError('Please enter a valid payment amount in ₹.');
      return;
    }

    let receipt = null;
    if (withMockPayment) setPaymentSubmitting(true);
    try {
      if (Number.isInteger(numericTeacherId) && numericTeacherId > 0 && matchedSkill) {
        const createdReq = await apiCreateBookingRequest({
          teacher_id: numericTeacherId,
          skill_id: matchedSkill.skill_id,
          request_type: requestType,
          offered_skill_id: requestType === 'SWAP' ? matchedOffered?.skill_id || null : null,
          planned_sessions_count: teacherCourseSessions,
          request_message:
            reqNote.trim() ||
            `Hi ${requestTarget.name}, I would like to learn ${reqSkill} from you.`,
        });

        if (withMockPayment && createdReq?.request_id) {
          const initiated = await apiRequest('/payments/initiate', {
            method: 'POST',
            body: JSON.stringify({
              request_id: createdReq.request_id,
              amount: Number(amountToPay.toFixed(2)),
              currency: 'INR',
              gateway_name: `mock_${paymentMethod}`,
            }),
          });
          const verified = await apiRequest(`/payments/${initiated.payment_id}/verify`, {
            method: 'POST',
            body: JSON.stringify({ payment_status: 'SUCCESS' }),
          });
          receipt = {
            amount: Number(verified?.amount ?? amountToPay),
            currency: verified?.currency || 'INR',
            transaction_reference:
              verified?.transaction_reference || initiated?.transaction_reference || 'MOCK-OK',
            method: paymentMethod.toUpperCase(),
          };
          if (refreshBackendWorkspace) await refreshBackendWorkspace();
        }
      } else if (withMockPayment) {
        receipt = {
          amount: amountToPay,
          currency: 'INR',
          transaction_reference: `MOCK-LOCAL-${Date.now()}`,
          method: paymentMethod.toUpperCase(),
        };
      }
    } catch (err) {
      setBookingError(err.message);
      setPaymentSubmitting(false);
      return;
    } finally {
      if (withMockPayment) setPaymentSubmitting(false);
    }

    const created = createLearningRequest({
      teacher: requestTarget,
      requestedSkill: reqSkill,
      preferredSlot: requestTarget?.availability?.[0] || 'To be scheduled after acceptance',
      note:
        reqNote.trim() ||
        `Hi ${requestTarget.name}, I would like to learn ${reqSkill} from you.`,
    });
    setPaymentReceipt(receipt);
    setPaymentStep(false);
    setConfirmedRequest(created);
  };

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    setBookingError('');

    if (requestType === 'SWAP') {
      const matchedOffered = backendCatalogSkills.find(
        (s) => s.skill_name.toLowerCase() === offeredSkillName.toLowerCase()
      );
      if (!offeredSkillName || !matchedOffered) {
        setBookingError(
          'Please select a valid skill you can teach in exchange, or choose Pay for Tutoring.'
        );
        return;
      }
      await submitFinalRequest(false);
      return;
    }

    // PAID request: open the mock payment screen BEFORE sending the request
    if (fixedTutorPrice) {
      setPaymentAmountInput(String(fixedTutorPrice));
    }
    setPaymentStep(true);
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
        <div className="search-bar-row">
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

                {(primarySkill || peer.experience) && (
                  <div
                    className="flex-center"
                    style={{ gap: 10, fontSize: 13, color: 'var(--text-muted)', flexWrap: 'wrap' }}
                  >
                    {primarySkill && (
                      <span className="badge badge-blue">{primarySkill.level}</span>
                    )}
                    {peer.reviewCount > 0 && (
                      <span className="flex-center" style={{ gap: 4 }}>
                        <StarRating value={peer.rating} size={13} />
                        <strong>{peer.rating}</strong> ({peer.reviewCount})
                      </span>
                    )}
                    {peer.experience && (
                      <span className="flex-center" style={{ gap: 5 }}>
                        <ClockIcon size={14} /> {peer.experience}
                      </span>
                    )}
                  </div>
                )}

                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-subtle)',
                    fontSize: 13,
                  }}
                >
                  <div
                    style={{
                      fontSize: 11.5,
                      fontWeight: 600,
                      color: 'var(--text-muted)',
                      marginBottom: 6,
                    }}
                  >
                    Skills they can teach
                  </div>
                  {peer.skillsTeach.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {peer.skillsTeach.map((sk) => (
                        <div key={sk.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                            <span className="badge badge-blue">
                              {sk.name} · {sk.level}
                            </span>
                            {sk.price != null && Number(sk.price) > 0 ? (
                              <span className="badge badge-amber">₹{Number(sk.price)}</span>
                            ) : (
                              <span className="badge badge-gray">Swap</span>
                            )}
                          </div>
                          {sk.description && (
                            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                              {sk.description}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span style={{ color: 'var(--text-muted)', fontSize: 12.5 }}>
                      No teaching skills listed yet
                    </span>
                  )}
                </div>

                <div
                  style={{
                    padding: '9px 12px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-subtle)',
                    fontSize: 12.5,
                  }}
                >
                  <div
                    style={{
                      fontSize: 11.5,
                      fontWeight: 600,
                      color: 'var(--text-muted)',
                      marginBottom: 5,
                    }}
                  >
                    Available slots
                  </div>
                  {peer.availability && peer.availability.length > 0 ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {peer.availability.map((slot) => (
                        <span key={slot} className="badge badge-green">
                          <ClockIcon size={11} /> {slot}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span style={{ color: 'var(--text-muted)' }}>
                      No custom slots set yet
                    </span>
                  )}
                </div>

                <div className="card-actions-row">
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
                    disabled={peer.skillsTeach.length === 0}
                    title={
                      peer.skillsTeach.length === 0
                        ? 'This user has not added any teaching skills yet'
                        : 'Send a learning request'
                    }
                    onClick={() => openRequestModal(peer)}
                  >
                    {peer.skillsTeach.length === 0 ? 'No teaching skills' : 'Send Learning Request'}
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
            <div className="flex-center" style={{ gap: 14, flexWrap: 'wrap' }}>
              <Avatar
                name={selectedTeacher.name}
                color={selectedTeacher.avatarColor}
                size={60}
              />
              <div style={{ minWidth: 0, flex: '1 1 200px' }}>
                <h3 style={{ margin: 0, fontSize: 20 }}>{selectedTeacher.name}</h3>
                <div style={{ color: 'var(--text-muted)', fontSize: 13.5 }}>
                  {selectedTeacher.headline}
                </div>
                <div
                  className="flex-center"
                  style={{ gap: 8, marginTop: 4, fontSize: 12.5, color: 'var(--text-muted)', flexWrap: 'wrap' }}
                >
                  <span className="flex-center" style={{ gap: 4 }}>
                    <MapPinIcon size={13} /> {selectedTeacher.location}
                  </span>
                  <span>•</span>
                  <StarRating
                    value={
                      teacherReviewsData?.user_id === Number(selectedTeacher.id) &&
                      teacherReviewsData?.average_rating != null
                        ? teacherReviewsData.average_rating
                        : selectedTeacher.rating
                    }
                    size={13}
                  />
                  <span>
                    {teacherReviewsData?.user_id === Number(selectedTeacher.id) &&
                    teacherReviewsData?.average_rating != null
                      ? teacherReviewsData.average_rating
                      : selectedTeacher.rating}{' '}
                    (
                    {teacherReviewsData?.user_id === Number(selectedTeacher.id)
                      ? teacherReviewsData.review_count
                      : selectedTeacher.reviewCount}{' '}
                    reviews)
                  </span>
                </div>
              </div>
            </div>

            <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              {selectedTeacher.bio}
            </p>

            <div>
              <div className="form-label" style={{ marginBottom: 8 }}>
                Available time slots
              </div>
              {selectedTeacher.availability && selectedTeacher.availability.length > 0 ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {selectedTeacher.availability.map((slot) => (
                    <span key={slot} className="badge badge-green">
                      <ClockIcon size={12} /> {slot}
                    </span>
                  ))}
                </div>
              ) : (
                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  No custom slots set yet
                </span>
              )}
            </div>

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
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        {sk.price != null && Number(sk.price) > 0 && (
                          <span className="badge badge-amber">₹{Number(sk.price)}</span>
                        )}
                        <span className="badge badge-blue">{sk.level}</span>
                      </div>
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

            {(() => {
              const liveReviews =
                teacherReviewsData?.user_id === Number(selectedTeacher.id)
                  ? teacherReviewsData.reviews || []
                  : [];
              const fallbackReviews = reviews.filter((r) => r.targetUserId === selectedTeacher.id);
              const items = liveReviews.length > 0 ? liveReviews : fallbackReviews;
              if (items.length === 0) return null;
              return (
                <div>
                  <div className="form-label" style={{ marginBottom: 8 }}>
                    Reviews ({items.length})
                  </div>
                  <div className="stack-sm">
                    {items.map((rev) => (
                      <div
                        key={rev.review_id || rev.id}
                        style={{
                          padding: 10,
                          borderRadius: 'var(--radius-md)',
                          backgroundColor: 'var(--bg-subtle)',
                        }}
                      >
                        <div className="flex-between">
                          <strong>{rev.reviewer_name || rev.authorName || 'Student'}</strong>
                          <StarRating value={rev.rating} size={13} />
                        </div>
                        {rev.comment && (
                          <p style={{ margin: '4px 0 0', fontSize: 13 }}>{rev.comment}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </Modal>

      {/* Request Session Modal & Confirmation */}
      <Modal
        isOpen={Boolean(requestTarget)}
        onClose={() => {
          setRequestTarget(null);
          setConfirmedRequest(null);
          setPaymentStep(false);
          setPaymentReceipt(null);
        }}
        title={
          confirmedRequest
            ? paymentReceipt
              ? 'Payment complete & request sent'
              : 'Request sent'
            : paymentStep
              ? `Payment Checkout — ${reqSkill}`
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
                  setPaymentStep(false);
                  setPaymentReceipt(null);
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
                  setPaymentStep(false);
                  setPaymentReceipt(null);
                }}
              >
                Done
              </button>
            </>
          ) : paymentStep ? (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={paymentSubmitting}
                onClick={() => {
                  setBookingError('');
                  setPaymentStep(false);
                }}
              >
                ← Back
              </button>
              <button
                type="submit"
                form="mock-payment-checkout-form"
                className="btn btn-primary"
                disabled={paymentSubmitting}
              >
                {paymentSubmitting
                  ? 'Processing payment...'
                  : `Pay ₹${fixedTutorPrice ?? (Number(paymentAmountInput) || 0)} & Send Request`}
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
                {requestType === 'PAID' ? 'Proceed to Payment' : 'Send request'}
              </button>
            </>
          )
        }
      >
        {requestTarget && !confirmedRequest && !paymentStep && (
          <form id="request-session-form" onSubmit={handleRequestSubmit}>
            <div className="grid-2" style={{ gap: 12 }}>
              <div className="form-group">
                <label className="form-label">Skill to learn</label>
                <select
                  className="form-select"
                  value={reqSkill}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setReqSkill(nextName);
                    const nextObj = requestTarget.skillsTeach.find((s) => s.name === nextName);
                    setPaymentAmountInput(
                      nextObj?.price != null && Number(nextObj.price) > 0
                        ? String(Number(nextObj.price))
                        : '500'
                    );
                  }}
                >
                  {requestTarget.skillsTeach.map((sk) => (
                    <option key={sk.id} value={sk.name}>
                      {sk.name} ({sk.level} • {sk.courseSessions || 3} sessions)
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Pay or Swap</label>
                <select
                  className="form-select"
                  value={requestType}
                  onChange={(e) => setRequestType(e.target.value)}
                >
                  <option value="SWAP">Swap Skill (Free Exchange)</option>
                  <option value="PAID">
                    {(() => {
                      const sel = requestTarget.skillsTeach.find((s) => s.name === reqSkill);
                      return sel?.price != null && Number(sel.price) > 0
                        ? `Pay for Tutoring (₹${Number(sel.price)})`
                        : 'Pay for Tutoring';
                    })()}
                  </option>
                </select>
              </div>
            </div>

            {requestType === 'SWAP' && (
              <div className="form-group">
                <label className="form-label">Skill you offer in return</label>
                <select
                  className="form-select"
                  value={offeredSkillName}
                  onChange={(e) => setOfferedSkillName(e.target.value)}
                >
                  {currentUser.skillsTeach.length > 0 ? (
                    currentUser.skillsTeach.map((sk) => (
                      <option key={sk.id} value={sk.name}>
                        {sk.name} ({sk.level})
                      </option>
                    ))
                  ) : (
                    <option value="">Add a teaching skill in My skills first</option>
                  )}
                </select>
              </div>
            )}

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Message (optional)</label>
              <textarea
                rows={3}
                className="form-textarea"
                value={reqNote}
                onChange={(e) => setReqNote(e.target.value)}
                placeholder="Introduce yourself and share what you'd like to learn..."
              />
            </div>

            {bookingError && (
              <div className="form-error" style={{ marginTop: 8 }}>
                {bookingError}
              </div>
            )}
          </form>
        )}

        {requestTarget && !confirmedRequest && paymentStep && (
          <form
            id="mock-payment-checkout-form"
            onSubmit={async (e) => {
              e.preventDefault();
              await submitFinalRequest(true);
            }}
            className="stack-md"
          >
            <div
              style={{
                padding: '12px 14px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
                fontSize: 13.5,
              }}
            >
              <div className="flex-between" style={{ marginBottom: 6 }}>
                <span style={{ color: 'var(--text-muted)' }}>Tutor</span>
                <strong>{requestTarget.name}</strong>
              </div>
              <div className="flex-between" style={{ marginBottom: 6 }}>
                <span style={{ color: 'var(--text-muted)' }}>Skill</span>
                <strong>{reqSkill}</strong>
              </div>
              <div className="flex-between" style={{ marginBottom: 6 }}>
                <span style={{ color: 'var(--text-muted)' }}>Planned sessions</span>
                <strong>{selectedTeacherSkillObj?.courseSessions || 3} sessions</strong>
              </div>
              <div
                className="flex-between"
                style={{
                  marginTop: 8,
                  paddingTop: 8,
                  borderTop: '1px solid var(--border-subtle)',
                  fontSize: 15,
                }}
              >
                <strong>Total Amount</strong>
                <strong style={{ color: 'var(--primary-600)' }}>
                  ₹{fixedTutorPrice ?? (Number(paymentAmountInput) || 0)}
                </strong>
              </div>
            </div>

            {fixedTutorPrice == null && (
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Amount to pay (₹)</label>
                <input
                  type="number"
                  min={1}
                  step="1"
                  className="form-input"
                  value={paymentAmountInput}
                  onChange={(e) => setPaymentAmountInput(e.target.value)}
                  placeholder="Enter amount in ₹"
                />
              </div>
            )}

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Payment method (Demo / Temporary)</label>
              <div className="tabs" style={{ marginBottom: 10 }}>
                <button
                  type="button"
                  className={`tab-btn ${paymentMethod === 'upi' ? 'active' : ''}`}
                  onClick={() => setPaymentMethod('upi')}
                >
                  UPI
                </button>
                <button
                  type="button"
                  className={`tab-btn ${paymentMethod === 'card' ? 'active' : ''}`}
                  onClick={() => setPaymentMethod('card')}
                >
                  Card
                </button>
                <button
                  type="button"
                  className={`tab-btn ${paymentMethod === 'netbanking' ? 'active' : ''}`}
                  onClick={() => setPaymentMethod('netbanking')}
                >
                  Net Banking
                </button>
              </div>

              {paymentMethod === 'upi' && (
                <input
                  type="text"
                  className="form-input"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="yourname@upi"
                />
              )}
              {paymentMethod === 'card' && (
                <div className="grid-2" style={{ gap: 10 }}>
                  <input
                    type="text"
                    className="form-input"
                    value={`•••• •••• •••• ${cardLast4}`}
                    onChange={(e) => setCardLast4(e.target.value.slice(-4))}
                    placeholder="Card number"
                  />
                  <input type="text" className="form-input" defaultValue="12/28" placeholder="MM/YY" />
                </div>
              )}
              {paymentMethod === 'netbanking' && (
                <select className="form-select" defaultValue="HDFC">
                  <option value="HDFC">HDFC Bank (Demo)</option>
                  <option value="SBI">State Bank of India (Demo)</option>
                  <option value="ICICI">ICICI Bank (Demo)</option>
                </select>
              )}
            </div>

            <div className="info-banner" style={{ margin: 0, fontSize: 12.5 }}>
              <strong>Mock Payment Mode:</strong> This is a temporary checkout for testing. No real money is charged, and your learning request is sent immediately after confirmation.
            </div>

            {bookingError && <div className="form-error">{bookingError}</div>}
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
              {paymentReceipt
                ? `Payment of ₹${paymentReceipt.amount} successful & request sent!`
                : `Request sent to ${confirmedRequest.toUserName}`}
            </h3>
            <p style={{ margin: '0 0 12px', color: 'var(--text-muted)' }}>
              Your learning request for <strong>{confirmedRequest.requestedSkill}</strong>{' '}
              has been sent to {confirmedRequest.toUserName}.
            </p>
            {paymentReceipt && (
              <div
                style={{
                  fontSize: 12.5,
                  color: 'var(--text-secondary)',
                  backgroundColor: 'var(--bg-subtle)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  padding: '8px 12px',
                  marginBottom: 12,
                }}
              >
                Ref: <strong>{paymentReceipt.transaction_reference}</strong> • Method:{' '}
                {paymentReceipt.method}
              </div>
            )}
            <span className="badge badge-amber">Pending Tutor Response</span>
          </div>
        )}
      </Modal>
    </div>
  );
}
