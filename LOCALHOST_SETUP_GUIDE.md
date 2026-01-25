# Running ZORDER_SET_ENTRY Fiori App on Localhost

## 🚀 Quick Start Guide

This guide will help you run the Hospital Order Set Entry Fiori application on your local machine.

---

## Prerequisites

Before you begin, ensure you have the following installed:

### 1. Node.js and npm
- **Node.js** version 16.x or higher
- **npm** version 8.x or higher

Check your versions:
```bash
node --version
npm --version
```

Download from: https://nodejs.org/

### 2. SAP Backend Access
- Access to SAP backend server
- Valid SAP credentials (username/password)
- Network connectivity to SAP system
- OData service `ZORDERSET_ENTRY_SRV` must be active

---

## Installation Steps

### Step 1: Navigate to Project Directory
```bash
cd /Users/mohamedelsahar/Downloads/siph/ZORDER_SET_ENTRY
```

### Step 2: Install Dependencies
```bash
npm install
```

This will install:
- UI5 CLI tools
- UI5 middleware for proxy
- Build tools

**Expected output:**
```
added 250+ packages in 30s
```

---

## Configuration

### Step 3: Configure SAP Backend Connection

You have **two options** for configuring the backend:

#### Option A: Edit ui5.yaml directly (Quick Test)

Open `ui5.yaml` and update the proxy configuration:

```yaml
server:
  customMiddleware:
    - name: ui5-middleware-simpleproxy
      afterMiddleware: compression
      mountPath: /sap
      configuration:
        baseUri: "https://your-sap-server.hospital.com:8000"
        strictSSL: false
        username: "YOUR_USERNAME"
        password: "YOUR_PASSWORD"
```

**Replace**:
- `your-sap-server.hospital.com:8000` → Your actual SAP server URL
- `YOUR_USERNAME` → Your SAP username
- `YOUR_PASSWORD` → Your SAP password

⚠️ **Security Warning**: Don't commit credentials to version control!

#### Option B: Use Environment Variables (Recommended for Production)

1. Copy the example environment file:
```bash
cp .env.example .env
```

2. Edit `.env` file with your credentials:
```bash
SAP_HOST=your-sap-server.hospital.com
SAP_PORT=8000
SAP_PROTOCOL=https
SAP_USER=your_username
SAP_PASSWORD=your_password
```

3. Update `ui5.yaml` to use environment variables:
```yaml
server:
  customMiddleware:
    - name: ui5-middleware-simpleproxy
      afterMiddleware: compression
      mountPath: /sap
      configuration:
        baseUri: "${env.SAP_PROTOCOL}://${env.SAP_HOST}:${env.SAP_PORT}"
        strictSSL: false
        username: ${env.SAP_USER}
        password: ${env.SAP_PASSWORD}
```

---

## Running the Application

### Step 4: Start the Development Server

```bash
npm start
```

**Alternative command:**
```bash
npx ui5 serve --port 8080 --open index.html
```

**Expected output:**
```
Server started
URL: http://localhost:8080

✔ Server started
✔ Serving application at http://localhost:8080
```

The application will automatically open in your default browser at:
```
http://localhost:8080/index.html
```

---

## Verification Steps

### 1. Check Application Loads
- Browser should open automatically
- You should see the "Standing Order" application login/patient search screen

### 2. Check Backend Connection
Open browser console (F12) and check for:
- ✅ No CORS errors
- ✅ OData metadata loaded
- ✅ No 401/403 authentication errors

### 3. Test Basic Operations
1. Try searching for a patient
2. Check if data loads from SAP backend
3. Verify no connection errors in console

---

## Troubleshooting

### Issue 1: npm install fails

**Error**: `Cannot find module '@ui5/cli'`

**Solution**:
```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules
rm -rf node_modules package-lock.json

# Reinstall
npm install
```

---

### Issue 2: Server won't start

**Error**: `Port 8080 already in use`

**Solution**:
```bash
# Use a different port
npx ui5 serve --port 8081 --open index.html
```

Or kill the process using port 8080:
```bash
# On Mac/Linux
lsof -ti:8080 | xargs kill -9

# On Windows
netstat -ano | findstr :8080
taskkill /PID <PID> /F
```

---

### Issue 3: CORS errors

**Error**: `Access to fetch at '...' has been blocked by CORS policy`

**Solution**: The `ui5-middleware-simpleproxy` should handle this. If you still see CORS errors:

1. Verify proxy configuration in `ui5.yaml`:
```yaml
mountPath: /sap  # Must match the path in manifest.json
```

2. Check that manifest.json uses relative path:
```json
"uri": "/sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/"
```

3. Clear browser cache and restart server

---

### Issue 4: 401 Unauthorized / 403 Forbidden

**Error**: Authentication failed

**Solution**:
1. Verify SAP credentials in `ui5.yaml` or `.env`
2. Check user is not locked in SAP (transaction SU01)
3. Verify user has required authorizations:
   - `/IWFND/RT_GW_USER`
   - Access to `ZORDERSET_ENTRY_SRV`
4. Test credentials directly in SAP GUI

---

### Issue 5: 404 Service Not Found

**Error**: `404 Not Found` for OData service

**Solution**:
1. Verify service is active in SAP:
   - Transaction: `/IWFND/MAINT_SERVICE`
   - Service: `ZORDERSET_ENTRY_SRV`
   - System Alias: Should be registered

2. Test service directly:
```
https://your-sap-server:8000/sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/$metadata
```

3. Check ICF nodes are active (transaction SICF)

---

### Issue 6: SSL Certificate errors

**Error**: `DEPTH_ZERO_SELF_SIGNED_CERT` or SSL errors

**Solution**: Already configured in `ui5.yaml`:
```yaml
strictSSL: false
```

If still issues, you may need to:
```bash
# Set Node environment variable
export NODE_TLS_REJECT_UNAUTHORIZED=0

# Then start server
npm start
```

⚠️ **Only for development! Never use in production.**

---

### Issue 7: Empty page or white screen

**Possible causes and solutions**:

1. **Check browser console** (F12) for JavaScript errors
2. **SAPUI5 not loading**: Verify internet connection (UI5 CDN) or configure local UI5 SDK
3. **Component not found**: Check Component.js exists in webapp/
4. **Manifest.json errors**: Validate JSON syntax

**Test with simplified index.html**:
Add this temporarily to test UI5 loading:
```html
<script>
    console.log("UI5 Version:", sap.ui.version);
    console.log("UI5 Core loaded:", !!sap.ui.getCore());
</script>
```

---

## Alternative: Run Without Backend (Mock Data)

If you don't have backend access yet, you can run with mock data:

### Step 1: Create mock server

Create file: `webapp/localService/mockserver.js`
```javascript
sap.ui.define([
    "sap/ui/core/util/MockServer"
], function (MockServer) {
    "use strict";
    
    return {
        init: function () {
            var oMockServer = new MockServer({
                rootUri: "/sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/"
            });
            
            var sPath = sap.ui.require.toUrl("com/siph/orderset/entry/localService");
            oMockServer.simulate(sPath + "/metadata.xml", sPath + "/mockdata");
            
            oMockServer.start();
        }
    };
});
```

### Step 2: Update index.html to use mock server
Add before Component loading:
```html
<script>
    sap.ui.require(["com/siph/orderset/entry/localService/mockserver"], function (mockserver) {
        mockserver.init();
        // Then load component
    });
</script>
```

---

## Advanced Configuration

### Using Local UI5 SDK (Offline Development)

If you want to work offline:

1. Download SAPUI5 SDK from https://tools.hana.ondemand.com/

2. Update `ui5.yaml`:
```yaml
framework:
  name: SAPUI5
  version: "1.108.0"
  libraries:
    - name: sap.m
    - name: sap.ui.core
    - name: sap.ui.layout
  # Add local SDK path
  providers:
    - name: SAPUI5
      path: "/path/to/sapui5-sdk"
```

3. Update `index.html`:
```html
<script id="sap-ui-bootstrap"
    src="/path/to/sapui5-sdk/resources/sap-ui-core.js"
    ...>
</script>
```

---

### Enabling Debug Mode

Add to URL parameters:
```
http://localhost:8080/index.html?sap-ui-debug=true
```

Or in index.html:
```html
<script id="sap-ui-bootstrap"
    src="/resources/sap-ui-core.js"
    data-sap-ui-debug="true"
    ...>
</script>
```

---

### Using Different SAP Client

Update proxy configuration:
```yaml
configuration:
  baseUri: "https://your-sap-server:8000?sap-client=100"
```

---

## Useful npm Commands

```bash
# Start development server
npm start

# Start on different port
npx ui5 serve --port 8081

# Build production bundle
npm run build

# Serve production build
npm run serve:dist

# Check UI5 CLI version
npx ui5 --version

# Update dependencies
npm update
```

---

## Application URLs

After starting the server:

### Main Application
```
http://localhost:8080/index.html
```

### Test Different Routes
```
http://localhost:8080/index.html#/master
http://localhost:8080/index.html#/patientsearch
```

### UI5 Diagnostics
```
http://localhost:8080/index.html?sap-ui-debug=true#/patientsearch
```

---

## Development Workflow

### Typical Development Session:

1. **Start server**:
   ```bash
   npm start
   ```

2. **Make code changes** in `webapp/` folder

3. **Browser auto-refreshes** (live reload enabled)

4. **Check console** for errors

5. **Test in browser**

6. **Stop server**: Press `Ctrl+C` in terminal

---

## File Structure Overview

```
ZORDER_SET_ENTRY/
├── package.json          # Dependencies and scripts
├── ui5.yaml             # UI5 tooling configuration
├── .env                 # Environment variables (create from .env.example)
├── webapp/
│   ├── index.html       # Entry point
│   ├── manifest.json    # App descriptor
│   ├── Component.js     # Main component
│   ├── controller/      # Controllers
│   ├── view/           # Views (XML)
│   ├── model/          # Models
│   ├── css/            # Stylesheets
│   └── i18n/           # Translations
└── docs/               # Documentation
```

---

## Next Steps

### After Successfully Running:

1. ✅ **Test Patient Search**
2. ✅ **Test Order Set Selection**
3. ✅ **Test Order Creation**
4. ✅ **Verify Backend Integration**

### If Developing:

1. 📖 Review documentation in `/docs/`
2. 🔧 Check `ODATA_INTEGRATION_GUIDE.md` for API details
3. 🧪 Use `ODATA_SERVICE_TESTING_URLS.md` for testing
4. 👨‍💻 Review `DEVELOPER_TRANSACTIONS_GUIDE.md` for SAP access

---

## Common Development Tasks

### Adding New Features
1. Create view in `webapp/view/`
2. Create controller in `webapp/controller/`
3. Update routing in `manifest.json`
4. Test locally

### Debugging Backend Calls
1. Open browser DevTools (F12)
2. Go to Network tab
3. Filter by "odata" or "XHR"
4. Check request/response

### Checking OData Calls
```javascript
// In browser console
var oModel = sap.ui.getCore().getModel();
console.log(oModel.getServiceMetadata());
```

---

## Support & Resources

### Documentation Files
- `ODATA_INTEGRATION_GUIDE.md` - Complete OData API reference
- `ODATA_SERVICE_TESTING_URLS.md` - Test URLs for all services
- `DEVELOPER_TRANSACTIONS_GUIDE.md` - SAP transactions needed
- `EXECUTIVE_SUMMARY_ARCHITECTURE.md` - System architecture

### UI5 Resources
- SAPUI5 Documentation: https://sapui5.hana.ondemand.com/
- UI5 Tooling: https://sap.github.io/ui5-tooling/
- OpenUI5: https://openui5.org/

### Getting Help
1. Check browser console for errors
2. Check `/IWFND/ERROR_LOG` in SAP
3. Review this troubleshooting guide
4. Check network tab for failed requests

---

## Production Deployment

⚠️ **This localhost setup is for development only!**

For production deployment:
1. Build the application: `npm run build`
2. Deploy to SAP system via transaction `/UI5/UI5_REPOSITORY_LOAD`
3. Or use SAP Cloud Platform
4. Or deploy to SAP Fiori Launchpad

See SAP documentation for deployment procedures.

---

## Security Notes

⚠️ **IMPORTANT**:
1. **Never commit `.env` file** with real credentials
2. **Never commit credentials in `ui5.yaml`**
3. **Use environment variables for production**
4. **Change default passwords**
5. **Enable SSL in production**
6. **Review SAP authorization objects**

---

## FAQ

**Q: Can I use this without SAP backend?**  
A: Yes, but you'll need to set up a mock server (see "Run Without Backend" section)

**Q: What UI5 version is required?**  
A: Minimum 1.30.0, recommended 1.108.0 or higher

**Q: Can I use OpenUI5 instead of SAPUI5?**  
A: Yes, change framework in `ui5.yaml` to OpenUI5

**Q: Port 8080 is taken, what do I do?**  
A: Use different port: `npx ui5 serve --port 8081`

**Q: How do I enable HTTPS locally?**  
A: Add to `ui5.yaml`: `server: { settings: { https: true } }`

---

## Version Information

- **Application Version**: 1.0.0
- **UI5 Version**: 1.108.0 (recommended)
- **Node.js**: 16.x or higher
- **npm**: 8.x or higher

---

**Last Updated**: January 2026  
**Maintained By**: SIPH Development Team

---

**Good luck with your development! 🚀**
