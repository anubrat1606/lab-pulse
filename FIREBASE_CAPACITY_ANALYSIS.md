# Firebase Free Tier Capacity Analysis - Lab Pulse

## Firebase Spark Plan (Free Tier) Limits

### **1. Firebase Hosting**
- **Storage:** 10 GB
- **Transfer:** 360 MB/day (~10.8 GB/month)
- **Custom Domain:** Yes (1 free)

### **2. Realtime Database**
- **Storage:** 1 GB
- **Simultaneous Connections:** 100
- **Download:** 10 GB/month
- **Upload:** Unlimited (but limited by connections)

### **3. Cloud Storage**
- **Storage:** 5 GB
- **Download:** 1 GB/day (~30 GB/month)
- **Upload:** 20,000 operations/day
- **Download:** 50,000 operations/day

### **4. Authentication**
- **Users:** Unlimited
- **Phone Auth:** 10,000 verifications/month

---

## Your Current Usage Analysis

### **Hosting (Static Files)**

**Your App Size:**
- Bundle: 610 KB (gzipped: 175 KB)
- Images: 156 KB
- CSS: 9 KB
- **Total per load:** ~340 KB (with gzip)

**Capacity:**
- Daily limit: 360 MB
- **Users per day:** 360 MB ÷ 340 KB = **~1,058 page loads/day**
- **Monthly:** ~31,740 page loads

**Reality Check:**
- Users reload multiple times
- Average 5 reloads per session
- **Realistic daily users:** 1,058 ÷ 5 = **~211 users/day**
- **Monthly:** ~6,330 users

---

### **Realtime Database (Most Critical)**

**Your Data Structure per Session:**
```javascript
sessions/{sessionId}: {
  // Session metadata: ~2 KB
  seats: {
    1-60: {  // 60 seats
      // Per seat: ~500 bytes
      studentId, studentName, status, submissions, etc.
    }
  },
  signals: {
    // WebRTC signals: ~1-2 KB per connection
  },
  assignedStudents: {
    // 30-60 students: ~10 KB
  }
}
// Total per session: ~40-50 KB
```

**Simultaneous Connections Limit: 100**

**Your Use Case:**
- 1 Faculty dashboard (1 connection)
- 30 Students in lab (30 connections)
- **Total per session:** 31 connections

**Capacity:**
- **Max concurrent sessions:** 100 ÷ 31 = **~3 sessions simultaneously**
- **Max concurrent users:** ~90 users (3 sessions × 30 students)

**Download Limit: 10 GB/month**

**Real-time Updates:**
- Seat updates: Every time student joins/leaves
- Submission updates: Every file upload
- Signal updates: WebRTC signaling (if used)

**Estimated per 2-hour session:**
- Initial load: 50 KB × 31 users = 1.55 MB
- Real-time updates: ~100 updates × 5 KB = 500 KB
- **Total per session:** ~2 MB

**Monthly capacity:**
- 10 GB ÷ 2 MB = **~5,000 sessions/month**
- Or **~166 sessions/day**

---

### **Cloud Storage (File Uploads)**

**Your Usage:**
- Student submissions (PDFs, code files)
- Reference materials
- (Potentially screenshots if implemented)

**Storage Limit: 5 GB**

**Typical file sizes:**
- Student submission: 1-5 MB
- Reference file: 2-10 MB
- Screenshot: 200 KB (if implemented)

**Capacity:**
- **Without screenshots:** 5 GB ÷ 2 MB avg = **~2,500 submissions**
- **With screenshots:** Much less (see below)

**Download Limit: 1 GB/day**

**Scenario:**
- Faculty views 30 submissions (2 MB each)
- Download: 60 MB
- **Daily capacity:** 1 GB ÷ 60 MB = **~16 review sessions/day**

---

## Real-World Capacity for Your Lab

### **Scenario 1: Current Setup (No Screenshots)**

**Assumptions:**
- 30 students per lab session
- 2-hour sessions
- 5 sessions per day
- 20 working days per month

**Daily Usage:**
| Resource | Usage | Limit | % Used |
|----------|-------|-------|--------|
| Hosting | 5 sessions × 31 users × 340 KB = 52.7 MB | 360 MB | 15% |
| RT Database Connections | 5 sessions × 31 = 155 peak | 100 | **155%** ⚠️ |
| RT Database Download | 5 sessions × 2 MB = 10 MB | 333 MB | 3% |
| Storage Download | 5 sessions × 60 MB = 300 MB | 1 GB | 30% |

**🔴 BOTTLENECK: Simultaneous Connections (100 limit)**

**Maximum Capacity:**
- **3 concurrent sessions** (90 users)
- **Need to stagger lab timings**

---

### **Scenario 2: With Screenshot Mode**

**Assumptions:**
- Screenshot every 5 seconds
- 200 KB per screenshot
- 2-hour session
- 30 students

**Per Session:**
- Screenshots: (2 hours × 3600 sec ÷ 5 sec) × 200 KB = 288 MB
- 30 students: 288 MB × 30 = **8.64 GB per session**

**Daily (5 sessions):**
- Upload: 8.64 GB × 5 = **43.2 GB** ⚠️
- Storage: Accumulates quickly

**🔴 EXCEEDS FREE TIER IMMEDIATELY**

**Storage costs if implemented:**
- Storage: $0.026/GB/month
- Download: $0.12/GB
- **Monthly cost:** ~$50-100 (see detailed calculation below)

---

## Detailed Capacity Breakdown

### **Maximum Concurrent Users**

```
Free Tier Limit: 100 simultaneous connections

Breakdown per session:
- 1 Faculty (dashboard with real-time updates)
- 30 Students (each with real-time seat updates)
- Total: 31 connections

Maximum sessions: 100 ÷ 31 = 3.2 sessions
Maximum users: 3 × 31 = 93 users simultaneously
```

**⚠️ CRITICAL LIMITATION**

If you have 4+ labs running simultaneously, you'll hit the limit.

---

### **Monthly Traffic Capacity**

**Hosting (Static Files):**
```
Daily: 360 MB
Monthly: 10.8 GB

Your app: 340 KB per load
Page loads per month: 10,800 MB ÷ 0.34 MB = 31,764 loads

Realistic users (5 loads each): 31,764 ÷ 5 = 6,352 users/month
```

**✅ SUFFICIENT for typical college usage**

---

**Realtime Database:**
```
Download: 10 GB/month
Per session: 2 MB

Sessions per month: 10,000 MB ÷ 2 MB = 5,000 sessions
Daily: 5,000 ÷ 30 = 166 sessions/day
```

**✅ SUFFICIENT** (assuming 10-20 sessions/day)

---

**Cloud Storage:**
```
Storage: 5 GB
Download: 30 GB/month

Submissions: 5 GB ÷ 2 MB = 2,500 files
Faculty reviews: 30 GB ÷ 60 MB = 500 review sessions/month
```

**✅ SUFFICIENT** for normal usage

---

## When You'll Hit Limits

### **🔴 Immediate Limits:**

1. **Simultaneous Connections: 100**
   - **Hit when:** 4+ concurrent lab sessions
   - **Solution:** Stagger lab timings OR upgrade to Blaze plan

2. **Screenshot Mode**
   - **Hit when:** Implemented (exceeds free tier immediately)
   - **Solution:** Don't use screenshots OR upgrade to Blaze plan

### **⚠️ Potential Limits:**

3. **Hosting Transfer: 360 MB/day**
   - **Hit when:** >1,000 page loads/day
   - **Unlikely** for single college

4. **Storage Download: 1 GB/day**
   - **Hit when:** Faculty reviews >500 submissions/day
   - **Unlikely** for normal usage

### **✅ Safe Limits:**

5. **Realtime Database Download: 10 GB/month**
   - **Safe up to:** 5,000 sessions/month
   - **Your usage:** ~100-200 sessions/month

6. **Storage: 5 GB**
   - **Safe up to:** 2,500 submissions
   - **Your usage:** ~500-1,000 submissions/month

---

## Recommendations

### **Option 1: Stay on Free Tier** ✅

**Works if:**
- Maximum 3 concurrent lab sessions
- No screenshot mode
- Stagger lab timings
- <200 sessions/month

**Capacity:**
- 90 concurrent users
- 6,000 users/month
- 2,500 file submissions

**Cost:** $0/month

---

### **Option 2: Upgrade to Blaze (Pay-as-you-go)** 💰

**Pricing:**
- Realtime Database: $5/GB download (after 10 GB free)
- Storage: $0.026/GB storage + $0.12/GB download
- Hosting: $0.15/GB transfer (after 10 GB free)
- **No connection limit** (scales automatically)

**Your estimated cost:**
- Realtime Database: ~$5-10/month
- Storage: ~$5-10/month
- Hosting: ~$0-5/month
- **Total: $10-25/month**

**Benefits:**
- Unlimited concurrent connections
- Can run 10+ labs simultaneously
- Can implement screenshot mode
- Better performance

---

### **Option 3: Optimize Current Usage** 🎯

**Reduce connection count:**
```javascript
// Instead of real-time for all seats, poll every 5 seconds
setInterval(() => {
  fetchSeats();
}, 5000);
```

**Reduce data size:**
```javascript
// Only send changed data, not full seat object
// Use Firebase transactions efficiently
```

**Stagger lab sessions:**
- Schedule labs at different times
- Avoid 4+ concurrent sessions

---

## Cost Comparison

### **Current (Free Tier):**
- Cost: $0/month
- Limit: 3 concurrent sessions (90 users)
- Works for: Small-scale usage

### **Blaze Plan (Estimated):**
- Cost: $10-25/month
- Limit: Unlimited (scales automatically)
- Works for: Full college usage

### **With Screenshot Mode:**
- Cost: $50-100/month (storage heavy)
- Limit: Unlimited
- Works for: Real-time monitoring needs

---

## My Recommendation

### **For Now: Stay on Free Tier** ✅

**Why:**
- Your usage is well within limits (except concurrent connections)
- Simple solution: Stagger lab timings
- Save money while testing

**Action Items:**
1. Schedule max 3 labs at same time
2. Monitor Firebase usage dashboard
3. Optimize real-time listeners

### **Upgrade When:**
- Need 4+ concurrent labs
- Want screenshot mode
- Hit any limits consistently

### **Cost-Benefit:**
- $10-25/month is reasonable for unlimited scaling
- Cheaper than managing your own server
- Better reliability and performance

---

## Monitoring Your Usage

**Firebase Console:**
1. Go to: https://console.firebase.google.com/project/nmims-labpulse
2. Check "Usage and billing"
3. Monitor:
   - Realtime Database connections (most critical)
   - Storage usage
   - Hosting bandwidth

**Set up alerts:**
- 80% of connection limit (80 connections)
- 80% of storage (4 GB)
- 80% of bandwidth (8 GB/month)

---

## Summary

**Your Free Tier Can Handle:**
- ✅ 90 concurrent users (3 sessions)
- ✅ 6,000 users/month
- ✅ 2,500 file submissions
- ✅ 5,000 sessions/month
- ❌ NOT screenshot mode (too expensive)
- ❌ NOT 4+ concurrent sessions

**Bottleneck:** Simultaneous connections (100 limit)

**Solution:** Stagger lab timings OR upgrade to Blaze ($10-25/month)

**Recommendation:** Stay on free tier, schedule labs carefully, upgrade only if needed.
