import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  function handleLogout() {
    logout();
    navigate('/');
  }

  const brandTarget = !token
    ? '/'
    : role === 'admin'
      ? '/admin?tab=doctors'
      : role === 'doctor'
        ? '/doctor'
        : '/my-appointments';

  const adminTab = new URLSearchParams(location.search).get('tab') || 'doctors';

  return (
    <nav className="navbar">
      <Link to={brandTarget} className="navbar-brand">
        MediSlot
      </Link>

      <div className="navbar-links">
        {token && (
          <>
            {role === 'patient' && (
              <>
                <Link to="/book">Book Appointment</Link>
                <Link to="/my-appointments">My Appointments</Link>
              </>
            )}
            {role === 'admin' && (
              <>
                <Link
                  to="/admin?tab=doctors"
                  style={adminTab === 'doctors' ? { color: 'var(--primary)', background: 'var(--primary-soft)' } : undefined}
                >
                  Manage Doctors
                </Link>
                <Link
                  to="/admin?tab=users"
                  style={adminTab === 'users' ? { color: 'var(--primary)', background: 'var(--primary-soft)' } : undefined}
                >
                  Registered Users
                </Link>
                <Link
                  to="/admin?tab=appointments"
                  style={adminTab === 'appointments' ? { color: 'var(--primary)', background: 'var(--primary-soft)' } : undefined}
                >
                  Appointments
                </Link>
              </>
            )}
            <span style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
              {user?.name} ({role})
            </span>
            <button type="button" className="btn btn-secondary" onClick={handleLogout}>
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
}
