import React, { useState, useEffect } from 'react';
import { subscribeToSeats } from '../firebase';

const SubmissionTracker = ({ session, onBack }) => {
  const [seats, setSeats] = useState({});
  const [students, setStudents] = useState([]);

  useEffect(() => {
    const unsubSeats = subscribeToSeats(session.sessionId, (updatedSeats) => {
      setSeats(updatedSeats);
      
      // Extract unique students
      const studentList = Object.entries(updatedSeats)
        .filter(([_, seat]) => seat.studentId)
        .map(([seatNum, seat]) => ({
          seatNumber: seatNum,
          studentId: seat.studentId,
          studentName: seat.studentName,
          taskSubmissions: seat.taskSubmissions || {}
        }));
      
      setStudents(studentList);
    });
    
    return () => unsubSeats();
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
                  <th style={{ padding: '1rem', textAlign: 'left', position: 'sticky', left: 0, background: 'var(--bg-dark)', zIndex: 1 }}>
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
                    zIndex: 1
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
                      No students have joined yet
                    </td>
                  </tr>
                ) : (
                  students.map(student => (
                    <tr key={student.studentId} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ 
                        padding: '1rem', 
                        fontWeight: '600',
                        fontSize: '1rem',
                        position: 'sticky',
                        left: 0,
                        background: 'var(--bg)',
                        zIndex: 1
                      }}>
                        {student.studentName}
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                          Seat #{student.seatNumber} • {student.studentId}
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
            fontSize: '0.875rem'
          }}>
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
        )}
      </div>
    </div>
  );
};

export default SubmissionTracker;
