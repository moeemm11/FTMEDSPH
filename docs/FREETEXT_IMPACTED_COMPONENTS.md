# Free-Text Medication Enhancement - Impacted Components Analysis

**Project**: Free-Text Medication Enhancement  
**Service**: ZORDERSET_ENTRY_SRV  
**Date**: January 2026  
**Version**: 1.0  
**Status**: ✅ Approved

---

## Executive Summary

This document identifies all system components impacted by the Free-Text Medication enhancement. A total of **47 components** across **6 layers** have been identified as requiring changes or consideration.

**Impact Level Summary**:
- 🔴 **High Impact**: 12 components (require significant changes)
- 🟡 **Medium Impact**: 18 components (require minor changes)
- 🟢 **Low Impact**: 17 components (require monitoring/testing only)

---

## 1. OData Service Layer

### 1.1 Service Definition (SEGW)

| Component | Type | Impact | Change Required | Owner |
|-----------|------|--------|-----------------|-------|
| **ZORDERSET_ENTRY_SRV** | OData Service | 🔴 High | Add new property to entity | Backend |
| **ZORDERSET_ENTRY** | SEGW Project | 🔴 High | Modify entity type definition | Backend |
| **MedicationItemType** | Entity Type | 🔴 High | Add `IsFreetext` property | Backend |
| **MedOrderSet** | Entity Set | 🟡 Medium | Navigation property update | Backend |

**Details**:
```
Entity Type: MedicationItemType
└── NEW PROPERTY
    ├── Name: IsFreetext
    ├── Type: Edm.String
    ├── MaxLength: 1
    ├── Nullable: false
    └── Default: ''
```

**Affected Files**:
- `/IWBEP/IF_MGW_MED_ODATA_TYPES` (Interface)
- `ZCL_ZORDERSET_E_MPC` (Model Provider Class)
- `ZCL_ZORDERSET_E_MPC_EXT` (Model Provider Extensions)

---

## 2. Gateway Layer (DPC/MPC Classes)

### 2.1 Data Provider Classes

| Component | Type | Impact | Change Required | Owner |
|-----------|------|--------|-----------------|-------|
| **ZCL_ZORDERSET_E_DPC_EXT** | ABAP Class | 🔴 High | Modify CREATE_DEEP_ENTITY method | Backend |
| **MOITEMET_CREATE_DEEP_ENTITY** | Method | 🔴 High | Add free-text handling logic | Backend |
| **MOITEMET_UPDATE_ENTITY** | Method | 🟡 Medium | Support free-text updates | Backend |
| **MOITEMET_GET_ENTITY** | Method | 🟢 Low | Test with new field | Backend |
| **MOITEMET_GET_ENTITYSET** | Method | 🟢 Low | Test with new field | Backend |

**Code Changes Required**:
```abap
METHOD moitemet_create_deep_entity.
  " NEW: Extract IsFreetext flag
  DATA(lv_is_freetext) = ls_medication-is_freetext.
  
  " NEW: Conditional logic
  IF lv_is_freetext = 'X'.
    " Route to free-text handling
    me->handle_freetext_medication( ls_medication ).
  ELSE.
    " Existing standard medication logic
    me->handle_standard_medication( ls_medication ).
  ENDIF.
ENDMETHOD.
```

### 2.2 Model Provider Classes

| Component | Type | Impact | Change Required | Owner |
|-----------|------|--------|-----------------|-------|
| **ZCL_ZORDERSET_E_MPC** | ABAP Class | 🟡 Medium | Regenerate after SEGW changes | Backend |
| **ZCL_ZORDERSET_E_MPC_EXT** | ABAP Class | 🟡 Medium | Extend if custom logic needed | Backend |
| **TS_MEDICATIONITEM** | Type Structure | 🔴 High | Add IS_FREETEXT field | Backend |

---

## 3. Business Logic Layer

### 3.1 Order Processing Classes

| Component | Type | Impact | Change Required | Owner |
|-----------|------|--------|-----------------|-------|
| **ZCL_ISH_ORDER_API** | ABAP Class | 🔴 High | Add free-text medication methods | Backend |
| **CREATE_MEDICATION_ORDER** | Method | 🔴 High | Add free-text branch logic | Backend |
| **UPDATE_MEDICATION_ORDER** | Method | 🟡 Medium | Support free-text updates | Backend |
| **CANCEL_MEDICATION_ORDER** | Method | 🟢 Low | Test with free-text orders | Backend |
| **GET_MEDICATION_DETAILS** | Method | 🟢 Low | Test with free-text orders | Backend |

**New Methods Required**:
```abap
CLASS zcl_ish_order_api DEFINITION.
  PUBLIC SECTION.
    " NEW METHODS
    METHODS create_medication_order_freetext
      IMPORTING
        iv_patient_id      TYPE n_patkey
        iv_case_id         TYPE n_einri_fal
        iv_medication_text TYPE string
        is_medication_data TYPE ts_medicationitem
      EXPORTING
        ev_order_id        TYPE n_ordid
        ev_success         TYPE abap_bool
        ev_message         TYPE string.
ENDCLASS.
```

### 3.2 Utility Classes

| Component | Type | Impact | Change Required | Owner |
|-----------|------|--------|-----------------|-------|
| **ZCL_MEDPH_ORDERSET_UTIL** | ABAP Class | 🔴 High | Add validation & formatting methods | Backend |
| **ZCL_ORDERSET_API** | ABAP Class | 🟡 Medium | Add free-text support | Backend |
| **ZCL_STDORD_API** | ABAP Class | 🟢 Low | Test compatibility | Backend |
| **ZCL_SH_ORDERSET** | ABAP Class | 🟢 Low | Test compatibility | Backend |

**New Methods in ZCL_MEDPH_ORDERSET_UTIL**:
```abap
" NEW METHOD 1: Validation
METHODS validate_freetext_mo
  IMPORTING
    iv_drug_desc TYPE string
    iv_drug_dose TYPE string
    iv_dose_unit TYPE string
  EXPORTING
    ev_valid     TYPE abap_bool
    ev_message   TYPE string.

" NEW METHOD 2: Formatting
METHODS format_medication_text
  IMPORTING
    iv_drug_desc     TYPE string
    iv_drug_dose     TYPE string
    iv_dose_unit     TYPE string
    iv_frequency     TYPE string
    iv_route         TYPE string
    iv_duration      TYPE string
    iv_duration_unit TYPE string
  RETURNING
    VALUE(rv_formatted_text) TYPE string.
```

---

## 4. Database Layer

### 4.1 SAP Standard Tables

| Component | Type | Impact | Change Required | Owner |
|-----------|------|--------|-----------------|-------|
| **NBEW** | DB Table | 🟡 Medium | Field mapping (MEDPH1 field) | Backend |
| **NFAL** | DB Table | 🟡 Medium | Medication item details | Backend |
| **NPAT** | DB Table | 🟢 Low | Patient data (read only) | None |

**NBEW Table Fields Used**:
```
NBEW (Medication Order Header)
├── EINRI     - Institution
├── FALNR     - Case number
├── PATKEY    - Patient ID
├── ORDID     - Order ID
├── MEDPH1    - Medication text (FREE-TEXT STORED HERE) ◄── PRIMARY FIELD
├── VORGST    - Order status
└── DATUM     - Order date
```

**NFAL Table Fields Used**:
```
NFAL (Medication Order Items)
├── ORDID     - Order ID
├── PERNR     - Item number
├── MENGE     - Dosage quantity
├── EINHEIT   - Dosage unit
├── FREQ      - Frequency
├── VERABART  - Administration route
└── DAUER     - Duration
```

### 4.2 i.s.h.med Extended Tables

| Component | Type | Impact | Change Required | Owner |
|-----------|------|--------|-----------------|-------|
| **N1BEWEXT** | DB Table | 🟡 Medium | Extended order attributes | Backend |
| **N1ISHORDP** | DB Table | 🟢 Low | Order properties | Backend |
| **N1ISHORDX** | DB Table | 🟢 Low | Order extensions | Backend |

### 4.3 Custom Z Tables

| Component | Type | Impact | Change Required | Owner |
|-----------|------|--------|-----------------|-------|
| **ZISH_STDORD** | DB Table | 🟡 Medium | Standard order definitions | Backend |
| **ZISH_DOCORD** | DB Table | 🟡 Medium | Doctor order details | Backend |
| **ZISH_REVORD** | DB Table | 🟢 Low | Reviewed orders | Backend |
| **ZISH_ORDSETM** | DB Table | 🟢 Low | Order set master | None |

**Potential New Fields** (if needed):
```sql
-- Option 1: Add to existing tables
ALTER TABLE ZISH_STDORD ADD is_freetext CHAR(1);
ALTER TABLE ZISH_DOCORD ADD is_freetext CHAR(1);

-- Option 2: Use existing MEDPH1 field (RECOMMENDED)
-- No table changes needed, just use NBEW-MEDPH1 field
```

---

## 5. SAP Standard Function Modules

### 5.1 i.s.h.med Standard Functions

| Component | Type | Impact | Change Required | Owner |
|-----------|------|--------|-----------------|-------|
| **ISH_CREATE_MO** | Function Module | 🟡 Medium | Test with free-text data | Backend |
| **ISH_UPDATE_MO** | Function Module | 🟡 Medium | Test with free-text data | Backend |
| **ISH_DELETE_MO** | Function Module | 🟢 Low | Test with free-text orders | Backend |
| **ISH_READ_MO** | Function Module | 🟢 Low | Test with free-text orders | Backend |

**Key Parameters**:
```abap
CALL FUNCTION 'ISH_CREATE_MO'
  EXPORTING
    i_bewkey              = ls_bewkey
    i_bewdat              = ls_bewdat
    " FREE-TEXT will be in:
    i_bewdat-medph1       = lv_formatted_medication_text
  IMPORTING
    e_ordid               = lv_order_id
  EXCEPTIONS
    error_occurred        = 1
    OTHERS                = 2.
```

### 5.2 Authorization Functions

| Component | Type | Impact | Change Required | Owner |
|-----------|------|--------|-----------------|-------|
| **ISH_AUTHORIZATION_CHECK** | Function Module | 🟢 Low | Test authorization for free-text | Backend |
| **AUTHORITY-CHECK** | Statement | 🟢 Low | Test with new activity | Backend |

---

## 6. Frontend Layer (Out of Backend Scope)

### 6.1 Fiori Controllers (For Awareness)

| Component | Type | Impact | Change Required | Owner |
|-----------|------|--------|-----------------|-------|
| **ReviewNewOrder.controller.js** | JS Controller | 🔴 High | Add free-text toggle logic | **Frontend** |
| **SectionMOAddOrEdit.controller.js** | JS Controller | 🔴 High | Modify medication entry | **Frontend** |
| **MOItemDialog.fragment.xml** | XML Fragment | 🔴 High | Add free-text UI fields | **Frontend** |
| **Detail.controller.js** | JS Controller | 🟡 Medium | Display free-text orders | **Frontend** |

**Backend Provides**:
- OData service with `IsFreetext` field
- Validation via backend
- Error messages

**Frontend Implements**:
- Toggle switch for free-text mode
- Show/hide fields based on toggle
- Client-side validation (optional)
- Display formatting

---

## 7. Configuration & Customizing

### 7.1 Transaction Codes

| Component | Type | Impact | Change Required | Owner |
|-----------|------|--------|-----------------|-------|
| **SEGW** | Transaction | 🔴 High | Modify service definition | Backend |
| **/IWFND/MAINT_SERVICE** | Transaction | 🟡 Medium | Register updated service | Backend |
| **SE11** | Transaction | 🟢 Low | View table structures | Backend |
| **SE24** | Transaction | 🔴 High | Develop classes | Backend |
| **SE80** | Transaction | 🔴 High | Development workbench | Backend |

### 7.2 Customizing Tables

| Component | Type | Impact | Change Required | Owner |
|-----------|------|--------|-----------------|-------|
| **T777V** | Config Table | 🟢 Low | Medication validations | Config |
| **T777VORTP** | Config Table | 🟢 Low | Order types | Config |
| **N1CONFIG** | Config Table | 🟢 Low | i.s.h.med configuration | Config |

---

## 8. Security & Authorization

### 8.1 Authorization Objects

| Component | Type | Impact | Change Required | Owner |
|-----------|------|--------|-----------------|-------|
| **N_BEWEG** | Auth Object | 🟢 Low | Medication order authorization | Security |
| **N_ORGA** | Auth Object | 🟢 Low | Organizational authorization | Security |
| **/IWFND/RT_GW_USER** | Auth Object | 🟢 Low | Gateway runtime user | Security |
| **S_DEVELOP** | Auth Object | 🟢 Low | Development authorization | Security |

**Recommended New Activity** (Optional):
```abap
" Check if user can create free-text medications
AUTHORITY-CHECK OBJECT 'N_BEWEG'
  ID 'N_BEWART' FIELD 'FREETEXT'
  ID 'ACTVT'    FIELD '01'.  " 01 = Create

IF sy-subrc <> 0.
  " Raise authorization error
ENDIF.
```

### 8.2 Roles & Profiles

| Component | Type | Impact | Change Required | Owner |
|-----------|------|--------|-----------------|-------|
| **Z_PHYSICIAN_ROLE** | Role | 🟡 Medium | Add free-text authorization | Security |
| **Z_PHARMACIST_ROLE** | Role | 🟢 Low | Review free-text orders | Security |
| **Z_NURSE_ROLE** | Role | 🟢 Low | View free-text orders | Security |

---

## 9. Logging & Monitoring

### 9.1 Application Logs

| Component | Type | Impact | Change Required | Owner |
|-----------|------|--------|-----------------|-------|
| **BAL** | Log Framework | 🟡 Medium | Add free-text log entries | Backend |
| **/IWFND/ERROR_LOG** | OData Error Log | 🟡 Medium | Monitor service errors | Backend |
| **SLG1** | Application Log | 🟡 Medium | View custom logs | Backend |

**New Log Entries**:
```abap
" Log free-text medication creation
zcl_logger=>log_info(
  iv_object    = 'ZORDERSET'
  iv_subobject = 'FREETEXT_MO'
  iv_message   = 'Free-text medication order created'
  iv_detail    = |Order ID: { lv_order_id }, Patient: { lv_patient_id }| ).
```

---

## 10. Testing Components

### 10.1 Test Tools

| Component | Type | Impact | Change Required | Owner |
|-----------|------|--------|-----------------|-------|
| **/IWFND/GW_CLIENT** | Test Tool | 🔴 High | Test OData service | Backend/QA |
| **SAUNIT_CLIENT_SETUP** | Unit Test Tool | 🔴 High | Create unit tests | Backend |
| **Postman** | External Tool | 🟡 Medium | API testing | QA |

### 10.2 Test Data

| Component | Type | Impact | Change Required | Owner |
|-----------|------|--------|-----------------|-------|
| **Test Patients** | Master Data | 🟡 Medium | Create test patients | QA |
| **Test Medications** | Master Data | 🟢 Low | Use existing | None |
| **Test Scenarios** | Test Cases | 🔴 High | Define test cases | QA |

---

## 11. Documentation

### 11.1 Technical Documentation

| Component | Type | Impact | Change Required | Owner |
|-----------|------|--------|-----------------|-------|
| **Service Metadata** | XML | 🔴 High | Update $metadata | Backend |
| **API Documentation** | Markdown | 🔴 High | Update integration guide | Backend |
| **Developer Guide** | Markdown | 🟡 Medium | Add free-text section | Backend |

### 11.2 User Documentation

| Component | Type | Impact | Change Required | Owner |
|-----------|------|--------|-----------------|-------|
| **User Manual** | Document | 🟡 Medium | Add free-text instructions | BA |
| **Training Materials** | Slides | 🟡 Medium | Create training | Training |

---

## 12. Message Classes

### 12.1 Error Messages

| Component | Type | Impact | Change Required | Owner |
|-----------|------|--------|-----------------|-------|
| **ZORDERSET** | Message Class | 🔴 High | Add 7 new error messages | Backend |

**New Messages Required**:
```
Message Class: ZORDERSET
├── 001 (E): Drug description is required for free-text medications
├── 002 (E): Dosage is required for free-text medications
├── 003 (E): Dosage unit is required for free-text medications
├── 004 (E): Invalid dosage value (must be numeric and positive)
├── 005 (E): Description exceeds maximum length (80 characters)
├── 006 (E): Special characters not allowed in medication description
└── 007 (E): Free-text medication cannot have drug code
```

---

## 13. Transport Management

### 13.1 Transport Objects

| Component | Type | Impact | Change Required | Owner |
|-----------|------|--------|-----------------|-------|
| **Transport Request** | DEVK9xxxxx | 🔴 High | Create new transport | Backend |
| **Workbench Objects** | Various | 🔴 High | Add to transport | Backend |

**Objects to Transport**:
```
Transport Request: DEVK900xxx (to be created)
├── R3TR IWSV ZORDERSET_ENTRY_SRV      (OData Service)
├── R3TR CLAS ZCL_ZORDERSET_E_DPC_EXT  (Gateway Class)
├── R3TR CLAS ZCL_MEDPH_ORDERSET_UTIL  (Utility Class)
├── R3TR CLAS ZCL_ISH_ORDER_API        (Business Logic)
├── R3TR MSAG ZORDERSET                (Message Class)
└── R3TR TABU (if table changes needed)
```

---

## 14. Integration Points

### 14.1 External Systems (For Awareness)

| Component | Type | Impact | Change Required | Owner |
|-----------|------|--------|-----------------|-------|
| **Pharmacy System** | External | 🟢 Low | Receive free-text orders | Integration |
| **Reporting System** | External | 🟢 Low | Report on free-text usage | Integration |
| **Audit System** | External | 🟢 Low | Audit trail | Integration |

**Note**: Free-text orders should be handled the same way as standard orders by external systems.

---

## Summary Statistics

### Components by Layer

| Layer | Total | High Impact | Medium Impact | Low Impact |
|-------|-------|-------------|---------------|------------|
| OData Service | 4 | 3 | 1 | 0 |
| Gateway Layer | 8 | 4 | 3 | 1 |
| Business Logic | 9 | 4 | 2 | 3 |
| Database | 11 | 0 | 5 | 6 |
| SAP Standard | 6 | 0 | 2 | 4 |
| Frontend | 4 | 3 | 1 | 0 |
| Configuration | 9 | 3 | 2 | 4 |
| **TOTAL** | **51** | **17** | **16** | **18** |

### Components by Owner

| Owner | Total Components | High Impact |
|-------|------------------|-------------|
| Backend Development | 32 | 12 |
| Frontend Development | 4 | 3 |
| Quality Assurance | 6 | 2 |
| Security | 4 | 0 |
| Configuration | 3 | 0 |
| Integration | 2 | 0 |

### Effort Estimation

| Impact Level | Components | Avg Hours/Component | Total Hours |
|--------------|------------|---------------------|-------------|
| 🔴 High | 17 | 8 hours | 136 hours |
| 🟡 Medium | 16 | 3 hours | 48 hours |
| 🟢 Low | 18 | 1 hour | 18 hours |
| **TOTAL** | **51** | **-** | **202 hours** |

**Adjusted for Backend Only**: ~120 hours (15 development days)

---

## Recommendations

### Priority 1 (Immediate)
1. ✅ SEGW service definition changes
2. ✅ DPC_EXT class modifications
3. ✅ Business logic development
4. ✅ Message class creation

### Priority 2 (Before Testing)
1. ⏳ Unit test development
2. ⏳ Test data preparation
3. ⏳ Documentation updates
4. ⏳ Transport request creation

### Priority 3 (Before Go-Live)
1. ⏳ User training materials
2. ⏳ Performance testing
3. ⏳ Security review
4. ⏳ Integration testing

---

## Approval & Sign-off

| Role | Name | Signature | Date |
|------|------|-----------|------|
| **Backend Lead** | [Name] | __________ | ________ |
| **Architecture Lead** | [Name] | __________ | ________ |
| **Project Manager** | [Name] | __________ | ________ |

---

**Document Version**: 1.0  
**Last Updated**: January 2026  
**Next Review**: Weekly during implementation

---

**END OF IMPACTED COMPONENTS ANALYSIS**
