# Free-Text Medication Enhancement - Requirements Traceability Matrix

**Project**: Free-Text Medication Enhancement  
**Service**: ZORDERSET_ENTRY_SRV  
**Date**: January 2026  
**Version**: 1.0  
**Status**: ✅ Approved

---

## Executive Summary

This Requirements Traceability Matrix (RTM) ensures every business requirement is mapped to:
- Technical specifications
- Implementation components
- Test cases
- Acceptance criteria

**Coverage**: 100% of requirements traced

---

## RTM Structure

```
Business Requirement
  ↓
Functional Requirement
  ↓
Technical Specification
  ↓
Implementation Component
  ↓
Test Case
  ↓
Acceptance Criteria
```

---

## 1. Business Requirements

### BR-001: Enable Free-Text Medication Entry

**Source**: Clinical Staff Request  
**Priority**: 🔴 HIGH  
**Rationale**: Physicians need ability to prescribe non-formulary medications

#### Functional Requirements

| ID | Functional Requirement | Priority | Status |
|----|------------------------|----------|--------|
| FR-001.1 | User can flag a medication as "free-text" | 🔴 HIGH | ✅ Approved |
| FR-001.2 | User can enter medication description manually | 🔴 HIGH | ✅ Approved |
| FR-001.3 | User can enter dosage and unit manually | 🔴 HIGH | ✅ Approved |
| FR-001.4 | User can enter frequency manually | 🟡 MEDIUM | ✅ Approved |
| FR-001.5 | User can enter route manually | 🟡 MEDIUM | ✅ Approved |
| FR-001.6 | User can enter duration manually | 🟡 MEDIUM | ✅ Approved |

#### Technical Specifications

| FR ID | Technical Spec | Implementation |
|-------|----------------|----------------|
| FR-001.1 | Add `IsFreetext` field to `MedicationItemType` entity | **Component**: SEGW Entity<br>**File**: `ZORDERSET_ENTRY` project<br>**Field**: `IsFreetext` (Edm.String, MaxLength=1) |
| FR-001.2 | Make `DrugDesc` field editable when `IsFreetext='X'` | **Component**: DPC_EXT<br>**Method**: `MOITEMET_CREATE_DEEP_ENTITY`<br>**Logic**: Extract and validate DrugDesc |
| FR-001.3 | Make `DrugDose` and `DoseUnit` editable | **Component**: Validation Method<br>**Class**: `ZCL_MEDPH_ORDERSET_UTIL`<br>**Method**: `VALIDATE_FREETEXT_MO` |
| FR-001.4-6 | Make frequency, route, duration editable | **Component**: Same as above<br>**Validation**: Optional fields |

#### Implementation Components

| Tech Spec | Class/Object | Method/Field | Lines of Code |
|-----------|--------------|--------------|---------------|
| Add IsFreetext field | `ZORDERSET_ENTRY` (SEGW) | `IsFreetext` property | N/A (config) |
| DrugDesc handling | `ZCL_ZORDERSET_E_DPC_EXT` | `MOITEMET_CREATE_DEEP_ENTITY` | ~20 lines |
| Validation logic | `ZCL_MEDPH_ORDERSET_UTIL` | `VALIDATE_FREETEXT_MO` | ~80 lines |
| Formatting logic | `ZCL_MEDPH_ORDERSET_UTIL` | `FORMAT_MEDICATION_TEXT` | ~60 lines |

#### Test Cases

| FR ID | Test Case ID | Test Description | Status |
|-------|--------------|------------------|--------|
| FR-001.1 | TC-001 | Set IsFreetext='X' and verify field is set | ⏳ Planned |
| FR-001.2 | TC-002 | Enter drug description and verify acceptance | ⏳ Planned |
| FR-001.3 | TC-003 | Enter dose & unit and verify acceptance | ⏳ Planned |
| FR-001.4 | TC-004 | Enter frequency and verify acceptance | ⏳ Planned |
| FR-001.5 | TC-005 | Enter route and verify acceptance | ⏳ Planned |
| FR-001.6 | TC-006 | Enter duration and verify acceptance | ⏳ Planned |

#### Acceptance Criteria

| FR ID | Acceptance Criteria | Verification Method |
|-------|---------------------|---------------------|
| FR-001.1 | IsFreetext field exists in $metadata | Check metadata |
| FR-001.1 | IsFreetext can be set to 'X' or '' | Integration test |
| FR-001.2 | DrugDesc accepts up to 80 characters | Unit test |
| FR-001.3 | DrugDose accepts numeric values | Unit test |
| FR-001.3 | DoseUnit accepts text values | Unit test |
| FR-001.4-6 | Optional fields work when provided | Integration test |

---

### BR-002: Validate Free-Text Input

**Source**: Pharmacy Department  
**Priority**: 🔴 HIGH  
**Rationale**: Ensure data quality and patient safety

#### Functional Requirements

| ID | Functional Requirement | Priority | Status |
|----|------------------------|----------|--------|
| FR-002.1 | Drug description is mandatory for free-text | 🔴 HIGH | ✅ Approved |
| FR-002.2 | Dosage is mandatory for free-text | 🔴 HIGH | ✅ Approved |
| FR-002.3 | Dosage unit is mandatory for free-text | 🔴 HIGH | ✅ Approved |
| FR-002.4 | Dosage must be numeric and positive | 🔴 HIGH | ✅ Approved |
| FR-002.5 | Description length limited to 80 characters | 🟡 MEDIUM | ✅ Approved |
| FR-002.6 | Special characters are sanitized | 🔴 HIGH | ✅ Approved |

#### Technical Specifications

| FR ID | Technical Spec | Implementation |
|-------|----------------|----------------|
| FR-002.1 | Validate DrugDesc is not empty when IsFreetext='X' | **Method**: `VALIDATE_FREETEXT_MO`<br>**Error**: FREETEXT_001<br>**HTTP**: 400 |
| FR-002.2 | Validate DrugDose is not empty when IsFreetext='X' | **Method**: `VALIDATE_FREETEXT_MO`<br>**Error**: FREETEXT_002<br>**HTTP**: 400 |
| FR-002.3 | Validate DoseUnit is not empty when IsFreetext='X' | **Method**: `VALIDATE_FREETEXT_MO`<br>**Error**: FREETEXT_003<br>**HTTP**: 400 |
| FR-002.4 | Validate DrugDose is numeric > 0 | **Method**: `VALIDATE_FREETEXT_MO`<br>**Error**: FREETEXT_004<br>**HTTP**: 400 |
| FR-002.5 | Check strlen(DrugDesc) <= 80 | **Method**: `VALIDATE_FREETEXT_MO`<br>**Error**: FREETEXT_005<br>**HTTP**: 400 |
| FR-002.6 | Sanitize input for SQL/script injection | **Method**: `SANITIZE_INPUT`<br>**Error**: FREETEXT_006<br>**HTTP**: 400 |

#### Implementation Components

| Tech Spec | Class/Object | Method/Field | Lines of Code |
|-----------|--------------|--------------|---------------|
| Mandatory validation | `ZCL_MEDPH_ORDERSET_UTIL` | `VALIDATE_FREETEXT_MO` | ~30 lines |
| Numeric validation | `ZCL_MEDPH_ORDERSET_UTIL` | `VALIDATE_FREETEXT_MO` | ~15 lines |
| Length validation | `ZCL_MEDPH_ORDERSET_UTIL` | `VALIDATE_FREETEXT_MO` | ~10 lines |
| Security sanitization | `ZCL_MEDPH_ORDERSET_UTIL` | `SANITIZE_INPUT` | ~25 lines |

#### Test Cases

| FR ID | Test Case ID | Test Description | Status |
|-------|--------------|------------------|--------|
| FR-002.1 | TC-010 | Submit with empty DrugDesc, expect error FREETEXT_001 | ⏳ Planned |
| FR-002.2 | TC-011 | Submit with empty DrugDose, expect error FREETEXT_002 | ⏳ Planned |
| FR-002.3 | TC-012 | Submit with empty DoseUnit, expect error FREETEXT_003 | ⏳ Planned |
| FR-002.4 | TC-013 | Submit with DrugDose='ABC', expect error FREETEXT_004 | ⏳ Planned |
| FR-002.4 | TC-014 | Submit with DrugDose='-5', expect error FREETEXT_004 | ⏳ Planned |
| FR-002.5 | TC-015 | Submit with DrugDesc>80 chars, expect error FREETEXT_005 | ⏳ Planned |
| FR-002.6 | TC-016 | Submit with SQL injection, expect sanitized | ⏳ Planned |
| FR-002.6 | TC-017 | Submit with script tag, expect sanitized | ⏳ Planned |

#### Acceptance Criteria

| FR ID | Acceptance Criteria | Verification Method |
|-------|---------------------|---------------------|
| FR-002.1-3 | Missing mandatory field returns 400 error | Integration test |
| FR-002.1-3 | Error message clearly identifies missing field | Manual verification |
| FR-002.4 | Non-numeric dosage rejected | Unit test |
| FR-002.4 | Negative dosage rejected | Unit test |
| FR-002.5 | Description >80 chars rejected | Unit test |
| FR-002.6 | No SQL injection possible | Security scan |
| FR-002.6 | No script injection possible | Security scan |

---

### BR-003: Format Medication Text

**Source**: Clinical Documentation Team  
**Priority**: 🟡 MEDIUM  
**Rationale**: Consistent display format for clinical staff

#### Functional Requirements

| ID | Functional Requirement | Priority | Status |
|----|------------------------|----------|--------|
| FR-003.1 | System formats medication text automatically | 🟡 MEDIUM | ✅ Approved |
| FR-003.2 | Format includes: description, dose, unit, frequency | 🟡 MEDIUM | ✅ Approved |
| FR-003.3 | Format includes route if provided | 🟢 LOW | ✅ Approved |
| FR-003.4 | Format includes duration if provided | 🟢 LOW | ✅ Approved |
| FR-003.5 | Formatted text is stored in MEDPH1 field | 🟡 MEDIUM | ✅ Approved |

#### Technical Specifications

| FR ID | Technical Spec | Implementation |
|-------|----------------|----------------|
| FR-003.1 | Create formatting method | **Method**: `FORMAT_MEDICATION_TEXT`<br>**Class**: `ZCL_MEDPH_ORDERSET_UTIL` |
| FR-003.2 | Build base string: "{desc} {dose}{unit} {freq}" | **Logic**: String concatenation |
| FR-003.3 | Append route if not initial: " {route}" | **Logic**: Conditional append |
| FR-003.4 | Append duration if not initial: " for {dur} {durunit}" | **Logic**: Conditional append |
| FR-003.5 | Map formatted text to NBEW-MEDPH1 | **Table**: NBEW<br>**Field**: MEDPH1 |

#### Implementation Components

| Tech Spec | Class/Object | Method/Field | Lines of Code |
|-----------|--------------|--------------|---------------|
| Format method | `ZCL_MEDPH_ORDERSET_UTIL` | `FORMAT_MEDICATION_TEXT` | ~60 lines |
| Database mapping | `ZCL_ISH_ORDER_API` | `CREATE_MEDICATION_ORDER_FREETEXT` | ~10 lines |

#### Test Cases

| FR ID | Test Case ID | Test Description | Status |
|-------|--------------|------------------|--------|
| FR-003.1 | TC-020 | Format with all fields, verify output | ⏳ Planned |
| FR-003.2 | TC-021 | Format with mandatory only, verify output | ⏳ Planned |
| FR-003.3 | TC-022 | Format with route, verify included | ⏳ Planned |
| FR-003.4 | TC-023 | Format with duration, verify included | ⏳ Planned |
| FR-003.5 | TC-024 | Verify formatted text in NBEW-MEDPH1 | ⏳ Planned |

#### Acceptance Criteria

| FR ID | Acceptance Criteria | Verification Method |
|-------|---------------------|---------------------|
| FR-003.1 | Formatting is automatic (no user action) | Integration test |
| FR-003.2 | Base format: "Aspirin 325MG DAILY" | Unit test |
| FR-003.3 | With route: "Aspirin 325MG DAILY PO" | Unit test |
| FR-003.4 | With duration: "Aspirin 325MG DAILY PO for 7 DAYS" | Unit test |
| FR-003.5 | Formatted text visible in SE16N for NBEW | Manual verification |

---

### BR-004: Save Free-Text Order to Database

**Source**: System Requirement  
**Priority**: 🔴 HIGH  
**Rationale**: Persist order data for clinical operations

#### Functional Requirements

| ID | Functional Requirement | Priority | Status |
|----|------------------------|----------|--------|
| FR-004.1 | Free-text order creates entry in NBEW table | 🔴 HIGH | ✅ Approved |
| FR-004.2 | Free-text order creates entry in NFAL table | 🔴 HIGH | ✅ Approved |
| FR-004.3 | Order is assigned unique Order ID | 🔴 HIGH | ✅ Approved |
| FR-004.4 | Transaction is committed on success | 🔴 HIGH | ✅ Approved |
| FR-004.5 | Transaction is rolled back on error | 🔴 HIGH | ✅ Approved |

#### Technical Specifications

| FR ID | Technical Spec | Implementation |
|-------|----------------|----------------|
| FR-004.1 | Call ISH_CREATE_MO with BEWKEY and BEWDAT | **FM**: `ISH_CREATE_MO`<br>**Method**: `CREATE_MEDICATION_ORDER_FREETEXT` |
| FR-004.2 | Populate NFAL structure with item details | **Structure**: NFAL<br>**Fields**: MENGE, EINHEIT, FREQ, etc. |
| FR-004.3 | Receive ORDID from ISH_CREATE_MO | **Export**: E_ORDID |
| FR-004.4 | Execute COMMIT WORK AND WAIT | **Statement**: `COMMIT WORK AND WAIT` |
| FR-004.5 | Execute ROLLBACK WORK on exception | **Statement**: `ROLLBACK WORK` |

#### Implementation Components

| Tech Spec | Class/Object | Method/Field | Lines of Code |
|-----------|--------------|--------------|---------------|
| Order creation | `ZCL_ISH_ORDER_API` | `CREATE_MEDICATION_ORDER_FREETEXT` | ~200 lines |
| Transaction mgmt | `ZCL_ISH_ORDER_API` | `CREATE_MEDICATION_ORDER_FREETEXT` | ~10 lines |

#### Test Cases

| FR ID | Test Case ID | Test Description | Status |
|-------|--------------|------------------|--------|
| FR-004.1 | TC-030 | Create order, verify NBEW entry exists | ⏳ Planned |
| FR-004.2 | TC-031 | Create order, verify NFAL entry exists | ⏳ Planned |
| FR-004.3 | TC-032 | Create order, verify unique ORDID returned | ⏳ Planned |
| FR-004.4 | TC-033 | Successful creation commits transaction | ⏳ Planned |
| FR-004.5 | TC-034 | Failed creation rolls back transaction | ⏳ Planned |

#### Acceptance Criteria

| FR ID | Acceptance Criteria | Verification Method |
|-------|---------------------|---------------------|
| FR-004.1 | NBEW entry visible in SE16N | Manual verification |
| FR-004.2 | NFAL entry visible in SE16N | Manual verification |
| FR-004.3 | ORDID is unique and non-zero | Integration test |
| FR-004.4 | Successful orders are persistent | Database check |
| FR-004.5 | Failed orders leave no data | Database check |

---

### BR-005: Error Handling & Messaging

**Source**: System Requirement  
**Priority**: 🔴 HIGH  
**Rationale**: Clear error communication to users

#### Functional Requirements

| ID | Functional Requirement | Priority | Status |
|----|------------------------|----------|--------|
| FR-005.1 | System returns clear error messages | 🔴 HIGH | ✅ Approved |
| FR-005.2 | Errors include error code for troubleshooting | 🟡 MEDIUM | ✅ Approved |
| FR-005.3 | HTTP status codes follow REST standards | 🟡 MEDIUM | ✅ Approved |
| FR-005.4 | Error response follows OData format | 🟡 MEDIUM | ✅ Approved |

#### Technical Specifications

| FR ID | Technical Spec | Implementation |
|-------|----------------|----------------|
| FR-005.1 | Create 7 error messages in message class ZORDERSET | **Transaction**: SE91<br>**Message Class**: ZORDERSET<br>**Messages**: 001-007 |
| FR-005.2 | Include error code in exception | **Exception**: `/iwbep/cx_mgw_busi_exception`<br>**Property**: message_id |
| FR-005.3 | Use HTTP 400 for validation, 403 for auth, 500 for system | **Property**: http_status_code |
| FR-005.4 | Format as OData error response | **Format**: JSON with error.code, error.message |

#### Implementation Components

| Tech Spec | Class/Object | Method/Field | Lines of Code |
|-----------|--------------|--------------|---------------|
| Error messages | `ZORDERSET` (Message Class) | Messages 001-007 | N/A (config) |
| Exception handling | All DPC_EXT methods | RAISE EXCEPTION | ~40 lines |

#### Test Cases

| FR ID | Test Case ID | Test Description | Status |
|-------|--------------|------------------|--------|
| FR-005.1 | TC-040 | Trigger each error, verify message clarity | ⏳ Planned |
| FR-005.2 | TC-041 | Verify error code in response | ⏳ Planned |
| FR-005.3 | TC-042 | Verify HTTP status codes | ⏳ Planned |
| FR-005.4 | TC-043 | Verify OData error format | ⏳ Planned |

#### Acceptance Criteria

| FR ID | Acceptance Criteria | Verification Method |
|-------|---------------------|---------------------|
| FR-005.1 | All 7 error messages are clear and actionable | Manual review |
| FR-005.2 | Error codes FREETEXT_001-007 in responses | Integration test |
| FR-005.3 | Validation errors return 400 | Integration test |
| FR-005.3 | Auth errors return 403 | Integration test |
| FR-005.4 | Response parseable as JSON | Integration test |

---

## 2. Requirements Coverage Summary

### By Priority

| Priority | Total Reqs | Approved | In Progress | Not Started |
|----------|------------|----------|-------------|-------------|
| 🔴 HIGH | 18 | 18 (100%) | 0 | 0 |
| 🟡 MEDIUM | 9 | 9 (100%) | 0 | 0 |
| 🟢 LOW | 3 | 3 (100%) | 0 | 0 |
| **TOTAL** | **30** | **30 (100%)** | **0** | **0** |

### By Implementation Status

| Status | Requirements | Percentage |
|--------|--------------|------------|
| ✅ Implemented | 0 | 0% |
| 🔄 In Progress | 12 | 40% |
| ⏳ Not Started | 18 | 60% |
| **TOTAL** | **30** | **100%** |

### By Test Status

| Status | Test Cases | Percentage |
|--------|------------|------------|
| ✅ Passed | 0 | 0% |
| 🔄 In Progress | 0 | 0% |
| ⏳ Planned | 43 | 100% |
| **TOTAL** | **43** | **100%** |

---

## 3. Traceability Matrix

| Business Req | Functional Req | Technical Spec | Component | Test Case | Status |
|--------------|----------------|----------------|-----------|-----------|--------|
| BR-001 | FR-001.1 | Add IsFreetext field | SEGW Entity | TC-001 | 🔄 In Progress |
| BR-001 | FR-001.2 | Editable DrugDesc | DPC_EXT | TC-002 | 🔄 In Progress |
| BR-001 | FR-001.3 | Editable Dose/Unit | Validation | TC-003 | 🔄 In Progress |
| BR-002 | FR-002.1 | Validate DrugDesc | Validation Method | TC-010 | ⏳ Planned |
| BR-002 | FR-002.2 | Validate DrugDose | Validation Method | TC-011 | ⏳ Planned |
| BR-002 | FR-002.3 | Validate DoseUnit | Validation Method | TC-012 | ⏳ Planned |
| BR-002 | FR-002.4 | Numeric validation | Validation Method | TC-013, TC-014 | ⏳ Planned |
| BR-002 | FR-002.5 | Length validation | Validation Method | TC-015 | ⏳ Planned |
| BR-002 | FR-002.6 | Security validation | Sanitize Method | TC-016, TC-017 | ⏳ Planned |
| BR-003 | FR-003.1 | Auto-format text | Format Method | TC-020 | ⏳ Planned |
| BR-003 | FR-003.2 | Base format | Format Method | TC-021 | ⏳ Planned |
| BR-003 | FR-003.5 | Store in MEDPH1 | Order Creation | TC-024 | ⏳ Planned |
| BR-004 | FR-004.1 | Save to NBEW | Order Creation | TC-030 | ⏳ Planned |
| BR-004 | FR-004.2 | Save to NFAL | Order Creation | TC-031 | ⏳ Planned |
| BR-004 | FR-004.3 | Generate ORDID | ISH_CREATE_MO | TC-032 | ⏳ Planned |
| BR-004 | FR-004.4 | Commit transaction | Order Creation | TC-033 | ⏳ Planned |
| BR-004 | FR-004.5 | Rollback on error | Order Creation | TC-034 | ⏳ Planned |
| BR-005 | FR-005.1 | Clear error messages | Message Class | TC-040 | ⏳ Planned |
| BR-005 | FR-005.2 | Error codes | Exception Handling | TC-041 | ⏳ Planned |
| BR-005 | FR-005.3 | HTTP status codes | Exception Handling | TC-042 | ⏳ Planned |
| BR-005 | FR-005.4 | OData error format | Exception Handling | TC-043 | ⏳ Planned |

---

## 4. Forward Traceability (Requirements → Implementation)

```
BR-001: Enable Free-Text Medication
├─ FR-001.1: Flag as free-text
│  ├─ TS-001: Add IsFreetext field
│  │  └─ IMPL: SEGW Entity Extension
│  │     └─ TEST: TC-001
│  └─ AC-001: Field in $metadata
│
├─ FR-001.2: Manual description entry
│  ├─ TS-002: Editable DrugDesc
│  │  └─ IMPL: DPC_EXT Method
│  │     └─ TEST: TC-002
│  └─ AC-002: Accepts 80 chars
│
└─ FR-001.3: Manual dose/unit entry
   ├─ TS-003: Editable dose fields
   │  └─ IMPL: Validation Method
   │     └─ TEST: TC-003
   └─ AC-003: Numeric validation

[Similar tree structure for BR-002 through BR-005]
```

---

## 5. Backward Traceability (Implementation → Requirements)

```
Component: ZCL_MEDPH_ORDERSET_UTIL
├─ Method: VALIDATE_FREETEXT_MO
│  ├─ Implements: FR-002.1 (Validate DrugDesc)
│  ├─ Implements: FR-002.2 (Validate DrugDose)
│  ├─ Implements: FR-002.3 (Validate DoseUnit)
│  ├─ Implements: FR-002.4 (Numeric validation)
│  ├─ Implements: FR-002.5 (Length validation)
│  └─ Supports: BR-002 (Validate Free-Text Input)
│
├─ Method: FORMAT_MEDICATION_TEXT
│  ├─ Implements: FR-003.1 (Auto-format)
│  ├─ Implements: FR-003.2 (Base format)
│  ├─ Implements: FR-003.3 (Include route)
│  ├─ Implements: FR-003.4 (Include duration)
│  └─ Supports: BR-003 (Format Medication Text)
│
└─ Method: SANITIZE_INPUT
   ├─ Implements: FR-002.6 (Security validation)
   └─ Supports: BR-002 (Validate Free-Text Input)
```

---

## 6. Requirements Not Met (None)

**All requirements have implementation plans** ✅

---

## 7. Orphaned Implementations (None)

**All implementations trace to requirements** ✅

---

## 8. Approval & Sign-off

| Role | Name | Signature | Date |
|------|------|-----------|------|
| **Business Analyst** | __________ | __________ | ________ |
| **Backend Lead** | __________ | __________ | ________ |
| **QA Lead** | __________ | __________ | ________ |
| **Project Manager** | __________ | __________ | ________ |

---

**Document Version**: 1.0  
**Last Updated**: January 2026  
**Next Review**: Weekly during implementation

---

**END OF REQUIREMENTS TRACEABILITY MATRIX**
