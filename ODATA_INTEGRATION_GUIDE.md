# ZORDER_SET_ENTRY - OData Service Integration Guide

## 📋 Document Overview

**Service Name**: `ZORDERSET_ENTRY_SRV`  
**DPC_EXT Class**: `ZCL_ZORDERSET_ENTRY_DPC_EXT`  
**MPC_EXT Class**: `ZCL_ZORDERSET_ENTRY_MPC_EXT`  
**Purpose**: Backend implementation for Hospital Order Set Entry Fiori Application  
**Last Updated**: January 2026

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

---

## 📊 Entity Sets and Operations

### 1. **MedicalOrderSet** - Medical Order Management

#### Purpose
Handles calculation and creation of medication orders with infusion support.

#### OData Operations

| Operation | Method | URI Pattern | Description |
|-----------|--------|-------------|-------------|
| CREATE | `CREATE_DEEP_ENTITY` | POST `/MedicalOrderSet` | Calculate infusion dosage and create MO |
| READ | `GET_ENTITYSET` | GET `/MedicalOrderSet` | Get list of medical orders |

#### Implementation Details

**File**: Line 67-409 in DPC_EXT

**Key Logic Flow**:
```
1. Frontend submits MO with infusion items
2. CREATE_DEEP_ENTITY called
3. zcl_orderset_api->calculate_infusion() 
   - Calculates final dosage
   - Validates drug compatibility
   - Calculates pricing
4. zcl_stdord_api->create_mo()
   - Creates standing order
   - Links infusion components
5. Returns calculated values to frontend
```

**Dependencies**:
- `ZCL_ORDERSET_API` - Order set calculations
- `ZCL_STDORD_API` - Standing order creation
- `ZCL_ISH_ORDER_UTIL` - Order utilities

**Frontend Usage**:
```javascript
// In Controller (e.g., SectionMOAddOrEdit.controller.js)
var oModel = this.getView().getModel();
var oContext = oModel.createEntry("/MedicalOrderSet", {
    properties: {
        drugid: sDrugId,
        dose: sDose,
        dose_unit: sDoseUnit,
        motypid: sMoTypId
    }
});

// Submit with deep entity structure
oModel.submitChanges({
    success: function(oData) {
        // Process calculated values
    }
});
```

---

### 2. **StdOrdHeaderSet** - Standing Order Creation/Preview

#### Purpose
Creates standing orders from order sets and generates PDF previews.

#### OData Operations

| Operation | Method | URI Pattern | Description |
|-----------|--------|-------------|-------------|
| CREATE | `CREATE_DEEP_ENTITY` | POST `/StdOrdHeaderSet` | Create or preview standing order |
| DELETE | `STDORDHEADERSE_DELETE_ENTITY` | DELETE `/StdOrdHeaderSet('...')` | Cancel standing order |
| READ (List) | `STDORDLISTSET_GET_ENTITYSET` | GET `/StdOrdListSet` | Get standing order history |

#### Implementation Details

**File**: Lines 411-538 in DPC_EXT

**Key Logic Flow**:
```
1. Frontend sends order set with selected items
2. CREATE_DEEP_ENTITY checks dmode parameter:
   a. If dmode = 'PREVIEW':
      - Generate PDF form
      - Return PDF as base64
   b. If dmode = 'CREATE':
      - Create actual standing order
      - Save to ZISH_STDORD table
3. Return created order ID or PDF
```

**Business Classes**:
- `ZCL_STDORD_API->create_order_from_stdord()` - Main creation logic
- `ZCL_ISH_STDORD_FORM_UTILITIES` - PDF generation
- `ZCL_ISH_STDORD_HISTORY_FORM` - Form template

**Frontend Usage**:
```javascript
// Preview Mode
this.getModel().create("/StdOrdHeaderSet", {
    dmode: "PREVIEW",
    orderset_id: sOrderSetId,
    patnr: sPatnr,
    // ... other properties
    stdordmoset: [...], // MO items
    stdordcoset: [...], // CO items
    stdordposet: [...]  // PO items
}, {
    success: function(oData) {
        var sPdf = oData.pdf; // Base64 PDF
        // Display PDF
    }
});
```

---

### 3. **DoctorOrdHeaderSet** - Doctor Order Submission

#### Purpose
Handles doctor order creation, preview, and medication review.

#### OData Operations

| Operation | Method | URI Pattern | Description |
|-----------|--------|-------------|-------------|
| CREATE | `CREATE_DEEP_ENTITY` | POST `/DoctorOrdHeaderSet` | Submit/preview doctor order |
| READ (Expanded) | `GET_EXPANDED_ENTITY` | GET `/DoctorOrdHeaderSet(...)` | Get order details with items |
| READ (List) | `DOCTORORDLISTSET_GET_ENTITYSET` | GET `/DoctorOrdListSet` | Get order history |

#### Implementation Details

**File**: Lines 596-625 (CREATE), 1138-1222 (READ Expanded)

**Key Logic Flow**:
```
CREATE Operation:
1. Read deep entity structure (MO, CO, PO items)
2. Check dmode:
   - 'PREVIEW': Generate PDF preview
   - 'CREATE': Submit actual order
3. Call zcl_ish_order_api->submit_doctor_order()
4. Return order ID and status

READ Expanded Operation:
1. Retrieve order header and all items
2. Check drug restrictions based on physician
3. Filter by mode (e.g., PMD reconciliation)
4. Return complete order structure
```

**Business Classes**:
- `ZCL_ISH_ORDER_API->submit_doctor_order()` - Order submission
- `ZCL_ISH_ORDER_API->print_preview_doctor_order()` - PDF preview
- `ZCL_ISH_ORDER_API->retrieve_orderlist()` - Order retrieval

**Frontend Usage**:
```javascript
// Submit Doctor Order
this.getModel().create("/DoctorOrdHeaderSet", {
    dmode: "CREATE",
    patnr: this.sPatnr,
    falnr: this.sFalnr,
    physician_id: this.sPhysicianId,
    doctorordmoset: this.aMedicalOrders,
    doctorordcoset: this.aClinicalOrders,
    doctorordposet: this.aPhysicianOrders
}, {
    success: function(oData) {
        var sOrderId = oData.docord_id;
        MessageToast.show("Order created: " + sOrderId);
    }
});
```

---

### 4. **PatientInfoSet** - Patient Information Retrieval

#### Purpose
Retrieves comprehensive patient information including demographics, allergies, and current location.

#### OData Operations

| Operation | Method | URI Pattern | Description |
|-----------|--------|-------------|-------------|
| READ | `PATIENTINFOSET_GET_ENTITY` | GET `/PatientInfoSet(Patnr='...',...)` | Get patient details |
| MEDIA | `GET_STREAM` | GET `/PatientInfoSet(...)/\$value` | Get patient photo |

#### Implementation Details

**File**: Lines 2225-2624 (GET_ENTITY), 1335-1425 (GET_STREAM)

**Key Logic Flow**:
```
GET_ENTITY:
1. Retrieve patient from NPAT table
2. Get current movement (NBEW)
3. Calculate BMI, BSA, IBW, AdjBW
4. Get allergies and risk factors
5. Get current location (room, bed)
6. Return comprehensive patient object

GET_STREAM (Photo):
1. Check ZTISHPM_PATPIC table
2. If no photo, return gender-based default
3. Return image as XSTRING
```

**Dependencies**:
- `CL_ISHMED_SUI_FAC_DP_HEADER` - Patient header data provider
- `ZCL_MEDBS_UTILITIES_PATIENT` - Weight/height utilities
- `ZCL_ORDERSET_API->get_allergies()` - Allergy retrieval

**Frontend Usage**:
```javascript
// Read Patient Info
this.getModel().read("/PatientInfoSet", {
    urlParameters: {
        Patnr: sPatnr,
        Einri: "SIPH",
        Falnr: sFalnr,
        Lfdbew: sLfdbew
    },
    success: function(oData) {
        this.getView().setModel(
            new JSONModel(oData), 
            "patient"
        );
    }.bind(this)
});

// Display patient photo
var sPhotoUrl = this.getModel().createKey("/PatientInfoSet", {
    Patnr: sPatnr,
    Einri: "SIPH",
    Falnr: sFalnr,
    Lfdbew: sLfdbew
}) + "/$value";
this.byId("patientImage").setSrc(sPhotoUrl);
```

---

### 5. **DrugInfoSet** - Drug Information and Template

#### Purpose
Retrieves detailed drug information including dosage units, templates, and calculations.

#### OData Operations

| Operation | Method | URI Pattern | Description |
|-----------|--------|-------------|-------------|
| READ (Expanded) | `GET_EXPANDED_ENTITY` -> `druginfoset()` | GET `/DrugInfoSet(...)` with `$expand` | Get drug info with units |

#### Implementation Details

**File**: Lines 3796-4434 (druginfoset method)

**Key Logic Flow**:
```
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
5. Return expanded entity with:
   - DrugInfo
   - DosageUnitSet
   - InfusionDoseUnitSet
   - InfusionItemSet
   - StdOrdMOSet (calculated values)
```

**Business Classes**:
- `ZCL_MEDPH_ORDERSET_UTIL->get_drug_info()` - Base drug information
- `ZCL_STDORD_API->get_template_mo_info()` - Template-based info
- `ZCL_STDORD_API->create_mo()` - Dosage calculation

**Frontend Usage**:
```javascript
// Get drug info with all related data
this.getModel().read("/DrugInfoSet(Drugid='...')", {
    urlParameters: {
        $expand: "DosageUnitSet,InfusionDoseUnitSet,InfusionItemSet",
        PATNR: sPatnr,
        ORGFA: sOrgfa,
        ORGPF: sOrgpf,
        PURPOSE: sPurpose,
        TPGID: sTpgid,
        TPID: sTpid
    },
    success: function(oData) {
        // oData.DosageUnitSet - available units
        // oData.InfusionItemSet - infusion components
        // oData.StdOrdMOSet - calculated dosage
    }
});
```

---

### 6. **OrderSetHeaderSet** - Order Set Catalog

#### Purpose
Searches and retrieves order set templates for a specific OU/department.

#### OData Operations

| Operation | Method | URI Pattern | Description |
|-----------|--------|-------------|-------------|
| READ (Expanded) | `GET_EXPANDED_ENTITY` | GET `/OrderSetHeaderSet(...)` with `$expand` | Get order set with all items |
| READ (List) | `ORDERSETHEADERSE_GET_ENTITYSET` | GET `/OrderSetHeaderSet` | Search order sets |

#### Implementation Details

**File**: Lines 958-1051 (GET_EXPANDED), 2127-2223 (GET_ENTITYSET)

**Key Logic Flow**:
```
GET_EXPANDED:
1. Get order set ID and version
2. Calculate order set for patient context:
   - Apply patient-specific calculations
   - Calculate dosages based on weight/age
   - Calculate pricing
3. Expand all related items:
   - MedicalOrderSet
   - ClinicalOrderSet
   - PhysicianOrderSet
   - InfusionItemSet
   - UserGroupSets
4. Return complete order set structure

GET_ENTITYSET (Search):
1. Use fuzzy search on order set name
2. Filter by OU and department
3. Return ranked results
4. Include favorite order sets
```

**Business Classes**:
- `ZCL_ORDERSET_API=>get_ordset_calculated()` - Main calculation
- `ZCL_SH_ORDERSET=>search_orderset_for_ou()` - Fuzzy search
- `ZCL_STDORD_API=>check_ordset_favorite()` - Favorite check

**Frontend Usage**:
```javascript
// Search order sets
this.getModel().read("/OrderSetHeaderSet", {
    filters: [
        new Filter("TreatOU", "EQ", sOrgpf),
        new Filter("DeptOU", "EQ", sOrgfa)
    ],
    search: sSearchTerm,
    success: function(oData) {
        // Display search results
    }
});

// Get specific order set with items
this.getModel().read("/OrderSetHeaderSet(OrdersetId='...',OrdersetVersion='...')", {
    urlParameters: {
        $expand: "MedicalOrderSet,ClinicalOrderSet,PhysicianOrderSet," +
                 "InfusionItemSet,InfusionDoseUnitSet",
        PATNR: sPatnr,
        ORGFA: sOrgfa,
        ORGPF: sOrgpf,
        // ... other patient context
    },
    success: function(oData) {
        // Process calculated order set
    }
});
```

---

### 7. **Help Value Sets** - Search Functionality

#### Multiple Entity Sets for Search/Help

| Entity Set | Method | Purpose |
|------------|--------|---------|
| `MOHelpDrugNameSet` | `MOHELPDRUGNAMESE_GET_ENTITYSET` | Search medications |
| `ClinicalOrderHelpSet` | `CLINICALORDERHEL_GET_ENTITYSET` | Search clinical services |
| `POHelpNameSet` | `POHELPNAMESET_GET_ENTITYSET` | Search physician orders |
| `PhysicianHelpVMASet` | `PHYSICIANHELPVMA_GET_ENTITYSET` | Search physicians |
| `MOHelpRouteSet` | `MOHELPROUTESET_GET_ENTITYSET` | Get admin routes |
| `MOHelpCycleSet` | `MOHELPCYCLESET_GET_ENTITYSET` | Get cycle codes |

#### Implementation Details

**Drug Search** (Lines 3282-3441):
```
Key Features:
- Fuzzy search algorithm
- Template group filtering
- External drug support (PMD)
- OU-specific filtering
- Inactive drug handling
- Sort by relevance score

Business Logic:
ZCL_SH_ORDERSET=>search_drg()
- Applies fuzzy matching
- Filters by infusion flag
- Filters by OU template groups
- Returns scored results
```

**Frontend Usage**:
```javascript
// Drug Search with Value Help
this.getModel().read("/MOHelpDrugNameSet", {
    filters: [
        new Filter("InfusionFlag", "EQ", "X"),
        new Filter("DeptOU", "EQ", sOrgfa),
        new Filter("TreatOU", "EQ", sOrgpf),
        new Filter("Purpose", "EQ", "1")
    ],
    search: sSearchTerm,
    success: function(oData) {
        // Display value help results
    }
});
```

---

## 🔧 Function Imports (Actions)

### 1. **CheckCODuplicate** - Clinical Order Validation

**Method**: `EXECUTE_ACTION` (Lines 714-774)  
**Purpose**: Check for duplicate clinical orders before submission

**Parameters**:
- `PatientNo` - Patient number
- `CaseNo` - Case number
- `ServiceCode` - Service code to check
- `ServiceText` - Service description
- `NoDay` - Number of days

**Implementation**:
```abap
CALL METHOD lo_stdord_api->check_co_duplicate
  EXPORTING
    it_clinical_order = lt_clinical_order
    iv_patnr          = lv_patnr
    iv_falnr          = lv_falnr
  CHANGING
    cr_errorhandler   = lo_errorhandler.
```

**Frontend Usage**:
```javascript
// Call function import
this.getModel().callFunction("/CheckCODuplicate", {
    method: "POST",
    urlParameters: {
        PatientNo: sPatnr,
        CaseNo: sFalnr,
        ServiceCode: sServiceCode,
        ServiceText: sServiceText,
        NoDay: iNoDay
    },
    success: function(oData) {
        // Check if duplicate exists
    },
    error: function(oError) {
        // Handle duplicate error
    }
});
```

---

### 2. **MOCalculate** - Medical Order Calculation

**Method**: `EXECUTE_ACTION` (Lines 775-794)  
**Purpose**: Calculate dosage, duration, and pricing for medical orders

**Implementation**:
```abap
CALL METHOD lo_stdord_api->calculate_mo
  EXPORTING
    iv_action_name          = iv_action_name
    it_parameter            = it_parameter
    io_tech_request_context = io_tech_request_context
  IMPORTING
    et_return_mo            = lt_return_mo.
```

**Frontend Usage**:
```javascript
// Calculate MO dynamically
this.getModel().callFunction("/MOCalculate", {
    method: "POST",
    urlParameters: {
        Drugid: sDrugId,
        Dose: sDose,
        DoseUnit: sDoseUnit,
        Duration: iDuration,
        DurationUnit: sDurUnit
        // ... other parameters
    },
    success: function(oData) {
        // Update UI with calculated values
    }
});
```

---

### 3. **SetAllergyFlagToPatient** - Allergy Flag Update

**Method**: `EXECUTE_ACTION` (Lines 796-839)  
**Purpose**: Update patient allergy documentation status

**Parameters**:
- `Patnr` - Patient number
- `State_total` - Allergy status flag

**Implementation**:
```abap
CALL METHOD cl_ishmed_ad_data_provider=>put_allergy_document
  EXPORTING
    i_patnr              = lv_patnr
  CHANGING
    i_rn2ad_pat          = ls_rn2ad_pat
    it_ishmed_ad_allergy = lt_ishmed_ad_allergy
    it_ishmed_ad_react   = lt_ishmed_ad_react.
```

---

## 📄 Media Resource Handling (PDF & Images)

### GET_STREAM Method

**File**: Lines 1290-1716

#### Supported Entity Sets:

1. **PatientInfoSet** - Patient Photos
2. **OrdSetPDFSet** - Standing Order PDF
3. **OrderPDFSet** - Doctor Order PDF
4. **PhysicianListSet** - Physician Photos

#### Implementation Example (Order PDF):

```abap
METHOD /iwbep/if_mgw_appl_srv_runtime~get_stream.
  CASE lv_entityset_name.
    WHEN 'OrderPDFSet'.
      lv_order_id = VALUE #( it_keys[ name = 'ORDER_ID' ]-value ).
      
      " Update print flag
      IF role = nurse.
        UPDATE zish_docord SET print_flag = 'X'
          WHERE docord_id = lv_order_id.
      ENDIF.
      
      " Generate PDF
      zcl_ish_order_form_api=>func_print(
        EXPORTING
          iv_order_id = lv_order_id
          iv_order_form_type = lv_order_formtype
        IMPORTING
          ev_pdf_output = lv_pdf_output
      ).
      
      " Return as stream
      ls_stream-value = lv_pdf_output.
      ls_stream-mime_type = 'application/pdf'.
  ENDCASE.
ENDMETHOD.
```

**Frontend Usage**:
```javascript
// Display PDF in dialog
var sUrl = this.getModel().createKey("/OrderPDFSet", {
    ORDER_ID: sOrderId,
    ORDER_FORMTYP: "DOC"
}) + "/$value";

// Open in new window
window.open(sUrl, '_blank');

// Or embed in PDFViewer control
this.byId("pdfViewer").setSource(sUrl);
```

---

## 🔄 Data Flow Patterns

### Pattern 1: Create with Deep Entity Structure

**Use Case**: Creating orders with multiple related items (MO + Infusion Items)

```javascript
// Frontend
{
    // Header
    patnr: "...",
    falnr: "...",
    
    // Navigation properties (deep entity)
    MedicalOrderSet: [
        { drugid: "...", dose: "..." }
    ],
    InfusionItemSet: [
        { drugid: "...", recquan: "..." }
    ]
}
```

```abap
" Backend - DPC_EXT
METHOD create_deep_entity.
  io_data_provider->read_entry_data(
    IMPORTING es_data = ls_import_data
  ).
  
  " Process header
  " Process navigation sets
  
  " Call business logic
  " Return calculated entity
ENDMETHOD.
```

---

### Pattern 2: Expanded Read with Calculations

**Use Case**: Retrieving order set with patient-specific calculations

```javascript
// Frontend
this.getModel().read("/OrderSetHeaderSet(...)", {
    urlParameters: {
        $expand: "MedicalOrderSet,InfusionItemSet",
        PATNR: "...",
        ORGFA: "...",
        ORGPF: "..."
    }
});
```

```abap
" Backend - DPC_EXT
METHOD get_expanded_entity.
  " Get filter parameters
  lv_patnr = VALUE #( lt_filter[...] ).
  
  " Call calculation API
  CALL METHOD zcl_orderset_api=>get_ordset_calculated
    EXPORTING
      i_ordset_id = lv_ordset_id
      i_patnr     = lv_patnr
    IMPORTING
      e_ordset_mo = lt_ordset_mo.
  
  " Map to entity structure
  " Append to expanded clauses
ENDMETHOD.
```

---

### Pattern 3: Search with Fuzzy Matching

**Use Case**: Drug search with relevance scoring

```javascript
// Frontend
this.getModel().read("/MOHelpDrugNameSet", {
    search: "aspirin"
});
```

```abap
" Backend - DPC_EXT
METHOD mohelpdrugnamese_get_entityset.
  zcl_sh_orderset=>search_drg(
    EXPORTING
      iv_text = iv_search_string
    IMPORTING
      et_drg  = lt_drg  " Includes score field
  ).
  
  " Sort by score descending
  " Return ranked results
ENDMETHOD.
```

---

## 🏗️ Key Business Logic Classes

### ZCL_ORDERSET_API
**Purpose**: Order set operations and calculations  
**Key Methods**:
- `get_ordset_calculated()` - Calculate order set for patient
- `get_allergies()` - Get patient allergies
- `calculate_infusion()` - Calculate infusion dosage

**Usage in DPC_EXT**:
- OrderSetHeaderSet (expanded read)
- MedicalOrderSet (create)
- PatientInfoSet (allergies)

---

### ZCL_STDORD_API
**Purpose**: Standing order creation and management  
**Key Methods**:
- `create_order_from_stdord()` - Create standing order from template
- `create_mo()` - Create medical order with calculations
- `check_co_duplicate()` - Validate clinical orders
- `set_stat_to_mo()` - Set STAT flag for urgent orders

**Usage in DPC_EXT**:
- StdOrdHeaderSet (create)
- MedicalOrderSet (calculation)
- CheckCODuplicate action

---

### ZCL_ISH_ORDER_API
**Purpose**: Doctor order submission and processing  
**Key Methods**:
- `submit_doctor_order()` - Submit doctor order
- `submit_review_order()` - Submit review order
- `print_preview_doctor_order()` - Generate PDF preview
- `retrieve_orderlist()` - Get order list with filters
- `get_substitution_drugs()` - Get drug substitutes
- `import_mo_from_pmd()` - Import from medication reconciliation

**Usage in DPC_EXT**:
- DoctorOrdHeaderSet (create/read)
- RevOrderHeaderSet (create/read)
- DrugSubstituteSet (substitution logic)

---

### ZCL_ISH_ORDER_UTIL
**Purpose**: Order utility functions  
**Key Methods**:
- `cancel_standing_order()` - Cancel standing order
- `cancel_doctor_order()` - Cancel doctor order
- `cancel_review_order()` - Cancel review order
- `get_mo_change_log()` - Get MO audit trail
- `get_co_change_log()` - Get CO audit trail
- `is_cpoe_typ_iv_fluid()` - Check if IV fluid
- `is_calc_dosage_from_issueqty()` - Check dosage calc method

**Usage in DPC_EXT**:
- OrderListSet (delete operation)
- ChangeLogSet (audit trail)
- MedicalOrderSet (dosage calculations)

---

### ZCL_MEDPH_ORDERSET_UTIL
**Purpose**: Medication and pharmacy utilities  
**Key Methods**:
- `get_drug_info()` - Get comprehensive drug information
- `get_inf_recipe_unit()` - Get infusion recipe units
- `filter_drg_search_tmplgrp()` - Filter drugs by template group
- `get_duration_unit()` - Get duration units
- `get_flow_rate_dur_unit()` - Get flow rate units
- `is_inactive_drug()` - Check drug active status
- `is_urgent_order()` - Check if order is STAT

**Usage in DPC_EXT**:
- DrugInfoSet (drug details)
- MedicalOrderSet (units and calculations)
- OrderListSet (STAT flagging)

---

### ZCL_SH_ORDERSET (Search Helper)
**Purpose**: Fuzzy search functionality  
**Key Methods**:
- `search_drg()` - Search medications with fuzzy matching
- `search_corder()` - Search clinical services
- `search_po()` - Search physician orders
- `search_physician_id()` - Search physicians
- `search_orderset_for_ou()` - Search order sets
- `search_tmt_drg()` - Search treatment drugs

**Usage in DPC_EXT**:
- All help value entity sets
- OrderSetHeaderSet (search)

---

## 📊 Database Tables

### Primary Tables

| Table | Description | Key Operations |
|-------|-------------|----------------|
| `ZISH_STDORD` | Standing Orders | Create, Read, Cancel |
| `ZISH_STDORD_MO` | Standing Order - MO Items | Create, Read |
| `ZISH_STDORD_CO` | Standing Order - CO Items | Create, Read |
| `ZISH_STDORD_PO` | Standing Order - PO Items | Create, Read |
| `ZISH_DOCORD` | Doctor Orders | Create, Read, Cancel |
| `ZISH_DOCORD_MO` | Doctor Order - MO Items | Create, Read |
| `ZISH_DOCORD_CO` | Doctor Order - CO Items | Create, Read |
| `ZISH_DOCORD_PO` | Doctor Order - PO Items | Create, Read |
| `ZISH_REVORD` | Review Orders | Create, Read, Cancel |
| `ZISH_ORDSETM` | Order Set Master | Read |
| `ZISH_ORDSET_AUTH` | Order Set Authorizations | Read |
| `ZISH_ORDSET_FAV` | Order Set Favorites | Create, Read, Update |

### SAP Standard Tables (ISH-MED)

| Table | Description | Usage |
|-------|-------------|-------|
| `N1FORMULARY` | Drug Formulary | Drug information |
| `N1FORMULARYT` | Drug Formulary Text | Drug descriptions |
| `N1MEORDER` | Medication Orders | Order data |
| `N1ODRUG` | Order Drugs | Drug assignments |
| `NFAL` | Case Header | Case information |
| `NBEW` | Movement | Patient movements |
| `NPAT` | Patient Master | Patient data |
| `TN1OTYPE` | Order Types | Order type config |
| `TN1ROUTE` | Admin Routes | Administration routes |

---

## 🎯 Implementation Patterns for Future Enhancements

### Pattern 1: Adding a New Entity Set

**Scenario**: Add new entity set "DrugInteractionSet" to check drug interactions

#### Step 1: Define Entity in MPC_EXT

```abap
" In ZCL_ZORDERSET_ENTRY_MPC_EXT
METHOD define.
  super->define( ).
  
  " Define entity type
  DATA lo_entity TYPE REF TO /iwbep/if_mgw_odata_entity_typ.
  lo_entity = model->get_entity_type( 'DrugInteraction' ).
  
  " Define properties
  lo_entity->get_property( 'Drugid1' )->set_is_key( ).
  lo_entity->get_property( 'Drugid2' )->set_is_key( ).
  lo_entity->get_property( 'Severity' ).
  lo_entity->get_property( 'Description' ).
  
  " Define entity set
  DATA lo_entity_set TYPE REF TO /iwbep/if_mgw_odata_entity_set.
  lo_entity_set = model->create_entity_set( 'DrugInteractionSet' ).
  lo_entity_set->set_entity_type( lo_entity ).
ENDMETHOD.
```

#### Step 2: Implement GET_ENTITYSET in DPC_EXT

```abap
" In ZCL_ZORDERSET_ENTRY_DPC_EXT
METHOD druginteractionse_get_entityset.
  
  SET LOCALE LANGUAGE 'E'.
  
  " Get filter parameters
  DATA(lv_drugid1) = VALUE #( it_filter_select_options[ 
    property = 'Drugid1' ]-select_options[ 1 ]-low OPTIONAL ).
  DATA(lv_drugid2) = VALUE #( it_filter_select_options[ 
    property = 'Drugid2' ]-select_options[ 1 ]-low OPTIONAL ).
  
  " Call business logic
  zcl_drug_interaction_api=>check_interaction(
    EXPORTING
      iv_drugid1      = lv_drugid1
      iv_drugid2      = lv_drugid2
    IMPORTING
      et_interactions = DATA(lt_interactions)
  ).
  
  " Map to entity set
  et_entityset = CORRESPONDING #( lt_interactions ).
  
ENDMETHOD.
```

#### Step 3: Frontend Integration

```javascript
// In Controller
checkDrugInteraction: function(aDrugIds) {
    var aFilters = [
        new Filter("Drugid1", "EQ", aDrugIds[0]),
        new Filter("Drugid2", "EQ", aDrugIds[1])
    ];
    
    this.getModel().read("/DrugInteractionSet", {
        filters: aFilters,
        success: function(oData) {
            if (oData.results.length > 0) {
                // Show interaction warning
                this.showInteractionDialog(oData.results);
            }
        }.bind(this)
    });
}
```

---

### Pattern 2: Adding a Function Import

**Scenario**: Add function to calculate BMI

#### Step 1: Define Function Import in MPC_EXT

```abap
METHOD define.
  super->define( ).
  
  " Define function import
  DATA lo_function TYPE REF TO /iwbep/if_mgw_odata_function.
  lo_function = model->create_function_import( 'CalculateBMI' ).
  lo_function->set_return_entity_set( 'PatientInfoSet' ).
  lo_function->set_http_method( 'GET' ).
  
  " Add parameters
  lo_function->create_input_parameter(
    iv_parameter_name = 'Weight'
    iv_abap_fieldname = 'WEIGHT'
    iv_parameter_type = 'Edm.Decimal'
  ).
  lo_function->create_input_parameter(
    iv_parameter_name = 'Height'
    iv_abap_fieldname = 'HEIGHT'
    iv_parameter_type = 'Edm.Decimal'
  ).
ENDMETHOD.
```

#### Step 2: Implement in DPC_EXT EXECUTE_ACTION

```abap
METHOD /iwbep/if_mgw_appl_srv_runtime~execute_action.
  
  CASE iv_action_name.
    WHEN 'CalculateBMI'.
      
      DATA(lv_weight) = VALUE #( it_parameter[ name = 'Weight' ]-value OPTIONAL ).
      DATA(lv_height) = VALUE #( it_parameter[ name = 'Height' ]-value OPTIONAL ).
      
      " Calculate BMI
      DATA(lv_bmi) = lv_weight / ( lv_height * lv_height ).
      
      " Return result
      DATA ls_result TYPE zcl_zorderset_entry_mpc=>ts_patientinfo.
      ls_result-bmi = lv_bmi.
      
      copy_data_to_ref(
        EXPORTING is_data = ls_result
        CHANGING  cr_data = er_data
      ).
      
  ENDCASE.
  
ENDMETHOD.
```

#### Step 3: Frontend Usage

```javascript
// Call function import
this.getModel().callFunction("/CalculateBMI", {
    method: "GET",
    urlParameters: {
        Weight: "70.5",
        Height: "1.75"
    },
    success: function(oData) {
        var fBmi = oData.bmi;
        this.getView().byId("bmiField").setText(fBmi.toFixed(2));
    }.bind(this)
});
```

---

### Pattern 3: Adding Deep Entity Navigation

**Scenario**: Add navigation from DrugInfo to DrugAllergySet

#### Step 1: Define Association in MPC_EXT

```abap
METHOD define.
  super->define( ).
  
  " Define association
  DATA lo_association TYPE REF TO /iwbep/if_mgw_odata_assoc.
  lo_association = model->create_association(
    iv_association_name = 'DrugInfo_to_Allergy'
    iv_left_type        = 'DrugInfo'
    iv_right_type       = 'DrugAllergy'
    iv_right_mult       = '*'
    iv_def_assoc_set    = abap_true
  ).
  
  " Add to entity type
  DATA lo_entity TYPE REF TO /iwbep/if_mgw_odata_entity_typ.
  lo_entity = model->get_entity_type( 'DrugInfo' ).
  lo_entity->add_navigation_property(
    iv_property_name  = 'DrugAllergySet'
    iv_association    = 'DrugInfo_to_Allergy'
  ).
ENDMETHOD.
```

#### Step 2: Implement Navigation in DPC_EXT

```abap
METHOD drugallergyse_get_entityset.
  
  " Check if called via navigation
  DATA(lt_nav_path) = io_tech_request_context->get_navigation_path( ).
  
  IF lt_nav_path IS NOT INITIAL.
    " Get source keys (DrugInfo)
    DATA(lt_keys) = io_tech_request_context->get_source_keys( ).
    DATA(lv_drugid) = VALUE #( lt_keys[ name = 'Drugid' ]-value OPTIONAL ).
    
    " Get allergies for this drug
    zcl_drug_allergy_api=>get_allergies_for_drug(
      EXPORTING
        iv_drugid     = lv_drugid
      IMPORTING
        et_allergies  = DATA(lt_allergies)
    ).
    
    et_entityset = CORRESPONDING #( lt_allergies ).
  ENDIF.
  
ENDMETHOD.
```

#### Step 3: Frontend Usage

```javascript
// Read drug with allergies
this.getModel().read("/DrugInfoSet('...')", {
    urlParameters: {
        $expand: "DrugAllergySet"
    },
    success: function(oData) {
        var aAllergies = oData.DrugAllergySet.results;
        // Display allergy information
    }
});
```

---

### Pattern 4: Implementing Batch Operations

**Scenario**: Create multiple orders in single batch request

#### Backend - DPC_EXT (Already Supported)

```abap
" Batch is handled automatically by gateway framework
" Ensure CHANGESET_BEGIN and CHANGESET_END are implemented
METHOD /iwbep/if_mgw_appl_srv_runtime~changeset_begin.
  super->/iwbep/if_mgw_appl_srv_runtime~changeset_begin( ).
  " Optional: Custom batch handling
ENDMETHOD.

METHOD /iwbep/if_mgw_appl_srv_runtime~changeset_end.
  super->/iwbep/if_mgw_appl_srv_runtime~changeset_end( ).
  " Commit only if all operations succeed
  IF cv_defer_mode = abap_false.
    COMMIT WORK AND WAIT.
  ENDIF.
ENDMETHOD.
```

#### Frontend Implementation

```javascript
// Create batch request
var oModel = this.getModel();
oModel.setDeferredGroups(["batchGroup"]);

// Add multiple create operations
for (var i = 0; i < aMedicalOrders.length; i++) {
    oModel.create("/MedicalOrderSet", aMedicalOrders[i], {
        groupId: "batchGroup"
    });
}

// Submit all in one batch
oModel.submitChanges({
    groupId: "batchGroup",
    success: function(oData) {
        MessageToast.show("All orders created successfully");
    },
    error: function(oError) {
        MessageBox.error("Batch operation failed");
    }
});
```

---

### Pattern 5: Adding Custom Headers/Parameters

**Scenario**: Pass custom transaction ID for tracking

#### Backend - DPC_EXT

```abap
METHOD /iwbep/if_mgw_appl_srv_runtime~create_entity.
  
  " Get custom header
  DATA(lo_request) = io_tech_request_context->get_request_details( ).
  DATA(lt_headers) = lo_request->get_header_parameters( ).
  
  DATA(lv_trans_id) = VALUE #( lt_headers[ name = 'X-Transaction-ID' ]-value OPTIONAL ).
  
  " Use in business logic
  zcl_order_api=>create_order(
    EXPORTING
      is_order = ls_order
      iv_transaction_id = lv_trans_id
  ).
  
ENDMETHOD.
```

#### Frontend Implementation

```javascript
// Set custom header
this.getModel().setHeaders({
    "X-Transaction-ID": this.generateTransactionId()
});

// Or per request
this.getModel().create("/MedicalOrderSet", oData, {
    headers: {
        "X-Transaction-ID": sTransId
    }
});
```

---

## 🛠️ Enhancement Guidelines

### 1. Adding New Order Type

**Requirements Checklist**:
- [ ] Define new order type in customizing (TN1OTYPE)
- [ ] Add database table (e.g., ZISH_NEWTYPE)
- [ ] Create entity type in MPC_EXT
- [ ] Implement CREATE_DEEP_ENTITY logic in DPC_EXT
- [ ] Add to OrderListSet query
- [ ] Create PDF form template
- [ ] Update frontend navigation

**Example: Adding Lab Order Type**

```abap
" 1. In CREATE_DEEP_ENTITY
WHEN 'LabOrderHeaderSet'.
  io_data_provider->read_entry_data( 
    IMPORTING es_data = ls_labord_in 
  ).
  
  CASE ls_labord_in-dmode.
    WHEN 'PREVIEW'.
      zcl_ish_lab_api=>print_preview_lab_order(
        EXPORTING is_labord_entity = ls_labord_in
        IMPORTING es_labord_entity = ls_labord_out
      ).
    WHEN OTHERS.
      zcl_ish_lab_api=>submit_lab_order(
        EXPORTING is_labord_entity = ls_labord_in
        IMPORTING es_labord_entity = ls_labord_out
      ).
  ENDCASE.
  
  copy_data_to_ref(
    EXPORTING is_data = ls_labord_out
    CHANGING  cr_data = er_deep_entity
  ).
```

---

### 2. Adding Drug Calculation Logic

**Scenario**: Add calculation for pediatric dosing

```abap
" In ZCL_STDORD_API->create_mo

" Get patient age and weight
SELECT SINGLE gbdat FROM npat INTO @DATA(lv_birthdate)
  WHERE patnr = @is_stdord-patnr.

DATA(lv_age_years) = ( sy-datum - lv_birthdate ) / 365.

" Get weight
zcl_medbs_utilities_patient=>get_patient_weight_height(
  EXPORTING
    i_patnr = is_stdord-patnr
  IMPORTING
    e_weight = DATA(lv_weight)
).

" Apply pediatric dosing rules
IF lv_age_years < 18.
  
  " Get pediatric dose from formulary
  SELECT SINGLE zzped_dose, zzped_unit
    INTO (@DATA(lv_ped_dose), @DATA(lv_ped_unit))
    FROM n1formulary
    WHERE drugid = @ls_mo-drugid.
  
  " Calculate based on weight
  DATA(lv_calculated_dose) = ( lv_ped_dose * lv_weight ).
  
  " Update MO
  ls_mo-dose = lv_calculated_dose.
  ls_mo-dose_unit = lv_ped_unit.
  ls_mo-calc_method = 'PEDIATRIC'.
  
ENDIF.
```

---

### 3. Adding Validation Rules

**Scenario**: Validate drug contraindications

```abap
" In CREATE_DEEP_ENTITY for MedicalOrderSet

" Get patient's current medications
zcl_ish_order_util=>get_active_medications(
  EXPORTING
    iv_patnr = lv_patnr
    iv_falnr = lv_falnr
  IMPORTING
    et_medications = DATA(lt_active_meds)
).

" Check each new drug against active meds
LOOP AT lr_med_deep_entity-medicalorderset INTO DATA(ls_new_mo).
  
  LOOP AT lt_active_meds INTO DATA(ls_active_med).
    
    " Check contraindication
    zcl_drug_interaction_api=>check_contraindication(
      EXPORTING
        iv_drugid1     = ls_new_mo-drugid
        iv_drugid2     = ls_active_med-drugid
      IMPORTING
        ev_contraind   = DATA(lv_contraindicated)
        ev_severity    = DATA(lv_severity)
        ev_description = DATA(lv_description)
    ).
    
    IF lv_contraindicated = abap_true.
      " Add error message
      MESSAGE e123(zmed_ph) WITH ls_new_mo-drugname ls_active_med-drugname
        INTO DATA(lv_msg).
      
      CALL METHOD cl_ish_utl_base=>collect_messages
        EXPORTING
          i_typ = 'E'
          i_kla = 'ZMED_PH'
          i_num = '123'
          i_mv1 = ls_new_mo-drugname
          i_mv2 = ls_active_med-drugname
        CHANGING
          cr_errorhandler = lo_errorhandler.
    ENDIF.
    
  ENDLOOP.
ENDLOOP.

" If errors, raise exception
IF lo_errorhandler IS BOUND.
  CALL METHOD lo_errorhandler->get_max_errortype
    IMPORTING e_maxty = DATA(lv_max_error).
  
  IF lv_max_error = 'E'.
    mo_context->get_message_container( )->add_messages_from_bapi(
      it_bapi_messages = lt_msg
    ).
    
    RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
      EXPORTING
        textid = /iwbep/cx_mgw_busi_exception=>business_error
        message_container = mo_context->get_message_container( ).
  ENDIF.
ENDIF.
```

---

### 4. Adding Authorization Checks

**Scenario**: Restrict order creation by role

```abap
" In CREATE_DEEP_ENTITY

" Check authorization object
AUTHORITY-CHECK OBJECT 'Z_ORD_TYPE'
  ID 'ACTVT' FIELD '01'
  ID 'OTYPID' FIELD ls_order-motypid
  ID 'ORGPF' FIELD ls_order-orgpf.

IF sy-subrc <> 0.
  " Not authorized
  MESSAGE e001(zmed_ph) WITH ls_order-motypid
    INTO DATA(lv_msg).
  
  mo_context->get_message_container( )->add_message(
    iv_msg_type   = 'E'
    iv_msg_id     = 'ZMED_PH'
    iv_msg_number = '001'
    iv_msg_v1     = ls_order-motypid
  ).
  
  RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
    EXPORTING
      textid = /iwbep/cx_mgw_busi_exception=>business_error
      message_container = mo_context->get_message_container( ).
ENDIF.
```

---

### 5. Adding Custom Sorting/Filtering

**Scenario**: Sort drugs by formulary priority

```abap
" In MOHELPDRUGNAMESE_GET_ENTITYSET

" Get search results
zcl_sh_orderset=>search_drg(
  EXPORTING
    iv_text = iv_search_string
  IMPORTING
    et_drg  = DATA(lt_drg)
).

" Get formulary priority
SELECT drugid, zzpriority
  INTO TABLE @DATA(lt_priority)
  FROM n1formulary
  FOR ALL ENTRIES IN @lt_drg
  WHERE drugid = @lt_drg-drug_id.

" Apply priority to results
LOOP AT lt_drg ASSIGNING FIELD-SYMBOL(<ls_drg>).
  DATA(lv_priority) = VALUE #( 
    lt_priority[ drugid = <ls_drg>-drug_id ]-zzpriority 
    DEFAULT 999 
  ).
  <ls_drg>-priority = lv_priority.
ENDLOOP.

" Sort by priority, then relevance score
SORT lt_drg BY priority ASCENDING
                score DESCENDING.

" Move to entity set
MOVE-CORRESPONDING lt_drg TO et_entityset.
```

---

## 🔍 Debugging Guide

### 1. Enable Gateway Logging

**Transaction**: `/IWFND/ERROR_LOG`

Set breakpoints in DPC_EXT methods:
- `/IWBEP/IF_MGW_APPL_SRV_RUNTIME~CREATE_ENTITY`
- `/IWBEP/IF_MGW_APPL_SRV_RUNTIME~GET_ENTITYSET`
- `/IWBEP/IF_MGW_APPL_SRV_RUNTIME~GET_EXPANDED_ENTITY`

### 2. Frontend Debugging

```javascript
// Enable OData debug mode
jQuery.sap.require("sap.ui.core.util.MockServer");
sap.ui.core.util.MockServer.config({
    autoRespond: true,
    autoRespondAfter: 1000
});

// Log all OData requests
this.getModel().attachRequestSent(function(oEvent) {
    console.log("Request:", oEvent.getParameters());
});

this.getModel().attachRequestCompleted(function(oEvent) {
    console.log("Response:", oEvent.getParameters());
});

this.getModel().attachRequestFailed(function(oEvent) {
    console.error("Error:", oEvent.getParameters());
});
```

### 3. Common Issues and Solutions

| Issue | Cause | Solution |
|-------|-------|----------|
| "Entity not found" | Key mapping mismatch | Check MPC_EXT key definitions |
| "Deep entity failed" | Navigation property not expanded | Add to `et_expanded_tech_clauses` |
| "Commit failed" | Missing COMMIT WORK | Add COMMIT in CHANGESET_END |
| "Timeout" | Long-running calculation | Implement asynchronous job |
| "Authorization error" | Missing authority check | Add AUTHORITY-CHECK |

---

## 📚 Testing Checklist

### Unit Testing (ABAP)

```abap
CLASS ltc_test DEFINITION FOR TESTING
  DURATION SHORT
  RISK LEVEL HARMLESS.
  
  PRIVATE SECTION.
    DATA: mo_cut TYPE REF TO zcl_zorderset_entry_dpc_ext,
          mo_context TYPE REF TO /iwbep/if_mgw_core_srv_runtime.
    
    METHODS:
      setup,
      test_create_medical_order FOR TESTING,
      test_calculate_infusion FOR TESTING,
      test_patient_info FOR TESTING.
      
ENDCLASS.

CLASS ltc_test IMPLEMENTATION.
  
  METHOD setup.
    CREATE OBJECT mo_cut.
    " Initialize test data
  ENDMETHOD.
  
  METHOD test_create_medical_order.
    " Prepare test data
    DATA ls_entity TYPE zcl_zorderset_entry_mpc_ext=>ts_med_deep_entity.
    ls_entity-drugid = 'TEST001'.
    ls_entity-dose = '500'.
    
    " Call method
    TRY.
        mo_cut->create_deep_entity(
          EXPORTING
            iv_entity_set_name = 'MedicalOrderSet'
          CHANGING
            er_deep_entity = DATA(lr_result)
        ).
        
        " Assert results
        cl_abap_unit_assert=>assert_not_initial( lr_result ).
        
      CATCH /iwbep/cx_mgw_busi_exception INTO DATA(lx_error).
        cl_abap_unit_assert=>fail( lx_error->get_text( ) ).
    ENDTRY.
  ENDMETHOD.
  
ENDCLASS.
```

### Integration Testing (OData)

**Tool**: Postman or SAP Gateway Client (`/IWFND/GW_CLIENT`)

```
# Test Medical Order Creation
POST /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/MedicalOrderSet
Content-Type: application/json

{
  "drugid": "0000000001",
  "dose": "500",
  "dose_unit": "MG",
  "motypid": "70",
  "OrderSetPatientSet": [{
    "patnr": "0000001234",
    "falnr": "0000056789"
  }],
  "InfusionItemSet": [{
    "drugid": "0000000002",
    "recquan": "100",
    "recquanu": "ML"
  }]
}
```

### Frontend Testing (QUnit)

```javascript
QUnit.test("Medical Order Creation", function(assert) {
    var done = assert.async();
    
    var oModel = this.oController.getView().getModel();
    
    oModel.create("/MedicalOrderSet", {
        drugid: "0000000001",
        dose: "500"
    }, {
        success: function(oData) {
            assert.ok(oData.final_dose, "Final dose calculated");
            done();
        },
        error: function() {
            assert.ok(false, "Request failed");
            done();
        }
    });
});
```

---

## 🚀 Performance Optimization

### 1. Use $select to Limit Fields

```javascript
// Bad - retrieves all fields
this.getModel().read("/OrderSetHeaderSet");

// Good - only needed fields
this.getModel().read("/OrderSetHeaderSet", {
    urlParameters: {
        $select: "OrdersetId,OrdersetName,OrdersetStatus"
    }
});
```

### 2. Implement Server-Side Paging

```abap
" In DPC_EXT GET_ENTITYSET
METHOD ordersetheaderse_get_entityset.
  
  " Get paging info
  DATA(ls_paging) = io_tech_request_context->get_paging( ).
  
  IF ls_paging-top IS NOT INITIAL.
    DATA(lv_top) = ls_paging-top.
    DATA(lv_skip) = ls_paging-skip.
    
    " Apply to database query
    SELECT * FROM zish_ordsetm
      INTO TABLE @et_entityset
      UP TO @lv_top ROWS
      OFFSET @lv_skip.
  ENDIF.
  
ENDMETHOD.
```

### 3. Cache Static Data

```javascript
// Cache order types, routes, etc.
var oStaticDataModel = new JSONModel();
this.getView().setModel(oStaticDataModel, "static");

// Load once
if (!oStaticDataModel.getProperty("/orderTypes")) {
    this.getModel().read("/MOHelpOrderTypeSet", {
        success: function(oData) {
            oStaticDataModel.setProperty("/orderTypes", oData.results);
        }
    });
}
```

### 4. Use Batch for Multiple Reads

```javascript
// Batch multiple read operations
var oModel = this.getModel();
oModel.setDeferredGroups(["batchRead"]);

oModel.read("/PatientInfoSet(...)", { groupId: "batchRead" });
oModel.read("/OrderSetHeaderSet", { groupId: "batchRead" });
oModel.read("/PhysicianInfoSet(...)", { groupId: "batchRead" });

oModel.submitChanges({ groupId: "batchRead" });
```

---

## 📖 API Reference Summary

### Entity Sets Quick Reference

| Entity Set | Primary Key | Operations | Main Purpose |
|------------|-------------|------------|--------------|
| `MedicalOrderSet` | - | C | Medical order calculation |
| `StdOrdHeaderSet` | `StdordId` | C,R,D | Standing order management |
| `DoctorOrdHeaderSet` | `DocordId` | C,R | Doctor order submission |
| `PatientInfoSet` | `Patnr,Einri,Falnr,Lfdbew` | R | Patient information |
| `DrugInfoSet` | `Drugid` | R (Expanded) | Drug details with units |
| `OrderSetHeaderSet` | `OrdersetId,OrdersetVersion` | R (Expanded) | Order set catalog |
| `MOHelpDrugNameSet` | - | R | Drug search |
| `ClinicalOrderHelpSet` | - | R | Clinical service search |
| `PhysicianHelpVMASet` | - | R | Physician search |
| `OrderListSet` | `OrderId,OrderType` | R,D | Order history |
| `ChangeLogSet` | - | R | Audit trail |

### Function Imports Quick Reference

| Function Import | Parameters | Return Type | Purpose |
|----------------|------------|-------------|---------|
| `CheckCODuplicate` | PatientNo, CaseNo, ServiceCode | ReturnMsg | Validate clinical order |
| `MOCalculate` | Multiple MO params | MedicalOrder | Calculate dosage |
| `SetAllergyFlagToPatient` | Patnr, State_total | ReturnMsg | Update allergy flag |

---

## 💡 Best Practices

### 1. Error Handling

```abap
" Always use error handler
DATA lo_errorhandler TYPE REF TO cl_ishmed_errorhandling.

" Collect messages
CALL METHOD cl_ish_utl_base=>collect_messages
  EXPORTING
    i_typ = 'E'
    i_kla = 'ZMED_PH'
    i_num = '001'
  CHANGING
    cr_errorhandler = lo_errorhandler.

" Return to frontend
IF lo_errorhandler IS BOUND.
  CALL METHOD lo_errorhandler->get_messages
    IMPORTING t_messages = DATA(lt_msg).
  
  mo_context->get_message_container( )->add_messages_from_bapi(
    it_bapi_messages = lt_msg
  ).
  
  RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
    EXPORTING
      textid = /iwbep/cx_mgw_busi_exception=>business_error
      message_container = mo_context->get_message_container( ).
ENDIF.
```

### 2. Data Validation

```abap
" Validate before processing
IF lv_patnr IS INITIAL.
  MESSAGE e002(zmed_ph) INTO lv_msg.
  " Raise exception
ENDIF.

" Alphanumeric conversion
CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
  EXPORTING input  = lv_patnr
  IMPORTING output = lv_patnr.
```

### 3. Locale Handling

```abap
" Set locale for consistent formatting
SET LOCALE LANGUAGE 'E'.

" Use locale-aware date formatting
CALL FUNCTION 'ZISHPM_CONVERT_DATE'
  EXPORTING
    i_date  = sy-datum
    i_langu = lv_langu
  IMPORTING
    e_date_text = lv_date_str.
```

### 4. Transaction Management

```abap
" In CHANGESET_END
METHOD /iwbep/if_mgw_appl_srv_runtime~changeset_end.
  super->/iwbep/if_mgw_appl_srv_runtime~changeset_end( ).
  
  IF cv_defer_mode = abap_false.
    IF sy-subrc = 0.
      COMMIT WORK AND WAIT.
    ELSE.
      ROLLBACK WORK.
    ENDIF.
  ENDIF.
ENDMETHOD.
```

---

## 📞 Support and Maintenance

### Change Request Process

1. **Requirement Analysis** - Document business requirement
2. **Impact Assessment** - Check affected entity sets and methods
3. **Design** - Plan MPC_EXT and DPC_EXT changes
4. **Development** - Implement in DEV system
5. **Unit Testing** - Test ABAP methods
6. **Integration Testing** - Test OData service
7. **Frontend Integration** - Update Fiori app
8. **Transport** - Move to QA/PROD

### Documentation Updates

Maintain documentation for:
- New entity sets
- Modified business logic
- New function imports
- Changed authorization checks
- Performance optimizations

### Version Control

**Recommended Structure**:
```
/ZORDERSET_ENTRY/
  ├── ABAP_Classes/
  │   ├── ZCL_ZORDERSET_ENTRY_DPC_EXT.abap
  │   ├── ZCL_ZORDERSET_ENTRY_MPC_EXT.abap
  │   └── ZCL_*.abap
  ├── OData_Service/
  │   └── ZORDERSET_ENTRY_SRV.xml
  ├── Documentation/
  │   ├── API_Reference.md
  │   ├── Integration_Guide.md
  │   └── Change_Log.md
  └── Tests/
      ├── Unit_Tests/
      └── Integration_Tests/
```

---

## 🎓 Training Resources

### For Backend Developers
1. SAP NetWeaver Gateway Development
2. ISH-MED Medication Module
3. ABAP OData Service Implementation
4. Error Handling in Gateway Services

### For Frontend Developers
1. SAPUI5 OData Model
2. Deep Entity Creation
3. Batch Request Handling
4. Error Message Display

---

**Document Version**: 1.0  
**Last Updated**: January 2026  
**Maintained By**: Development Team  
**Next Review**: July 2026

