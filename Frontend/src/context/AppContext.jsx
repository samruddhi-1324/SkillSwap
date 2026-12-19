import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { apiRequest, getAccessToken } from '../api/client';
import { INITIAL_BADGES, INITIAL_COURSE_REWARDS } from '../data/mockData';

const AppContext = createContext(null);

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

function loadPersisted(key, fallback) {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY}_${key}`);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function AppProvider({ children }) {
  const [users, setUsers] = useState(() => loadPersisted('users', []));
  const [currentUserId, setCurrentUserId] = useState(() =>
    loadPersisted('currentUserId', null)
  );
  const [isAdminSession, setIsAdminSession] = useState(() =>
    loadPersisted('isAdminSession', false)
  );
  const [isAuthenticated, setIsAuthenticated] = useState(() =>
    loadPersisted('isAuthenticated', false)
  );
  const [authView, setAuthView] = useState('login');
  const [pendingEmail] = useState('');
  const [activePage, setActivePage] = useState(() =>
    loadPersisted('activePage', 'discovery')
  );
  const [profileMode, setProfileMode] = useState('view');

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
  const [notifications, setNotifications] = useState([]);
  const [backendCatalogSkills, setBackendCatalogSkills] = useState([]);
  const [backendTutors, setBackendTutors] = useState([]);
  const [backendAvailability, setBackendAvailability] = useState([]);
  const [backendSessions, setBackendSessions] = useState([]);
  const [backendRequests, setBackendRequests] = useState([]);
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
      localStorage.setItem(
        `${STORAGE_KEY}_courseRewardRules`,
        JSON.stringify(courseRewardRules)
      );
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

  const loginWithPassword = async ({ email, password }) => {
    const normalized = (email || '').trim().toLowerCase();
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: normalized,
        password,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error?.message || 'Invalid email or password');
    }
    localStorage.setItem(`${STORAGE_KEY}_accessToken`, data.access_token);
    const backendUser = data.user;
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
        verified: true,
        skillsTeach: [],
        skillsLearn: [],
      };
      setUsers((prev) => [...prev, newUser]);
      setRequests((prev) =>
        prev.filter((r) => r.fromUserId !== newUser.id && r.toUserId !== newUser.id)
      );
      setSessions((prev) =>
        prev.filter((s) => s.studentId !== newUser.id && s.tutorId !== newUser.id)
      );
      setThreads((prev) =>
        prev.filter((t) => t.ownerId !== newUser.id && t.partnerId !== newUser.id)
      );
      setCurrentUserId(newUser.id);
      setIsAdminSession(false);
      setIsAuthenticated(true);
      setProfileMode('create');
      setActivePage('profile');
      addToast('Account created! Welcome to SkillSwap.');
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
  };

  const logoutUser = (targetView = 'login') => {
    if (getAccessToken()) {
      apiRequest('/auth/logout', { method: 'POST' }).catch(() => {});
    }
    try {
      localStorage.removeItem(`${STORAGE_KEY}_accessToken`);
    } catch {
      // Ignore storage error
    }
    setBackendTutors([]);
    setBackendAvailability([]);
    setBackendSessions([]);
    setBackendRequests([]);
    setNotifications([]);
    setIsAdminSession(false);
    setIsAuthenticated(false);
    setActivePage('discovery');
    setAuthView(targetView);
  };

  // Profile actions
  const updateProfile = async (updates) => {
    if (getAccessToken()) {
      try {
        await apiRequest('/users/me', {
          method: 'PUT',
          body: JSON.stringify({
            name: updates.name,
            bio: updates.bio,
            location: updates.location,
            phone: updates.phone,
          }),
        });
      } catch (err) {
        addToast(err.message, 'error');
        return;
      }
    }
    updateCurrentUserRecord((u) => ({ ...u, ...updates }));
    setProfileMode('view');
    addToast('Profile saved successfully.');
    logActivity(currentUser.name, 'Updated profile details', currentUser.name, 'Auth');
  };

  const deleteProfileAccount = async (password) => {
    if (!password) {
      throw new Error('Password is required to delete your profile.');
    }
    if (getAccessToken()) {
      await apiRequest('/users/me', {
        method: 'DELETE',
        body: JSON.stringify({ password }),
      });
    } else if (currentUser.password && currentUser.password !== password) {
      throw new Error('Incorrect password.');
    }

    const deletedId = currentUser.id;
    try {
      localStorage.removeItem(`${STORAGE_KEY}_accessToken`);
    } catch {
      // Ignore storage error
    }
    setUsers((prev) => prev.filter((u) => u.id !== deletedId));
    setRequests((prev) =>
      prev.filter((r) => r.fromUserId !== deletedId && r.toUserId !== deletedId)
    );
    setSessions((prev) =>
      prev.filter((s) => s.studentId !== deletedId && s.tutorId !== deletedId)
    );
    setThreads((prev) =>
      prev.filter((t) => t.ownerId !== deletedId && t.partnerId !== deletedId)
    );
    setCurrentUserId(null);
    setIsAdminSession(false);
    setIsAuthenticated(false);
    setActivePage('discovery');
    setAuthView('login');
    addToast('Your profile has been deleted.');
  };

  // Skill actions
  const addSkill = async (skillData) => {
    let backendUserSkillId = null;
    if (getAccessToken()) {
      try {
        let catalog = backendCatalogSkills;
        if (!catalog || catalog.length === 0) {
          catalog = await apiRequest('/skills');
          setBackendCatalogSkills(Array.isArray(catalog) ? catalog : []);
        }
        const matched = catalog.find(
          (s) => s.skill_name.toLowerCase() === skillData.name.trim().toLowerCase()
        );
        const levelMap = {
          Beginner: 'BEGINNER',
          Intermediate: 'INTERMEDIATE',
          Advanced: 'ADVANCED',
          Expert: 'EXPERT',
        };
        const created = await apiRequest('/user-skills', {
          method: 'POST',
          body: JSON.stringify({
            ...(matched
              ? { skill_id: matched.skill_id }
              : {
                  custom_skill_name: skillData.name.trim(),
                  custom_category: skillData.category?.trim() || 'Other',
                }),
            skill_type: skillData.mode === 'teach' ? 'TEACHING' : 'LEARNING',
            proficiency_level: levelMap[skillData.level] || 'INTERMEDIATE',
            description: skillData.description?.trim() || null,
            price:
              skillData.mode === 'teach' &&
              skillData.price !== '' &&
              skillData.price != null
                ? Number(skillData.price)
                : null,
          }),
        });
        backendUserSkillId = created?.user_skill_id || null;
        if (!matched) {
          const refreshedSkills = await apiRequest('/skills').catch(() => []);
          if (Array.isArray(refreshedSkills)) setBackendCatalogSkills(refreshedSkills);
        }
      } catch (err) {
        addToast(err.message, 'error');
        return;
      }
    }

    const newSkill = {
      id: backendUserSkillId ? String(backendUserSkillId) : `sk-${Date.now()}`,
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

  const updateSkill = async (skillId, mode, updates) => {
    const numericId = Number(skillId);
    if (getAccessToken() && Number.isInteger(numericId) && numericId > 0 && updates.level) {
      const levelMap = {
        Beginner: 'BEGINNER',
        Intermediate: 'INTERMEDIATE',
        Advanced: 'ADVANCED',
        Expert: 'EXPERT',
      };
      try {
        await apiRequest(`/user-skills/${numericId}`, {
          method: 'PUT',
          body: JSON.stringify({
            proficiency_level: levelMap[updates.level] || 'INTERMEDIATE',
            description: updates.description !== undefined ? updates.description.trim() || null : undefined,
            price:
              mode === 'teach'
                ? updates.price !== '' && updates.price != null
                  ? Number(updates.price)
                  : null
                : undefined,
          }),
        });
      } catch (err) {
        addToast(err.message, 'error');
        return;
      }
    }
    updateCurrentUserRecord((u) => {
      const key = mode === 'teach' ? 'skillsTeach' : 'skillsLearn';
      return {
        ...u,
        [key]: u[key].map((sk) => (sk.id === skillId ? { ...sk, ...updates } : sk)),
      };
    });
    addToast('Skill updated.');
  };

  const removeSkill = async (skillId, mode) => {
    const numericId = Number(skillId);
    if (getAccessToken() && Number.isInteger(numericId) && numericId > 0) {
      try {
        await apiRequest(`/user-skills/${numericId}`, { method: 'DELETE' });
      } catch {
        // Ignore if already removed or local-only
      }
    }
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

  // Step 3A (Student): Accept Swap Proposal -> Accepted (sessions are booked from real available slots)
  const acceptSwapProposal = (requestId) => {
    const targetReq = requests.find((r) => r.id === requestId);
    if (!targetReq || targetReq.fromUserId !== currentUser.id) return;

    setRequests((prev) =>
      prev.map((r) => (r.id === requestId ? { ...r, status: 'Accepted' } : r))
    );

    addToast('Swap accepted! Click "Book Sessions" to select your available time slots.');
    logActivity(currentUser.name, 'Accepted skill swap proposal', requestId, 'Sessions');
  };

  // Step 3B (Student): Complete Payment -> Payment Completed (sessions are booked from real available slots)
  const completePaidProposal = (requestId) => {
    const targetReq = requests.find((r) => r.id === requestId);
    if (!targetReq || targetReq.fromUserId !== currentUser.id) return;

    setRequests((prev) =>
      prev.map((r) =>
        r.id === requestId ? { ...r, status: 'Payment Completed' } : r
      )
    );

    addToast(`Payment of ₹${targetReq.proposedFee} completed! Click "Book Sessions" to select slots.`);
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
    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              status: 'Completed',
              reviewed: false,
            }
          : s
      )
    );
    updateCurrentUserRecord((u) => ({
      ...u,
      sessionsCompleted: u.sessionsCompleted + 1,
    }));
    addToast('Session marked as completed!');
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

  // Real Backend Booking, Availability, Sessions & Progress APIs
  const refreshBackendWorkspace = useCallback(async () => {
    if (!getAccessToken()) return;
    const formatLevel = (lvl) => {
      if (!lvl) return 'Intermediate';
      return lvl.charAt(0).toUpperCase() + lvl.slice(1).toLowerCase();
    };
    const fmt12 = (tStr) => {
      if (!tStr) return '';
      const [hStr, mStr] = tStr.slice(0, 5).split(':');
      let h = Number(hStr);
      const ap = h >= 12 ? 'PM' : 'AM';
      h = h % 12 || 12;
      return `${String(h).padStart(2, '0')}:${mStr} ${ap}`;
    };
    const mapBackendSkill = (us, mode) => ({
      id: String(us.user_skill_id),
      skillId: us.skill_id,
      name: us.skill?.skill_name || 'Skill',
      category: us.skill?.category || 'General',
      level: formatLevel(us.proficiency_level),
      mode,
      description: us.description || us.skill?.description || '',
      price: us.price != null ? Number(us.price) : null,
      sessionsCount: 0,
      status: 'Approved',
    });

    try {
      const [me, mySkills, skills, tutors, avail, reqs, ses, notifs] = await Promise.all([
        apiRequest('/users/me'),
        apiRequest('/user-skills').catch(() => []),
        apiRequest('/skills').catch(() => []),
        apiRequest('/discovery/tutors').catch(() => []),
        apiRequest('/availability/me').catch(() => []),
        apiRequest('/requests').catch(() => []),
        apiRequest('/sessions').catch(() => []),
        apiRequest('/notifications').catch(() => []),
      ]);
      setBackendCatalogSkills(Array.isArray(skills) ? skills : []);
      setBackendAvailability(Array.isArray(avail) ? avail : []);
      setBackendRequests(Array.isArray(reqs) ? reqs : []);
      setBackendSessions(Array.isArray(ses) ? ses : []);
      setNotifications(Array.isArray(notifs) ? notifs : []);

      // Hydrate current user + tutors directly from SQLite backend (drop deleted/stale cached users)
      const safeTutors = Array.isArray(tutors) ? tutors : [];
      setBackendTutors(safeTutors);

      const tutorAvails =
        safeTutors.length > 0
          ? await Promise.all(
              safeTutors.map((t) =>
                apiRequest(`/availability/users/${t.user_id}`).catch(() => [])
              )
            )
          : [];

      const hydratedTutors = safeTutors.map((t, idx) => ({
        ...EMPTY_USER_FALLBACK,
        id: String(t.user_id),
        name: t.name,
        bio: t.bio || '',
        location: t.location || '',
        role: 'member',
        status: 'Active',
        rating: t.average_rating ?? 0,
        reviewCount: t.review_count ?? 0,
        skillsTeach: (t.teaching_skills || []).map((s) => mapBackendSkill(s, 'teach')),
        skillsLearn: (t.learning_skills || []).map((s) => mapBackendSkill(s, 'learn')),
        availability: (Array.isArray(tutorAvails[idx]) ? tutorAvails[idx] : []).map(
          (a) => `${a.day_of_week.slice(0, 3)} ${fmt12(a.start_time)} – ${fmt12(a.end_time)}`
        ),
      }));

      if (me && me.user_id) {
        const myId = String(me.user_id);
        const teachList = (Array.isArray(mySkills) ? mySkills : [])
          .filter((s) => s.skill_type === 'TEACHING')
          .map((s) => mapBackendSkill(s, 'teach'));
        const learnList = (Array.isArray(mySkills) ? mySkills : [])
          .filter((s) => s.skill_type === 'LEARNING')
          .map((s) => mapBackendSkill(s, 'learn'));
        const formattedAvail = (Array.isArray(avail) ? avail : []).map(
          (a) => `${a.day_of_week.slice(0, 3)} ${fmt12(a.start_time)} – ${fmt12(a.end_time)}`
        );

        setUsers((prev) => {
          const exists = prev.find((u) => u.id === myId);
          const mergedMe = {
            ...EMPTY_USER_FALLBACK,
            ...(exists || {}),
            id: myId,
            name: me.name,
            email: me.email.toLowerCase(),
            phone: me.phone || '',
            bio: me.bio ?? (exists?.bio || ''),
            location: me.location ?? (exists?.location || ''),
            role: me.role === 'ADMIN' ? 'admin' : 'member',
            verified: true,
            skillsTeach: teachList,
            skillsLearn: learnList,
            availability: formattedAvail,
          };
          const map = new Map();
          map.set(myId, mergedMe);
          hydratedTutors.forEach((ht) => {
            if (ht.id !== myId) {
              const prevTutor = prev.find((u) => u.id === ht.id);
              map.set(ht.id, { ...(prevTutor || {}), ...ht });
            }
          });
          return Array.from(map.values());
        });
      }
    } catch (err) {
      // If the user was deleted from the DB or token expired, wipe stale cached session/users
      if (err && (err.status === 401 || /not authenticated|unauthorized|user not found/i.test(err.message || ''))) {
        try {
          localStorage.removeItem(`${STORAGE_KEY}_accessToken`);
        } catch {
          // Ignore storage error
        }
        setUsers([]);
        setCurrentUserId(null);
        setRequests([]);
        setThreads([]);
        setSessions([]);
        setReviews([]);
        setBackendTutors([]);
        setBackendAvailability([]);
        setBackendRequests([]);
        setBackendSessions([]);
        setNotifications([]);
        setIsAdminSession(false);
        setIsAuthenticated(false);
        setAuthView('login');
      }
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated && getAccessToken()) {
      refreshBackendWorkspace();
    }
  }, [isAuthenticated, refreshBackendWorkspace]);

  const apiFetchAvailableSlots = useCallback(async (teacherId, targetDate, durationMinutes = 60) => {
    return apiRequest(
      `/availability/${teacherId}/slots?target_date=${encodeURIComponent(targetDate)}&duration_minutes=${durationMinutes}`
    );
  }, []);

  const apiCreateAvailability = async ({ day_of_week, start_time, end_time, timezone = 'UTC' }) => {
    const created = await apiRequest('/availability', {
      method: 'POST',
      body: JSON.stringify({ day_of_week, start_time, end_time, timezone }),
    });
    await refreshBackendWorkspace();
    addToast('Availability slot saved.');
    return created;
  };

  const apiDeleteAvailability = async (availabilityId) => {
    await apiRequest(`/availability/${availabilityId}`, { method: 'DELETE' });
    await refreshBackendWorkspace();
    addToast('Availability slot removed.');
  };

  const apiCreateBookingRequest = async (payload) => {
    const created = await apiRequest('/requests', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    await refreshBackendWorkspace();
    addToast('Booking request sent! Slot temporarily reserved for 24 hours.');
    return created;
  };

  const apiSessionAction = async (sessionId, action, body = null) => {
    const updated = await apiRequest(`/sessions/${sessionId}/${action}`, {
      method: 'PATCH',
      body: body ? JSON.stringify(body) : undefined,
    });
    await refreshBackendWorkspace();
    addToast(`Session ${action} successful.`);
    return updated;
  };

  const apiRescheduleSession = async (sessionId, payload) => {
    const newSes = await apiRequest(`/sessions/${sessionId}/reschedule`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    await refreshBackendWorkspace();
    addToast('Reschedule request sent. Original session marked cancelled.');
    return newSes;
  };

  const apiFetchCourseProgress = useCallback(async (requestId) => {
    return apiRequest(`/requests/${requestId}/progress`);
  }, []);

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
    courseRewardRules,
    rewardLedger,
    adminReports,
    activityLog,
    toasts,
    addToast,
    dismissToast,
    loginUser,
    loginWithPassword,
    loginAdmin,
    sendBackendTwoFa,
    verifyBackendTwoFa,
    registerUser,
    completeVerification,
    logoutUser,
    updateProfile,
    deleteProfileAccount,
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
    updateCourseRewardRule,
    adminUpdateRequestStatus,
    notifications,
    backendCatalogSkills,
    backendTutors,
    backendAvailability,
    backendSessions,
    backendRequests,
    refreshBackendWorkspace,
    apiFetchAvailableSlots,
    apiCreateAvailability,
    apiDeleteAvailability,
    apiCreateBookingRequest,
    apiSessionAction,
    apiRescheduleSession,
    apiFetchCourseProgress,
    apiRequest,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
