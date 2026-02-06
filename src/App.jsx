import React, { useState, useEffect } from 'react';
import { db, ref, get, child, set, leaveSeat } from './firebase';
import HomePage from './components/HomePage';
import FacultyDashboard from './components/FacultyDashboard';
import StartLabForm from './components/StartLabForm';
import LabSessionView from './components/LabSessionView';
import PreviousLabs from './components/PreviousLabs';
import SemesterReport from './components/SemesterReport';
import StudentDashboard from './components/StudentDashboard';
import StudentProfile from './components/StudentProfile';
import SeatSelection from './components/SeatSelection';
import StudentLabView from './components/StudentLabView';
import ErrorBoundary from './components/ErrorBoundary';
import './App.css';

function App() {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('labpulse_user');
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [view, setView] = useState(() => {
    return localStorage.getItem('labpulse_view') || 'dashboard';
  });
  const [currentSession, setCurrentSession] = useState(() => {
    const savedSession = localStorage.getItem('labpulse_session');
    return savedSession ? JSON.parse(savedSession) : null;
  });
  const [currentSeat, setCurrentSeat] = useState(() => {
    return localStorage.getItem('labpulse_seat') || null;
  });

  // Persist state changes
  useEffect(() => {
    if (user) {
      localStorage.setItem('labpulse_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('labpulse_user');
    }
  }, [user]);

  useEffect(() => {
    localStorage.setItem('labpulse_view', view);
  }, [view]);

  useEffect(() => {
    if (currentSession) {
      localStorage.setItem('labpulse_session', JSON.stringify(currentSession));
    } else {
      localStorage.removeItem('labpulse_session');
    }
  }, [currentSession]);

  useEffect(() => {
    if (currentSeat) {
      localStorage.setItem('labpulse_seat', currentSeat);
    } else {
      localStorage.removeItem('labpulse_seat');
    }
  }, [currentSeat]);

  // Initialize default faculty on first load
  useEffect(() => {
    const initFaculty = async () => {
      try {
        const snapshot = await get(child(ref(db), 'faculty/6304856'));
        if (!snapshot.exists()) {
          await set(ref(db, 'faculty/6304856'), {
            id: '6304856',
            password: '123456',
            name: 'Faculty Admin',
            createdAt: Date.now()
          });
          console.log('Default faculty created');
        }
      } catch (err) {
        console.log('Firebase init:', err.message);
      }
    };
    initFaculty();
  }, []);

  // Cleanup seat on browser close/refresh for students
  useEffect(() => {
    const handleBeforeUnload = async (e) => {
      if (user?.type === 'student' && currentSession && currentSeat) {
        try {
          // Use sendBeacon for reliable cleanup on page unload
          const cleanupData = {
            sessionId: currentSession.sessionId,
            seatNumber: currentSeat
          };
          
          // Synchronous cleanup
          await leaveSeat(currentSession.sessionId, currentSeat);
        } catch (err) {
          console.error('Error cleaning up seat on unload:', err);
        }
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [user, currentSession, currentSeat]);

  const handleLogin = (userData) => {
    setUser(userData);
    setView('dashboard');
  };

  const handleLogout = async () => {
    // If student is in a session, clean up their seat
    if (user?.type === 'student' && currentSession && currentSeat) {
      try {
        await leaveSeat(currentSession.sessionId, currentSeat);
      } catch (err) {
        console.error('Error leaving seat:', err);
      }
    }
    
    setUser(null);
    setView('dashboard');
    setCurrentSession(null);
    setCurrentSeat(null);
  };

  // Show home page if not logged in
  if (!user) {
    return <HomePage onLogin={handleLogin} />;
  }

  // ==================== FACULTY VIEWS ====================
  if (user.type === 'faculty') {
    return (
      <>
        <header className="header">
          <h1 className="header-title">LAB-PULSE</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
            <span style={{ color: 'rgba(255,255,255,0.8)' }}>
              {user.name || user.id}
            </span>
            <button className="btn btn-outline" onClick={handleLogout} style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.3)' }}>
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
              onViewSession={(session) => {
                setCurrentSession(session);
                setView('session');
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
        </div>
      </>
    );
  }

  // ==================== STUDENT VIEWS ====================
  return (
    <>
      <header className="header">
        <h1 className="header-title">LAB-PULSE</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <span style={{ color: 'rgba(255,255,255,0.8)' }}>
            {user.name} ({user.sapId})
          </span>
          <button className="btn btn-outline" onClick={handleLogout} style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.3)' }}>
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
              onLeave={() => {
                setCurrentSession(null);
                setCurrentSeat(null);
                setView('dashboard');
              }}
            />
          </ErrorBoundary>
        )}
      </div>
    </>
  );
}

export default App;
