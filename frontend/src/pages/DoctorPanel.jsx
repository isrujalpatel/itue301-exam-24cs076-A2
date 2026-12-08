import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function DoctorPanel() {
  const { role } = useAuth();

  if (role !== 'doctor') {
    return <Navigate to="/my-appointments" replace />;
  }

  return (
    <div className="container">
      <div className="card">
        <h2>Doctor Consultation Panel</h2>
        <p style={{ color: 'var(--muted)' }}>
          Manage patient visit statuses (booked → checked-in → in-consultation → completed)
          and toggle doctor availability from this panel.
        </p>
      </div>
    </div>
  );
}
