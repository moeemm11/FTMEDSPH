# ZORDER_SET_ENTRY - Hospital Order Set Entry Application

## 🏥 Overview

This is a SAP Fiori application for Hospital Order Set Entry system, allowing healthcare professionals to manage patient orders including:
- 💊 Medical Orders (Medications)
- 🔬 Clinical Orders (Lab tests, procedures)
- 📋 Physician Orders
- 📝 Order Sets (Pre-defined order templates)

---

## 🚀 Quick Start

### Prerequisites
- **Node.js** 16.x or higher
- **npm** 8.x or higher
- **SAP Backend** access with credentials
- **Network access** to SAP system

### Installation & Running

1. **Navigate to project directory:**
   ```bash
   cd /Users/mohamedelsahar/Downloads/siph/ZORDER_SET_ENTRY
   ```

2. **Configure SAP backend:**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` file with your SAP credentials:
   ```env
   SAP_HOST=your-sap-server.hospital.com
   SAP_PORT=8000
   SAP_PROTOCOL=https
   SAP_USER=your_username
   SAP_PASSWORD=your_password
   ```

3. **Quick start (recommended):**
   ```bash
   ./start.sh
   ```

   **OR manually:**
   ```bash
   npm install  # First time only
   npm start    # Start server
   ```

4. **Open browser:**
   ```
   http://localhost:8080/index.html
   ```

---

## 📖 Documentation

### Setup & Configuration
- **[LOCALHOST_SETUP_GUIDE.md](./LOCALHOST_SETUP_GUIDE.md)** - Complete setup guide with troubleshooting

### Technical Documentation
- **[ODATA_INTEGRATION_GUIDE.md](./ODATA_INTEGRATION_GUIDE.md)** - OData service integration details
- **[ODATA_SERVICE_TESTING_URLS.md](./docs/ODATA_SERVICE_TESTING_URLS.md)** - Example service URLs for testing
- **[DEVELOPER_TRANSACTIONS_GUIDE.md](./docs/DEVELOPER_TRANSACTIONS_GUIDE.md)** - SAP transactions for developers

### Architecture & Design
- **[EXECUTIVE_SUMMARY_ARCHITECTURE.md](./docs/EXECUTIVE_SUMMARY_ARCHITECTURE.md)** - System architecture overview
- **[DATA_FLOWS_COMPLETE.md](./docs/DATA_FLOWS_COMPLETE.md)** - Detailed data flow diagrams

### Enhancement Guides
- **[docs/09_ENHANCEMENT_STRATEGIES.md](./docs/09_ENHANCEMENT_STRATEGIES.md)** - How to add new features
- **[docs/10_PERFORMANCE_OPTIMIZATION.md](./docs/10_PERFORMANCE_OPTIMIZATION.md)** - Performance tips
- **[FREETEXT_MEDICATION_IMPLEMENTATION.md](./docs/FREETEXT_MEDICATION_IMPLEMENTATION.md)** - Free-text medication feature

---

## 🛠️ Configuration Files

### Key Files
- **`package.json`** - npm dependencies and scripts
- **`ui5.yaml`** - UI5 tooling configuration (⚠️ update SAP server here)
- **`.env`** - Environment variables (create from `.env.example`)
- **`webapp/manifest.json`** - Application descriptor

### Update SAP Backend Connection

**Option 1: Using .env (Recommended)**
```env
SAP_HOST=sap-server.hospital.com
SAP_PORT=8000
SAP_USER=your_username
SAP_PASSWORD=your_password
```

**Option 2: Edit ui5.yaml directly**
```yaml
server:
  customMiddleware:
    - name: ui5-middleware-simpleproxy
      configuration:
        baseUri: "https://your-sap-server:8000"
        username: "YOUR_USERNAME"
        password: "YOUR_PASSWORD"
```

---

## 📂 Project Structure

```
ZORDER_SET_ENTRY/
├── webapp/                     # Application source
│   ├── index.html             # Entry point
│   ├── manifest.json          # App descriptor
│   ├── Component.js           # Main component
│   ├── controller/            # Controllers
│   │   ├── PatientSearch.controller.js
│   │   ├── Master.controller.js
│   │   ├── Detail.controller.js
│   │   └── orderreview/       # Order review controllers
│   ├── view/                  # XML views
│   ├── model/                 # Data models
│   ├── util/                  # Utility functions
│   ├── css/                   # Stylesheets
│   └── i18n/                  # Translations
├── docs/                      # Documentation
├── package.json               # Dependencies
├── ui5.yaml                   # UI5 configuration
├── .env                       # Environment config (create this)
└── start.sh                   # Quick start script
```

---

## 🎯 Available npm Scripts

```bash
# Start development server (opens browser automatically)
npm start

# Start on different port
npx ui5 serve --port 8081 --open index.html

# Build production bundle
npm run build

# Serve production build
npm run serve:dist
```

---

## 🧪 Testing the Application

### 1. Test Backend Connection

Open browser console (F12) and check:
- ✅ No CORS errors
- ✅ OData metadata loads
- ✅ No 401/403 errors

### 2. Test Service URLs

Visit these URLs to verify backend:
```
# Metadata
http://localhost:8080/sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/$metadata

# Patient search
http://localhost:8080/sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/PatientInfoSet(...)
```

See **[ODATA_SERVICE_TESTING_URLS.md](./docs/ODATA_SERVICE_TESTING_URLS.md)** for complete list.

---

## 🐛 Troubleshooting

### Port 8080 already in use
```bash
# Kill process using port 8080
lsof -ti:8080 | xargs kill -9

# Or use different port
npx ui5 serve --port 8081 --open index.html
```

### Cannot connect to SAP backend
1. Verify SAP server URL in `ui5.yaml` or `.env`
2. Check SAP credentials
3. Verify SAP service is active: `/IWFND/MAINT_SERVICE`
4. Test service directly in browser

### CORS errors
- Should be handled by `ui5-middleware-simpleproxy`
- Verify `mountPath: /sap` in `ui5.yaml`
- Check manifest.json uses `/sap/opu/odata/...`

### 401 Unauthorized
- Check username/password in `ui5.yaml` or `.env`
- Verify user is not locked (SAP transaction SU01)
- Check user has `/IWFND/RT_GW_USER` authorization

### Empty/white screen
1. Check browser console for errors
2. Verify SAPUI5 loads (check Network tab)
3. Check Component.js exists
4. Validate manifest.json syntax

**See [LOCALHOST_SETUP_GUIDE.md](./LOCALHOST_SETUP_GUIDE.md) for detailed troubleshooting.**

---

## 🔒 Security Notes

⚠️ **IMPORTANT**:
- **Never commit `.env`** with real credentials
- **Never commit passwords in `ui5.yaml`**
- **Use environment variables for production**
- **This setup is for development only**
- **Enable SSL in production**

Add to `.gitignore`:
```
.env
.env.local
```

---

## 🌐 Browser Support

Recommended browsers:
- ✅ Google Chrome (latest)
- ✅ Mozilla Firefox (latest)
- ✅ Microsoft Edge (latest)
- ✅ Safari (latest)

---

## 📱 Application Features

### Patient Management
- 🔍 Patient search by VMA/MRN
- 👤 Patient demographics and photo
- 📊 Patient allergies and risk factors
- 📈 Weight, height, BMI, BSA calculations

### Order Set Management
- 📚 Browse order set catalog
- 🔎 Fuzzy search for order sets
- 📋 Pre-configured order templates
- 🏥 Department-specific order sets

### Order Entry
- 💊 Medical Orders (medications, infusions)
- 🔬 Clinical Orders (labs, procedures)
- 📝 Physician Orders (nursing instructions)
- ⚡ STAT order flagging
- 📄 Order preview (PDF)

### Order Review
- 📜 Order history view
- 🔄 Medication reconciliation
- ✏️ Order modification
- ❌ Order cancellation
- 🏷️ Drug substitution

---

## 🚢 Deployment

**This localhost setup is for development only.**

For production deployment:
1. Build: `npm run build`
2. Deploy to SAP via `/UI5/UI5_REPOSITORY_LOAD`
3. Or deploy to SAP Cloud Platform
4. Configure Fiori Launchpad

---

## 🤝 Development

### Making Changes
1. Edit files in `webapp/` folder
2. Browser auto-refreshes (live reload)
3. Check console for errors
4. Test changes

### Adding New Features
1. Read **[docs/09_ENHANCEMENT_STRATEGIES.md](./docs/09_ENHANCEMENT_STRATEGIES.md)**
2. Create new view/controller
3. Update routing in `manifest.json`
4. Test locally
5. Deploy to SAP

### Debugging
- Press **F12** for DevTools
- Add breakpoints in Sources tab
- Check Network tab for OData calls
- View Console for errors

---

## 📚 Learning Resources

### SAPUI5 Documentation
- Official Docs: https://sapui5.hana.ondemand.com/
- OpenUI5: https://openui5.org/
- UI5 Tooling: https://sap.github.io/ui5-tooling/

### Project Documentation
- All guides in `/docs/` folder
- Code comments in source files
- Examples in testing guide

---

## 🆘 Getting Help

1. **Check browser console** (F12) for JavaScript errors
2. **Check Network tab** for failed OData requests
3. **Review troubleshooting** in LOCALHOST_SETUP_GUIDE.md
4. **Check SAP error log** (`/IWFND/ERROR_LOG`)
5. **Review documentation** in `/docs/` folder

---

## 📋 Checklist Before First Run

- [ ] Node.js and npm installed
- [ ] Dependencies installed (`npm install`)
- [ ] `.env` file created from `.env.example`
- [ ] SAP server URL configured
- [ ] SAP credentials configured
- [ ] Network access to SAP system verified
- [ ] SAP OData service is active
- [ ] User has required authorizations

---

## 🎓 Quick Tips

### First Time Users
1. Start with **[LOCALHOST_SETUP_GUIDE.md](./LOCALHOST_SETUP_GUIDE.md)**
2. Configure backend connection
3. Run `npm start`
4. Test patient search first

### Developers
1. Review **[ODATA_INTEGRATION_GUIDE.md](./ODATA_INTEGRATION_GUIDE.md)**
2. Check **[DEVELOPER_TRANSACTIONS_GUIDE.md](./docs/DEVELOPER_TRANSACTIONS_GUIDE.md)**
3. Use **[ODATA_SERVICE_TESTING_URLS.md](./docs/ODATA_SERVICE_TESTING_URLS.md)** for API testing

### Testers
1. Use **[ODATA_SERVICE_TESTING_URLS.md](./docs/ODATA_SERVICE_TESTING_URLS.md)**
2. Test in `/IWFND/GW_CLIENT` transaction
3. Check data in SE16N

---

## 📞 Support

### Documentation Files
- Setup: `LOCALHOST_SETUP_GUIDE.md`
- API Reference: `ODATA_INTEGRATION_GUIDE.md`
- Testing: `docs/ODATA_SERVICE_TESTING_URLS.md`
- Development: `docs/DEVELOPER_TRANSACTIONS_GUIDE.md`
- Architecture: `docs/EXECUTIVE_SUMMARY_ARCHITECTURE.md`

### SAP Transactions
- Service Admin: `/IWFND/MAINT_SERVICE`
- Gateway Client: `/IWFND/GW_CLIENT`
- Error Log: `/IWFND/ERROR_LOG`
- User Admin: `SU01`

---

## 📝 Version Information

- **Application**: v1.0.0
- **UI5 Framework**: 1.108.0
- **OData Service**: ZORDERSET_ENTRY_SRV
- **Node.js**: 16.x or higher

---

## 📄 License

UNLICENSED - Private hospital system

---

**Made with ❤️ by SIPH Development Team**

**Last Updated**: January 2026

---

## 🚀 Ready to Start?

```bash
# Quick start in 3 steps:
1. cp .env.example .env    # Create config
2. Edit .env               # Add SAP details
3. ./start.sh             # Start server!
```

**Application will be available at: http://localhost:8080/index.html**

**Good luck! 🎉**
