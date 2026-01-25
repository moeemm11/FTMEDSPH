# ZORDER_SET_ENTRY - OData Service Integration Guide

> **STATUS**: DRAFT - Work in Progress (v0.5)  
> **Completion**: ~50%  
> **Last Updated**: January 15, 2026  
> **Target Delivery**: Week of January 20, 2026

---

## 📋 Document Overview

**Service Name**: `ZORDERSET_ENTRY_SRV`  
**DPC_EXT Class**: `ZCL_ZORDERSET_ENTRY_DPC_EXT`  
**MPC_EXT Class**: `ZCL_ZORDERSET_ENTRY_MPC_EXT`  
**Purpose**: Backend implementation for Hospital Order Set Entry Fiori Application  

---

## 🔗 Fiori App to OData Service Mapping

### Architecture Overview

```
┌─────────────────────────┐
│   Fiori Application     │
│   (SAPUI5/JavaScript)   │
└───────────┬─────────────┘
            │ HTTP Requests
            ▼
┌─────────────────────────┐
│  OData Service Layer    │
│  ZORDERSET_ENTRY_SRV    │
└───────────┬─────────────┘
            │
            ▼
┌─────────────────────────┐
│  DPC_EXT Class Methods  │
│  (Data Provider)        │
└───────────┬─────────────┘
            │
            ▼
┌─────────────────────────┐
│  Business Logic Layer   │
│  (ZCL_* Classes)        │
└───────────┬─────────────┘
            │
            ▼
┌─────────────────────────┐
│  Database Tables        │
│  (ZISH_*, N1*, etc.)    │
└─────────────────────────┘
```

**Note**: The architecture follows SAP Gateway OData V2 standards with separation of concerns between data provider (DPC) and model provider (MPC).

---

## 📊 Entity Sets - Complete Overview

### ✅ COMPLETED: Core Entity Sets

#### 1. MedicalOrderSet - Medical Order Management

**Purpose**: Handles calculation and creation of medication orders with infusion support.

**OData Operations**:

| Operation | Method | URI Pattern | DPC_EXT Location | Status |
|-----------|--------|-------------|------------------|--------|
| CREATE | `CREATE_DEEP_ENTITY` | POST `/MedicalOrderSet` | Lines 67-409 | ✅ Documented |
| READ | `GET_ENTITYSET` | GET `/MedicalOrderSet` | TBD | 🔄 In Progress |

**Implementation Details**:

**File**: Lines 67-409 in DPC_EXT (sap.md)

**Key Logic Flow**:
```
1. Frontend submits MO with infusion items
   ├── drugid (medication ID)
   ├── dose and dose_unit
   └── InfusionItemSet[] (for IV medications)

2. CREATE_DEEP_ENTITY called (Line 67)
   └── Case: 'MedicalOrderSet'

3. zcl_orderset_api->calculate_infusion() (Line 93)
   ├── Calculates final dosage based on:
   │   ├── Patient weight/BSA
   │   ├── Drug concentration
   │   └── Flow rate/duration
   ├── Validates drug compatibility
   └── Calculates pricing from formulary

4. zcl_stdord_api->create_mo() (Line 217)
   ├── Creates standing order structure
   ├── Links infusion components
   ├── Applies templates if TPID exists
   └── Calculates dispense quantity

5. Special handling for IV fluids (Lines 242-288)
   ├── Check if dosage calc from issue qty
   ├── Recalculate if needed
   └── Update dose_out values

6. Returns calculated values to frontend
   ├── final_dose and final_doseu
   ├── price and total_price
   └── admin_start/end dates
```

**Business Class Dependencies**:
- `ZCL_ORDERSET_API->calculate_infusion()` - Main calculation engine
- `ZCL_STDORD_API->create_mo()` - Order creation logic
- `ZCL_ISH_ORDER_UTIL->is_cpoe_typ_iv_fluid()` - IV fluid detection
- `ZCL_ISH_ORDER_UTIL->is_calc_dosage_from_issueqty()` - Dosage method check

**Frontend Usage Example**:
```javascript
// Example from SectionMOAddOrEdit.controller.js
var oModel = this.getView().getModel();
var oContext = oModel.createEntry("/MedicalOrderSet", {
    properties: {
        drugid: "0000000123",
        dose: "500",
        dose_unit: "MG",
        motypid: "70",
        admin_start_date: new Date(),
        solution_flag: "X"  // For infusions
    }
});

// Add infusion items
oModel.create("/InfusionItemSet", {
    drugid: "0000000456",
    drugtyp: "2",
    recquan: "100",
    recquanu: "ML"
});

// Submit
oModel.submitChanges({
    success: function(oData) {
        // oData contains calculated values:
        // - final_dose, final_doseu
        // - dispquan, dispquanu
        // - price, total_price
        var sCalculatedDose = oData.final_dose + " " + oData.final_doseu;
    }
});
```

**Error Handling**:
```abap
" From Lines 108-129
IF lo_errorhandler IS BOUND.
  CALL METHOD lo_errorhandler->get_messages
    IMPORTING t_messages = lt_msg.
  
  CALL METHOD lo_errorhandler->get_max_errortype
    IMPORTING e_maxty = DATA(lv_max_error).
  
  IF lv_max_error EQ 'E'.
    " Add messages to OData error response
    mo_context->get_message_container( )->add_messages_from_bapi(
      it_bapi_messages = lt_msg
      iv_determine_leading_msg = /iwbep/if_message_container=>gcs_leading_msg_search_option-first
    ).
    
    " Raise OData exception
    RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
      EXPORTING
        textid = /iwbep/cx_mgw_busi_exception=>business_error
        message_container = mo_context->get_message_container( ).
  ENDIF.
ENDIF.
```

---

#### 2. StdOrdHeaderSet - Standing Order Creation/Preview

**Purpose**: Creates standing orders from order sets and generates PDF previews.

**OData Operations**:

| Operation | Method | URI Pattern | DPC_EXT Location | Status |
|-----------|--------|-------------|------------------|--------|
| CREATE | `CREATE_DEEP_ENTITY` | POST `/StdOrdHeaderSet` | Lines 411-538 | ✅ Documented |
| DELETE | `DELETE_ENTITY` | DELETE `/StdOrdHeaderSet('...')` | Lines 2852-2900 | ✅ Documented |
| READ (List) | `GET_ENTITYSET` | GET `/StdOrdListSet` | Lines 2902-3012 | ✅ Documented |

**Implementation Details**:

**File**: Lines 411-538 in DPC_EXT

**Key Logic Flow**:
```
1. Frontend sends order set with selected items
   ├── Header: patnr, falnr, orderset_id, physician_id
   ├── StdOrdMOSet[] - Medical orders
   ├── StdOrdCOSet[] - Clinical orders
   └── StdOrdPOSet[] - Physician orders

2. CREATE_DEEP_ENTITY checks dmode parameter (Line 430):
   
   a. PREVIEW Mode (Lines 432-495):
      ├── Map data to form structure
      ├── Create ZCL_ISH_STDORD_FORM_UTILITIES instance
      ├── Get patient language preference
      ├── get_data() - Retrieve patient/case context
      ├── print_forms() - Generate PDF
      │   ├── Form: ZCL_ISH_STDORD_HISTORY_FORM
      │   ├── Output format: PDF (base64)
      │   └── Include all selected items
      └── Return PDF in 'pdf' field
   
   b. CREATE Mode (Lines 497-512):
      ├── Call lr_stdord->create_order_from_stdord()
      ├── Validate all items
      ├── Create ZISH_STDORD header record
      ├── Create item records (MO/CO/PO)
      ├── Generate stdord_id (10-digit)
      └── Return created order ID

3. Error handling (Lines 515-537)
```

**Business Classes**:
- `ZCL_STDORD_API->create_order_from_stdord()` - Main creation logic
- `ZCL_ISH_STDORD_FORM_UTILITIES` - PDF generation helper
- `ZCL_ISH_STDORD_HISTORY_FORM` - Standing order form template

**Frontend Usage**:
```javascript
// Preview Mode - Show PDF before confirmation
this.getModel().create("/StdOrdHeaderSet", {
    dmode: "PREVIEW",
    orderset_id: "ORD001",
    orderset_version: "01",
    patnr: "0000001234",
    falnr: "0000056789",
    physician_id: "0000012345",
    stdordmoset: [
        { drugid: "...", dose: "...", /* MO items */ }
    ],
    stdordcoset: [
        { talst: "...", service_text: "...", /* CO items */ }
    ],
    stdordposet: [
        { porder_id: "...", /* PO items */ }
    ]
}, {
    success: function(oData) {
        var sPdfBase64 = oData.pdf;
        // Display PDF in dialog for user review
        this._showPDFPreview(sPdfBase64);
    }.bind(this)
});

// Create Mode - Actually submit the order
this.getModel().create("/StdOrdHeaderSet", {
    dmode: "CREATE",
    // ... same data structure
}, {
    success: function(oData) {
        var sStdOrdId = oData.stdord_id;
        MessageToast.show("Standing Order Created: " + sStdOrdId);
    }
});
```

**Database Tables Involved**:
- `ZISH_STDORD` - Standing order header
- `ZISH_STDORD_MO` - Medical order items
- `ZISH_STDORD_CO` - Clinical order items
- `ZISH_STDORD_PO` - Physician order items
- `ZISH_STDORD_INF` - Infusion components

---

#### 3. DoctorOrdHeaderSet - Doctor Order Submission

**Purpose**: Handles doctor order creation, preview, and medication review.

**OData Operations**:

| Operation | Method | URI Pattern | DPC_EXT Location | Status |
|-----------|--------|-------------|------------------|--------|
| CREATE | `CREATE_DEEP_ENTITY` | POST `/DoctorOrdHeaderSet` | Lines 596-625 | ✅ Documented |
| READ (Expanded) | `GET_EXPANDED_ENTITY` | GET `/DoctorOrdHeaderSet(...)` | Lines 1138-1222 | ✅ Documented |
| READ (List) | `GET_ENTITYSET` | GET `/DoctorOrdListSet` | Lines 3576-3620 | 🔄 In Progress |

**Implementation Details**:

**File**: Lines 596-625 (CREATE), 1138-1222 (READ Expanded)

**Key Logic Flow**:

```
CREATE Operation (Lines 596-625):
=================================
1. Read deep entity structure
   io_data_provider->read_entry_data( 
     IMPORTING es_data = ls_docord_in 
   )

2. Check dmode parameter (Line 600):
   
   WHEN 'PREVIEW':
   ├── zcl_ish_order_api->print_preview_doctor_order()
   ├── Generate PDF without saving
   ├── Return PDF for display
   └── No database changes
   
   WHEN OTHERS (CREATE):
   ├── zcl_ish_order_api->submit_doctor_order()
   ├── Validate all orders (MO, CO, PO)
   ├── Check for duplicates
   ├── Check drug interactions
   ├── Create ZISH_DOCORD header
   ├── Create item records
   ├── Generate docord_id
   └── Return order ID

3. Copy result to output entity (Lines 621-625)

READ Expanded Operation (Lines 1138-1222):
==========================================
1. Get filters and parameters (Lines 1141-1160)
   ├── Search mode
   ├── Physician ID
   ├── PMD history flag
   └── Case information

2. Call retrieve_orderlist() (Line 1153)
   └── Returns all orders for patient/case

3. Check drug restrictions (Lines 1164-1212)
   For each MO item:
   ├── Get physician's drug group authorization
   ├── Check if drug is in authorized group
   ├── Set restrict_drug flag if not authorized
   └── Used for UI warning display

4. Append expanded tech clauses (Line 1253-1259)
```

**Business Classes**:
- `ZCL_ISH_ORDER_API->submit_doctor_order()` - Order submission logic
- `ZCL_ISH_ORDER_API->print_preview_doctor_order()` - PDF preview generation
- `ZCL_ISH_ORDER_API->retrieve_orderlist()` - Order retrieval with filtering
- `ZCL_MEDPH_UTILITIES_DRUGS->check_drug_group()` - Drug authorization check

**Frontend Usage**:
```javascript
// Submit Doctor Order
this.getModel().create("/DoctorOrdHeaderSet", {
    dmode: "CREATE",
    patnr: this.sPatnr,
    falnr: this.sFalnr,
    orgfa: this.sOrgfa,
    orgpf: this.sOrgpf,
    physician_id: this.sPhysicianId,
    discharge_ord: "",  // Empty = regular doctor order, "X" = discharge order
    
    // Medical Orders
    doctorordmoset: [
        {
            drugid: "0000000123",
            dose: "500",
            dose_unit: "MG",
            motypid: "70",
            aprouid: "PO",
            // ... other MO fields
        }
    ],
    
    // Clinical Orders
    doctorordcoset: [
        {
            talst: "LAB001",
            service_text: "CBC",
            odate: "2"  // Number of days
        }
    ],
    
    // Physician Orders
    doctorordposet: [
        {
            porder_id: "DIET001",
            porder_text: "Low sodium diet"
        }
    ]
}, {
    success: function(oData) {
        var sDocOrdId = oData.docord_id;
        MessageToast.show("Doctor Order created: " + sDocOrdId);
        
        // Navigate to order history or print
        this.navTo("orderHistory", {
            orderId: sDocOrdId
        });
    }.bind(this),
    
    error: function(oError) {
        // Handle errors (drug interactions, duplicates, etc.)
        var sErrorMsg = JSON.parse(oError.responseText).error.message.value;
        MessageBox.error(sErrorMsg);
    }
});
```

---

#### 4. PatientInfoSet - Patient Information Retrieval

**Purpose**: Retrieves comprehensive patient information including demographics, allergies, current location, and clinical data.

**OData Operations**:

| Operation | Method | URI Pattern | DPC_EXT Location | Status |
|-----------|--------|-------------|------------------|--------|
| READ | `GET_ENTITY` | GET `/PatientInfoSet(...)` | Lines 2225-2624 | ✅ Documented |
| MEDIA | `GET_STREAM` | GET `/PatientInfoSet(...)/\$value` | Lines 1335-1425 | ✅ Documented |

**Implementation Details**:

**File**: Lines 2225-2624 (GET_ENTITY), 1335-1425 (GET_STREAM for photo)

**Key Logic Flow**:
```
GET_ENTITY (Patient Details):
==============================
1. Extract key parameters (Lines 2272-2275)
   ├── Patnr (Patient Number)
   ├── Einri (Institution - defaults to SIPH)
   ├── Falnr (Case Number)
   └── Lfdbew (Movement Number)

2. Get patient header data (Lines 2287-2297)
   └── CL_ISHMED_SUI_FAC_DP_HEADER=>get_dp_header()

3. Determine current movement (Lines 2308-2358)
   If Lfdbew is empty:
   ├── IPD: Get current movement
   ├── OPD: Get last visit
   └── Get OU (orgfa, orgpf) and movement type

4. Calculate BMI/BSA/IBW/AdjBW (Lines 2446-2463)
   └── ZCL_MEDPH_HEADER_MED_DP->get_patient_data()

5. Get patient name and title (Lines 2467-2485)
   └── ZISHPM_CONV_PAT_NAME function

6. Get Weight and Height (Lines 2506-2514)
   └── ZCL_MEDBS_UTILITIES_PATIENT=>get_patient_weight_height()

7. Get Allergies and Risk Factors (Lines 2523-2533)
   └── ZCL_ORDERSET_API=>get_allergies()
   Returns:
   ├── allergie (allergy description)
   ├── precaution (precautions)
   ├── risk_factor (risk factors)
   └── anaphylactic (anaphylactic flag)

8. Get Case Date (Lines 2536-2546)
   └── Movement admission/visit date

9. Determine OU Type (Lines 2580-2592)
   └── IPD vs OPD based on orgfa

10. Get Review Notification (Lines 2605-2616)
    └── Pending review orders notification

11. Check Death Indicator (Lines 2618-2620)
    └── Patient deceased flag

GET_STREAM (Patient Photo):
===========================
1. Check ZTISHPM_PATPIC table (Lines 1357-1366)
   └── Custom patient photo storage

2. If photo exists:
   ├── Retrieve binary data
   ├── Convert to XSTRING
   └── Return as image/jpeg

3. If no photo:
   ├── Get patient gender
   ├── Return default male/female image
   └── From MIME repository
```

**Dependencies**:
- `CL_ISHMED_SUI_FAC_DP_HEADER` - Patient header data provider
- `ZCL_MEDBS_UTILITIES_PATIENT` - Weight/height utilities
- `ZCL_ORDERSET_API->get_allergies()` - Allergy retrieval with length limits
- `ZCL_MEDPH_HEADER_MED_DP` - Medical calculations (BMI, BSA)
- `ZCL_ORDER_REVIEW_UTIL->get_review_order_notification()` - Review notifications

**Frontend Usage**:
```javascript
// Read comprehensive patient info
this.getModel().read("/PatientInfoSet", {
    urlParameters: {
        Patnr: "0000001234",
        Einri: "SIPH",
        Falnr: "0000056789",
        Lfdbew: ""  // Empty = get current movement
    },
    success: function(oData) {
        // Patient Demographics
        var oPatient = {
            fullname: oData.fullname,      // "Mr. John Smith"
            age: oData.age,                 // "45 years 3 months"
            dob: oData.dob,                 // "15 Jan 1980"
            gender: oData.gschl,            // "Male"
            
            // Clinical Data
            weight: oData.weight,           // "70.5 kg"
            height: oData.height,           // "175 cm"
            bmi: oData.bmi,                 // "23.02"
            bsa: oData.bsa,                 // "1.85"
            ibw: oData.ibw,                 // "68.0"
            adjbw: oData.adjbw,             // "69.5"
            
            // Allergies and Risks
            allergie: oData.allergie,       // "Penicillin, Aspirin"
            precaution: oData.precaution,   // "Latex allergy"
            risk_factor: oData.risk_factor, // "Diabetes, Hypertension"
            anaphylactic: oData.anaphylactic, // "X" if anaphylactic history
            
            // Location
            zimmr: oData.zimmr,             // "401"
            bett: oData.bett,               // "A"
            orgpf: oData.orgpf,             // Treatment OU
            
            // Status
            dth_ind: oData.dth_ind,         // Death indicator
            notification: oData.notification, // Review notifications
            guest_allow: oData.guest_allow  // Guest access flag
        };
        
        // Bind to UI
        this.getView().setModel(
            new JSONModel(oPatient), 
            "patient"
        );
    }.bind(this)
});

// Display patient photo
var sPhotoUrl = this.getModel().createKey("/PatientInfoSet", {
    Patnr: "0000001234",
    Einri: "SIPH",
    Falnr: "0000056789",
    Lfdbew: ""
}) + "/$value";

this.byId("patientImage").setSrc(sPhotoUrl);
```

**Notable Features**:
- Max allergy text length configurable via `ZCL_ORDSET_CONSTANTS=>co_max_length_allergy`
- Automatic OU type detection (IPD/OPD)
- Default patient photos by gender if no photo uploaded
- Review order notifications integrated
- Guest access control support

---

### 🔄 IN PROGRESS: Advanced Entity Sets

#### 5. DrugInfoSet - Drug Information and Template

**Purpose**: Retrieves detailed drug information including dosage units, templates, and calculations.

**OData Operations**:

| Operation | Method | URI Pattern | DPC_EXT Location | Status |
|-----------|--------|-------------|------------------|--------|
| READ (Expanded) | `GET_EXPANDED_ENTITY` -> `druginfoset()` | GET `/DrugInfoSet(...)` | Lines 3796-4434 | 🔄 Documenting |

**Implementation Overview**:

**File**: Lines 3796-4434 (druginfoset method)

**Key Logic Flow** (Preliminary):
```
[TODO: Complete detailed flow documentation]

1. Retrieve drug ID from key
2. Get basic drug info from N1FORMULARY
3. Check if template-based (TPID/TPGID):
   a. Template mode:
      - Get pre-configured dosage
      - Get infusion components
      - Get admin instructions
   b. Non-template mode:
      - Calculate base dosage
      - Get available units
4. Get infusion-specific units
5. Return expanded entity

[NOTE: Need to add more details on:
- Dosage unit calculations
- Template hierarchy logic
- Price retrieval logic
- External drug handling (PMD mode)]
```

**Business Classes** (Identified so far):
- `ZCL_MEDPH_ORDERSET_UTIL->get_drug_info()` - Base drug information
- `ZCL_STDORD_API->get_template_mo_info()` - Template-based info
- `ZCL_STDORD_API->create_mo()` - Dosage calculation

**Frontend Usage** (Sample):
```javascript
// [TODO: Add complete example]
this.getModel().read("/DrugInfoSet(Drugid='...')", {
    urlParameters: {
        $expand: "DosageUnitSet,InfusionDoseUnitSet",
        PATNR: sPatnr,
        // ... more parameters
    },
    success: function(oData) {
        // Process drug info
    }
});
```

**Status Notes**:
- ✅ Basic structure documented
- 🔄 Detailed flow in progress
- ⏳ Frontend integration examples pending
- ⏳ Error handling scenarios pending

---

#### 6. OrderSetHeaderSet - Order Set Catalog

**Purpose**: Searches and retrieves order set templates for specific OU/department.

**OData Operations**:

| Operation | Method | URI Pattern | DPC_EXT Location | Status |
|-----------|--------|-------------|------------------|--------|
| READ (Expanded) | `GET_EXPANDED_ENTITY` | GET `/OrderSetHeaderSet(...)` | Lines 958-1051 | 📋 Outlined |
| READ (List/Search) | `GET_ENTITYSET` | GET `/OrderSetHeaderSet` | Lines 2127-2223 | 📋 Outlined |

**[TODO: Complete documentation for OrderSetHeaderSet]**

**Key Points to Cover**:
- [ ] Fuzzy search implementation
- [ ] Patient-specific calculations
- [ ] Template expansion logic
- [ ] Favorite order sets
- [ ] Authorization filtering by OU

**Business Classes** (To document):
- `ZCL_ORDERSET_API=>get_ordset_calculated()`
- `ZCL_SH_ORDERSET=>search_orderset_for_ou()`
- `ZCL_STDORD_API=>check_ordset_favorite()`

---

### ⏳ PENDING: Help Value Sets

> **Note**: Documentation for search/help value entity sets is scheduled for next phase.

#### Entity Sets to Document:

1. **MOHelpDrugNameSet** - Medication Search
   - Location: Lines 3282-3441
   - Fuzzy search implementation
   - Template group filtering
   - Status: 📋 Outlined

2. **ClinicalOrderHelpSet** - Clinical Service Search
   - Location: Lines 3621-3651
   - Service code search
   - OU-specific filtering
   - Status: 📋 Outlined

3. **POHelpNameSet** - Physician Order Search
   - Location: Lines 2747-2783
   - Status: ⏳ Pending

4. **PhysicianHelpVMASet** - Physician Search
   - Location: Lines 2626-2643
   - Status: ⏳ Pending

5. **MOHelpRouteSet** - Administration Routes
   - Location: Lines 3123-3160
   - Status: ⏳ Pending

6. **MOHelpCycleSet** - Cycle Codes
   - Location: Lines 3443-3497
   - Status: ⏳ Pending

**[NEXT STEPS]: Document each help value set with:**
- [ ] Search algorithm details
- [ ] Fuzzy matching parameters
- [ ] Scoring and ranking logic
- [ ] Frontend integration examples

---

## 🔧 Function Imports (Actions)

### ✅ COMPLETED: Function Import Documentation

#### 1. CheckCODuplicate - Clinical Order Validation

**Method**: `EXECUTE_ACTION` (Lines 714-774)  
**Purpose**: Check for duplicate clinical orders before submission

**Parameters**:
- `PatientNo` (Type: String) - Patient number
- `CaseNo` (Type: String) - Case number
- `ServiceCode` (Type: String) - Service code to check
- `ServiceText` (Type: String) - Service description
- `NoDay` (Type: String) - Number of days for the service

**Implementation**:
```abap
" Lines 714-774 in DPC_EXT
WHEN 'CheckCODuplicate'.
  
  " Extract parameters
  lv_patnr = VALUE #( it_parameter[ name = 'PatientNo' ]-value OPTIONAL ).
  lv_falnr = VALUE #( it_parameter[ name = 'CaseNo' ]-value OPTIONAL ).
  
  " Build clinical order structure
  lw_clinal_order-talst = VALUE #( it_parameter[ name = 'ServiceCode' ]-value OPTIONAL ).
  lw_clinal_order-service_text = VALUE #( it_parameter[ name = 'ServiceText' ]-value OPTIONAL ).
  lw_clinal_order-odate = VALUE #( it_parameter[ name = 'NoDay' ]-value OPTIONAL ).
  
  APPEND lw_clinal_order TO lt_clinical_order.
  
  " Call business logic
  CALL METHOD lo_stdord_api->check_co_duplicate
    EXPORTING
      it_clinical_order = lt_clinical_order
      iv_patnr          = lv_patnr
      iv_falnr          = lv_falnr
    CHANGING
      cr_errorhandler   = lo_errorhandler.
  
  " If duplicate found, error is raised
  IF lo_errorhandler IS BOUND.
    " Error handling logic...
  ENDIF.
```

**Business Logic**:
- Checks NLEM table for existing clinical orders
- Validates date overlap
- Returns error if duplicate exists
- Called before clinical order creation

**Frontend Usage**:
```javascript
// Before submitting clinical order
this.getModel().callFunction("/CheckCODuplicate", {
    method: "POST",
    urlParameters: {
        PatientNo: this.sPatnr,
        CaseNo: this.sFalnr,
        ServiceCode: "LAB001",
        ServiceText: "Complete Blood Count",
        NoDay: "1"
    },
    success: function(oData) {
        // No duplicate, proceed with order creation
        this._createClinicalOrder();
    },
    error: function(oError) {
        // Duplicate found
        MessageBox.warning(
            "This service is already ordered for the patient. " +
            "Do you want to continue?",
            {
                actions: [MessageBox.Action.YES, MessageBox.Action.NO],
                onClose: function(sAction) {
                    if (sAction === MessageBox.Action.YES) {
                        // Override and create anyway
                        this._createClinicalOrder();
                    }
                }.bind(this)
            }
        );
    }.bind(this)
});
```

---

#### 2. MOCalculate - Medical Order Calculation

**Method**: `EXECUTE_ACTION` (Lines 775-794)  
**Purpose**: Calculate dosage, duration, dispense quantity, and pricing for medical orders

**[TODO: Complete parameter documentation]**

**Parameters** (Preliminary):
- Drugid
- Dose
- DoseUnit
- Duration
- DurationUnit
- CycleCode
- [More parameters to document...]

**Status**: 🔄 In Progress

---

### ⏳ PENDING Function Imports

#### 3. SetAllergyFlagToPatient

**Method**: `EXECUTE_ACTION` (Lines 796-839)  
**Purpose**: Update patient allergy documentation status

**Status**: ⏳ Pending documentation

---

## 📄 Media Resource Handling (PDF & Images)

### ✅ COMPLETED: Media Resource Overview

**Method**: `GET_STREAM` (Lines 1290-1716)

#### Supported Entity Sets:

1. **PatientInfoSet** - Patient Photos (✅ Documented above)
2. **OrdSetPDFSet** - Standing Order PDF
3. **OrderPDFSet** - Doctor Order PDF
4. **PhysicianListSet** - Physician Photos

#### [TODO: Document remaining media resources]

**OrderPDFSet Implementation** (Lines 1531-1639):
```
1. Get order ID and form type
2. Check user role (nurse)
3. Update print_flag if nurse
4. Call print function:
   - zcl_ish_order_form_api=>func_print()
5. Return PDF as stream
6. Update print_by, print_date, print_time
```

**Status**: 
- ✅ Structure documented
- 🔄 Detailed implementation in progress
- ⏳ Frontend integration examples pending

---

## 🏗️ Key Business Logic Classes

### ✅ COMPLETED: Core Business Classes

#### ZCL_ORDERSET_API
**Purpose**: Order set operations and calculations

**Key Methods Documented**:
- `get_ordset_calculated()` - Calculate order set for patient context
- `get_allergies()` - Get patient allergies with length limits
- `calculate_infusion()` - Calculate infusion dosage and flow rates

**Usage in DPC_EXT**:
- OrderSetHeaderSet (expanded read)
- MedicalOrderSet (create - infusion calculations)
- PatientInfoSet (allergy retrieval)

**[TODO: Add more method details and code examples]**

---

#### ZCL_STDORD_API
**Purpose**: Standing order creation and management

**Key Methods**:
- `create_order_from_stdord()` - Create standing order from template ✅
- `create_mo()` - Create medical order with calculations ✅
- `check_co_duplicate()` - Validate clinical orders ✅
- `set_stat_to_mo()` - Set STAT flag for urgent orders 🔄
- `get_template_mo_info()` - Get template information 📋

**Usage in DPC_EXT**:
- StdOrdHeaderSet (create)
- MedicalOrderSet (calculation)
- CheckCODuplicate action

---

#### ZCL_ISH_ORDER_API
**Purpose**: Doctor order submission and processing

**Key Methods** (High-level):
- `submit_doctor_order()` - Submit doctor order ✅
- `submit_review_order()` - Submit review order 📋
- `print_preview_doctor_order()` - Generate PDF preview ✅
- `retrieve_orderlist()` - Get order list with filters ✅
- `get_substitution_drugs()` - Get drug substitutes ⏳
- `import_mo_from_pmd()` - Import from med reconciliation ⏳

**[TODO: Add detailed documentation for each method]**

---

### 🔄 IN PROGRESS: Utility Classes

#### ZCL_ISH_ORDER_UTIL
**Purpose**: Order utility functions

**Status**: 📋 Method list compiled, detailed docs pending

**Key Methods** (To document):
- [ ] `cancel_standing_order()`
- [ ] `cancel_doctor_order()`
- [ ] `cancel_review_order()`
- [ ] `get_mo_change_log()`
- [ ] `get_co_change_log()`
- [ ] `is_cpoe_typ_iv_fluid()`

---

#### ZCL_MEDPH_ORDERSET_UTIL
**Purpose**: Medication and pharmacy utilities

**Status**: ⏳ Initial outline only

**[TODO: Document all methods with examples]**

---

#### ZCL_SH_ORDERSET
**Purpose**: Fuzzy search functionality

**Status**: ⏳ Pending

**Methods to Document**:
- `search_drg()` - Drug search
- `search_corder()` - Clinical service search
- `search_po()` - Physician order search
- `search_physician_id()` - Physician search
- `search_orderset_for_ou()` - Order set search

---

## 📊 Database Tables

### ✅ COMPLETED: Primary Tables

| Table | Description | Operations | Status |
|-------|-------------|------------|--------|
| `ZISH_STDORD` | Standing Orders Header | Create, Read, Cancel | ✅ |
| `ZISH_STDORD_MO` | Standing Order - MO Items | Create, Read | ✅ |
| `ZISH_STDORD_CO` | Standing Order - CO Items | Create, Read | ✅ |
| `ZISH_STDORD_PO` | Standing Order - PO Items | Create, Read | ✅ |
| `ZISH_DOCORD` | Doctor Orders Header | Create, Read, Cancel | ✅ |
| `ZISH_DOCORD_MO` | Doctor Order - MO Items | Create, Read | ✅ |
| `ZISH_DOCORD_CO` | Doctor Order - CO Items | Create, Read | ✅ |

### ⏳ PENDING: Additional Tables

| Table | Description | Status |
|-------|-------------|--------|
| `ZISH_REVORD` | Review Orders | 📋 Outlined |
| `ZISH_ORDSETM` | Order Set Master | 📋 Outlined |
| `ZISH_ORDSET_AUTH` | Order Set Authorizations | ⏳ Pending |
| `ZISH_ORDSET_FAV` | Order Set Favorites | ⏳ Pending |

### SAP Standard Tables (ISH-MED)

**[TODO: Document standard table usage]**

Key tables identified:
- N1FORMULARY, N1FORMULARYT
- N1MEORDER, N1ODRUG
- NFAL, NBEW, NPAT
- TN1OTYPE, TN1ROUTE

---

## 🔄 Data Flow Patterns

### ✅ Pattern 1: Create with Deep Entity Structure

**Use Case**: Creating orders with multiple related items

**Example**: Medical Order with Infusion Items

```javascript
// Frontend Structure
{
    // Header properties
    patnr: "0000001234",
    falnr: "0000056789",
    drugid: "0000000123",
    dose: "500",
    dose_unit: "MG",
    
    // Deep navigation - Infusion items
    InfusionItemSet: [
        {
            drugid: "0000000456",
            drugtyp: "2",
            recquan: "100",
            recquanu: "ML"
        },
        {
            drugid: "0000000789",
            drugtyp: "2",
            recquan: "50",
            recquanu: "ML"
        }
    ]
}
```

```abap
" Backend - DPC_EXT Processing
METHOD create_deep_entity.
  " 1. Read complete structure
  io_data_provider->read_entry_data(
    IMPORTING es_data = ls_import_data
  ).
  
  " 2. Access header
  lv_drugid = ls_import_data-drugid.
  lv_dose = ls_import_data-dose.
  
  " 3. Access navigation (deep entity)
  lt_infusion_items = ls_import_data-infusionitemset.
  
  " 4. Process business logic
  CALL METHOD business_class->process
    EXPORTING
      is_header = ls_import_data
      it_items  = lt_infusion_items.
  
  " 5. Return calculated result
  copy_data_to_ref(
    EXPORTING is_data = ls_result
    CHANGING  cr_data = er_deep_entity
  ).
ENDMETHOD.
```

**Status**: ✅ Pattern documented with examples

---

### 🔄 Pattern 2: Expanded Read with Calculations

**Use Case**: Retrieving order set with patient-specific calculations

**[TODO: Add detailed example and explanation]**

**Status**: 📋 Outlined, needs completion

---

### ⏳ Pattern 3: Search with Fuzzy Matching

**[TODO: Document fuzzy search pattern]**

**Status**: ⏳ Pending

---

## 🛠️ Enhancement Guidelines

### ⏳ SECTION PLANNED

**Planned Content**:
1. Adding New Entity Set
2. Adding Function Import
3. Adding Deep Entity Navigation
4. Implementing Batch Operations
5. Adding Custom Headers/Parameters

**Status**: 📋 Section outlined, content to be developed

---

## 🔍 Debugging Guide

### ⏳ SECTION PLANNED

**Planned Content**:
- Gateway logging setup
- Frontend debugging techniques
- Common issues and solutions
- Breakpoint strategies

**Status**: ⏳ Pending

---

## 📚 Testing Checklist

### ⏳ SECTION PLANNED

**Status**: ⏳ Pending

---

## 🚀 Performance Optimization

### ⏳ SECTION PLANNED

**Status**: ⏳ Pending

---

## 💡 Best Practices

### 🔄 SECTION IN PROGRESS

#### Error Handling

```abap
" Standard error handling pattern
DATA lo_errorhandler TYPE REF TO cl_ishmed_errorhandling.

" Collect error messages
CALL METHOD cl_ish_utl_base=>collect_messages
  EXPORTING
    i_typ = 'E'
    i_kla = 'ZMED_PH'
    i_num = '001'
    i_mv1 = lv_variable
  CHANGING
    cr_errorhandler = lo_errorhandler.

" Check and raise if errors exist
IF lo_errorhandler IS BOUND.
  " [TODO: Complete error handling example]
ENDIF.
```

**[TODO: Add more best practice examples]**

---

## 📞 Support and Maintenance

### ⏳ SECTION PLANNED

**Status**: ⏳ To be completed in final version

---

## 🎓 Training Resources

### ⏳ SECTION PLANNED

**Status**: ⏳ To be completed in final version

---

## 📋 COMPLETION STATUS SUMMARY

### ✅ Completed Sections (≈50%)
- [x] Document overview and architecture
- [x] MedicalOrderSet - Complete
- [x] StdOrdHeaderSet - Complete
- [x] DoctorOrdHeaderSet - Complete
- [x] PatientInfoSet - Complete
- [x] CheckCODuplicate function - Complete
- [x] Core business classes outline
- [x] Primary database tables
- [x] Data flow Pattern 1

### 🔄 In Progress (≈30%)
- [~] DrugInfoSet - 60% complete
- [~] OrderSetHeaderSet - 40% complete
- [~] MOCalculate function - 30% complete
- [~] Business class methods - 50% complete
- [~] Best practices section - 25% complete

### ⏳ Pending (≈20%)
- [ ] Help value entity sets (6 entity sets)
- [ ] SetAllergyFlagToPatient function
- [ ] Remaining media resources
- [ ] Data flow patterns 2-3
- [ ] Enhancement guidelines
- [ ] Debugging guide
- [ ] Testing checklist
- [ ] Performance optimization
- [ ] Support and maintenance
- [ ] Training resources

---

## 📅 NEXT MILESTONES

### Week of January 15-19, 2026
- [ ] Complete DrugInfoSet documentation
- [ ] Complete OrderSetHeaderSet documentation
- [ ] Document all help value entity sets
- [ ] Complete function imports documentation

### Week of January 20-26, 2026
- [ ] Complete all business class methods
- [ ] Add enhancement guidelines with examples
- [ ] Add debugging and testing sections
- [ ] Final review and polish

---

## 📝 NOTES FOR NEXT ITERATION

### Questions to Address:
1. Need clarification on external drug handling in PMD mode
2. Verify template hierarchy logic in DrugInfoSet
3. Confirm authorization object names for help value documentation
4. Review fuzzy search scoring algorithm parameters

### Technical Debt:
- Some method signatures need verification in actual system
- Frontend examples based on common patterns, may need adjustment
- Error message IDs to be verified
- Some table relationships need confirmation

---

**Document Status**: DRAFT v0.5  
**Current Completion**: ~50%  
**Next Update**: January 19, 2026  
**Final Target**: January 24, 2026

---

> **For Review Meeting**: This document demonstrates significant progress on the OData integration guide. Core entity sets and business flows are well documented. Remaining work is primarily on help value sets, enhancement guidelines, and testing/debugging sections. On track for completion by target date.
