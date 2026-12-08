import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  const brandTarget = !token
    ? '/'
    : role === 'admin'
      ? '/admin'
      : role === 'doctor'
        ? '/doctor'
        : '/my-appointments';

  return (
    <nav className="navbar">
      <Link to={brandTarget} className="navbar-brand">
        MediSlot
      </Link>

      <div className="navbar-links">
        {!token ? (
          <Link to="/">Login</Link>
        ) : (
          <>
            {role === 'patient' && (
              <>
                <Link to="/book">Book Appointment</Link>
                <Link to="/my-appointments">My Appointments</Link>
              </>
            )}
            {role === 'doctor' && <Link to="/doctor">Doctor Panel</Link>}
            {role === 'admin' && <Link to="/admin">Admin Panel</Link>}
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
