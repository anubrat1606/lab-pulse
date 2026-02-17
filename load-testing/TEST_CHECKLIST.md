# Load Testing Checklist

Use this checklist before, during, and after running load tests.

## 📋 Pre-Test Checklist

### Environment Check
- [ ] No active lab sessions running
- [ ] Testing during off-hours (after 10 PM or before 8 AM)
- [ ] Firebase console accessible
- [ ] Dependencies installed (`npm install`)

### Configuration Check
- [ ] Test parameters configured (student count, duration)
- [ ] Test session ID is unique
- [ ] Firebase credentials are correct
- [ ] Network connection is stable

### Safety Check
- [ ] Confirmed no real students will be affected
- [ ] Monitoring tool ready (`npm run monitor`)
- [ ] Firebase console open in browser
- [ ] Test duration is reasonable (<5 minutes for first test)

## 🚀 During Test Checklist

### Monitoring
- [ ] Monitor script running in separate terminal
- [ ] Firebase console showing real-time connections
- [ ] Test output displaying progress
- [ ] No unexpected errors appearing

### Observation Points
- [ ] Connection success rate > 95%
- [ ] Average connection time < 500ms
- [ ] No "connection refused" errors
- [ ] Firebase connection count increasing as expected
- [ ] Real-time updates working

### Red Flags (Stop Test If)
- [ ] ❌ Connection success rate < 90%
- [ ] ❌ Error rate > 10%
- [ ] ❌ Firebase connection count stuck at 100
- [ ] ❌ Response times > 5 seconds
- [ ] ❌ Firebase console showing errors

## ✅ Post-Test Checklist

### Results Review
- [ ] Test completed successfully
- [ ] Final report generated
- [ ] All metrics within acceptable ranges
- [ ] No critical errors occurred
- [ ] Connection cleanup completed

### Data Cleanup
- [ ] Test session removed from Firebase (optional)
- [ ] Test student data cleaned up (optional)
- [ ] Active sessions cleared
- [ ] Firebase connection count back to normal

### Documentation
- [ ] Test results saved
- [ ] Metrics documented
- [ ] Issues noted (if any)
- [ ] Comparison with previous tests
- [ ] Action items identified

## 📊 Results Validation

### Success Criteria
- [ ] ✅ Connection success rate: 100%
- [ ] ✅ Average connection time: < 500ms
- [ ] ✅ Error rate: < 1%
- [ ] ✅ Firebase usage: < 95%
- [ ] ✅ All students connected successfully
- [ ] ✅ Real-time updates working
- [ ] ✅ Cleanup completed properly

### Warning Signs
- [ ] ⚠️ Connection success rate: 95-99%
- [ ] ⚠️ Average connection time: 500-1000ms
- [ ] ⚠️ Error rate: 1-5%
- [ ] ⚠️ Firebase usage: 80-95%
- [ ] ⚠️ Some connection delays
- [ ] ⚠️ Occasional errors

### Critical Issues
- [ ] ❌ Connection success rate: < 95%
- [ ] ❌ Average connection time: > 1000ms
- [ ] ❌ Error rate: > 5%
- [ ] ❌ Firebase usage: > 95%
- [ ] ❌ Multiple connection failures
- [ ] ❌ System unresponsive

## 🎯 Test Scenarios Checklist

### Scenario 1: Light Test (50 Students)
- [ ] Pre-test checklist completed
- [ ] Command: `npm run test:light`
- [ ] Expected connections: 50 / 100 (50%)
- [ ] Expected duration: ~2 minutes
- [ ] Monitor running
- [ ] Results documented
- [ ] Post-test cleanup done

### Scenario 2: Medium Test (75 Students)
- [ ] Pre-test checklist completed
- [ ] Command: `TEST_STUDENTS=75 npm run test:light`
- [ ] Expected connections: 75 / 100 (75%)
- [ ] Expected duration: ~2 minutes
- [ ] Monitor running
- [ ] Results documented
- [ ] Post-test cleanup done

### Scenario 3: Heavy Test (93 Students)
- [ ] Pre-test checklist completed
- [ ] Command: `npm run test:heavy`
- [ ] Expected connections: 93 / 100 (93%)
- [ ] Expected duration: ~2 minutes
- [ ] Monitor running
- [ ] Results documented
- [ ] Post-test cleanup done
- [ ] ⚠️ Extra caution - near limit!

## 🔧 Troubleshooting Checklist

### Connection Failures
- [ ] Check Firebase console for errors
- [ ] Verify Firebase credentials
- [ ] Check network connectivity
- [ ] Reduce student count
- [ ] Increase ramp-up time
- [ ] Check Firebase quota limits

### High Error Rates
- [ ] Review error messages in output
- [ ] Check Firebase security rules
- [ ] Verify database structure
- [ ] Check for rate limiting
- [ ] Reduce load intensity
- [ ] Contact Firebase support if needed

### Slow Performance
- [ ] Check network latency
- [ ] Review Firebase console metrics
- [ ] Check for database indexes
- [ ] Verify no other heavy operations
- [ ] Consider upgrading Firebase plan
- [ ] Optimize database queries

## 📝 Test Report Template

```
Load Test Report - [Date]
========================

Test Configuration:
- Students: [number]
- Duration: [seconds]
- Ramp-up: [seconds]
- Test ID: [session-id]

Results:
- Success Rate: [percentage]%
- Avg Connection Time: [ms]ms
- Error Rate: [percentage]%
- Firebase Usage: [number] / 100 ([percentage]%)

Database Operations:
- Total Reads: [number]
- Total Writes: [number]
- Reads/sec: [number]
- Writes/sec: [number]

Status: [✅ Pass / ⚠️ Warning / ❌ Fail]

Notes:
[Any observations or issues]

Action Items:
[Any follow-up tasks]
```

## 🎓 Weekly Testing Routine

### Monday Morning (Baseline Test)
- [ ] Run light test (50 students)
- [ ] Document baseline metrics
- [ ] Compare with previous week
- [ ] Note any degradation

### Before Deployment
- [ ] Run light test
- [ ] Run medium test
- [ ] Run heavy test (if needed)
- [ ] Verify all tests pass
- [ ] Document results

### After Major Changes
- [ ] Run full test suite
- [ ] Compare before/after metrics
- [ ] Verify no regression
- [ ] Update documentation

## 🚨 Emergency Procedures

### If Test Causes Production Issues
1. [ ] Stop test immediately (Ctrl+C)
2. [ ] Check Firebase console
3. [ ] Verify real users can connect
4. [ ] Clean up test data
5. [ ] Document incident
6. [ ] Review test parameters
7. [ ] Adjust for future tests

### If Firebase Limit Reached
1. [ ] Stop all tests
2. [ ] Wait for connections to clear
3. [ ] Check for stuck connections
4. [ ] Clean up manually if needed
5. [ ] Reduce test load for next run
6. [ ] Consider upgrading plan

### If Critical Errors Occur
1. [ ] Stop test
2. [ ] Save error logs
3. [ ] Check Firebase console
4. [ ] Review test configuration
5. [ ] Identify root cause
6. [ ] Fix issues
7. [ ] Re-test with lower load

## ✨ Best Practices

### Before Every Test
- [ ] Check time (off-hours only)
- [ ] Verify no active sessions
- [ ] Start monitoring tool
- [ ] Open Firebase console
- [ ] Have this checklist ready

### During Every Test
- [ ] Watch monitor output
- [ ] Check Firebase console
- [ ] Note any anomalies
- [ ] Be ready to stop if needed

### After Every Test
- [ ] Review results
- [ ] Document findings
- [ ] Clean up data
- [ ] Update baseline metrics
- [ ] Plan next test

---

**Remember:** Load testing is about learning, not breaking. Start small, monitor closely, and gradually increase load.
