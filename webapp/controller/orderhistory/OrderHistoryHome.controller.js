sap.ui.define([
	"com/siph/orderset/entry/controller/BaseController",
	"sap/m/Button",
	"sap/m/Dialog",
	"sap/m/Text",
	"sap/ui/core/Fragment"
], function(Controller, BaseController, Button, Dialog, Text, Fragment) {
	"use strict";

	return Controller.extend("com.siph.orderset.entry.controller.orderhistory.OrderHistoryHome", {

		onInit: function() {
			this.getView().byId("listPeriod").setSelectedKey('6'); //set default 3 month
			this.getRouter().getRoute("orderHistoryTab").attachPatternMatched(this._onObjectMatched, this);
		},

		setHistBusy: function() {
			var oCalBusyDialog = "";
			if (sap.ui.getCore().byId("calBusy") === undefined) {
				oCalBusyDialog = new sap.m.BusyDialog("calBusy");
			} else {
				oCalBusyDialog = sap.ui.getCore().byId("calBusy");
			}

			oCalBusyDialog.open();
		},

		setHistNotBusy: function() {
			sap.ui.getCore().byId("calBusy").close();
		},

		_onObjectMatched: function() {
			// add function off before unload cause don't ask user when action refresh or close tab
			$(window).off('beforeunload');
			this.setAppBusy();

			var patientDetail = {};
			var jsonmodel = this.getModel("jsonmodel");
			var oDataModel = this.getModel();

			if (jQuery.sap.getUriParameters().get("PATNR") !== null) {
				patientDetail.PATNR = jQuery.sap.getUriParameters().get("PATNR");
				patientDetail.DEPTOU = jQuery.sap.getUriParameters().get("DEPTOU");
				patientDetail.EINRI = jQuery.sap.getUriParameters().get("EINRI");
				patientDetail.EMPLO = jQuery.sap.getUriParameters().get("EMPLO");
				patientDetail.FALNR = jQuery.sap.getUriParameters().get("FALNR");
				patientDetail.MOVEMENT = jQuery.sap.getUriParameters().get("MOVEMENT");
				patientDetail.TREAOU = jQuery.sap.getUriParameters().get("TREAOU");
				jsonmodel.setProperty("/patientDetail", patientDetail);
				// this.debugJSONObject(patientDetail);
			}

			var patientObj = jsonmodel.getProperty("/patientDetail");

			//Get Patient Info
			var patientKeyObject = {
				Einri: patientObj.EINRI,
				Patnr: patientObj.PATNR,
				Falnr: patientObj.FALNR,
				Lfdbew: patientObj.MOVEMENT
			};

			var that = this;
			oDataModel.metadataLoaded().then(function() {
				var patientInfoKeyPath = "/" + oDataModel.createKey("PatientInfoSet", patientKeyObject);
				that.callODataGetPatientInfo(patientInfoKeyPath);
			});

			var path = "/UserRoleSet('')";

			oDataModel.read(path, {
				success: function(oData, response) {
					var deleteVisible = "";
					if (oData.OrdHistRole === "A") //Admin
					{
						deleteVisible = "X";
					}

					var userRole = {
						Mode: deleteVisible
					};

					jsonmodel.setProperty("/userRole", userRole);

					setTimeout(function() {
						that.setAppNotBusy();
					}, 800);
				},
				error: function(oError) {

				}
			});

			this.onIconTabBarSelect();

		},

		onIconTabBarSelect: function(oEvent) {

			var sKey = this.getView().byId("IconTabBar").getSelectedKey();

			switch (sKey) {
				case "OrdHist":
					this.callODataGetDoctorOrdList();
					break;
				case "StandingOrd":
					this.callODataGetStdOrdList();
					break;
				case "RevOrd":
					this.callODataGetRevOrdList();
					break;
			}
		},

		onDataReceived: function() {
		},

		onFilterPeriodChange: function() {
			this._onObjectMatched();
		},

		onStdOBtnPressActive: function(oEvent) {
			var that = this;
			var oContext = oEvent.getSource().getBindingContext();
			var sId = oContext.getObject().StdordId;
			var sUri = "/sap/opu/odata/SAP/ZORDERSET_ENTRY_SRV/OrdSetPDFSet(StdordId='" + sId + "',Active='X')/$value";
			sap.m.URLHelper.redirect(sUri, true);
			setTimeout(function() {
				that.byId("table").getModel().refresh(true);
			}, 2000);
		},

		onStdOBtnPressAll: function(oEvent) {
			var that = this;
			var oContext = oEvent.getSource().getBindingContext();
			var sId = oContext.getObject().StdordId;
			var sUri = "/sap/opu/odata/SAP/ZORDERSET_ENTRY_SRV/OrdSetPDFSet(StdordId='" + sId + "',Active='')/$value";
			sap.m.URLHelper.redirect(sUri, true);
			setTimeout(function() {
				that.byId("table").getModel().refresh(true);
			}, 2000);
		},

		onStdOBtnPressDelete: function(oControlEvent) {
			//Read selected line
			var oContext = oControlEvent.getSource().getBindingContext();
			var sCase = oContext.getObject().Falnr;
			var sDate = this.formatter.formatShortDateLocal(oContext.getObject().CreateDate);

			//Get Selected Row
			var selectedRow = oControlEvent.getSource().getBindingContext().getObject();

			var that = this;

			//Popup to confirm
			var dialog = new Dialog({
				title: 'Delete ordered Standing Order',
				type: 'Message',
				content: new Text({
					text: 'Are you sure you want to delete the Standing Order for:' +
						"\n Case no.:" + sCase + "\n Ordered Date:" + sDate
				}),
				beginButton: new Button({
					text: 'Confirm',
					press: function() {
						that.callODataToDeleteStdOrdSet(selectedRow);
						dialog.close();
					}
				}),
				endButton: new Button({
					text: 'Cancel',
					press: function() {
						dialog.close();
					}
				}),
				afterClose: function() {
					dialog.destroy();
				}
			});

			dialog.open();

		},

		onOrdhBtnPressDelete: function(oControlEvent) {

		},

		onOrdhBtnPressPrint: function(oControlEvent) {

		},

		callODataGetDoctorOrdList: function() {

			var jsonmodel = this.getModel("jsonmodel");
			var patientObj = jsonmodel.getProperty("/patientDetail");

			// Get Order List
			var filterPatient = patientObj.PATNR;
			var filterPeriod = this.getView().byId("listPeriod").getSelectedKey();

			var oList = this.getView().byId("OrdHistTab");
			var oBinding = oList.getBinding("rows");

			oBinding.attachDataReceived(this.onDataReceived, this);

			oBinding.filter([
				new sap.ui.model.Filter("Patnr", sap.ui.model.FilterOperator.Contains, filterPatient),
				new sap.ui.model.Filter("Period", sap.ui.model.FilterOperator.Contains, filterPeriod)
			]);
		},

		callODataGetStdOrdList: function() {

			var jsonmodel = this.getModel("jsonmodel");
			var patientObj = jsonmodel.getProperty("/patientDetail");

			// Get Order List
			var filterPatient = patientObj.PATNR;
			var filterPeriod = this.getView().byId("listPeriod").getSelectedKey();

			var oList = this.getView().byId("StdOrdTab");
			var oBinding = oList.getBinding("rows");

			oBinding.attachDataReceived(this.onDataReceived, this);

			oBinding.filter([
				new sap.ui.model.Filter("Patnr", sap.ui.model.FilterOperator.Contains, filterPatient),
				new sap.ui.model.Filter("Period", sap.ui.model.FilterOperator.Contains, filterPeriod)
			]);
		},

		callODataGetRevOrdList: function() {

			var jsonmodel = this.getModel("jsonmodel");
			var patientObj = jsonmodel.getProperty("/patientDetail");

			// Get Reviewed Order List
			var filterPatient = patientObj.PATNR;
			var filterPeriod = this.getView().byId("listPeriod").getSelectedKey();

			var oList = this.getView().byId("RevOrdTab");
			var oBinding = oList.getBinding("rows");

			oBinding.attachDataReceived(this.onDataReceived, this);

			oBinding.filter([
				new sap.ui.model.Filter("Patnr", sap.ui.model.FilterOperator.Contains, filterPatient),
				new sap.ui.model.Filter("Period", sap.ui.model.FilterOperator.Contains, filterPeriod)
			]);
		},

		callODataGetPatientInfo: function(readPath) {
			var jsonmodel = this.getModel("jsonmodel");
			var oDataModel = this.getModel();
			oDataModel.read(readPath, {
				success: function(oData, response) {
					jsonmodel.setProperty("/patientInfo", oData);
					var patientDetail = jsonmodel.getProperty("/patientDetail");
					patientDetail.MOVEMENT = oData.Lfdbew;
					patientDetail.BEWTY = oData.Bewty;
					patientDetail.TREAOU = oData.Orgpf;
					patientDetail.DEPTOU = oData.Orgfa;

					jsonmodel.setProperty("/patientDetail", patientDetail);
				},
				error: function(oError) {

				}
			});
		},

		callODataToDeleteStdOrdSet: function(selectedRow) {
			var oDataModel = this.getModel();
			var orderSetODataKey = "/" + oDataModel.createKey("StdOrdHeaderSet", selectedRow);

			var that = this;
			oDataModel.remove(orderSetODataKey, {
				success: function(oData, response) {
					that.showMessage("Standing Order has been deleted successfully");
					that.onFilterPeriodChange();
				},
				error: function(oError) {

				}
			});
		},

		gotoSearchPatient: function() {
			this.getRouter().navTo("main");
		}

	});

});