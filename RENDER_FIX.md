# 🔧 Render Deployment Fix Guide

## Current Admin PIN

**The admin PIN is currently set to: `1999`**

Use this PIN to login on Render.

---

## Issues Fixed

### ✅ 1. API Calls
- Already using `window.location.origin` - automatically uses correct domain
- Added better error handling and logging
- Added credentials: 'include' for CORS

### ✅ 2. Server Configuration
- Added CORS with credentials support
- Added request logging for debugging
- Using `process.env.PORT` for Render

### ✅ 3. Error Handling
- Better error messages in console
- User-friendly error messages
- Debug logging for API calls

---

## Testing Steps

### 1. Check Admin PIN
- Current PIN: `1999`
- Try logging in with this PIN
- Check browser console (F12) for debug logs

### 2. Check API Calls
- Open browser console (F12)
- Look for `[API]` logs showing requests
- Check for any errors

### 3. Test Functions
- Try adding an employee
- Try checking in/out
- Try viewing tasks

---

## Debugging on Render

### Check Render Logs
1. Go to Render dashboard
2. Click on your service
3. Go to "Logs" tab
4. Look for:
   - `[API]` logs showing requests
   - Any error messages
   - Server startup messages

### Check Browser Console
1. Open your Render URL
2. Press F12 (Developer Tools)
3. Go to "Console" tab
4. Look for:
   - `[API]` logs
   - `[APP]` logs
   - `[AUTH]` logs
   - Any error messages

---

## Common Issues

### Issue: "Invalid PIN"
**Solution**: Use PIN `1999` (current value in code)

### Issue: "Error loading data"
**Solution**: 
1. Check Render logs for server errors
2. Check browser console for API errors
3. Verify server is running on Render

### Issue: "CORS error"
**Solution**: Already fixed - CORS is configured to allow all origins

### Issue: "404 Not Found"
**Solution**: 
1. Check API endpoint URLs in console
2. Verify routes exist in server.js
3. Check Render logs for route errors

---

## Changing Admin PIN

To change the admin PIN:

1. Edit `app.js` line 4:
   ```javascript
   const ADMIN_PIN = '1999'; // Change to your new PIN
   ```

2. Commit and push to GitHub:
   ```bash
   git add app.js
   git commit -m "Change admin PIN"
   git push
   ```

3. Render will auto-deploy
4. Use new PIN to login

---

## Verification Checklist

- [ ] Server starts without errors on Render
- [ ] Frontend loads correctly
- [ ] Can login with PIN `1999`
- [ ] Can add employees
- [ ] Can check in/out
- [ ] Can view tasks
- [ ] No errors in browser console
- [ ] No errors in Render logs

---

## Still Having Issues?

1. **Check Render Logs**: Look for server errors
2. **Check Browser Console**: Look for API errors
3. **Verify PIN**: Make sure you're using `1999`
4. **Check Network Tab**: Verify API requests are going to Render URL, not localhost

If issues persist, share:
- Render logs
- Browser console errors
- Network tab screenshots

