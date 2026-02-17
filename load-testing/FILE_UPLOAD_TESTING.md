# File Upload Load Testing Guide

## 🎯 Purpose

Test Firebase Storage's ability to handle concurrent file uploads from multiple students during lab sessions.

## 📊 What Gets Tested

- ✅ Concurrent file uploads (multiple students uploading simultaneously)
- ✅ Upload success rates
- ✅ Upload speeds and bandwidth
- ✅ Storage quota usage
- ✅ Database write performance (submission records)
- ✅ Monthly storage projections

## 🚀 Quick Start

### Test 1: Single Lab Session (31 students, 2 files each)
```bash
npm run test:uploads
```

**What it tests:**
- 31 students upload 2 files each (62 total files)
- 500KB per file (typical code file size)
- Total: ~31 MB of data
- Simulates one lab session

### Test 2: Maximum Load (93 students, 3 files each)
```bash
npm run test:uploads-heavy
```

**What it tests:**
- 93 students upload 3 files each (279 total files)
- 500KB per file
- Total: ~139.5 MB of data
- Simulates three concurrent lab sessions with multiple submissions

### Test 3: Large Files (31 students, 2MB files)
```bash
npm run test:uploads-large
```

**What it tests:**
- 31 students upload 2MB files
- Tests bandwidth limits
- Total: ~62 MB of data
- Simulates large project submissions

## 🔧 Custom Test Configuration

### Environment Variables

```bash
# Number of students
TEST_STUDENTS=50

# Files per student
FILES_PER_STUDENT=3

# File size in KB
FILE_SIZE_KB=1000

# Delay between student uploads (ms)
UPLOAD_DELAY=100

# Skip cleanup (keep files in storage)
CLEANUP=false

# Run custom test
TEST_STUDENTS=50 FILES_PER_STUDENT=2 FILE_SIZE_KB=800 node file-upload-test.js
```

## 📈 Understanding Results

### Example Output

```
📊 FILE UPLOAD LOAD TEST REPORT
==============================================================

⏱️  Test Duration: 45.23s

📤 Upload Statistics:
   Total Files: 62
   Successful: 62
   Failed: 0
   Success Rate: 100.00%

📊 Performance Metrics:
   Avg Upload Time: 1,234ms
   Min Upload Time: 456ms
   Max Upload Time: 3,456ms
   Upload Rate: 1.37 files/sec

💾 Data Transfer:
   Total Data: 31.00 MB
   Avg per File: 500.00 KB
   Bandwidth: 0.69 MB/sec

🎯 Firebase Storage Limits (Free Tier):
   Storage Used: 31.00 MB / 10,000 MB (10 GB)
   Storage Usage: 0.3100%
   Bandwidth Used: 31.00 MB / 1,000 MB (1 GB/day)
   Bandwidth Usage: 3.10%

📈 Estimated Monthly Usage:
   Assuming 3 sessions/day, 20 days/month:
   Monthly Storage: 1.81 GB / 10 GB
   Monthly Bandwidth: 1.81 GB / 30 GB (1 GB/day × 30 days)

   ✅ Estimated monthly usage within free tier limits.
```

### Key Metrics Explained

#### Upload Statistics
- **Total Files**: Number of files attempted
- **Successful**: Files uploaded successfully
- **Failed**: Files that failed to upload
- **Success Rate**: Percentage of successful uploads (target: >95%)

#### Performance Metrics
- **Avg Upload Time**: Average time to upload one file
  - Good: <2 seconds
  - Acceptable: 2-5 seconds
  - Poor: >5 seconds
- **Upload Rate**: Files uploaded per second
- **Bandwidth**: MB transferred per second

#### Storage Limits
- **Storage Used**: Total storage consumed by test
- **Bandwidth Used**: Total bandwidth consumed (counts against daily limit)

#### Monthly Projections
- Estimates based on typical usage patterns
- Helps plan for storage needs
- Warns if approaching limits

## 🎓 Test Scenarios

### Scenario 1: Typical Lab Session
```bash
# 31 students, 2 files each, 500KB per file
npm run test:uploads
```
**Expected:**
- Total: ~31 MB
- Duration: ~30-60 seconds
- Success rate: 100%

### Scenario 2: Heavy Submission Day
```bash
# 93 students, 3 files each, 500KB per file
npm run test:uploads-heavy
```
**Expected:**
- Total: ~139.5 MB
- Duration: ~2-3 minutes
- Success rate: >95%

### Scenario 3: Large Project Submissions
```bash
# 31 students, 2MB files
npm run test:uploads-large
```
**Expected:**
- Total: ~62 MB
- Duration: ~1-2 minutes
- Tests bandwidth limits

### Scenario 4: End of Semester Rush
```bash
# 93 students, 5 files each, 1MB per file
TEST_STUDENTS=93 FILES_PER_STUDENT=5 FILE_SIZE_KB=1000 node file-upload-test.js
```
**Expected:**
- Total: ~465 MB
- Duration: ~5-10 minutes
- Stress test for peak usage

## 🎯 Firebase Storage Limits (Free Tier)

| Resource | Limit | Notes |
|----------|-------|-------|
| Storage | 10 GB | Total storage space |
| Bandwidth (Download) | 1 GB/day | Downloads count against this |
| Bandwidth (Upload) | 1 GB/day | Uploads count against this |
| Operations | 50,000/day | Reads, writes, deletes |

### Important Notes

1. **Uploads count against daily bandwidth**
   - 1 GB/day upload limit
   - ~2,000 files of 500KB each per day
   - ~500 files of 2MB each per day

2. **Storage accumulates**
   - 10 GB total storage
   - Old files should be cleaned up
   - Consider retention policy

3. **Downloads also count**
   - Faculty viewing submissions uses bandwidth
   - Students downloading their own files uses bandwidth

## ⚠️ Warnings and Limitations

### Daily Bandwidth Limit

If you exceed 1 GB/day bandwidth:
- New uploads will fail
- Downloads will fail
- Resets at midnight (Pacific Time)

**Solution:**
- Stagger lab sessions throughout the day
- Implement file size limits
- Compress files before upload
- Upgrade to Blaze plan

### Storage Limit

If you exceed 10 GB storage:
- New uploads will fail
- Existing files remain accessible

**Solution:**
- Implement file cleanup policy (delete after semester)
- Archive old submissions
- Upgrade to Blaze plan

## 📊 Monthly Usage Estimates

### Conservative Estimate
- 3 lab sessions/day
- 20 working days/month
- 31 students per session
- 2 files per student (500KB each)

**Monthly Usage:**
- Storage: ~1.86 GB/month
- Bandwidth: ~1.86 GB/month
- **Status:** ✅ Well within free tier

### Heavy Usage Estimate
- 3 lab sessions/day
- 20 working days/month
- 31 students per session
- 3 files per student (1MB each)

**Monthly Usage:**
- Storage: ~5.58 GB/month
- Bandwidth: ~5.58 GB/month
- **Status:** ⚠️ Moderate usage, monitor closely

### Peak Usage Estimate
- 5 lab sessions/day
- 22 working days/month
- 31 students per session
- 4 files per student (1MB each)

**Monthly Usage:**
- Storage: ~13.64 GB/month
- Bandwidth: ~13.64 GB/month
- **Status:** ❌ Exceeds free tier, upgrade required

## 🔧 Optimization Strategies

### 1. File Size Limits
```javascript
// Implement in your upload code
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB

if (file.size > MAX_FILE_SIZE) {
    alert('File too large. Maximum size is 2MB.');
    return;
}
```

### 2. File Compression
```javascript
// Compress text files before upload
import pako from 'pako';

const compressed = pako.gzip(fileContent);
// Upload compressed file
```

### 3. Cleanup Policy
```javascript
// Delete files older than 6 months
const sixMonthsAgo = Date.now() - (6 * 30 * 24 * 60 * 60 * 1000);

if (file.uploadedAt < sixMonthsAgo) {
    await deleteObject(fileRef);
}
```

### 4. Allowed File Types
```javascript
const ALLOWED_TYPES = [
    'text/plain',
    'application/pdf',
    'application/zip',
    'text/x-python',
    'text/x-java-source'
];

if (!ALLOWED_TYPES.includes(file.type)) {
    alert('File type not allowed');
    return;
}
```

## 🆘 Troubleshooting

### Upload Failures

**Problem:** Some uploads fail  
**Causes:**
- Network issues
- File too large
- Bandwidth limit exceeded
- Storage quota exceeded

**Solutions:**
- Check Firebase console for quota warnings
- Reduce file size limits
- Implement retry logic
- Upgrade to Blaze plan

### Slow Upload Times

**Problem:** Uploads take >5 seconds  
**Causes:**
- Large file sizes
- Network congestion
- Too many concurrent uploads

**Solutions:**
- Reduce file size limits
- Implement file compression
- Stagger upload times
- Limit concurrent uploads

### Storage Quota Exceeded

**Problem:** "Quota exceeded" errors  
**Causes:**
- Accumulated files over time
- No cleanup policy
- Larger files than expected

**Solutions:**
- Implement automatic cleanup
- Archive old files
- Reduce file size limits
- Upgrade to Blaze plan

## 📋 Best Practices

1. **Set File Size Limits**
   - Reasonable limit: 2-5 MB per file
   - Prevents bandwidth abuse
   - Keeps storage manageable

2. **Implement Cleanup Policy**
   - Delete files after semester ends
   - Archive important submissions
   - Keep storage under 8 GB

3. **Monitor Usage**
   - Check Firebase console weekly
   - Watch for quota warnings
   - Track monthly trends

4. **Educate Users**
   - Inform students of file size limits
   - Encourage code files over screenshots
   - Suggest compression for large files

5. **Test Regularly**
   - Run upload tests before semester starts
   - Test with realistic file sizes
   - Verify cleanup policies work

## 🚀 Upgrade Considerations

### When to Upgrade to Blaze Plan

Consider upgrading if:
- ❌ Monthly storage exceeds 8 GB
- ❌ Daily bandwidth exceeds 800 MB
- ❌ Frequent quota exceeded errors
- ❌ Need faster upload speeds

### Blaze Plan Benefits
- ✅ Pay-as-you-go pricing
- ✅ No storage limit (pay per GB)
- ✅ No bandwidth limit (pay per GB)
- ✅ Better performance
- 💰 Cost: ~$0.026/GB storage, ~$0.12/GB bandwidth

### Cost Estimate (Blaze Plan)
For 10 GB storage + 10 GB bandwidth/month:
- Storage: 10 GB × $0.026 = $0.26/month
- Bandwidth: 10 GB × $0.12 = $1.20/month
- **Total: ~$1.50/month**

Very affordable for the flexibility!

## ✅ Checklist Before Running Test

- [ ] No active lab sessions
- [ ] Testing during off-hours
- [ ] Firebase console accessible
- [ ] Understand test will create real files
- [ ] Know cleanup will delete test files (unless CLEANUP=false)
- [ ] Have enough bandwidth quota available

## 🎉 Success Criteria

Your file upload system is ready when:
- ✅ 100% upload success rate
- ✅ Average upload time <3 seconds
- ✅ No bandwidth quota errors
- ✅ Monthly projections within limits
- ✅ Cleanup policy working

---

**Ready to test?** Run `npm run test:uploads` to start!
