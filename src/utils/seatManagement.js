// ==================== SEAT MANAGEMENT WITH RETRY LOGIC ====================
// This module implements reliable seat occupation and release with retry mechanisms

import { ref, get, update, runTransaction, onDisconnect } from 'firebase/database';
import { db } from '../firebase';
import { recordEntry, recordExit } from './attendanceTracking';

/**
 * Occupy seat with attendance tracking
 * @param {string} sessionId - Session ID
 * @param {string} seatNumber - Seat number
 * @param {object} studentData - Student data
 * @returns {Promise<object>} Result with success and entryId
 */
export const occupySeatWithTracking = async (sessionId, seatNumber, studentData) => {
  const seatRef = ref(db, `sessions/${sessionId}/seats/${seatNumber}`);
  
  // Transaction to ensure atomicity
  const result = await runTransaction(seatRef, (currentData) => {
    if (currentData && currentData.studentId && currentData.studentId !== studentData.sapId) {
      return; // Abort - seat occupied by someone else
    }
    
    return {
      status: 'occupied',
      studentId: studentData.sapId,
      studentName: studentData.name,
      occupiedAt: Date.now(),
      currentEntryId: null,  // Will be set after attendance record
      releaseAttempts: 0,
      lastReleaseAttempt: null,
      submissions: currentData?.submissions || {},
      taskSubmissions: currentData?.taskSubmissions || {},
      isSharing: currentData?.isSharing || false
    };
  });
  
  if (!result.committed) {
    throw new Error('Seat is already occupied');
  }
  
  // Record attendance entry
  const entryId = await recordEntry(sessionId, studentData.sapId, studentData, seatNumber);
  
  // Update seat with entry ID
  await update(seatRef, { currentEntryId: entryId });
  
  // Setup disconnect handler
  const disconnectRef = onDisconnect(seatRef);
  await disconnectRef.update({
    disconnectedAt: Date.now(),
    needsRelease: true
  });
  
  return { success: true, entryId };
};

/**
 * Release seat with retry logic
 * @param {string} sessionId - Session ID
 * @param {string} seatNumber - Seat number
 * @param {number} maxRetries - Maximum retry attempts (default 3)
 * @returns {Promise<object>} Result with success status
 */
export const releaseSeatWithRetry = async (sessionId, seatNumber, maxRetries = 3) => {
  const seatRef = ref(db, `sessions/${sessionId}/seats/${seatNumber}`);
  let attempts = 0;
  let lastError = null;
  
  while (attempts < maxRetries) {
    try {
      // Get current seat data
      const snapshot = await get(seatRef);
      if (!snapshot.exists()) {
        return { success: true, message: 'Seat already empty' };
      }
      
      const seatData = snapshot.val();
      const studentId = seatData.studentId;
      const entryId = seatData.currentEntryId;
      
      // Record exit in attendance
      if (studentId && entryId) {
        await recordExit(sessionId, studentId, entryId);
      }
      
      // Cancel disconnect handler
      const disconnectRef = onDisconnect(seatRef);
      await disconnectRef.cancel();
      
      // Clear seat
      await update(seatRef, {
        status: 'empty',
        studentId: null,
        studentName: null,
        occupiedAt: null,
        currentEntryId: null,
        releaseAttempts: 0,
        lastReleaseAttempt: null,
        disconnectedAt: null,
        needsRelease: false,
        isSharing: false
        // Preserve submissions and taskSubmissions
      });
      
      // Verify seat is empty
      const verifySnapshot = await get(seatRef);
      const verifiedData = verifySnapshot.val();
      
      if (verifiedData.status === 'empty' && verifiedData.studentId === null) {
        return { success: true, attempts: attempts + 1 };
      } else {
        throw new Error('Seat release verification failed');
      }
      
    } catch (error) {
      attempts++;
      lastError = error;
      
      // Update retry counter
      await update(seatRef, {
        releaseAttempts: attempts,
        lastReleaseAttempt: Date.now()
      });
      
      // Wait before retry (exponential backoff)
      if (attempts < maxRetries) {
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempts) * 1000));
      }
    }
  }
  
  // All retries failed
  console.error(`Failed to release seat ${seatNumber} after ${maxRetries} attempts:`, lastError);
  return { success: false, attempts, error: lastError.message };
};

/**
 * Handle disconnection with delayed release
 * @param {string} sessionId - Session ID
 * @param {string} seatNumber - Seat number
 * @returns {Promise<void>}
 */
export const handleDisconnection = async (sessionId, seatNumber) => {
  // Wait 30 seconds for reconnection
  await new Promise(resolve => setTimeout(resolve, 30000));
  
  // Check if student reconnected
  const snapshot = await get(ref(db, `sessions/${sessionId}/seats/${seatNumber}`));
  if (snapshot.exists()) {
    const seatData = snapshot.val();
    
    // If still marked as needing release, proceed with release
    if (seatData.needsRelease) {
      await releaseSeatWithRetry(sessionId, seatNumber);
    }
  }
};

/**
 * Get student's active session
 * @param {string} studentId - Student SAP ID
 * @returns {Promise<object|null>} Active session info or null
 */
export const getStudentActiveSession = async (studentId) => {
  const sessionsSnapshot = await get(ref(db, 'sessions'));
  if (!sessionsSnapshot.exists()) return null;
  
  const sessions = sessionsSnapshot.val();
  for (const sessionId in sessions) {
    const session = sessions[sessionId];
    if (session.status === 'active' && session.seats) {
      for (const seatNum in session.seats) {
        const seat = session.seats[seatNum];
        if (seat.studentId === studentId) {
          return {
            sessionId,
            seatNumber: seatNum,
            sessionTitle: session.title
          };
        }
      }
    }
  }
  return null;
};
