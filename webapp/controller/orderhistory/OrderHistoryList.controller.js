sap.ui.define([
	"com/siph/orderset/entry/controller/BaseController",
	"sap/m/Button",
	"sap/m/Dialog",
	"sap/m/Text",
	"sap/ui/core/Fragment"
], function(BaseController, Button, MessagePopover, MessageItem, Fragment) {
	"use strict";

	return BaseController.extend("com.siph.orderset.entry.controller.orderhistory.OrderHistoryList", {

		onInit: function() {
			this.getView().byId("listPeriod").setSelectedKey('90'); //set default 3 month
			this.getRouter().getRoute("orderHistoryTab").attachPatternMatched(this._onObjectMatched, this);
			document.title = "Order History";
		},

		_onObjectMatched: function() {
			// add function off before unload cause don't ask user when action refresh or close tab
			$(window).off('beforeunload');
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
				patientDetail.BEWTY = jQuery.sap.getUriParameters().get("BEWTY");
				jsonmodel.setProperty("/patientDetail", patientDetail);
			}

			var patientObj = jsonmodel.getProperty("/patientDetail");

			//Get Patient Info
			var patientKeyObject = {
				Einri: patientObj.EINRI,
				Patnr: patientObj.PATNR,
				Falnr: patientObj.FALNR,
				Lfdbew: patientObj.MOVEMENT
			};

			this.callODataGetPatientInfo(patientKeyObject);
			this.callODataGetOrderList();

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
				},
				error: function(oError) {

				}
			});

		},

		callODataGetPatientInfo: function(patientKeyObject) {
			var that = this;
			var jsonmodel = this.getModel("jsonmodel");
			var patientDetail = jsonmodel.getProperty("/patientDetail");
			var patientInfo = "";
			var oDataModel = this.getModel();
			var patientInfoKeyPath = "/PatientInfoSet(Einri='" + patientKeyObject.Einri +
				"',Patnr='" + patientKeyObject.Patnr +
				"',Falnr='" + patientKeyObject.Falnr +
				"',Lfdbew='" + patientKeyObject.Lfdbew + "')";

			oDataModel.read(patientInfoKeyPath, {
				success: function(oData, response) {
					oData.confirmAllergy = false;
					//For Prototype
					patientInfo = oData;
					var department = "";
					var caseType = "";
					if (oData.OuType === "1") {
						department = oData.Zimmr;
						caseType = "Inpatient";
					}

					var dateFormat = sap.ui.core.format.DateFormat.getDateInstance({
						pattern: "dd MMM yyyy",
						calendarType: "Buddhist"
					}, new sap.ui.core.Locale("th-TH"));

					var dateFormatted = dateFormat.format(oData.Bwidt);

					patientInfo.CaseDate = dateFormatted; //"dd.MM.yyyy";

					patientInfo.Department = department + " | Case " + oData.Falnr + " | " + caseType + " | Admission Date:" + dateFormatted;
					patientInfo.CaseType = caseType;

					//Allergy
					patientInfo.AllergyMore = "";
					patientInfo.AllergyMoreVisible = false;
					patientInfo.AllergieText = " Allergy(0) ";
					if (patientInfo.Allergie.length > 0) {
						var aAllergie = patientInfo.Allergie.split(",");
						patientInfo.AllergyText = " Allergy(" + aAllergie.length.toString() + ") ";
						patientInfo.AllergyMore = patientInfo.Allergie;
						patientInfo.AllergyMoreVisible = true;
						if (patientInfo.Allergie === "No Known Allergies") {
							patientInfo.AllergyText = " Allergy : ";
							patientInfo.AllergyMore = "";
							patientInfo.AllergyMoreVisible = false;
						}
					}
					if (patientInfo.Allergie.length > 50) {
						patientInfo.Allergie = patientInfo.Allergie.substr(0, 50);
						patientInfo.Allergie = patientInfo.Allergie + "...";
					}

					//Risk Factor
					patientInfo.RiskFactorMore = "";
					patientInfo.RiskFactorMoreVisible = false;
					patientInfo.RiskFactorText = " Risk Factor(0) ";
					if (patientInfo.RiskFactor.length > 0) {
						var aRiskFactor = patientInfo.RiskFactor.split(",");
						patientInfo.RiskFactorText = " Risk Factor(" + aRiskFactor.length.toString() + ") ";
						patientInfo.RiskFactorMore = patientInfo.RiskFactor;
						patientInfo.RiskFactorMoreVisible = true;
					}
					if (patientInfo.RiskFactor.length > 20) {
						patientInfo.RiskFactor = patientInfo.RiskFactor.substr(0, 20);
						patientInfo.RiskFactor = patientInfo.RiskFactor + "...";
					}

					//Precuation
					patientInfo.PrecautionMore = "";
					patientInfo.PrecautionMoreVisible = false;
					patientInfo.PrecautionText = " Precaution(0) ";
					if (patientInfo.Precaution.length > 0) {
						var aPrecaution = patientInfo.Precaution.split(",");
						patientInfo.PrecautionText = " Precaution(" + aPrecaution.length.toString() + ") ";
						patientInfo.PrecautionMore = patientInfo.Precaution;
						patientInfo.PrecautionMoreVisible = true;
					}
					if (patientInfo.Precaution.length > 20) {
						patientInfo.Precaution = patientInfo.Precaution.substr(0, 20);
						patientInfo.Precaution = patientInfo.Precaution + "...";
					}

					//Anaphylactic
					patientInfo.AnaphylacticMore = "";
					patientInfo.AnaphylacticMoreVisible = false;
					patientInfo.AnaphylacticText = "";
					if (patientInfo.Anaphylactic.length > 0) {
						var aAnaphylactic = patientInfo.Anaphylactic.split(",");
						patientInfo.AnaphylacticText = " Anaphylactic(" + aAnaphylactic.length.toString() + ") ";
						patientInfo.AnaphylacticMore = patientInfo.Anaphylactic;
						patientInfo.AnaphylacticMoreVisible = true;
					}

					patientInfo.Notification = that.formatter.convertABAPFlagToBoolean(patientInfo.Notification);
					patientInfo.DthInd = that.formatter.convertABAPFlagToBoolean(patientInfo.DthInd);

					jsonmodel.setProperty("/patientInfo", patientInfo);

					if (patientInfo.GuestAllow !== "") {
						that.byId("patientInfoFullname").removeStyleClass("bigFontForHeader");
						that.byId("patientInfoFullname").addStyleClass("bigFontForHeaderBG");
					} else {
						that.byId("patientInfoFullname").removeStyleClass("bigFontForHeaderBG");
						that.byId("patientInfoFullname").addStyleClass("bigFontForHeader");
					}

					patientDetail.MOVEMENT = oData.Lfdbew;
					patientDetail.BEWTY = oData.Bewty;
					patientDetail.TREAOU = oData.Orgpf;
					patientDetail.DEPTOU = oData.Orgfa;
					patientDetail.OUTYPE = oData.OuType;
					patientDetail.FALAR = oData.Falar;
					jsonmodel.setProperty("/patientDetail", patientDetail);

				},
				error: function(oError) {
					that.setAppNotBusy();
				}
			});
		},

		callODataGetOrderList: function() {

			var jsonmodel = this.getModel("jsonmodel");
			var patientObj = jsonmodel.getProperty("/patientDetail");

			// Get Order List
			var filterPatient = patientObj.PATNR;
			var filterPeriod = this.getView().byId("listPeriod").getSelectedKey();

			var oList = this.getView().byId("OrdListTab");
			var oBinding = oList.getBinding("rows");

			oBinding.attachDataReceived(this.onDataReceived, this);

			oBinding.filter([
				new sap.ui.model.Filter("Patnr", sap.ui.model.FilterOperator.Contains, filterPatient),
				new sap.ui.model.Filter("Period", sap.ui.model.FilterOperator.Contains, filterPeriod)
			]);

		},

		callODataToDeleteOrdSet: function(selectedRow) {

			var oDataModel = this.getModel();
			var orderSetODataKey = "/" + oDataModel.createKey("OrderListSet", selectedRow);
			var that = this;

			oDataModel.remove(orderSetODataKey, {
				success: function(oData, response) {
					that.showMessage("Order has been deleted successfully");
					that.onFilterPeriodChange();
				},

				error: function(oError) {}
			});
		},

		onDataReceived: function() {
			this.setAppNotBusy();
		},

		onFilterPeriodChange: function() {
			this._onObjectMatched();
		},

		onOrdBtnPressPrint: function(oEvent) {

			var that = this;
			var oContext = oEvent.getSource().getBindingContext();
			var sId = oContext.getObject().OrderId;
			var sDocTyp = oContext.getObject().OrderType;
			var sUri = "/sap/opu/odata/SAP/ZORDERSET_ENTRY_SRV/OrderPDFSet(OrderId='" + sId + "',OrderFormTyp='" + sDocTyp + "')/$value";
			sap.m.URLHelper.redirect(sUri, true);
			setTimeout(function() {
				that.byId("OrdListTab").getModel().refresh(true);
			}, 2000);

		},

		onOrdBtnPressDelete: function(oControlEvent) {

			//Read selected line
			var oContext = oControlEvent.getSource().getBindingContext();
			var sCase = oContext.getObject().Falnr;
			var sDocTy = oContext.getObject().OrderTypeDesc;
			var sDate = this.formatter.formatShortDateLocal(oContext.getObject().CreateDate);

			//Get Selected Row
			var selectedRow = oControlEvent.getSource().getBindingContext().getObject();

			var that = this;

			//Popup to confirm
			var dialog = new sap.m.Dialog({
				title: 'Delete Order',
				type: 'Message',
				content: new sap.m.Text({
					text: 'Are you sure you want to delete the Order for:' +
						"\n" +
						"\n Case no.: " + sCase +
						"\n Document Type: " + sDocTy +
						"\n Ordered Date: " + sDate +
						" ?"
				}),
				beginButton: new sap.m.Button({
					text: 'Confirm',
					press: function() {
						that.callODataToDeleteOrdSet(selectedRow);
						dialog.close();
					}
				}),
				endButton: new sap.m.Button({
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

		onOpenPatientInfoPopover: function(oEvent) {
			var oButton = oEvent.getSource();

			// create popover
			if (!this._oPopover) {
				Fragment.load({
					name: "com.siph.orderset.entry.view.orderreview.PatientInfoPopover",
					controller: this
				}).then(function(pPopover) {
					this._oPopover = pPopover;
					this.getView().addDependent(this._oPopover);
					this.onSetPatientInfoPopoverData(oButton);
					this._oPopover.openBy(oButton);
				}.bind(this));
			} else {
				this.onSetPatientInfoPopoverData(oButton);
				this._oPopover.openBy(oButton);
			}
		},

		onSetPatientInfoPopoverData: function(oButton) {
			var buttonID = oButton.sId;
			var jsonmodel = this.getModel("jsonmodel");
			var patientInfo = jsonmodel.getProperty("/patientInfo");

			sap.ui.getCore().byId("PatientInfoPopoverVBoxBMI").setVisible(false);
			sap.ui.getCore().byId("PatientInfoPopoverVBox").setVisible(true);

			if (buttonID.indexOf("Allergy") > -1) {
				this._oPopover.setTitle("Allergy");
				sap.ui.getCore().byId("PatientInfoPopoverText").setText(patientInfo.AllergyMore);
				sap.ui.getCore().byId("PatientInfoPopoverText").addStyleClass("redFont");
			} else if (buttonID.indexOf("RiskFactor") > -1) {
				this._oPopover.setTitle("RiskFactor");
				sap.ui.getCore().byId("PatientInfoPopoverText").setText(patientInfo.RiskFactorMore);
				sap.ui.getCore().byId("PatientInfoPopoverText").removeStyleClass("redFont");
			} else if (buttonID.indexOf("Precaution") > -1) {
				this._oPopover.setTitle("Precaution");
				sap.ui.getCore().byId("PatientInfoPopoverText").setText(patientInfo.PrecautionMore);
				sap.ui.getCore().byId("PatientInfoPopoverText").removeStyleClass("redFont");
			} else if (buttonID.indexOf("Anaphylactic") > -1) {
				this._oPopover.setTitle("Anaphylactic");
				sap.ui.getCore().byId("PatientInfoPopoverText").setText(patientInfo.AnaphylacticMore);
				sap.ui.getCore().byId("PatientInfoPopoverText").addStyleClass("redFont");
			} else if (buttonID.indexOf("BMI") > -1) {
				this._oPopover.setTitle("BMI");
				sap.ui.getCore().byId("PatientInfoPopoverVBoxBMI").setVisible(true);
				sap.ui.getCore().byId("PatientInfoPopoverVBox").setVisible(false);
			}

		},

		hideAllSection: function() {
			this.byId("leftMenu").setVisible(false);
			var fixFlexArray = this.byId("fixFlexLayout").getContent();
			for (var i = 0; i < fixFlexArray.length; i++) {
				fixFlexArray[i].setVisible(false);
			}
		}

	});
});