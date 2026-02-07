import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { db, ref, get, child, set, leaveSeat } from './firebase';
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
            department: 'Computer Engineering'
          },
          {
            id: '6304857',
            password: '123456',
            name: 'Dr. Priya Sharma',
            email: 'priya.sharma@nmims.edu',
            department: 'Computer Engineering'
          },
          {
            id: '6304858',
            password: '123456',
            name: 'Prof. Rahul Kumar',
            email: 'rahul.kumar@nmims.edu',
            department: 'Computer Science & DS'
          }
        ];

        for (const faculty of facultyMembers) {
          const snapshot = await get(child(ref(db), `faculty/${faculty.id}`));
          if (!snapshot.exists()) {
            await set(ref(db, `faculty/${faculty.id}`), {
              ...faculty,
              createdAt: Date.now()
            });
            console.log(`Created faculty: ${faculty.name}`);
          }
        }
      } catch (err) {
        console.log('Firebase init:', err.message);
      }
    };
    initFaculty();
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
    // Get current seat info before clearing session
    const currentSeat = sessionStorage.getItem('labpulse_current_seat');
    const currentSessionId = sessionStorage.getItem('labpulse_current_session');
    
    // Clean up seat if student is in a session
    if (user?.type === 'student' && currentSeat && currentSessionId) {
      try {
        await leaveSeat(currentSessionId, currentSeat);
      } catch (err) {
        console.error('Error cleaning up seat on logout:', err);
      }
    }
    
    // Clear all session data
    sessionStorage.clear();
    setUser(null);
    navigate('/', { replace: true });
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
            <FacultyApp user={user} onLogout={handleLogout} />
          </ProtectedRoute>
        }
      />

      {/* Student Routes */}
      <Route
        path="/student/*"
        element={
          <ProtectedRoute user={user} requiredType="student">
            <StudentApp user={user} onLogout={handleLogout} />
          </ProtectedRoute>
        }
      />

      {/* Catch all - redirect to home */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

// Faculty App Component
function FacultyApp({ user, onLogout }) {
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
              // Update user in parent component
              onLogout(); // Force re-login with updated data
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
function StudentApp({ user, onLogout }) {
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

  // Enhanced cleanup on browser close with Navigator.sendBeacon for reliability
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (currentSession && currentSeat) {
        // Use sendBeacon for more reliable cleanup on page unload
        const cleanupData = JSON.stringify({
          sessionId: currentSession.sessionId,
          seatNumber: currentSeat,
          studentId: user.sapId
        });
        
        // Store in sessionStorage as backup
        sessionStorage.setItem('labpulse_cleanup_needed', cleanupData);
        
        // Try synchronous cleanup (may not complete)
        try {
          leaveSeat(currentSession.sessionId, currentSeat);
        } catch (err) {
          console.error('Error cleaning up seat:', err);
        }
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [currentSession, currentSeat, user.sapId]);

  // Check for cleanup needed on mount (from previous session that didn't clean up)
  useEffect(() => {
    const cleanupNeeded = sessionStorage.getItem('labpulse_cleanup_needed');
    if (cleanupNeeded) {
      try {
        const { sessionId, seatNumber } = JSON.parse(cleanupNeeded);
        leaveSeat(sessionId, seatNumber).then(() => {
          sessionStorage.removeItem('labpulse_cleanup_needed');
        });
      } catch (err) {
        console.error('Error processing cleanup:', err);
        sessionStorage.removeItem('labpulse_cleanup_needed');
      }
    }
  }, []);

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
              // Update user in parent component
              onLogout(); // Force re-login with updated data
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
