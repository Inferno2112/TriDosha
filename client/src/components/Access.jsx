import { useEffect, useRef, useState, useCallback, useContext } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import Brand from './Brand';
import { apiCall, registerUser, loginUser } from '../utils/api';
import { setAuthSession } from '../utils/storage';
import { AuthContext } from '../utils/auth';
export default function Access({ signup = false }) {
  const [show, setShow] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [provider, setProvider] = useState('');
  const google = useRef(null);
  const { user, ready } = useContext(AuthContext);
  const navigate = useNavigate(),
    { state } = useLocation();
  const next = ['/meals', '/assessment', '/reports', '/chat', '/history', '/prakriti'].includes(
    state?.next,
  )
    ? state.next
    : '/dashboard';
  const submit = useCallback(
    async (task) => {
      setBusy(true);
      setError('');
      try {
        const { data } = await task();
        if (!data?.token || !data.user) throw new Error('Please try signing in again.');
        setAuthSession(data.token, data.user);
        navigate(next, { replace: true });
      } catch (e) {
        setError(e.message || 'Could not sign in. Please retry.');
      } finally {
        setBusy(false);
      }
    },
    [navigate, next],
  );
  useEffect(() => {
    if (!ready || user) return;
    const ctrl = new AbortController();
    let script;
    apiCall('/auth/providers', { signal: ctrl.signal })
      .then(({ data }) => {
        if (!data.googleClientId || ctrl.signal.aborted) return;
        const init = () => {
          if (!google.current || ctrl.signal.aborted) return;
          const sdk = window.google.accounts.id;
          sdk.initialize({
            client_id: data.googleClientId,
            callback: ({ credential }) => {
              if (!ctrl.signal.aborted)
                submit(() =>
                  apiCall(
                    '/auth/google',
                    { method: 'POST', body: JSON.stringify({ credential }) },
                    false,
                  ),
                );
            },
          });
          sdk.renderButton(google.current, {
            theme: 'outline',
            size: 'large',
            text: 'continue_with',
            shape: 'pill',
            width: Math.min(380, google.current.offsetWidth),
          });
          setProvider('ready');
        };
        if (window.google?.accounts?.id) return init();
        script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.onload = init;
        script.onerror = () => setProvider('blocked');
        document.head.appendChild(script);
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setProvider('blocked');
      });
    return () => {
      ctrl.abort();
      script?.remove();
    };
  }, [submit, user, ready]);
  if (!ready) return <p role="status">Restoring session…</p>;
  if (user) return <Navigate to={next} replace />;
  function enter(e) {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    fields.email = fields.email.trim();
    if (signup && fields.name.trim().length < 2)
      return setError('Enter at least two characters for your name.');
    if (signup && fields.password !== fields.confirm)
      return setError('Your passwords do not match.');
    submit(() =>
      signup ? registerUser({ ...fields, name: fields.name.trim() }) : loginUser(fields),
    );
  }
  return (
    <main className="grid min-h-screen bg-[#faf9f2] p-4 text-[#173e31] lg:grid-cols-2 lg:p-6">
      <section className="relative hidden overflow-hidden rounded-[32px] bg-[#153c30] lg:block">
        <img src="/valley.svg" alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0c3429] via-[#0c3429]/85 to-transparent px-12 pt-32 pb-12 text-white">
          <h2 className="font-serif text-5xl tracking-tight">
            {signup ? 'A journal of your own.' : 'Pick up where you left off.'}
          </h2>
          <p className="mt-3 max-w-md text-emerald-50">
            Your check-ins, meal plans and health reports in one place.
          </p>
        </div>
      </section>
      <section className="flex items-center justify-center px-2 py-5 sm:px-8">
        <div className="w-full max-w-[400px]">
          <Brand />
          <h1 className="td-title mt-8">{signup ? 'Create an account' : 'Welcome back'}</h1>
          <p className="mt-3 mb-6 text-sm text-slate-600">
            {signup ? 'Already have an account?' : 'New to TriDosha?'}{' '}
            <Link
              state={{ next }}
              className="font-semibold text-emerald-800 underline underline-offset-4"
              to={signup ? '/login' : '/signup'}
            >
              {signup ? 'Log in' : 'Sign up'}
            </Link>
          </p>
          <div ref={google} />
          {provider === 'ready' && (
            <p className="my-4 text-center text-sm text-slate-500">or continue with email</p>
          )}
          {provider === 'blocked' && (
            <p role="status">Google sign-in is unavailable. Use email below.</p>
          )}
          <form className="space-y-4" onSubmit={enter}>
            {signup && (
              <label className="block text-sm font-semibold">
                Full name
                <input
                  className="td-field mt-2"
                  name="name"
                  autoComplete="name"
                  placeholder="Full Name"
                  minLength="2"
                  maxLength="80"
                  required
                />
              </label>
            )}
            <label className="block text-sm font-semibold">
              Email address
              <input
                className="td-field mt-2"
                type="email"
                name="email"
                autoComplete="username"
                placeholder="Email"
                maxLength="160"
                required
              />
            </label>
            <div>
              <label className="text-sm font-semibold" htmlFor="password">
                Password
              </label>
              <div className="relative mt-2">
                <input
                  className="td-field pr-14"
                  id="password"
                  name="password"
                  type={show ? 'text' : 'password'}
                  autoComplete={signup ? 'new-password' : 'current-password'}
                  placeholder={signup ? 'At least 8 characters' : 'Your password'}
                  minLength={signup ? 8 : 1}
                  maxLength="128"
                  required
                />
                <button
                  type="button"
                  className="absolute top-1/2 right-4 -translate-y-1/2"
                  aria-label={show ? 'Hide password' : 'Show password'}
                  onClick={() => setShow(!show)}
                >
                  {show ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>
            {signup && (
              <label className="block text-sm font-semibold">
                Confirm password
                <input
                  className="td-field mt-2"
                  name="confirm"
                  type={show ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Repeat your password"
                  required
                />
              </label>
            )}
            {error && (
              <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
                {error}
              </p>
            )}
            <button className="td-btn w-full py-4!" disabled={busy} type="submit">
              {busy ? 'Please wait…' : signup ? 'Create account' : 'Log in'}{' '}
              <ArrowRight size={18} />
            </button>
          </form>
          <p className="mt-5 text-center text-xs leading-5 text-slate-600">
            Your reports stay separate from AI chat. You control chat memory in Settings.
          </p>
        </div>
      </section>
    </main>
  );
}
