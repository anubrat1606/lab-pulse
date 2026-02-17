# Lab-Pulse Load Testing Guide

This directory contains load testing tools and scripts to test the Lab-Pulse application's performance and scalability.

## 🎯 Why Load Testing?

Your Lab-Pulse application runs on Firebase Free Tier with these critical limits:
- **100 concurrent connections** (your main bottleneck)
- 1 GB/month bandwidth
- 10 GB/month storage
- 50,000 reads/day
- 20,000 writes/day

Load testing helps you:
1. Verify you can handle 3 concurrent lab sessions (93 connections)
2. Identify performance bottlenecks before they affect users
3. Understand when you need to upgrade to Blaze plan
4. Test real-world scenarios (student logins, seat occupancy, submissions)

## 📦 Available Testing Tools

### 1. Firebase Connection Test (Recommended for Firebase limits)
**File:** `firebase-load-test.js`

Tests Firebase Realtime Database connections directly. This is the most accurate test for your use case.

**Features:**
- Simulates real student connections
- Tests seat occupancy
- Monitors real-time listeners
- Tracks connection limits
- Measures read/write operations

**Installation:**
```bash
cd load-testing
npm install
```

**Usage:**
```bash
# Light test: 50 students (safe for free tier)
npm run test:light

# Medium test: 75 students (approaching limit)
npm run test:medium

# Heavy test: 95 students (near Firebase limit - use with caution!)
npm run test:heavy
```

**What it tests:**
- Student login and session creation
- Seat occupation
- Real-time database listeners
- Activity updates
- Connection cleanup

**Output:**
```
📊 LOAD TEST REPORT
==============================================================

⏱️  Test Duration: 132.45s

👥 Connections:
   Total Attempted: 50
   Successful: 50
   Failed: 0
   Success Rate: 100.00%
   Avg Connection Time: 234.56ms

📊 Database Operations:
   Total Reads: 1,234
   Total Writes: 567
   Total Errors: 0
   Reads/sec: 9.32
   Writes/sec: 4.28

🎯 Firebase Limits (Free Tier):
   Concurrent Connections: 50 / 100
   Connection Usage: 50.00%
```

### 2. Artillery (HTTP/WebSocket Load Testing)
**File:** `artillery-config.yml`

Tests HTTP endpoints and overall web application performance.

**Installation:**
```bash
npm install -g artillery
```

**Usage:**
```bash
# Run basic test
npm run test:artillery

# Run test with HTML report
npm run test:artillery-report
```

**What it tests:**
- Homepage loading
- Student/Faculty login flows
- Session viewing
- Static asset delivery
- Response times under load

**Scenarios:**
- 40% Student login flows
- 20% Faculty login flows
- 30% Session viewing
- 10% Static asset loading

### 3. K6 (Modern Load Testing)
**File:** `k6-load-test.js`

Modern, developer-friendly load testing tool with great metrics.

**Installation (macOS):**
```bash
brew install k6
```

**Installation (Other):**
See https://k6.io/docs/getting-started/installation/

**Usage:**
```bash
npm run test:k6
```

**Test Stages:**
1. Ramp-up: 0 → 10 users (30s)
2. Ramp-up: 10 → 30 users (1m)
3. Sustained: 30 users (2m)
4. Spike: 30 → 50 users (1m)
5. Ramp-down: 50 → 0 users (30s)

## 🚀 Quick Start

### Option 1: Firebase Connection Test (Recommended First)
```bash
cd load-testing
npm install
npm run test:light
```

This will simulate 50 students connecting to your application and give you detailed Firebase metrics.

### Option 2: HTTP Load Test with Artillery
```bash
npm install -g artillery
cd load-testing
npm run test:artillery-report
```

This will test your web application's HTTP performance and generate an HTML report.

## 📊 Understanding Results

### Key Metrics to Watch

1. **Connection Success Rate**
   - Target: >95%
   - If lower: You're hitting Firebase connection limits

2. **Response Time (p95)**
   - Target: <2 seconds
   - If higher: Performance issues or overload

3. **Error Rate**
   - Target: <5%
   - If higher: System is failing under load

4. **Firebase Connection Usage**
   - Safe zone: <80 connections (80%)
   - Warning zone: 80-95 connections (80-95%)
   - Danger zone: >95 connections (>95%)

### What Different Results Mean

**✅ Good Results:**
```
Success Rate: 100%
Avg Response Time: 500ms
Error Rate: 0%
Connection Usage: 60%
```
→ System is healthy, can handle current load

**⚠️ Warning Signs:**
```
Success Rate: 95%
Avg Response Time: 1500ms
Error Rate: 3%
Connection Usage: 85%
```
→ Approaching limits, monitor closely

**❌ Critical Issues:**
```
Success Rate: 80%
Avg Response Time: 5000ms
Error Rate: 15%
Connection Usage: 98%
```
→ System overloaded, upgrade needed

## 🎓 Testing Scenarios

### Scenario 1: Single Lab Session (31 students)
```bash
# Modify firebase-load-test.js:
const TEST_CONFIG = {
    numStudents: 31,
    sessionDuration: 120000,
    rampUpTime: 10000
};
```

### Scenario 2: Three Concurrent Labs (93 students)
```bash
# This is your maximum on free tier
const TEST_CONFIG = {
    numStudents: 93,
    sessionDuration: 180000,
    rampUpTime: 30000
};
```

### Scenario 3: Peak Load Test (100 students)
```bash
# WARNING: This will max out your Firebase free tier!
const TEST_CONFIG = {
    numStudents: 100,
    sessionDuration: 60000,
    rampUpTime: 20000
};
```

## ⚠️ Important Warnings

1. **Don't run heavy tests during actual lab sessions!**
   - Load tests consume your 100 connection limit
   - Real students won't be able to connect

2. **Monitor Firebase Console**
   - Watch real-time connection count
   - Check for quota warnings
   - Monitor bandwidth usage

3. **Start Small**
   - Begin with 10-20 students
   - Gradually increase load
   - Stop if you see errors

4. **Clean Up After Tests**
   - Test data is created in Firebase
   - Remove test sessions manually if needed
   - Check `activeSessions` and `sessions` nodes

## 🔧 Customizing Tests

### Adjust Student Count
Edit `firebase-load-test.js`:
```javascript
const TEST_CONFIG = {
    numStudents: 50,  // Change this
    // ...
};
```

### Adjust Test Duration
```javascript
const TEST_CONFIG = {
    sessionDuration: 120000,  // 2 minutes in milliseconds
    // ...
};
```

### Adjust Ramp-Up Speed
```javascript
const TEST_CONFIG = {
    rampUpTime: 10000,  // 10 seconds to connect all students
    // ...
};
```

## 📈 Interpreting Firebase Metrics

### Connection Metrics
- **Connection Time**: How long it takes to establish a connection
  - Good: <500ms
  - Acceptable: 500-1000ms
  - Poor: >1000ms

### Database Operations
- **Reads/sec**: Number of database reads per second
  - Monitor against 50,000/day limit (≈0.58/sec average)
  
- **Writes/sec**: Number of database writes per second
  - Monitor against 20,000/day limit (≈0.23/sec average)

### Real-Time Performance
- **Listener Updates**: How fast real-time updates propagate
  - Good: <100ms
  - Acceptable: 100-500ms
  - Poor: >500ms

## 🎯 Recommended Testing Schedule

### Before Deployment
1. Run light test (50 students)
2. Run medium test (75 students)
3. Run scenario test (93 students - 3 labs)

### Weekly Monitoring
1. Run light test to establish baseline
2. Compare metrics week-over-week
3. Watch for performance degradation

### Before Major Updates
1. Run full test suite
2. Compare before/after metrics
3. Ensure no performance regression

## 🆘 Troubleshooting

### "Connection refused" errors
- You've hit the 100 connection limit
- Reduce `numStudents` in test config
- Wait for existing connections to close

### "Permission denied" errors
- Check Firebase security rules
- Ensure test has proper authentication
- Verify database URL is correct

### High error rates
- Firebase may be throttling requests
- Reduce load or increase ramp-up time
- Check Firebase console for quota warnings

### Slow response times
- Network latency to Firebase servers
- Database indexes may be needed
- Consider upgrading to Blaze plan

## 📚 Additional Resources

- [Firebase Realtime Database Limits](https://firebase.google.com/docs/database/usage/limits)
- [Artillery Documentation](https://www.artillery.io/docs)
- [K6 Documentation](https://k6.io/docs/)
- [Load Testing Best Practices](https://www.artillery.io/docs/guides/guides/load-testing-best-practices)

## 🎓 Next Steps

After running load tests:

1. **Document Baseline Performance**
   - Save test results
   - Note acceptable thresholds
   - Track over time

2. **Plan for Scale**
   - Know when to upgrade to Blaze plan
   - Understand cost implications
   - Plan lab scheduling to stay under limits

3. **Optimize Performance**
   - Add database indexes if needed
   - Optimize real-time listeners
   - Reduce unnecessary reads/writes

4. **Set Up Monitoring**
   - Firebase console alerts
   - Regular load testing
   - Performance tracking
