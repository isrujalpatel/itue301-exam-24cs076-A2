import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';

function formatDate(dateInput) {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return String(dateInput);
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export default function AdminPanel() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [users, setUsers] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Add doctor form state
  const [name, setName] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [consultationFee, setConsultationFee] = useState('500');

  if (role !== 'admin') {
    return <Navigate to={role === 'doctor' ? '/doctor' : '/my-appointments'} replace />;
  }

  useEffect(() => {
    let ignore = false;
    async function loadAdminData() {
      setLoading(true);
      setError('');
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const [docRes, userRes, apptRes] = await Promise.all([
          apiClient.get('/doctors'),
          apiClient.get('/admin/users', { headers }),
          apiClient.get('/appointments', { headers }),
        ]);
        if (!ignore) {
          setDoctors(docRes.data.doctors || []);
          setUsers(userRes.data.users || []);
          setAppointments(apptRes.data.appointments || []);
        }
      } catch (err) {
        if (err.response?.status === 401) {
          logout();
          navigate('/');
          return;
        }
        if (!ignore) {
          setError(err.response?.data?.message || 'Failed to load admin dashboard.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }
    loadAdminData();
    return () => {
      ignore = true;
    };
  }, [token, logout, navigate]);

  async function handleAddDoctor(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const res = await apiClient.post(
        '/doctors',
        { name, specialization, consultationFee: Number(consultationFee), isAvailable: true },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setDoctors((prev) => [...prev, res.data.doctor]);
      setName('');
      setSpecialization('');
      setConsultationFee('500');
      setSuccess(`Added ${res.data.doctor.name}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add doctor.');
    }
  }

  async function handleToggleAvailability(doctorId) {
    setError('');
    try {
      const res = await apiClient.patch(
        `/doctors/${doctorId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const updated = res.data.doctor;
      setDoctors((prev) => prev.map((d) => (d._id === updated._id ? updated : d)));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to toggle availability.');
    }
  }

  return (
    <div className="container">
      <h2>Admin Clinic Dashboard</h2>
      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {loading ? (
        <p>Loading clinic data…</p>
      ) : (
        <>
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ marginTop: 0 }}>Add New Doctor</h3>
            <form
              onSubmit={handleAddDoctor}
              style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'flex-end' }}
            >
              <div className="form-group" style={{ flex: '1 1 180px', marginBottom: 0 }}>
                <label htmlFor="docName">Name</label>
                <input
                  id="docName"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="form-group" style={{ flex: '1 1 180px', marginBottom: 0 }}>
                <label htmlFor="docSpec">Specialization</label>
                <input
                  id="docSpec"
                  type="text"
                  value={specialization}
                  onChange={(e) => setSpecialization(e.target.value)}
                  required
                />
              </div>
              <div className="form-group" style={{ flex: '0 1 140px', marginBottom: 0 }}>
                <label htmlFor="docFee">Fee (₹100–5000)</label>
                <input
                  id="docFee"
                  type="number"
                  min={100}
                  max={5000}
                  value={consultationFee}
                  onChange={(e) => setConsultationFee(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary">
                Add Doctor
              </button>
            </form>
          </div>

          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ marginTop: 0 }}>Manage Doctors ({doctors.length})</h3>
            <div style={{ display: 'grid', gap: '0.65rem' }}>
              {doctors.map((doc) => (
                <div
                  key={doc._id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.5rem 0',
                    borderBottom: '1px solid var(--border)',
                  }}
                >
                  <div>
                    <strong>{doc.name}</strong> — {doc.specialization} (₹{doc.consultationFee})
                  </div>
                  <button
                    type="button"
                    className={`btn ${doc.isAvailable ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => handleToggleAvailability(doc._id)}
                  >
                    {doc.isAvailable ? 'Available' : 'Unavailable'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ marginTop: 0 }}>Registered Users ({users.length})</h3>
            <div style={{ display: 'grid', gap: '0.5rem' }}>
              {users.map((u) => (
                <div
                  key={u._id}
                  style={{
                    padding: '0.45rem 0',
                    borderBottom: '1px solid var(--border)',
                  }}
                >
                  <strong>{u.name}</strong> ({u.email}) — Role: <strong>{u.role}</strong> • Phone:{' '}
                  {u.phone}
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 style={{ marginTop: 0 }}>All Clinic Appointments ({appointments.length})</h3>
            {appointments.length === 0 ? (
              <p style={{ color: 'var(--muted)' }}>No appointments booked yet.</p>
            ) : (
              <div style={{ display: 'grid', gap: '0.5rem' }}>
                {appointments.map((appt) => (
                  <div
                    key={appt._id}
                    style={{
                      padding: '0.5rem 0',
                      borderBottom: '1px solid var(--border)',
                    }}
                  >
                    <strong>#{appt.appointmentNo}</strong> — {appt.patientId?.name || 'Patient'} →{' '}
                    {appt.doctorId?.name || 'Doctor'} on {formatDate(appt.date)} at {appt.timeSlot} (
                    {appt.visitType}, ₹{appt.fee}) • <strong>{appt.status}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
