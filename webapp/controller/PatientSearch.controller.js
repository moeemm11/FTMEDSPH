sap.ui.define([
	"com/siph/orderset/entry/controller/BaseController"
], function(BaseController) {
	"use strict";

	return BaseController.extend("com.siph.orderset.entry.controller.PatientSearch", {

		/**
		 * Called when a controller is instantiated and its View controls (if available) are already created.
		 * Can be used to modify the View before it is displayed, to bind event handlers and do other one-time initialization.
		 * @memberOf com.siph.orderset.entry.ZORDER_SET_ENTRY..view.Order
		 */
		onInit: function() {

			this.getRouter().getRoute("main").attachPatternMatched(this._onInitSearch, this);
		},

		_onInitSearch: function() {
			// add function before unload cause ask user when action refresh or close tab
			$(window).on('beforeunload', function() {
				return "";
			});
			var jsonmodel = this.getModel("jsonmodel");
			if(jsonmodel.oData.loggedPhysicianInfo && jsonmodel.oData.originalLoggedPhysicianInfo)
			{
				if(jsonmodel.oData.loggedPhysicianInfo.VMA !== jsonmodel.oData.originalLoggedPhysicianInfo.VMA)
				{
					jsonmodel.setProperty("/loggedPhysicianInfo", jsonmodel.oData.originalLoggedPhysicianInfo);
				}
			}
		},

		/**
		 * Similar to onAfterRendering, but this hook is invoked before the controller's View is re-rendered
		 * (NOT before the first rendering! onInit() is used for that one!).
		 * @memberOf com.siph.orderset.entry.ZORDER_SET_ENTRY..view.Order
		 */
		//	onBeforeRendering: function() {
		//
		//	},

		/**
		 * Called when the View has been rendered (so its HTML is part of the document). Post-rendering manipulations of the HTML could be done here.
		 * This hook is the same one that SAPUI5 controls get after being rendered.
		 * @memberOf com.siph.orderset.entry.ZORDER_SET_ENTRY..view.Order
		 */
		//	onAfterRendering: function() {
		//
		//	},

		/**
		 * Called when the Controller is destroyed. Use this one to free resources and finalize activities.
		 * @memberOf com.siph.orderset.entry.ZORDER_SET_ENTRY..view.Order
		 */
		//onExit: function() {
		//
		//},

		onAddBtnPress: function(oControlEvent) {

			var patientDetail = {};
			var jsonmodel = this.getModel("jsonmodel");
			var selectedObject = oControlEvent.getSource().getBindingContext().getObject();

			patientDetail.PATNR = selectedObject.Patnr;
			patientDetail.DEPTOU = selectedObject.Orgfa;
			patientDetail.EINRI = selectedObject.Einri;
			patientDetail.EMPLO = selectedObject.BehArzt;
			patientDetail.FALNR = selectedObject.Falnr;
			patientDetail.MOVEMENT = selectedObject.Lfdnr;
			patientDetail.TREAOU = selectedObject.Orgpf;
			patientDetail.BEWTY = selectedObject.Bewty;
			patientDetail.FALAR = selectedObject.Falar;
			jsonmodel.setProperty("/patientDetail", patientDetail);
			jsonmodel.setProperty("/createModel", null);
			jsonmodel.setProperty("/messageList", []);

			this.getRouter().navTo("orderStart");
		},

		onReviewBtnPress: function(oControlEvent) {

			var patientDetail = {};
			var jsonmodel = this.getModel("jsonmodel");
			var selectedObject = oControlEvent.getSource().getBindingContext().getObject();
			var mode = {
				POMode: "",
				MOMode: "",
				COMode: ""
			};

			patientDetail.PATNR = selectedObject.Patnr;
			patientDetail.DEPTOU = selectedObject.Orgfa;
			patientDetail.EINRI = selectedObject.Einri;
			patientDetail.EMPLO = selectedObject.BehArzt;
			patientDetail.FALNR = selectedObject.Falnr;
			patientDetail.MOVEMENT = selectedObject.Lfdnr;
			patientDetail.TREAOU = selectedObject.Orgpf;
			patientDetail.BEWTY = selectedObject.Bewty;
			patientDetail.FALAR = selectedObject.Falar;
			patientDetail.MODE = ""; // Doctor Order Mode
			patientDetail.FUNC = ""; // Function Name
			jsonmodel.setProperty("/patientDetail", patientDetail);
			jsonmodel.setProperty("/createModel", null);
			jsonmodel.setProperty("/reviewModel", null);
			jsonmodel.setProperty("/statusModel", mode);
			jsonmodel.setProperty("/messageList", []);

			this.getRouter().navTo("orderReviewStart");
		},

		onMedRecBtnPress: function(oControlEvent) {

			var patientDetail = {};
			var jsonmodel = this.getModel("jsonmodel");
			var selectedObject = oControlEvent.getSource().getBindingContext().getObject();
			var mode = {
				POMode: "",
				MOMode: "",
				COMode: ""
			};

			patientDetail.PATNR = selectedObject.Patnr;
			patientDetail.DEPTOU = selectedObject.Orgfa;
			patientDetail.EINRI = selectedObject.Einri;
			if (this.formatter.isDevelopment(jsonmodel.getProperty("/hostname"))) {
				patientDetail.EMPLO = "70000003";
			} else {
				patientDetail.EMPLO = selectedObject.BehArzt;
			}
			patientDetail.FALNR = selectedObject.Falnr;
			patientDetail.MOVEMENT = selectedObject.Lfdnr;
			patientDetail.TREAOU = selectedObject.Orgpf;
			patientDetail.BEWTY = selectedObject.Bewty;
			patientDetail.MODE = "MED_COMREC"; // Medication Reconciliation Mode
			patientDetail.FUNC = ""; // Function Name
			patientDetail.DOKAR = "MED";
			patientDetail.DOKNR = "0000000000000010000220456"; //Temp Data
			patientDetail.DOKVR = "00";
			patientDetail.DOKTL = "000";
			jsonmodel.setProperty("/patientDetail", patientDetail);
			jsonmodel.setProperty("/createModel", null);
			jsonmodel.setProperty("/reviewModel", null);
			jsonmodel.setProperty("/statusModel", mode);
			jsonmodel.setProperty("/messageList", []);

			this.getRouter().navTo("orderReviewStart");
		},

		onHistBtnPress: function(oControlEvent) {

			this.setAppBusy();

			var patientDetail = {};
			var jsonmodel = this.getModel("jsonmodel");
			var selectedObject = oControlEvent.getSource().getBindingContext().getObject();

			patientDetail.PATNR = selectedObject.Patnr;
			patientDetail.DEPTOU = selectedObject.Orgfa;
			patientDetail.EINRI = selectedObject.Einri;
			patientDetail.EMPLO = selectedObject.BehArzt;
			patientDetail.FALNR = selectedObject.Falnr;
			patientDetail.MOVEMENT = selectedObject.Lfdnr;
			patientDetail.TREAOU = selectedObject.Orgpf;
			patientDetail.BEWTY = selectedObject.Bewty;
			jsonmodel.setProperty("/patientDetail", patientDetail);

			//			this.getRouter().navTo("OrderHistory");
			this.getRouter().navTo("orderHistoryTab");
		},

		onHistTabBtnPress: function(oControlEvent) {

			this.setAppBusy();

			var patientDetail = {};
			var jsonmodel = this.getModel("jsonmodel");
			var selectedObject = oControlEvent.getSource().getBindingContext().getObject();

			patientDetail.PATNR = selectedObject.Patnr;
			patientDetail.DEPTOU = selectedObject.Orgfa;
			patientDetail.EINRI = selectedObject.Einri;
			patientDetail.EMPLO = selectedObject.BehArzt;
			patientDetail.FALNR = selectedObject.Falnr;
			patientDetail.MOVEMENT = selectedObject.Lfdnr;
			patientDetail.TREAOU = selectedObject.Orgpf;
			patientDetail.BEWTY = selectedObject.Bewty;
			jsonmodel.setProperty("/patientDetail", patientDetail);

			this.getRouter().navTo("orderHistoryTab");
		},

		searchVMA: function(vma) {
			var oDataModel = this.getModel();
			var path = "/PhysicianInfoSet('" + vma + "')";
			var oVMA = this.getView().byId("InputVMA");
			var oText = this.getView().byId("InputTextName");
			var sHN = this.getView().byId("InputHN").getValue();
			var that = this;

			this.setPatientBusy();

			oDataModel.read(path, {
				success: function(oData, response) {
					oData.VMA = oData.VMA.replace(/^0+/, '');
					if (vma !== "") {
						oVMA.setValue(oData.VMA);
						oText.setText(oData.Name);
					} else {
						oText.setText("");
					}

					var sCaseType;

					switch (that.getView().byId("rbCaseType").getSelectedIndex()) {
						case 0:
							sCaseType = "1";
							break;
						case 1:
							sCaseType = "2";
							break;
					}

					// filter binding
					var oList = that.getView().byId("table");
					var oBinding = oList.getBinding("rows");
					oBinding.attachDataReceived(that.onDataReceived, that);

					oBinding.filter([
						new sap.ui.model.Filter("BehArzt", sap.ui.model.FilterOperator.Contains, vma),
						new sap.ui.model.Filter("Patnr", sap.ui.model.FilterOperator.Contains, sHN),
						new sap.ui.model.Filter("Falar", sap.ui.model.FilterOperator.EQ, sCaseType)
					]);

				}
			});
		},

		onPressSearch: function() {
			var sVMA = this.getView().byId("InputVMA").getValue();

			this.searchVMA(sVMA);

		},

		onDataReceived: function() {
			this.setPatientNotBusy();
		},

		onPressClear: function() {
			this.getView().byId("InputVMA").setValue();
			this.getView().byId("InputHN").setValue();
		},

		setPatientBusy: function() {
			var oCalBusyDialog = "";
			if (sap.ui.getCore().byId("calBusy") === undefined) {
				oCalBusyDialog = new sap.m.BusyDialog("calBusy");
			} else {
				oCalBusyDialog = sap.ui.getCore().byId("calBusy");
			}

			oCalBusyDialog.open();
		},

		setPatientNotBusy: function() {
			sap.ui.getCore().byId("calBusy").close();
		},

		//FOR TEST MUST DELETE!!!!
		onTestPatientSelect: function() {
			var patientid = this.byId("listPatients").getSelectedKey();
			this.byId("InputHN").setValue(patientid);
		}

	});

});