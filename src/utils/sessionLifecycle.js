// ==================== SESSION LIFECYCLE MANAGEMENT ====================
// This module implements automatic session expiration and health monitoring

import { ref, get, update, remove, set, increment } from 'firebase/database';
import { db } from '../firebase';
import { releaseSeatWithRetry } from './seatManagement';
import { preserveSubmissionsOnSessionEnd } from './submissionRetention';

/**
 * Check and auto-end sessions
 * @returns {Promise<object>} Result with count of ended sessions
 */
export const checkAndAutoEndSessions = async () => {
  const snapshot = await get(ref(db, 'sessions'));
  if (!snapshot.exists()) return { ended: 0 };
  
  const sessions = snapshot.val();
  const now = new Date();
  let endedCount = 0;
  
  for (const [sessionId, session] of Object.entries(sessions)) {
    if (session.status !== 'active') continue;
    if (!session.endTime) continue;
    
    // Parse end time
    const [endHour, endMinute] = session.endTime.split(':').map(Number);
    const endDateTime = new Date(session.createdAt);
    endDateTime.setHours(endHour, endMinute, 0, 0);
    
    // Check if past end time
    if (now >= endDateTime) {
      await autoEndSession(sessionId);
      endedCount++;
    }
  }
  
  return { ended: endedCount };
};

/**
 * Auto-end a session
 * @param {string} sessionId - Session ID
 * @returns {Promise<void>}
 */
export const autoEndSession = async (sessionId) => {
  const sessionSnapshot = await get(ref(db, `sessions/${sessionId}`));
  if (!sessionSnapshot.exists()) return;
  
  const session = sessionSnapshot.val();
  if (session.status !== 'active') return;
  
  // Get all occupied seats
  const seats = session.seats || {};
  const occupiedSeats = Object.entries(seats).filter(([_, seat]) => seat.studentId);
  
  // Release all seats and record exits
  for (const [seatNumber, seat] of occupiedSeats) {
    await releaseSeatWithRetry(sessionId, seatNumber);
  }
  
  // Preserve all submissions
  await preserveSubmissionsOnSessionEnd(sessionId);
  
  // Update session status
  await update(ref(db, `sessions/${sessionId}`), {
    status: 'ended',
    endedAt: Date.now(),
    autoEnded: true
  });
  
  // Remove from active lab sessions
  if (session.labId) {
    await remove(ref(db, `activeLabSessions/${session.labId}`));
  }
  
  console.log(`Auto-ended session ${sessionId} at ${new Date().toISOString()}`);
};

/**
 * Start periodic session timeout monitor (runs every 60 seconds)
 * @returns {number} Interval ID
 */
export const startSessionTimeoutMonitor = () => {
  return setInterval(async () => {
    try {
      const result = await checkAndAutoEndSessions();
      if (result.ended > 0) {
        console.log(`Auto-ended ${result.ended} session(s)`);
      }
    } catch (error) {
      console.error('Error in session timeout monitor:', error);
    }
  }, 60000);  // 60 seconds
};

/**
 * Calculate hours overdue
 * @param {object} session - Session object
 * @param {number} now - Current timestamp
 * @returns {number} Hours overdue
 */
export const calculateHoursOverdue = (session, now) => {
  if (!session.endTime || !session.createdAt) return 0;
  
  const [endHour, endMinute] = session.endTime.split(':').map(Number);
  const endDateTime = new Date(session.createdAt);
  endDateTime.setHours(endHour, endMinute, 0, 0);
  
  const overdueMs = now - endDateTime.getTime();
  return overdueMs > 0 ? overdueMs / (1000 * 60 * 60) : 0;
};

/**
 * Run health check
 * @returns {Promise<object>} Health check result
 */
export const runHealthCheck = async () => {
  const snapshot = await get(ref(db, 'sessions'));
  if (!snapshot.exists()) return { checked: 0, stale: 0, warnings: 0 };
  
  const sessions = snapshot.val();
  const now = Date.now();
  let checkedCount = 0;
  let staleCount = 0;
  let warningCount = 0;
  
  for (const [sessionId, session] of Object.entries(sessions)) {
    if (session.status !== 'active') continue;
    
    checkedCount++;
    const hoursOverdue = calculateHoursOverdue(session, now);
    
    if (hoursOverdue >= 12) {
      // Stale session - cleanup
      await cleanupStaleSession(sessionId, hoursOverdue);
      staleCount++;
    } else if (hoursOverdue >= 10) {
      // Warning - approaching staleness
      await markSessionWarning(sessionId, hoursOverdue);
      warningCount++;
    } else {
      // Healthy
      await updateHealthStatus(sessionId, 'healthy', hoursOverdue);
    }
  }
  
  return { checked: checkedCount, stale: staleCount, warnings: warningCount };
};

/**
 * Cleanup stale session
 * @param {string} sessionId - Session ID
 * @param {number} hoursOverdue - Hours overdue
 * @returns {Promise<void>}
 */
export const cleanupStaleSession = async (sessionId, hoursOverdue) => {
  const sessionSnapshot = await get(ref(db, `sessions/${sessionId}`));
  if (!sessionSnapshot.exists()) return;
  
  const session = sessionSnapshot.val();
  
  // Release all seats
  const seats = session.seats || {};
  const occupiedSeats = Object.entries(seats).filter(([_, seat]) => seat.studentId);
  
  for (const [seatNumber, _] of occupiedSeats) {
    await releaseSeatWithRetry(sessionId, seatNumber);
  }
  
  // Preserve submissions
  await preserveSubmissionsOnSessionEnd(sessionId);
  
  // End session
  await update(ref(db, `sessions/${sessionId}`), {
    status: 'ended',
    endedAt: Date.now(),
    cleanedUp: true,
    cleanupReason: `Stale session: ${hoursOverdue.toFixed(1)} hours overdue`
  });
  
  // Remove from active lab sessions
  if (session.labId) {
    await remove(ref(db, `activeLabSessions/${session.labId}`));
  }
  
  // Log cleanup
  await logHealthAction({
    action: 'stale_session_cleanup',
    sessionId,
    reason: `${hoursOverdue.toFixed(1)} hours past end time`,
    seatsReleased: occupiedSeats.length
  });
  
  // Update health status
  await update(ref(db, `sessionHealth/${sessionId}`), {
    status: 'stale',
    hoursOverdue,
    lastCleanup: Date.now(),
    cleanupAttempts: increment(1)
  });
};

/**
 * Mark session with warning
 * @param {string} sessionId - Session ID
 * @param {number} hoursOverdue - Hours overdue
 * @returns {Promise<void>}
 */
export const markSessionWarning = async (sessionId, hoursOverdue) => {
  await update(ref(db, `sessionHealth/${sessionId}`), {
    status: 'warning',
    hoursOverdue,
    lastCheck: Date.now()
  });
};

/**
 * Update health status
 * @param {string} sessionId - Session ID
 * @param {string} status - Health status
 * @param {number} hoursOverdue - Hours overdue
 * @returns {Promise<void>}
 */
export const updateHealthStatus = async (sessionId, status, hoursOverdue) => {
  await update(ref(db, `sessionHealth/${sessionId}`), {
    status,
    hoursOverdue,
    lastCheck: Date.now()
  });
};

/**
 * Log health action
 * @param {object} logData - Log data
 * @returns {Promise<void>}
 */
export const logHealthAction = async (logData) => {
  const logId = `log_${Date.now()}`;
  await set(ref(db, `healthLogs/${logId}`), {
    ...logData,
    timestamp: Date.now()
  });
};

/**
 * Start periodic health monitor (runs every 6 hours)
 * @returns {number} Interval ID
 */
export const startHealthMonitor = () => {
  return setInterval(async () => {
    try {
      const result = await runHealthCheck();
      console.log(`Health check: ${result.checked} checked, ${result.stale} cleaned, ${result.warnings} warnings`);
    } catch (error) {
      console.error('Error in health monitor:', error);
    }
  }, 6 * 60 * 60 * 1000);  // 6 hours
};

/**
 * Get session health status
 * @param {string} sessionId - Session ID
 * @returns {Promise<object|null>} Health status
 */
export const getSessionHealth = async (sessionId) => {
  const snapshot = await get(ref(db, `sessionHealth/${sessionId}`));
  return snapshot.exists() ? snapshot.val() : null;
};
