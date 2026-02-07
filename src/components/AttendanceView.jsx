import React, { useState, useEffect } from 'react';
import { getAttendanceForSession, exportAttendanceCSV, subscribeToSession, ref, onValue, db } from '../firebase';

const AttendanceView = ({ sessionId, onBack }) => {
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Subscribe to real-time attendance updates
    const attendanceRef = ref(db, `attendance/${sessionId}`);
    const unsubscribe = onValue(attendanceRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = Object.values(snapshot.val());
        setAttendance(data);
      } else {
        setAttendance([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [sessionId]);

  const handleExport = () => {
    const csv = exportAttendanceCSV(attendance);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance_${sessionId}_${Date.now()}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (loading) {
    return <div className="card">Loading attendance...</div>;
  }

  return (
    <div className="card fade-in" style={{ width: '100%', maxWidth: '900px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div className="card-header" style={{ margin: 0 }}>Attendance Report</div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-primary" onClick={handleExport} disabled={attendance.length === 0}>
            Export CSV
          </button>
          <button className="btn btn-outline" onClick={onBack}>
            ← Back
          </button>
        </div>
      </div>

      {attendance.length === 0 ? (
        <p style={{ color: 'var(--text-secondary)' }}>No attendance records yet</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'var(--bg-light)', borderBottom: '2px solid var(--border-color)' }}>
                <th style={{ padding: '1rem', textAlign: 'left' }}>SAP ID</th>
                <th style={{ padding: '1rem', textAlign: 'left' }}>Name</th>
                <th style={{ padding: '1rem', textAlign: 'left' }}>Join Time</th>
                <th style={{ padding: '1rem', textAlign: 'left' }}>Leave Time</th>
                <th style={{ padding: '1rem', textAlign: 'center' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {attendance.map((record, idx) => (
                <tr key={record.studentId} style={{ borderBottom: '1px solid var(--border-color)' }}>
                  <td style={{ padding: '1rem' }}>{record.sapId}</td>
                  <td style={{ padding: '1rem' }}>{record.name}</td>
                  <td style={{ padding: '1rem', fontSize: '0.9rem' }}>
                    {new Date(record.joinTime).toLocaleString()}
                  </td>
                  <td style={{ padding: '1rem', fontSize: '0.9rem' }}>
                    {record.leaveTime ? new Date(record.leaveTime).toLocaleString() : 'In session'}
                  </td>
                  <td style={{ padding: '1rem', textAlign: 'center' }}>
                    <span style={{
                      padding: '0.25rem 0.75rem',
                      borderRadius: '12px',
                      fontSize: '0.85rem',
                      fontWeight: '600',
                      background: record.status === 'Present' ? 'var(--success-bg)' : 'var(--warning-bg)',
                      color: record.status === 'Present' ? 'var(--success)' : 'var(--warning)'
                    }}>
                      {record.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'var(--bg-light)', borderRadius: '8px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', textAlign: 'center' }}>
          <div>
            <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--maroon)' }}>
              {attendance.length}
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Total Students</div>
          </div>
          <div>
            <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--success)' }}>
              {attendance.filter(r => r.status === 'Present').length}
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>On Time</div>
          </div>
          <div>
            <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--warning)' }}>
              {attendance.filter(r => r.status === 'Late').length}
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Late</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AttendanceView;
