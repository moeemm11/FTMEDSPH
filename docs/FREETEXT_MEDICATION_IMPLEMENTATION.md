# Free-text Medication - Backend Implementation Guide

> **Feature Enhancement**: Free-text Medication Order Customization  
> **Based on**: Functional Specification Document  
> **Target Service**: ZORDERSET_ENTRY_SRV  
> **Date**: January 19, 2026

---

## 📋 Requirements Summary

### Current Problem
- **Data Entry Panel**: Too many fields making entry difficult
- **Medication Order Detail Screen**: Potentially confusing when prescribing
- **Limited Flexibility**: Physicians cannot easily customize order instructions

### Proposed Solution
- Allow physicians to enter **free-text instructions** for medication orders
- Simplify UI by showing only relevant fields based on drug type
- Provide "Edit" button for additional customization

---

## 🎯 Backend Implementation Strategy

### Architecture Overview

```
┌─────────────────────────────────────────────────────┐
│            Frontend (Fiori)                          │
│  - New Order Screen                                  │
│  - Data Entry Panel (Simplified)                    │
│  - Free-text Input Field                            │
│  - Edit Button → Detail Pop-up                      │
└────────────────────┬────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────┐
│         OData Service Layer                          │
│  Entity Set: MedicalOrderSet                         │
│  - Add: FreeTextInstruction field                   │
│  - Enhance: Field visibility logic                   │
└────────────────────┬────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────┐
│         DPC_EXT Methods                              │
│  - CREATE_DEEP_ENTITY (Enhanced)                    │
│  - GET_EXPANDED_ENTITY (Enhanced)                   │
└────────────────────┬────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────┐
│         Business Logic Layer                         │
│  NEW: ZCL_ORDER_FREETEXT_UTIL                       │
│  - Format free-text instructions                    │
│  - Validate custom text                             │
│  - Merge with standard fields                       │
└────────────────────┬────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────┐
│         Database Layer                               │
│  Table: ZISH_STDORD_MO / ZISH_DOCORD_MO            │
│  - Add: FREETEXT_INST field (CHAR 1333)            │
│  - Add: CUSTOM_ORDER_FLAG field (CHAR 1)           │
└─────────────────────────────────────────────────────┘
```

---

## 📊 Step-by-Step Implementation

### STEP 1: Extend Data Model (Database Tables)

#### 1.1 Modify Standing Order MO Table

```abap
" Transaction: SE11 or SE14
" Table: ZISH_STDORD_MO

NEW FIELDS TO ADD:
├── FREETEXT_INST       TYPE CHAR1333   "Free-text instruction
├── CUSTOM_ORDER_FLAG   TYPE CHAR1      "X = Custom free-text
├── SIMPLIFIED_MODE     TYPE CHAR1      "X = Simplified entry mode
└── INSTRUCTION_SOURCE  TYPE CHAR1      "S=Standard, F=Free-text, M=Mixed

" Enhancement for existing fields
ALTER TABLE ZISH_STDORD_MO:
- MOSTX (existing) - May need to increase length if used for combined text
```

#### 1.2 Modify Doctor Order MO Table

```abap
" Table: ZISH_DOCORD_MO

NEW FIELDS TO ADD:
├── FREETEXT_INST       TYPE CHAR1333
├── CUSTOM_ORDER_FLAG   TYPE CHAR1
├── SIMPLIFIED_MODE     TYPE CHAR1
└── INSTRUCTION_SOURCE  TYPE CHAR1
```

**Implementation Code:**

```abap
" Program: Z_ENHANCE_ORDER_TABLES
REPORT z_enhance_order_tables.

DATA: lt_fieldcat TYPE ddfields.

" Define new fields
DATA(ls_field1) = VALUE dfies(
  tabname   = 'ZISH_STDORD_MO'
  fieldname = 'FREETEXT_INST'
  datatype  = 'CHAR'
  leng      = 1333
  position  = 99
  ddtext    = 'Free-text Order Instruction'
).

DATA(ls_field2) = VALUE dfies(
  tabname   = 'ZISH_STDORD_MO'
  fieldname = 'CUSTOM_ORDER_FLAG'
  datatype  = 'CHAR'
  leng      = 1
  position  = 100
  ddtext    = 'Custom Order Indicator'
).

" Use transaction SE14 or database utility to add fields
" Recommendation: Create append structure instead of modifying table directly

" Create Append Structure
" Transaction: SE11 → Table ZISH_STDORD_MO → Append Structure
" Name: ZA_STDORD_MO_FREETEXT

STRUCTURE ZA_STDORD_MO_FREETEXT:
├── FREETEXT_INST       CHAR 1333  "Free-text instruction
├── CUSTOM_ORDER_FLAG   CHAR 1     "Custom order flag
├── SIMPLIFIED_MODE     CHAR 1     "Simplified mode
└── INSTRUCTION_SOURCE  CHAR 1     "Instruction source
```

---

### STEP 2: Enhance OData Service Model (MPC_EXT)

**Location**: `ZCL_ZORDERSET_ENTRY_MPC_EXT`

```abap
CLASS zcl_zorderset_entry_mpc_ext DEFINITION
  PUBLIC
  INHERITING FROM zcl_zorderset_entry_mpc
  CREATE PUBLIC.

  PUBLIC SECTION.
    METHODS define REDEFINITION.

ENDCLASS.

CLASS zcl_zorderset_entry_mpc_ext IMPLEMENTATION.

  METHOD define.
    
    " Call parent method
    super->define( ).
    
    DATA(lo_model) = model.
    
    " Get MedicalOrder entity type
    DATA(lo_entity) = lo_model->get_entity_type( 
      iv_entity_name = 'MedicalOrder' 
    ).
    
    IF lo_entity IS BOUND.
      
      " Add free-text instruction property
      lo_entity->create_property(
        iv_property_name  = 'FreeTextInstruction'
        iv_abap_fieldname = 'FREETEXT_INST'
        iv_max_length     = '1333'
      )->set_label_from_text_element(
        iv_text_element_name      = '001'
        iv_text_element_container = 'ZCL_ZORDERSET_ENTRY_MPC_EXT'
      ).
      
      " Add custom order flag
      lo_entity->create_property(
        iv_property_name  = 'CustomOrderFlag'
        iv_abap_fieldname = 'CUSTOM_ORDER_FLAG'
        iv_max_length     = '1'
      ).
      
      " Add simplified mode flag
      lo_entity->create_property(
        iv_property_name  = 'SimplifiedMode'
        iv_abap_fieldname = 'SIMPLIFIED_MODE'
        iv_max_length     = '1'
      ).
      
      " Add instruction source
      lo_entity->create_property(
        iv_property_name  = 'InstructionSource'
        iv_abap_fieldname = 'INSTRUCTION_SOURCE'
        iv_max_length     = '1'
      ).
      
      " Add field visibility metadata (used by frontend)
      lo_entity->create_property(
        iv_property_name  = 'ShowMealsField'
        iv_abap_fieldname = 'SHOW_MEALS_FIELD'
        iv_max_length     = '1'
      ).
      
      lo_entity->create_property(
        iv_property_name  = 'ShowLocalizationField'
        iv_abap_fieldname = 'SHOW_LOCALIZATION_FIELD'
        iv_max_length     = '1'
      ).
      
      lo_entity->create_property(
        iv_property_name  = 'ShowFlowRateField'
        iv_abap_fieldname = 'SHOW_FLOW_RATE_FIELD'
        iv_max_length     = '1'
      ).
      
    ENDIF.
    
    " Also enhance StdOrdMO entity
    DATA(lo_stdord_mo) = lo_model->get_entity_type(
      iv_entity_name = 'StdOrdMO'
    ).
    
    IF lo_stdord_mo IS BOUND.
      " Add same properties
      lo_stdord_mo->create_property(
        iv_property_name  = 'FreeTextInstruction'
        iv_abap_fieldname = 'FREETEXT_INST'
        iv_max_length     = '1333'
      ).
      
      lo_stdord_mo->create_property(
        iv_property_name  = 'CustomOrderFlag'
        iv_abap_fieldname = 'CUSTOM_ORDER_FLAG'
        iv_max_length     = '1'
      ).
      
      " ... add other properties
    ENDIF.
    
  ENDMETHOD.

ENDCLASS.
```

---

### STEP 3: Create Business Logic Class

**New Class**: `ZCL_ORDER_FREETEXT_UTIL`

```abap
CLASS zcl_order_freetext_util DEFINITION
  PUBLIC
  FINAL
  CREATE PUBLIC.

  PUBLIC SECTION.
    
    TYPES:
      BEGIN OF ty_field_visibility,
        show_meals        TYPE abap_bool,
        show_localization TYPE abap_bool,
        show_flow_rate    TYPE abap_bool,
        show_meal_desc    TYPE abap_bool,
      END OF ty_field_visibility.
    
    CLASS-METHODS:
      " Determine which fields to show based on drug type
      get_field_visibility
        IMPORTING
          iv_drugid          TYPE n1me_drugid
          iv_cpoe_type       TYPE n1me_cpoe_typ OPTIONAL
        RETURNING
          VALUE(rs_visibility) TYPE ty_field_visibility,
      
      " Format free-text instruction
      format_instruction
        IMPORTING
          iv_freetext        TYPE char1333
          is_standard_fields TYPE any OPTIONAL
        RETURNING
          VALUE(rv_formatted) TYPE string,
      
      " Merge free-text with standard fields
      merge_instructions
        IMPORTING
          iv_freetext        TYPE char1333
          is_order_data      TYPE any
        CHANGING
          cv_final_instruction TYPE string,
      
      " Validate free-text input
      validate_freetext
        IMPORTING
          iv_freetext        TYPE char1333
        EXPORTING
          et_messages        TYPE bapiret2_t
          ev_is_valid        TYPE abap_bool,
      
      " Generate display text from free-text
      generate_display_text
        IMPORTING
          is_order           TYPE any
        RETURNING
          VALUE(rv_text)     TYPE string.

ENDCLASS.

CLASS zcl_order_freetext_util IMPLEMENTATION.

  METHOD get_field_visibility.
    
    DATA: ls_formulary TYPE n1formulary.
    
    " Get drug information
    SELECT SINGLE *
      FROM n1formulary
      INTO @ls_formulary
      WHERE drugid = @iv_drugid.
    
    IF sy-subrc <> 0.
      " Default visibility if drug not found
      rs_visibility-show_meals = abap_true.
      rs_visibility-show_localization = abap_true.
      rs_visibility-show_flow_rate = abap_false.
      RETURN.
    ENDIF.
    
    " Determine drug type
    DATA(lv_cpoe_type) = COND n1me_cpoe_typ(
      WHEN iv_cpoe_type IS NOT INITIAL THEN iv_cpoe_type
      ELSE ls_formulary-cpoe_typ
    ).
    
    CASE lv_cpoe_type.
      
      " Normal Drug (Oral and Indiscrete)
      WHEN 'ORAL' OR 'INDI' OR ''.
        rs_visibility-show_meals = abap_true.
        rs_visibility-show_localization = abap_true.
        rs_visibility-show_flow_rate = abap_false.
        rs_visibility-show_meal_desc = abap_true.
      
      " IV Drug (IV Fluid and IV Injection)
      WHEN 'IVFL' OR 'IVIN'.
        rs_visibility-show_meals = abap_false.
        rs_visibility-show_localization = abap_false.
        rs_visibility-show_flow_rate = abap_true.
        rs_visibility-show_meal_desc = abap_false.
      
      " External preparation
      WHEN 'EXTP'.
        rs_visibility-show_meals = abap_true.
        rs_visibility-show_localization = abap_false.
        rs_visibility-show_flow_rate = abap_false.
        rs_visibility-show_meal_desc = abap_true.
      
      WHEN OTHERS.
        " Default for unknown types
        rs_visibility-show_meals = abap_true.
        rs_visibility-show_localization = abap_true.
        rs_visibility-show_flow_rate = abap_false.
        
    ENDCASE.
    
  ENDMETHOD.

  METHOD format_instruction.
    
    " Basic formatting and validation
    rv_formatted = iv_freetext.
    
    " Remove leading/trailing spaces
    CONDENSE rv_formatted.
    
    " Capitalize first letter
    IF strlen( rv_formatted ) > 0.
      rv_formatted+0(1) = to_upper( rv_formatted+0(1) ).
    ENDIF.
    
    " Add period at end if not present
    IF rv_formatted IS NOT INITIAL AND
       rv_formatted+strlen( rv_formatted )-1(1) <> '.'.
      rv_formatted = |{ rv_formatted }.|.
    ENDIF.
    
    " Remove multiple spaces
    REPLACE ALL OCCURRENCES OF REGEX '\s+' IN rv_formatted WITH ' '.
    
  ENDMETHOD.

  METHOD merge_instructions.
    
    DATA: lt_parts TYPE TABLE OF string.
    
    " Start with free-text if provided
    IF iv_freetext IS NOT INITIAL.
      
      APPEND format_instruction( iv_freetext ) TO lt_parts.
      
      " Add standard field values if they exist
      " This allows mixing free-text with calculated values
      TRY.
          ASSIGN COMPONENT 'DOSE' OF STRUCTURE is_order_data 
            TO FIELD-SYMBOL(<lv_dose>).
          ASSIGN COMPONENT 'DOSE_UNIT' OF STRUCTURE is_order_data 
            TO FIELD-SYMBOL(<lv_dose_unit>).
          
          IF <lv_dose> IS ASSIGNED AND <lv_dose> IS NOT INITIAL.
            APPEND |Dose: { <lv_dose> } { <lv_dose_unit> }| TO lt_parts.
          ENDIF.
          
          " Add more standard fields as needed
          
        CATCH cx_sy_assign_error.
          " Field not found, continue
      ENDTRY.
      
    ELSE.
      " Use standard field generation
      cv_final_instruction = generate_display_text( is_order_data ).
      RETURN.
    ENDIF.
    
    " Combine all parts
    LOOP AT lt_parts INTO DATA(lv_part).
      IF sy-tabix = 1.
        cv_final_instruction = lv_part.
      ELSE.
        cv_final_instruction = |{ cv_final_instruction } { lv_part }|.
      ENDIF.
    ENDLOOP.
    
  ENDMETHOD.

  METHOD validate_freetext.
    
    DATA: ls_msg TYPE bapiret2.
    
    ev_is_valid = abap_true.
    
    " Validate length
    IF strlen( iv_freetext ) > 1333.
      ev_is_valid = abap_false.
      ls_msg = VALUE #(
        type       = 'E'
        id         = 'ZMED_PH'
        number     = '001'
        message    = 'Free-text instruction exceeds maximum length of 1333 characters'
        message_v1 = strlen( iv_freetext )
      ).
      APPEND ls_msg TO et_messages.
    ENDIF.
    
    " Check for potentially dangerous content
    IF iv_freetext CS '<script' OR
       iv_freetext CS 'javascript:' OR
       iv_freetext CS '<iframe'.
      ev_is_valid = abap_false.
      ls_msg = VALUE #(
        type    = 'E'
        id      = 'ZMED_PH'
        number  = '002'
        message = 'Free-text contains invalid characters or content'
      ).
      APPEND ls_msg TO et_messages.
    ENDIF.
    
    " Check for minimum content
    IF iv_freetext IS NOT INITIAL AND strlen( iv_freetext ) < 5.
      ev_is_valid = abap_false.
      ls_msg = VALUE #(
        type    = 'W'
        id      = 'ZMED_PH'
        number  = '003'
        message = 'Free-text instruction is too short (minimum 5 characters)'
      ).
      APPEND ls_msg TO et_messages.
    ENDIF.
    
  ENDMETHOD.

  METHOD generate_display_text.
    
    DATA: lt_components TYPE TABLE OF string.
    
    " Build instruction from standard fields
    TRY.
        
        " Drug name
        ASSIGN COMPONENT 'DRUGNAME' OF STRUCTURE is_order 
          TO FIELD-SYMBOL(<lv_drugname>).
        IF <lv_drugname> IS ASSIGNED AND <lv_drugname> IS NOT INITIAL.
          APPEND <lv_drugname> TO lt_components.
        ENDIF.
        
        " Dose
        ASSIGN COMPONENT 'DOSE' OF STRUCTURE is_order 
          TO FIELD-SYMBOL(<lv_dose>).
        ASSIGN COMPONENT 'DOSE_UNIT' OF STRUCTURE is_order 
          TO FIELD-SYMBOL(<lv_dose_unit>).
        IF <lv_dose> IS ASSIGNED AND <lv_dose> IS NOT INITIAL.
          DATA(lv_dose_text) = |{ <lv_dose> } { <lv_dose_unit> }|.
          APPEND lv_dose_text TO lt_components.
        ENDIF.
        
        " Route
        ASSIGN COMPONENT 'APROUID' OF STRUCTURE is_order 
          TO FIELD-SYMBOL(<lv_route>).
        IF <lv_route> IS ASSIGNED AND <lv_route> IS NOT INITIAL.
          APPEND <lv_route> TO lt_components.
        ENDIF.
        
        " Frequency
        ASSIGN COMPONENT 'CYCLE_CODE' OF STRUCTURE is_order 
          TO FIELD-SYMBOL(<lv_cycle>).
        IF <lv_cycle> IS ASSIGNED AND <lv_cycle> IS NOT INITIAL.
          APPEND <lv_cycle> TO lt_components.
        ENDIF.
        
        " Duration
        ASSIGN COMPONENT 'ORDUR' OF STRUCTURE is_order 
          TO FIELD-SYMBOL(<lv_duration>).
        ASSIGN COMPONENT 'ORDURU' OF STRUCTURE is_order 
          TO FIELD-SYMBOL(<lv_duration_unit>).
        IF <lv_duration> IS ASSIGNED AND <lv_duration> IS NOT INITIAL.
          DATA(lv_duration_text) = |for { <lv_duration> } { <lv_duration_unit> }|.
          APPEND lv_duration_text TO lt_components.
        ENDIF.
        
      CATCH cx_root.
        " Continue with available components
    ENDTRY.
    
    " Combine all components
    rv_text = concat_lines_of( table = lt_components sep = `, ` ).
    
  ENDMETHOD.

ENDCLASS.
```

---

### STEP 4: Enhance DPC_EXT Methods

**Location**: `ZCL_ZORDERSET_ENTRY_DPC_EXT`

#### 4.1 Enhance CREATE_DEEP_ENTITY for MedicalOrderSet

```abap
METHOD /iwbep/if_mgw_appl_srv_runtime~create_deep_entity.
  
  " ... existing code ...
  
  CASE iv_entity_set_name.
    
    WHEN 'MedicalOrderSet'.
      
      " Existing implementation
      DATA: lr_med_deep_entity TYPE zcl_zorderset_master_mpc_ext=>ts_med_deep_entity.
      DATA: ls_import_data TYPE zcl_zorderset_entry_mpc_ext=>ts_med_deep_entity.
      
      io_data_provider->read_entry_data(
        IMPORTING es_data = ls_import_data
      ).
      
      " ========================================
      " NEW: Handle Free-text Instruction
      " ========================================
      
      " Check if custom/free-text mode
      IF ls_import_data-custom_order_flag = 'X'.
        
        " Validate free-text
        zcl_order_freetext_util=>validate_freetext(
          EXPORTING
            iv_freetext = ls_import_data-freetext_inst
          IMPORTING
            et_messages = DATA(lt_messages)
            ev_is_valid = DATA(lv_is_valid)
        ).
        
        " If validation fails, raise exception
        IF lv_is_valid = abap_false.
          
          " Add messages to OData error response
          mo_context->get_message_container( )->add_messages_from_bapi(
            it_bapi_messages         = lt_messages
            iv_determine_leading_msg = /iwbep/if_message_container=>gcs_leading_msg_search_option-first
          ).
          
          RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
            EXPORTING
              textid            = /iwbep/cx_mgw_busi_exception=>business_error
              message_container = mo_context->get_message_container( ).
              
        ENDIF.
        
        " Format the free-text instruction
        ls_import_data-freetext_inst = zcl_order_freetext_util=>format_instruction(
          iv_freetext = ls_import_data-freetext_inst
        ).
        
        " Set instruction source
        ls_import_data-instruction_source = 'F'.  " Free-text
        
      ELSE.
        " Standard mode - use existing calculation logic
        ls_import_data-instruction_source = 'S'.  " Standard
      ENDIF.
      
      " ========================================
      " NEW: Determine Field Visibility
      " ========================================
      
      " Get field visibility based on drug type
      DATA(ls_visibility) = zcl_order_freetext_util=>get_field_visibility(
        iv_drugid = ls_import_data-drugid
      ).
      
      " Set visibility flags (used by frontend)
      ls_import_data-show_meals_field         = ls_visibility-show_meals.
      ls_import_data-show_localization_field  = ls_visibility-show_localization.
      ls_import_data-show_flow_rate_field     = ls_visibility-show_flow_rate.
      
      " ========================================
      " Continue with existing logic
      " ========================================
      
      " If NOT custom mode, perform standard calculation
      IF ls_import_data-custom_order_flag <> 'X'.
        
        " Existing calculation logic
        CALL METHOD lo_orderset->calculate_infusion
          EXPORTING
            iv_entity_name          = iv_entity_name
            iv_entity_set_name      = iv_entity_set_name
            " ... other parameters ...
          IMPORTING
            er_deep_entity          = lr_med_deep_entity
          CHANGING
            cr_errorhandler         = lo_errorhandler.
        
      ELSE.
        
        " For custom orders, skip complex calculations
        " Just copy the data and format instruction
        MOVE-CORRESPONDING ls_import_data TO lr_med_deep_entity.
        
        " Generate final display text
        zcl_order_freetext_util=>merge_instructions(
          EXPORTING
            iv_freetext   = ls_import_data-freetext_inst
            is_order_data = ls_import_data
          CHANGING
            cv_final_instruction = lr_med_deep_entity-motx
        ).
        
      ENDIF.
      
      " Return result
      copy_data_to_ref(
        EXPORTING is_data = lr_med_deep_entity
        CHANGING  cr_data = er_deep_entity
      ).
      
  ENDCASE.
  
ENDMETHOD.
```

#### 4.2 Enhance DrugInfoSet to Include Field Visibility

```abap
METHOD druginfoset.
  
  " ... existing code to get drug info ...
  
  " NEW: Add field visibility information
  DATA(ls_visibility) = zcl_order_freetext_util=>get_field_visibility(
    iv_drugid    = lv_drugid
    iv_cpoe_type = ls_drug_info-cpoe_type
  ).
  
  " Add to entity
  ls_drug_entity-druginfo-show_meals_field        = ls_visibility-show_meals.
  ls_drug_entity-druginfo-show_localization_field = ls_visibility-show_localization.
  ls_drug_entity-druginfo-show_flow_rate_field    = ls_visibility-show_flow_rate.
  ls_drug_entity-druginfo-show_meal_desc          = ls_visibility-show_meal_desc.
  
  " ... rest of existing code ...
  
ENDMETHOD.
```

#### 4.3 Enhance StdOrdHeaderSet Creation

```abap
METHOD /iwbep/if_mgw_appl_srv_runtime~create_deep_entity.
  
  CASE iv_entity_set_name.
    
    WHEN 'StdOrdHeaderSet'.
      
      " ... existing code ...
      
      " Read data
      io_data_provider->read_entry_data(
        IMPORTING es_data = ls_data
      ).
      
      " NEW: Process free-text instructions in MO items
      LOOP AT ls_data-stdordmoset ASSIGNING FIELD-SYMBOL(<ls_mo>).
        
        IF <ls_mo>-custom_order_flag = 'X'.
          
          " Validate free-text
          zcl_order_freetext_util=>validate_freetext(
            EXPORTING
              iv_freetext = <ls_mo>-freetext_inst
            IMPORTING
              et_messages = lt_messages
              ev_is_valid = lv_is_valid
          ).
          
          IF lv_is_valid = abap_false.
            " Raise error
          ENDIF.
          
          " Format instruction
          <ls_mo>-freetext_inst = zcl_order_freetext_util=>format_instruction(
            iv_freetext = <ls_mo>-freetext_inst
          ).
          
          " Generate display text
          <ls_mo>-mostx = zcl_order_freetext_util=>generate_display_text(
            is_order = <ls_mo>
          ).
          
        ENDIF.
        
      ENDLOOP.
      
      " Continue with existing logic
      " ...
      
  ENDCASE.
  
ENDMETHOD.
```

---

### STEP 5: Add Helper Function Import (Optional but Recommended)

#### 5.1 Add Function Import to MPC_EXT

```abap
METHOD define.
  
  super->define( ).
  
  DATA(lo_model) = model.
  
  " Create function import for getting field visibility
  DATA(lo_function) = lo_model->create_function_import(
    iv_function_import_name = 'GetFieldVisibility'
  ).
  
  " Add parameters
  lo_function->create_input_parameter(
    iv_parameter_name = 'DrugId'
    iv_abap_fieldname = 'DRUGID'
    iv_parameter_type = 'Edm.String'
  ).
  
  " Define return type
  DATA(lo_return_type) = lo_model->create_complex_type(
    iv_complex_type_name = 'FieldVisibility'
  ).
  
  lo_return_type->create_property(
    iv_property_name  = 'ShowMeals'
    iv_abap_fieldname = 'SHOW_MEALS'
  ).
  
  lo_return_type->create_property(
    iv_property_name  = 'ShowLocalization'
    iv_abap_fieldname = 'SHOW_LOCALIZATION'
  ).
  
  lo_return_type->create_property(
    iv_property_name  = 'ShowFlowRate'
    iv_abap_fieldname = 'SHOW_FLOW_RATE'
  ).
  
  " Set return type
  lo_function->set_return_type_name( 'FieldVisibility' ).
  lo_function->set_return_multiplicity(
    /iwbep/if_mgw_med_odata_types=>gcs_cardinality-cardinality_1_1
  ).
  
ENDMETHOD.
```

#### 5.2 Implement Function Import in DPC_EXT

```abap
METHOD /iwbep/if_mgw_appl_srv_runtime~execute_action.
  
  CASE iv_action_name.
    
    WHEN 'GetFieldVisibility'.
      
      " Extract drug ID parameter
      DATA(lv_drugid) = VALUE #(
        it_parameter[ name = 'DrugId' ]-value OPTIONAL
      ).
      
      " Get field visibility
      DATA(ls_visibility) = zcl_order_freetext_util=>get_field_visibility(
        iv_drugid = lv_drugid
      ).
      
      " Prepare result structure
      DATA: BEGIN OF ls_result,
              show_meals        TYPE abap_bool,
              show_localization TYPE abap_bool,
              show_flow_rate    TYPE abap_bool,
            END OF ls_result.
      
      ls_result = CORRESPONDING #( ls_visibility ).
      
      " Return result
      copy_data_to_ref(
        EXPORTING is_data = ls_result
        CHANGING  cr_data = er_data
      ).
      
  ENDCASE.
  
ENDMETHOD.
```

---

## 🧪 Testing Strategy

### Unit Tests

```abap
CLASS ltc_test_freetext_util DEFINITION
  FOR TESTING
  RISK LEVEL HARMLESS
  DURATION SHORT.

  PRIVATE SECTION.
    METHODS:
      test_format_instruction FOR TESTING,
      test_validate_valid_text FOR TESTING,
      test_validate_invalid_text FOR TESTING,
      test_field_visibility_oral FOR TESTING,
      test_field_visibility_iv FOR TESTING,
      test_merge_instructions FOR TESTING.

ENDCLASS.

CLASS ltc_test_freetext_util IMPLEMENTATION.

  METHOD test_format_instruction.
    
    " Test basic formatting
    DATA(lv_result) = zcl_order_freetext_util=>format_instruction(
      iv_freetext = '  take with food  '
    ).
    
    cl_abap_unit_assert=>assert_equals(
      act = lv_result
      exp = 'Take with food.'
      msg = 'Should capitalize and add period'
    ).
    
  ENDMETHOD.

  METHOD test_validate_valid_text.
    
    " Test valid free-text
    zcl_order_freetext_util=>validate_freetext(
      EXPORTING
        iv_freetext = 'Take 1 tablet twice daily with meals'
      IMPORTING
        et_messages = DATA(lt_msg)
        ev_is_valid = DATA(lv_valid)
    ).
    
    cl_abap_unit_assert=>assert_true(
      act = lv_valid
      msg = 'Should be valid'
    ).
    
    cl_abap_unit_assert=>assert_initial(
      act = lt_msg
      msg = 'Should have no error messages'
    ).
    
  ENDMETHOD.

  METHOD test_field_visibility_oral.
    
    " Test visibility for oral medication
    DATA(ls_visibility) = zcl_order_freetext_util=>get_field_visibility(
      iv_drugid = '0000000123'  " Mock oral drug
    ).
    
    cl_abap_unit_assert=>assert_true(
      act = ls_visibility-show_meals
      msg = 'Should show meals field for oral drug'
    ).
    
    cl_abap_unit_assert=>assert_false(
      act = ls_visibility-show_flow_rate
      msg = 'Should not show flow rate for oral drug'
    ).
    
  ENDMETHOD.

  " ... more test methods ...

ENDCLASS.
```

---

## 📋 Implementation Checklist

### Database Layer
- [ ] Create append structure `ZA_STDORD_MO_FREETEXT`
- [ ] Add fields to `ZISH_STDORD_MO`
- [ ] Add fields to `ZISH_DOCORD_MO`
- [ ] Test database changes in DEV
- [ ] Create transport request

### OData Model Layer
- [ ] Enhance MPC_EXT with new properties
- [ ] Add field visibility properties
- [ ] Create `GetFieldVisibility` function import
- [ ] Regenerate service metadata
- [ ] Test in `/IWFND/GW_CLIENT`

### Business Logic Layer
- [ ] Create `ZCL_ORDER_FREETEXT_UTIL` class
- [ ] Implement `get_field_visibility()` method
- [ ] Implement `format_instruction()` method
- [ ] Implement `validate_freetext()` method
- [ ] Implement `merge_instructions()` method
- [ ] Create unit tests (80% coverage target)

### DPC_EXT Layer
- [ ] Enhance `CREATE_DEEP_ENTITY` for `MedicalOrderSet`
- [ ] Enhance `druginfoset()` method
- [ ] Enhance `CREATE_DEEP_ENTITY` for `StdOrdHeaderSet`
- [ ] Implement `GetFieldVisibility` action
- [ ] Add error handling

### Testing
- [ ] Unit tests for utility class
- [ ] Integration tests for OData operations
- [ ] Test with different drug types (oral, IV, external)
- [ ] Test validation logic
- [ ] Test error scenarios
- [ ] Performance testing

### Documentation
- [ ] Update API documentation
- [ ] Create frontend integration guide
- [ ] Document new fields and their usage
- [ ] Update existing documentation

### Deployment
- [ ] Deploy to DEV environment
- [ ] User acceptance testing
- [ ] Deploy to QA environment
- [ ] Performance testing in QA
- [ ] Deploy to PROD

---

## 🔄 Frontend Integration Points

### OData Calls Required

```javascript
// 1. Get drug with field visibility
this.getModel().read("/DrugInfoSet", {
    urlParameters: {
        Drugid: "0000000123",
        $expand: "DosageUnitSet"
    },
    success: function(oData) {
        // Use field visibility flags
        this.byId("mealsField").setVisible(oData.ShowMealsField);
        this.byId("localizationField").setVisible(oData.ShowLocalizationField);
        this.byId("flowRateField").setVisible(oData.ShowFlowRateField);
    }
});

// 2. Alternative: Call function import
this.getModel().callFunction("/GetFieldVisibility", {
    method: "POST",
    urlParameters: {
        DrugId: "0000000123"
    },
    success: function(oData) {
        // Set field visibility
        this.toggleFieldVisibility(oData);
    }
});

// 3. Create medical order with free-text
this.getModel().create("/MedicalOrderSet", {
    drugid: "0000000123",
    FreeTextInstruction: "Take 1 tablet twice daily with meals",
    CustomOrderFlag: "X",
    SimplifiedMode: "X",
    // ... other fields
}, {
    success: function(oData) {
        // Order created with free-text
        MessageToast.show("Order created successfully");
    }
});
```

---

## 🚀 Performance Considerations

1. **Caching Field Visibility**
   - Cache drug type information
   - Expected improvement: 30% faster field visibility checks

2. **Validation**
   - Client-side validation first (JavaScript)
   - Server-side validation as backup
   - Reduces unnecessary backend calls

3. **Text Length**
   - CHAR 1333 is substantial
   - Consider using CLOB if longer text needed
   - Add database index on `CUSTOM_ORDER_FLAG`

---

## 📊 Expected Timeline

| Phase | Duration | Effort |
|-------|----------|--------|
| Database Changes | 2 days | 1 developer |
| Business Logic Class | 3 days | 1 developer |
| OData Enhancement | 4 days | 1 developer |
| Unit Testing | 2 days | 1 developer |
| Integration Testing | 2 days | 1 developer |
| Documentation | 1 day | 1 developer |
| **Total** | **14 days** | **1 developer** |

---

## 💡 Additional Recommendations

### 1. **Add Audit Trail**
Track changes to free-text instructions:

```abap
" New table: ZISH_FREETEXT_LOG
FIELDS:
├── LOG_ID          - Unique log ID
├── ORDER_ID        - Order ID (STDORD_ID or DOCORD_ID)
├── ORDER_TYPE      - Type (STD, DOC, REV)
├── CHANGED_BY      - User who made change
├── CHANGED_DATE    - Change date
├── CHANGED_TIME    - Change time
├── OLD_TEXT        - Previous instruction
└── NEW_TEXT        - New instruction
```

### 2. **Add Text Templates**
Create common instruction templates:

```abap
" Table: ZISH_INSTRUCTION_TEMPLATE
FIELDS:
├── TEMPLATE_ID     - Template ID
├── TEMPLATE_NAME   - Template name
├── TEMPLATE_TEXT   - Template text with placeholders
├── DRUG_TYPE       - Applicable drug type
└── OU_SPECIFIC     - OU specific flag
```

### 3. **Add Spell Check/Suggestions**
Implement basic spell checking for common medical terms.

---

## 🎯 Success Criteria

✅ **Functionality**
- Physicians can enter free-text instructions
- Field visibility changes based on drug type
- Validation prevents invalid input
- Free-text merges properly with standard fields

✅ **Performance**
- Field visibility determination < 50ms
- Free-text validation < 100ms
- No impact on existing order creation performance

✅ **Quality**
- 80% unit test coverage
- All integration tests passing
- No production bugs in first 2 weeks

✅ **User Experience**
- Simplified order entry (feedback from physicians)
- Reduced clicks to complete order
- Improved prescription clarity

---

[← Back to Documentation Index](00_INDEX.md)
