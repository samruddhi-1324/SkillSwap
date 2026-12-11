import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Avatar } from '../../components/common/Avatar';
import { Modal } from '../../components/common/Modal';
import { EmptyState } from '../../components/common/EmptyState';
import {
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
    proposeSkillSwap,
    proposePaidLearning,
    rejectRequest,
    acceptSwapProposal,
    completePaidProposal,
    sendMessage,
    setActivePage,
  } = useApp();

  const [tab, setTab] = useState('sent'); // 'sent' | 'incoming' | 'messages'
  const [activeThreadId, setActiveThreadId] = useState(threads[0]?.id || '');
  const [draftMessage, setDraftMessage] = useState('');

  // Tutor Option A: Swap Skill modal
  const [swapTargetReq, setSwapTargetReq] = useState(null);
  const [selectedSwapSkill, setSelectedSwapSkill] = useState('');

  // Tutor Option B: Paid Learning modal
  const [paidTargetReq, setPaidTargetReq] = useState(null);
  const [feeInput, setFeeInput] = useState('500');
  const [feeError, setFeeError] = useState('');

  // Student: Payment Checkout modal
  const [checkoutReq, setCheckoutReq] = useState(null);

  // Strict separation:
  // Sent = requests I raised as a Student
  // Incoming = requests raised TO me as a Tutor
  const sentRequests = requests.filter((r) => r.fromUserId === currentUser.id);
  const incomingRequests = requests.filter((r) => r.toUserId === currentUser.id);

  const activeThread =
    threads.find((t) => t.id === activeThreadId) || threads[0] || null;

  const openChatWithPartner = (partnerId) => {
    const match = threads.find((t) => t.partnerId === partnerId);
    if (match) setActiveThreadId(match.id);
    setTab('messages');
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!activeThread || !draftMessage.trim()) return;
    sendMessage(activeThread.id, draftMessage);
    setDraftMessage('');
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
            Sent Requests ({sentRequests.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'incoming' ? 'active' : ''}`}
            onClick={() => setTab('incoming')}
          >
            Tutor Incoming Requests ({incomingRequests.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'messages' ? 'active' : ''}`}
            onClick={() => setTab('messages')}
          >
            Messages ({threads.length})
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
          {sentRequests.length === 0 ? (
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

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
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
          {incomingRequests.length === 0 ? (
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
                          Swap Skill
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => openPaidModal(req)}
                        >
                          Accept as Paid Learning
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
          className="card"
          style={{
            padding: 0,
            overflow: 'hidden',
            display: 'grid',
            gridTemplateColumns: '300px 1fr',
            minHeight: 520,
          }}
        >
          <div
            style={{
              borderRight: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-subtle)',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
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
              {threads.map((thread) => {
                const isSelected = activeThread?.id === thread.id;
                const lastMsg = thread.messages[thread.messages.length - 1];
                return (
                  <button
                    key={thread.id}
                    type="button"
                    onClick={() => setActiveThreadId(thread.id)}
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
                      <div className="flex-between">
                        <strong style={{ fontSize: 13.5, color: 'var(--text-primary)' }}>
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
              })}
            </div>
          </div>

          {activeThread ? (
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
              <div
                className="flex-between"
                style={{
                  padding: '14px 20px',
                  borderBottom: '1px solid var(--border-subtle)',
                }}
              >
                <div className="flex-center" style={{ gap: 11 }}>
                  <Avatar
                    name={activeThread.partnerName}
                    color={activeThread.partnerColor}
                    size={38}
                  />
                  <div>
                    <div style={{ fontWeight: 600 }}>{activeThread.partnerName}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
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
                  padding: 20,
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  backgroundColor: '#fafcff',
                }}
              >
                {activeThread.messages.map((msg) => {
                  const isMine = msg.senderId === currentUser.id;
                  return (
                    <div
                      key={msg.id}
                      style={{
                        alignSelf: isMine ? 'flex-end' : 'flex-start',
                        maxWidth: '72%',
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

              <form
                onSubmit={handleSend}
                style={{
                  padding: '14px 18px',
                  borderTop: '1px solid var(--border-subtle)',
                  display: 'flex',
                  gap: 10,
                }}
              >
                <input
                  type="text"
                  className="form-input"
                  placeholder={`Message ${activeThread.partnerName}...`}
                  value={draftMessage}
                  onChange={(e) => setDraftMessage(e.target.value)}
                />
                <button type="submit" className="btn btn-primary">
                  <SendIcon size={15} /> Send
                </button>
              </form>
            </div>
          ) : (
            <div style={{ padding: 40 }}>Select a conversation</div>
          )}
        </div>
      )}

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
