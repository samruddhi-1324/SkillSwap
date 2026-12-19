import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import {
  INITIAL_ACTIVITY_LOG,
  INITIAL_ADMIN_REPORTS,
  INITIAL_BADGES,
<<<<<<< HEAD
  INITIAL_COURSE_REWARDS,
=======
>>>>>>> origin/master
  INITIAL_CURRENT_USER,
  INITIAL_PEERS,
  INITIAL_REQUESTS,
  INITIAL_REVIEWS,
  INITIAL_REWARD_LEDGER,
  INITIAL_SESSIONS,
  INITIAL_THREADS,
} from '../data/mockData';

const AppContext = createContext(null);

<<<<<<< HEAD
const STORAGE_KEY = 'skillswap_state_v3';
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

const EMPTY_USER_FALLBACK = {
  id: 'guest',
  name: 'Guest',
  email: '',
  role: 'member',
  headline: '',
  location: '',
  bio: '',
  experience: '',
  education: '',
  learningPreferences: '',
  interests: [],
  avatarUrl: '',
  avatarColor: '#284bc5',
  rating: 0,
  reviewCount: 0,
  sessionsCompleted: 0,
  hoursLearned: 0,
  hoursTaught: 0,
  rewardPoints: 0,
  status: 'Active',
  joinedAt: '',
  verified: false,
  availability: [],
  skillsTeach: [],
  skillsLearn: [],
};
=======
const STORAGE_KEY = 'skillswap_state_v2';
>>>>>>> origin/master

function loadPersisted(key, fallback) {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY}_${key}`);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function AppProvider({ children }) {
<<<<<<< HEAD
  const [users, setUsers] = useState(() => loadPersisted('users', []));
  const [currentUserId, setCurrentUserId] = useState(() =>
    loadPersisted('currentUserId', null)
=======
  const [users, setUsers] = useState(() =>
    loadPersisted('users', [INITIAL_CURRENT_USER, ...INITIAL_PEERS])
  );
  const [currentUserId, setCurrentUserId] = useState(() =>
    loadPersisted('currentUserId', INITIAL_CURRENT_USER.id)
>>>>>>> origin/master
  );
  const [isAdminSession, setIsAdminSession] = useState(() =>
    loadPersisted('isAdminSession', false)
  );
  const [isAuthenticated, setIsAuthenticated] = useState(() =>
<<<<<<< HEAD
    loadPersisted('isAuthenticated', false)
  );
  const [authView, setAuthView] = useState('login');
  const [pendingEmail, setPendingEmail] = useState('');
=======
    loadPersisted('isAuthenticated', true)
  );
  const [authView, setAuthView] = useState('login');
  const [pendingEmail, setPendingEmail] = useState(INITIAL_CURRENT_USER.email);
>>>>>>> origin/master
  const [activePage, setActivePage] = useState(() =>
    loadPersisted('activePage', 'discovery')
  );
  const [profileMode, setProfileMode] = useState('view');

<<<<<<< HEAD
  const [requests, setRequests] = useState(() => loadPersisted('requests', []));
  const [threads, setThreads] = useState(() => loadPersisted('threads', []));
  const [sessions, setSessions] = useState(() => loadPersisted('sessions', []));
  const [reviews, setReviews] = useState(() => loadPersisted('reviews', []));
  const [badges] = useState(INITIAL_BADGES);
  const [courseRewardRules, setCourseRewardRules] = useState(() =>
    loadPersisted('courseRewardRules', INITIAL_COURSE_REWARDS)
  );
  const [rewardLedger, setRewardLedger] = useState([]);
  const [adminReports, setAdminReports] = useState([]);
  const [activityLog, setActivityLog] = useState([]);
=======
  const [requests, setRequests] = useState(() =>
    loadPersisted('requests', INITIAL_REQUESTS)
  );
  const [threads, setThreads] = useState(() =>
    loadPersisted('threads', INITIAL_THREADS)
  );
  const [sessions, setSessions] = useState(() =>
    loadPersisted('sessions', INITIAL_SESSIONS)
  );
  const [reviews, setReviews] = useState(() =>
    loadPersisted('reviews', INITIAL_REVIEWS)
  );
  const [badges] = useState(INITIAL_BADGES);
  const [rewardLedger, setRewardLedger] = useState(INITIAL_REWARD_LEDGER);
  const [adminReports, setAdminReports] = useState(INITIAL_ADMIN_REPORTS);
  const [activityLog, setActivityLog] = useState(INITIAL_ACTIVITY_LOG);
>>>>>>> origin/master
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    try {
      localStorage.setItem(`${STORAGE_KEY}_users`, JSON.stringify(users));
      localStorage.setItem(`${STORAGE_KEY}_currentUserId`, JSON.stringify(currentUserId));
      localStorage.setItem(`${STORAGE_KEY}_isAdminSession`, JSON.stringify(isAdminSession));
      localStorage.setItem(`${STORAGE_KEY}_isAuthenticated`, JSON.stringify(isAuthenticated));
      localStorage.setItem(`${STORAGE_KEY}_activePage`, JSON.stringify(activePage));
      localStorage.setItem(`${STORAGE_KEY}_requests`, JSON.stringify(requests));
      localStorage.setItem(`${STORAGE_KEY}_threads`, JSON.stringify(threads));
      localStorage.setItem(`${STORAGE_KEY}_sessions`, JSON.stringify(sessions));
      localStorage.setItem(`${STORAGE_KEY}_reviews`, JSON.stringify(reviews));
<<<<<<< HEAD
      localStorage.setItem(
        `${STORAGE_KEY}_courseRewardRules`,
        JSON.stringify(courseRewardRules)
      );
=======
>>>>>>> origin/master
    } catch {
      // Ignore storage quota errors
    }
  }, [
    users,
    currentUserId,
    isAdminSession,
    isAuthenticated,
    activePage,
    requests,
    threads,
    sessions,
    reviews,
<<<<<<< HEAD
    courseRewardRules,
  ]);

  const baseUser =
    users.find((u) => u.id === currentUserId) || EMPTY_USER_FALLBACK;

  const currentUser = isAdminSession
    ? { ...baseUser, role: 'admin' }
    : { ...baseUser, role: baseUser.role || 'member' };

  const peers = users.filter(
    (u) => u.id !== currentUser.id && u.role !== 'admin'
  );
=======
  ]);

  const baseUser =
    users.find((u) => u.id === currentUserId) || users[0] || INITIAL_CURRENT_USER;

  const currentUser = isAdminSession
    ? { ...baseUser, name: 'Alex Rivera', role: 'admin' }
    : { ...baseUser, role: 'member' };

  const peers = users.filter((u) => u.id !== currentUser.id);
>>>>>>> origin/master

  const addToast = useCallback((message, type = 'success') => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const logActivity = useCallback((actor, action, target, category = 'General') => {
    const entry = {
      id: `log-${Date.now()}`,
      actor,
      action,
      target,
      category,
      timestamp: 'Just now',
    };
    setActivityLog((prev) => [entry, ...prev]);
  }, []);

  const updateCurrentUserRecord = useCallback(
    (updater) => {
      setUsers((prev) =>
        prev.map((u) => (u.id === currentUserId ? updater(u) : u))
      );
    },
    [currentUserId]
  );

  // Auth actions
  const loginUser = (email, asAdmin = false) => {
    const normalized = (email || '').trim().toLowerCase();
<<<<<<< HEAD
    const matched = users.find((u) => u.email.toLowerCase() === normalized);
    if (!matched) {
      addToast('No account found for this email. Please register first.', 'error');
      return false;
    }

    const useAdmin = asAdmin || matched.role === 'admin';
    setCurrentUserId(matched.id);
    setIsAdminSession(useAdmin);
    setIsAuthenticated(true);
    setActivePage(useAdmin ? 'admin' : 'discovery');
    addToast(`Welcome back, ${matched.name}!`);
    logActivity(matched.name, 'Signed in to SkillSwap', useAdmin ? 'Admin Console' : 'Web App', 'Auth');
    return true;
  };

  const sendBackendTwoFa = async ({ email, password, channel, phone }) => {
    const res = await fetch(`${API_BASE_URL}/auth/2fa/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        password,
        channel: channel.toUpperCase(),
        phone: phone || null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error?.message || 'Failed to send 2FA code');
    }
    if (data.delivery_mode === 'smtp') {
      addToast(`Verification code sent to ${data.destination} via email.`, 'info');
    } else if (data.dev_otp) {
      addToast(
        `SMTP not configured in Backend/.env (mock mode). Dev OTP: ${data.dev_otp}`,
        'info'
      );
    }
    return data;
  };

  const verifyBackendTwoFa = async ({ email, otp }) => {
    const res = await fetch(`${API_BASE_URL}/auth/2fa/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error?.message || 'Invalid 2FA verification code');
    }
    localStorage.setItem(`${STORAGE_KEY}_accessToken`, data.access_token);
    const backendUser = data.user;
    const normalized = backendUser.email.toLowerCase();
    const isAdmin = backendUser.role === 'ADMIN';

    setUsers((prev) => {
      const existing = prev.find((u) => u.email.toLowerCase() === normalized);
      if (existing) return prev;
      return [
        ...prev,
        {
          ...EMPTY_USER_FALLBACK,
          id: String(backendUser.user_id),
          name: backendUser.name,
          email: normalized,
          phone: backendUser.phone || '',
          role: isAdmin ? 'admin' : 'member',
          verified: true,
        },
      ];
    });
    setCurrentUserId(String(backendUser.user_id));
    setIsAdminSession(isAdmin);
    setIsAuthenticated(true);
    setActivePage(isAdmin ? 'admin' : 'discovery');
    addToast(`Welcome back, ${backendUser.name}!`);
    return data;
  };

  const registerUser = async ({ name, email, password = '' }) => {
    const normalized = email.trim().toLowerCase();
    if (users.some((u) => u.email.toLowerCase() === normalized)) {
      addToast('An account with this email already exists.', 'error');
      return false;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: normalized,
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        addToast(data?.error?.message || 'Registration failed', 'error');
        return false;
      }

      localStorage.setItem(`${STORAGE_KEY}_accessToken`, data.access_token);
      const newUser = {
        ...EMPTY_USER_FALLBACK,
        id: String(data.user.user_id),
        name: data.user.name,
        email: normalized,
        password,
        role: 'member',
        headline: 'SkillSwap Member',
        bio: '',
        joinedAt: new Date().toISOString().slice(0, 10),
        verified: false,
=======
    if (asAdmin) {
      setIsAdminSession(true);
      setIsAuthenticated(true);
      setActivePage('admin');
      addToast('Signed in as Admin (Alex Rivera)');
      logActivity('Alex Rivera', 'Signed in to SkillSwap', 'Admin Console', 'Auth');
      return;
    }

    const matched = users.find((u) => u.email.toLowerCase() === normalized);
    if (matched) {
      setCurrentUserId(matched.id);
      setIsAdminSession(false);
      setIsAuthenticated(true);
      setActivePage('discovery');
      addToast(`Welcome back, ${matched.name}!`);
      logActivity(matched.name, 'Signed in to SkillSwap', 'Web App', 'Auth');
    } else {
      const newUser = {
        ...INITIAL_CURRENT_USER,
        id: `u-${Date.now()}`,
        name: normalized.split('@')[0] || 'New Member',
        email: normalized,
        headline: 'SkillSwap Member',
        bio: 'Excited to exchange skills on SkillSwap.',
>>>>>>> origin/master
        skillsTeach: [],
        skillsLearn: [],
      };
      setUsers((prev) => [...prev, newUser]);
      setCurrentUserId(newUser.id);
<<<<<<< HEAD
      setPendingEmail(normalized);
      setAuthView('verify-email');
      addToast('Account created! Please verify your email.', 'info');
      logActivity(name, 'Registered new account', normalized, 'Auth');
      return true;
    } catch {
      addToast('Could not reach Backend API on http://localhost:8000.', 'error');
      return false;
    }
  };

  const loginAdmin = async ({ email, password }) => {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        password,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error?.message || 'Invalid admin credentials');
    }
    if (data.user.role !== 'ADMIN') {
      throw new Error('Administrator privileges required');
    }
    localStorage.setItem(`${STORAGE_KEY}_accessToken`, data.access_token);
    const adminUser = {
      ...EMPTY_USER_FALLBACK,
      id: String(data.user.user_id),
      name: data.user.name,
      email: data.user.email.toLowerCase(),
      role: 'admin',
      verified: true,
    };
    setUsers((prev) => {
      const exists = prev.some((u) => u.email.toLowerCase() === adminUser.email);
      return exists ? prev : [...prev, adminUser];
    });
    setCurrentUserId(adminUser.id);
    setIsAdminSession(true);
    setIsAuthenticated(true);
    setActivePage('admin');
    addToast(`Signed in to Admin Console as ${adminUser.name}`);
    return data;
  };

  const completeVerification = () => {
    const isAdmin = currentUser.role === 'admin';
    updateCurrentUserRecord((u) => ({ ...u, verified: true }));
    setIsAdminSession(isAdmin);
    setIsAuthenticated(true);
    setProfileMode(isAdmin ? 'view' : 'create');
    setActivePage(isAdmin ? 'admin' : 'profile');
    addToast('Email verified! Welcome to SkillSwap.');
=======
      setIsAdminSession(false);
      setIsAuthenticated(true);
      setActivePage('discovery');
      addToast(`Signed in as ${newUser.name}`);
    }
  };

  const registerUser = ({ name, email }) => {
    const normalized = email.trim().toLowerCase();
    const newUser = {
      ...INITIAL_CURRENT_USER,
      id: `u-${Date.now()}`,
      name: name.trim(),
      email: normalized,
      headline: 'SkillSwap Member',
      bio: '',
      verified: false,
      skillsTeach: [],
      skillsLearn: [],
    };
    setUsers((prev) => [...prev, newUser]);
    setCurrentUserId(newUser.id);
    setPendingEmail(normalized);
    setAuthView('verify-email');
    addToast('Account created! Please verify your email.', 'info');
    logActivity(name, 'Registered new account', normalized, 'Auth');
  };

  const completeVerification = () => {
    updateCurrentUserRecord((u) => ({ ...u, verified: true }));
    setIsAdminSession(false);
    setIsAuthenticated(true);
    setProfileMode('create');
    setActivePage('profile');
    addToast('Email verified! Complete your profile to get matched.');
>>>>>>> origin/master
  };

  const logoutUser = (targetView = 'login') => {
    setIsAdminSession(false);
    setIsAuthenticated(false);
    setActivePage('discovery');
    setAuthView(targetView);
  };

  // Profile actions
  const updateProfile = (updates) => {
    updateCurrentUserRecord((u) => ({ ...u, ...updates }));
    setProfileMode('view');
    addToast('Profile saved successfully.');
    logActivity(currentUser.name, 'Updated profile details', currentUser.name, 'Auth');
  };

  // Skill actions
  const addSkill = (skillData) => {
    const newSkill = {
      id: `sk-${Date.now()}`,
      ...skillData,
      sessionsCount: 0,
      status: 'Approved',
    };
    updateCurrentUserRecord((u) => ({
      ...u,
      skillsTeach:
        skillData.mode === 'teach' ? [newSkill, ...u.skillsTeach] : u.skillsTeach,
      skillsLearn:
        skillData.mode === 'learn' ? [newSkill, ...u.skillsLearn] : u.skillsLearn,
    }));
    addToast(
      `Added "${skillData.name}" to your ${
        skillData.mode === 'teach' ? 'teaching' : 'learning'
      } skills.`
    );
    logActivity(currentUser.name, `Added ${skillData.mode} skill`, skillData.name, 'Skills');
  };

  const updateSkill = (skillId, mode, updates) => {
    updateCurrentUserRecord((u) => {
      const key = mode === 'teach' ? 'skillsTeach' : 'skillsLearn';
      return {
        ...u,
        [key]: u[key].map((sk) => (sk.id === skillId ? { ...sk, ...updates } : sk)),
      };
    });
    addToast('Skill updated.');
  };

  const removeSkill = (skillId, mode) => {
    updateCurrentUserRecord((u) => {
      const key = mode === 'teach' ? 'skillsTeach' : 'skillsLearn';
      return {
        ...u,
        [key]: u[key].filter((sk) => sk.id !== skillId),
      };
    });
    addToast('Skill removed.', 'info');
  };

  // Step 1 (Student): Raise learning request -> Pending Tutor Response
  const createLearningRequest = ({ teacher, requestedSkill, preferredSlot, note }) => {
    const newReq = {
      id: `req-${Date.now()}`,
      fromUserId: currentUser.id,
      fromUserName: currentUser.name,
      toUserId: teacher.id,
      toUserName: teacher.name,
      requestedSkill,
      preferredSlot,
      note,
      status: 'Pending Tutor Response',
      proposalType: null,
      proposedSwapSkill: null,
      proposedFee: null,
      createdAt: '2026-12-11',
    };
    setRequests((prev) => [newReq, ...prev]);

    setThreads((prev) => {
      const exists = prev.some((t) => t.partnerId === teacher.id);
      if (exists) return prev;
      return [
        {
          id: `thr-${Date.now()}`,
          partnerId: teacher.id,
          partnerName: teacher.name,
          partnerHeadline: teacher.headline,
          partnerColor: teacher.avatarColor,
          skillTopic: requestedSkill,
          unread: 0,
          messages: [
            {
              id: `m-${Date.now()}`,
              senderId: currentUser.id,
              text: note || `Hi ${teacher.name}, I would like to learn ${requestedSkill}.`,
              timestamp: 'Just now',
            },
          ],
        },
        ...prev,
      ];
    });

    logActivity(currentUser.name, `Requested ${requestedSkill}`, teacher.name, 'Requests');
    return newReq;
  };

  // Step 2A (Tutor): Propose Skill Swap -> Swap Proposed
  const proposeSkillSwap = (requestId, swapSkillName) => {
    setRequests((prev) =>
      prev.map((r) =>
        r.id === requestId && r.toUserId === currentUser.id
          ? {
              ...r,
              status: 'Swap Proposed',
              proposalType: 'swap',
              proposedSwapSkill: swapSkillName,
              proposedFee: null,
            }
          : r
      )
    );
    addToast(`Skill swap proposed (${swapSkillName}). Waiting for student response.`);
    logActivity(
      currentUser.name,
      `Proposed skill swap (${swapSkillName})`,
      requestId,
      'Requests'
    );
  };

  // Step 2B (Tutor): Accept as Paid Learning -> Payment Proposed
  const proposePaidLearning = (requestId, feeAmount) => {
    const fee = Number(feeAmount);
    setRequests((prev) =>
      prev.map((r) =>
        r.id === requestId && r.toUserId === currentUser.id
          ? {
              ...r,
              status: 'Payment Proposed',
              proposalType: 'paid',
              proposedSwapSkill: null,
              proposedFee: fee,
            }
          : r
      )
    );
    addToast(`Paid learning proposal sent (₹${fee}). Waiting for student response.`);
    logActivity(
      currentUser.name,
      `Proposed paid learning (₹${fee})`,
      requestId,
      'Requests'
    );
  };

  // Tutor or Student rejects request/proposal -> Rejected
  const rejectRequest = (requestId) => {
    setRequests((prev) =>
      prev.map((r) => (r.id === requestId ? { ...r, status: 'Rejected' } : r))
    );
    addToast('Request rejected.', 'info');
    logActivity(currentUser.name, 'Rejected request/proposal', requestId, 'Requests');
  };

  // Step 3A (Student): Accept Swap Proposal -> Accepted + creates session
  const acceptSwapProposal = (requestId) => {
    const targetReq = requests.find((r) => r.id === requestId);
    if (!targetReq || targetReq.fromUserId !== currentUser.id) return;

    setRequests((prev) =>
      prev.map((r) => (r.id === requestId ? { ...r, status: 'Accepted' } : r))
    );

    const newSession = {
      id: `ses-${Date.now()}`,
      partnerId: targetReq.toUserId,
      partnerName: targetReq.toUserName,
      studentId: targetReq.fromUserId,
      tutorId: targetReq.toUserId,
      skill: targetReq.requestedSkill,
      role: 'Learner',
      date: '2026-12-18',
      time: targetReq.preferredSlot.split(' ').slice(1).join(' ') || '06:00 PM',
      duration: '45 min',
      status: 'Upcoming',
      meetingTopic: `Skill swap: ${targetReq.requestedSkill} ↔ ${targetReq.proposedSwapSkill}`,
    };
    setSessions((prev) => [newSession, ...prev]);
    addToast('Swap accepted! Session added to Upcoming Sessions.');
    logActivity(currentUser.name, 'Accepted skill swap proposal', requestId, 'Sessions');
  };

  // Step 3B (Student): Complete Payment -> Payment Completed + creates session
  const completePaidProposal = (requestId) => {
    const targetReq = requests.find((r) => r.id === requestId);
    if (!targetReq || targetReq.fromUserId !== currentUser.id) return;

    setRequests((prev) =>
      prev.map((r) =>
        r.id === requestId ? { ...r, status: 'Payment Completed' } : r
      )
    );

    const newSession = {
      id: `ses-${Date.now()}`,
      partnerId: targetReq.toUserId,
      partnerName: targetReq.toUserName,
      studentId: targetReq.fromUserId,
      tutorId: targetReq.toUserId,
      skill: targetReq.requestedSkill,
      role: 'Learner',
      date: '2026-12-18',
      time: targetReq.preferredSlot.split(' ').slice(1).join(' ') || '06:00 PM',
      duration: '45 min',
      status: 'Upcoming',
      meetingTopic: `Paid session: ${targetReq.requestedSkill} (₹${targetReq.proposedFee})`,
    };
    setSessions((prev) => [newSession, ...prev]);
    addToast(`Payment of ₹${targetReq.proposedFee} completed! Session scheduled.`);
    logActivity(
      currentUser.name,
      `Completed payment (₹${targetReq.proposedFee})`,
      requestId,
      'Sessions'
    );
  };

  const sendMessage = (threadId, text) => {
    if (!text.trim()) return;
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              unread: 0,
              messages: [
                ...t.messages,
                {
                  id: `m-${Date.now()}`,
                  senderId: currentUser.id,
                  text: text.trim(),
                  timestamp: 'Just now',
                },
              ],
            }
          : t
      )
    );
  };

  // Sessions & Availability
  const toggleAvailability = (slot) => {
    updateCurrentUserRecord((u) => {
      const exists = u.availability.includes(slot);
      return {
        ...u,
        availability: exists
          ? u.availability.filter((s) => s !== slot)
          : [...u.availability, slot],
      };
    });
  };

  const markSessionCompleted = (sessionId) => {
<<<<<<< HEAD
    const targetSession = sessions.find((s) => s.id === sessionId);
    const matchedRule = targetSession
      ? courseRewardRules.find(
          (r) =>
            r.active &&
            r.courseName.toLowerCase() === targetSession.skill.toLowerCase()
        )
      : null;
    const earnedPoints = matchedRule ? Number(matchedRule.rewardPoints) : 100;

=======
>>>>>>> origin/master
    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              status: 'Completed',
              reviewed: false,
              certificateId: `CERT-SS-2026-${Math.floor(100 + Math.random() * 899)}`,
            }
          : s
      )
    );
    updateCurrentUserRecord((u) => ({
      ...u,
      sessionsCompleted: u.sessionsCompleted + 1,
<<<<<<< HEAD
      rewardPoints: u.rewardPoints + earnedPoints,
=======
      rewardPoints: u.rewardPoints + 100,
>>>>>>> origin/master
    }));
    setRewardLedger((prev) => [
      {
        id: `rw-${Date.now()}`,
<<<<<<< HEAD
        title: targetSession
          ? `Course completed: ${targetSession.skill}`
          : 'Session completion bonus',
        points: earnedPoints,
        type: 'earned',
        date: '2026-12-19',
      },
      ...prev,
    ]);
    addToast(`Session completed! +${earnedPoints} reward points earned.`);
=======
        title: 'Session completion bonus',
        points: 100,
        type: 'earned',
        date: '2026-12-11',
      },
      ...prev,
    ]);
    addToast('Session completed! +100 reward points earned.');
>>>>>>> origin/master
  };

  const submitSessionReview = (sessionId, { rating, comment, tags }) => {
    const ses = sessions.find((s) => s.id === sessionId);
    if (!ses) return;

    setSessions((prev) =>
      prev.map((s) => (s.id === sessionId ? { ...s, reviewed: true } : s))
    );
    setReviews((prev) => [
      {
        id: `rev-${Date.now()}`,
        authorId: currentUser.id,
        authorName: currentUser.name,
        targetUserId: ses.partnerId,
        targetUserName: ses.partnerName,
        skill: ses.skill,
        rating,
        comment,
        tags,
        createdAt: '2026-12-11',
        moderationStatus: 'Visible',
      },
      ...prev,
    ]);
    addToast('Review submitted! Thank you for the feedback.');
  };

  const redeemReward = (title, cost) => {
    if (currentUser.rewardPoints < cost) {
      addToast('Not enough reward points for this perk.', 'error');
      return;
    }
    updateCurrentUserRecord((u) => ({ ...u, rewardPoints: u.rewardPoints - cost }));
    setRewardLedger((prev) => [
      {
        id: `rw-${Date.now()}`,
        title: `Redeemed: ${title}`,
        points: -cost,
        type: 'redeemed',
        date: '2026-12-11',
      },
      ...prev,
    ]);
    addToast(`Redeemed "${title}"!`);
  };

  // Admin Actions
  const toggleUserStatus = (userId) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId
          ? { ...u, status: u.status === 'Active' ? 'Suspended' : 'Active' }
          : u
      )
    );
    addToast('User account status updated.');
    logActivity('Admin', 'Toggled user account status', userId, 'Moderation');
  };

  const updateSkillModeration = (userId, skillId, status) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId
          ? {
              ...u,
              skillsTeach: u.skillsTeach.map((s) =>
                s.id === skillId ? { ...s, status } : s
              ),
              skillsLearn: u.skillsLearn.map((s) =>
                s.id === skillId ? { ...s, status } : s
              ),
            }
          : u
      )
    );
    addToast(`Skill marked as ${status}.`);
    logActivity('Admin', `Marked skill as ${status}`, skillId, 'Moderation');
  };

  const resolveReport = (reportId, status) => {
    setAdminReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, status } : r))
    );
    addToast(`Report marked as ${status}.`);
    logActivity('Admin', `Marked report ${status}`, reportId, 'Moderation');
  };

  const toggleReviewVisibility = (reviewId) => {
    setReviews((prev) =>
      prev.map((r) =>
        r.id === reviewId
          ? {
              ...r,
              moderationStatus: r.moderationStatus === 'Visible' ? 'Hidden' : 'Visible',
            }
          : r
      )
    );
    addToast('Review visibility updated.');
  };

<<<<<<< HEAD
  const updateCourseRewardRule = (courseName, category, rewardPoints, active = true) => {
    const cleanName = courseName.trim();
    const pts = Math.max(0, Number(rewardPoints) || 0);
    setCourseRewardRules((prev) => {
      const exists = prev.some(
        (r) => r.courseName.toLowerCase() === cleanName.toLowerCase()
      );
      if (exists) {
        return prev.map((r) =>
          r.courseName.toLowerCase() === cleanName.toLowerCase()
            ? { ...r, category, rewardPoints: pts, active }
            : r
        );
      }
      return [
        {
          id: `cr-${Date.now()}`,
          courseName: cleanName,
          category,
          rewardPoints: pts,
          active,
        },
        ...prev,
      ];
    });
    addToast(`Reward rule saved: ${cleanName} = ${pts} pts.`);
    logActivity('Admin', `Set ${pts} reward pts for ${cleanName}`, cleanName, 'Rewards');
  };

  const adminUpdateRequestStatus = (requestId, status) => {
    setRequests((prev) =>
      prev.map((r) => (r.id === requestId ? { ...r, status } : r))
    );
    addToast(`Request ${requestId} marked as ${status}.`);
    logActivity('Admin', `Updated request to ${status}`, requestId, 'Moderation');
  };

=======
>>>>>>> origin/master
  const value = {
    isAuthenticated,
    authView,
    setAuthView,
    pendingEmail,
    activePage,
    setActivePage,
    profileMode,
    setProfileMode,
    currentUser,
    users,
    peers,
    requests,
    threads,
    sessions,
    reviews,
    badges,
<<<<<<< HEAD
    courseRewardRules,
=======
>>>>>>> origin/master
    rewardLedger,
    adminReports,
    activityLog,
    toasts,
    addToast,
    dismissToast,
    loginUser,
<<<<<<< HEAD
    loginAdmin,
    sendBackendTwoFa,
    verifyBackendTwoFa,
=======
>>>>>>> origin/master
    registerUser,
    completeVerification,
    logoutUser,
    updateProfile,
    addSkill,
    updateSkill,
    removeSkill,
    createLearningRequest,
    proposeSkillSwap,
    proposePaidLearning,
    rejectRequest,
    acceptSwapProposal,
    completePaidProposal,
    sendMessage,
    toggleAvailability,
    markSessionCompleted,
    submitSessionReview,
    redeemReward,
    toggleUserStatus,
    updateSkillModeration,
    resolveReport,
    toggleReviewVisibility,
<<<<<<< HEAD
    updateCourseRewardRule,
    adminUpdateRequestStatus,
=======
>>>>>>> origin/master
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
