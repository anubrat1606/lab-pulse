import React, { useState, useEffect } from 'react';
import { exportAttendanceCSV, ref, onValue, db, markStudentAbsent } from '../firebase';

const AttendanceView = ({ sessionId, onBack }) => {
  const [assignedStudents, setAssignedStudents] = useState([]);
  const [sessionData, setSessionData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Subscribe to session data to get assigned students
    const sessionRef = ref(db, `sessions/${sessionId}`);
    const unsubscribe = onValue(sessionRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        setSessionData(data);
        
        // Handle both new sessions (with assignedStudents) and old sessions (without)
        if (data.assignedStudents && Object.keys(data.assignedStudents).length > 0) {
          // New session format - use assignedStudents
          const studentsArray = Object.values(data.assignedStudents);
          setAssignedStudents(studentsArray);
        } else {
          // Old session format - build list from seats
          const seats = data.seats || {};
          const studentsFromSeats = {};
          
          Object.values(seats).forEach(seat => {
            if (seat.studentId) {
              studentsFromSeats[seat.studentId] = {
                sapId: seat.studentId,
                name: seat.studentName,
                attendanceStatus: seat.status === 'occupied' || seat.status === 'submitted' ? 'Present' : 'Absent',
                joinTime: seat.occupiedAt || null,
                leaveTime: null,
                marks: seat.marks || 0,
                submissions: Object.keys(seat.submissions || {}).length
              };
            }
          });
          
          setAssignedStudents(Object.values(studentsFromSeats));
        }
      } else {
        setAssignedStudents([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [sessionId]);

  const handleMarkAbsent = async (studentId) => {
    if (window.confirm('Mark this student as absent? This will remove their attendance record.')) {
      try {
        await markStudentAbsent(sessionId, studentId);
      } catch (err) {
        alert('Failed to mark absent: ' + err.message);
      }
    }
  };

  const handleExport = () => {
    // Create CSV with all assigned students and proper headers
    const csvRows = [];
    
    // Add header information
    csvRows.push(['Attendance Report']);
    csvRows.push(['Session', sessionData?.title || 'Lab Session']);
    csvRows.push(['Subject', sessionData?.subject || 'N/A']);
    csvRows.push(['Faculty', sessionData?.facultyName || 'N/A']);
    csvRows.push(['Lab', sessionData?.labId?.toUpperCase() || 'N/A']);
    csvRows.push(['Year', sessionData?.year || 'N/A']);
    csvRows.push(['Semester', sessionData?.semester || 'N/A']);
    csvRows.push(['Division', sessionData?.division || 'N/A']);
    csvRows.push(['Section', sessionData?.section || 'N/A']);
    csvRows.push(['Date', sessionData?.createdAt ? new Date(sessionData.createdAt).toLocaleDateString() : 'N/A']);
    csvRows.push(['Time', sessionData?.startTime && sessionData?.endTime ? `${sessionData.startTime} - ${sessionData.endTime}` : 'N/A']);
    csvRows.push([]); // Empty row
    
    // Add table headers
    csvRows.push(['SAP ID', 'Name', 'Join Time', 'Leave Time', 'Status']);
    
    // Add student data
    assignedStudents.forEach(student => {
      csvRows.push([
        student.sapId,
        student.name,
        student.joinTime ? new Date(student.joinTime).toLocaleString() : 'N/A',
        student.leaveTime ? new Date(student.leaveTime).toLocaleString() : (student.joinTime ? 'In session' : 'N/A'),
        student.attendanceStatus
      ]);
    });
    
    // Add summary
    csvRows.push([]); // Empty row
    csvRows.push(['Summary']);
    csvRows.push(['Total Assigned', assignedStudents.length]);
    csvRows.push(['Present (On Time)', presentCount]);
    csvRows.push(['Late', lateCount]);
    csvRows.push(['Absent', absentCount]);
    
    const csvContent = csvRows
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance_${sessionData?.title?.replace(/\s+/g, '_')}_${Date.now()}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (loading) {
    return <div className="card">Loading attendance...</div>;
  }

  const presentCount = assignedStudents.filter(s => s.attendanceStatus === 'Present').length;
  const lateCount = assignedStudents.filter(s => s.attendanceStatus === 'Late').length;
  const absentCount = assignedStudents.filter(s => s.attendanceStatus === 'Absent').length;

  return (
    <div className="card fade-in" style={{ width: '100%', maxWidth: '1000px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <div className="card-header" style={{ margin: 0 }}>Attendance Report</div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: '0.25rem 0 0' }}>
            {sessionData?.title || 'Lab Session'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-primary" onClick={handleExport} disabled={assignedStudents.length === 0}>
            Export CSV
          </button>
          <button className="btn btn-outline" onClick={onBack}>
            ← Back
          </button>
        </div>
      </div>

      {assignedStudents.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem' }}>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', marginBottom: '0.5rem' }}>
            No students have joined this session yet
          </p>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Students will appear here when they occupy a seat
          </p>
        </div>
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
                <th style={{ padding: '1rem', textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {assignedStudents.map((student) => (
                <tr key={student.sapId} style={{ borderBottom: '1px solid var(--border-color)' }}>
                  <td style={{ padding: '1rem' }}>{student.sapId}</td>
                  <td style={{ padding: '1rem' }}>{student.name}</td>
                  <td style={{ padding: '1rem', fontSize: '0.9rem' }}>
                    {student.joinTime ? new Date(student.joinTime).toLocaleString() : 'N/A'}
                  </td>
                  <td style={{ padding: '1rem', fontSize: '0.9rem' }}>
                    {student.leaveTime ? new Date(student.leaveTime).toLocaleString() : (student.joinTime ? 'In session' : 'N/A')}
                  </td>
                  <td style={{ padding: '1rem', textAlign: 'center' }}>
                    <span style={{
                      padding: '0.25rem 0.75rem',
                      borderRadius: '12px',
                      fontSize: '0.85rem',
                      fontWeight: '600',
                      background: student.attendanceStatus === 'Present' ? 'var(--success-bg)' : 
                                 student.attendanceStatus === 'Late' ? 'var(--warning-bg)' : 
                                 'var(--error-bg)',
                      color: student.attendanceStatus === 'Present' ? 'var(--success)' : 
                            student.attendanceStatus === 'Late' ? 'var(--warning)' : 
                            'var(--error)'
                    }}>
                      {student.attendanceStatus}
                    </span>
                  </td>
                  <td style={{ padding: '1rem', textAlign: 'center' }}>
                    {student.attendanceStatus !== 'Absent' && (
                      <button
                        className="btn btn-outline"
                        onClick={() => handleMarkAbsent(student.sapId)}
                        style={{ 
                          padding: '0.25rem 0.75rem', 
                          fontSize: '0.85rem',
                          borderColor: 'var(--error)',
                          color: 'var(--error)'
                        }}
                      >
                        Mark Absent
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'var(--bg-light)', borderRadius: '8px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', textAlign: 'center' }}>
          <div>
            <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--maroon)' }}>
              {assignedStudents.length}
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Total Assigned</div>
          </div>
          <div>
            <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--success)' }}>
              {presentCount}
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>On Time</div>
          </div>
          <div>
            <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--warning)' }}>
              {lateCount}
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Late</div>
          </div>
          <div>
            <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--error)' }}>
              {absentCount}
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Absent</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AttendanceView;
