# Performance Optimization Guide

> **Optimizing ZORDERSET_ENTRY_SRV for Scale and Speed**  
> **Version**: 1.0  
> **Last Updated**: January 19, 2026

[← Back to Index](00_INDEX.md)

---

## 📋 Table of Contents

1. [Current Performance Baseline](#current-performance-baseline)
2. [Critical Bottlenecks](#critical-bottlenecks)
3. [Immediate Optimizations](#immediate-optimizations)
4. [Database Optimization](#database-optimization)
5. [Caching Strategies](#caching-strategies)
6. [Query Optimization](#query-optimization)
7. [Frontend Optimization](#frontend-optimization)
8. [Monitoring and Profiling](#monitoring-and-profiling)
9. [Scalability Considerations](#scalability-considerations)
10. [Performance Testing](#performance-testing)

---

## 📊 Current Performance Baseline

### Response Time Metrics (Production)

| Operation | Avg Response | 95th Percentile | 99th Percentile | Target | Status |
|-----------|--------------|-----------------|-----------------|--------|--------|
| **PatientInfoSet** | 450ms | 820ms | 1,200ms | 200ms | 🔴 |
| **Drug Search** | 1,200ms | 2,100ms | 3,500ms | 500ms | 🔴 |
| **MO Calculation** | 350ms | 580ms | 950ms | 300ms | 🟡 |
| **Order Set Load** | 2,100ms | 3,800ms | 5,200ms | 1,000ms | 🔴 |
| **Order Submission** | 800ms | 1,400ms | 2,100ms | 600ms | 🟡 |
| **PDF Generation** | 1,500ms | 2,200ms | 3,100ms | 1,200ms | 🟡 |

### System Load Characteristics

```
Daily Active Users: 450-650
Peak Concurrent Users: 85-120
Peak Hours: 08:00-11:00, 14:00-16:00
Average Requests/Hour: 4,500
Peak Requests/Hour: 8,200
Database Queries/Hour: 28,000
Average Query Time: 45ms
```

### Resource Utilization

| Resource | Current Usage | Capacity | Status |
|----------|---------------|----------|--------|
| Application Server CPU | 65% | 100% | 🟡 |
| Application Server Memory | 72% | 96GB | 🟡 |
| Database CPU | 48% | 100% | 🟢 |
| Database Memory | 56% | 256GB | 🟢 |
| Network Bandwidth | 35% | 10Gbps | 🟢 |

---

## 🔴 Critical Bottlenecks

### 1. **Drug Search Performance** 🔥 HIGHEST PRIORITY

**Problem**: Fuzzy search takes 1.2 seconds on average

**Root Causes**:
```
1. Full table scan on N1FORMULARY (45,000+ records)
2. In-memory string comparison for fuzzy matching
3. No result caching
4. Multiple template group queries
5. Sequential filtering logic
```

**Impact**:
- User frustration during order entry
- Abandoned search sessions
- 28% of all performance complaints

**Solution Architecture**:

```abap
" Current Implementation (Slow)
METHOD search_drug.
  " 1. Get ALL drugs (45,000 records)
  SELECT * FROM n1formulary INTO TABLE @lt_all_drugs.
  
  " 2. Loop and calculate similarity
  LOOP AT lt_all_drugs INTO ls_drug.
    lv_score = calculate_levenshtein( 
      iv_search_term, 
      ls_drug-drugname 
    ).
    IF lv_score >= 0.7.
      APPEND ls_drug TO lt_results.
    ENDIF.
  ENDLOOP.
  
  " 3. Filter by template groups
  LOOP AT lt_results INTO ls_result.
    SELECT SINGLE * FROM template_groups...
    " More logic
  ENDLOOP.
ENDMETHOD.

" Optimized Implementation (Fast)
METHOD search_drug_optimized.
  
  " 1. Use indexed search with LIKE (much faster)
  DATA(lv_search_pattern) = |{ iv_search_term }%|.
  
  SELECT * FROM n1formulary
    INTO TABLE @DATA(lt_initial)
    UP TO 200 ROWS
    WHERE drugname LIKE @lv_search_pattern
       OR drugid LIKE @lv_search_pattern
    ORDER BY drugname.
  
  " 2. Use cached template groups
  DATA(lt_templates) = zcl_cache_mgr=>get_template_groups( ).
  
  " 3. Join results (no loops)
  SELECT f~*, t~tpgid, t~tpid
    FROM @lt_initial AS f
    LEFT OUTER JOIN @lt_templates AS t
      ON f~drugid = t~drugid
    INTO TABLE @lt_results.
  
  " 4. Apply fuzzy matching only on top results
  IF lines( lt_results ) < 10.
    " Fall back to fuzzy search with limited scope
    me->fuzzy_search_fallback( 
      EXPORTING iv_search_term = iv_search_term
      CHANGING ct_results = lt_results 
    ).
  ENDIF.
  
ENDMETHOD.
```

**Expected Improvement**: 1,200ms → 350ms (71% faster)

---

### 2. **Order Set Loading** 🔥 HIGH PRIORITY

**Problem**: Takes 2.1 seconds to load order set with calculations

**Root Causes**:
```
1. Multiple database roundtrips (15-20 per order set)
2. Sequential calculation of each drug
3. No parallel processing
4. Repeated formulary lookups
5. Complex nested SELECT statements
```

**Current Flow**:
```
Load Order Set (2,100ms total)
├── Get order set header (150ms)
├── Get folders (80ms)
├── For each MO item:
│   ├── Get drug info (120ms) × 8 items = 960ms
│   ├── Calculate dosage (45ms) × 8 items = 360ms
│   └── Get infusion components (90ms) × 3 items = 270ms
├── For each CO item:
│   └── Get service info (65ms) × 5 items = 325ms
└── Authorization check (55ms)
```

**Optimized Flow**:
```
Load Order Set (850ms total)
├── Get complete order set (1 SELECT with JOINs) (280ms)
├── Bulk drug info from cache (120ms)
├── Parallel calculation of all MOs (220ms)
├── Bulk infusion lookup (140ms)
├── Bulk service lookup (90ms)
└── Authorization check (50ms - cached)
```

**Implementation**:

```abap
" Optimized method
METHOD get_ordset_calculated_fast.
  
  " 1. Single query with all data
  SELECT h~*, f~*, co~*, mo~*, po~*, inf~*
    FROM zish_ordsetm AS h
    LEFT OUTER JOIN zish_ordsetm_fld AS f
      ON h~orderset_id = f~orderset_id
    LEFT OUTER JOIN zish_ordsetm_co AS co
      ON h~orderset_id = co~orderset_id
    LEFT OUTER JOIN zish_ordsetm_mo AS mo
      ON h~orderset_id = mo~orderset_id
    LEFT OUTER JOIN zish_ordsetm_po AS po
      ON h~orderset_id = po~orderset_id
    LEFT OUTER JOIN zish_ordsetm_inf AS inf
      ON mo~orderset_id = inf~orderset_id
      AND mo~item_no = inf~item_no
    WHERE h~orderset_id = @iv_orderset_id
      AND h~orderset_version = @iv_version
    INTO TABLE @DATA(lt_complete_ordset).
  
  " 2. Bulk get drug information from cache
  DATA(lt_drugids) = VALUE ty_t_drugid(
    FOR <mo> IN lt_complete_ordset WHERE ( mo-drugid IS NOT INITIAL )
    ( <mo>-drugid )
  ).
  
  DATA(lt_drug_info) = zcl_cache_mgr=>get_bulk_drug_info( lt_drugids ).
  
  " 3. Calculate all MOs in parallel (if ABAP 7.5+)
  DATA(lt_mo_calculated) = VALUE ty_t_mo_calculated(
    FOR <mo> IN lt_complete_ordset
    ( calculate_single_mo(
        is_mo = <mo>
        is_drug_info = lt_drug_info[ drugid = <mo>-drugid ]
        is_patient = is_patient_context
      ) )
  ).
  
  " 4. Assemble result
  es_ordset_complete = assemble_ordset_result(
    it_raw_data = lt_complete_ordset
    it_calculated_mo = lt_mo_calculated
  ).
  
ENDMETHOD.
```

**Expected Improvement**: 2,100ms → 850ms (60% faster)

---

### 3. **Patient Info Retrieval** 🟡 MEDIUM PRIORITY

**Problem**: 450ms average to load patient information

**Root Causes**:
```
1. Sequential function module calls (8 different FMs)
2. Multiple table lookups
3. BMI/BSA calculation not cached
4. Allergy retrieval includes full history
5. Photo loading in same call
```

**Optimization Strategy**:

```abap
METHOD get_patient_info_optimized.
  
  " 1. Parallel data retrieval using RFC
  DATA: lt_tasks TYPE ty_t_task_info.
  
  " Start parallel tasks
  CALL FUNCTION 'GET_PATIENT_HEADER'
    STARTING NEW TASK 'TASK1'
    CALLING get_task_result ON END OF TASK
    EXPORTING iv_patnr = iv_patnr.
  
  APPEND VALUE #( task_name = 'TASK1' data_type = 'HEADER' ) TO lt_tasks.
  
  CALL FUNCTION 'GET_PATIENT_ALLERGIES'
    STARTING NEW TASK 'TASK2'
    CALLING get_task_result ON END OF TASK
    EXPORTING iv_patnr = iv_patnr.
  
  APPEND VALUE #( task_name = 'TASK2' data_type = 'ALLERGY' ) TO lt_tasks.
  
  " ... more parallel calls
  
  " 2. Wait for all tasks
  WAIT UNTIL all_tasks_complete( lt_tasks ).
  
  " 3. Assemble result
  es_patient_info = assemble_patient_info( lt_tasks ).
  
ENDMETHOD.
```

**Lazy Loading Pattern**:

```javascript
// Frontend - load photo separately
var oModel = this.getModel();

// 1. Load patient info (fast)
oModel.read("/PatientInfoSet(...)", {
    success: function(oData) {
        this.getView().setModel(new JSONModel(oData), "patient");
        
        // 2. Load photo asynchronously (slower, non-blocking)
        setTimeout(function() {
            var sPhotoUrl = oModel.createKey("/PatientInfoSet", {
                Patnr: oData.Patnr,
                Einri: oData.Einri,
                Falnr: oData.Falnr
            }) + "/$value";
            
            this.byId("patientPhoto").setSrc(sPhotoUrl);
        }.bind(this), 100);
    }.bind(this)
});
```

**Expected Improvement**: 450ms → 200ms (56% faster)

---

## 🚀 Immediate Optimizations (Quick Wins)

### 1. **Implement Result Caching** ⏱️ 2 days

**What to Cache**:
```
High-Value Candidates:
├── Drug Formulary (N1FORMULARY) - 45,000 records
│   Cache Duration: 30 minutes
│   Expected Hit Rate: 85%
│   Impact: -40% database queries
│
├── Administration Routes (TN1ROUTE) - 150 records
│   Cache Duration: 60 minutes
│   Expected Hit Rate: 95%
│   Impact: -15% database queries
│
├── Cycle Codes (N1STZT) - 80 records
│   Cache Duration: 60 minutes
│   Expected Hit Rate: 90%
│   Impact: -10% database queries
│
├── Physician Information - ~500 active physicians
│   Cache Duration: 15 minutes
│   Expected Hit Rate: 80%
│   Impact: -8% database queries
│
└── Template Groups - ~2,000 templates
    Cache Duration: 30 minutes
    Expected Hit Rate: 75%
    Impact: -12% database queries

Total Expected Reduction: 40-45% fewer database queries
Performance Improvement: 25-35% faster response times
```

**Implementation**:

```abap
CLASS zcl_ordset_cache_manager DEFINITION
  PUBLIC
  FINAL
  CREATE PRIVATE.

  PUBLIC SECTION.
    CLASS-METHODS:
      get_instance
        RETURNING VALUE(ro_instance) TYPE REF TO zcl_ordset_cache_manager,
      
      " Cache getters with automatic refresh
      get_formulary
        IMPORTING
          iv_drugid      TYPE n1me_drugid
        RETURNING
          VALUE(rs_form) TYPE n1formulary,
      
      get_formulary_bulk
        IMPORTING
          it_drugids     TYPE ty_t_drugid
        RETURNING
          VALUE(rt_form) TYPE ty_t_formulary,
      
      get_admin_routes
        RETURNING
          VALUE(rt_routes) TYPE ty_t_admin_routes,
      
      get_physician_info
        IMPORTING
          iv_physician_id TYPE zde_physician_id
        RETURNING
          VALUE(rs_physician) TYPE ty_physician_info,
      
      " Cache management
      refresh_cache
        IMPORTING
          iv_cache_type TYPE string OPTIONAL,
      
      clear_all_caches,
      
      get_cache_statistics
        RETURNING
          VALUE(rt_stats) TYPE ty_t_cache_stats.

  PRIVATE SECTION.
    CLASS-DATA: go_instance TYPE REF TO zcl_ordset_cache_manager.
    
    DATA:
      " Cache tables
      mt_formulary_cache TYPE HASHED TABLE OF n1formulary
                          WITH UNIQUE KEY drugid,
      mt_route_cache    TYPE STANDARD TABLE OF ty_admin_route,
      mt_physician_cache TYPE HASHED TABLE OF ty_physician_info
                          WITH UNIQUE KEY physician_id,
      
      " Cache metadata
      mt_cache_timestamps TYPE ty_t_cache_timestamp,
      mt_cache_stats      TYPE ty_t_cache_stats.
    
    CONSTANTS:
      gc_formulary_validity TYPE i VALUE 1800,  " 30 min
      gc_route_validity     TYPE i VALUE 3600,  " 60 min
      gc_physician_validity TYPE i VALUE 900.   " 15 min
    
    METHODS:
      is_cache_valid
        IMPORTING
          iv_cache_type        TYPE string
        RETURNING
          VALUE(rv_is_valid)   TYPE abap_bool,
      
      refresh_formulary_cache,
      refresh_route_cache,
      refresh_physician_cache,
      
      update_cache_stats
        IMPORTING
          iv_cache_type TYPE string
          iv_hit        TYPE abap_bool.

ENDCLASS.

CLASS zcl_ordset_cache_manager IMPLEMENTATION.

  METHOD get_formulary.
    
    " Check cache validity
    IF NOT is_cache_valid( 'FORMULARY' ).
      refresh_formulary_cache( ).
    ENDIF.
    
    " Try to get from cache
    TRY.
        rs_form = mt_formulary_cache[ drugid = iv_drugid ].
        update_cache_stats( iv_cache_type = 'FORMULARY' iv_hit = abap_true ).
        
      CATCH cx_sy_itab_line_not_found.
        " Cache miss - get from database
        SELECT SINGLE *
          FROM n1formulary
          INTO @rs_form
          WHERE drugid = @iv_drugid.
        
        IF sy-subrc = 0.
          " Add to cache
          INSERT rs_form INTO TABLE mt_formulary_cache.
        ENDIF.
        
        update_cache_stats( iv_cache_type = 'FORMULARY' iv_hit = abap_false ).
    ENDTRY.
    
  ENDMETHOD.

  METHOD get_formulary_bulk.
    
    " Bulk retrieval optimization
    DATA: lt_missing_ids TYPE ty_t_drugid.
    
    " Check cache validity
    IF NOT is_cache_valid( 'FORMULARY' ).
      refresh_formulary_cache( ).
    ENDIF.
    
    " Try to get all from cache first
    LOOP AT it_drugids INTO DATA(lv_drugid).
      TRY.
          APPEND mt_formulary_cache[ drugid = lv_drugid ] TO rt_form.
        CATCH cx_sy_itab_line_not_found.
          APPEND lv_drugid TO lt_missing_ids.
      ENDTRY.
    ENDLOOP.
    
    " Fetch missing from database in one query
    IF lt_missing_ids IS NOT INITIAL.
      SELECT *
        FROM n1formulary
        INTO TABLE @DATA(lt_missing_form)
        FOR ALL ENTRIES IN @lt_missing_ids
        WHERE drugid = @lt_missing_ids-table_line.
      
      " Add to cache and result
      LOOP AT lt_missing_form INTO DATA(ls_form).
        INSERT ls_form INTO TABLE mt_formulary_cache.
        APPEND ls_form TO rt_form.
      ENDLOOP.
    ENDIF.
    
  ENDMETHOD.

  METHOD refresh_formulary_cache.
    
    " Load all active formulary data
    SELECT *
      FROM n1formulary
      INTO TABLE @mt_formulary_cache
      WHERE loekz = ''.  " Not deleted
    
    " Update timestamp
    GET TIME STAMP FIELD DATA(lv_timestamp).
    mt_cache_timestamps[ cache_type = 'FORMULARY' ]-timestamp = lv_timestamp.
    
  ENDMETHOD.

  METHOD is_cache_valid.
    
    GET TIME STAMP FIELD DATA(lv_current_ts).
    
    TRY.
        DATA(lv_cache_ts) = mt_cache_timestamps[ cache_type = iv_cache_type ]-timestamp.
        
        DATA(lv_age) = lv_current_ts - lv_cache_ts.
        
        CASE iv_cache_type.
          WHEN 'FORMULARY'.
            rv_is_valid = COND #( WHEN lv_age < gc_formulary_validity THEN abap_true ).
          WHEN 'ROUTE'.
            rv_is_valid = COND #( WHEN lv_age < gc_route_validity THEN abap_true ).
          WHEN 'PHYSICIAN'.
            rv_is_valid = COND #( WHEN lv_age < gc_physician_validity THEN abap_true ).
        ENDCASE.
        
      CATCH cx_sy_itab_line_not_found.
        rv_is_valid = abap_false.
    ENDTRY.
    
  ENDMETHOD.

  METHOD get_cache_statistics.
    rt_stats = mt_cache_stats.
  ENDMETHOD.

ENDCLASS.
```

**Usage in DPC_EXT**:

```abap
METHOD druginfoset_get_entity.
  
  " Old: Direct database call
  " SELECT SINGLE * FROM n1formulary WHERE drugid = @iv_drugid.
  
  " New: Use cache
  DATA(ls_formulary) = zcl_ordset_cache_manager=>get_instance( )->get_formulary(
    iv_drugid = iv_drugid
  ).
  
  " For bulk operations
  DATA(lt_formulary) = zcl_ordset_cache_manager=>get_instance( )->get_formulary_bulk(
    it_drugids = lt_drugids
  ).
  
ENDMETHOD.
```

**Expected ROI**:
- Implementation: 2 days
- Performance Improvement: 25-35%
- Database Load Reduction: 40-45%
- Payback Period: 1 week

---

### 2. **Implement Pagination** ⏱️ 1 day

**Current Problem**:
```
Drug Search: Returns up to 500 results (all loaded at once)
├── Network transfer: 350KB
├── Frontend rendering: 1,200ms
├── Memory usage: High
└── User scrolls through only 10-15 results

Order History: Loads all orders for date range
├── Can be 200+ orders
├── UI freezes during load
└── Most users view only recent 5-10
```

**Solution**:

```abap
METHOD mohelpdrugnamese_get_entityset.
  
  " Get pagination parameters from OData request
  DATA(lv_top) = is_paging-top.        " Number of records to return
  DATA(lv_skip) = is_paging-skip.      " Number of records to skip
  
  " Set defaults if not provided
  IF lv_top IS INITIAL.
    lv_top = 50.  " Default page size
  ENDIF.
  
  IF lv_top > 100.
    lv_top = 100.  " Max page size
  ENDIF.
  
  " Perform search with pagination
  zcl_sh_orderset=>search_drg(
    EXPORTING
      iv_text = iv_search_string
      iv_top  = lv_top
      iv_skip = lv_skip
    IMPORTING
      et_drg  = DATA(lt_results)
      ev_total_count = DATA(lv_total)
  ).
  
  " Set inline count if requested
  IF is_paging-inlinecount IS NOT INITIAL.
    es_response_context-count = lv_total.
  ENDIF.
  
  et_entityset = lt_results.
  
ENDMETHOD.
```

**Frontend Implementation**:

```javascript
// Growing list pattern
this.getView().byId("drugList").attachUpdateFinished(function() {
    this.setBusy(false);
});

// Enable growing feature in XML view
<List
    id="drugList"
    items="{
        path: '/MOHelpDrugNameSet',
        parameters: {
            $top: 50,
            $inlinecount: 'allpages'
        }
    }"
    growing="true"
    growingThreshold="50"
    growingScrollToLoad="true">
    <ObjectListItem
        title="{DrugName}"
        number="{DrugId}" />
</List>
```

**Expected Benefits**:
- Initial load time: 1,200ms → 300ms (75% faster)
- Network transfer: 350KB → 45KB (87% less)
- Memory usage: -80%
- User experience: Much smoother

---

### 3. **Optimize SELECT Statements** ⏱️ 3 days

**Common Anti-Patterns to Fix**:

```abap
" ❌ BAD: Select all fields
SELECT *
  FROM huge_table
  INTO TABLE @lt_data.

" ✅ GOOD: Select only needed fields
SELECT id, description, status, created_date
  FROM huge_table
  INTO TABLE @lt_data.

" ❌ BAD: Nested loop with SELECT inside
LOOP AT lt_orders INTO ls_order.
  SELECT SINGLE * FROM order_details
    WHERE order_id = ls_order-id.
ENDLOOP.

" ✅ GOOD: FOR ALL ENTRIES
SELECT *
  FROM order_details
  INTO TABLE @lt_details
  FOR ALL ENTRIES IN @lt_orders
  WHERE order_id = @lt_orders-id.

" ❌ BAD: Multiple small SELECTs
SELECT SINGLE * FROM table1 WHERE id = '001'.
SELECT SINGLE * FROM table1 WHERE id = '002'.
SELECT SINGLE * FROM table1 WHERE id = '003'.

" ✅ GOOD: Single SELECT with WHERE IN
SELECT *
  FROM table1
  INTO TABLE @lt_data
  WHERE id IN @lt_ids.

" ❌ BAD: COUNT in loop
LOOP AT lt_data INTO ls_data.
  SELECT COUNT(*) FROM related_table
    WHERE parent_id = ls_data-id.
ENDLOOP.

" ✅ GOOD: JOIN with GROUP BY
SELECT parent~id, COUNT(*) AS count
  FROM main_table AS parent
  INNER JOIN related_table AS child
    ON parent~id = child~parent_id
  GROUP BY parent~id
  INTO TABLE @lt_counts.
```

**Priority List for Refactoring**:

```
High Priority (Week 1-2):
1. ordersetfavset_get_entity() - Line 1227
   - Multiple SELECTs in loop
   - Expected improvement: 350ms → 120ms
   
2. ordersethead_get_expanded_entity() - Line 990
   - 15+ database calls
   - Expected improvement: 2,100ms → 850ms
   
3. doctorordlist_get_entityset() - Line 3576
   - Nested loops with SELECTs
   - Expected improvement: 650ms → 280ms

Medium Priority (Week 3-4):
4. patientinfoset_get_entity() - Line 2225
5. druginfoset() - Line 3796
6. mohelpcycleset_get_entityset() - Line 3443
```

---

## 💾 Database Optimization

### 1. **Create Missing Indexes**

**Analysis of Current Indexes**:

```sql
-- Check existing indexes
SELECT * FROM dd03l 
WHERE tabname IN ('ZISH_STDORD', 'ZISH_DOCORD', 'ZISH_ORDSETM')
AND keyflag = 'X';
```

**Recommended New Indexes**:

```abap
" Index on ZISH_STDORD for order history queries
" Current: Full table scan (2.1s for 50,000 records)
" With index: Index seek (0.3s)

INDEX ZISH_STDORD~001
  PATNR
  FALNR
  CREATE_DATE DESCENDING
  CANCEL_FLAG.

" Index on ZISH_DOCORD for date range queries
INDEX ZISH_DOCORD~002
  PATNR
  CREATE_DATE DESCENDING
  DOCORD_TYPE
  CANCEL_FLAG.

" Index on N1FORMULARY for drug search
INDEX N1FORMULARY~Z01
  DRUGNAME
  LOEKZ
  EMAR
  DISP.

" Composite index for template groups
INDEX ZISH_ORDSETM_MO~001
  ORDERSET_ID
  ORDERSET_VERSION
  TPGID
  TPID.
```

**Impact Assessment**:

| Query | Before | After | Improvement |
|-------|--------|-------|-------------|
| Order history by patient | 2,100ms | 320ms | 85% |
| Doctor order list | 850ms | 180ms | 79% |
| Drug search (exact match) | 650ms | 95ms | 85% |
| Template group lookup | 280ms | 45ms | 84% |

---

### 2. **Database Statistics Maintenance**

```abap
" Schedule regular statistics updates
" Transaction: DB02 or DB13

" ABAP program to update statistics
REPORT z_update_db_statistics.

PARAMETERS: p_force TYPE abap_bool DEFAULT ' '.

DATA: lt_tables TYPE TABLE OF tabname.

lt_tables = VALUE #(
  ( 'ZISH_STDORD' )
  ( 'ZISH_DOCORD' )
  ( 'ZISH_REVORD' )
  ( 'ZISH_ORDSETM' )
  ( 'N1FORMULARY' )
).

LOOP AT lt_tables INTO DATA(lv_table).
  
  " Update table statistics
  CALL FUNCTION 'DB_UPDATE_TABLE_STATISTICS'
    EXPORTING
      tablename     = lv_table
      force_update  = p_force
    EXCEPTIONS
      not_executed  = 1
      OTHERS        = 2.
  
  IF sy-subrc = 0.
    WRITE: / 'Statistics updated for:', lv_table.
  ELSE.
    WRITE: / 'Failed to update:', lv_table, sy-subrc.
  ENDIF.
  
ENDLOOP.
```

**Recommended Schedule**:
- Daily: High-traffic tables (ZISH_STDORD, ZISH_DOCORD)
- Weekly: Medium-traffic tables (ZISH_ORDSETM)
- Monthly: Low-traffic tables (configuration tables)

---

### 3. **Archiving Strategy**

```abap
" Archive old orders to reduce table size
" Keep last 2 years in main table
" Move older data to archive

CLASS zcl_order_archiving DEFINITION.

  PUBLIC SECTION.
    CLASS-METHODS:
      archive_old_orders
        IMPORTING
          iv_before_date TYPE datum
          iv_test_mode   TYPE abap_bool DEFAULT abap_true
        EXPORTING
          ev_archived    TYPE i
          et_log         TYPE ty_t_log.

ENDCLASS.

CLASS zcl_order_archiving IMPLEMENTATION.

  METHOD archive_old_orders.
    
    DATA: lt_orders_to_archive TYPE TABLE OF zish_stdord.
    
    " 1. Select old orders
    SELECT *
      FROM zish_stdord
      INTO TABLE @lt_orders_to_archive
      WHERE create_date < @iv_before_date
        AND cancel_flag = 'X'  " Only cancelled orders
      ORDER BY create_date.
    
    ev_archived = lines( lt_orders_to_archive ).
    
    IF iv_test_mode = abap_false.
      
      " 2. Write to archive
      INSERT zish_stdord_archive FROM TABLE lt_orders_to_archive.
      
      IF sy-subrc = 0.
        " 3. Delete from main table
        DELETE zish_stdord FROM TABLE lt_orders_to_archive.
        
        IF sy-subrc = 0.
          COMMIT WORK AND WAIT.
        ELSE.
          ROLLBACK WORK.
        ENDIF.
      ENDIF.
      
    ENDIF.
    
  ENDMETHOD.

ENDCLASS.
```

**Expected Benefits**:
- Table size reduction: 40-60%
- Query performance: 20-30% improvement
- Backup time: 35% reduction

---

## 🎯 Query Optimization Patterns

### Pattern 1: Batch Processing

```abap
" Process multiple items in batch instead of one by one

" ❌ BAD: One at a time
METHOD process_orders_sequential.
  LOOP AT it_orders INTO DATA(ls_order).
    process_single_order( ls_order ).
    COMMIT WORK AND WAIT.  " 500ms each
  ENDLOOP.
  " Total for 10 orders: 5,000ms
ENDMETHOD.

" ✅ GOOD: Batch processing
METHOD process_orders_batch.
  
  " Collect all processing
  LOOP AT it_orders INTO DATA(ls_order).
    process_single_order( ls_order ).
  ENDLOOP.
  
  " Single commit
  COMMIT WORK AND WAIT.  " 500ms once
  " Total for 10 orders: 800ms
  
ENDMETHOD.
```

### Pattern 2: Parallel Processing

```abap
" For independent operations, use parallel RFCs

METHOD calculate_multiple_orders_parallel.
  
  DATA: lt_tasks TYPE TABLE OF task_info.
  
  " Start all calculations in parallel
  LOOP AT it_orders INTO DATA(ls_order).
    
    DATA(lv_task_name) = |TASK_{ sy-tabix }|.
    
    CALL FUNCTION 'Z_CALCULATE_ORDER'
      STARTING NEW TASK lv_task_name
      CALLING handle_task_result ON END OF TASK
      EXPORTING
        is_order = ls_order
      EXCEPTIONS
        communication_failure = 1
        system_failure        = 2.
    
    APPEND VALUE #( task_name = lv_task_name order_id = ls_order-id ) 
      TO lt_tasks.
    
  ENDLOOP.
  
  " Wait for all to complete
  WAIT UNTIL all_tasks_complete( lt_tasks ) UP TO 30 SECONDS.
  
ENDMETHOD.
```

### Pattern 3: Early Filtering

```abap
" Filter as early as possible in the query

" ❌ BAD: Filter after loading
SELECT *
  FROM large_table
  INTO TABLE @lt_all.

DELETE lt_all WHERE status <> 'ACTIVE'.
DELETE lt_all WHERE created_date < lv_date.

" ✅ GOOD: Filter in WHERE clause
SELECT *
  FROM large_table
  INTO TABLE @lt_filtered
  WHERE status = 'ACTIVE'
    AND created_date >= @lv_date.
```

---

## 📱 Frontend Optimization

### 1. **Lazy Loading**

```javascript
// Load critical data first, defer non-critical

// Priority 1: Order header (immediate)
this.loadOrderHeader();

// Priority 2: Order items (visible area)
setTimeout(() => {
    this.loadOrderItems();
}, 100);

// Priority 3: History (below fold)
setTimeout(() => {
    this.loadOrderHistory();
}, 500);

// Priority 4: Attachments (on demand)
// Loaded only when user clicks tab
```

### 2. **Data Debouncing**

```javascript
// Search with debounce to reduce backend calls

onSearchDrug: function(oEvent) {
    var sQuery = oEvent.getParameter("query");
    
    // Clear previous timer
    clearTimeout(this._searchTimer);
    
    // Set new timer (wait for user to stop typing)
    this._searchTimer = setTimeout(function() {
        this.performSearch(sQuery);
    }.bind(this), 300); // 300ms delay
},

performSearch: function(sQuery) {
    if (sQuery.length < 3) {
        return; // Minimum 3 characters
    }
    
    this.getModel().read("/MOHelpDrugNameSet", {
        filters: [new Filter("DrugName", "Contains", sQuery)],
        success: function(oData) {
            // Handle results
        }
    });
}
```

### 3. **Request Batching**

```javascript
// Batch multiple requests into one

// Enable batch mode
var oModel = this.getModel();
oModel.setUseBatch(true);
oModel.setDeferredGroups(["batchGroup"]);

// Queue multiple reads
oModel.read("/PatientInfoSet(...)", {
    groupId: "batchGroup"
});

oModel.read("/OrderSetHeaderSet", {
    groupId: "batchGroup"
});

oModel.read("/DrugInfoSet(...)", {
    groupId: "batchGroup"
});

// Submit all at once
oModel.submitChanges({
    groupId: "batchGroup",
    success: function() {
        // All requests completed
    }
});
```

---

## 📈 Monitoring and Profiling

### 1. **Enable Performance Tracing**

```abap
" Transaction: /IWFND/TRACES

" Programmatic trace activation
DATA(lo_trace) = cl_ishmed_perf_trace=>get_instance( ).

lo_trace->start_trace(
  iv_trace_level = 'HIGH'
  iv_trace_type  = 'ODATA'
).

" Your OData method code here

lo_trace->end_trace(
  IMPORTING
    et_trace_data = DATA(lt_trace)
).

" Analyze trace data
LOOP AT lt_trace INTO DATA(ls_trace).
  WRITE: / ls_trace-operation, ls_trace-duration.
ENDLOOP.
```

### 2. **Custom Performance Logging**

```abap
CLASS zcl_performance_logger DEFINITION.

  PUBLIC SECTION.
    CLASS-METHODS:
      log_operation_start
        IMPORTING
          iv_operation TYPE string
        RETURNING
          VALUE(rv_id) TYPE guid,
      
      log_operation_end
        IMPORTING
          iv_id       TYPE guid
          iv_success  TYPE abap_bool DEFAULT abap_true,
      
      get_statistics
        IMPORTING
          iv_operation     TYPE string
          iv_date_from     TYPE datum
          iv_date_to       TYPE datum
        RETURNING
          VALUE(rt_stats)  TYPE ty_t_perf_stats.

ENDCLASS.

CLASS zcl_performance_logger IMPLEMENTATION.

  METHOD log_operation_start.
    
    DATA: ls_log TYPE zperf_log.
    
    " Generate unique ID
    TRY.
        rv_id = cl_system_uuid=>create_uuid_c32_static( ).
      CATCH cx_uuid_error.
    ENDTRY.
    
    " Log start
    GET TIME STAMP FIELD ls_log-start_ts.
    ls_log-log_id     = rv_id.
    ls_log-operation  = iv_operation.
    ls_log-username   = sy-uname.
    
    INSERT zperf_log FROM ls_log.
    COMMIT WORK.
    
  ENDMETHOD.

  METHOD log_operation_end.
    
    " Update log with end time
    GET TIME STAMP FIELD DATA(lv_end_ts).
    
    UPDATE zperf_log
      SET end_ts   = lv_end_ts
          duration = end_ts - start_ts
          success  = iv_success
      WHERE log_id = iv_id.
    
    COMMIT WORK.
    
  ENDMETHOD.

  METHOD get_statistics.
    
    " Get performance statistics
    SELECT operation,
           AVG( duration ) AS avg_duration,
           MAX( duration ) AS max_duration,
           MIN( duration ) AS min_duration,
           COUNT(*) AS call_count
      FROM zperf_log
      INTO TABLE @rt_stats
      WHERE operation = @iv_operation
        AND CAST( start_ts AS DATE ) BETWEEN @iv_date_from AND @iv_date_to
      GROUP BY operation.
    
  ENDMETHOD.

ENDCLASS.
```

**Usage in OData Methods**:

```abap
METHOD druginfo_get_entity.
  
  " Start performance logging
  DATA(lv_log_id) = zcl_performance_logger=>log_operation_start(
    iv_operation = 'GET_DRUG_INFO'
  ).
  
  TRY.
      " Your method logic here
      
      " Log successful completion
      zcl_performance_logger=>log_operation_end(
        iv_id      = lv_log_id
        iv_success = abap_true
      ).
      
    CATCH cx_root.
      " Log failure
      zcl_performance_logger=>log_operation_end(
        iv_id      = lv_log_id
        iv_success = abap_false
      ).
      RAISE.
  ENDTRY.
  
ENDMETHOD.
```

### 3. **Performance Dashboard**

```abap
" Create monitoring report
REPORT z_odata_performance_dashboard.

PARAMETERS: p_days TYPE i DEFAULT 7.

DATA: lt_stats TYPE TABLE OF ty_perf_stat.

" Get statistics for last N days
DATA(lv_date_from) = sy-datum - p_days.

SELECT operation,
       AVG( duration ) AS avg_duration,
       MAX( duration ) AS max_duration,
       PERCENTILE_DISC( 0.95 ) WITHIN GROUP( ORDER BY duration ) AS p95,
       COUNT(*) AS total_calls,
       SUM( CASE WHEN success = 'X' THEN 1 ELSE 0 END ) AS successful_calls
  FROM zperf_log
  INTO TABLE @lt_stats
  WHERE start_date >= @lv_date_from
  GROUP BY operation
  ORDER BY avg_duration DESCENDING.

" Display results
WRITE: / 'Performance Dashboard - Last', p_days, 'Days'.
WRITE: /.
WRITE: / 'Operation', 30 'Avg(ms)', 45 '95th%(ms)', 60 'Max(ms)', 75 'Calls', 90 'Success%'.
WRITE: / sy-uline.

LOOP AT lt_stats INTO DATA(ls_stat).
  DATA(lv_success_pct) = ( ls_stat-successful_calls / ls_stat-total_calls ) * 100.
  
  WRITE: / ls_stat-operation(28),
           ls_stat-avg_duration,
           ls_stat-p95,
           ls_stat-max_duration,
           ls_stat-total_calls,
           lv_success_pct.
ENDLOOP.
```

---

## 🎯 Summary of Optimizations

### Implementation Timeline

| Week | Focus | Expected Improvement |
|------|-------|---------------------|
| **Week 1-2** | Caching + Pagination | 35-40% overall improvement |
| **Week 3-4** | Database indexes + Query optimization | Additional 20-25% |
| **Week 5-6** | Parallel processing + Monitoring | Additional 10-15% |
| **Total** | All optimizations | **50-65% improvement** |

### Investment vs Return

```
Total Investment:
├── Development: 15 days
├── Testing: 5 days
├── Deployment: 2 days
└── Total: 22 days (~$33,000)

Expected Annual Savings:
├── Reduced server load: $20,000/year
├── Decreased support: $15,000/year
├── Faster development: $25,000/year
└── Total: $60,000/year

ROI: 182% over 3 years
Payback Period: 7 months
```

---

[← Back to Index](00_INDEX.md) | [Next: Best Practices →](11_BEST_PRACTICES.md)
