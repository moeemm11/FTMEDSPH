# 🚀 QUICK START - Run Application on Localhost

## ⚡ Fast Track (3 Steps)

### Step 1: Configure SAP Backend

Copy the example environment file:
```bash
cp .env.example .env
```

Edit `.env` file and replace with YOUR SAP details:
```env
SAP_HOST=your-actual-sap-server.hospital.com
SAP_PORT=8000
SAP_PROTOCOL=https
SAP_USER=your_sap_username
SAP_PASSWORD=your_sap_password
```

**OR** edit `ui5.yaml` directly (lines 10-13):
```yaml
baseUri: "https://YOUR_SAP_SERVER:8000"
username: "YOUR_USERNAME"
password: "YOUR_PASSWORD"
```

---

### Step 2: Start the Application

**Option A: Quick Start Script (Recommended)**
```bash
./start.sh
```

**Option B: Manual Start**
```bash
npm start
```

---

### Step 3: Open Browser

The application will automatically open at:
```
http://localhost:8080/index.html
```

**Or manually open:** http://localhost:8080/index.html

---

## ✅ Verify It Works

### 1. Check Application Loads
- You should see "Standing Order" application
- Patient search screen appears

### 2. Check Backend Connection
Press **F12** (Developer Tools) → Console:
- ✅ No red errors
- ✅ No "CORS" errors
- ✅ No "401 Unauthorized" errors

### 3. Test Patient Search
- Try searching for a patient
- If data loads = SUCCESS! 🎉

---

## 🐛 Common Issues

### Issue: "Cannot find module '@ui5/cli'"
```bash
# Run in project directory:
npm install
```

### Issue: "Port 8080 already in use"
```bash
# Kill the process:
lsof -ti:8080 | xargs kill -9

# Or use different port:
npx ui5 serve --port 8081 --open index.html
```

### Issue: "401 Unauthorized"
- Check SAP username/password in `.env` or `ui5.yaml`
- Verify user is active in SAP (not locked)

### Issue: "404 Service Not Found"
- Verify SAP service is active (transaction `/IWFND/MAINT_SERVICE`)
- Check `ZORDERSET_ENTRY_SRV` is registered

### Issue: "CORS Error"
- Should be handled by proxy
- Verify `ui5.yaml` has correct `mountPath: /sap`

---

## 📝 Important Notes

⚠️ **BEFORE STARTING:**
1. ✅ Make sure you have SAP backend access
2. ✅ Know your SAP server URL
3. ✅ Have valid SAP credentials
4. ✅ Service `ZORDERSET_ENTRY_SRV` is active in SAP

⚠️ **SECURITY:**
- Never commit `.env` file to Git
- Never share credentials publicly
- This is for development only

---

## 🎯 Next Steps After Running

### Test These Features:
1. **Patient Search** - Search for a patient by VMA/MRN
2. **Order Set Catalog** - Browse available order sets
3. **Create Order** - Try creating a test order
4. **View History** - Check order history

### For Developers:
- Read: `ODATA_INTEGRATION_GUIDE.md`
- Check: `docs/DEVELOPER_TRANSACTIONS_GUIDE.md`
- Test APIs: `docs/ODATA_SERVICE_TESTING_URLS.md`

---

## 🆘 Need Help?

**Full Setup Guide:** `LOCALHOST_SETUP_GUIDE.md`

**Detailed Troubleshooting:** Section 6 in `LOCALHOST_SETUP_GUIDE.md`

**Documentation:** All files in `/docs/` folder

---

## 💡 Pro Tips

### Speed Up Development:
```bash
# Auto-reload on file changes (already enabled)
# Just edit files and save - browser refreshes automatically
```

### Debug Backend Calls:
```bash
# Press F12 → Network tab → Filter by "odata"
# See all requests/responses to SAP backend
```

### Test OData Directly:
```bash
# In browser, visit:
http://localhost:8080/sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/$metadata
```

---

**That's it! You're ready to go! 🚀**

Run: `./start.sh` and start developing!
