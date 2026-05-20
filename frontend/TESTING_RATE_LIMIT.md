# Rate Limiting Feature - Testing Guide

## Overview
The Login component now includes a robust rate limiting system that locks the account after 3 failed login attempts for 15 minutes.

## Features Implemented
✅ **Persistent State** - Uses localStorage to maintain lock state across page refreshes  
✅ **Countdown Timer** - Shows remaining lockout time that updates every second  
✅ **Input Disabling** - Email and password fields are disabled when locked  
✅ **Attempt Counter** - Shows remaining attempts (3, 2, 1)  
✅ **Console Logging** - All state changes logged for debugging  
✅ **Auto-reset** - Lock automatically expires after 15 minutes  

---

## Testing Steps

### Test 1: Normal Login (No Rate Limiting)
1. Open the application and navigate to `/login`
2. Enter valid credentials
3. Click "Login"
4. **Expected**: Should log in successfully and redirect to dashboard
5. **Check**: Browser console should show `[Login] Login successful`

---

### Test 2: Failed Login - First Attempt
1. Navigate to `/login`
2. Enter **incorrect** email/password
3. Click "Login"
4. **Expected**:
   - Error message appears: "Invalid email or password"
   - Button remains enabled
   - Attempt counter shows: "⚠️ Attempts remaining: 2"
   - Browser console shows: `[Login] Failed attempt 1/3`

---

### Test 3: Failed Login - Second Attempt
1. Enter different incorrect credentials
2. Click "Login"
3. **Expected**:
   - Error message appears
   - Attempt counter shows: "⚠️ Attempts remaining: 1"
   - Browser console shows: `[Login] Failed attempt 2/3`

---

### Test 4: Failed Login - Third Attempt (Triggers Lock)
1. Enter incorrect credentials again
2. Click "Login"
3. **Expected**:
   - Error message: "Too many failed attempts. Please try again in 15 minutes."
   - Button changes to "Account Locked" and is **disabled**
   - Login button becomes gray/disabled state
   - Email and password fields become **disabled** (grayed out, can't type)
   - Red lockout box appears showing: "Lockout in effect" + countdown timer
   - Browser console shows: `[Login] Account locked after 3 attempts`

---

### Test 5: Verify Lock Persistence
1. After locking (Test 4), refresh the page (`F5` or `Ctrl+R`)
2. **Expected**:
   - Account is still locked
   - Countdown timer continues from where it left off
   - Button remains disabled
   - Fields remain disabled
   - Browser console shows: `[Login] Lock check - Elapsed: Xs, Duration: 900s`

---

### Test 6: Verify Lockout in Effect
1. While locked, try to:
   - Type in email field → **Should not allow input**
   - Type in password field → **Should not allow input**
   - Click "Login" button → **Should not submit**
2. **Expected**: All interactions should be blocked

---

### Test 7: Countdown Timer Accuracy
1. Trigger the lock (Test 4)
2. Open browser DevTools (F12)
3. Watch the countdown timer in the red box
4. **Expected**:
   - Timer counts down: 15m 00s → 14m 59s → 14m 58s... → 0m 1s
   - Each second updates correctly
   - When it reaches 0, the lock automatically expires

---

### Test 8: Auto-Reset After Timeout (FAST TEST)
To test this without waiting 15 minutes, you can:

1. Open browser DevTools (F12)
2. Go to Console tab
3. Run this command:
   ```javascript
   // Reset the lock immediately
   localStorage.removeItem('loginAttempts');
   localStorage.removeItem('loginLockTime');
   window.location.reload();
   ```
4. **Expected**: Page reloads and lock is gone

---

### Test 9: Test with Modified Timeout (For Development)
If you want to test faster, temporarily modify the `LOCK_DURATION` in `Login.jsx`:

Change this line:
```javascript
const LOCK_DURATION = 15 * 60 * 1000; // 15 minutes
```

To this (for 30-second testing):
```javascript
const LOCK_DURATION = 30 * 1000; // 30 seconds
```

Then run through Tests 1-7. Don't forget to revert before production!

---

### Test 10: Browser Console Debugging
All login attempts log messages to the browser console. Open DevTools (F12) and check Console tab:

**On successful login:**
```
[Login] Login successful
```

**On failed attempt:**
```
[Login] Failed attempt 1/3
[Login] Failed attempt 2/3
[Login] Failed attempt 3/3
```

**When locked:**
```
[Login] Account locked after 3 attempts
```

**On page load with active lock:**
```
[Login] Lock check - Elapsed: 125s, Duration: 900s
[Login] Account is locked
```

**When lock expires:**
```
[Login] Lock expired automatically
```

---

## Debugging Commands (Browser Console)

### View current attempt count:
```javascript
localStorage.getItem('loginAttempts')
```

### View lock timestamp:
```javascript
localStorage.getItem('loginLockTime')
```

### Clear everything:
```javascript
localStorage.removeItem('loginAttempts');
localStorage.removeItem('loginLockTime');
window.location.reload();
```

### Check elapsed time (in seconds):
```javascript
const lockTime = parseInt(localStorage.getItem('loginLockTime'));
const now = Date.now();
console.log(`Elapsed: ${Math.round((now - lockTime) / 1000)}s`);
```

---

## Expected Behavior Summary

| Scenario | Button | Fields | Error Message | Countdown |
|----------|--------|--------|---------------|-----------|
| Normal | Enabled | Enabled | None | N/A |
| 1st fail | Enabled | Enabled | "Invalid email or password" | N/A |
| 2nd fail | Enabled | Enabled | "Invalid email or password" | N/A |
| 3rd fail | Disabled | Disabled | "Too many failed attempts..." | Shown |
| Locked (refresh) | Disabled | Disabled | Message updated | Continues |
| After 15min | Enabled | Enabled | Cleared | Expired |

---

## Production Considerations

⚠️ **Current Implementation**: Client-side rate limiting with localStorage
- **Pros**: Works without backend changes, instant feedback
- **Cons**: Users can clear localStorage to bypass

🔒 **Recommended Upgrade**: Implement server-side rate limiting
- Track failed attempts on backend (in database)
- Send lockout status in login response
- More secure and tamper-proof

---

## Troubleshooting

### Lock doesn't appear after 3 attempts
- Check browser console for errors
- Verify localStorage is enabled
- Clear localStorage and try again

### Countdown timer not updating
- Check if browser has JavaScript enabled
- Verify no errors in browser console
- Try refreshing the page

### Lock persists longer than expected
- This is working as designed (15 minutes)
- Use the console debugging commands to verify time
- Or temporarily reduce `LOCK_DURATION` for testing

### Can still type in locked fields
- This shouldn't happen with the current code
- Try hard refresh (Ctrl+Shift+R)
- Clear browser cache
