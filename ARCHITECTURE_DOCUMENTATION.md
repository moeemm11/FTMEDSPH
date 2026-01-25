# ZORDER_SET_ENTRY - SAP Fiori Application Architecture Documentation

## 📋 Application Overview

**Application ID**: `com.siph.orderset.entry`  
**Purpose**: Hospital Order Set Entry System for managing Medical Orders (MO), Clinical Orders (CO), and Physician Orders (PO)  
**Type**: SAP UI5/Fiori Application with Master-Detail pattern  
**OData Version**: V2.0  
**Language**: Thai (th-TH)

---

## 🗂️ Application Structure

```
ZORDER_SET_ENTRY/
├── webapp/
│   ├── Component.js              # Main component with initialization
│   ├── manifest.json             # App configuration & routing
│   ├── index.html               # Entry point
│   ├── neo-app.json             # SAP Cloud deployment config
│   │
│   ├── controller/              # Business Logic Controllers
│   │   ├── App.controller.js
│   │   ├── BaseController.js    # Base class with common methods
│   │   ├── PatientSearch.controller.js
│   │   ├── Master.controller.js
│   │   ├── Detail.controller.js
│   │   ├── SplitView.controller.js
│   │   ├── OrderHistory.controller.js
│   │   ├── ReviewOrder.controller.js
│   │   └── orderreview/
│   │       ├── OrderReviewHome.controller.js
│   │       ├── ReviewNewOrder.controller.js
│   │       ├── SectionMOAddOrEdit.controller.js
│   │       ├── SectionCOAddOrEdit.controller.js
│   │       ├── SectionPOAddOrEdit.controller.js
│   │       ├── SectionCopyMO.controller.js
│   │       ├── SectionCopyCO.controller.js
│   │       ├── SectionCopyPO.controller.js
│   │       ├── SectionEditOrder.controller.js
│   │       └── SectionOffOrder.controller.js
│   │
│   ├── view/                    # XML View Definitions
│   │   ├── App.view.xml
│   │   ├── PatientSearch.view.xml
│   │   ├── Master.view.xml
│   │   ├── Detail.view.xml
│   │   ├── SplitView.view.xml
│   │   ├── OrderHistory.view.xml
│   │   ├── ReviewOrder.view.xml
│   │   ├── orderreview/         # 55+ XML files for sections
│   │   └── orderhistory/
│   │
│   ├── model/
│   │   └── models.js            # Model creation utilities
│   │
│   ├── util/
│   │   └── Formatter.js         # Format/helper functions
│   │
│   ├── i18n/
│   │   └── i18n.properties      # Internationalization texts
│   │
│   ├── css/
│   │   └── style.css
│   │
│   └── asset/
│       ├── images/
│       └── font/                # Custom icon fonts
```

---

## 🛣️ Routing Configuration

### Routes Defined in manifest.json

| Route Pattern | Name | Target Views | Purpose |
|--------------|------|--------------|---------|
| `""` | main | PatientSearch | Entry point - patient search |
| `orderStart` | orderStart | Master + Detail | Create order sets (split view) |
| `OrderHistory` | OrderHistory | OrderHistory | View order history |
| `reviewOrder` | reviewOrder | ReviewOrder | Review orders summary |
| `orderReviewStart` | orderReviewStart | OrderReviewHome | Start order review/creation |
| `reviewNewOrder` | reviewNewOrder | ReviewNewOrder | Create new order |
| `orderHistoryTab` | orderHistoryTab | OrderHistoryList | Order history with tabs |

### Nested Targets (Dynamic Sections)

- `moSectionTarget` - Medical Order section
- `coSectionTarget` - Clinical Order section  
- `poSectionTarget` - Physician Order section
- `copyMOSectionTarget` - Copy MO section
- `copyCOSectionTarget` - Copy CO section
- `copyPOSectionTarget` - Copy PO section
- `offOrderSectionTarget` - Discontinue orders
- `editOrderSectionTarget` - Edit existing orders

---

## 🔌 OData Service Integration

### Primary OData Service

**Service**: `ZORDERSET_ENTRY_SRV`  
**Endpoint**: `/sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/`  
**Version**: OData V2.0  
**Batch Mode**: Disabled (`setUseBatch(false)`)

### Entity Sets

#### 1. Patient & Case Management

| Entity Set | Key Fields | Purpose | Usage Location |
|-----------|-----------|---------|----------------|
| `PatientInfoSet` | Einri, Patnr, Falnr, Lfdbew | Patient details, allergy, risk factors | Master.controller.js, OrderReviewHome.controller.js |

#### 2. Order Set Management

| Entity Set | Navigation Properties | Purpose |
|-----------|----------------------|---------|
| `OrderSetHeaderSet` | UserGroupCOSet, UserGroupMOSet, UserGroupPOSet, OrderSetFolderSet, ClinicalOrderSet, MedicalOrderSet, PhysicianOrderSet, InfusionItemSet | Order set header with all related orders |
| `OrderSetFolderSet` | - | Folder structure for organizing orders |

#### 3. Medical Orders (MO)

| Entity Set | Purpose | Cached on Startup |
|-----------|---------|-------------------|
| `MOHelpDrugNameSet` | Drug name search/autocomplete | ❌ |
| `MOHelpOrderTypeSet` | Medical order types (40/45/60/70/80) | ✅ (IPD/OPD/All) |
| `MOHelpLocalizationSet` | Administration sites (IV, IM, PO, etc.) | ✅ |
| `MOHelpCycleSet` | Administration cycles (QD, BID, TID, etc.) | ✅ |
| `MOHelpRouteSet` | Administration routes | ✅ |
| `MOHelpCDSReasonSet` | Clinical Decision Support reasons | ✅ |
| `DrugInfoSet` | Detailed drug info with dosage units | ❌ |
| `InfusionFRateDurUnitSet` | Flow rate/duration units | ✅ |
| `InfusionItemSet` | Infusion components | ❌ |
| `InfusionDoseUnitSet` | Infusion dosage units | ❌ |

#### 4. Clinical Orders (CO)

| Entity Set | Purpose | Cached |
|-----------|---------|--------|
| `ClinicalOrderHelpSet` | Clinical order search | ❌ |
| `ClinicalOrderHelpContextSet` | Context help | ✅ |

#### 5. Physician Orders (PO)

| Entity Set | Purpose | Cached |
|-----------|---------|--------|
| `POHelpNameSet` | Physician order search | ❌ (cached after first load) |
| `POHelpOrderTypeSet` | PO order types | ✅ |

#### 6. Authorization & Configuration

| Entity Set | Key Field | Purpose | Cached |
|-----------|-----------|---------|--------|
| `PhysicianInfoSet` | VMA | Physician user info | ✅ (Current user) |
| `PhysicianRoleSet` | UNAME, ROLE_NAME | User role authorization | ✅ |
| `DoctorOrdScreenAttrSet` | - | Screen field authorization | ✅ |
| `ZORDSConstantSet` | Constant key | System configuration | ✅ (Selected keys) |
| `DocumentStatusSet` | Falnr | PMD/Doctor release status | ❌ |

### Function Imports

| Function | Method | Parameters | Purpose | Usage |
|----------|--------|-----------|---------|-------|
| `CheckCODuplicate` | GET | ServiceCode, ServiceText, NoDay, PatientNo, CaseNo | Validate duplicate clinical orders | BaseController.js, OrderReviewHome.controller.js |
| `WSPUpdateSet` | GET | Mode, ChannelExt | Update workspace/session (MED_COMREC mode) | Component.js (exitDoctorApp) |

---

## 🎮 Controller Architecture

### Controller Hierarchy

```
BaseController (com.siph.orderset.entry.controller.BaseController)
│
├── PatientSearch.controller.js
├── Master.controller.js
├── Detail.controller.js
├── SplitView.controller.js
├── OrderHistory.controller.js
├── ReviewOrder.controller.js
│
└── orderreview/
    ├── OrderReviewHome.controller.js
    ├── ReviewNewOrder.controller.js
    └── Section*.controller.js (8 section controllers)
```

---

## 📘 Core Controllers Details

### 1. Component.js - Application Bootstrap

**Location**: `/webapp/Component.js`

#### Key Methods

| Method | Line | Purpose |
|--------|------|---------|
| `init()` | 61-195 | Initialize app, set language, load cached data, register icons |
| `getAndSetPhysicianInfo()` | 196-214 | Get logged physician info from VMA |
| `getDoctorOrdScreenAttr()` | 216-233 | Get screen authorization attributes |
| `getCDSReason()` | 234-250 | Cache CDS reasons |
| `getAllMOOrderType()` | 251-293 | Cache MO order types by case type |
| `getCycle()` | 294-310 | Cache administration cycles |
| `getAdminRoute()` | 311-327 | Cache administration routes |
| `getZORDSConstantSet()` | 328-344 | Get system constant |
| `getDrugDummy()` | 346-362 | Get dummy drug ID constant |
| `getClinicalOrderHelpContext()` | 364-380 | Cache CO help context |
| `getDefaultOrderPeriod()` | 382-401 | Get default order history period |
| `getServerConstant()` | 421-439 | Generic constant retrieval |
| `exitDoctorApp()` | 35-54 | Release workspace lock on exit |

#### Initialization Sequence

```javascript
1. Set language to Thai (th-TH)
2. Create device model (Desktop/Tablet/Phone)
3. Initialize router
4. Get user info from SAP Fiori Launchpad (sap.ushell.Container)
5. Cache master data:
   ├─ PhysicianInfo
   ├─ DoctorOrdScreenAttr
   ├─ MOHelpOrderTypeSet (IPD/OPD/All filters)
   ├─ MOHelpLocalizationSet
   ├─ InfusionFRateDurUnitSet
   ├─ PhysicianRoleSet
   ├─ MOHelpCycleSet
   ├─ MOHelpRouteSet
   ├─ CDSReason
   ├─ ClinicalOrderHelpContextSet
   └─ System constants (CO_CORDER_ACTIVE_STATUS, etc.)
6. Register custom icon fonts (icofont-medical, manu, custom)
7. Set OData batch mode to false
```

#### System Constants Loaded

| Constant Key | Purpose |
|-------------|---------|
| `CO_CORDER_ACTIVE_STATUS` | Active order status value |
| `CO_DUMMY_EXT_DRUGID` | Dummy drug ID |
| `CO_DOCORD_1STLOAD_ORD_DAYS` | Default order history days |
| `CO_DOCORD_SHW_INACTIVE_ACT` | Show inactive orders flag |
| `CO_ADMIN_ROUTE_GRP_SORT_IPDMAR` | Admin route sort order |
| `CO_SEQ_ORD_PDF` | Order sequence for PDF |

---

### 2. BaseController.js - Common Utilities

**Location**: `/webapp/controller/BaseController.js`  
**Lines**: 3,133 lines

#### Method Categories

##### A. Navigation & Routing (Lines 36-85)

```javascript
getRouter()                     // Access router instance
onNavBack()                     // Navigate back with history check
```

##### B. Model Management (Lines 40-68)

```javascript
getModel(sName)                 // Get model by name
setModel(oModel, sName)         // Set model
getResourceBundle()             // Get i18n resource bundle
```

##### C. Busy Indicators (Lines 87-120)

```javascript
setAppBusy()                    // Show global busy dialog
setAppNotBusy()                 // Hide global busy dialog
setAppBusyGIF()                 // Show GIF spinner
setAppNotBusyGIF()              // Hide GIF spinner
```

##### D. Message/Dialog Handling (Lines 122-266)

```javascript
showMessage(str)                           // Toast message
dialogMsg(title, text, msgType)            // Dialog with icon (S/E/W/C/I)
dialogSuccessMessage(text, title, back)    // Success message box
dialogErrorMessage(text, title, back)      // Error message box
dialogWarningMessage(text, title, back)    // Warning message box
dialogWarningMessageStrip(text, control)   // Warning message strip
```

##### E. Validation Helpers (Lines 268-396)

```javascript
liveChangeIntegerOnly(oEvent)              // Allow only integers
liveChangeIntegerNoZeroOnly(oEvent)        // Allow only positive integers
allowNumberOnly(oEvent)                    // Number validation
allowDecimal3DigitOnly(oEvent)             // Allow decimals (3 digits)
allowNumberWithDecimalPoint(oEvent, digits) // Custom decimal places
```

##### F. Medical Order (MO) Processing (Lines 402-579)

```javascript
moCreateTextforDisplayTree(moObject, infusionArray, bDurationFlag)
// Creates display text for MO in tree table
// Processes:
// - Dosage + unit
// - Administration route
// - Localization
// - Flow rate/duration
// - Cycle (QD, BID, etc.)
// - Meal timing
// - PRN flag
// - Day of week (Mon-Sun)
// - Duration
// Returns: moObject with descrText and dayOfWeekText
```

##### G. Order Sorting (Lines 2206-2579)

```javascript
sortOrder(Array)                           // Main sort dispatcher
sortOrderByPerformDate(Array)              // Sort by date/time
sortOrderByType(Array)                     // Sort by MO/CO/PO
sortOrderByCreatedDate(Array)              // Sort by creation date
sortOrderByReviewOrderMode(Array)          // Custom sort for review mode
sortArrayByKey(aArray, sKey)               // Generic array sort
addDummyRow(list)                          // Add dummy rows for spacing
```

##### H. UI Helpers (Lines 619-764)

```javascript
fillBGColor()                              // Apply row colors
  // Color codes:
  // - error: #f9aea2 (red)
  // - warning: #fef9c5 (yellow)
  // - inactive: #a5b2bb8f (gray)
  // - info: #D5E1EC (blue)
  // - critical: #D8AEC3 (pink)
  
findAndReplaceBold()                       // Replace ##### and $$$$$ with <b> tags
setCDSMandatoryColor()                     // Highlight mandatory CDS fields
```

##### I. Multiple Dialog Functions (Lines 862-1981)

```javascript
// Multi-item add dialogs for MO/PO/CO
multiHandleVHItemDesc(oEvent)              // Search value help
clearAllMOFieldsForMultiDialog()           // Clear MO form
onCancelMOForMultiDialog()                 // Cancel MO entry
onConfirmMOForMultiDialog()                // Confirm MO entry
saveMODataToJSONForMultiDialog()           // Save MO to JSON (with validation)
onDeleteItemForMultiDialog(oEvent)         // Delete item from dialog
onMOEditItemForMultiDialog(oEvent)         // Edit MO item
getDrugDetailForEditForMultiDialog()       // Get drug details for edit
validateMultipleDialogBeforeImport()       // Validate before import
// Similar methods for CO and PO
```

##### J. Message Popover (Lines 766-841)

```javascript
setMessagePopOver(outputMessageArray, that)
  // Sets error/warning messages in footer
  // Sorts by group (MO/CO/PO)
  // Updates message count badge

getOutputMessage(sapReturnMsg)
  // Converts SAP return messages to UI format
  // Message types: Success/Error/Warning/Info
```

##### K. Physician VMA Dialog (Lines 2823-3043)

```javascript
showVMAInputDialog(fnCallBackOK)           // Show physician ID input
fnOnSuggestVMAPhysicianName(oEvent)        // Autocomplete VMA
fnOnVMAPhysicianSelect(oEvent)             // Select physician
fnOnOKVMAPhysician(oEvent)                 // Validate and confirm VMA
fnCloseVMAPhysicianDialog()                // Close dialog
```

##### L. Order Set Tree Building (Lines 2586-2664)

```javascript
buildOrderSetHeaderTree(oData)
  // Builds tree structure:
  // ├─ Favorite (icon: star)
  // └─ General
  //     ├─ Group folders (icon: folder)
  //     └─ Individual order sets
```

##### M. Footer Status Message (Lines 3095-3129)

```javascript
showfooterStatusMessage(message, msgType, delayTime)
  // Show colored status bar at bottom
  // Auto-hide after delayTime
```

---

### 3. PatientSearch.controller.js

**Location**: `/webapp/controller/PatientSearch.controller.js`

#### Purpose
Patient search and selection screen - entry point of the application

#### Key Methods

| Method | Lines | Purpose |
|--------|-------|---------|
| `_onInitSearch()` | 18-31 | Initialize search, reset physician override |
| `searchVMA(vma)` | 193-237 | Search patients by physician VMA + filters |
| `onPressSearch()` | 239-244 | Trigger patient search |
| `onPressClear()` | 250-253 | Clear search inputs |
| `onAddBtnPress()` | 59-79 | Navigate to order set creation (orderStart) |
| `onReviewBtnPress()` | 81-110 | Navigate to order review (orderReviewStart) |
| `onMedRecBtnPress()` | 112-148 | Navigate to medication reconciliation |
| `onHistBtnPress()` | 150-170 | Navigate to order history |

#### OData Calls

1. **PhysicianInfoSet** - Get physician name from VMA
   ```javascript
   Path: "/PhysicianInfoSet('{VMA}')"
   Method: GET
   Response: { VMA, Name, isPhysician, ... }
   ```

2. **Patient List** - Filter patient table
   ```javascript
   Filters:
   - BehArzt (Contains) - Physician VMA
   - Patnr (Contains) - Patient HN
   - Falar (EQ) - Case type (IPD=1, OPD=2)
   ```

#### Data Flow

```
User Input (VMA + HN + Case Type)
  ↓
searchVMA()
  ↓
Get Physician Info (/PhysicianInfoSet)
  ↓
Apply Filters to Patient Table
  ↓
Display Patient List
  ↓
User Clicks Action Button
  ↓
Set patientDetail in jsonmodel
  ↓
Navigate to Target Route
```

---

### 4. Master.controller.js

**Location**: `/webapp/controller/Master.controller.js`

#### Purpose
Manage order set master list in split view (left panel)

#### Key Methods

| Method | Lines | Purpose |
|--------|-------|---------|
| `_onObjectMatched()` | 23-60 | Route matched, get patient params |
| `callODataGetOrderSetMasterList()` | 78-128 | Get order set list with tree structure |
| `callODataGetPatientInfo()` | 130-185 | Get patient info + MO order types |
| `onItemPress()` | 232-289 | Handle order set selection |
| `getOrderSetDetail()` | 392-439 | Load selected order set |
| `callODataGetOrderSetDetail()` | 441-496 | OData call with expand |
| `convertOdataModelToJSONModel()` | 498-577 | Convert OData → JSON |
| `fillCOItem()` | 632-701 | Fill clinical order items |
| `fillMOItem()` | 703-831 | Fill medical order items |
| `fillPOItem()` | 833-895 | Fill physician order items |
| `fillInfusion()` | 906-933 | Fill infusion data |
| `buildOrderSetHeaderTree()` | Inherited | Build tree from BaseController |

#### OData Calls

##### 1. Get Order Set List

```javascript
Path: "/OrderSetHeaderSet"
Filters:
  - TreatOU (EQ) - Treatment OU
  - DeptOU (EQ) - Department OU
Parameters:
  - search: searchString
Response: Order set headers grouped by FAVORITE/Group/General
```

##### 2. Get Patient Info

```javascript
Path: "/PatientInfoSet(Einri='{einri}',Patnr='{patnr}',Falnr='{falnr}',Lfdbew='{lfdbew}')"
Response: Patient details, allergy, risk factors, admission info
```

##### 3. Get Order Set Detail

```javascript
Path: "/OrderSetHeaderSet(OrdersetId='{id}',OrdersetVersion='{version}')/"
$expand:
  - UserGroupCOSet         # CO authorization
  - UserGroupMOSet         # MO authorization
  - UserGroupPOSet         # PO authorization
  - OrderSetFolderSet      # Folder structure
  - ClinicalOrderSet       # CO items
  - MedicalOrderSet        # MO items
  - PhysicianOrderSet      # PO items
  - InfusionItemSet        # Infusion components
  - InfusionDoseUnitSet    # Infusion dose units
$filter:
  - Patnr, DeptOU, TreatOU, Einri, Falar, Falnr, Movement, Bewty, PhysicianId
Response: Complete order set with all related data
```

#### Authorization Check Logic

```javascript
// Lines 604-627
For each UserGroupSet item:
  Check if user has role in PhysicianRoleSet
  Path: "/PhysicianRoleSet(UNAME='{uname}',ROLE_NAME='{role}')"
  If exists: Set authorization flag = 'X'
  If not authorized: Items are read-only/unchecked
```

#### Data Conversion

```javascript
OData Model → JSON Model Conversion:
├─ Header info (id, version, name, desc, status)
├─ Authorization arrays (authCO, authMO, authPO)
├─ Folder structure → children arrays
├─ Order items → rootCO/rootMO/rootPO
│   ├─ CO: code, desc, qty, date, continuous
│   ├─ MO: drugid, dose, route, cycle, duration
│   └─ PO: desc, orderType, caseType, date
└─ Infusion items → infusion array
```

---

### 5. Detail.controller.js

**Location**: `/webapp/controller/Detail.controller.js`  
**Lines**: 5,635 lines (very large controller)

#### Purpose
Main order detail management in split view (right panel) with three tree tables for MO/CO/PO

#### Key Features
- Three tree tables (CO/MO/PO)
- Keyboard shortcuts (Alt+1/2/3)
- Validation before post/review
- Message popover for errors
- Folder/item management
- Checkbox tri-state for folders

#### Key Methods

| Method | Lines | Purpose |
|--------|-------|---------|
| `onInit()` | 32-57 | Initialize, setup message popover, keyboard shortcuts |
| `_onObjectMatchedOrderStart()` | 89-97 | Route matched for order start |
| `_onObjectMatchedReviewOrder()` | 99-113 | Route matched for review (filter checked items) |
| `onValidateBeforeReview()` | 228-359 | Validate before showing review summary |
| `onValidateBeforePost()` | 361-482 | Validate before posting to backend |
| `recursiveFillDataToValidate()` | 484-564 | Recursive tree traversal for validation |
| `setKeyboardShortcuts()` | 64-83 | Alt+1/2/3 for add CO/MO/PO |

#### Validation Logic

```javascript
Validation checks:
1. At least one item selected (Checked)
2. No duplicate items (same code + same date)
3. Required fields filled
4. Valid date ranges
5. Folder cardinality rules (Single/Multiple)

Error handling:
- Mark invalid items with color: "error"
- Add messages to messageList
- Show message popover
- Block submission if errors found
```

---

### 6. OrderReviewHome.controller.js

**Location**: `/webapp/controller/orderreview/OrderReviewHome.controller.js`  
**Lines**: 13,905 lines (largest controller)

#### Purpose
Main controller for order review and creation - handles both Doctor Order mode and Medication Reconciliation mode

#### Operating Modes

| Mode Value | Constant | Purpose |
|-----------|----------|---------|
| `""` | Doctor Order | Standard order entry |
| `MED_COMREC` | Medication Reconciliation | Pharmacist review |

#### Section Modes

| Section Mode | Purpose |
|-------------|---------|
| `NEWMEDREC` | New medication reconciliation |
| `MRREVIEW` | MR review mode |
| `NEW` | New order creation |
| `COPY` | Copy from existing orders |
| `EDIT` | Edit existing orders |
| `OFF` | Discontinue orders |

#### Key Methods

| Method | Lines | Purpose |
|--------|-------|---------|
| `_onObjectMatched()` | 52-58 | Route matched |
| `fnOnInitial()` | 74-269 | Main initialization |
| `callODataGetPatientInfo()` | 424-587 | Get patient info with allergy/risk |
| `getHistoryOrderbyCase()` | - | Get order history for case |
| `onOpenMedReconcile()` | 292-314 | Open med reconcile mode |
| `fnOpenNewOrderMRReview()` | 386-422 | Open new order in MR mode |
| `fnCheckDocumentStatus()` | 271-290 | Check PMD/Doctor release status |

#### Review Model Structure

```javascript
reviewModel = {
  sectionMode: "",              // NEWMEDREC, MRREVIEW, COPY, EDIT, OFF
  sectionType: "",              // MO, CO, PO, Import
  buttonID: "",                 // Source button ID
  ContinuousOrd: false,         // Continuous order flag
  showInactive: boolean,        // Show discontinued orders
  editOrderFlag: false,         // Edit mode flag
  
  // Order Lists
  orderListOneDay: [],          // One-day orders (single dose)
  orderListContinuous: [],      // Continuous orders
  orderListInfusion: [],        // IV infusion orders
  offOrderList: [],             // Discontinued orders
  
  // Edit Lists
  editMOList: [],               // MO items being edited
  editCOList: [],               // CO items being edited
  editPOList: [],               // PO items being edited
  
  // UI State
  nextItemNo: 1,
  visibleRowCount: 6,           // Table visible rows
  heightRowsPatient: 60,
  
  // Max Item Numbers
  maxItemNo: {
    maxPO: "",
    maxCO: "",
    maxMO: ""
  },
  
  // Filter
  filterType: {
    PO: boolean,
    CO: boolean,
    MO: boolean
  }
}
```

---

## 📊 JSON Model Structure

### Central JSON Model (`jsonmodel`)

```javascript
{
  // ========== User & Session ==========
  loggedPhysicianInfo: {
    VMA: "",                    // Physician ID (leading zeros removed)
    Name: "",
    uName: "",                  // SAP username
    isPhysician: "",            // 'X' = physician
    ...
  },
  originalLoggedPhysicianInfo: {},  // Backup before override
  overridePhysicianInfo: {},        // For non-physician users
  loggedUserFullName: "",
  hostname: "",
  
  // ========== Patient Context ==========
  patientDetail: {
    PATNR: "",                  // Patient number (HN)
    DEPTOU: "",                 // Department OU
    EINRI: "",                  // Institution (default: SIPH)
    EMPLO: "",                  // Physician VMA
    FALNR: "",                  // Case number
    MOVEMENT: "",               // Movement number
    TREAOU: "",                 // Treatment OU
    BEWTY: "",                  // Case type (1=IPD, 4=OPD)
    FALAR: "",                  // Case category
    MODE: "",                   // "" = Doctor, "MED_COMREC" = Med Rec
    FUNC: "",                   // Function name
    DOKAR: "",                  // Document type
    DOKNR: "",                  // Document number
    DOKVR: "",                  // Document version
    DOKTL: ""                   // Document part
  },
  
  patientInfo: {
    Fullname: "",
    Patnr: "",
    Falnr: "",
    Department: "",
    CaseType: "",               // Inpatient/Outpatient
    CaseDate: "",
    Allergie: "",               // Allergy text
    AllergyText: "",            // Formatted allergy count
    AllergyMore: "",            // Full allergy text
    AllergyMoreVisible: boolean,
    RiskFactor: "",
    RiskFactorMore: "",
    RiskFactorMoreVisible: boolean,
    Notification: boolean,
    DthInd: boolean,
    confirmAllergy: boolean,
    ...
  },
  
  // ========== Order Set (Create/Edit Mode) ==========
  createModel: {
    id: "",
    version: "",
    name: "",
    desc: "",
    ordersetStatus: "",         // ACTIVE, DRAFT, INACTIVE
    createOn: Date,
    createBy: "",
    validFrom: "",
    validTo: "",
    
    // Authorization
    authCO: [],                 // [{AgrName, ItemNo, OrderTypeId}]
    authMO: [],
    authPO: [],
    
    // Tree Structure
    rootCO: {
      children: [
        {
          isFolder: boolean,
          desc: "",
          cardinality: "",      // S=Single, M=Multiple
          triCBState: "",       // Checked/Unchecked/Mixed
          children: [...]
        },
        {
          itemNo: "",
          code: "",
          desc: "",
          hierarchy: "",
          orderType: "",
          qty: "",
          day: "",
          orderDate: Date,
          continuous: boolean,
          mandatory: boolean,
          comment: "",
          isActive: boolean,
          triCBState: "",
          color: "none/error/warning",
          ...
        }
      ]
    },
    rootMO: {
      children: [
        {
          ItemNo: "",
          Drugid: "",
          DrugName: "",
          Motx: "",
          Motypid: "",          // 40/45/60/70/80
          Dose: "",
          DoseUnit: "",
          Aprouid: "",          // Route
          Locid: "",            // Localization
          CycleCode: "",        // QD, BID, TID, etc.
          Ordur: "",            // Duration
          Orduru: "",           // Duration unit
          DateFrom: Date,
          DateTo: Date,
          Dispquan: "",         // Issue quantity
          Moprn: boolean,       // PRN flag
          Mon/Tue/Wed/Thu/Fri/Sat/Sun: boolean,
          descrText: "",        // Display text
          dayOfWeekText: "",
          ...
        }
      ]
    },
    rootPO: {
      children: [...]
    },
    
    // Infusion
    infusion: [
      {
        ItemNo: "",
        InfSeqNo: "",
        Drugid: "",
        Drugtyp: "",            // 1=Drug, 2=Active, 3=Solution
        Recquan: "",
        Recquanu: "",
        FinalDose: "",
        FinalDoseu: "",
        UOMList: []
      }
    ]
  },
  
  // ========== Order Review Mode ==========
  reviewModel: {
    sectionMode: "",
    sectionType: "",
    buttonID: "",
    ContinuousOrd: boolean,
    showInactive: boolean,
    editOrderFlag: boolean,
    
    orderListOneDay: [],
    orderListContinuous: [],
    orderListInfusion: [],
    offOrderList: [],
    
    editMOList: [],
    editCOList: [],
    editPOList: [],
    
    nextItemNo: 1,
    visibleRowCount: 6,
    heightRowsPatient: 60,
    
    maxItemNo: {maxPO, maxCO, maxMO},
    filterType: {PO, CO, MO}
  },
  
  // ========== Temporary Model ==========
  tempModel: {
    authOUHeader: "",
    itemNumberMO: 0,
    itemNumberPO: 0,
    itemNumberCO: 0,
    dosageUnit: [],
    infusion: [],
    flowrateDurUnit: [],
    floweateADRate: [],
    orderType: [],
    currentStatus: "",
    COStatus: "",
    MOStatus: "",
    POStatus: ""
  },
  
  // ========== Cached Master Data ==========
  cacheIPDMOOrderType: [],      // IPD order types
  cacheOPDMOOrderType: [],      // OPD order types
  cacheAllMOOrderType: [],      // All order types
  cacheCommonMOOrderType: [],   // Common order types
  cacheCDSReason: [],           // CDS reasons
  cacheCycle: [],               // Cycles
  cacheAdmitRoute: [],          // Admin routes
  MOHelpOrderTypeSet: [],
  ClinicalOrderHelpContextSet: [],
  DrugDummy: "",                // Dummy drug ID constant
  
  // ========== UI State ==========
  messageList: [
    {
      group: "MO/CO/PO",
      type: "Error/Warning/Success",
      title: "",
      description: ""
    }
  ],
  
  ScreenAttribute: {
    Remr: "",                   // Remove medication record
    Mrec: "",                   // Med reconciliation
    ...
  },
  
  statusModel: {
    mode: "C/E/D",              // Create/Edit/Display
    POMode: "",
    MOMode: "",
    COMode: "",
    enabled: boolean,
    selectedKey: "",
    statusList: []
  },
  
  constantModel: {
    aiOrSol: [...],
    meal: [...]
  },
  
  // ========== System ==========
  CurrentDate: new Date(),
  FullHD: {
    height: 1024,
    width: 1920,
    LowerVisibleRowCount: {max: 18, min: 13},
    VisibleRowCount: {max: 6, min: 3},
    VisibleRowCountCopy: {max: 16, min: 10}
  },
  
  // ========== Flags ==========
  dischargeMode: boolean,
  medReconcileMode: boolean,
  reviewOrderMode: boolean,
  PMDReleased: boolean,
  DoctorReleased: boolean,
  
  // ========== Other ==========
  SelectedPeriodCDS: "new",
  lastBiggestSelectedPeriodCDS: -1,
  "1stLoadOrdDays": "1",        // Default order history period
  footerMessage: {
    visible: boolean,
    message: "",
    icon: "",
    color: ""
  }
}
```

---

## 🔄 Data Flow & Integration

### Application Startup Flow

```
1. index.html
   ↓
2. Component.js init()
   ├─ sap.ui.getCore().getConfiguration().setLanguage("th-TH")
   ├─ models.createDeviceModel()
   ├─ getRouter().initialize()
   ├─ sap.ushell.Container.getService("UserInfo")
   ├─ Cache Master Data:
   │   ├─ getAndSetPhysicianInfo()
   │   ├─ getDoctorOrdScreenAttr()
   │   ├─ getAllMOOrderType() → IPD/OPD/All
   │   ├─ getCDSReason()
   │   ├─ getCycle()
   │   ├─ getAdminRoute()
   │   ├─ getDrugDummy()
   │   ├─ getClinicalOrderHelpContext()
   │   ├─ getZORDSConstantSet()
   │   ├─ getDefaultOrderPeriod()
   │   └─ getDefaultInactive()
   ├─ IconPool.registerFont() × 3
   └─ getModel().setUseBatch(false)
   ↓
3. Router → PatientSearch
   ↓
4. User searches/selects patient
   ↓
5. Navigate to Master/Detail or OrderReviewHome
   ↓
6. Load Patient Info + Order History
   ↓
7. User interacts (Create/Edit/Copy/Off orders)
   ↓
8. Validate → Post to backend
```

### Order Creation Flow (Medical Order Example)

```
User Action                      OData Call                          Model Update
-----------                      ----------                          ------------
1. Click "Add MO"                                                   → Set sectionMode
   ↓
2. Search Drug                   MOHelpDrugNameSet                  
   Input: "Paracetamol"          $filter: Name contains 'Para'
   ↓                             + DeptOU, TreatOU, PhysicianId
3. Select Drug                   DrugInfoSet(Drugid=...)
   ↓                             $expand: DosageUnitSet,
4. Load Drug Detail                      InfusionItemSet,
   ↓                                     InfusionDoseUnitSet,
5. Show Form                             InfusionFRateDurUnitSet
   (Dosage/Route/Cycle/etc.)    ↓
   ↓                             Response: {
6. User Fills Form                 Indisdos, Strgthdos,
   ↓                               DosageUnitSet: [...],
7. User Saves                      BaseUnit, ...
   ↓                             }
8. Validate in BaseController    ↓
   - Required fields              Store in /tempModel/dosageUnit
   - Date range
   - Dosage > 0                  
   - Issue qty
   ↓
9. Calculate Display Text
   moCreateTextforDisplayTree()
   ↓
10. Add to reviewModel            
    orderListOneDay.push(moItem)
    ↓
11. Display in Tree Table
    ↓
12. User Submits All              POST to backend
                                  (separate calls for MO/CO/PO)
```

### Authorization Flow

```
1. User logs in
   ↓
2. Get PhysicianInfo
   Path: /PhysicianInfoSet('{VMA}')
   Response: {VMA, isPhysician, ...}
   ↓
3. If isPhysician = '' (Not a physician)
   ↓
   Show VMA Input Dialog
   ↓
   Get Override PhysicianInfo
   ↓
   Store in /overridePhysicianInfo
   ↓
4. Load Order Set
   ↓
5. For each UserGroup (CO/MO/PO):
   Check: /PhysicianRoleSet(UNAME='{user}',ROLE_NAME='{role}')
   ↓
   If exists: User has authorization
   If not: Items disabled/read-only
   ↓
6. Set status in /tempModel:
   MOStatus, COStatus, POStatus = 'X' or ''
```

### CDS (Clinical Decision Support) Flow

```
1. User creates MO with PRN flag
   ↓
2. System checks if reason is mandatory
   labelMOCheckCon.setRequired(true)
   ↓
3. User must select CDS reason
   Dropdown populated from /cacheCDSReason
   ↓
4. On save, validate reason is filled
   ↓
5. Store in moItem.Prncstx
```

### Duplicate Check Flow (Clinical Orders)

```
1. User adds Clinical Order
   ↓
2. Calculate order date + day offset
   orderDate = today + day
   ↓
3. Call CheckCODuplicate function
   Parameters:
   - ServiceCode: CO code
   - ServiceText: CO description
   - NoDay: Number of days from today
   - PatientNo: Patient HN
   - CaseNo: Case number
   ↓
4. If duplicate found:
   Response: {Type: 'W', Message: '...'}
   ↓
   Set item.color = "warning"
   ↓
   Add to messageList
   ↓
5. User can still proceed (warning, not error)
```

---

## 🔧 Formatter Utilities

### Location: `/webapp/util/Formatter.js`

#### Key Methods

| Category | Method | Purpose |
|----------|--------|---------|
| **Date Formatting** | `formatLongDate(oDate)` | dd/MM/yyyy HH:mm:ss |
| | `formatShortDate(oDate)` | dd/MM/yyyy |
| | `formatShortDashDate(oDate)` | YYYY-MM-dd |
| | `formatLongDatefromDateTime()` | Combine date + time |
| **Conversion** | `convertABAPFlagToBoolean(flag)` | 'X' → true, '' → false |
| | `convertItemStatusValueToBoolean()` | Item status conversion |
| | `convertXToTriStateCheckboxValue()` | 'X' → 'Checked' |
| **Display** | `formatLocalizationDesc()` | Localization text |
| | `formatDurationUnitDesc()` | Duration unit text |
| | `formatPOOrderStatusDesc()` | PO status text |
| | `formatCaseTypeDesc()` | IPD/OPD text |
| | `formatOrderTypeDesc()` | Order type text |
| **Number** | `removeInsignificantZero()` | Remove trailing zeros |
| | `formatCurrencyValue()` | Format currency |
| **Validation** | `isOneDay(motypid)` | Check if one-day order |
| | `isReconcileByMOTypeID()` | Check reconcile type |
| | `isModeMRPharmacist(mode)` | Check if MR mode |
| | `isDevelopment(hostname)` | Check if dev environment |
| **Tree** | `countRowForDoctorOrd()` | Count visible rows in tree |
| | `getFolderTriState(node)` | Calculate folder tri-state |

---

## 🎨 UI Components

### Tree Tables (Detail View)

Three main tree tables for order display:

1. **CO Tree Table** (`TreeTableCO`)
   - Shows clinical orders with folders
   - Columns: Checkbox, Description, Qty, Date, Comment
   
2. **MO Tree Table** (`TreeTableMO`)
   - Shows medical orders with folders
   - Columns: Checkbox, Drug Name, Description, Duration, Issue Qty
   
3. **PO Tree Table** (`TreeTablePO`)
   - Shows physician orders with folders
   - Columns: Checkbox, Description, Order Type, Date, Comment

### Dialogs/Fragments

1. **BusyDialog** - Global busy indicator
2. **COItemDialog** - Add/edit clinical order
3. **MOItemDialog** - Add/edit medical order (complex)
4. **POItemDialog** - Add/edit physician order
5. **CDSDialog** - Clinical decision support
6. **DialogVMAPhysician** - Physician ID input
7. **OrdHistoryDialog** - Order history viewer
8. **ReviewedOrdDialog** - Reviewed order display
9. **StdOrdDialog** - Standard order selection

### Custom Icons

Three custom icon fonts registered:

1. **icofont-medical** - Medical icons
2. **manu** - Manual icons
3. **custom** - Custom icons

---

## 🔐 Security & Authorization

### Authorization Levels

1. **Screen Level** - `DoctorOrdScreenAttrSet`
   - Controls which fields are visible/editable
   - Stored in `/ScreenAttribute`

2. **Order Set Level** - `UserGroupSet`
   - Controls which order sets user can access
   - Checked against `PhysicianRoleSet`

3. **Order Type Level** - `MOStatus/COStatus/POStatus`
   - Controls which order types user can create
   - Based on role authorization

### VMA Override Logic

```javascript
If user is not a physician (isPhysician = ''):
  1. Show VMA input dialog
  2. Validate VMA via PhysicianInfoSet
  3. Check isPhysician = 'X'
  4. Store in overridePhysicianInfo
  5. Use override VMA for all operations
```

---

## 📈 Performance Optimizations

### 1. Data Caching Strategy

**Cached on Startup:**
- Physician info
- Screen attributes
- MO order types (3 versions: IPD/OPD/All)
- Localization
- Cycles
- Admin routes
- CDS reasons
- System constants
- Clinical order help context

**Loaded on Demand:**
- Drug details (too many to cache)
- Patient info
- Order history
- Order sets

### 2. OData Batch Mode

**Disabled** (`setUseBatch(false)`)
- Reason: Immediate feedback needed for validation
- Each request is independent

### 3. Tree Table Optimization

- Dynamic visible row count based on screen resolution
- Dummy rows added for spacing without DOM overhead
- Lazy loading of tree nodes
- Color classes applied via jQuery after render

### 4. Search Optimization

- Custom search parameters in OData binding
- Filters applied on server side
- Autocomplete with debouncing

---

## 🐛 Error Handling

### Message Types

| Type | Display | Color |
|------|---------|-------|
| Success (S) | sap-icon://message-success | Green (#4BB543) |
| Error (E) | sap-icon://message-error | Red (#f9aea2) |
| Warning (W) | sap-icon://message-warning | Yellow (#fef9c5) |
| Cancel (C) | sap-icon://sys-cancel-2 | Gray (#a5b2bb8f) |
| Info (I) | sap-icon://message-information | Blue (#D5E1EC) |

### Error Display Methods

1. **Toast** - Temporary message (5s)
   ```javascript
   showMessage(str)
   ```

2. **Dialog** - Modal message box
   ```javascript
   dialogMsg(title, text, msgType)
   dialogErrorMessage(text, title, back)
   ```

3. **Message Popover** - Multiple messages
   ```javascript
   setMessagePopOver(outputMessageArray, that)
   ```

4. **Footer Status** - Status bar at bottom
   ```javascript
   showfooterStatusMessage(message, msgType, delayTime)
   ```

5. **Row Highlighting** - Color-coded rows
   ```javascript
   item.color = "error" | "warning" | "none"
   fillBGColor()
   ```

---

## 🔍 Key Business Rules

### Medical Orders (MO)

1. **Order Types by Case Type**
   - IPD (BEWTY=1): 45, 70, 80
   - OPD (BEWTY=4): 40, 60

2. **Dosage Rules**
   - If `Indisdos = 'X'`: Dosage disabled, Issue qty mandatory
   - If `Strgthdos = 1/2/3`: Dosage unit disabled
   - If `Disppkg != ''`: Issue qty enabled

3. **Duration Rules**
   - One-day orders: Duration optional
   - Multi-day orders: Duration mandatory
   - PRN orders: No duration

4. **Infusion Rules**
   - Must have at least 1 component
   - Cannot have only Solution (type=3)
   - Flow rate optional

5. **Day of Week**
   - If ≤3 days selected: Show "On Mon, Tue, Wed"
   - If ≤3 days not selected: Show "Except Mon, Tue, Wed"
   - If all/none selected: No text

### Clinical Orders (CO)

1. **Duplicate Check**
   - Same code + same date = Warning (can proceed)
   
2. **Date Range**
   - Maximum 365 days in advance

3. **Quantity**
   - Must be > 0

### Physician Orders (PO)

1. **Text Length**
   - Description truncated to 117 characters

2. **Order Status**
   - New/Routine/STAT/Emergency

---

## 📝 Configuration Constants

### Key Constants (ZORDSConstantSet)

| Constant | Purpose | Default |
|----------|---------|---------|
| `CO_CORDER_ACTIVE_STATUS` | Active order status value | - |
| `CO_DUMMY_EXT_DRUGID` | Dummy external drug ID | - |
| `CO_DOCORD_1STLOAD_ORD_DAYS` | Default order history days | 9999 |
| `CO_DOCORD_SHW_INACTIVE_ACT` | Show inactive orders | X |
| `CO_ADMIN_ROUTE_GRP_SORT_IPDMAR` | Admin route sort order | - |
| `CO_SEQ_ORD_PDF` | Order sequence for PDF | MO,PO,CO |

---

## 🚀 Deployment Configuration

### neo-app.json

```json
{
  "welcomeFile": "/webapp/index.html",
  "routes": [
    {
      "path": "/resources",
      "target": {
        "type": "service",
        "name": "sapui5",
        "entryPath": "/resources"
      }
    },
    {
      "path": "/test-resources",
      "target": {
        "type": "service",
        "name": "sapui5",
        "entryPath": "/test-resources"
      }
    }
  ]
}
```

---

## 📚 Key Takeaways

### Strengths
1. ✅ Comprehensive caching strategy
2. ✅ Proper MVC separation
3. ✅ Extensive validation logic
4. ✅ Role-based authorization
5. ✅ Responsive UI with device detection
6. ✅ Custom formatter utilities
7. ✅ Message handling system
8. ✅ Tree structure for folders

### Areas of Complexity
1. ⚠️ Very large controllers (Detail: 5,635 lines, OrderReviewHome: 13,905 lines)
2. ⚠️ Complex tree manipulation logic
3. ⚠️ Multiple operating modes
4. ⚠️ Extensive jQuery DOM manipulation
5. ⚠️ Deep nesting in JSON models

### Integration Points
1. 🔗 SAP Fiori Launchpad (user info)
2. 🔗 OData V2 backend
3. 🔗 Clinical Decision Support (CDS)
4. 🔗 Document Management System (PMD)
5. 🔗 Medication Reconciliation workflow

---

## 📞 Support Information

**Application Name**: ZORDER_SET_ENTRY  
**Institution**: SIPH (Siriraj Hospital)  
**Backend Service**: ZORDERSET_ENTRY_SRV  
**Framework**: SAP UI5 / OpenUI5  
**Minimum UI5 Version**: 1.30.0

---

*Last Updated: 2026-01-14*  
*Documentation Version: 1.0*

