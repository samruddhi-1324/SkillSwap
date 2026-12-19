import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Modal } from '../../components/common/Modal';
import {
  CheckCircleIcon,
  LockIcon,
  MailIcon,
} from '../../components/common/Icons';

export function AuthFlow() {
  const {
    authView,
    setAuthView,
    pendingEmail,
<<<<<<< HEAD
    users,
    sendBackendTwoFa,
    verifyBackendTwoFa,
=======
    loginUser,
>>>>>>> origin/master
    registerUser,
    completeVerification,
    addToast,
  } = useApp();

<<<<<<< HEAD
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
=======
  const [loginEmail, setLoginEmail] = useState('maya.chen@example.com');
  const [loginPassword, setLoginPassword] = useState('password1234');
>>>>>>> origin/master
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loginErrors, setLoginErrors] = useState({});

  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [regAgree, setRegAgree] = useState(true);
  const [regErrors, setRegErrors] = useState({});
  const [termsOpen, setTermsOpen] = useState(false);

  const [otp, setOtp] = useState('482910');
  const [otpError, setOtpError] = useState('');
  const [verifiedDone, setVerifiedDone] = useState(false);

  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  const [newPass, setNewPass] = useState('');
  const [confirmNewPass, setConfirmNewPass] = useState('');
  const [resetErrors, setResetErrors] = useState({});
  const [resetSuccess, setResetSuccess] = useState(false);

<<<<<<< HEAD
  const [pendingLogin, setPendingLogin] = useState(null);
  const [twoFaOtpInput, setTwoFaOtpInput] = useState('');
  const [twoFaError, setTwoFaError] = useState('');
  const [twoFaDeliveryMode, setTwoFaDeliveryMode] = useState('mock');

  const issueTwoFaCode = async (email, password) => {
    setTwoFaError('');
    try {
      const resp = await sendBackendTwoFa({ email, password, channel: 'email' });
      setTwoFaDeliveryMode(resp.delivery_mode || 'mock');
      setTwoFaOtpInput(resp.dev_otp || '');
      return true;
    } catch (err) {
      setLoginErrors({ password: err.message });
      return false;
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    const normalizedEmail = loginEmail.trim().toLowerCase();
=======
  const handleLoginSubmit = (e) => {
    e.preventDefault();
    const errs = {};
    const normalizedEmail = loginEmail.trim().toLowerCase();
    const isAdminEmail =
      normalizedEmail === 'admin@skillswap.io' ||
      normalizedEmail === 'alex.rivera@skillswap.io';
>>>>>>> origin/master

    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      errs.email = 'Please enter a valid email address.';
    }
    if (!loginPassword || loginPassword.length < 6) {
      errs.password = 'Password must be at least 6 characters.';
<<<<<<< HEAD
=======
    } else if (isAdminEmail && loginPassword !== 'Admin@123') {
      errs.password = 'Invalid admin credentials.';
>>>>>>> origin/master
    }

    setLoginErrors(errs);
    if (Object.keys(errs).length === 0) {
<<<<<<< HEAD
      const matchedUser = users.find((u) => u.email.toLowerCase() === normalizedEmail);
      const ok = await issueTwoFaCode(normalizedEmail, loginPassword);
      if (ok) {
        setPendingLogin({
          email: normalizedEmail,
          password: loginPassword,
          isAdmin: matchedUser?.role === 'admin',
        });
        setAuthView('2fa');
      }
    }
  };

  const handleVerifyTwoFa = async (e) => {
    e.preventDefault();
    if (!pendingLogin) return;
    if (twoFaOtpInput.trim().length !== 6) {
      setTwoFaError('Enter the 6-digit 2FA verification code.');
      return;
    }
    try {
      await verifyBackendTwoFa({ email: pendingLogin.email, otp: twoFaOtpInput.trim() });
      setTwoFaError('');
      setPendingLogin(null);
    } catch (err) {
      setTwoFaError(err.message);
    }
  };

  const handleRegisterSubmit = async (e) => {
=======
      loginUser(loginEmail.trim(), isAdminEmail);
    }
  };

  const handleRegisterSubmit = (e) => {
>>>>>>> origin/master
    e.preventDefault();
    const errs = {};
    if (!regName.trim()) errs.name = 'Full name is required.';
    if (!regEmail.trim() || !regEmail.includes('@')) {
      errs.email = 'Enter a valid email address.';
    }
    if (!regPassword || regPassword.length < 8) {
      errs.password = 'Password must be at least 8 characters.';
    }
    if (regPassword !== regConfirm) {
      errs.confirm = 'Passwords do not match.';
    }
    if (!regAgree) {
      errs.agree = 'Please accept the Terms and Conditions.';
    }
    setRegErrors(errs);
    if (Object.keys(errs).length === 0) {
      setVerifiedDone(false);
<<<<<<< HEAD
      await registerUser({
        name: regName.trim(),
        email: regEmail.trim(),
        password: regPassword,
      });
=======
      registerUser({ name: regName.trim(), email: regEmail.trim() });
>>>>>>> origin/master
    }
  };

  const handleVerifySubmit = (e) => {
    e.preventDefault();
    if (otp.trim().length !== 6) {
      setOtpError('Please enter the 6-digit verification code.');
      return;
    }
    setOtpError('');
    setVerifiedDone(true);
  };

  const handleForgotSubmit = (e) => {
    e.preventDefault();
    if (!forgotEmail.trim() || !forgotEmail.includes('@')) {
      setForgotError('Please enter the email associated with your account.');
      return;
    }
    setForgotError('');
    setForgotSent(true);
  };

  const handleResetSubmit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!newPass || newPass.length < 8) {
      errs.newPass = 'New password must be at least 8 characters.';
    }
    if (newPass !== confirmNewPass) {
      errs.confirmNewPass = 'Passwords do not match.';
    }
    setResetErrors(errs);
    if (Object.keys(errs).length === 0) {
      setResetSuccess(true);
    }
  };

  const switchTo = (view) => {
    setForgotSent(false);
    setResetSuccess(false);
    setVerifiedDone(false);
    setAuthView(view);
  };

  return (
    <div className="member-shell">
      <header className="figma-header">
        <button
          type="button"
          className="figma-logo-wrap"
          onClick={() => switchTo('login')}
        >
          <img
            src="/assets/skillswap-logo.png"
            alt="SkillSwap"
            className="figma-logo-img"
          />
        </button>

        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => switchTo(authView === 'login' ? 'register' : 'login')}
        >
          {authView === 'login' ? 'Register' : 'Log in'}
        </button>
      </header>

      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '28px 20px 22px',
        }}
      >
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            width: '100%',
          }}
        >
          <div
            className="card"
            style={{
              width: '100%',
              maxWidth: 474,
              padding: '28px 30px',
              borderRadius: 16,
              borderColor: '#e0e7f3',
            }}
          >
            {authView === 'login' && (
              <form onSubmit={handleLoginSubmit} noValidate>
                <h1
                  style={{
                    margin: '0 0 6px',
                    fontSize: 34,
                    fontWeight: 700,
                    letterSpacing: '-0.9px',
                    lineHeight: 1.2,
                  }}
                >
                  Log in to SkillSwap
                </h1>
                <p style={{ margin: '0 0 18px', color: 'var(--text-muted)', fontSize: 15 }}>
<<<<<<< HEAD
                  Sign in with your registered email address.
=======
                  Pick up where you left off.
>>>>>>> origin/master
                </p>

                <div className="form-group">
                  <label className="form-label">Email address</label>
                  <input
                    type="email"
                    className={`form-input ${loginErrors.email ? 'error' : ''}`}
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="maya.chen@example.com"
                  />
                  {loginErrors.email && (
                    <span className="form-error">{loginErrors.email}</span>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label">Password</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className={`form-input ${loginErrors.password ? 'error' : ''}`}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      style={{ paddingRight: 52 }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      style={{
                        position: 'absolute',
                        right: 10,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  {loginErrors.password && (
                    <span className="form-error">{loginErrors.password}</span>
                  )}
                </div>

                <div className="flex-between" style={{ marginBottom: 16, fontSize: 13 }}>
                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      cursor: 'pointer',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    Remember me
                  </label>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ padding: 0 }}
                    onClick={() => switchTo('forgot-password')}
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ width: '100%', padding: '12px 16px', fontSize: 14 }}
                >
                  Log in →
                </button>

                <p
                  style={{
                    margin: '16px 0 0',
                    fontSize: 13,
                    color: 'var(--text-muted)',
                  }}
                >
                  New to SkillSwap?{' '}
                  <button
                    type="button"
                    onClick={() => switchTo('register')}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--primary-600)',
                      fontWeight: 600,
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    Create an account
                  </button>
                </p>
              </form>
            )}

<<<<<<< HEAD
            {authView === '2fa' && pendingLogin && (
              <form onSubmit={handleVerifyTwoFa} noValidate>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: '0 0 10px' }}
                  onClick={() => switchTo('login')}
                >
                  ← Back to log in
                </button>
                <div className="stat-icon" style={{ marginBottom: 14 }}>
                  <LockIcon size={18} />
                </div>
                <h2 style={{ margin: '0 0 6px', fontSize: 24, fontWeight: 700 }}>
                  Email Verification (2FA)
                </h2>
                <p style={{ margin: '0 0 16px', color: 'var(--text-muted)', fontSize: 14 }}>
                  Enter the 6-digit verification code sent to{' '}
                  <strong>{pendingLogin.email}</strong>.
                </p>

                {twoFaDeliveryMode === 'smtp' && (
                  <p style={{ margin: '0 0 12px', fontSize: 12.5, color: 'var(--success-600)' }}>
                    Real OTP email sent to your mailbox. Check Inbox/Spam.
                  </p>
                )}

                <div className="form-group">
                  <div className="flex-between">
                    <label className="form-label">6-digit 2FA code</label>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ padding: 0, fontSize: 12 }}
                      onClick={() =>
                        issueTwoFaCode(pendingLogin.email, pendingLogin.password)
                      }
                    >
                      Resend code
                    </button>
                  </div>
                  <input
                    type="text"
                    maxLength={6}
                    className={`form-input ${twoFaError ? 'error' : ''}`}
                    value={twoFaOtpInput}
                    onChange={(e) => setTwoFaOtpInput(e.target.value)}
                    placeholder="Enter 6-digit code"
                  />
                  {twoFaError && <span className="form-error">{twoFaError}</span>}
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ width: '100%', padding: '12px 16px' }}
                >
                  Verify & Sign In
                </button>
              </form>
            )}

=======
>>>>>>> origin/master
            {authView === 'register' && (
              <form onSubmit={handleRegisterSubmit} noValidate>
                <h1
                  style={{
                    margin: '0 0 6px',
                    fontSize: 32,
                    fontWeight: 700,
                    letterSpacing: '-0.8px',
                  }}
                >
                  Create your account
                </h1>
                <p style={{ margin: '0 0 18px', color: 'var(--text-muted)', fontSize: 15 }}>
                  Join SkillSwap to teach what you know and learn something new.
                </p>

                <div className="form-group">
                  <label className="form-label">Full name</label>
                  <input
                    type="text"
                    className={`form-input ${regErrors.name ? 'error' : ''}`}
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Maya Chen"
                  />
                  {regErrors.name && <span className="form-error">{regErrors.name}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label">Email address</label>
                  <input
                    type="email"
                    className={`form-input ${regErrors.email ? 'error' : ''}`}
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
<<<<<<< HEAD
                    placeholder="you@example.com"
=======
                    placeholder="maya.chen@example.com"
>>>>>>> origin/master
                  />
                  {regErrors.email && (
                    <span className="form-error">{regErrors.email}</span>
                  )}
                </div>

                <div className="grid-2" style={{ gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Password</label>
                    <input
                      type="password"
                      className={`form-input ${regErrors.password ? 'error' : ''}`}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Min 8 chars"
                    />
                    {regErrors.password && (
                      <span className="form-error">{regErrors.password}</span>
                    )}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Confirm password</label>
                    <input
                      type="password"
                      className={`form-input ${regErrors.confirm ? 'error' : ''}`}
                      value={regConfirm}
                      onChange={(e) => setRegConfirm(e.target.value)}
                      placeholder="Repeat password"
                    />
                    {regErrors.confirm && (
                      <span className="form-error">{regErrors.confirm}</span>
                    )}
                  </div>
                </div>

                <div className="form-group">
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      fontSize: 13,
                      color: 'var(--text-secondary)',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={regAgree}
                      onChange={(e) => setRegAgree(e.target.checked)}
                    />
                    <span>
                      I accept the{' '}
                      <button
                        type="button"
                        onClick={() => setTermsOpen(true)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--primary-600)',
                          fontWeight: 600,
                          cursor: 'pointer',
                          padding: 0,
                        }}
                      >
                        Terms and Conditions
                      </button>
                      .
                    </span>
                  </label>
                  {regErrors.agree && (
                    <span className="form-error">{regErrors.agree}</span>
                  )}
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ width: '100%', padding: '12px 16px' }}
                >
                  Create account →
                </button>

                <p style={{ margin: '16px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => switchTo('login')}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--primary-600)',
                      fontWeight: 600,
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    Log in
                  </button>
                </p>
              </form>
            )}

            {authView === 'verify-email' && (
              <div>
                {!verifiedDone ? (
                  <form onSubmit={handleVerifySubmit}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ padding: '0 0 10px' }}
                      onClick={() => switchTo('register')}
                    >
                      ← Back to registration
                    </button>
                    <div className="stat-icon" style={{ marginBottom: 14 }}>
                      <MailIcon size={18} />
                    </div>
                    <h2 style={{ margin: '0 0 6px', fontSize: 26, fontWeight: 700 }}>
                      Verify your email
                    </h2>
                    <p style={{ margin: '0 0 18px', color: 'var(--text-muted)' }}>
                      Enter the 6-digit code we sent to <strong>{pendingEmail}</strong>.
                    </p>
                    <div className="form-group">
                      <label className="form-label">Verification code</label>
                      <input
                        type="text"
                        maxLength={6}
                        className={`form-input ${otpError ? 'error' : ''}`}
                        value={otp}
                        onChange={(e) => setOtp(e.target.value)}
                        style={{ letterSpacing: '0.25em', fontWeight: 600, fontSize: 16 }}
                      />
                      {otpError && <span className="form-error">{otpError}</span>}
                    </div>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      style={{ width: '100%', padding: '12px 16px' }}
                    >
                      Verify email
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ width: '100%', marginTop: 8 }}
                      onClick={() =>
                        addToast(`Verification code resent to ${pendingEmail}`, 'info')
                      }
                    >
                      Resend code
                    </button>
                  </form>
                ) : (
                  <div style={{ textAlign: 'center', padding: '10px 0' }}>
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
                    <h2 style={{ margin: '0 0 6px', fontSize: 22 }}>Email verified</h2>
                    <p style={{ margin: '0 0 18px', color: 'var(--text-muted)' }}>
                      Your account is ready. Create your profile to start swapping skills.
                    </p>
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ width: '100%', padding: '12px 16px' }}
                      onClick={completeVerification}
                    >
                      Continue to profile setup →
                    </button>
                  </div>
                )}
              </div>
            )}

            {authView === 'forgot-password' && (
              <div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: '0 0 10px' }}
                  onClick={() => switchTo('login')}
                >
                  ← Back to log in
                </button>
                {!forgotSent ? (
                  <form onSubmit={handleForgotSubmit} noValidate>
                    <div className="stat-icon" style={{ marginBottom: 14 }}>
                      <LockIcon size={18} />
                    </div>
                    <h2 style={{ margin: '0 0 6px', fontSize: 26, fontWeight: 700 }}>
                      Forgot password
                    </h2>
                    <p style={{ margin: '0 0 18px', color: 'var(--text-muted)' }}>
                      Enter your email address and we’ll send a reset link.
                    </p>
                    <div className="form-group">
                      <label className="form-label">Email address</label>
                      <input
                        type="email"
                        className={`form-input ${forgotError ? 'error' : ''}`}
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        placeholder="maya.chen@example.com"
                      />
                      {forgotError && <span className="form-error">{forgotError}</span>}
                    </div>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      style={{ width: '100%', padding: '12px 16px' }}
                    >
                      Send reset link
                    </button>
                  </form>
                ) : (
                  <div style={{ textAlign: 'center', padding: '10px 0' }}>
                    <div
                      style={{
                        width: 52,
                        height: 52,
                        borderRadius: '9999px',
                        backgroundColor: 'var(--bg-tint)',
                        color: 'var(--primary-600)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: 12,
                      }}
                    >
                      <MailIcon size={24} />
                    </div>
                    <h2 style={{ margin: '0 0 6px', fontSize: 22 }}>Reset email sent</h2>
                    <p style={{ margin: '0 0 18px', color: 'var(--text-muted)' }}>
                      Check <strong>{forgotEmail}</strong> for your password reset link.
                    </p>
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ width: '100%', padding: '12px 16px' }}
                      onClick={() => setAuthView('reset-password')}
                    >
                      Reset password →
                    </button>
                  </div>
                )}
              </div>
            )}

            {authView === 'reset-password' && (
              <div>
                {!resetSuccess ? (
                  <form onSubmit={handleResetSubmit} noValidate>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ padding: '0 0 10px' }}
                      onClick={() => switchTo('login')}
                    >
                      ← Back to log in
                    </button>
                    <h2 style={{ margin: '0 0 6px', fontSize: 26, fontWeight: 700 }}>
                      Reset password
                    </h2>
                    <p style={{ margin: '0 0 18px', color: 'var(--text-muted)' }}>
                      Choose a new password for your SkillSwap account.
                    </p>
                    <div className="form-group">
                      <label className="form-label">New password</label>
                      <input
                        type="password"
                        className={`form-input ${resetErrors.newPass ? 'error' : ''}`}
                        value={newPass}
                        onChange={(e) => setNewPass(e.target.value)}
                        placeholder="Min 8 characters"
                      />
                      {resetErrors.newPass && (
                        <span className="form-error">{resetErrors.newPass}</span>
                      )}
                    </div>
                    <div className="form-group">
                      <label className="form-label">Confirm new password</label>
                      <input
                        type="password"
                        className={`form-input ${resetErrors.confirmNewPass ? 'error' : ''}`}
                        value={confirmNewPass}
                        onChange={(e) => setConfirmNewPass(e.target.value)}
                        placeholder="Repeat new password"
                      />
                      {resetErrors.confirmNewPass && (
                        <span className="form-error">{resetErrors.confirmNewPass}</span>
                      )}
                    </div>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      style={{ width: '100%', padding: '12px 16px' }}
                    >
                      Update password
                    </button>
                  </form>
                ) : (
                  <div style={{ textAlign: 'center', padding: '10px 0' }}>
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
                    <h2 style={{ margin: '0 0 6px', fontSize: 22 }}>
                      Password updated
                    </h2>
                    <p style={{ margin: '0 0 18px', color: 'var(--text-muted)' }}>
                      Your password has been updated. You can log in now.
                    </p>
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ width: '100%', padding: '12px 16px' }}
                      onClick={() => switchTo('login')}
                    >
                      Back to log in
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <footer style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 24 }}>
          © SkillSwap
        </footer>
      </div>

      <Modal
        isOpen={termsOpen}
        onClose={() => setTermsOpen(false)}
        title="Terms and Conditions"
        footer={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setRegAgree(true);
              setTermsOpen(false);
            }}
          >
            Accept & close
          </button>
        }
      >
        <div className="stack-sm" style={{ color: 'var(--text-secondary)', fontSize: 13.5 }}>
          <p style={{ margin: 0 }}>
            SkillSwap is a peer-to-peer skill exchange community built on mutual respect,
            punctuality, and honest feedback.
          </p>
          <p style={{ margin: 0 }}>
            1. Keep all skill listings accurate and free of commercial spam or external
            paid solicitations.
          </p>
          <p style={{ margin: 0 }}>
            2. Notify your learning partner in advance if you need to reschedule a
            confirmed session.
          </p>
        </div>
      </Modal>
    </div>
  );
}
