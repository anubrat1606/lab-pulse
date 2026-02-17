# Lab-Pulse Load Testing - Quick Start Guide

## 🎯 What is Load Testing?

Load testing simulates multiple users accessing your application simultaneously to:
- Verify your system can handle expected traffic
- Identify performance bottlenecks
- Test Firebase connection limits (100 concurrent on free tier)
- Ensure 3 concurrent lab sessions work smoothly

## 🚀 Quick Start (3 Steps)

### Step 1: Navigate to Load Testing Directory
```bash
cd lab-pulse-main/load-testing
```

### Step 2: Install Dependencies
```bash
npm install
```

### Step 3: Run Your First Test
```bash
./run-test.sh
```

Or run directly:
```bash
npm run test:light
```

## 📊 What Gets Tested

### Firebase Connection Test
- ✅ Student login and authentication
- ✅ Seat occupation in lab sessions
- ✅ Real-time database listeners
- ✅ Activity updates (keep-alive)
- ✅ Connection cleanup on logout
- ✅ Firebase connection limit monitoring

### Expected Results (50 Students)
```
📊 LOAD TEST REPORT
==============================================================

⏱️  Test Duration: ~132s

👥 Connections:
   Total Attempted: 50
   Successful: 50
   Success Rate: 100%
   Avg Connection Time: ~250ms

📊 Database Operations:
   Total Reads: ~1,200
   Total Writes: ~550
   Reads/sec: ~9
   Writes/sec: ~4

🎯 Firebase Limits (Free Tier):
   Concurrent Connections: 50 / 100
   Connection Usage: 50%
```

## 🎓 Test Scenarios

### Scenario 1: Single Lab Session (Safe)
```bash
npm run test:light
```
- 50 students
- Tests basic functionality
- Safe for production

### Scenario 2: Two Lab Sessions (Moderate)
```bash
TEST_STUDENTS=62 npm run test:light
```
- 62 students (2 labs × 31 students)
- 62% of Firebase limit
- Safe for production

### Scenario 3: Three Lab Sessions (Maximum)
```bash
TEST_STUDENTS=93 npm run test:light
```
- 93 students (3 labs × 31 students)
- 93% of Firebase limit
- Your maximum capacity on free tier

### Scenario 4: Stress Test (Dangerous)
```bash
TEST_STUDENTS=95 npm run test:light
```
- 95 students
- 95% of Firebase limit
- ⚠️ Only run during off-hours!

## ⚠️ Important Warnings

### DO NOT Run During Lab Hours!
Load tests consume your 100 connection limit. If you run a test with 50 students during an actual lab session, real students won't be able to connect!

### Safe Testing Times
- ✅ Late night (after 10 PM)
- ✅ Early morning (before 8 AM)
- ✅ Weekends
- ✅ Holidays

### Unsafe Testing Times
- ❌ During scheduled lab sessions
- ❌ During class hours (9 AM - 5 PM weekdays)
- ❌ When faculty are conducting sessions

## 📈 Understanding Results

### Good Results ✅
```
Success Rate: 100%
Avg Connection Time: <500ms
Error Rate: 0%
Connection Usage: <80%
```
**Meaning:** System is healthy and can handle the load

### Warning Signs ⚠️
```
Success Rate: 95-99%
Avg Connection Time: 500-1000ms
Error Rate: 1-5%
Connection Usage: 80-90%
```
**Meaning:** Approaching limits, monitor closely

### Critical Issues ❌
```
Success Rate: <95%
Avg Connection Time: >1000ms
Error Rate: >5%
Connection Usage: >90%
```
**Meaning:** System overloaded, need to upgrade or optimize

## 🔧 Advanced Usage

### Custom Student Count
```bash
TEST_STUDENTS=75 npm run test:light
```

### Custom Duration (in milliseconds)
```bash
TEST_DURATION=180000 npm run test:light  # 3 minutes
```

### Custom Ramp-Up Time
```bash
TEST_RAMPUP=20000 npm run test:light  # 20 seconds
```

### Combine Multiple Parameters
```bash
TEST_STUDENTS=93 TEST_DURATION=300000 TEST_RAMPUP=30000 npm run test:light
```

## 🎯 When to Upgrade to Blaze Plan

Consider upgrading when:
- You need 4+ concurrent lab sessions
- Connection success rate drops below 95%
- You're consistently at 80%+ connection usage
- You need more than 100 concurrent connections

**Blaze Plan Costs:**
- $10-25/month for typical usage
- Unlimited connections
- Pay-as-you-go pricing

## 📚 Additional Testing Tools

### Artillery (HTTP Load Testing)
```bash
npm install -g artillery
npm run test:artillery
```

Tests web application HTTP performance.

### K6 (Modern Load Testing)
```bash
brew install k6  # macOS
npm run test:k6
```

Modern load testing with great metrics and reporting.

## 🆘 Troubleshooting

### "Connection refused" errors
**Problem:** Hit the 100 connection limit  
**Solution:** Reduce student count or wait for connections to close

### "Permission denied" errors
**Problem:** Firebase security rules or authentication issue  
**Solution:** Check Firebase console and security rules

### High error rates
**Problem:** Firebase throttling or quota exceeded  
**Solution:** Reduce load, increase ramp-up time, or upgrade plan

### Slow response times
**Problem:** Network latency or database performance  
**Solution:** Check Firebase console, consider adding indexes

## 📞 Need Help?

1. Check the detailed README: `load-testing/README.md`
2. Review Firebase console for quota warnings
3. Monitor Firebase connection count in real-time
4. Check test logs for specific error messages

## 🎓 Best Practices

1. **Start Small:** Begin with 10-20 students, gradually increase
2. **Test Regularly:** Weekly tests to establish baseline performance
3. **Document Results:** Save test outputs for comparison
4. **Monitor Firebase:** Watch connection count during tests
5. **Clean Up:** Remove test data from Firebase after testing
6. **Schedule Wisely:** Only test during off-hours

## 📊 Recommended Testing Schedule

### Before Deployment
- Run light test (50 students)
- Run medium test (75 students)
- Run max capacity test (93 students)

### Weekly Monitoring
- Run light test every Monday
- Compare results week-over-week
- Watch for performance degradation

### Before Major Updates
- Run full test suite
- Compare before/after metrics
- Ensure no performance regression

## 🎉 Success Criteria

Your system is ready for production when:
- ✅ 93 students can connect successfully (100% success rate)
- ✅ Average connection time < 500ms
- ✅ Error rate < 1%
- ✅ Real-time updates work smoothly
- ✅ No connection failures during sustained load

---

**Ready to test?** Run `./run-test.sh` in the `load-testing` directory!
