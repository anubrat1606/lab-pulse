import React, { useState, useEffect, useRef } from 'react';
import 'webrtc-adapter'; // Cross-browser WebRTC compatibility
import { 
  subscribeToSession, 
  addSubmission, 
  deleteSubmission, 
  uploadFile, 
  switchSeat, 
  subscribeToSeats,
  sendSignal,
  subscribeToSignals,
  clearSignals,
  updateSeatSharing,
  addTaskSubmission,
  deleteTaskSubmission,
  leaveSeat
} from '../firebase';

// TaskCard Sub-Component
const TaskCard = ({ task, submission, onUpload, onDelete, uploading }) => {
  const isCompleted = !!submission;
  
  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border-color)',
      borderRadius: '8px',
      padding: '1.5rem',
      marginBottom: '1rem',
      boxShadow: 'var(--shadow-sm)',
      transition: 'box-shadow 0.2s'
    }}>
      {/* Task Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: '1rem',
        gap: '1rem',
        flexWrap: 'wrap'
      }}>
        <div style={{ flex: 1, minWidth: '200px' }}>
          <span style={{
            display: 'inline-block',
            background: 'var(--maroon)',
            color: 'white',
            padding: '0.25rem 0.75rem',
            borderRadius: '4px',
            fontSize: '0.85rem',
            fontWeight: '600',
            marginBottom: '0.5rem'
          }}>
            Task {task.taskNumber}
          </span>
          <h4 style={{ margin: '0.5rem 0', fontSize: '1.1rem', fontWeight: '600' }}>
            {task.title}
          </h4>
          {task.description && (
            <p style={{
              color: 'var(--text-secondary)',
              margin: '0.5rem 0 0 0',
              fontSize: '0.9rem',
              lineHeight: '1.5'
            }}>
              {task.description}
            </p>
          )}
        </div>
        
        {/* Task Status */}
        <div style={{
          padding: '0.5rem 1rem',
          borderRadius: '4px',
          fontWeight: '500',
          fontSize: '0.9rem',
          whiteSpace: 'nowrap',
          background: isCompleted ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)',
          color: isCompleted ? 'var(--success)' : 'var(--warning)'
        }}>
          {isCompleted ? '✓ Completed' : 'Pending'}
        </div>
      </div>
      
      {/* Submission Info or Upload Section */}
      {isCompleted ? (
        <div style={{
          background: 'var(--bg-light)',
          padding: '1rem',
          borderRadius: '4px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem'
        }}>
          <div>
            <div style={{ fontWeight: '500', marginBottom: '0.25rem' }}>
              {submission.fileName}
            </div>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              {new Date(submission.uploadedAt).toLocaleString()}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <a 
              href={submission.fileUrl} 
              target="_blank" 
              rel="noopener noreferrer"
              className="btn btn-outline"
              style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
            >
              View
            </a>
            <button 
              className="btn btn-outline"
              onClick={onDelete}
              style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', color: 'var(--error)' }}
            >
              Delete
            </button>
          </div>
        </div>
      ) : (
        <div>
          <input
            type="file"
            id={`task-${task.taskId}`}
            style={{ display: 'none' }}
            onChange={(e) => {
              const file = e.target.files[0];
              if (file) {
                onUpload(file);
                e.target.value = ''; // Reset input
              }
            }}
            disabled={uploading}
          />
          <button
            className="btn btn-primary"
            onClick={() => document.getElementById(`task-${task.taskId}`).click()}
            disabled={uploading}
            style={{ width: '100%' }}
          >
            {uploading ? 'Uploading...' : 'Upload File'}
          </button>
        </div>
      )}
    </div>
  );
};

const StudentLabView = ({ session, user, seatNumber, onSwitchSeat, onLeave }) => {
  const [liveSession, setLiveSession] = useState(session);
  const [seats, setSeats] = useState({});
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [showSwitchModal, setShowSwitchModal] = useState(false);
  const [newSeat, setNewSeat] = useState(null);
  
  // Task-related state
  const [taskStatuses, setTaskStatuses] = useState({});
  const [uploadingTaskId, setUploadingTaskId] = useState(null);
  
  // WebRTC States
  const [isSharing, setIsSharing] = useState(false);
  const streamRef = useRef(null);
  const pcRef = useRef(null);

  useEffect(() => {
    const unsubSession = subscribeToSession(session.sessionId, (data) => {
      if (data) setLiveSession(data);
      if (data?.status === 'ended') {
        stopSharing();
        alert('Lab session has ended!');
        onLeave();
      }
    });
    
    const unsubSeats = subscribeToSeats(session.sessionId, (updatedSeats) => {
      setSeats(updatedSeats);
      
      // Validate that the student is still in their claimed seat
      const mySeat = updatedSeats[seatNumber];
      if (!mySeat || mySeat.studentId !== user.sapId) {
        alert('⚠️ Security Alert: Your seat has been taken or you have been removed from this session.');
        onLeave();
        return;
      }
      
      // Track task submission statuses for the current student's seat
      if (mySeat && mySeat.taskSubmissions) {
        const statuses = {};
        Object.keys(mySeat.taskSubmissions).forEach(taskId => {
          statuses[taskId] = 'completed';
        });
        setTaskStatuses(statuses);
      }
    });
    
    // Signaling Listener
    const unsubSignals = subscribeToSignals(session.sessionId, user.sapId, async (signals) => {
      const now = Date.now();
      for (const fromId in signals) {
        const signalGroup = signals[fromId];
        // Process signals from faculty
        for (const signalId in signalGroup) {
          const signal = signalGroup[signalId];
          
          // Ignore signals older than 10 seconds
          if (now - signal.timestamp > 10000) continue;

          if (signal.type === 'view_request') {
            await handleViewRequest(fromId);
          } else if (pcRef.current) {
            try {
              if (signal.type === 'answer' && pcRef.current.signalingState === 'have-local-offer') {
                await pcRef.current.setRemoteDescription(new RTCSessionDescription(signal.sdp));
              } else if (signal.type === 'candidate') {
                await pcRef.current.addIceCandidate(new RTCIceCandidate(signal.candidate));
              }
            } catch (err) {
              console.error('Error processing signal:', err);
            }
          }
        }
      }
      // After processing, clear signals for this user to avoid re-processing
      if (Object.keys(signals).length > 0) {
        clearSignals(session.sessionId, user.sapId);
      }
    });
    
    return () => {
      unsubSession();
      unsubSeats();
      unsubSignals();
      stopSharing();
    };
  }, [session.sessionId]);

  const stopSharing = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    setIsSharing(false);
    updateSeatSharing(session.sessionId, seatNumber, false);
  };

  const handleToggleSharing = async () => {
    if (isSharing) {
      stopSharing();
    } else {
      try {
        // Check if getDisplayMedia is supported
        if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
          setError('Screen sharing is not supported in this browser. Please use Chrome, Firefox, or Edge.');
          return;
        }

        // Check if we're on HTTPS or localhost
        const isSecureContext = window.isSecureContext;
        if (!isSecureContext) {
          setError('Screen sharing requires HTTPS. Please access the site via HTTPS.');
          return;
        }

        const stream = await navigator.mediaDevices.getDisplayMedia({ 
          video: { 
            cursor: "always",
            displaySurface: "monitor" // Prefer full screen
          },
          audio: false 
        });
        
        streamRef.current = stream;
        setIsSharing(true);
        updateSeatSharing(session.sessionId, seatNumber, true);
        
        // Listen for track ending (user clicks "Stop sharing" in browser UI)
        stream.getVideoTracks()[0].onended = () => {
          stopSharing();
        };
        
        setError(''); // Clear any previous errors
      } catch (err) {
        console.error('Screen share error:', err);
        if (err.name === 'NotAllowedError') {
          setError('Screen sharing permission denied. Please allow screen sharing and try again.');
        } else if (err.name === 'NotFoundError') {
          setError('No screen available to share.');
        } else if (err.name === 'NotSupportedError') {
          setError('Screen sharing is not supported in this browser.');
        } else {
          setError('Screen share failed: ' + err.message);
        }
      }
    }
  };

  const handleViewRequest = async (facultyId) => {
    if (!streamRef.current) {
      console.warn('View request received but no stream available');
      return;
    }
    
    // Close existing connection if any
    if (pcRef.current) {
      pcRef.current.close();
    }

    // Create new PeerConnection for this faculty member
    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
      ]
    });

    pcRef.current = pc;

    // Add screen tracks
    streamRef.current.getTracks().forEach(track => {
      pc.addTrack(track, streamRef.current);
    });

    // Handle ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        sendSignal(session.sessionId, facultyId, user.sapId, {
          type: 'candidate',
          candidate: event.candidate.toJSON()
        });
      }
    };

    // Handle connection state changes
    pc.onconnectionstatechange = () => {
      console.log('Connection state:', pc.connectionState);
      if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
        console.warn('WebRTC connection failed or disconnected');
      }
    };

    try {
      // Create and send offer
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      
      sendSignal(session.sessionId, facultyId, user.sapId, {
        type: 'offer',
        sdp: {
          type: offer.type,
          sdp: offer.sdp
        }
      });
    } catch (err) {
      console.error('Error creating WebRTC offer:', err);
      setError('Failed to establish screen sharing connection');
    }
  };

  const mySeatData = seats[seatNumber] || {};
  const mySubmissions = mySeatData.submissions ? Object.entries(mySeatData.submissions) : [];

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    setError('');

    try {
      const path = `submissions/${session.sessionId}/${user.sapId}/${Date.now()}_${file.name}`;
      const fileUrl = await uploadFile(file, path);
      
      await addSubmission(session.sessionId, seatNumber, {
        fileName: file.name,
        fileUrl,
        fileSize: file.size,
        fileType: file.type
      });
    } catch (err) {
      setError('Upload failed: ' + err.message);
    }
    setUploading(false);
    e.target.value = '';
  };

  const handleDelete = async (submissionId) => {
    if (window.confirm('Delete this submission?')) {
      try {
        await deleteSubmission(session.sessionId, seatNumber, submissionId);
      } catch (err) {
        setError('Delete failed: ' + err.message);
      }
    }
  };

  const handleTaskUpload = async (taskId, file) => {
    setUploadingTaskId(taskId);
    setError('');
    
    try {
      const path = `submissions/${session.sessionId}/${user.sapId}/${taskId}/${Date.now()}_${file.name}`;
      const fileUrl = await uploadFile(file, path);
      
      await addTaskSubmission(session.sessionId, seatNumber, taskId, {
        taskId,
        fileName: file.name,
        fileUrl,
        fileSize: file.size,
        fileType: file.type,
        status: 'completed'
      });
    } catch (err) {
      setError(`Upload failed for task: ${err.message}`);
    }
    
    setUploadingTaskId(null);
  };

  const handleTaskDelete = async (taskId) => {
    if (window.confirm('Delete this task submission?')) {
      try {
        await deleteTaskSubmission(session.sessionId, seatNumber, taskId);
      } catch (err) {
        setError('Delete failed: ' + err.message);
      }
    }
  };

  const handleSwitchSeat = async () => {
    if (!newSeat) return;
    
    try {
      await switchSeat(session.sessionId, seatNumber, newSeat, user);
      onSwitchSeat(newSeat);
      setShowSwitchModal(false);
    } catch (err) {
      setError('Seat switch failed: ' + err.message);
    }
  };

  const availableSeats = Object.entries(seats)
    .filter(([num, data]) => {
      // Exclude current seat
      if (num === seatNumber) return false;
      // Include seats that are empty (no studentId or status is 'empty')
      return !data || !data.studentId || data.status === 'empty';
    })
    .map(([num]) => num)
    .sort((a, b) => parseInt(a) - parseInt(b));

  // TaskCard Sub-Component
  const TaskCard = ({ task, submission, onUpload, onDelete, uploading }) => {
    const isCompleted = !!submission;
    
    return (
      <div style={{
        background: 'var(--bg-dark)',
        border: '1px solid var(--border-color)',
        borderRadius: '8px',
        padding: '1rem',
        marginBottom: '1rem'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
          <div style={{ flex: 1 }}>
            <span style={{ 
              display: 'inline-block',
              background: 'var(--maroon)', 
              color: 'white', 
              padding: '0.25rem 0.75rem', 
              borderRadius: '4px',
              fontSize: '0.875rem',
              fontWeight: '600',
              marginBottom: '0.5rem'
            }}>
              Task {task.taskNumber}
            </span>
            <h4 style={{ margin: '0.5rem 0' }}>{task.title}</h4>
            {task.description && (
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', margin: '0.25rem 0' }}>
                {task.description}
              </p>
            )}
            {task.referenceFileUrl && (
              <a 
                href={task.referenceFileUrl} 
                target="_blank" 
                rel="noopener noreferrer"
                style={{ 
                  display: 'inline-block',
                  color: 'var(--maroon)', 
                  fontSize: '0.875rem', 
                  marginTop: '0.5rem',
                  textDecoration: 'underline'
                }}
              >
                📎 View Reference File
              </a>
            )}
          </div>
          <div style={{
            padding: '0.5rem 1rem',
            borderRadius: '4px',
            fontWeight: '500',
            fontSize: '0.9rem',
            background: isCompleted ? 'var(--success-bg)' : 'var(--warning-bg)',
            color: isCompleted ? 'var(--success)' : 'var(--warning)',
            whiteSpace: 'nowrap'
          }}>
            {isCompleted ? '✓ Completed' : 'Pending'}
          </div>
        </div>
        
        {isCompleted ? (
          <div style={{
            background: 'var(--bg-light)',
            padding: '1rem',
            borderRadius: '4px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <div>
              <div style={{ fontWeight: '500' }}>{submission.fileName}</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                {new Date(submission.uploadedAt).toLocaleString()}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <a 
                href={submission.fileUrl} 
                target="_blank" 
                rel="noopener noreferrer"
                className="btn btn-outline"
                style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
              >
                View
              </a>
              <button 
                onClick={onDelete}
                className="btn btn-outline"
                style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', color: 'var(--error)' }}
              >
                Delete
              </button>
            </div>
          </div>
        ) : (
          <div>
            <input
              type="file"
              id={`task-${task.taskId}`}
              style={{ display: 'none' }}
              onChange={(e) => {
                if (e.target.files[0]) {
                  onUpload(e.target.files[0]);
                  e.target.value = '';
                }
              }}
              disabled={uploading}
            />
            <button
              className="btn btn-primary"
              onClick={() => document.getElementById(`task-${task.taskId}`).click()}
              disabled={uploading}
              style={{ width: '100%' }}
            >
              {uploading ? 'Uploading...' : 'Upload File'}
            </button>
          </div>
        )}
      </div>
    );
  };

  // Render task list for individual mode
  const renderTaskList = () => {
    if (!liveSession.tasks || Object.keys(liveSession.tasks).length === 0) {
      return null;
    }
    
    const taskList = Object.values(liveSession.tasks).sort((a, b) => 
      a.taskNumber - b.taskNumber
    );
    
    return (
      <div style={{ marginBottom: '1.5rem' }}>
        <div className="card">
          <div className="card-header">Tasks ({taskList.length})</div>
          <div>
            {taskList.map(task => (
              <TaskCard
                key={task.taskId}
                task={task}
                submission={mySeatData.taskSubmissions?.[task.taskId]}
                onUpload={(file) => handleTaskUpload(task.taskId, file)}
                onDelete={() => handleTaskDelete(task.taskId)}
                uploading={uploadingTaskId === task.taskId}
              />
            ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="fade-in" style={{ width: '100%', maxWidth: '700px' }}>
      {/* Header */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 style={{ margin: 0 }}>{liveSession.title}</h2>
            <p style={{ color: 'var(--text-secondary)', margin: '0.25rem 0' }}>
              {liveSession.subject} • Year {liveSession.year} • Sem {liveSession.semester} • Div {liveSession.division} • Sec {liveSession.section}
            </p>
            <p style={{ color: 'var(--maroon-light)', margin: 0, fontSize: '0.9rem' }}>
              Seat #{seatNumber} • {mySubmissions.length}/{liveSession.assignmentCount} submitted
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button 
              className={`btn ${isSharing ? 'btn-primary' : 'btn-outline'}`}
              onClick={handleToggleSharing}
              style={{ background: isSharing ? 'var(--success)' : '' }}
            >
              {isSharing ? 'Stop Sharing' : 'Share Screen'}
            </button>
            <button className="btn btn-outline" onClick={() => setShowSwitchModal(true)}>
              Switch PC
            </button>
            <button 
              className="btn btn-outline" 
              onClick={async () => {
                if (window.confirm('Are you sure you want to leave this session?')) {
                  try {
                    await leaveSeat(session.sessionId, seatNumber);
                    onLeave();
                  } catch (err) {
                    setError('Failed to leave session: ' + err.message);
                  }
                }
              }}
              style={{ color: 'var(--error)' }}
            >
              Leave Session
            </button>
          </div>
        </div>
      </div>

      {/* Reference File */}
      {liveSession.referenceFileUrl && liveSession.submissionMode === 'single' && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div className="card-header">Reference Material</div>
          <a 
            href={liveSession.referenceFileUrl} 
            target="_blank" 
            rel="noopener noreferrer"
            className="btn btn-secondary"
            style={{ display: 'inline-block' }}
          >
            Download Reference File
          </a>
        </div>
      )}

      {/* Task List for Individual Mode */}
      {liveSession.submissionMode === 'individual' && renderTaskList()}

      {/* Upload Section - Only for Single Mode */}
      {liveSession.submissionMode === 'single' && (
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">Upload Assignment</div>
        
        <div 
          className="file-upload"
          onClick={() => document.getElementById('assignmentFile').click()}
          style={{ marginBottom: '1rem' }}
        >
          {uploading ? (
            <span>Uploading...</span>
          ) : (
            <span style={{ color: 'var(--text-secondary)' }}>
              Click to upload your assignment file
            </span>
          )}
        </div>
        <input
          type="file"
          id="assignmentFile"
          style={{ display: 'none' }}
          onChange={handleFileUpload}
          disabled={uploading}
        />
        
        {error && <p style={{ color: 'var(--error)' }}>{error}</p>}
      </div>
      )}

      {/* Submissions List - Only for Single Mode */}
      {liveSession.submissionMode === 'single' && (
      <div className="card">
        <div className="card-header">Your Submissions ({mySubmissions.length})</div>
        
        {mySubmissions.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)', textAlign: 'center' }}>
            No submissions yet. Upload your first file above.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {mySubmissions.map(([id, sub]) => (
              <div 
                key={id}
                style={{
                  background: 'var(--bg-dark)',
                  padding: '1rem',
                  borderRadius: '4px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <div>
                  <div style={{ fontWeight: '500' }}>{sub.fileName}</div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                    {new Date(sub.uploadedAt).toLocaleString()}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <a 
                    href={sub.fileUrl} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="btn btn-outline"
                    style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
                  >
                    View
                  </a>
                  <button 
                    className="btn btn-outline"
                    onClick={() => handleDelete(id)}
                    style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', color: 'var(--error)' }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      )}

      {/* Switch Seat Modal */}
      {showSwitchModal && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.8)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 2000
        }}>
          <div className="card" style={{ maxWidth: '400px' }}>
            <h3 style={{ marginBottom: '1rem' }}>Switch PC</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              Your submissions will be preserved.
            </p>
            
            {availableSeats.length === 0 ? (
              <p style={{ color: 'var(--warning)' }}>No available seats to switch to.</p>
            ) : (
              <select 
                className="form-select"
                value={newSeat || ''}
                onChange={(e) => setNewSeat(e.target.value)}
                style={{ marginBottom: '1rem' }}
              >
                <option value="">Select a seat...</option>
                {availableSeats.map(num => (
                  <option key={num} value={num}>Seat #{num}</option>
                ))}
              </select>
            )}
            
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button 
                className="btn btn-secondary" 
                onClick={() => setShowSwitchModal(false)}
                style={{ flex: 1 }}
              >
                Cancel
              </button>
              <button 
                className="btn btn-primary" 
                onClick={handleSwitchSeat}
                disabled={!newSeat}
                style={{ flex: 1 }}
              >
                Switch
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentLabView;
