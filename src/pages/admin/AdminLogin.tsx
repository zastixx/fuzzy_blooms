import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, KeyRound, LockKeyhole, TriangleAlert } from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { isLocalMode } from '../../lib/api';
import { Button, Field, Input } from '../../components/ui';
import { Logo } from '../../components/layout/Header';
import { usePageMeta } from '../../lib/seo';

export default function AdminLogin() {
  const { user, loading, signIn, demoCredentials } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  usePageMeta({
    title: 'Studio admin sign in',
    description: 'Private Fuzzy Blooms admin sign in.',
    path: '/admin/login',
    noindex: true,
  });

  const from = (location.state as { from?: string } | null)?.from || '/admin';

  if (!loading && user) return <Navigate to={from} replace />;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Enter both your email and password.');
      return;
    }
    setSubmitting(true);
    try {
      await signIn(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = () => {
    if (!demoCredentials) return;
    setEmail(demoCredentials.email);
    setPassword(demoCredentials.password);
  };

  return (
    <div className="admin-login">
      <div className="admin-login-panel">
        <Link to="/" className="admin-login-back">
          <ArrowLeft size={15} /> Back to the shop
        </Link>

        <div className="admin-login-brand">
          <Logo />
          <span className="admin-login-kicker">Private studio area</span>
        </div>

        <h1>Welcome back.</h1>
        <p className="admin-login-lede">
          Sign in to manage products, orders, media and the pages customers see.
        </p>

        {isLocalMode && (
          <div className="admin-demo-note">
            <TriangleAlert size={18} />
            <div>
              <strong>Local demo mode</strong>
              <p>
                Supabase is not configured, so this admin panel works against data stored in this
                browser only. It is for review and setup — never for real customer orders.
              </p>
              {demoCredentials && (
                <button type="button" className="text-button" onClick={fillDemo}>
                  Use demo credentials ({demoCredentials.email} / {demoCredentials.password})
                </button>
              )}
            </div>
          </div>
        )}

        <form className="admin-login-form" onSubmit={submit} noValidate>
          <Field label="Email" htmlFor="admin-email" required>
            <Input
              id="admin-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@studio.com"
              autoFocus
            />
          </Field>
          <Field label="Password" htmlFor="admin-password" required>
            <div className="password-wrap">
              <Input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Your password"
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </Field>

          {error && (
            <p className="form-error" role="alert">
              <TriangleAlert size={15} /> {error}
            </p>
          )}

          <Button type="submit" size="lg" loading={submitting} className="btn-block">
            <LockKeyhole size={17} /> Sign in
          </Button>
        </form>

        <div className="admin-login-foot">
          <KeyRound size={15} />
          <p>
            Admin accounts are created in Supabase Auth and granted access through the{' '}
            <code>profiles</code> table. There is no public sign-up.
          </p>
        </div>
      </div>

      <div className="admin-login-art" aria-hidden="true">
        <div className="admin-login-art-inner">
          <span className="admin-login-flower">✿</span>
          <p>flowers that never wilt</p>
          <span className="admin-login-sign">fuzzy blooms · studio</span>
        </div>
      </div>
    </div>
  );
}
