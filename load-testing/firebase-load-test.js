/**
 * Firebase Realtime Database Load Testing Script
 * 
 * This script simulates multiple students connecting to a lab session
 * to test Firebase connection limits and real-time performance.
 * 
 * WARNING: This will create real connections to your Firebase database.
 * Use with caution and monitor your Firebase console.
 */

import { initializeApp } from 'firebase/app';
import { getDatabase, ref, set, get, onValue, push } from 'firebase/database';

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

// Test configuration (can be overridden with environment variables)
const TEST_CONFIG = {
    numStudents: parseInt(process.env.TEST_STUDENTS) || 50,           // Number of concurrent students to simulate
    sessionDuration: parseInt(process.env.TEST_DURATION) || 120000,   // How long to keep connections open (2 minutes)
    rampUpTime: parseInt(process.env.TEST_RAMPUP) || 10000,          // Time to gradually add all students (10 seconds)
    testSessionId: 'load-test-session-' + Date.now()
};

class LoadTestStudent {
    constructor(id, sessionId) {
        this.id = id;
        this.sapId = `LOADTEST${String(id).padStart(6, '0')}`;
        this.sessionId = sessionId;
        this.app = initializeApp(firebaseConfig, `student-${id}`);
        this.db = getDatabase(this.app);
        this.connected = false;
        this.listeners = [];
        this.metrics = {
            connectionTime: 0,
            readCount: 0,
            writeCount: 0,
            errors: 0
        };
    }

    async connect() {
        const startTime = Date.now();
        try {
            // Create active session
            await set(ref(this.db, `activeSessions/${this.sapId}`), {
                userId: this.sapId,
                userType: 'student',
                sessionToken: `token-${this.id}`,
                loginTime: Date.now(),
                lastActive: Date.now()
            });

            this.metrics.writeCount++;
            this.connected = true;
            this.metrics.connectionTime = Date.now() - startTime;
            
            console.log(`✓ Student ${this.sapId} connected in ${this.metrics.connectionTime}ms`);
            return true;
        } catch (error) {
            this.metrics.errors++;
            console.error(`✗ Student ${this.sapId} failed to connect:`, error.message);
            return false;
        }
    }

    async occupySeat(seatNumber) {
        try {
            const seatRef = ref(this.db, `sessions/${this.sessionId}/seats/${seatNumber}`);
            await set(seatRef, {
                status: 'occupied',
                studentId: this.sapId,
                studentName: `Load Test Student ${this.id}`,
                occupiedAt: Date.now(),
                submissions: {},
                taskSubmissions: {},
                isSharing: false
            });

            this.metrics.writeCount++;
            console.log(`  Student ${this.sapId} occupied seat ${seatNumber}`);
            return true;
        } catch (error) {
            this.metrics.errors++;
            console.error(`  Student ${this.sapId} failed to occupy seat:`, error.message);
            return false;
        }
    }

    subscribeToSession() {
        const sessionRef = ref(this.db, `sessions/${this.sessionId}`);
        const unsubscribe = onValue(sessionRef, (snapshot) => {
            this.metrics.readCount++;
            if (snapshot.exists()) {
                // Simulate processing session data
                const data = snapshot.val();
            }
        }, (error) => {
            this.metrics.errors++;
            console.error(`  Student ${this.sapId} listener error:`, error.message);
        });

        this.listeners.push(unsubscribe);
    }

    async updateActivity() {
        try {
            await set(ref(this.db, `activeSessions/${this.sapId}/lastActive`), Date.now());
            this.metrics.writeCount++;
        } catch (error) {
            this.metrics.errors++;
        }
    }

    async disconnect() {
        try {
            // Unsubscribe from all listeners
            this.listeners.forEach(unsubscribe => unsubscribe());
            
            // Remove active session
            await set(ref(this.db, `activeSessions/${this.sapId}`), null);
            this.metrics.writeCount++;
            
            console.log(`  Student ${this.sapId} disconnected`);
        } catch (error) {
            this.metrics.errors++;
            console.error(`  Student ${this.sapId} disconnect error:`, error.message);
        }
    }

    getMetrics() {
        return {
            sapId: this.sapId,
            ...this.metrics
        };
    }
}

class LoadTestOrchestrator {
    constructor(config) {
        this.config = config;
        this.students = [];
        this.metrics = {
            totalConnections: 0,
            successfulConnections: 0,
            failedConnections: 0,
            totalReads: 0,
            totalWrites: 0,
            totalErrors: 0,
            avgConnectionTime: 0,
            startTime: 0,
            endTime: 0
        };
    }

    async setupTestSession() {
        console.log('\n📋 Setting up test session...');
        const app = initializeApp(firebaseConfig, 'orchestrator');
        const db = getDatabase(app);

        const sessionRef = ref(db, `sessions/${this.config.testSessionId}`);
        await set(sessionRef, {
            sessionId: this.config.testSessionId,
            title: 'Load Test Session',
            subject: 'Load Testing',
            facultyId: '6304856',
            facultyName: 'Load Test Faculty',
            status: 'active',
            createdAt: Date.now(),
            seats: {},
            year: '2024',
            semester: '1',
            division: 'A',
            section: '1',
            labId: 'Lab1'
        });

        console.log(`✓ Test session created: ${this.config.testSessionId}\n`);
    }

    async runTest() {
        console.log('🚀 Starting Firebase Load Test');
        console.log(`   Students: ${this.config.numStudents}`);
        console.log(`   Duration: ${this.config.sessionDuration / 1000}s`);
        console.log(`   Ramp-up: ${this.config.rampUpTime / 1000}s\n`);

        this.metrics.startTime = Date.now();

        // Setup test session
        await this.setupTestSession();

        // Calculate delay between student connections
        const delayBetweenStudents = this.config.rampUpTime / this.config.numStudents;

        // Create and connect students gradually
        console.log('👥 Connecting students...\n');
        for (let i = 0; i < this.config.numStudents; i++) {
            const student = new LoadTestStudent(i + 1, this.config.testSessionId);
            this.students.push(student);

            // Connect student
            const connected = await student.connect();
            this.metrics.totalConnections++;
            
            if (connected) {
                this.metrics.successfulConnections++;
                
                // Occupy a seat
                await student.occupySeat(i + 1);
                
                // Subscribe to session updates
                student.subscribeToSession();
                
                // Start periodic activity updates
                const activityInterval = setInterval(() => {
                    student.updateActivity();
                }, 30000); // Every 30 seconds

                // Store interval for cleanup
                student.activityInterval = activityInterval;
            } else {
                this.metrics.failedConnections++;
            }

            // Wait before connecting next student
            await this.sleep(delayBetweenStudents);
        }

        console.log(`\n✓ All students connected. Maintaining load for ${this.config.sessionDuration / 1000}s...\n`);

        // Keep connections alive for test duration
        await this.sleep(this.config.sessionDuration);

        // Disconnect all students
        console.log('\n🔌 Disconnecting students...\n');
        for (const student of this.students) {
            if (student.activityInterval) {
                clearInterval(student.activityInterval);
            }
            await student.disconnect();
        }

        this.metrics.endTime = Date.now();
        this.calculateMetrics();
        this.printReport();
    }

    calculateMetrics() {
        let totalConnectionTime = 0;
        
        this.students.forEach(student => {
            const metrics = student.getMetrics();
            totalConnectionTime += metrics.connectionTime;
            this.metrics.totalReads += metrics.readCount;
            this.metrics.totalWrites += metrics.writeCount;
            this.metrics.totalErrors += metrics.errors;
        });

        this.metrics.avgConnectionTime = totalConnectionTime / this.students.length;
    }

    printReport() {
        const duration = (this.metrics.endTime - this.metrics.startTime) / 1000;
        
        console.log('\n' + '='.repeat(60));
        console.log('📊 LOAD TEST REPORT');
        console.log('='.repeat(60));
        console.log(`\n⏱️  Test Duration: ${duration.toFixed(2)}s`);
        console.log(`\n👥 Connections:`);
        console.log(`   Total Attempted: ${this.metrics.totalConnections}`);
        console.log(`   Successful: ${this.metrics.successfulConnections}`);
        console.log(`   Failed: ${this.metrics.failedConnections}`);
        console.log(`   Success Rate: ${((this.metrics.successfulConnections / this.metrics.totalConnections) * 100).toFixed(2)}%`);
        console.log(`   Avg Connection Time: ${this.metrics.avgConnectionTime.toFixed(2)}ms`);
        
        console.log(`\n📊 Database Operations:`);
        console.log(`   Total Reads: ${this.metrics.totalReads}`);
        console.log(`   Total Writes: ${this.metrics.totalWrites}`);
        console.log(`   Total Errors: ${this.metrics.totalErrors}`);
        console.log(`   Reads/sec: ${(this.metrics.totalReads / duration).toFixed(2)}`);
        console.log(`   Writes/sec: ${(this.metrics.totalWrites / duration).toFixed(2)}`);
        
        console.log(`\n🎯 Firebase Limits (Free Tier):`);
        console.log(`   Concurrent Connections: ${this.metrics.successfulConnections} / 100`);
        console.log(`   Connection Usage: ${((this.metrics.successfulConnections / 100) * 100).toFixed(2)}%`);
        
        if (this.metrics.successfulConnections >= 90) {
            console.log(`\n⚠️  WARNING: Approaching Firebase connection limit!`);
        }
        
        if (this.metrics.failedConnections > 0) {
            console.log(`\n❌ ${this.metrics.failedConnections} connections failed - you may have hit Firebase limits`);
        }
        
        console.log('\n' + '='.repeat(60) + '\n');
    }

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Run the test
const orchestrator = new LoadTestOrchestrator(TEST_CONFIG);
orchestrator.runTest().catch(console.error);
