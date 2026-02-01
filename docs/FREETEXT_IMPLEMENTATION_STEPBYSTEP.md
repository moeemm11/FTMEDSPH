# Free-text Medication - Step-by-Step Implementation Guide
## Custom Table Approach with Existing System Integration

**Project**: Free-text Medication Enhancement  
**Approach**: Reuse existing components + New custom table  
**Date**: January 2026  
**Target**: 600 lines max

---

## Prerequisites

**Required Access**:
- SE11 (Data Dictionary)
- SE24 (Class Builder)
- SEGW (Gateway Service Builder)
- /IWFND/MAINT_SERVICE (Service Registration)
- Frontend codebase access

**Reference Document**: `FREETEXT_CUSTOM_TABLE_IMPLEMENTATION.md` (detailed 3,191-line guide)

---

## Implementation Phases

### Phase 1: Backend - Database Layer (Day 1-2)

#### Step 1.1: Create Custom Table (SE11)

**Transaction**: `SE11`

**Table Name**: `ZISH_FREETEXT_MO`

**Quick Field List** (28 fields):

```
Keys (4):
  MANDT          CLNT(3)    - Client
  EINRI          CHAR(4)    - Institution  
  FALNR          CHAR(10)   - Case Number
  ORDID          CHAR(12)   - Order ID (Primary)

Free-text Fields (8):
  DRUG_DESC      CHAR(80)   - Medication Description *
  DRUG_DOSE      CHAR(20)   - Dosage Value *
  DOSE_UNIT      CHAR(3)    - Dosage Unit *
  FREQUENCY      CHAR(10)   - Frequency
  ROUTE          CHAR(10)   - Administration Route
  DURATION       CHAR(10)   - Duration Value
  DURATION_UNIT  CHAR(3)    - Duration Unit
  FORMATTED_TEXT CHAR(255)  - Full formatted text

Order Context (7):
  PATKEY         NUMC(10)   - Patient ID
  ORDER_DATE     DATS(8)    - Order Date
  ORDER_TIME     TIMS(6)    - Order Time
  ORDER_STATUS   CHAR(2)    - Status (RQ/AP/CA)
  PRIORITY       CHAR(1)    - Priority (1/2/3)
  START_DATE     DATS(8)    - Start Date
  END_DATE       DATS(8)    - End Date

Additional (3):
  SPECIAL_INSTR  CHAR(255)  - Special Instructions
  PHYSICIAN_ID   CHAR(12)   - Ordering Physician
  DEPARTMENT     CHAR(8)    - Department

Audit Fields (6):
  CREATED_BY     CHAR(12)   - Created By
  CREATED_DATE   DATS(8)    - Creation Date
  CREATED_TIME   TIMS(6)    - Creation Time
  CHANGED_BY     CHAR(12)   - Changed By
  CHANGED_DATE   DATS(8)    - Last Change Date
  CHANGED_TIME   TIMS(6)    - Last Change Time

* = Mandatory fields
```

**Technical Settings**:
- Data Class: `APPL0`
- Size Category: `1` (up to 10,000 records)
- Buffering: Not allowed

**Indexes** (Create 3):
```
Index 1: MANDT + PATKEY + ORDER_DATE (DESC)  - Patient lookup
Index 2: MANDT + EINRI + FALNR + ORDER_DATE  - Case lookup
Index 3: MANDT + ORDER_STATUS + ORDER_DATE   - Status filtering
```

**Action**: Save → Activate → Verify (SE16N)

---

#### Step 1.2: Create ABAP Structures (SE11)

**Structure Name**: `ZFREETEXT_MO_S` (Copy all fields from table)

**Table Type Name**: `ZFREETEXT_MO_TT` (Standard table of ZFREETEXT_MO_S)

**Type Pool** (SE80): `ZFREETEXT_MO_TYPE`

```abap
TYPE-POOL zfreetext_mo_type.

CONSTANTS:
  BEGIN OF gc_status,
    requested   TYPE char2 VALUE 'RQ',
    approved    TYPE char2 VALUE 'AP',
    cancelled   TYPE char2 VALUE 'CA',
  END OF gc_status.

CONSTANTS:
  BEGIN OF gc_ordertype,
    standard  TYPE char1 VALUE 'S',
    freetext  TYPE char1 VALUE 'F',
  END OF gc_ordertype.
```

---

### Phase 2: Backend - Database Access Class (Day 2-3)

#### Step 2.1: Create Database Access Class

**Transaction**: `SE24`

**Class Name**: `ZCL_FREETEXT_MO_DB`

**Key Methods** (Focus on essential):

```abap
CLASS zcl_freetext_mo_db DEFINITION PUBLIC FINAL.
  PUBLIC SECTION.
    TYPES: ty_freetext_mo TYPE zish_freetext_mo.
    
    METHODS:
      "! Create new order
      create_order
        IMPORTING is_order TYPE ty_freetext_mo
        EXPORTING ev_ordid TYPE n_ordid
                  ev_success TYPE abap_bool
                  ev_message TYPE string,
      
      "! Read single order
      read_order
        IMPORTING iv_ordid TYPE n_ordid
        EXPORTING es_order TYPE ty_freetext_mo
                  ev_success TYPE abap_bool,
      
      "! Update order
      update_order
        IMPORTING is_order TYPE ty_freetext_mo
        EXPORTING ev_success TYPE abap_bool
                  ev_message TYPE string.
      
  PRIVATE SECTION.
    METHODS:
      generate_order_id RETURNING VALUE(rv_ordid) TYPE n_ordid,
      fill_audit_fields CHANGING cs_order TYPE ty_freetext_mo.
ENDCLASS.
```

**Implementation Highlights**:

```abap
METHOD create_order.
  " 1. Generate Order ID
  ls_order = is_order.
  ls_order-ordid = generate_order_id( ).
  
  " 2. Fill system fields
  ls_order-mandt = sy-mandt.
  ls_order-order_status = 'RQ'.
  ls_order-order_date = sy-datum.
  ls_order-order_time = sy-uzeit.
  
  " 3. Audit fields
  fill_audit_fields( CHANGING cs_order = ls_order ).
  
  " 4. Insert
  INSERT zish_freetext_mo FROM ls_order.
  
  IF sy-subrc = 0.
    ev_ordid = ls_order-ordid.
    ev_success = abap_true.
  ELSE.
    ev_success = abap_false.
  ENDIF.
ENDMETHOD.

METHOD fill_audit_fields.
  cs_order-created_by = sy-uname.
  cs_order-created_date = sy-datum.
  cs_order-created_time = sy-uzeit.
  cs_order-changed_by = sy-uname.
  cs_order-changed_date = sy-datum.
  cs_order-changed_time = sy-uzeit.
ENDMETHOD.

METHOD generate_order_id.
  " Use UUID approach (see full guide line 1083-1120)
  DATA(lv_uuid) = cl_system_uuid=>create_uuid_x16_static( ).
  rv_ordid = lv_uuid+0(12).
  TRANSLATE rv_ordid TO UPPER CASE.
ENDMETHOD.
```

**Full Implementation**: See `FREETEXT_CUSTOM_TABLE_IMPLEMENTATION.md` lines 735-1188

---

### Phase 3: Backend - OData Service (Day 3-4)

#### Step 3.1: SEGW Configuration

**Transaction**: `SEGW`

**Project**: `ZORDERSET_ENTRY` (existing)

**Action**: Add new entity to existing service

1. **Create Entity Type**:
   - Name: `FreetextMedicationType`
   - Import from: `ZFREETEXT_MO_S`
   - Keys: MANDT, EINRI, FALNR, ORDID

2. **Create Entity Set**:
   - Name: `FreetextMedicationSet`
   - Enable: CREATE, READ, UPDATE, DELETE

3. **Generate**: Runtime artifacts (MPC/DPC classes)

---

#### Step 3.2: DPC_EXT Implementation

**Class**: `ZCL_ZORDERSET_E_DPC_EXT`

**Method 1: CREATE_ENTITY** (Essential for new orders)

```abap
METHOD freetextmedicationset_create_entity.
  DATA: ls_entity TYPE zcl_zorderset_e_mpc=>ts_freetextmedicationtype,
        lo_db     TYPE REF TO zcl_freetext_mo_db,
        ls_order  TYPE zcl_freetext_mo_db=>ty_freetext_mo,
        lv_ordid  TYPE n_ordid,
        lv_success TYPE abap_bool,
        lv_message TYPE string.
  
  " 1. Read payload
  io_data_provider->read_entry_data( IMPORTING es_data = ls_entity ).
  
  " 2. Map to internal structure
  MOVE-CORRESPONDING ls_entity TO ls_order.
  
  " 3. Call DB layer
  CREATE OBJECT lo_db.
  lo_db->create_order(
    EXPORTING is_order = ls_order
    IMPORTING ev_ordid = lv_ordid
              ev_success = lv_success
              ev_message = lv_message ).
  
  " 4. Handle result
  IF lv_success = abap_false.
    RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
      EXPORTING message = lv_message.
  ENDIF.
  
  " 5. Return created entity
  ls_entity-ordid = lv_ordid.
  er_entity = ls_entity.
  
  COMMIT WORK AND WAIT.
ENDMETHOD.
```

**Method 2: GET_ENTITYSET** (For order list/query)

```abap
METHOD freetextmedicationset_get_entityset.
  DATA: lt_orders TYPE TABLE OF zish_freetext_mo,
        ls_entity TYPE zcl_zorderset_e_mpc=>ts_freetextmedicationtype,
        lv_patkey TYPE n_patkey.
  
  " 1. Get filter (PatKey required to prevent full table scan)
  TRY.
      DATA(lt_filter) = io_tech_request_context->get_filter( )->get_filter_select_options( ).
      READ TABLE lt_filter INTO DATA(ls_filter) WITH KEY property = 'PATKEY'.
      IF sy-subrc = 0.
        READ TABLE ls_filter-select_options INDEX 1 INTO DATA(ls_sel).
        lv_patkey = ls_sel-low.
      ENDIF.
    CATCH cx_root.
  ENDTRY.
  
  " 2. Query database
  IF lv_patkey IS NOT INITIAL.
    SELECT * FROM zish_freetext_mo
      INTO TABLE @lt_orders
      WHERE patkey = @lv_patkey
      ORDER BY order_date DESCENDING, order_time DESCENDING.
  ELSE.
    RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
      EXPORTING message = 'PatKey filter is required'.
  ENDIF.
  
  " 3. Convert and return
  LOOP AT lt_orders INTO DATA(ls_order).
    CLEAR ls_entity.
    MOVE-CORRESPONDING ls_order TO ls_entity.
    APPEND ls_entity TO et_entityset.
  ENDLOOP.
ENDMETHOD.
```

**Method 3: UPDATE_ENTITY** (For edits)

```abap
METHOD freetextmedicationset_update_entity.
  DATA: ls_entity TYPE zcl_zorderset_e_mpc=>ts_freetextmedicationtype,
        lo_db     TYPE REF TO zcl_freetext_mo_db,
        ls_order  TYPE zcl_freetext_mo_db=>ty_freetext_mo.
  
  " Read payload and keys
  io_data_provider->read_entry_data( IMPORTING es_data = ls_entity ).
  MOVE-CORRESPONDING ls_entity TO ls_order.
  
  " Call update
  CREATE OBJECT lo_db.
  lo_db->update_order(
    EXPORTING is_order = ls_order
    IMPORTING ev_success = DATA(lv_success) ).
  
  IF lv_success = abap_false.
    RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
      EXPORTING message = 'Update failed'.
  ENDIF.
  
  er_entity = ls_entity.
  COMMIT WORK AND WAIT.
ENDMETHOD.
```

**Service Registration**: `/IWFND/MAINT_SERVICE` → Add/Activate service

**Full Implementation**: See lines 1847-2208 in detailed guide

---

### Phase 4: Backend - Context Reuse (Day 4)

#### Step 4.1: Locate Existing Order Creation Context

**Search in Existing Code**:

```abap
" Find in DPC_EXT how patient/case context is retrieved
METHOD medicationorderset_create_entity.
  " Look for:
  DATA(lv_patkey) = get_patient_from_context( ).
  DATA(lv_einri) = get_institution_from_context( ).
  DATA(lv_falnr) = get_case_from_context( ).
  
  " OR from custom headers:
  DATA(lv_patkey) = io_tech_request_context->get_header_value( 'X-PatKey' ).
```

**Action**: Copy same pattern to your `freetextmedicationset_create_entity` method

```abap
" Add to your CREATE_ENTITY before calling DB layer:
ls_order-patkey = get_patient_from_context( ).  " Reuse existing helper
ls_order-einri = get_institution_from_context( ).
ls_order-falnr = get_case_from_context( ).
ls_order-physician_id = sy-uname.  " Or get from context
ls_order-department = get_department_from_context( ).
```

---

### Phase 5: Frontend - Add Order Type Selector (Day 5)

#### Step 5.1: Locate Medication Order Entry Point

**Search Frontend Codebase**:

```bash
# Find controller handling medication order creation
grep -r "saveOrder\|submitOrder\|createOrder" webapp/controller/
grep -r "MedicationOrderSet" webapp/model/
```

**Expected Files**:
- `MedicationOrder.controller.js` (or similar)
- `MedicationOrderDialog.fragment.xml`

---

#### Step 5.2: Add Order Type Property to Model

**File**: `MedicationOrder.controller.js`

```javascript
// In onInit or order model initialization:
var oOrderModel = new JSONModel({
    orderType: "STANDARD",  // NEW: Add this
    patientId: "",
    encounterId: "",
    drugCode: "",
    drugName: "",
    dose: "",
    unit: "",
    frequency: "",
    route: "",
    // NEW: Free-text specific field
    orderDescription: ""  
});
this.getView().setModel(oOrderModel, "order");
```

---

#### Step 5.3: Add Order Type Selector to UI

**File**: `MedicationOrderDialog.fragment.xml`

```xml
<Dialog title="Create Medication Order">
  <content>
    <!-- NEW: Order Type Selector -->
    <Select 
      selectedKey="{order>/orderType}" 
      change="onOrderTypeChange">
      <items>
        <core:Item key="STANDARD" text="Standard Medication"/>
        <core:Item key="FREE_TEXT" text="Free-text Medication"/>
      </items>
    </Select>
    
    <!-- Existing Drug Search (visible for both types) -->
    <Input 
      id="drugSearchInput"
      value="{order>/drugName}"
      showSuggestion="true"
      suggest="onDrugSuggest"/>
    
    <!-- Standard fields (visible only when orderType = STANDARD) -->
    <VBox visible="{= ${order>/orderType} === 'STANDARD'}">
      <Input value="{order>/dose}" placeholder="Dose"/>
      <Input value="{order>/unit}" placeholder="Unit"/>
      <Input value="{order>/frequency}" placeholder="Frequency"/>
      <Select selectedKey="{order>/route}">
        <!-- Route options -->
      </Select>
    </VBox>
    
    <!-- NEW: Free-text field (visible only when orderType = FREE_TEXT) -->
    <VBox visible="{= ${order>/orderType} === 'FREE_TEXT'}">
      <TextArea 
        value="{order>/orderDescription}"
        placeholder="Enter free-text medication order (e.g., Custom antibiotic 500mg PO BID x 7 days)"
        rows="4"
        maxLength="255"
        required="true"/>
      <Label text="Example: Compounded cream 2% apply topically twice daily"/>
    </VBox>
  </content>
  
  <buttons>
    <Button text="Save" press="onSaveOrder"/>
    <Button text="Cancel" press="onCancelOrder"/>
  </buttons>
</Dialog>
```

---

#### Step 5.4: Implement Order Type Change Handler

**File**: `MedicationOrder.controller.js`

```javascript
onOrderTypeChange: function(oEvent) {
    var sOrderType = oEvent.getParameter("selectedItem").getKey();
    var oModel = this.getView().getModel("order");
    
    // Clear fields when switching types
    if (sOrderType === "FREE_TEXT") {
        oModel.setProperty("/dose", "");
        oModel.setProperty("/unit", "");
        oModel.setProperty("/frequency", "");
        oModel.setProperty("/route", "");
        oModel.setProperty("/orderDescription", "");
    } else {
        oModel.setProperty("/orderDescription", "");
    }
    
    oModel.setProperty("/orderType", sOrderType);
},
```

---

### Phase 6: Frontend - Modify Save Logic (Day 5-6)

#### Step 6.1: Update Save/Submit Method

**File**: `MedicationOrder.controller.js`

```javascript
onSaveOrder: function() {
    var oModel = this.getView().getModel("order");
    var sOrderType = oModel.getProperty("/orderType");
    
    // Route to appropriate save method
    if (sOrderType === "FREE_TEXT") {
        this._saveFreeTextOrder();
    } else {
        this._saveStandardOrder();  // Existing logic
    }
},

_saveFreeTextOrder: function() {
    var oModel = this.getView().getModel("order");
    var oODataModel = this.getView().getModel();  // Main OData model
    
    // 1. Validate
    var sDescription = oModel.getProperty("/orderDescription");
    if (!sDescription || sDescription.trim() === "") {
        MessageBox.error("Please enter medication description");
        return;
    }
    
    // 2. Build payload for NEW endpoint
    var oPayload = {
        Patkey: oModel.getProperty("/patientId"),
        Einri: this._getInstitution(),  // Reuse existing helper
        Falnr: oModel.getProperty("/encounterId"),
        DrugDesc: sDescription,
        DrugDose: this._extractDose(sDescription),  // Parse if needed
        DoseUnit: this._extractUnit(sDescription),   // Parse if needed
        FormattedText: sDescription,
        Priority: "3",  // Default routine
        OrderStatus: "RQ"
    };
    
    // 3. Call NEW OData endpoint
    oODataModel.create("/FreetextMedicationSet", oPayload, {
        success: function(oData) {
            MessageToast.show("Free-text order created: " + oData.Ordid);
            this._closeDialog();
            this._refreshOrderList();
        }.bind(this),
        error: function(oError) {
            var sMessage = JSON.parse(oError.responseText).error.message.value;
            MessageBox.error("Failed to create order: " + sMessage);
        }
    });
},

_saveStandardOrder: function() {
    // Existing implementation - DO NOT MODIFY
    // Calls existing /MedicationOrderSet endpoint
},

// Helper to extract dose from free text (optional)
_extractDose: function(sText) {
    // Simple regex to find numbers
    var aMatches = sText.match(/\d+/);
    return aMatches ? aMatches[0] : "";
},

_extractUnit: function(sText) {
    // Simple regex to find common units
    var aMatches = sText.match(/mg|g|ml|mcg|units/i);
    return aMatches ? aMatches[0].toUpperCase() : "";
}
```

---

#### Step 6.2: Reuse Existing Drug Search (NO CHANGES NEEDED)

**Existing code in controller** (likely):

```javascript
onDrugSuggest: function(oEvent) {
    // This ALREADY exists - works for both types
    var sQuery = oEvent.getParameter("suggestValue");
    
    // Call existing drug search service
    this._searchDrugs(sQuery, function(aDrugs) {
        // Populate suggestions
    });
}
```

**Action**: No changes needed - drug search works for both order types

---

### Phase 7: Frontend - Display Free-text Orders (Day 6)

#### Step 7.1: Update Order List Query

**File**: `OrderList.controller.js`

```javascript
_loadOrders: function() {
    var oModel = this.getView().getModel();
    var sPatKey = this._getPatientKey();
    
    // Create batch request for both order types
    var aBatchOperations = [];
    
    // 1. Standard orders (existing)
    aBatchOperations.push(
        oModel.createBatchOperation("/MedicationOrderSet?$filter=PatKey eq '" + sPatKey + "'", "GET")
    );
    
    // 2. Free-text orders (NEW)
    aBatchOperations.push(
        oModel.createBatchOperation("/FreetextMedicationSet?$filter=Patkey eq '" + sPatKey + "'", "GET")
    );
    
    // Execute batch
    oModel.addBatchReadOperations(aBatchOperations);
    oModel.submitBatch(
        function(oData) {
            this._mergeAndDisplayOrders(oData);
        }.bind(this)
    );
},

_mergeAndDisplayOrders: function(oBatchResponse) {
    var aStandardOrders = oBatchResponse.__batchResponses[0].data.results;
    var aFreeTextOrders = oBatchResponse.__batchResponses[1].data.results;
    
    // Tag orders by type
    aStandardOrders.forEach(o => o.OrderType = "STANDARD");
    aFreeTextOrders.forEach(o => o.OrderType = "FREE_TEXT");
    
    // Merge
    var aAllOrders = aStandardOrders.concat(aFreeTextOrders);
    
    // Sort by date
    aAllOrders.sort((a, b) => new Date(b.OrderDate) - new Date(a.OrderDate));
    
    // Display
    var oListModel = new JSONModel({ orders: aAllOrders });
    this.getView().setModel(oListModel, "orderList");
}
```

---

#### Step 7.2: Update Order List Display

**File**: `OrderList.fragment.xml`

```xml
<List items="{orderList>/orders}">
  <CustomListItem>
    <HBox>
      <!-- Order Type Badge (NEW) -->
      <ObjectStatus 
        text="{= ${orderList>OrderType} === 'FREE_TEXT' ? 'Free-text' : 'Standard'}"
        state="{= ${orderList>OrderType} === 'FREE_TEXT' ? 'Information' : 'Success'}"/>
      
      <!-- Display logic based on type -->
      <VBox>
        <!-- Standard Order Display -->
        <Text 
          visible="{= ${orderList>OrderType} === 'STANDARD'}"
          text="{orderList>DrugName} {orderList>Dose}{orderList>Unit} {orderList>Frequency}"/>
        
        <!-- Free-text Order Display (NEW) -->
        <Text 
          visible="{= ${orderList>OrderType} === 'FREE_TEXT'}"
          text="{orderList>FormattedText}"/>
        
        <!-- Common fields -->
        <Text text="Ordered: {orderList>OrderDate} {orderList>OrderTime}"/>
        <Text text="Status: {orderList>OrderStatus}"/>
      </VBox>
    </HBox>
  </CustomListItem>
</List>
```

---

## Testing Checklist

### Backend Testing

```bash
# Gateway Client (/IWFND/GW_CLIENT)
☐ Test 1: Service Metadata
  GET: /sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/$metadata
  Verify: FreetextMedicationType exists

☐ Test 2: Create Free-text Order
  POST: /FreetextMedicationSet
  Body: { "Patkey": "123", "DrugDesc": "Test", "DrugDose": "500", "DoseUnit": "MG" }
  Verify: 201 Created, Ordid returned

☐ Test 3: Read Orders by Patient
  GET: /FreetextMedicationSet?$filter=Patkey eq '123'
  Verify: 200 OK, order returned

☐ Test 4: Update Order
  PUT: /FreetextMedicationSet(...)
  Verify: 200/204, order updated

☐ Test 5: Validation Error
  POST: /FreetextMedicationSet with missing DrugDesc
  Verify: 400 Bad Request
```

### Frontend Testing

```bash
☐ Test 1: Order Type Selector
  - Open medication order dialog
  - Switch between Standard/Free-text
  - Verify correct fields visible

☐ Test 2: Create Free-text Order
  - Select "Free-text Medication"
  - Use drug search (should work)
  - Enter description
  - Click Save
  - Verify success message

☐ Test 3: Display Free-text Orders
  - Load order list
  - Verify free-text orders appear
  - Verify badge shows "Free-text"
  - Verify formatted text displays

☐ Test 4: Edit Free-text Order
  - Open existing free-text order
  - Modify description
  - Save
  - Verify update successful
```

---

## Deployment Checklist

### Transport Objects

```
☐ TABL ZISH_FREETEXT_MO (Database table)
☐ STRU ZFREETEXT_MO_S (Structure)
☐ TYPL ZFREETEXT_MO_TYPE (Type pool)
☐ CLAS ZCL_FREETEXT_MO_DB (DB access class)
☐ IWSV ZORDERSET_ENTRY_SRV (Updated service)
☐ CLAS ZCL_ZORDERSET_E_DPC_EXT (Updated DPC_EXT)
☐ Frontend files (controller, view, fragments)
```

### Pre-Deployment

```
☐ All objects activated
☐ Unit tests passed
☐ Gateway Client tests passed
☐ Frontend tests passed
☐ Code review completed
☐ Transport created
```

### Post-Deployment

```
☐ Service activated in /IWFND/MAINT_SERVICE
☐ ICF nodes active
☐ Smoke test: Create free-text order
☐ Smoke test: Read order
☐ Verify in database (SE16N → ZISH_FREETEXT_MO)
☐ Monitor logs (/IWFND/ERROR_LOG)
```

---

## Quick Reference

**Key Transactions**:
- `SE11` - Table/Structure creation
- `SE24` - Class development
- `SEGW` - OData service configuration
- `/IWFND/GW_CLIENT` - Service testing
- `SE16N` - View table data

**Key Classes**:
- `ZCL_FREETEXT_MO_DB` - Database operations
- `ZCL_ZORDERSET_E_DPC_EXT` - OData implementation

**Key Endpoints**:
- POST `/FreetextMedicationSet` - Create order
- GET `/FreetextMedicationSet?$filter=Patkey eq 'XXX'` - Read orders
- PUT `/FreetextMedicationSet(...)` - Update order

**Frontend Files** (typical):
- `MedicationOrder.controller.js` - Order creation logic
- `MedicationOrderDialog.fragment.xml` - Order form UI
- `OrderList.controller.js` - Order display logic

---

## Troubleshooting

**Issue**: Service not visible in /IWFND/MAINT_SERVICE
- **Fix**: Regenerate runtime artifacts in SEGW, clear cache (/IWFND/CACHE_CLEANUP)

**Issue**: 404 when calling service
- **Fix**: Verify ICF nodes active (SICF), check service registration

**Issue**: Frontend can't save order
- **Fix**: Check browser console for CORS errors, verify OData model configuration

**Issue**: Order created but not visible
- **Fix**: Check PatKey filter, verify data in SE16N

---

**Total Implementation Time**: 6 days (Backend: 4 days, Frontend: 2 days)

**For Full Details**: See `FREETEXT_CUSTOM_TABLE_IMPLEMENTATION.md` (3,191 lines)

**END OF STEP-BY-STEP GUIDE**
