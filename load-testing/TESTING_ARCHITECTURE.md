# Load Testing Architecture

## 🏗️ System Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                     Lab-Pulse Application                        │
│                  https://nmims-labpulse.web.app                 │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ HTTPS
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   Firebase Realtime Database                     │
│                                                                  │
│  Limits (Free Tier):                                            │
│  • 100 concurrent connections ◄── CRITICAL BOTTLENECK          │
│  • 1 GB/month bandwidth                                         │
│  • 50,000 reads/day                                             │
│  • 20,000 writes/day                                            │
└─────────────────────────────────────────────────────────────────┘
                              ▲
                              │
                    ┌─────────┴─────────┐
                    │                   │
            ┌───────▼────────┐  ┌──────▼───────┐
            │  Load Testing  │  │  Monitoring  │
            │     Suite      │  │     Tool     │
            └────────────────┘  └──────────────┘
```

## 🧪 Load Testing Components

### 1. Firebase Connection Test
```
┌──────────────────────────────────────────────────────────────┐
│              firebase-load-test.js                            │
│                                                               │
│  Creates N simulated students:                               │
│                                                               │
│  Student 1 ──┐                                               │
│  Student 2 ──┤                                               │
│  Student 3 ──┤──► Firebase Realtime Database                │
│     ...      │    • Create active session                    │
│  Student N ──┘    • Occupy seat                              │
│                   • Subscribe to updates                     │
│                   • Send activity pings                      │
│                   • Clean up on disconnect                   │
│                                                               │
│  Measures:                                                    │
│  • Connection success rate                                   │
│  • Connection time                                           │
│  • Read/Write operations                                     │
│  • Error rate                                                │
│  • Firebase limit usage                                      │
└──────────────────────────────────────────────────────────────┘
```

### 2. HTTP Load Test (Artillery)
```
┌──────────────────────────────────────────────────────────────┐
│              artillery-config.yml                             │
│                                                               │
│  Simulates HTTP traffic:                                     │
│                                                               │
│  Phase 1: Warm-up    (5 users/sec for 30s)                  │
│  Phase 2: Ramp-up    (1→20 users/sec for 60s)               │
│  Phase 3: Sustained  (30 users/sec for 120s)                │
│  Phase 4: Peak       (50 users/sec for 60s)                 │
│  Phase 5: Cool-down  (10 users/sec for 30s)                 │
│                                                               │
│  Tests:                                                       │
│  • Homepage loading                                          │
│  • Login endpoints                                           │
│  • Dashboard access                                          │
│  • Static asset delivery                                     │
│                                                               │
│  Measures:                                                    │
│  • Response times (p95, p99)                                 │
│  • Error rate                                                │
│  • Throughput                                                │
└──────────────────────────────────────────────────────────────┘
```

### 3. Real-Time Monitor
```
┌──────────────────────────────────────────────────────────────┐
│              monitor-firebase.js                              │
│                                                               │
│  Subscribes to Firebase:                                     │
│  • activeSessions node                                       │
│  • sessions node                                             │
│                                                               │
│  Displays:                                                    │
│  ┌────────────────────────────────────────────────┐         │
│  │ 🔍 Firebase Connection Monitor                 │         │
│  │ ================================               │         │
│  │                                                │         │
│  │ 📊 Connection Status:                          │         │
│  │    Active Connections: 50 / 100                │         │
│  │    Usage: 50.0%                                │         │
│  │    Available: 50                               │         │
│  │                                                │         │
│  │    ████████████████████████░░░░░░░░░░░░░░░░░  │         │
│  │                                                │         │
│  │    🟢 GOOD: Moderate usage                     │         │
│  │                                                │         │
│  │ 👥 Active Users:                               │         │
│  │    Students: 47                                │         │
│  │    Faculty: 3                                  │         │
│  └────────────────────────────────────────────────┘         │
└──────────────────────────────────────────────────────────────┘
```

## 🔄 Test Flow

### Standard Load Test Flow
```
1. Setup Phase
   ├─► Create test session in Firebase
   ├─► Initialize test configuration
   └─► Prepare student simulators

2. Ramp-Up Phase
   ├─► Connect Student 1 ──► Occupy Seat 1
   ├─► Wait (delay)
   ├─► Connect Student 2 ──► Occupy Seat 2
   ├─► Wait (delay)
   └─► ... continue until all students connected

3. Sustained Load Phase
   ├─► All students maintain connections
   ├─► Send periodic activity updates
   ├─► Listen for real-time updates
   └─► Measure performance metrics

4. Cleanup Phase
   ├─► Disconnect Student 1
   ├─► Disconnect Student 2
   ├─► ... disconnect all students
   └─► Generate test report
```

## 📊 Data Flow

### Student Connection Flow
```
Student Simulator
      │
      ├─► 1. Create Active Session
      │        └─► /activeSessions/{studentId}
      │
      ├─► 2. Occupy Seat
      │        └─► /sessions/{sessionId}/seats/{seatNumber}
      │
      ├─► 3. Subscribe to Session
      │        └─► Listen: /sessions/{sessionId}
      │
      ├─► 4. Mark Attendance
      │        └─► /attendance/{sessionId}/{studentId}
      │
      ├─► 5. Send Activity Updates (every 30s)
      │        └─► Update: /activeSessions/{studentId}/lastActive
      │
      └─► 6. Cleanup on Disconnect
               ├─► Remove: /activeSessions/{studentId}
               └─► Update: /sessions/{sessionId}/seats/{seatNumber}
```

## 🎯 Test Scenarios

### Scenario 1: Single Lab Session (50 students)
```
Firebase Connections: 50 / 100 (50%)

Faculty ──┐
          ├──► Lab Session 1
Student 1 ─┤    • 31 students
Student 2 ─┤    • 1 faculty
   ...     │    • 18 empty seats
Student 31─┘

Status: ✅ Safe for production
```

### Scenario 2: Two Lab Sessions (62 students)
```
Firebase Connections: 62 / 100 (62%)

Faculty 1 ──┐
            ├──► Lab Session 1 (31 students)
Students 1-31┘

Faculty 2 ──┐
            ├──► Lab Session 2 (31 students)
Students 32-62┘

Status: ✅ Safe for production
```

### Scenario 3: Three Lab Sessions (93 students)
```
Firebase Connections: 93 / 100 (93%)

Faculty 1 ──┐
            ├──► Lab Session 1 (31 students)
Students 1-31┘

Faculty 2 ──┐
            ├──► Lab Session 2 (31 students)
Students 32-62┘

Faculty 3 ──┐
            ├──► Lab Session 3 (31 students)
Students 63-93┘

Status: ⚠️ Maximum capacity - monitor closely
```

### Scenario 4: Overload (100+ students)
```
Firebase Connections: 100+ / 100 (100%+)

Lab Session 1 ──┐
Lab Session 2 ──┤──► Firebase Connection Limit Reached
Lab Session 3 ──┤    ❌ New connections will fail
Lab Session 4 ──┘    ❌ Students cannot join

Status: ❌ Over capacity - upgrade required
```

## 📈 Metrics Collection

### Connection Metrics
```
┌─────────────────────────────────────────────────────────┐
│ Metric                 │ Measurement                    │
├────────────────────────┼────────────────────────────────┤
│ Connection Time        │ Time to establish connection   │
│ Success Rate           │ Successful / Total attempts    │
│ Error Rate             │ Failed / Total attempts        │
│ Connection Usage       │ Active / 100 limit             │
└─────────────────────────────────────────────────────────┘
```

### Database Operation Metrics
```
┌─────────────────────────────────────────────────────────┐
│ Metric                 │ Measurement                    │
├────────────────────────┼────────────────────────────────┤
│ Reads/sec              │ Database reads per second      │
│ Writes/sec             │ Database writes per second     │
│ Total Reads            │ Cumulative read operations     │
│ Total Writes           │ Cumulative write operations    │
└─────────────────────────────────────────────────────────┘
```

### Performance Metrics
```
┌─────────────────────────────────────────────────────────┐
│ Metric                 │ Target                         │
├────────────────────────┼────────────────────────────────┤
│ Avg Connection Time    │ < 500ms                        │
│ p95 Response Time      │ < 2000ms                       │
│ p99 Response Time      │ < 5000ms                       │
│ Success Rate           │ > 95%                          │
│ Error Rate             │ < 5%                           │
└─────────────────────────────────────────────────────────┘
```

## 🔍 Monitoring Points

### Real-Time Monitoring
```
Monitor Tool
    │
    ├─► Active Sessions Count
    │   └─► Alert if > 90
    │
    ├─► Connection Rate
    │   └─► Alert if > 80%
    │
    ├─► User Distribution
    │   ├─► Students
    │   └─► Faculty
    │
    └─► Active Lab Sessions
        └─► Occupied seats per session
```

## 🚨 Alert Thresholds

```
┌──────────────────────────────────────────────────────────┐
│ Threshold Level │ Connections │ Action                   │
├─────────────────┼─────────────┼──────────────────────────┤
│ 🟢 Normal       │ 0-60        │ No action needed         │
│ 🟡 Moderate     │ 61-80       │ Monitor closely          │
│ 🟠 High         │ 81-90       │ Prepare to scale         │
│ 🔴 Critical     │ 91-95       │ Immediate attention      │
│ ⛔ Overload     │ 96-100      │ Upgrade required         │
└──────────────────────────────────────────────────────────┘
```

## 🎓 Best Practices

### Testing Schedule
```
Weekly:
  └─► Light test (50 students)
       └─► Establish baseline

Before Deployment:
  ├─► Light test (50 students)
  ├─► Medium test (75 students)
  └─► Heavy test (93 students)

After Major Changes:
  ├─► Full test suite
  └─► Compare with baseline
```

### Safety Guidelines
```
✅ DO:
  • Test during off-hours
  • Start with small loads
  • Monitor Firebase console
  • Document results
  • Clean up test data

❌ DON'T:
  • Test during lab sessions
  • Test during class hours
  • Exceed 95 connections
  • Ignore error rates
  • Skip monitoring
```

---

This architecture ensures comprehensive testing while respecting Firebase limits and maintaining production stability.
