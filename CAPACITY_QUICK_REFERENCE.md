# Firebase Free Tier - Quick Reference

## 🎯 Your Capacity at a Glance

### **Maximum Concurrent Usage**
```
┌─────────────────────────────────────────┐
│  FREE TIER LIMIT: 100 Connections       │
├─────────────────────────────────────────┤
│                                         │
│  Lab Session 1: 31 users  ████████████  │
│  Lab Session 2: 31 users  ████████████  │
│  Lab Session 3: 31 users  ████████████  │
│  ─────────────────────────────────────  │
│  Total: 93 users          ████████████  │
│  Remaining: 7 slots       ██            │
│                                         │
│  ⚠️ 4th Session: BLOCKED               │
└─────────────────────────────────────────┘
```

### **Monthly Capacity**
```
Resource              Limit        Your Usage    Status
─────────────────────────────────────────────────────
Hosting              10.8 GB       ~2 GB         ✅ OK
RT Database          10 GB         ~0.4 GB       ✅ OK
Storage              5 GB          ~1 GB         ✅ OK
Connections          100           93 peak       ⚠️ TIGHT
```

---

## 🚦 Traffic Light System

### ✅ **GREEN - Safe**
- **Users/month:** Up to 6,000
- **Sessions/month:** Up to 5,000
- **File uploads:** Up to 2,500
- **Concurrent labs:** Up to 3

### ⚠️ **YELLOW - Caution**
- **Concurrent labs:** Exactly 3 (93/100 connections)
- **File size:** >5 MB per submission
- **Peak hours:** All labs at same time

### 🔴 **RED - Will Fail**
- **Concurrent labs:** 4 or more
- **Screenshot mode:** Exceeds limits immediately
- **Large files:** >10 MB submissions
- **Continuous monitoring:** Real-time updates every second

---

## 📊 Real-World Scenarios

### **Scenario A: Normal Day** ✅
```
Time        Labs Running    Connections    Status
─────────────────────────────────────────────────
9:00 AM     Lab 1          31             ✅ OK
10:00 AM    Lab 1, Lab 2   62             ✅ OK
11:00 AM    Lab 2, Lab 3   62             ✅ OK
12:00 PM    Lab 3          31             ✅ OK
2:00 PM     Lab 4          31             ✅ OK
3:00 PM     Lab 4, Lab 5   62             ✅ OK
```
**Result:** All labs run smoothly

---

### **Scenario B: Peak Day** ⚠️
```
Time        Labs Running         Connections    Status
──────────────────────────────────────────────────────
10:00 AM    Lab 1, 2, 3         93             ⚠️ TIGHT
11:00 AM    Lab 1, 2, 3, 4      124            🔴 FAIL
```
**Result:** 4th lab cannot start

---

### **Scenario C: With Screenshots** 🔴
```
Feature              Data/Session    Daily (5 labs)    Status
────────────────────────────────────────────────────────────
Screenshots          8.64 GB         43.2 GB           🔴 FAIL
Free tier limit      -               1 GB              🔴 EXCEEDED
```
**Result:** Exceeds free tier immediately

---

## 💰 Cost Comparison

### **Option 1: Free Tier (Current)**
```
Cost:     $0/month
Capacity: 3 concurrent labs
Limits:   100 connections
Best for: Small-scale, staggered schedules
```

### **Option 2: Blaze Plan**
```
Cost:     $10-25/month
Capacity: Unlimited labs
Limits:   None (scales automatically)
Best for: Full college usage
```

### **Option 3: With Screenshots**
```
Cost:     $50-100/month
Capacity: Unlimited
Limits:   None
Best for: Real-time monitoring needs
Note:     NOT recommended (too expensive)
```

---

## 🎓 Your College Usage Estimate

### **Typical Week:**
```
Monday:    5 labs × 2 hours = 10 hours
Tuesday:   5 labs × 2 hours = 10 hours
Wednesday: 5 labs × 2 hours = 10 hours
Thursday:  5 labs × 2 hours = 10 hours
Friday:    5 labs × 2 hours = 10 hours
───────────────────────────────────────
Total:     25 labs/week = 100 labs/month
```

### **Connection Usage:**
```
If staggered (max 3 concurrent):
Peak connections: 93/100 ✅ OK

If not staggered (4+ concurrent):
Peak connections: 124/100 🔴 FAIL
```

### **Data Usage:**
```
Realtime Database: 100 labs × 2 MB = 200 MB/month ✅
Storage: 100 labs × 30 students × 2 MB = 6 GB/month ⚠️
Hosting: 3,000 users × 340 KB = 1 GB/month ✅
```

---

## ⚡ Quick Decisions

### **Should I upgrade to Blaze?**

**NO, if:**
- ✅ Can schedule max 3 labs at same time
- ✅ <100 labs per month
- ✅ <5 GB storage needed
- ✅ Budget is $0

**YES, if:**
- ❌ Need 4+ concurrent labs
- ❌ Cannot stagger schedules
- ❌ Want screenshot mode
- ❌ Want peace of mind

---

## 🛠️ Optimization Tips

### **Reduce Connection Count:**
```javascript
// Instead of real-time for every seat
// Poll every 5 seconds for non-critical updates
```

### **Reduce Data Transfer:**
```javascript
// Only fetch changed data
// Use Firebase transactions efficiently
// Compress large objects
```

### **Schedule Smartly:**
```
✅ GOOD: 9am, 11am, 2pm, 4pm (max 3 concurrent)
❌ BAD:  10am, 10am, 10am, 10am (4 concurrent)
```

---

## 📈 When to Upgrade

### **Upgrade Triggers:**
1. Hit 100 connections 3+ times/week
2. Need 4+ concurrent labs regularly
3. Storage exceeds 4 GB
4. Want screenshot mode
5. Faculty complains about performance

### **Upgrade Benefits:**
- No connection limits
- Better performance
- Can scale to 100+ concurrent users
- Peace of mind

### **Cost:** $10-25/month (very reasonable)

---

## 🎯 Bottom Line

**Your free tier can handle:**
- ✅ 90 concurrent users
- ✅ 100 labs/month
- ✅ 2,500 file submissions
- ✅ 6,000 users/month

**Critical limit:**
- ⚠️ Only 3 concurrent lab sessions

**Solution:**
- Schedule labs at different times
- Upgrade to Blaze if needed ($10-25/month)

**Recommendation:**
- Start with free tier
- Monitor usage
- Upgrade only if you hit limits

---

## 📞 Need Help?

**Check usage:**
https://console.firebase.google.com/project/nmims-labpulse/usage

**Set alerts at:**
- 80 connections (80% of limit)
- 4 GB storage (80% of limit)
- 8 GB database download (80% of limit)
