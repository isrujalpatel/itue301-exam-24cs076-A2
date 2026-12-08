import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      if (isRegister) {
        await apiClient.post('/auth/register', { name, email, password, phone });
        setSuccess('Registration successful! Please sign in.');
        setIsRegister(false);
        setPassword('');
      } else {
        const res = await apiClient.post('/auth/login', { email, password });
        const { user, token } = res.data;
        login(user, token);
        const dest =
          user.role === 'admin'
            ? '/admin'
            : user.role === 'doctor'
              ? '/doctor'
              : '/my-appointments';
        navigate(dest);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container">
      <div className="auth-layout">
        <div className="hero-panel">
          <span className="hero-badge">MediSlot Multi-Speciality Clinic</span>
          <h1 className="hero-title">Skip the phone queue. Book your clinic slot in seconds.</h1>
          <p className="hero-desc">
            A unified appointment portal for patients, doctors, and clinic staff — with real-time
            slot availability, transparent consultation fees, and live visit tracking.
          </p>

          <div className="hero-highlights">
            <div className="hero-highlight-item">
              <strong>Zero Double-Bookings</strong>
              <span>Every doctor, date, and 30-minute slot is verified before confirmation.</span>
            </div>
            <div className="hero-highlight-item">
              <strong>20% Off Video Consultations</strong>
              <span>See your exact payable fee live before confirming an in-person or video visit.</span>
            </div>
            <div className="hero-highlight-item">
              <strong>Live Visit Progression</strong>
              <span>Track appointments from booked to checked-in, consultation, and completed.</span>
            </div>
          </div>
        </div>

        <div className="card auth-card">
          <h2 style={{ marginBottom: '0.35rem' }}>
            {isRegister ? 'Create Patient Account' : 'Welcome Back'}
          </h2>
          <p className="page-subtitle" style={{ marginBottom: '1.25rem' }}>
            {isRegister
              ? 'Register to book and manage your clinic appointments.'
              : 'Sign in with your MediSlot account to continue.'}
          </p>

          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          <form onSubmit={handleSubmit}>
            {isRegister && (
              <>
                <div className="form-group">
                  <label htmlFor="name">Full Name</label>
                  <input
                    id="name"
                    type="text"
                    placeholder="e.g. Aarav Patel"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="phone">Phone (10 digits)</label>
                  <input
                    id="phone"
                    type="tel"
                    pattern="\d{10}"
                    placeholder="9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>
              </>
            )}

            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>
              {loading ? 'Please wait...' : isRegister ? 'Register' : 'Sign In'}
            </button>
          </form>

          <p style={{ marginTop: '1.15rem', marginBottom: 0, textAlign: 'center', fontSize: '0.9rem', color: 'var(--muted)' }}>
            {isRegister ? 'Already have an account?' : 'New to MediSlot?'}{' '}
            <button
              type="button"
              onClick={() => {
                setIsRegister(!isRegister);
                setError('');
                setSuccess('');
              }}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--primary)',
                fontWeight: 600,
                cursor: 'pointer',
                padding: 0,
              }}
            >
              {isRegister ? 'Sign In' : 'Create an account'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
