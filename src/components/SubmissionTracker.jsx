import React, { useState, useEffect } from 'react';
import { ref, onValue, db } from '../firebase';

const SubmissionTracker = ({ session, onBack }) => {
  const [students, setStudents] = useState([]);
  const [sessionData, setSessionData] = useState(null);

  useEffect(() => {
    // Subscribe to session data to get both assigned students and seats
    const sessionRef = ref(db, `sessions/${session.sessionId}`);
    const unsubscribe = onValue(sessionRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        setSessionData(data);
        
        const seats = data.seats || {};
        const assignedStudents = data.assignedStudents || {};
        
        // Build student list from assignedStudents (or seats for old sessions)
        let studentList = [];
        
        if (Object.keys(assignedStudents).length > 0) {
          // New session format - use assignedStudents
          studentList = Object.values(assignedStudents).map(student => {
            // Find if student occupied a seat
            let seatNumber = null;
            let taskSubmissions = {};
            
            for (const [seatNum, seatData] of Object.entries(seats)) {
              if (seatData.studentId === student.sapId) {
                seatNumber = seatNum;
                taskSubmissions = seatData.taskSubmissions || {};
                break;
              }
            }
            
            return {
              seatNumber: seatNumber || 'N/A',
              studentId: student.sapId,
              studentName: student.name,
              attendanceStatus: student.attendanceStatus || 'Absent',
              taskSubmissions: taskSubmissions
            };
          });
        } else {
          // Old session format - build from seats only
          studentList = Object.entries(seats)
            .filter(([_, seat]) => seat.studentId)
            .map(([seatNum, seat]) => ({
              seatNumber: seatNum,
              studentId: seat.studentId,
              studentName: seat.studentName,
              attendanceStatus: 'Present',
              taskSubmissions: seat.taskSubmissions || {}
            }));
        }
        
        // Sort by student name
        studentList.sort((a, b) => a.studentName.localeCompare(b.studentName));
        setStudents(studentList);
      }
    });
    
    return () => unsubscribe();
  }, [session.sessionId]);

  const tasks = session.tasks ? Object.values(session.tasks).sort((a, b) => a.taskNumber - b.taskNumber) : [];

  const getSubmissionStatus = (student, taskId) => {
    return student.taskSubmissions[taskId] ? 'submitted' : 'not-submitted';
  };

  const getSubmissionFile = (student, taskId) => {
    return student.taskSubmissions[taskId];
  };

  // Calculate completion count for each task
  const getTaskCompletionCount = (taskId) => {
    return students.filter(student => student.taskSubmissions[taskId]).length;
  };

  return (
    <div className="fade-in" style={{ width: '100%', maxWidth: '1200px' }}>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <div>
            <h2 style={{ margin: 0 }}>Submission Tracker</h2>
            <p style={{ color: 'var(--text-secondary)', margin: '0.5rem 0 0 0' }}>
              {session.title} • {session.subject}
            </p>
          </div>
          <button className="btn btn-outline" onClick={onBack}>
            ← Back to Session
          </button>
        </div>

        {session.submissionMode === 'individual' && tasks.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ 
              width: '100%', 
              borderCollapse: 'collapse',
              fontSize: '0.9rem'
            }}>
              <thead>
                <tr style={{ background: 'var(--bg-dark)', borderBottom: '2px solid var(--border-color)' }}>
                  <th style={{ padding: '1rem', textAlign: 'left', position: 'sticky', left: 0, background: 'var(--bg-dark)', zIndex: 3, boxShadow: '2px 0 5px rgba(0,0,0,0.1)' }}>
                    Student (Seat)
                  </th>
                  {tasks.map(task => (
                    <th key={task.taskId} style={{ padding: '1rem', textAlign: 'center', minWidth: '120px' }}>
                      Task {task.taskNumber}
                      <div style={{ fontSize: '0.75rem', fontWeight: 'normal', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                        {task.title}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {/* Completion Count Row */}
                <tr style={{ background: 'var(--bg-light)', borderBottom: '2px solid var(--border-color)', fontWeight: '600' }}>
                  <td style={{ 
                    padding: '1rem', 
                    position: 'sticky',
                    left: 0,
                    background: 'var(--bg-light)',
                    zIndex: 2,
                    boxShadow: '2px 0 5px rgba(0,0,0,0.1)'
                  }}>
                    Completion Count
                  </td>
                  {tasks.map(task => {
                    const completedCount = getTaskCompletionCount(task.taskId);
                    const totalCount = students.length;
                    const percentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
                    
                    return (
                      <td key={task.taskId} style={{ padding: '1rem', textAlign: 'center' }}>
                        <div style={{ 
                          display: 'inline-block',
                          padding: '0.5rem 1rem',
                          background: percentage === 100 ? 'var(--success-bg)' : percentage > 0 ? 'var(--warning-bg)' : 'var(--bg-dark)',
                          color: percentage === 100 ? 'var(--success)' : percentage > 0 ? 'var(--warning)' : 'var(--text-secondary)',
                          borderRadius: '4px',
                          fontWeight: '600'
                        }}>
                          {completedCount}/{totalCount}
                          <div style={{ fontSize: '0.75rem', marginTop: '0.25rem' }}>
                            ({percentage}%)
                          </div>
                        </div>
                      </td>
                    );
                  })}
                </tr>

                {students.length === 0 ? (
                  <tr>
                    <td colSpan={tasks.length + 1} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                      No students assigned to this session
                    </td>
                  </tr>
                ) : (
                  students.map(student => (
                    <tr key={student.studentId} style={{ 
                      borderBottom: '1px solid var(--border-color)',
                      background: student.attendanceStatus === 'Absent' ? 'rgba(244, 67, 54, 0.05)' : 'transparent'
                    }}>
                      <td style={{ 
                        padding: '1rem', 
                        fontWeight: '600',
                        fontSize: '1rem',
                        position: 'sticky',
                        left: 0,
                        background: student.attendanceStatus === 'Absent' ? 'rgba(244, 67, 54, 0.05)' : 'var(--bg)',
                        zIndex: 2,
                        boxShadow: '2px 0 5px rgba(0,0,0,0.1)'
                      }}>
                        {student.studentName}
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                          {student.seatNumber !== 'N/A' ? `Seat #${student.seatNumber}` : 'No Seat'} • {student.studentId}
                        </div>
                        <div style={{ marginTop: '0.25rem' }}>
                          <span style={{
                            fontSize: '0.75rem',
                            padding: '0.15rem 0.5rem',
                            borderRadius: '8px',
                            background: student.attendanceStatus === 'Present' ? 'var(--success-bg)' : 
                                       student.attendanceStatus === 'Late' ? 'var(--warning-bg)' : 
                                       'var(--error-bg)',
                            color: student.attendanceStatus === 'Present' ? 'var(--success)' : 
                                  student.attendanceStatus === 'Late' ? 'var(--warning)' : 
                                  'var(--error)'
                          }}>
                            {student.attendanceStatus}
                          </span>
                        </div>
                      </td>
                      {tasks.map(task => {
                        const status = getSubmissionStatus(student, task.taskId);
                        const submission = getSubmissionFile(student, task.taskId);
                        
                        return (
                          <td key={task.taskId} style={{ padding: '1rem', textAlign: 'center' }}>
                            {status === 'submitted' ? (
                              <a
                                href={submission.fileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                  display: 'inline-block',
                                  padding: '0.5rem 1rem',
                                  background: 'var(--success-bg)',
                                  color: 'var(--success)',
                                  borderRadius: '4px',
                                  textDecoration: 'none',
                                  fontSize: '0.85rem',
                                  fontWeight: '500'
                                }}
                                title={`View ${submission.fileName}`}
                              >
                                ✓ Submitted
                              </a>
                            ) : (
                              <span style={{
                                display: 'inline-block',
                                padding: '0.5rem 1rem',
                                background: 'var(--bg-light)',
                                color: 'var(--text-secondary)',
                                borderRadius: '4px',
                                fontSize: '0.85rem'
                              }}>
                                Not Submitted
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
            <p>This session is in single submission mode.</p>
            <p>Use the main session view to see student submissions.</p>
          </div>
        )}

        {/* Legend */}
        {session.submissionMode === 'individual' && tasks.length > 0 && (
          <div style={{ 
            marginTop: '1.5rem', 
            padding: '1rem', 
            background: 'var(--bg-light)', 
            borderRadius: '8px',
            display: 'flex',
            gap: '2rem',
            flexWrap: 'wrap',
            fontSize: '0.875rem'
          }}>
            <div>
              <strong style={{ marginBottom: '0.5rem', display: 'block' }}>Submission Status:</strong>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{
                    display: 'inline-block',
                    width: '20px',
                    height: '20px',
                    background: 'var(--success-bg)',
                    borderRadius: '4px'
                  }}></span>
                  <span>Submitted (Click to view)</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{
                    display: 'inline-block',
                    width: '20px',
                    height: '20px',
                    background: 'var(--bg-light)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '4px'
                  }}></span>
                  <span>Not Submitted</span>
                </div>
              </div>
            </div>
            <div>
              <strong style={{ marginBottom: '0.5rem', display: 'block' }}>Attendance Status:</strong>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{
                    display: 'inline-block',
                    width: '20px',
                    height: '20px',
                    background: 'var(--success-bg)',
                    borderRadius: '4px'
                  }}></span>
                  <span>Present</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{
                    display: 'inline-block',
                    width: '20px',
                    height: '20px',
                    background: 'var(--warning-bg)',
                    borderRadius: '4px'
                  }}></span>
                  <span>Late</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{
                    display: 'inline-block',
                    width: '20px',
                    height: '20px',
                    background: 'var(--error-bg)',
                    borderRadius: '4px'
                  }}></span>
                  <span>Absent</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SubmissionTracker;
