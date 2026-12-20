import { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { getAccessToken } from '../../api/client';
import { Avatar } from '../../components/common/Avatar';
import { Modal } from '../../components/common/Modal';
import { EmptyState } from '../../components/common/EmptyState';
import {
  ChevronLeftIcon,
  ClockIcon,
  MessageSquareIcon,
  SendIcon,
} from '../../components/common/Icons';

const STATUS_BADGE = {
  'Pending Tutor Response': 'badge-amber',
  'Swap Proposed': 'badge-blue',
  'Payment Proposed': 'badge-blue',
  Accepted: 'badge-green',
  'Payment Completed': 'badge-green',
  Rejected: 'badge-red',
};

export function LearningPage() {
  const {
    currentUser,
    users,
    requests,
    threads,
    backendRequests,
    backendSessions,
    backendCatalogSkills,
    proposeSkillSwap,
    proposePaidLearning,
    rejectRequest,
    acceptSwapProposal,
    completePaidProposal,
    sendMessage,
    apiRequest,
    apiFetchAvailableSlots,
    refreshBackendWorkspace,
    addToast,
    setActivePage,
  } = useApp();

  const [tab, setTab] = useState('sent'); // 'sent' | 'incoming' | 'messages'
  const [activeThreadId, setActiveThreadId] = useState(threads[0]?.id || '');
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [draftMessage, setDraftMessage] = useState('');
  const [backendMessages, setBackendMessages] = useState([]);

  const isOnline = Boolean(getAccessToken());

  useEffect(() => {
    if (!isOnline) return;
    let cancelled = false;
    apiRequest('/messages')
      .then((data) => {
        if (!cancelled) setBackendMessages(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (!cancelled) setBackendMessages([]);
      });
    return () => {
      cancelled = true;
    };
  }, [isOnline, backendRequests.length, tab, apiRequest]);

  // Tutor Option A: Swap Skill modal
  const [swapTargetReq, setSwapTargetReq] = useState(null);
  const [selectedSwapSkill, setSelectedSwapSkill] = useState('');

  // Tutor Option B: Paid Learning modal
  const [paidTargetReq, setPaidTargetReq] = useState(null);
  const [feeInput, setFeeInput] = useState('500');
  const [feeError, setFeeError] = useState('');

  // Student: Payment Checkout modal
  const [checkoutReq, setCheckoutReq] = useState(null);

  const format12Hr = (tStr) => {
    if (!tStr) return '';
    const [hStr, mStr] = tStr.slice(0, 5).split(':');
    let h = Number(hStr);
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${String(h).padStart(2, '0')}:${mStr} ${ampm}`;
  };

  const toMinutes = (tStr) => {
    const [hStr, mStr] = tStr.slice(0, 5).split(':');
    return Number(hStr) * 60 + Number(mStr);
  };

  // Accepted request -> Book Sessions modal
  const [scheduleReq, setScheduleReq] = useState(null);
  const [scheduleDirection, setScheduleDirection] = useState('main');
  const [scheduleMode, setScheduleMode] = useState('ONLINE');
  const [scheduleLink, setScheduleLink] = useState('');
  const [scheduleLocation, setScheduleLocation] = useState('');
  const [availableSlotOptions, setAvailableSlotOptions] = useState([]);
  const [selectedSessions, setSelectedSessions] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [scheduleError, setScheduleError] = useState('');
  const [scheduleSubmitting, setScheduleSubmitting] = useState(false);

  const getUserNameById = (uid) => {
    const idStr = String(uid ?? '');
    if (!idStr) return 'User';
    if (String(currentUser?.id) === idStr) return currentUser.name || 'You';
    const match = users.find((u) => String(u.id) === idStr);
    return match?.name || `User #${idStr}`;
  };

  const getBookedSessionsForDirection = (requestId, skillId) =>
    (Array.isArray(backendSessions) ? backendSessions : []).filter(
      (s) =>
        Number(s.request_id) === Number(requestId) &&
        Number(s.session_skill_id) === Number(skillId) &&
        !['CANCELLED', 'EXPIRED', 'REJECTED'].includes(String(s.session_status || '').toUpperCase())
    );

  const openBookSessionsModal = (reqObj) => {
    const isRequestTeacher =
      String(currentUser?.id) === String(reqObj?.teacher_id ?? reqObj?.toUserId);
    // Each participant only books the OTHER person's teaching slots:
    // - Original learner books the tutor's skill ('main')
    // - Original tutor in a SWAP books the learner's offered skill ('exchange')
    const initialDir =
      reqObj?.request_type === 'SWAP' && reqObj?.offered_skill_id && isRequestTeacher
        ? 'exchange'
        : 'main';

    setScheduleReq(reqObj);
    setScheduleDirection(initialDir);
    setAvailableSlotOptions([]);
    setSelectedSessions([]);
    setScheduleError('');
    setSlotsLoading(true);
  };

  const requiredSessionCount = Math.max(
    1,
    Number(scheduleReq?.planned_sessions_count) || 3
  );

  const mainTeacherId = scheduleReq
    ? Number(scheduleReq.teacher_id || scheduleReq.toUserId)
    : null;
  const exchangeTeacherId = scheduleReq
    ? Number(scheduleReq.learner_id || scheduleReq.fromUserId)
    : null;
  const mainTeacherName = scheduleReq ? getUserNameById(mainTeacherId) : 'Tutor';
  const exchangeTeacherName = scheduleReq ? getUserNameById(exchangeTeacherId) : 'Partner';

  const mainBookedSessions =
    scheduleReq?.isBackend
      ? getBookedSessionsForDirection(scheduleReq.request_id, scheduleReq.skill_id)
      : [];
  const exchangeBookedSessions =
    scheduleReq?.isBackend && scheduleReq.offered_skill_id
      ? getBookedSessionsForDirection(scheduleReq.request_id, scheduleReq.offered_skill_id)
      : [];

  const activeScheduleTeacherId = scheduleReq
    ? scheduleDirection === 'exchange'
      ? exchangeTeacherId
      : mainTeacherId
    : null;
  const activeTeacherName =
    scheduleDirection === 'exchange' ? exchangeTeacherName : mainTeacherName;
  const activeSkillName = scheduleReq
    ? scheduleDirection === 'exchange'
      ? scheduleReq.offeredSkillName || 'Swapped Skill'
      : scheduleReq.requestedSkill || 'Skill'
    : '';
  const activeBookedSessions =
    scheduleDirection === 'exchange' ? exchangeBookedSessions : mainBookedSessions;
  const remainingSessionCount = scheduleReq?.isBackend
    ? Math.max(0, requiredSessionCount - activeBookedSessions.length)
    : requiredSessionCount;
  const isActiveDirectionComplete =
    Boolean(scheduleReq?.isBackend) && remainingSessionCount === 0;

  useEffect(() => {
    if (!scheduleReq || !activeScheduleTeacherId) return;
    if (!Number.isInteger(activeScheduleTeacherId) || activeScheduleTeacherId <= 0) return;

    let cancelled = false;
    const dayIdxMap = {
      SUNDAY: 0,
      MONDAY: 1,
      TUESDAY: 2,
      WEDNESDAY: 3,
      THURSDAY: 4,
      FRIDAY: 5,
      SATURDAY: 6,
    };

    const loadAllUpcomingSlots = async () => {
      try {
        const wins = await apiRequest(`/availability/users/${activeScheduleTeacherId}`);
        const windows = Array.isArray(wins) ? wins : [];
        const base = new Date();
        base.setHours(0, 0, 0, 0);

        // Pick the single next free upcoming date for each saved tutor availability window
        const resolved = await Promise.all(
          windows.map(async (w) => {
            const targetIdx = dayIdxMap[w.day_of_week] ?? 0;
            const durMins = Math.max(30, toMinutes(w.end_time) - toMinutes(w.start_time));
            const allowedDur = durMins >= 90 ? 90 : durMins >= 60 ? 60 : 30;
            let diff = (targetIdx - base.getDay() + 7) % 7;
            if (diff === 0) diff = 7;

            for (let week = 0; week < 4; week += 1) {
              const dObj = new Date(base.getTime() + (diff + week * 7) * 86400000);
              const dateStr = dObj.toLocaleDateString('en-CA');
              const cand = {
                id: `${dateStr}|${w.start_time.slice(0, 5)}|${w.end_time.slice(0, 5)}`,
                session_date: dateStr,
                dayShort: w.day_of_week.slice(0, 3),
                start_time: w.start_time,
                end_time: w.end_time,
                duration_minutes: allowedDur,
                timezone: w.timezone,
              };
              try {
                const slots = await apiFetchAvailableSlots(
                  activeScheduleTeacherId,
                  cand.session_date,
                  cand.duration_minutes
                );
                const stillFree = Array.isArray(slots)
                  ? slots.some((s) => s.start_time.slice(0, 5) === cand.start_time.slice(0, 5))
                  : true;
                if (stillFree) return cand;
              } catch {
                return cand;
              }
            }
            return null;
          })
        );

        const nextSlots = resolved
          .filter(Boolean)
          .sort((a, b) =>
            `${a.session_date} ${a.start_time}`.localeCompare(`${b.session_date} ${b.start_time}`)
          );

        if (!cancelled) {
          setAvailableSlotOptions(nextSlots);
        }
      } catch {
        if (!cancelled) setAvailableSlotOptions([]);
      } finally {
        if (!cancelled) setSlotsLoading(false);
      }
    };

    loadAllUpcomingSlots();
    return () => {
      cancelled = true;
    };
  }, [scheduleReq, activeScheduleTeacherId, apiRequest, apiFetchAvailableSlots]);

  // When connected to backend, use ONLY real backend requests & messages so your own name never appears in inbox
  const sentRequests = isOnline
    ? []
    : requests.filter((r) => r.fromUserId === currentUser.id);
  const incomingRequests = isOnline
    ? []
    : requests.filter((r) => r.toUserId === currentUser.id);

  const backendThreads = isOnline
    ? backendRequests
        .filter(
          (br) =>
            String(br.learner_id) === String(currentUser.id) ||
            String(br.teacher_id) === String(currentUser.id)
        )
        .map((br) => {
          const isLearner = String(br.learner_id) === String(currentUser.id);
          const partnerId = String(isLearner ? br.teacher_id : br.learner_id);
          const partnerName = getUserNameById(partnerId);
          const mainSkill =
            backendCatalogSkills.find((s) => s.skill_id === br.skill_id)?.skill_name ||
            `Skill #${br.skill_id}`;
          const offSkill = br.offered_skill_id
            ? backendCatalogSkills.find((s) => s.skill_id === br.offered_skill_id)?.skill_name
            : null;
          const skillTopic = offSkill ? `${mainSkill} ↔ ${offSkill}` : mainSkill;

          const reqMessages = backendMessages
            .filter((m) => Number(m.request_id) === Number(br.request_id))
            .map((m) => ({
              id: `bm-${m.message_id}`,
              senderId: String(m.sender_id),
              text: m.message_content,
              timestamp: m.sent_at
                ? new Date(m.sent_at).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : '',
            }));

          const initialMsg = br.request_message
            ? [
                {
                  id: `req-init-${br.request_id}`,
                  senderId: String(br.learner_id),
                  text: br.request_message,
                  timestamp: 'Request note',
                },
              ]
            : [];

          return {
            id: `be-req-${br.request_id}`,
            request_id: br.request_id,
            partnerId,
            partnerName,
            partnerColor: '#284bc5',
            skillTopic,
            unread: 0,
            messages: [...initialMsg, ...reqMessages],
          };
        })
        .filter((t) => String(t.partnerId) !== String(currentUser.id))
    : [];

  const userThreads = isOnline
    ? backendThreads
    : threads.filter(
        (t) =>
          (t.ownerId === currentUser.id ||
            t.partnerId === currentUser.id ||
            t.messages?.some((m) => m.senderId === currentUser.id)) &&
          String(t.partnerId) !== String(currentUser.id)
      );

  const activeThread =
    userThreads.find((t) => t.id === activeThreadId) || userThreads[0] || null;

  const openChatWithPartner = (partnerId) => {
    const match = userThreads.find((t) => String(t.partnerId) === String(partnerId));
    if (match) {
      setActiveThreadId(match.id);
      setMobileChatOpen(true);
    }
    setTab('messages');
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!activeThread || !draftMessage.trim()) return;
    const text = draftMessage.trim();
    setDraftMessage('');

    if (isOnline && activeThread.request_id) {
      try {
        const sent = await apiRequest('/messages', {
          method: 'POST',
          body: JSON.stringify({
            receiver_id: Number(activeThread.partnerId),
            request_id: Number(activeThread.request_id),
            message_content: text,
          }),
        });
        setBackendMessages((prev) => [...prev, sent]);
      } catch (err) {
        addToast(err.message || 'Could not send message.', 'error');
        setDraftMessage(text);
      }
      return;
    }

    sendMessage(activeThread.id, text);
  };

  const getStudentSkillsTeach = (studentId) => {
    const student = users.find((u) => u.id === studentId);
    return student?.skillsTeach || [];
  };

  const openSwapModal = (req) => {
    const studentSkills = getStudentSkillsTeach(req.fromUserId);
    setSwapTargetReq(req);
    setSelectedSwapSkill(studentSkills[0]?.name || '');
  };

  const handleConfirmSwapProposal = (e) => {
    e.preventDefault();
    if (!selectedSwapSkill) return;
    proposeSkillSwap(swapTargetReq.id, selectedSwapSkill);
    setSwapTargetReq(null);
  };

  const openPaidModal = (req) => {
    setPaidTargetReq(req);
    setFeeInput('500');
    setFeeError('');
  };

  const handleConfirmPaidProposal = (e) => {
    e.preventDefault();
    const numericFee = Number(feeInput);
    if (!feeInput || Number.isNaN(numericFee) || numericFee <= 0) {
      setFeeError('Please enter a valid lesson fee in ₹.');
      return;
    }
    proposePaidLearning(paidTargetReq.id, numericFee);
    setPaidTargetReq(null);
  };

  const renderStatusBadge = (status) => (
    <span className={`badge ${STATUS_BADGE[status] || 'badge-gray'}`}>{status}</span>
  );

  return (
    <div className="stack-lg">
      <div className="page-header-block" style={{ marginBottom: 0 }}>
        <h1 className="page-h1">Learning & Tutor Requests</h1>
        <p className="page-lead">
          Track requests you sent to tutors, respond to students in your tutor inbox, and
          message partners.
        </p>
      </div>

      <div className="flex-between" style={{ flexWrap: 'wrap' }}>
        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${tab === 'sent' ? 'active' : ''}`}
            onClick={() => setTab('sent')}
          >
            Sent Requests ({isOnline ? backendRequests.filter((r) => String(r.learner_id) === String(currentUser.id)).length : sentRequests.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'incoming' ? 'active' : ''}`}
            onClick={() => setTab('incoming')}
          >
            Tutor Incoming Requests ({incomingRequests.length + backendRequests.filter((r) => String(r.teacher_id) === String(currentUser.id)).length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'messages' ? 'active' : ''}`}
            onClick={() => setTab('messages')}
          >
            Messages ({userThreads.length})
          </button>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setActivePage('discovery')}
        >
          Find a teacher
        </button>
      </div>

      {/* STUDENT VIEW: SENT REQUESTS */}
      {tab === 'sent' && (
        <div className="stack-md">
          {backendRequests
            .filter((r) => String(r.learner_id) === String(currentUser.id))
            .map((br) => {
              const sk = backendCatalogSkills.find((s) => s.skill_id === br.skill_id);
              const offSk = br.offered_skill_id
                ? backendCatalogSkills.find((s) => s.skill_id === br.offered_skill_id)
                : null;
              const planned = Math.max(1, Number(br.planned_sessions_count) || 3);
              const mainBooked = getBookedSessionsForDirection(br.request_id, br.skill_id).length;
              const offBooked = br.offered_skill_id
                ? getBookedSessionsForDirection(br.request_id, br.offered_skill_id).length
                : 0;
              return (
                <div key={`be-sent-${br.request_id}`} className="card">
                  <div className="flex-between">
                    <div>
                      <strong>
                        Request #{br.request_id}: {sk?.skill_name || `Skill #${br.skill_id}`}
                      </strong>{' '}
                      <span className="badge badge-blue">{br.request_type}</span>{' '}
                      <span className="badge badge-amber">{br.request_status}</span>
                      <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4 }}>
                        Teacher: <strong>{getUserNameById(br.teacher_id)}</strong>
                        {offSk && (
                          <>
                            {' '}• Swap for <strong>{offSk.skill_name}</strong> (you teach)
                          </>
                        )}
                      </div>
                      {br.request_status === 'ACCEPTED' && (
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                          <span className={`badge ${mainBooked >= planned ? 'badge-green' : 'badge-gray'}`}>
                            {sk?.skill_name || 'Main'}: {mainBooked}/{planned} booked
                          </span>
                          {offSk && (
                            <span className={`badge ${offBooked >= planned ? 'badge-green' : 'badge-gray'}`}>
                              {offSk.skill_name}: {offBooked}/{planned} booked
                            </span>
                          )}
                        </div>
                      )}
                      {br.request_message && (
                        <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 6 }}>
                          {br.request_message}
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {br.request_status === 'ACCEPTED' && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() =>
                            openBookSessionsModal({
                              isBackend: true,
                              request_id: br.request_id,
                              teacher_id: br.teacher_id,
                              learner_id: br.learner_id,
                              skill_id: br.skill_id,
                              offered_skill_id: br.offered_skill_id,
                              request_type: br.request_type,
                              requestedSkill: sk?.skill_name || `Skill #${br.skill_id}`,
                              offeredSkillName: offSk?.skill_name || null,
                              planned_sessions_count: br.planned_sessions_count || 3,
                            })
                          }
                        >
                          {mainBooked >= planned
                            ? 'View Booked Slots'
                            : `Book ${sk?.skill_name || 'Sessions'}`}
                        </button>
                      )}
                      {br.request_status === 'PENDING' && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={async () => {
                            try {
                              await apiRequest(`/requests/${br.request_id}/cancel`, {
                                method: 'PATCH',
                              });
                              await refreshBackendWorkspace();
                              addToast('Request cancelled.');
                            } catch (err) {
                              addToast(err.message, 'error');
                            }
                          }}
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          {sentRequests.length === 0 &&
          (!isOnline ||
            backendRequests.filter((r) => String(r.learner_id) === String(currentUser.id))
              .length === 0) ? (
            <EmptyState
              icon={SendIcon}
              title="No learning requests sent yet"
              description="Search for a skill you want to learn and send a request to a tutor."
              actionLabel="Find a teacher"
              onAction={() => setActivePage('discovery')}
            />
          ) : (
            sentRequests.map((req) => (
              <div key={req.id} className="card">
                <div className="flex-between" style={{ alignItems: 'flex-start' }}>
                  <div className="flex-center" style={{ gap: 12 }}>
                    <Avatar name={req.toUserName} color="#284bc5" size={44} />
                    <div>
                      <div className="flex-center" style={{ gap: 8, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: 15.5 }}>
                          Tutor: {req.toUserName}
                        </strong>
                        {renderStatusBadge(req.status)}
                      </div>
                      <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
                        Requested skill: <strong>{req.requestedSkill}</strong>
                      </div>
                    </div>
                  </div>
                  <div
                    className="flex-center"
                    style={{ fontSize: 12.5, color: 'var(--text-muted)' }}
                  >
                    <ClockIcon size={14} /> {req.preferredSlot} • {req.createdAt}
                  </div>
                </div>

                {req.note && (
                  <p
                    style={{
                      margin: '12px 0',
                      padding: 12,
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--bg-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {req.note}
                  </p>
                )}

                {/* Tutor Proposal Details for Student */}
                {req.status === 'Swap Proposed' && (
                  <div
                    className="info-banner"
                    style={{
                      marginTop: 8,
                      marginBottom: 12,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <strong>Skill Swap Proposed:</strong> {req.toUserName} wants to
                      learn <strong>{req.proposedSwapSkill}</strong> from you in exchange
                      for teaching <strong>{req.requestedSkill}</strong>.
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => acceptSwapProposal(req.id)}
                      >
                        Accept Swap
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => rejectRequest(req.id)}
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                )}

                {req.status === 'Payment Proposed' && (
                  <div
                    className="info-banner"
                    style={{
                      marginTop: 8,
                      marginBottom: 12,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <strong>Paid Learning Proposed:</strong> {req.toUserName} proposed
                      teaching <strong>{req.requestedSkill}</strong> for{' '}
                      <strong>₹{req.proposedFee}</strong>.
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => setCheckoutReq(req)}
                      >
                        Accept & Pay ₹{req.proposedFee}
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => rejectRequest(req.id)}
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                )}

                {req.status === 'Accepted' && req.proposedSwapSkill && (
                  <div style={{ fontSize: 13, color: 'var(--success-600)', marginBottom: 8 }}>
                    Swap confirmed: {req.requestedSkill} ↔ {req.proposedSwapSkill}. Check
                    your Upcoming Sessions.
                  </div>
                )}

                {req.status === 'Payment Completed' && (
                  <div style={{ fontSize: 13, color: 'var(--success-600)', marginBottom: 8 }}>
                    Payment of ₹{req.proposedFee} completed. Check your Upcoming Sessions.
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
                  {(req.status === 'Accepted' || req.status === 'Payment Completed') && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => openBookSessionsModal(req)}
                    >
                      Book Sessions
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => openChatWithPartner(req.toUserId)}
                  >
                    <MessageSquareIcon size={14} /> Message Tutor
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TUTOR VIEW: INCOMING REQUESTS */}
      {tab === 'incoming' && (
        <div className="stack-md">
          {backendRequests
            .filter((r) => String(r.teacher_id) === String(currentUser.id))
            .map((br) => {
              const sk = backendCatalogSkills.find((s) => s.skill_id === br.skill_id);
              const offSk = br.offered_skill_id
                ? backendCatalogSkills.find((s) => s.skill_id === br.offered_skill_id)
                : null;
              const planned = Math.max(1, Number(br.planned_sessions_count) || 3);
              const mainBooked = getBookedSessionsForDirection(br.request_id, br.skill_id).length;
              const offBooked = br.offered_skill_id
                ? getBookedSessionsForDirection(br.request_id, br.offered_skill_id).length
                : 0;
              return (
                <div key={`be-in-${br.request_id}`} className="card">
                  <div className="flex-between">
                    <div>
                      <strong>
                        Incoming #{br.request_id}: {sk?.skill_name || `Skill #${br.skill_id}`}
                      </strong>{' '}
                      <span className="badge badge-blue">{br.request_type}</span>{' '}
                      <span className="badge badge-amber">{br.request_status}</span>
                      <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4 }}>
                        Learner: <strong>{getUserNameById(br.learner_id)}</strong>
                        {offSk && (
                          <>
                            {' '}• Offers to teach <strong>{offSk.skill_name}</strong>
                          </>
                        )}
                      </div>
                      {br.request_status === 'ACCEPTED' && (
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                          <span className={`badge ${mainBooked >= planned ? 'badge-green' : 'badge-gray'}`}>
                            {sk?.skill_name || 'Main'}: {mainBooked}/{planned} booked
                          </span>
                          {offSk && (
                            <span className={`badge ${offBooked >= planned ? 'badge-green' : 'badge-gray'}`}>
                              {offSk.skill_name}: {offBooked}/{planned} booked
                            </span>
                          )}
                        </div>
                      )}
                      {br.request_message && (
                        <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 6 }}>
                          {br.request_message}
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {br.request_status === 'PENDING' && (
                        <>
                          {br.offered_skill_id && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={async () => {
                                try {
                                  await apiRequest(`/requests/${br.request_id}/accept`, {
                                    method: 'PATCH',
                                    body: JSON.stringify({
                                      request_type: 'SWAP',
                                      offered_skill_id: br.offered_skill_id,
                                    }),
                                  });
                                  await refreshBackendWorkspace();
                                  addToast('Accepted as Skill Swap!');
                                } catch (err) {
                                  addToast(err.message, 'error');
                                }
                              }}
                            >
                              Accept Swap Skill
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={async () => {
                              try {
                                await apiRequest(`/requests/${br.request_id}/accept`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ request_type: 'PAID' }),
                                });
                                await refreshBackendWorkspace();
                                addToast('Accepted as Paid Tutoring!');
                              } catch (err) {
                                addToast(err.message, 'error');
                              }
                            }}
                          >
                            No Swap — Pay
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={async () => {
                              try {
                                await apiRequest(`/requests/${br.request_id}/reject`, {
                                  method: 'PATCH',
                                });
                                await refreshBackendWorkspace();
                                addToast('Request rejected.');
                              } catch (err) {
                                addToast(err.message, 'error');
                              }
                            }}
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {br.request_status === 'ACCEPTED' &&
                        (br.request_type === 'SWAP' && br.offered_skill_id ? (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() =>
                              openBookSessionsModal({
                                isBackend: true,
                                request_id: br.request_id,
                                teacher_id: br.teacher_id,
                                learner_id: br.learner_id,
                                skill_id: br.skill_id,
                                offered_skill_id: br.offered_skill_id,
                                request_type: br.request_type,
                                requestedSkill: sk?.skill_name || `Skill #${br.skill_id}`,
                                offeredSkillName: offSk?.skill_name || null,
                                planned_sessions_count: br.planned_sessions_count || 3,
                              })
                            }
                          >
                            {offBooked >= planned
                              ? 'View Booked Slots'
                              : `Book ${offSk?.skill_name || 'Sessions'}`}
                          </button>
                        ) : (
                          <span className="badge badge-gray">
                            Waiting for {getUserNameById(br.learner_id)} to book slots
                          </span>
                        ))}
                    </div>
                  </div>
                </div>
              );
            })}
          {incomingRequests.length === 0 &&
          (!isOnline ||
            backendRequests.filter((r) => String(r.teacher_id) === String(currentUser.id))
              .length === 0) ? (
            <EmptyState
              icon={MessageSquareIcon}
              title="No incoming tutor requests"
              description="When students request lessons for a skill you teach, they will appear here."
            />
          ) : (
            incomingRequests.map((req) => {
              const studentTeachSkills = getStudentSkillsTeach(req.fromUserId);
              return (
                <div key={req.id} className="card">
                  <div className="flex-between" style={{ alignItems: 'flex-start' }}>
                    <div className="flex-center" style={{ gap: 12 }}>
                      <Avatar name={req.fromUserName} size={44} />
                      <div>
                        <div className="flex-center" style={{ gap: 8, flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: 15.5 }}>
                            Student: {req.fromUserName}
                          </strong>
                          {renderStatusBadge(req.status)}
                        </div>
                        <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
                          Wants to learn <strong>{req.requestedSkill}</strong> from you
                        </div>
                      </div>
                    </div>

                    <div
                      className="flex-center"
                      style={{ fontSize: 12.5, color: 'var(--text-muted)' }}
                    >
                      <ClockIcon size={14} /> {req.preferredSlot} • {req.createdAt}
                    </div>
                  </div>

                  {req.note && (
                    <p
                      style={{
                        margin: '12px 0 14px',
                        padding: 12,
                        borderRadius: 'var(--radius-md)',
                        backgroundColor: 'var(--bg-subtle)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {req.note}
                    </p>
                  )}

                  {req.status === 'Swap Proposed' && (
                    <div style={{ fontSize: 13, color: 'var(--primary-600)', marginBottom: 10 }}>
                      You proposed a Skill Swap: learn <strong>{req.proposedSwapSkill}</strong>{' '}
                      from {req.fromUserName}. Waiting for student acceptance.
                    </div>
                  )}

                  {req.status === 'Payment Proposed' && (
                    <div style={{ fontSize: 13, color: 'var(--primary-600)', marginBottom: 10 }}>
                      You proposed Paid Learning at <strong>₹{req.proposedFee}</strong>.
                      Waiting for student payment.
                    </div>
                  )}

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'flex-end',
                      gap: 8,
                      flexWrap: 'wrap',
                    }}
                  >
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => openChatWithPartner(req.fromUserId)}
                    >
                      <MessageSquareIcon size={14} /> Message
                    </button>

                    {req.status === 'Pending Tutor Response' && (
                      <>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => rejectRequest(req.id)}
                        >
                          Reject
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={studentTeachSkills.length === 0}
                          onClick={() => openSwapModal(req)}
                          title={
                            studentTeachSkills.length === 0
                              ? 'Student has no listed teaching skills'
                              : 'Propose a skill exchange'
                          }
                        >
                          Accept Swap Skill
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => openPaidModal(req)}
                        >
                          No Swap — Pay
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* MESSAGING */}
      {tab === 'messages' && (
        <div
          className={`card chat-layout ${mobileChatOpen && activeThread ? 'has-active-thread' : ''}`}
        >
          <div className="chat-sidebar">
            <div
              style={{
                padding: '16px 18px',
                borderBottom: '1px solid var(--border-subtle)',
                fontWeight: 600,
              }}
            >
              Conversations
            </div>
            <div style={{ overflowY: 'auto', flex: 1 }}>
              {userThreads.length === 0 ? (
                <div style={{ padding: 18, fontSize: 13, color: 'var(--text-muted)' }}>
                  No conversations yet.
                </div>
              ) : (
              userThreads.map((thread) => {
                const isSelected = activeThread?.id === thread.id;
                const lastMsg = thread.messages[thread.messages.length - 1];
                return (
                  <button
                    key={thread.id}
                    type="button"
                    onClick={() => {
                      setActiveThreadId(thread.id);
                      setMobileChatOpen(true);
                    }}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '14px 16px',
                      border: 'none',
                      borderBottom: '1px solid var(--border-subtle)',
                      backgroundColor: isSelected ? 'var(--bg-tint)' : 'transparent',
                      cursor: 'pointer',
                      display: 'flex',
                      gap: 11,
                      alignItems: 'flex-start',
                    }}
                  >
                    <Avatar
                      name={thread.partnerName}
                      color={thread.partnerColor}
                      size={38}
                    />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="flex-between" style={{ flexWrap: 'nowrap', alignItems: 'center' }}>
                        <strong style={{ fontSize: 13.5, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {thread.partnerName}
                        </strong>
                        {thread.unread > 0 && (
                          <span className="badge badge-blue">{thread.unread}</span>
                        )}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--primary-600)', marginTop: 2 }}>
                        {thread.skillTopic}
                      </div>
                      <div
                        style={{
                          fontSize: 12.5,
                          color: 'var(--text-muted)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          marginTop: 3,
                        }}
                      >
                        {lastMsg?.text}
                      </div>
                    </div>
                  </button>
                );
              })
              )}
            </div>
          </div>

          {activeThread ? (
            <div className="chat-pane">
              <div
                className="flex-between"
                style={{
                  padding: '12px 16px',
                  borderBottom: '1px solid var(--border-subtle)',
                  alignItems: 'center',
                }}
              >
                <div className="flex-center" style={{ gap: 8, minWidth: 0 }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm chat-back-btn"
                    onClick={() => setMobileChatOpen(false)}
                    aria-label="Back to conversations"
                  >
                    <ChevronLeftIcon size={18} />
                  </button>
                  <Avatar
                    name={activeThread.partnerName}
                    color={activeThread.partnerColor}
                    size={36}
                  />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {activeThread.partnerName}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {activeThread.skillTopic}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setActivePage('sessions')}
                >
                  View Sessions
                </button>
              </div>

              <div
                style={{
                  flex: 1,
                  padding: 16,
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  backgroundColor: '#fafcff',
                }}
              >
                {activeThread.messages.map((msg) => {
                  const isMine = String(msg.senderId) === String(currentUser.id);
                  return (
                    <div
                      key={msg.id}
                      className="chat-bubble-wrap"
                      style={{
                        alignSelf: isMine ? 'flex-end' : 'flex-start',
                      }}
                    >
                      <div
                        style={{
                          padding: '10px 14px',
                          borderRadius: 14,
                          backgroundColor: isMine
                            ? 'var(--primary-600)'
                            : 'var(--bg-surface)',
                          color: isMine ? '#ffffff' : 'var(--text-primary)',
                          border: isMine ? 'none' : '1px solid var(--border-subtle)',
                          boxShadow: 'var(--shadow-xs)',
                          overflowWrap: 'anywhere',
                        }}
                      >
                        {msg.text}
                      </div>
                      <div
                        style={{
                          fontSize: 11,
                          color: 'var(--text-light)',
                          marginTop: 4,
                          textAlign: isMine ? 'right' : 'left',
                        }}
                      >
                        {msg.timestamp}
                      </div>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleSend} className="chat-input-form">
                <input
                  type="text"
                  className="form-input"
                  style={{ minWidth: 0 }}
                  placeholder={`Message ${activeThread.partnerName}...`}
                  value={draftMessage}
                  onChange={(e) => setDraftMessage(e.target.value)}
                />
                <button type="submit" className="btn btn-primary" style={{ flexShrink: 0 }}>
                  <SendIcon size={15} /> Send
                </button>
              </form>
            </div>
          ) : (
            <div style={{ padding: 40, color: 'var(--text-muted)' }}>Select a conversation</div>
          )}
        </div>
      )}

      {/* Book Sessions Modal (shown only after request is accepted) */}
      <Modal
        isOpen={Boolean(scheduleReq)}
        onClose={() => setScheduleReq(null)}
        title={
          scheduleReq
            ? `Book ${activeSkillName} Sessions (${activeTeacherName}'s slots)`
            : 'Book Sessions'
        }
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setScheduleReq(null)}
            >
              {isActiveDirectionComplete ? 'Close' : 'Cancel'}
            </button>
            <button
              type="submit"
              form="book-sessions-after-accept-form"
              className="btn btn-primary"
              disabled={
                scheduleSubmitting ||
                isActiveDirectionComplete ||
                (scheduleReq?.isBackend && selectedSessions.length !== remainingSessionCount)
              }
            >
              {scheduleSubmitting
                ? 'Scheduling...'
                : isActiveDirectionComplete
                  ? 'All Sessions Booked'
                  : scheduleReq?.isBackend
                    ? `Confirm ${selectedSessions.length}/${remainingSessionCount} Sessions`
                    : 'Confirm & Schedule'}
            </button>
          </>
        }
      >
        {scheduleReq && (
          <form
            id="book-sessions-after-accept-form"
            onSubmit={async (e) => {
              e.preventDefault();
              setScheduleError('');
              if (scheduleReq.isBackend) {
                if (isActiveDirectionComplete) return;
                if (selectedSessions.length !== remainingSessionCount) {
                  setScheduleError(
                    `Please select all ${remainingSessionCount} remaining sessions (${selectedSessions.length} selected so far).`
                  );
                  return;
                }
                const isExchange = scheduleDirection === 'exchange';
                const teacherId = isExchange ? scheduleReq.learner_id : scheduleReq.teacher_id;
                const learnerId = isExchange ? scheduleReq.teacher_id : scheduleReq.learner_id;
                const skillId = isExchange ? scheduleReq.offered_skill_id : scheduleReq.skill_id;
                const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
                setScheduleSubmitting(true);
                try {
                  await apiRequest(`/requests/${scheduleReq.request_id}/sessions/batch`, {
                    method: 'POST',
                    body: JSON.stringify({
                      sessions: selectedSessions.map((s) => ({
                        session_skill_id: skillId,
                        teacher_id: teacherId,
                        learner_id: learnerId,
                        session_date: s.session_date,
                        start_time: s.start_time,
                        duration_minutes: s.duration_minutes,
                        session_mode: scheduleMode,
                        meeting_link: scheduleMode === 'ONLINE' ? scheduleLink.trim() || null : null,
                        meeting_location:
                          scheduleMode === 'OFFLINE' ? scheduleLocation.trim() || null : null,
                        timezone: tz,
                      })),
                    }),
                  });
                  await refreshBackendWorkspace();
                  addToast(
                    `Scheduled all ${selectedSessions.length} sessions! Check Today / Pending / Upcoming sessions.`
                  );
                  setScheduleReq(null);
                  setActivePage('sessions');
                } catch (err) {
                  setScheduleError(err.message);
                } finally {
                  setScheduleSubmitting(false);
                }
                return;
              }
              setScheduleReq(null);
              setActivePage('sessions');
            }}
          >
            <div
              className="flex-between"
              style={{
                margin: '0 0 12px',
                padding: '9px 12px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
                fontSize: 13,
                gap: 8,
                flexWrap: 'wrap',
              }}
            >
              <span>
                {isActiveDirectionComplete ? (
                  <>
                    All <strong>{requiredSessionCount}/{requiredSessionCount}</strong> sessions for{' '}
                    <strong>{activeSkillName}</strong> (teacher: <strong>{activeTeacherName}</strong>) are already booked.
                  </>
                ) : (
                  <>
                    Showing <strong>{activeTeacherName}&apos;s</strong> slots for{' '}
                    <strong>{activeSkillName}</strong> ({activeBookedSessions.length}/{requiredSessionCount} already booked).
                  </>
                )}
              </span>
              {!isActiveDirectionComplete && (
                <span
                  className={`badge ${
                    selectedSessions.length === remainingSessionCount ? 'badge-green' : 'badge-amber'
                  }`}
                >
                  {selectedSessions.length} / {remainingSessionCount} selected
                </span>
              )}
            </div>

            {activeBookedSessions.length > 0 && (
              <div
                style={{
                  marginBottom: 12,
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: '#f0fdf4',
                  border: '1px solid #bbf7d0',
                  fontSize: 12.5,
                  color: '#166534',
                }}
              >
                <strong style={{ display: 'block', marginBottom: 4 }}>
                  Already booked for {activeSkillName} ({activeTeacherName}):
                </strong>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  {activeBookedSessions.map((bs) => (
                    <span key={bs.session_id}>
                      • {bs.session_date} • {format12Hr(bs.start_time)} – {format12Hr(bs.end_time)} ({bs.session_status})
                    </span>
                  ))}
                </div>
              </div>
            )}

            {!isActiveDirectionComplete && (
              <div className="form-group">
                <label className="form-label">
                  Available time slots from {activeTeacherName} (select {remainingSessionCount})
                </label>
                {slotsLoading ? (
                  <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                    Loading {activeTeacherName}&apos;s available slots...
                  </div>
                ) : availableSlotOptions.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {availableSlotOptions.map((slot) => {
                      const isPicked = selectedSessions.some((s) => s.id === slot.id);
                      const toggleSlot = () => {
                        setScheduleError('');
                        if (isPicked) {
                          setSelectedSessions((prev) => prev.filter((s) => s.id !== slot.id));
                        } else if (selectedSessions.length >= remainingSessionCount) {
                          setScheduleError(
                            `You already selected all ${remainingSessionCount} remaining sessions. Unselect one to choose another.`
                          );
                        } else {
                          setSelectedSessions((prev) => [...prev, slot]);
                        }
                      };
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          className={`btn btn-sm slot-option-btn ${isPicked ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={toggleSlot}
                        >
                          <span className="flex-center" style={{ gap: 8, flexWrap: 'wrap' }}>
                            <ClockIcon size={14} />
                            <strong>
                              {slot.dayShort}, {slot.session_date}
                            </strong>
                            • {format12Hr(slot.start_time)} – {format12Hr(slot.end_time)}
                          </span>
                          <span>{isPicked ? 'Selected ✓' : 'Select'}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div
                    style={{
                      fontSize: 13,
                      color: 'var(--text-muted)',
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--bg-subtle)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    {activeTeacherName} has no available time slots right now.
                  </div>
                )}
              </div>
            )}

            {!isActiveDirectionComplete && (
              <div className="grid-2" style={{ gap: 12 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Session mode</label>
                  <select
                    className="form-select"
                    value={scheduleMode}
                    onChange={(e) => setScheduleMode(e.target.value)}
                  >
                    <option value="ONLINE">Online</option>
                    <option value="OFFLINE">Offline</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">
                    {scheduleMode === 'ONLINE' ? 'Meeting link' : 'Meeting location'}
                  </label>
                  {scheduleMode === 'ONLINE' ? (
                    <input
                      type="url"
                      className="form-input"
                      value={scheduleLink}
                      onChange={(e) => setScheduleLink(e.target.value)}
                      placeholder="https://meet.google.com/..."
                    />
                  ) : (
                    <input
                      type="text"
                      className="form-input"
                      value={scheduleLocation}
                      onChange={(e) => setScheduleLocation(e.target.value)}
                      placeholder="Location"
                    />
                  )}
                </div>
              </div>
            )}

            {scheduleError && (
              <div className="form-error" style={{ marginTop: 10 }}>
                {scheduleError}
              </div>
            )}
          </form>
        )}
      </Modal>

      {/* Tutor Option A: Swap Skill Modal */}
      <Modal
        isOpen={Boolean(swapTargetReq)}
        onClose={() => setSwapTargetReq(null)}
        title={`Propose Skill Swap with ${swapTargetReq?.fromUserName || ''}`}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setSwapTargetReq(null)}
            >
              Cancel
            </button>
            <button type="submit" form="swap-proposal-form" className="btn btn-primary">
              Send Swap Proposal
            </button>
          </>
        }
      >
        {swapTargetReq && (
          <form id="swap-proposal-form" onSubmit={handleConfirmSwapProposal}>
            <p style={{ margin: '0 0 14px', color: 'var(--text-secondary)' }}>
              <strong>{swapTargetReq.fromUserName}</strong> wants to learn{' '}
              <strong>{swapTargetReq.requestedSkill}</strong> from you. Select which of
              their teaching skills you want to learn in exchange:
            </p>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Select skill to learn from student</label>
              <select
                className="form-select"
                value={selectedSwapSkill}
                onChange={(e) => setSelectedSwapSkill(e.target.value)}
              >
                {getStudentSkillsTeach(swapTargetReq.fromUserId).map((sk) => (
                  <option key={sk.id} value={sk.name}>
                    {sk.name} ({sk.level})
                  </option>
                ))}
              </select>
            </div>
          </form>
        )}
      </Modal>

      {/* Tutor Option B: Paid Learning Modal */}
      <Modal
        isOpen={Boolean(paidTargetReq)}
        onClose={() => setPaidTargetReq(null)}
        title="Accept as Paid Learning"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setPaidTargetReq(null)}
            >
              Cancel
            </button>
            <button type="submit" form="paid-proposal-form" className="btn btn-primary">
              Send Payment Proposal
            </button>
          </>
        }
      >
        {paidTargetReq && (
          <form id="paid-proposal-form" onSubmit={handleConfirmPaidProposal} noValidate>
            <p style={{ margin: '0 0 14px', color: 'var(--text-secondary)' }}>
              Specify the lesson fee to teach <strong>{paidTargetReq.requestedSkill}</strong>{' '}
              to <strong>{paidTargetReq.fromUserName}</strong>:
            </p>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Lesson fee (₹)</label>
              <input
                type="number"
                min="1"
                className={`form-input ${feeError ? 'error' : ''}`}
                value={feeInput}
                onChange={(e) => setFeeInput(e.target.value)}
                placeholder="500"
              />
              {feeError && <span className="form-error">{feeError}</span>}
            </div>
          </form>
        )}
      </Modal>

      {/* Student Payment Checkout Modal */}
      <Modal
        isOpen={Boolean(checkoutReq)}
        onClose={() => setCheckoutReq(null)}
        title="Complete Payment"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setCheckoutReq(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                completePaidProposal(checkoutReq.id);
                setCheckoutReq(null);
              }}
            >
              Pay ₹{checkoutReq?.proposedFee || 0} & Confirm Session
            </button>
          </>
        }
      >
        {checkoutReq && (
          <div className="stack-sm">
            <div
              style={{
                padding: 14,
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div className="flex-between" style={{ marginBottom: 6 }}>
                <span>Tutor</span>
                <strong>{checkoutReq.toUserName}</strong>
              </div>
              <div className="flex-between" style={{ marginBottom: 6 }}>
                <span>Skill</span>
                <strong>{checkoutReq.requestedSkill}</strong>
              </div>
              <div className="flex-between" style={{ marginBottom: 6 }}>
                <span>Time Slot</span>
                <strong>{checkoutReq.preferredSlot}</strong>
              </div>
              <div className="divider" style={{ margin: '10px 0' }} />
              <div className="flex-between">
                <strong>Total Lesson Fee</strong>
                <strong style={{ fontSize: 18, color: 'var(--primary-600)' }}>
                  ₹{checkoutReq.proposedFee}
                </strong>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
