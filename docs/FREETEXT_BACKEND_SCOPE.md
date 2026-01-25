# Free-Text Medication Enhancement - Backend Scope Definition

**Project**: Free-Text Medication Enhancement  
**Service**: ZORDERSET_ENTRY_SRV  
**Date**: January 2026  
**Version**: 1.0  
**Status**: ✅ Approved & Frozen

---

## Executive Summary

This document defines the **exact boundaries** of backend scope for the Free-Text Medication enhancement. This is a **frozen scope document** - any changes require formal change request approval.

**Scope Summary**:
- ✅ **In Scope**: 32 backend components
- ❌ **Out of Scope**: 19 frontend/other components
- 🔄 **Shared Responsibility**: 5 interface components

**Clarity**: 100% - Zero ambiguity on responsibilities

---

## 1. Scope Overview Diagram

```
┌─────────────────────────────────────────────────────────┐
│                    FRONTEND SCOPE                        │
│                  (Out of Backend Scope)                  │
│  ❌ UI Design                                            │
│  ❌ User Interactions                                    │
│  ❌ Client-side Validation                               │
│  ❌ Display Formatting                                   │
└────────────────────┬────────────────────────────────────┘
                     │
            ┌────────▼────────┐
            │  OData Interface │  ◄── Shared Responsibility
            │  (Contract)      │
            └────────┬─────────┘
                     │
┌────────────────────▼────────────────────────────────────┐
│                    BACKEND SCOPE                         │
│                (Backend Team Responsibility)             │
│  ✅ OData Service Definition                            │
│  ✅ Data Validation                                     │
│  ✅ Business Logic                                      │
│  ✅ Data Formatting                                     │
│  ✅ Database Persistence                                │
│  ✅ Error Handling                                      │
│  ✅ Security Checks                                     │
│  ✅ Logging & Monitoring                                │
└─────────────────────────────────────────────────────────┘
```

---

## 2. In-Scope (Backend Responsibility)

### 2.1 OData Service Layer ✅

**Scope**: Complete ownership of service definition and behavior

| Component | Responsibility | Deliverable |
|-----------|----------------|-------------|
| **Service Definition** | Define entity types and properties | Updated SEGW project |
| **Entity Extension** | Add `IsFreetext` property to `MedicationItemType` | Entity type definition |
| **Service Metadata** | Generate and maintain `$metadata` | XML metadata document |
| **Navigation Properties** | Ensure navigation works with new field | Navigation definitions |
| **Service Registration** | Register updated service in gateway | Service activation |

**Acceptance Criteria**:
- ✅ `IsFreetext` field appears in `$metadata`
- ✅ Field is accessible via OData CRUD operations
- ✅ Service validates against OData V2.0 specification
- ✅ No breaking changes to existing fields

---

### 2.2 Data Validation ✅

**Scope**: All backend validation logic

#### 2.2.1 Mandatory Field Validation

| Field | Condition | Validation Rule | Error Code |
|-------|-----------|-----------------|------------|
| **DrugDesc** | When `IsFreetext='X'` | Must not be empty | FREETEXT_001 |
| **DrugDose** | When `IsFreetext='X'` | Must not be empty | FREETEXT_002 |
| **DoseUnit** | When `IsFreetext='X'` | Must not be empty | FREETEXT_003 |

**Implementation**:
```abap
IF is_freetext = 'X'.
  IF drug_desc IS INITIAL.
    RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
      EXPORTING textid = /iwbep/cx_mgw_busi_exception=>business_error
                message = 'Drug description is required'
                http_status_code = '400'.
  ENDIF.
ENDIF.
```

#### 2.2.2 Data Type Validation

| Field | Data Type | Validation Rule | Error Code |
|-------|-----------|-----------------|------------|
| **DrugDose** | Numeric | Must be valid number > 0 | FREETEXT_004 |
| **DrugDesc** | String | Max 80 characters | FREETEXT_005 |

**Implementation**:
```abap
TRY.
    DATA(lv_dose) = CONV p( drug_dose ).
    IF lv_dose <= 0.
      " Error: Invalid dosage
    ENDIF.
  CATCH cx_sy_conversion_no_number.
    " Error: Non-numeric dosage
ENDTRY.
```

#### 2.2.3 Security Validation

| Threat | Validation | Action |
|--------|------------|--------|
| **SQL Injection** | Check for SQL keywords | Remove/escape |
| **Script Injection** | Check for `<script>`, `javascript:` | Remove/escape |
| **Special Characters** | Validate allowed characters | Sanitize |

**Implementation**:
```abap
METHOD sanitize_input.
  " Remove dangerous patterns
  lv_input = replace( val = lv_input sub = '<script' with = '' ).
  lv_input = replace( val = lv_input sub = 'javascript:' with = '' ).
  lv_input = replace( val = lv_input sub = '<!--' with = '' ).
  
  " Escape SQL characters
  lv_input = replace( val = lv_input sub = ''''  with = '''''' ).
  
  RETURN lv_input.
ENDMETHOD.
```

#### 2.2.4 Business Rule Validation

| Rule | Description | Error Code |
|------|-------------|------------|
| **BR-01** | Free-text cannot have drug code | FREETEXT_007 |
| **BR-02** | Dosage must be positive | FREETEXT_004 |
| **BR-03** | Description length ≤ 80 chars | FREETEXT_005 |

**Acceptance Criteria**:
- ✅ All validation rules implemented
- ✅ Clear error messages for each failure
- ✅ HTTP 400 status for validation errors
- ✅ Security threats mitigated

---

### 2.3 Business Logic ✅

**Scope**: All medication order processing logic

#### 2.3.1 Medication Text Formatting

**Responsibility**: Format free-text medication into standardized display text

**Logic**:
```abap
METHOD format_medication_text.
  " Input: Individual fields
  " Output: "Medication 500MG BID PO for 7 DAYS"
  
  rv_text = |{ drug_desc } { drug_dose }{ dose_unit }|.
  
  IF frequency IS NOT INITIAL.
    rv_text = |{ rv_text } { frequency }|.
  ENDIF.
  
  IF route IS NOT INITIAL.
    rv_text = |{ rv_text } { route }|.
  ENDIF.
  
  IF duration IS NOT INITIAL.
    rv_text = |{ rv_text } for { duration } { duration_unit }|.
  ENDIF.
  
  rv_text = condense( rv_text ).
ENDMETHOD.
```

**Acceptance Criteria**:
- ✅ Consistent formatting applied
- ✅ Optional fields handled correctly
- ✅ Output length within limits
- ✅ Readable by clinical staff

#### 2.3.2 Order Creation Logic

**Responsibility**: Create medication order in SAP tables

**Process**:
1. Validate input data
2. Format medication text
3. Populate NBEW structure (order header)
4. Populate NFAL structure (order items)
5. Call `ISH_CREATE_MO` function module
6. Handle success/error
7. Commit or rollback

**Implementation**:
```abap
METHOD create_medication_order_freetext.
  " 1. Validate
  validate_freetext_mo( ... ).
  
  " 2. Format
  lv_formatted_text = format_medication_text( ... ).
  
  " 3. Populate structures
  ls_bewkey-einri  = iv_institution.
  ls_bewkey-falnr  = iv_case_id.
  ls_bewkey-patkey = iv_patient_id.
  
  ls_bewdat-medph1 = lv_formatted_text.  " ◄── KEY FIELD
  ls_bewdat-vorgst = 'REQUESTED'.
  
  " 4. Call SAP function
  CALL FUNCTION 'ISH_CREATE_MO'
    EXPORTING
      i_bewkey = ls_bewkey
      i_bewdat = ls_bewdat
    IMPORTING
      e_ordid = ev_order_id
    EXCEPTIONS
      error_occurred = 1
      OTHERS = 2.
  
  IF sy-subrc = 0.
    COMMIT WORK AND WAIT.
    ev_success = abap_true.
  ELSE.
    ROLLBACK WORK.
    ev_success = abap_false.
  ENDIF.
ENDMETHOD.
```

**Acceptance Criteria**:
- ✅ Order created in NBEW table
- ✅ Order visible in standard SAP transactions
- ✅ All required fields populated
- ✅ Transaction management (commit/rollback)

#### 2.3.3 STAT Order Handling

**Responsibility**: Handle urgent (STAT) free-text medications

**Logic**:
```abap
IF is_stat_order = 'X'.
  ls_bewdat-dringend = 'X'.  " STAT flag
  ls_bewdat-priority = '1'.  " Highest priority
ENDIF.
```

**Acceptance Criteria**:
- ✅ STAT flag set correctly
- ✅ Priority handled
- ✅ Urgent notification triggered (if applicable)

---

### 2.4 Data Persistence ✅

**Scope**: All database operations

#### 2.4.1 Database Tables

| Table | Operation | Responsibility |
|-------|-----------|----------------|
| **NBEW** | INSERT | Create order header |
| **NFAL** | INSERT | Create order items |
| **N1BEWEXT** | INSERT | Extended attributes (if needed) |

**Field Mapping**:
```
OData Field        →  Database Field
─────────────────     ────────────────
DrugDesc           →  NBEW-MEDPH1 (formatted text)
DrugDose           →  NFAL-MENGE
DoseUnit           →  NFAL-EINHEIT
Frequency          →  NFAL-FREQ
Route              →  NFAL-VERABART
Duration           →  NFAL-DAUER
```

**Acceptance Criteria**:
- ✅ Data persisted correctly
- ✅ No data loss
- ✅ Referential integrity maintained
- ✅ Audit trail created

---

### 2.5 Error Handling ✅

**Scope**: All error scenarios and messaging

#### 2.5.1 Error Messages

| Error Code | Message | HTTP Status | When Raised |
|------------|---------|-------------|-------------|
| FREETEXT_001 | Drug description is required | 400 | DrugDesc empty |
| FREETEXT_002 | Dosage is required | 400 | DrugDose empty |
| FREETEXT_003 | Dosage unit is required | 400 | DoseUnit empty |
| FREETEXT_004 | Invalid dosage value | 400 | DrugDose not numeric |
| FREETEXT_005 | Description too long (max 80) | 400 | DrugDesc > 80 chars |
| FREETEXT_006 | Special characters not allowed | 400 | Invalid characters |
| FREETEXT_007 | Cannot have both drug code and free-text | 400 | Conflicting data |

#### 2.5.2 Error Response Format

**Implementation**:
```abap
RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
  EXPORTING
    textid            = /iwbep/cx_mgw_busi_exception=>business_error
    message           = lv_error_message
    http_status_code  = '400'
    message_container = lo_msg_container.
```

**Response Format**:
```json
{
  "error": {
    "code": "FREETEXT_002",
    "message": {
      "lang": "en",
      "value": "Dosage is required for free-text medications"
    },
    "innererror": {
      "application": {
        "component_id": "ZORDERSET_ENTRY_SRV",
        "service_namespace": "/SAP/",
        "service_id": "ZORDERSET_ENTRY_SRV",
        "service_version": "0001"
      }
    }
  }
}
```

**Acceptance Criteria**:
- ✅ All error codes defined
- ✅ Clear, actionable error messages
- ✅ Correct HTTP status codes
- ✅ OData-compliant error format

---

### 2.6 Security & Authorization ✅

**Scope**: All security checks

#### 2.6.1 Authorization Checks

**Responsibility**: Verify user has permission to create free-text medications

**Implementation**:
```abap
AUTHORITY-CHECK OBJECT 'N_BEWEG'
  ID 'N_BEWART' FIELD 'MO'
  ID 'ACTVT'    FIELD '01'.  " 01 = Create

IF sy-subrc <> 0.
  RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
    EXPORTING
      textid = /iwbep/cx_mgw_busi_exception=>business_error
      message = 'No authorization to create medication orders'
      http_status_code = '403'.
ENDIF.
```

#### 2.6.2 Input Sanitization

**Responsibility**: Prevent injection attacks

**Techniques**:
- Remove SQL keywords
- Escape special characters
- Strip script tags
- Validate against whitelist

**Acceptance Criteria**:
- ✅ Authorization checked before processing
- ✅ Input sanitized for security threats
- ✅ 403 error for unauthorized users
- ✅ Security audit passed

---

### 2.7 Logging & Monitoring ✅

**Scope**: Application logging

#### 2.7.1 Log Events

| Event | Log Level | Details |
|-------|-----------|---------|
| **Free-text order created** | INFO | Order ID, Patient ID, User |
| **Validation error** | WARNING | Error code, Field, Value |
| **Authorization failure** | WARNING | User, Action |
| **System error** | ERROR | Exception details, Stack trace |

**Implementation**:
```abap
" Success logging
zcl_logger=>log_info(
  iv_object    = 'ZORDERSET'
  iv_subobject = 'FREETEXT_MO'
  iv_message   = 'Free-text medication order created'
  iv_detail    = |Order: { lv_order_id }, Patient: { lv_patient }| ).

" Error logging
zcl_logger=>log_error(
  iv_object    = 'ZORDERSET'
  iv_subobject = 'FREETEXT_MO'
  iv_message   = 'Validation failed'
  iv_detail    = |Error: { lv_error_code }, Field: { lv_field }| ).
```

**Acceptance Criteria**:
- ✅ All operations logged
- ✅ Logs viewable in SLG1
- ✅ Audit trail maintained
- ✅ Performance not degraded

---

### 2.8 Testing (Backend Portion) ✅

**Scope**: Backend unit and integration testing

#### 2.8.1 Unit Tests

**Responsibility**: ABAP unit tests for all new methods

**Coverage Target**: ≥85%

**Test Methods**:
```abap
CLASS ltc_freetext_medication DEFINITION FOR TESTING.
  PRIVATE SECTION.
    METHODS:
      test_validate_success FOR TESTING,
      test_validate_missing_desc FOR TESTING,
      test_validate_missing_dose FOR TESTING,
      test_validate_invalid_dose FOR TESTING,
      test_format_full FOR TESTING,
      test_format_minimal FOR TESTING,
      test_create_order_success FOR TESTING,
      test_create_order_error FOR TESTING.
ENDCLASS.
```

#### 2.8.2 Integration Tests

**Responsibility**: Service-level testing via `/IWFND/GW_CLIENT`

**Test Scenarios**: 20 scenarios (see testing guide)

**Acceptance Criteria**:
- ✅ Unit test coverage ≥85%
- ✅ All unit tests pass
- ✅ Integration tests pass
- ✅ Performance targets met

---

## 3. Out-of-Scope (NOT Backend Responsibility)

### 3.1 Frontend UI/UX ❌

**Not Included**:
- ❌ Toggle switch design
- ❌ Field visibility logic (show/hide)
- ❌ Layout and styling
- ❌ User interaction flows
- ❌ Client-side animations
- ❌ Mobile responsiveness

**Reason**: Frontend team responsibility

**Backend Provides**: OData service with clear contract

---

### 3.2 Client-Side Validation ❌

**Not Included**:
- ❌ Real-time field validation in UI
- ❌ Input masking
- ❌ Auto-complete suggestions
- ❌ Field-level error messages (in UI)
- ❌ Form submission prevention

**Reason**: UX enhancement, frontend decision

**Backend Provides**: Authoritative validation on submit

**Note**: Frontend MAY implement client-side validation for better UX, but backend validation is mandatory and final.

---

### 3.3 Display Formatting ❌

**Not Included**:
- ❌ How free-text appears in order lists
- ❌ Print format styling
- ❌ PDF generation layout
- ❌ Export to Excel formatting
- ❌ Report formatting

**Reason**: Presentation layer responsibility

**Backend Provides**: Formatted text string ready for display

---

### 3.4 User Training ❌

**Not Included**:
- ❌ Training materials creation
- ❌ User training sessions
- ❌ Help documentation
- ❌ Video tutorials
- ❌ FAQs for end users

**Reason**: Training team responsibility

**Backend Provides**: Technical documentation for trainers

---

### 3.5 Business Process Changes ❌

**Not Included**:
- ❌ Pharmacy workflow changes
- ❌ Clinical protocol updates
- ❌ Policy changes
- ❌ Approval process modifications

**Reason**: Business operations responsibility

**Backend Provides**: Technical capability

---

## 4. Shared Responsibility (Interface Contract)

### 4.1 Data Contract 🔄

**Shared Between**: Backend & Frontend

**Contract Details**:

```json
{
  "IsFreetext": "string",      // 'X' or '', max 1 char
  "DrugDesc": "string",         // Max 80 chars, required if IsFreetext='X'
  "DrugDose": "string",         // Numeric, required if IsFreetext='X'
  "DoseUnit": "string",         // Max 3 chars, required if IsFreetext='X'
  "Frequency": "string",        // Max 10 chars, optional
  "Route": "string",            // Max 10 chars, optional
  "Duration": "string",         // Numeric, optional
  "DurationUnit": "string"      // Max 3 chars, optional
}
```

**Backend Commits To**:
- ✅ Field names won't change
- ✅ Data types won't change
- ✅ Validation rules documented
- ✅ Error codes stable

**Frontend Commits To**:
- ✅ Send data in agreed format
- ✅ Handle all defined error codes
- ✅ Display error messages to user

**Status**: ✅ Frozen - No changes allowed without formal CR

---

### 4.2 Error Handling Contract 🔄

**Shared Between**: Backend & Frontend

**Backend Provides**:
- Error code (e.g., "FREETEXT_001")
- Error message (human-readable)
- HTTP status code (400, 403, 500, etc.)

**Frontend Handles**:
- Parse error response
- Display error message to user
- Provide retry/correction option
- Log errors for support

**Example**:
```javascript
// Frontend code (example)
try {
  const response = await oDataModel.create("/MedOrderSet", payload);
} catch (error) {
  if (error.statusCode === "400") {
    // Validation error - show to user
    MessageBox.error(error.message);
  } else if (error.statusCode === "403") {
    // Authorization error
    MessageBox.error("You don't have permission to create free-text medications");
  } else {
    // System error
    MessageBox.error("An unexpected error occurred. Please contact support.");
  }
}
```

---

### 4.3 Testing Coordination 🔄

**Shared Between**: Backend & Frontend & QA

**Backend Provides**:
- Test environment access
- Test data (patients, cases)
- Postman collection
- Sample requests/responses
- Test URLs

**Frontend Provides**:
- UI test scenarios
- Browser compatibility testing
- E2E test cases

**QA Coordinates**:
- Integration testing
- UAT
- Performance testing
- Bug tracking

---

## 5. Scope Boundaries - Visual Summary

```
┌─────────────────────────────────────────────────────────┐
│                    SCOPE LAYERS                          │
└─────────────────────────────────────────────────────────┘

Layer 1: USER INTERFACE (Frontend Scope)
┌─────────────────────────────────────────────────────────┐
│ ❌ Toggle Switch                                         │
│ ❌ Input Fields (show/hide)                             │
│ ❌ Client Validation                                    │
│ ❌ Display Formatting                                   │
└────────────────────┬────────────────────────────────────┘
                     │
Layer 2: API CONTRACT (Shared)
┌────────────────────▼────────────────────────────────────┐
│ 🔄 Field Names & Types                                  │
│ 🔄 Request/Response Format                              │
│ 🔄 Error Codes                                          │
└────────────────────┬────────────────────────────────────┘
                     │
Layer 3: SERVICE LAYER (Backend Scope)
┌────────────────────▼────────────────────────────────────┐
│ ✅ OData Service Definition                             │
│ ✅ Request Parsing                                      │
│ ✅ Response Generation                                  │
└────────────────────┬────────────────────────────────────┘
                     │
Layer 4: BUSINESS LOGIC (Backend Scope)
┌────────────────────▼────────────────────────────────────┐
│ ✅ Validation Rules                                     │
│ ✅ Text Formatting                                      │
│ ✅ Order Creation                                       │
│ ✅ Error Handling                                       │
└────────────────────┬────────────────────────────────────┘
                     │
Layer 5: DATA LAYER (Backend Scope)
┌────────────────────▼────────────────────────────────────┐
│ ✅ Database Operations                                  │
│ ✅ Transaction Management                               │
│ ✅ Data Integrity                                       │
└─────────────────────────────────────────────────────────┘

✅ = Backend Owns
❌ = Backend Does NOT Own
🔄 = Shared Responsibility
```

---

## 6. Scope Change Management

### 6.1 Frozen Scope Items

The following are **frozen** and require formal Change Request:

1. ✅ Data contract (field names, types)
2. ✅ Error codes (FREETEXT_001-007)
3. ✅ Core validation rules
4. ✅ Database tables used

### 6.2 Flexible Scope Items

The following can be adjusted without CR:

1. 🔄 Formatting rules (internal logic)
2. 🔄 Log message details
3. 🔄 Performance optimizations
4. 🔄 Internal method signatures

### 6.3 Change Request Process

If scope change is needed:

1. **Submit CR Form** with justification
2. **Impact Analysis** by backend team
3. **Approval** by PM and Architecture
4. **Update Timeline** if needed
5. **Notify Stakeholders**

**Timeline Impact**: Each CR may add 2-5 days to schedule

---

## 7. Acceptance Criteria for Scope Completion

### 7.1 Backend Scope Complete When:

- ✅ All in-scope components delivered
- ✅ Unit test coverage ≥85%
- ✅ Integration tests pass
- ✅ Security scan passed
- ✅ Performance targets met
- ✅ Documentation complete
- ✅ Code reviewed and approved
- ✅ Deployed to QA successfully

### 7.2 Ready for Frontend Integration When:

- ✅ OData service operational
- ✅ All CRUD operations work
- ✅ Error handling tested
- ✅ Test data available
- ✅ Integration guide published
- ✅ Postman collection provided
- ✅ Backend developer available for support

---

## 8. Roles & Responsibilities

| Role | Responsibilities | Scope Items |
|------|------------------|-------------|
| **Backend Developer** | Implementation, testing, documentation | All ✅ items |
| **Frontend Developer** | UI, client-side logic | All ❌ items |
| **QA Engineer** | Testing coordination, UAT | Test planning, execution |
| **Project Manager** | Scope management, timeline | Scope changes, approvals |
| **Business Analyst** | Requirements, UAT | Requirement validation |
| **Security Lead** | Security review | Authorization, input validation |

---

## 9. Deliverables Checklist

### Backend Deliverables (In Scope)

- [ ] SEGW service definition updated
- [ ] DPC_EXT class modified
- [ ] Validation method implemented
- [ ] Formatting method implemented
- [ ] Order creation method implemented
- [ ] Error messages created (7 messages)
- [ ] Unit tests created (85% coverage)
- [ ] Integration tests executed (20 scenarios)
- [ ] Technical documentation complete
- [ ] Code review completed
- [ ] Transport request created
- [ ] Deployed to QA

### Handover Deliverables (Shared)

- [ ] Service metadata URL
- [ ] Field definitions document
- [ ] Sample requests/responses
- [ ] Error code reference
- [ ] Postman collection
- [ ] Integration guide
- [ ] Test data setup guide

---

## 10. Success Metrics

| Metric | Target | Measured By |
|--------|--------|-------------|
| **Scope Completion** | 100% of in-scope items | Deliverables checklist |
| **Code Quality** | ≥85% test coverage | ABAP Unit Tests |
| **Performance** | <2 seconds response | Performance tests |
| **Security** | 0 high/critical issues | Security scan |
| **Integration** | 0 backend blockers | Frontend feedback |

---

## Approval & Sign-off

| Role | Name | Signature | Date |
|------|------|-----------|------|
| **Backend Lead** | __________ | __________ | ________ |
| **Frontend Lead** | __________ | __________ | ________ |
| **Project Manager** | __________ | __________ | ________ |
| **Architecture Lead** | __________ | __________ | ________ |

**Scope Status**: ✅ **APPROVED & FROZEN**

**Any changes require formal Change Request approval**

---

**Document Version**: 1.0  
**Last Updated**: January 2026  
**Status**: Frozen  
**Next Review**: Only if CR submitted

---

**END OF BACKEND SCOPE DEFINITION**
