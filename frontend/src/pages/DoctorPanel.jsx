import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

function formatDate(dateInput) {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return String(dateInput);
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export default function DoctorPanel() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();

  const [myDoctor, setMyDoctor] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  if (role !== 'doctor') {
    return <Navigate to="/my-appointments" replace />;
  }

  useEffect(() => {
    let ignore = false;
    async function loadDoctorData() {
      setLoading(true);
      setError('');
      try {
        const [docRes, apptRes] = await Promise.all([
          apiClient.get('/doctors'),
          apiClient.get('/appointments', {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);
        if (!ignore) {
          const allDocs = docRes.data.doctors || [];
          const matchedDoc =
            allDocs.find((d) => d._id === user?.doctorProfileId) ||
            allDocs.find((d) => d.name === user?.name) ||
            null;
          setMyDoctor(matchedDoc);
          setAppointments(apptRes.data.appointments || []);
        }
      } catch (err) {
        if (err.response?.status === 401) {
          logout();
          navigate('/');
          return;
        }
        if (!ignore) {
          setError(err.response?.data?.message || 'Failed to load doctor dashboard.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }
    loadDoctorData();
    return () => {
      ignore = true;
    };
  }, [token, user, logout, navigate]);

  async function handleToggleAvailability() {
    if (!myDoctor) return;
    setError('');
    try {
      const res = await apiClient.patch(
        `/doctors/${myDoctor._id}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMyDoctor(res.data.doctor);
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.response?.data?.message || 'Failed to update availability.');
    }
  }

  async function handleAdvanceStatus(appointmentId) {
    setError('');
    try {
      const res = await apiClient.patch(
        `/appointments/${appointmentId}/status`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const updated = res.data.appointment;
      setAppointments((prev) =>
        prev.map((a) => (a._id === updated._id ? { ...a, status: updated.status } : a))
      );
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(err.response?.data?.message || 'Failed to advance appointment status.');
    }
  }

  return (
    <div className="container">
      <h2>Doctor Consultation Panel</h2>
      {error && <div className="alert alert-error">{error}</div>}
      {loading ? (
        <p>Loading doctor tools…</p>
      ) : (
        <>
          {myDoctor && (
            <div className="card" style={{ marginBottom: '1.5rem' }}>
              <h3 style={{ marginTop: 0 }}>My Availability</h3>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                }}
              >
                <div>
                  <strong>{myDoctor.name}</strong> ({myDoctor.specialization}) — ₹
                  {myDoctor.consultationFee}
                </div>
                <button
                  type="button"
                  className={`btn ${myDoctor.isAvailable ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={handleToggleAvailability}
                >
                  {myDoctor.isAvailable
                    ? 'Available (Click to Set Unavailable)'
                    : 'Unavailable (Click to Set Available)'}
                </button>
              </div>
            </div>
          )}

          <div className="card">
            <h3 style={{ marginTop: 0 }}>My Assigned Appointments</h3>
            {appointments.length === 0 ? (
              <p style={{ color: 'var(--muted)' }}>No appointments assigned to you yet.</p>
            ) : (
              <div style={{ display: 'grid', gap: '0.75rem' }}>
                {appointments.map((appt) => {
                  const next = NEXT_STATUS[appt.status];
                  return (
                    <div
                      key={appt._id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '0.75rem',
                        padding: '0.75rem 0',
                        borderBottom: '1px solid var(--border)',
                      }}
                    >
                      <div>
                        <strong>#{appt.appointmentNo}</strong> — {appt.patientId?.name || 'Patient'} (
                        {appt.patientId?.phone || 'N/A'}) on {formatDate(appt.date)} at{' '}
                        {appt.timeSlot} ({appt.visitType}) • <strong>Status:</strong> {appt.status}
                      </div>
                      {next && (
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => handleAdvanceStatus(appt._id)}
                        >
                          Move to {next}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
