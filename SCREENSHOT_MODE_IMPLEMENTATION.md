# Screenshot Mode Implementation Guide

## Overview
This is a simpler alternative to WebRTC that works on any network.

## How It Works

```
Student                    Firebase Storage              Faculty
   |                              |                         |
   | 1. Click "Share Screen"      |                         |
   |----------------------------->|                         |
   | 2. Capture screenshot        |                         |
   | 3. Upload to Storage         |                         |
   |----------------------------->|                         |
   |                              | 4. Get download URL     |
   |                              |------------------------>|
   | 5. Repeat every 5 seconds    |                         |
   |----------------------------->|                         |
   |                              | 6. Auto-refresh image   |
   |                              |------------------------>|
```

## Advantages
- ✅ Works on ANY network (no firewall issues)
- ✅ No WebRTC complexity
- ✅ No TURN server needed
- ✅ Simple to implement
- ✅ Works across different networks

## Disadvantages
- ❌ 5-10 second delay (not real-time)
- ❌ Uses Firebase Storage (costs)
- ❌ Not a smooth video stream

## Implementation

### Student Side (Capture & Upload)

```javascript
// Add to StudentLabView.jsx

const [screenshotMode, setScreenshotMode] = useState(false);
const [screenshotUrl, setScreenshotUrl] = useState(null);
const screenshotIntervalRef = useRef(null);

const captureScreenshot = async () => {
  try {
    // Get screen stream
    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: { displaySurface: "monitor" }
    });
    
    // Create video element
    const video = document.createElement('video');
    video.srcObject = stream;
    video.play();
    
    // Wait for video to be ready
    await new Promise(resolve => {
      video.onloadedmetadata = resolve;
    });
    
    // Create canvas and capture frame
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0);
    
    // Stop stream
    stream.getTracks().forEach(track => track.stop());
    
    // Convert to blob
    const blob = await new Promise(resolve => 
      canvas.toBlob(resolve, 'image/jpeg', 0.7)
    );
    
    // Upload to Firebase Storage
    const path = `screenshots/${session.sessionId}/${seatNumber}/${Date.now()}.jpg`;
    const url = await uploadFile(blob, path);
    
    // Update Firebase with latest screenshot URL
    await update(ref(db, `sessions/${session.sessionId}/seats/${seatNumber}`), {
      latestScreenshot: url,
      lastScreenshotTime: Date.now()
    });
    
    return url;
  } catch (err) {
    console.error('Screenshot capture failed:', err);
    throw err;
  }
};

const startScreenshotMode = async () => {
  try {
    // Take first screenshot
    await captureScreenshot();
    setScreenshotMode(true);
    
    // Set up interval for continuous capture
    screenshotIntervalRef.current = setInterval(async () => {
      try {
        await captureScreenshot();
      } catch (err) {
        console.error('Screenshot interval error:', err);
        stopScreenshotMode();
      }
    }, 5000); // Every 5 seconds
    
    // Update sharing status
    await updateSeatSharing(session.sessionId, seatNumber, true);
    
  } catch (err) {
    setError('Screenshot mode failed: ' + err.message);
  }
};

const stopScreenshotMode = async () => {
  if (screenshotIntervalRef.current) {
    clearInterval(screenshotIntervalRef.current);
    screenshotIntervalRef.current = null;
  }
  setScreenshotMode(false);
  await updateSeatSharing(session.sessionId, seatNumber, false);
};

// Cleanup on unmount
useEffect(() => {
  return () => {
    if (screenshotIntervalRef.current) {
      clearInterval(screenshotIntervalRef.current);
    }
  };
}, []);
```

### Faculty Side (View Screenshots)

```javascript
// Add to LabSessionView.jsx

const [screenshotUrls, setScreenshotUrls] = useState({});

// Subscribe to screenshot updates
useEffect(() => {
  const unsubscribe = subscribeToSeats(session.sessionId, (updatedSeats) => {
    const urls = {};
    Object.entries(updatedSeats).forEach(([seatNum, seat]) => {
      if (seat.latestScreenshot) {
        urls[seatNum] = {
          url: seat.latestScreenshot,
          time: seat.lastScreenshotTime
        };
      }
    });
    setScreenshotUrls(urls);
  });
  
  return unsubscribe;
}, [session.sessionId]);

// Render screenshot view
const renderScreenshotView = (seatNumber) => {
  const screenshot = screenshotUrls[seatNumber];
  
  if (!screenshot) {
    return <div>No screenshot available</div>;
  }
  
  const age = Date.now() - screenshot.time;
  const ageSeconds = Math.floor(age / 1000);
  
  return (
    <div>
      <img 
        src={screenshot.url} 
        alt="Student screen"
        style={{ width: '100%', borderRadius: '8px' }}
      />
      <div style={{ fontSize: '0.8rem', color: '#888', marginTop: '0.5rem' }}>
        Updated {ageSeconds} seconds ago
      </div>
    </div>
  );
};
```

## Storage Costs Estimate

**Firebase Storage Pricing:**
- Storage: $0.026/GB/month
- Download: $0.12/GB

**Estimated Usage:**
- Screenshot size: ~200KB (compressed JPEG)
- Frequency: Every 5 seconds
- Duration: 2 hours per session
- Students: 30

**Calculation:**
- Screenshots per session: (2 hours × 3600 sec / 5 sec) = 1,440 screenshots
- Size per session: 1,440 × 200KB = 288MB
- 30 students: 288MB × 30 = 8.64GB per session

**Monthly Cost (10 sessions):**
- Storage: 86.4GB × $0.026 = $2.25
- Download: 86.4GB × $0.12 = $10.37
- **Total: ~$12.62/month**

## Optimization Tips

### 1. Lower Capture Frequency
```javascript
// Capture every 10 seconds instead of 5
setInterval(captureScreenshot, 10000);
// Reduces costs by 50%
```

### 2. Lower Image Quality
```javascript
// Use lower quality (0.5 instead of 0.7)
canvas.toBlob(resolve, 'image/jpeg', 0.5)
// Reduces file size by ~40%
```

### 3. Delete Old Screenshots
```javascript
// Delete screenshots older than 1 hour
const deleteOldScreenshots = async () => {
  const cutoff = Date.now() - (60 * 60 * 1000);
  // Delete from Storage
};
```

### 4. Only Capture When Faculty is Viewing
```javascript
// Only capture if faculty has requested view
if (facultyIsViewing) {
  await captureScreenshot();
}
```

## Hybrid Mode (Best of Both)

```javascript
const startScreenSharing = async () => {
  try {
    // Try WebRTC first
    await startWebRTCSharing();
    console.log('Using WebRTC mode');
  } catch (err) {
    console.log('WebRTC failed, using screenshot mode');
    await startScreenshotMode();
  }
};
```

## Implementation Time

- **Basic screenshot mode:** 2-3 hours
- **With optimizations:** 4-5 hours
- **Hybrid mode:** 5-6 hours

## Should I Implement This?

**YES, if:**
- You need something working NOW
- Budget is limited
- Network reliability is uncertain
- 5-second delay is acceptable

**NO, if:**
- You need real-time video
- You have budget for TURN/Daily.co
- Storage costs are a concern
- You want smooth video playback

Let me know if you want me to implement this!
