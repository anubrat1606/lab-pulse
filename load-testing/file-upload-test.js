/**
 * Firebase Storage File Upload Load Test
 * 
 * Tests concurrent file uploads to Firebase Storage to verify:
 * - Upload bandwidth limits
 * - Concurrent upload handling
 * - Storage quota usage
 * - Upload success rates
 * 
 * WARNING: This creates real files in Firebase Storage.
 * Files will be cleaned up after the test.
 */

import { initializeApp } from 'firebase/app';
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL, deleteObject, listAll } from 'firebase/storage';
import { getDatabase, ref as dbRef, set, remove } from 'firebase/database';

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

// Test configuration
const TEST_CONFIG = {
    numStudents: parseInt(process.env.TEST_STUDENTS) || 31,  // One lab session
    filesPerStudent: parseInt(process.env.FILES_PER_STUDENT) || 2,  // Typical: 1-2 files per student
    fileSizeKB: parseInt(process.env.FILE_SIZE_KB) || 500,  // 500KB per file (typical code file)
    uploadDelay: parseInt(process.env.UPLOAD_DELAY) || 100,  // Delay between uploads (ms)
    testSessionId: 'upload-test-' + Date.now(),
    cleanupAfterTest: process.env.CLEANUP !== 'false'  // Set CLEANUP=false to keep files
};

class FileUploadSimulator {
    constructor(studentId, sessionId, config) {
        this.studentId = studentId;
        this.sapId = `UPLOADTEST${String(studentId).padStart(6, '0')}`;
        this.sessionId = sessionId;
        this.config = config;
        this.app = initializeApp(firebaseConfig, `upload-student-${studentId}`);
        this.storage = getStorage(this.app);
        this.db = getDatabase(this.app);
        this.uploadedFiles = [];
        this.metrics = {
            totalUploads: 0,
            successfulUploads: 0,
            failedUploads: 0,
            totalBytes: 0,
            totalTime: 0,
            uploadTimes: []
        };
    }

    generateTestFile(fileNumber) {
        // Generate a test file with random data
        const sizeBytes = this.config.fileSizeKB * 1024;
        const buffer = new Uint8Array(sizeBytes);
        
        // Fill with pseudo-random data (simulates code/text file)
        for (let i = 0; i < sizeBytes; i++) {
            buffer[i] = Math.floor(Math.random() * 256);
        }
        
        const blob = new Blob([buffer], { type: 'application/octet-stream' });
        const fileName = `submission_${this.sapId}_file${fileNumber}_${Date.now()}.txt`;
        
        return { blob, fileName, size: sizeBytes };
    }

    async uploadFile(fileNumber) {
        const startTime = Date.now();
        this.metrics.totalUploads++;
        
        try {
            const { blob, fileName, size } = this.generateTestFile(fileNumber);
            
            // Upload to Firebase Storage
            const path = `submissions/${this.sessionId}/${this.sapId}/${fileName}`;
            const fileRef = storageRef(this.storage, path);
            
            await uploadBytes(fileRef, blob);
            const downloadURL = await getDownloadURL(fileRef);
            
            const uploadTime = Date.now() - startTime;
            this.metrics.successfulUploads++;
            this.metrics.totalBytes += size;
            this.metrics.totalTime += uploadTime;
            this.metrics.uploadTimes.push(uploadTime);
            this.uploadedFiles.push(path);
            
            // Record submission in database
            await set(dbRef(this.db, `sessions/${this.sessionId}/seats/${this.studentId}/submissions/${fileNumber}`), {
                fileName,
                downloadURL,
                size,
                uploadedAt: Date.now(),
                uploadTime
            });
            
            console.log(`  ✓ ${this.sapId} uploaded file ${fileNumber} (${(size/1024).toFixed(1)}KB) in ${uploadTime}ms`);
            return true;
        } catch (error) {
            this.metrics.failedUploads++;
            console.error(`  ✗ ${this.sapId} failed to upload file ${fileNumber}:`, error.message);
            return false;
        }
    }

    async uploadAllFiles() {
        console.log(`📤 ${this.sapId} starting uploads (${this.config.filesPerStudent} files)...`);
        
        for (let i = 1; i <= this.config.filesPerStudent; i++) {
            await this.uploadFile(i);
            
            // Small delay between files from same student
            if (i < this.config.filesPerStudent) {
                await this.sleep(200);
            }
        }
    }

    async cleanup() {
        try {
            // Delete uploaded files
            for (const path of this.uploadedFiles) {
                try {
                    const fileRef = storageRef(this.storage, path);
                    await deleteObject(fileRef);
                } catch (err) {
                    // File might not exist, ignore
                }
            }
            
            // Remove database entries
            await remove(dbRef(this.db, `sessions/${this.sessionId}/seats/${this.studentId}/submissions`));
        } catch (error) {
            console.error(`  Error cleaning up ${this.sapId}:`, error.message);
        }
    }

    getMetrics() {
        const avgUploadTime = this.metrics.uploadTimes.length > 0 
            ? this.metrics.uploadTimes.reduce((a, b) => a + b, 0) / this.metrics.uploadTimes.length 
            : 0;
        
        return {
            sapId: this.sapId,
            ...this.metrics,
            avgUploadTime,
            totalMB: (this.metrics.totalBytes / (1024 * 1024)).toFixed(2)
        };
    }

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

class FileUploadTestOrchestrator {
    constructor(config) {
        this.config = config;
        this.students = [];
        this.metrics = {
            totalFiles: 0,
            successfulUploads: 0,
            failedUploads: 0,
            totalBytes: 0,
            totalMB: 0,
            avgUploadTime: 0,
            minUploadTime: Infinity,
            maxUploadTime: 0,
            uploadRate: 0,
            startTime: 0,
            endTime: 0,
            duration: 0
        };
    }

    async runTest() {
        console.log('🚀 Starting Firebase Storage Upload Test');
        console.log(`   Students: ${this.config.numStudents}`);
        console.log(`   Files per student: ${this.config.filesPerStudent}`);
        console.log(`   File size: ${this.config.fileSizeKB}KB`);
        console.log(`   Total files: ${this.config.numStudents * this.config.filesPerStudent}`);
        console.log(`   Total data: ${((this.config.numStudents * this.config.filesPerStudent * this.config.fileSizeKB) / 1024).toFixed(2)}MB\n`);

        this.metrics.startTime = Date.now();

        // Create students
        for (let i = 1; i <= this.config.numStudents; i++) {
            const student = new FileUploadSimulator(i, this.config.testSessionId, this.config);
            this.students.push(student);
        }

        // Simulate concurrent uploads (students upload at slightly different times)
        console.log('📤 Starting concurrent uploads...\n');
        
        const uploadPromises = this.students.map((student, index) => {
            return new Promise(async (resolve) => {
                // Stagger uploads slightly to simulate real-world behavior
                await student.sleep(index * this.config.uploadDelay);
                await student.uploadAllFiles();
                resolve();
            });
        });

        await Promise.all(uploadPromises);

        this.metrics.endTime = Date.now();
        this.metrics.duration = (this.metrics.endTime - this.metrics.startTime) / 1000;

        console.log('\n✓ All uploads completed\n');

        // Calculate metrics
        this.calculateMetrics();
        this.printReport();

        // Cleanup
        if (this.config.cleanupAfterTest) {
            console.log('\n🧹 Cleaning up test files...\n');
            await this.cleanup();
            console.log('✓ Cleanup completed\n');
        } else {
            console.log('\n⚠️  Cleanup skipped (CLEANUP=false). Files remain in Firebase Storage.\n');
        }
    }

    calculateMetrics() {
        let allUploadTimes = [];
        
        this.students.forEach(student => {
            const metrics = student.getMetrics();
            this.metrics.totalFiles += metrics.totalUploads;
            this.metrics.successfulUploads += metrics.successfulUploads;
            this.metrics.failedUploads += metrics.failedUploads;
            this.metrics.totalBytes += metrics.totalBytes;
            allUploadTimes = allUploadTimes.concat(metrics.uploadTimes);
            
            if (metrics.uploadTimes.length > 0) {
                const minTime = Math.min(...metrics.uploadTimes);
                const maxTime = Math.max(...metrics.uploadTimes);
                this.metrics.minUploadTime = Math.min(this.metrics.minUploadTime, minTime);
                this.metrics.maxUploadTime = Math.max(this.metrics.maxUploadTime, maxTime);
            }
        });

        this.metrics.totalMB = (this.metrics.totalBytes / (1024 * 1024)).toFixed(2);
        this.metrics.avgUploadTime = allUploadTimes.length > 0 
            ? (allUploadTimes.reduce((a, b) => a + b, 0) / allUploadTimes.length).toFixed(2)
            : 0;
        this.metrics.uploadRate = (this.metrics.successfulUploads / this.metrics.duration).toFixed(2);
    }

    async cleanup() {
        const cleanupPromises = this.students.map(student => student.cleanup());
        await Promise.all(cleanupPromises);
        
        // Clean up test session from database
        const app = initializeApp(firebaseConfig, 'cleanup');
        const db = getDatabase(app);
        await remove(dbRef(db, `sessions/${this.config.testSessionId}`));
    }

    printReport() {
        console.log('='.repeat(70));
        console.log('📊 FILE UPLOAD LOAD TEST REPORT');
        console.log('='.repeat(70));
        
        console.log(`\n⏱️  Test Duration: ${this.metrics.duration.toFixed(2)}s`);
        
        console.log(`\n📤 Upload Statistics:`);
        console.log(`   Total Files: ${this.metrics.totalFiles}`);
        console.log(`   Successful: ${this.metrics.successfulUploads}`);
        console.log(`   Failed: ${this.metrics.failedUploads}`);
        console.log(`   Success Rate: ${((this.metrics.successfulUploads / this.metrics.totalFiles) * 100).toFixed(2)}%`);
        
        console.log(`\n📊 Performance Metrics:`);
        console.log(`   Avg Upload Time: ${this.metrics.avgUploadTime}ms`);
        console.log(`   Min Upload Time: ${this.metrics.minUploadTime}ms`);
        console.log(`   Max Upload Time: ${this.metrics.maxUploadTime}ms`);
        console.log(`   Upload Rate: ${this.metrics.uploadRate} files/sec`);
        
        console.log(`\n💾 Data Transfer:`);
        console.log(`   Total Data: ${this.metrics.totalMB} MB`);
        console.log(`   Avg per File: ${(this.metrics.totalBytes / this.metrics.totalFiles / 1024).toFixed(2)} KB`);
        console.log(`   Bandwidth: ${(this.metrics.totalMB / this.metrics.duration).toFixed(2)} MB/sec`);
        
        console.log(`\n🎯 Firebase Storage Limits (Free Tier):`);
        console.log(`   Storage Used: ${this.metrics.totalMB} MB / 10,000 MB (10 GB)`);
        console.log(`   Storage Usage: ${((this.metrics.totalMB / 10000) * 100).toFixed(4)}%`);
        console.log(`   Bandwidth Used: ${this.metrics.totalMB} MB / 1,000 MB (1 GB/day)`);
        console.log(`   Bandwidth Usage: ${((this.metrics.totalMB / 1000) * 100).toFixed(2)}%`);
        
        // Estimate monthly usage
        const sessionsPerDay = 3;  // 3 lab sessions per day
        const daysPerMonth = 20;   // 20 working days per month
        const monthlyMB = parseFloat(this.metrics.totalMB) * sessionsPerDay * daysPerMonth;
        const monthlyGB = (monthlyMB / 1024).toFixed(2);
        
        console.log(`\n📈 Estimated Monthly Usage:`);
        console.log(`   Assuming ${sessionsPerDay} sessions/day, ${daysPerMonth} days/month:`);
        console.log(`   Monthly Storage: ${monthlyGB} GB / 10 GB`);
        console.log(`   Monthly Bandwidth: ${monthlyGB} GB / 30 GB (1 GB/day × 30 days)`);
        
        if (monthlyGB > 10) {
            console.log(`\n   ⚠️  WARNING: Estimated monthly storage exceeds free tier!`);
            console.log(`   Consider implementing file cleanup or upgrading to Blaze plan.`);
        } else {
            console.log(`\n   ✅ Estimated monthly usage within free tier limits.`);
        }
        
        console.log(`\n🎓 Recommendations:`);
        if (this.metrics.failedUploads === 0 && this.metrics.avgUploadTime < 5000) {
            console.log(`   ✅ Excellent performance - system handles concurrent uploads well`);
        } else if (this.metrics.failedUploads > 0) {
            console.log(`   ⚠️  Some uploads failed - investigate error causes`);
        } else if (this.metrics.avgUploadTime > 5000) {
            console.log(`   ⚠️  Slow upload times - consider file size limits or compression`);
        }
        
        if (monthlyGB > 8) {
            console.log(`   ⚠️  Approaching storage limits - implement file cleanup policy`);
        }
        
        console.log('\n' + '='.repeat(70) + '\n');
    }
}

// Run the test
const orchestrator = new FileUploadTestOrchestrator(TEST_CONFIG);
orchestrator.runTest().catch(console.error);
