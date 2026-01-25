# Complete Data Flow Documentation - ZORDER_SET_ENTRY System

## Document Overview

**Purpose**: Comprehensive documentation of all major data flows in the Order Set Entry system  
**Audience**: Developers, Technical Architects, Business Analysts  
**Related Documents**: ODATA_INTEGRATION_GUIDE.md, EXECUTIVE_SUMMARY_ARCHITECTURE.md  
**Last Updated**: January 2026

---

## Table of Contents

1. [Patient Search and Selection](#1-patient-search-and-selection)
2. [Order Set Search and Selection](#2-order-set-search-and-selection)
3. [Order Set Detail with Patient Calculations](#3-order-set-detail-with-patient-calculations)
4. [Medical Order Creation with Infusion](#4-medical-order-creation-with-infusion)
5. [Clinical Order Creation with Duplicate Check](#5-clinical-order-creation-with-duplicate-check)
6. [Physician Order Creation](#6-physician-order-creation)
7. [Standing Order Creation and Preview](#7-standing-order-creation-and-preview)
8. [Doctor Order Submission](#8-doctor-order-submission)
9. [Order Review and History](#9-order-review-and-history)
10. [Medication Reconciliation](#10-medication-reconciliation)
11. [Drug Search with Fuzzy Matching](#11-drug-search-with-fuzzy-matching)
12. [Order Cancellation](#12-order-cancellation)
13. [PDF Generation and Display](#13-pdf-generation-and-display)
14. [Allergy Documentation Update](#14-allergy-documentation-update)
15. [Order Set Favorites Management](#15-order-set-favorites-management)

---

## 1. Patient Search and Selection

### Business Context
First step in any ordering workflow - physician searches for and selects a patient to begin order entry.

### Flow Diagram

```
┌──────────────┐
│   Physician  │
│  enters VMA  │
└──────┬───────┘
       │
       ▼
┌─────────────────────────────────────────────┐
│ Frontend: PatientSearch.controller.js       │
│ Method: searchVMA()                         │
└──────┬──────────────────────────────────────┘
       │
       │ OData Request
       │ GET /CaseListSet?$filter=Patnr eq '...'
       │
       ▼
┌─────────────────────────────────────────────┐
│ OData Service: ZORDERSET_ENTRY_SRV          │
│ DPC_EXT: CASELISTSET_GET_ENTITYSET          │
└──────┬──────────────────────────────────────┘
       │
       │ Method Call
       │
       ▼
┌─────────────────────────────────────────────┐
│ Business Logic: ZCL_ISH_ORDER_API           │
│ Method: get_case_list()                     │
│ - Alpha conversion on patient number        │
│ - Query NFAL (case header)                  │
│ - Query NBEW (current movement)             │
│ - Get case status and dates                 │
└──────┬──────────────────────────────────────┘
       │
       │ Data
       │
       ▼
┌─────────────────────────────────────────────┐
│ Database Tables:                            │
│ - NPAT (Patient Master)                     │
│ - NFAL (Case Header)                        │
│ - NBEW (Movement)                           │
└──────┬──────────────────────────────────────┘
       │
       │ Result Set
       │
       ▼
┌─────────────────────────────────────────────┐
│ Frontend receives:                          │
│ {                                           │
│   results: [                                │
│     {                                       │
│       Patnr: "0000001234",                  │
│       Vname: "John",                        │
│       Nname: "Doe",                         │
│       Falnr: "0000056789",                  │
│       Einri: "SIPH",                        │
│       Orgfa: "0100",                        │
│       CurrentLocation: "Ward 5 Bed 12"      │
│     }                                       │
│   ]                                         │
│ }                                           │
└──────┬──────────────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────────────┐
│ User selects patient → Navigate to:        │
│ - Order Entry (new orders)                  │
│ - Order Review (review existing)            │
│ - Medication Reconciliation                 │
│ - Order History                             │
└─────────────────────────────────────────────┘
```

### Key Points
- **Performance**: <1 second typical response
- **Validation**: Alpha conversion for patient number
- **Data Enrichment**: Current location and case status included
- **Security**: Only shows cases assigned to current organizational unit

---

## 2. Order Set Search and Selection

### Business Context
Physician searches order set templates to quickly find standardized order protocols.

### Flow Diagram

```
┌──────────────┐
│   Physician  │
│ types search │
│   term       │
└──────┬───────┘
       │
       ▼
┌─────────────────────────────────────────────┐
│ Frontend: Master.controller.js              │
│ Method: callODataGetOrderSetMasterList()    │
│ Search term: "diabetes protocol"            │
└──────┬──────────────────────────────────────┘
       │
       │ OData Request
       │ GET /OrderSetHeaderSet
       │   ?search=diabetes protocol
       │   &$filter=TreatOU eq '0100' 
       │            and DeptOU eq '0110'
       │   &$top=20
       │
       ▼
┌─────────────────────────────────────────────┐
│ OData Service: DPC_EXT                      │
│ Method: ORDERSETHEADERSE_GET_ENTITYSET      │
│ - Extract search term                       │
│ - Extract OU filters                        │
└──────┬──────────────────────────────────────┘
       │
       │ Method Call
       │
       ▼
┌─────────────────────────────────────────────┐
│ Business Logic: ZCL_SH_ORDERSET             │
│ Method: search_orderset_for_ou()            │
│                                             │
│ Fuzzy Search Algorithm:                     │
│ 1. Tokenize search term                     │
│ 2. Query ZISH_ORDSETM                       │
│ 3. Calculate relevance score                │
│    - Exact match: +100 points               │
│    - Starts with: +50 points                │
│    - Contains: +25 points                   │
│    - Fuzzy match: +10 points                │
│ 4. Filter by OU authorization               │
│ 5. Sort by score descending                 │
└──────┬──────────────────────────────────────┘
       │
       │ Query
       │
       ▼
┌─────────────────────────────────────────────┐
│ Database Tables:                            │
│ - ZISH_ORDSETM (Order Set Master)           │
│ - ZISH_ORDSET_AUTH (Authorization)          │
│ - ZISH_ORDSET_FAV (Favorites)               │
└──────┬──────────────────────────────────────┘
       │
       │ Ranked Results
       │
       ▼
┌─────────────────────────────────────────────┐
│ Check User Favorites:                       │
│ ZCL_STDORD_API->check_ordset_favorite()     │
│ - Mark frequently used order sets           │
└──────┬──────────────────────────────────────┘
       │
       │
       ▼
┌─────────────────────────────────────────────┐
│ Frontend receives sorted list:              │
│ {                                           │
│   results: [                                │
│     {                                       │
│       OrdersetId: "OS00123",                │
│       OrdersetName: "Diabetes Management",  │
│       Score: 95,                            │
│       IsFavorite: true,                     │
│       TreatOU: "0100",                      │
│       Status: "Active"                      │
│     },                                      │
│     {                                       │
│       OrdersetName: "Diabetic Foot Care",   │
│       Score: 75,                            │
│       IsFavorite: false                     │
│     }                                       │
│   ]                                         │
│ }                                           │
└──────┬──────────────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────────────┐
│ Display results in Master list              │
│ - Favorites at top (with star icon)        │
│ - Recently used highlighted                 │
│ - Click to load order set details           │
└─────────────────────────────────────────────┘
```

### Key Points
- **Fuzzy Search**: Handles typos and partial matches
- **Relevance Scoring**: Most relevant results first
- **Authorization**: Only shows order sets user can access
- **Favorites**: Quick access to frequently used templates
- **Performance**: <0.5 seconds for search results

---

## 3. Order Set Detail with Patient Calculations

### Business Context
Load complete order set template and calculate patient-specific dosages, durations, and prices.

### Flow Diagram

```
┌──────────────┐
│   Physician  │
│   selects    │
│  order set   │
└──────┬───────┘
       │
       ▼
┌─────────────────────────────────────────────┐
│ Frontend: Master.controller.js              │
│ Method: getOrderSetDetail()                 │
│ Context: Patient selected, order set chosen │
└──────┬──────────────────────────────────────┘
       │
       │ OData Request (with $expand)
       │ GET /OrderSetHeaderSet(
       │   OrdersetId='OS00123',
       │   OrdersetVersion='01'
       │ )?$expand=MedicalOrderSet,
       │           ClinicalOrderSet,
       │           PhysicianOrderSet,
       │           InfusionItemSet
       │ &PATNR=0000001234
       │ &ORGFA=0100
       │ &ORGPF=0110
       │ &EINRI=SIPH
       │ &FALNR=0000056789
       │
       ▼
┌─────────────────────────────────────────────┐
│ OData Service: DPC_EXT                      │
│ Method: GET_EXPANDED_ENTITY                 │
│ Entity: OrderSetHeaderSet                   │
│ - Parse URL parameters (patient context)    │
│ - Extract $expand clauses                   │
└──────┬──────────────────────────────────────┘
       │
       │ Method Call
       │
       ▼
┌─────────────────────────────────────────────┐
│ Business Logic: ZCL_ORDERSET_API            │
│ Method: get_ordset_calculated()             │
│                                             │
│ Step 1: Get Patient Data                    │
│ - Query NPAT for demographics               │
│ - Get current weight, height                │
│ - Calculate BSA, BMI, IBW, AdjBW            │
│ - Get age, gender                           │
│                                             │
│ Step 2: Get Order Set Template               │
│ - Read ZISH_ORDSETM (header)                │
│ - Read ZISH_ORDSET_MO (medical orders)      │
│ - Read ZISH_ORDSET_CO (clinical orders)     │
│ - Read ZISH_ORDSET_PO (physician orders)    │
│                                             │
│ Step 3: Calculate Medical Orders             │
│ FOR EACH MO in template:                     │
│   - Get drug info from N1FORMULARY          │
│   - Apply calculation method:               │
│     * Weight-based: dose * weight           │
│     * BSA-based: dose * BSA                 │
│     * Age-based: pediatric formula          │
│   - Calculate total daily dose              │
│   - Calculate administration times          │
│   - Get pricing                             │
│   - Check allergies                         │
│   - Validate against formulary rules        │
│                                             │
│ Step 4: Calculate Infusion Components       │
│   - Calculate total volume                  │
│   - Calculate flow rate                     │
│   - Calculate duration                      │
│   - Component quantities                    │
│                                             │
│ Step 5: Process Clinical Orders              │
│   - Apply frequency rules                   │
│   - Calculate number of occurrences         │
│   - Get pricing                             │
│                                             │
│ Step 6: Process Physician Orders             │
│   - Apply default values                    │
│   - Get service descriptions                │
└──────┬──────────────────────────────────────┘
       │
       │ Database Queries
       │
       ▼
┌─────────────────────────────────────────────┐
│ Database Tables:                            │
│ - NPAT (Patient Master)                     │
│ - ZISH_ORDSETM (Order Set Header)           │
│ - ZISH_ORDSET_MO/CO/PO (Order Items)        │
│ - N1FORMULARY (Drug Master)                 │
│ - N1ODRUG (Drug Details)                    │
│ - TN1OTYPE (Order Types)                    │
│ - TN1ROUTE (Admin Routes)                   │
└──────┬──────────────────────────────────────┘
       │
       │ Calculated Data
       │
       ▼
┌─────────────────────────────────────────────┐
│ Check Patient Allergies:                    │
│ ZCL_ORDERSET_API->get_allergies()           │
│ - Query allergy database                    │
│ - Match against ordered drugs               │
│ - Flag potential allergies                  │
└──────┬──────────────────────────────────────┘
       │
       │
       ▼
┌─────────────────────────────────────────────┐
│ Frontend receives expanded entity:          │
│ {                                           │
│   OrdersetId: "OS00123",                    │
│   OrdersetName: "Diabetes Management",      │
│   TotalEstimatedCost: 5420.50,              │
│   MedicalOrderSet: {                        │
│     results: [                              │
│       {                                     │
│         Drugid: "0000001001",               │
│         Drugname: "Insulin Regular",        │
│         Dose: 10,  // Calculated!           │
│         DoseUnit: "UNIT",                   │
│         CalculationMethod: "WEIGHT",        │
│         PatientWeight: 70,                  │
│         BaselineAmount: 0.15,               │
│         FinalDose: 10.5,                    │
│         Route: "SC",                        │
│         Frequency: "TID",                   │
│         Duration: 7,                        │
│         DurationUnit: "DAY",                │
│         Price: 250.00,                      │
│         AllergyFlag: false                  │
│       },                                    │
│       // ... more MOs                       │
│     ]                                       │
│   },                                        │
│   ClinicalOrderSet: {                       │
│     results: [                              │
│       {                                     │
│         ServiceCode: "LAB001",              │
│         ServiceText: "Blood Glucose",       │
│         Frequency: "QID",                   │
│         Duration: 7,                        │
│         TotalOccurrences: 28,               │
│         Price: 50.00                        │
│       }                                     │
│     ]                                       │
│   },                                        │
│   PhysicianOrderSet: { ... },               │
│   InfusionItemSet: { ... }                  │
│ }                                           │
└──────┬──────────────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────────────┐
│ Frontend Processing:                        │
│ Master.controller.js ->                     │
│   convertOdataModelToJSONModel()            │
│                                             │
│ - Transform to tree structure               │
│ - Fill CO items into tree                   │
│ - Fill MO items into tree                   │
│ - Fill PO items into tree                   │
│ - Apply UI formatting                       │
│ - Set editable/read-only flags              │
│ - Calculate subtotals                       │
└──────┬──────────────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────────────┐
│ Display in Detail view:                     │
│ - 3 TreeTables (MO, CO, PO)                 │
│ - Calculated values highlighted             │
│ - Allergy warnings if applicable            │
│ - Total estimated cost                      │
│ - Edit capabilities for physician           │
└─────────────────────────────────────────────┘
```

### Key Points
- **Patient-Specific**: All dosages calculated for individual patient
- **Complex Calculations**: Weight, BSA, age-based dosing
- **Safety Checks**: Allergy matching during load
- **Performance**: 1-2 seconds for complete order set with calculations
- **Expanded Entity**: Single request returns everything via $expand

---

## 4. Medical Order Creation with Infusion

### Business Context
Physician creates complex infusion order with multiple components, system calculates rates and volumes.

### Flow Diagram

```
┌──────────────┐
│   Physician  │
│   selects    │
│ infusion drug│
└──────┬───────┘
       │
       ▼
┌─────────────────────────────────────────────┐
│ Frontend: SectionMOAddOrEdit.controller.js  │
│ Action: Drug selected from value help       │
└──────┬──────────────────────────────────────┘
       │
       │ Step 1: Get Drug Info
       │ GET /DrugInfoSet(Drugid='0000002001')
       │   ?$expand=InfusionItemSet,
       │            InfusionDoseUnitSet,
       │            DosageUnitSet
       │   &PATNR=0000001234
       │   &ORGFA=0100
       │
       ▼
┌─────────────────────────────────────────────┐
│ OData: DPC_EXT->druginfoset()               │
│ - Get base drug information                 │
│ - Get infusion recipe components            │
│ - Get available units                       │
└──────┬──────────────────────────────────────┘
       │
       │ Returns drug + infusion components
       │
       ▼
┌─────────────────────────────────────────────┐
│ Frontend displays:                          │
│ - Drug name: "Dopamine 200mg/100ml"        │
│ - Infusion components:                      │
│   * Dopamine 200mg                          │
│   * NS 100ml                                │
│ - Available concentration units             │
│ - Available flow rate units                 │
└──────┬──────────────────────────────────────┘
       │
       ▼
┌──────────────┐
│   Physician  │
│    enters:   │
│ - Dose: 5    │
│ - Unit: mcg  │
│ - Route: IV  │
│ - Duration:  │
│   24 hours   │
└──────┬───────┘
       │
       ▼
┌─────────────────────────────────────────────┐
│ Frontend: Trigger Calculation               │
│ POST /MedicalOrderSet (Deep Entity)         │
│ {                                           │
│   Drugid: "0000002001",                     │
│   Dose: 5,                                  │
│   DoseUnit: "MCG/KG/MIN",                   │
│   Route: "IV",                              │
│   Duration: 24,                             │
│   DurationUnit: "HR",                       │
│   PatientWeight: 70,                        │
│   InfusionItemSet: [                        │
│     { Drugid: "0000002001", ... },          │
│     { Drugid: "0000009001", ... }           │
│   ]                                         │
│ }                                           │
└──────┬──────────────────────────────────────┘
       │
       │
       ▼
┌─────────────────────────────────────────────┐
│ OData: DPC_EXT->CREATE_DEEP_ENTITY          │
│ Entity: MedicalOrderSet                     │
│ - Read deep entity structure                │
│ - Extract MO header                         │
│ - Extract infusion items                    │
└──────┬──────────────────────────────────────┘
       │
       │ Method Call
       │
       ▼
┌─────────────────────────────────────────────┐
│ Business Logic: ZCL_ORDERSET_API            │
│ Method: calculate_infusion()               │
│                                             │
│ Calculation Steps:                          │
│ ┌────────────────────────────────────────┐ │
│ │ 1. Convert dose to standard unit       │ │
│ │    5 mcg/kg/min * 70 kg = 350 mcg/min │ │
│ │                                        │ │
│ │ 2. Calculate total dose per day        │ │
│ │    350 mcg/min * 1440 min = 504,000   │ │
│ │    = 504 mg/day                        │ │
│ │                                        │ │
│ │ 3. Calculate concentration             │ │
│ │    200 mg / 100 ml = 2 mg/ml          │ │
│ │                                        │ │
│ │ 4. Calculate flow rate                 │ │
│ │    (350 mcg/min) / (2000 mcg/ml)      │ │
│ │    = 0.175 ml/min                      │ │
│ │    = 10.5 ml/hr                        │ │
│ │                                        │ │
│ │ 5. Calculate total volume              │ │
│ │    10.5 ml/hr * 24 hr = 252 ml        │ │
│ │                                        │ │
│ │ 6. Calculate number of bags            │ │
│ │    252 ml / 100 ml = 2.52             │ │
│ │    Round up to 3 bags                  │ │
│ │                                        │ │
│ │ 7. Adjust components per bag           │ │
│ │    Dopamine: 200 mg * 3 = 600 mg      │ │
│ │    NS: 100 ml * 3 = 300 ml            │ │
│ └────────────────────────────────────────┘ │
└──────┬──────────────────────────────────────┘
       │
       │ Call pricing
       │
       ▼
┌─────────────────────────────────────────────┐
│ Calculate Cost:                             │
│ ZCL_STDORD_API->calculate_mo_price()        │
│ - Dopamine 600mg: $150                      │
│ - NS 300ml: $10                             │
│ - IV Set: $5                                │
│ Total: $165                                 │
└──────┬──────────────────────────────────────┘
       │
       │
       ▼
┌─────────────────────────────────────────────┐
│ Check Drug Interactions (if implemented):   │
│ ZCL_DRUG_INTERACTION_API (future)           │
│ - Check against active medications          │
│ - Return warnings if any                    │
└──────┬──────────────────────────────────────┘
       │
       │ Return calculated values
       │
       ▼
┌─────────────────────────────────────────────┐
│ Frontend receives calculated MO:            │
│ {                                           │
│   Drugid: "0000002001",                     │
│   Drugname: "Dopamine",                     │
│   Dose: 5,                                  │
│   DoseUnit: "MCG/KG/MIN",                   │
│   FinalDose: 350,                           │
│   FinalDoseUnit: "MCG/MIN",                 │
│   Concentration: 2,                         │
│   ConcentrationUnit: "MG/ML",               │
│   FlowRate: 10.5,                           │
│   FlowRateUnit: "ML/HR",                    │
│   TotalVolume: 252,                         │
│   VolumeUnit: "ML",                         │
│   Duration: 24,                             │
│   DurationUnit: "HR",                       │
│   NumberOfBags: 3,                          │
│   Price: 165.00,                            │
│   InfusionItemSet: [                        │
│     {                                       │
│       Drugid: "0000002001",                 │
│       Drugname: "Dopamine 200mg",           │
│       Quantity: 600,                        │
│       Unit: "MG"                            │
│     },                                      │
│     {                                       │
│       Drugid: "0000009001",                 │
│       Drugname: "NS",                       │
│       Quantity: 300,                        │
│       Unit: "ML"                            │
│     }                                       │
│   ]                                         │
│ }                                           │
└──────┬──────────────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────────────┐
│ Display calculated values:                  │
│ - Flow rate: 10.5 ml/hr (highlighted)      │
│ - Total volume: 252 ml                      │
│ - Duration: 24 hours                        │
│ - Number of bags: 3                         │
│ - Cost: $165.00                             │
│ - Components breakdown in table             │
│                                             │
│ [Physician reviews and confirms]            │
└──────┬──────────────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────────────┐
│ Add to order basket                         │
│ - Store in JSONModel                        │
│ - Update total order cost                   │
│ - Enable submit button                      │
└─────────────────────────────────────────────┘
```

### Key Points
- **Complex Calculations**: Multi-step mathematical operations
- **Unit Conversions**: Automatic conversion between units
- **Real-time**: Calculations happen as user enters data
- **Component Tracking**: Breaks down infusion into individual items
- **Pricing**: Automatic cost calculation
- **Validation**: Ensures all values are within safe ranges

---

## 5. Clinical Order Creation with Duplicate Check

### Business Context
Create clinical service order (lab, imaging, procedure) with duplicate prevention.

### Flow Diagram

```
┌──────────────┐
│   Physician  │
│   selects    │
│clinical svc  │
└──────┬───────┘
       │
       ▼
┌─────────────────────────────────────────────┐
│ Frontend: SectionCOAddOrEdit.controller.js  │
│ Service: Blood Glucose Monitoring           │
│ Frequency: QID                              │
│ Duration: 7 days                            │
└──────┬──────────────────────────────────────┘
       │
       │ Step 1: Check for duplicates
       │ POST /CheckCODuplicate
       │ {                                           
│   PatientNo: "0000001234",
│   CaseNo: "0000056789",
│   ServiceCode: "LAB001",
│   ServiceText: "Blood Glucose Monitoring",
│   NoDay: 7
│ }
       │
       ▼
┌─────────────────────────────────────────────┐
│ OData: EXECUTE_ACTION                       │
│ Action: CheckCODuplicate                    │
│ - Extract parameters                        │
└──────┬──────────────────────────────────────┘
       │
       │ Method Call
       │
       ▼
┌─────────────────────────────────────────────┐
│ Business Logic: ZCL_STDORD_API              │
│ Method: check_co_duplicate()                │
│                                             │
│ Check Logic:                                │
│ 1. Query active clinical orders             │
│    - Same patient and case                  │
│    - Same service code                      │
│    - Status = Active or Pending             │
│    - Within overlapping date range          │
│                                             │
│ 2. Calculate overlap:                       │
│    New order: Today + 7 days                │
│    Existing: Started 2 days ago + 5 days    │
│    Overlap: 5 days                          │
│                                             │
│ 3. Check frequency compatibility:           │
│    New: QID (4 times/day)                   │
│    Existing: TID (3 times/day)              │
│    Conflict: Different frequencies          │
└──────┬──────────────────────────────────────┘
       │
       │ Query
       │
       ▼
┌─────────────────────────────────────────────┐
│ Database:                                   │
│ SELECT * FROM zish_docord_co                │
│   WHERE patnr = '0000001234'                │
│     AND falnr = '0000056789'                │
│     AND service_code = 'LAB001'             │
│     AND status IN ('ACTIVE', 'PENDING')     │
│     AND end_date >= sy-datum                │
└──────┬──────────────────────────────────────┘
       │
       │ Found 1 existing order
       │
       ▼
┌─────────────────────────────────────────────┐
│ Build Error Message:                        │
│ - Existing order ID: DO20250120001          │
│ - Ordered by: Dr. Smith                     │
│ - Start date: 2 days ago                    │
│ - Frequency: TID                            │
│ - Status: Active                            │
│                                             │
│ Error Code: ZMED_PH 015                     │
│ Message: "Duplicate clinical order exists"  │
└──────┬──────────────────────────────────────┘
       │
       │ Return warning/error
       │
       ▼
┌─────────────────────────────────────────────┐
│ Frontend receives response:                 │
│ {                                           │
│   Status: "WARNING",                        │
│   Message: "Duplicate clinical order...",   │
│   ExistingOrders: [                         │
│     {                                       │
│       OrderId: "DO20250120001",             │
│       OrderedBy: "Dr. Smith",               │
│       StartDate: "2025-01-18",              │
│       Frequency: "TID",                     │
│       Status: "Active"                      │
│     }                                       │
│   ]                                         │
│ }                                           │
└──────┬──────────────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────────────┐
│ Display MessageBox:                         │
│ ┌─────────────────────────────────────────┐│
│ │ ⚠️ Duplicate Order Warning              ││
│ │                                         ││
│ │ A similar clinical order already exists:││
│ │                                         ││
│ │ Order ID: DO20250120001                 ││
│ │ Service: Blood Glucose Monitoring       ││
│ │ Ordered by: Dr. Smith                   ││
│ │ Frequency: TID (3 times/day)            ││
│ │ Status: Active                          ││
│ │                                         ││
│ │ Do you want to proceed anyway?          ││
│ │                                         ││
│ │ [Cancel]  [Proceed]  [View Existing]    ││
│ └─────────────────────────────────────────┘│
└──────┬──────────────────────────────────────┘
       │
       ▼
┌──────────────┐
│   Physician  │
│   decides:   │
└──────┬───────┘
       │
       ├─── Cancel ────> Return to edit
       │
       ├─── View ──────> Open existing order
       │
       └─── Proceed ──> Add to basket with override flag
                         {
                           ...,
                           DuplicateOverride: true,
                           OverrideReason: "Different frequency needed"
                         }
```

### Key Points
- **Duplicate Prevention**: Checks before order creation
- **Smart Matching**: Date range and frequency analysis
- **User Choice**: Warning allows override with justification
- **Audit Trail**: Override flag and reason logged
- **Safety**: Prevents accidental duplicate orders

---

## 6. Physician Order Creation

### Business Context
Create consultation, referral, or other physician-directed order.

### Flow Diagram

```
┌──────────────┐
│   Physician  │
│   creates    │
│physician ord │
└──────┬───────┘
       │
       ▼
┌─────────────────────────────────────────────┐
│ Frontend: SectionPOAddOrEdit.controller.js  │
│ Opens dialog for PO entry                   │
└──────┬──────────────────────────────────────┘
       │
       │ Step 1: Search for PO template
       │ GET /POHelpNameSet?search=cardio
       │
       ▼
┌─────────────────────────────────────────────┐
│ OData: POHELPNAMESET_GET_ENTITYSET          │
│ - Fuzzy search on PO names                  │
└──────┬──────────────────────────────────────┘
       │
       │ Method Call
       │
       ▼
┌─────────────────────────────────────────────┐
│ Business Logic: ZCL_SH_ORDERSET             │
│ Method: search_po()                         │
│ - Search physician order templates          │
│ - Filter by specialty if applicable         │
│ - Return ranked results                     │
└──────┬──────────────────────────────────────┘
       │
       │ Query
       │
       ▼
┌─────────────────────────────────────────────┐
│ Database: ZISH_PO_TEMPLATE                  │
│ - Physician order templates                 │
└──────┬──────────────────────────────────────┘
       │
       │ Results
       │
       ▼
┌─────────────────────────────────────────────┐
│ Frontend displays search results:           │
│ - Cardiology Consultation                   │
│ - Cardiac Echo                              │
│ - Cardio Rehabilitation Referral            │
└──────┬──────────────────────────────────────┘
       │
       ▼
┌──────────────┐
│   Physician  │
│   selects &  │
│   fills:     │
│ - Service    │
│ - Reason     │
│ - Priority   │
│ - Notes      │
└──────┬───────┘
       │
       ▼
┌─────────────────────────────────────────────┐
│ Frontend creates PO object:                 │
│ {                                           │
│   POType: "CONSULT",                        │
│   ServiceCode: "CARD001",                   │
│   ServiceText: "Cardiology Consultation",   │
│   Reason: "Chest pain evaluation",          │
│   Priority: "URGENT",                       │
│   SpecialInstructions: "Evaluate for MI",   │
│   RequestedDate: "2025-01-21",              │
│   Duration: 1,                              │
│   DurationUnit: "DAY"                       │
│ }                                           │
└──────┬──────────────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────────────┐
│ Validate locally:                           │
│ - Required fields filled                    │
│ - Valid date                                │
│ - Priority level appropriate                │
└──────┬──────────────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────────────┐
│ Add to order basket                         │
│ - Store in JSONModel                        │
│ - Display in PO TreeTable                   │
│ - Enable submit button                      │
└─────────────────────────────────────────────┘
```

### Key Points
- **Template-Based**: Quick selection from predefined templates
- **Flexible**: Free-text fields for special instructions
- **Priority Levels**: STAT, URGENT, ROUTINE
- **Validation**: Ensures all required information provided
- **Simple Flow**: Less complex than MO/CO due to fewer calculations

---

## 7. Standing Order Creation and Preview

### Business Context
Create standing order (pre-authorized ongoing orders) or preview before submission.

### Flow Diagram

```
┌──────────────┐
│   Physician  │
│   completes  │
│  order entry │
└──────┬───────┘
       │
       ▼
┌─────────────────────────────────────────────┐
│ Frontend: Detail.controller.js              │
│ User clicks "Preview" or "Create"           │
│ Method: onValidateBeforePost()              │
└──────┬──────────────────────────────────────┘
       │
       │ Validate all orders locally
       │
       ▼
┌─────────────────────────────────────────────┐
│ Validation checks:                          │
│ - All required fields filled                │
│ - No validation errors in MessagePopover    │
│ - Patient context still valid               │
│ - At least one order in basket              │
└──────┬──────────────────────────────────────┘
       │
       │ If validation passes
       │
       ▼
┌─────────────────────────────────────────────┐
│ Build deep entity structure:                │
│ {                                           │
│   // Header                                 │
│   Patnr: "0000001234",                      │
│   Falnr: "0000056789",                      │
│   Einri: "SIPH",                            │
│   Orgfa: "0100",                            │
│   Orgpf: "0110",                            │
│   PhysicianId: "DOC001",                    │
│   OrdersetId: "OS00123",                    │
│   dmode: "PREVIEW", // or "CREATE"          │
│                                             │
│   // Medical Orders                         │
│   StdOrdMOSet: [                            │
│     {                                       │
│       Drugid: "0000001001",                 │
│       Dose: 10.5,                           │
│       // ... all MO fields                  │
│     },                                      │
│     // ... more MOs                         │
│   ],                                        │
│                                             │
│   // Clinical Orders                        │
│   StdOrdCOSet: [ ... ],                     │
│                                             │
│   // Physician Orders                       │
│   StdOrdPOSet: [ ... ]                      │
│ }                                           │
└──────┬──────────────────────────────────────┘
       │
       │ OData Request
       │ POST /StdOrdHeaderSet (Deep Entity)
       │
       ▼
┌─────────────────────────────────────────────┐
│ OData: CREATE_DEEP_ENTITY                   │
│ Entity: StdOrdHeaderSet                     │
│ - Read deep entity structure                │
│ - Extract header                            │
│ - Extract navigation sets (MO, CO, PO)      │
│ - Check dmode parameter                     │
└──────┬──────────────────────────────────────┘
       │
       ├─── If dmode = "PREVIEW" ───────────────┐
       │                                        │
       │                                        ▼
       │    ┌─────────────────────────────────────────────┐
       │    │ Business Logic:                             │
       │    │ ZCL_ISH_STDORD_FORM_UTILITIES               │
       │    │ Method: generate_preview_form()             │
       │    │                                             │
       │    │ PDF Generation:                             │
       │    │ 1. Create SmartForm instance                │
       │    │ 2. Fill header data                         │
       │    │ 3. Loop through MO items                    │
       │    │    - Format dosage info                     │
       │    │    - Format schedule                        │
       │    │ 4. Loop through CO items                    │
       │    │ 5. Loop through PO items                    │
       │    │ 6. Add physician signature block            │
       │    │ 7. Convert to PDF (XSTRING)                 │
       │    │ 8. Encode to Base64                         │
       │    └──────────┬──────────────────────────────────┘
       │               │
       │               │ Return PDF
       │               │
       │               ▼
       │    ┌─────────────────────────────────────────────┐
       │    │ Frontend receives:                          │
       │    │ {                                           │
       │    │   StdordId: "",  // Empty for preview       │
       │    │   pdf: "JVBERi0xLjQKJeLjz9MK...",          │
       │    │   Status: "PREVIEW"                         │
       │    │ }                                           │
       │    └──────────┬──────────────────────────────────┘
       │               │
       │               ▼
       │    ┌─────────────────────────────────────────────┐
       │    │ Display PDF:                                │
       │    │ - Decode Base64                             │
       │    │ - Create Blob                               │
       │    │ - Open in PDFViewer dialog                  │
       │    │ - User reviews                              │
       │    │ - [OK] → Proceed with CREATE                │
       │    │ - [Cancel] → Return to edit                 │
       │    └─────────────────────────────────────────────┘
       │
       └─── If dmode = "CREATE" ────────────────┐
                                                │
                                                ▼
       ┌─────────────────────────────────────────────┐
       │ Business Logic: ZCL_STDORD_API              │
       │ Method: create_order_from_stdord()          │
       │                                             │
       │ Creation Steps:                             │
       │ ┌────────────────────────────────────────┐  │
       │ │ 1. Generate new Standing Order ID      │  │
       │ │    Format: SO + Date + Counter         │  │
       │ │    Example: SO20250120001              │  │
       │ │                                        │  │
       │ │ 2. Insert Header                       │  │
       │ │    INSERT INTO zish_stdord             │  │
       │ │      VALUES (stdord_id, patnr, ...)    │  │
       │ │                                        │  │
       │ │ 3. Insert Medical Orders               │  │
       │ │    LOOP AT medical_orders              │  │
       │ │      INSERT INTO zish_stdord_mo        │  │
       │ │        VALUES (stdord_id, item_no, ...) │  │
       │ │    ENDLOOP                             │  │
       │ │                                        │  │
       │ │ 4. Insert Clinical Orders              │  │
       │ │    INSERT INTO zish_stdord_co          │  │
       │ │                                        │  │
       │ │ 5. Insert Physician Orders             │  │
       │ │    INSERT INTO zish_stdord_po          │  │
       │ │                                        │  │
       │ │ 6. Update Order Set Usage Statistics   │  │
       │ │    UPDATE zish_ordsetm                 │  │
       │ │      SET usage_count = usage_count + 1 │  │
       │ │                                        │  │
       │ │ 7. Create Audit Log Entry              │  │
       │ │    INSERT INTO zish_ordlog             │  │
       │ │                                        │  │
       │ │ 8. Commit Transaction                  │  │
       │ │    COMMIT WORK AND WAIT                │  │
       │ └────────────────────────────────────────┘  │
       └──────────┬──────────────────────────────────┘
                  │
                  │ Success
                  │
                  ▼
       ┌─────────────────────────────────────────────┐
       │ Frontend receives:                          │
       │ {                                           │
       │   StdordId: "SO20250120001",                │
       │   Status: "CREATED",                        │
       │   CreateDate: "2025-01-20",                 │
       │   CreateTime: "14:35:22",                   │
       │   TotalItems: 15,                           │
       │   TotalCost: 5420.50                        │
       │ }                                           │
       └──────────┬──────────────────────────────────┘
                  │
                  ▼
       ┌─────────────────────────────────────────────┐
       │ Display Success Message:                    │
       │ ┌─────────────────────────────────────────┐ │
       │ │ ✅ Standing Order Created                │ │
       │ │                                         │ │
       │ │ Order ID: SO20250120001                 │ │
       │ │ Total Items: 15                         │ │
       │ │ Total Cost: $5,420.50                   │ │
       │ │                                         │ │
       │ │ [Print]  [View Details]  [New Order]    │ │
       │ └─────────────────────────────────────────┘ │
       └──────────┬──────────────────────────────────┘
                  │
                  ▼
       ┌─────────────────────────────────────────────┐
       │ Clear order basket                          │
       │ Log usage analytics                         │
       │ Optional: Auto-print order form             │
       └─────────────────────────────────────────────┘
```

### Key Points
- **Preview Mode**: Generate PDF without saving to database
- **Deep Entity**: Single POST creates header + all items
- **Transaction Management**: All-or-nothing commit
- **Audit Trail**: Complete logging of creation
- **ID Generation**: Automatic unique ID assignment
- **Cost Tracking**: Aggregate cost calculation

---

## 8. Doctor Order Submission

### Business Context
Submit actual doctor orders that go into patient's medical record (vs standing orders).

### Flow Diagram

```
┌──────────────┐
│   Physician  │
│  switches to │
│"Doctor Order"│
│     mode     │
└──────┬───────┘
       │
       ▼
┌─────────────────────────────────────────────┐
│ Same order entry as Standing Order but:     │
│ - More strict validation                    │
│ - Immediate effect on patient record        │
│ - Cannot be easily cancelled                │
│ - Triggers pharmacy/nursing workflows       │
└──────┬──────────────────────────────────────┘
       │
       │ User clicks "Submit Doctor Order"
       │
       ▼
┌─────────────────────────────────────────────┐
│ Frontend: Detail.controller.js              │
│ Method: onValidateBeforePost()              │
│ Additional validations for Doctor Order:    │
│ - Verify physician authorization            │
│ - Check for STAT orders                     │
│ - Validate all allergies reviewed           │
│ - Confirm patient location                  │
└──────┬──────────────────────────────────────┘
       │
       │ Build deep entity
       │ POST /DoctorOrdHeaderSet
       │
       ▼
┌─────────────────────────────────────────────┐
│ OData: CREATE_DEEP_ENTITY                   │
│ Entity: DoctorOrdHeaderSet                  │
│ {                                           │
│   dmode: "CREATE",                          │
│   Patnr: "0000001234",                      │
│   Falnr: "0000056789",                      │
│   PhysicianId: "DOC001",                    │
│   AllergyChecked: true,                     │
│   DoctorOrdMOSet: [ ... ],                  │
│   DoctorOrdCOSet: [ ... ],                  │
│   DoctorOrdPOSet: [ ... ]                   │
│ }                                           │
└──────┬──────────────────────────────────────┘
       │
       │ Method Call
       │
       ▼
┌─────────────────────────────────────────────┐
│ Business Logic: ZCL_ISH_ORDER_API           │
│ Method: submit_doctor_order()               │
│                                             │
│ Submission Steps:                           │
│ ┌────────────────────────────────────────┐  │
│ │ 1. Validate Authorization                │  │
│ │    - Check physician credentials         │  │
│ │    - Verify order type permissions       │  │
│ │    - Check OU access                     │  │
│ │                                          │  │
│ │ 2. Generate Doctor Order ID              │  │
│ │    Format: DO + Date + Counter           │  │
│ │    Example: DO20250120001                │  │
│ │                                          │  │
│ │ 3. Process Medical Orders                │  │
│ │    FOR EACH MO:                          │  │
│ │      - Final allergy check               │  │
│ │      - Lock medication stock             │  │
│ │      - Calculate first admin time        │  │
│ │      - Set STAT flag if urgent           │  │
│ │      - INSERT INTO zish_docord_mo        │  │
│ │      - INSERT INTO n1meorder (ISH)       │  │
│ │                                          │  │
│ │ 4. Process Clinical Orders               │  │
│ │    - Schedule service requests           │  │
│ │    - Notify relevant departments         │  │
│ │    - INSERT INTO zish_docord_co          │  │
│ │                                          │  │
│ │ 5. Process Physician Orders              │  │
│ │    - Route consultation requests         │  │
│ │    - INSERT INTO zish_docord_po          │  │
│ │                                          │  │
│ │ 6. Create Nursing Task List              │  │
│ │    - Generate MAR (Medication Admin)     │  │
│ │    - Schedule monitoring tasks           │  │
│ │                                          │  │
│ │ 7. Trigger Pharmacy Verification         │  │
│ │    - Send to pharmacy queue              │  │
│ │    - Flag for pharmacist review          │  │
│ │                                          │  │
│ │ 8. Update Patient Record                 │  │
│ │    - Link orders to case                 │  │
│ │    - Update active medication list       │  │
│ │                                          │  │
│ │ 9. Generate Notifications                │  │
│ │    - Notify nursing station              │  │
│ │    - Alert for STAT orders               │  │
│ │    - Email/SMS if configured             │  │
│ │                                          │  │
│ │ 10. Commit Transaction                   │  │
│ │     COMMIT WORK AND WAIT                 │  │
│ └────────────────────────────────────────┘  │
│                                             │
│ Error Handling:                             │
│ IF any step fails:                          │
│   ROLLBACK WORK                             │
│   Collect error messages                    │
│   Return error to frontend                  │
└──────────┬──────────────────────────────────┘
           │
           │ Success
           │
           ▼
┌─────────────────────────────────────────────┐
│ Frontend receives:                          │
│ {                                           │
│   DocordId: "DO20250120001",                │
│   Status: "ACTIVE",                         │
│   CreateDate: "2025-01-20",                 │
│   CreateTime: "14:45:30",                   │
│   PharmacyStatus: "PENDING_VERIFICATION",   │
│   FirstAdminTime: "2025-01-20 15:00:00",    │
│   STATOrders: ["MO_001", "CO_005"],         │
│   Notifications: [                          │
│     "Nursing station notified",             │
│     "Pharmacy verification queued",         │
│     "STAT order alerts sent"                │
│   ]                                         │
│ }                                           │
└──────────┬──────────────────────────────────┘
           │
           ▼
┌─────────────────────────────────────────────┐
│ Display Success with Details:               │
│ ┌─────────────────────────────────────────┐ │
│ │ ✅ Doctor Order Submitted                │ │
│ │                                         │ │
│ │ Order ID: DO20250120001                 │ │
│ │ Status: Active                          │ │
│ │ Time: 14:45:30                          │ │
│ │                                         │ │
│ │ ⚡ STAT Orders: 2                       │ │
│ │ First administration: 15:00             │ │
│ │                                         │ │
│ │ 📋 Pharmacy: Pending verification       │ │
│ │ 🏥 Nursing: Notified                    │ │
│ │                                         │ │
│ │ [Print]  [View]  [New Order]            │ │
│ └─────────────────────────────────────────┘ │
└──────────┬──────────────────────────────────┘
           │
           ▼
┌─────────────────────────────────────────────┐
│ Cleanup and Navigation:                     │
│ - Clear order basket                        │
│ - Update patient summary                    │
│ - Option to print order form                │
│ - Return to patient search or order review  │
└─────────────────────────────────────────────┘
```

### Key Points
- **Critical Workflow**: Affects actual patient care
- **Multi-System Integration**: ISH-MED, pharmacy, nursing systems
- **Real-Time**: Immediate effect on patient record
- **Notifications**: Multiple stakeholders alerted
- **Transaction Safety**: All-or-nothing commit with rollback
- **Audit**: Complete tracking for medicolegal purposes

---

## 9. Order Review and History

### Business Context
Review existing orders, view order history, and perform medication reconciliation.

### Flow Diagram

```
┌──────────────┐
│   Physician  │
│   clicks     │
│"Review Order"│
└──────┬───────┘
       │
       ▼
┌─────────────────────────────────────────────┐
│ Frontend: Navigation to OrderReviewHome     │
│ Route: orderreview                          │
│ Context: Patient selected from search       │
└──────┬──────────────────────────────────────┘
       │
       │ Step 1: Get Patient Info
       │ GET /PatientInfoSet(...)
       │
       ▼
┌─────────────────────────────────────────────┐
│ Load patient demographics and allergies     │
│ (see Patient Search flow)                   │
└──────┬──────────────────────────────────────┘
       │
       │ Step 2: Get Order History
       │ GET /DoctorOrdListSet
       │   ?$filter=Patnr eq '...' 
       │            and Falnr eq '...'
       │   &$orderby=CreateDate desc
       │
       ▼
┌─────────────────────────────────────────────┐
│ OData: DOCTORORDLISTSET_GET_ENTITYSET       │
└──────┬──────────────────────────────────────┘
       │
       │ Method Call
       │
       ▼
┌─────────────────────────────────────────────┐
│ Business Logic: ZCL_ISH_ORDER_API           │
│ Method: retrieve_orderlist()                │
│                                             │
│ Query Logic:                                │
│ 1. Query doctor orders                      │
│    SELECT FROM zish_docord                  │
│      WHERE patnr = lv_patnr                 │
│        AND falnr = lv_falnr                 │
│                                             │
│ 2. Join with physician info                 │
│    Get ordering physician name              │
│                                             │
│ 3. Calculate order statistics               │
│    - Total items per order                  │
│    - Number of active orders                │
│    - STAT flag count                        │
│                                             │
│ 4. Get status from workflow                 │
│    - Active, Completed, Cancelled           │
│    - Pharmacy verification status           │
│    - Nursing administration status          │
│                                             │
│ 5. Sort by date descending                  │
└──────┬──────────────────────────────────────┘
       │
       │ Query
       │
       ▼
┌─────────────────────────────────────────────┐
│ Database:                                   │
│ - ZISH_DOCORD (header)                      │
│ - ZISH_DOCORD_MO/CO/PO (items)              │
│ - User/physician tables                     │
└──────┬──────────────────────────────────────┘
       │
       │ Results
       │
       ▼
┌─────────────────────────────────────────────┐
│ Frontend receives order list:               │
│ {                                           │
│   results: [                                │
│     {                                       │
│       DocordId: "DO20250120001",            │
│       OrderDate: "2025-01-20",              │
│       OrderTime: "14:45:30",                │
│       PhysicianName: "Dr. Smith",           │
│       Status: "ACTIVE",                     │
│       TotalItems: 12,                       │
│       MOCount: 8,                           │
│       COCount: 3,                           │
│       POCount: 1,                           │
│       STATCount: 2,                         │
│       PharmacyStatus: "VERIFIED"            │
│     },                                      │
│     {                                       │
│       DocordId: "DO20250119005",            │
│       OrderDate: "2025-01-19",              │
│       Status: "COMPLETED",                  │
│       TotalItems: 5                         │
│     }                                       │
│   ]                                         │
│ }                                           │
└──────┬──────────────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────────────┐
│ Display in OrderReviewHome view:            │
│ ┌─────────────────────────────────────────┐ │
│ │ 📋 Order History                        │ │
│ │                                         │ │
│ │ [Today] [This Week] [All]               │ │
│ │                                         │ │
│ │ ┌─────────────────────────────────────┐ │ │
│ │ │ DO20250120001  14:45  Dr. Smith     │ │ │
│ │ │ Status: Active ● Pharmacy: ✓        │ │ │
│ │ │ 8 MO | 3 CO | 1 PO | ⚡ 2 STAT       │ │ │
│ │ │ [View Details] [Modify] [Cancel]    │ │ │
│ │ └─────────────────────────────────────┘ │ │
│ │                                         │ │
│ │ ┌─────────────────────────────────────┐ │ │
│ │ │ DO20250119005  09:30  Dr. Johnson   │ │ │
│ │ │ Status: Completed                   │ │ │
│ │ │ 5 MO | 0 CO | 0 PO                  │ │ │
│ │ │ [View Details] [Print]              │ │ │
│ │ └─────────────────────────────────────┘ │ │
│ └─────────────────────────────────────────┘ │
└──────┬──────────────────────────────────────┘
       │
       ▼
┌──────────────┐
│   Physician  │
│   clicks     │
│"View Details"│
└──────┬───────┘
       │
       │ Step 3: Get Order Details with Items
       │ GET /DoctorOrdHeaderSet(DocordId='...')
       │   ?$expand=DoctorOrdMOSet,
       │            DoctorOrdCOSet,
       │            DoctorOrdPOSet
       │
       ▼
┌─────────────────────────────────────────────┐
│ OData: GET_EXPANDED_ENTITY                  │
│ Entity: DoctorOrdHeaderSet                  │
└──────┬──────────────────────────────────────┘
       │
       │ Method Call
       │
       ▼
┌─────────────────────────────────────────────┐
│ Business Logic: ZCL_ISH_ORDER_API           │
│ Method: get_doctor_order_detail()           │
│                                             │
│ Retrieval Logic:                            │
│ 1. Get order header                         │
│ 2. Get all MO items with status             │
│    - Administration times                   │
│    - Doses given                            │
│    - Remaining doses                        │
│ 3. Get all CO items with status             │
│    - Service completion status              │
│ 4. Get all PO items                         │
│ 5. Get change log                           │
│    - Who modified                           │
│    - What changed                           │
│    - When changed                           │
│ 6. Get administration log (from nursing)    │
└──────┬──────────────────────────────────────┘
       │
       │
       ▼
┌─────────────────────────────────────────────┐
│ Frontend receives complete order:           │
│ {                                           │
│   DocordId: "DO20250120001",                │
│   Status: "ACTIVE",                         │
│   PhysicianName: "Dr. Smith",               │
│   CreateDate: "2025-01-20 14:45:30",        │
│   DoctorOrdMOSet: {                         │
│     results: [                              │
│       {                                     │
│         ItemNo: 1,                          │
│         Drugname: "Insulin Regular",        │
│         Dose: "10 UNIT",                    │
│         Route: "SC",                        │
│         Frequency: "TID",                   │
│         Status: "ACTIVE",                   │
│         PharmacyVerified: true,             │
│         NextAdminTime: "18:00",             │
│         DosesGiven: 2,                      │
│         DosesRemaining: 19,                 │
│         AdminHistory: [                     │
│           {                                 │
│             Time: "06:00",                  │
│             Nurse: "RN Johnson",            │
│             DoseGiven: "10 UNIT",           │
│             Status: "Given"                 │
│           },                                │
│           {                                 │
│             Time: "12:00",                  │
│             Nurse: "RN Lee",                │
│             DoseGiven: "10 UNIT",           │
│             Status: "Given"                 │
│           }                                 │
│         ]                                   │
│       }                                     │
│     ]                                       │
│   },                                        │
│   ChangeLog: [                              │
│     {                                       │
│       ChangeDate: "2025-01-20 16:30",       │
│       ChangedBy: "Dr. Smith",               │
│       ChangeType: "DOSE_CHANGE",            │
│       OldValue: "8 UNIT",                   │
│       NewValue: "10 UNIT",                  │
│       Reason: "Patient weight increased"    │
│     }                                       │
│   ]                                         │
│ }                                           │
└──────┬──────────────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────────────┐
│ Display detailed view:                      │
│ - Order header information                  │
│ - Three tabs: MO / CO / PO                  │
│ - Each item with current status             │
│ - Administration history                    │
│ - Change log with audit trail               │
│ - Actions: Modify, Discontinue, Print       │
└─────────────────────────────────────────────┘
```

### Key Points
- **Complete History**: All orders for patient/case
- **Status Tracking**: Real-time status from multiple systems
- **Administration Log**: Nursing documentation integrated
- **Change Audit**: Complete modification trail
- **Expanded Entity**: Single request gets all details

---

## 10. Medication Reconciliation

### Business Context
Compare current medications with admission/transfer medications, identify discrepancies.

### Flow Diagram

```
┌──────────────┐
│   Physician  │
│   clicks     │
│ "Med Recon"  │
└──────┬───────┘
       │
       ▼
┌─────────────────────────────────────────────┐
│ Frontend: OrderReviewHome controller        │
│ Method: onOpenMedReconcile()                │
│ Context: Patient transfer or admission      │
└──────┬──────────────────────────────────────┘
       │
       │ Step 1: Get PMD (Previous Medication Data)
       │ GET /RevOrderHeaderSet(...)
       │   ?$expand=RevOrderMOSet
       │   &MODE=PMD
       │
       ▼
┌─────────────────────────────────────────────┐
│ OData: GET_EXPANDED_ENTITY                  │
│ Entity: RevOrderHeaderSet (Revision mode)   │
└──────┬──────────────────────────────────────┘
       │
       │ Method Call
       │
       ▼
┌─────────────────────────────────────────────┐
│ Business Logic: ZCL_ISH_ORDER_API           │
│ Method: import_mo_from_pmd()                │
│                                             │
│ Import Logic:                               │
│ 1. Query external PMD system                │
│    - Get medications from previous facility │
│    - Get home medications                   │
│    - Get over-the-counter meds              │
│                                             │
│ 2. Map external drugs to formulary          │
│    - Match by generic name                  │
│    - Find equivalent drugs                  │
│    - Flag unmapped drugs                    │
│                                             │
│ 3. Get current active orders                │
│    - Query ZISH_DOCORD_MO                   │
│    - Filter by status = ACTIVE              │
│    - Include recent admissions              │
│                                             │
│ 4. Compare and categorize:                  │
│    - Continued (same drug, same dose)       │
│    - Modified (same drug, different dose)   │
│    - Discontinued (in PMD, not current)     │
│    - New (current, not in PMD)              │
│    - Unmapped (PMD drug not in formulary)   │
│                                             │
│ 5. Calculate discrepancy score              │
└──────┬──────────────────────────────────────┘
       │
       │ Database + External System Query
       │
       ▼
┌─────────────────────────────────────────────┐
│ Data Sources:                               │
│ - External PMD Database                     │
│ - N1FORMULARY (for mapping)                 │
│ - ZISH_DOCORD_MO (current orders)           │
│ - Drug mapping table                        │
└──────┬──────────────────────────────────────┘
       │
       │ Comparison Results
       │
       ▼
┌─────────────────────────────────────────────┐
│ Frontend receives reconciliation data:      │
│ {                                           │
│   PatientInfo: { ... },                     │
│   PMDDate: "2025-01-19",                    │
│   PMDSource: "Transfer from ICU",           │
│   TotalDiscrepancies: 8,                    │
│                                             │
│   ContinuedMeds: [                          │
│     {                                       │
│       Drugname: "Metformin 500mg",          │
│       PMDDose: "500mg BID",                 │
│       CurrentDose: "500mg BID",             │
│       Status: "MATCHED",                    │
│       Action: "CONTINUE"                    │
│     }                                       │
│   ],                                        │
│                                             │
│   ModifiedMeds: [                           │
│     {                                       │
│       Drugname: "Insulin Regular",          │
│       PMDDose: "8 UNIT TID",                │
│       CurrentDose: "10 UNIT TID",           │
│       Status: "DOSE_CHANGED",               │
│       Reason: "Weight increased",           │
│       Action: "ACCEPT"                      │
│     }                                       │
│   ],                                        │
│                                             │
│   DiscontinuedMeds: [                       │
│     {                                       │
│       Drugname: "Aspirin 81mg",             │
│       PMDDose: "81mg Daily",                │
│       CurrentDose: null,                    │
│       Status: "DISCONTINUED",               │
│       LastGiven: "2025-01-19 22:00",        │
│       Action: "REVIEW"  // Needs decision   │
│     }                                       │
│   ],                                        │
│                                             │
│   NewMeds: [                                │
│     {                                       │
│       Drugname: "Ceftriaxone 1g",           │
│       PMDDose: null,                        │
│       CurrentDose: "1g IV Q24H",            │
│       Status: "NEW_ORDER",                  │
│       Indication: "Post-op prophylaxis",    │
│       Action: "ACCEPT"                      │
│     }                                       │
│   ],                                        │
│                                             │
│   UnmappedMeds: [                           │
│     {                                       │
│       ExternalDrugName: "BrandX Pain Relief",│
│       PMDDose: "2 tabs PRN",                │
│       Status: "UNMAPPED",                   │
│       PossibleMatches: [                    │
│         "Acetaminophen 500mg",              │
│         "Ibuprofen 400mg"                   │
│       ],                                    │
│       Action: "MAP_MANUALLY"                │
│     }                                       │
│   ]                                         │
│ }                                           │
└──────┬──────────────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────────────┐
│ Display Reconciliation UI:                  │
│ ┌─────────────────────────────────────────┐ │
│ │ 💊 Medication Reconciliation            │ │
│ │                                         │ │
│ │ PMD Source: Transfer from ICU           │ │
│ │ Date: 2025-01-19                        │ │
│ │ Discrepancies: 8                        │ │
│ │                                         │ │
│ │ [Continued: 12] [Modified: 2]           │ │
│ │ [Discontinued: 3] [New: 2] [Unmapped: 1]│ │
│ │                                         │ │
│ │ ═══ Discontinued Medications ═══        │ │
│ │ ┌───────────────────────────────────┐   │ │
│ │ │ ⚠️ Aspirin 81mg Daily              │   │ │
│ │ │ Last given: 2025-01-19 22:00       │   │ │
│ │ │ Action required:                   │   │ │
│ │ │ ○ Intentionally discontinued       │   │ │
│ │ │ ○ Resume medication                │   │ │
│ │ │ ○ Substitute with: [Select...]     │   │ │
│ │ │ Reason: [_________________]        │   │ │
│ │ │ [Accept] [Reject]                  │   │ │
│ │ └───────────────────────────────────┘   │ │
│ │                                         │ │
│ │ ═══ Unmapped Medications ═══            │ │
│ │ ┌───────────────────────────────────┐   │ │
│ │ │ ❓ BrandX Pain Relief - 2 tabs PRN │   │ │
│ │ │ Possible matches:                  │   │ │
│ │ │ ○ Acetaminophen 500mg              │   │ │
│ │ │ ○ Ibuprofen 400mg                  │   │ │
│ │ │ ○ Not equivalent - Free text entry │   │ │
│ │ │ [Map] [Skip]                       │   │ │
│ │ └───────────────────────────────────┘   │ │
│ └─────────────────────────────────────────┘ │
└──────┬──────────────────────────────────────┘
       │
       ▼
┌──────────────┐
│   Physician  │
│   reviews &  │
│   resolves   │
│  all issues  │
└──────┬───────┘
       │
       ▼
┌─────────────────────────────────────────────┐
│ For each discrepancy:                       │
│ - Physician makes decision                  │
│ - System records action and reason          │
│ - Creates new orders if needed              │
│ - Documents discontinuation if applicable   │
└──────┬──────────────────────────────────────┘
       │
       │ Submit reconciliation
       │ POST /RevOrderHeaderSet
       │ {
       │   dmode: "COMPLETE",
       │   ReconciliationActions: [...]
       │ }
       │
       ▼
┌─────────────────────────────────────────────┐
│ Business Logic: Process reconciliation      │
│ - Create new orders for resumed meds        │
│ - Update status of discontinued meds        │
│ - Log all decisions                         │
│ - Mark reconciliation as complete           │
│ - Generate reconciliation report            │
└──────┬──────────────────────────────────────┘
       │
       │ Success
       │
       ▼
┌─────────────────────────────────────────────┐
│ Display completion message:                 │
│ ✅ Medication Reconciliation Complete       │
│ - 12 medications continued                  │
│ - 2 dose adjustments documented             │
│ - 3 discontinuations recorded               │
│ - 2 new medications started                 │
│ - 1 unmapped medication resolved            │
│                                             │
│ [Print Report] [Continue to Order Entry]    │
└─────────────────────────────────────────────┘
```

### Key Points
- **External Integration**: Imports from PMD/transfer systems
- **Intelligent Mapping**: Auto-matches drugs to formulary
- **Discrepancy Detection**: Identifies all differences
- **Physician Review**: Requires explicit decisions on discrepancies
- **Documentation**: Complete audit trail of reconciliation
- **Safety**: Prevents medication errors during transitions

---

I'll continue with the remaining data flows. Let me create the rest of the document.

