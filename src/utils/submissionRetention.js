// ==================== SUBMISSION RETENTION SYSTEM ====================
// This module implements submission preservation with 2-hour grace period

import { ref, set, get, update, remove, increment } from 'firebase/database';
import { db } from '../firebase';

// Generate unique submission ID
const generateSubmissionId = () => {
  return `submission_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * Store submission with retention metadata
 * @param {string} sessionId - Session ID
 * @param {string} studentId - Student SAP ID
 * @param {string} seatNumber - Seat number
 * @param {object} submission - Submission data
 * @returns {Promise<string>} Submission ID
 */
export const storeSubmissionWithRetention = async (sessionId, studentId, seatNumber, submission) => {
  const submissionId = submission.submissionId || generateSubmissionId();
  const submissionData = {
    submissionId,
    fileName: submission.fileName,
    fileUrl: submission.fileUrl,
    uploadedAt: Date.now(),
    seatNumber,
    taskId: submission.taskId || null,
    studentName: submission.studentName,
    fileSize: submission.fileSize,
    fileType: submission.fileType
  };
  
  await set(
    ref(db, `sessions/${sessionId}/submissions/${studentId}/files/${submissionId}`),
    submissionData
  );
  
  await update(
    ref(db, `sessions/${sessionId}/submissions/${studentId}/metadata`),
    {
      totalSubmissions: increment(1),
      lastUpload: Date.now(),
      preservedUntilSessionEnd: true
    }
  );
  
  return submissionId;
};

/**
 * Update retention expiry on logout
 * @param {string} sessionId - Session ID
 * @param {string} studentId - Student SAP ID
 * @returns {Promise<void>}
 */
export const updateRetentionOnLogout = async (sessionId, studentId) => {
  const logoutTime = Date.now();
  const expiryTime = logoutTime + (2 * 60 * 60 * 1000);  // 2 hours
  
  await update(
    ref(db, `sessions/${sessionId}/submissions/${studentId}/metadata`),
    {
      lastLogout: logoutTime,
      retentionExpiry: expiryTime
    }
  );
};

/**
 * Restore submissions on rejoin
 * @param {string} sessionId - Session ID
 * @param {string} studentId - Student SAP ID
 * @param {string} seatNumber - Seat number
 * @returns {Promise<object>} Restored submissions
 */
export const restoreSubmissionsOnRejoin = async (sessionId, studentId, seatNumber) => {
  const snapshot = await get(ref(db, `sessions/${sessionId}/submissions/${studentId}`));
  
  if (snapshot.exists()) {
    const data = snapshot.val();
    const metadata = data.metadata || {};
    
    // Check if within grace period
    if (metadata.retentionExpiry && Date.now() < metadata.retentionExpiry) {
      // Clear expiry since student rejoined
      await update(
        ref(db, `sessions/${sessionId}/submissions/${studentId}/metadata`),
        {
          retentionExpiry: null,
          lastLogout: null,
          rejoinedAt: Date.now()
        }
      );
      
      return data.files || {};
    }
  }
  
  return {};
};

/**
 * Clean up expired submissions
 * @param {string} sessionId - Session ID
 * @returns {Promise<object>} Cleanup result
 */
export const cleanupExpiredSubmissions = async (sessionId) => {
  const snapshot = await get(ref(db, `sessions/${sessionId}/submissions`));
  if (!snapshot.exists()) return { cleaned: 0 };
  
  const submissions = snapshot.val();
  const now = Date.now();
  let cleanedCount = 0;
  
  // Get session status
  const sessionSnapshot = await get(ref(db, `sessions/${sessionId}`));
  const session = sessionSnapshot.exists() ? sessionSnapshot.val() : null;
  
  for (const [studentId, data] of Object.entries(submissions)) {
    const metadata = data.metadata || {};
    
    // Only clean up if:
    // 1. Has expiry time
    // 2. Expiry has passed
    // 3. Session is still active (ended sessions preserve all)
    if (metadata.retentionExpiry && now > metadata.retentionExpiry) {
      if (session && session.status === 'active') {
        await remove(ref(db, `sessions/${sessionId}/submissions/${studentId}`));
        cleanedCount++;
      }
    }
  }
  
  return { cleaned: cleanedCount };
};

/**
 * Get all submissions for a student
 * @param {string} sessionId - Session ID
 * @param {string} studentId - Student SAP ID
 * @returns {Promise<object>} Submissions data
 */
export const getStudentSubmissions = async (sessionId, studentId) => {
  const snapshot = await get(ref(db, `sessions/${sessionId}/submissions/${studentId}`));
  return snapshot.exists() ? snapshot.val() : { files: {}, metadata: {} };
};

/**
 * Get all submissions for a session
 * @param {string} sessionId - Session ID
 * @returns {Promise<Array>} Array of submissions
 */
export const getAllSessionSubmissions = async (sessionId) => {
  const snapshot = await get(ref(db, `sessions/${sessionId}/submissions`));
  if (!snapshot.exists()) return [];
  
  const submissions = snapshot.val();
  const result = [];
  
  for (const [studentId, data] of Object.entries(submissions)) {
    const files = data.files || {};
    const metadata = data.metadata || {};
    
    result.push({
      studentId,
      files: Object.values(files),
      totalSubmissions: metadata.totalSubmissions || 0,
      lastUpload: metadata.lastUpload
    });
  }
  
  return result;
};

/**
 * Preserve all submissions when session ends
 * @param {string} sessionId - Session ID
 * @returns {Promise<void>}
 */
export const preserveSubmissionsOnSessionEnd = async (sessionId) => {
  const snapshot = await get(ref(db, `sessions/${sessionId}/submissions`));
  if (!snapshot.exists()) return;
  
  const submissions = snapshot.val();
  
  // Clear all retention expiry times
  for (const studentId of Object.keys(submissions)) {
    await update(
      ref(db, `sessions/${sessionId}/submissions/${studentId}/metadata`),
      {
        retentionExpiry: null,
        preservedUntilSessionEnd: true,
        sessionEndedAt: Date.now()
      }
    );
  }
};
