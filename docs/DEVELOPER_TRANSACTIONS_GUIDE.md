# Developer Transactions Guide - ZORDER_SET_ENTRY System

## Document Overview

**Purpose**: Complete list of SAP transactions required for development, testing, and maintenance  
**Audience**: Development Team, Basis Team, Authorization Administrators  
**System**: SAP NetWeaver 7.5+ with ISH-MED  
**Last Updated**: January 2026

---

## Table of Contents

1. [Essential Development Transactions](#essential-development-transactions)
2. [OData Service Development](#odata-service-development)
3. [ABAP Development](#abap-development)
4. [Frontend Development](#frontend-development)
5. [Database & Data Dictionary](#database--data-dictionary)
6. [Testing & Debugging](#testing--debugging)
7. [Transport Management](#transport-management)
8. [Authorization Management](#authorization-management)
9. [ISH-MED Specific Transactions](#ish-med-specific-transactions)
10. [Performance & Monitoring](#performance--monitoring)
11. [Recommended Authorization Roles](#recommended-authorization-roles)

---

## Essential Development Transactions

### Must-Have Access (Daily Use)

| Transaction | Description | Purpose in Project | Priority |
|-------------|-------------|-------------------|----------|
| **SE80** | Object Navigator | Main development IDE for all ABAP objects | 🔴 Critical |
| **SE38** | ABAP Editor | Create/edit ABAP reports and programs | 🔴 Critical |
| **SE24** | Class Builder | Develop ZCL_* classes (business logic) | 🔴 Critical |
| **SE11** | Data Dictionary | Create/maintain Z tables, structures, domains | 🔴 Critical |
| **SE09** | Transport Organizer | Manage transport requests | 🔴 Critical |
| **SE10** | Customizing Organizer | Extended transport management | 🟡 Important |

---

## OData Service Development

### Gateway Service Builder

| Transaction | Description | Usage | Access Level |
|-------------|-------------|-------|--------------|
| **SEGW** | Service Builder | Create and maintain ZORDERSET_ENTRY_SRV | 🔴 Critical |
| | | - Define entity types and entity sets | |
| | | - Create associations and navigation properties | |
| | | - Generate MPC and DPC classes | |
| | | - Define function imports | |
| | | - Configure service properties | |

**Key Activities in SEGW**:
```
1. Create/Edit Project: ZORDERSET_ENTRY
2. Define Data Model
   - Entity Types (MedicalOrder, PatientInfo, etc.)
   - Properties and key fields
   - Complex types
3. Generate Runtime Objects
   - MPC_EXT (Model Provider Class Extended)
   - DPC_EXT (Data Provider Class Extended)
4. Service Registration
5. Service Maintenance
```

### Gateway Service Administration

| Transaction | Description | Usage | Access Level |
|-------------|-------------|-------|--------------|
| **/IWFND/MAINT_SERVICE** | Activate/Maintain Services | Register ZORDERSET_ENTRY_SRV in Gateway | 🔴 Critical |
| | | - Add service to system alias | |
| | | - Configure ICF nodes | |
| | | - Set service properties | |
| **/IWFND/GW_CLIENT** | Gateway Client | Test OData service calls | 🔴 Critical |
| | | - Execute GET/POST/PUT/DELETE | |
| | | - Test with different parameters | |
| | | - Debug request/response | |
| **/IWFND/ERROR_LOG** | Error Log | View OData errors and exceptions | 🔴 Critical |
| | | - Troubleshoot failed requests | |
| | | - View stack traces | |
| **/IWBEP/REG_MODEL** | Model Registration | Register service models | 🟡 Important |
| **/IWBEP/REG_SERVICE** | Service Registration | Service configuration | 🟡 Important |

### ICF (Internet Communication Framework)

| Transaction | Description | Usage | Access Level |
|-------------|-------------|-------|--------------|
| **SICF** | HTTP Service Maintenance | Configure ICF nodes for OData service | 🟡 Important |
| | | - Activate service nodes | |
| | | - Configure security | |
| | | - Set authentication methods | |

**Critical ICF Nodes**:
```
/default_host/sap/opu/odata/sap/ZORDERSET_ENTRY_SRV
/default_host/sap/bc/ui5_ui5/sap/ (for Fiori app)
```

---

## ABAP Development

### Core ABAP Transactions

| Transaction | Description | Usage | Access Level |
|-------------|-------------|-------|--------------|
| **SE80** | Object Navigator | Main IDE for all development | 🔴 Critical |
| | | - Package: ZORDERSET_ENTRY | |
| | | - Class development | |
| | | - Function modules | |
| | | - Programs | |
| **SE24** | Class Builder | Develop business logic classes | 🔴 Critical |
| | | - ZCL_ZORDERSET_ENTRY_DPC_EXT | |
| | | - ZCL_ZORDERSET_ENTRY_MPC_EXT | |
| | | - ZCL_ORDERSET_API | |
| | | - ZCL_STDORD_API | |
| | | - ZCL_ISH_ORDER_API | |
| | | - ZCL_ISH_ORDER_UTIL | |
| | | - ZCL_MEDPH_ORDERSET_UTIL | |
| | | - ZCL_SH_ORDERSET | |
| **SE38** | ABAP Editor | Programs and reports | 🔴 Critical |
| **SE37** | Function Builder | Create/edit function modules | 🟡 Important |
| **SE41** | Menu Painter | Screen menus (rarely used in Fiori) | 🟢 Optional |
| **SE51** | Screen Painter | Screen design (rarely used in Fiori) | 🟢 Optional |

### Advanced ABAP Tools

| Transaction | Description | Usage | Access Level |
|-------------|-------------|-------|--------------|
| **SE91** | Message Maintenance | Create/maintain message classes | 🟡 Important |
| | | - Message class: ZMED_PH | |
| | | - Error messages for validation | |
| **SE93** | Transaction Code Maintenance | Create custom transactions | 🟢 Optional |
| **SMARTFORMS** | SmartForms Designer | PDF form generation | 🟡 Important |
| | | - Order forms | |
| | | - Standing order reports | |
| **SE71** | SAPScript Form | Legacy form development | 🟢 Optional |

---

## Frontend Development

### Fiori/UI5 Development

| Transaction | Description | Usage | Access Level |
|-------------|-------------|-------|--------------|
| **SE80** | Web Development | Edit Fiori app (BSP application) | 🔴 Critical |
| | | Package: ZORDERSET_ENTRY | |
| | | BSP: ZORDERSET_ENTRY | |
| **/UI5/THEME_DESIGNER** | Theme Designer | Custom theme development | 🟢 Optional |
| **SE80** → BSP | BSP Application | Manage Fiori launchpad tiles | 🟡 Important |
| **SICF** | HTTP Services | ICF node activation | 🟡 Important |

### Web IDE (if using SAP Web IDE)

| Tool | Description | Usage |
|------|-------------|-------|
| **SAP Web IDE Full-Stack** | Cloud-based IDE | Alternative to SE80 for UI5 development |
| **VS Code + UI5 Tooling** | Local development | Modern development setup |

**Note**: For this project, if using **on-premise ABAP repository**, use **SE80** for Fiori app maintenance.

---

## Database & Data Dictionary

### Data Dictionary Transactions

| Transaction | Description | Usage | Access Level |
|-------------|-------------|-------|--------------|
| **SE11** | Data Dictionary | Main transaction for database objects | 🔴 Critical |
| | | **Tables to Create/Maintain:** | |
| | | - ZISH_STDORD (Standing Orders) | |
| | | - ZISH_STDORD_MO (MO Items) | |
| | | - ZISH_STDORD_CO (CO Items) | |
| | | - ZISH_STDORD_PO (PO Items) | |
| | | - ZISH_DOCORD (Doctor Orders) | |
| | | - ZISH_DOCORD_MO | |
| | | - ZISH_DOCORD_CO | |
| | | - ZISH_DOCORD_PO | |
| | | - ZISH_REVORD (Review Orders) | |
| | | - ZISH_ORDSETM (Order Set Master) | |
| | | - ZISH_ORDSET_AUTH (Authorization) | |
| | | - ZISH_ORDSET_FAV (Favorites) | |
| | | - ZISH_ORDLOG (Audit Log) | |
| | | **Structures:** | |
| | | - Data structures for service interface | |
| | | **Domains:** | |
| | | - Custom domains for data types | |
| | | **Data Elements:** | |
| | | - Semantic definitions | |
| **SE14** | Database Utility | Adjust database tables | 🟡 Important |
| | | - Table adjustments after structure changes | |
| | | - Index creation | |
| **SE16** | Data Browser | View table contents (read-only) | 🔴 Critical |
| **SE16N** | General Table Display | Enhanced data browser | 🔴 Critical |
| | | - Test data verification | |
| | | - Debugging data issues | |
| **SM30** | Table Maintenance | Maintain customizing tables | 🟡 Important |
| **SM31** | Table Maintenance | Alternative to SM30 | 🟡 Important |

### Database Monitoring

| Transaction | Description | Usage | Access Level |
|-------------|-------------|-------|--------------|
| **ST04** | Database Performance | Monitor database performance | 🟢 Optional |
| **DB02** | Database Space | Check table sizes | 🟢 Optional |
| **SE38** → RSDU_ANALYSIS | Table Size Analysis | Analyze table growth | 🟢 Optional |

---

## Testing & Debugging

### Debugging Tools

| Transaction | Description | Usage | Access Level |
|-------------|-------------|-------|--------------|
| **/h** | Debugger Activation | Activate ABAP debugger | 🔴 Critical |
| | | Execute in command field before action | |
| **ST05** | SQL Trace | Trace SQL statements | 🔴 Critical |
| | | - Identify slow queries | |
| | | - Optimize database access | |
| **ST12** | Single Transaction Analysis | Performance analysis | 🟡 Important |
| **SAT** | Runtime Analysis | Code performance analysis | 🟡 Important |
| **/IWFND/ERROR_LOG** | Gateway Error Log | OData errors | 🔴 Critical |
| **ST22** | ABAP Dump Analysis | View short dumps | 🔴 Critical |
| | | - System errors | |
| | | - Runtime errors | |
| **SM21** | System Log | System messages | 🟡 Important |

### Unit Testing

| Transaction | Description | Usage | Access Level |
|-------------|-------------|-------|--------------|
| **SE80** → Test | ABAP Unit Tests | Write and execute unit tests | 🟡 Important |
| | | - Test business logic classes | |
| **SAUNIT_CLIENT_SETUP** | Unit Test Configuration | Configure test environment | 🟢 Optional |

### Integration Testing

| Transaction | Description | Usage | Access Level |
|-------------|-------------|-------|--------------|
| **/IWFND/GW_CLIENT** | Gateway Test Tool | Test OData operations | 🔴 Critical |
| | | - Test CRUD operations | |
| | | - Test function imports | |
| | | - Test deep entity creation | |
| **SU01** | User Maintenance | Create test users | 🟡 Important |
| **PFCG** | Role Maintenance | Create test roles | 🟡 Important |

---

## Transport Management

### Transport Transactions

| Transaction | Description | Usage | Access Level |
|-------------|-------------|-------|--------------|
| **SE09** | Transport Organizer | Main transport management | 🔴 Critical |
| | | - Create transport requests | |
| | | - Add objects to transport | |
| | | - Release transports | |
| **SE10** | Customizing Organizer | Extended transport view | 🔴 Critical |
| | | - View all transports | |
| | | - Manage task assignments | |
| **STMS** | Transport Management System | Transport configuration | 🟡 Important |
| | | - Monitor transport imports | |
| | | - Configure transport routes | |
| **SE03** | Transport Utilities | Transport analysis tools | 🟢 Optional |
| **SCU0** | Customizing Cross-System Viewer | Compare customizing | 🟢 Optional |

### Transport Best Practices

```
1. Naming Convention:
   - Development: SIDK9xxxxx
   - Workbench: SIDK9xxxxx
   - Customizing: SIDX9xxxxx

2. Object Categories:
   - Z Tables: SE11 objects
   - Z Classes: SE24 objects
   - OData Service: SEGW project
   - BSP Application: SE80 BSP

3. Release Order:
   - Tasks first
   - Then Request
   - Verify in QA before PROD
```

---

## Authorization Management

### Authorization Transactions

| Transaction | Description | Usage | Access Level |
|-------------|-------------|-------|--------------|
| **PFCG** | Role Maintenance | Create and maintain roles | 🟡 Important |
| | | - Developer role | |
| | | - Physician role | |
| | | - Nurse role | |
| **SU01** | User Maintenance | Create/maintain users | 🟡 Important |
| **SU53** | Authorization Check | Check failed authorizations | 🔴 Critical |
| | | - Debugging access issues | |
| **SU24** | Authorization Default Values | Maintain auth object proposals | 🟢 Optional |
| **SU25** | Post-Installation Authorization | After upgrade activities | 🟢 Optional |
| **SUIM** | User Information System | User and auth reporting | 🟡 Important |

### Custom Authorization Objects

| Object | Description | Usage |
|--------|-------------|-------|
| **Z_ORD_TYPE** | Order Type Authorization | Control which order types user can create |
| **Z_ORD_OU** | Organizational Unit Access | Restrict by department/OU |
| **Z_ORD_ACTION** | Order Actions | Create, Review, Cancel, Modify |
| **Z_ORD_DRUG** | Drug Access | Restrict controlled substances |

**Transaction to Create**: SU21 (Authorization Objects)

---

## ISH-MED Specific Transactions

### Hospital Information System Transactions

| Transaction | Description | Usage | Access Level |
|-------------|-------------|-------|--------------|
| **N1OMM** | Medication Order Management | ISH-MED medication orders | 🟡 Important |
| | | - View existing orders | |
| | | - Understand order structure | |
| **N1CP** | Pharmacy Verification | Pharmacy processes | 🟢 Optional |
| **N1CA** | Medication Administration | Nursing administration | 🟢 Optional |
| **N1INST** | Installation | ISH-MED configuration | 🟢 Optional |

### ISH Master Data

| Transaction | Description | Usage | Access Level |
|-------------|-------------|-------|--------------|
| **N1MDF** | Drug Formulary Maintenance | Maintain drug master | 🟡 Important |
| | | - N1FORMULARY table | |
| | | - Drug properties | |
| | | - Dosage forms | |
| **N1MOT** | Order Type Maintenance | TN1OTYPE customizing | 🟡 Important |
| **N1MRT** | Route Maintenance | TN1ROUTE customizing | 🟡 Important |

---

## Performance & Monitoring

### Performance Analysis

| Transaction | Description | Usage | Access Level |
|-------------|-------------|-------|--------------|
| **ST05** | SQL Trace | Database performance analysis | 🔴 Critical |
| | | - Identify expensive queries | |
| | | - Optimize SELECT statements | |
| **ST12** | Single Transaction Analysis | End-to-end performance | 🟡 Important |
| **SAT** | Runtime Analysis | ABAP code performance | 🟡 Important |
| **SE30** | Runtime Analysis (Legacy) | Older performance tool | 🟢 Optional |
| **ST04** | Database Performance | DB statistics | 🟢 Optional |
| **ST03N** | Workload Analysis | System workload | 🟢 Optional |

### Monitoring Transactions

| Transaction | Description | Usage | Access Level |
|-------------|-------------|-------|--------------|
| **SM21** | System Log | System messages and errors | 🟡 Important |
| **SM37** | Job Overview | Background job monitoring | 🟡 Important |
| **SM50** | Process Overview | Active work processes | 🟢 Optional |
| **SM51** | Server Overview | Application server list | 🟢 Optional |
| **AL08** | Users Logged On | Current user sessions | 🟢 Optional |
| **ST22** | Dump Analysis | Runtime errors | 🔴 Critical |
| **/IWFND/ERROR_LOG** | Gateway Error Log | OData errors | 🔴 Critical |
| **/IWFND/TRACES** | Gateway Traces | Detailed trace analysis | 🟡 Important |

---

## Recommended Authorization Roles

### Developer Role (Z_ORDERSET_DEVELOPER)

**Core Transactions**:
```
✓ SE80 - Object Navigator (Full)
✓ SE38 - ABAP Editor (Full)
✓ SE24 - Class Builder (Full)
✓ SE11 - Data Dictionary (Full)
✓ SE09/SE10 - Transport Organizer (Full)
✓ SEGW - Service Builder (Full)
✓ /IWFND/MAINT_SERVICE - Service Maintenance (Full)
✓ /IWFND/GW_CLIENT - Gateway Client (Full)
✓ /IWFND/ERROR_LOG - Error Log (Display)
✓ SE16N - Data Browser (Display/Debug)
✓ ST05 - SQL Trace (Full)
✓ ST22 - Dump Analysis (Display)
✓ SU53 - Auth Check (Display)
```

**Authorization Objects**:
```
S_DEVELOP - Development authorization
S_TABU_DIS - Table display
S_TABU_NAM - Table by name (Z*)
S_TRANSPRT - Transport organization
/IWBEP/* - Gateway development
/IWFND/* - Gateway runtime
```

### Tester Role (Z_ORDERSET_TESTER)

**Core Transactions**:
```
✓ /IWFND/GW_CLIENT - Test OData service
✓ SE16N - View data
✓ SU53 - Check authorizations
✓ /IWFND/ERROR_LOG - View errors
✓ ST22 - View dumps
```

**Plus Application Authorizations**:
```
✓ Z_ORD_TYPE - All order types (Test)
✓ Z_ORD_OU - Multiple OUs (Test)
✓ Z_ORD_ACTION - All actions
```

### Basis Administrator Role (Z_ORDERSET_BASIS)

**Core Transactions**:
```
✓ STMS - Transport management
✓ SICF - ICF services
✓ PFCG - Role maintenance
✓ SU01 - User maintenance
✓ SM21/SM37/SM50 - Monitoring
✓ ST04 - Database
✓ /IWFND/MAINT_SERVICE - Service activation
```

---

## Quick Reference by Activity

### 1. Creating New OData Entity Set

**Transactions Needed**:
1. **SEGW** - Add entity type and entity set
2. **SE24** - Implement DPC_EXT methods
3. **SE11** - Create database table if needed
4. **SE09** - Create transport
5. **/IWFND/MAINT_SERVICE** - Re-register service
6. **/IWFND/GW_CLIENT** - Test

### 2. Adding New Business Logic Class

**Transactions Needed**:
1. **SE24** or **SE80** - Create class
2. **SE91** - Create message class if needed
3. **SE09** - Add to transport
4. **/h** + Execute - Debug
5. **ST05** - Performance check

### 3. Creating Custom Z Table

**Transactions Needed**:
1. **SE11** - Create table structure
2. **SE11** - Create domains and data elements
3. **SE14** - Activate and adjust database
4. **SE09** - Add to transport
5. **SE16N** - Verify data

### 4. Debugging OData Issue

**Transactions Needed**:
1. **/IWFND/ERROR_LOG** - Check errors
2. **/IWFND/GW_CLIENT** - Reproduce issue
3. **SE24** - Open DPC_EXT class
4. **/h** - Set breakpoint
5. **ST05** - SQL trace if performance issue

### 5. Creating PDF Form

**Transactions Needed**:
1. **SMARTFORMS** - Design form
2. **SE37** - Create function module
3. **SE38** - Test program
4. **SE09** - Transport

### 6. Creating Authorization Object

**Transactions Needed**:
1. **SU21** - Create object
2. **PFCG** - Add to role
3. **SU01** - Assign role to user
4. **SU53** - Test authorization

---

## Environment-Specific Access

### Development (DEV)

**Required Access**:
- ✅ All development transactions (Full authorization)
- ✅ Transport creation
- ✅ Table maintenance
- ✅ Debugging

### Quality (QA)

**Required Access**:
- ✅ Display transactions (Read-only)
- ✅ Testing transactions
- ✅ Debugging (limited)
- ❌ No transport creation
- ❌ No table structure changes

### Production (PRD)

**Required Access**:
- ⚠️ Emergency changes only
- ✅ Monitoring transactions
- ✅ Error log viewing
- ❌ No development tools
- ❌ No debugging (except emergency)

---

## Access Request Template

### For New Developer

```
Subject: SAP Access Request - ZORDER_SET_ENTRY Developer

User: [Username]
System: [DEV/QA]

Required Role: Z_ORDERSET_DEVELOPER

Transactions:
- Development: SE80, SE24, SE38, SE11, SEGW
- Gateway: /IWFND/*, /IWBEP/*
- Transport: SE09, SE10
- Testing: /IWFND/GW_CLIENT, ST05, ST22
- Data: SE16N, SE16

Authorization Objects:
- S_DEVELOP (Full)
- S_TRANSPRT (Full)
- /IWFND/* (Full)
- S_TABU_DIS for Z* tables
- ISH-MED read access (N1* tables)

Justification: Developer for Order Set Entry project

Duration: [Project duration]
```

### For Tester

```
Subject: SAP Access Request - ZORDER_SET_ENTRY Tester

User: [Username]
System: [QA]

Required Role: Z_ORDERSET_TESTER

Transactions:
- Testing: /IWFND/GW_CLIENT
- Display: SE16N, /IWFND/ERROR_LOG
- Debug: SU53, ST22

Application Access:
- Fiori App: ZORDERSET_ENTRY
- OData Service: ZORDERSET_ENTRY_SRV
- All order types (test data)
- Multiple OUs for testing

Duration: [Testing phase duration]
```

---

## Common Issues & Solutions

### Issue 1: "No Authorization for SEGW"

**Solution**:
```
Required Auth Objects:
- S_DEVELOP: OBJTYPE = 'IWSV', ACTVT = '01,02,03'
- S_TRANSPRT: ACTVT = '01,02'
Request from Basis team via PFCG role assignment
```

### Issue 2: "Cannot Test in /IWFND/GW_CLIENT"

**Solution**:
```
Required Auth Objects:
- /IWFND/RT_GW_USER
- Service authorization: /IWBEP/SER_*
Check with: SU53 after failed attempt
```

### Issue 3: "Cannot Create Transport Request"

**Solution**:
```
Required Auth Objects:
- S_TRANSPRT: TTYPE = 'K', ACTVT = '01'
- S_DEVELOP: DEVCLASS = 'Z*', ACTVT = '01'
```

### Issue 4: "Cannot Display Z Tables in SE16"

**Solution**:
```
Required Auth Objects:
- S_TABU_DIS: DICBERCLS = 'SS', ACTVT = '03'
- S_TABU_NAM: TABLE = 'Z*', ACTVT = '03'
```

---

## Critical Path for New Developer Setup

### Day 1: Basic Access
1. ✅ SAP Login (SU01)
2. ✅ SE80 - Object Navigator
3. ✅ SE38 - ABAP Editor
4. ✅ SE24 - Class Builder
5. ✅ SE11 - Data Dictionary
6. ✅ SE16N - Data Browser

### Day 2: OData Development
1. ✅ SEGW - Service Builder
2. ✅ /IWFND/MAINT_SERVICE
3. ✅ /IWFND/GW_CLIENT
4. ✅ /IWFND/ERROR_LOG
5. ✅ SICF - ICF nodes

### Day 3: Testing & Debug
1. ✅ /h - Debugger
2. ✅ ST05 - SQL Trace
3. ✅ ST22 - Dump Analysis
4. ✅ SU53 - Auth Check

### Day 4: Transport & Deployment
1. ✅ SE09 - Transport Organizer
2. ✅ SE10 - Customizing Organizer
3. ✅ STMS - Transport Management

---

## Checklist for Authorization Administrator

### Pre-Development Phase
- [ ] Create developer role (Z_ORDERSET_DEVELOPER)
- [ ] Create tester role (Z_ORDERSET_TESTER)
- [ ] Create package in DEV (ZORDERSET_ENTRY)
- [ ] Set up transport layer
- [ ] Configure ICF services
- [ ] Create test users

### Development Phase
- [ ] Assign developer roles to team
- [ ] Grant SE80/SE24/SE11 access
- [ ] Grant SEGW access
- [ ] Grant Gateway admin access (/IWFND/*)
- [ ] Grant transport creation (SE09)
- [ ] Grant debug authorization (/h)

### Testing Phase
- [ ] Assign tester roles
- [ ] Grant /IWFND/GW_CLIENT access
- [ ] Grant application-specific auth objects
- [ ] Set up test data access (SE16N)

### Production Support
- [ ] Create production support role (limited)
- [ ] Grant monitoring transactions only
- [ ] Grant error log viewing
- [ ] Document emergency change process

---

## Summary of Most Used Transactions (Top 20)

| Rank | Transaction | Description | Daily Use |
|------|-------------|-------------|-----------|
| 1 | **SE80** | Object Navigator | ⭐⭐⭐⭐⭐ |
| 2 | **SE24** | Class Builder | ⭐⭐⭐⭐⭐ |
| 3 | **SEGW** | Service Builder | ⭐⭐⭐⭐⭐ |
| 4 | **/IWFND/GW_CLIENT** | Gateway Test | ⭐⭐⭐⭐⭐ |
| 5 | **SE11** | Data Dictionary | ⭐⭐⭐⭐ |
| 6 | **SE09** | Transport Organizer | ⭐⭐⭐⭐ |
| 7 | **SE16N** | Data Browser | ⭐⭐⭐⭐ |
| 8 | **/IWFND/ERROR_LOG** | Error Log | ⭐⭐⭐⭐ |
| 9 | **ST22** | Dump Analysis | ⭐⭐⭐ |
| 10 | **ST05** | SQL Trace | ⭐⭐⭐ |
| 11 | **SE38** | ABAP Editor | ⭐⭐⭐ |
| 12 | **/h** | Debugger | ⭐⭐⭐ |
| 13 | **SU53** | Auth Check | ⭐⭐⭐ |
| 14 | **SM21** | System Log | ⭐⭐ |
| 15 | **PFCG** | Role Maintenance | ⭐⭐ |
| 16 | **/IWFND/MAINT_SERVICE** | Service Maintenance | ⭐⭐ |
| 17 | **SE37** | Function Builder | ⭐⭐ |
| 18 | **SE91** | Message Maintenance | ⭐⭐ |
| 19 | **SICF** | ICF Services | ⭐ |
| 20 | **SMARTFORMS** | Form Designer | ⭐ |

---

## Contact & Support

### Basis Team
- **System Access**: Contact SAP Basis team
- **Transport Issues**: STMS administration
- **Performance Issues**: Basis performance team

### Security Team
- **Authorization Roles**: PFCG role assignment
- **User Creation**: SU01 user management
- **Auth Objects**: Custom object creation (SU21)

### Application Team
- **Functional Requirements**: Business analysts
- **ISH-MED Configuration**: ISH-MED team
- **Testing Support**: QA team

---

**Document Version**: 1.0  
**Last Updated**: January 2026  
**Maintained By**: Development Team Lead  
**Review Frequency**: Quarterly or with major changes

---

## Quick Command Reference

### Activate Debugger
```
/h  (in command field, then execute transaction)
```

### Check User Authorization
```
SU53 (immediately after authorization error)
```

### Clear OData Cache
```
/IWFND/MAINT_SERVICE → Select Service → Clear Cache
```

### Regenerate OData Service
```
SEGW → Select Project → Generate → Generate Runtime Objects
```

### View Last Error
```
/IWFND/ERROR_LOG → Sort by Timestamp
```

### SQL Trace
```
ST05 → Activate Trace → Execute Transaction → Deactivate → Display Trace
```

---

**End of Developer Transactions Guide**
