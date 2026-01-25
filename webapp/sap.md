Page1
"dataSources": {
"ZORDERSET_ENTRY_SRV": {
"uri": "/sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/",
"type": "OData",
"settings": {
"odataVersion": "2.0"
METHOD /iwbep/if_mgw_appl_srv_runtime~create_deep_entity.
************************************************************************
*   Modification Log:                                                    *
*  ----------------------------------------------------------------------*
*   Changed by       : Thanapong C. (ZATOSABAP02)
*   Changed on       : 20.05.2020 14:49:16
*   Log No.          : 57621
*   Search Term      : CH01
*   Description      : Fixed print standing history form in TH
*  ----------------------------------------------------------------------*
* Create By        : Apichat Chuenprempree
* Application      : ISH-PA
* Date created     : 22.05.2020 14:21:49
* Change log       : CH02
* Description      : #57621 - Standing order enhancement
*                    + Add new field:
*                       AdminStartDate
*                       AdminStartTime
*                       AdminEndDate
*                       AdminEndTime
*                    - Remove field
*                       ValidDateFrom
*                       ValidTimeFrom
*                       ValidDateTo
*                       ValidTimeTo
*                    + Price
*----------------------------------------------------------------------*
**********************************************************************
* Move log to header class
**********************************************************************
    DATA: lo_orderset     TYPE REF TO zcl_orderset_api.
    DATA: lt_msg TYPE ishmed_t_bapiret2.
    DATA: lo_errorhandler TYPE REF TO cl_ishmed_errorhandling.

    DATA lv_langu TYPE sy-langu VALUE '2'. " CH01+

*BOI CH09
    DATA:
      ls_revord_in      TYPE zcl_zorderset_entry_mpc_ext=>ts_revord_deep_entity,
      ls_revord_out     TYPE zcl_zorderset_entry_mpc_ext=>ts_revord_deep_entity,
      ls_order_hdr_data TYPE zcl_ish_order_form=>ty_order_hdr_data,
      ls_order_item     TYPE zcl_ish_order_form=>ty_order_item,
      ls_docord_in      TYPE zcl_zorderset_entry_mpc_ext=>ts_docord_deep_entity,
      ls_docord_out     TYPE zcl_zorderset_entry_mpc_ext=>ts_docord_deep_entity.
*EOI CH09

*BOI CH11
    DATA:
      ls_doctorordfav TYPE zcl_zorderset_entry_mpc_ext=>ts_ordfav_deep_entity,

      lo_error        TYPE REF TO cl_ishmed_errorhandling.
*EOI CH11

    SET LOCALE LANGUAGE 'E'.

    CREATE OBJECT lo_orderset.

    CASE iv_entity_set_name.

      WHEN 'MedicalOrderSet'.

        DATA: lr_med_deep_entity TYPE zcl_zorderset_master_mpc_ext=>ts_med_deep_entity.
        DATA: lr_med_std_deep_entity TYPE zcl_zorderset_entry_mpc_ext=>ts_med_deep_entity.
        DATA: ls_import_data TYPE zcl_zorderset_entry_mpc_ext=>ts_med_deep_entity.
        DATA: lt_ordersetpatient TYPE zcl_zorderset_entry_mpc_ext=>tt_ordersetpatient,
              lt_infusionitem    TYPE zcl_zorderset_entry_mpc_ext=>tt_infusionitem.

        DATA: lt_stdord_mo     TYPE zish_t_stdord_mo,
              lt_stdord_mo_inf TYPE zish_t_stdord_inf,
              lt_return_mo     TYPE zcl_zorderset_entry_mpc_ext=>tt_medicalorder.

        DATA: ls_stdord        TYPE zish_stdord,
              ls_stdord_mo     LIKE LINE OF lt_stdord_mo,
              ls_stdord_mo_inf LIKE LINE OF lt_stdord_mo_inf.

        DATA: lv_rc            TYPE ish_method_rc,
              lt_mo_data       TYPE zish_t_stdord_mo_ret,
              lt_mo_inf_return TYPE zish_t_stdord_inf_ret,
              lt_mo_cds	       TYPE zish_t_stdord_cds,
              cr_errorhandler  TYPE REF TO cl_ishmed_errorhandling.

        DATA: cl_stdord_api TYPE REF TO zcl_stdord_api.

        REFRESH: lt_msg.

        CALL METHOD lo_orderset->calculate_infusion
          EXPORTING
            iv_entity_name          = iv_entity_name
            iv_entity_set_name      = iv_entity_set_name
            iv_source_name          = iv_source_name
            it_key_tab              = it_key_tab
            it_navigation_path      = it_navigation_path
            io_expand               = io_expand
            io_tech_request_context = io_tech_request_context
            io_data_provider        = io_data_provider
          IMPORTING
            er_deep_entity          = lr_med_deep_entity
          CHANGING
            cr_errorhandler         = lo_errorhandler.

        IF lo_errorhandler IS BOUND.

          CALL METHOD lo_errorhandler->get_messages
            IMPORTING
              t_messages = lt_msg.

          CALL METHOD lo_errorhandler->get_max_errortype
            IMPORTING
*             e_max_errortype =     " Text (15 characters)
              e_maxty = DATA(lv_max_error).

          IF lv_max_error EQ 'E'.
            mo_context->get_message_container( )->add_messages_from_bapi(
                                                                          it_bapi_messages = lt_msg
                                                                          iv_determine_leading_msg = /iwbep/if_message_container=>gcs_leading_msg_search_option-first
                                                                        ).

            RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
              EXPORTING
                textid            = /iwbep/cx_mgw_busi_exception=>business_error
                message_container = mo_context->get_message_container( ).
          ENDIF.
        ELSE.

          io_data_provider->read_entry_data(
                           IMPORTING
                               es_data = ls_import_data ).

          lt_ordersetpatient[] = ls_import_data-ordersetpatientset[].
          lt_infusionitem[] = ls_import_data-infusionitemset[].

          DATA(lw_ordersetpatient) = VALUE #( lt_ordersetpatient[ 1 ] OPTIONAL ).

          CREATE OBJECT cl_stdord_api.

          "STDORD_Header
          ls_stdord-einri = lw_ordersetpatient-einri.
          ls_stdord-falnr = lw_ordersetpatient-falnr.
          ls_stdord-lfdnr = lw_ordersetpatient-lfdnr.
          ls_stdord-orgfa = lw_ordersetpatient-orgfa.
          ls_stdord-orgpf = lw_ordersetpatient-orgpf.
          ls_stdord-patnr = lw_ordersetpatient-patnr.
          ls_stdord-physician_id = lw_ordersetpatient-physician_id.
          ls_stdord-stdord_id = '9999999999'.

          ls_stdord_mo-stdord_id = '9999999999'.
          ls_stdord_mo-stdord_item = ''.
*          LS_STDORD_MO-VALID_DATE_FROM = SY-DATUM.     "CH02-
*          LS_STDORD_MO-VALID_TIME_FROM = SY-UZEIT.     "CH02-
          ls_stdord_mo-admin_start_date = ls_import_data-admin_start_date.     "CH02+
          ls_stdord_mo-admin_start_time = ls_import_data-admin_start_time.     "CH02+

          ls_stdord_mo-admin_end_date = ls_import_data-admin_end_date.     "CH22+
          ls_stdord_mo-admin_end_time = ls_import_data-admin_end_time.     "CH22+

          ls_stdord_mo-selected_item = 'X'.
          ls_stdord_mo-solution_flag = ls_import_data-solution_flag.
          ls_stdord_mo-drugid = lr_med_deep_entity-drugid.
          ls_stdord_mo-dose = lr_med_deep_entity-dose.
          ls_stdord_mo-dose_unit = lr_med_deep_entity-dose_unit.
          ls_stdord_mo-motypid = ls_import_data-motypid.
          ls_stdord_mo-motype = ls_import_data-motype.
          ls_stdord_mo-moprint = ls_import_data-moprint.
          ls_stdord_mo-moprn = ls_import_data-moprn.
          ls_stdord_mo-compound = ls_import_data-compound.
          ls_stdord_mo-prncstx = ls_import_data-prncstx.
          ls_stdord_mo-mostx = ls_import_data-mostx. "CH02+
          ls_stdord_mo-purpose = ls_import_data-purpose. "CH02+
          ls_stdord_mo-aprouid = ls_import_data-aprouid.
          ls_stdord_mo-locid = ls_import_data-locid.
          ls_stdord_mo-cycle_code = ls_import_data-cycle_code.
          ls_stdord_mo-ordur = ls_import_data-ordur.
          ls_stdord_mo-orduru = ls_import_data-orduru.
          ls_stdord_mo-dispquan = ls_import_data-dispquan.
          ls_stdord_mo-dispquanu = ls_import_data-dispquanu.
          ls_stdord_mo-meal = ls_import_data-meal.
          ls_stdord_mo-mon = ls_import_data-mon.
          ls_stdord_mo-tue = ls_import_data-tue.
          ls_stdord_mo-wed = ls_import_data-wed.
          ls_stdord_mo-thu = ls_import_data-thu.
          ls_stdord_mo-fri = ls_import_data-fri.
          ls_stdord_mo-sat = ls_import_data-sat.
          ls_stdord_mo-sun = ls_import_data-sun.

          ls_stdord_mo-durstr_out  = ls_import_data-durstr_out.   " CH14.01+
          ls_stdord_mo-durstru     = ls_import_data-durstru.      " CH14.01+
          ls_stdord_mo-calcdur     = ls_import_data-calcdur.      " CH14.01+
          ls_stdord_mo-calcduru    = ls_import_data-calcduru.     " CH14.01+

          ls_stdord_mo-strgthdos   = ls_import_data-strgthdos.    " CH15+
          ls_stdord_mo-comp_type   = ls_import_data-comp_type.    " CH15+
          ls_stdord_mo-comp_used   = ls_import_data-comp_used.    " CH15+

          APPEND ls_stdord_mo TO lt_stdord_mo.

          LOOP AT lt_infusionitem INTO DATA(lw_infusionitem).
            CLEAR: ls_stdord_mo_inf.
            ls_stdord_mo_inf-stdord_id = ls_stdord_mo-stdord_id.
            ls_stdord_mo_inf-drugid = lw_infusionitem-drugid.
            ls_stdord_mo_inf-drugtyp = lw_infusionitem-drugtyp.
            ls_stdord_mo_inf-recquan = lw_infusionitem-recquan.
            ls_stdord_mo_inf-recquanu = lw_infusionitem-recquanu.

            APPEND ls_stdord_mo_inf TO lt_stdord_mo_inf.

          ENDLOOP.

          TRY.

              CALL METHOD cl_stdord_api->create_mo
                EXPORTING
                  is_stdord             = ls_stdord
                  it_mo_data            = lt_stdord_mo
                  it_mo_inf_data        = lt_stdord_mo_inf
                  iv_mode               = zcl_stdord_api=>gc_mode-calcualtion
                  iv_cal_from_issue_qty = ls_import_data-is_cal_from_issue_qty  "CH15+
                IMPORTING
                  ev_rc                 = lv_rc
                  et_mo_data            = lt_mo_data
                  et_mo_inf_return      = lt_mo_inf_return
                  et_mo_cds             = lt_mo_cds
                CHANGING
                  cr_errorhandler       = cr_errorhandler.

            CATCH cx_root.
          ENDTRY.

          IF cr_errorhandler IS BOUND.

          ENDIF.

        ENDIF.

* BOI CH036.01
        " Recalculate the dosage from the issue QTY (Calc. from flow rate)
        IF  ls_import_data-durstr_out IS NOT INITIAL
       AND  ls_import_data-durstru IS NOT INITIAL
       AND  ls_import_data-calcdur IS NOT INITIAL
       AND  ls_import_data-calcduru IS NOT INITIAL
       AND  ls_import_data-is_cal_from_issue_qty IS INITIAL
       AND  ls_import_data-motypid EQ zcl_medph_constants=>co_order_type_inpatient
       AND  zcl_ish_order_util=>is_cpoe_typ_iv_fluid( lr_med_deep_entity-drugid )
       AND  lines( lt_infusionitem ) = 1.

          CLEAR ls_stdord_mo.
          ls_stdord_mo = VALUE #( lt_stdord_mo[ 1 ] OPTIONAL ).

          IF zcl_ish_order_util=>is_calc_dosage_from_issueqty( iv_drugid    = ls_stdord_mo-drugid
                                                               iv_dose      = ls_stdord_mo-dose
                                                               iv_dose_unit = ls_stdord_mo-dose_unit ).

            lt_stdord_mo     = CORRESPONDING #( lt_mo_data ).

            ls_import_data-is_cal_from_issue_qty = abap_true.

            CLEAR: lv_rc,
                   lt_mo_data[],
                   lt_mo_inf_return[],
                   lt_mo_cds[].

            TRY.

                CALL METHOD cl_stdord_api->create_mo
                  EXPORTING
                    is_stdord             = ls_stdord
                    it_mo_data            = lt_stdord_mo
                    it_mo_inf_data        = lt_stdord_mo_inf
                    iv_mode               = zcl_stdord_api=>gc_mode-calcualtion
                    iv_cal_from_issue_qty = ls_import_data-is_cal_from_issue_qty
                  IMPORTING
                    ev_rc                 = lv_rc
                    et_mo_data            = lt_mo_data
                    et_mo_inf_return      = lt_mo_inf_return
                    et_mo_cds             = lt_mo_cds
                  CHANGING
                    cr_errorhandler       = cr_errorhandler.

              CATCH cx_root.
            ENDTRY.
          ENDIF.
        ENDIF.
* EOI CH036.01

        DATA(lw_mo_data) = VALUE #( lt_mo_data[ 1 ] OPTIONAL ).    "CH036.01+

        MOVE-CORRESPONDING lr_med_deep_entity-infusionitemset[] TO lr_med_std_deep_entity-infusionitemset[].

        IF lines( lr_med_std_deep_entity-infusionitemset ) > 1.

          LOOP AT lr_med_std_deep_entity-infusionitemset ASSIGNING FIELD-SYMBOL(<lw_infusion>).
            DATA(lw_inf_ret) = VALUE #( lt_mo_inf_return[ drugid = <lw_infusion>-drugid ] OPTIONAL ).
            IF lw_inf_ret IS NOT INITIAL.
              <lw_infusion>-final_dose = lw_inf_ret-final_dose.
              <lw_infusion>-final_doseu = lw_inf_ret-final_doseu.
            ENDIF.
          ENDLOOP.

        ELSE.
          READ TABLE lr_med_std_deep_entity-infusionitemset ASSIGNING <lw_infusion> INDEX 1.
          IF sy-subrc = 0.
            lw_inf_ret = VALUE #( lt_mo_inf_return[ drugid = <lw_infusion>-drugid drugtyp = '' ] OPTIONAL ).
            IF lw_inf_ret IS NOT INITIAL.
              <lw_infusion>-final_dose = lw_inf_ret-final_dose.
              <lw_infusion>-final_doseu = lw_inf_ret-final_doseu.

* BOI CH036.01
              IF ls_import_data-is_cal_from_issue_qty IS NOT INITIAL
             AND lw_mo_data-motypid EQ zcl_medph_constants=>co_order_type_inpatient
             AND zcl_ish_order_util=>is_cpoe_typ_iv_fluid( lw_mo_data-drugid ) .
                <lw_infusion>-recquan  = lw_inf_ret-recquan.
                <lw_infusion>-recquanu = lw_inf_ret-recquanu.
              ENDIF.
* EOI CH036.01

            ENDIF.
          ENDIF.
        ENDIF.

*        DATA(lw_mo_data) = VALUE #( lt_mo_data[ 1 ] OPTIONAL ).    "CH036.01-

        lr_med_std_deep_entity-motx = lr_med_deep_entity-motx.

        IF lr_med_deep_entity-drugname IS NOT INITIAL.
          lr_med_std_deep_entity-drugname = lr_med_deep_entity-drugname.
        ELSE.
          lr_med_std_deep_entity-drugname = lw_mo_data-drugname.
        ENDIF.

        lr_med_std_deep_entity-drugid = lr_med_deep_entity-drugid.

* BOI CH036.01
        IF ls_import_data-is_cal_from_issue_qty IS NOT INITIAL
       AND lw_mo_data-motypid EQ zcl_medph_constants=>co_order_type_inpatient
       AND zcl_ish_order_util=>is_cpoe_typ_iv_fluid( lw_mo_data-drugid ) .
          lr_med_std_deep_entity-dose      = lw_mo_data-dose_out.
          lr_med_std_deep_entity-dose_unit = lw_mo_data-dose_unit_out.
        ELSE.
* EOI CH036.01
          lr_med_std_deep_entity-dose = lr_med_deep_entity-dose.
          lr_med_std_deep_entity-dose_unit = lr_med_deep_entity-dose_unit.
        ENDIF.                                                              "CH036.01+

        lr_med_std_deep_entity-dispquan = lw_mo_data-dispquan.
        lr_med_std_deep_entity-dispquanu = lw_mo_data-dispquanu.
*        LR_MED_STD_DEEP_ENTITY-VALID_DATE_TO = LW_MO_DATA-VALID_DATE_TO.     "CH02-
*        LR_MED_STD_DEEP_ENTITY-VALID_TIME_TO = LW_MO_DATA-VALID_TIME_TO.     "CH02-

* BOD CH26-
** BOI CH02+
*        IF ls_import_data-admin_start_date IS INITIAL
*          AND lw_mo_data-admin_start_date IS NOT INITIAL
*          AND ls_import_data-ordur IS NOT INITIAL.
** EOI CH02+
* EOD CH26-
* BOI CH26+
        IF ls_import_data-admin_start_date IS NOT INITIAL.
          lr_med_std_deep_entity-admin_start_date = ls_import_data-admin_start_date.
          lr_med_std_deep_entity-admin_start_time = ls_import_data-admin_start_time.
        ELSEIF lw_mo_data-admin_start_date IS NOT INITIAL
          AND ls_import_data-ordur IS NOT INITIAL.
* EOI CH26+
          lr_med_std_deep_entity-admin_start_date = lw_mo_data-admin_start_date.     "CH22+
          lr_med_std_deep_entity-admin_start_time = lw_mo_data-admin_start_time.     "CH22+
        ENDIF.    "CH02+

        lr_med_std_deep_entity-admin_end_date = lw_mo_data-admin_end_date.     "CH02+
        lr_med_std_deep_entity-admin_end_time = lw_mo_data-admin_end_time.     "CH02+
        lr_med_std_deep_entity-ordur        = lw_mo_data-ordur.       "CH02+
        lr_med_std_deep_entity-orduru       = lw_mo_data-orduru.      "CH02+
        lr_med_std_deep_entity-orduru_desc  = lw_mo_data-orduru_desc.
        lr_med_std_deep_entity-prncstx      = lw_mo_data-prncstx.     "CH02+
        lr_med_std_deep_entity-mostx        = lw_mo_data-mostx.       "CH02+
        lr_med_std_deep_entity-price        = lw_mo_data-price.       "CH02+
        lr_med_std_deep_entity-currency     = lw_mo_data-currency.    "CH02+
        lr_med_std_deep_entity-total_price  = lw_mo_data-total_price. "CH02+

* BOI CH14.02
        CALL METHOD zcl_medph_orderset_util=>get_localization_text
          EXPORTING
            iv_locid   = lw_mo_data-locid                   " Medication: Localization ID
          IMPORTING
            ev_locdesc = lr_med_std_deep_entity-locdesc.    " Medication: Localization - Description
* EOI CH14.02

        IF lines( lt_mo_data ) = 1.
          "Get formulary
          SELECT SINGLE *
            INTO @DATA(ls_formulary)
            FROM n1formulary
            WHERE drugid   = @lr_med_deep_entity-drugid.
          IF sy-subrc = 0.
            lr_med_std_deep_entity-indisdos    = ls_formulary-indisdos.
            lr_med_std_deep_entity-disppkg    = ls_formulary-disppkg.
          ENDIF.
        ENDIF.

        copy_data_to_ref(
        EXPORTING
         is_data = lr_med_std_deep_entity
        CHANGING
         cr_data = er_deep_entity
        ).

      WHEN 'StdOrdHeaderSet'.
        DATA: lr_stdord_deep_entity TYPE zcl_zorderset_entry_mpc_ext=>ts_stdord_deep_entity.
        DATA: lr_stdord             TYPE REF TO zcl_stdord_api.
        DATA: lr_data_provider      TYPE REF TO zcl_ish_stdord_form_utilities.

        DATA: lt_keys               TYPE /iwbep/t_mgw_tech_pairs.
        DATA: ls_stdord_frm         TYPE zish_stdord.
        DATA: ls_stdord_itm_frm     TYPE zish_s_stdord_form_item.

        DATA: ls_data               TYPE zcl_zorderset_entry_mpc_ext=>ts_stdord_deep_entity.
        DATA: ls_form_data           TYPE zcl_ish_stdord_form_utilities=>gty_data.
        DATA: ls_output_param       TYPE sfpoutputparams.

        CREATE OBJECT lr_stdord.

        io_data_provider->read_entry_data(
                              IMPORTING
                                  es_data = ls_data ).

        DATA(lv_mode) = ls_data-dmode.

        IF lv_mode = zcl_stdord_api=>gc_mode-preview.

          " Mapping data
          ls_stdord_frm         = CORRESPONDING #( ls_data ).
          ls_stdord_itm_frm-mo  = CORRESPONDING #( ls_data-stdordmoset[] ).
          ls_stdord_itm_frm-inf = CORRESPONDING #( ls_data-stdordmoinfusionset[] ).
          ls_stdord_itm_frm-co  = CORRESPONDING #( ls_data-stdordcoset[] ).
          ls_stdord_itm_frm-po  = CORRESPONDING #( ls_data-stdordposet[] ).
          ls_stdord_itm_frm-fld = CORRESPONDING #( ls_data-stdordfolderset[] ).

* BoD - CH01
*          ZCL_ISH_STDORD_FORM_UTILITIES=>GET_LANGU_FOR_PATNR(
*            EXPORTING
*              IV_EINRI = CONV #( LS_DATA-EINRI )    " Institution
*              IV_PATNR = CONV #( LS_DATA-PATNR )    " IS-H: Patient Number
*            IMPORTING
*              EV_LANGU = DATA(LV_LANGU)    " ABAP System Field: Language Key of Text Environment
*          ).
* EoD - CH01

          ls_stdord_frm-create_date = sy-datum.

*  "Initiate the data provider
          CREATE OBJECT lr_data_provider
            EXPORTING
              iv_einri             = CONV #( ls_data-einri )
              iv_patnr             = CONV #( ls_data-patnr )
              iv_falnr             = CONV #( ls_data-falnr )
              iv_lfdnr             = CONV #( ls_data-lfdnr )
              iv_standing_order_id = ls_data-stdord_id
              iv_include_all       = abap_false
              iv_selected          = abap_true
              iv_form_name         = zcl_ish_stdord_history_form=>gc_constants-formname
              iv_ordset_id         = CONV #( ls_data-orderset_id )
              iv_ordset_version    = CONV #( ls_data-orderset_version )
*             is_tnf03             = ls_tnf03
              iv_langu             = lv_langu
              iv_preview           = abap_true
              is_stdord            = ls_stdord_frm
              is_stdord_item       = ls_stdord_itm_frm.

          "Get Common Data
          lr_data_provider->get_data(
            IMPORTING
              es_data  = ls_form_data    " Structure for Consent form based on NBEW
          ).

          "Set pdf param
          ls_output_param-getpdf = 'X'.

          lr_data_provider->print_forms(
            EXPORTING
              iv_form_name    = zcl_ish_stdord_history_form=>gc_constants-formname   " PDF-Based .Forms: Form Name
              is_data         = ls_form_data
*           is_docparams    =                         " Form Parameters for Form Processing
              is_outputparams = ls_output_param         " Form Processing Output Parameter
            IMPORTING
              ev_pdf_output   = DATA(lv_pdf_output)
          ).

          ls_data-pdf = lv_pdf_output.

          copy_data_to_ref( EXPORTING is_data = ls_data
                       CHANGING  cr_data = er_deep_entity ).

        ELSE.

          lr_stdord->create_order_from_stdord(
            EXPORTING
              iv_entity_name          = iv_entity_name
              iv_entity_set_name      = iv_entity_set_name
              iv_source_name          = iv_source_name
              io_data_provider        = io_data_provider          " MGW Entry Data Provider
              it_key_tab              = it_key_tab                " table for name value pairs
              it_navigation_path      = it_navigation_path        " table of navigation paths
              io_expand               = io_expand                 " Expand Comparator Interface
              io_tech_request_context = io_tech_request_context   " Request Details for Entity Create Operation
            IMPORTING
              er_deep_entity          = er_deep_entity
          ).

        ENDIF.

        IF lo_errorhandler IS BOUND.

          CALL METHOD lo_errorhandler->get_messages
            IMPORTING
              t_messages = lt_msg.

          CALL METHOD lo_errorhandler->get_max_errortype
            IMPORTING
*             e_max_errortype =     " Text (15 characters)
              e_maxty = lv_max_error.

          IF lv_max_error EQ 'E'.
            mo_context->get_message_container( )->add_messages_from_bapi(
                                                                          it_bapi_messages = lt_msg
                                                                          iv_determine_leading_msg = /iwbep/if_message_container=>gcs_leading_msg_search_option-first
                                                                        ).

            RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
              EXPORTING
                textid            = /iwbep/cx_mgw_busi_exception=>business_error
                message_container = mo_context->get_message_container( ).
          ENDIF.

        ENDIF.

      WHEN 'DrugSubstituteSet'.

        DATA: ls_mo_data TYPE zcl_zorderset_entry_mpc_ext=>ts_drugsub_deep_entity,
              lt_stdord  TYPE zcl_zorderset_entry_mpc_ext=>tt_stdord_mo_deep_entity.

        io_data_provider->read_entry_data( IMPORTING es_data = ls_mo_data  ).

* BOI CH17+
        IF ls_mo_data-motyp IS INITIAL.
          "Skip drug substitution logic
        ELSE.
* EOI CH17+

          "Call to business class
          "1. Check Drug Substitute
          "2. TBD, Check if infusion drug is available
          LOOP AT ls_mo_data-stdordmoset ASSIGNING FIELD-SYMBOL(<fs_mo>).

            DATA(lt_moinf) = ls_mo_data-stdordmoinfusionset.

            DELETE lt_moinf WHERE stdord_item NE <fs_mo>-stdord_item.

            CALL METHOD zcl_ish_order_api=>get_substitution_drugs
              EXPORTING
                iv_purpose = ls_mo_data-motyp
                iv_patnr   = ls_mo_data-patnr
                iv_orgfa   = ls_mo_data-orgfa
                iv_orgpf   = ls_mo_data-orgpf
                iv_bewty   = ls_mo_data-bewty
                it_moinf   = lt_moinf
              CHANGING
                cs_order   = <fs_mo>.

          ENDLOOP.

        ENDIF.  "CH17+

        copy_data_to_ref( EXPORTING is_data = ls_mo_data
                       CHANGING  cr_data = er_deep_entity ).

      WHEN 'DrugIDSet'.
        CALL METHOD zcl_ish_order_api=>get_multiple_drug_unit
          EXPORTING
            iv_entity_name          = iv_entity_name
            iv_entity_set_name      = iv_entity_set_name
            iv_source_name          = iv_source_name
            io_data_provider        = io_data_provider
            it_key_tab              = it_key_tab
            it_navigation_path      = it_navigation_path
            io_expand               = io_expand
            io_tech_request_context = io_tech_request_context
          IMPORTING
            er_deep_entity          = er_deep_entity.

*BOI CH09
*BOI CH10
      WHEN 'DoctorOrdHeaderSet'.

        io_data_provider->read_entry_data( IMPORTING es_data = ls_docord_in  ).

        CASE ls_docord_in-dmode.
          WHEN zcl_order_api=>gc_mode-preview.

            zcl_ish_order_api=>print_preview_doctor_order( EXPORTING is_docord_entity = ls_docord_in
                                                                     iv_langu         = lv_langu
                                                           IMPORTING es_docord_entity = ls_docord_out ).

** BOI CH034
*          WHEN zcl_order_api=>gc_mode-test_co.
*
*            zcl_ish_order_api=>check_co_order( EXPORTING is_docord_entity = ls_docord_in
*                                                         iv_dmode         = zcl_order_api=>gc_mode-test_co
*                                               IMPORTING es_docord_entity = ls_docord_out ).
*
** EOI CH034
          WHEN OTHERS.

            zcl_ish_order_api=>submit_doctor_order( EXPORTING is_docord_entity         = ls_docord_in
                                                    IMPORTING es_docord_entity         = ls_docord_out ).
        ENDCASE.

        copy_data_to_ref(
        EXPORTING
          is_data = ls_docord_out
        CHANGING
          cr_data = er_deep_entity ).
*EOI CH10
      WHEN gc_entity_set_name-revorderheaderset.

        io_data_provider->read_entry_data( IMPORTING es_data = ls_revord_in  ).

        CASE ls_revord_in-dmode.
          WHEN zcl_order_api=>gc_mode-preview.

            zcl_ish_order_api=>print_preview_review_order( EXPORTING is_revord_entity = ls_revord_in
                                                                     iv_langu         = lv_langu
                                                           IMPORTING es_revord_entity = ls_revord_out ).

          WHEN OTHERS.

            zcl_ish_order_api=>submit_review_order( EXPORTING is_revord_entity         = ls_revord_in
                                                    IMPORTING es_revord_entity         = ls_revord_out ).

        ENDCASE.

        copy_data_to_ref(
        EXPORTING
          is_data = ls_revord_out
        CHANGING
          cr_data = er_deep_entity ).

        IF lo_errorhandler IS BOUND.

          CALL METHOD lo_errorhandler->get_messages
            IMPORTING
              t_messages = lt_msg.

          CALL METHOD lo_errorhandler->get_max_errortype
            IMPORTING
*             e_max_errortype =     " Text (15 characters)
              e_maxty = lv_max_error.

          IF lv_max_error EQ 'E'.
            mo_context->get_message_container( )->add_messages_from_bapi( it_bapi_messages         = lt_msg
                                                                          iv_determine_leading_msg = /iwbep/if_message_container=>gcs_leading_msg_search_option-first
                                                                        ).

            RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
              EXPORTING
                textid            = /iwbep/cx_mgw_busi_exception=>business_error
                message_container = mo_context->get_message_container( ).
          ENDIF.

        ENDIF.
*EOI CH09
*BOI CH11
      WHEN gc_entity_set_name-orderfavoriteset.

        io_data_provider->read_entry_data( IMPORTING es_data = ls_doctorordfav  ).

        LOOP AT ls_doctorordfav-doctorordfavheaderset ASSIGNING FIELD-SYMBOL(<ls_favorite_hdr>).
          <ls_favorite_hdr>-physician_id = |{ <ls_favorite_hdr>-physician_id ALPHA = IN }|.
        ENDLOOP.

        DATA(lo_order) = NEW zcl_ish_doctor_order( ).

        lo_order->adjust_favorite(
          EXPORTING
            is_favorite     = ls_doctorordfav
          IMPORTING
            es_favorite     = DATA(ls_fav_ret)
          CHANGING
            co_errorhandler = lo_error    " ISHMED: Class for Error Handling
        ).

        copy_data_to_ref(
          EXPORTING
            is_data = ls_fav_ret
          CHANGING
            cr_data = er_deep_entity ).

*EOI CH11
    ENDCASE.

  ENDMETHOD.
  METHOD /iwbep/if_mgw_appl_srv_runtime~execute_action.

    DATA: lo_stdord_api TYPE REF TO zcl_stdord_api.
    DATA: lt_msg TYPE ishmed_t_bapiret2.

    SET LOCALE LANGUAGE 'E'.

    CREATE OBJECT lo_stdord_api.

    CASE iv_action_name.
      WHEN 'CheckCODuplicate'.

        DATA: lv_patnr TYPE patnr,
              lv_falnr TYPE falnr.
        DATA: lt_clinical_order  TYPE STANDARD TABLE OF zish_ordsetm_co,
              lw_clinal_order    LIKE LINE OF lt_clinical_order,
              lt_orderset_return TYPE zcl_zorderset_entry_mpc_ext=>tt_ordersetreturnmsg.

        DATA: lo_errorhandler TYPE REF TO cl_ishmed_errorhandling.

        lv_patnr = VALUE #( it_parameter[ name = 'PatientNo' ]-value OPTIONAL ).
        lv_falnr = VALUE #( it_parameter[ name = 'CaseNo' ]-value OPTIONAL ).

        lw_clinal_order-talst = VALUE #( it_parameter[ name = 'ServiceCode' ]-value OPTIONAL ).
        lw_clinal_order-service_text = VALUE #( it_parameter[ name = 'ServiceText' ]-value OPTIONAL ).
        lw_clinal_order-odate = VALUE #( it_parameter[ name = 'NoDay' ]-value OPTIONAL ).

        APPEND lw_clinal_order TO lt_clinical_order.

        CALL METHOD lo_stdord_api->check_co_duplicate
          EXPORTING
            it_clinical_order = lt_clinical_order
            iv_patnr          = lv_patnr
            iv_falnr          = lv_falnr
          CHANGING
            cr_errorhandler   = lo_errorhandler.

        IF lo_errorhandler IS BOUND.

          CALL METHOD lo_errorhandler->get_messages
            IMPORTING
              t_messages = lt_msg.

          CALL METHOD lo_errorhandler->get_max_errortype
            IMPORTING
              e_maxty = DATA(lv_max_error).

          IF lv_max_error EQ 'E'.
            mo_context->get_message_container( )->add_messages_from_bapi(
                                                                          it_bapi_messages = lt_msg
                                                                          iv_determine_leading_msg = /iwbep/if_message_container=>gcs_leading_msg_search_option-first
                                                                        ).

            RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
              EXPORTING
                textid            = /iwbep/cx_mgw_busi_exception=>business_error
                message_container = mo_context->get_message_container( ).
          ENDIF.

        ENDIF.

        lt_orderset_return = CORRESPONDING #( lt_msg ).

        copy_data_to_ref(
        EXPORTING
         is_data = lt_orderset_return
        CHANGING
         cr_data = er_data
        ).

      WHEN 'MOCalculate'.

        TRY.
            CALL METHOD lo_stdord_api->calculate_mo
              EXPORTING
                iv_action_name          = iv_action_name
                it_parameter            = it_parameter
                io_tech_request_context = io_tech_request_context
              IMPORTING
                et_return_mo            = DATA(lt_return_mo).
          CATCH /iwbep/cx_mgw_busi_exception .
          CATCH /iwbep/cx_mgw_tech_exception .
        ENDTRY.

        copy_data_to_ref(
           EXPORTING
             is_data = lt_return_mo
            CHANGING
             cr_data = er_data
            ).

      WHEN 'SetAllergyFlagToPatient'.

        DATA: ls_rn2ad_pat TYPE rn2ad_pat.
        DATA:  lt_ishmed_ad_allergy TYPE ishmed_t_rn2ad_allergy.
        DATA:  lt_ishmed_ad_react TYPE ishmed_t_rn2ad_react.
        DATA: lv_rc TYPE ish_method_rc.
        DATA: gx_root TYPE REF TO cx_root.

        lv_patnr = VALUE #( it_parameter[ name = 'Patnr' ]-value OPTIONAL ).
        DATA(lv_state_total) = VALUE #( it_parameter[ name = 'State_total' ]-value OPTIONAL ).

        lv_patnr = |{ lv_patnr  ALPHA = IN }|.

        ls_rn2ad_pat-patnr =  lv_patnr.
        ls_rn2ad_pat-state_total =  lv_state_total.

        TRY.

            CALL METHOD cl_ishmed_ad_data_provider=>put_allergy_document
              EXPORTING
                i_patnr              = lv_patnr
              CHANGING
                i_rn2ad_pat          = ls_rn2ad_pat
                it_ishmed_ad_allergy = lt_ishmed_ad_allergy
                it_ishmed_ad_react   = lt_ishmed_ad_react.
          CATCH cx_ishmed_ad_exception INTO gx_root.
            lv_rc = 4.

        ENDTRY.

        IF lv_rc <> 0.
          ROLLBACK WORK.
        ELSE.
          COMMIT WORK AND WAIT.
        ENDIF.

        REFRESH: lt_orderset_return.

        copy_data_to_ref(
           EXPORTING
             is_data = lt_orderset_return
            CHANGING
             cr_data = er_data
            ).

    ENDCASE.

**TRY.
*CALL METHOD SUPER->/IWBEP/IF_MGW_APPL_SRV_RUNTIME~EXECUTE_ACTION
**  EXPORTING
**    iv_action_name          =
**    it_parameter            =
**    io_tech_request_context =
**  IMPORTING
**    er_data                 =
*    .
** CATCH /iwbep/cx_mgw_busi_exception .
** CATCH /iwbep/cx_mgw_tech_exception .
**ENDTRY.
  ENDMETHOD.
  METHOD /iwbep/if_mgw_appl_srv_runtime~get_expanded_entity.
************************************************************************
*   Modification Log:                                                    *
*  ----------------------------------------------------------------------*
*   Changed by       : Chonchanok U. (ZATOSABAP22)
*   Changed on       : 05.02.2020 14:49:16
*   Log No.          : 12900
*   Search Term      : CH00
*   Description      : Handle get data with expanded mode
*  ----------------------------------------------------------------------*
* Changed by       : Chonchanok U. (ZATOSABAP22)
* Changed on       : 05.02.2020 14:50:46
* Log No.          : 12900
* Search Term      : CH01
* Description      : Filter out the unit which cannot convert
*----------------------------------------------------------------------*
* Create By        : Apichat Chuenprempree
* Application      : ISH-PA
* Date created     : 14.05.2020 11:48:32
* Change log       : CH02
* Description      : Add template logic
*----------------------------------------------------------------------*
* Create By        : Apichat Chuenprempree
* Application      : ISH-PA
* Date created     : 22.05.2020 14:21:49
* Change log       : CH03
* Description      : #57621 - Standing order enhancement
*                    + Add new field:
*                       AdminStartDate
*                       AdminStartTime
*                       AdminEndDate
*                       AdminEndTime
*                    - Remove field
*                       ValidDateFrom
*                       ValidTimeFrom
*                       ValidDateTo
*                       ValidTimeTo
*                    - Get sale price
*                    - Material No.
*----------------------------------------------------------------------*
* Changed by       : Akkarush S. (ZATOSABAP14)
* Changed on       : 17.09.2020 12:00:00
* Log No.          : XXX
* Search Term      : CH05
* Description      : get Doctor Order data with expanded mode.
*  ----------------------------------------------------------------------*
**********************************************************************
* Move log change to header class
**********************************************************************

    DATA: lo_tech_request_context TYPE REF TO /iwbep/if_mgw_req_entityset.
    DATA: lt_filter_select_options TYPE /iwbep/t_mgw_select_option.
    DATA: lv_ordset_id      TYPE zde_ordset_id,
          lv_ordset_version TYPE zde_orderset_version,
          lv_patnr          TYPE patnr,
          lv_orgfa          TYPE nzuwfa,
          lv_orgpf          TYPE nzuwpf,
          lv_einri          TYPE einri,
          lv_falnr          TYPE falnr,
          lv_lfdnr          TYPE lfdbew,
          lv_bewty          TYPE nbew-bewty,
          lv_phy_id         TYPE zde_physician_id,
          lv_purpose        TYPE n1me_ord_purpose,
          lv_falar          TYPE fallart, "CH03+
          lv_meordid        TYPE n1me_meordid, "CH05.
          lv_infusionflag   TYPE char1, "CH05.
          lv_tpflag         TYPE char1, "CH06
          lv_mode           TYPE ndoc-dtid,     "CH17.01+
          lv_drugname       TYPE n1me_drugname, "CH17.01+
          lv_ext_drug_flag  TYPE flag. "CH17.01+

* Begin of ins CH02+
    DATA:             lv_tpgid TYPE n1me_tpgid,
                      lv_tpid  TYPE n1me_tpid.

    DATA: lt_infusionitem     TYPE TABLE OF zcl_zorderset_entry_mpc_ext=>ts_infusionitem.
    DATA: lt_infusiondoseunit TYPE TABLE OF zcl_zorderset_entry_mpc_ext=>ts_infusiondoseunit.
    DATA: lv_drugastr     TYPE n1me_drugastr.
    DATA: lr_errorhandler TYPE REF TO cl_ishmed_errorhandling.
* End of ins CH02+

* BOI CH04.01
    DATA: lt_key_tab          TYPE /iwbep/t_mgw_tech_pairs.

    DATA: lv_ordertype  TYPE char2,
          lv_displayall TYPE abap_bool,
          lv_parva      TYPE usr05-parva.   "CH23+

    DATA: ls_copy_entity    TYPE zcl_zorderset_entry_mpc_ext=>ts_copyhierarchy_deep_entity.
* EOI CH04.01

    SET LOCALE LANGUAGE 'E'.

    lo_tech_request_context ?= io_tech_request_context.
    lt_filter_select_options = lo_tech_request_context->get_filter( )->get_filter_select_options( ).

    lt_key_tab  = lo_tech_request_context->get_source_keys( ).                              "+CH04.01

    CASE iv_entity_set_name.
**********************************************************************
* OrderSetHeaderSet
**********************************************************************
      WHEN 'OrderSetHeaderSet'.

        DATA: ls_entityset TYPE zcl_zorderset_entry_mpc_ext=>ts_deep_entity.
        DATA: lt_ordersetausr  TYPE STANDARD TABLE OF zcl_zorderset_master_mpc=>ts_usergroupco
                                         WITH NON-UNIQUE SORTED KEY orderset_id COMPONENTS order_type_id.

        lv_patnr  = VALUE #( lt_filter_select_options[ property = 'PATNR' ]-select_options[ 1 ]-low OPTIONAL ).
        lv_orgfa  = VALUE #( lt_filter_select_options[ property = 'ORGFA' ]-select_options[ 1 ]-low OPTIONAL ).
        lv_orgpf  = VALUE #( lt_filter_select_options[ property = 'ORGPF' ]-select_options[ 1 ]-low OPTIONAL ).
        lv_einri  = VALUE #( lt_filter_select_options[ property = 'EINRI' ]-select_options[ 1 ]-low OPTIONAL ).
        lv_falnr  = VALUE #( lt_filter_select_options[ property = 'FALNR' ]-select_options[ 1 ]-low OPTIONAL ).
        lv_lfdnr  = VALUE #( lt_filter_select_options[ property = 'LFDNR' ]-select_options[ 1 ]-low OPTIONAL ).
        lv_bewty  = VALUE #( lt_filter_select_options[ property = 'BEWTY' ]-select_options[ 1 ]-low OPTIONAL ).
        lv_phy_id = VALUE #( lt_filter_select_options[ property = 'PHYSICIAN_ID' ]-select_options[ 1 ]-low OPTIONAL ).
        lv_purpose = VALUE #( lt_filter_select_options[ property = 'PURPOSE' ]-select_options[ 1 ]-low OPTIONAL ). "CH03+
        lv_falar = VALUE #( lt_filter_select_options[ property = 'FALAR' ]-select_options[ 1 ]-low OPTIONAL ).      "CH03+

        lv_ordset_id    = it_key_tab[ name = 'OrdersetId' ]-value.
        lv_ordset_version = it_key_tab[ name = 'OrdersetVersion' ]-value.

        CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
          EXPORTING
            input  = lv_patnr
          IMPORTING
            output = lv_patnr.

        CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
          EXPORTING
            input  = lv_phy_id
          IMPORTING
            output = lv_phy_id.

        CALL METHOD zcl_orderset_api=>get_ordset_calculated
          EXPORTING
            i_ordset_id              = lv_ordset_id
            i_ordset_version         = lv_ordset_version
            i_bewty                  = lv_bewty
            i_einri                  = lv_einri
            i_falar                  = lv_falar
            i_falnr                  = lv_falnr
            i_lfdnr                  = lv_lfdnr
            i_orgfa                  = lv_orgfa
            i_orgpf                  = lv_orgpf
            i_patnr                  = lv_patnr
            i_phy_id                 = lv_phy_id
          IMPORTING
            e_ordset_header          = DATA(ls_ordset_header)
            e_ordset_ausr            = DATA(lt_ordset_ausr)
            "e_ordset_auth            = DATA(lt_ordset_auth)
            e_ordset_fld             = DATA(lt_ordset_fld)
            e_ordset_co              = DATA(lt_ordset_co)
            e_ordset_mo              = DATA(lt_ordset_mo)
            e_ordset_po              = DATA(lt_ordset_po)
            e_ordset_mo_inf          = DATA(lt_ordset_mo_inf)
            e_ordset_mo_inf_doseunit = DATA(lt_ordset_mo_inf_doesunit).

        ls_entityset = CORRESPONDING #( ls_ordset_header ).

*BOC CH08
        CALL METHOD zcl_stdord_api=>check_ordset_favorite
          EXPORTING
            iv_ordset_id   = ls_ordset_header-orderset_id
          IMPORTING
            ev_is_favorite = ls_entityset-favorite_flag.
*EOC CH08

        lt_ordersetausr = lt_ordset_ausr.
        ls_entityset-usergroupcoset = FILTER #( lt_ordersetausr USING KEY orderset_id WHERE order_type_id = 'CO' ).
        ls_entityset-usergroupmoset = FILTER #( lt_ordersetausr USING KEY orderset_id WHERE order_type_id = 'MO' ).
        ls_entityset-usergroupposet = FILTER #( lt_ordersetausr USING KEY orderset_id WHERE order_type_id = 'PO' ).

        "ls_entityset-ordersetauthset     = lt_ordset_auth.
        ls_entityset-ordersetfolderset    = CORRESPONDING #( lt_ordset_fld ).
        ls_entityset-clinicalorderset     = CORRESPONDING #( lt_ordset_co ).
        ls_entityset-medicalorderset      = CORRESPONDING #( lt_ordset_mo ).
        ls_entityset-physicianorderset    = CORRESPONDING #( lt_ordset_po ).
        ls_entityset-infusionitemset      = CORRESPONDING #( lt_ordset_mo_inf ).
        ls_entityset-infusiondoseunitset  = CORRESPONDING #( lt_ordset_mo_inf_doesunit ).

        copy_data_to_ref(
          EXPORTING
            is_data = ls_entityset
          CHANGING
            cr_data = er_entity ).

        APPEND 'CLINICALORDERSET' TO et_expanded_tech_clauses.
        APPEND 'INFUSIONITEMSET' TO et_expanded_tech_clauses.
        APPEND 'INFUSIONDOSEUNITSET' TO et_expanded_tech_clauses.
        APPEND 'MEDICALORDERSET' TO et_expanded_tech_clauses.
        APPEND 'ORDERSETFOLDERSET' TO et_expanded_tech_clauses.
        APPEND 'PHYSICIANORDERSET' TO et_expanded_tech_clauses.
        APPEND 'USERGROUPCOSET' TO et_expanded_tech_clauses.
        APPEND 'USERGROUPMOSET' TO et_expanded_tech_clauses.
        APPEND 'USERGROUPPOSET' TO et_expanded_tech_clauses.

**********************************************************************
* DrugInfoSet
**********************************************************************
      WHEN 'DrugInfoSet'.

* BOI CH17.04+
        druginfoset(
          EXPORTING
            iv_entity_name           = iv_entity_name
            iv_entity_set_name       = iv_entity_set_name
            iv_source_name           = iv_source_name
            it_key_tab               = it_key_tab
            it_navigation_path       = it_navigation_path
            io_expand                = io_expand
            io_tech_request_context  = io_tech_request_context
          IMPORTING
            er_entity                = er_entity
            es_response_context      = es_response_context
            et_expanded_clauses      = et_expanded_clauses
            et_expanded_tech_clauses = et_expanded_tech_clauses
              ).
* EOI CH17.04+

* BOI CH04.01
      WHEN 'CopyOrdHierarchySet'.

        "Get Keys
        lv_ordertype  = VALUE #( lt_key_tab[ name = 'ORDERTYPE' ]-value OPTIONAL ).
        lv_patnr      = VALUE #( lt_key_tab[ name = 'PATNR' ]-value OPTIONAL ).

        "Get Filter values
        lv_displayall = VALUE #( lt_filter_select_options[ property = 'DISPLAYALL' ]-select_options[ 1 ]-low OPTIONAL ).
        lv_falnr      = VALUE #( lt_filter_select_options[ property = 'FALNR' ]-select_options[ 1 ]-low OPTIONAL ).
        lv_orgfa      = VALUE #( lt_filter_select_options[ property = 'ORGFA' ]-select_options[ 1 ]-low OPTIONAL ).
        lv_orgpf      = VALUE #( lt_filter_select_options[ property = 'ORGPF' ]-select_options[ 1 ]-low OPTIONAL ).
        lv_phy_id     = VALUE #( lt_filter_select_options[ property = 'PHYSICIAN_ID' ]-select_options[ 1 ]-low OPTIONAL ).

        "CH20.1
        lv_mode          = VALUE #( lt_filter_select_options[ property = 'MODE' ]-select_options[ 1 ]-low OPTIONAL ).

        lv_phy_id                = |{ lv_phy_id ALPHA = OUT }|.

        CASE lv_ordertype.
          WHEN zcl_ish_order_util=>gc_ordertype-mo.
            zcl_order_review_api=>populate_copy_mo_sort_list( EXPORTING iv_patnr                 = lv_patnr
                                                                        iv_display_all           = lv_displayall
                                                                        iv_falnr                 = lv_falnr
                                                                        iv_orgfa                 = lv_orgfa
                                                                        iv_orgpf                 = lv_orgpf
                                                                        iv_phy_id                = lv_phy_id
                                                                        iv_mode                  = lv_mode
                                                                      IMPORTING
                                                                        es_copymo_entity         = ls_copy_entity
                                                                        et_expanded_tech_clauses = et_expanded_tech_clauses ).
          WHEN zcl_ish_order_util=>gc_ordertype-co.
            zcl_order_review_api=>populate_copy_co_sort_list( EXPORTING iv_patnr                 = lv_patnr
                                                                        iv_display_all           = lv_displayall
                                                                        iv_falnr                 = lv_falnr
                                                                        iv_orgfa                 = lv_orgfa
                                                                        iv_orgpf                 = lv_orgpf
                                                                        iv_phy_id                = lv_phy_id
                                                                      IMPORTING
                                                                        es_copyco_entity         = ls_copy_entity
                                                                        et_expanded_tech_clauses = et_expanded_tech_clauses ).
          WHEN zcl_ish_order_util=>gc_ordertype-po.
            zcl_order_review_api=>populate_copy_po_sort_list( EXPORTING iv_patnr                 = lv_patnr
                                                                        iv_display_all           = lv_displayall
                                                                        iv_falnr                 = lv_falnr
                                                                        iv_orgfa                 = lv_orgfa
                                                                        iv_orgpf                 = lv_orgpf
                                                                        iv_phy_id                = lv_phy_id
                                                                      IMPORTING
                                                                        es_copypo_entity         = ls_copy_entity
                                                                        et_expanded_tech_clauses = et_expanded_tech_clauses ).

        ENDCASE.

        copy_data_to_ref(
         EXPORTING
           is_data = ls_copy_entity
         CHANGING
           cr_data = er_entity ).
* EOI CH04.01

* BOI CH05.01
      WHEN 'DoctorOrdHeaderSet'.

* BOI CH036.02
        DATA(lv_get_mocds_hist) = VALUE flag( lt_filter_select_options[ property = 'GET_MOCDS_HIST' ]-select_options[ 1 ]-low OPTIONAL ).

        IF lv_get_mocds_hist EQ abap_true.
          zcl_ish_order_api=>get_mocds_history(
            EXPORTING
              io_tech_request_context  = lo_tech_request_context    " Request Details for Read Feed
            IMPORTING
              es_docord_deep_entity    = DATA(ls_docord_entity)
              et_expanded_tech_clauses = et_expanded_tech_clauses    " Table of Strings
          ).
        ELSE.
* EOI CH036.02
          zcl_ish_order_api=>retrieve_orderlist( EXPORTING io_tech_request_context  = lo_tech_request_context
                                                 IMPORTING et_expanded_tech_clauses = et_expanded_tech_clauses
*                                                          es_docord_entity         = DATA(ls_docord_entity) ).   "CH036.02-
                                                           es_docord_entity         = ls_docord_entity ).         "CH036.02+

*BOI CH23
          DATA(lv_search_mode) = VALUE n2_dtid( lt_filter_select_options[ property = 'MODE' ]-select_options[ 1 ]-low OPTIONAL ).
          lv_phy_id = VALUE #( lt_filter_select_options[ property = 'PHYSICIAN_ID' ]-select_options[ 1 ]-low OPTIONAL ).

          lv_phy_id = |{ lv_phy_id ALPHA = IN }|.

          IF lv_search_mode IS INITIAL.

            IF lv_phy_id IS INITIAL.
              CALL FUNCTION 'ISH_USR05_GET'
                EXPORTING
                  ss_bname         = sy-uname
                  ss_parid         = zcl_medbs_constants=>co_usrpar_med_vma
                IMPORTING
                  ss_value         = lv_parva
                EXCEPTIONS
                  parid_not_found  = 1
                  bname_is_initial = 2
                  parid_is_initial = 3
                  OTHERS           = 4.
              IF lv_parva IS NOT INITIAL.
                lv_phy_id = lv_parva.
              ENDIF.
            ENDIF.

            LOOP AT ls_docord_entity-doctorordmoset ASSIGNING FIELD-SYMBOL(<fs_mo>).
              DATA(lt_moinf) = ls_docord_entity-doctorordmoinfusionset.
              DELETE lt_moinf WHERE item_no NE <fs_mo>-item_no.

              IF lt_moinf IS INITIAL.
                "Normal Drug
                zcl_medph_utilities_drugs=>check_drug_group( EXPORTING i_drugid   = <fs_mo>-drugid
                                                                         i_einri    = zcl_medph_constants=>co_siph
                                                                         i_vma      = lv_phy_id
                                                               IMPORTING e_in_group = DATA(lv_is_in_group) ).

                IF lv_is_in_group IS INITIAL.
                  <fs_mo>-restrict_drug = 'X'.
                ENDIF.
              ELSE.
                "Infusion Drug
                LOOP AT lt_moinf INTO DATA(ls_moinf).
                  zcl_medph_utilities_drugs=>check_drug_group( EXPORTING i_drugid   = ls_moinf-drugid
                                                                         i_einri    = zcl_medph_constants=>co_siph
                                                                         i_vma      = lv_phy_id
                                                               IMPORTING e_in_group = lv_is_in_group ).

                  IF lv_is_in_group IS INITIAL.
                    <fs_mo>-restrict_drug = 'X'.
                    EXIT.
                  ENDIF.
                ENDLOOP.
              ENDIF.
            ENDLOOP.
          ENDIF.
*EOI CH23
        ENDIF. "CH036.02+

        copy_data_to_ref(
                EXPORTING
                  is_data = ls_docord_entity
                CHANGING
                  cr_data = er_entity ).

* EOI CH05.01

* BOI CH11
      WHEN gc_entity_set_name-orderfavoriteset. "Doctor Order favorite

        DATA ls_favorite      TYPE zcl_zorderset_entry_mpc_ext=>ts_ordfav_deep_entity.
        DATA ls_favorite_ret  TYPE zcl_zorderset_entry_mpc_ext=>ts_ordfav_deep_entity.

        DATA(lo_order) = NEW zcl_ish_doctor_order( ).

        "Get Keys
        ls_favorite-order_type    = VALUE #( lt_key_tab[ name = 'ORDER_TYPE' ]-value OPTIONAL ).
        ls_favorite-physician_id  = VALUE #( lt_key_tab[ name = 'PHYSICIAN_ID' ]-value OPTIONAL ).
        ls_favorite-einri         = VALUE #( lt_key_tab[ name = 'EINRI' ]-value OPTIONAL ).
        ls_favorite-purpose       = VALUE #( lt_key_tab[ name = 'PURPOSE' ]-value OPTIONAL ).

        lo_order->get_favorite(
          EXPORTING
            is_favorite     = ls_favorite
          IMPORTING
            es_favorite     = ls_favorite_ret
          CHANGING
            co_errorhandler = lr_errorhandler    " ISHMED: Class for Error Handling
        ).

        copy_data_to_ref(
        EXPORTING
          is_data = ls_favorite_ret
        CHANGING
          cr_data = er_entity ).

        APPEND 'DOCTORORDFAVHEADERSET'    TO et_expanded_tech_clauses.
        APPEND 'DOCTORORDFAVMOSET'        TO et_expanded_tech_clauses.
        APPEND 'DOCTORORDFAVMOINFSET'     TO et_expanded_tech_clauses.
        APPEND 'DOCTORORDFAVCOSET'        TO et_expanded_tech_clauses.
        APPEND 'DOCTORORDFAVPOSET'        TO et_expanded_tech_clauses.
        APPEND 'INFUSIONDOSEUNITSET'      TO et_expanded_tech_clauses.
*        APPEND 'DOCTORORDFAVMOSLDSET'     TO et_expanded_tech_clauses.  "CH032.02+

* EOI CH11

* BOI CH19
      WHEN 'ImportMOFromPMDSet'.

        DATA ls_mo_deep      TYPE zcl_zorderset_entry_mpc_ext=>ts_import_mo_pmd_deep_entity.

        lv_falnr      = VALUE #( lt_key_tab[ name = 'FALNR' ]-value OPTIONAL ).

        CALL METHOD zcl_ish_order_api=>import_mo_from_pmd
          EXPORTING
            iv_falnr  = lv_falnr
          IMPORTING
            es_output = ls_mo_deep.

        copy_data_to_ref(
         EXPORTING
           is_data = ls_mo_deep
         CHANGING
           cr_data = er_entity ).

        APPEND 'DOCTORORDMOSET'         TO et_expanded_tech_clauses.
        APPEND 'DOCTORORDMOINFUSIONSET' TO et_expanded_tech_clauses.
*        APPEND 'DOCTORORDMOSLDOSESET'   TO et_expanded_tech_clauses. "CH032.02+
* EOI CH19

    ENDCASE.

  ENDMETHOD.
  METHOD /iwbep/if_mgw_appl_srv_runtime~get_stream.
************************************************************************
*   Modification Log:                                                    *
*  ----------------------------------------------------------------------*
*   Changed by       : Thanapong C. (ZATOSABAP02)
*   Changed on       : 20.05.2020 14:49:16
*   Log No.          : 57621
*   Search Term      : CH01
*   Description      : Fixed print standing history form in TH
*  ----------------------------------------------------------------------*
* Changed by       : Chonchanok U. (ZATOSABAP22)
* Changed on       : 01.06.2020 15:37:18
* Log No.          : 57621
* Search Term      : CH02
* Description      : Set print flag to Standing Order when user order print form
*----------------------------------------------------------------------*
* Comment move to header
**********************************************************************

    DATA: lv_entityset_name TYPE /iwbep/mgw_tech_name,
          lv_inclue_all     TYPE abap_bool,
          it_keys           TYPE /iwbep/t_mgw_tech_pairs,
          ls_lheader        TYPE ihttpnvp,
          ls_stream         TYPE ty_s_media_resource.

    DATA lv_langu TYPE sy-langu VALUE '2'. " CH01+

* BOI CH05+
    DATA: lt_bin   TYPE STANDARD TABLE OF tbl1024,
          lt_msg   TYPE bapiret2_t,

          lv_vma   TYPE ngpa-gpart,
          lv_pernr TYPE pernr_d,
          lv_line  TYPE string,
          lv_temp  TYPE string,
          lv_name  TYPE tdobname,
          lv_photo TYPE xstring.
* EnI CH05+

    SET LOCALE LANGUAGE 'E'.

    lv_entityset_name = io_tech_request_context->get_entity_set_name( ).
    it_keys = io_tech_request_context->get_keys( ).

    CASE lv_entityset_name.
      WHEN 'PatientInfoSet'.
        DATA: ls_patpic      TYPE ztishpm_patpic,
              lt_file_data   TYPE STANDARD TABLE OF tbl1024,
              lv_lines       TYPE i,
              lv_file_length TYPE i,
              lv_file_buffer TYPE xstring,
              lv_patnr       TYPE zish_s_patient_info-patnr,
              lv_einri       TYPE zish_s_patient_info-einri,
              lv_falnr       TYPE zish_s_patient_info-falnr,
              lv_lfdbew      TYPE zish_s_patient_info-lfdbew.

        lv_patnr = VALUE #( it_keys[ name = 'PATNR' ]-value OPTIONAL ).
        lv_einri = VALUE #( it_keys[ name = 'EINRI' ]-value OPTIONAL ).
        lv_falnr = VALUE #( it_keys[ name = 'FALNR' ]-value OPTIONAL ).
        lv_lfdbew = VALUE #( it_keys[ name = 'LFDBEW' ]-value OPTIONAL ).

        CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
          EXPORTING
            input  = lv_patnr
          IMPORTING
            output = lv_patnr.

        SELECT SINGLE * FROM ztishpm_patpic
                     INTO ls_patpic
                     WHERE object_id EQ lv_patnr.

        IF sy-subrc = 0.
          CALL FUNCTION 'ZISHPM_GET_PATPIC'
            EXPORTING
              is_patpic = ls_patpic
            TABLES
              lt_binary = lt_file_data.
          DESCRIBE TABLE lt_file_data LINES lv_lines.
          lv_file_length = sy-tleng * lv_lines.

          IF sy-subrc = 0.
            CALL FUNCTION 'SCMS_BINARY_TO_XSTRING'
              EXPORTING
                input_length = lv_file_length
              IMPORTING
                buffer       = lv_file_buffer
              TABLES
                binary_tab   = lt_file_data
              EXCEPTIONS
                failed       = 1
                OTHERS       = 2.

          ENDIF.
          ls_lheader-value = |inline; filename="photo.jpg"|.
          ls_stream-mime_type = 'image/jpeg'.
        ELSE.
          DATA: gr_dp     TYPE REF TO cl_ishmed_sui_dp_header.
          DATA: ls_data   TYPE rn1sui_patient_header.
          DATA: lo_mr_api TYPE REF TO if_mr_api.
          DATA: lv_url    TYPE skwf_url.

          gr_dp = cl_ishmed_sui_fac_dp_header=>get_dp_header(
              EXPORTING
                i_institution = lv_einri    " IS-H: Einrichtung
                i_patientid   = lv_patnr    " IS-H: Patientennummer
                i_caseid      = lv_falnr    " IS-H: Fallnummer
                i_movementid  = lv_lfdbew    " IS-H: Laufende Nummer einer Bewegung
                      ).

          IF gr_dp IS NOT BOUND.
            RETURN.
          ENDIF.
          TRY.
              ls_data = gr_dp->get_header_data( ).
              IF ls_data-gschle EQ 'M'.
                lv_url = '/sap/bc/webdynpro/sap/public/zpatient_header_foto/male.png'.
              ELSE.
                lv_url = '/sap/bc/webdynpro/sap/public/zpatient_header_foto/female.png'.
              ENDIF.
              CALL METHOD cl_mime_repository_api=>if_mr_api~get_api
                RECEIVING
                  r_mr_api = lo_mr_api.

*             get file from mime repository
              CALL METHOD lo_mr_api->get
                EXPORTING
                  i_url             = lv_url
                  i_check_authority = ''
                IMPORTING
                  e_content         = lv_file_buffer.

            CATCH cx_ishmed_sui_header.
          ENDTRY.
          ls_lheader-value = |inline; filename="photo.png"|.
          ls_stream-mime_type = 'image/png'.
        ENDIF.

        ls_stream-value = lv_file_buffer.

        ls_lheader-name = 'Content-Disposition'.

        set_header( is_header = ls_lheader ).

        copy_data_to_ref( EXPORTING is_data = ls_stream
                          CHANGING  cr_data = er_stream ).

      WHEN 'OrdSetPDFSet'.
        DATA lr_data_provider TYPE REF TO zcl_ish_stdord_form_utilities.
        DATA ls_ord_data      TYPE zcl_ish_stdord_form_utilities=>gty_data.
        DATA ls_output_param  TYPE sfpoutputparams.
        DATA lv_active        TYPE zde_auto_select.
        DATA lv_role    TYPE agr_name.

        DATA(lv_ordid)  = VALUE #( it_keys[ name = 'STDORD_ID' ]-value OPTIONAL ).
        lv_active       = VALUE #( it_keys[ name = 'ACTIVE' ]-value OPTIONAL ).

        CHECK lv_ordid IS NOT INITIAL.

        ls_lheader-value = |inline; filename="{ lv_ordid }.pdf"|.
        ls_stream-mime_type = 'application/pdf'.

        SELECT SINGLE * "CH02
*BOD CH02
*          stdord_id,
*          einri,
*          patnr,
*          falnr,
*          lfdnr
*EOD CH02
          INTO @DATA(ls_stdord)
          FROM zish_stdord
          WHERE stdord_id = @lv_ordid.
*BOC CH02
        IF ls_stdord IS NOT INITIAL.
          lv_role = zcl_medph_utilities_base_prc=>get_current_user_role( ).
          IF lv_role = zcl_medph_constants=>co_role_nurse.
            ls_stdord-print_flag = abap_true.
* BOI CH24.03+
            IF ls_stdord-print_by IS INITIAL.
              ls_stdord-print_by    = sy-uname.
              ls_stdord-print_date  = sy-datum.
              ls_stdord-print_time  = sy-uzeit.
            ENDIF.
* EOI CH24.03+
            MODIFY zish_stdord FROM ls_stdord.
          ENDIF.
        ENDIF.
*EOC CH02

* BoD - CH01
*        ZCL_ISH_STDORD_FORM_UTILITIES=>GET_LANGU_FOR_PATNR(
*          EXPORTING
*            IV_EINRI = LS_STDORD-EINRI    " Institution
*            IV_PATNR = LS_STDORD-PATNR    " IS-H: Patient Number
*          IMPORTING
*            EV_LANGU = DATA(LV_LANGU)    " ABAP System Field: Language Key of Text Environment
*        ).
* EoD - CH01

*  "Initiate the data provider
        CREATE OBJECT lr_data_provider
          EXPORTING
            iv_einri             = ls_stdord-einri
            iv_patnr             = ls_stdord-patnr
            iv_falnr             = ls_stdord-falnr
            iv_lfdnr             = ls_stdord-lfdnr
            iv_standing_order_id = ls_stdord-stdord_id
            iv_form_name         = zcl_ish_stdord_history_form=>gc_constants-formname
            iv_selected          = lv_active
            iv_include_all       = abap_true
*           is_tnf03             = ls_tnf03
            iv_langu             = lv_langu.

        "Get Common Data
        lr_data_provider->get_data(
            IMPORTING
              es_data = ls_ord_data ).

        "Set pdf param
        ls_output_param-getpdf = 'X'.

        lr_data_provider->print_forms(
          EXPORTING
            iv_form_name    = zcl_ish_stdord_history_form=>gc_constants-formname   " PDF-Based .Forms: Form Name
            is_data         = ls_ord_data
*           is_docparams    =                         " Form Parameters for Form Processing
            is_outputparams = ls_output_param         " Form Processing Output Parameter
          IMPORTING
            ev_pdf_output   = DATA(lv_pdf_output)
        ).

        ls_stream-value = lv_pdf_output .

        ls_lheader-name = 'Content-Disposition'.

        set_header( is_header = ls_lheader ).

        copy_data_to_ref( EXPORTING is_data = ls_stream
                     CHANGING  cr_data = er_stream ).

* BOI CH09
      WHEN gc_entity_set_name-orderpdfset.

        DATA:
          lv_order_id       TYPE zde_docord_id,
          lv_order_formtype TYPE zde_order_form_type.

        lv_order_id       = VALUE #( it_keys[ name = 'ORDER_ID' ]-value OPTIONAL ).
        lv_order_formtype = VALUE #( it_keys[ name = 'ORDER_FORMTYP' ]-value OPTIONAL ).

        CHECK lv_order_id IS NOT INITIAL.

        ls_lheader-value     = |inline; filename="{ lv_order_id ALPHA = OUT }.pdf"|.
        ls_lheader-name      = 'Content-Disposition'.

        ls_stream-mime_type  = 'application/pdf'.

        " Check role nurse for updated print flag
        IF zcl_medph_utilities_base_prc=>get_current_user_role( ) EQ zcl_medph_constants=>co_role_nurse .

          CASE lv_order_formtype.
            WHEN gc_order_form_type-standing_order.

              UPDATE zish_stdord
              SET print_flag  = abap_true
              WHERE stdord_id  EQ lv_order_id AND
                    print_flag EQ abap_false.

* BOI CH24.03+
              UPDATE zish_stdord
              SET print_by   = sy-uname
                  print_date = sy-datum
                  print_time = sy-uzeit
              WHERE stdord_id  EQ lv_order_id AND
                    print_by   EQ ''.
* EOI CH24.03+
* BOD CH037.01
*            WHEN gc_order_form_type-doctor_order OR
*                 gc_order_form_type-discharge_order OR
*                 co_order_type-adm_order.                     "CH018.03+
*
*              UPDATE zish_docord
*              SET print_flag  = abap_true
*              WHERE docord_id  EQ lv_order_id  AND
*                    print_flag EQ abap_false.
*
** BOI CH24.03+
*              UPDATE zish_docord
*              SET print_by   = sy-uname
*                  print_date = sy-datum
*                  print_time = sy-uzeit
*              WHERE docord_id  EQ lv_order_id AND
*                    print_by   EQ ''.
** EOI CH24.03+
* EOD CH037.01
            WHEN gc_order_form_type-review_order.

              UPDATE zish_revord
              SET print_flag  = abap_true
              WHERE revord_id  EQ lv_order_id  AND
                    print_flag EQ abap_false .

* BOI CH24.03+
              UPDATE zish_revord
              SET print_by   = sy-uname
                  print_date = sy-datum
                  print_time = sy-uzeit
              WHERE revord_id  EQ lv_order_id AND
                    print_by   EQ ''.
* EOI CH24.03+

            WHEN OTHERS.
* BOI CH037.01
              UPDATE zish_docord
              SET print_flag  = abap_true
              WHERE docord_id   EQ lv_order_id  AND
                    docord_type EQ lv_order_formtype AND
                    print_flag  EQ abap_false.

              IF sy-subrc IS INITIAL.
                UPDATE zish_docord
                SET print_by   = sy-uname
                    print_date = sy-datum
                    print_time = sy-uzeit
                WHERE docord_id   EQ lv_order_id AND
                      docord_type EQ lv_order_formtype AND
                      print_by    EQ ''.
              ENDIF.
* EOI CH037.01
          ENDCASE.

        ENDIF.

        "Set pdf param
        ls_output_param-getpdf = 'X'.

*        zcl_ish_order_form=>func_print( EXPORTING iv_selected        = abap_true              "CH018.03-
        zcl_ish_order_form_api=>func_print( EXPORTING iv_selected        = abap_true           "CH018.03+
                                                      iv_order_id        = lv_order_id
                                                      iv_langu           = lv_langu
                                                      iv_preview         = abap_false
                                                      iv_order_form_type = lv_order_formtype
                                                      is_outputparams    = ls_output_param
                                            IMPORTING ev_pdf_output      = lv_pdf_output  ).

        ls_stream-value = lv_pdf_output .
        set_header( is_header = ls_lheader ).

        copy_data_to_ref( EXPORTING is_data = ls_stream
                   CHANGING  cr_data = er_stream ).
* EOI CH09

* Begin of ins CH05+
      WHEN 'PhysicianListSet'.

        lv_vma = |{ it_key_tab[ name = 'IPhyNumber' ]-value ALPHA = IN CASE = UPPER }|.

        IF lv_vma IS INITIAL.
          CALL FUNCTION 'ISHMED_ME_GET_VMA'
            EXPORTING
              i_caller = sy-cprog
            IMPORTING
              e_vma    = lv_vma.
        ELSE.
          lv_vma = |{ lv_vma ALPHA = IN }|.
        ENDIF.

        IF lv_vma IS NOT INITIAL.
          CALL METHOD zcl_medph_utilities_base_prc=>is_a_physician
            EXPORTING
              i_pernr     = lv_vma
            RECEIVING
              r_physician = DATA(lv_physician).
        ENDIF.

        CHECK lv_physician IS NOT INITIAL.

        CALL FUNCTION 'Z_GET_PERNO'
          EXPORTING
            im_partner = lv_vma
          IMPORTING
            ex_perno   = lv_pernr.

        CALL FUNCTION 'PAD_PHOTO_UPDATE_GET_DETAIL'
          EXPORTING
            iv_employee_number  = lv_pernr
          TABLES
            t_photo_archive_out = lt_bin
            t_messages_out      = lt_msg.

        IF lt_bin IS INITIAL OR lt_msg IS NOT INITIAL.
          lv_name = 'ZDUMMY_DOCTOR'.
          CALL METHOD cl_ssf_xsf_utilities=>get_bds_graphic_as_bmp
            EXPORTING
              p_object       = 'GRAPHICS'
              p_name         = lv_name
              p_id           = 'BMAP'
              p_btype        = 'BCOL'
            RECEIVING
              p_bmp          = lv_photo
            EXCEPTIONS
              not_found      = 1
              internal_error = 2
              OTHERS         = 3.
          IF sy-subrc IS NOT INITIAL.
            RETURN.
          ENDIF.
          ls_stream-value = lv_photo.
          ls_stream-mime_type = 'image/bmp'.
        ELSE.
          LOOP AT lt_bin INTO DATA(ls_bin).
            lv_line = ls_bin-line.
            lv_temp = |{ lv_temp }{ lv_line }|.
          ENDLOOP.
          ls_stream-value = lv_photo = lv_temp.
          ls_stream-mime_type = 'image/jpeg'.
        ENDIF.

        copy_data_to_ref(
          EXPORTING
            is_data = ls_stream
          CHANGING
            cr_data = er_stream ).
* End of ins CH05+
      WHEN OTHERS.
    ENDCASE.

  ENDMETHOD.
  METHOD orderlistset_delete_entity.

    DATA(lv_ordid)      = VALUE #( it_key_tab[ name = 'OrderId' ]-value OPTIONAL ).
    DATA(lv_order_type) = VALUE #( it_key_tab[ name = 'OrderType' ]-value OPTIONAL ).

    CHECK lv_ordid IS NOT INITIAL AND
          lv_order_type IS NOT INITIAL.

    CASE lv_order_type.
      WHEN gc_order_form_type-standing_order.     "STD
        zcl_ish_order_util=>cancel_standing_order(
          EXPORTING
            iv_stdord_id = CONV #( lv_ordid )     " Standing Order ID
*            iv_commit    = 'X'
          IMPORTING
            ev_rc        = DATA(lv_rc)            " ABAP System Field: Return Code of ABAP Statements
            es_msg       = DATA(ls_msg)           " Return Parameter
        ).
      WHEN gc_order_form_type-discharge_order       "DIS
        OR gc_order_form_type-doctor_order          "DOC
        OR gc_order_form_type-pharmacist_mr_order.  "PMR  "CH05.01+
        zcl_ish_order_util=>cancel_doctor_order(
          EXPORTING
            iv_docord_id = CONV #( lv_ordid )     " Doctor Order ID
*            iv_commit    = 'X'
          IMPORTING
            ev_rc        = lv_rc                  " ABAP System Field: Return Code of ABAP Statements
            es_msg       = ls_msg                 " Return Parameter
        ).
      WHEN gc_order_form_type-review_order.       "REV
        zcl_ish_order_util=>cancel_review_order(
          EXPORTING
            iv_revord_id = CONV #( lv_ordid )     " Review Order ID
*            iv_commit    = 'X'
          IMPORTING
            ev_rc        = lv_rc                  " ABAP System Field: Return Code of ABAP Statements
            es_msg       = ls_msg                 " Return Parameter
        ).
    ENDCASE.

    IF lv_rc <> 0.
      mo_context->get_message_container( )->add_message(
        EXPORTING
          iv_msg_type               = ls_msg-type       " Message Type
          iv_msg_id                 = ls_msg-id         " Message Class
          iv_msg_number             = ls_msg-number     " Message Number
*         iv_msg_text               =                   " Message Text
          iv_msg_v1                 = ls_msg-message_v1 " Message Variable
          iv_msg_v2                 = ls_msg-message_v2 " Message Variable
          iv_msg_v3                 = ls_msg-message_v3 " Message Variable
          iv_msg_v4                 = ls_msg-message_v4 " Message Variable
      ).

      RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
        EXPORTING
          textid            = /iwbep/cx_mgw_busi_exception=>business_error
          message_container = mo_context->get_message_container( ).
    ENDIF.

  ENDMETHOD.
  METHOD orderlistset_get_entityset.

    DATA lv_date      TYPE sy-datum.
    DATA lv_days      TYPE i.
    DATA lr_cancel    TYPE RANGE OF zish_stdord-cancel_flag.
    DATA lt_orderlist TYPE zcl_zorderset_entry_mpc=>tt_orderlist.
    DATA lv_vma   TYPE string.
    DATA lr_doc_type  TYPE RANGE OF zish_docord-docord_type. "CH021.01+

    FIELD-SYMBOLS <lfs_entityset> TYPE zcl_zorderset_entry_mpc=>ts_orderlist.

    DATA(lr_patnr)      = VALUE #( it_filter_select_options[ property = 'Patnr' ]-select_options OPTIONAL ).
    DATA(lr_falnr)      = VALUE #( it_filter_select_options[ property = 'Falnr' ]-select_options OPTIONAL ).
    DATA(lr_order_id)   = VALUE #( it_filter_select_options[ property = 'OrderId' ]-select_options OPTIONAL ).
    DATA(lv_period)     = VALUE #( it_filter_select_options[ property = 'Period' ]-select_options[ 1 ]-low OPTIONAL ).

    REPLACE ALL OCCURRENCES OF '*' IN lv_period WITH space.

    lv_days = lv_period.

    CHECK lr_patnr IS NOT INITIAL.

    lv_date = sy-datum - lv_days.

    "Check user is admin
    AUTHORITY-CHECK OBJECT 'Z_CHG_STDI'
             ID 'ACTVT' FIELD '23'.
    IF sy-subrc <> 0.
      lr_cancel = VALUE #( BASE lr_cancel ( sign = 'I' option = 'EQ' low = ' ' ) ).
* BOD CH039.01
** (Hide PMR doctyp for USER)
*      " BOI CH021.01
*      IF zcl_ordset_constants=>co_docord_history_noshow IS NOT INITIAL.
*        DATA(lv_doc_type) = zcl_ordset_constants=>co_docord_history_noshow.
*        SPLIT lv_doc_type AT zcl_orderset_api=>gc_constants-delimiter INTO TABLE DATA(lt_doc_type).
*
*        LOOP AT lt_doc_type ASSIGNING FIELD-SYMBOL(<lfs_doc_type>).
*          APPEND VALUE #( sign = 'E' option = 'EQ' low = <lfs_doc_type> ) TO lr_doc_type.
*        ENDLOOP.
*      ENDIF.
*      " EOI CH021.01
* EOD CH039.01
    ELSE.
      lr_cancel = VALUE #( BASE lr_cancel ( sign = 'I' option = 'CP' low = '*' ) ).
    ENDIF.

* BOI CH039.01
    "Hide doctype as config in customize constant CO_DOCORD_HISTORY_NOSHOW
    IF zcl_ordset_constants=>co_docord_history_noshow IS NOT INITIAL.
      DATA(lv_doc_type) = zcl_ordset_constants=>co_docord_history_noshow.
      SPLIT lv_doc_type AT zcl_orderset_api=>gc_constants-delimiter INTO TABLE DATA(lt_doc_type).

      LOOP AT lt_doc_type ASSIGNING FIELD-SYMBOL(<lfs_doc_type>).
        APPEND VALUE #( sign = 'E' option = 'EQ' low = <lfs_doc_type> ) TO lr_doc_type.
      ENDLOOP.
    ENDIF.
* EOI CH039.01

    "Get standing order
    SELECT
      s~stdord_id       AS order_id,
      'STD'             AS order_type,
      'Standing Order'  AS order_type_desc,
      s~einri,
      s~patnr,
      s~falnr,
      CASE n~falar
        WHEN '1' THEN 'IPD' "'Inpatient'
        WHEN '2' THEN 'OPD' "'Outpatient'
      END AS falart,
      s~orgfa,
      s~orgpf,
      s~physician_id,
      s~create_date,
      s~create_time,
      s~cancel_flag,
      s~print_flag,
      s~create_by AS order_by,
      o~orderset_name,
* BOI CH24.03+
      s~print_by,
      s~print_date,
      s~print_time
* EOI CH24.03+
      INTO TABLE @DATA(lt_stdord)
      FROM zish_stdord AS s
      INNER JOIN nfal  AS n
        ON  n~falnr             = s~falnr
      INNER JOIN zish_ordsetm AS o
        ON  o~orderset_id       = s~orderset_id
        AND o~orderset_version  = s~orderset_version
      WHERE s~patnr       IN @lr_patnr
      AND   s~falnr       IN @lr_falnr
      AND   s~stdord_id   IN @lr_order_id
      AND   s~create_date >= @lv_date
      AND   s~cancel_flag IN @lr_cancel.

    lt_orderlist = CORRESPONDING #( lt_stdord ).
    APPEND LINES OF lt_orderlist TO et_entityset.

    "Doctor Order
    SELECT
      d~docord_id     AS order_id,
      CASE d~discharge_ord
        WHEN 'X'    THEN 'DIS'
        WHEN ' '    THEN 'DOC'
      END AS order_type,
      CASE d~discharge_ord
        WHEN 'X'    THEN 'Discharge Order'
        WHEN ' '    THEN 'Doctor''s Order'
      END AS order_type_desc,
      d~einri,
      d~patnr,
      d~falnr,
      CASE n~falar
        WHEN '1' THEN 'IPD' "'Inpatient'
        WHEN '2' THEN 'OPD' "'Outpatient'
      END AS falart,
      d~orgfa,
      d~orgpf,
      d~physician_id,
      d~create_date,
      d~create_time,
      d~cancel_flag,
      d~print_flag,
      d~create_by AS order_by,
      d~docord_type,                 "CH018.02+
* BOI CH24.03+
      d~print_by,
      d~print_date,
      d~print_time
* EOI CH24.03+
      INTO TABLE @DATA(lt_docord)
      FROM zish_docord AS d
      INNER JOIN nfal  AS n
        ON  n~falnr       = d~falnr
      WHERE d~patnr       IN @lr_patnr
      AND   d~falnr       IN @lr_falnr
      AND   d~docord_id   IN @lr_order_id
      AND   d~create_date >= @lv_date
      AND   d~cancel_flag IN @lr_cancel
      AND   d~docord_type IN @lr_doc_type.             "CH021.01+

*    lt_orderlist = CORRESPONDING #( lt_docord ).      "CH018.02-
*    APPEND LINES OF lt_orderlist TO et_entityset.     "CH018.02-

* BOI CH24.04+
    zcl_ish_order_util=>select_employee_names(
      EXPORTING
        it_key   = CORRESPONDING #( lt_docord MAPPING gpart = physician_id )                " Table of Business Partner Numbers For General BP
    IMPORTING
      et_value   = DATA(lt_employee_names)   " Table of Business Partner Numbers For General BP
    ).
* EOI CH24.04+

* BOI CH018.02
    LOOP AT lt_docord ASSIGNING FIELD-SYMBOL(<lfs_docord>).

      APPEND INITIAL LINE TO et_entityset ASSIGNING <lfs_entityset>.
      <lfs_entityset> = CORRESPONDING #( <lfs_docord> ).
      IF <lfs_docord>-docord_type IS NOT INITIAL.
        <lfs_entityset>-order_type = <lfs_docord>-docord_type.
        <lfs_entityset>-order_type_desc = SWITCH #( <lfs_docord>-docord_type
                                                    WHEN co_order_type-doctor_order     THEN 'Doctor''s Order'
                                                    WHEN co_order_type-discharge        THEN 'Discharge Order'
                                                    WHEN co_order_type-adm_order        THEN 'Review MR (Admission Order)'
                                                    WHEN co_order_type-pharma_review_mr THEN 'Pharmacist MR Order'            "CH21+
                                                    WHEN co_order_type-doctor_review_mr THEN 'Review MR (Doctor''s Order)'    "CH24.02+
                                                     ) .
* BOD CH27.01
** BOI CH24.04+
*        <lfs_entityset>-physician_name = VALUE #( lt_employee_names[ id = <lfs_docord>-physician_id ]-name OPTIONAL ).
*        <lfs_entityset>-urgent_flag = zcl_medph_orderset_util=>is_urgent_order(
*                                        iv_order_id = <lfs_docord>-order_id
*                                        iv_ord_type = zcl_medph_orderset_util=>gc_ord_table-doctor_order ).
** EOI CH24.04+
* EOD CH27.01
      ENDIF.

* BOI CH27.01
      <lfs_entityset>-physician_name = VALUE #( lt_employee_names[ id = <lfs_docord>-physician_id ]-name OPTIONAL ).
      <lfs_entityset>-urgent_flag = zcl_medph_orderset_util=>is_urgent_order(
                                      iv_order_id = <lfs_docord>-order_id
                                      iv_ord_type = zcl_medph_orderset_util=>gc_ord_table-doctor_order ).
* EOI CH27.01

* BOI CH039.01
      CASE <lfs_docord>-docord_type.
        WHEN co_order_type-adm_order OR
             co_order_type-pharma_review_mr.
          <lfs_entityset>-orderset_name = |ฟอร์มสำหรับใช้เพื่อตรวจสอบเท่านั้น ไม่จำเป็นต้องพิมพ์เอกสาร|.
        WHEN OTHERS.
      ENDCASE.
* EOI CH039.01

    ENDLOOP.
* EOI CH018.02

    "Review order
    SELECT
      r~revord_id     AS order_id,
      'REV'           AS order_type,
      CASE r~manual_flag
        WHEN 'X'    THEN 'Review Order (Manual)'
        WHEN ' '    THEN 'Review Order'
      END AS order_type_desc,
      r~einri,
      r~patnr,
      r~falnr,
      CASE n~falar
        WHEN '1' THEN 'IPD' "'Inpatient'
        WHEN '2' THEN 'OPD' "'Outpatient'
      END AS falart,
      r~orgfa,
      r~orgpf,
      r~physician_id,
      r~create_date,
      r~create_time,
      r~cancel_flag,
      r~print_flag,
      r~manual_flag,
      r~create_by AS order_by,
* BOI CH24.03+
      r~print_by,
      r~print_date,
      r~print_time
* EOI CH24.03+
      INTO TABLE @DATA(lt_revord)
      FROM zish_revord AS r
      INNER JOIN nfal  AS n
        ON  n~falnr       = r~falnr
      WHERE r~patnr       IN @lr_patnr
      AND   r~falnr       IN @lr_falnr
      AND   r~revord_id   IN @lr_order_id
      AND   r~create_date >= @lv_date
      AND   r~cancel_flag IN @lr_cancel.

    CLEAR lt_employee_names.  "CH24.04+

    zcl_ish_order_util=>select_employee_names(
      EXPORTING
        it_key   = CORRESPONDING #( lt_revord MAPPING gpart = physician_id )                " Table of Business Partner Numbers For General BP
    IMPORTING
*      et_value   = DATA(lt_employee_names)   " Table of Business Partner Numbers For General BP    "CH24.04-
      et_value   = lt_employee_names        "CH24.04+
    ).

    LOOP AT lt_revord ASSIGNING FIELD-SYMBOL(<lfs_revord>).

*      APPEND INITIAL LINE TO et_entityset ASSIGNING FIELD-SYMBOL(<lfs_entityset>).      "CH018.01-
      APPEND INITIAL LINE TO et_entityset ASSIGNING <lfs_entityset>.                     "CH018.01+
      <lfs_entityset>  = CORRESPONDING #( <lfs_revord> ).
      IF <lfs_revord>-manual_flag EQ abap_true.
        DATA(lv_employee_names) = VALUE #( lt_employee_names[ id = <lfs_revord>-physician_id ]-name OPTIONAL ).

        IF lv_employee_names IS NOT INITIAL.
          <lfs_entityset>-orderset_name = lv_employee_names && | ({ <lfs_revord>-physician_id ALPHA = OUT })|.
        ENDIF.
      ENDIF.

* BOI CH24.04+
      <lfs_entityset>-physician_name = VALUE #( lt_employee_names[ id = <lfs_revord>-physician_id ]-name OPTIONAL ).
* EOI CH24.04+
* BOI CH24.03+
      <lfs_entityset>-urgent_flag = zcl_medph_orderset_util=>is_urgent_order(
                                      iv_order_id = <lfs_revord>-order_id
                                      iv_ord_type = zcl_medph_orderset_util=>gc_ord_table-review_order ).
* EOI CH24.03+

    ENDLOOP.

    LOOP AT et_entityset ASSIGNING FIELD-SYMBOL(<ls_entity>).
      CASE <ls_entity>-order_type.
        WHEN gc_order_form_type-standing_order.     "STD
          <ls_entity>-order_icon = 'sap-icon://add-activity-2'.
          <ls_entity>-icon_tooltip = 'Standing Order'.
        WHEN gc_order_form_type-discharge_order.    "DIS
          <ls_entity>-order_icon = 'sap-icon://home'.
          <ls_entity>-icon_tooltip = 'Discharge Order'.
        WHEN gc_order_form_type-doctor_order.       "DOC
          <ls_entity>-order_icon = 'sap-icon://show-edit'.
          <ls_entity>-icon_tooltip = 'Doctor Order'.
        WHEN gc_order_form_type-review_order.       "REV
          <ls_entity>-order_icon = 'sap-icon://inspection'.
          <ls_entity>-icon_tooltip = 'Review Order'.
* BOI CH021.02
        WHEN co_order_type-adm_order.               "ADM
*          <ls_entity>-order_icon = 'sap-icon://create'.              "CH24.02-
*          <ls_entity>-icon_tooltip = 'Admission Order'.              "CH24.02-
          <ls_entity>-order_icon   = 'sap-icon://document-text'.      "CH24.02+
          <ls_entity>-icon_tooltip = 'Review MR (Admission Order)'.   "CH24.02+
        WHEN co_order_type-pharma_review_mr.        "PMR
          <ls_entity>-order_icon = 'sap-icon://order-status'.
          <ls_entity>-icon_tooltip = 'Pharmacist MR Order'.
        WHEN co_order_type-doctor_review_mr.        "DMR
*          <ls_entity>-order_icon = 'sap-icon://order-staus'.         "CH24.02-
*          <ls_entity>-icon_tooltip = 'Review MR Order'.              "CH24.02-
          <ls_entity>-order_icon = 'sap-icon://create-entry-time'.    "CH24.02+
          <ls_entity>-icon_tooltip = 'Review MR (Doctor''s Order)'.   "CH24.02+
* EOI CH021.02
      ENDCASE.

* BOI CH24.03+
      IF <ls_entity>-print_flag IS INITIAL.
        IF <ls_entity>-urgent_flag IS NOT INITIAL.
          <ls_entity>-print_icon = 'sap-icon://flag'.
          <ls_entity>-print_tooltip = 'STAT Not Yet Printed'(t01).
        ELSE.
          <ls_entity>-print_icon = 'sap-icon://print'.
          <ls_entity>-print_tooltip = 'Not Yet Printed'(t02).
        ENDIF.
      ENDIF.
* EOI CH24.03+

    ENDLOOP.

    SORT et_entityset DESCENDING BY create_date create_time.

  ENDMETHOD.
  METHOD ordersetfavset_create_entity.

    DATA: ls_data TYPE zcl_zorderset_entry_mpc=>ts_ordersetfav.
    DATA: lv_cancel_flag TYPE char1.

    CALL METHOD io_data_provider->read_entry_data
      IMPORTING
        es_data = ls_data.

    SELECT SINGLE *
      FROM zish_ordset_fav
      INTO @DATA(ls_orderset_fav)
      WHERE physician_id = @ls_data-physician_id AND
            orderset_id = @ls_data-orderset_id.
    IF sy-subrc = 0.
      lv_cancel_flag = ls_data-cancel_favortie.
      ls_data = CORRESPONDING #( ls_orderset_fav ).
      ls_data-cancel_favortie = lv_cancel_flag.
      ls_data-change_date = sy-datum.
      ls_data-change_time = sy-uzeit.
    ELSE.
      ls_data-create_date = sy-datum.
      ls_data-create_time = sy-uzeit.
    ENDIF.

    MODIFY zish_ordset_fav FROM ls_data.

    er_entity = ls_data.

  ENDMETHOD.
  METHOD ordersetheaderse_get_entityset.

    DATA: lt_search  TYPE STANDARD TABLE OF zcl_sh_orderset=>ty_search
                     WITH NON-UNIQUE SORTED KEY orderset_name COMPONENTS orderset_name
                     WITH NON-UNIQUE SORTED KEY group COMPONENTS orderset_group.

    DATA: lw_entityset LIKE LINE OF et_entityset.

    DATA: lv_vma    TYPE ngpa-gpart.

    SET LOCALE LANGUAGE 'E'.

    READ TABLE it_filter_select_options
      INTO DATA(ls_ou)
      WITH KEY property = 'TreatOU'.
    IF sy-subrc EQ 0.
      DATA(lv_ou) = VALUE #( ls_ou-select_options[ 1 ]-low OPTIONAL ).
    ENDIF.

    READ TABLE it_filter_select_options
      INTO DATA(ls_ou_dept)
      WITH KEY property = 'DeptOU'.
    IF sy-subrc EQ 0.
      DATA(lv_ou_dept) = VALUE #( ls_ou_dept-select_options[ 1 ]-low OPTIONAL ).
    ENDIF.

    IF iv_search_string IS NOT INITIAL.
      DATA(lv_search) = iv_search_string.

      zcl_sh_orderset=>search_orderset_for_ou(
        EXPORTING
          iv_ordername = CONV #( lv_search )
          iv_ou        = CONV #( lv_ou )
          iv_ou_dept   = CONV #( lv_ou_dept )
*          iv_err_tr    = '0.7'
        IMPORTING
          et_search    = lt_search
      ).
    ELSE.

      SELECT m~orderset_id, m~orderset_version, m~orderset_name, m~orderset_desc, m~orderset_status, m~orderset_group
        FROM zish_ordsetm AS m INNER JOIN zish_ordset_auth AS a
        ON a~orderset_id       = m~orderset_id
        AND a~orderset_version  = m~orderset_version
        INTO CORRESPONDING FIELDS OF TABLE @lt_search
        WHERE orderset_status = 'ACTIVE'
          AND valid_from <= @sy-datum
          AND valid_to >= @sy-datum
          AND ( a~treat_ou = @lv_ou OR a~treat_ou = '*' )
          AND ( a~depart_ou = @lv_ou_dept OR a~depart_ou = '*' ).
    ENDIF.

    DATA(lt_emtpy_group) = FILTER #( lt_search USING KEY group
                                         WHERE orderset_group = CONV #( space ) ).

    DELETE lt_search WHERE orderset_group = space.

    SORT lt_search BY orderset_group orderset_name ASCENDING.

    APPEND LINES OF lt_emtpy_group TO lt_search.

    "Get Favorite Order Set
    CALL FUNCTION 'ISHMED_ME_GET_VMA'
      EXPORTING
        i_caller = sy-cprog
      IMPORTING
        e_vma    = lv_vma.

    IF sy-subrc = 0.

      SELECT b~orderset_id,
             b~orderset_version,
             b~orderset_name,
             b~orderset_desc,
             b~orderset_status,
             b~orderset_group
       FROM zish_ordset_fav AS a
        INNER JOIN zish_ordsetm AS b
        ON a~orderset_id = b~orderset_id
        INTO CORRESPONDING FIELDS OF TABLE @et_entityset""INTO TABLE @DATA(lt_favorite_ordset)
        WHERE a~physician_id = @lv_vma AND
              a~cancel_favortie = @space AND
              b~orderset_status = 'ACTIVE'.
      IF sy-subrc = 0.

        SORT et_entityset BY orderset_name ASCENDING.

        LOOP AT et_entityset ASSIGNING FIELD-SYMBOL(<lfs_entityset>).
          <lfs_entityset>-orderset_group = 'FAVORITE'.
*          APPEND <lfs_favorite_ordset> TO et_entityset.
        ENDLOOP.
      ENDIF.

    ENDIF.

    MOVE-CORRESPONDING lt_search TO et_entityset KEEPING TARGET LINES.

  ENDMETHOD.
  METHOD patientinfoset_get_entity.
**********************************************************************
* Create By        : Apichat Chuenprempree
* Application      : ISH-PA
* Date created     : 22.05.2020 14:21:49
* Change log       : CH01
* Description      : #57621 - Standing order enhancement
*                    Get case & OU type
**********************************************************************

    DATA: lv_patnr      TYPE zish_s_patient_info-patnr,
          lv_einri      TYPE zish_s_patient_info-einri,
          lv_falnr      TYPE zish_s_patient_info-falnr,
          lv_lfdbew     TYPE zish_s_patient_info-lfdbew,
          lv_max_length TYPE i VALUE 90.

    DATA: gr_dp TYPE REF TO cl_ishmed_sui_dp_header.

    DATA: ls_data          TYPE rn1sui_patient_header,
          lv_weight        TYPE n2clim_value,
          lv_weightu       TYPE n2clim_unit,
          lv_height        TYPE n2clim_value,
          lv_heightu       TYPE n2clim_unit,
          lv_orgfa         TYPE nbew-orgfa,           "CH16+
          lv_orgpf         TYPE nbew-orgpf,           "CH16+
          ls_npat          TYPE npat,
          ls_nbew          TYPE nbew,
          lv_title         TYPE  ad_titlesd,
          lv_prefix        TYPE  ad_prefixt,
          lv_dob           TYPE ri_gbdat,
          lt_n2ad_allergy  TYPE TABLE OF n2ad_allergy,
          ls_n2ad_allergy  TYPE n2ad_allergy,
          lt_risk_factor   TYPE rnpatient_risk_tab,
          ls_risk_factor   LIKE LINE OF lt_risk_factor,
          lv_falar         TYPE nfal-falar,
          lv_case_date_str TYPE string,
          lv_weight_txt    TYPE c LENGTH 40,
          lv_height_txt    TYPE c LENGTH 40,
          ls_guest_allow   TYPE zsishpa_guest_allow,
          ls_admission     TYPE nbew.               "CH031.01+

    DATA: lr_exc_orgpf     TYPE RANGE OF nbew-orgpf.

    DATA: lo_error         TYPE REF TO cl_ishmed_errorhandling.

    SET LOCALE LANGUAGE 'E'.

    lv_patnr  = VALUE #( it_key_tab[ name = 'Patnr' ]-value OPTIONAL ).
    lv_einri  = VALUE #( it_key_tab[ name = 'Einri' ]-value OPTIONAL ).
    lv_falnr  = VALUE #( it_key_tab[ name = 'Falnr' ]-value OPTIONAL ).
    lv_lfdbew = VALUE #( it_key_tab[ name = 'Lfdbew' ]-value OPTIONAL ).

    IF lv_einri IS INITIAL OR lv_einri = 'null'.
      lv_einri = zcl_medph_constants=>co_siph.
    ENDIF.

    CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
      EXPORTING
        input  = lv_patnr
      IMPORTING
        output = lv_patnr.

    gr_dp = cl_ishmed_sui_fac_dp_header=>get_dp_header(
         EXPORTING
           i_institution = lv_einri    " IS-H: Einrichtung
           i_patientid   = lv_patnr    " IS-H: Patientennummer
           i_caseid      = lv_falnr    " IS-H: Fallnummer
           i_movementid  = lv_lfdbew   " IS-H: Laufende Nummer einer Bewegung
                 ).

    IF gr_dp IS NOT BOUND.
      RETURN.
    ENDIF.

    IF zcl_ordset_constants=>co_pat_search_except_ou IS NOT INITIAL.
      DATA(lv_except_ou) = zcl_ordset_constants=>co_pat_search_except_ou.
      SPLIT lv_except_ou AT zcl_orderset_api=>gc_constants-delimiter INTO TABLE DATA(lt_orgpf).

      LOOP AT lt_orgpf ASSIGNING FIELD-SYMBOL(<lfs_orgpf>).
        APPEND VALUE #( sign = 'I' option = 'EQ' low = <lfs_orgpf> ) TO lr_exc_orgpf.
      ENDLOOP.
    ENDIF.

* Begin of ins CH16+
    SELECT SINGLE falar
      INTO lv_falar
      FROM nfal
      WHERE falnr = lv_falnr.

    IF lv_lfdbew IS INITIAL.
      IF lv_falar <> zcl_medpmd_constant=>co_casetype_outpatient.
        CALL FUNCTION 'ISH_NBEWTAB_GET_CURRENT'
          EXPORTING
            ss_einri  = lv_einri
            ss_falnr  = lv_falnr
          IMPORTING
            ss_nbew   = ls_nbew
            ss_orgfa  = lv_orgfa
            ss_orgpf  = lv_orgpf
          EXCEPTIONS
            not_found = 1
            OTHERS    = 2.
      ELSE.
        CALL FUNCTION 'ISH_NBEWTAB_GET_LAST_VISIT'
          EXPORTING
            ss_einri  = lv_einri
            ss_falnr  = lv_falnr
          IMPORTING
            ss_nbew   = ls_nbew
          EXCEPTIONS
            not_found = 1
            OTHERS    = 2.
        lv_orgpf = ls_nbew-orgpf.
        lv_orgfa = ls_nbew-orgfa.
      ENDIF.
    ELSE.
      CALL FUNCTION 'ISHMED_READ_NBEW'
        EXPORTING
          i_einri        = lv_einri
          i_falnr        = lv_falnr
          i_lfdnr        = lv_lfdbew
        IMPORTING
*         e_rc           = lv_rc
          e_nbew         = ls_nbew
        CHANGING
          c_errorhandler = lo_error.
      lv_orgpf = ls_nbew-orgpf.
      lv_orgfa = ls_nbew-orgfa.
    ENDIF.
    IF sy-subrc EQ 0.
      er_entity-orgfa = lv_orgfa.
      er_entity-orgpf = lv_orgpf.
      er_entity-bewty = ls_nbew-bewty.
    ENDIF.

    IF lv_falar <> zcl_medpmd_constant=>co_casetype_outpatient. "IPD
* BOD CH16-
*      CALL FUNCTION 'ISH_NBEWTAB_GET_ADMISSION'
*        EXPORTING
*          ss_einri  = lv_einri
*          ss_falnr  = lv_falnr
*        IMPORTING
*          ss_nbew   = ls_nbew
*        EXCEPTIONS
*          not_found = 1
*          OTHERS    = 2.
*      IF sy-subrc = 0.
* EOD CH16-
      er_entity-zimmr = ls_nbew-zimmr.
      er_entity-bett  = ls_nbew-bett.
*      er_entity-bwidt = ls_nbew-bwidt. "CH031.01-
* BOI CH031.01+
      CLEAR ls_admission.

      CALL FUNCTION 'ISH_NBEWTAB_GET_ADMISSION'
        EXPORTING
          ss_einri  = lv_einri
          ss_falnr  = lv_falnr
        IMPORTING
          ss_nbew   = ls_admission
        EXCEPTIONS
          not_found = 1
          OTHERS    = 2.
      IF sy-subrc = 0.
        er_entity-bwidt = ls_admission-bwidt.
      ENDIF.
* EOI CH031.01+
    ELSE.
      er_entity-bwidt = ls_nbew-bwidt.
    ENDIF.

    lv_lfdbew = ls_nbew-lfdnr.
* End of ins CH16+

* Begin of del CH16-
*    IF lv_lfdbew IS NOT INITIAL.
*      SELECT SINGLE orgfa,
*                    orgpf,
*                    bewty,
*                    zimmr, "CH07
*                    bett,   "CH07
*                    bwidt   "CH07
*        INTO ( @er_entity-orgfa,
*               @er_entity-orgpf,
*               @er_entity-bewty,
*               @er_entity-zimmr,  "CH07
*               @er_entity-bett,   "CH07
*               @er_entity-bwidt )  "CH07
*        FROM nbew
*        WHERE einri = @lv_einri
*        AND   falnr = @lv_falnr
*        AND   lfdnr = @lv_lfdbew.
*    ENDIF.
*
* End of del CH16-

    IF er_entity-orgpf IS INITIAL OR         "Not found
       er_entity-orgpf IN lr_exc_orgpf OR   "OU in exclude data
       lv_lfdbew IS INITIAL.          "No movement

      CLEAR ls_nbew.

      zcl_stdord_api=>read_nbew_last(
        EXPORTING
          iv_einri                 = lv_einri       " Institution
          iv_falnr                 = lv_falnr       " IS-H: Case Number
          iv_actual_movements_only = ' '            " IS-H: Checkbox
        IMPORTING
          es_nbew                  = ls_nbew        " Change Document Structure; Generated by RSSCD000
      ).

      lv_lfdbew = ls_nbew-lfdnr.

      er_entity-orgfa = ls_nbew-orgfa.
      er_entity-orgpf = ls_nbew-orgpf.
      er_entity-bewty = ls_nbew-bewty.

    ENDIF.

    TRY.
        ls_data = gr_dp->get_header_data( ).
*BOC CH06

        DATA: lr_header_medi_dp TYPE REF TO zcl_medph_header_med_dp,
              ls_patient_data   TYPE zsmedph_head_med_data_patient.

        CREATE OBJECT lr_header_medi_dp.
        lr_header_medi_dp->initialize_data( i_einri = lv_einri
                                            i_patnr = lv_patnr
                                            i_falnr = lv_falnr ).

        lr_header_medi_dp->get_patient_data( RECEIVING  es_patient_data = ls_patient_data
                                             EXCEPTIONS error           = 1
                                                        OTHERS          = 2 ).

        er_entity-bmi = ls_patient_data-bmi.
        er_entity-bsa = ls_patient_data-bsa.
        er_entity-ibw = ls_patient_data-ibw.
        er_entity-adjbw = ls_patient_data-adjbw.
        er_entity-gbdat = ls_patient_data-gbdat.
*EOC CH06

        CALL FUNCTION 'ISH_READ_NPAT'
          EXPORTING
            ss_einri     = lv_einri
            ss_patnr     = ls_data-patnr
            ss_with_nadr = ' '
          IMPORTING
            ss_npat      = ls_npat
          EXCEPTIONS
            not_found    = 1
            no_authority = 2
            no_einri     = 3
            OTHERS       = 4.

        CALL FUNCTION 'ZISHPM_CONV_PAT_NAME'
          EXPORTING
            i_npat   = ls_npat
          IMPORTING
            e_title  = lv_title
            e_prefix = lv_prefix.

* Get DOB and Age
        zcl_ish_stdord_form_utilities=>get_langu_for_patnr(
          EXPORTING
            iv_einri = lv_einri    " Institution
            iv_patnr = lv_patnr    " IS-H: Patient Number
          IMPORTING
            ev_langu = DATA(lv_langu)    " ABAP System Field: Language Key of Text Environment
        ).

        zcl_ish_stdord_form_utilities=>get_birth_date(
          EXPORTING
            iv_patnr           = lv_patnr       " IS-H: Patient Number
            iv_langu           = lv_langu
          IMPORTING
            ev_birth_date_desc = DATA(lv_dob_str)
            ev_age_desc        = DATA(lv_age_str)
        ).

        "Get Weight and Height
        CALL METHOD zcl_medbs_utilities_patient=>get_patient_weight_height
          EXPORTING
            i_einri   = lv_einri
            i_patnr   = lv_patnr
          IMPORTING
            e_weight  = lv_weight
            e_weightu = lv_weightu
            e_height  = lv_height
            e_heightu = lv_heightu.

        IF zcl_ordset_constants=>co_max_length_allergy IS NOT INITIAL.

          lv_max_length = zcl_ordset_constants=>co_max_length_allergy.

        ENDIF.

        "Get Allergy and Precaution
        CALL METHOD zcl_orderset_api=>get_allergies
          EXPORTING
            iv_patnr         = lv_patnr
            iv_max_len_al    = lv_max_length
            iv_max_len_rf    = lv_max_length
            iv_max_len_se    = lv_max_length
          IMPORTING
            e_allergies_desc = er_entity-allergie
            e_precaution     = er_entity-precaution
            e_risk_factor    = er_entity-risk_factor
            e_anaphylactic   = er_entity-anaphylactic.

        "Get IPD or OPD Date
        SELECT SINGLE bwidt FROM nbew INTO @DATA(lv_date)
          WHERE einri = @lv_einri
          AND falnr = @lv_falnr
          AND lfdnr = @lv_lfdbew.

        CALL FUNCTION 'ZISHPM_CONVERT_DATE'
          EXPORTING
            i_date      = lv_date
            i_langu     = lv_langu
          IMPORTING
            e_date_text = lv_case_date_str.

        lv_weight_txt = zcl_ish_stdord_form_utilities=>get_quantity_display( iv_qty = lv_weight ).
        lv_height_txt = zcl_ish_stdord_form_utilities=>get_quantity_display( iv_qty = lv_height ).

        TRANSLATE:
         lv_heightu TO LOWER CASE,
         lv_weightu TO LOWER CASE.

        er_entity-einri = lv_einri.
        er_entity-patnr = lv_patnr.
        er_entity-falnr = lv_falnr.
        er_entity-lfdbew = lv_lfdbew.

        IF lv_height_txt IS NOT INITIAL .
          er_entity-height = |{ lv_height_txt } { lv_heightu }.|.
        ELSE.
          er_entity-height = '-'.
        ENDIF.

        IF lv_weight_txt IS NOT INITIAL.
          er_entity-weight = |{ lv_weight_txt } { lv_weightu }.|.
        ELSE.
          er_entity-weight = '-'.
        ENDIF.

        er_entity-dob       = lv_dob_str.
        er_entity-age       = lv_age_str.
        er_entity-gschl     = ls_data-gschltxt.
        er_entity-case_date = lv_case_date_str.

        CONCATENATE lv_title ls_data-vname ls_data-nname INTO er_entity-fullname SEPARATED BY space.

* Begin of ins CH01+
        SELECT SINGLE
          falar
          INTO er_entity-falar
          FROM nfal
          WHERE falnr = lv_falnr.

        IF er_entity-orgfa IS NOT INITIAL.
          IF zcl_medph_orderset_util=>is_ipd_ou( iv_orgfa  = er_entity-orgfa ).
            er_entity-ou_type = zcl_medph_constants=>co_casetype_inpatient.
          ELSE.
            er_entity-ou_type = zcl_medph_constants=>co_casetype_outpatient.
          ENDIF.
        ENDIF.
* End of ins CH01+

        CALL FUNCTION 'Z_ISHPA_PATIENT_EXT_GET'
          EXPORTING
            iv_patnr       = lv_patnr
            iv_falnr       = lv_falnr
            iv_tcode       = 'EMR'
          IMPORTING
            es_guest_allow = ls_guest_allow.

        er_entity-guest_allow = ls_guest_allow-guest_allow.

        "Get Review Notification
        DATA: lt_nfal TYPE ishmed_t_nfal.

        lt_nfal = VALUE #( ( einri = lv_einri falnr = lv_falnr ) ).

        CALL METHOD zcl_order_review_util=>get_review_order_notification
          EXPORTING
            it_nfal        = lt_nfal
          IMPORTING
            et_revord_noti = DATA(lt_noti).

        er_entity-notification = VALUE #( lt_noti[ einri = lv_einri falnr = lv_falnr ]-notification OPTIONAL ).

        "Get Dead Flag
        SELECT SINGLE dth_ind FROM npnt INTO er_entity-dth_ind
          WHERE patnr = lv_patnr.

      CATCH cx_ishmed_sui_header.
    ENDTRY.

  ENDMETHOD.
  METHOD physicianhelpvma_get_entityset.

    zcl_sh_orderset=>search_physician_id(
      EXPORTING
        iv_text      = CONV #( iv_search_string )
*        iv_err_tr    = '0.7'
      IMPORTING
        et_physician = DATA(lt_physician)
    ).

    SORT lt_physician BY score DESCENDING name_first name_last partner.

    LOOP AT lt_physician ASSIGNING FIELD-SYMBOL(<ls_physician>).
      <ls_physician>-partner = |{ <ls_physician>-partner ALPHA = OUT }|.
    ENDLOOP.

    MOVE-CORRESPONDING lt_physician TO et_entityset.

  ENDMETHOD.
  METHOD physicianinfoset_get_entity.

    DATA: lv_vma    TYPE ngpa-gpart.
    DATA: lv_pname  TYPE char128.
    DATA: lv_flag   TYPE ish_on_off.
    DATA: lv_fullname TYPE string. "CH07

    SET LOCALE LANGUAGE 'E'.

    lv_vma = |{ it_key_tab[ name = 'VMA' ]-value ALPHA = IN CASE = UPPER }|.

    IF lv_vma IS INITIAL.
      CALL FUNCTION 'ISHMED_ME_GET_VMA'
        EXPORTING
          i_caller = sy-cprog
        IMPORTING
          e_vma    = lv_vma.
    ELSE.
      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
        EXPORTING
          input  = lv_vma
        IMPORTING
          output = lv_vma.
    ENDIF.

    IF lv_vma IS NOT INITIAL.

      cl_ish_utl_base_gpa=>get_name_gpa(
        EXPORTING
          i_gpart         = lv_vma    " Business Partners
        IMPORTING
          e_pname         = lv_pname  " Name of a Business Partner (for Example TYPE ish_pnamec)
      ).

      CALL METHOD zcl_medph_utilities_base_prc=>is_a_physician
        EXPORTING
          i_pernr     = lv_vma
        RECEIVING
          r_physician = lv_flag.

*BOC CH07
      CALL METHOD zcl_ish_stdord_form_utilities=>get_employee_name_from_vma
        EXPORTING
          iv_vma           = lv_vma
          iv_langu         = '2'
        IMPORTING
          ev_employee_name = lv_fullname.

      er_entity-fullname  = lv_fullname.
*EOC CH07

    ENDIF.

    AUTHORITY-CHECK OBJECT 'Z_CHG_STDI'
             ID 'ACTVT' FIELD '23'.
    IF sy-subrc <> 0.
      er_entity-is_admin = abap_false.
    ELSE.
      er_entity-is_admin = abap_true.
    ENDIF.

    er_entity-uname   = sy-uname.

    er_entity-p_name  = lv_pname.
    er_entity-is_phy  = lv_flag.

    "IF lv_flag IS NOT INITIAL.
    er_entity-gpart   = lv_vma.
    "ENDIF.

  ENDMETHOD.
  METHOD physicianroleset_get_entityset.

    DATA: lt_role   TYPE STANDARD TABLE OF bapiagr,
          lt_return TYPE bapiret2_t,
          ls_output TYPE zcl_zorderset_entry_mpc=>ts_physicianrole.

    SET LOCALE LANGUAGE 'E'.

    CALL FUNCTION 'BAPI_USER_GET_DETAIL'
      EXPORTING
        username       = sy-uname
      TABLES
        activitygroups = lt_role
        return         = lt_return.

    ls_output-uname = sy-uname.
    LOOP AT lt_role INTO DATA(ls_role).
      IF ls_role-from_dat LE sy-datum AND ls_role-to_dat GE sy-datum.
        ls_output-agr_name = ls_role-agr_name.
        APPEND ls_output TO et_entityset.
      ENDIF.

    ENDLOOP.

    IF et_entityset IS NOT INITIAL.

      SORT et_entityset BY uname agr_name.
      DELETE ADJACENT DUPLICATES FROM et_entityset COMPARING uname agr_name.
    ENDIF.

  ENDMETHOD.
  METHOD pohelpnameset_get_entityset.
    DATA: lv_err_tr     TYPE zel_err_tolerant         VALUE '0.7'.
    DATA: lv_case_type  TYPE zish_pordm-case_type     VALUE '*'.
    DATA: lv_typ_id     TYPE zish_pordm-porder_typ_id VALUE '*'.

    SET LOCALE LANGUAGE 'E'.

    CHECK iv_search_string IS NOT INITIAL.

    IF zcl_medpo_constants=>co_icd_err_torelant IS NOT INITIAL.
      lv_err_tr = zcl_medpo_constants=>co_icd_err_torelant.
    ENDIF.

    LOOP AT it_filter_select_options INTO DATA(ls_filter).
      CASE ls_filter-property.
        WHEN 'PorderTypId'.
          READ TABLE ls_filter-select_options INTO DATA(ls_sel_opt)
            INDEX 1.
          IF sy-subrc EQ 0.
            lv_typ_id = ls_sel_opt-low.
          ENDIF.
          CLEAR ls_sel_opt.
      ENDCASE.
    ENDLOOP.

    zcl_sh_orderset=>search_po(
      EXPORTING
        iv_typ_id    = lv_typ_id
        iv_case_type = lv_case_type
        iv_text      = iv_search_string
        iv_err_tr    = lv_err_tr
      IMPORTING
        et_po        = DATA(lt_po)
    ).

    MOVE-CORRESPONDING lt_po TO et_entityset.

  ENDMETHOD.
  METHOD pohelpordertypes_get_entityset.
    DATA ls_first_row LIKE LINE OF et_entityset.

    SET LOCALE LANGUAGE 'E'.

    IF line_exists( it_filter_select_options[ property = 'CaseType' ] ).

      DATA(lr_case_type) = it_filter_select_options[ property = 'CaseType' ]-select_options.

      SELECT
        *
        INTO TABLE et_entityset
        FROM zish_pordm
        WHERE case_type IN lr_case_type.
    ELSE.
      SELECT
        *
        INTO TABLE et_entityset
        FROM zish_pordm.
    ENDIF.

    ls_first_row-case_type = ''.
    ls_first_row-porder_typ_id = ''.
    ls_first_row-porder_typ_txt = 'All'.

    INSERT ls_first_row INTO et_entityset INDEX 1.
  ENDMETHOD.
  METHOD revorderlistset_get_entityset.

    DATA: lv_patnr TYPE patnr.
    DATA lv_vma     TYPE nfpz-pernr.

    SET LOCALE LANGUAGE 'E'.

    DATA(lv_patnr_sel)  = VALUE #( it_filter_select_options[ property = 'Patnr' ]-select_options[ 1 ]-low OPTIONAL ).
    DATA(lv_period)     = VALUE #( it_filter_select_options[ property = 'Period' ]-select_options[ 1 ]-low OPTIONAL ).

    REPLACE ALL OCCURRENCES OF '*' IN: lv_period     WITH space,
                                       lv_patnr_sel  WITH space.

    CHECK lv_patnr_sel IS NOT INITIAL.

    lv_patnr = |{ lv_patnr_sel ALPHA = IN }|.

    DATA(lv_days) = zcl_order_review_util=>get_days_from_period( iv_period = CONV #( lv_period ) ).

    zcl_order_review_util=>get_review_order_list(
      EXPORTING
        iv_days         = CONV #( lv_days )
        iv_patnr        = CONV #( lv_patnr )
      IMPORTING
        et_review_order = DATA(lt_revord)
    ).

    MOVE-CORRESPONDING lt_revord TO et_entityset.

    LOOP AT et_entityset ASSIGNING FIELD-SYMBOL(<ls_entityset>).
      "Reviewed by
      lv_vma = |{ <ls_entityset>-physician_id  ALPHA = IN }|.

      DATA(lv_name) = zcl_stdord_api=>read_physician_name( iv_physician_id = lv_vma ).

      <ls_entityset>-reviewed_by = lv_name.

    ENDLOOP.

  ENDMETHOD.
  METHOD stdordheaderset_delete_entity.

    SET LOCALE LANGUAGE 'E'.

    DATA lv_ordid TYPE zish_stdord-stdord_id.

    lv_ordid = VALUE #( it_key_tab[ name = 'StdordId' ]-value OPTIONAL ).

    CHECK lv_ordid IS NOT INITIAL.

    CALL FUNCTION 'ENQUEUE_EZISH_STDORD'
      EXPORTING
*       MODE_ZISH_STDORD       = 'X'
        stdord_id      = lv_ordid
      EXCEPTIONS
        foreign_lock   = 1
        system_failure = 2
        OTHERS         = 3.
    IF sy-subrc <> 0.
      mo_context->get_message_container( )->add_message(
        EXPORTING
          iv_msg_type               = sy-msgty    " Message Type
          iv_msg_id                 = sy-msgid    " Message Class
          iv_msg_number             = sy-msgno    " Message Number
*         iv_msg_text               =             " Message Text
          iv_msg_v1                 = sy-msgv1    " Message Variable
          iv_msg_v2                 = sy-msgv2    " Message Variable
          iv_msg_v3                 = sy-msgv3    " Message Variable
          iv_msg_v4                 = sy-msgv4    " Message Variable
      ).

      RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
        EXPORTING
          textid            = /iwbep/cx_mgw_busi_exception=>business_error
          message_container = mo_context->get_message_container( ).
    ENDIF.

    UPDATE zish_stdord
      SET cancel_flag = 'X'
      WHERE stdord_id = lv_ordid.
    IF sy-subrc EQ 0.
      COMMIT WORK AND WAIT.
    ENDIF.

    CALL FUNCTION 'DEQUEUE_EZISH_STDORD'
      EXPORTING
*       MODE_ZISH_STDORD       = 'X'
        stdord_id = lv_ordid.

  ENDMETHOD.
  METHOD stdordlistset_get_entityset.
* Changed by       : Chonchanok U. (ZATOSABAP22)
* Changed on       : 01.06.2020 15:47:13
* Log No.          : 57621
* Search Term      : CH01
* Description      : Select Print Flag from table
*----------------------------------------------------------------------*

    DATA lv_date    TYPE sy-datum.
    DATA lv_days    TYPE i.
    DATA lv_vma     TYPE nfpz-pernr.

    DATA lr_cancel  TYPE RANGE OF zish_stdord-cancel_flag.

    SET LOCALE LANGUAGE 'E'.

    DATA(lr_patnr)      = VALUE #( it_filter_select_options[ property = 'Patnr' ]-select_options OPTIONAL ).
    DATA(lr_falnr)      = VALUE #( it_filter_select_options[ property = 'Falnr' ]-select_options OPTIONAL ).
    DATA(lr_stdord_id)  = VALUE #( it_filter_select_options[ property = 'StdordId' ]-select_options OPTIONAL ).
    DATA(lv_period)     = VALUE #( it_filter_select_options[ property = 'Period' ]-select_options[ 1 ]-low OPTIONAL ).

    REPLACE ALL OCCURRENCES OF '*' IN lv_period WITH space.

    CHECK lr_patnr IS NOT INITIAL.

    CASE lv_period.
      WHEN '1'.         "Since Yesterday
        lv_days = 1.
      WHEN '2'.         "In Past 3 Days
        lv_days = 3.
      WHEN '3'.         "In Past Week
        lv_days = 7.
      WHEN '4'.         "In Past 2 Weeks
        lv_days = 14.
      WHEN '5'.         "In Past Month
        lv_days = 30.
      WHEN '6'.         "In Past 3 Months
        lv_days = 90.
      WHEN '7'.         "In Past 6 Months
        lv_days = 180.
      WHEN '8'.         "In Past Year
        lv_days  = 365.
      WHEN '9'.         "Overall
        lv_date = '00000000'.
    ENDCASE.

    IF lv_days IS NOT INITIAL.
      lv_date = sy-datum - lv_days.
    ENDIF.

    "Check user is admin
    AUTHORITY-CHECK OBJECT 'Z_CHG_STDI'
             ID 'ACTVT' FIELD '23'.
    IF sy-subrc <> 0.
      lr_cancel = VALUE #( BASE lr_cancel ( sign = 'I' option = 'EQ' low = ' ' ) ).
    ELSE.
      lr_cancel = VALUE #( BASE lr_cancel ( sign = 'I' option = 'CP' low = '*' ) ).
    ENDIF.

    SELECT
      s~stdord_id,
      s~einri,
      o~orderset_name,
      o~orderset_desc,
      s~patnr,
      s~falnr,
      CASE n~falar
        WHEN '1' THEN 'IPD' "'Inpatient'
        WHEN '2' THEN 'OPD' "'Outpatient'
      END AS falart,
      s~lfdnr,
      s~orderset_id,
      s~orderset_version,
      s~orgfa,
      s~orgpf,
      s~physician_id,
      s~user_on_behalf_id,
      s~create_date,
      s~create_time,
      s~cancel_flag,
      s~print_flag "CH01
      INTO TABLE @DATA(lt_stdord)
      FROM zish_stdord AS s
      INNER JOIN nfal  AS n
        ON  n~falnr             = s~falnr
      INNER JOIN zish_ordsetm AS o
        ON  o~orderset_id       = s~orderset_id
        AND o~orderset_version  = s~orderset_version
      WHERE s~patnr       IN @lr_patnr
      AND   s~falnr       IN @lr_falnr
      AND   s~stdord_id   IN @lr_stdord_id
      AND   s~create_date >= @lv_date
      AND   s~cancel_flag IN @lr_cancel.

    SORT lt_stdord DESCENDING BY  create_date create_time.

    MOVE-CORRESPONDING lt_stdord TO et_entityset.

    LOOP AT et_entityset ASSIGNING FIELD-SYMBOL(<ls_entityset>).
      lv_vma = |{ <ls_entityset>-physician_id  ALPHA = IN }|.

      IF <ls_entityset>-user_on_behalf_id IS NOT INITIAL.
        lv_vma = |{ <ls_entityset>-user_on_behalf_id ALPHA = IN }|.
      ENDIF.

      DATA(lv_name) = zcl_stdord_api=>read_physician_name( iv_physician_id = lv_vma ).

      <ls_entityset>-order_by = lv_name.

    ENDLOOP.

  ENDMETHOD.
  METHOD userroleset_get_entity.

    DATA: ls_usr_role TYPE zcl_zorderset_entry_mpc=>ts_userrole.

    SET LOCALE LANGUAGE 'E'.

    AUTHORITY-CHECK OBJECT 'Z_CHG_STDI'
             ID 'ACTVT' FIELD '23'.
    IF sy-subrc = 0.
      er_entity-ordhistrole = gc_user_role-admin.
    ELSE.
      er_entity-ordhistrole = gc_user_role-user.
    ENDIF.

  ENDMETHOD.
  METHOD wspupdateset_get_entity.

    DATA: ls_wspupdate TYPE zcl_zorderset_entry_mpc=>ts_wspupdate, "CH038.04+

          lv_mode      TYPE n2_dtid,
          lv_ext       TYPE amc_channel_extension_id.

    lv_mode  = VALUE #( it_key_tab[ name = 'Mode' ]-value OPTIONAL ).
    lv_ext   = VALUE #( it_key_tab[ name = 'ChannelExt' ]-value OPTIONAL ).

    CHECK lv_mode IS NOT INITIAL
    AND   lv_ext IS NOT INITIAL.

    CASE lv_mode.

      WHEN zcl_ordset_constants=>co_docord_mode_pmdrec.

        zcl_wsp_med_recon_send=>send_case_update(
          EXPORTING
            iv_application_id = zcl_wsp_med_recon_send=>gc_amc
            iv_channel_id     = zcl_wsp_med_recon_send=>gc_channel
            iv_falnr          = lv_ext
          IMPORTING
            ev_rc             = DATA(lv_rc)
            ev_msg            = DATA(lv_msg)
        ).

    ENDCASE.

* BOI CH038.04+
    ls_wspupdate-mode = lv_mode.
    ls_wspupdate-channel_ext = lv_ext.
    er_entity = ls_wspupdate.
* EOI CH038.04+

  ENDMETHOD.
  METHOD zordsconstantset_get_entity.

    FIELD-SYMBOLS: <lfs_constant>  TYPE any.

    DATA:lv_key           TYPE zmedbs_constant_id,
         lv_full_constant TYPE string.

    DATA: lo_constant TYPE REF TO zcl_ordset_constants.

    CREATE OBJECT lo_constant.

    lv_key  = VALUE #( it_key_tab[ name = 'ZmedConsId' ]-value OPTIONAL ).

*    BOI CH030.01
    IF lv_key EQ 'CO_ADMIN_ROUTE_GRP_SORT_IPDMAR'.
      SELECT zmed_cons_value INTO @DATA(lv_value) UP TO 1 ROWS
          FROM zmedph_constants
         WHERE zmed_cons_id = @lv_key.
      ENDSELECT.

      er_entity-zmed_cons_id = lv_key.
      er_entity-zmed_cons_value = lv_value.
*    EOI CH030.01
    ELSEIF lv_key IS NOT INITIAL.

      CONCATENATE lo_constant->co_own_class '=>' lv_key INTO lv_full_constant.

      ASSIGN (lv_full_constant) TO <lfs_constant>.

      er_entity-zmed_cons_id = lv_key.
      er_entity-zmed_cons_value = <lfs_constant>.

    ENDIF.

  ENDMETHOD.
  METHOD mohelptmtdrugnam_get_entityset.

* BOD CH26.02-
*    DATA: lv_tmt TYPE xuvalue.
*
*    GET PARAMETER ID 'ZCPOE_EXT_TMT_SEARCH' FIELD lv_tmt.
*
*    CHECK lv_tmt IS NOT INITIAL.
* EOD CH26.02-

    CHECK iv_search_string IS NOT INITIAL.  "CH029.01+

    zcl_sh_orderset=>search_tmt_drg(
      EXPORTING
        iv_text    = iv_search_string
*        iv_err_tr  = '0.7'
      IMPORTING
        et_tmt_drg = DATA(lt_drg)
    ).

    MOVE-CORRESPONDING lt_drg TO et_entityset.

  ENDMETHOD.
  METHOD mohelprouteset_get_entityset.

    SET LOCALE LANGUAGE 'E'.

    SELECT a~* FROM tn1routet AS a
                 INNER JOIN tn1route AS b
                 ON  a~aprouid EQ b~aprouid
          INTO TABLE @et_entityset
          WHERE a~spras = 'E'
          AND b~loekz = ' '.

* Begin of ins CH12+
    IF et_entityset IS NOT INITIAL.
      SELECT aprouid, descr
        INTO TABLE @DATA(lt_route_txt)
        FROM zmedph_admrout
        FOR ALL ENTRIES IN @et_entityset
        WHERE aprouid    = @et_entityset-aprouid
        AND   spras      = 'E'
        AND   n1guelt_ab <= @sy-datum
        AND   n1guelt_bi >= @sy-datum.

      SORT lt_route_txt BY aprouid.

      LOOP AT et_entityset ASSIGNING FIELD-SYMBOL(<ls_route>).
        READ TABLE lt_route_txt
          INTO DATA(ls_route_txt)
          WITH KEY aprouid = <ls_route>-aprouid
          BINARY SEARCH.
        IF sy-subrc EQ 0.
          <ls_route>-descr = ls_route_txt-descr.
        ENDIF.
      ENDLOOP.

    ENDIF.
* End of ins CH12+

    SORT et_entityset BY aprou ASCENDING .
  ENDMETHOD.
  METHOD mohelpordertypes_get_entityset.

    SET LOCALE LANGUAGE 'E'.

    DATA: lr_motyp      TYPE RANGE OF tn1otypet-motyp,
          lr_motyp_line LIKE LINE OF lr_motyp,
          lt_motyp_ipd  TYPE STANDARD TABLE OF n1meorder-motypid,
          lt_motyp_opd  TYPE STANDARD TABLE OF n1meorder-motypid.

    DATA(lw_filter) =  VALUE #( it_filter_select_options[ property = 'Bewty' ] OPTIONAL ).
    DATA(lv_bewty)  = lw_filter-select_options[ 1 ]-low.
    DATA(lv_mode)   =  VALUE #( it_filter_select_options[ property = 'Mode' ]-select_options[ 1 ]-low OPTIONAL ).   "CH018.01+

*10	HISTORIC
*20	RECONCILED
*30	AD_HOC
*40	DISPENSING
*41	O-PROD1
*45	DISCHARGE
*50	ANESTHESIA
*60	SURGERY
*70	INPATIENT
*71	I-PROD1
*80	COMPOUND

    IF lv_bewty = '4'.
      lr_motyp = VALUE #( sign = 'I'  option = 'EQ' ( low = '40' )
                                                    ( low = '60' )
                              ).

    ELSEIF lv_bewty = 'I'."IPD
      SPLIT zcl_ordset_constants=>co_ipd_ordertype AT ',' INTO TABLE lt_motyp_ipd.
      lr_motyp = VALUE #(
        FOR <ls_itab> IN lt_motyp_ipd
        ( sign = 'I'
          option = 'EQ'
          low = <ls_itab> )
      ).
    ELSEIF lv_bewty = 'O'."OPD
      SPLIT zcl_ordset_constants=>co_opd_ordertype AT ',' INTO TABLE lt_motyp_opd.
      lr_motyp = VALUE #(
        FOR <ls_itab> IN lt_motyp_opd
        ( sign = 'I'
          option = 'EQ'
          low = <ls_itab> )
      ).
    ELSEIF lv_bewty = 'A'."All
      SPLIT zcl_ordset_constants=>co_ipd_ordertype AT ',' INTO TABLE lt_motyp_ipd.
      SPLIT zcl_ordset_constants=>co_opd_ordertype AT ',' INTO TABLE lt_motyp_opd.

      lr_motyp = VALUE #( sign = 'I'  option = 'EQ' ( low = '40' )
                                                    ( low = '60' )
                                                    ( low = '45' )
                                                    ( low = '70' )
                                                    ( low = '80' )
                              ).
    ELSE.
      lr_motyp = VALUE #( sign = 'I'  option = 'EQ' ( low = '45' )
                                                    ( low = '70' )
                                                    ( low = '80' )
                              ).
    ENDIF.

* BOI CH018.01
    IF lv_mode EQ zcl_ordset_constants=>co_docord_mode_pmdrec.
      APPEND VALUE #( sign = 'I' option = 'EQ' low = zcl_medph_constants=>co_order_type_reconciled ) TO lr_motyp.
    ENDIF.
* EOI CH018.01

    SELECT a~* FROM tn1otypet AS a
                 INNER JOIN tn1otype AS b
                 ON  a~einri EQ b~einri
                 AND a~motypid EQ b~motypid
          INTO CORRESPONDING FIELDS OF TABLE @et_entityset
          WHERE a~spras = 'E'
          AND a~einri = 'SIPH'
          AND b~loekz = ' '
          AND a~motypid IN @lr_motyp.
    IF sy-subrc = 0.
      SORT et_entityset BY motypid ASCENDING.

      LOOP AT et_entityset ASSIGNING FIELD-SYMBOL(<lw_entityset>).
        IF <lw_entityset>-motypid <> zcl_medph_constants=>co_order_type_reconciled. "CH018.01+
          IF line_exists( lt_motyp_ipd[ table_line = <lw_entityset>-motypid ] ).
            <lw_entityset>-bewty = 'I'.
          ELSE.
            <lw_entityset>-bewty = 'O'.
          ENDIF.
        ENDIF. "CH018.01+
      ENDLOOP.

    ENDIF.

*    IF lv_bewty = 'A'.
*      SELECT a~* FROM tn1otypet AS a
*                 INNER JOIN tn1otype AS b
*                 ON  a~einri EQ b~einri
*                 AND a~motypid EQ b~motypid
*          INTO CORRESPONDING FIELDS OF TABLE @et_entityset
*          WHERE a~spras = 'E'
*          AND a~einri = 'SIPH'
*          AND b~loekz = ' '.
*    ENDIF.

  ENDMETHOD.
  METHOD mohelplocalizati_get_entityset.

    SET LOCALE LANGUAGE 'E'.

    SELECT a~* FROM tn1meloct AS a
                 INNER JOIN tn1meloc AS b
                 ON  a~locid EQ b~locid
          INTO TABLE @et_entityset
          WHERE a~spras = 'E'
          AND b~loekz = ' '.

    SORT et_entityset BY local ASCENDING.

    INSERT INITIAL LINE INTO et_entityset INDEX 1.
  ENDMETHOD.
  METHOD mohelpdrugnamese_get_entityset.
*----------------------------------------------------------------------*
* Create By        : Apichat Chuenprempree
* Application      : ISH-PA
* Date created     : 18.05.2020 16:11:32
* Change log       : CH01
* Description      : #57621 - Standing order enhancement
*                    - Add parameter for filter
*                    - Add purpose for filter drug
*----------------------------------------------------------------------*
* Create By        : Apichat Chuenprempree
* Application      : ISH-PA
* Date created     : 12.01.2021 12:06:12
* Change log       : CH02
* Description      : #57621 - Standing order enhancement
*                    - Add parameter order type
*----------------------------------------------------------------------*
* Create By        : Apichat Chuenprempree
* Application      : ISH-PA
* Date created     : 24.05.2021 10:04:32
* Change log       : CH03
* Description      : #778882: Med. reconcile
*                    - Add mode to filter ยานอกบัญชี
*----------------------------------------------------------------------*

    SET LOCALE LANGUAGE 'E'.

    CHECK iv_search_string IS NOT INITIAL.  "CH029.01+

    IF it_filter_select_options IS NOT INITIAL.

* Begin of del CH01-
*      READ TABLE it_filter_select_options
*        INTO DATA(ls_sel)
*        WITH KEY property = 'InfusionFlag'.
*      IF sy-subrc EQ 0.
*        DATA(lv_inf) = VALUE #( ls_sel-select_options[ 1 ]-low OPTIONAL ).
*        IF lv_inf IS INITIAL.
*          lv_inf = '%'.
*        ELSE.
*          REPLACE ALL OCCURRENCES OF '*' IN lv_inf WITH '%'.
*        ENDIF.
*      ENDIF.
* End of del CH01-

* Begin of ins CH01+
      LOOP AT it_filter_select_options
            INTO DATA(ls_sel).
        CASE ls_sel-property.
          WHEN 'InfusionFlag'.
            DATA(lv_inf) = VALUE #( ls_sel-select_options[ 1 ]-low OPTIONAL ).
            IF lv_inf IS INITIAL.
              lv_inf = '%'.
            ELSE.
              REPLACE ALL OCCURRENCES OF '*' IN lv_inf WITH '%'.
            ENDIF.
          WHEN 'DeptOU'.
            DATA(lv_orgfa)    = VALUE #( ls_sel-select_options[ 1 ]-low OPTIONAL ).
          WHEN 'TreatOU'.
            DATA(lv_orgpf)    = VALUE #( ls_sel-select_options[ 1 ]-low OPTIONAL ).
          WHEN 'PhysicianId'.
            DATA(lv_vma)      = VALUE #( ls_sel-select_options[ 1 ]-low OPTIONAL ).
          WHEN 'Purpose'.
            DATA(lv_purpose)  = VALUE #( ls_sel-select_options[ 1 ]-low OPTIONAL ).
          WHEN 'OrderType'.                                                         "CH02+
            DATA(lv_motypid)  = VALUE #( ls_sel-select_options[ 1 ]-low OPTIONAL ). "CH02+
          WHEN 'Mode'.                                                              "CH03+
            DATA(lv_mode)     = VALUE #( ls_sel-select_options[ 1 ]-low OPTIONAL ). "CH03+
        ENDCASE.
      ENDLOOP.

* End of ins CH01+

    ENDIF.

* BOI CH03+
    IF lv_mode = zcl_ordset_constants=>co_docord_mode_pmdrec.
      DATA(lv_ext_drg)    = abap_true.
      DATA(lv_inact_drug) = abap_true.
      DATA(lv_no_tmpl)    = abap_true.
    ENDIF.
* EOI CH03+

    zcl_sh_orderset=>search_drg(
      EXPORTING
        iv_inf            = CONV #( lv_inf )
        iv_text           = CONV #( iv_search_string )
        iv_ext_drug       = CONV #( lv_ext_drg )        "CH03+
        iv_inactive_drug  = CONV #( lv_inact_drug )     "CH03+
        iv_no_tmpl_first  = CONV #( lv_no_tmpl )        "CH03+
*        iv_factor         = CONV #( zcl_ordset_constants=>co_docord_fuzzy_drg_weight ) "CH28+ "CH038.01-
        iv_cal_mode       = CONV #( zcl_ordset_constants=>co_fuzzy_search_mode )       "CH28+
        iv_err_tr         = CONV #( zcl_ordset_constants=>co_docord_err_tolerant )     "CH38.01+
      IMPORTING
        et_drg    = DATA(lt_drg)
    ).

* Begin of ins CH02+
*    IF lv_motypid IS NOT INITIAL.
*      DELETE lt_drg WHERE
*    ENDIF.
* End of ins CH02+

* Begin of ins CH01+
    CASE lv_purpose.
      WHEN ''.
        "Do nothig
      WHEN zcl_medph_constants=>co_order_purpose_admin . "IPD
        DELETE lt_drg WHERE emar = '' OR
                            emar = '2'.
      WHEN zcl_medph_constants=>co_order_purpose_disp. "OPD
        DELETE lt_drg WHERE disp = '' OR
                            disp = '2'.
    ENDCASE.

    IF lv_mode <> zcl_ordset_constants=>co_docord_mode_pmdrec.   "CH03+
      zcl_medph_orderset_util=>filter_drg_search_tmplgrp(
        EXPORTING
          iv_orgfa         = CONV #( lv_orgfa )    " IS-H: OU with Departmental Responsibility for Case
          iv_orgpf         = CONV #( lv_orgpf )    " Organizational Unit Assigned to Case
          iv_physician_id  = CONV #( lv_vma )      " Physician ID
          iv_motypid       = CONV #( lv_motypid )
        CHANGING
          ct_search_result = lt_drg
      ).
    ENDIF.  "CH03+

    "Remove all drug id no template incase of result contain same drug id + template id
    SORT lt_drg BY drug_id tpid DESCENDING.

    LOOP AT lt_drg INTO DATA(ls_drg)
        WHERE tpid IS INITIAL.
      DATA(lv_idx) = sy-tabix.
      READ TABLE lt_drg
          INTO DATA(ls_drg_chk)
          WITH KEY drug_id = ls_drg-drug_id
          BINARY SEARCH.
      IF ls_drg_chk-tpid IS NOT INITIAL.
        DELETE lt_drg INDEX lv_idx.
      ENDIF.
      CLEAR ls_drg_chk.
    ENDLOOP.

*    SORT lt_drg BY score DESCENDING drug_desc tpgid tpgid. "CH038.05-
* End of ins CH01+

* BOI CH038.05+
    CASE ZCL_ORDSET_CONSTANTS=>CO_DOCORD_FUZZY_SORT_BY.
        WHEN 'ASD'.
            SORT lt_drg AS TEXT BY drug_desc.
        WHEN 'DES'.
            SORT lt_drg AS TEXT BY drug_desc DESCENDING.
        WHEN 'SCR'.
            SORT lt_drg BY score DESCENDING drug_desc AS TEXT.
        WHEN OTHERS.
            SORT lt_drg BY score DESCENDING drug_desc tpgid tpgid.
    ENDCASE.
* EOI CH038.05+

    MOVE-CORRESPONDING lt_drg TO et_entityset.
  ENDMETHOD.
  METHOD mohelpcycleset_get_entityset.

    SET LOCALE LANGUAGE 'E'.

    SELECT a~*, b~n1id
        FROM n1stzt AS a
        INNER JOIN n1stzy AS b
        ON a~einri EQ b~einri
        AND a~n1znr EQ b~n1znr
        INTO CORRESPONDING FIELDS OF TABLE @et_entityset
          WHERE a~spras = 'E'
          AND a~einri = 'SIPH'
          AND b~n1guelt_ab LE @sy-datum
          AND b~n1guelt_bi GE @sy-datum.

    SELECT n1znr, n1mo, n1di, n1mi, n1do,
           n1fr, n1sa, n1so,
           n1inter_t                      "CH040.01+
     INTO TABLE @DATA(lt_n1zyinf)
      FROM n1zyinf
      WHERE einri = 'SIPH' AND
            n1lfnr = '1'.

*BOI CH23.2
    SELECT COUNT(*) AS cnt, n1znr
     INTO TABLE @DATA(lt_cnt_n1zyinf)
      FROM n1zyinf
      WHERE einri = 'SIPH' AND loekz = ''
      GROUP BY n1znr.
*EOI CH23.2

    IF sy-subrc = 0.
      LOOP AT et_entityset ASSIGNING FIELD-SYMBOL(<lw_entityset>).

        DATA(lw_n1zyinf) = VALUE #( lt_n1zyinf[ n1znr = <lw_entityset>-n1znr ] OPTIONAL ).
        IF lw_n1zyinf IS NOT INITIAL.
          MOVE-CORRESPONDING lw_n1zyinf TO <lw_entityset>.
* BOI CH040.01
          <lw_entityset>-is_enable_dayofweek = COND #( WHEN lw_n1zyinf-n1inter_t > 1
                                                       THEN abap_false
                                                       ELSE abap_true ).
* EOI CH040.01
        ENDIF.

*BOI CH23.2
        DATA(lw_cnt_n1zyinf) = VALUE #( lt_cnt_n1zyinf[ n1znr = <lw_entityset>-n1znr ] OPTIONAL ).
        IF lw_cnt_n1zyinf IS NOT INITIAL.
          <lw_entityset>-count = lw_cnt_n1zyinf-cnt.
        ENDIF.
*EOI CH23.2
      ENDLOOP.
    ENDIF.

    SORT et_entityset ASCENDING BY n1id.

  ENDMETHOD.
  METHOD mohelpcdsreasons_get_entityset.

    SET LOCALE LANGUAGE 'E'.

    SELECT rcode~einri,
           rcode~rcodeid,
           rcodet~descr
    INTO TABLE @DATA(lt_rcode)
    FROM tn1rcode AS rcode INNER JOIN tn1rcodet AS rcodet
    ON rcode~einri EQ rcodet~einri AND
       rcode~rcodeid EQ rcodet~rcodeid
    WHERE rcode~einri          EQ @gc_constants-einri_siph AND
          rcode~zzmedph_cc_app EQ @gc_cc_app-code          AND
          rcodet~spras         EQ @sy-langu                AND
          loekz                EQ ''
    ORDER BY rcode~einri, rcode~rcodeid.

    IF lt_rcode IS NOT INITIAL.

      APPEND INITIAL LINE TO et_entityset.

      LOOP AT lt_rcode ASSIGNING FIELD-SYMBOL(<lfs_rcode>).
        APPEND INITIAL LINE TO et_entityset ASSIGNING FIELD-SYMBOL(<lfs_rcode_ins>).
        MOVE-CORRESPONDING <lfs_rcode> TO <lfs_rcode_ins>.
      ENDLOOP.

    ENDIF.

  ENDMETHOD.
  METHOD infusionfratedur_get_entityset.

    SET LOCALE LANGUAGE 'E'.

    CALL METHOD zcl_medph_orderset_util=>get_flow_rate_dur_unit
      IMPORTING
        et_frate_dur_unit = DATA(lt_inf_frate_dur_unit).

    MOVE-CORRESPONDING lt_inf_frate_dur_unit TO et_entityset.
  ENDMETHOD.
  METHOD durationunitset_get_entityset.

    zcl_medph_orderset_util=>get_duration_unit(
      IMPORTING
        et_duration_unit = DATA(lt_dur_unit)
    ).

    et_entityset = CORRESPONDING #( lt_dur_unit ).

  ENDMETHOD.
  METHOD documentstatusse_get_entity.

    DATA: lv_falnr TYPE nfal-falnr.

    lv_falnr  = |{ VALUE #( it_key_tab[ name = 'Falnr' ]-value OPTIONAL ) ALPHA = IN }|.

    zcl_ish_order_util=>get_pmd_status(
      EXPORTING
        iv_falnr        = lv_falnr            " IS-H: Case Number
      IMPORTING
        ev_pmd_released = DATA(lv_pmd_rel)
        ev_revmr_flg    = DATA(lv_revmr_flg)
    ).

    er_entity-falnr     = lv_falnr.
    er_entity-pmd_rel   = lv_pmd_rel.
    er_entity-revmr_flg = lv_revmr_flg.

  ENDMETHOD.
  METHOD doctorordscreena_get_entity.

*** BOI CH13+

    zcl_ish_order_util=>check_auth_doctorord( IMPORTING es_auth_docord = er_entity ).

*** EOI CH13+

  ENDMETHOD.
  METHOD doctorordlistset_get_entityset.

    DATA: lv_patnr TYPE patnr.
    DATA lv_vma     TYPE nfpz-pernr.

    SET LOCALE LANGUAGE 'E'.

    DATA(lv_patnr_sel)  = VALUE #( it_filter_select_options[ property = 'Patnr' ]-select_options[ 1 ]-low OPTIONAL ).
    DATA(lv_period)     = VALUE #( it_filter_select_options[ property = 'Period' ]-select_options[ 1 ]-low OPTIONAL ).
    DATA(lv_inactive)   = VALUE #( it_filter_select_options[ property = 'Inactive' ]-select_options[ 1 ]-low OPTIONAL ).

    REPLACE ALL OCCURRENCES OF '*' IN: lv_period     WITH space,
                                       lv_patnr_sel  WITH space.

    CHECK lv_patnr_sel IS NOT INITIAL.

    lv_patnr = |{ lv_patnr_sel ALPHA = IN }|.

    DATA(lv_days) = zcl_order_review_util=>get_days_from_period( iv_period = CONV #( lv_period ) ).

    zcl_order_review_util=>get_doctor_order_list(
      EXPORTING
        iv_days         = CONV #( lv_days )
        iv_patnr        = CONV #( lv_patnr )
        iv_inactive     = CONV #( lv_inactive )
      IMPORTING
        et_doctor_order = DATA(lt_doctorord)
    ).

    MOVE-CORRESPONDING lt_doctorord TO et_entityset.

    LOOP AT et_entityset ASSIGNING FIELD-SYMBOL(<ls_entityset>).
      lv_vma = |{ <ls_entityset>-physician_id  ALPHA = IN }|.

      IF <ls_entityset>-user_on_behalf_id IS NOT INITIAL.
        lv_vma = |{ <ls_entityset>-user_on_behalf_id ALPHA = IN }|.
      ENDIF.

      DATA(lv_name) = zcl_stdord_api=>read_physician_name( iv_physician_id = lv_vma ).

      <ls_entityset>-order_by = lv_name.

    ENDLOOP.

  ENDMETHOD.
  METHOD clinicalorderhel_get_entityset.

    DATA: lv_err_tr TYPE zel_err_tolerant VALUE '0.7'.

    SET LOCALE LANGUAGE 'E'.

    CHECK iv_search_string IS NOT INITIAL.

    DATA(lv_orgpf) = VALUE #( it_filter_select_options[ property = 'Orgpf' ]-select_options[ 1 ]-low OPTIONAL ).

    IF zcl_medpo_constants=>co_icd_err_torelant IS NOT INITIAL.
      lv_err_tr = zcl_medpo_constants=>co_icd_err_torelant.
    ENDIF.

    zcl_sh_orderset=>search_corder(
      EXPORTING
        iv_ou       = CONV #( lv_orgpf )
        iv_corder   = CONV #( iv_search_string )
        iv_err_tr   = lv_err_tr
        iv_factor   = zcl_ordset_constants=>co_docord_fuzzy_serv_weight "CH28+
        iv_cal_mode = zcl_ordset_constants=>co_fuzzy_search_mode        "CH28+
      IMPORTING
        et_corder = DATA(lt_search)
    ).

    SORT lt_search BY talst seq.
    DELETE ADJACENT DUPLICATES FROM lt_search COMPARING talst seq.

    SORT lt_search BY score DESCENDING talst seq.

    MOVE-CORRESPONDING lt_search TO et_entityset.
  ENDMETHOD.
  METHOD clinicalorderh02_get_entityset.

    DATA: lt_ctx TYPE TABLE OF ncxtyt-cxtyp.

    SPLIT zcl_ordset_constants=>co_search_co
      AT ','
      INTO TABLE lt_ctx.

    SELECT cxtyp, cxtypsn, cxtypnm
      INTO TABLE @DATA(lt_context)
      FROM ncxtyt
      FOR ALL ENTRIES IN @lt_ctx
      WHERE cxtyp = @lt_ctx-table_line
      AND   spras = @sy-langu.

    LOOP AT lt_context ASSIGNING FIELD-SYMBOL(<ls_context>).
      IF <ls_context>-cxtypsn CP '@++@*'.
        <ls_context>-cxtypsn = <ls_context>-cxtypsn+4.
      ENDIF.
    ENDLOOP.

    et_entityset = CORRESPONDING #( lt_context ).

  ENDMETHOD.
  METHOD clinicalorderh02_get_entityset.

    DATA: lt_ctx TYPE TABLE OF ncxtyt-cxtyp.

    SPLIT zcl_ordset_constants=>co_search_co
      AT ','
      INTO TABLE lt_ctx.

    SELECT cxtyp, cxtypsn, cxtypnm
      INTO TABLE @DATA(lt_context)
      FROM ncxtyt
      FOR ALL ENTRIES IN @lt_ctx
      WHERE cxtyp = @lt_ctx-table_line
      AND   spras = @sy-langu.

    LOOP AT lt_context ASSIGNING FIELD-SYMBOL(<ls_context>).
      IF <ls_context>-cxtypsn CP '@++@*'.
        <ls_context>-cxtypsn = <ls_context>-cxtypsn+4.
      ENDIF.
    ENDLOOP.

    et_entityset = CORRESPONDING #( lt_context ).

  ENDMETHOD.
  METHOD changelogset_get_entityset.

    DATA: lv_mo_key TYPE n1meorder-meordid,
          lv_co_key TYPE nlem-lnrls,
          lv_po_key TYPE zish_docord_po-porder_id,
          lv_vkgid  TYPE n1vkg-vkgid.

    DATA(lv_ordertype)   = |{ VALUE #( it_filter_select_options[ property = 'OrderType' ]-select_options[ 1 ]-low OPTIONAL ) CASE = UPPER }|.
    DATA(lv_orderkey)    = |{ VALUE #( it_filter_select_options[ property = 'OrderKey' ]-select_options[ 1 ]-low OPTIONAL )  CASE = UPPER }|.
    DATA(lv_preregkey)   = |{ VALUE #( it_filter_select_options[ property = 'PreregKey' ]-select_options[ 1 ]-low OPTIONAL )  CASE = UPPER }|.

    CASE lv_ordertype.
      WHEN zcl_ish_order_util=>gc_ordertype-mo.
        lv_mo_key = lv_orderkey.
        zcl_ish_order_util=>get_mo_change_log(
          EXPORTING
            iv_meordid        = lv_mo_key    " Medication: Order - Order Number
          IMPORTING
            et_mo_change_data = et_entityset
        ).
      WHEN zcl_ish_order_util=>gc_ordertype-co.
        lv_co_key = |{ lv_orderkey ALPHA = IN }|.
        lv_vkgid  = |{ lv_preregkey ALPHA = IN }|.
        zcl_ish_order_util=>get_co_change_log(
          EXPORTING
            iv_lnrls          = lv_co_key    " IS-H: Service Sequence Number
            iv_vkgid          = lv_vkgid
          IMPORTING
            et_co_change_data = et_entityset
        ).
      WHEN zcl_ish_order_util=>gc_ordertype-po.
        lv_po_key = lv_orderkey.
        zcl_ish_order_util=>get_po_change_log(
          EXPORTING
            iv_porder_id      = lv_po_key
          IMPORTING
            et_po_change_data = et_entityset
        ).

    ENDCASE.

    SORT et_entityset DESCENDING BY seq DESCENDING.

  ENDMETHOD.
  METHOD caselistset_get_entityset.

    DATA: lv_patnr  TYPE patnr.
    DATA: lv_phy    TYPE n1beharzt.

    SET LOCALE LANGUAGE 'E'.

    LOOP AT it_filter_select_options
      INTO DATA(ls_selopt).
      CASE ls_selopt-property.
        WHEN 'Falar'.
          DATA(lv_falar) = VALUE #( ls_selopt-select_options[ 1 ]-low OPTIONAL ).
        WHEN 'BehArzt'.
          DATA(lv_phy_in) = VALUE #( ls_selopt-select_options[ 1 ]-low OPTIONAL  ).
          REPLACE ALL OCCURRENCES OF '*' IN lv_phy_in WITH space.
          lv_phy = |{ lv_phy_in ALPHA = IN }|.
        WHEN 'Patnr'.
          DATA(lv_patnr_in) = VALUE #( ls_selopt-select_options[ 1 ]-low OPTIONAL ) .
          REPLACE ALL OCCURRENCES OF '*' IN lv_patnr_in WITH space.
          lv_patnr = |{ lv_patnr_in  ALPHA = IN }|.
      ENDCASE.
      CLEAR ls_selopt.
    ENDLOOP.

    CHECK lv_falar IS NOT INITIAL.

    CASE lv_falar.

      WHEN zcl_medbs_constants=>co_casetype_inpatient.

        zcl_stdord_api=>get_case_list_ipd(
          EXPORTING
            iv_patnr    = CONV #( lv_patnr )    " IS-H: Patient Number
            iv_attphy   = CONV #( lv_phy )      " Name of Attending Physician
          IMPORTING
            et_caselist = et_entityset
        ).

      WHEN zcl_medbs_constants=>co_casetype_outpatient.

        zcl_stdord_api=>get_case_list_opd(
          EXPORTING
            iv_patnr    = CONV #( lv_patnr )    " IS-H: Patient Number
            iv_attphy   = CONV #( lv_phy )      " Name of Attending Physician
          IMPORTING
            et_caselist = et_entityset
        ).

    ENDCASE.

  ENDMETHOD.
  METHOD druginfoset.

    DATA: lo_tech_request_context TYPE REF TO /iwbep/if_mgw_req_entityset.
    DATA: lt_filter_select_options TYPE /iwbep/t_mgw_select_option.
    DATA: lv_ordset_id      TYPE zde_ordset_id,
          lv_ordset_version TYPE zde_orderset_version,
          lv_patnr          TYPE patnr,
          lv_orgfa          TYPE nzuwfa,
          lv_orgpf          TYPE nzuwpf,
          lv_einri          TYPE einri,
          lv_falnr          TYPE falnr,
          lv_lfdnr          TYPE lfdbew,
          lv_bewty          TYPE nbew-bewty,
          lv_phy_id         TYPE zde_physician_id,
          lv_purpose        TYPE n1me_ord_purpose,
          lv_falar          TYPE fallart,
          lv_meordid        TYPE n1me_meordid,
          lv_infusionflag   TYPE char1,
          lv_tpflag         TYPE char1,
          lv_mode           TYPE ndoc-dtid,
          lv_drugname       TYPE n1me_drugname,
          lv_ext_drug_flag  TYPE flag,

          lv_tpgid          TYPE n1me_tpgid,
          lv_tpid           TYPE n1me_tpid.
*
    DATA: lt_infusionitem     TYPE TABLE OF zcl_zorderset_entry_mpc_ext=>ts_infusionitem.
    DATA: lt_infusiondoseunit TYPE TABLE OF zcl_zorderset_entry_mpc_ext=>ts_infusiondoseunit.
    DATA: lv_drugastr     TYPE n1me_drugastr.
    DATA: lr_errorhandler TYPE REF TO cl_ishmed_errorhandling.
    DATA: lt_msg TYPE ishmed_t_bapiret2.      "CH24.05+

    DATA: lt_key_tab          TYPE /iwbep/t_mgw_tech_pairs.

    DATA: lv_ordertype    TYPE char2,
          lv_displayall   TYPE abap_bool,
          lv_chk_restrict TYPE ish_on_off,    "CH24.05+
          lv_is_in_group  TYPE ish_on_off.    "CH24.05+

    DATA: ls_copy_entity    TYPE zcl_zorderset_entry_mpc_ext=>ts_copyhierarchy_deep_entity.

    DATA: ls_drug_entity TYPE zcl_zorderset_entry_mpc_ext=>ts_drug_deep_entity.

    DATA: lt_stdord_mo     TYPE zish_t_stdord_mo,
          lt_stdord_mo_inf TYPE zish_t_stdord_inf,
          lt_return_mo     TYPE zcl_zorderset_entry_mpc_ext=>tt_medicalorder.

    DATA: ls_stdord        TYPE zish_stdord,
          ls_stdord_mo     LIKE LINE OF lt_stdord_mo,
          ls_stdord_mo_inf LIKE LINE OF lt_stdord_mo_inf.

    DATA: lv_rc           TYPE ish_method_rc,
          lt_mo_data_ret  TYPE zish_t_stdord_mo_ret,
          lt_mo_inf_ret   TYPE zish_t_stdord_inf_ret,
          lt_mo_cds	      TYPE zish_t_stdord_cds,
          cr_errorhandler TYPE REF TO cl_ishmed_errorhandling.

    DATA: lt_druginfo_infusiondoseunit TYPE zcl_zorderset_entry_mpc_ext=>tt_infusiondoseunit,
          lw_druginfo_infusiondoseunit LIKE LINE OF lt_druginfo_infusiondoseunit.

    DATA: lv_factor TYPE f.

    DATA: cl_stdord_api TYPE REF TO zcl_stdord_api.

    DATA: ls_formulary1 TYPE n1formulary. " CH035.01+

    SET LOCALE LANGUAGE 'E'.

    lo_tech_request_context ?= io_tech_request_context.
    lt_filter_select_options = lo_tech_request_context->get_filter( )->get_filter_select_options( ).

    lt_key_tab  = lo_tech_request_context->get_source_keys( ).

    CREATE OBJECT cl_stdord_api.

    DATA(lv_drugid) = VALUE #( it_key_tab[ name = 'Drugid' ]-value OPTIONAL ).

    lv_patnr  = VALUE #( lt_filter_select_options[ property = 'PATNR' ]-select_options[ 1 ]-low OPTIONAL ).
    lv_orgfa  = VALUE #( lt_filter_select_options[ property = 'ORGFA' ]-select_options[ 1 ]-low OPTIONAL ).
    lv_orgpf  = VALUE #( lt_filter_select_options[ property = 'ORGPF' ]-select_options[ 1 ]-low OPTIONAL ).
    lv_einri  = VALUE #( lt_filter_select_options[ property = 'EINRI' ]-select_options[ 1 ]-low OPTIONAL ).
    lv_falnr  = VALUE #( lt_filter_select_options[ property = 'FALNR' ]-select_options[ 1 ]-low OPTIONAL ).
    lv_falar  = VALUE #( lt_filter_select_options[ property = 'FALAR' ]-select_options[ 1 ]-low OPTIONAL )."CH02+
    lv_lfdnr  = VALUE #( lt_filter_select_options[ property = 'LFDNR' ]-select_options[ 1 ]-low OPTIONAL ).
    lv_bewty  = VALUE #( lt_filter_select_options[ property = 'BEWTY' ]-select_options[ 1 ]-low OPTIONAL ).
    lv_phy_id = VALUE #( lt_filter_select_options[ property = 'PHYSICIAN_ID' ]-select_options[ 1 ]-low OPTIONAL ).
    lv_tpgid  = VALUE #( lt_filter_select_options[ property = 'TPGID' ]-select_options[ 1 ]-low OPTIONAL ).       "CH02+
    lv_tpid   = VALUE #( lt_filter_select_options[ property = 'TPID' ]-select_options[ 1 ]-low OPTIONAL ).        "CH02+
    lv_purpose = VALUE #( lt_filter_select_options[ property = 'PURPOSE' ]-select_options[ 1 ]-low OPTIONAL ).    "CH03+
    lv_meordid = VALUE #( lt_filter_select_options[ property = 'MEORDID' ]-select_options[ 1 ]-low OPTIONAL ).
    lv_infusionflag = VALUE #( lt_filter_select_options[ property = 'INF_FLAG' ]-select_options[ 1 ]-low OPTIONAL ).
    lv_tpflag   = VALUE #( lt_filter_select_options[ property = 'TP_FLAG' ]-select_options[ 1 ]-low OPTIONAL ).    "CH06
    lv_mode          = VALUE #( lt_filter_select_options[ property = 'MODE' ]-select_options[ 1 ]-low OPTIONAL ).         "CH17.01+
    lv_drugname      = VALUE #( lt_filter_select_options[ property = 'DRUGNAME' ]-select_options[ 1 ]-low OPTIONAL ).     "CH17.01+
    lv_chk_restrict  = VALUE #( lt_filter_select_options[ property = 'CHK_RESTRICT_IND' ]-select_options[ 1 ]-low OPTIONAL ). "CH24.05+

    lv_phy_id = |{ lv_phy_id ALPHA = IN }|. "CH24.05+

    IF lv_tpflag IS NOT INITIAL AND lv_drugid IS NOT INITIAL.

      CLEAR lv_drugname.

      SELECT SINGLE drugname
        INTO @lv_drugname
        FROM n1formularyt
        WHERE drugid = @lv_drugid
        AND   spras  = @sy-langu.

      zcl_sh_orderset=>search_drg(
        EXPORTING
          iv_inf    = '' "lv_infusionflag
          iv_text   = CONV #( lv_drugname )
*              iv_err_tr = '0.7'
        IMPORTING
          et_drg    = DATA(lt_drg)
      ).

      DELETE lt_drg WHERE drug_id <> lv_drugid.

      IF lt_drg IS NOT INITIAL.
        READ TABLE lt_drg INTO DATA(ls_drg) INDEX 1.
        lv_tpgid = ls_drg-tpgid.
        lv_tpid  = ls_drg-tpid.
      ENDIF.
    ENDIF.

* BOI CH17.01+
    IF lv_mode = zcl_ordset_constants=>co_docord_mode_pmdrec.

      IF lv_drugid IS INITIAL.
        lv_drugid = zcl_ordset_constants=>co_dummy_ext_drugid.
      ENDIF.

    ENDIF.
* EOI CH17.01+

    zcl_medph_orderset_util=>get_drug_info(
      EXPORTING
        iv_drugid      =  CONV #( lv_drugid )
      IMPORTING
        es_drug_info      =  DATA(ls_drug_info)
        et_dosage_unit    =  DATA(lt_dosage_unit)
        et_inf_dose_unit  =  DATA(lt_inf_dose_unit)
        et_frate_dur_unit =  DATA(lt_inf_frate_dur_unit)
        et_adrate_unit    =  DATA(lt_inf_adrate_unit)
    ).

* BOI CH17.01+
    "Override drug name and skip template
    IF lv_mode = zcl_ordset_constants=>co_docord_mode_pmdrec.

      IF lv_drugid = zcl_ordset_constants=>co_dummy_ext_drugid.
        ls_drug_info-drugname = lv_drugname.
      ENDIF.

      CLEAR: lv_tpid, lv_tpgid.
    ENDIF.
* EOI CH17.01+

    IF lv_tpid IS INITIAL.  "CH02+

*          IF lv_bewty = zcl_zorderset_entry_dpc_ext=>gc_opd_visit.   "CH03-
      IF lv_mode = zcl_ordset_constants=>co_docord_mode_pmdrec.               "CH17.01+
        ls_drug_info-motype = zcl_medph_constants=>co_order_type_reconciled.  "CH17.01+
      ELSEIF lv_purpose = zcl_medph_constants=>co_order_purpose_disp. "CH03+
        ls_drug_info-motype = zcl_ordset_constants=>co_opd_default_ordertype.
      ELSE.
        ls_drug_info-motype = zcl_ordset_constants=>co_ipd_default_ordertype.
      ENDIF.

*          IF ls_drug_info-inf_flag IS NOT INITIAL AND    "CH03-
*           lv_einri IS NOT INITIAL.                      "CH03-
      IF lv_einri IS NOT INITIAL.                      "CH03+

        "STDORD_Header
        ls_stdord-einri = lv_einri.
        ls_stdord-falnr = lv_falnr.
        ls_stdord-lfdnr = lv_lfdnr.
        ls_stdord-orgfa = lv_orgfa.
        ls_stdord-orgpf = lv_orgpf.
        ls_stdord-patnr = lv_patnr.
        ls_stdord-physician_id = lv_phy_id.
        ls_stdord-stdord_id = '9999999999'.

        ls_stdord_mo-stdord_id = '9999999999'.
        ls_stdord_mo-stdord_item = ''.
* Begin of ins CH03-
*            ls_stdord_mo-valid_date_from = sy-datum.
*            ls_stdord_mo-valid_time_from = sy-uzeit.
*            ls_stdord_mo-valid_date_to = '99991231'.
*            ls_stdord_mo-valid_time_to = '000000'.
        ls_stdord_mo-admin_start_date = sy-datum.
        ls_stdord_mo-admin_start_time = sy-uzeit.
        ls_stdord_mo-admin_end_date   = '99991231'.
        ls_stdord_mo-admin_end_time   = '000000'.
* End of ins CH03-
        ls_stdord_mo-selected_item = 'X'.
        ls_stdord_mo-drugid = lv_drugid.
        ls_stdord_mo-motypid = ls_drug_info-motype.

*          ls_stdord_mo-dose = ls_drug_info-quan.
        ls_stdord_mo-dose_unit = ls_drug_info-baseunit."ls_drug_info-unit.
        ls_stdord_mo-dose = VALUE #( lt_dosage_unit[  unit = ls_drug_info-baseunit ]-quant OPTIONAL ).

        APPEND ls_stdord_mo TO lt_stdord_mo.

        IF ls_drug_info-inf_flag IS NOT INITIAL.      "CH03+
          ls_stdord_mo_inf-drugid = ls_stdord_mo-drugid.
          ls_stdord_mo_inf-drugtyp = '2'.
          ls_stdord_mo_inf-recquan = ls_stdord_mo-dose.
          ls_stdord_mo_inf-recquanu = ls_stdord_mo-dose_unit.

          APPEND ls_stdord_mo_inf TO lt_stdord_mo_inf.
        ENDIF.                                        "CH03+

        TRY.

            CALL METHOD cl_stdord_api->create_mo
              EXPORTING
                is_stdord        = ls_stdord
                it_mo_data       = lt_stdord_mo
                it_mo_inf_data   = lt_stdord_mo_inf
                iv_mode          = zcl_stdord_api=>gc_mode-calcualtion
              IMPORTING
                ev_rc            = lv_rc
                et_mo_data       = lt_mo_data_ret
                et_mo_inf_return = lt_mo_inf_ret
                et_mo_cds        = lt_mo_cds
              CHANGING
                cr_errorhandler  = cr_errorhandler.

          CATCH cx_root.
        ENDTRY.

      ENDIF.

*BOC CH02+
      "Set STAT for OPD case
      IF lv_falar = '1' AND
         lv_mode <> zcl_ordset_constants=>co_docord_mode_pmdrec AND          "CH17.01+
         lv_bewty = zcl_zorderset_entry_dpc_ext=>gc_opd_visit AND
         lv_purpose <> zcl_zorderset_entry_dpc_ext=>gc_constants-purpose_ipd.

        CALL METHOD cl_stdord_api->set_stat_to_mo
          CHANGING
            ct_mo = lt_mo_data_ret.

      ENDIF.
*EOC CH02+

* BOI CH17.03+
      ls_drug_info-drug_inactive_ind = zcl_medph_orderset_util=>is_inactive_drug(
                                            EXPORTING
                                              iv_drugid   = CONV #( lv_drugid )
                                              iv_purpose  = lv_purpose
                                            ).
* EOI CH17.03+

      MOVE-CORRESPONDING ls_drug_info  TO ls_drug_entity-druginfo.

*     BOI CH035.01+
*      IF ls_drug_info-ivtype IS INITIAL.
*        ls_formulary1-drugid = CONV #( lv_drugid ).
*        IF zcl_medph_orderset_util=>is_infusion( EXPORTING is_formulary = ls_formulary1 ) = abap_true.
*          MOVE: '1' TO ls_drug_entity-druginfo-ivtype.    " IV -> Default IV Type = 1.
*        ENDIF.
*      ELSE.
*        ls_drug_entity-druginfo-ivtype = ls_drug_info-ivtype.
*      ENDIF.
*     EOI CH035.01+

** Begin of ins CH03+
*          READ TABLE lt_mo_data_ret INTO DATA(ls_mo_data_ret)
*            INDEX 1.
*          IF sy-subrc EQ 0.
*            ls_drug_entity-druginfo-drugname  = ls_mo_data_ret-drugname.
*            ls_drug_entity-druginfo-price     = ls_mo_data_ret-price.
*            ls_drug_entity-druginfo-currency  = ls_mo_data_ret-currency.
*          ENDIF.
** End of ins CH03+

      IF lt_mo_inf_ret IS NOT INITIAL.
        DATA(lw_mo_inf_return) = VALUE #( lt_mo_inf_ret[ drugtyp = '' ] OPTIONAL ).
        IF lw_mo_inf_return IS NOT INITIAL.
          ls_drug_entity-druginfo-final_dose = lw_mo_inf_return-final_dose.
          ls_drug_entity-druginfo-final_doseu = lw_mo_inf_return-final_doseu.
        ENDIF.
      ENDIF.

*BOC CH02+
      IF lt_mo_data_ret IS NOT INITIAL.
        ls_drug_entity-stdordmoset = CORRESPONDING #( lt_mo_data_ret ).
      ENDIF.
*EOC CH02+

      MOVE-CORRESPONDING lt_inf_dose_unit TO lt_druginfo_infusiondoseunit.

      LOOP AT lt_druginfo_infusiondoseunit ASSIGNING FIELD-SYMBOL(<fs_infunit>).
        <fs_infunit>-drugid = lv_drugid.
      ENDLOOP.

      IF lv_meordid IS NOT INITIAL AND lv_infusionflag IS NOT INITIAL.

        SELECT drugid
          FROM n1odrug
          INTO TABLE @DATA(lt_n1odrug)
          WHERE meordid = @lv_meordid AND
                drugtyp NE ''.

        IF lt_n1odrug IS NOT INITIAL.
          SELECT *
            INTO TABLE @DATA(lt_formulary2)
            FROM n1formulary
            FOR ALL ENTRIES IN @lt_n1odrug
            WHERE drugid = @lt_n1odrug-drugid.

          SELECT drugid, descrlt
            INTO TABLE @DATA(lt_formularyt2)
            FROM n1formularyt
            FOR ALL ENTRIES IN @lt_n1odrug
            WHERE drugid = @lt_n1odrug-drugid
            AND   spras  = @sy-langu.
        ENDIF.

        LOOP AT lt_n1odrug
          INTO DATA(lw_n1odrug).

          "Get formulary
          READ TABLE lt_formulary2
            INTO DATA(ls_formulary2)
            WITH KEY drugid = lw_n1odrug-drugid.

          CHECK sy-subrc = 0.

          READ TABLE lt_formularyt2
            INTO DATA(ls_formularyt2)
            WITH KEY drugid = lw_n1odrug-drugid.

          CHECK sy-subrc = 0.

          zcl_medph_orderset_util=>get_inf_recipe_unit(
                EXPORTING
                  is_formulary = ls_formulary2
                IMPORTING
                  et_tn1meunit = DATA(lt_inf_unit2)
              ).

          LOOP AT lt_inf_unit2 INTO DATA(ls_dosage_unit2).
* BOI CH17.02+
            READ TABLE lt_druginfo_infusiondoseunit
              TRANSPORTING NO FIELDS
              WITH KEY drugid = lw_n1odrug-drugid
                       unit   = ls_dosage_unit2-unit.
            IF sy-subrc NE 0.
* EOI CH17.02+
              CLEAR lw_druginfo_infusiondoseunit.
              lw_druginfo_infusiondoseunit-drugid = lw_n1odrug-drugid.
              lw_druginfo_infusiondoseunit-unit   = ls_dosage_unit2-unit.
              APPEND lw_druginfo_infusiondoseunit TO lt_druginfo_infusiondoseunit.
            ENDIF.    "CH17.02+
          ENDLOOP.

          CLEAR: lt_inf_unit2,
                 ls_formulary2,
                 ls_formularyt2.

        ENDLOOP.

      ENDIF.

      MOVE-CORRESPONDING lt_dosage_unit        TO ls_drug_entity-dosageunitset.
      MOVE-CORRESPONDING lt_druginfo_infusiondoseunit      TO ls_drug_entity-infusiondoseunitset.
      MOVE-CORRESPONDING lt_inf_frate_dur_unit TO ls_drug_entity-infusionfratedurunitset.
      INSERT INITIAL LINE INTO ls_drug_entity-infusionfratedurunitset INDEX 1.
      MOVE-CORRESPONDING lt_inf_adrate_unit TO ls_drug_entity-infusionfrateadrateset.
      INSERT INITIAL LINE INTO ls_drug_entity-infusionfrateadrateset INDEX 1.

* Begin of ins CH02+
    ELSE.

      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
        EXPORTING
          input  = lv_patnr
        IMPORTING
          output = lv_patnr.

      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_INPUT'
        EXPORTING
          input  = lv_phy_id
        IMPORTING
          output = lv_phy_id.

      zcl_stdord_api=>get_template_mo_info(
        EXPORTING
*            iv_einri  = 'SIPH'
          iv_patnr  = lv_patnr
          iv_tpgid  = lv_tpgid
          iv_tpid   = lv_tpid
          iv_drugid = CONV #( lv_drugid )
        IMPORTING
          es_drug_info = DATA(ls_drug_admin)
          et_mo        = DATA(lt_mo)
          et_mo_inf    = DATA(lt_mo_inf)
*          et_mo_sldose = DATA(lt_mo_sldose) "CH032.02+
             ).

      READ TABLE lt_mo_inf
        INTO DATA(ls_inf)
*        WITH KEY drugtyp = '2'.    "CH032.01-
        WITH KEY drugtyp = ''.      "CH032.01+
      IF sy-subrc EQ 0.
        CLEAR: lt_dosage_unit,
               lt_inf_frate_dur_unit,
               lt_inf_adrate_unit.

        zcl_medph_orderset_util=>get_drug_info(
          EXPORTING
            iv_drugid      =  CONV #( ls_inf-drugid ) ##OPERATOR[N1ME_DRUGID]
          IMPORTING
            es_drug_info      =  ls_drug_info
            et_dosage_unit    =  lt_dosage_unit
*                et_inf_dose_unit  =  lt_inf_dose_unit
            et_frate_dur_unit =  lt_inf_frate_dur_unit
            et_adrate_unit    =  lt_inf_adrate_unit
        ).

        ls_drug_info-descrlt = ls_drug_admin-descrlt.

        DELETE lt_mo_inf WHERE drugtyp = ''.
      ENDIF.

* BOI CH32.01+
      READ TABLE lt_mo_inf
        INTO DATA(ls_inf_act)
        WITH KEY drugtyp = '2'.
      IF sy-subrc EQ 0.

        zcl_medph_orderset_util=>get_drug_info(
          EXPORTING
            iv_drugid      =  CONV #( ls_inf_act-drugid ) ##OPERATOR[N1ME_DRUGID]
          IMPORTING
            es_drug_info      =  DATA(ls_drug_info_act)
        ).

        ls_drug_info-cpoe_type = ls_drug_info_act-cpoe_type.

        CLEAR ls_drug_info_act.
      ENDIF.
* EOI CH32.01+

      IF lt_mo_inf IS NOT INITIAL.
        SELECT *
          INTO TABLE @DATA(lt_formulary)
          FROM n1formulary
          FOR ALL ENTRIES IN @lt_mo_inf
          WHERE drugid = @lt_mo_inf-drugid.

        SELECT drugid, descrlt, drugname
          INTO TABLE @DATA(lt_formularyt)
          FROM n1formularyt
          FOR ALL ENTRIES IN @lt_mo_inf
          WHERE drugid = @lt_mo_inf-drugid
          AND   spras  = @sy-langu.
      ENDIF.

      LOOP AT lt_mo_inf
        INTO DATA(ls_mo_inf).

        "Get formulary
        READ TABLE lt_formulary
          INTO DATA(ls_formulary)
          WITH KEY drugid = ls_mo_inf-drugid.

        CHECK sy-subrc = 0.

        READ TABLE lt_formularyt
          INTO DATA(ls_formularyt)
          WITH KEY drugid = ls_mo_inf-drugid.

        CHECK sy-subrc = 0.

        zcl_medph_orderset_util=>get_inf_recipe_unit(
              EXPORTING
                is_formulary = ls_formulary         " Medication: Drug Formulary
              IMPORTING
                et_tn1meunit = DATA(lt_inf_unit)     " IS-H*MED: Medication - Units for Orders - Table Type
            ).

        LOOP AT lt_inf_unit INTO DATA(ls_dosage_unit).
          APPEND INITIAL LINE TO lt_infusiondoseunit ASSIGNING FIELD-SYMBOL(<ls_inf_dose_unit>).

          <ls_inf_dose_unit>-drugid = ls_mo_inf-drugid.
          <ls_inf_dose_unit>-unit   = ls_dosage_unit-unit.
        ENDLOOP.

* BOI CH17.03+
        IF zcl_medph_orderset_util=>is_inactive_drug(
                                            EXPORTING
                                              iv_drugid   = ls_mo_inf-drugid
                                              iv_purpose  = lv_purpose
                                            ).
          ls_drug_info-drug_inactive_ind = abap_true.
        ENDIF.
* EOI CH17.03+

        APPEND INITIAL LINE TO lt_infusionitem ASSIGNING FIELD-SYMBOL(<ls_infusionitem>).
        MOVE-CORRESPONDING ls_mo_inf TO <ls_infusionitem>.

        <ls_infusionitem>-motx      = ls_formularyt-descrlt.
*            <ls_infusionitem>-motx      = ls_formularyt-drugname.
        <ls_infusionitem>-drugname  = ls_formularyt-drugname.

        CLEAR: lt_inf_unit,
               ls_formulary,
               ls_formularyt.

      ENDLOOP.

      SORT lt_infusiondoseunit BY drugid unit.
      DELETE ADJACENT DUPLICATES FROM lt_infusiondoseunit COMPARING drugid unit.

      IF lv_mode = zcl_ordset_constants=>co_docord_mode_pmdrec.               "CH17.01+
        ls_drug_info-motype = zcl_medph_constants=>co_order_type_reconciled.  "CH17.01+
      ELSEIF ls_drug_admin-motype = '00'.
*            IF lv_bewty = zcl_zorderset_entry_dpc_ext=>gc_opd_visit.       "CH03-
        IF lv_purpose = zcl_medph_constants=>co_order_purpose_disp.     "CH03+
          ls_drug_info-motype = zcl_ordset_constants=>co_opd_default_ordertype.
        ELSE.
          ls_drug_info-motype = zcl_ordset_constants=>co_ipd_default_ordertype.
        ENDIF.
      ELSE.
        ls_drug_info-motype = ls_drug_admin-motype.
      ENDIF.

*BOC CH02+
      "Set STAT for OPD case
      IF lv_falar = '1' AND
         lv_bewty = zcl_zorderset_entry_dpc_ext=>gc_opd_visit AND
         lv_purpose <> zcl_zorderset_entry_dpc_ext=>gc_constants-purpose_ipd.

        CALL METHOD cl_stdord_api->set_stat_to_mo
          CHANGING
            ct_mo = lt_mo.

      ENDIF.
*EOC CH02+

      IF lt_mo IS NOT INITIAL.
        ls_drug_entity-druginfo                 = CORRESPONDING #( ls_drug_info ).
        ls_drug_entity-stdordmoset              = CORRESPONDING #( lt_mo ).
        ls_drug_entity-dosageunitset            = CORRESPONDING #( lt_dosage_unit ).
        ls_drug_entity-infusionitemset          = CORRESPONDING #( lt_infusionitem ).
        ls_drug_entity-infusiondoseunitset      = CORRESPONDING #( lt_infusiondoseunit ).
        ls_drug_entity-infusionfratedurunitset  = CORRESPONDING #( lt_inf_frate_dur_unit ).
        ls_drug_entity-infusionfrateadrateset   = CORRESPONDING #( lt_inf_adrate_unit ).
*        ls_drug_entity-doctorordmosldoseset     = CORRESPONDING #( lt_mo_sldose ).         "CH032.02+

* Begin of ins CH03+
        READ TABLE lt_mo INTO DATA(ls_mo)
          INDEX 1.
        IF sy-subrc EQ 0.
          ls_drug_entity-druginfo-price     = ls_mo-price.
          ls_drug_entity-druginfo-currency  = ls_mo-currency.
          ls_drug_entity-druginfo-drugname  = ls_mo-drugname.
        ENDIF.
* End of ins CH03+

        INSERT INITIAL LINE INTO ls_drug_entity-infusionfratedurunitset INDEX 1.
        INSERT INITIAL LINE INTO ls_drug_entity-infusionfrateadrateset INDEX 1.
      ENDIF.

    ENDIF.

* BOI CH24.05+
    IF lv_chk_restrict IS NOT INITIAL.
      zcl_medph_utilities_drugs=>check_drug_group( EXPORTING i_drugid   = CONV #( lv_drugid )
                                                             i_einri    = lv_einri
                                                             i_vma      = lv_phy_id
                                                     IMPORTING e_in_group = lv_is_in_group  ).

      IF lv_is_in_group IS INITIAL.
        ls_drug_entity-restrict_drug = 'X'.

        IF 1 = 2.
          MESSAGE e219(zmed_ph) WITH ls_drug_entity-drugname.
        ENDIF.

        CALL METHOD cl_ish_utl_base=>collect_messages
          EXPORTING
            i_typ           = 'E'
            i_kla           = 'ZMED_PH'
            i_num           = '219'
            i_mv1           = ls_drug_entity-drugname
          CHANGING
            cr_errorhandler = lr_errorhandler.
      ENDIF.
    ENDIF.
* EOI CH24.05+

    copy_data_to_ref(
   EXPORTING
     is_data = ls_drug_entity
   CHANGING
     cr_data = er_entity ).

    APPEND 'DOSAGEUNITSET'            TO et_expanded_tech_clauses.
    APPEND 'INFUSIONDOSEUNITSET'      TO et_expanded_tech_clauses.
    APPEND 'INFUSIONFRATEDURUNITSET'  TO et_expanded_tech_clauses.
    APPEND 'INFUSIONFRATEADRATESET'   TO et_expanded_tech_clauses.
    APPEND 'INFUSIONITEMSET'          TO et_expanded_tech_clauses.
    APPEND 'STDORDMOSET'              TO et_expanded_tech_clauses. "C
*    APPEND 'DOCTORORDMOSLDOSESET'     TO et_expanded_tech_clauses. "CH032.02+

* BOI CH24.05+
    IF lr_errorhandler IS BOUND.
      CALL METHOD lr_errorhandler->get_messages
        IMPORTING
          t_messages = lt_msg.

      CALL METHOD lr_errorhandler->get_max_errortype
        IMPORTING
*         e_max_errortype =     " Text (15 characters)
          e_maxty = DATA(lv_max_error).

      IF lv_max_error EQ 'E'.
        mo_context->get_message_container( )->add_messages_from_bapi( it_bapi_messages         = lt_msg
                                                                      iv_determine_leading_msg = /iwbep/if_message_container=>gcs_leading_msg_search_option-first
                                                                    ).

        RAISE EXCEPTION TYPE /iwbep/cx_mgw_busi_exception
          EXPORTING
            textid            = /iwbep/cx_mgw_busi_exception=>business_error
            message_container = mo_context->get_message_container( ).

      ENDIF.
    ENDIF.
* EOI CH24.05+

  ENDMETHOD.

