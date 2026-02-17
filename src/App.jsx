import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { db, ref, get, child, set, leaveSeat, removeActiveSession, subscribeToUserSession, updateSessionActivity } from './firebase';
import HomePage from './components/HomePage';
import FacultyDashboard from './components/FacultyDashboard';
import FacultyProfile from './components/FacultyProfile';
import StartLabForm from './components/StartLabForm';
import LabSessionView from './components/LabSessionView';
import PreviousLabs from './components/PreviousLabs';
import SemesterReport from './components/SemesterReport';
import BulkImportStudents from './components/BulkImportStudents';
import StudentDashboard from './components/StudentDashboard';
import StudentProfile from './components/StudentProfile';
import SeatSelection from './components/SeatSelection';
import StudentLabView from './components/StudentLabView';
import ErrorBoundary from './components/ErrorBoundary';
import './App.css';

// Protected Route Component
const ProtectedRoute = ({ children, user, requiredType }) => {
  if (!user) {
    return <Navigate to="/" replace />;
  }
  if (requiredType && user.type !== requiredType) {
    return <Navigate to="/" replace />;
  }
  return children;
};

function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();
  
  const [user, setUser] = useState(() => {
    // Use sessionStorage instead of localStorage for security
    const savedUser = sessionStorage.getItem('labpulse_user');
    return savedUser ? JSON.parse(savedUser) : null;
  });

  // Persist only user data in sessionStorage
  useEffect(() => {
    if (user) {
      sessionStorage.setItem('labpulse_user', JSON.stringify(user));
    } else {
      sessionStorage.removeItem('labpulse_user');
    }
  }, [user]);

  // Monitor session - logout if session is removed from another tab
  useEffect(() => {
    if (!user || !user.sessionToken) return;
    
    const userId = user.type === 'faculty' ? user.id : user.sapId;
    const userSessionToken = user.sessionToken;
    
    // Update activity every 2 minutes to keep session alive
    const activityInterval = setInterval(() => {
      updateSessionActivity(userId);
    }, 120000); // 2 minutes
    
    // Monitor session changes
    const unsubscribe = subscribeToUserSession(userId, (sessionData) => {
      // If session doesn't exist or token doesn't match, logout
      if (!sessionData || sessionData.sessionToken !== userSessionToken) {
        clearInterval(activityInterval);
        alert('You have been logged out because this account was accessed from another device/tab.');
        handleLogout();
      }
    });
    
    return () => {
      clearInterval(activityInterval);
      unsubscribe();
    };
  }, [user]);

  // Initialize default faculty on first load
  useEffect(() => {
    const initFaculty = async () => {
      try {
        // Add default faculty members if they don't exist
        const facultyMembers = [
          {
            id: '6304856',
            password: '123456',
            name: 'Faculty Admin',
            email: 'admin@nmims.edu',
            department: 'STME (School of Technology Management and Engineering)'
          },
          {
            id: '6304857',
            password: '123456',
            name: 'Dr. Priya Sharma',
            email: 'priya.sharma@nmims.edu',
            department: 'STME (School of Technology Management and Engineering)'
          },
          {
            id: '6304858',
            password: '123456',
            name: 'Prof. Rahul Kumar',
            email: 'rahul.kumar@nmims.edu',
            department: 'STME (School of Technology Management and Engineering)'
          },
          {
            id: '40004803',
            password: '123456',
            name: 'Faculty 40004803',
            email: '40004803@nmims.edu',
            department: 'STME (School of Technology Management and Engineering)'
          }
        ];

        for (const faculty of facultyMembers) {
          // Always update/create faculty to ensure latest data
          await set(ref(db, `faculty/${faculty.id}`), {
            ...faculty,
            createdAt: Date.now()
          });
          console.log(`Created/Updated faculty: ${faculty.name}`);
        }
      } catch (err) {
        console.log('Firebase init:', err.message);
      }
    };
    initFaculty();
  }, []);

  // Start monitoring services
  useEffect(() => {
    let timeoutMonitorId;
    let healthMonitorId;
    let cleanupIntervalId;
    
    const startMonitoring = async () => {
      try {
        const { startSessionTimeoutMonitor, startHealthMonitor } = await import('./firebase');
        const { cleanupExpiredSubmissions } = await import('./firebase');
        
        // Start session timeout monitor (checks every 60 seconds)
        timeoutMonitorId = startSessionTimeoutMonitor();
        console.log('Session timeout monitor started');
        
        // Start health monitor (checks every 6 hours)
        healthMonitorId = startHealthMonitor();
        console.log('Health monitor started');
        
        // Start submission cleanup service (runs every hour)
        cleanupIntervalId = setInterval(async () => {
          try {
            const { get, ref } = await import('./firebase');
            const sessionsSnapshot = await get(ref(db, 'sessions'));
            if (sessionsSnapshot.exists()) {
              const sessions = sessionsSnapshot.val();
              for (const sessionId of Object.keys(sessions)) {
                await cleanupExpiredSubmissions(sessionId);
              }
            }
          } catch (err) {
            console.error('Error in submission cleanup:', err);
          }
        }, 60 * 60 * 1000); // 1 hour
        console.log('Submission cleanup service started');
      } catch (err) {
        console.error('Error starting monitoring services:', err);
      }
    };
    
    startMonitoring();
    
    return () => {
      if (timeoutMonitorId) clearInterval(timeoutMonitorId);
      if (healthMonitorId) clearInterval(healthMonitorId);
      if (cleanupIntervalId) clearInterval(cleanupIntervalId);
    };
  }, []);

  // Security: Clear session data if URL is accessed directly (not from navigation)
  useEffect(() => {
    // If user navigates directly to a protected route without proper session data, redirect
    if (location.pathname !== '/' && !user) {
      navigate('/', { replace: true });
    }
  }, [location.pathname, user, navigate]);

  const handleLogin = (userData) => {
    setUser(userData);
    if (userData.type === 'faculty') {
      navigate('/faculty');
    } else {
      navigate('/student');
    }
  };

  const handleLogout = async () => {
    try {
      // Get current seat info before clearing session
      const currentSeat = sessionStorage.getItem('labpulse_current_seat');
      const currentSessionId = sessionStorage.getItem('labpulse_current_session');
      
      // Clean up seat if student is in a session
      if (user?.type === 'student' && currentSeat && currentSessionId) {
        try {
          await leaveSeat(currentSessionId, currentSeat);
          console.log('Seat cleaned up successfully');
        } catch (err) {
          console.error('Error cleaning up seat on logout:', err);
        }
      }
      
      // Remove active session from Firebase - MUST complete before allowing re-login
      if (user) {
        const userId = user.type === 'faculty' ? user.id : user.sapId;
        await removeActiveSession(userId);
        console.log('Active session removed');
      }
      
      // Clear all session data
      sessionStorage.clear();
      setUser(null);
      navigate('/', { replace: true });
    } catch (err) {
      console.error('Error during logout:', err);
      // Force logout even if there's an error
      sessionStorage.clear();
      setUser(null);
      navigate('/', { replace: true });
    }
  };

  return (
    <Routes>
      {/* Public Route - Login Page */}
      <Route 
        path="/" 
        element={
          user ? (
            <Navigate to={user.type === 'faculty' ? '/faculty' : '/student'} replace />
          ) : (
            <HomePage onLogin={handleLogin} />
          )
        } 
      />

      {/* Faculty Routes */}
      <Route
        path="/faculty/*"
        element={
          <ProtectedRoute user={user} requiredType="faculty">
            <FacultyApp user={user} setUser={setUser} onLogout={handleLogout} />
          </ProtectedRoute>
        }
      />

      {/* Student Routes */}
      <Route
        path="/student/*"
        element={
          <ProtectedRoute user={user} requiredType="student">
            <StudentApp user={user} setUser={setUser} onLogout={handleLogout} />
          </ProtectedRoute>
        }
      />

      {/* Catch all - redirect to home */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

// Faculty App Component
function FacultyApp({ user, setUser, onLogout }) {
  const navigate = useNavigate();
  const [view, setView] = useState('dashboard');
  const [currentSession, setCurrentSession] = useState(null);

  return (
    <>
      <header className="header">
        <h1 className="header-title">LAB-PULSE</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <span style={{ color: 'rgba(255,255,255,0.8)' }}>
            {user.name || user.id}
          </span>
          <button className="btn btn-outline" onClick={onLogout} style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.3)' }}>
            Logout
          </button>
        </div>
      </header>

      <div className="lab-container">
        {view === 'dashboard' && (
          <FacultyDashboard 
            user={user}
            onStartLab={() => setView('startLab')}
            onPreviousLabs={() => setView('previousLabs')}
            onSemesterReport={() => setView('semesterReport')}
            onBulkImport={() => setView('bulkImport')}
            onEditProfile={() => setView('profile')}
            onViewSession={(session) => {
              setCurrentSession(session);
              setView('session');
            }}
          />
        )}

        {view === 'profile' && (
          <FacultyProfile 
            user={user}
            onBack={() => setView('dashboard')}
            onUpdate={(updatedUser) => {
              // Update user state without logging out
              setUser(updatedUser);
              setView('dashboard');
            }}
          />
        )}

        {view === 'startLab' && (
          <StartLabForm 
            user={user}
            onBack={() => setView('dashboard')}
            onSessionCreated={(session) => {
              setCurrentSession(session);
              setView('session');
            }}
          />
        )}

        {view === 'session' && currentSession && (
          <ErrorBoundary>
            <LabSessionView 
              session={currentSession}
              user={user}
              onBack={() => {
                setView('dashboard');
                setCurrentSession(null);
              }}
              onEndSession={() => {
                setView('dashboard');
                setCurrentSession(null);
              }}
            />
          </ErrorBoundary>
        )}

        {view === 'previousLabs' && (
          <PreviousLabs 
            user={user}
            onBack={() => setView('dashboard')}
            onViewSession={(session) => {
              setCurrentSession(session);
              setView('session');
            }}
          />
        )}

        {view === 'semesterReport' && (
          <SemesterReport 
            user={user}
            onBack={() => setView('dashboard')}
          />
        )}

        {view === 'bulkImport' && (
          <BulkImportStudents 
            onBack={() => setView('dashboard')}
          />
        )}
      </div>
    </>
  );
}

// Student App Component
function StudentApp({ user, setUser, onLogout }) {
  const navigate = useNavigate();
  const [view, setView] = useState('dashboard');
  const [currentSession, setCurrentSession] = useState(null);
  const [currentSeat, setCurrentSeat] = useState(null);

  // Store current seat and session in sessionStorage for cleanup
  useEffect(() => {
    if (currentSession && currentSeat) {
      sessionStorage.setItem('labpulse_current_seat', currentSeat);
      sessionStorage.setItem('labpulse_current_session', currentSession.sessionId);
    } else {
      sessionStorage.removeItem('labpulse_current_seat');
      sessionStorage.removeItem('labpulse_current_session');
    }
  }, [currentSession, currentSeat]);

  // Cleanup on unmount or logout
  useEffect(() => {
    return () => {
      if (currentSession && currentSeat) {
        leaveSeat(currentSession.sessionId, currentSeat).catch(console.error);
      }
    };
  }, [currentSession, currentSeat]);

  const handleLeave = async () => {
    if (currentSession && currentSeat) {
      try {
        await leaveSeat(currentSession.sessionId, currentSeat);
      } catch (err) {
        console.error('Error leaving seat:', err);
      }
    }
    setCurrentSession(null);
    setCurrentSeat(null);
    setView('dashboard');
  };

  return (
    <>
      <header className="header">
        <h1 className="header-title">LAB-PULSE</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <span style={{ color: 'rgba(255,255,255,0.8)' }}>
            {user.name} ({user.sapId})
          </span>
          <button className="btn btn-outline" onClick={onLogout} style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.3)' }}>
            Logout
          </button>
        </div>
      </header>

      <div className="lab-container">
        {view === 'dashboard' && (
          <StudentDashboard 
            user={user}
            onJoinSession={(session) => {
              setCurrentSession(session);
              setView('selectSeat');
            }}
            onEditProfile={() => setView('profile')}
          />
        )}

        {view === 'profile' && (
          <StudentProfile 
            user={user}
            onBack={() => setView('dashboard')}
            onUpdate={(updatedUser) => {
              // Update user state without logging out
              setUser(updatedUser);
              setView('dashboard');
            }}
          />
        )}

        {view === 'selectSeat' && currentSession && (
          <SeatSelection 
            session={currentSession}
            user={user}
            onSeatSelected={(seatNumber) => {
              setCurrentSeat(seatNumber);
              setView('lab');
            }}
            onBack={() => {
              setCurrentSession(null);
              setView('dashboard');
            }}
          />
        )}

        {view === 'lab' && currentSession && currentSeat && (
          <ErrorBoundary>
            <StudentLabView 
              session={currentSession}
              user={user}
              seatNumber={currentSeat}
              onSwitchSeat={(newSeat) => setCurrentSeat(newSeat)}
              onLeave={handleLeave}
            />
          </ErrorBoundary>
        )}
      </div>
    </>
  );
}

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default App;
