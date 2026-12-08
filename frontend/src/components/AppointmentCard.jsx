const STATUS_COLORS = {
  booked: '#2563eb',
  'checked-in': '#0d9488',
  'in-consultation': '#ea580c',
  completed: '#16a34a',
  cancelled: '#6b7280',
};

function formatDateDDMMYYYY(dateInput) {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return String(dateInput);
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const badgeColor = STATUS_COLORS[status] || '#6b7280';

  return (
    <div className="appointment-card">
      <div className="appointment-card-header">
        <strong>#{appointmentNo}</strong>
        <span className="pill" style={{ backgroundColor: badgeColor }}>
          {status}
        </span>
      </div>

      <div>
        <strong>Doctor:</strong> {doctorName}
      </div>
      <div>
        <strong>Date:</strong> {formatDateDDMMYYYY(date)}
      </div>
      <div>
        <strong>Time Slot:</strong> {timeSlot}
      </div>
      <div>
        <strong>Visit Type:</strong> {visitType}{' '}
        {visitType === 'video' && <span className="video-tag">VIDEO</span>}
      </div>
      <div>
        <strong>Fee:</strong> ₹{fee}
      </div>

      {status === 'booked' && (
        <button
          type="button"
          className="btn btn-danger"
          onClick={() => onCancel(appointmentNo)}
          style={{ marginTop: '0.5rem' }}
        >
          Cancel
        </button>
      )}
    </div>
  );
}
