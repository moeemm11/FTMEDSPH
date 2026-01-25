# Enhancement Strategies & Best Practices

> **Guide for Extending ZORDERSET_ENTRY_SRV**  
> **Version**: 1.0  
> **Last Updated**: January 19, 2026

[← Back to Index](00_INDEX.md)

---

## 📋 Table of Contents

1. [Adding New Entity Sets](#adding-new-entity-sets)
2. [Adding Function Imports](#adding-function-imports)
3. [Extending Existing Entity Sets](#extending-existing-entity-sets)
4. [Adding Deep Entity Support](#adding-deep-entity-support)
5. [Implementing Search Functionality](#implementing-search-functionality)
6. [Adding Media Resources](#adding-media-resources)
7. [Performance Best Practices](#performance-best-practices)
8. [Security Best Practices](#security-best-practices)
9. [Testing Strategies](#testing-strategies)
10. [Deployment Checklist](#deployment-checklist)

---

## 🆕 Adding New Entity Sets

### Step-by-Step Guide

#### Step 1: Define Entity Type in MPC_EXT

```abap
CLASS zcl_zorderset_entry_mpc_ext DEFINITION
  PUBLIC
  INHERITING FROM zcl_zorderset_entry_mpc
  CREATE PUBLIC.

  PUBLIC SECTION.
    " Redefine method to add custom entity types
    METHODS define REDEFINITION.

ENDCLASS.

CLASS zcl_zorderset_entry_mpc_ext IMPLEMENTATION.

  METHOD define.
    " Call super to get existing definitions
    super->define( ).
    
    " Get model reference
    DATA(lo_model) = model.
    
    " Define new entity type
    DATA(lo_entity_type) = lo_model->create_entity_type(
      iv_entity_type_name = 'NewEntity'
      iv_visible          = abap_true
    ).
    
    " Add properties
    lo_entity_type->create_property(
      iv_property_name = 'Id'
      iv_abap_fieldname = 'ID'
      iv_is_key = abap_true
    ).
    
    lo_entity_type->create_property(
      iv_property_name = 'Description'
      iv_abap_fieldname = 'DESCRIPTION'
    ).
    
    lo_entity_type->create_property(
      iv_property_name = 'CreatedDate'
      iv_abap_fieldname = 'CREATED_DATE'
    ).
    
    " Create entity set
    lo_model->create_entity_set(
      iv_entity_set_name  = 'NewEntitySet'
      iv_entity_type_name = 'NewEntity'
      iv_addressable      = abap_true
    ).
    
  ENDMETHOD.

ENDCLASS.
```

#### Step 2: Implement CRUD Operations in DPC_EXT

```abap
CLASS zcl_zorderset_entry_dpc_ext DEFINITION
  PUBLIC
  INHERITING FROM zcl_zorderset_entry_dpc
  CREATE PUBLIC.

  PUBLIC SECTION.
    " Declare methods for new entity set
    METHODS newentityset_get_entityset REDEFINITION.
    METHODS newentityset_get_entity REDEFINITION.
    METHODS newentityset_create_entity REDEFINITION.
    METHODS newentityset_update_entity REDEFINITION.
    METHODS newentityset_delete_entity REDEFINITION.

ENDCLASS.

CLASS zcl_zorderset_entry_dpc_ext IMPLEMENTATION.

  METHOD newentityset_get_entityset.
    " GET Collection implementation
    
    DATA: lt_data TYPE zcl_zorderset_entry_mpc=>tt_newentity.
    
    " Set locale for consistent number/date formatting
    SET LOCALE LANGUAGE 'E'.
    
    " 1. Extract filter parameters
    DATA(lv_filter_value) = VALUE #( 
      it_filter_select_options[ property = 'Description' ]
        -select_options[ 1 ]-low OPTIONAL 
    ).
    
    " 2. Call business logic
    TRY.
        zcl_your_business_class=>get_entity_list(
          EXPORTING
            iv_filter       = lv_filter_value
            iv_top          = is_paging-top          " For pagination
            iv_skip         = is_paging-skip         " For pagination
          IMPORTING
            et_entity_list  = lt_data
            ev_total_count  = DATA(lv_count)         " For inlinecount
        ).
      CATCH cx_root INTO DATA(lx_error).
        " Handle errors (see error handling section)
        RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
          EXPORTING
            textid  = /iwbep/cx_mgw_busi_exception=>business_error
            message = lx_error->get_text( ).
    ENDTRY.
    
    " 3. Set inline count if requested
    IF is_paging-inlinecount IS NOT INITIAL.
      es_response_context-count = lv_count.
    ENDIF.
    
    " 4. Return data
    et_entityset = lt_data.
    
  ENDMETHOD.

  METHOD newentityset_get_entity.
    " GET Single Entity implementation
    
    DATA: ls_data TYPE zcl_zorderset_entry_mpc=>ts_newentity.
    
    SET LOCALE LANGUAGE 'E'.
    
    " 1. Extract key
    DATA(lv_id) = VALUE #( it_key_tab[ name = 'Id' ]-value OPTIONAL ).
    
    " 2. Validate key
    IF lv_id IS INITIAL.
      RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
        EXPORTING
          textid           = /iwbep/cx_mgw_busi_exception=>business_error
          http_status_code = /iwbep/cx_mgw_busi_exception=>gcs_http_status_codes-bad_request
          message          = 'ID is required'.
    ENDIF.
    
    " 3. Retrieve data
    TRY.
        zcl_your_business_class=>get_entity_by_id(
          EXPORTING
            iv_id       = lv_id
          IMPORTING
            es_entity   = ls_data
        ).
      CATCH zcx_entity_not_found.
        RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
          EXPORTING
            textid           = /iwbep/cx_mgw_busi_exception=>business_error
            http_status_code = /iwbep/cx_mgw_busi_exception=>gcs_http_status_codes-not_found
            message          = 'Entity not found'.
    ENDTRY.
    
    " 4. Return entity
    er_entity = ls_data.
    
  ENDMETHOD.

  METHOD newentityset_create_entity.
    " POST implementation
    
    DATA: ls_data TYPE zcl_zorderset_entry_mpc=>ts_newentity.
    
    SET LOCALE LANGUAGE 'E'.
    
    " 1. Read posted data
    io_data_provider->read_entry_data(
      IMPORTING
        es_data = ls_data
    ).
    
    " 2. Validate data
    IF ls_data-description IS INITIAL.
      RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
        EXPORTING
          textid  = /iwbep/cx_mgw_busi_exception=>business_error
          message = 'Description is mandatory'.
    ENDIF.
    
    " 3. Call business logic
    TRY.
        zcl_your_business_class=>create_entity(
          EXPORTING
            is_entity   = ls_data
          IMPORTING
            es_entity   = er_entity
        ).
      CATCH cx_root INTO DATA(lx_error).
        RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
          EXPORTING
            textid  = /iwbep/cx_mgw_busi_exception=>business_error
            message = lx_error->get_text( ).
    ENDTRY.
    
  ENDMETHOD.

  METHOD newentityset_update_entity.
    " PUT/PATCH implementation
    
    DATA: ls_data TYPE zcl_zorderset_entry_mpc=>ts_newentity.
    
    SET LOCALE LANGUAGE 'E'.
    
    " 1. Extract key
    DATA(lv_id) = VALUE #( it_key_tab[ name = 'Id' ]-value OPTIONAL ).
    
    " 2. Read updated data
    io_data_provider->read_entry_data(
      IMPORTING
        es_data = ls_data
    ).
    
    ls_data-id = lv_id. " Ensure key is set
    
    " 3. Call business logic
    TRY.
        zcl_your_business_class=>update_entity(
          EXPORTING
            is_entity   = ls_data
          IMPORTING
            es_entity   = er_entity
        ).
      CATCH zcx_entity_not_found.
        RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
          EXPORTING
            textid           = /iwbep/cx_mgw_busi_exception=>business_error
            http_status_code = /iwbep/cx_mgw_busi_exception=>gcs_http_status_codes-not_found
            message          = 'Entity not found'.
    ENDTRY.
    
  ENDMETHOD.

  METHOD newentityset_delete_entity.
    " DELETE implementation
    
    SET LOCALE LANGUAGE 'E'.
    
    " 1. Extract key
    DATA(lv_id) = VALUE #( it_key_tab[ name = 'Id' ]-value OPTIONAL ).
    
    " 2. Call business logic
    TRY.
        zcl_your_business_class=>delete_entity(
          EXPORTING
            iv_id = lv_id
        ).
      CATCH zcx_entity_not_found.
        RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
          EXPORTING
            textid           = /iwbep/cx_mgw_busi_exception=>business_error
            http_status_code = /iwbep/cx_mgw_busi_exception=>gcs_http_status_codes-not_found
            message          = 'Entity not found'.
    ENDTRY.
    
  ENDMETHOD.

ENDCLASS.
```

#### Step 3: Create Business Logic Class

```abap
CLASS zcl_your_business_class DEFINITION
  PUBLIC
  FINAL
  CREATE PUBLIC.

  PUBLIC SECTION.
    CLASS-METHODS:
      get_entity_list
        IMPORTING
          iv_filter      TYPE string OPTIONAL
          iv_top         TYPE i DEFAULT 100
          iv_skip        TYPE i DEFAULT 0
        EXPORTING
          et_entity_list TYPE zcl_zorderset_entry_mpc=>tt_newentity
          ev_total_count TYPE i
        RAISING
          cx_root,
          
      get_entity_by_id
        IMPORTING
          iv_id      TYPE zde_entity_id
        EXPORTING
          es_entity  TYPE zcl_zorderset_entry_mpc=>ts_newentity
        RAISING
          zcx_entity_not_found,
          
      create_entity
        IMPORTING
          is_entity TYPE zcl_zorderset_entry_mpc=>ts_newentity
        EXPORTING
          es_entity TYPE zcl_zorderset_entry_mpc=>ts_newentity
        RAISING
          cx_root,
          
      update_entity
        IMPORTING
          is_entity TYPE zcl_zorderset_entry_mpc=>ts_newentity
        EXPORTING
          es_entity TYPE zcl_zorderset_entry_mpc=>ts_newentity
        RAISING
          zcx_entity_not_found
          cx_root,
          
      delete_entity
        IMPORTING
          iv_id TYPE zde_entity_id
        RAISING
          zcx_entity_not_found
          cx_root.

ENDCLASS.

CLASS zcl_your_business_class IMPLEMENTATION.

  METHOD get_entity_list.
    " Implementation with database select
    SELECT *
      FROM zyour_table
      INTO TABLE @DATA(lt_db_data)
      UP TO @iv_top ROWS
      OFFSET @iv_skip
      WHERE description LIKE @iv_filter
      ORDER BY id DESCENDING.
    
    " Get total count for pagination
    SELECT COUNT(*)
      FROM zyour_table
      INTO @ev_total_count
      WHERE description LIKE @iv_filter.
    
    " Map to output structure
    et_entity_list = CORRESPONDING #( lt_db_data ).
  ENDMETHOD.

  METHOD get_entity_by_id.
    SELECT SINGLE *
      FROM zyour_table
      INTO @DATA(ls_db_data)
      WHERE id = @iv_id.
    
    IF sy-subrc <> 0.
      RAISE EXCEPTION TYPE zcx_entity_not_found.
    ENDIF.
    
    es_entity = CORRESPONDING #( ls_db_data ).
  ENDMETHOD.

  METHOD create_entity.
    " Generate ID
    TRY.
        CALL FUNCTION 'NUMBER_GET_NEXT'
          EXPORTING
            nr_range_nr = '01'
            object      = 'ZNR_ENTITY'
          IMPORTING
            number      = DATA(lv_new_id).
      CATCH cx_root.
        " Handle number range error
    ENDTRY.
    
    " Set system fields
    is_entity-id           = lv_new_id.
    is_entity-created_date = sy-datum.
    is_entity-created_time = sy-uzeit.
    is_entity-created_by   = sy-uname.
    
    " Insert to database
    INSERT zyour_table FROM is_entity.
    
    IF sy-subrc = 0.
      COMMIT WORK AND WAIT.
      es_entity = is_entity.
    ELSE.
      ROLLBACK WORK.
      RAISE EXCEPTION TYPE cx_sy_db_error.
    ENDIF.
  ENDMETHOD.

  METHOD update_entity.
    " Check existence
    SELECT SINGLE *
      FROM zyour_table
      INTO @DATA(ls_existing)
      WHERE id = @is_entity-id.
    
    IF sy-subrc <> 0.
      RAISE EXCEPTION TYPE zcx_entity_not_found.
    ENDIF.
    
    " Set system fields
    is_entity-changed_date = sy-datum.
    is_entity-changed_time = sy-uzeit.
    is_entity-changed_by   = sy-uname.
    
    " Update database
    UPDATE zyour_table FROM is_entity.
    
    IF sy-subrc = 0.
      COMMIT WORK AND WAIT.
      es_entity = is_entity.
    ELSE.
      ROLLBACK WORK.
      RAISE EXCEPTION TYPE cx_sy_db_error.
    ENDIF.
  ENDMETHOD.

  METHOD delete_entity.
    " Check existence
    SELECT SINGLE *
      FROM zyour_table
      INTO @DATA(ls_existing)
      WHERE id = @iv_id.
    
    IF sy-subrc <> 0.
      RAISE EXCEPTION TYPE zcx_entity_not_found.
    ENDIF.
    
    " Delete from database
    DELETE FROM zyour_table WHERE id = iv_id.
    
    IF sy-subrc = 0.
      COMMIT WORK AND WAIT.
    ELSE.
      ROLLBACK WORK.
      RAISE EXCEPTION TYPE cx_sy_db_error.
    ENDIF.
  ENDMETHOD.

ENDCLASS.
```

---

## 🔧 Adding Function Imports

### Step-by-Step Guide

#### Step 1: Define Function Import in MPC_EXT

```abap
METHOD define.
  super->define( ).
  
  DATA(lo_model) = model.
  
  " Define function import
  DATA(lo_function) = lo_model->create_function_import(
    iv_function_import_name = 'CalculateDiscount'
  ).
  
  " Add import parameters
  lo_function->create_input_parameter(
    iv_parameter_name = 'OrderAmount'
    iv_abap_fieldname = 'ORDER_AMOUNT'
    iv_parameter_type = 'Edm.Decimal'
  ).
  
  lo_function->create_input_parameter(
    iv_parameter_name = 'CustomerType'
    iv_abap_fieldname = 'CUSTOMER_TYPE'
    iv_parameter_type = 'Edm.String'
  ).
  
  " Define return type
  DATA(lo_return_type) = lo_model->create_complex_type(
    iv_complex_type_name = 'DiscountResult'
  ).
  
  lo_return_type->create_property(
    iv_property_name = 'DiscountPercent'
    iv_abap_fieldname = 'DISCOUNT_PERCENT'
  ).
  
  lo_return_type->create_property(
    iv_property_name = 'DiscountAmount'
    iv_abap_fieldname = 'DISCOUNT_AMOUNT'
  ).
  
  " Set return type for function
  lo_function->set_return_multiplicity( /iwbep/if_mgw_med_odata_types=>gcs_cardinality-cardinality_1_1 ).
  lo_function->set_return_type_name( 'DiscountResult' ).
  
ENDMETHOD.
```

#### Step 2: Implement Function in DPC_EXT

```abap
METHOD /iwbep/if_mgw_appl_srv_runtime~execute_action.

  SET LOCALE LANGUAGE 'E'.
  
  CASE iv_action_name.
    
    WHEN 'CalculateDiscount'.
      
      " 1. Extract parameters
      DATA(lv_order_amount) = VALUE #( 
        it_parameter[ name = 'OrderAmount' ]-value OPTIONAL 
      ).
      
      DATA(lv_customer_type) = VALUE #( 
        it_parameter[ name = 'CustomerType' ]-value OPTIONAL 
      ).
      
      " 2. Validate parameters
      IF lv_order_amount IS INITIAL.
        RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
          EXPORTING
            textid  = /iwbep/cx_mgw_busi_exception=>business_error
            message = 'OrderAmount is required'.
      ENDIF.
      
      " 3. Call business logic
      DATA: ls_result TYPE zcl_zorderset_entry_mpc=>ts_discountresult.
      
      TRY.
          zcl_discount_calculator=>calculate(
            EXPORTING
              iv_order_amount   = lv_order_amount
              iv_customer_type  = lv_customer_type
            IMPORTING
              ev_discount_pct   = ls_result-discount_percent
              ev_discount_amt   = ls_result-discount_amount
          ).
        CATCH cx_root INTO DATA(lx_error).
          RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
            EXPORTING
              textid  = /iwbep/cx_mgw_busi_exception=>business_error
              message = lx_error->get_text( ).
      ENDTRY.
      
      " 4. Return result
      copy_data_to_ref(
        EXPORTING
          is_data = ls_result
        CHANGING
          cr_data = er_data
      ).
      
  ENDCASE.
  
ENDMETHOD.
```

#### Step 3: Frontend Usage

```javascript
// Call function import from Fiori app
this.getModel().callFunction("/CalculateDiscount", {
    method: "POST",
    urlParameters: {
        OrderAmount: "1000.00",
        CustomerType: "VIP"
    },
    success: function(oData) {
        var fDiscountPercent = oData.DiscountPercent;
        var fDiscountAmount = oData.DiscountAmount;
        
        MessageToast.show(
            "Discount: " + fDiscountPercent + "% (" + 
            fDiscountAmount + " THB)"
        );
    },
    error: function(oError) {
        var sError = JSON.parse(oError.responseText).error.message.value;
        MessageBox.error(sError);
    }
});
```

---

## 🔗 Adding Deep Entity Support

### Use Case: Order with Multiple Items

#### Step 1: Define Navigation in MPC_EXT

```abap
METHOD define.
  super->define( ).
  
  DATA(lo_model) = model.
  
  " Create parent entity
  DATA(lo_order_type) = lo_model->create_entity_type(
    iv_entity_type_name = 'Order'
  ).
  
  " Add properties
  lo_order_type->create_property(
    iv_property_name = 'OrderId'
    iv_is_key = abap_true
  ).
  
  " Create child entity
  DATA(lo_item_type) = lo_model->create_entity_type(
    iv_entity_type_name = 'OrderItem'
  ).
  
  lo_item_type->create_property(
    iv_property_name = 'ItemNo'
    iv_is_key = abap_true
  ).
  
  " Create navigation from Order to OrderItem
  DATA(lo_navigation) = lo_order_type->create_navigation_property(
    iv_navigation_property_name = 'Items'
    iv_to_entity_set_name       = 'OrderItemSet'
    iv_target_entity_type_name  = 'OrderItem'
    iv_target_multiplicity      = /iwbep/if_mgw_med_odata_types=>gcs_cardinality-cardinality_0_n
  ).
  
  " Create association
  DATA(lo_association) = lo_model->create_association(
    iv_association_name = 'Order_Items'
    iv_left_type        = 'Order'
    iv_right_type       = 'OrderItem'
    iv_right_mult       = /iwbep/if_mgw_med_odata_types=>gcs_cardinality-cardinality_0_n
  ).
  
  lo_association->bind_navigation_property(
    iv_navigation_property_name = 'Items'
  ).
  
ENDMETHOD.
```

#### Step 2: Implement Create Deep Entity

```abap
METHOD /iwbep/if_mgw_appl_srv_runtime~create_deep_entity.

  SET LOCALE LANGUAGE 'E'.
  
  CASE iv_entity_set_name.
    
    WHEN 'OrderSet'.
      
      " Define deep entity structure
      DATA: BEGIN OF ls_deep_entity,
              orderid      TYPE zde_order_id,
              customer_id  TYPE zde_customer_id,
              order_date   TYPE datum,
              items        TYPE STANDARD TABLE OF ty_order_item WITH DEFAULT KEY,
            END OF ls_deep_entity.
      
      " 1. Read deep entity data
      io_data_provider->read_entry_data(
        IMPORTING
          es_data = ls_deep_entity
      ).
      
      " 2. Validate header
      IF ls_deep_entity-customer_id IS INITIAL.
        RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
          EXPORTING
            textid  = /iwbep/cx_mgw_busi_exception=>business_error
            message = 'Customer ID is required'.
      ENDIF.
      
      " 3. Validate items
      IF lines( ls_deep_entity-items ) = 0.
        RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
          EXPORTING
            textid  = /iwbep/cx_mgw_busi_exception=>business_error
            message = 'At least one item is required'.
      ENDIF.
      
      " 4. Call business logic
      TRY.
          zcl_order_manager=>create_order_with_items(
            EXPORTING
              is_order_header = ls_deep_entity
              it_order_items  = ls_deep_entity-items
            IMPORTING
              es_order_result = DATA(ls_result)
          ).
        CATCH cx_root INTO DATA(lx_error).
          RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
            EXPORTING
              textid  = /iwbep/cx_mgw_busi_exception=>business_error
              message = lx_error->get_text( ).
      ENDTRY.
      
      " 5. Return result
      copy_data_to_ref(
        EXPORTING
          is_data = ls_result
        CHANGING
          cr_data = er_deep_entity
      ).
      
  ENDCASE.
  
ENDMETHOD.
```

#### Step 3: Frontend Usage

```javascript
// Create order with items
var oModel = this.getModel();

var oNewOrder = {
    OrderId: "",  // Will be generated by backend
    CustomerId: "CUST001",
    OrderDate: new Date(),
    Items: [
        {
            ItemNo: "10",
            ProductId: "PROD001",
            Quantity: 5,
            UnitPrice: 100.00
        },
        {
            ItemNo: "20",
            ProductId: "PROD002",
            Quantity: 3,
            UnitPrice: 250.00
        }
    ]
};

oModel.create("/OrderSet", oNewOrder, {
    success: function(oData) {
        var sOrderId = oData.OrderId;
        MessageToast.show("Order created: " + sOrderId);
    },
    error: function(oError) {
        var sError = JSON.parse(oError.responseText).error.message.value;
        MessageBox.error(sError);
    }
});
```

---

## 🔍 Implementing Search Functionality

### Fuzzy Search Pattern

```abap
METHOD mohelpdrugnamese_get_entityset.
  
  SET LOCALE LANGUAGE 'E'.
  
  CHECK iv_search_string IS NOT INITIAL.
  
  " 1. Get search parameters from filters
  DATA(lv_inf_flag) = VALUE #( 
    it_filter_select_options[ property = 'InfusionFlag' ]
      -select_options[ 1 ]-low OPTIONAL 
  ).
  
  DATA(lv_orgpf) = VALUE #( 
    it_filter_select_options[ property = 'TreatOU' ]
      -select_options[ 1 ]-low OPTIONAL 
  ).
  
  " 2. Call fuzzy search utility
  zcl_sh_orderset=>search_drg(
    EXPORTING
      iv_text           = CONV #( iv_search_string )
      iv_inf            = CONV #( lv_inf_flag )
      iv_err_tr         = CONV #( zcl_ordset_constants=>co_docord_err_tolerant )
      iv_cal_mode       = CONV #( zcl_ordset_constants=>co_fuzzy_search_mode )
    IMPORTING
      et_drg            = DATA(lt_drg)
  ).
  
  " 3. Apply business filters
  IF lv_orgpf IS NOT INITIAL.
    " Filter by OU authorization
    zcl_medph_orderset_util=>filter_drg_search_tmplgrp(
      EXPORTING
        iv_orgpf         = lv_orgpf
      CHANGING
        ct_search_result = lt_drg
    ).
  ENDIF.
  
  " 4. Sort by relevance
  SORT lt_drg BY score DESCENDING drug_desc ASCENDING.
  
  " 5. Apply pagination (top N results)
  IF lines( lt_drg ) > 50.
    DELETE lt_drg FROM 51.
  ENDIF.
  
  " 6. Return results
  MOVE-CORRESPONDING lt_drg TO et_entityset.
  
ENDMETHOD.
```

### Search Utility Class Template

```abap
CLASS zcl_fuzzy_search_util DEFINITION
  PUBLIC
  FINAL
  CREATE PUBLIC.

  PUBLIC SECTION.
    CLASS-METHODS:
      search
        IMPORTING
          iv_search_term  TYPE string
          iv_search_field TYPE fieldname
          iv_table_name   TYPE tabname
          iv_error_tol    TYPE f DEFAULT '0.7'
        EXPORTING
          et_results      TYPE ANY TABLE
          et_scores       TYPE TABLE OF decfloat16
        RAISING
          cx_root.

ENDCLASS.

CLASS zcl_fuzzy_search_util IMPLEMENTATION.

  METHOD search.
    
    DATA: lt_all_records TYPE STANDARD TABLE OF (iv_table_name).
    FIELD-SYMBOLS: <lt_results> TYPE ANY TABLE.
    
    ASSIGN et_results TO <lt_results>.
    
    " 1. Get all records from table
    SELECT *
      FROM (iv_table_name)
      INTO TABLE @lt_all_records
      UP TO 1000 ROWS.  " Limit for performance
    
    " 2. Calculate similarity scores
    DATA: lv_score TYPE decfloat16.
    
    LOOP AT lt_all_records ASSIGNING FIELD-SYMBOL(<ls_record>).
      
      ASSIGN COMPONENT iv_search_field OF STRUCTURE <ls_record> 
        TO FIELD-SYMBOL(<lv_field_value>).
      
      IF sy-subrc = 0.
        " Calculate Levenshtein distance or use other algorithm
        lv_score = calculate_similarity(
          iv_string1 = CONV string( <lv_field_value> )
          iv_string2 = iv_search_term
        ).
        
        " Only include if score meets threshold
        IF lv_score >= iv_error_tol.
          APPEND <ls_record> TO <lt_results>.
          APPEND lv_score TO et_scores.
        ENDIF.
      ENDIF.
      
    ENDLOOP.
    
    " 3. Sort by score (descending)
    " Use parallel sorting technique
    
  ENDMETHOD.

  METHOD calculate_similarity.
    " Implement Levenshtein distance or similar algorithm
    " Return value between 0.0 (no match) and 1.0 (exact match)
  ENDMETHOD.

ENDCLASS.
```

---

## 📸 Adding Media Resources

### PDF Generation Pattern

```abap
METHOD /iwbep/if_mgw_appl_srv_runtime~get_stream.
  
  CASE iv_entity_set_name.
    
    WHEN 'OrderPDFSet'.
      
      " 1. Get keys
      DATA(lv_order_id) = VALUE #( 
        it_keys[ name = 'OrderId' ]-value OPTIONAL 
      ).
      
      " 2. Retrieve order data
      zcl_order_form=>get_order_data(
        EXPORTING
          iv_order_id = lv_order_id
        IMPORTING
          es_order_data = DATA(ls_order_data)
      ).
      
      " 3. Set PDF parameters
      DATA(ls_output_param) = VALUE sfpoutputparams(
        getpdf = 'X'
        nodialog = 'X'
      ).
      
      " 4. Generate PDF
      zcl_order_form=>print_form(
        EXPORTING
          iv_form_name    = 'ZF_ORDER_FORM'
          is_data         = ls_order_data
          is_outputparams = ls_output_param
        IMPORTING
          ev_pdf_output   = DATA(lv_pdf_xstring)
      ).
      
      " 5. Set response headers
      DATA(ls_header) = VALUE ihttpnvp(
        name  = 'Content-Disposition'
        value = |inline; filename="Order_{ lv_order_id }.pdf"|
      ).
      
      set_header( ls_header ).
      
      " 6. Return stream
      DATA(ls_stream) = VALUE ty_s_media_resource(
        value     = lv_pdf_xstring
        mime_type = 'application/pdf'
      ).
      
      copy_data_to_ref(
        EXPORTING
          is_data = ls_stream
        CHANGING
          cr_data = er_stream
      ).
      
  ENDCASE.
  
ENDMETHOD.
```

---

## ⚡ Performance Best Practices

### 1. **Use Pagination for Large Result Sets**

```abap
METHOD entityset_get_entityset.
  
  " Get pagination parameters
  DATA(lv_top) = is_paging-top.
  DATA(lv_skip) = is_paging-skip.
  
  " Apply pagination in SELECT
  SELECT *
    FROM your_table
    INTO TABLE @DATA(lt_data)
    UP TO @lv_top ROWS
    OFFSET @lv_skip
    ORDER BY id DESCENDING.
  
  " Get total count if requested
  IF is_paging-inlinecount IS NOT INITIAL.
    SELECT COUNT(*)
      FROM your_table
      INTO @DATA(lv_count).
    
    es_response_context-count = lv_count.
  ENDIF.
  
  et_entityset = lt_data.
  
ENDMETHOD.
```

### 2. **Implement Caching for Master Data**

```abap
CLASS zcl_cache_manager DEFINITION
  PUBLIC
  FINAL
  CREATE PRIVATE.

  PUBLIC SECTION.
    CLASS-METHODS:
      get_instance
        RETURNING VALUE(ro_instance) TYPE REF TO zcl_cache_manager,
        
      get_formulary
        IMPORTING
          iv_drugid       TYPE n1me_drugid
        RETURNING
          VALUE(rs_form)  TYPE n1formulary,
        
      refresh_cache
        IMPORTING
          iv_cache_type TYPE string.

  PRIVATE SECTION.
    CLASS-DATA: go_instance TYPE REF TO zcl_cache_manager.
    
    DATA: mt_formulary_cache TYPE HASHED TABLE OF n1formulary
            WITH UNIQUE KEY drugid,
          mv_cache_timestamp TYPE timestamp.
    
    CONSTANTS: gc_cache_validity TYPE i VALUE 1800. " 30 minutes

ENDCLASS.

CLASS zcl_cache_manager IMPLEMENTATION.

  METHOD get_instance.
    IF go_instance IS NOT BOUND.
      CREATE OBJECT go_instance.
    ENDIF.
    ro_instance = go_instance.
  ENDMETHOD.

  METHOD get_formulary.
    
    " Check if cache needs refresh
    GET TIME STAMP FIELD DATA(lv_current_ts).
    
    IF lv_current_ts - mv_cache_timestamp > gc_cache_validity
      OR mt_formulary_cache IS INITIAL.
      " Refresh cache
      SELECT *
        FROM n1formulary
        INTO TABLE @mt_formulary_cache.
      
      mv_cache_timestamp = lv_current_ts.
    ENDIF.
    
    " Return from cache
    TRY.
        rs_form = mt_formulary_cache[ drugid = iv_drugid ].
      CATCH cx_sy_itab_line_not_found.
        " Not in cache, fetch directly
        SELECT SINGLE *
          FROM n1formulary
          INTO @rs_form
          WHERE drugid = @iv_drugid.
    ENDTRY.
    
  ENDMETHOD.

  METHOD refresh_cache.
    CASE iv_cache_type.
      WHEN 'FORMULARY'.
        CLEAR: mt_formulary_cache, mv_cache_timestamp.
    ENDCASE.
  ENDMETHOD.

ENDCLASS.
```

### 3. **Use Field Selection**

```abap
" Bad: Select all fields
SELECT *
  FROM huge_table
  INTO TABLE @lt_data.

" Good: Select only needed fields
SELECT id, description, created_date
  FROM huge_table
  INTO TABLE @lt_data.
```

### 4. **Avoid Nested Loops with Database Calls**

```abap
" Bad: Database call inside loop
LOOP AT lt_orders INTO DATA(ls_order).
  SELECT SINGLE *
    FROM order_items
    INTO @DATA(ls_item)
    WHERE order_id = @ls_order-order_id.
ENDLOOP.

" Good: Use FOR ALL ENTRIES
SELECT *
  FROM order_items
  INTO TABLE @DATA(lt_items)
  FOR ALL ENTRIES IN @lt_orders
  WHERE order_id = @lt_orders-order_id.
```

### 5. **Use HANA-Optimized Code**

```abap
" Use HANA features if available
SELECT drug_id, drug_name,
       SCORE( ) AS relevance_score
  FROM n1formulary
  WHERE CONTAINS( drug_name, @iv_search_term, FUZZY(0.7) )
  ORDER BY relevance_score DESCENDING
  INTO TABLE @lt_results
  UP TO 50 ROWS.
```

---

## 🔐 Security Best Practices

### 1. **Input Validation**

```abap
METHOD validate_input.
  
  " Check for SQL injection attempts
  IF iv_input CS ';' OR
     iv_input CS '--' OR
     iv_input CS 'DROP' OR
     iv_input CS 'DELETE'.
    RAISE EXCEPTION TYPE zcx_invalid_input.
  ENDIF.
  
  " Check length
  IF strlen( iv_input ) > 100.
    RAISE EXCEPTION TYPE zcx_input_too_long.
  ENDIF.
  
  " Check for XSS attempts
  IF iv_input CS '<script' OR
     iv_input CS 'javascript:'.
    RAISE EXCEPTION TYPE zcx_invalid_input.
  ENDIF.
  
ENDMETHOD.
```

### 2. **Authorization Checks**

```abap
METHOD check_authorization.
  
  " Check user authorization
  AUTHORITY-CHECK OBJECT 'Z_ORD_AUTH'
    ID 'ACTVT' FIELD '03'  " Display
    ID 'ORGPF' FIELD iv_orgpf.
  
  IF sy-subrc <> 0.
    RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
      EXPORTING
        textid           = /iwbep/cx_mgw_busi_exception=>business_error
        http_status_code = /iwbep/cx_mgw_busi_exception=>gcs_http_status_codes-forbidden
        message          = 'Not authorized for this OU'.
  ENDIF.
  
ENDMETHOD.
```

### 3. **Sensitive Data Masking**

```abap
METHOD mask_sensitive_data.
  
  " Mask patient ID for non-authorized users
  IF NOT authorized_for_patient_data( ).
    ls_patient-patient_id = 'XXX' && ls_patient-patient_id+3(7).
  ENDIF.
  
  " Never expose passwords or tokens
  CLEAR: ls_user-password,
         ls_user-api_token.
  
ENDMETHOD.
```

---

## ✅ Testing Strategies

### Unit Test Template

```abap
CLASS ltc_test_order_creation DEFINITION
  FOR TESTING
  RISK LEVEL HARMLESS
  DURATION SHORT.

  PRIVATE SECTION.
    DATA: mo_cut TYPE REF TO zcl_order_manager.
    
    METHODS:
      setup,
      teardown,
      test_create_valid_order FOR TESTING,
      test_create_invalid_order FOR TESTING,
      test_calculate_totals FOR TESTING.

ENDCLASS.

CLASS ltc_test_order_creation IMPLEMENTATION.

  METHOD setup.
    CREATE OBJECT mo_cut.
  ENDMETHOD.

  METHOD teardown.
    " Clean up test data
    DELETE FROM ztest_orders WHERE order_id LIKE 'TEST%'.
    COMMIT WORK.
  ENDMETHOD.

  METHOD test_create_valid_order.
    
    " Arrange
    DATA(ls_order) = VALUE ty_order(
      order_id    = 'TEST001'
      customer_id = 'CUST001'
      order_date  = sy-datum
    ).
    
    " Act
    TRY.
        mo_cut->create_order(
          EXPORTING
            is_order = ls_order
          IMPORTING
            es_result = DATA(ls_result)
        ).
        
        " Assert
        cl_abap_unit_assert=>assert_not_initial(
          act = ls_result-order_id
          msg = 'Order ID should be generated'
        ).
        
        cl_abap_unit_assert=>assert_equals(
          act = ls_result-status
          exp = 'CREATED'
          msg = 'Order status should be CREATED'
        ).
        
      CATCH cx_root INTO DATA(lx_error).
        cl_abap_unit_assert=>fail(
          msg = lx_error->get_text( )
        ).
    ENDTRY.
    
  ENDMETHOD.

  METHOD test_create_invalid_order.
    
    " Arrange - missing required field
    DATA(ls_order) = VALUE ty_order(
      order_id    = 'TEST002'
      " customer_id missing
      order_date  = sy-datum
    ).
    
    " Act & Assert
    TRY.
        mo_cut->create_order(
          EXPORTING
            is_order = ls_order
          IMPORTING
            es_result = DATA(ls_result)
        ).
        
        cl_abap_unit_assert=>fail(
          msg = 'Should raise exception for missing customer ID'
        ).
        
      CATCH zcx_invalid_input.
        " Expected exception
        cl_abap_unit_assert=>assert_true( abap_true ).
    ENDTRY.
    
  ENDMETHOD.

  METHOD test_calculate_totals.
    
    " Arrange
    DATA(lt_items) = VALUE ty_t_order_items(
      ( item_no = '10' quantity = 5 unit_price = '100.00' )
      ( item_no = '20' quantity = 3 unit_price = '250.00' )
    ).
    
    " Act
    DATA(lv_total) = mo_cut->calculate_order_total( lt_items ).
    
    " Assert
    cl_abap_unit_assert=>assert_equals(
      act = lv_total
      exp = '1250.00'
      msg = 'Total should be 1250.00'
    ).
    
  ENDMETHOD.

ENDCLASS.
```

---

## 📦 Deployment Checklist

### Pre-Deployment

- [ ] All unit tests passing
- [ ] Code review completed
- [ ] Documentation updated
- [ ] Performance testing completed
- [ ] Security review completed
- [ ] Backup of current version taken

### Service Registration

```abap
" Transaction: /IWFND/MAINT_SERVICE

" 1. Register service in Gateway
" 2. Test service in Gateway Client (/IWFND/GW_CLIENT)
" 3. Activate ICF nodes
" 4. Configure CORS if needed
```

### Post-Deployment

- [ ] Service accessible via URL
- [ ] Metadata document loads
- [ ] Sample GET requests working
- [ ] Error handling working correctly
- [ ] Logs are being generated
- [ ] Performance monitoring active

### Rollback Plan

```abap
" Steps if deployment fails:
" 1. Deactivate service in /IWFND/MAINT_SERVICE
" 2. Restore previous version of classes
" 3. Re-activate previous service version
" 4. Test previous version functionality
" 5. Document issues for analysis
```

---

## 📚 Additional Resources

- [SAP Gateway Documentation](https://help.sap.com/gateway)
- [OData V2 Specification](https://www.odata.org/documentation/)
- [ABAP Development Guidelines](https://help.sap.com/abap)

---

[← Back to Index](00_INDEX.md) | [Next: Performance Optimization →](10_PERFORMANCE_OPTIMIZATION.md)
