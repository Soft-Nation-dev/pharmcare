import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, HeartPulse, KeyRound, LoaderCircle, LockKeyhole, Mail, MapPin, Phone, ShieldCheck, UserRound } from 'lucide-react'
import { authApi } from '../services/api.js'
import { useAuth } from '../context/AuthContext.jsx'

const copy = {
  login: { title: 'Welcome back', text: 'Sign in to find trusted local care.', submit: 'Sign in' },
  signup: { title: 'Care starts here', text: 'Create your free account to compare medicine prices across Nigeria.', submit: 'Create account' },
  'pharmacy-login': { title: 'Your pharmacy, connected', text: 'Sign in to manage your listing and inventory.', submit: 'Sign in to portal' },
  'pharmacy-register': { title: 'Join the care network', text: 'Create a pharmacy-partner account. You will submit your PCN details after verification.', submit: 'Create pharmacy account' },
  'admin-login': { title: 'Admin sign in', text: 'Access the PharmCare operations console.', submit: 'Sign in securely' },
  forgot: { title: 'Reset your password', text: 'Enter your account email and we will send a secure reset link.', submit: 'Send reset link' },
  reset: { title: 'Choose a new password', text: 'Enter a new password for your PharmCare account.', submit: 'Save new password' },
}

const destinationFor = (role) => role === 'pharmacy'
  ? '/pharmacy/dashboard'
  : role === 'admin' ? '/admin/dashboard' : '/'

export default function AuthPage({ page }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const { login, logout, user } = useAuth()
  const [notice, setNotice] = useState(() => location.state?.emailVerified ? 'Email verified. Sign in to continue to your PharmCare account.' : '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(page === 'verify-email')
  const [complete, setComplete] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [registrationEmail, setRegistrationEmail] = useState('')
  const [recoveryBusy, setRecoveryBusy] = useState(false)
  const isSplash = page === 'splash'
  const isWelcome = page === 'welcome'
  const isRegister = page === 'signup' || page === 'pharmacy-register'
  const isPharmacyAuth = page === 'pharmacy-login' || page === 'pharmacy-register'
  const isVerification = page === 'verify-email'
  const isReset = page === 'reset'
  const isCustomerAuth = ['login', 'signup', 'forgot', 'reset', 'verify-email'].includes(page)
  const auth = copy[page] ?? copy.login

  useEffect(() => {
    if (page === 'otp') navigate('/login', { replace: true })
  }, [navigate, page])

  useEffect(() => {
    if (!user || !['login', 'signup', 'forgot', 'reset'].includes(page)) return
    navigate(destinationFor(user.role), { replace: true })
  }, [navigate, page, user])

  useEffect(() => {
    if (!isVerification) return
    const token = searchParams.get('token')
    if (!token) {
      setError('This verification link is incomplete.')
      setBusy(false)
      return
    }
    setBusy(true)
    authApi.verifyEmail(token)
      .then(() => {
        setComplete(true)
        setNotice('Your email address has been verified. You can now sign in.')
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setBusy(false))
  }, [isVerification, searchParams])

  async function submit(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    setBusy(true)
    const form = new FormData(event.currentTarget)
    const submittedRegistrationEmail = isRegister
      ? String(form.get('email') || '').trim().toLowerCase()
      : ''
    if (isRegister) setRegistrationEmail('')

    try {
      if (page === 'forgot') {
        await authApi.forgotPassword(String(form.get('email') || ''))
        setNotice('If the account is eligible, a password reset email has been sent.')
        setComplete(true)
        return
      }

      if (isReset) {
        const password = String(form.get('password') || '')
        if (password !== String(form.get('confirmation') || '')) {
          setError('The passwords do not match.')
          return
        }
        const token = searchParams.get('token')
        if (!token) {
          setError('This password reset link is incomplete.')
          return
        }
        await authApi.resetPassword(token, password)
        setNotice('Your password has been updated. You can now sign in.')
        setComplete(true)
        return
      }

      if (isRegister) {
        const password = String(form.get('password') || '')
        const confirmation = String(form.get('confirmation') || '')
        if (confirmation && password !== confirmation) {
          setError('The passwords do not match.')
          return
        }
        const result = await authApi.register({
          firstName: String(form.get('firstName') || ''),
          lastName: String(form.get('lastName') || ''),
          email: submittedRegistrationEmail,
          phoneNumber: String(form.get('phoneNumber') || ''),
          password,
          accountType: page === 'pharmacy-register' ? 'pharmacy' : 'customer',
        })
        setNotice(result.emailSent === false
          ? 'Your account was created, but the verification email could not be delivered. Use the resend option.'
          : 'Account created. Check your inbox and verify your email before signing in.')
        setComplete(true)
        return
      }

      const result = await login({
        email: String(form.get('email') || ''),
        password: String(form.get('password') || ''),
      })
      const expectedRole = page === 'admin-login' ? 'admin' : page === 'pharmacy-login' ? 'pharmacy' : 'customer'
      if (result.user.role !== expectedRole) {
        logout()
        setError(`This account belongs to the ${result.user.role} portal.`)
        return
      }
      navigate(location.state?.from || destinationFor(result.user.role), {
        replace: true,
        state: { signedIn: true, firstName: result.user.firstName },
      })
    } catch (requestError) {
      if (isRegister && requestError.status === 409) {
        setRegistrationEmail(submittedRegistrationEmail)
        setError('This email already has a PharmCare account. Sign in if it is verified, or request a fresh verification link below.')
      } else {
        setError(requestError.message)
      }
    } finally {
      setBusy(false)
    }
  }

  function continueAfterVerification() {
    navigate('/login', {
      replace: true,
      state: { emailVerified: true },
    })
  }

  async function resendSignupVerification() {
    if (!registrationEmail) return
    setRecoveryBusy(true)
    setError('')
    setNotice('')
    try {
      const result = await authApi.resendVerification(registrationEmail)
      setNotice(result.emailSent
        ? 'A fresh verification link has been sent. Check your inbox and spam folder.'
        : 'We could not send a verification email. If this account is already verified, continue to sign in.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setRecoveryBusy(false)
    }
  }

  if (isSplash || isWelcome) {
    return (
      <main className="welcome-screen">
        <div className="welcome-photo" />
        <Link className="welcome-brand" to="/" aria-label="PharmCare home"><img src={`${import.meta.env.BASE_URL}pharmcare-mark.svg`} alt="" /><strong>pharm<span>care</span></strong></Link>
        <div className="welcome-content">
          <span className="welcome-kicker"><HeartPulse size={15} /> NIGERIAN CARE, MADE EASIER</span>
          <h1>{isSplash ? <>Better access.<br /><em>Healthier days.</em></> : <>Your health journey,<br /><em>all in one place.</em></>}</h1>
          <p>Find verified pharmacies, check medicine availability and compare prices across Nigeria.</p>
          <div className="welcome-actions"><Link className="button primary large" to={isSplash ? '/welcome' : '/signup'}>{isSplash ? 'Explore PharmCare' : 'Get started'} <ArrowRight size={17} /></Link><Link className="text-link" to="/login">I already have an account <ArrowRight size={15} /></Link></div>
          <div className="welcome-trust"><ShieldCheck size={16} /> Verified pharmacy information <span /> Private by design</div>
        </div>
        <div className="welcome-index">01 <span /> 03</div>
      </main>
    )
  }

  if (isCustomerAuth) {
    const isSignup = page === 'signup'
    const isForgot = page === 'forgot'
    const presentation = {
      login: {
        kicker: 'CARE ACROSS NIGERIA',
        lead: <>Welcome<br />back.</>,
        copy: 'Search medicine, compare real local prices and stay connected to verified pharmacies near you.',
        trustTitle: 'Secure access',
        trustText: 'Your health search stays private.',
        cardLabel: 'SIGN IN',
        cardTitle: <>Your care,<br />one login away.</>,
        cardCopy: 'Enter your account details to continue.',
      },
      signup: {
        kicker: 'JOIN THE CARE NETWORK',
        lead: <>Care starts<br />here.</>,
        copy: 'Create one account to discover medicine, compare naira prices and keep verified pharmacies within reach.',
        trustTitle: 'Free to join',
        trustText: 'Made for everyday care in Nigeria.',
        cardLabel: 'CREATE ACCOUNT',
        cardTitle: <>Your local care,<br />beautifully connected.</>,
        cardCopy: 'A few details and you are ready to begin.',
      },
      forgot: {
        kicker: 'ACCOUNT RECOVERY',
        lead: <>Find your<br />way back.</>,
        copy: 'We will send a secure reset link to the email address connected to your PharmCare account.',
        trustTitle: 'Private recovery',
        trustText: 'Reset links expire for your protection.',
        cardLabel: 'RESET ACCESS',
        cardTitle: <>Start with<br />your email.</>,
        cardCopy: 'Tell us where to send your password reset link.',
      },
      reset: {
        kicker: 'SECURE YOUR ACCOUNT',
        lead: <>A fresh<br />start.</>,
        copy: 'Choose a strong new password and return to your PharmCare account with confidence.',
        trustTitle: 'Protected by design',
        trustText: 'Your reset link can only be used once.',
        cardLabel: 'NEW PASSWORD',
        cardTitle: <>Choose it.<br />Keep it safe.</>,
        cardCopy: 'Use at least eight characters for your new password.',
      },
      'verify-email': {
        kicker: 'ONE LAST STEP',
        lead: <>Confirm.<br />Continue.</>,
        copy: 'We are confirming your email address so your care account is ready wherever you need it.',
        trustTitle: 'Verified access',
        trustText: 'A confirmed email keeps your account secure.',
        cardLabel: 'EMAIL VERIFICATION',
        cardTitle: <>Almost<br />there.</>,
        cardCopy: 'Your secure verification link is being checked now.',
      },
    }[page]
    const recoveryFlow = isForgot || isReset
    const successTitle = isSignup ? 'Account created.' : isForgot ? 'Check your inbox.' : 'Password updated.'
    const busyLabel = isSignup ? 'Creating your account…' : isForgot ? 'Sending your link…' : isReset ? 'Updating password…' : 'Signing you in…'
    return (
      <main className={`login-revival-screen ${isSignup ? 'signup-revival-screen' : ''} ${recoveryFlow || isVerification ? 'customer-auth-recovery-screen' : ''}`}>
        <div className="login-atmosphere" aria-hidden="true"><span /><span /><span /><span /></div>
        <Link className="login-brand" to="/" aria-label="PharmCare home">
          <img src={`${import.meta.env.BASE_URL}pharmcare-mark.svg`} alt="" />
          <span><strong>pharm<span>care</span></strong><small>THE LOCAL APOTHECARY</small></span>
        </Link>

        <section className="login-welcome-panel">
          <span className="login-kicker"><MapPin size={15} /> {presentation.kicker}</span>
          <h1>{presentation.lead}</h1>
          <div className="login-rule" />
          <p>{presentation.copy}</p>
          <Link className="login-learn-link" to="/medicines">Explore PharmCare <ArrowRight size={17} /></Link>
          <div className="login-trust-note"><ShieldCheck size={17} /><span><strong>{presentation.trustTitle}</strong><small>{presentation.trustText}</small></span></div>
        </section>

        <section className={`login-card-wrap ${recoveryFlow || isVerification ? 'compact' : ''}`}>
          <Link to="/" className="login-back-link"><ArrowLeft size={15} /> Back home</Link>
          <div className="login-glass-card">
            <div className="login-card-heading"><span>{presentation.cardLabel}</span><h2>{presentation.cardTitle}</h2><p>{presentation.cardCopy}</p></div>
            {error && !isVerification && <p className="login-error" role="alert">{error}</p>}
            {notice && !complete && !isVerification && <p className="login-notice" role="status">{notice}</p>}
            {isSignup && registrationEmail && error && <div className="signup-recovery"><Link to="/login">Sign in instead</Link><button type="button" disabled={recoveryBusy} onClick={resendSignupVerification}>{recoveryBusy ? 'Sending…' : 'Resend verification'}</button></div>}
            {isVerification ? <div className={`auth-flow-status ${busy ? 'is-busy' : error ? 'has-error' : 'is-complete'}`} role="status">
              <span>{busy ? <LoaderCircle size={25} /> : error ? <KeyRound size={24} /> : <Check size={24} />}</span>
              <h3>{busy ? 'Checking your link…' : error ? 'We could not verify this link.' : 'Email verified.'}</h3>
              <p>{busy ? 'Keep this page open for a moment.' : error || notice}</p>
              {!busy && !error && <button type="button" className="login-submit" onClick={continueAfterVerification}>Continue to sign in <ArrowRight size={18} /></button>}
              {!busy && error && <div className="auth-flow-actions"><button type="button" className="login-submit" onClick={() => navigate('/login')}>Back to sign in <ArrowRight size={18} /></button><Link to="/signup">Create a new account</Link></div>}
            </div> : complete ? <div className="signup-success"><span><Check size={22} /></span><h3>{successTitle}</h3><p>{notice}</p><button type="button" className="login-submit" onClick={continueAfterVerification}>Continue to sign in <ArrowRight size={18} /></button></div> : <form className="login-revival-form" onSubmit={submit}>
              {isSignup && <div className="login-name-grid"><label><span>First name</span><div className="login-input-shell"><UserRound size={17} /><input name="firstName" required minLength="2" autoComplete="given-name" placeholder="First name" /></div></label><label><span>Last name</span><div className="login-input-shell"><UserRound size={17} /><input name="lastName" required minLength="2" autoComplete="family-name" placeholder="Last name" /></div></label></div>}
              {!isReset && <label><span>Email address</span><div className="login-input-shell"><Mail size={18} /><input name="email" required type="email" autoComplete="email" placeholder="you@example.com" /></div></label>}
              {isSignup && <label><span>Phone number</span><div className="login-input-shell"><Phone size={18} /><input name="phoneNumber" required type="tel" autoComplete="tel" placeholder="+234 801 234 5678" /></div></label>}
              {!isForgot && <label><span>{isReset ? 'New password' : 'Password'}</span><div className="login-input-shell"><LockKeyhole size={18} /><input name="password" required type={showPassword ? 'text' : 'password'} autoComplete={isSignup || isReset ? 'new-password' : 'current-password'} minLength="8" placeholder={isSignup || isReset ? 'At least 8 characters' : 'Enter your password'} /><button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></label>}
              {(isSignup || isReset) && <label><span>{isReset ? 'Confirm new password' : 'Confirm password'}</span><div className="login-input-shell"><LockKeyhole size={18} /><input name="confirmation" required type={showPassword ? 'text' : 'password'} autoComplete="new-password" minLength="8" placeholder="Enter it again" /></div></label>}
              {page === 'login' && <div className="login-form-meta"><Link to="/forgot-password">Forgot password?</Link></div>}
              <button disabled={busy} type="submit" className="login-submit">{busy ? <><span className="button-loader" /> {busyLabel}</> : <>{auth.submit} <ArrowRight size={18} /></>}</button>
            </form>}
            {!complete && !isVerification && <><div className="login-divider"><span />{isSignup ? 'ALREADY WITH US?' : page === 'login' ? 'NEW HERE?' : 'REMEMBERED IT?'}<span /></div><p className="login-signup">{isSignup ? <>Already have your PharmCare account? <Link to="/login">Sign in</Link></> : page === 'login' ? <>Create an account to save searches and get closer to care. <Link to="/signup">Sign up</Link></> : <>Return to your account. <Link to="/login">Sign in</Link></>}</p></>}
            {(page === 'login' || isSignup) && <div className="login-portal-links"><Link to="/pharmacy/login">Pharmacy portal</Link><Link to="/admin/login">Admin access</Link></div>}
          </div>
        </section>
      </main>
    )
  }

  const successDestination = page === 'pharmacy-register' ? '/pharmacy/login' : '/login'

  return (
    <main className={isPharmacyAuth ? 'auth-screen pharmacy-auth-screen' : 'auth-screen'}>
      <section className="auth-brand-panel">
        <Link className="brand-lockup light" to="/"><span className="brand-symbol"><img src={`${import.meta.env.BASE_URL}pharmcare-mark.svg`} alt="" /></span><span>pharm<span>care</span><small>CARE, CLOSER</small></span></Link>
        <div className="auth-panel-copy"><span className="welcome-kicker"><ShieldCheck size={15} /> TRUSTED CARE, NEARBY</span><h2>Better access to care across Nigeria.</h2><p>Find medicine and verified pharmacy information in one place.</p></div>
        <div className="auth-panel-caption">Closer to the care you need <span>PHARMCARE / 2026</span></div>
      </section>
      <section className="auth-form-panel">
        <Link to="/" className="back-home"><ArrowLeft size={15} /> Back to PharmCare</Link>
        <div className="auth-form-wrap">
          <div className="auth-step">{isPharmacyAuth ? 'PHARMACY PARTNER PORTAL' : page === 'admin-login' ? 'ADMINISTRATION' : 'YOUR ACCOUNT'}</div>
          <h1>{isVerification ? 'Verify your email' : auth.title}</h1>
          <p className="auth-subtitle">{isVerification ? (busy ? 'Verifying your link...' : notice || error || 'Preparing verification...') : auth.text}</p>

          {error && !isVerification && <p className="form-success" role="alert">{error}</p>}
          {notice && !complete && <p className="form-success" role="status">{notice}</p>}

          {(complete || (isVerification && !busy)) ? (
            <div className="auth-success"><span><Check size={20} /></span><strong>{error || notice}</strong><Link to={successDestination} className="button primary">Go to sign in <ArrowRight size={16} /></Link></div>
          ) : !isVerification && (
            <form className="auth-form" onSubmit={submit}>
              {isRegister && <div className="form-grid"><label>First name<input name="firstName" required autoComplete="given-name" /></label><label>Last name<input name="lastName" required autoComplete="family-name" /></label></div>}
              {!isReset && <label>Email address<input name="email" required type="email" autoComplete="email" placeholder="you@example.com" /></label>}
              {isRegister && <label>Phone number<input name="phoneNumber" required type="tel" autoComplete="tel" placeholder="+234 801 234 5678" /></label>}
              {page !== 'forgot' && <label>{isReset ? 'New password' : 'Password'}<input name="password" required type="password" autoComplete={isRegister || isReset ? 'new-password' : 'current-password'} minLength="8" placeholder="At least 8 characters" /></label>}
              {isReset && <label>Confirm new password<input name="confirmation" required type="password" autoComplete="new-password" minLength="8" placeholder="Enter the password again" /></label>}
              {page === 'login' && <div className="form-aux"><span /><Link to="/forgot-password">Account help</Link></div>}
              <button disabled={busy} type="submit" className="button primary auth-submit">{busy ? 'Please wait...' : auth.submit}<ArrowRight size={16} /></button>
            </form>
          )}

          {isPharmacyAuth && <div className="auth-switch">{page === 'pharmacy-login' ? <>New pharmacy partner? <Link to="/pharmacy/register">Create an account</Link></> : <>Already registered? <Link to="/pharmacy/login">Sign in</Link></>}</div>}
          {!isPharmacyAuth && page !== 'admin-login' && !isVerification && <div className="auth-switch">{page === 'login' ? <>New to PharmCare? <Link to="/signup">Create an account</Link></> : <>Already have an account? <Link to="/login">Sign in</Link></>}</div>}
          {!isPharmacyAuth && !isVerification && <div className="auth-portals"><span>Looking for a different space?</span><Link to="/pharmacy/login">Pharmacy portal</Link><Link to="/admin/login">Admin sign in</Link></div>}
        </div>
        <footer className="auth-footer">© 2026 PharmCare <span>Secure account access</span></footer>
      </section>
    </main>
  )
}
