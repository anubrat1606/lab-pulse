/**
 * Firebase Connection Monitor
 * 
 * This script monitors your Firebase Realtime Database connections in real-time.
 * Useful for watching connection count during load tests or production usage.
 * 
 * Usage: node monitor-firebase.js
 */

import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue, get } from 'firebase/database';

const firebaseConfig = {
    apiKey: "AIzaSyBXYCyp0zBMvjBGEkDxnbhnIutWl2TLGL4",
    authDomain: "nmims-labpulse.firebaseapp.com",
    projectId: "nmims-labpulse",
    storageBucket: "nmims-labpulse.firebasestorage.app",
    messagingSenderId: "1020040447173",
    appId: "1:1020040447173:web:5bb211e111535d698e5cac",
    measurementId: "G-7YEQVNNBBM",
    databaseURL: "https://nmims-labpulse-default-rtdb.firebaseio.com"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

console.log('\n🔍 Firebase Connection Monitor');
console.log('================================\n');
console.log('Monitoring active connections...');
console.log('Press Ctrl+C to stop\n');

let lastUpdate = Date.now();

// Monitor active sessions
const activeSessionsRef = ref(db, 'activeSessions');
onValue(activeSessionsRef, (snapshot) => {
    const now = Date.now();
    const timeSinceLastUpdate = now - lastUpdate;
    lastUpdate = now;

    const activeSessions = snapshot.exists() ? snapshot.val() : {};
    const connectionCount = Object.keys(activeSessions).length;
    const percentage = ((connectionCount / 100) * 100).toFixed(1);
    
    // Clear console and show updated stats
    console.clear();
    console.log('\n🔍 Firebase Connection Monitor');
    console.log('================================\n');
    console.log(`⏰ Last Update: ${new Date().toLocaleTimeString()}`);
    console.log(`🔄 Update Interval: ${timeSinceLastUpdate}ms\n`);
    
    console.log('📊 Connection Status:');
    console.log(`   Active Connections: ${connectionCount} / 100`);
    console.log(`   Usage: ${percentage}%`);
    console.log(`   Available: ${100 - connectionCount}\n`);
    
    // Visual bar
    const barLength = 50;
    const filledLength = Math.round((connectionCount / 100) * barLength);
    const emptyLength = barLength - filledLength;
    const bar = '█'.repeat(filledLength) + '░'.repeat(emptyLength);
    
    let color = '\x1b[32m'; // Green
    if (connectionCount >= 90) color = '\x1b[31m'; // Red
    else if (connectionCount >= 80) color = '\x1b[33m'; // Yellow
    
    console.log(`   ${color}${bar}\x1b[0m ${percentage}%\n`);
    
    // Status indicator
    if (connectionCount >= 95) {
        console.log('   🔴 CRITICAL: Near connection limit!');
    } else if (connectionCount >= 80) {
        console.log('   🟡 WARNING: High connection usage');
    } else if (connectionCount >= 60) {
        console.log('   🟢 GOOD: Moderate usage');
    } else {
        console.log('   🟢 EXCELLENT: Low usage');
    }
    
    console.log('\n👥 Active Users:');
    
    // Group by user type
    const students = [];
    const faculty = [];
    
    Object.entries(activeSessions).forEach(([userId, session]) => {
        if (session.userType === 'student') {
            students.push(userId);
        } else if (session.userType === 'faculty') {
            faculty.push(userId);
        }
    });
    
    console.log(`   Students: ${students.length}`);
    console.log(`   Faculty: ${faculty.length}`);
    
    // Show recent connections (last 5)
    const recentSessions = Object.entries(activeSessions)
        .sort((a, b) => b[1].loginTime - a[1].loginTime)
        .slice(0, 5);
    
    if (recentSessions.length > 0) {
        console.log('\n📝 Recent Connections:');
        recentSessions.forEach(([userId, session]) => {
            const loginTime = new Date(session.loginTime).toLocaleTimeString();
            const userType = session.userType === 'student' ? '👨‍🎓' : '👨‍🏫';
            console.log(`   ${userType} ${userId} - ${loginTime}`);
        });
    }
    
    console.log('\n================================');
    console.log('Press Ctrl+C to stop monitoring');
});

// Also monitor active lab sessions
const sessionsRef = ref(db, 'sessions');
onValue(sessionsRef, async (snapshot) => {
    if (snapshot.exists()) {
        const sessions = snapshot.val();
        const activeSessions = Object.values(sessions).filter(s => s.status === 'active');
        
        if (activeSessions.length > 0) {
            console.log('\n🔬 Active Lab Sessions:');
            activeSessions.forEach(session => {
                const occupiedSeats = session.seats ? 
                    Object.values(session.seats).filter(s => s.status === 'occupied').length : 0;
                console.log(`   ${session.title} - ${occupiedSeats} students`);
            });
        }
    }
});

// Handle graceful shutdown
process.on('SIGINT', () => {
    console.log('\n\n👋 Monitoring stopped');
    process.exit(0);
});
