import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Field } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const validators = {
  name: (v) => (v.trim().length < 2 ? 'Name must be at least 2 characters' : ''),
  email: (v) => (/^\S+@\S+\.\S+$/.test(v.trim()) ? '' : 'Enter a valid email address'),
  password: (v, mode) => (mode === 'register' && v.length < 8 ? 'Password must be at least 8 characters' : !v ? 'Password is required' : ''),
};

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to={location.state?.from || '/'} replace />;

  const fields = isRegister ? ['name', 'email', 'password'] : ['email', 'password'];
  const onChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: '' });
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const found = Object.fromEntries(fields.map((f) => [f, validators[f](form[f], mode)]).filter(([, m]) => m));
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length) return;
    setSubmitting(true);
    try {
      const body = isRegister ? form : { email: form.email, password: form.password };
      await (isRegister ? register(body) : login(body));
      navigate(location.state?.from || '/', { replace: true });
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-panel">
        <div className="auth-brand">
          <img src="/favicon.svg" alt="" width="40" height="40" />
          <h1>TestDeck</h1>
          <p>Test cases, runs and defects — linked, in one place.</p>
        </div>
        <form className="card auth-card" onSubmit={onSubmit} noValidate>
          <h2>{isRegister ? 'Create your account' : 'Sign in'}</h2>
          {formError && <div className="alert" role="alert">{formError}</div>}
          {isRegister && (
            <Field label="Full name" name="name" value={form.name} onChange={onChange} error={errors.name} autoComplete="name" />
          )}
          <Field label="Email" name="email" type="email" value={form.email} onChange={onChange} error={errors.email} autoComplete="email" />
          <Field
            label="Password"
            name="password"
            type="password"
            value={form.password}
            onChange={onChange}
            error={errors.password}
            hint={isRegister ? 'At least 8 characters' : undefined}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
          />
          <button className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}
          </button>
          <p className="muted center">
            {isRegister ? 'Already have an account? ' : 'New to TestDeck? '}
            <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create an account'}</Link>
          </p>
          {!isRegister && (
            <p className="muted center">
              Demo: <code>demo@testdeck.dev</code> / <code>Password123!</code>
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
