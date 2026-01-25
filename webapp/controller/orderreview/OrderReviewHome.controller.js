sap.ui.define([
	"com/siph/orderset/entry/controller/BaseController",
	"sap/m/MessagePopover",
	"sap/m/MessageItem",
	"sap/ui/core/Fragment",
	"sap/m/MessageBox",
	"sap/base/util/deepClone"
], function(BaseController, MessagePopover, MessageItem, Fragment, MessageBox, deepClone) {
	"use strict";

	return BaseController.extend("com.siph.orderset.entry.controller.orderreview.OrderReviewHome", {

		oSplitLayoutData99: new sap.ui.layout.SplitterLayoutData({
			size: "99%"
		}),
		oSplitLayoutData50: new sap.ui.layout.SplitterLayoutData({
			size: "50%"
		}),
		oSplitLayoutData0: new sap.ui.layout.SplitterLayoutData({
			size: "0%"
		}),

		_oType: {
			PO: "PorderId",
			CO: "Corderid",
			MO: "Meordid"
		},

		_sIVFluid: "IV FLUID",
		_sIVInfusion: "IV INFUSION",

		_oDiscardDialog: null,
		_oErorrDialog: null,
		_oConfirmDialog: null,

		_bFlagStatePatientInfo: false,
		_bFlagStateGetHistory: false,

		confirmAllergyMap: new Map(),

		/**
		 * Called when a controller is instantiated and its View controls (if available) are already created.
		 * Can be used to modify the View before it is displayed, to bind event handlers and do other one-time initialization.
		 * @memberOf com.hpc.pm.notification.create.ZHPC_PM_NOTI_CREATE..view.Master
		 */
		onInit: function() {

			this.getRouter().getRoute("orderReviewStart").attachPatternMatched(this._onObjectMatched, this);

		},

		_onObjectMatched: function() {
			// add function before unload cause ask user when action refresh or close tab
			$(window).on('beforeunload', function() {
				return "";
			});
			this.fnCheckDataBeforeInitial();
		},

		fnCheckDataBeforeInitial: function() {
			var that = this;
			var oJSONModel = this.getModel("jsonmodel");
			if (!oJSONModel.getProperty("/ScreenAttribute") || !oJSONModel.getProperty("/loggedPhysicianInfo")) {
				this.setAppBusy();
				setTimeout(function() {
					that.setAppNotBusy();
					that.fnCheckDataBeforeInitial();
				}, 100);
			} else {
				this.fnOnInitial();
			}
		},

		fnOnInitial: function() {
			var patientDetail = {};
			var jsonmodel = this.getModel("jsonmodel");
			var that = this;
			this._bFlagStatePatientInfo = false;
			this._bFlagStateGetHistory = false;

			// this.clearAllUIState();
			this.clearMsgPopoverData();
			//Default period to yesterday
			jsonmodel.setProperty("/1stLoadOrdDays", "1");

			if (jQuery.sap.getUriParameters().get("PATNR") !== null) {
				patientDetail.PATNR = jQuery.sap.getUriParameters().get("PATNR");
				patientDetail.DEPTOU = jQuery.sap.getUriParameters().get("DEPTOU");
				patientDetail.EINRI = jQuery.sap.getUriParameters().get("EINRI");
				if (!patientDetail.EINRI) {
					patientDetail.EINRI = "SIPH";
				}
				patientDetail.EMPLO = jQuery.sap.getUriParameters().get("EMPLO"); // VMA
				patientDetail.FALNR = jQuery.sap.getUriParameters().get("FALNR");
				patientDetail.MOVEMENT = jQuery.sap.getUriParameters().get("MOVEMENT");
				patientDetail.TREAOU = jQuery.sap.getUriParameters().get("TREAOU");
				patientDetail.BEWTY = jQuery.sap.getUriParameters().get("BEWTY");
				patientDetail.MODE = (jQuery.sap.getUriParameters().get("MODE")) ? jQuery.sap.getUriParameters().get("MODE") : ""; //1. Blank is Doctor Order Mode 2. MED_COMREC is Med Reconcile Mode
				patientDetail.DOKAR = jQuery.sap.getUriParameters().get("DOKAR");
				patientDetail.DOKNR = jQuery.sap.getUriParameters().get("DOKNR");
				patientDetail.DOKVR = jQuery.sap.getUriParameters().get("DOKVR");
				patientDetail.DOKTL = jQuery.sap.getUriParameters().get("DOKTL");
				patientDetail.FUNC = (jQuery.sap.getUriParameters().get("FUNC")) ? jQuery.sap.getUriParameters().get("FUNC") : "";
				patientDetail.FALAR = jQuery.sap.getUriParameters().get("FALAR");
				jsonmodel.setProperty("/patientDetail", patientDetail);
				// this.debugJSONObject(patientDetail);

				if (this.formatter.isModeMRPharmacist(patientDetail.MODE)) {
					setTimeout(function() {
						$(window).off('beforeunload');
					}, 1000);
				}

			}

			var patientObj = jsonmodel.getProperty("/patientDetail");

			//Get Patient Info
			var patientKeyObject = {
				Einri: patientObj.EINRI,
				Patnr: patientObj.PATNR,
				Falnr: patientObj.FALNR,
				Lfdbew: patientObj.MOVEMENT
			};
			var oFilterType = {};
			if (this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
				this.getAndSetPhysicianInfoWithVMA(patientObj.EMPLO);
				oFilterType = {
					PO: true,
					CO: false,
					MO: true
				};
			} else if (patientObj.MODE === "") {
				oFilterType = {
					PO: true,
					CO: true,
					MO: true
				};
			}
			this.getAllMOOrderType(patientObj.MODE); //from patient search screen need get all mo order type new

			if (this.formatter.convertABAPFlagToBoolean(jsonmodel.getProperty("/ScreenAttribute").Remr)) {
				this.fnCheckDocumentStatus(jsonmodel);
			}

			//Set Master Model for OrderReview screen
			var reviewModel = {
				sectionMode: "",
				sectionType: "",
				buttonID: "",
				ContinuousOrd: false,
				showInactive: this.formatter.convertABAPFlagToBoolean(sap.ui.getCore().ZORDSConstantSet.CO_DOCORD_SHW_INACTIVE_ACT),
				orderListOneDay: [],
				orderListContinuous: [],
				orderListInfusion: [],
				offOrderList: [],
				editMOList: [],
				editCOList: [],
				editPOList: [],
				nextItemNo: 1,
				heightRowsPatient: 60,
				maxItemNo: {
					maxPO: "",
					maxCO: "",
					maxMO: ""
				},
				filterType: oFilterType
			};
			this.clearAllUIState();
			//reviewModel = this.setupDemoData(reviewModel);
			jsonmodel.setProperty("/reviewModel", reviewModel);
			jsonmodel.setProperty("/dischargeMode", false);
			jsonmodel.setProperty("/medReconcileMode", false);
			jsonmodel.setProperty("/reviewOrderMode", false);
			jsonmodel.setProperty("/PMDReleased", false);
			jsonmodel.setProperty("/DoctorReleased", false);
			jsonmodel.setProperty("/SelectedPeriodCDS", "new");
			jsonmodel.setProperty("/lastBiggestSelectedPeriodCDS", -1);

			var oCurrentDate = new Date();
			oCurrentDate.setHours(0, 0, 0, 0);
			jsonmodel.setProperty("/CurrentDate", oCurrentDate);
			this.getView().byId("DischargeNewOrderBtn").setVisible(false);
			this.getView().byId("DischargeAllMed").setVisible(false);
			this.getView().byId("DischargeMyMed").setVisible(false);
			this.getView().byId("patInfoPanel").setVisible(true);

			if (this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
				// Medication Reconcillation Mode
				this.onOpenMedReconcile();
				// var oModelI18n = this.getView().getModel("i18n");
				// var sText = oModelI18n.getProperty("medRec");
				// this.byId("headerTitle").setText(sText);
				// this.byId("sIdNewOrderBtn").setPressed(true);
				// this._loadSection("moSectionTarget");
			} else if (patientObj.MODE === "") {
				// Docter Order Mode
				this.byId("sIdMRReview").setVisible(true);
				this.byId("DischargeOrder").setVisible(true);
				this.onCloseDischarge();
				setTimeout(function() {
					that.hideAllSection();
				}, 10);
			}

			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			if (patientObj.MODE === "" && loggedOnUser.isPhysician === '') {
				this.showVMAInputDialog(function() {
					// that.getHistoryOrderbyCase(false);
					if (sap.ui.getCore().ZORDSConstantSet.CO_DOCORD_SHW_INACTIVE_ACT === undefined) {
						var oDataModel = this.getModel();
						var path = "/ZORDSConstantSet('CO_DOCORD_SHW_INACTIVE_ACT')";
						oDataModel.metadataLoaded(true).then(
							function() {
								oDataModel.read(path, {
									success: function(oData, response) {
										sap.ui.getCore().ZORDSConstantSet.CO_DOCORD_SHW_INACTIVE_ACT = oData.ZmedConsValue;
										reviewModel.showInactive = that.formatter.convertABAPFlagToBoolean(sap.ui.getCore().ZORDSConstantSet.CO_DOCORD_SHW_INACTIVE_ACT);
										jsonmodel.setProperty("/reviewModel", reviewModel);
										that.callODataGetPatientInfo(patientKeyObject);
										if (patientObj.FALNR) {
											that.getHistoryOrderbyCase(false);
										}
									}
								});
							},
							function() {
								// Display error information so that the user knows that the application does not work.
								// that.navigateToErrorPage();
							});
					} else {
						that.callODataGetPatientInfo(patientKeyObject);
						if (patientObj.FALNR) {
							that.getHistoryOrderbyCase(false);
						}
					}
				});
			} else {
				if (sap.ui.getCore().ZORDSConstantSet.CO_DOCORD_SHW_INACTIVE_ACT === undefined) {
					var oDataModel = this.getModel();
					var path = "/ZORDSConstantSet('CO_DOCORD_SHW_INACTIVE_ACT')";
					oDataModel.metadataLoaded(true).then(
						function() {
							oDataModel.read(path, {
								success: function(oData, response) {
									sap.ui.getCore().ZORDSConstantSet.CO_DOCORD_SHW_INACTIVE_ACT = oData.ZmedConsValue;
									reviewModel.showInactive = that.formatter.convertABAPFlagToBoolean(sap.ui.getCore().ZORDSConstantSet.CO_DOCORD_SHW_INACTIVE_ACT);
									jsonmodel.setProperty("/reviewModel", reviewModel);
									that.callODataGetPatientInfo(patientKeyObject);
									if (patientObj.FALNR) {
										that.getHistoryOrderbyCase(false);
									}
								}
							});
						},
						function() {
							// Display error information so that the user knows that the application does not work.
							// that.navigateToErrorPage();
						});
				} else {
					this.callODataGetPatientInfo(patientKeyObject);
					if (patientObj.FALNR) {
						this.getHistoryOrderbyCase(false);
					}
				}
			}

			this.callODataGetDurationUnit();
		},

		fnCheckDocumentStatus: function(oJSONModel) {
			var oPatient = oJSONModel.getProperty("/patientDetail");
			var path = "/DocumentStatusSet('" + oPatient.FALNR + "')/";
			var that = this;
			var oDataModel = this.getModel();
			oDataModel.metadataLoaded(true).then(
				function() {
					oDataModel.read(path, {
						success: function(oData, response) {
							oJSONModel.setProperty("/PMDReleased", that.formatter.convertABAPFlagToBoolean(oData.PMDReleased));
							oJSONModel.setProperty("/DoctorReleased", that.formatter.convertABAPFlagToBoolean(oData.DoctorReleased));
							oJSONModel.refresh();
						}
					});
				},
				function() {
					// Display error information so that the user knows that the application does not work.
					// that.navigateToErrorPage();
				});
		},

		onOpenMedReconcile: function() {
			this.clearAllSections();
			this.show5050Pane();
			this.getView().byId("sIdLayout").setSelectedKey("middle");
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			reviewModel.editOrderFlag = false;
			reviewModel.sectionMode = "NEWMEDREC";
			jsonmodel.setProperty("/reviewModel", reviewModel);
			var oModelI18n = this.getView().getModel("i18n");
			var sText = oModelI18n.getProperty("medRec");
			this.byId("headerTitle").setText(sText);
			var oScreenAttribute = jsonmodel.getProperty("/ScreenAttribute");
			if (oScreenAttribute.Mrec === "X") {
				this.byId("sIdNewOrderBtn").setPressed(true);
				this.byId("MO").setPressed(true);
				this.byId("CopyBtn").setPressed(false);
				this._loadSection("moSectionTarget");
			} else {
				this.byId("sIdNewOrderBtn").setEnabled(false);
				this.byId("CopyBtn").setEnabled(false);
			}
		},

		fnValidateBeforeNewOrderMedReconcile: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var buttonPressed = oEvent.getParameter("id");
			if (reviewModel.sectionMode === "COPY") {
				if (this.hasPendingCopyItem()) {
					this.onOpenCancelDialog(buttonPressed);
					return;
				}
			} else if (reviewModel.sectionMode === "EDIT" && reviewModel.sectionType === "MO") {
				if (reviewModel.editMOList.length > 0) {
					this.onOpenCancelDialog(buttonPressed);
					return;
				}
			}
			this.onOpenMedReconcile();
		},

		fnValidateBeforeNewOrderMRReview: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var buttonPressed = oEvent.getParameter("id");
			if (reviewModel.sectionMode === "MRREVIEW" && reviewModel.sectionType === "Import") {
				if (this.fnFindBooleanInArrayWithKey(reviewModel.editMOList, "Select", true)) {
					this.onOpenCancelDialog(buttonPressed);
					return;
				}
			} else if (reviewModel.sectionMode === "COPY") {
				if (this.hasPendingCopyItem()) {
					this.onOpenCancelDialog(buttonPressed);
					return;
				}
			} else if (reviewModel.sectionMode === "EDIT" && reviewModel.sectionType === "MO") {
				if (reviewModel.editMOList.length > 0) {
					this.onOpenCancelDialog(buttonPressed);
					return;
				}
			}
			this.fnOpenNewOrderMRReview(oEvent);
		},

		fnValidateBeforeNewOrderReview: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var buttonPressed = oEvent.getParameter("id");
			if (reviewModel.sectionMode === "COPY") {
				if (this.hasPendingCopyItem()) {
					this.onOpenCancelDialog(buttonPressed);
					return;
				}
			} else if (reviewModel.sectionMode === "EDIT" && reviewModel.sectionType === "MO") {
				if (reviewModel.editMOList.length > 0) {
					this.onOpenCancelDialog(buttonPressed);
					return;
				}
			} else if (reviewModel.sectionMode === "EDIT" && reviewModel.sectionType === "PO") {
				if (reviewModel.editPOList.length > 0) {
					this.onOpenCancelDialog(buttonPressed);
					return;
				}
			}
			this.fnOpenReviewOrder(buttonPressed, "MO");
		},

		fnFindBooleanInArrayWithKey: function(aItems, sKey, bFlag) {
			return aItems.some(function(oItem) {
				return oItem[sKey] === bFlag;
			});
		},

		fnOpenNewOrderMRReview: function(oEvent) {
			this.clearAllSections();
			this.show5050Pane();
			this.getView().byId("sIdNewOrderBtn").setPressed(true);
			this.getView().byId("CopyBtn").setPressed(false);
			this.getView().byId("sIdMRImport").setPressed(false);
			var btnID = oEvent.getParameter("id");
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			reviewModel.fromButtonId = btnID;
			reviewModel.sectionMode = "MRREVIEW";
			reviewModel.sectionType = "New Order";
			reviewModel.buttonID = btnID;
			reviewModel.editOrderFlag = false;
			reviewModel.editCOList = [];
			reviewModel.editPOList = [];
			reviewModel.editMOList = [];
			var oFullHD = jsonmodel.getProperty("/FullHD");
			var sKeyLayout = this.getView().byId("sIdLayout").getSelectedKey();
			var iWidth = $(window).width();
			// var iHeight = $(window).height();
			if (sKeyLayout === "lower") {
				if (iWidth >= oFullHD.width) {
					reviewModel.visibleRowCount = oFullHD.LowerVisibleRowCount.max;
				} else {
					reviewModel.visibleRowCount = oFullHD.LowerVisibleRowCount.min;
				}
			} else {
				if (iWidth >= oFullHD.width) {
					reviewModel.visibleRowCount = oFullHD.VisibleRowCount.max;
				} else {
					reviewModel.visibleRowCount = oFullHD.VisibleRowCount.min;
				}
			}
			jsonmodel.setProperty("/reviewModel", reviewModel);
			this._loadSection("moSectionTarget");
		},

		callODataGetPatientInfo: function(patientKeyObject) {
			var that = this;
			this.setAppBusy();
			this._bFlagStatePatientInfo = false;
			//this.setMasterBusy();
			var jsonmodel = this.getModel("jsonmodel");
			var patientDetail = jsonmodel.getProperty("/patientDetail");
			var patientInfo = "";
			var oDataModel = this.getModel();
			var patientInfoKeyPath = "/PatientInfoSet(Einri='" + patientKeyObject.Einri +
				"',Patnr='" + patientKeyObject.Patnr +
				"',Falnr='" + patientKeyObject.Falnr +
				"',Lfdbew='" + patientKeyObject.Lfdbew + "')";
			oDataModel.metadataLoaded(true).then(
				function() {
					oDataModel.read(patientInfoKeyPath, {
						success: function(oData, response) {
							oData.confirmAllergy = false;
							//For Prototype
							patientInfo = oData;
							var department = "";
							var caseType = "";
							if (oData.OuType === "1") {
								//department = "IPD Depart. / " + oData.Orgpf + "/ " + oData.Zimmr; // + "/ " + oData.Bett;
								department = oData.Zimmr; // + "/ " + oData.Bett;
								caseType = "Inpatient";
							}

							//patientInfo.Department = department + " | Case " + oData.Falnr + " | " + caseType;
							//patientInfo.CaseType = caseType;

							/*					var dateFormat = sap.ui.core.format.DateFormat.getDateInstance({
													pattern: "dd.MM.yyyy"
												});
							*/

							var dateFormat = sap.ui.core.format.DateFormat.getDateInstance({
								pattern: "dd MMM yyyy",
								calendarType: "Buddhist"
							}, new sap.ui.core.Locale("th-TH"));

							var dateFormatted = dateFormat.format(oData.Bwidt);

							patientInfo.CaseDate = dateFormatted; //"03.05.2553";

							patientInfo.Department = department + " | Case " + oData.Falnr + " | " + caseType + " | Admission Date: " + dateFormatted;
							patientInfo.CaseType = caseType;

							//Allergy
							patientInfo.AllergyMore = "";
							patientInfo.AllergyMoreVisible = false;
							patientInfo.AllergyText = " Allergy(0) ";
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

							if (patientInfo.AllergyMoreVisible) {
								that.byId("AllergyText").addStyleClass("redFont");
							} else {
								that.byId("AllergyText").removeStyleClass("redFont");
							}

							//Rick Factor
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

							//Notification Flag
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

							//	if (patientDetail.MOVEMENT == "00000") {
							// patientDetail.CURRENTMOVEMENT = patientDetail.MOVEMENT;
							// patientDetail.MOVEMENT = oData.Lfdbew; // don't assign new value
							patientDetail.BEWTY = oData.Bewty;
							patientDetail.TREAOU = oData.Orgpf;
							patientDetail.DEPTOU = oData.Orgfa;
							patientDetail.OUTYPE = oData.OuType;
							patientDetail.FALAR = oData.Falar;
							//	}
							jsonmodel.setProperty("/patientDetail", patientDetail);
							that._bFlagStatePatientInfo = true;
							if (that._bFlagStatePatientInfo && that._bFlagStateGetHistory) {
								that.setAppNotBusy();
								that.setAppNotBusyGIF();
							}

							// if (patientKeyObject.Falnr !== "") {
							// 	that.setAppNotBusy(); //fix
							// that.getHistoryOrderbyCase(false);
							// }

						},
						error: function(oError) {
							that._bFlagStatePatientInfo = true;
							if (that._bFlagStatePatientInfo && that._bFlagStateGetHistory) {
								that.setAppNotBusy();
								that.setAppNotBusyGIF();
							}
							// that.setAppNotBusy();
							//	that.setMasterNotBusy();
						}
					});

				},
				function() {
					// Display error information so that the user knows that the application does not work.
					// that.navigateToErrorPage();
				});
		},

		/**
		 * Similar to onAfterRendering, but this hook is invoked before the controller's View is re-rendered
		 * (NOT before the first rendering! onInit() is used for that one!).
		 * @memberOf com.hpc.pm.notification.create.ZHPC_PM_NOTI_CREATE..view.Master
		 */
		//	onBeforeRendering: function() {
		//
		//	},

		/**
		 * Called when the View has been rendered (so its HTML is part of the document). Post-rendering manipulations of the HTML could be done here.
		 * This hook is the same one that SAPUI5 controls get after being rendered.
		 * @memberOf com.hpc.pm.notification.create.ZHPC_PM_NOTI_CREATE..view.Master
		 */
		onAfterRendering: function() {

		},

		/**
		 * Called when the Controller is destroyed. Use this one to free resources and finalize activities.
		 * @memberOf com.hpc.pm.notification.create.ZHPC_PM_NOTI_CREATE..view.Master
		 */
		onExit: function() {

		},

		fnOnRefresh: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var bFlagOneDay = this.fnCheckHasNewOrDelete(reviewModel.orderListOneDay, -1);
			var bFlagCont = this.fnCheckHasNewOrDelete(reviewModel.orderListContinuous, -1);
			var patientObj = jsonmodel.getProperty("/patientDetail");
			var patientKeyObject = {
				Einri: patientObj.EINRI,
				Patnr: patientObj.PATNR,
				Falnr: patientObj.FALNR,
				Lfdbew: patientObj.MOVEMENT
			};
			if (reviewModel.editMOList.length > 0 ||
				reviewModel.editCOList.length > 0 ||
				reviewModel.editPOList.length > 0 || !bFlagOneDay || !bFlagCont ||
				((this.getView().byId("DischargeCopyOrderMO").getPressed() || this.getView().byId("CopyBtn").getPressed()) &&
					(this.getView().byId("PO").getPressed() || this.getView().byId("CO").getPressed() || this.getView().byId("MO").getPressed()))) {
				var that = this;
				var dialog = new sap.m.Dialog({
					title: 'ยืนยันการรีเซ็ต',
					type: 'Message',
					icon: "sap-icon://warning2",
					state: "Warning",
					initialFocus: "cancelBtnRefresh",
					content: new sap.m.Text({
						text: 'คุณต้องการยกเลิกการแก้ไขรายการปัจจุบันเพื่อทำรายการรีเซ็ตหรือไม่?'
					}),
					beginButton: new sap.m.Button({
						text: 'Confirm',
						type: "Accept",
						press: function() {
							dialog.close();
							that.clearAllSections();

							reviewModel.editPOList = [];
							reviewModel.editCOList = [];
							reviewModel.editMOList = [];
							reviewModel.orderListOneDay = [];
							reviewModel.orderListContinuous = [];
							jsonmodel.setProperty("/reviewModel", reviewModel);
							that.callODataGetPatientInfo(patientKeyObject);
							if (patientObj.FALNR) {
								that.getHistoryOrderbyCase(false);
							}
							// that.getHistoryOrderbyCase(true);
						}
					}),
					endButton: new sap.m.Button("cancelBtnRefresh", {
						text: 'Cancel',
						type: "Reject",
						press: function() {
							dialog.close();
						}
					}),
					afterClose: function() {
						dialog.destroy();
					}
				});
				dialog.open();
				return;
			} else {
				this.clearAllSections();
				reviewModel.editPOList = [];
				reviewModel.editCOList = [];
				reviewModel.editMOList = [];
				reviewModel.orderListOneDay = [];
				reviewModel.orderListContinuous = [];
				jsonmodel.setProperty("/reviewModel", reviewModel);
				this.callODataGetPatientInfo(patientKeyObject);
			}

		},

		onFilterByType: function(oEvent) {
			var oButton = oEvent.getSource();

			// create action sheet only once
			if (!this._actionSheet) {
				this._actionSheet = sap.ui.xmlfragment("com.siph.orderset.entry.view.orderreview.FilterByTypePopover", this);
				this.getView().addDependent(this._actionSheet);
			}

			this._actionSheet.openBy(oButton);
		},

		onFilterByTypeChange: function(oEvent) {
			var cbMO = sap.ui.getCore().byId("cbFilterTypeMO");
			var cbCO = sap.ui.getCore().byId("cbFilterTypeCO");
			var cbPO = sap.ui.getCore().byId("cbFilterTypePO");

			var filterText = "";
			if (cbMO.getSelected() && cbCO.getSelected() && cbPO.getSelected()) {
				filterText = "All";
			} else if (!cbMO.getSelected() && !cbCO.getSelected() && !cbPO.getSelected()) {
				filterText = "None";
			} else {
				if (cbMO.getSelected()) {
					filterText = filterText + "M/O +";
				}
				if (cbCO.getSelected()) {
					filterText = filterText + "C/O +";
				}
				if (cbPO.getSelected()) {
					filterText = filterText + "P/O +";
				}
				//Remove + sign
				filterText = filterText.substring(0, filterText.length - 2);
			}

			this.getView().byId("btnFilterByType").setText(filterText);
			this.onFilterOrder();

		},

		onOpenPrintPreviewDialog: function() {

			this.setAppBusy();
			var jsonmodel = this.getModel("jsonmodel");
			//Build Post Message
			var bIsDischargeMode = jsonmodel.getProperty("/dischargeMode");
			var postData = this.convertLocalJsonToOdataObject(jsonmodel.getProperty("/"), false);
			postData.Dmode = "PREVIEW";
			postData.FormType = postData.DocordType;
			// postData.FormType = (bIsDischargeMode) ? "DIS" : "DOC";
			var that = this;
			var fnSuccess = function(oData, response) {
				var base64EncodedPDF = oData.Pdf;
				var decodedPdfContent = atob(base64EncodedPDF);
				var byteArray = new Uint8Array(decodedPdfContent.length);
				for (var i = 0; i < decodedPdfContent.length; i++) {
					byteArray[i] = decodedPdfContent.charCodeAt(i);
				}
				var blob = new Blob([byteArray.buffer], {
					type: 'application/pdf'
				});
				var _pdfurl = URL.createObjectURL(blob);
				jQuery.sap.addUrlWhitelist("blob");

				if (window.navigator && window.navigator.msSaveOrOpenBlob) { // for IE
					window.navigator.msSaveOrOpenBlob(blob, "Standing Order Preview.pdf");
				} else if (navigator.userAgent.match('CriOS')) { //Chrome iOS
					var popup = open('', '_blank');
					if (popup) {
						popup.document.title = popup.document.body.innerText = 'downloading...';
					}
					var reader = new FileReader();
					reader.onloadend = function() {
						if (popup) {
							popup.location.href = _pdfurl;
						}
						popup = null; // reverse-tabnabbing #460
					};
					reader.readAsDataURL(blob);
				} else if (navigator.userAgent.match(/iPad/i) || navigator.userAgent.match(/iPhone/i)) { //Safari & Opera iOS
					var popup = open('', '_blank');
					if (popup) {
						popup.document.title = popup.document.body.innerText = 'downloading...';
					}
					var reader2 = new FileReader();
					reader2.onloadend = function() {
						if (popup) {
							popup.location.href = _pdfurl;
						}
						popup = null; // reverse-tabnabbing #460
					};
					reader2.readAsDataURL(blob);
				} else { // for Chrome           
					window.open(_pdfurl);
				}
				that.setAppNotBusy();
			};
			var fnError = function(oError) {
				// that.debugJSONObject(oError);
				that.setAppNotBusy();
			};
			this.getModel().create("/DoctorOrdHeaderSet", postData, {
				success: fnSuccess,
				error: fnError
			});
		},

		onPrintPreviewRevOrderDialog: function() {

			this.setAppBusy();
			var jsonmodel = this.getModel("jsonmodel");
			//Build Post Message
			var postData = this.convertLocalJsonToRevOrdOdataObject(jsonmodel.getProperty("/"));
			postData.Dmode = "PREVIEW";
			postData.FormType = "REV";
			var that = this;
			var fnSuccess = function(oData, response) {
				var base64EncodedPDF = oData.Pdf;
				var decodedPdfContent = atob(base64EncodedPDF);
				var byteArray = new Uint8Array(decodedPdfContent.length);
				for (var i = 0; i < decodedPdfContent.length; i++) {
					byteArray[i] = decodedPdfContent.charCodeAt(i);
				}
				var blob = new Blob([byteArray.buffer], {
					type: 'application/pdf'
				});
				var _pdfurl = URL.createObjectURL(blob);
				jQuery.sap.addUrlWhitelist("blob");

				if (window.navigator && window.navigator.msSaveOrOpenBlob) { // for IE
					window.navigator.msSaveOrOpenBlob(blob, "Review Order Preview.pdf");
				} else if (navigator.userAgent.match('CriOS')) { //Chrome iOS
					var popup = open('', '_blank');
					if (popup) {
						popup.document.title = popup.document.body.innerText = 'downloading...';
					}
					var reader = new FileReader();
					reader.onloadend = function() {
						if (popup) {
							popup.location.href = _pdfurl;
						}
						popup = null; // reverse-tabnabbing #460
					};
					reader.readAsDataURL(blob);
				} else if (navigator.userAgent.match(/iPad/i) || navigator.userAgent.match(/iPhone/i)) { //Safari & Opera iOS
					var popup = open('', '_blank');
					if (popup) {
						popup.document.title = popup.document.body.innerText = 'downloading...';
					}
					var reader2 = new FileReader();
					reader2.onloadend = function() {
						if (popup) {
							popup.location.href = _pdfurl;
						}
						popup = null; // reverse-tabnabbing #460
					};
					reader2.readAsDataURL(blob);
				} else { // for Chrome           
					window.open(_pdfurl);
				}
				that.setAppNotBusy();
			};
			var fnError = function(oError) {
				// that.debugJSONObject(oError);
				that.setAppNotBusy();
			};
			this.getModel().create("/RevOrderHeaderSet", postData, {
				success: fnSuccess,
				error: fnError
			});
		},

		closePrintPreviewDialog: function() {
			if (this._oPrintPreviewDialog) {
				this._oPrintPreviewDialog.close();
				this._oPrintPreviewDialog.destroy();
				this._oPrintPreviewDialog = undefined;
			}
		},

		onOpenImportStdOrd: function() {
			if (!this._oImportStdOrdDialog) {
				this._oImportStdOrdDialog = sap.ui.xmlfragment("com.siph.orderset.entry.view.orderreview.ImportStandingOrderDialog", this);
				this.getView().addDependent(this._oImportStdOrdDialog);
				this._oImportStdOrdDialog.addStyleClass("sapUiSizeCompact");
			}
			this.getOrderSetMasterList(true);
		},

		closeImportStdOrdDialog: function() {
			if (this._oImportStdOrdDialog) {
				this._oImportStdOrdDialog.close();
				this._oImportStdOrdDialog.destroy();
				this._oImportStdOrdDialog = undefined;
			}
		},

		importStdOrdToMainTable: function() {
			var oDataModel = this.getModel();
			var jsonmodel = this.getModel("jsonmodel");
			var patientDetail = jsonmodel.getProperty("/patientDetail");
			var postData = {};
			var createModel = jsonmodel.getProperty("/createModel");
			var dialogPending = new sap.m.Dialog({
				title: "แจ้งเตือน",
				state: "Information",
				icon: "sap-icon://message-information",
				type: 'Message',
				content: new sap.m.Text({
					text: "กรุณาเลือกอย่างน้อยหนึ่งรายการ เพื่อทำการ Import"
				}),
				endButton: new sap.m.Button({
					text: 'OK',
					press: function() {
						dialogPending.close();
					}
				}),
				afterClose: function() {
					dialogPending.destroy();
				}
			});
			if (createModel === null) {
				dialogPending.open();
				return;
			}
			var infusionArray = createModel.infusion;
			jsonmodel.setProperty("/infusionTempListForImportAndCopy", infusionArray);

			//Check Drug Sub
			postData.StdOrdMOSet = [];
			postData.StdOrdCOSet = [];
			postData.StdOrdPOSet = [];
			this.recursiveFillMOCopyData(postData, createModel.rootMO);
			this.recursiveFillCOCopyData(postData, createModel.rootCO);
			this.recursiveFillPOCopyData(postData, createModel.rootPO);

			if (postData.StdOrdMOSet.length === 0 && postData.StdOrdPOSet.length === 0 && postData.StdOrdCOSet.length === 0) {
				dialogPending.open();
				return;
			}
			this.importPOandCOToMainTable(postData);
			this.fillBGColor();
			if (postData.StdOrdMOSet.length === 0) { //Has only CO or PO
				jsonmodel.refresh();
				this.closeImportStdOrdDialog();
			} else { //Has MO Then check drug sub first
				//save postdata to this
				this._postData = postData;

				if (jsonmodel.oData.dischargeMode) {
					postData.Motypid = '45';
				} else {
					postData.Motypid = '70';
				}
				postData.Einri = patientDetail.EINRI;
				postData.Patnr = patientDetail.PATNR;
				postData.Falnr = patientDetail.FALNR;
				postData.Bewty = patientDetail.BEWTY;
				postData.Orgfa = patientDetail.DEPTOU;
				postData.Orgpf = patientDetail.TREAOU;

				for (var i = 0; i < postData.StdOrdMOSet.length; i++) {
					postData.StdOrdMOSet[i].DrugSubstituteSet = [];
				}

				//Fill Infusion
				postData.StdOrdMOInfusionSet = [];
				this.fillInfusionCopyData(postData, infusionArray);
				delete postData.StdOrdCOSet;
				delete postData.StdOrdPOSet;
				var that = this;

				oDataModel.create("/DrugSubstituteSet", postData, {
					success: function(oData, response) {
						//Check if we should show drug substitute popup?
						var showDrugSub = false;
						for (var i = 0; i < oData.StdOrdMOSet.results.length; i++) {
							//Case1: Has drug sub list	
							if (oData.StdOrdMOSet.results[i].DrugSubstituteSet.results.length > 0) {
								showDrugSub = true;
								break;
							}
							//Case2: Has IV_FLAG
							else if (oData.StdOrdMOSet.results[i].IvFlag === "X") {
								showDrugSub = true;
								break;
							}
							//Case3: Has Inactive Flag
							else if (oData.StdOrdMOSet.results[i].InactiveFlag === "X") {
								showDrugSub = true;
								break;
							}
						}

						if (showDrugSub) {
							that.fillSubstituteDrugData(oData);
							that.openSubstituteDrugDialog("IMPORT");
						} else {
							that.fillSubstituteDrugData(oData);
							that.importCopyMOtoMainTable("IMPORT");
						}
						that.fillBGColor();
					},
					error: function(oError) {
						// this.debugJSONObject(oError);
					}

				});
			}
		},

		importPOandCOToMainTable: function(postData) {
			var jsonmodel = this.getModel("jsonmodel");

			for (var i = 0; i < postData.StdOrdCOSet.length; i++) {
				var coItem = postData.StdOrdCOSet[i];
				this.addCOToMain(coItem, "IMPORT");
			}

			for (var j = 0; j < postData.StdOrdPOSet.length; j++) {
				var poItem = postData.StdOrdPOSet[j];
				this.addPOToMain(poItem, "IMPORT");
			}

			var orderListOneDay = jsonmodel.getProperty("/reviewModel/orderListOneDay");
			var orderListContinuous = jsonmodel.getProperty("/reviewModel/orderListContinuous");

			orderListOneDay = this.sortOrder(orderListOneDay);
			orderListContinuous = this.sortOrder(orderListContinuous);

		},

		openSubstituteDrugDialog: function(sMode) {

			if (!this._oSubstituteDrugDialog) {
				// load asynchronous XML fragment
				var oView = this.getView();
				var that = this;
				Fragment.load({
					id: oView.getId(),
					name: "com.siph.orderset.entry.view.orderreview.SubstituteDrugDialog",
					controller: this
				}).then(function(oDialog) {
					// connect dialog to the root view of this component (models, lifecycle)
					that._oSubstituteDrugDialog = oDialog;
					that._oSubstituteDrugDialog.setModel({
						mode: sMode
					});
					oView.addDependent(oDialog);
					that._oSubstituteDrugDialog.open();
					that.byId("TreeTableSubstituteDrug").expandToLevel(99);
				});
			} else {
				this._oSubstituteDrugDialog.open();
				that.byId("TreeTableSubstituteDrug").expandToLevel(99);
			}
		},

		closeSubstituteDrugDialog: function() {
			if (this._oSubstituteDrugDialog) {
				this._oSubstituteDrugDialog.close();
				this._oSubstituteDrugDialog.destroy();
				this._oSubstituteDrugDialog = undefined;
			}
		},

		fillSubstituteDrugData: function(oData) {
			var jsonmodel = this.getModel("jsonmodel");
			var dataForSubstituteDrug = {
				children: []
			};
			var usableDrug = [];
			for (var i = 0; i < oData.StdOrdMOSet.results.length; i++) {
				//Case1: Has Drug Sub List
				if (oData.StdOrdMOSet.results[i].DrugSubstituteSet.results.length > 0) {
					//Add Parent Folder
					var parentFolder = Object.assign({}, oData.StdOrdMOSet.results[i]);
					parentFolder.isFolder = true;
					parentFolder.Hierarchy = "first";
					parentFolder.triCBState = "Unchecked";
					parentFolder.hasDrugSub = true;
					parentFolder.children = [{
						Motx: "Drug Substitution",
						isFolder: true,
						Hierarchy: "second",
						children: []
					}, {
						Motx: "Alternative Drug",
						isFolder: true,
						Hierarchy: "second",
						children: []
					}];

					for (var j = 0; j < oData.StdOrdMOSet.results[i].DrugSubstituteSet.results.length; j++) {
						var subDrug = oData.StdOrdMOSet.results[i].DrugSubstituteSet.results[j];
						subDrug.isFolder = false;
						subDrug.triCBState = "Unchecked";
						if (subDrug.FolderId === undefined) {
							parentFolder.children.push(subDrug);
						} else if (subDrug.FolderId === "1") //
						{
							subDrug.isFolder = false;
							parentFolder.children[0].children.push(subDrug);
						} else if (subDrug.FolderId === "2") //
						{
							subDrug.isFolder = false;
							parentFolder.children[1].children.push(subDrug);
						}
					}

					for (var k = 1; k >= 0; k--) {
						if (parentFolder.children[k].children.length === 0) {
							parentFolder.children.splice(k, 1);
						}
					}

					dataForSubstituteDrug.children.push(parentFolder);
				}
				//Case2: IV Flag = X
				else if (oData.StdOrdMOSet.results[i].IvFlag === "X") {
					var parentFolder = Object.assign({}, oData.StdOrdMOSet.results[i]);
					parentFolder.isFolder = true;
					parentFolder.Hierarchy = "first";
					parentFolder.triCBState = "Unchecked";
					parentFolder.hasDrugSub = false;
					dataForSubstituteDrug.children.push(parentFolder);
				}
				//Case3: InActive = X
				else if (oData.StdOrdMOSet.results[i].InactiveFlag === "X") {
					var parentFolder = Object.assign({}, oData.StdOrdMOSet.results[i]);
					parentFolder.isFolder = true;
					parentFolder.Hierarchy = "first";
					parentFolder.triCBState = "Unchecked";
					parentFolder.hasDrugSub = false;
					if (parentFolder.CpoeType.trim().toUpperCase() === this._sIVFluid || parentFolder.CpoeType.trim().toUpperCase() === this._sIVInfusion) {
						parentFolder.Pharmacy = "X";
					}
					dataForSubstituteDrug.children.push(parentFolder);
				} else { //Case4: Active Drug, can be used. No need to show in drugsub dialog
					var parentFolder = Object.assign({}, oData.StdOrdMOSet.results[i]);
					usableDrug.push(parentFolder);
				}
			}

			jsonmodel.setProperty("/dataForSubstituteDrug", dataForSubstituteDrug);
			jsonmodel.setProperty("/usableDrug", usableDrug);
		},

		onTCBSelectInDrugSub: function(oEvent) {
			var currentJsonModel = oEvent.getSource()._getPropertiesToPropagate().oBindingContexts.jsonmodel;
			var currentObject = currentJsonModel.getObject();
			var status = currentObject.triCBState;

			if (status === "Checked") {
				var path = currentJsonModel.sPath.substring(0, currentJsonModel.sPath.lastIndexOf("/"));
				path = path.substring(0, path.lastIndexOf("/"));
				path = path.substring(0, path.lastIndexOf("/"));
				path = path.substring(0, path.lastIndexOf("/"));
				var node = currentJsonModel.getProperty(path);

				for (var i = 0; i < node.children.length; i++) {
					for (var j = 0; j < node.children[i].children.length; j++) {
						node.children[i].children[j].triCBState = "Unchecked";
					}
				}
				currentObject.triCBState = "Checked";
			}
		},

		onSubmitDrugSub: function() {
			//Validation
			var jsonmodel = this.getModel("jsonmodel");
			var drugSubNode = jsonmodel.getProperty("/dataForSubstituteDrug");
			var totalDrugSub = 0;
			var totalSelectInDrugSub = 0;
			for (var i = 0; i < drugSubNode.children.length; i++) {
				if (drugSubNode.children[i].hasDrugSub) {
					totalDrugSub++;
					for (var j = 0; j < drugSubNode.children[i].children.length; j++) {
						for (var k = 0; k < drugSubNode.children[i].children[j].children.length; k++) {
							if (drugSubNode.children[i].children[j].children[k].triCBState === "Checked") {
								totalSelectInDrugSub++;
							}
						}
					}
				}
			}

			var mode = this._oSubstituteDrugDialog.getModel().mode;

			var that = this;
			if (totalDrugSub === totalSelectInDrugSub) { //Import to main table
				that.importCopyMOtoMainTable(mode);
			} else { //Show warning message before import to main table
				var warningMsg = "คุณเลือกรายการ Drug Substitution ไม่ครบทุกรายการ (";
				warningMsg = warningMsg + (totalSelectInDrugSub);
				warningMsg = warningMsg + " ใน ";
				warningMsg = warningMsg + totalDrugSub;
				warningMsg = warningMsg + ")\nต้องการดำเนินการต่อหรือไม่?";

				var dialog = new sap.m.Dialog({
					title: "แจ้งเตือน",
					state: "Information",
					icon: "sap-icon://copy",
					type: 'Message',
					initialFocus: "cancelBtnDrugSub",
					content: new sap.m.Text({
						text: warningMsg
					}),
					beginButton: new sap.m.Button({
						text: 'Confirm',
						type: 'Accept',
						press: function() {
							that.importCopyMOtoMainTable(mode);
							dialog.close();
						}
					}),
					endButton: new sap.m.Button("cancelBtnDrugSub", {
						text: 'Cancel',
						type: 'Reject',
						press: function() {
							dialog.close();
						}
					}),
					afterClose: function() {
						dialog.destroy();
					}
				});

				dialog.open();
			}
		},

		importCopyMOtoMainTable: function(sMode) {
			var jsonmodel = this.getModel("jsonmodel");
			// var mode = jsonmodel.getProperty("/reviewModel").sectionMode;
			var drugSubNode = jsonmodel.getProperty("/dataForSubstituteDrug");
			var usableDrug = jsonmodel.getProperty("/usableDrug");
			var infusionList = jsonmodel.getProperty("/infusionTempListForImportAndCopy");

			//PO and CO
			// this.importPOandCOToMainTable(this._postData); //Comment cause this function copy MO

			//Case1: Active Drug
			if (usableDrug.length > 0 && infusionList.length > 0) {
				var aInfusionListNoDup = this.fnRemoveDuplicate(infusionList, "Drugid");
				var aUOMList = [];
				var that = this;
				for (var i = 0; i < aInfusionListNoDup.length; i++) {
					this.getDrugDetailforOrderMed(aInfusionListNoDup[i], function(oDataResponse, oResponse) {
						if (oDataResponse.InfusionDoseUnitSet && oDataResponse.InfusionDoseUnitSet.results) {
							aUOMList = aUOMList.concat(oDataResponse.InfusionDoseUnitSet.results);
						}
						jsonmodel.setProperty("/UOMTempListForCopy", aUOMList);
						that.setAppNotBusy();
					}, function(oError) {
						// cannot get drug info
					});
				}
			}
			for (var i = 0; i < usableDrug.length; i++) {
				this.addDrugToMain(usableDrug[i], infusionList, sMode);
			}
			//Case2: With DrugSub Dialog
			var oNewStartDate = null;
			var oNewEndDate = null;
			for (var j = 0; j < drugSubNode.children.length; j++) {
				if (drugSubNode.children[j].hasDrugSub) {
					var originalDrug = drugSubNode.children[j];
					for (var k = 0; k < originalDrug.children.length; k++) {
						for (var l = 0; l < originalDrug.children[k].children.length; l++) {
							if (originalDrug.children[k].children[l].triCBState === "Checked") {
								var newDrug = originalDrug.children[k].children[l];
								oNewStartDate = null;
								oNewEndDate = null;
								if (newDrug.Orduru === "DOS") {
									oNewStartDate = that.formatter.formatDatefromDateTime(newDrug.DateFrom, newDrug.TimeFrom);
									oNewEndDate = that.formatter.formatDatefromDateTime(newDrug.DateTo, newDrug.TimeTo);
								} else {
									oNewStartDate = newDrug.DateFrom;
									oNewEndDate = newDrug.DateTo;
								}
								newDrug.ContinuousOrd = this.formatter.isContinuousMO(newDrug.Orduru, newDrug.Ordur, oNewStartDate, oNewEndDate);
								if (sMode === "COPY") {
									newDrug.Ordur = "";
									newDrug.Orduru = "";
								}
								delete newDrug.Meordid;

								for (var m = infusionList.length - 1; m >= 0; m--) {
									if (parseInt(infusionList[m].ItemNo) === parseInt(newDrug.ItemNo)) {
										infusionList.splice(m, 1);
									}
								}

								if (newDrug.CpoeType.trim().toUpperCase() === this._sIVFluid || newDrug.CpoeType.trim().toUpperCase() === this._sIVInfusion) {

									var infusion = {
										DrugName: newDrug.Drugname,
										Drugname: newDrug.Drugname,
										Drugid: newDrug.Drugid,
										Drugtyp: "2",
										Motx: newDrug.Motx,
										Recquan: newDrug.Dose,
										Recquanu: newDrug.DoseUnit,
										Orderid: "0000000000",
										OrdersetId: newDrug.OrdersetId,
										OrdersetVersion: newDrug.OrdersetVersion,
										FinalDose: "",
										FinalDoseu: "",
										ParentId: "",
										StdordId: "",
										InfSeqNo: "1",
										ItemNo: newDrug.ItemNo,
										StdordItem: newDrug.ItemNo,
										UOMSelectedKey: newDrug.DoseUnit,
										UOMList: []
									};

									infusionList = infusionList.concat(infusion);
									jsonmodel.setProperty("/infusionTempListForImportAndCopy", infusionList);
								}

								this.addDrugToMain(newDrug, infusionList, sMode);
							}
						}
					}
				}
			}

			this.closeSubstituteDrugDialog();
			this.closeImportStdOrdDialog();

			if (sMode === "IMPORT") {
				var path1 = "/reviewModel/orderListOneDay";
				var path2 = "/reviewModel/orderListContinuous";
				var orderListOneDay = jsonmodel.getProperty(path1);
				var orderListContinuous = jsonmodel.getProperty(path2);

				orderListOneDay = this.sortOrder(orderListOneDay);
				orderListContinuous = this.sortOrder(orderListContinuous);

				jsonmodel.refresh();
			} else {
				// copy section
				this.clearAllSections();
				this._loadSection("moSectionTarget");
				var oParent = this.getOrderReviewHomeRootView();

				oParent.byId("MO").setPressed(true);

				var patientDetail = jsonmodel.getProperty("/patientDetail");
				var oReviewModel = jsonmodel.getProperty("/reviewModel");
				oReviewModel.sectionType = "application-ZORDERSET-create-component---orderReviewHomeTarget--MO";
				if (this.formatter.isModeMRPharmacist(patientDetail.MODE)) {
					oParent.byId("sIdNewOrderBtn").setPressed(true);
					oReviewModel.buttonID = "application-ZORDERSET-create-component---orderReviewHomeTarget--sIdMRMode"; // manual get id
					oReviewModel.sectionMode = "NEWMEDREC";
				} else if (jsonmodel.getProperty("/dischargeMode")) {
					oParent.byId("DischargeNewOrderBtn").setPressed(true);
					oReviewModel.buttonID = "application-ZORDERSET-create-component---orderReviewHomeTarget--DischargeOrder";
					oReviewModel.sectionMode = "DISCHARGE";
				} else if (jsonmodel.getProperty("/medReconcileMode")) {
					oParent.byId("sIdNewOrderBtn").setPressed(true);
					oReviewModel.buttonID = "application-ZORDERSET-create-component---orderReviewHomeTarget--sIdMRReview";
					oReviewModel.sectionMode = "MRREVIEW";
					oReviewModel.sectionType = "New Order";
				} else if (jsonmodel.getProperty("/reviewOrderMode")) {
					oParent.byId("sIdNewOrderBtn").setPressed(true);
					oReviewModel.buttonID = "application-ZORDERSET-create-component---orderReviewHomeTarget--sIdReviewMode"; // manual get id
					oReviewModel.sectionMode = "ReviewMode";
					oReviewModel.sectionType = "New Order";
				} else {
					oParent.byId("ContBtn").setPressed(true);
					oReviewModel.buttonID = "application-ZORDERSET-create-component---orderReviewHomeTarget--ContBtn";
					oReviewModel.sectionMode = "CONT";
				}

				jsonmodel.setProperty("/reviewModel", oReviewModel);
				jsonmodel.refresh();
			}

			// // this.hideAllSection();
			// if (sMode === "COPY") {
			// 	this.clearAllSections();
			// }
		},

		fnRemoveDuplicate: function(aItemsLocal, sKeyMap) {
			var oData = {};
			for (var i = 0; i < aItemsLocal.length; i++) {
				oData[aItemsLocal[i][sKeyMap]] = aItemsLocal[i];
			}
			var aItemsReturn = [];
			for (var sKey in oData) {
				aItemsReturn.push(oData[sKey]);
			}
			return aItemsReturn;
		},

		addDrugToMain: function(drug, infusionList, mode) {
			//Check if Oneday or Continuous	
			// this.debugJSONObject(drug);

			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			var patientInfo = jsonmodel.getProperty("/patientInfo");
			var oPatientDetail = jsonmodel.getProperty("/patientDetail");
			var maxMO = reviewModel.maxItemNo.maxMO;
			var path1 = "/reviewModel/orderListOneDay";
			var path2 = "/reviewModel/orderListContinuous";
			var orderListOneDay = jsonmodel.getProperty(path1);
			var orderListContinuous = jsonmodel.getProperty(path2);
			var that = this;

			var moItem = Object.assign({}, drug);

			moItem.type = "MO";
			moItem.Agentid = (moItem.CompType === "A") ? moItem.CompUsed : "";
			// moItem.issueBy = loggedOnUser.FullName;
			moItem.issueBy = loggedOnUser.Name;
			moItem.InfusionItem = [];
			moItem.CreateDate = new Date();
			moItem.CreateTime = this.formatter.formatTimeObjToStrNoSecond(moItem.CreateDate.getTime(), false);
			moItem.date = this.formatter.convertDateToThaiFormat(moItem.CreateDate);
			moItem.time = moItem.CreateTime;
			moItem.editingFlag = false;
			moItem.DocordStatus = "C";
			moItem.IsNew = true;
			moItem.ActiveFlag = "X";
			moItem.Moprint = moItem.Moprint === "020" ? true : false;
			moItem.CaseType = patientInfo.Falar;
			moItem.ContinuousOrd = this.formatter.convertABAPFlagToBoolean(moItem.ContinuousOrd);
			moItem.SolutionFlag = this.formatter.convertABAPFlagToBoolean(moItem.SolutionFlag);
			moItem.DrugName = moItem.Drugname;
			moItem.Moprn = this.formatter.convertABAPFlagToBoolean(moItem.Moprn);
			moItem.Dose = this.formatter.removeInsignificantZero(moItem.Dose);
			moItem.DoseUnitList = [];
			moItem.Ordur = this.formatter.removeInsignificantZero(moItem.Ordur);
			moItem.DateFrom = moItem.AdminStartDate;
			moItem.TimeFrom = this.formatter.formatTimeObjToStrNoSecond(moItem.AdminStartTime.ms);
			moItem.DateTo = moItem.AdminEndDate;
			moItem.TimeTo = this.formatter.formatTimeObjToStrNoSecond(moItem.AdminEndTime.ms);
			moItem.Dispquan = this.formatter.removeInsignificantZero(moItem.Dispquan);
			moItem.DurstrOut = this.formatter.removeInsignificantZero(moItem.DurstrOut);
			moItem.Calcdur = this.formatter.removeInsignificantZero(moItem.Calcdur);
			moItem.Mon = this.formatter.convertABAPFlagToBoolean(moItem.Mon);
			moItem.Tue = this.formatter.convertABAPFlagToBoolean(moItem.Tue);
			moItem.Wed = this.formatter.convertABAPFlagToBoolean(moItem.Wed);
			moItem.Thu = this.formatter.convertABAPFlagToBoolean(moItem.Thu);
			moItem.Fri = this.formatter.convertABAPFlagToBoolean(moItem.Fri);
			moItem.Sat = this.formatter.convertABAPFlagToBoolean(moItem.Sat);
			moItem.Sun = this.formatter.convertABAPFlagToBoolean(moItem.Sun);
			//moItem.Purpose = this.formatter.getPurposeFromOrderType(moItem.Motypid, jsonmodel);
			moItem.Editable = true;
			moItem.color = "none";
			moItem.BolusDose = false;
			moItem.Compound = this.formatter.convertABAPFlagToBoolean(moItem.Compound);
			moItem.DocordType = "DOC";
			moItem.ValidationTime = null;
			if (this.formatter.isModeMRPharmacist(oPatientDetail.MODE)) {
				moItem.DocordType = "PMR";
			} else if (jsonmodel.getProperty("/dischargeMode")) {
				moItem.DocordType = "DIS";
				moItem.Select = true;
			} else if (jsonmodel.getProperty("/medReconcileMode")) {
				moItem.DocordType = "DMR";
			}
			if (mode === "COPY" && this.formatter.isModeMRPharmacist(oPatientDetail.MODE)) {
				moItem.Dispquan = ""; // add this because if found issue qty back-end calculate find start date and error
				moItem.Dispquau = "";
				moItem.PhysicianID = moItem.PhysicianID;
				moItem.PhysicianName = moItem.PhysicianName;
				moItem.issueBy = moItem.PhysicianName;
				moItem.PmdCompliance = true;
				moItem.PmdRemark = (moItem.PmdRemark) ? moItem.PmdRemark : "";
				moItem.PmdEmpRespId = moItem.PhysicianID;
				moItem.PmdEmpRespName = moItem.PhysicianName; //loggedOnUser.Name;
				moItem.PmdDokar = (moItem.PmdDokar) ? moItem.PmdDokar : oPatientDetail.DOKAR;
				moItem.PmdDoknr = (moItem.PmdDoknr) ? moItem.PmdDoknr : oPatientDetail.DOKNR;
				moItem.PmdDoktl = (moItem.PmdDoktl) ? moItem.PmdDoktl : oPatientDetail.DOKTL;
				moItem.PmdDokvr = (moItem.PmdDokvr) ? moItem.PmdDokvr : oPatientDetail.DOKVR;
				moItem.PmdDtid = (moItem.PmdDtid) ? moItem.PmdDtid : oPatientDetail.MODE;
				moItem.PmdLastDate = (moItem.PmdLastDate) ? moItem.PmdLastDate : null;
				moItem.PmdLastTime = (moItem.PmdLastTime) ? this.formatter.formatTimeObjToStrNoSecond(moItem.PmdLastTime.ms) : "00:00";
				moItem.Motypid = "20";
			} else {
				if (this.formatter.isModeMRPharmacist(oPatientDetail.MODE)) {
					moItem.Dispquan = "";
					moItem.Dispquau = "";
					moItem.Motypid = "20";
				}
				moItem.PhysicianID = loggedOnUser.VMA;
				// moItem.PhysicianName = loggedOnUser.FullName;
				moItem.PhysicianName = loggedOnUser.Name;
				// moItem.Strgthdos = ";
			}
			// else if (mode === "COPY" && jsonmodel.getProperty("/medReconcileMode")) {
			// 	moItem.PhysicianID = moItem.PhysicianID;
			// 	moItem.PhysicianName = moItem.PhysicianName;
			// 	moItem.issueBy = moItem.PhysicianName;
			// }

			//Set Infusion
			moItem.InfusionItem = this.fillInfusionList(moItem, infusionList);
			//Change Item Number to New one
			if (mode === "IMPORT") {
				maxMO = maxMO + 1;
				for (var i = 0; i < moItem.InfusionItem.length; i++) {
					moItem.InfusionItem[i].ItemNo = maxMO + "";
					moItem.InfusionItem[i].StdordItem = maxMO + "";
				}
			}

			if (mode === "COPY") { //An infusion order (Order Type = surgery) is imported, the system must be automatically set Cycle as STAT and priority as URGENT
				if (moItem.MsgText && moItem.MsgText === "60") {
					moItem.Moprint = true;
					moItem.CycleCode = "STAT";
					moItem.CycleText = "STAT.";
					moItem.MsgText = "";
					moItem.Ordur = "1";
					moItem.Orduru = "DOS";
					moItem.OrduruDesc = "DOS";
					// moItem.Motypid = "60"; // assign type surgery because don't clear issue qty when copy from surgery
				}
			}

			var bFlagShowDuration = true;
			moItem = this.moCreateTextforDisplayTree(moItem, moItem.InfusionItem, bFlagShowDuration);

			// if (mode === "COPY" && moItem.Motypid === "60") {
			// 	moItem.Motypid = "70"; // assign type inpatient when case copy and surgery order
			// }

			var oNewStartDate = null;
			var oNewEndDate = null;
			if (moItem.Orduru === "DOS") {
				oNewStartDate = that.formatter.formatDatefromDateTime(moItem.DateFrom, moItem.TimeFrom);
				oNewEndDate = that.formatter.formatDatefromDateTime(moItem.DateTo, moItem.TimeTo);
			} else {
				oNewStartDate = moItem.DateFrom;
				oNewEndDate = moItem.DateTo;
			}
			var iIndex = 0;
			var aOrderType = jsonmodel.getProperty("/cacheAllMOOrderType");
			if (!this.formatter.isContinuousMO(moItem.Orduru, moItem.Ordur, oNewStartDate, oNewEndDate) || jsonmodel.getProperty(
					"/dischargeMode")) { //One day
				if (mode === "IMPORT") {
					moItem.ItemNo = maxMO + "";
				}
				// moItem.ItemNo = maxMO + ""; // move into logic import only
				moItem.ContinuousOrd = false;
				moItem.DischargeOrd = "";
				if (jsonmodel.getProperty("/dischargeMode")) {
					moItem.DischargeOrd = "X";
					moItem.Motypid = "45";
				}
				for (iIndex = 0; iIndex < aOrderType.length; iIndex++) {
					if (moItem.Motypid === aOrderType[iIndex].Motypid) {
						moItem.Motype = aOrderType[iIndex].Motyp;
						break;
					}
				}
				moItem.Purpose = this.formatter.getPurposeFromOrderType(moItem.Motypid, jsonmodel);

				if (mode === "COPY") {
					this.getDrugDetailforOrderMed(moItem, function(oDataResponse, oResponse) {
						if (jsonmodel.getProperty("/dischargeMode") && ((moItem.MsgText && moItem.MsgText === "70") || (moItem.MsgText && moItem.MsgText ===
								"20"))) {
							moItem.Dispquanu = oDataResponse.Dispquanu;
						}
						moItem.DrugCat = oDataResponse.Medgroup;
						moItem.DrugInactiveInd = oDataResponse.DrugInactiveInd;
						moItem.BaseUnit = oDataResponse.BaseUnit; // drug info	
						moItem.DoseUnitList = oDataResponse.DosageUnitSet.results;
						moItem.DurationUnitList = oDataResponse.InfusionFRateDurUnitSet.results;
						moItem.FlowrateADRate = oDataResponse.InfusionFRateADRateSet.results;
						for (i = 0; i < oDataResponse.DosageUnitSet.results.length; i++) {
							if (oDataResponse.DosageUnitSet.results[i].Unit === oDataResponse.Unit && oDataResponse.DosageUnitSet.results[i].Agentid ===
								oDataResponse.Agentid) {
								moItem.DoseUnitDesc = oDataResponse.DosageUnitSet.results[i].UnitComp;
								var iOwnQuant = 0;
								if (!isNaN(parseFloat(oDataResponse.DosageUnitSet.results[i].Quant))) {
									iOwnQuant = parseFloat(oDataResponse.DosageUnitSet.results[i].Quant);
								}
								moItem.OwnQuant = iOwnQuant;
								break;
							}
						}
						var aUOMList = jsonmodel.getProperty("/UOMTempListForCopy");
						if (!aUOMList) {
							aUOMList = [];
						}
						if (oDataResponse.InfusionDoseUnitSet &&
							oDataResponse.InfusionDoseUnitSet.results && oDataResponse.InfusionDoseUnitSet.results.length > 0) {
							aUOMList = aUOMList.concat(oDataResponse.InfusionDoseUnitSet.results);
						}
						for (i = 0; i < moItem.InfusionItem.length; i++) {
							moItem.InfusionItem[i].UOMList = [];
							for (var j = 0; j < aUOMList.length; j++) {
								if (moItem.InfusionItem[i].Drugid === aUOMList[j].Drugid) {
									moItem.InfusionItem[i].UOMList.push(aUOMList[j]);
								}
							}
						}
						// for (var j = 0; j < oDataResponse.InfusionDoseUnitSet.results.length; j++) {
						// 	if (moItem.InfusionItem[i].Drugid === oDataResponse.InfusionDoseUnitSet.results[j].Drugid) {
						// 		moItem.InfusionItem[i].UOMList.push(oDataResponse.InfusionDoseUnitSet.results[j]);
						// 	}
						// }
						var oDrug = $.extend({}, moItem);
						that.onMultipleMOCalInfusionWithCallback(oDrug, false, function(oDrugResponse) {
							moItem.InfusionItem = oDrug.InfusionItem;
						}, function(oError) {});
						moItem = that.setMatrixforMOFields(moItem);
						reviewModel.editMOList.unshift(moItem);
						jsonmodel.refresh(true);
						that.setAppNotBusy();
					}, function(oError) {
						// cannot get drug info
					});

				} else {
					orderListOneDay.push(moItem);
				}

				// orderListOneDay.push(moItem);
			} else { //Continuous
				moItem.ContinuousOrd = true;
				moItem.AdminPeriod = this.formatter.formatShortDateLocal(moItem.DateFrom);
				if (moItem.DateFrom !== null) {
					moItem.AdminPeriod = moItem.AdminPeriod + " - " + this.formatter.formatShortDateLocal(moItem.DateTo);
				}
				if (mode === "IMPORT") {
					moItem.ItemNo = maxMO + "";
				}
				// moItem.ItemNo = maxMO + ""; // move into logic import only
				moItem.Purpose = this.formatter.getPurposeFromOrderType(moItem.Motypid, jsonmodel);
				if (this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
					moItem.Motypid = "20";
					moItem.DateFrom = null;
					moItem.TimeFrom = "";
					var timeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
						pattern: "HH:mm:ss"
					});
					moItem.DateTo = new Date();
					moItem.TimeTo = timeFormat.format(new Date(moItem.DateTo.getTime()));
				}
				for (iIndex = 0; iIndex < aOrderType.length; iIndex++) {
					if (moItem.Motypid === aOrderType[iIndex].Motypid) {
						moItem.Motype = aOrderType[iIndex].Motyp;
						break;
					}
				}

				if (mode === "COPY") {
					this.getDrugDetailforOrderMed(moItem, function(oDataResponse, oResponse) {
						if (moItem.MsgText && moItem.MsgText === "20") {
							moItem.Dispquanu = oDataResponse.Dispquanu;
						}
						moItem.DrugCat = oDataResponse.Medgroup;
						moItem.DrugInactiveInd = oDataResponse.DrugInactiveInd;
						moItem.BaseUnit = oDataResponse.BaseUnit; // drug info	
						moItem.DoseUnitList = oDataResponse.DosageUnitSet.results;
						moItem.DurationUnitList = oDataResponse.InfusionFRateDurUnitSet.results;
						moItem.FlowrateADRate = oDataResponse.InfusionFRateADRateSet.results;
						for (i = 0; i < oDataResponse.DosageUnitSet.results.length; i++) {
							if (oDataResponse.DosageUnitSet.results[i].Unit === oDataResponse.Unit && oDataResponse.DosageUnitSet.results[i].Agentid ===
								oDataResponse.Agentid) {
								moItem.DoseUnitDesc = oDataResponse.DosageUnitSet.results[i].UnitComp;
								var iOwnQuant = 0;
								if (!isNaN(parseFloat(oDataResponse.DosageUnitSet.results[i].Quant))) {
									iOwnQuant = parseFloat(oDataResponse.DosageUnitSet.results[i].Quant);
								}
								moItem.OwnQuant = iOwnQuant;
								break;
							}
						}
						var aUOMList = jsonmodel.getProperty("/UOMTempListForCopy");
						if (!aUOMList) {
							aUOMList = [];
						}
						if (oDataResponse.InfusionDoseUnitSet && oDataResponse.InfusionDoseUnitSet.results &&
							oDataResponse.InfusionDoseUnitSet.results.length > 0) {
							aUOMList = aUOMList.concat(oDataResponse.InfusionDoseUnitSet.results);
						}
						for (i = 0; i < moItem.InfusionItem.length; i++) {
							moItem.InfusionItem[i].UOMList = [];
							for (var j = 0; j < aUOMList.length; j++) {
								if (moItem.InfusionItem[i].Drugid === aUOMList[j].Drugid) {
									moItem.InfusionItem[i].UOMList.push(aUOMList[j]);
								}
							}
						}
						// for (var j = 0; j < oDataResponse.InfusionDoseUnitSet.results.length; j++) {
						// 	if (moItem.InfusionItem[i].Drugid === oDataResponse.InfusionDoseUnitSet.results[j].Drugid) {
						// 		moItem.InfusionItem[i].UOMList.push(oDataResponse.InfusionDoseUnitSet.results[j]);
						// 	}
						// }
						var oDrug = $.extend({}, moItem);
						that.onMultipleMOCalInfusionWithCallback(oDrug, false, function(oDrugResponse) {
							moItem.InfusionItem = oDrug.InfusionItem;
						}, function(oError) {});
						moItem = that.setMatrixforMOFields(moItem);
						reviewModel.editMOList.unshift(moItem);
						jsonmodel.refresh(true);
						that.setAppNotBusy();
					}, function(oError) {
						// cannot get drug info
					});
				} else {
					orderListContinuous.push(moItem);
				}

				// orderListContinuous.push(moItem);
			}

			reviewModel.maxItemNo.maxMO = maxMO;
			jsonmodel.refresh(true);
		},

		fillInfusionList: function(moItem, infusionList) {

			var infusionArray = [];
			if (infusionList !== undefined) {
				for (var i = 0; i < infusionList.length; i++) {
					if (parseInt(moItem.ItemNo) === parseInt(infusionList[i].ItemNo)) {
						var infusionItem = Object.assign({}, infusionList[i]);
						infusionItem.ActiveIngre = infusionItem.Drugtyp === "2" ? true : false;
						infusionItem.Solution = infusionItem.Drugtyp === "3" ? true : false;
						infusionItem.Recquan = this.formatter.removeInsignificantZero(infusionItem.Recquan);
						infusionItem.RecquanVS = "None";
						infusionItem.FinalDose = this.formatter.removeInsignificantZero(infusionItem.FinalDose);
						infusionItem.UOMSelectedKey = infusionItem.Recquanu;

						if (!infusionItem.UOMList) {
							infusionItem.UOMList = [];
						}
						//infusionItem.UOMList = [];
						infusionArray.push(infusionItem);
					}
				}
			}

			return infusionArray;
		},

		//Start of Copy order dialogue button	
		onOpenCopyOrder: function(oEvent) {

			this.getCopyData("MO");

			if (!this._oAddMultipleOrderDialog) {
				// load asynchronous XML fragment
				var oView = this.getView();
				var that = this;
				Fragment.load({
					id: oView.getId(),
					name: "com.siph.orderset.entry.view.orderreview.CopyOrderDialog",
					controller: this
				}).then(function(oDialog) {
					// connect dialog to the root view of this component (models, lifecycle)
					that._oAddMultipleOrderDialog = oDialog;
					oView.addDependent(oDialog);
				});
			}
		},

		getOrderSetMasterList: function(newOpenDialog) {
			var that = this;
			var jsonmodel = this.getModel("jsonmodel");
			var patientObj = jsonmodel.getProperty("/patientDetail");

			if (newOpenDialog) {
				var headerModel = {
					OrdersetName: "TEST",
					OrdersetDesc: "TEST",
					OrdersetVersion: "TEST",
					Visible: false
				};

				jsonmodel.setProperty("/orderSetMasterDetail", headerModel);
				jsonmodel.setProperty("/createModel/rootCO", []);
				jsonmodel.setProperty("/createModel/rootMO", []);
				jsonmodel.setProperty("/createModel/rootPO", []);
				jsonmodel.refresh();
			}

			//Set List Binding
			var oFilters = [];
			var filterOU = patientObj.TREAOU;
			var filterDeptOU = patientObj.DEPTOU;

			oFilters.push(new sap.ui.model.Filter("TreatOU", sap.ui.model.FilterOperator.EQ, filterOU));
			oFilters.push(new sap.ui.model.Filter("DeptOU", sap.ui.model.FilterOperator.EQ, filterDeptOU));

			var searchField = sap.ui.getCore().byId("importStdSearchField");
			var searchStr = searchField.getValue();

			var oList = sap.ui.getCore().byId("masterList");
			var Path = "/OrderSetHeaderSet";
			var oDataModel = this.getModel();
			this.setAppBusy();
			oDataModel.read(Path, {
				filters: oFilters,
				urlParameters: {
					search: searchStr
				},
				success: function(oData, response) {

					var tree = that.buildOrderSetHeaderTree(oData);

					var itemTemplate = new sap.m.StandardTreeItem({
						title: '{title}',
						icon: "{icon}",
						type: "Active"
					});

					var oModel = new sap.ui.model.json.JSONModel();
					oModel.setData({
						OrderSetMasterList: tree
					});
					oList.setModel(oModel);
					oList.bindItems("/OrderSetMasterList", itemTemplate);
					oList.expandToLevel(3);

					that.setAppNotBusy();

				},
				error: function(oError) {

				}
			});

			this._oImportStdOrdDialog.open();
		},

		//Start of on item press
		onItemPress: function(oControlEvent) {
			sap.ui.controller("com.siph.orderset.entry.controller.Master").onItemPress(oControlEvent, this);

		},

		onSegmentSelect: function(oControlEvent) {
			var oView = sap.ui.getCore().byId("detailPageId");
			var key = oControlEvent.getSource().getId();
			key = key.substring(key.lastIndexOf("segment") + 7);
			if (key === "TOP") {
				oView.scrollTo(0, 2);
			} else {
				var path = "TreeTable" + key;
				var panelPath = key + "Panel";
				var oTable = sap.ui.core.Fragment.byId("ImportStandingOrderDetails", path);
				//this.getView().byId(path);
				//oTable.focus();
				sap.ui.core.Fragment.byId("ImportStandingOrderDetails", panelPath).setExpanded(true);
				oView.scrollToElement(oTable, 500);
			}
		},

		onCollapseAll: function(oControlEvent) {
			sap.ui.controller("com.siph.orderset.entry.controller.Detail").onCollapseAll(oControlEvent, this);

		},

		onExpandAll: function(oControlEvent) {
			sap.ui.controller("com.siph.orderset.entry.controller.Detail").onExpandAll(oControlEvent, this);
		},

		onImportOrderSet: function(oControlEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			this._fillSequence();
			this._convertLocalJsonToOdataObject(jsonmodel.getProperty("/createModel"), jsonmodel);
			this.onValidateImportDuplicateData(jsonmodel);
			jsonmodel.refresh();

			this.closeImportStdOrdDialog();
		},

		_fillSequence: function() {
			var jsonmodel = this.getModel("jsonmodel");
			var createObj = jsonmodel.getProperty("/createModel");

			this._recursiveFillSequence(createObj.rootCO, 1);
			this._recursiveFillSequence(createObj.rootMO, 1);
			this._recursiveFillSequence(createObj.rootPO, 1);
		},

		_recursiveFillSequence: function(startNode, startSeq) {
			var seq = startSeq;
			if (startNode.children !== undefined) {
				for (var i = 0; i < startNode.children.length; i++) {
					var currentObject = startNode.children[i];
					startNode.children[i].Seq = seq;
					seq++;
					if (currentObject.isFolder) {
						seq = this._recursiveFillSequence(startNode.children[i], seq);
					}
				}
			}
			return seq;
		},
		_convertLocalJsonToOdataObject: function(createObj, jsonmodel) {
			this._addFolderToPostData(jsonmodel, createObj.rootPO, "PO");
			this._addFolderToPostData(jsonmodel, createObj.rootCO, "CO");
			this._addFolderToPostData(jsonmodel, createObj.rootMO, "MO");

		},

		_addFolderToPostData: function(jsonmodel, node, orderType) {
			for (var i = 0; i < node.children.length; i++) {
				var object = node.children[i];
				if (object.isFolder) {
					for (var index = 0; index < object.children.length; index++) {
						var oModel = {};
						if (object.children[index].continuous === true && object.children[index].triCBState === "Checked") {
							object.children[index].Type = orderType;
							oModel = object.children[index];
							jsonmodel.oData.reviewModel.newListContinuous.push(oModel);
						} else if (object.children[index].continuous === false && object.children[index].triCBState === "Checked") {
							object.children[index].Type = orderType;
							oModel = object.children[index];
							jsonmodel.oData.reviewModel.newListOneDay.push(oModel);
						} else if (object.children[index].ContinuousOrd === true && object.children[index].triCBState === "Checked") {
							object.children[index].Type = orderType;
							oModel = object.children[index];
							jsonmodel.oData.reviewModel.newListContinuous.push(oModel);
						} else if (object.children[index].ContinuousOrd === false && object.children[index].triCBState === "Checked") {
							object.children[index].Type = orderType;
							oModel = object.children[index];
							jsonmodel.oData.reviewModel.newListOneDay.push(oModel);
						}
					}
				} else if (object.isFolder === false) {
					var oModel = {};

					if (object.continuous === true && object.triCBState === "Checked") {
						object.Type = orderType;
						oModel = object;
						jsonmodel.oData.reviewModel.newListContinuous.push(oModel);
					} else if (object.continuous === false && object.triCBState === "Checked") {
						object.Type = orderType;
						oModel = object;
						jsonmodel.oData.reviewModel.newListOneDay.push(oModel);
					} else if (object.ContinuousOrd === true && object.triCBState === "Checked") {
						object.Type = orderType;
						oModel = object;
						jsonmodel.oData.reviewModel.newListContinuous.push(oModel);
					} else if (object.ContinuousOrd === false && object.triCBState === "Checked") {
						object.Type = orderType;
						oModel = object;
						jsonmodel.oData.reviewModel.newListOneDay.push(oModel);
					}
				}
				// 				jsonmodel.oData.reviewModel.nextItemNo++;
			}
			return jsonmodel;
		},

		onValidateImportDuplicateData: function(jsonmodel) {

			var objectCopy = JSON.parse(JSON.stringify(jsonmodel.oData));
			jsonmodel.oData.reviewModel.newListOneDay = [];
			jsonmodel.oData.reviewModel.newListContinuous = [];

			$.each(objectCopy.reviewModel.newListOneDay, function(i, e) {
				var matchingItems = $.grep(jsonmodel.oData.reviewModel.newListOneDay, function(item) {
					return item.OrdersetId === e.OrdersetId && item.itemNo === e.itemNo;

				});

				if (matchingItems.length === 0) {
					jsonmodel.oData.reviewModel.newListOneDay.push(e);
					jsonmodel.oData.reviewModel.nextItemNo++;
				}
			});

			$.each(objectCopy.reviewModel.newListContinuous, function(i, e) {
				var matchingItems = $.grep(jsonmodel.oData.reviewModel.newListContinuous, function(item) {
					return item.OrdersetId === e.OrdersetId && item.itemNo === e.itemNo;
				});

				if (matchingItems.length === 0) {
					jsonmodel.oData.reviewModel.newListContinuous.push(e);
					jsonmodel.oData.reviewModel.nextItemNo++;
				}
			});
		},

		_onTCBSelect: function(oControlEvent) {
			sap.ui.getCore().zIsDirty = true;
			var currentJsonModel = oControlEvent.getSource()._getPropertiesToPropagate().oBindingContexts.jsonmodel;
			var currentObject = currentJsonModel.getObject();

			if (currentObject.isFolder) { //If node = folder, then check/uncheck all children
				for (var i = 0; i < currentObject.children.length; i++) {
					if (!currentObject.children[i].mandatory) {
						currentObject.children[i].triCBState = currentObject.triCBState;
					}
				}
			} else { // Item Node
				// Find Folder Node if exist
				var count = (currentJsonModel.sPath.match(/children/g) || []).length;
				if (count === 1) { //At top level
					//Do nothing
				} else if (count > 1) { //Under some folder
					// Get parent folder
					var currentPath = currentJsonModel.sPath;
					var lastIndex = currentPath.lastIndexOf("/children");
					var currentIndex = currentPath.substring(lastIndex + 10);
					var parentPath = currentPath.slice(0, lastIndex);
					var parentObj = this.getModel("jsonmodel").getProperty(parentPath);

					if (parentObj.cardinality === "S") {
						for (var j = 0; j < parentObj.children.length; j++) {
							if (j !== currentIndex && parentObj.children[j].mandatory === true && currentObject.triCBState === "Checked") {
								this.dialogErrorMessage(
									"Unable to select the order item.\nThere must have only one selected order item", "Validation Error",
									false);
								currentObject.triCBState = "Unchecked";
								return;
							}
						}
						for (var k = 0; k < parentObj.children.length; k++) {
							if (k != currentIndex && currentObject.triCBState === "Checked") {
								parentObj.children[k].triCBState = "Unchecked";
							}
						}
					} else if (parentObj.cardinality === "M") {
						parentObj.triCBState = this.formatter.getFolderTriState(parentObj);
					}
				}
			}
		},

		//Multiple Add Dialog part ------------------ Start
		onImportMultipleDialog: function() {
			var jsonmodel = this.getModel("jsonmodel");
			var dialogImportObject = jsonmodel.getProperty("/AddMultipleDialogData");
			var reviewModel = jsonmodel.getProperty("/reviewModel");

			//Call Common Validate
			if (this.validateMultipleDialogBeforeImport()) {
				this.closeAddMultipleOrderDialog();

				//Your page specific import logic
				//MO
				for (var i = 0; i < dialogImportObject.moList.length; i++) {
					var moItem = dialogImportObject.moList[i];

					//Infusion
					var filterInfArray = jQuery.grep(dialogImportObject.infusionCreate, function(data) {
						return parseInt(data.ItemNo) === parseInt(moItem.ItemNo);
					});
					for (var j = 0; j < filterInfArray.length; j++) {
						filterInfArray[j].ItemNo = reviewModel.nextItemNo;
						reviewModel.newListInfusion.push(filterInfArray[j]);
					}

					moItem.ItemNo = reviewModel.nextItemNo;

					if (moItem.ContinuousOrd) {
						reviewModel.newListContinuous.push(moItem);
					} else {
						reviewModel.newListOneDay.push(moItem);
					}
					reviewModel.nextItemNo++;
				}
				//CO
				for (var i = 0; i < dialogImportObject.coList.length; i++) {
					var coItem = dialogImportObject.coList[i];

					coItem.ItemNo = reviewModel.nextItemNo;

					if (coItem.ContinuousOrd) {
						reviewModel.newListContinuous.push(coItem);
					} else {
						reviewModel.newListOneDay.push(coItem);
					}
					reviewModel.nextItemNo++;
				}
				jsonmodel.refresh();
			}

		},

		fnOnReviewOrderModePress: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var sText = "";
			var bFlagOneDay = true;
			var bFlagCont = true;
			var sBtnID = oEvent.getParameters().id;
			if (oEvent.getParameter("pressed")) {
				// do this logic when user click review order mode
				sText = this.getResourceBundle().getText("errorBeforeReviewOrder");
				if (reviewModel.editMOList.length > 0) {
					this.fnOpenErrorDialog(sText);
					oEvent.getSource().setPressed(false);
					return;
				}
				bFlagOneDay = this.fnCheckHasNewOrDelete(reviewModel.orderListOneDay, -1);
				if (!bFlagOneDay) {
					// this.onOpenCancelDialog(btnID);
					// popup alert can't pass
					this.fnOpenErrorDialog(sText);
					oEvent.getSource().setPressed(false);
					return;
				}
				bFlagCont = this.fnCheckHasNewOrDelete(reviewModel.orderListContinuous, -1);
				if (!bFlagCont) {
					// this.onOpenCancelDialog(btnID);
					// popup alert can't pass
					this.fnOpenErrorDialog(sText);
					oEvent.getSource().setPressed(false);
					return;
				}
				var bMedReconcileMode = jsonmodel.getProperty("/medReconcileMode");
				if (bMedReconcileMode) {
					jsonmodel.setProperty("/medReconcileMode", false);
				}
				this.fnOpenReviewOrder(sBtnID, "MO");
			} else {
				sText = this.getResourceBundle().getText("errorFromDischarge");
				if (reviewModel.editMOList.length > 0 || reviewModel.editPOList.length > 0) {
					this.fnOpenErrorDialog(sText);
					oEvent.getSource().setPressed(true);
					return;
				}
				bFlagOneDay = this.fnCheckHasNewOrDelete(reviewModel.orderListOneDay, -1);
				if (!bFlagOneDay) {
					// this.onOpenCancelDialog(btnID);
					// popup alert can't pass
					this.fnOpenErrorDialog(sText);
					oEvent.getSource().setPressed(true);
					return;
				}
				bFlagCont = this.fnCheckHasNewOrDelete(reviewModel.orderListContinuous, -1);
				if (!bFlagCont) {
					// this.onOpenCancelDialog(btnID);
					// popup alert can't pass
					this.fnOpenErrorDialog(sText);
					oEvent.getSource().setPressed(true);
					return;
				}
				this.fnCloseReviewOrder();
			}
		},

		fnOpenReviewOrder: function(btnID, sType) {
			this.fillBGColor();
			var oJSONModel = this.getModel("jsonmodel");
			var oReviewModel = oJSONModel.getProperty("/reviewModel");
			this.byId("headerTitle").setText("Review Order");
			this.byId("OneDayBtn").setVisible(false);
			this.byId("ContBtn").setVisible(false);
			this.byId("CopyBtn").setVisible(true);
			this.byId("DischargeNewOrderBtn").setVisible(false);
			this.byId("DischargeCopyOrderMO").setPressed(false);
			this.byId("DischargeCopyOrderMO").setVisible(false);
			this.byId("DischargeAllMed").setVisible(false);
			this.byId("DischargeMyMed").setVisible(false);
			this.byId("DischargeOrder").setPressed(false);
			this.byId("sIdMRReview").setPressed(false);
			this.byId("sIdMRReview").setVisible(false);
			this.byId("DischargeOrder").setVisible(false);
			this.clearAllSections();
			this.clearEditMultipleItem();
			this.byId("leftMenu").setVisible(true);
			oReviewModel.sectionMode = "ReviewMode";
			oReviewModel.sectionType = "New Order";
			oReviewModel.ContinuousOrd = true;
			oReviewModel.editOrderFlag = false;
			this.fnFilterDataforReviewOrder();
			this.setPOCOMOToggleButtonEnable(true);
			this.getView().byId("sIdNewOrderBtn").setPressed(true);
			this.getView().byId("CopyBtn").setPressed(false);
			this.fnNewReviewOrder(btnID, sType);
		},

		fnCloseReviewOrder: function() {
			this.fillBGColor();
			var oJSONModel = this.getModel("jsonmodel");
			var oReviewModel = oJSONModel.getProperty("/reviewModel");
			this.byId("headerTitle").setText("New Order");
			this.byId("OneDayBtn").setVisible(true);
			this.byId("ContBtn").setVisible(true);
			this.byId("CopyBtn").setVisible(true);
			this.byId("sIdMRReview").setVisible(true);
			this.byId("DischargeOrder").setVisible(true);
			// this.byId("sIdNewOrderBtn").setVisible(false);
			this.clearAllSections();
			this.clearEditMultipleItem();
			this.byId("leftMenu").setVisible(false);
			oReviewModel.sectionMode = "";
			oReviewModel.sectionType = "";
			oReviewModel.editOrderFlag = false;
			oJSONModel.setProperty("/reviewOrderMode", false);
			var aContTable = $.extend([], oJSONModel.getProperty("/reviewModel/orderListContinuous"));
			// for (var i = 0; i < aContTable.length; i++) {
			// 	if (aContTable[i].IsNew) {
			// 		aContTable.splice(i, 1);
			// 	}
			// }
			for (var i = aContTable.length - 1; i >= 0; i--) {
				if (aContTable[i].IsNew) {
					aContTable.splice(i, 1);
				}
			}
			oJSONModel.setProperty("/reviewModel/orderListOneDay", oJSONModel.getProperty("/reviewModel/cacheOrderListOneDay"));
			oJSONModel.setProperty("/reviewModel/orderListContinuous", aContTable);
			// oJSONModel.setProperty("/reviewModel/orderListContinuous", oJSONModel.getProperty("/reviewModel/cacheOrderListContinuous"));
			oJSONModel.refresh();
			oJSONModel.setProperty("/1stLoadOrdDays", "1");
			this.byId("listPeriod").setSelectedKey(oJSONModel.getProperty("/1stLoadOrdDays"));
			this.fnFilterPeriodChange();
			this.byId("listPeriod").setEnabled(true);
			this.byId("showInactiveCheckBox").setVisible(true);
			this.byId("showInactiveCheckBox").setEnabled(true);
			var filterArray = [];
			if (!this.byId("showInactiveCheckBox").getSelected()) {
				filterArray.push(new sap.ui.model.Filter("ActiveFlag", sap.ui.model.FilterOperator.EQ, "X"));
			}
			this.byId("ContTable").getBinding("rows").filter(filterArray);
		},

		fnFilterDataforReviewOrder: function() {
			this.byId("listPeriod").setSelectedKey("9999");
			this.byId("listPeriod").setEnabled(false);
			var that = this;
			var oNowDate = new Date();
			oNowDate.setHours(0, 0, 0, 0);
			this.fnFilterPeriodChange(function() {
				var jsonmodel = that.getModel("jsonmodel");
				var aRevTable = $.extend([], jsonmodel.getProperty("/reviewModel/orderListContinuous"));

				for (var i = aRevTable.length - 1; i >= 0; i--) {
					if (aRevTable[i].ValidDateTo) {
						aRevTable[i].ValidDateTo.setHours(0, 0, 0, 0);
					}
					if (aRevTable[i].type === "MO" && (aRevTable[i].Mosid < "200" || (aRevTable[i].ValidDateTo && oNowDate > aRevTable[i].ValidDateTo))) {
						// if (aRevTable[i].type === "MO" && aRevTable[i].Mosid < "200") {
						aRevTable.splice(i, 1);
					} else if ((aRevTable[i].type === "PO" && aRevTable[i].PorderStatus !== "REL") ||
						(aRevTable[i].type === "PO" && aRevTable[i].PorderStatus === "REL" && aRevTable[i].ActiveFlag === "")
						/* zatosabap04 */
						|| aRevTable[i].type === "PO" && aRevTable[i].IsOff === "X"
					) {
						aRevTable.splice(i, 1);
					}
				}

				var aListOneDay = jsonmodel.getProperty("/reviewModel/orderListOneDay");
				for (i = aListOneDay.length - 1; i >= 0; i--) {
					if (!aListOneDay[i].IsNew) {
						aListOneDay.splice(i, 1);
					}
				}

				// jsonmodel.setProperty("/reviewModel/orderListOneDay", []);
				jsonmodel.setProperty("/reviewModel/cacheOrderListOneDay", jsonmodel.getProperty("/reviewModel/orderListOneDay"));
				jsonmodel.setProperty("/reviewModel/cacheOrderListContinuous", jsonmodel.getProperty("/reviewModel/orderListContinuous"));
				jsonmodel.setProperty("/reviewModel/orderListOneDay", aListOneDay);
				jsonmodel.setProperty("/reviewModel/orderListContinuous", aRevTable);
				jsonmodel.refresh();

				var filterArray = [];
				// filterArray.push(new sap.ui.model.Filter("type", sap.ui.model.FilterOperator.EQ, "MO"));
				// filterArray.push(new sap.ui.model.Filter("type", sap.ui.model.FilterOperator.EQ, "PO"));
				// filterArray.push(new sap.ui.model.Filter("type", sap.ui.model.FilterOperator.EQ, "CO"));
				filterArray.push(new sap.ui.model.Filter("ActiveFlag", sap.ui.model.FilterOperator.EQ, "X"));
				that.byId("ContTable").getBinding("rows").filter(filterArray);
			}, function() {
				// handle in case can't load data
			});

			this.byId("showInactiveCheckBox").setVisible(false);
			this.byId("showInactiveCheckBox").setEnabled(false);
		},

		fnOnNewReviewOrderPress: function(oEvent) {
			this.fnNewReviewOrder(oEvent, "MO");
		},

		fnNewReviewOrder: function(sBtnID, sType) {
			if (typeof(sBtnID) === "object" && sBtnID.getSource() && sBtnID.getSource().getPressed() === false) {
				sBtnID.getSource().setPressed(true);
				return;
			}
			// var oJSONModel = this.getModel("jsonmodel");
			this.fnAdjustVisibleRowcount();

			this.setPOCOMOToggleButtonEnable(true);
			this.getView().byId("CopyBtn").setPressed(false);
			if (sType === "MO") {
				this._loadSection("moSectionTarget");
			} else if (sType === "PO") {
				this._loadSection("poSectionTarget");
			}
		},

		fnAdjustVisibleRowcount: function() {
			var oJSONModel = this.getModel("jsonmodel");
			var oReviewModel = oJSONModel.getProperty("/reviewModel");
			var sKeyLayout = this.getView().byId("sIdLayout").getSelectedKey();
			var oFullHD = oJSONModel.getProperty("/FullHD");
			var iWidth = $(window).width();
			if (sKeyLayout === "lower") {
				if (iWidth >= oFullHD.width) {
					oReviewModel.visibleRowCount = oFullHD.LowerVisibleRowCount.max;
				} else {
					oReviewModel.visibleRowCount = oFullHD.LowerVisibleRowCount.min;
				}
			} else {
				if (iWidth >= oFullHD.width) {
					oReviewModel.visibleRowCount = oFullHD.VisibleRowCount.max;
				} else {
					oReviewModel.visibleRowCount = oFullHD.VisibleRowCount.min;
				}
			}
		},

		//Multiple Add Dialog part ------------------ End
		onReviewActiveOrder: function() {
			//this.getRouter().navTo("reviewNewOrder");

			// var jsonmodel = this.getModel("jsonmodel");
			// var oDataModel = this.getModel();
			//Validations
			var errorFound = this.onValidateBeforeReview();
			if (errorFound) {
				//this.focusNewRow(jsonmodel.getProperty("/createModel/errorRow"));
				//jsonmodel.refresh();
				return;
			} else {

				var jsonmodel = this.getModel("jsonmodel");
				var aRevTable = $.extend([], jsonmodel.getProperty("/reviewModel/orderListContinuous"));

				for (var i = aRevTable.length - 1; i >= 0; i--) {

					if (aRevTable[i].type === "MO" && aRevTable[i].Mosid < "200") {
						aRevTable.splice(i, 1);
					} else if (aRevTable[i].type === "PO" && aRevTable[i].PorderStatus !== "REL") {
						aRevTable.splice(i, 1);
					} else {
						aRevTable[i].sel = true;
					}
				}

				jsonmodel.setProperty("/reviewModel/RevList", aRevTable);

				if (!this._oReviewActiveOrderDialog) {
					this._oReviewActiveOrderDialog = sap.ui.xmlfragment("com.siph.orderset.entry.view.orderreview.ReviewActiveOrderDialog", this);
					this.getView().addDependent(this._oReviewActiveOrderDialog);
					this._oReviewActiveOrderDialog.setEscapeHandler(this.closeReviewActiveOrderDialog.bind(this));
					this._oReviewActiveOrderDialog.addStyleClass("sapUiSizeCompact");
				}
				this._oReviewActiveOrderDialog.open();

				var filterArray = [];

				filterArray.push(new sap.ui.model.Filter("type", sap.ui.model.FilterOperator.EQ, "MO"));
				filterArray.push(new sap.ui.model.Filter("type", sap.ui.model.FilterOperator.EQ, "PO"));
				filterArray.push(new sap.ui.model.Filter("type", sap.ui.model.FilterOperator.EQ, "CO"));
				filterArray.push(new sap.ui.model.Filter("ActiveFlag", sap.ui.model.FilterOperator.EQ, "X"));
				sap.ui.getCore().byId("RevTable").getBinding("rows").filter(filterArray);

			}
		},

		onRevOrderDeSelectAll: function() {
			var jsonmodel = this.getModel("jsonmodel");
			var aRevTable = $.extend([], jsonmodel.getProperty("/reviewModel/RevList"));

			for (var i = 0; i < aRevTable.length; i++) {
				aRevTable[i].sel = false;
				// aRevTable[i].isOff = true;
			}

			jsonmodel.setProperty("/reviewModel/RevList", aRevTable);
		},

		onRevOrderSelectAll: function() {
			var jsonmodel = this.getModel("jsonmodel");
			var aRevTable = $.extend([], jsonmodel.getProperty("/reviewModel/RevList"));

			for (var i = 0; i < aRevTable.length; i++) {
				aRevTable[i].sel = true;
				// aRevTable[i].isOff = false;
			}

			jsonmodel.setProperty("/reviewModel/RevList", aRevTable);
		},

		onDeleteItem: function(oControlEvent) {
			var fullPath = oControlEvent.getSource().oPropagatedProperties.oBindingContexts.jsonmodel.getPath();
			var jsonmodel = this.getModel("jsonmodel");
			var cutIndex = fullPath.lastIndexOf("/");
			var arrayPath = fullPath.slice(0, cutIndex);
			var arrayIndex = fullPath.slice(cutIndex + 1);
			var arrayObject = jsonmodel.getObject(arrayPath);
			var itemNo = arrayObject[arrayIndex].ItemNo;
			var type = arrayObject[arrayIndex].Type;
			var that = this;

			var dialog = new sap.m.Dialog({
				title: 'Warning',
				type: 'Message',
				content: new sap.m.Text({
					text: 'Do you want to delete this item?'
				}),
				beginButton: new sap.m.Button({
					text: 'Confirm',
					press: function() {

						arrayObject.splice(arrayIndex, 1);

						if (type === "MO") {
							var path = "/reviewModel/newListInfusion";
							var infData = jsonmodel.getProperty(path);
							var infDataTemp = infData;
							for (var i = infData.length; i--;) {
								if (parseInt(infData[i].ItemNo) === parseInt(itemNo)) {
									infDataTemp.splice(i, 1);
								}
							}
							jsonmodel.setProperty(path, infDataTemp);
						}

						jsonmodel.refresh();
						that.fillBGColor();
						//that.attachTableScrollEventToSetColor();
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

		onEditSingleItem: function(oControlEvent) {
			this.saveSelectedDataForSingle(oControlEvent);
			var rowObject = this.getModel("jsonmodel").getObject(this.savedPathSingleDialog);

			if (rowObject.Type === "MO") {
				//Please implement here
			} else if (rowObject.Type === "CO") {
				this.openSingleCOEdit(rowObject);
			} else if (rowObject.Type === "PO") {
				//Please implement here
			}

		},

		_onCopyTabSelect: function(oEvent) {

		},

		fillInfusionForCopy: function(Infusion, infOdata) {

			for (var i = 0; i < infOdata.length; i++) {
				var inf = {};
				inf.OrdersetId = infOdata[i].OrdersetId;
				inf.OrdersetVersion = infOdata[i].OrdersetVersion;
				inf.ItemNo = parseInt(infOdata[i].ItemNo);
				inf.InfSeqNo = infOdata[i].InfSeqNo;
				inf.Drugid = infOdata[i].Drugid;
				inf.Motx = infOdata[i].Motx;
				inf.Drugtyp = infOdata[i].Drugtyp;
				inf.Recquan = infOdata[i].Recquan;
				inf.Recquanu = infOdata[i].Recquanu;
				inf.FinalDose = infOdata[i].FinalDose;
				inf.FinalDoseu = infOdata[i].FinalDoseu;
				inf.UOMList = [];

				Infusion.push(inf);
			}
		},

		onTCBSelectInCopy: function(oEvent) {
			var currentJsonModel = oEvent.getSource()._getPropertiesToPropagate().oBindingContexts.jsonmodel;
			var currentObject = currentJsonModel.getObject();
			var status = currentObject.triCBState;
			if (currentObject.isFolder) {
				this.recursiveCheckedOnCopy(status, currentObject);
			} else {
				var count = (currentJsonModel.sPath.match(/children/g) || []).length;
				if (count > 1) {
					var currentPath = currentJsonModel.sPath;
					var lastIndex = currentPath.lastIndexOf("/children");
					//var currentIndex = currentPath.substring(lastIndex + 10);
					var parentPath = currentPath.slice(0, lastIndex);
					var parentObj = this.getModel("jsonmodel").getProperty(parentPath);

					parentObj.triCBState = this.formatter.getFolderTriState(parentObj);

					if (count === 3) {
						lastIndex = parentPath.lastIndexOf("/children");
						parentPath = currentPath.slice(0, lastIndex);
						parentObj = this.getModel("jsonmodel").getProperty(parentPath);
						parentObj.triCBState = this.formatter.getFolderTriState(parentObj);
					}

				}
			}
		},

		recursiveCheckedOnCopy: function(status, startNode) {
			if (startNode.children !== undefined) {
				for (var i = 0; i < startNode.children.length; i++) {
					if (startNode.children[i].ExtDrug === "") {
						// check , uncheck with all drug except external drug
						startNode.children[i].triCBState = status;
					}
					if (startNode.children[i].isFolder) {
						this.recursiveCheckedOnCopy(status, startNode.children[i]);
					}
				}
			}
		},

		onImportCopy: function() {

		},

		fnOnClose: function(oEvent) {
			if (jQuery.sap.getUriParameters().get("PATNR") !== null) {
				window.close();
			} else {
				this.onNavBack();
			}
		},

		recursiveFillMOCopyData: function(postData, startNode) {
			if (startNode.children !== undefined) {
				for (var i = 0; i < startNode.children.length; i++) {
					var currentObject = startNode.children[i];
					if (!currentObject.isFolder && currentObject.triCBState === 'Checked') {
						var moData = {};
						moData.Strgthdos = currentObject.Strgthdos;
						moData.CompUsed = currentObject.CompUsed;
						moData.CompType = currentObject.CompType;
						moData.CpoeType = currentObject.CpoeType;
						moData.StdordId = "";
						moData.StdordItem = currentObject.ItemNo.toString();
						moData.OrdersetId = currentObject.OrdersetId;
						moData.OrdersetVersion = currentObject.OrdersetVersion;
						moData.FolderId = currentObject.folderId + "";
						moData.ItemNo = currentObject.ItemNo.toString();
						moData.NewItem = this.formatter.convertBooleanValueToX(currentObject.IsNew);
						moData.SelectedItem = this.formatter.convertTriStateCheckboxValueToX(currentObject.triCBState);
						moData.ContinuousOrd = this.formatter.convertBooleanValueToX(currentObject.ContinuousOrd);
						moData.SolutionFlag = this.formatter.convertBooleanValueToX(currentObject.SolutionFlag);
						moData.Drugid = currentObject.Drugid;
						moData.Drugname = currentObject.DrugName; //for send to Back-End
						moData.Motx = currentObject.Motx;
						moData.Motypid = '70';
						moData.MsgText = currentObject.Motypid;
						moData.Motype = 'INPATIENT';
						moData.Moprint = currentObject.Moprint;
						moData.Moprn = this.formatter.convertBooleanValueToX(currentObject.Moprn);
						moData.Compound = this.formatter.convertBooleanValueToX(currentObject.Compound);
						moData.Prncstx = currentObject.Prncstx;
						moData.Dose = this.formatter.formatEmptyDecimal(currentObject.Dose);
						moData.DoseUnit = currentObject.DoseUnit;
						moData.DoseUnitDesc = currentObject.DoseUnitDesc;
						moData.Aprouid = currentObject.Aprouid;
						moData.Locid = currentObject.Locid;
						moData.Localization = currentObject.Localization;
						moData.Locdesc = currentObject.Locdesc;
						moData.CycleCode = currentObject.CycleCode;
						moData.CycleText = currentObject.CycleText;
						moData.Ordur = this.formatter.formatEmptyDecimal(currentObject.Ordur);
						moData.Orduru = currentObject.Orduru;
						moData.OrduruDesc = currentObject.OrduruDesc;
						moData.Dispquan = this.formatter.formatEmptyDecimal(currentObject.Dispquan);
						moData.Dispquanu = currentObject.Dispquanu;
						moData.DispquanuDec = currentObject.DispquanuDec;
						moData.Mon = this.formatter.convertBooleanValueToX(currentObject.Mon);
						moData.Tue = this.formatter.convertBooleanValueToX(currentObject.Tue);
						moData.Wed = this.formatter.convertBooleanValueToX(currentObject.Wed);
						moData.Thu = this.formatter.convertBooleanValueToX(currentObject.Thu);
						moData.Fri = this.formatter.convertBooleanValueToX(currentObject.Fri);
						moData.Sat = this.formatter.convertBooleanValueToX(currentObject.Sat);
						moData.Sun = this.formatter.convertBooleanValueToX(currentObject.Sun);

						var timeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
							pattern: "PTHH'H'mm'M'ss'S'"
						});
						var today = new Date();
						today.setHours(7, 0, 0, 0);
						moData.AdminStartDate = today;
						moData.AdminStartTime = timeFormat.format(new Date());
						moData.Meal = currentObject.Meal;
						moData.Mostx = currentObject.Mostx;
						moData.DurstrOut = this.formatter.formatEmptyDecimal(currentObject.DurstrOut);
						moData.Durstru = currentObject.Durstru;
						moData.Calcdur = this.formatter.formatEmptyDecimal(currentObject.Calcdur);
						moData.Calcduru = currentObject.Calcduru;
						moData.Seq = currentObject.Seq.toString();
						moData.Route = currentObject.Route;
						moData.RouteDesc = currentObject.RouteDesc;
						moData.Indisdos = currentObject.Indisdos;
						moData.Disppkg = currentObject.Disppkg;
						moData.Purpose = currentObject.Purpose;
						moData.Meordid = currentObject.Meordid;
						moData.Falnr = currentObject.Falnr;
						moData.PhysicianID = currentObject.PhysicianID;
						moData.PhysicianName = currentObject.PhysicianName;

						postData.StdOrdMOSet.push(moData);
					}

					postData = this.recursiveFillMOCopyData(postData, currentObject);
				}
			}
			return postData;
		},

		fillInfusionCopyData: function(postData, infusionList) {

			var jsonmodel = this.getModel('jsonmodel');
			var MoItem = postData.StdOrdMOSet;
			var InfusionItem = infusionList;

			for (var i = 0; i < MoItem.length; i++) {
				var infusion = $.grep(InfusionItem, function(item) {
					return parseInt(item.ItemNo) === parseInt(MoItem[i].ItemNo);
				});

				for (var j = 0; j < infusion.length; j++) {
					var inf = {};
					inf.StdordId = "";
					inf.StdordItem = infusion[j].ItemNo + '';
					inf.InfSeqNo = infusion[j].InfSeqNo;
					inf.OrdersetId = infusion[j].OrdersetId;
					inf.OrdersetVersion = infusion[j].OrdersetVersion;
					inf.ItemNo = infusion[j].ItemNo + '';
					inf.FolderId = "";
					inf.ParentId = "";
					inf.Drugid = infusion[j].Drugid;
					inf.Motx = infusion[j].Motx;
					inf.Drugname = infusion[j].DrugName;
					inf.Drugtyp = infusion[j].Drugtyp;
					inf.Recquan = this.formatter.formatEmptyDecimal(infusion[j].Recquan);
					inf.Recquanu = infusion[j].Recquanu;
					//					inf.UOMSelectedKey = infusion[j].Recquanu;
					inf.FinalDose = this.formatter.formatEmptyDecimal(infusion[j].FinalDose);
					inf.FinalDoseu = infusion[j].FinalDoseu;

					postData.StdOrdMOInfusionSet.push(inf);
				}

			}

			return postData;
		},

		recursiveFillCOCopyData: function(postData, startNode) {

			var timeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
				pattern: "PTHH'H'mm'M'ss'S'"
			});

			if (startNode.children !== undefined) {
				for (var i = 0; i < startNode.children.length; i++) {
					var currentObject = startNode.children[i];
					if (!currentObject.isFolder && currentObject.triCBState === 'Checked') {
						var coData = Object.assign({}, currentObject);
						coData.NewItem = this.formatter.convertBooleanValueToX(currentObject.isNew);
						coData.OderStatus = 'UCN';
						coData.OrdStatusDesc = 'Prepared';
						coData.Qty = this.formatter.removeInsignificantZero(currentObject.Qty);
						coData.ServiceText = currentObject.ServiceText;
						coData.CommentTxt = currentObject.SupplementaryTxt;
						coData.line1 = coData.ServiceText;
						coData.futurePerformDate = "";
						postData.StdOrdCOSet.push(coData);
					}
					postData = this.recursiveFillCOCopyData(postData, currentObject);
				}
			}
			return postData;
		},

		_getSplitPaneDomID: function(contentNo) {
			var selectorContent = 'section[id="';
			//selectorContent = selectorContent + $('div[data-mydata="MAJORSPLIT"]').children().children()[0].id;
			selectorContent = selectorContent + $('div[data-mydata="MAJORSPLIT"]').attr('id');
			selectorContent = selectorContent + '-content-' + contentNo + '"]';
			return $(selectorContent);
		},

		maxUpperPane: function() {
			this._getSplitPaneDomID("0").height("90%");
			this._getSplitPaneDomID("1").height("0%");
			// var oParent = this.getOrderReviewHomeRootView();
			// oParent.byId('OneDayTable').setVisibleRowCount(13);
			// oParent.byId('ContTable').setVisibleRowCount(13);
			var jsonmodel = this.getModel("jsonmodel");
			var oFullHD = jsonmodel.getProperty("/FullHD");
			var iWidth = $(window).width();
			// var iHeight = $(window).height();
			if (iWidth >= oFullHD.width) {
				this.fnChanngeVisibleRowCountDataEntry(oFullHD.VisibleRowCount.max);
			} else {
				this.fnChanngeVisibleRowCountDataEntry(oFullHD.VisibleRowCount.min);
			}
			// this.fnChanngeVisibleRowCountDataEntry(3);
			var that = this;
			setTimeout(function() {
				that.fillBGColor();
			}, 200);

		},

		maxLowerPane: function() {
			this._getSplitPaneDomID("0").height("0%");
			this._getSplitPaneDomID("1").height("99%");
			var oParent = this.getOrderReviewHomeRootView();
			oParent.byId('OneDayTable').setVisibleRowCount(8);
			oParent.byId('ContTable').setVisibleRowCount(8);
			var jsonmodel = this.getModel("jsonmodel");
			var oFullHD = jsonmodel.getProperty("/FullHD");
			var iWidth = $(window).width();
			// var iHeight = $(window).height();
			if (iWidth >= oFullHD.width) {
				this.fnChanngeVisibleRowCountDataEntry(oFullHD.LowerVisibleRowCount.max);
			} else {
				this.fnChanngeVisibleRowCountDataEntry(oFullHD.LowerVisibleRowCount.min);
			}
			// this.fnChanngeVisibleRowCountDataEntry(13);
			this.fillBGColor();
		},

		show5050Pane: function() {
			this._getSplitPaneDomID("0").height("50%");
			this._getSplitPaneDomID("1").height("50%");
			var oParent = this.getOrderReviewHomeRootView();
			oParent.byId('OneDayTable').setVisibleRowCount(8);
			oParent.byId('ContTable').setVisibleRowCount(8);
			var jsonmodel = this.getModel("jsonmodel");
			var oFullHD = jsonmodel.getProperty("/FullHD");
			var iWidth = $(window).width();
			// var iHeight = $(window).height();
			if (iWidth >= oFullHD.width) {
				this.fnChanngeVisibleRowCountDataEntry(oFullHD.VisibleRowCount.max);
			} else {
				this.fnChanngeVisibleRowCountDataEntry(oFullHD.VisibleRowCount.min);
			}

			var that = this;
			setTimeout(function() {
				that.fillBGColor();
			}, 200);
		},

		fnChanngeVisibleRowCountDataEntry: function(iVisibleRowCount) {
			// return;
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			reviewModel.visibleRowCount = iVisibleRowCount;
			jsonmodel.setProperty("/reviewModel", reviewModel);
			jsonmodel.refresh();
		},

		hideAllSection: function() {
			this.byId("leftMenu").setVisible(false);
			var fixFlexArray = this.byId("fixFlexLayout").getContent();
			for (var i = 0; i < fixFlexArray.length; i++) {
				fixFlexArray[i].setVisible(false);
			}
		},

		_loadSection: function(sectionName) {
			// var fixFlexArray = this.byId("fixFlexLayout").getContent();
			var oParent = this.getOrderReviewHomeRootView();
			var fixFlexArray = oParent.byId("fixFlexLayout").getContent();
			var isNotFound = true;

			for (var i = 0; i < fixFlexArray.length; i++) {
				if (fixFlexArray[i].getId().indexOf(sectionName) > -1) {
					fixFlexArray[i].setVisible(true);
					this.getRouter().getTarget(sectionName).fireDisplay();
					isNotFound = false;
				} else {
					fixFlexArray[i].setVisible(false);
				}
			}

			if (!oParent.byId("leftMenu").getVisible()) {
				oParent.byId("leftMenu").setVisible(true);
			}

			if (isNotFound) {
				this.getRouter().getTargets().display(sectionName);
			}
		},

		setPOCOMOToggleButtonEnable: function(setPressed) {

			var jsonmodel = this.getModel("jsonmodel");

			var ScreenAttr = jsonmodel.getProperty("/ScreenAttribute/");

			if (ScreenAttr.Mmod === "X") {

				if (setPressed === true) {
					var pressed = true;
					this.getView().byId("MO").setPressed(true); // add when case discharge default to MO Type
				}

				this.getView().byId("MO").setEnabled(true);

			} else {
				this.getView().byId("MO").setEnabled(false);
				if (setPressed === true) {
					this.getView().byId("MO").setPressed(false);
				}
			}

			if (ScreenAttr.Cmod === "X") {

				if (setPressed === true) {
					if (pressed === true) {
						this.getView().byId("CO").setPressed(false);
					} else {
						var pressed = true;
						this.getView().byId("CO").setPressed(true); // add when case discharge default to CO Type
					}
				}

				this.getView().byId("CO").setEnabled(true);
			} else {
				this.getView().byId("CO").setEnabled(false);
				if (setPressed === true) {
					this.getView().byId("CO").setPressed(false);
				}
			}

			if (ScreenAttr.Pmod === "X") {

				if (setPressed === true) {
					if (pressed === true) {
						this.getView().byId("PO").setPressed(false);
					} else {
						var pressed = true;
						this.getView().byId("PO").setPressed(true); // add when case discharge default to CO Type
					}
				}
				this.getView().byId("PO").setEnabled(true);
			} else {
				this.getView().byId("PO").setEnabled(false);
				if (setPressed === true) {
					this.getView().byId("PO").setPressed(false);
				}
			}

		},
		setPOCOMOToggleButtonState: function(buttonId) {

			this.setPOCOMOToggleButtonEnable(false);

			if (buttonId === "EDITMODE") {
				this.byId("MO").setPressed(false);
				this.byId("PO").setPressed(false);
				this.byId("CO").setPressed(false);
				this.byId("MO").setEnabled(false);
				this.byId("PO").setEnabled(false);
				this.byId("CO").setEnabled(false);
			} else if (buttonId.indexOf("MO") > -1) {
				this.byId("MO").setPressed(true);
				this.byId("PO").setPressed(false);
				this.byId("CO").setPressed(false);
			} else if (buttonId.indexOf("CO") > -1) {
				this.byId("MO").setPressed(false);
				this.byId("PO").setPressed(false);
				this.byId("CO").setPressed(true);
			} else if (buttonId.indexOf("PO") > -1) {
				this.byId("MO").setPressed(false);
				this.byId("PO").setPressed(true);
				this.byId("CO").setPressed(false);
			} else {
				this.byId("MO").setPressed(false);
				this.byId("PO").setPressed(false);
				this.byId("CO").setPressed(false);
			}

		},

		setSectionType: function(buttonId) {
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");

			this.setPOCOMOToggleButtonState(buttonId);

			reviewModel.editMOList = [];
			reviewModel.editCOList = [];
			reviewModel.editPOList = [];
			reviewModel.sectionType = buttonId;

			jsonmodel.setProperty("/reviewModel", reviewModel);
			var oControlCopyBTN = this.getView().byId("CopyBtn");
			var oControlDischargeCopyBTN = this.getView().byId("DischargeCopyOrderMO");
			// if (reviewModel.sectionMode === "COPY") {
			if (oControlCopyBTN.getPressed() || oControlDischargeCopyBTN.getPressed() || reviewModel.sectionMode === "COPY") {
				// var oPatitentDetail = jsonmodel.getProperty("/patientDetail");
				if (buttonId.indexOf("MO") > -1 || this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE) || jsonmodel.getProperty(
						"/medReconcileMode")) {
					if (this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE) || jsonmodel.getProperty("/medReconcileMode")) {
						this.byId("MO").setPressed(true);
					}
					this._loadSection("copyMOSectionTarget");
					//this.getCopyData("MO");
				} else if (buttonId.indexOf("PO") > -1) {
					this._loadSection("copyPOSectionTarget");
				} else if (buttonId.indexOf("CO") > -1) {
					this._loadSection("copyCOSectionTarget");
				}
				this.maxLowerPane();
				this.getView().byId("sIdLayout").setSelectedKey("lower");
			} else {

				if (buttonId.indexOf("MO") > -1) {
					this._loadSection("moSectionTarget");
				} else if (buttonId.indexOf("PO") > -1) {
					//jsonmodel.setProperty("/statusModel/POmode", mode);
					this._loadSection("poSectionTarget");
				} else if (buttonId.indexOf("CO") > -1) {
					this._loadSection("coSectionTarget");
					//jsonmodel.setProperty("/statusModel/COmode", mode);
				}
			}
		},

		showSection: function(oControlEvent) {
			if (oControlEvent.getSource() && oControlEvent.getSource().getPressed !== undefined &&
				oControlEvent.getSource().getPressed() === false) {
				oControlEvent.getSource().setPressed(true);
				return;
			}
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var showPopupFlag = false;

			reviewModel.editOrderFlag = false; //Reset Flag
			var sKeyLayout = this.getView().byId("sIdLayout").getSelectedKey();
			var oFullHD = jsonmodel.getProperty("/FullHD");
			var iWidth = $(window).width();
			// var iHeight = $(window).height();
			if (sKeyLayout === "lower") {
				if (iWidth >= oFullHD.width) {
					reviewModel.visibleRowCount = oFullHD.LowerVisibleRowCount.max;
				} else {
					reviewModel.visibleRowCount = oFullHD.LowerVisibleRowCount.min;
				}
			} else {
				if (iWidth >= oFullHD.width) {
					reviewModel.visibleRowCount = oFullHD.VisibleRowCount.max;
				} else {
					reviewModel.visibleRowCount = oFullHD.VisibleRowCount.min;
				}
			}
			// if (sKeyLayout === "lower") {
			// 	reviewModel.visibleRowCount = 13;
			// } else {
			// 	reviewModel.visibleRowCount = 3;
			// }
			jsonmodel.setProperty("/reviewModel", reviewModel);

			var buttonId = oControlEvent.getParameter("id");

			if (reviewModel.sectionType !== buttonId) {
				var oData = {};
				var oDataForCopy = {};
				if (reviewModel.sectionType.indexOf("MO") > -1) {
					if (reviewModel.sectionMode === "COPY") {
						// this.maxLowerPane();
						oData.StdOrdMOSet = [];
						oDataForCopy = jsonmodel.getProperty("/dataForCopying");
						this.recursiveFillMOCopyData(oData, oDataForCopy);
						if (oData.StdOrdMOSet.length > 0) {
							// has data for copy
							showPopupFlag = true;
						}
					} else {
						if (reviewModel.editMOList.length > 0) {
							showPopupFlag = true;
						}
					}
				} else if (reviewModel.sectionType.indexOf("PO") > -1) {
					if (reviewModel.sectionMode === "COPY") {
						// this.maxLowerPane();
						oData.StdOrdPOSet = [];
						oDataForCopy = jsonmodel.getProperty("/dataForCopying");
						this.recursiveFillPOCopyData(oData, oDataForCopy);
						if (oData.StdOrdPOSet.length > 0) {
							// has data for copy
							showPopupFlag = true;
						}
					} else {
						if (reviewModel.editPOList.length > 0) {
							showPopupFlag = true;
						}
					}
				} else if (reviewModel.sectionType.indexOf("CO") > -1) {
					if (reviewModel.sectionMode === "COPY") {
						// this.maxLowerPane();
						oData.StdOrdCOSet = [];
						oDataForCopy = jsonmodel.getProperty("/dataForCopying");
						this.recursiveFillCOCopyData(oData, oDataForCopy);
						if (oData.StdOrdCOSet.length > 0) {
							// has data for copy
							showPopupFlag = true;
						}
					} else {
						if (reviewModel.editCOList.length > 0) {
							showPopupFlag = true;
						}
					}

				} else if (reviewModel.sectionType === "New Order") {
					if (reviewModel.editPOList.length > 0 || reviewModel.editCOList.length > 0 || reviewModel.editMOList.length > 0) {
						showPopupFlag = true;
					}
				}
			}

			if (showPopupFlag) {
				this.onOpenCancelDialog(buttonId);
				return;
			} else {
				this.setSectionType(buttonId);
			}
		},

		defaultZoomLevel: function(percent) {
			document.body.style.zoom = percent;
		},

		setZoomLevel: function(oControlEvent) {
			var percent = oControlEvent.getSource().getKey();
			percent = percent + "%";
			document.body.style.zoom = percent;
		},

		setNewOrderButton: function(buttonPressed, oEvent) {
			this.setPOCOMOToggleButtonState("");

			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var sSectionType = reviewModel.sectionType;
			var buttonID = reviewModel.buttonID;
			if (buttonID !== "") {
				if (buttonID === buttonPressed) {
					this.byId(buttonID).setPressed(true);
					return;
				} else {
					if (buttonPressed.indexOf("CopyBtn") > -1 ||
						buttonID.indexOf("CopyBtn") > -1) {
						this.clearAllSections();
						this.show5050Pane();
						this.getView().byId("sIdLayout").setSelectedKey("middle");
					}
					if (reviewModel.sectionType.indexOf("CO") > -1 &&
						buttonPressed.indexOf("ContBtn") > -1) {
						this.clearAllSections();
					}
				}
			}

			var path1 = "/reviewModel/orderListOneDay";
			var path2 = "/reviewModel/orderListContinuous";

			var orderListOneDay = jsonmodel.getProperty(path1);
			var orderListContinuous = jsonmodel.getProperty(path2);

			for (var i = 0; i < orderListOneDay.length; i++) {
				orderListOneDay[i].editingFlag = false;
				//orderListOneDay[i].color = "none";
			}

			for (var i = 0; i < orderListContinuous.length; i++) {
				orderListContinuous[i].editingFlag = false;
				//orderListContinuous[i].color = "none";
			}

			var orderRepetition = buttonPressed;

			if (orderRepetition.indexOf("OneDayBtn") > -1) {
				if (reviewModel.sectionType.indexOf("PO") > -1) {
					this.byId("PO").setPressed(true);
				} else if (reviewModel.sectionType.indexOf("MO") > -1) {
					this.byId("MO").setPressed(true);
				}
				reviewModel.sectionMode = "ONEDAY";
				reviewModel.ContinuousOrd = false;
				this.byId("OneDayBtn").setPressed(true);
				this.byId("ContBtn").setPressed(false);
				this.byId("CopyBtn").setPressed(false);
			} else if (orderRepetition.indexOf("ContBtn") > -1) {
				if (reviewModel.sectionMode === "ONEDAY" && reviewModel.sectionType.indexOf("CO") > -1) {
					this.clearAllSections();
				}
				if (reviewModel.sectionType.indexOf("PO") > -1) {
					this.byId("PO").setPressed(true);
				} else if (reviewModel.sectionType.indexOf("MO") > -1) {
					this.byId("MO").setPressed(true);
				}
				reviewModel.sectionMode = "CONT";
				reviewModel.ContinuousOrd = true;
				this.byId("OneDayBtn").setPressed(false);
				this.byId("ContBtn").setPressed(true);
				this.byId("CopyBtn").setPressed(false);
			} else if (orderRepetition.indexOf("CopyBtn") > -1) {
				this.clearAllSections();
				reviewModel.sectionMode = "COPY";
				reviewModel.ContinuousOrd = false;
				if (jsonmodel.getProperty("/medReconcileMode")) {
					this.byId("sIdNewOrderBtn").setPressed(false);
					this.byId("sIdMRImport").setPressed(false);
				} else if (jsonmodel.getProperty("/reviewOrderMode")) {
					this.byId("sIdNewOrderBtn").setPressed(false);
				} else {
					this.byId("OneDayBtn").setPressed(false);
					this.byId("ContBtn").setPressed(false);
				}

				this.byId("CopyBtn").setPressed(true);
				// var oPatitentDetail = jsonmodel.getProperty("/patientDetail");

				if (this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE) || jsonmodel.getProperty("/medReconcileMode")) {
					reviewModel.sectionType = sSectionType;
					this.byId("sIdNewOrderBtn").setPressed(false);
					this.showSection(oEvent);
				}

			} else if (orderRepetition.indexOf("EditOrder") > -1) {
				reviewModel.sectionMode = "EDIT";
				reviewModel.isOneDay = true;
				this.byId("OneDayBtn").setPressed(false);
				this.byId("ContBtn").setPressed(false);
				this.byId("CopyBtn").setPressed(false);
			}

			this.byId("leftMenu").setVisible(true);

			reviewModel.buttonID = buttonPressed;
			jsonmodel.setProperty("/reviewModel", reviewModel);

			// if (oPatitentDetail.MODE === "MED_COMREC") {
			// 	this.showSection(oEvent);
			// }
			//jsonmodel.setProperty("/AddMultipleDialogData", dialogModel);

			/*
			var firstFocusObject = undefined;
			if(buttonId.indexOf("OneDayBtnMO") > -1)
			{
				this.showMOSection();
				firstFocusObject = "multipleMOSearchInput";
			}else if(buttonId.indexOf("ContinuousBtnMO") > -1)
			{
				this.showMOSection();
				firstFocusObject = "multipleMOSearchInput";
			}else if(buttonId.indexOf("OneDayBtnCO") > -1)
			{
				this.showCOSection();
			}else if(buttonId.indexOf("ContinuousBtnCO") > -1)
			{
				this.showCOSection();
			}else if(buttonId.indexOf("OneDayBtnPO") > -1)
			{
				this.showPOSection();
			}else if(buttonId.indexOf("ContinuousBtnPO") > -1)
			{
				this.showPOSection();
			}
			*/

			/*
			if(firstFocusObject !== undefined)
			{
				setTimeout(function() {
					that.byId(firstFocusObject).focus();
				}, 200);
			}
			*/
		},

		hasPendingCopyItem: function() {
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var oData = {};
			var oDataForCopy = {};
			var showPopupFlag = false;
			if (reviewModel.sectionType.indexOf("CO") > -1) {
				oData.StdOrdCOSet = [];
				oDataForCopy = jsonmodel.getProperty("/dataForCopying");
				this.recursiveFillCOCopyData(oData, oDataForCopy);
				if (oData.StdOrdCOSet.length > 0) {
					// has data for copy
					showPopupFlag = true;
				}
			} else if (reviewModel.sectionType.indexOf("MO") > -1 ||
				jsonmodel.getProperty("/medReconcileMode") || this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
				oData.StdOrdMOSet = [];
				oDataForCopy = jsonmodel.getProperty("/dataForCopying");
				this.recursiveFillMOCopyData(oData, oDataForCopy);
				if (oData.StdOrdMOSet.length > 0) {
					// has data for copy
					showPopupFlag = true;
				}
			} else if (reviewModel.sectionType.indexOf("PO") > -1) {
				oData.StdOrdPOSet = [];
				oDataForCopy = jsonmodel.getProperty("/dataForCopying");
				this.recursiveFillPOCopyData(oData, oDataForCopy);
				if (oData.StdOrdPOSet.length > 0) {
					// has data for copy
					showPopupFlag = true;
				}
			}

			return showPopupFlag;
		},

		fnOnNewOrderPress: function(oEvent) {
			if (typeof(oEvent) === "object" && oEvent.getSource() && oEvent.getSource().getPressed() === false) {
				oEvent.getSource().setPressed(true);
				return;
			}
			var oJSONModel = this.getModel("jsonmodel");
			// var oPatientDetail = oJSONModel.getProperty("/patientDetail");
			if (this.formatter.isModeMRPharmacist(oJSONModel.getProperty("/patientDetail").MODE)) {
				this.fnValidateBeforeNewOrderMedReconcile(oEvent);
				// this.onOpenMedReconcile();
			} else if (oJSONModel.getProperty("/medReconcileMode")) {
				this.fnValidateBeforeNewOrderMRReview(oEvent);
			} else if (oJSONModel.getProperty("/reviewOrderMode")) {
				this.fnValidateBeforeNewOrderReview(oEvent);
			}
		},

		onOpenAddEditSection: function(oEvent) {
			if (typeof(oEvent) === "object" && oEvent.getSource() && oEvent.getSource().getPressed() === false) {
				oEvent.getSource().setPressed(true);
				return;
			}
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var buttonPressed = oEvent.getParameter("id");

			if (reviewModel.sectionMode === "EDIT") {
				if (reviewModel.editMOList.length > 0 ||
					reviewModel.editCOList.length > 0 ||
					reviewModel.editPOList.length > 0) {
					this.onOpenCancelDialog(buttonPressed);
					return;
				}
			} else if (reviewModel.sectionMode === "ONEDAY" || reviewModel.sectionMode === "CONT" || reviewModel.sectionMode === "NEWMEDREC" ||
				(reviewModel.sectionMode === "MRREVIEW" && reviewModel.sectionType === "Import") ||
				(reviewModel.sectionMode === "MRREVIEW" && reviewModel.sectionType === "New Order") ||
				(reviewModel.sectionMode === "ReviewMode" && reviewModel.sectionType === "New Order")) {
				if (buttonPressed.indexOf("CopyBtn") > -1) {
					if (reviewModel.sectionMode === "MRREVIEW" && reviewModel.sectionType === "Import") {
						// validate
						for (var i = 0; i < reviewModel.editMOList.length; i++) {
							if (reviewModel.editMOList[i].Select) {
								this.onOpenCancelDialog(buttonPressed);
								return;
							}
						}
					} else if (reviewModel.sectionMode === "ReviewMode" && reviewModel.sectionType === "New Order") {
						if (reviewModel.editMOList.length > 0 ||
							reviewModel.editPOList.length > 0) {
							this.onOpenCancelDialog(buttonPressed);
							return;
						}
					} else {
						if (reviewModel.editMOList.length > 0 ||
							reviewModel.editCOList.length > 0 ||
							reviewModel.editPOList.length > 0) {
							this.onOpenCancelDialog(buttonPressed);
							return;
						}
					}
				} else if (reviewModel.sectionMode === "ONEDAY" && (buttonPressed.indexOf("ContBtn") > -1)) {
					if (reviewModel.editCOList.length > 0) {
						this.onOpenCancelDialog(buttonPressed);
						return;
					}
				}
			} else if (reviewModel.sectionMode === "COPY") {
				if (this.hasPendingCopyItem()) {
					this.onOpenCancelDialog(buttonPressed);
					return;
				}
			}

			this.setNewOrderButton(buttonPressed, oEvent);

		},

		onOrderDisplay: function(oControlEvent) {
			var path = oControlEvent.getSource()._getPropertiesToPropagate().oBindingContexts.jsonmodel.sPath;
			var jsonmodel = this.getModel("jsonmodel");
			var targetObject = jsonmodel.getProperty(path);

			targetObject.Mode = "D";
			var newObject = $.extend({}, targetObject);
			jsonmodel.setProperty("/editingModel", newObject);
			if (!newObject.IsNew) {
				this.fnGetChangeLog(newObject);
			}
			if (targetObject.type === "MO") {
				// if (this.formatter.convertABAPFlagToBoolean(newObject.ExtDrug) && newObject.Dose === "") {
				// 	newObject.DoseUnit = "";
				// 	newObject.DoseUnitDesc = "";
				// 	newObject.Agentid = "";
				// 	newObject.Aprouid = "";
				// 	newObject.Route = "";
				// 	newObject.RouteDesc = "";
				// }
				newObject.IsEnableDayofWeek = false;
				this.getDrugDetail(newObject, function(oData, oResponse) {
					this.setAppNotBusy();
					newObject.BaseUnit = oData.BaseUnit;
					newObject.DoseUnitList = oData.DosageUnitSet.results;
					newObject.DoseUnitList.map(function(oItemDosageUnit) {
						oItemDosageUnit.UnitComp = oItemDosageUnit.UnitComp.toUpperCase();
					});
					for (var i = 0; i < oData.DosageUnitSet.results.length; i++) {
						// if (oData.DosageUnitSet.results[i].Unit === oData.Unit && oData.DosageUnitSet.results[i].Agentid === oData.Agentid) {
						if (oData.DosageUnitSet.results[i].Unit === newObject.Unit && oData.DosageUnitSet.results[i].Agentid === newObject.Agentid) {
							newObject.DoseUnitDesc = oData.DosageUnitSet.results[i].UnitComp;
							var iOwnQuant = 0;
							if (!isNaN(parseFloat(oData.DosageUnitSet.results[i].Quant))) {
								iOwnQuant = parseFloat(oData.DosageUnitSet.results[i].Quant);
							}
							newObject.OwnQuant = iOwnQuant;
							break;
						}
					}
					newObject.DurationUnitList = oData.InfusionFRateDurUnitSet.results;
					newObject.DurationUnitList.unshift({
						DrugId: "",
						Unit: "",
						UnitDesc: ""
					});
					newObject.FlowrateADRate = oData.InfusionFRateADRateSet.results;
					jsonmodel.setProperty("/editingModel", newObject);
					var oDrug = $.extend({}, newObject);
					this.onMultipleMOCalInfusionWithCallback(oDrug, false, function(oDrugResponse) {
						newObject.InfusionItem = oDrug.InfusionItem;
					}.bind(this), function(oError) {}.bind(this));
				}.bind(this), function(oError) {
					this.setAppNotBusy();
					this.dialogErrorMessage("Cannot Get Drug Detail", "Error", false);
				}.bind(this));
				// var oDrug = $.extend({}, newObject);
				// this.onMultipleMOCalInfusionWithCallback(oDrug, false, function(oDrugResponse) {
				// 	newObject.InfusionItem = oDrug.InfusionItem;
				// }.bind(this), function(oError) {}.bind(this));
				// this.onMultipleMOCalInfusion(newObject, false);
				this.onDisplayMOItemDialog();
			} else if (targetObject.type === "CO") {
				this.onOpenCOItemDialog();
			} else if (targetObject.type === "PO") {
				this.onOpenPOItemDialog();
			}
			this.fillBGColor();
		},

		// fnEnabledDayOfWeek: function(newObject) {
		// 	var jsonmodel = this.getModel("jsonmodel");
		// 	var aCycleList = jsonmodel.getProperty("/cacheCycle");
		// 	var bFlagEnabled = true;
		// 	for (var iIndexCycle = 0; iIndexCycle < aCycleList.length; iIndexCycle++) {
		// 		if (aCycleList[iIndexCycle].N1id === newObject.CycleCode) {
		// 			bFlagEnabled = this.formatter.convertABAPFlagToBoolean(aCycleList[iIndexCycle].IsEnableDayofWeek);
		// 			break;
		// 		}
		// 	}
		// 	return bFlagEnabled;
		// },

		onOpenMOItemDialog: function() {
			if (!this._oMOItemDialog) {
				this._oMOItemDialog = sap.ui.xmlfragment("com.siph.orderset.entry.view.orderreview.MOItemDialog", this);
				this.getView().addDependent(this._oMOItemDialog);
				this._oMOItemDialog.setEscapeHandler(this.closeMOItemDialog.bind(this));
				this._oMOItemDialog.addStyleClass("sapUiSizeCompact");
			}

			this._oMOItemDialog.open();

		},

		onDisplayMOItemDialog: function() {
			if (!this._oDisplayMOItemDialog) {
				this._oDisplayMOItemDialog = sap.ui.xmlfragment("com.siph.orderset.entry.view.orderreview.DisplayMOItemDialog", this);
				this.getView().addDependent(this._oDisplayMOItemDialog);
				this._oDisplayMOItemDialog.setEscapeHandler(this.closeDisplayMOItemDialog.bind(this));
				this._oDisplayMOItemDialog.addStyleClass("sapUiSizeCompact");
			}

			this._oDisplayMOItemDialog.open();

		},

		onOpenCOItemDialog: function(coData) {
			if (!this._oCOItemDialog) {
				this._oCOItemDialog = sap.ui.xmlfragment("com.siph.orderset.entry.view.orderreview.COItemDialog", this);
				this.getView().addDependent(this._oCOItemDialog);
				this._oCOItemDialog.setEscapeHandler(this.closeCOItemDialog.bind(this));
				this._oCOItemDialog.addStyleClass("sapUiSizeCompact");
			}
			this._oCOItemDialog.open();

		},

		onOpenCancelDialog: function(btnID, targetObject) {
			if (!this._oCancelDialog) {
				this._oCancelDialog = sap.ui.xmlfragment("com.siph.orderset.entry.view.orderreview.CancelDialog", this);
				this.getView().addDependent(this._oCancelDialog);
				this._oCancelDialog.setEscapeHandler(this.closeCancelDialog.bind(this));
				this._oCancelDialog.addStyleClass("sapUiSizeCompact");
				this._oCancelDialog.targetObject = targetObject;
				this._oCancelDialog.btnID = btnID;

				var reviewModel = this.getModel("jsonmodel").getProperty("/reviewModel");

				if (targetObject === undefined || reviewModel.sectionMode !== "EDIT") {

					if (btnID.indexOf("MO") === -1 && btnID.indexOf("PO") === -1 && btnID.indexOf("CO") === -1) {
						this._oCancelDialog.setTitle("ยืนยันการเปลี่ยนแปลงโหมดการทำงาน");
					}

					if (reviewModel.sectionMode === "COPY") {
						this._oCancelDialog.destroyContent();
						var oContent = new sap.m.Text({
							text: "คุณต้องการยกเลิกการแก้ไขรายการปัจจุบันเพื่อทำรายการใหม่หรือไม่?"
						});
						this._oCancelDialog.addContent(oContent);
					}

				}
			}

			this._oCancelDialog.open();
		},

		closeMOItemDialog: function() {
			if (this._oMOItemDialog) {
				this._oMOItemDialog.close();
				this._oMOItemDialog.destroy();
				this._oMOItemDialog = undefined;

			}
		},

		closeDisplayMOItemDialog: function() {
			if (this._oDisplayMOItemDialog) {
				this._oDisplayMOItemDialog.close();
				this._oDisplayMOItemDialog.destroy();
				this._oDisplayMOItemDialog = undefined;

			}
		},

		closeCOItemDialog: function() {
			if (this._oCOItemDialog) {
				this._oCOItemDialog.close();
				this._oCOItemDialog.destroy();
				this._oCOItemDialog = undefined;

			}
		},

		onOpenPOItemDialog: function(poData) {
			if (!this._oPOItemDialog) {
				this._oPOItemDialog = sap.ui.xmlfragment("com.siph.orderset.entry.view.orderreview.POItemDialog", this);
				this.getView().addDependent(this._oPOItemDialog);
				this._oPOItemDialog.setEscapeHandler(this.closePOItemDialog.bind(this));
				this._oPOItemDialog.addStyleClass("sapUiSizeCompact");
			}
			//this.setStatusforMOFields(moData);
			this._oPOItemDialog.open();

		},

		closePOItemDialog: function() {
			if (this._oPOItemDialog) {
				this._oPOItemDialog.close();
				this._oPOItemDialog.destroy();
				this._oPOItemDialog = undefined;
			}
		},

		closeReviewActiveOrderDialog: function() {
			if (this._oReviewActiveOrderDialog) {
				this._oReviewActiveOrderDialog.close();
				this._oReviewActiveOrderDialog.destroy();
				this._oReviewActiveOrderDialog = undefined;
			}
		},

		closeOffOrderPopover: function() {
			if (this._oOffOrderPopover) {
				var jsonmodel = this.getModel("jsonmodel");
				var targetObject = jsonmodel.getObject(this.offOrderPath);
				targetObject.editingFlag = false;
				jsonmodel.refresh();
				this._oOffOrderPopover.close();
				this._oOffOrderPopover.destroy();
				this._oOffOrderPopover = undefined;
			}
		},

		closeCancelDialog: function(oControlEvent) {
			if (this._oCancelDialog) {

				if (oControlEvent !== undefined) { //close from dialog button
					var jsonmodel = this.getModel("jsonmodel");
					var reviewModel = jsonmodel.getProperty("/reviewModel");
					var targetObject = this._oCancelDialog.targetObject;
					var buttonID = reviewModel.buttonID;
					if (targetObject === undefined) { //does not have targetObject is mean user pressed on bottom tab bar (One day, Cont or Copy)
						if (typeof(buttonID) === "string") {
							if (buttonID.indexOf("Edit") > -1) { //User cancel when press bottom button
								this.byId("OneDayBtn").setPressed(false);
								this.byId("ContBtn").setPressed(false);
								this.byId("CopyBtn").setPressed(false);
								this.byId("sIdNewOrderBtn").setPressed(false);
								this.byId("sIdMRImport").setPressed(false);
							}
							if (reviewModel.sectionMode === "ONEDAY") {
								this.byId("ContBtn").setPressed(false);
								this.byId("CopyBtn").setPressed(false);
							} else if (reviewModel.sectionMode === "CONT") {
								this.byId("OneDayBtn").setPressed(false);
								this.byId("CopyBtn").setPressed(false);
							} else if (reviewModel.sectionMode === "MRREVIEW" && reviewModel.sectionType === "New Order") {
								this.byId("CopyBtn").setPressed(false);
								this.byId("sIdMRImport").setPressed(false);
							} else if (reviewModel.sectionMode === "MRREVIEW" && reviewModel.sectionType === "Import") {
								this.byId("sIdNewOrderBtn").setPressed(false);
								this.byId("CopyBtn").setPressed(false);
							} else if (jsonmodel.getProperty("/medReconcileMode")) {
								if (reviewModel.sectionMode === "EDIT") {
									this.byId("sIdMRImport").setPressed(false);
									this.byId("CopyBtn").setPressed(false);
									this.byId("sIdNewOrderBtn").setPressed(false);
								} else if (reviewModel.sectionMode === "COPY") {
									this.byId("sIdMRImport").setPressed(false);
									this.byId("CopyBtn").setPressed(true);
									this.byId("sIdNewOrderBtn").setPressed(false);
								}
							}
						}
						if (this._oCancelDialog.btnID.indexOf("MO") > -1 ||
							this._oCancelDialog.btnID.indexOf("CO") > -1 ||
							this._oCancelDialog.btnID.indexOf("PO") > -1 ||
							this._oCancelDialog.btnID.indexOf("CopyBtn") > -1) {
							if (sap.ui.getCore().byId(this._oCancelDialog.btnID) && sap.ui.getCore().byId(this._oCancelDialog.btnID).setPressed) {
								sap.ui.getCore().byId(this._oCancelDialog.btnID).setPressed(false);
							}
						}
						if (reviewModel.sectionType.indexOf("MO") > -1 ||
							reviewModel.sectionType.indexOf("CO") > -1 ||
							reviewModel.sectionType.indexOf("PO") > -1) {
							if (sap.ui.getCore().byId(reviewModel.sectionType) && sap.ui.getCore().byId(reviewModel.sectionType).setPressed) {
								sap.ui.getCore().byId(reviewModel.sectionType).setPressed(true);
							}
						}

					} else { //Pressed button from left or right section
						if (targetObject.pendingOff === true) {
							targetObject.pendingOff = false;
						} else if (targetObject.editingFlag === true) {
							targetObject.editingFlag = false;
						}
						jsonmodel.setProperty(targetObject.path, targetObject);
					}
					if (reviewModel.sectionMode === "COPY") {
						if (this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
							this.byId("sIdNewOrderBtn").setPressed(false);
						} else {
							this.byId("OneDayBtn").setPressed(false);
							this.byId("ContBtn").setPressed(false);
						}

					}
				}
				this._oCancelDialog.close();
				this._oCancelDialog.destroy();
				this._oCancelDialog = undefined;
			}

		},

		openOffOrderOptionPopover: function(oControl) {
			var jsonmodel = this.getModel("jsonmodel");
			var path = oControl._getPropertiesToPropagate().oBindingContexts.jsonmodel.sPath;
			var targetObject = jsonmodel.getObject(path);
			this.offOrderPath = path;
			// create popover
			var btn = oControl;
			if (!this._oOffOrderPopover) {
				Fragment.load({
					name: "com.siph.orderset.entry.view.orderreview.OffOrderOptionPopover",
					controller: this
				}).then(function(pPopover) {
					this._oOffOrderPopover = pPopover;
					this.getView().addDependent(this._oOffOrderPopover);
					this.onSetOffOrderDetail(targetObject);
					this._oOffOrderPopover.openBy(btn);
				}.bind(this));
			} else {
				this.onSetOffOrderDetail(targetObject);
				this._oOffOrderPopover.openBy(btn);
			}
		},

		onSetOffOrderDetail: function(targetObject) {

			if (targetObject.OffOptionImmediate !== undefined) {
				if (targetObject.OffOptionImmediate === true) {
					sap.ui.getCore().byId("RD1").setSelected(true);
				} else {
					sap.ui.getCore().byId("RD2").setSelected(true);
					sap.ui.getCore().byId("OffOrderDate").setDateValue(targetObject.OffDate);
					sap.ui.getCore().byId("OffOrderTime").setValue(targetObject.OffTime);
				}
				sap.ui.getCore().byId("offOrderReason").setValue(targetObject.OffOrderReason);
			} else {
				sap.ui.getCore().byId("RD1").setSelected(true);
				targetObject.OffOptionImmediate = true;
			}

			if (targetObject.type === "MO") {
				if (targetObject.Mosid === "100") {
					sap.ui.getCore().byId("RD2HBox").setVisible(false);
				} else {
					sap.ui.getCore().byId("RD2HBox").setVisible(true);
				}
			} else if (targetObject.type === "PO") {
				if (targetObject.orderStatus === "PRE") {
					sap.ui.getCore().byId("RD2HBox").setVisible(false);
				} else {
					sap.ui.getCore().byId("RD2HBox").setVisible(true);
				}
			} else if (targetObject.type === "CO") {
				if (targetObject.rderStatus === "UCN") {
					sap.ui.getCore().byId("RD2HBox").setVisible(false);
				} else {
					sap.ui.getCore().byId("RD2HBox").setVisible(true);
				}
			}
		},

		onRadioSelectImmediately: function(oEvent) {
			sap.ui.getCore().byId("OffOrderDate").setEnabled(false);
			sap.ui.getCore().byId("OffOrderTime").setEnabled(false);
			sap.ui.getCore().byId("OffOrderDate").setDateValue(null);
			sap.ui.getCore().byId("OffOrderTime").setValue("");
		},

		onRadioSelectOther: function(oEvent) {
			sap.ui.getCore().byId("OffOrderDate").setEnabled(true);
			sap.ui.getCore().byId("OffOrderTime").setEnabled(true);
			var oDefaultDate = new Date();
			oDefaultDate.setDate(oDefaultDate.getDate() + 1);
			sap.ui.getCore().byId("OffOrderDate").setDateValue(oDefaultDate);
			sap.ui.getCore().byId("OffOrderTime").setValue("23:59");
		},

		onOffOrderDateChange: function() {
			sap.ui.getCore().byId("RD1").setSelected(false);
			sap.ui.getCore().byId("RD2").setSelected(true);
		},

		onOrderEdit: function(oControlEvent) {
			//var path = oControlEvent.getSource()._getPropertiesToPropagate().oBindingContexts.jsonmodel.sPath;
			var jsonmodel = this.getModel("jsonmodel");
			//var targetObjectBinding = oControlEvent.getSource()._getPropertiesToPropagate().oBindingContexts.jsonmodel.getObject();
			var targetObjectBinding = oControlEvent.getSource().getBindingContext("jsonmodel").getObject();
			var targetObject = $.extend({}, targetObjectBinding);
			if (targetObject.DrugInactiveInd === "X" && !this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
				oControlEvent.getSource().setPressed(false);
				var sText = this.getResourceBundle().getText("errorDialogTitleInactiveDrug");
				var sTitle = this.getResourceBundle().getText("errorDrugInactive");
				this.dialogMsg(sText, sTitle, "I");
				return;
			}
			if (this.fnIsRestrictDrug(targetObject, jsonmodel.getProperty("/patientDetail").MODE)) {
				// if (targetObject.RestrictDrug === "X" && !this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
				oControlEvent.getSource().setPressed(false);
				sText = this.getResourceBundle().getText("errorDialogTitleRestrictedDrug");
				sTitle = this.getResourceBundle().getText("errorDrugRestricted");
				this.dialogMsg(sText, sTitle, "I");
				return;
			}
			if (targetObjectBinding.InfusionItem) { //Deep Clone Array of objects
				delete targetObject.InfusionItem;
				targetObject.InfusionItem = $.extend(true, [], targetObjectBinding.InfusionItem);
			}
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var btnID = oControlEvent.getParameters().id;
			// var iIndex = oControlEvent.getSource().getParent().getParent().getIndex();

			var bFlagOneDay = true;
			var bFlagCont = true;

			bFlagOneDay = this.fnCheckHasNewOrDelete(reviewModel.orderListOneDay, -1);
			bFlagCont = this.fnCheckHasNewOrDelete(reviewModel.orderListContinuous, -1);

			targetObject.path = oControlEvent.getSource()._getPropertiesToPropagate().oBindingContexts.jsonmodel.sPath;
			var that = this;
			// dis , mr
			// is discharge and not discharge mode
			// is not discharge and discharge mode
			// is mr and not mr mode
			// is not mr and mr mode
			if (this.formatter.convertABAPFlagToBoolean(targetObject.DischargeOrd) !== jsonmodel.getProperty("/dischargeMode")) {
				// doctorord flag !== "" && 
				// if ((flag === discharge && !dischargemode) && flag !== discharge && dischargemode ()) 
				if (
					reviewModel.editMOList.length > 0 ||
					reviewModel.editCOList.length > 0 ||
					reviewModel.editPOList.length > 0 ||
					(!bFlagOneDay) || (!bFlagCont)) {
					var oModelI18n = this.getView().getModel("i18n");
					var sText = "";
					if (jsonmodel.getProperty("/dischargeMode")) {
						sText = oModelI18n.getProperty("errorFromDischarge");
					} else {
						sText = oModelI18n.getProperty("errorFromInpatient");
					}
					this.fnOpenErrorDialog(sText);
					oControlEvent.getSource().setPressed(false);
					return;
				} else {
					if (this.formatter.convertABAPFlagToBoolean(targetObject.DischargeOrd)) {
						this.byId("DischargeOrder").setPressed(true);
					} else {
						this.onCloseDischarge();
					}
				}
			}
			// var oModelI18n = this.getView().getModel("i18n");
			// var sText = "";
			// if ((this.formatter.convertABAPFlagToBoolean(targetObject.DischargeOrd) !== jsonmodel.getProperty("/dischargeMode")) &&
			// 	!this.formatter.isMRReviewMode(targetObject.DocordType)) {
			// 	// doctorord flag !== "" && 
			// 	// if ((flag === discharge && !dischargemode) && flag !== discharge && dischargemode ()) 
			// 	if (jsonmodel.getProperty("/medReconcileMode")) {
			// 		this.onCloseMRReview();
			// 	}
			// 	if (
			// 		reviewModel.editMOList.length > 0 ||
			// 		reviewModel.editCOList.length > 0 ||
			// 		reviewModel.editPOList.length > 0 ||
			// 		(!bFlagOneDay) || (!bFlagCont)) {

			// 		if (jsonmodel.getProperty("/dischargeMode")) {
			// 			sText = oModelI18n.getProperty("errorFromDischarge");
			// 		} else {
			// 			sText = oModelI18n.getProperty("errorFromInpatient");
			// 		}
			// 		this.fnOpenErrorDialog(sText);
			// 		oControlEvent.getSource().setPressed(false);
			// 		return;
			// 	} else {
			// 		if (this.formatter.convertABAPFlagToBoolean(targetObject.DischargeOrd)) {
			// 			this.byId("DischargeOrder").setPressed(true);
			// 		} else {
			// 			this.onCloseDischarge();
			// 		}
			// 	}
			// } else if ((this.formatter.isMRReviewMode(targetObject.DocordType) !== jsonmodel.getProperty("/medReconcileMode")) &&
			// 	!this.formatter.isDischargeMode(targetObject.DocordType) && !this.formatter.isDoctorOrderMode(targetObject.DocordType)) {
			// 	if (jsonmodel.getProperty("/dischargeMode")) {
			// 		this.onCloseDischarge();
			// 	}
			// 	if (reviewModel.editMOList.length > 0 || (!bFlagOneDay) || (!bFlagCont)) {
			// 		if (jsonmodel.getProperty("/medReconcileMode")) {
			// 			sText = oModelI18n.getProperty("errorBeforeMRReview");
			// 		} else {
			// 			sText = oModelI18n.getProperty("errorFromInpatient");
			// 		}
			// 		this.fnOpenErrorDialog(sText);
			// 		oControlEvent.getSource().setPressed(false);
			// 		return;
			// 	} else {
			// 		if (this.formatter.isMRReviewMode(targetObject.DocordType)) {
			// 			this.byId("sIdMRReview").setPressed(true);
			// 		} else {
			// 			this.onCloseMRReview();
			// 		}
			// 	}
			// } else if (this.formatter.isDoctorOrderMode(targetObject.DocordType) &&
			// 	jsonmodel.getProperty("/medReconcileMode") || jsonmodel.getProperty("/dischargeMode")) {
			// 	if (reviewModel.editMOList.length > 0 ||
			// 		reviewModel.editCOList.length > 0 ||
			// 		reviewModel.editPOList.length > 0 ||
			// 		(!bFlagOneDay) || (!bFlagCont)) {
			// 		sText = oModelI18n.getProperty("errorFromDischarge");
			// 		this.fnOpenErrorDialog(sText);
			// 		oControlEvent.getSource().setPressed(false);
			// 		return;
			// 	} else {
			// 		if (jsonmodel.getProperty("/medReconcileMode")) {
			// 			this.onCloseMRReview();
			// 		} else if (jsonmodel.getProperty("/dischargeMode")) {
			// 			this.onCloseDischarge();
			// 		}
			// 	}
			// }
			if (targetObject.pendingOff) { //Show Off Order Options
				//targetObject.editingFlag = false;
				this.openOffOrderOptionPopover(oControlEvent.getSource());
			} else {

				//Edit in the same order type
				if (reviewModel.sectionMode === "EDIT" &&
					reviewModel.sectionType === targetObject.type) {
					//&& this.formatter.isSameOrderType(targetObject.DocordType, jsonmodel)
					targetObject.editingFlag = true;
					targetObject.Mode = "E";
					if (targetObject.type === "MO") {
						var editMOList = reviewModel.editMOList;
						// targetObject = this.setStatusforMOFields(targetObject);
						targetObject = this.setMatrixforMOFields(targetObject);
						targetObject.DateFrom = new Date(); // add cause functional request
						// editMOList.push(targetObject);
						// For add medication OPD to case type IPD 
						if (targetObject.Purpose === "1" && targetObject.CaseType === "1") {
							targetObject.OrduruEnabled = false;
							targetObject.MoprintEnabled = false;
							targetObject.MoprnEnabled = false;
							targetObject.CycleEnabled = false;
							targetObject.DateFromEnabled = false;
						}

						if (jsonmodel.getProperty("/dischargeMode")) {
							targetObject.Select = true;
						}
						if (!targetObject.OwnQuant) {
							targetObject.OwnQuant = 0;
						}
						// if (this.formatter.convertABAPFlagToBoolean(targetObject.ExtDrug) && targetObject.Dose === "") {
						// 	targetObject.DoseUnit = "";
						// 	targetObject.DoseUnitDesc = "";
						// 	targetObject.Agentid = "";
						// 	targetObject.Aprouid = "";
						// 	targetObject.Route = "";
						// 	targetObject.RouteDesc = "";
						// }
						if (targetObject.DoseUnitList.length === 0) {
							// this.getDrugUnit(targetObject, targetObject.length - 1);
							// this.getDrugUnit(targetObject, 0, editMOList); // send 0 cause add new order to top node

							var oDrug = $.extend({}, targetObject);
							this.getDrugDetailforOrderMed(oDrug, function(oDataResponse, oResponse) {
								that.setAppNotBusy();
								targetObject.BaseUnit = oDataResponse.BaseUnit; // drug info	
								targetObject.DrugCat = oDataResponse.Medgroup;
								targetObject.DosageForm = oDataResponse.Phform;
								targetObject.DoseUnitList = oDataResponse.DosageUnitSet.results;
								targetObject.DoseUnitList.map(function(oItemDosageUnit) {
									oItemDosageUnit.UnitComp = oItemDosageUnit.UnitComp.toUpperCase();
								});
								for (var i = 0; i < targetObject.DoseUnitList.length; i++) {
									if (targetObject.DoseUnitList[i].Unit === targetObject.DoseUnit && targetObject.DoseUnitList[i].Agentid === targetObject.Agentid) {
										targetObject.DoseUnitDesc = targetObject.DoseUnitList[i].UnitComp;
										var iOwnQuant = 0;
										if (!isNaN(parseFloat(targetObject.DoseUnitList[i].Quant))) {
											iOwnQuant = parseFloat(targetObject.DoseUnitList[i].Quant);
										}
										targetObject.OwnQuant = iOwnQuant;
										break;
									}
								}
								targetObject.DurationUnitList = oDataResponse.InfusionFRateDurUnitSet.results;
								targetObject.DurationUnitList.unshift({
									DrugId: "",
									Unit: "",
									UnitDesc: ""
								});
								targetObject.FlowrateADRate = oDataResponse.InfusionFRateADRateSet.results;
								var infUnitList = oDataResponse.InfusionDoseUnitSet.results;

								for (i = 0; i < targetObject.InfusionItem.length; i++) {
									for (var j = 0; j < infUnitList.length; j++) {
										if (targetObject.InfusionItem[i].Drugid === infUnitList[j].Drugid) {
											targetObject.InfusionItem[i].UOMList.push(infUnitList[j]);
										}
									}
								}
								var oNewDrug = $.extend({}, targetObject);
								that.setAppBusy();
								that.onMultipleMOCalInfusionWithCallback(oNewDrug, false, function(oDrugResponse) {
									that.setAppNotBusy();
									targetObject.DateTo = oDrugResponse.DateTo;
									editMOList.unshift(targetObject); //add at index 0
									jsonmodel.setProperty("/reviewModel", reviewModel);
									jsonmodel.refresh();
									that.fnCheckEnabledAddUpdate();
									if (that.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
										that.fillBGColor();
									}
								}, function(oError) {});
							}, function(oError) {
								// cannot get drug info
							});

						} else {
							if (targetObject.OwnQuant === 0) {
								for (var i = 0; i < targetObject.DoseUnitList.length; i++) {
									if (targetObject.DoseUnitList[i].Unit === targetObject.DoseUnit && targetObject.DoseUnitList[i].Agentid === targetObject.Agentid) {
										targetObject.DoseUnitDesc = targetObject.DoseUnitList[i].UnitComp;
										var iOwnQuant = 0;
										if (!isNaN(parseFloat(targetObject.DoseUnitList[i].Quant))) {
											iOwnQuant = parseFloat(targetObject.DoseUnitList[i].Quant);
										}
										targetObject.OwnQuant = iOwnQuant;
										break;
									}
								}
							}
							var oDrug = $.extend({}, targetObject);
							this.onMultipleMOCalInfusionWithCallback(oDrug, false, function(oDrugResponse) {
								targetObject.DateTo = oDrug.DateTo;
								editMOList.unshift(targetObject); //add at index 0
								jsonmodel.setProperty("/reviewModel", reviewModel);
								jsonmodel.refresh();
								that.fnCheckEnabledAddUpdate();
								if (that.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
									that.fillBGColor();
								}
							}, function(oError) {});
							// editMOList.unshift(targetObject); //add at index 0
							// if (this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
							// 	this.fillBGColor();
							// }
						}
					} else if (targetObject.type === "CO") {
						var editCOList = reviewModel.editCOList;
						targetObject.Select = true;
						targetObject.SelectEnabled = true;
						if (!this.formatter.setVisibleForStatusCOdialog(targetObject.Mode, targetObject.OrderNumber)) {
							targetObject.Select = false;
							targetObject.SelectEnabled = false;
						}
						editCOList.unshift(targetObject); //add at index 0
						if (targetObject.ItemGrouping && targetObject.ItemGrouping.length > 0) {
							var aCOListGrouping = this.fnExtractCOGrouping(targetObject.ItemGrouping);
							if (aCOListGrouping.length > 0) {
								editCOList = aCOListGrouping.concat(editCOList);
							}
						}
						reviewModel.editCOList = editCOList;
						this.fillBGColor();
						// editCOList.push(targetObject);
					} else if (targetObject.type === "PO") {
						var editPOList = reviewModel.editPOList;
						targetObject.Select = true;
						targetObject.PerformDate = new Date(); // add cause functional request
						targetObject = this.changeDurationPO(targetObject); // add cause functional request
						editPOList.unshift(targetObject); //add at index 0
						// editPOList.push(targetObject);
					}
					jsonmodel.setProperty("/reviewModel", reviewModel);
					this.fnCheckEnabledAddUpdate();
					// jsonmodel.refresh(true);
					return;
				} else if (reviewModel.sectionMode === "EDIT" && reviewModel.sectionType !== targetObject.type) //Edit in different order type
				// ((reviewModel.sectionType !== targetObject.type) || !this.formatter.isSameOrderType(targetObject.DocordType, jsonmodel)))
				{
					if ((reviewModel.sectionType === "MO" && reviewModel.editMOList.length > 0) ||
						(reviewModel.sectionType === "CO" && reviewModel.editCOList.length > 0) ||
						(reviewModel.sectionType === "PO" && reviewModel.editPOList.length > 0)) {
						this.onOpenCancelDialog(btnID, targetObject);
						return;
					}
				}
				if (reviewModel.sectionMode === "MRREVIEW" && reviewModel.sectionType === "MRREVIEW") {
					if (this.fnFindBooleanInArrayWithKey(reviewModel.editMOList, "Select", true)) {
						this.onOpenCancelDialog(btnID, targetObject);
						return;
					}
				} else if (reviewModel.sectionMode !== "" && //Press edit when user on another mode (eg. One day mode)
					reviewModel.sectionMode !== "EDIT" &&
					(reviewModel.editMOList.length > 0 ||
						reviewModel.editPOList.length > 0 ||
						reviewModel.editMOList.length > 0)) {
					this.onOpenCancelDialog(btnID, targetObject);
					return;
				} else if (reviewModel.sectionMode === "DISCHARGE") { //Press edit when on Discharge Mode
					if (reviewModel.editMOList.length > 0) { //Any item still on editing list // wait p'BE || btnID.indexOf("EditOneBtn") > -1
						this.onOpenCancelDialog(btnID, targetObject);
						return;
					} else {
						//this.onCloseDischarge();
						this.clearEditMultipleItem(targetObject);
						this.onEditShowSection(btnID, targetObject);
						this.setPOCOMOToggleButtonState("EDITMODE");
					}
				} else if (reviewModel.sectionMode === "COPY") {
					if (this.hasPendingCopyItem()) {
						this.onOpenCancelDialog(btnID, targetObject);
						return;
					}
				}

				if (jsonmodel.getProperty("/dischargeMode") || jsonmodel.getProperty("/medReconcileMode")) {
					// targetObject.editingFlag = true;
					// targetObject.Mode = "E";
					if (jsonmodel.getProperty("/dischargeMode")) {
						this.onOpenDischarge(btnID, targetObject.type);
					} else {
						var sKeyLayout = this.getView().byId("sIdLayout").getSelectedKey();
						var iWidth = $(window).width();
						// var iHeight = $(window).height();
						var oFullHD = jsonmodel.getProperty("/FullHD");
						if (sKeyLayout === "lower") {
							if (iWidth >= oFullHD.width) {
								reviewModel.visibleRowCount = oFullHD.LowerVisibleRowCount.max;
							} else {
								reviewModel.visibleRowCount = oFullHD.LowerVisibleRowCount.min;
							}
						} else {
							if (iWidth >= oFullHD.width) {
								reviewModel.visibleRowCount = oFullHD.VisibleRowCount.max;
							} else {
								reviewModel.visibleRowCount = oFullHD.VisibleRowCount.min;
							}
						}
						// if (sKeyLayout === "lower") {
						// 	reviewModel.visibleRowCount = 13;
						// } else {
						// 	reviewModel.visibleRowCount = 3;
						// }
						jsonmodel.setProperty("/reviewModel", reviewModel);
					}

					targetObjectBinding.editingFlag = true;
					targetObjectBinding.Mode = "E";
					jsonmodel.setProperty(targetObject.path, targetObjectBinding);
					jsonmodel.refresh();
				}

				if (targetObject.type === "MO") {
					// if (this.formatter.convertABAPFlagToBoolean(targetObject.ExtDrug) && targetObject.Dose === "") {
					// 	targetObject.DoseUnit = "";
					// 	targetObject.DoseUnitDesc = "";
					// 	targetObject.Agentid = "";
					// 	targetObject.Aprouid = "";
					// 	targetObject.Route = "";
					// 	targetObject.RouteDesc = "";
					// }
					targetObject.DateFrom = new Date(); // add cause functional request
					var oDrug = $.extend({}, targetObject);
					this.onMultipleMOCalInfusionWithCallback(oDrug, false, function(oDrugResponse) {
						targetObject.DateTo = oDrug.DateTo;
						targetObject.InfusionItem = oDrug.InfusionItem;
						that.fnCheckEnabledAddUpdate();
						// jsonmodel.refresh(true);
					}, function(oError) {});
					// this.onMultipleMOCalInfusion(targetObject, false);
				}

				this.onEditShowSection(btnID, targetObject);
				this.setPOCOMOToggleButtonState("EDITMODE");
				//Edit in the different order type
				//this.onOpenCancelDialog(targetObject, oControlEvent);
				//this.onEditShowSection(targetObject, oControlEvent);
			}

		},

		fnExtractCOGrouping: function(aCOList) {
			var aReturn = [];
			var oTarget = {};
			for (var iIndex = 0; iIndex < aCOList.length; iIndex++) {
				oTarget = $.extend({}, aCOList[iIndex]);
				oTarget.editingFlag = true;
				oTarget.Mode = "E";
				oTarget.Select = true;
				oTarget.SelectEnabled = true;
				if (!this.formatter.setVisibleForStatusCOdialog(oTarget.Mode, oTarget.OrderNumber)) {
					oTarget.Select = false;
					oTarget.SelectEnabled = false;
				}
				aReturn.unshift(oTarget);
			}
			return aReturn;
		},

		fnCheckEnabledAddUpdate: function() {
			var oJSONModel = this.getModel("jsonmodel");
			var oReviewModel = oJSONModel.getProperty("/reviewModel");
			var bEnabled = this.formatter.isEnableAddUpdateButton(oReviewModel.editPOList, oReviewModel.editCOList, oReviewModel.editMOList);
			this.fnSetEnabledAddUpdate(bEnabled);
			this.fnCheckEnabledReleaseButton();
		},

		fnSetEnabledAddUpdate: function(bFlag) {
			var oParent = this.getOrderReviewHomeRootView();
			oParent.byId("sIdBTNAddUpdate").setEnabled(bFlag);
			oParent.byId("sIdBTNDiscard").setEnabled(bFlag);
		},

		fnCheckEnabledReleaseButton: function() {
			var oJSONModel = this.getModel("jsonmodel");
			var oReviewModel = oJSONModel.getProperty("/reviewModel");
			var sConfirmable = oJSONModel.getProperty("/ScreenAttribute/Confirmable");
			var bReviewOrderMode = oJSONModel.getProperty("/reviewOrderMode");
			var bEnabled = this.formatter.isEnableReleaseButton(sConfirmable, oReviewModel.editPOList,
				oReviewModel.editCOList, oReviewModel.editMOList, oReviewModel.orderListOneDay, oReviewModel.orderListContinuous,
				bReviewOrderMode);
			this.fnSetEnabledReleaseButton(bEnabled);
		},

		fnSetEnabledReleaseButton: function(bFlag) {
			var oParent = this.getOrderReviewHomeRootView();
			oParent.byId("sIdBTNRelease").setEnabled(bFlag);
		},

		onEditShowSection: function(btnID, targetObject) {
			var jsonmodel = this.getModel("jsonmodel");
			//var list1 = jsonmodel.getProperty("/reviewModel/orderListOneDay");
			//var list2 = jsonmodel.getProperty("/reviewModel/orderListContinuous");
			var reviewModel = jsonmodel.getProperty("/reviewModel");

			this.byId("CopyBtn").setPressed(false);
			if (this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
				this.byId("sIdNewOrderBtn").setPressed(false);
			} else {
				this.byId("OneDayBtn").setPressed(false);
				this.byId("ContBtn").setPressed(false);
			}
			this.byId("leftMenu").setVisible(true);
			//this.byId("leftMenu").setVisible(false);
			//Clear old selection
			/*	for (var i = 0; i < list1.length; i++) {
				list1[i].color = "none";
				list1[i].editingFlag = false;
			}
			for (var j = 0; j < list2.length; j++) {
				list2[j].color = "none";
				list2[j].editingFlag = false;
			}
*/
			targetObject.editingFlag = true;
			targetObject.Mode = "E";
			//jsonmodel.setProperty(targetObject.path, $.extend({}, targetObject));
			/*	jsonmodel.refresh();
				this.fillBGColor();*/

			//var btnID = oControlEvent.getParameters().id;
			var orderType = targetObject.type;

			reviewModel.fromButtonId = btnID;
			reviewModel.sectionMode = "EDIT";
			reviewModel.sectionType = orderType;
			reviewModel.buttonID = btnID;

			//	this.showSection("", targetObject, mode);
			reviewModel.editOrderFlag = true; //This flag use for hide searching field 
			//jsonmodel.setProperty("/reviewModel/editOrderFlag", true);
			if (orderType.indexOf("MO") > -1) {
				reviewModel.editCOList = [];
				reviewModel.editPOList = [];
				var editMOList = reviewModel.editMOList;
				// targetObject = this.setStatusforMOFields(targetObject);
				targetObject = this.setMatrixforMOFields(targetObject);
				targetObject.DateFrom = new Date(); // add cause functional request
				// For add medication OPD to case type IPD 
				if (targetObject.Purpose === "1" && targetObject.CaseType === "1") {
					targetObject.OrduruEnabled = false;
					targetObject.MoprintEnabled = false;
					targetObject.MoprnEnabled = false;
					targetObject.CycleEnabled = false;
					targetObject.DateFromEnabled = false;
				}

				if (jsonmodel.getProperty("/dischargeMode")) {
					targetObject.Select = true;
				}
				if (!targetObject.OwnQuant) {
					targetObject.OwnQuant = 0;
				}
				if (targetObject.DoseUnitList.length === 0) {
					this.getDrugUnit(targetObject, 0, editMOList); // send 0 cause edit add new to top node
				} else {
					if (targetObject.OwnQuant === 0) {
						for (var i = 0; i < targetObject.DoseUnitList.length; i++) {
							if (targetObject.DoseUnitList[i].Unit === targetObject.DoseUnit && targetObject.DoseUnitList[i].Agentid === targetObject.Agentid) {
								targetObject.DoseUnitDesc = targetObject.DoseUnitList[i].UnitComp;
								var iOwnQuant = 0;
								if (!isNaN(parseFloat(targetObject.DoseUnitList[i].Quant))) {
									iOwnQuant = parseFloat(targetObject.DoseUnitList[i].Quant);
								}
								targetObject.OwnQuant = iOwnQuant;
								break;
							}
						}
					}
					editMOList.unshift(targetObject); //add at index 0
				}
				jsonmodel.setProperty("/reviewModel/editMOList", editMOList);
				this._loadSection("moSectionTarget");
				// if (!jsonmodel.getProperty("/dischargeMode")) {
				// 	this._loadSection("moSectionTarget");
				// }
				if (this.formatter.convertABAPFlagToBoolean(targetObject.ExtDrug) &&
					this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
					this.fillBGColor();
				}
			} else if (orderType.indexOf("CO") > -1) {
				reviewModel.editMOList = [];
				reviewModel.editPOList = [];
				var editCOList = reviewModel.editCOList;
				targetObject.Select = true;
				targetObject.SelectEnabled = true;
				if (!this.formatter.setVisibleForStatusCOdialog(targetObject.Mode, targetObject.OrderNumber)) {
					targetObject.Select = false;
					targetObject.SelectEnabled = false;
				}
				editCOList.unshift(targetObject); //add at index 0
				if (targetObject.ItemGrouping && targetObject.ItemGrouping.length > 0) {
					var aCOListGrouping = this.fnExtractCOGrouping(targetObject.ItemGrouping);
					if (aCOListGrouping.length > 0) {
						editCOList = aCOListGrouping.concat(editCOList);
					}
				}
				// editCOList.push(targetObject);
				jsonmodel.setProperty("/reviewModel/editCOList", editCOList);
				this._loadSection("coSectionTarget");
				this.fillBGColor();
				// if (!jsonmodel.getProperty("/dischargeMode")) {
				// 	this._loadSection("coSectionTarget");
				// }
			} else if (orderType.indexOf("PO") > -1) {
				reviewModel.editMOList = [];
				reviewModel.editCOList = [];
				var editPOList = reviewModel.editPOList;
				targetObject.Select = true;
				targetObject.PerformDate = new Date(); // add cause functional request
				targetObject = this.changeDurationPO(targetObject); // add cause functional request
				// editPOList.push(targetObject);
				editPOList.unshift(targetObject); //add at index 0
				jsonmodel.setProperty("/reviewModel/editPOList", editPOList);
				this._loadSection("poSectionTarget");
				// if (!jsonmodel.getProperty("/dischargeMode")) {
				// 	this._loadSection("poSectionTarget");
				// }
			}
			this.fnCheckEnabledAddUpdate();
			// jsonmodel.refresh(true);

		},

		onOrderDelete: function(oControlEvent) {

			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var state = oControlEvent.getParameters().pressed;
			var targetObject = oControlEvent.getSource()._getPropertiesToPropagate().oBindingContexts.jsonmodel.getObject();
			var fullPath = oControlEvent.getSource()._getPropertiesToPropagate().oBindingContexts.jsonmodel.getPath();
			var cutIndex = fullPath.lastIndexOf("/");
			var arrayPath = fullPath.slice(0, cutIndex);
			var arrayObject = jsonmodel.getObject(arrayPath);
			var arrayIndex = fullPath.slice(cutIndex + 1);
			var that = this;

			if (this.fnIsRestrictDrug(targetObject, jsonmodel.getProperty("/patientDetail").MODE)) {
				oControlEvent.getSource().setPressed(false);
				var sTitleRestrictedDrug = this.getResourceBundle().getText("errorDialogTitleRestrictedDrug");
				var sTextRestrictedDrug = this.getResourceBundle().getText("errorDrugRestricted");
				this.dialogMsg(sTitleRestrictedDrug, sTextRestrictedDrug, "I");
				return;
			}
			// if (!targetObject.IsNew && targetObject.type === "MO" && targetObject.Mosid < "200" && targetObject.ValidationTime) {
			// 	oControlEvent.getSource().setPressed(false);
			// 	var sText = this.getResourceBundle().getText("errorDialogTitle");
			// 	var sTitle = this.getResourceBundle().getText("errorDrugValGen");
			// 	this.dialogMsg(sText, sTitle, "I");
			// 	return;
			// }

			if (targetObject.IsNew) { //Permanent Delete for NEW order
				oControlEvent.getSource().setPressed(false);

				var dialog = new sap.m.Dialog({
					title: "ยืนยันการยกเลิก",
					state: "Error",
					icon: "sap-icon://sys-cancel-2",
					type: 'Message',
					content: new sap.m.Text({
						text: "คุณต้องการยกเลิกรายการดังกล่าวหรือไม่?"
					}),
					beginButton: new sap.m.Button({
						text: 'Confirm',
						type: 'Accept',
						press: function() {
							that.clearCDSReasonOfObject(arrayObject[arrayIndex]);
							arrayObject.splice(arrayIndex, 1);
							jsonmodel.refresh(true);
							that.fillBGColor();
							dialog.close();
						}
					}),
					endButton: new sap.m.Button({
						text: 'Cancel',
						type: 'Reject',
						press: function() {
							dialog.close();
						}
					}),
					afterClose: function() {
						dialog.destroy();
					}
				});

				dialog.open();

			} else { //Mark flag as Off Order

				var bFlagOneDay = true;
				var bFlagCont = true;

				var index = oControlEvent.getSource().getParent().getParent().getIndex();

				if (targetObject.ContinuousOrd) {
					bFlagOneDay = this.fnCheckHasNewOrDelete(reviewModel.orderListOneDay, -1);
					bFlagCont = this.fnCheckHasNewOrDelete(reviewModel.orderListContinuous, index);
				} else {
					bFlagOneDay = this.fnCheckHasNewOrDelete(reviewModel.orderListOneDay, index);
					bFlagCont = this.fnCheckHasNewOrDelete(reviewModel.orderListContinuous, -1);
				}

				if (this.formatter.convertABAPFlagToBoolean(targetObject.DischargeOrd) !== jsonmodel.getProperty("/dischargeMode")) {
					if (
						reviewModel.editMOList.length > 0 ||
						reviewModel.editCOList.length > 0 ||
						reviewModel.editPOList.length > 0 ||
						(!bFlagOneDay) || (!bFlagCont)) {
						var oModelI18n = this.getView().getModel("i18n");
						var sText = "";

						if (jsonmodel.getProperty("/dischargeMode")) {
							sText = oModelI18n.getProperty("errorFromDischarge");
						} else {
							sText = oModelI18n.getProperty("errorFromInpatient");
						}
						this.fnOpenErrorDialog(sText);
						oControlEvent.getSource().setPressed(false);
						return;
					} else {
						if (this.formatter.convertABAPFlagToBoolean(targetObject.DischargeOrd)) {
							this.byId("DischargeOrder").setPressed(true);
							this.onOpenDischarge(oControlEvent.getSource(), "MO");
						} else {
							this.onCloseDischarge();
						}
					}
				}
				this.setOrderOff(targetObject, state);
				jsonmodel.refresh(true);
				// if (state) {
				// 	this.setOrderOff(targetObject);
				// 	jsonmodel.refresh(true);
				// } else {
				// 	targetObject.pendingOff = false;
				// 	jsonmodel.refresh(true);
				// }
			}
		},

		fnIsRestrictDrug: function(targetObject, sMode) {
			if (targetObject.RestrictDrug === "X" && !this.formatter.isModeMRPharmacist(sMode)) {
				return true;
			} else {
				return false;
			}
		},

		clearCDSReasonOfObject: function(targetObject) {
			if (targetObject.type === "MO" && targetObject.ItemNo !== "") {
				var cds = this.getModel("jsonmodel").getProperty("/messageListDoctor");
				for (var i = 0; i < cds.length; i++) {
					if (cds[i].group === "MO" && cds[i].ItemNo === targetObject.ItemNo) {
						cds.splice(i, 1);
						i--;
					}
				}
				this.getOrderReviewHomeRootView().byId("messagePopoverId").setText("Error/Warning: " + cds.length);
			}

		},

		closeAddMultipleOrderDialog: function() { //For prototype
			if (this._oAddMultipleOrderDialog) {
				this._oAddMultipleOrderDialog.close();
				this._oAddMultipleOrderDialog.destroy();
				this._oAddMultipleOrderDialog = undefined;
			}
		},

		fnGetDataFavList: function(oDataLocal, fnSuccess, fnError) {
			this.setAppBusy();
			var jsonmodel = this.getModel("jsonmodel");
			var patientObj = jsonmodel.getProperty("/patientDetail");
			var sPurpose = (oDataLocal.Mode === "MO") ? "3" : "";
			if (patientObj.OUTYPE === "2" && oDataLocal.Mode === "MO") {
				var SelectedPurpose = this.byId("multipleMORadioIPDOPD").getSelectedIndex();
				if (SelectedPurpose === 1) { //OPD
					sPurpose = "1";
				}
			}
			var oDataModel = this.getModel();
			var readPath = "/DoctorOrdFavSet(OrderType='" + oDataLocal.Mode +
				"',Einri='" + oDataLocal.Einri +
				"',PhysicianId='" + oDataLocal.PhysicianId +
				"',Purpose='" + sPurpose + "')/";
			// var filterStr = "";
			// "$filter": filterStr
			oDataModel.read(readPath, {
				urlParameters: {
					"$expand": "DoctorOrdFavHeaderSet,DoctorOrdFavMOSet,DoctorOrdFavMOInfSet,InfusionDoseUnitSet,DoctorOrdFavPOSet,DoctorOrdFavCOSet"
				},
				success: fnSuccess,
				error: fnError
			});
		},

		fnPrepareDataFavList: function(oDataLocal) {
			var that = this;
			var aItemsSubFolder = [];
			var aItemsFavorite = [];
			var aItemsPO = [];
			var aItemsCO = [];
			var aItemsMO = [];
			var aItemsInfusionDoseUnit = [];
			var bFlagShowDuration = false;
			if (oDataLocal.DoctorOrdFavPOSet && oDataLocal.DoctorOrdFavPOSet.results && oDataLocal.DoctorOrdFavPOSet.results.length > 0) {
				aItemsPO = oDataLocal.DoctorOrdFavPOSet.results;
			}
			if (oDataLocal.DoctorOrdFavCOSet && oDataLocal.DoctorOrdFavCOSet.results && oDataLocal.DoctorOrdFavCOSet.results.length > 0) {
				aItemsCO = oDataLocal.DoctorOrdFavCOSet.results;
			}
			if (oDataLocal.DoctorOrdFavMOSet && oDataLocal.DoctorOrdFavMOSet.results && oDataLocal.DoctorOrdFavMOSet.results.length > 0) {
				aItemsMO = oDataLocal.DoctorOrdFavMOSet.results;
			}
			if (oDataLocal.InfusionDoseUnitSet && oDataLocal.InfusionDoseUnitSet.results && oDataLocal.InfusionDoseUnitSet.results.length > 0) {
				aItemsInfusionDoseUnit = oDataLocal.InfusionDoseUnitSet.results;
			}
			if (oDataLocal.DoctorOrdFavHeaderSet &&
				oDataLocal.DoctorOrdFavHeaderSet.results &&
				oDataLocal.DoctorOrdFavHeaderSet.results.length > 0) {
				aItemsSubFolder = $.extend([], oDataLocal.DoctorOrdFavHeaderSet.results);
				aItemsSubFolder.map(function(oItem) {
					// oItem.isNew = false;
					oItem.editable = false;
					oItem.state = "None";
					oItem.statetext = "None";
					aItemsFavorite = [];
					if (oDataLocal.OrderType === "PO" && aItemsPO.length > 0) {
						aItemsPO.map(function(oItemFav) {
							if (oItemFav.DocfavId === oItem.DocfavId) {
								oItemFav.Select = false;
								aItemsFavorite.push(oItemFav);
							}
						});
					} else if (oDataLocal.OrderType === "CO" && aItemsCO.length > 0) {
						aItemsCO.map(function(oItemFav) {
							if (oItemFav.DocfavId === oItem.DocfavId) {
								// oItemFav.isNew = false;
								oItemFav.Select = false;
								oItemFav.Comment = oItemFav.SupplementaryTxt;
								oItemFav.hasGrouping = false;
								oItemFav.parentItemNo = "";
								oItemFav.SubGroupId = oItemFav.SubGroupId ? oItemFav.SubGroupId : "";
								oItemFav.ItemGrouping = [];
								aItemsFavorite.push(oItemFav);
							}
						});
					} else if (oDataLocal.OrderType === "MO" && aItemsMO.length > 0) {
						aItemsMO.map(function(oItemFav) {
							if (oItemFav.DocfavId === oItem.DocfavId) {
								// oItemFav.isNew = false;
								oItemFav.Select = false;
								oItemFav.InfusionItem = [];
								var aInfusionItem = [];
								if (oDataLocal.DoctorOrdFavMOInfSet && oDataLocal.DoctorOrdFavMOInfSet.results.length > 0) {
									aInfusionItem = oDataLocal.DoctorOrdFavMOInfSet.results.filter(function(oItemInfusion) {
										return oItemFav.DocfavId === oItemInfusion.DocfavId && oItemFav.DocfavItem === oItemInfusion.DocfavItem;
									});
								}
								oItemFav.DrugName = oItemFav.Drugname;
								aInfusionItem.map(function(oItemInfusion) {
									oItemInfusion.DrugName = oItemInfusion.Drugname;
								});
								oItemFav.InfusionItem = aInfusionItem;
								oItemFav.Moprn = that.formatter.convertABAPFlagToBoolean(oItemFav.Moprn);
								oItemFav.RouteDesc = oItemFav.AprouDesc;
								oItemFav.Mon = that.formatter.convertABAPFlagToBoolean(oItemFav.Mon);
								oItemFav.Tue = that.formatter.convertABAPFlagToBoolean(oItemFav.Tue);
								oItemFav.Wed = that.formatter.convertABAPFlagToBoolean(oItemFav.Wed);
								oItemFav.Thu = that.formatter.convertABAPFlagToBoolean(oItemFav.Thu);
								oItemFav.Fri = that.formatter.convertABAPFlagToBoolean(oItemFav.Fri);
								oItemFav.Sat = that.formatter.convertABAPFlagToBoolean(oItemFav.Sat);
								oItemFav.Sun = that.formatter.convertABAPFlagToBoolean(oItemFav.Sun);
								oItemFav = that.moCreateTextforDisplayTree(oItemFav, oItemFav.InfusionItem, bFlagShowDuration);
								aItemsFavorite.push(oItemFav);
							}
						});
					}
					oItem.FavoriteItems = aItemsFavorite;
				});
			}
			var oReturn = {
				OrderType: oDataLocal.OrderType,
				PO: aItemsPO,
				CO: aItemsCO,
				MO: aItemsMO,
				UOMList: aItemsInfusionDoseUnit,
				SubFolder: aItemsSubFolder
			};
			return oReturn;
		},

		onDisplayFavList: function(oEvent) {
			//get data for show favorite list
			var that = this;
			var jsonmodel = this.getModel("jsonmodel");
			var oPatientDetail = jsonmodel.getProperty("/patientDetail");
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			var oData = {
				Mode: "",
				Einri: oPatientDetail.EINRI,
				PhysicianId: loggedOnUser.VMA
			};
			if (oEvent.getSource().sId.indexOf("FavoriteMO") > -1) {
				oData.Mode = "MO";
			} else if (oEvent.getSource().sId.indexOf("FavoritePO") > -1) {
				oData.Mode = "PO";
			} else if (oEvent.getSource().sId.indexOf("FavoriteCO") > -1) {
				oData.Mode = "CO";
			} else {
				// check can't find button favorite mode
				return;
			}
			this.fnGetDataFavList(oData, function(oData, response) {
				that.setAppNotBusy();
				var oReturn = that.fnPrepareDataFavList(oData);
				jsonmodel.setProperty("/FavHeader", oReturn);
				jsonmodel.setProperty("/SubFolder", oReturn.SubFolder);
				jsonmodel.setProperty("/FavoriteItems", (oReturn.SubFolder.length > 0) ? oReturn.SubFolder[0].FavoriteItems : []);
				jsonmodel.setProperty("/FavSelected", []);
				if (!that._oFavListItemDialog) {
					that._oFavListItemDialog = sap.ui.xmlfragment("com.siph.orderset.entry.view.orderreview.FavoriteList", that);
					that._oFavListItemDialog.addStyleClass("sapUiSizeCompact");
					that._oFavListItemDialog.setEscapeHandler(that.closeFavListDialog.bind(that));
					that.getView().addDependent(that._oFavListItemDialog);
				}
				that._oFavListItemDialog.open();
				sap.ui.getCore().byId("favTree").expandToLevel(99);
				sap.ui.getCore().byId("sIdTableSubGroup").setSelectedIndex(0);
			}, function(oError) {
				that.setAppNotBusy();
			});
		},

		fnOnNewGroupFavorite: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var loggedPhysicianInfo = jsonmodel.getProperty("/loggedPhysicianInfo");
			var oPatientDetail = jsonmodel.getProperty("/patientDetail");
			var aItemsSubFolder = jsonmodel.getProperty("/SubFolder");
			var iMax = this.fnFindMaxNew(aItemsSubFolder, "DocfavId");
			if (iMax === 0) {
				iMax = 9001; // set 9 at first for case create 
			} else {
				iMax = iMax + 1;
			}
			var oNewFolder = {
				DocfavId: iMax.toString(),
				Folder: "",
				Einri: oPatientDetail.EINRI,
				PhysicianId: loggedPhysicianInfo.VMA,
				Indicator: "I",
				state: "None",
				statetext: "",
				editable: true,
				forceEnabled: true,
				FavoriteItems: []
			};
			if (aItemsSubFolder.length > 0) {
				var oFirstFolder = $.extend({}, aItemsSubFolder[0]);
				aItemsSubFolder.splice(0, 1);
				aItemsSubFolder.unshift(oNewFolder);
				aItemsSubFolder.unshift(oFirstFolder);
			} else {
				aItemsSubFolder.unshift(oNewFolder);
			}
			this.focusRowInput("focusfav", iMax.toString());
			jsonmodel.setProperty("/SubFolder", aItemsSubFolder);
			jsonmodel.refresh();
		},

		fnFindMaxNew: function(aItemsLocal, sKey) {
			var max = 0;
			aItemsLocal.map(function(oItem) {
				if (!isNaN(oItem[sKey]) && parseInt(oItem[sKey]) > max && oItem.Indicator === "I") {
					max = parseInt(oItem[sKey]);
				}
			});
			return max;
		},

		fnOnRowFavSubGroupChange: function(oEvent) {
			if (oEvent.getParameter("rowContext")) {
				var sPath = oEvent.getParameter("rowContext").sPath;
				var jsonmodel = this.getModel("jsonmodel");
				var oTargetObject = jsonmodel.getProperty(sPath);
				jsonmodel.setProperty("/FavoriteItems", oTargetObject.FavoriteItems);
			}
		},

		fnValidateSubGroup: function(aFolderSubGroup) {
			var bFlag = true;
			var sValue = "";
			aFolderSubGroup.map(function(oItemSubGroup) {
				if (oItemSubGroup.Folder.trim() === "" ||
					(oItemSubGroup.Folder.trim().toLowerCase() === "general" && oItemSubGroup.Indicator !== "")) {
					if (bFlag) {
						sValue = oItemSubGroup.DocfavId;
					}
					oItemSubGroup.state = "Error";
					bFlag = false;
				} else {
					oItemSubGroup.state = "None";
				}
			});
			if (sValue) {
				this.focusRowInput("focusfav", sValue);
			}
			var oJSONModel = this.getModel("jsonmodel");
			oJSONModel.setProperty("/SubFolder", aFolderSubGroup);
			// oJSONModel.refresh();
			return bFlag;
		},

		fnOnSaveFavorite: function(oEvent) {
			var oJSONModel = this.getModel("jsonmodel");
			var aSubFolder = oJSONModel.getProperty("/SubFolder");
			var oModelI18n = this.getView().getModel("i18n");
			var text = "";
			var title = "";

			if (!this.fnValidateSubGroup(aSubFolder)) {
				// this.dialogErrorMessage("body erorr validate subgroup", "error", false);
				return;
			}
			var oFavHeader = oJSONModel.getProperty("/FavHeader");
			var aFolders = $.extend([], aSubFolder);
			var aFavoriteItems = [];
			var aInfusionItems = [];
			aFolders.map(function(oItem, sIndex) {
				if (oItem.FavoriteItems) {
					oItem.FavoriteItems.map(function(oItemFav) {
						if (oItemFav.InfusionItem) {
							aInfusionItems = aInfusionItems.concat(oItemFav.InfusionItem);
							aInfusionItems.map(function(oItemInfusion) {
								delete oItemInfusion.DrugName;
							});
							delete oItemFav.InfusionItem;
						}
						if (!(oItemFav.IsNew && oItemFav.Indicator === "D")) {
							// ignore case favorite item new and mark indicator 'D' cause the user want to see item delete all (old and new)
							if (oFavHeader.OrderType === "CO") {
								delete oItemFav.Comment;
								delete oItemFav.hasGrouping;
								delete oItemFav.parentItemNo;
								delete oItemFav.ItemGrouping;
							}
							if (oFavHeader.OrderType === "MO") {
								delete oItemFav.dayOfWeekText;
								delete oItemFav.descrText;
								delete oItemFav.duration;
								delete oItemFav.DrugName;
							}
							aFavoriteItems.push(oItemFav);
						}
						delete oItemFav.Select;
						delete oItemFav.IsNew;
					});
				}
				oItem.SortSeq = (sIndex + 1).toString();
				delete oItem.FavoriteItems;
				delete oItem.editable;
				delete oItem.state;
				delete oItem.statetext;
				delete oItem.forceEnabled;
			});
			var oPatientDetail = oJSONModel.getProperty("/patientDetail");
			var loggedOnUser = oJSONModel.getProperty("/loggedPhysicianInfo");
			var oData = {};
			oData.OrderType = oFavHeader.OrderType;
			oData.Einri = oPatientDetail.EINRI;
			oData.PhysicianId = loggedOnUser.VMA;
			oData.DoctorOrdFavHeaderSet = aFolders;
			if (oFavHeader.OrderType === "PO") {
				oData.DoctorOrdFavPOSet = aFavoriteItems;
			} else if (oFavHeader.OrderType === "CO") {
				oData.DoctorOrdFavCOSet = aFavoriteItems;
			} else if (oFavHeader.OrderType === "MO") {
				for (var i = 0; i < aFavoriteItems.length; i++) {
					aFavoriteItems[i].Mon = this.formatter.convertBooleanValueToX(aFavoriteItems[i].Mon);
					aFavoriteItems[i].Tue = this.formatter.convertBooleanValueToX(aFavoriteItems[i].Tue);
					aFavoriteItems[i].Wed = this.formatter.convertBooleanValueToX(aFavoriteItems[i].Wed);
					aFavoriteItems[i].Thu = this.formatter.convertBooleanValueToX(aFavoriteItems[i].Thu);
					aFavoriteItems[i].Fri = this.formatter.convertBooleanValueToX(aFavoriteItems[i].Fri);
					aFavoriteItems[i].Sat = this.formatter.convertBooleanValueToX(aFavoriteItems[i].Sat);
					aFavoriteItems[i].Sun = this.formatter.convertBooleanValueToX(aFavoriteItems[i].Sun);
					aFavoriteItems[i].Moprn = this.formatter.convertBooleanValueToX(aFavoriteItems[i].Moprn);
					delete aFavoriteItems[i].RouteDesc;
				}

				oData.DoctorOrdFavMOSet = aFavoriteItems;
				oData.DoctorOrdFavMOInfSet = aInfusionItems;
			}
			// call oData
			// var that = this;
			this.fnPostData("/DoctorOrdFavSet", oData, function(oDataResponse, oResponse) {
				// success
				this.setAppNotBusy();
				// rebinding data from return
				var oReturn = this.fnPrepareDataFavList(oDataResponse);
				oFavHeader.SubFolder = oReturn.SubFolder;
				oFavHeader[oFavHeader.OrderType] = oReturn[oFavHeader.OrderType];
				oJSONModel.setProperty("/FavHeader", oFavHeader);
				oJSONModel.setProperty("/SubFolder", oFavHeader.SubFolder);
				oJSONModel.setProperty("/FavoriteItems", (oFavHeader.SubFolder.length > 0) ? oFavHeader.SubFolder[0].FavoriteItems : []);
				oJSONModel.setProperty("/FavSelected", []);
				oJSONModel.refresh();
				// this.dialogSuccessMessage("Favorite Data has been Saved.", "Success", false);
				text = oModelI18n.getProperty("successSaveFavDocOrd");
				title = oModelI18n.getProperty("successSaveFavDocOrdTitle");
				this.dialogMsg(title, text, "S");

			}.bind(this), function(oError) {
				// failed
				this.setAppNotBusy();
				var error = JSON.parse(oError.responseText).error.message.value;
				this.dialogWarningMessage(error, "Invalid Action", false);
			}.bind(this));
		},

		fnOnLiveChangeFolderName: function(oEvent) {
			var sPath = oEvent.getSource().oPropagatedProperties.oBindingContexts.jsonmodel.getPath();
			var oJSONModel = this.getModel("jsonmodel");
			var oTargetObject = oJSONModel.getObject(sPath);
			if (oTargetObject.Indicator === "") {
				oTargetObject.Indicator = "U";
			}
			if (oEvent.getParameter("value").trim().toLowerCase() === "general") {
				oTargetObject.forceEnabled = false;
				oTargetObject.state = "Error";
			} else {
				oTargetObject.forceEnabled = true;
				oTargetObject.state = "None";
			}
			oJSONModel.setProperty(sPath, oTargetObject);
		},

		fnOnFavSubGroupDelete: function(oEvent) {
			if (oEvent.getParameter("pressed")) {
				oEvent.getSource().setPressed(false);
			}
			var sPath = oEvent.getSource().oPropagatedProperties.oBindingContexts.jsonmodel.getPath();
			var oJSONModel = this.getModel("jsonmodel");
			var oTargetObject = oJSONModel.getObject(sPath);
			var oModelI18n = this.getView().getModel("i18n");
			var oModelDialog = new sap.ui.model.json.JSONModel();
			var oFavHeader = oJSONModel.getProperty("/FavHeader");
			if (oTargetObject.Indicator === "" || oTargetObject.Indicator === "D") {
				// case old folder
				if (oEvent.getParameter("pressed")) {
					// oFavHeader = {
					// 	OrderType: "",
					// 	PO: [],
					// 	CO: [],
					// 	MO: []
					// };
					var aFindObject = [];
					if (oFavHeader.OrderType === "PO") {
						aFindObject = oFavHeader.CO.filter(function(oItem) {
							return oItem.DocfavId === oTargetObject.DocfavId;
						});
						aFindObject = aFindObject.concat(oFavHeader.MO.filter(function(oItem) {
							return oItem.DocfavId === oTargetObject.DocfavId;
						}));
					} else if (oFavHeader.OrderType === "CO") {
						aFindObject = oFavHeader.PO.filter(function(oItem) {
							return oItem.DocfavId === oTargetObject.DocfavId;
						});
						aFindObject = aFindObject.concat(oFavHeader.MO.filter(function(oItem) {
							return oItem.DocfavId === oTargetObject.DocfavId;
						}));
					} else if (oFavHeader.OrderType === "MO") {
						aFindObject = oFavHeader.PO.filter(function(oItem) {
							return oItem.DocfavId === oTargetObject.DocfavId;
						});
						aFindObject = aFindObject.concat(oFavHeader.CO.filter(function(oItem) {
							return oItem.DocfavId === oTargetObject.DocfavId;
						}));
					}
					if (aFindObject && aFindObject.length > 0) {
						// handle when user want delete but in the same folder in another ordertype hase value
						oModelDialog.setData({
							title: oModelI18n.getProperty("title.Warning"),
							orderType: oFavHeader.OrderType,
							messageText1: oModelI18n.getProperty("messageConfirmDeleteAll"),
							messageText2: "",
							state: "Error",
							foundOtherGroup: true,
							btn1: oModelI18n.getProperty("btn.delete" + oFavHeader.OrderType),
							iIndex: oEvent.getSource().getParent().getParent().getIndex(),
							sPath: "/SubFolder"
						});
					} else {
						oModelDialog.setData({
							title: oModelI18n.getProperty("title.Warning"),
							orderType: oFavHeader.OrderType,
							messageText1: oModelI18n.getProperty("messageConfirm"),
							messageText2: "",
							state: "Error",
							foundOtherGroup: false,
							btn1: oModelI18n.getProperty("btn.deleteConfirm"),
							iIndex: oEvent.getSource().getParent().getParent().getIndex(),
							sPath: "/SubFolder"
						});
					}
					if (!this._oConfirmDialog) {
						this._oConfirmDialog = sap.ui.xmlfragment("com.siph.orderset.entry.view.orderreview.FavoriteConfirmDialog", this);
						this.getView().addDependent(this._oConfirmDialog);
						this._oConfirmDialog.setModel(oModelDialog, "Value");
						this._oConfirmDialog.setEscapeHandler(this.fnOnCancelConfirmDeleteFavDialog.bind(this));
						this._oConfirmDialog.addStyleClass("sapUiSizeCompact");
					}
					this._oConfirmDialog.open();
				} else {
					// unpressed btn delete
					oTargetObject.Indicator = "";
					oTargetObject.FavoriteItems.map(function(oItemFav) {
						if (oItemFav.IsNew) {
							oItemFav.Indicator = "I";
						} else {
							oItemFav.Indicator = oTargetObject.Indicator;
						}
					});
					oJSONModel.setProperty(sPath, oTargetObject);
					oJSONModel.refresh();
				}

			} else if (oTargetObject.Indicator === "I") {
				// case new folder
				oModelDialog.setData({
					title: oModelI18n.getProperty("title.Warning"),
					orderType: oFavHeader.OrderType,
					messageText1: oModelI18n.getProperty("messageConfirm"),
					messageText2: "",
					state: "Error",
					foundOtherGroup: false,
					btn1: oModelI18n.getProperty("btn.deleteConfirm"),
					iIndex: oEvent.getSource().getParent().getParent().getIndex(),
					sPath: "/SubFolder"
				});
				if (!this._oConfirmDialog) {
					this._oConfirmDialog = sap.ui.xmlfragment("com.siph.orderset.entry.view.orderreview.FavoriteConfirmDialog", this);
					this.getView().addDependent(this._oConfirmDialog);
					this._oConfirmDialog.setModel(oModelDialog, "Value");
					this._oConfirmDialog.setEscapeHandler(this.fnOnCancelConfirmDeleteFavDialog.bind(this));
					this._oConfirmDialog.addStyleClass("sapUiSizeCompact");
				}
				this._oConfirmDialog.open();
			}

		},

		fnOnOKConfirmDeleteAllFavDialog: function(oEvent) {
			var oData = oEvent.getSource().getModel("Value").getData();
			var jsonmodel = this.getModel("jsonmodel");
			var aItems = jsonmodel.getProperty(oData.sPath);
			aItems[oData.iIndex].Indicator = "D";
			aItems[oData.iIndex].FavoriteItems.map(function(oItemFav) {
				oItemFav.Indicator = "D";
			});
			jsonmodel.setProperty(oData.sPath, aItems);
			jsonmodel.refresh();
			if (this._oConfirmDialog) {
				this._oConfirmDialog.close();
				this._oConfirmDialog.destroy();
				this._oConfirmDialog = undefined;
			}
		},

		fnOnOKConfirmDeleteFavDialog: function(oEvent) {
			var oData = oEvent.getSource().getModel("Value").getData();
			var jsonmodel = this.getModel("jsonmodel");
			var aItems = jsonmodel.getProperty(oData.sPath);
			if (oData.sPath === "/FavoriteItems") {
				aItems = this.fnDeleteMultipleArray(aItems, oData.aIndex);
			} else {
				// Delete Folder
				if (aItems[oData.iIndex].Indicator === "I") {
					// delete case add new item
					aItems.splice(oData.iIndex, 1);
				} else {
					// delete case old item
					if (aItems[oData.iIndex].FavoriteItems.length > 0) {
						//don't flag indicator in header , cause has function delete folder all group when user confirm popup
						aItems[oData.iIndex].FavoriteItems.map(function(oItemFav) {
							oItemFav.Indicator = "D";
						});
					} else {
						// if not data in favorite item and not found in other order type , use flag indicator in header
						aItems[oData.iIndex].Indicator = "D";
					}

				}
			}
			jsonmodel.setProperty(oData.sPath, aItems);
			jsonmodel.refresh();
			if (this._oConfirmDialog) {
				this._oConfirmDialog.close();
				this._oConfirmDialog.destroy();
				this._oConfirmDialog = undefined;
			}
		},

		fnDeleteMultipleArray: function(aItemsLocal, aItemsIndex) {
			for (var i = aItemsIndex.length - 1; i >= 0; i--) {
				if (aItemsLocal[aItemsIndex[i]].Indicator === "I") {
					// delete case add new item
					aItemsLocal.splice(aItemsIndex[i], 1);
				} else {
					aItemsLocal[aItemsIndex[i]].Select = false;
					aItemsLocal[aItemsIndex[i]].Indicator = "D";
				}
			}
			return aItemsLocal;
		},

		fnOnCancelConfirmDeleteFavDialog: function(oEvent) {
			if (this._oConfirmDialog) {
				this._oConfirmDialog.close();
				this._oConfirmDialog.destroy();
				this._oConfirmDialog = undefined;
			}
		},

		fnOnDeleteFavItem: function(oEvent) {
			if (!this._oConfirmDialog) {
				var oModelI18n = this.getView().getModel("i18n");
				var oJSONModel = this.getModel("jsonmodel");
				var aItemsFav = oJSONModel.getProperty("/FavoriteItems");
				var aItemSelected = [];
				aItemsFav.map(function(oItem, sIndex) {
					if (oItem.Select) {
						aItemSelected.push(sIndex);
					}
				});
				if (aItemSelected.length === 0) {
					this.dialogErrorMessage(oModelI18n.getProperty("messageSelectOnetoDelete"), oModelI18n.getProperty("title.Warning"), false);
					return;
				}
				this._oConfirmDialog = sap.ui.xmlfragment("com.siph.orderset.entry.view.orderreview.FavoriteConfirmDialog", this);
				this.getView().addDependent(this._oConfirmDialog);

				var oModelDialog = new sap.ui.model.json.JSONModel();
				var oFavHeader = oJSONModel.getProperty("/FavHeader");
				oModelDialog.setData({
					title: oModelI18n.getProperty("title.Warning"),
					orderType: oFavHeader.OrderType,
					messageText1: oModelI18n.getProperty("messageConfirm"),
					messageText2: "",
					state: "Error",
					foundOtherGroup: false,
					btn1: oModelI18n.getProperty("btn.deleteConfirm"),
					aIndex: aItemSelected,
					sPath: "/FavoriteItems"
				});
				this._oConfirmDialog.setModel(oModelDialog, "Value");
				this._oConfirmDialog.setEscapeHandler(this.fnOnCancelConfirmDeleteFavDialog.bind(this));
				this._oConfirmDialog.addStyleClass("sapUiSizeCompact");
			}
			this._oConfirmDialog.open();
		},

		fnOnSelectAll: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var aItemsFavorite = jsonmodel.getProperty("/FavoriteItems");
			var aFavSelected = jsonmodel.getProperty("/FavSelected");
			aItemsFavorite.map(function(oItem) {
				oItem.Select = true;
				aFavSelected.push(oItem);
			});
			jsonmodel.setProperty("/FavSelected", aFavSelected);
			jsonmodel.setProperty("/FavoriteItems", aItemsFavorite);
		},

		fnOnDeSelectAll: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var aItemsFavorite = jsonmodel.getProperty("/FavoriteItems");
			var aFavSelected = jsonmodel.getProperty("/FavSelected");
			aItemsFavorite.map(function(oItem) {
				oItem.Select = false;
				for (var i = aFavSelected.length - 1; i >= 0; i--) {
					if (aFavSelected[i].DocfavId === oItem.DocfavId && aFavSelected[i].DocfavItem === oItem.DocfavItem) {
						aFavSelected.splice(i, 1);
					}
				}
			});
			jsonmodel.setProperty("/FavSelected", aFavSelected);
			jsonmodel.setProperty("/FavoriteItems", aItemsFavorite);
		},

		fnOnSelectedFavorite: function(oEvent) {
			var oJSONModel = this.getModel("jsonmodel");
			// var aItemsFavorite = oJSONModel.getProperty("/FavoriteItems");
			var sPath = oEvent.getSource().oPropagatedProperties.oBindingContexts.jsonmodel.getPath();
			var oFavorite = oJSONModel.getProperty(sPath);
			oFavorite.Select = oEvent.getParameter("selected");
			var aFavSelected = oJSONModel.getProperty("/FavSelected");
			if (!aFavSelected) {
				aFavSelected = [];
			}
			if (oEvent.getParameter("selected")) {
				aFavSelected.push(oFavorite);
			} else {
				for (var i = aFavSelected.length - 1; i >= 0; i--) {
					if (aFavSelected[i].DocfavId === oFavorite.DocfavId && aFavSelected[i].DocfavItem === oFavorite.DocfavItem) {
						aFavSelected.splice(i, 1);
					}
				}
			}

			oJSONModel.setProperty("/FavSelected", aFavSelected);
		},

		onDragFavItemStart: function(oEvent) {
			var oDraggedRow = oEvent.getParameter("target");
			var oDragSession = oEvent.getParameter("dragSession");

			// auto select
			var oJSONModel = this.getModel("jsonmodel");
			var sPath = oDraggedRow.oBindingContexts.jsonmodel.sPath;
			var oTargetObject = oJSONModel.getProperty(sPath);
			oTargetObject.Select = true;
			oJSONModel.setProperty(sPath, oTargetObject);
			// keep the dragged row context for the drop action
			oDragSession.setComplexData("draggedRowContext", oDraggedRow.oBindingContexts);
		},

		onDropTableSubGroup: function(oEvent) {
			if (!typeof oEvent.getParameter("droppedControl").getIndex === 'function') {
				// can't get index cause drag and drop on same table
				return;
			}
			var oDragSession = oEvent.getParameter("dragSession");
			var oDraggedRowContext = oDragSession.getComplexData("draggedRowContext");
			if (!oDraggedRowContext) {
				return;
			}
			var oJSONModel = this.getModel("jsonmodel");
			var aItemsSubFolder = oJSONModel.getProperty("/SubFolder");
			var aItemsFavoriteItems = oJSONModel.getProperty("/FavoriteItems");
			var aSelectedItems = [];
			var iIndex = oEvent.getParameter("droppedControl").getIndex();
			var that = this;
			aItemsFavoriteItems.map(function(oItem) {
				if (oItem.Select) {
					var iMax = that.fnFindMaxNew(aSelectedItems, "DocfavItem");
					if (iMax === 0) {
						iMax = 9000001; // set 9 at first for case create 
					} else {
						iMax = iMax + 1;
					}
					oItem.Select = false;
					var oItemNew = $.extend({}, oItem);
					oItemNew.Indicator = "I";
					oItemNew.IsNew = true;
					oItemNew.DocfavId = aItemsSubFolder[iIndex].DocfavId;
					oItemNew.DocfavItem = iMax + "";
					if (oItemNew.InfusionItem && oItemNew.InfusionItem.length > 0) {
						delete oItemNew.InfusionItem;
						oItemNew.InfusionItem = $.extend(true, [], oItem.InfusionItem);
						oItemNew.InfusionItem.map(function(oItemInf) {
							oItemInf.DocfavId = aItemsSubFolder[iIndex].DocfavId;
							oItemInf.DocfavItem = iMax + "";
						});
					}
					aSelectedItems.push(oItemNew);
				}
			});
			aItemsSubFolder[iIndex].FavoriteItems = aItemsSubFolder[iIndex].FavoriteItems.concat(aSelectedItems);
			oJSONModel.setProperty("/SubFolder", aItemsSubFolder);
			oJSONModel.refresh();
			// oJSONModel.setProperty("/FavoriteItems", aItemsSubFolder[iIndex].FavoriteItems);
			// reset the rank property and update the model to refresh the bindings
			// this.oProductsModel.setProperty("Rank", this.config.initialRank, oDraggedRowContext);
			// this.oProductsModel.refresh(true);
		},

		fnOnImportFavListDialog: function(oEvent) {
			var that = this;
			var oJSONModel = this.getModel("jsonmodel");
			var oReviewModel = oJSONModel.getProperty("/reviewModel");

			var oFavHeader = oJSONModel.getProperty("/FavHeader");
			// var aItemsFavoriteItems = oJSONModel.getProperty("/FavoriteItems");
			var aImportList = [];
			aImportList = oJSONModel.getProperty("/FavSelected");

			var oModelI18n = this.getView().getModel("i18n");
			var text = "";
			var title = "";

			// aImportList = aItemsFavoriteItems.filter(function(oItemFav) {
			// 	return oItemFav.Select;
			// });
			var aDrugInactive = aImportList.filter(function(oItemImportList) {
				return oItemImportList.DrugInactiveInd === "X";
			});
			if (aImportList.length > 0 && (aDrugInactive.length === 0 || this.formatter.isModeMRPharmacist(oJSONModel.getProperty(
					"/patientDetail").MODE))) {
				if (oFavHeader.OrderType === "PO") {
					aImportList.map(function(oItem) {
						oItem = that.fnNewPOFromFavorite(oItem);
					});
					if (oReviewModel.editPOList.length > 0) {
						aImportList = aImportList.concat(oReviewModel.editPOList);
					}
					oReviewModel.editPOList = $.extend([], aImportList);
				} else if (oFavHeader.OrderType === "CO") {
					aImportList.map(function(oItem) {
						oItem = that.fnNewCOFromFavorite(oItem);
					});
					if (oReviewModel.editCOList.length > 0) {
						aImportList = aImportList.concat(oReviewModel.editCOList);
					}
					oReviewModel.editCOList = $.extend([], aImportList);
				} else if (oFavHeader.OrderType === "MO") {
					// in case 'MO' fill data on call back function
					aImportList.map(function(oItem) {
						that.fnNewMOFromFavorite(oItem);
					});
					// oReviewModel.editMOList = $.extend([], aImportList);
				}
				oJSONModel.setProperty("/reviewModel", oReviewModel);
				oJSONModel.refresh();
				that.fnCheckEnabledAddUpdate();

				this.closeFavListDialog();
			} else {
				if (aDrugInactive.length > 0) {
					text = oModelI18n.getProperty("errorDrugFavoriteInactive");
					title = oModelI18n.getProperty("errorDialogTitleImportFav");
					this.dialogMsg(title, text, "C");
				} else {
					// in case no data from filter
					text = oModelI18n.getProperty("importNotification");
					title = oModelI18n.getProperty("importNotificationTitle");
					this.dialogMsg(title, text, "I");
				}

			}
			//this.closeFavListDialog();
		},

		fnNewPOFromFavorite: function(oItem) {
			var oJSONModel = this.getModel("jsonmodel");
			var loggedOnUser = oJSONModel.getProperty("/loggedPhysicianInfo");
			var iPriority = 0;
			if (!isNaN(parseInt(oItem.Priority))) {
				iPriority = parseInt(oItem.Priority);
			}
			var sOrderStatusDesc = "";
			if (oItem.PorderStatus === "PRE") {
				sOrderStatusDesc = "Prepared";
			} else if (oItem.PorderStatus === "REL") {
				sOrderStatusDesc = "Released";
			} else if (oItem.PorderStatus === "CON") {
				sOrderStatusDesc = "Confirmed";
			}
			oItem.type = "PO";
			// oItem.issueBy = loggedOnUser.FullName;
			oItem.issueBy = loggedOnUser.Name;
			oItem.ContinuousOrd = this.formatter.convertABAPFlagToBoolean(oItem.ContinuousOrd);
			oItem.OrderTo = oItem.OrderTo;
			oItem.OrderToDesc = "";
			oItem.Ordur = this.formatter.removeInsignificantZero(oItem.Ordur);
			oItem.Orduru = (oItem.Orduru) ? oItem.Orduru : "TAG";
			oItem.Editable = true;
			oItem.PorderId = oItem.PorderId;
			oItem.PorderStatus = oItem.PorderStatus;
			oItem.PorderTxt = oItem.PorderTxt;
			oItem.Priority = iPriority;
			oItem.RecipientDeptOu = "";
			oItem.RecipientNursOu = "";
			oItem.Comment = oItem.CommentTxt;
			oItem.CurrentDate = null;
			oItem.PerformDate = null;
			oItem.PerformTime = "";
			oItem.PerformEndDate = null;
			oItem.PerformEndTime = "";
			oItem.CaseType = oItem.CaseType;
			oItem.CaseTypeDesc = this.formatter.formatCaseTypeDesc(oItem.CaseType);
			oItem.OrderType = oItem.PorderTypId;
			oItem.OrderTypeDesc = oItem.Porder_typ_txt;
			oItem.OrderStatus = oItem.PorderStatus;
			oItem.OrderStatusDesc = sOrderStatusDesc;
			oItem.ChangeLog = [];
			oItem.ActiveFlag = "X";
			var timeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
				pattern: "HH:mm:ss"
			});
			oItem.CurrentDate = new Date();
			oItem.PerformDate = new Date();
			oItem.PerformTime = timeFormat.format(new Date(oItem.PerformDate.getTime()));

			var iDuration = parseInt(oItem.Ordur);
			if (!isNaN(iDuration) && iDuration > 0) {
				oItem.PerformEndDate = new Date();
				oItem.PerformEndDate.setDate(oItem.PerformDate.getDate() + iDuration);
				oItem.PerformEndTime = oItem.PerformTime;
				oItem.ContinuousOrd = (iDuration === 1) ? false : true;
			} else {
				oItem.PerformEndDate = null;
				oItem.PerformEndTime = "";
				oItem.ContinuousOrd = true;
			}
			return oItem;
		},

		fnNewCOFromFavorite: function(oItem) {
			var oJSONModel = this.getModel("jsonmodel");
			var loggedOnUser = oJSONModel.getProperty("/loggedPhysicianInfo");
			oItem.type = "CO";
			oItem.ContinuousOrd = false;
			oItem.date = "";
			oItem.time = "";
			oItem.line1 = oItem.ServiceText;
			oItem.line2 = "";
			// oItem.issueBy = loggedOnUser.FullName;
			oItem.issueBy = loggedOnUser.Name;
			oItem.color = "none";
			oItem.IsNew = true;
			oItem.Cordtypid = oItem.Cordtypid;
			oItem.Orgfa = oItem.Orgfa;
			oItem.Orgpf = oItem.Orgpf;
			oItem.Priority = parseInt(oItem.Ordpri);
			oItem.Seq = "";
			oItem.Talst = oItem.Talst;
			oItem.ServiceText = oItem.ServiceText;
			oItem.ServiceCat = oItem.ServiceCat;
			oItem.ServiceCatText = oItem.ServiceCatText;
			oItem.Hierarchy = oItem.Hierarchy;
			oItem.Qty = this.formatter.removeInsignificantZero(oItem.Qty);
			oItem.CurrentDate = null;
			oItem.PerformDate = null;
			oItem.PerformTime = "";
			oItem.Comment = oItem.Comment;
			oItem.ChangeLog = [];
			oItem.ActiveFlag = "X";
			var timeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
				pattern: "HH:mm:ss"
			});
			oItem.CurrentDate = new Date();
			oItem.PerformDate = new Date();
			oItem.PerformTime = timeFormat.format(new Date(oItem.PerformDate.getTime()));
			oItem.Anesthetist = this.formatter.convertABAPFlagToBoolean(oItem.Anesthetist);
			oItem.Contrast = this.formatter.convertABAPFlagToBoolean(oItem.Contrast);
			oItem.AnesthetistFlag = (oItem.AnesthetistFlag) ? oItem.AnesthetistFlag : "";
			oItem.ContrastFlag = (oItem.ContrastFlag) ? oItem.ContrastFlag : "";
			oItem.QtyVS = "None";
			oItem.QtyVSText = "";
			oItem.PerformDateVS = "None";
			oItem.PerformDateVSText = "";
			oItem.IsConfirmed = "";
			oItem.SubGroupId = (oItem.SubGroupId) ? oItem.SubGroupId : "";
			oItem.hasGrouping = false;
			oItem.parentItemNo = "";
			oItem.pendingOffGrouping = false;
			oItem.ItemGrouping = [];
			return oItem;
		},

		fnNewMOFromFavorite: function(oItem) {
			var oJSONModel = this.getModel("jsonmodel");
			var loggedOnUser = oJSONModel.getProperty("/loggedPhysicianInfo");
			var timeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
				pattern: "HH:mm:ss"
			});
			var oReviewModel = oJSONModel.getProperty("/reviewModel");
			var oDrug = {};

			var patientObj = oJSONModel.getProperty("/patientDetail");
			var caseType = patientObj.FALAR;

			oDrug.color = "none";
			oDrug.IsNew = true;
			// oDrug.issueBy = loggedOnUser.FullName;
			oDrug.issueBy = loggedOnUser.Name;
			oDrug.ActiveFlag = "X";
			oDrug.type = "MO";

			oDrug.Strgthdos = oItem.StrgthDos;
			oDrug.CompUsed = oItem.CompUsed;
			oDrug.CompType = oItem.CompType;
			oDrug.Agentid = (oDrug.CompType === "A") ? oDrug.CompUsed : "";
			oDrug.Aprouid = oItem.Aprouid;
			oDrug.Aprou = oItem.Aprou;
			oDrug.Descr = oItem.Descr;

			oDrug.BolusDose = false;

			oDrug.Calcdur = oItem.Calcdur;
			oDrug.CalcdurEnabled = true;
			oDrug.Calcduru = oItem.Calcduru;
			oDrug.CalcduruEnabled = true;
			//			oDrug.CaseType = oItem.CaseType;
			oDrug.CaseType = caseType;

			oDrug.CreateDate = new Date();
			oDrug.CreateTime = timeFormat.format(new Date(oDrug.CreateDate.getTime()));

			oDrug.CycleCode = oItem.CycleCode;
			oDrug.CycleText = oItem.CycleText;
			oDrug.CycleEnabled = true;
			oDrug.Compound = this.formatter.convertABAPFlagToBoolean(oItem.Compound);
			oDrug.CurrentDate = new Date();
			// add logic to check continuous order
			oDrug.ContinuousOrd = this.formatter.convertABAPFlagToBoolean(oItem.ContinuousOrd);

			oDrug.DateFrom = oDrug.CreateDate;
			oDrug.TimeFrom = oDrug.CreateTime;
			oDrug.DateFromEnabled = true;
			oDrug.DateFromState = "None";
			oDrug.Disppkg = oItem.Disppkg;
			oDrug.Dispquan = oItem.Dispquan;
			oDrug.DispquanEnabled = true;
			oDrug.Dispquanu = oItem.Dispquanu;

			oDrug.DosageForm = oItem.Phform; // drug info
			oDrug.Dose = this.formatter.removeInsignificantZero(oItem.Dose);
			oDrug.DoseEnabled = true;
			oDrug.DoesState = "None";
			oDrug.DoseUnit = oItem.DoseUnit;
			oDrug.DoseUnitEnabled = true;
			oDrug.DoseUnitInfVisible = false;
			oDrug.DoseUnitDesc = oItem.DoseUnitDesc;

			// oDrug.DrugCat = oItem.Medgroup;
			oDrug.Descrlt = oItem.Motx;
			oDrug.DrugName = oItem.Drugname;
			oDrug.Drugid = oItem.Drugid;

			oDrug.Mon = this.formatter.convertABAPFlagToBoolean(oItem.Mon);
			oDrug.Tue = this.formatter.convertABAPFlagToBoolean(oItem.Tue);
			oDrug.Wed = this.formatter.convertABAPFlagToBoolean(oItem.Wed);
			oDrug.Thu = this.formatter.convertABAPFlagToBoolean(oItem.Thu);
			oDrug.Fri = this.formatter.convertABAPFlagToBoolean(oItem.Fri);
			oDrug.Sat = this.formatter.convertABAPFlagToBoolean(oItem.Sat);
			oDrug.Sun = this.formatter.convertABAPFlagToBoolean(oItem.Sun);

			oDrug.ItemNo = "";

			oDrug.Locdesc = oItem.Locdesc;
			oDrug.Locid = oItem.Locid;
			oDrug.Meal = oItem.Meal;
			oDrug.Meordid = "";
			oDrug.Moprint = oItem.Moprint === "020" ? true : false;
			oDrug.Moprn = this.formatter.convertABAPFlagToBoolean(oItem.Moprn);
			oDrug.MoprnEnabled = true;
			oDrug.Mostx = oItem.Mostx;
			oDrug.Motx = oItem.Motx;

			oDrug.OrdersetId = "";
			oDrug.OrdersetVersion = "";

			oDrug.Ordur = oItem.Ordur;
			oDrug.OrdurEnabled = true;
			oDrug.Orduru = oItem.Orduru;
			oDrug.OrduruEnabled = true;
			oDrug.OrduruDesc = oItem.OrduruDesc;
			oDrug.DateTo = null;
			oDrug.TimeTo = "";
			/*			
						var iDuration = parseInt(oItem.Ordur);
						if (!isNaN(iDuration) && iDuration > 0 && oDrug.Orduru === "TAG") {
							oDrug.DateTo = new Date();
							oDrug.DateTo.setDate(oItem.PerformDate.getDate() + iDuration);
							oDrug.TimeTo = oDrug.TimeFrom;
						}
			*/
			oDrug.DurstrOut = oItem.DurstrOut;
			oDrug.DurstrOutEnabled = true;
			oDrug.DurstrOutState = "None";
			oDrug.Durstru = oItem.Durstru;
			oDrug.DurstruEnabled = true;
			oDrug.DurstruState = "None";

			var jsonmodel = this.getModel("jsonmodel");
			var patientObj = jsonmodel.getProperty("/patientDetail");
			var sPurpose = "3";
			if (patientObj.OUTYPE === "2") {
				var SelectedPurpose = this.byId("multipleMORadioIPDOPD").getSelectedIndex();
				if (SelectedPurpose === 1) { //OPD
					sPurpose = "1";
					var cycleObject = {};
					var cycleList = jsonmodel.getProperty("/cacheCycle");
					for (var i = 0; i < cycleList.length; i++) {
						if (cycleList[i].N1id === "STAT") {
							cycleObject = cycleList[i];
							break;
						}
					}
					oDrug.CycleCode = "STAT";
					oDrug.CycleText = cycleObject.N1ztxt;
					oDrug.Moprint = true;
				}
			}
			oDrug.Purpose = sPurpose;
			oDrug.Prncstx = oItem.Prncstx;
			oDrug.PrncstxLtx = (oItem.PrncstxLtx) ? oItem.PrncstxLtx : "";
			oDrug.ReqField = false;
			oDrug.Route = oItem.Aprou;
			oDrug.RouteDesc = oItem.AprouDesc;
			oDrug.Seq = "";
			oDrug.SolutionFlag = false;
			oDrug.FirstDoseInd = false;
			oDrug.dayOfWeekText = "";
			oDrug.descrText = "";
			oDrug.duration = "";
			oDrug.folderId = "";
			oDrug.isActive = true;
			oDrug.isFolder = false;
			oDrug.mandatory = false;
			oDrug.drugType = "";
			oDrug.MainDrug = "";
			oDrug.InfusionItem = [];
			oDrug.updOrdurMass = "";
			oDrug.updOrduruMass = oItem.Orduru;
			oDrug.ExtDrug = oItem.ExtDrug;
			oDrug.ValidationTime = null;
			if (this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
				oDrug.Dispquan = "";
				oDrug.Dispquanu = "";
				oDrug.ContinuousOrd = true;
				oDrug.DateFrom = null;
				oDrug.TimeFrom = "";
				oDrug.DateTo = new Date();
				oDrug.TimeTo = timeFormat.format(new Date(oDrug.DateTo.getTime()));

				oDrug.PmdCompliance = true;
				oDrug.PmdRemark = (oDrug.PmdRemark) ? oDrug.PmdRemark : "";
				//oDrug.PmdEmpRespId = oDrug.PhysicianID;
				oDrug.PmdEmpRespId = loggedOnUser.VMA;
				oDrug.PmdEmpRespName = loggedOnUser.Name;
				oDrug.PmdDokar = (oDrug.PmdDokar) ? oDrug.PmdDokar : patientObj.DOKAR;
				oDrug.PmdDoknr = (oDrug.PmdDoknr) ? oDrug.PmdDoknr : patientObj.DOKNR;
				oDrug.PmdDoktl = (oDrug.PmdDoktl) ? oDrug.PmdDoktl : patientObj.DOKTL;
				oDrug.PmdDokvr = (oDrug.PmdDokvr) ? oDrug.PmdDokvr : patientObj.DOKVR;
				oDrug.PmdDtid = (oDrug.PmdDtid) ? oDrug.PmdDtid : patientObj.MODE;
				oDrug.PmdLastDate = (oDrug.PmdLastDate) ? oDrug.PmdLastDate : null;
				oDrug.PmdLastTime = (oDrug.PmdLastTime) ? this.formatter.formatTimeObjToStrNoSecond(oDrug.PmdLastTime.ms) : "00:00";
			}

			if (oItem.InfusionItem && oItem.InfusionItem.length > 0) {
				oItem.InfusionItem.map(function(oItemFav) {
					var oInfusion = {};
					oInfusion.DocfavId = oItemFav.DocfavId;
					oInfusion.DocfavItem = oItemFav.DocfavItem;
					oInfusion.InfSeqNo = oItemFav.InfSeqNo;
					oInfusion.Drugid = oItemFav.Drugid;
					oInfusion.Drugname = oItemFav.DrugName;
					oInfusion.Motx = oItemFav.Motx;
					oInfusion.Drugtyp = oItemFav.Drugtyp;
					oInfusion.ActiveIngre = oInfusion.Drugtyp === "2" ? true : false;
					oInfusion.Solution = oInfusion.Drugtyp === "3" ? true : false;
					oInfusion.Recquan = oItemFav.Recquan;
					oInfusion.Recquanu = oItemFav.Recquanu;
					oInfusion.UOMSelectedKey = oInfusion.Recquanu;
					oInfusion.FinalDose = oItemFav.FinalDose;
					oInfusion.FinalDoseu = oItemFav.FinalDoseu;
					oDrug.InfusionItem.push(oInfusion);
				});
			}
			oDrug.InfusionFlag = "";
			if (oDrug.InfusionItem.length > 0) {
				oDrug.InfusionFlag = "X";
			}
			oDrug.OwnQuant = 0;
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var oFavHeader = jsonmodel.getProperty("/FavHeader");
			var that = this;
			this.getDrugDetailforOrderMed(oDrug, function(oDataResponse, oResponse) {
				oDrug.Motype = ""; // drug info
				oDrug.Motypid = oDataResponse.Motype; // drug info
				oDrug.DrugCat = oDataResponse.Medgroup;
				oDrug.DrugInactiveInd = oDataResponse.DrugInactiveInd;
				if (reviewModel.sectionMode === "DISCHARGE") {
					oDrug.Motypid = "45";
				}
				if (that.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
					oDrug.Motypid = "20";
				}
				var aOrderType = jsonmodel.getProperty("/cacheAllMOOrderType");
				for (var iIndex = 0; iIndex < aOrderType.length; iIndex++) {
					if (oDrug.Motypid === aOrderType[iIndex].Motypid) {
						oDrug.Motype = aOrderType[iIndex].Motyp;
						break;
					}
				}
				if (oDataResponse.DosageUnitSet && oDataResponse.DosageUnitSet.results) {
					oDataResponse.DosageUnitSet.results.map(function(oItemDosageUnit) {
						oItemDosageUnit.UnitComp = oItemDosageUnit.UnitComp.toUpperCase();
					});
				}
				oDrug.CpoeType = oDataResponse.CpoeType; // drug info
				oDrug.Indisdos = oDataResponse.Indisdos; // drug info
				oDrug.BaseUnit = oDataResponse.BaseUnit; // drug info
				oDrug.UNDIVUNITIND = oDataResponse.UNDIVUNITIND; // drug info
				oDrug.DoseUnitList = oDataResponse.DosageUnitSet.results;
				oDrug.DurationUnitList = oDataResponse.InfusionFRateDurUnitSet.results;
				oDrug.FlowrateADRate = oDataResponse.InfusionFRateADRateSet.results;
				oDrug.dosageUnit = oDataResponse.DosageUnitSet.results;
				// UOMList
				var infUnitList = oFavHeader.UOMList;
				for (var i = 0; i < oDrug.InfusionItem.length; i++) {
					oDrug.InfusionItem[i].UOMList = [];
					for (var j = 0; j < infUnitList.length; j++) {
						if (oDrug.InfusionItem[i].DocfavId === infUnitList[j].OrdersetId &&
							oDrug.InfusionItem[i].DocfavItem === infUnitList[j].OrdersetVersion &&
							oDrug.InfusionItem[i].Drugid === infUnitList[j].Drugid) {
							oDrug.InfusionItem[i].UOMList.push(infUnitList[j]);
						}
					}
				}
				for (i = 0; i < oDataResponse.DosageUnitSet.results.length; i++) {
					if (oDataResponse.DosageUnitSet.results[i].Unit === oDataResponse.Unit && oDataResponse.DosageUnitSet.results[i].Agentid ===
						oDataResponse.Agentid) {
						oDrug.DoseUnitDesc = oDataResponse.DosageUnitSet.results[i].UnitComp;
						var iOwnQuant = 0;
						if (!isNaN(parseFloat(oDataResponse.DosageUnitSet.results[i].Quant))) {
							iOwnQuant = parseFloat(oDataResponse.DosageUnitSet.results[i].Quant);
						}
						oDrug.OwnQuant = iOwnQuant;
						break;
					}
				}
				that.onMultipleMOCalInfusionWithCallback(oDrug, false, function(oDrugResponse) {
					// oReviewModel.editMOList.unshift(oDrug);
					oDrugResponse.InfusionItem.map(function(oItemDrug) {
						oItemDrug.DrugName = oItemDrug.Drugname;
						oItemDrug.ActiveIngre = oItemDrug.Drugtyp === "2" ? true : false;
						oItemDrug.Solution = oItemDrug.Drugtyp === "3" ? true : false;
					});
					oDrugResponse.Calcdur = that.formatter.removeInsignificantZero(oDrugResponse.Calcdur);
					oDrugResponse.DurstrOut = that.formatter.removeInsignificantZero(oDrugResponse.DurstrOut);
					oReviewModel.editMOList.unshift(oDrugResponse);
					oJSONModel.setProperty("/reviewModel", oReviewModel);
					oJSONModel.refresh();
					that.fnCheckEnabledAddUpdate();
					that.fillBGColor();
				}, function(oError) {
					// calculate error
				});
			}, function(oError) {
				// cannot get drug info
			});
		},

		closeFavListDialog: function() {
			if (this._oFavListItemDialog) {
				this.setAppNotBusy();
				this._oFavListItemDialog.close();
				this._oFavListItemDialog.destroy();
				this._oFavListItemDialog = undefined;
			}
		},

		onMessagePopoverPressNew: function() {
			if (!this._oCDSCheckDialog) {
				this._oCDSCheckDialog = sap.ui.xmlfragment("com.siph.orderset.entry.view.orderreview.CDSCheckDialog", this);
				this.getView().addDependent(this._oCDSCheckDialog);

				//Default Value
				this.setMessageDialogTitleDefault();
			}
			this._oCDSCheckDialog.open();
			//this.setCDSMandatoryColor();
		},

		onCloseCDSCheckDialog: function() {
			var messageLogDialogType = this.getModel("jsonmodel").getProperty("/messageLogDialog/Type");
			if (messageLogDialogType !== "CDS") {
				this.clearMsgPopoverData();
			}
			this.closeCDSCheckDialog();
		},

		closeCDSCheckDialog: function() {
			if (this._oCDSCheckDialog) {
				this._oCDSCheckDialog.close();
				this._oCDSCheckDialog.destroy();
				this._oCDSCheckDialog = undefined;
			}
		},

		onPressMODrugType: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var buttonDrugType = oEvent.getParameter("id");
			var drugType = "";

			if (buttonDrugType.indexOf("GeneralDrug") > 1) {
				drugType = "1";
				this.byId("editInfusion").setPressed(false);
				this.byId("editIVFluid").setPressed(false);
			} else if (buttonDrugType.indexOf("Infusion") > 1) {
				drugType = "2";
				this.byId("editGeneralDrug").setPressed(false);
				this.byId("editIVFluid").setPressed(false);
			} else if (buttonDrugType.indexOf("IVFluid") > 1) {
				drugType = "3";
				this.byId("editGeneralDrug").setPressed(false);
				this.byId("editInfusion").setPressed(false);
			}
			jsonmodel.setProperty("/moButtonDrugType", drugType);
		},

		//Favorite Fragment Logic =========== Start ===================
		onTreeDragStart: function(oEvent) {
			var oTree = sap.ui.getCore().byId("favTree");
			var oBinding = oTree.getBinding("items");
			var oDragSession = oEvent.getParameter("dragSession");
			var oDraggedItem = oEvent.getParameter("target");
			var iDraggedItemIndex = oTree.indexOfItem(oDraggedItem);
			var aSelectedIndices = oTree.getBinding("items").getSelectedIndices();
			var aSelectedItems = oTree.getSelectedItems();
			var aDraggedItemContexts = [];

			var oDraggedObject = oDraggedItem.getBindingContext("jsonmodel").getObject();
			if (oDraggedObject.isFolder) {
				//oEvent.preventDefault();
				//this.showMessage("To reorder folder, please make a right-click and select UP or DOWN");
				//return;
			}

			if (aSelectedItems.length > 0) {
				// If items are selected, do not allow to start dragging from a item which is not selected.
				if (aSelectedIndices.indexOf(iDraggedItemIndex) === -1) {
					oEvent.preventDefault();
				} else {
					for (var i = 0; i < aSelectedItems.length; i++) {
						aDraggedItemContexts.push(oBinding.getContextByIndex(aSelectedIndices[i]));
					}
				}
			} else {
				aDraggedItemContexts.push(oBinding.getContextByIndex(iDraggedItemIndex));
			}

			oDragSession.setComplexData("hierarchymaintenance", {
				draggedItemContexts: aDraggedItemContexts
			});
		},

		onTreeDrop: function(oEvent) {
			var oTree = sap.ui.getCore().byId("favTree");
			var oBinding = oTree.getBinding("items");
			var oDragSession = oEvent.getParameter("dragSession");
			var oDroppedItem = oEvent.getParameter("droppedControl");
			var aDraggedItemContexts = oDragSession.getComplexData("hierarchymaintenance").draggedItemContexts;
			var iDroppedIndex = oTree.indexOfItem(oDroppedItem);
			var oNewParentContext = oBinding.getContextByIndex(iDroppedIndex);

			if (aDraggedItemContexts.length === 0 || !oNewParentContext) {
				return;
			}

			var oModel = oTree.getBinding("items").getModel();
			var oNewParent = oNewParentContext.getProperty();

			//Validation
			if (oDragSession.getDropPosition() === "On") {
				if (aDraggedItemContexts[0].getObject().isFolder) { //Drag Folder
					this.showMessage("Cannot move folder into another folder or item.");
					return;
				} else { //Drag Item
					if (!oNewParent.isFolder) {
						this.showMessage("Please drop item to folder.");
						return;
					}
				}
			} else if (oDragSession.getDropPosition() === "Before") {
				this.showMessage("Before");
				if (aDraggedItemContexts[0].getObject().isFolder) { //Drag Folder
				} else { //Drag Item
				}
			}
			if (oDragSession.getDropPosition() === "After") {
				this.showMessage("After");
				if (aDraggedItemContexts[0].getObject().isFolder) { //Drag Folder
				} else { //Drag Item
				}
			}

			if (oDragSession.getDropPosition() === "On") {
				// In the JSON data of this example the children of a node are inside an array with the name "categories".
				if (!oNewParent.nodes) {
					oNewParent.nodes = []; // Initialize the children array.
				}

				for (var i = 0; i < aDraggedItemContexts.length; i++) {
					if (oNewParentContext.getPath().indexOf(aDraggedItemContexts[i].getPath()) === 0) {
						// Avoid moving a node into one of its child nodes.
						continue;
					}

					// Copy the data to the new parent.
					oNewParent.nodes.push(aDraggedItemContexts[i].getProperty());

					// Remove the data. The property is simply set to undefined to preserve the tree state (expand/collapse states of nodes).
					oModel.setProperty(aDraggedItemContexts[i].getPath(), undefined, aDraggedItemContexts[i], true);
				}
			} else if (oDragSession.getDropPosition() === "Before") {
				if (aDraggedItemContexts[0].getObject().isFolder) { //Drag Folder
					var targetDrop = oDroppedItem;
					while (!targetDrop.getBindingContext("jsonmodel").getObject().isFolder) {
						targetDrop = targetDrop.getParentNode();
						if (targetDrop === undefined) {
							break;
						}
					}

					//insert node at specify index
					var targetDropPath = targetDrop.getBindingContextPath().split("/");
					var targetDropIndex = parseInt(targetDropPath[targetDropPath.length - 1]);
					oModel.getData().reviewModel.favoriteList.splice(targetDropIndex, 0, aDraggedItemContexts[0].getObject());

					//Remove old node
					var targetDeletePath = aDraggedItemContexts[0].getPath().split("/");
					var targetDeleteIndex = parseInt(targetDeletePath[targetDeletePath.length - 1]);
					oModel.getData().reviewModel.favoriteList.splice(targetDeleteIndex + 1, 1);

					oModel.refresh();

				} else { //Drag Item
				}
			} else if (oDragSession.getDropPosition() === "After") {
				if (aDraggedItemContexts[0].getObject().isFolder) { //Drag Folder
					var targetDrop = oDroppedItem;
					while (!targetDrop.getBindingContext("jsonmodel").getObject().isFolder) {
						targetDrop = targetDrop.getParentNode();
						if (targetDrop === undefined) {
							break;
						}
					}

					//insert node at specify index
					var targetDropPath = targetDrop.getBindingContextPath().split("/");
					var targetDropIndex = parseInt(targetDropPath[targetDropPath.length - 1]);
					oModel.getData().reviewModel.favoriteList.splice(targetDropIndex + 1, 0, aDraggedItemContexts[0].getObject());

					//Remove old node
					var targetDeletePath = aDraggedItemContexts[0].getPath().split("/");
					var targetDeleteIndex = parseInt(targetDeletePath[targetDeletePath.length - 1]);
					oModel.getData().reviewModel.favoriteList.splice(targetDeleteIndex, 1);

					oModel.refresh();

				} else { //Drag Item
				}
			}
		},

		onAddNewFavFolder: function() {
			var jsonmodel = this.getModel("jsonmodel");
			jsonmodel.getData().reviewModel.favoriteList.push({
				name: "New Folder",
				isFolder: true
			});
			jsonmodel.refresh();
		},

		clearAllSections: function() {
			// if (this.byId("fixFlexLayout")) {
			// 	var fixFlexArray = this.byId("fixFlexLayout").getContent();
			// } else {
			// 	var fixFlexArray = this.getView().getParent().getContent();
			// }
			var oRootView = this.getOrderReviewHomeRootView();
			var fixFlexArray = oRootView.byId("fixFlexLayout").getContent();

			for (var i = 0; i < fixFlexArray.length; i++) {
				fixFlexArray[i].setVisible(false);
			}

			//Reset Mode
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			reviewModel.sectionMode = "";
			reviewModel.sectionType = "";
			reviewModel.buttonID = "";

			var bIsDischargeMode = jsonmodel.getProperty("/dischargeMode");
			if (bIsDischargeMode) {
				oRootView.byId("DischargeNewOrderBtn").setPressed(false);
				oRootView.byId("DischargeCopyOrderMO").setPressed(false);
			}

			if (this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE) || jsonmodel.getProperty("/medReconcileMode")) {
				oRootView.byId("sIdNewOrderBtn").setPressed(false);
				oRootView.byId("CopyBtn").setPressed(false);
				if (jsonmodel.getProperty("/medReconcileMode")) {
					oRootView.byId("sIdMRImport").setPressed(false);
				}
			}

			//reset togget button state
			this.clearAllUIState();
		},

		getDrugUnit: function(moData, index, editMOList) {
			this.setAppBusy();
			var that = this;
			var jsonmodel = this.getModel("jsonmodel");
			var oDataModel = this.getModel();
			var drugId = moData.Drugid;
			var readPath = "/DrugInfoSet(Drugid='" + drugId + "')/";
			var patientObj = jsonmodel.getProperty("/patientDetail");
			var InfusionFlag = "";
			if (moData.InfusionItem.length > 0) {
				InfusionFlag = "X";
			}

			var meordidFilter = moData.Meordid;
			if (moData.Meordid === "" && moData.MeordidOri) {
				meordidFilter = moData.MeordidOri;
			}

			var filterStr = "Drugid eq '" + drugId + "' and Meordid eq '" + meordidFilter + "' and InfusionFlag eq '" + InfusionFlag +
				"' and Bewty eq '" + patientObj.BEWTY + "'";

			filterStr = filterStr + " and Einri eq 'SIPH'";

			oDataModel.read(readPath, {
				urlParameters: {
					"$expand": "DosageUnitSet,InfusionDoseUnitSet,InfusionFRateDurUnitSet,InfusionFRateADRateSet,InfusionItemSet,StdOrdMOSet",
					"$filter": filterStr
				},
				success: function(oData, response) {
					that.setAppNotBusy();
					var path = "/reviewModel/editMOList/" + index;
					// moData.Strgthdos = oData.Strgthdos;
					moData.BaseUnit = oData.BaseUnit; // drug info	
					moData.DrugCat = oData.Medgroup;
					moData.DosageForm = oData.Phform;
					moData.DoseUnitList = oData.DosageUnitSet.results;
					moData.DoseUnitList.map(function(oItemDosageUnit) {
						oItemDosageUnit.UnitComp = oItemDosageUnit.UnitComp.toUpperCase();
					});
					for (var i = 0; i < moData.DoseUnitList.length; i++) {
						if (moData.DoseUnitList[i].Unit === moData.DoseUnit && moData.DoseUnitList[i].Agentid === moData.Agentid) {
							moData.DoseUnitDesc = moData.DoseUnitList[i].UnitComp;
							var iOwnQuant = 0;
							if (!isNaN(parseFloat(moData.DoseUnitList[i].Quant))) {
								iOwnQuant = parseFloat(moData.DoseUnitList[i].Quant);
							}
							moData.OwnQuant = iOwnQuant;
							break;
						}
					}
					moData.DurationUnitList = oData.InfusionFRateDurUnitSet.results;
					moData.DurationUnitList.unshift({
						DrugId: "",
						Unit: "",
						UnitDesc: ""
					});
					moData.FlowrateADRate = oData.InfusionFRateADRateSet.results;
					var infUnitList = oData.InfusionDoseUnitSet.results;
					//moData.DurationUnitList = 

					for (var i = 0; i < moData.InfusionItem.length; i++) {
						for (var j = 0; j < infUnitList.length; j++) {
							if (moData.InfusionItem[i].Drugid === infUnitList[j].Drugid) {
								moData.InfusionItem[i].UOMList.push(infUnitList[j]);
							}
						}
					}
					if (editMOList) {
						editMOList.unshift(moData);
						jsonmodel.refresh();
					} else {
						jsonmodel.setProperty(path, moData);
					}
					that.fnCheckEnabledAddUpdate();
					if (that.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
						that.fillBGColor();
					}

				},
				error: function(oError) {
					that.setAppNotBusy();
				}
			});

		},

		getSelectedTableData: function(returnArray, startNode) {
			if (startNode.children !== undefined) {
				for (var i = 0; i < startNode.children.length; i++) {
					var currentObject = startNode.children[i];
					if (!currentObject.isFolder && currentObject.triCBState === 'Checked') {
						returnArray.push(currentObject);
					}

					returnArray = this.getSelectedTableData(returnArray, currentObject);
				}
			}
			return returnArray;
		},

		setStatusforMOFields: function(moData) {

			moData.CycleVS = "None";
			moData.DateFromVS = "None";
			moData.DispquanVS = "None";
			moData.DoseVS = "None";
			moData.DoseVS = "None";
			moData.DurstrOutVS = "None";
			moData.DurstruVS = "None";
			moData.OrdurVS = "None";
			moData.OrduruVS = "None";
			moData.DoseEnabled = true;
			moData.DoseUnitEnabled = true;
			moData.DispquanEnabled = true;
			moData.MoprnEnabled = true;
			moData.CycleEnabled = true;
			moData.OrdurEnabled = true;
			moData.OrduruEnabled = true;
			moData.CalcdurEnabled = true;
			moData.CalcduruEnabled = true;
			moData.DurstrOutEnabled = true;
			moData.DurstruEnabled = true;
			moData.DoseUnitVisible = true;
			moData.DoseUnitInfVisible = false;

			if (moData.Indisdos === "X") {
				moData.DoseEnabled = false;
				moData.DoseUnitEnabled = false;

			} else {

				if (moData.Strgthdos === "1" ||
					moData.Strgthdos === "2" ||
					moData.Strgthdos === "3") {
					moData.DoseUnitEnabled = false;
				}

				if (moData.Motypid === "40" ||
					moData.Motypid === "45" ||
					moData.Motypid === "60") {
					moData.DispquanEnabled = false;
				} else if (moData.Motypid === "70" ||
					moData.Motypid === "80") {
					if (moData.DispPackage !== "") {
						moData.DispquanEnabled = true;
					} else {
						moData.DispquanEnabled = false;
					}
				}

			}

			if (moData.Moprint === false) { // "010"
				moData.MoprnEnabled = true;
			} else if (moData.Moprint === true) { //"020"
				moData.MoprnEnabled = false;
				moData.CycleEnabled = true;
			}

			if (moData.DispquanEnabled === false) {
				moData.Dispquan = "";
				moData.Dispquanu = "";
			}

			// For add medication OPD to case type IPD 
			if (moData.Purpose === "1" && moData.CaseType === "1") {
				//Wait for functional confirm this design
				/*	sap.ui.getCore().byId("inputMODurUnit").setEnabled(false);
					sap.ui.getCore().byId("inputPriority").setEnabled(false);
					sap.ui.getCore().byId("inputMOCycle").setEnabled(false);
					sap.ui.getCore().byId("inputMODateFrom").setEnabled(false);
					sap.ui.getCore().byId("inputMOTimeFrom").setEnabled(false);*/
			}

			moData.DoseUnitVisible = true;
			moData.DoseUnitInfVisible = false;

			if (moData.InfusionItem.length === 1) {
				moData.DoseEnabled = false;
				moData.DoseUnitEnabled = false;
				moData.OrdurEnabled = false;
				moData.OrduruEnabled = false;
			} else if (moData.InfusionItem.length === 0) {
				moData.Calcdur = "";
				moData.CalcdurEnabled = false;
				moData.Calcduru = "";
				moData.CalcduruEnabled = false;
				moData.DurstrOut = "";
				moData.DurstrOutEnabled = false;
				moData.Durstru = "";
				moData.DurstruEnabled = false;
			} else if (moData.InfusionItem.length === 2) {
				moData.DoseEnabled = false;
				moData.DoseUnitVisible = false;
				moData.DoseUnitInfVisible = true;
			}

			return moData;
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

		findDrugId: function(rowObject) {
			var infusionArray = rowObject.InfusionItem;

			if (infusionArray.length > 1) {
				var solutionDrugId = "";
				for (var i = 0; i < infusionArray.length; i++) {
					if (infusionArray[i].Drugtyp === "3") {
						solutionDrugId = infusionArray[i].Drugid;
						break;
					}
				}
				if (solutionDrugId === "") {
					return rowObject.DrugID;
				} else {
					return solutionDrugId;
				}
			} else {
				return rowObject.Drugid;
			}
		},

		onFilterPeriodCDSChange: function(oEvent) {
			var oJSONModel = this.getModel("jsonmodel");
			var iLastBiggestSelectedPeriodCDS = oJSONModel.getProperty("/lastBiggestSelectedPeriodCDS");
			var selectedPeriod = oEvent.getSource().getSelectedKey();
			if (selectedPeriod === "new") {
				var aCacheNewMessageListDoctor = oJSONModel.getProperty("/cacheNewMessageListDoctor");
				if (!aCacheNewMessageListDoctor) {
					aCacheNewMessageListDoctor = [];
				}
				oJSONModel.setProperty("/messageListDoctor", aCacheNewMessageListDoctor);
				oJSONModel.refresh();
			} else {
				selectedPeriod = parseInt(selectedPeriod);
				var that = this;
				if (selectedPeriod > iLastBiggestSelectedPeriodCDS) { // Load New Data from OData
					this.getHistoryCDSbyCase(selectedPeriod, function(oData) {
						var newOData = $.extend({}, oData);
						oJSONModel.setProperty("/cacheMessageListDoctor", newOData);
						oJSONModel.setProperty("/lastBiggestSelectedPeriodCDS", selectedPeriod);
						oJSONModel.refresh();
						that.fnPrepareMOCDS(newOData, selectedPeriod);
					}, function(oError) {
						var error = JSON.parse(oError.responseText).error.message.value;
						that.dialogWarningMessage(error, "Invalid Action", false);
					});
				} else { // Load Data from Cache + Cache New CDS Data
					var cacheOData = oJSONModel.getProperty("/cacheMessageListDoctor");
					that.fnPrepareMOCDS(cacheOData, selectedPeriod);
				}
			}
		},

		getHistoryCDSbyCase: function(iSelectedPeriod, fnSuccess, fnError) {

			this.setAppBusy();

			var oJSONModel = this.getModel("jsonmodel");
			var that = this;
			var patientInfo = oJSONModel.getProperty("/patientInfo");
			var oPatitentDetail = oJSONModel.getProperty("/patientDetail");
			var oDataModel = this.getModel();
			var readPath = "/DoctorOrdHeaderSet(DocordId='',Falnr='" + patientInfo.Falnr + "')/";
			var initialLoadPeriod = oJSONModel.getProperty("/lastBiggestSelectedPeriodCDS");
			if (iSelectedPeriod <= initialLoadPeriod) {
				iSelectedPeriod = initialLoadPeriod;
			}
			var loggedOnUser = oJSONModel.getProperty("/loggedPhysicianInfo");
			var vma = "";
			if (loggedOnUser.isPhysician === 'X' || this.formatter.isModeMRPharmacist(oJSONModel.getProperty("/patientDetail").MODE)) {
				vma = loggedOnUser.VMA;
			} else {
				var overideVMA = oJSONModel.getProperty("/overridePhysicianInfo");
				vma = overideVMA.VMA;
			}
			var date = new Date();
			date.setDate(date.getDate() - iSelectedPeriod);
			var filterDate = date.toISOString().substring(0, 10).replace(/-/g, "");
			var filterStr = "FilterDate eq '" + filterDate;
			filterStr = filterStr + "' and Mode eq '" + oPatitentDetail.MODE;
			filterStr = filterStr + "' and PhysicianId eq '" + vma;
			filterStr = filterStr + "' and GetMoCdsHist eq 'X'";

			oDataModel.read(readPath, {
				urlParameters: {
					"$expand": "DoctorOrdCOSet,DoctorOrdMOCDSSet,DoctorOrdMOInfusionSet,DoctorOrdMOSet,DoctorOrdPOSet,DoctorOrdMOSlDoseSet",
					"$filter": filterStr
				},
				success: function(oData, response) {
					that.setAppNotBusy();
					if (typeof fnSuccess === "function") {
						fnSuccess(oData);
					}
				},
				error: function(oError) {
					that.setAppNotBusy();
					if (typeof fnError === "function") {
						fnError(oError);
					}
				}
			});
		},

		fnPrepareMOCDS: function(oData, selectedPeriod) {
			var oJSONModel = this.getModel("jsonmodel");
			oData = this.filterODataHistoryCDS(oData, selectedPeriod);
			var oMsg = {};
			var aOutputMessageArray = [];
			var sShortMessage = "";
			for (var j = 0; j < oData.DoctorOrdMOCDSSet.results.length; j++) {
				oMsg = {};
				sShortMessage = "";
				sShortMessage = oData.DoctorOrdMOCDSSet.results[j].ShortMessage;
				if (oData.DoctorOrdMOCDSSet.results[j].Messagetype === "DRUG-LAB") {
					if (sShortMessage && sShortMessage.indexOf('\"Normal Dose\"') > 0) {
						sShortMessage = sShortMessage.substring(0, sShortMessage.indexOf('\"Normal Dose\"'));
					}
				}
				oMsg = {
					group: "MO",
					type: oData.DoctorOrdMOCDSSet.results[j].Messagetype,
					title: sShortMessage,
					description: oData.DoctorOrdMOCDSSet.results[j].Message,
					// ItemNo: obj.ItemNo,
					Severity: oData.DoctorOrdMOCDSSet.results[j].Severity,
					isCDS: true,
					Reason: oData.DoctorOrdMOCDSSet.results[j].Reason,
					ReasonText: oData.DoctorOrdMOCDSSet.results[j].ReasonText,
					InputReasonPhys: oData.DoctorOrdMOCDSSet.results[j].InputReasonPhys,
					IsNew: false,
					CreateDate: this.formatter.convertDateToThaiFormat(oData.DoctorOrdMOCDSSet.results[j].CreateDate),
					CreateTime: this.formatter.convertTimeToThaiFormat(oData.DoctorOrdMOCDSSet.results[j].CreateTime),
					cdsObj: oData.DoctorOrdMOCDSSet.results[j]
				};

				if (oMsg.description.length > 0) {
					aOutputMessageArray.push(oMsg);
				}
			}
			var aCacheNewMessageListDoctor = oJSONModel.getProperty("/cacheNewMessageListDoctor");
			if (!aCacheNewMessageListDoctor) {
				aCacheNewMessageListDoctor = [];
			}
			aOutputMessageArray = aCacheNewMessageListDoctor.concat(aOutputMessageArray);
			oJSONModel.setProperty("/messageListDoctor", aOutputMessageArray);
			oJSONModel.refresh();
			this.fillBGColor();
		},

		filterODataHistoryCDS: function(oData, days) {
			days = parseInt(days);
			var filteredOData = deepClone(oData);
			var cutOffDate = new Date();
			cutOffDate.setDate(cutOffDate.getDate() - days);
			cutOffDate.setHours(0, 0, 0, 0);
			var filterFunctionMOCDS = function(data) {
				if (data.CreateDate === null) {
					return true;
				}
				return data.CreateDate >= this;
			};
			filteredOData.DoctorOrdMOCDSSet.results = filteredOData.DoctorOrdMOCDSSet.results.filter(filterFunctionMOCDS, cutOffDate);
			return filteredOData;
		},

		onFilterPeriodChange: function(oEvent) {
			this.fnFilterPeriodChange();
			// this.setAppBusy();
			// //Check with cache first if it's bigger or less
			// var jsonmodel = this.getModel("jsonmodel");
			// var cacheOData = jsonmodel.getProperty("/reviewModel/allOrdersModel");
			// var lastBiggestSelectedPeriod = jsonmodel.getProperty("/reviewModel/lastBiggestSelectedPeriod");
			// var selectedPeriod = parseInt(this.byId("listPeriod").getSelectedKey());

			// if (selectedPeriod > lastBiggestSelectedPeriod) { //Load from OData
			// 	this.getHistoryOrderbyCase(false);
			// } else { //Load from cache
			// 	var filteredOData = this.filterODataHistoryOrder(cacheOData, selectedPeriod);
			// 	this.fillOrderHistory(filteredOData, false);
			// 	this.onFilterOrder();
			// 	this.fillBGColor();
			// 	this.setAppNotBusy();
			// 	this.setAppNotBusyGIF();
			// }
		},

		fnFilterPeriodChange: function(fnSuccess, fnError) {
			this.setAppBusy();
			//Check with cache first if it's bigger or less
			var jsonmodel = this.getModel("jsonmodel");
			var cacheOData = jsonmodel.getProperty("/reviewModel/allOrdersModel");
			var lastBiggestSelectedPeriod = jsonmodel.getProperty("/reviewModel/lastBiggestSelectedPeriod");
			var selectedPeriod = parseInt(this.byId("listPeriod").getSelectedKey());

			if (selectedPeriod > lastBiggestSelectedPeriod) { //Load from OData
				this.getHistoryOrderbyCase(false, function() {
					if (typeof fnSuccess === "function") {
						fnSuccess();
					}
				}, function() {
					if (typeof fnError === "function") {
						fnError();
					}
				});
			} else { //Load from cache
				var filteredOData = this.filterODataHistoryOrder(cacheOData, selectedPeriod);
				this.fillOrderHistory(filteredOData, false);
				this.onFilterOrder();
				this.fillBGColor();
				this.setAppNotBusy();
				this.setAppNotBusyGIF();
				if (typeof fnSuccess === "function") {
					fnSuccess();
				}
			}
		},

		getHistoryOrderbyCase: function(bExceptNew, fnSuccess, fnError) {

			this.setAppBusy();
			this._bFlagStateGetHistory = false;

			var jsonmodel = this.getModel("jsonmodel");
			var that = this;
			// var patientInfo = jsonmodel.getProperty("/patientInfo");
			var oPatitentDetail = jsonmodel.getProperty("/patientDetail");
			var oDataModel = this.getModel();
			// var readPath = "/DoctorOrdHeaderSet(DocordId='',Falnr='" + oPatitentDetail.Falnr + "')/";
			var readPath = "/DoctorOrdHeaderSet(DocordId='',Falnr='" + oPatitentDetail.FALNR + "')/";
			var selectedPeriod = parseInt(that.byId("listPeriod").getSelectedKey());
			var loadPeriod = parseInt(that.byId("listPeriod").getSelectedKey());
			var initialLoadPeriod = parseInt(sap.ui.getCore().ZORDSConstantSet.CO_DOCORD_1STLOAD_ORD_DAYS);
			if (loadPeriod <= initialLoadPeriod) {
				loadPeriod = initialLoadPeriod;
			}
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			var vma = "";
			if (loggedOnUser.isPhysician === 'X' || this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
				vma = loggedOnUser.VMA;
			} else {
				var overideVMA = jsonmodel.getProperty("/overridePhysicianInfo");
				vma = overideVMA.VMA;
			}

			var date = new Date();
			date.setDate(date.getDate() - loadPeriod);
			var filterDate = date.toISOString().substring(0, 10).replace(/-/g, "");
			// var filterStr = "FilterDate eq '" + filterDate + "' and Mode eq '" + oPatitentDetail.MODE + "' and PhysicianId eq '" + vma + "'";
			var filterStr = "FilterDate eq '" + filterDate;
			filterStr = filterStr + "' and Mode eq '" + oPatitentDetail.MODE;
			filterStr = filterStr + "' and PhysicianId eq '" + vma;
			filterStr = filterStr + "' and GetMoCdsHist eq ''";
			oDataModel.read(readPath, {
				urlParameters: {
					"$expand": "DoctorOrdCOSet,DoctorOrdMOCDSSet,DoctorOrdMOInfusionSet,DoctorOrdMOSet,DoctorOrdPOSet",
					"$filter": filterStr
				},
				success: function(oData, response) {
					var newOData = $.extend({}, oData);
					jsonmodel.setProperty("/reviewModel/allOrdersModel", newOData);
					jsonmodel.setProperty("/reviewModel/lastBiggestSelectedPeriod", loadPeriod);
					selectedPeriod = parseInt(that.byId("listPeriod").getSelectedKey()); // re-assign incase of review order and reload
					var filteredOData = that.filterODataHistoryOrder(oData, selectedPeriod);
					that.fillOrderHistory(filteredOData, bExceptNew);
					that.onFilterOrder();
					that.fillBGColor();
					setTimeout(function() {
						that.fillBGColor();
					}, 100);
					// if (that.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
					// 	that.onReviewActiveOrder();
					// }
					that._bFlagStateGetHistory = true;
					if (that._bFlagStatePatientInfo && that._bFlagStateGetHistory) {
						that.setAppNotBusy();
						that.setAppNotBusyGIF();
					}
					// that.setAppNotBusy();
					// that.setAppNotBusyGIF();
					if (typeof fnSuccess === "function") {
						fnSuccess();
					}
				},
				error: function(oError) {
					// that.setAppNotBusy();
					that._bFlagStateGetHistory = true;
					if (that._bFlagStatePatientInfo && that._bFlagStateGetHistory) {
						that.setAppNotBusy();
						that.setAppNotBusyGIF();
					}
					if (typeof fnError === "function") {
						fnError();
					}
				}
			});
		},

		filterODataHistoryOrder: function(oData, days) {
			days = parseInt(days);
			var filteredOData = deepClone(oData);
			var that = this;
			var cutOffDate = new Date();
			cutOffDate.setDate(cutOffDate.getDate() - days);
			cutOffDate.setHours(0, 0, 0, 0);

			var jsonmodel = this.getModel("jsonmodel");
			var filterFunctionMO = function(data) {
				if (data.ValidDateTo === null ||
					(that.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE) && that.formatter.isReconcileByMOTypeID(data.Motypid))
				) {
					return true;
				}
				return data.ValidDateTo >= this;
			};
			var filterFunctionPO = function(data) {
				if (data.PerformEnddate === null) {
					return true;
				}
				return data.PerformEnddate >= this;
			};
			var filterFunctionCO = function(data) {
				if (data.OrderDate === null) {
					return true;
				}
				return data.OrderDate >= this;
			};

			filteredOData.DoctorOrdMOSet.results = filteredOData.DoctorOrdMOSet.results.filter(filterFunctionMO, cutOffDate);
			filteredOData.DoctorOrdPOSet.results = filteredOData.DoctorOrdPOSet.results.filter(filterFunctionPO, cutOffDate);
			filteredOData.DoctorOrdCOSet.results = filteredOData.DoctorOrdCOSet.results.filter(filterFunctionCO, cutOffDate);

			return filteredOData;
		},

		fillOrderHistory: function(oData, bExceptNew) {
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var oPatientDeatil = jsonmodel.getProperty("/patientDetail");
			var patientInfo = jsonmodel.getProperty("/patientInfo");
			var moList = oData.DoctorOrdMOSet.results;
			var moInfList = oData.DoctorOrdMOInfusionSet.results;
			var sCaseType = (patientInfo && patientInfo.Falar) ? patientInfo.Falar : oPatientDeatil.FALAR;
			var coList = oData.DoctorOrdCOSet.results;
			var poList = oData.DoctorOrdPOSet.results;
			var filterType = reviewModel.filterType;
			var onedayList = []; //reviewModel.orderListOneDay;
			var continousList = []; //reviewModel.orderListContinuous;
			var maxMO = 0;
			var maxCO = 0;
			var maxPO = 0;
			var i = 0;
			if (filterType.MO) {
				// maxMO = this.fillMOHistoryList(maxMO, moList, moInfList, oPatientDeatil, patientInfo, onedayList, continousList);
				maxMO = this.fillMOHistoryList(maxMO, moList, moInfList, sCaseType, onedayList, continousList);
			}
			if (filterType.CO) {
				// maxCO = this.fillCOHistoryList(maxCO, coList, onedayList);
				maxCO = this.fillCOHistoryGroupingList(maxCO, coList, onedayList);
			}
			if (filterType.PO) {
				maxPO = this.fillPOHistoryList(maxPO, poList, onedayList, continousList);
			}
			if (!bExceptNew) {
				for (i = 0; i < reviewModel.orderListOneDay.length; i++) {
					if (reviewModel.orderListOneDay[i].IsNew) {
						if (reviewModel.orderListOneDay[i].type === "PO") {
							maxPO = maxPO + 1;
						} else if (reviewModel.orderListOneDay[i].type === "CO") {
							maxCO = maxCO + 1;
						} else if (reviewModel.orderListOneDay[i].type === "MO") {
							maxMO = maxMO + 1;
						}
						onedayList.push(reviewModel.orderListOneDay[i]);
					}
				}
				for (i = 0; i < reviewModel.orderListContinuous.length; i++) {
					if (reviewModel.orderListContinuous[i].IsNew) {
						if (reviewModel.orderListContinuous[i].type === "PO") {
							maxPO = maxPO + 1;
						} else if (reviewModel.orderListContinuous[i].type === "CO") {
							maxCO = maxCO + 1;
						} else if (reviewModel.orderListContinuous[i].type === "MO") {
							maxMO = maxMO + 1;
						}
						continousList.push(reviewModel.orderListContinuous[i]);
					}
				}
			}
			continousList = this.sortOrder(continousList);
			onedayList = this.sortOrder(onedayList);
			jsonmodel.setProperty("/onedayCache", deepClone(onedayList));
			jsonmodel.setProperty("/continueCache", deepClone(continousList));

			//Add Dummy Rows
			// this.addDummyRow(onedayList);
			// this.addDummyRow(continousList);

			reviewModel.maxItemNo.maxMO = maxMO;
			reviewModel.maxItemNo.maxCO = maxCO;
			reviewModel.maxItemNo.maxPO = maxPO;
			reviewModel.orderListOneDay = onedayList;
			reviewModel.orderListContinuous = continousList;

			for (i = 0; i < reviewModel.orderListOneDay.length; i++) {
				if (reviewModel.orderListOneDay[i].type !== "DUMMY") {
					reviewModel.orderListOneDay[i].seq = i + "";
				}
			}

			for (i = 0; i < reviewModel.orderListContinuous.length; i++) {
				if (reviewModel.orderListContinuous[i].type !== "DUMMY") {
					reviewModel.orderListContinuous[i].seq = i + "";
				}
			}

			jsonmodel.setProperty("/reviewModel", reviewModel);
			jsonmodel.refresh();
			this.findAndReplaceBold();
		},

		// fillMOHistoryList: function(maxMO, moList, moInfList, oPatientDeatil, patientInfo, onedayList, continousList) {
		fillMOHistoryList: function(maxMO, moList, moInfList, sCaseType, onedayList, continousList) {
			var jsonmodel = this.getModel("jsonmodel");
			// var showInactive = this.byId("showInactiveCheckBox").getSelected();
			var bFlagShowDuration = true;
			//Convert MO to JSON
			var oNowDate = new Date();
			oNowDate.setHours(0, 0, 0, 0);
			for (var i = 0; i < moList.length; i++) {

				if (parseInt(moList[i].ItemNo) > maxMO) {
					maxMO = parseInt(moList[i].ItemNo);
				}

				var moData = {
					type: "MO",
					CompType: moList[i].CompType,
					CompUsed: moList[i].CompUsed,
					Agentid: (moList[i].CompType === "A") ? moList[i].CompUsed : "",
					ItemNo: moList[i].ItemNo,
					// CaseType: (patientInfo.Falar) ? patientInfo.Falar : oPatientDeatil.FALAR,
					CaseType: sCaseType,
					Drugid: moList[i].Drugid,
					ContinuousOrd: this.formatter.convertABAPFlagToBoolean(moList[i].ContinuousOrd),
					SolutionFlag: this.formatter.convertABAPFlagToBoolean(moList[i].SolutionFlag),
					Motx: moList[i].Motx,
					DrugName: moList[i].Drugname,
					DrugActDate: moList[i].DrugActDate,
					Motype: moList[i].Motype,
					Motypid: moList[i].Motypid,
					Moprint: moList[i].Moprint === "020" ? true : false,
					Moprn: this.formatter.convertABAPFlagToBoolean(moList[i].Moprn),
					Prncstx: moList[i].Prncstx,
					PrncstxLtx: moList[i].PrncstxLtx,
					Dose: this.formatter.removeInsignificantZero(moList[i].Dose),
					DoseUnit: moList[i].DoseUnit,
					DoseUnitDesc: (moList[i].DoseUnitDesc) ? moList[i].DoseUnitDesc.toUpperCase() : "",
					DoseUnitList: [],
					DrugInactiveInd: moList[i].DrugInactiveInd,
					Route: moList[i].Route,
					RouteDesc: moList[i].RouteDesc,
					RouteCategory: moList[i].RouteCategory,
					Aprouid: moList[i].Aprouid,
					Locdesc: moList[i].Locdesc,
					Locid: moList[i].Locid,
					CycleCode: moList[i].CycleCode,
					CycleText: moList[i].CycleText,
					Ordur: this.formatter.removeInsignificantZero(moList[i].Ordur),
					Orduru: moList[i].Orduru,
					OrduruDesc: moList[i].OrduruDesc,
					DateFrom: moList[i].AdminStartDate,
					TimeFrom: this.formatter.formatTimeObjToStrNoSecond(moList[i].AdminStartTime.ms),
					DateTo: moList[i].AdminEndDate,
					TimeTo: this.formatter.formatTimeObjToStrNoSecond(moList[i].AdminEndTime.ms),
					Dispquan: this.formatter.removeInsignificantZero(moList[i].Dispquan),
					Dispquanu: moList[i].Dispquanu,
					DispquanuDec: moList[i].DispquanuDec,
					Mostx: moList[i].Mostx,
					DurstrOut: this.formatter.removeInsignificantZero(moList[i].DurstrOut),
					Durstru: moList[i].Durstru,
					Calcdur: this.formatter.removeInsignificantZero(moList[i].Calcdur),
					Calcduru: moList[i].Calcduru,
					Meal: moList[i].Meal,
					Meordid: moList[i].Meordid,
					Mosid: moList[i].Mosid,
					Mon: this.formatter.convertABAPFlagToBoolean(moList[i].Mon),
					Tue: this.formatter.convertABAPFlagToBoolean(moList[i].Tue),
					Wed: this.formatter.convertABAPFlagToBoolean(moList[i].Wed),
					Thu: this.formatter.convertABAPFlagToBoolean(moList[i].Thu),
					Fri: this.formatter.convertABAPFlagToBoolean(moList[i].Fri),
					Sat: this.formatter.convertABAPFlagToBoolean(moList[i].Sat),
					Sun: this.formatter.convertABAPFlagToBoolean(moList[i].Sun),
					Seq: moList[i].Seq,
					Sldose: moList[i].Sldose,
					CpoeType: moList[i].CpoeType,
					Indisdos: moList[i].Indisdos,
					IsOff: this.formatter.convertABAPFlagToBoolean(moList[i].IsOff),
					Disppkg: moList[i].Disppkg,
					Purpose: this.formatter.getPurposeFromOrderType(moList[i].Motypid, jsonmodel),
					Editable: this.formatter.convertABAPFlagToBoolean(moList[i].Editable),
					color: (this.formatter.setActiveFlagMO(moList[i].Mosid, moList[i].ValidDateTo, oNowDate) === "X") ? "none" : "inactive",
					BolusDose: false,
					Compound: this.formatter.convertABAPFlagToBoolean(moList[i].Compound),
					PhysicianID: moList[i].Physicianid,
					PhysicianName: moList[i].PhysicianName,
					Strgthdos: moList[i].StrgthDos,
					CreateDate: moList[i].CreateDate,
					CreateTime: this.formatter.formatTimeObjToStrNoSecond(moList[i].CreateTime.ms),
					InfusionItem: [],
					IsNew: false,
					ActiveFlag: this.formatter.setActiveFlagMO(moList[i].Mosid, moList[i].ValidDateTo, oNowDate),
					DischargeOrd: moList[i].DischargeOrd,
					UNDIVUNITIND: moList[i].UNDIVUNITIND,
					AgentidTemp: (moList[i].CompType === "A") ? moList[i].CompUsed : "",
					CurrentMed: (moList[i].CurrentMed) ? moList[i].CurrentMed : "",
					ExtDrug: (moList[i].ExtDrug) ? moList[i].ExtDrug : "",
					RestrictDrug: (moList[i].RestrictDrug) ? moList[i].RestrictDrug : "",
					PmdCompliance: this.formatter.convertABAPFlagToBoolean(moList[i].PmdCompliance),
					PmdRemark: (moList[i].PmdRemark) ? moList[i].PmdRemark.substring(0, 256) : "",
					PmdEmpRespId: (moList[i].PmdEmpRespId) ? moList[i].PmdEmpRespId : "",
					PmdEmpRespName: (moList[i].PmdEmpRespName) ? moList[i].PmdEmpRespName : "",
					PmdDokar: (moList[i].PmdDokar) ? moList[i].PmdDokar : "",
					PmdDoknr: (moList[i].PmdDoknr) ? moList[i].PmdDoknr : "",
					PmdDoktl: (moList[i].PmdDoktl) ? moList[i].PmdDoktl : "",
					PmdDokvr: (moList[i].PmdDokvr) ? moList[i].PmdDokvr : "",
					PmdDtid: (moList[i].PmdDtid) ? moList[i].PmdDtid : "",
					PmdLastDate: (moList[i].PmdLastDate) ? moList[i].PmdLastDate : null,
					PmdLastTime: (moList[i].PmdLastTime) ? this.formatter.formatTimeObjToStrNoSecond(moList[i].PmdLastTime.ms) : "00:00",
					FirstDoseInd: this.formatter.convertABAPFlagToBoolean(moList[i].FirstDoseInd),
					StatMeordid: (moList[i].StatMeordid) ? moList[i].StatMeordid : "",
					DocordType: (moList[i].DocordType) ? moList[i].DocordType : "",
					AdminRouteGroup: moList[i].ZzmedphRouteCatMar,
					ValidationTime: moList[i].ValidationTime,
					DrugTypeIv: (moList[i].DrugTypeIv) ? moList[i].DrugTypeIv : ""
				};

				// if (moData.Prncstx) {
				// 	if (moData.PrncstxLtx) {
				// 		moData.PrncstxLtx = moData.PrncstxLtx.substring(moData.Prncstx.length, moData.PrncstxLtx.length);
				// 		moData.PrncstxLtx = moData.Prncstx + moData.PrncstxLtx;
				// 	} else {
				// 		moData.PrncstxLtx = moData.Prncstx;
				// 	}
				// }
				if (moData.Prncstx && moData.PrncstxLtx) {
					// moData.PrncstxLtx = moData.PrncstxLtx.substring(moData.Prncstx.length, moData.PrncstxLtx.length);
					// moData.PrncstxLtx = moData.Prncstx + moData.PrncstxLtx;
					if (moData.PrncstxLtx.length > 80 || moData.PrncstxLtx.indexOf("\n") > -1) {
						moData.PrncstxLtx = moData.PrncstxLtx.substring(moData.Prncstx.length, moData.PrncstxLtx.length);
						moData.PrncstxLtx = moData.Prncstx + moData.PrncstxLtx;
					} else {
						moData.PrncstxLtx = moData.Prncstx;
					}
				} else {
					moData.PrncstxLtx = moData.Prncstx;
				}

				//Assign Infusion
				var filterArray = jQuery.grep(moInfList, function(data) {
					if (data.ItemNo === moList[i].ItemNo) {
						return data.ItemNo;
					}

				});

				if (filterArray !== undefined && filterArray.length > 0) {
					// moData.DrugNameShow = ""; //Reset DrugName to use DrugName from Infusion
					// var oDrugName = {
					// 	First: "",
					// 	Mid: "",
					// 	Last: ""
					// };
					for (var j = 0; j < filterArray.length; j++) {
						if (moList[i].ItemNo === filterArray[j].ItemNo) {
							var infusion = {};
							infusion.InfSeqNo = filterArray[j].InfSeqNo;
							infusion.Drugid = filterArray[j].Drugid;
							infusion.DrugName = filterArray[j].Drugname;
							infusion.Motx = filterArray[j].Motx;
							infusion.Drugtyp = filterArray[j].Drugtyp;
							infusion.ActiveIngre = infusion.Drugtyp === "2" ? true : false;
							infusion.Solution = infusion.Drugtyp === "3" ? true : false;
							infusion.Recquan = this.formatter.removeInsignificantZero(filterArray[j].Recquan);
							infusion.RecquanVS = "None";
							infusion.Recquanu = filterArray[j].Recquanu;
							infusion.FinalDose = this.formatter.removeInsignificantZero(filterArray[j].FinalDose);
							infusion.FinalDoseu = filterArray[j].FinalDoseu;
							infusion.UOMSelectedKey = filterArray[j].Recquanu;
							infusion.UOMList = [];
							moData.InfusionItem.push(infusion);
						}
					}
				}
				moData = this.moCreateTextforDisplayTree(moData, moData.InfusionItem, bFlagShowDuration);
				moData.date = this.formatter.convertDateToThaiFormat(moList[i].CreateDate);
				moData.time = moData.CreateTime;
				moData.issueBy = moData.PhysicianName;
				// moData.activeDays = this.formatter.convertMS(new Date() - moData.DateFrom);

				// var oDateFromCompare = null;
				// if(moData.DrugActDate){
				// 	oDateFromCompare = moData.DrugActDate;
				// }else {
				// 	oDateFromCompare = moData.DateFrom;
				// }
				moData.activeDays = "";
				if (moData.DrugActDate) {
					var oDateToCompare = null;
					if (moData.IsOff) {
						oDateToCompare = moData.DateTo;
					} else {
						oDateToCompare = new Date();
					}
					// var iDateCount = this.formatter.convertMS(oDateToCompare - moData.DrugActDate);
					var iDateCount = this.formatter.convertMS(oDateToCompare - moData.DateFrom);
					if (iDateCount === 0 || iDateCount === 1) {
						moData.activeDays = 1;
					} else if (iDateCount > 1) {
						// moData.activeDays = this.formatter.convertMS(oDateToCompare - moData.DrugActDate);
						moData.activeDays = this.formatter.convertMS(oDateToCompare - moData.DateFrom);
					} else if (iDateCount < 0) {
						moData.activeDays = "0";
					}
				}

				if (!moData.ContinuousOrd || moData.DischargeOrd === "X") {
					//moData.line1 = moData.Motx;
					//	moData.line2 = moData.descrText;
					onedayList.push(moData);
				} else {
					//moData.line1 = moData.Motx;
					//moData.line2 = moData.descrText;
					moData.AdminPeriod = this.formatter.formatShortDateLocal(moData.DateFrom);
					if (moData.DateFrom !== null || (this.formatter.isReconcileByMOTypeID(moData.Motypid) && moData.DateTo !== null)) {
						if (moData.DateFrom) {
							if (moData.DateTo !== null) {
								moData.AdminPeriod = moData.AdminPeriod + " - " + this.formatter.formatShortDateLocal(moData.DateTo);
							} else {
								moData.AdminPeriod = moData.AdminPeriod + " - " + this.formatter.formatShortDateLocal(new Date());
							}
						}
						continousList.push(moData);
					}
				}
			}

			//In case you wanna see the uneditable record
			/*var filterInactive = jQuery.grep(moList, function(data) {
				if (data.Editable === "") {
					return data.ItemNo;
				}
			});*/

			return maxMO;
		},

		fillCOHistoryList: function(maxCO, coList, onedayList) {

			var showInactive = this.byId("showInactiveCheckBox").getSelected();
			// var oCurrentDate = new Date();
			// oCurrentDate.setHours(0, 0, 0, 0);

			var timeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
				pattern: "HH:mm:ss"
			});
			var sTime = "";
			var millisecondsPerDay = 1000 * 60 * 60 * 24;
			var millisBetween = 0;
			var days = 0;
			var oOneDay = new Date();
			sTime = timeFormat.format(new Date(oOneDay.getTime()));
			oOneDay = this.formatter.formatDatefromDateTime(oOneDay, sTime);

			var oActiveStatus = sap.ui.getCore().ZORDSConstantSet.CO_CORDER_ACTIVE_STATUS;
			var aActiveStatus = oActiveStatus.split(",");

			for (var iIndexActive = aActiveStatus.length - 1; iIndexActive >= 0; iIndexActive--) {
				if (aActiveStatus[iIndexActive] === "UCN") {
					aActiveStatus.splice(iIndexActive, 1);
				}
			}

			for (var i = 0; i < coList.length; i++) {

				if (parseInt(coList[i].ItemNo) > maxCO) {
					maxCO = parseInt(coList[i].ItemNo);
				}

				var coData = {
					type: "CO",
					ItemNo: coList[i].ItemNo,
					COItemNo: coList[i].COItemNo,
					ChangeInd: "",
					ContinuousOrd: false,
					Corderid: coList[i].Corderid,
					Cordtypid: coList[i].Cordtypid,
					ComDate: coList[i].ComDate,
					// ComTime: coList[i].ComTime,
					ComTime: this.formatter.formatTimeObjToStrNoSecond(coList[i].ComTime.ms),
					CreateBy: coList[i].CreateBy,
					CreateDate: coList[i].CreateDate,
					CreateTime: this.formatter.formatTimeObjToStrNoSecond(coList[i].CreateTime.ms),
					Editable: this.formatter.convertABAPFlagToBoolean(coList[i].Editable),
					Falnr: coList[i].Falnr,
					Hierarchy: coList[i].Hierarchy,
					Lnrls: coList[i].Lnrls,
					Vkgid: coList[i].Vkgid,
					OrderStatus: coList[i].OrderStatus,
					OrderStatusDesc: coList[i].OrdStatusDesc,
					Orgfa: coList[i].Orgfa,
					Orgpf: coList[i].Orgpf,
					OrderNumber: coList[i].Prgnr,
					PhysicianID: coList[i].Physicianid,
					PhysicianName: coList[i].PhysicianName,
					ServiceCat: coList[i].ServiceCat,
					ServiceCatText: coList[i].ServiceCatText,
					Talst: coList[i].Talst,
					ServiceText: coList[i].ServiceText,
					Comment: coList[i].SupplementaryTxt,
					PreregNo: coList[i].Vkgid,
					PerformDate: coList[i].OrderDate,
					PerformTime: this.formatter.formatTimeObjToStrNoSecond(coList[i].OrderTime.ms),
					Priority: parseInt(coList[i].Priority),
					Qty: this.formatter.removeInsignificantZero(coList[i].Qty),
					QtyVS: "None",
					QtyVSText: "",
					PerformDateVS: "None",
					PerformDateVSText: "",
					IsNew: false,
					ActiveFlag: this.formatter.setActiveFlagCO(coList[i].OrderStatus),
					color: (this.formatter.setActiveFlagCO(coList[i].OrderStatus) === "X") ? "none" : "inactive",
					DischargeOrd: coList[i].DischargeOrd,
					Anesthetist: this.formatter.convertABAPFlagToBoolean(coList[i].Anesthetist),
					AnesthetistFlag: coList[i].AnesthetistFlag,
					Contrast: this.formatter.convertABAPFlagToBoolean(coList[i].Contrast),
					ContrastFlag: coList[i].ContrastFlag,
					IsConfirmed: "",
					ChangeLog: []
				};
				// oOneDay.setHours(0, 0, 0, 0);
				if (aActiveStatus.includes(coData.OrderStatus)) {

					coData.PerformDate = this.formatter.formatDatefromDateTime(coData.PerformDate, coData.PerformTime);
					// coData.PerformDate.setHours(0, 0, 0, 0);
					millisBetween = 0;
					days = 0;
					millisBetween = coData.PerformDate.getTime() - oOneDay.getTime();
					days = millisBetween / millisecondsPerDay;
					if (days <= 0) {
						coData.ActiveFlag = "X";
						coData.color = "none";
					} else {
						coData.ActiveFlag = "";
						coData.color = "inactive";
					}
				}

				coData.line1 = coData.ServiceText;
				coData.futurePerformDate = "";
				if (coData.PerformDate && coData.PerformDate > coList[i].CreateDate) {
					coData.futurePerformDate = "On " + this.formatter.formatShortDateLocal(coData.PerformDate);
				}
				coData.Subtitle = "";

				if (coData.PerformDate) {
					var oPerformDate = null;
					var oCreateDate = null;
					oPerformDate = new Date(coData.PerformDate);
					oPerformDate.setHours(0, 0, 0, 0);
					oCreateDate = new Date(coData.CreateDate);
					oCreateDate.setHours(0, 0, 0, 0);
					if (oPerformDate && oPerformDate > oCreateDate) { // change check from current date to create date by knot
						coData.Subtitle = "Perform on " + this.formatter.convertDateToThaiFormat(coData.PerformDate);
					}
				}

				if (coData.Comment) {
					if (coData.Subtitle) {
						coData.Subtitle = (coData.Subtitle) ? coData.Subtitle.concat(" - ") : coData.Subtitle.concat("");
					}
					coData.Subtitle = coData.Subtitle + coData.Comment;
				}
				coData.date = this.formatter.convertDateToThaiFormat(coData.CreateDate);
				coData.time = coData.CreateTime;
				// coData.issueBy = coData.CreateBy;
				coData.issueBy = coData.PhysicianName;

				onedayList.push(coData);
			}
			return maxCO;
		},

		fillCOHistoryGroupingList: function(maxCO, coList, onedayList) {

			var showInactive = this.byId("showInactiveCheckBox").getSelected();
			// var oCurrentDate = new Date();
			// oCurrentDate.setHours(0, 0, 0, 0);

			var timeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
				pattern: "HH:mm:ss"
			});
			var sTime = "";
			var millisecondsPerDay = 1000 * 60 * 60 * 24;
			var millisBetween = 0;
			var days = 0;
			var oOneDay = new Date();
			sTime = timeFormat.format(new Date(oOneDay.getTime()));
			oOneDay = this.formatter.formatDatefromDateTime(oOneDay, sTime);

			var oActiveStatus = sap.ui.getCore().ZORDSConstantSet.CO_CORDER_ACTIVE_STATUS;
			var aActiveStatus = oActiveStatus.split(",");

			for (var iIndexActive = aActiveStatus.length - 1; iIndexActive >= 0; iIndexActive--) {
				if (aActiveStatus[iIndexActive] === "UCN") {
					aActiveStatus.splice(iIndexActive, 1);
				}
			}
			var j = 0;
			var bFoundGrouping = false;
			for (var i = 0; i < coList.length; i++) {

				if (parseInt(coList[i].ItemNo) > maxCO) {
					maxCO = parseInt(coList[i].ItemNo);
				}

				var coData = {
					type: "CO",
					ItemNo: coList[i].ItemNo,
					COItemNo: coList[i].COItemNo,
					ChangeInd: "",
					ContinuousOrd: false,
					Corderid: coList[i].Corderid,
					Cordtypid: coList[i].Cordtypid,
					SubGroupId: (coList[i].SubGroupId) ? coList[i].SubGroupId : "",
					ComDate: coList[i].ComDate,
					ComTime: this.formatter.formatTimeObjToStrNoSecond(coList[i].ComTime.ms),
					CreateBy: coList[i].CreateBy,
					CreateDate: coList[i].CreateDate,
					CreateTime: this.formatter.formatTimeObjToStrNoSecond(coList[i].CreateTime.ms),
					Editable: this.formatter.convertABAPFlagToBoolean(coList[i].Editable),
					Falnr: coList[i].Falnr,
					Hierarchy: coList[i].Hierarchy,
					Lnrls: coList[i].Lnrls,
					Vkgid: coList[i].Vkgid,
					OrderStatus: coList[i].OrderStatus,
					OrderStatusDesc: coList[i].OrdStatusDesc,
					Orgfa: coList[i].Orgfa,
					Orgpf: coList[i].Orgpf,
					OrderNumber: coList[i].Prgnr,
					PhysicianID: coList[i].Physicianid,
					PhysicianName: coList[i].PhysicianName,
					ServiceCat: coList[i].ServiceCat,
					ServiceCatText: coList[i].ServiceCatText,
					Talst: coList[i].Talst,
					ServiceText: coList[i].ServiceText,
					Comment: coList[i].SupplementaryTxt,
					PreregNo: coList[i].Vkgid,
					PerformDate: coList[i].OrderDate,
					PerformTime: this.formatter.formatTimeObjToStrNoSecond(coList[i].OrderTime.ms),
					Priority: parseInt(coList[i].Priority),
					Qty: this.formatter.removeInsignificantZero(coList[i].Qty),
					QtyVS: "None",
					QtyVSText: "",
					PerformDateVS: "None",
					PerformDateVSText: "",
					IsNew: false,
					ActiveFlag: this.formatter.setActiveFlagCO(coList[i].OrderStatus),
					color: (this.formatter.setActiveFlagCO(coList[i].OrderStatus) === "X") ? "none" : "inactive",
					DischargeOrd: coList[i].DischargeOrd,
					Anesthetist: this.formatter.convertABAPFlagToBoolean(coList[i].Anesthetist),
					AnesthetistFlag: coList[i].AnesthetistFlag,
					Contrast: this.formatter.convertABAPFlagToBoolean(coList[i].Contrast),
					ContrastFlag: coList[i].ContrastFlag,
					IsConfirmed: "",
					pendingOff: false,
					hasGrouping: false,
					parentItemNo: "",
					pendingOffGrouping: false,
					ItemGrouping: [],
					ChangeLog: []
				};
				if (aActiveStatus.includes(coData.OrderStatus)) {

					coData.PerformDate = this.formatter.formatDatefromDateTime(coData.PerformDate, coData.PerformTime);
					millisBetween = 0;
					days = 0;
					millisBetween = oOneDay.getTime() - coData.PerformDate.getTime();
					days = millisBetween / millisecondsPerDay;
					if (days < 1) {
						coData.ActiveFlag = "X";
						coData.color = "none";
					} else {
						coData.ActiveFlag = "";
						coData.color = "inactive";
					}
				}

				coData.line1 = coData.ServiceText;
				// coData.COText = coData.ServiceText;
				coData.COText = "#####" + coData.ServiceText + "$$$$$";
				coData.futurePerformDate = "";
				if (coData.PerformDate && coData.PerformDate > coList[i].CreateDate) {
					coData.futurePerformDate = "On " + this.formatter.formatShortDateLocal(coData.PerformDate);
				}
				coData.Subtitle = "";

				if (coData.PerformDate) {
					var oPerformDate = null;
					var oCreateDate = null;
					oPerformDate = new Date(coData.PerformDate);
					oPerformDate.setHours(0, 0, 0, 0);
					oCreateDate = new Date(coData.CreateDate);
					oCreateDate.setHours(0, 0, 0, 0);
					if (oPerformDate && oPerformDate > oCreateDate) { // change check from current date to create date by knot
						coData.Subtitle = "Perform on " + this.formatter.convertDateToThaiFormat(coData.PerformDate);
					}
				}

				var sText = "";
				if (coData.Priority > 0) {
					if (coData.Subtitle) {
						coData.Subtitle += " - ";
					}
					if (coData.Priority === 1) {
						// stat
						sText = this.getResourceBundle().getText("cbCommentSTAT");
						coData.Subtitle += sText;
					} else if (coData.Priority === 2) {
						// emergency
						sText = this.getResourceBundle().getText("cbCommentEmergency");
						coData.Subtitle += sText;
					}
				}

				if (coData.Contrast || coData.Anesthetist) {
					if (coData.Subtitle) {
						coData.Subtitle += " - ";
					}
					if (coData.Contrast) {
						sText = this.getResourceBundle().getText("cbCommentContrast");
						coData.Subtitle += sText;
					}
					if (coData.Anesthetist) {
						sText = this.getResourceBundle().getText("cbCommentAnesthesia");
						coData.Subtitle += sText;
					}
				}

				// if (coData.Comment) {
				// 	if (coData.Subtitle) {
				// 		coData.Subtitle = (coData.Subtitle) ? coData.Subtitle.concat(" - ") : coData.Subtitle.concat("");
				// 	}
				// 	coData.Subtitle = coData.Subtitle + coData.Comment;
				// }
				coData.date = this.formatter.convertDateToThaiFormat(coData.CreateDate);
				coData.time = coData.CreateTime;
				coData.issueBy = coData.PhysicianName;
				bFoundGrouping = false;
				if (coData.Corderid && coData.Cordtypid) {
					// don't check subgroupid has value
					for (j = 0; j < onedayList.length; j++) {
						if (onedayList[j].Corderid === coData.Corderid &&
							onedayList[j].Cordtypid === coData.Cordtypid &&
							onedayList[j].SubGroupId === coData.SubGroupId) {
							bFoundGrouping = true;
							onedayList[j].hasGrouping = true;
							onedayList[j].parentItemNo = onedayList[j].ItemNo;
							// onedayList[j].COText = "#####" + onedayList[j].COText + "$$$$$"; // Bold Text
							if (onedayList[j].ItemGrouping.length === 0) {
								if (onedayList[j].Comment) {
									onedayList[j].COText += " [" + onedayList[j].Comment + "]";
								}
							}
							onedayList[j].COText += "," + "#####" + coData.ServiceText + "$$$$$";
							if (coData.Comment) {
								onedayList[j].COText += " [" + coData.Comment + "]";
							}
							coData.hasGrouping = true;
							coData.parentItemNo = onedayList[j].ItemNo;
							onedayList[j].ItemGrouping.push(coData);
							break;
						}
					}
				}
				if (!bFoundGrouping) {
					// if (coData.Comment) {
					// 	coData.Subtitle = (coData.Subtitle) ? coData.Subtitle.concat(" - ") : coData.Subtitle.concat("");
					// 	coData.Subtitle = coData.Subtitle + coData.Comment;
					// }
					onedayList.push(coData);
				}
			}

			for (i = 0; i < onedayList.length; i++) {
				if (!onedayList[i].hasGrouping) {
					if (onedayList[i].Comment) {
						onedayList[i].Subtitle = (onedayList[i].Subtitle) ? onedayList[i].Subtitle.concat(" - ") : onedayList[i].Subtitle.concat("");
						onedayList[i].Subtitle = onedayList[i].Subtitle + onedayList[i].Comment;
					}
				}
			}

			return maxCO;
		},

		fillPOHistoryList: function(maxPO, poList, onedayList, continousList) {

			var showInactive = this.byId("showInactiveCheckBox").getSelected();
			// var oCurrentDate = new Date();
			// oCurrentDate.setHours(0, 0, 0, 0);
			var oPerformDate = null;
			var oCreateDate = null;
			var timeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
				pattern: "HH:mm:ss"
			});
			var sTime = "";
			var millisecondsPerDay = 1000 * 60 * 60 * 24;
			var millisBetween = 0;
			var days = 0;
			var oOneDay = new Date();
			sTime = timeFormat.format(new Date(oOneDay.getTime()));
			oOneDay = this.formatter.formatDatefromDateTime(oOneDay, sTime);
			var oPerformEndDate = null;
			var sText = "";
			for (var i = 0; i < poList.length; i++) {

				if (parseInt(poList[i].ItemNo) > maxPO) {
					maxPO = parseInt(poList[i].ItemNo);
				}

				var poData = {
					type: "PO",
					ItemNo: poList[i].ItemNo,
					ContinuousOrd: this.formatter.convertABAPFlagToBoolean(poList[i].ContinuousOrd),
					OrderTo: poList[i].OrderTo,
					OrderToDesc: this.formatter.formatPOOrderToDesc(poList[i].OrderTo),
					Ordur: this.formatter.removeInsignificantZero(poList[i].Ordur),
					CreateDate: poList[i].CreateDate,
					CreateTime: this.formatter.formatTimeObjToStrNoSecond(poList[i].CreateTime.ms),
					CreateBy: poList[i].CreateBy,
					Editable: poList[i].Editable,
					PorderId: poList[i].PorderId,
					PorderStatus: poList[i].PorderStatus,
					PorderTxt: poList[i].PorderTxt,
					Priority: this.formatter.convertPOPriorityForJSON(poList[i].Priority),
					RecipientDeptOu: poList[i].RecipientDeptOu,
					RecipientNursOu: poList[i].RecipientNursOu,
					Comment: poList[i].CommentTxt,
					PerformDate: poList[i].PerformStartdate,
					PerformTime: this.formatter.formatTimeObjToStrNoSecond(poList[i].PerformStarttime.ms),
					PerformEndDate: poList[i].PerformEnddate,
					PerformEndTime: this.formatter.formatTimeObjToStrNoSecond(poList[i].PerformEndtime.ms),
					CaseType: poList[i].CaseType,
					CaseTypeDesc: this.formatter.formatCaseTypeDesc(poList[i].CaseType),
					OrderType: poList[i].PorderTypId,
					OrderTypeDesc: this.formatter.formatOrderTypeDesc(this.getModel(), poList[i].CaseType, poList[i].PorderTypId),
					OrderStatus: poList[i].PorderStatus,
					// OrderStatusDesc: this.formatter.formatPOOrderStatusDesc(poList[i].PorderStatus), //old
					OrderStatusDesc: poList[i].PorderStatusDesc, //new statusdesc come from abap
					PhysicianID: poList[i].Physicianid,
					PhysicianName: poList[i].PhysicianName,
					IsNew: false,
					IsOff: poList[i].IsOff,
					ActiveFlag: (poList[i].IsOff === "X") ? "" : "X",
					DischargeOrd: poList[i].DischargeOrd,
					ChangeLog: []
				};
				// Start Insert CPOE Phase 3 After UAT Lot 1
				if (poList[i].IsOff === "" && poData.PerformEndDate) {
					oPerformEndDate = this.formatter.formatDatefromDateTime(poData.PerformEndDate, poData.PerformEndTime);
					millisBetween = oOneDay.getTime() - oPerformEndDate.getTime();
					days = millisBetween / millisecondsPerDay;
					if (days <= 0) {
						poData.ActiveFlag = "X";
					} else {
						poData.ActiveFlag = "";
					}
				}
				// End Insert CPOE Phase 3 After UAT Lot 1

				// Start Comment CPOE Phase 3 Issue Log No. 34
				// if (poData.PerformEndDate) {
				// 	var oOneDay = new Date();
				// 	oOneDay.setHours(0, 0, 0, 0);
				// 	poData.PerformEndDate.setHours(0, 0, 0, 0);
				// 	var millisecondsPerDay = 1000 * 60 * 60 * 24;
				// 	var millisBetween = oOneDay.getTime() - poData.PerformEndDate.getTime();
				// 	var days = millisBetween / millisecondsPerDay;
				// 	if (days <= 0) {
				// 		poData.ActiveFlag = "X";
				// 	}
				// }
				// End Comment CPOE Phase 3 Issue Log No. 34

				// if (poData.PerformEndDate && new Date() > poData.PerformEndDate) {
				// 	poData.ActiveFlag = "";
				// }
				poData.color = (poData.ActiveFlag === "") ? "inactive" : "none";
				poData.date = this.formatter.convertDateToThaiFormat(poData.CreateDate);
				poData.time = poData.CreateTime;
				// poData.issueBy = poData.CreateBy;
				poData.issueBy = poData.PhysicianName;
				poData.Subtitle = "";
				oPerformDate = new Date(poData.PerformDate);
				oPerformDate.setHours(0, 0, 0, 0);
				oCreateDate = new Date(poData.CreateDate);
				oCreateDate.setHours(0, 0, 0, 0);
				if (oPerformDate && oPerformDate > oCreateDate) {
					poData.Subtitle = "Perform on " + this.formatter.convertDateToThaiFormat(poData.PerformDate);
				}

				sText = "";
				if (poData.Priority > 0) {
					if (poData.Subtitle) {
						poData.Subtitle += " - ";
					}
					if (poData.Priority === 1) {
						// stat
						sText = this.getResourceBundle().getText("cbCommentSTAT");
						poData.Subtitle += sText;
					} else if (poData.Priority === 2) {
						// emergency
						sText = this.getResourceBundle().getText("cbCommentEmergency");
						poData.Subtitle += sText;
					}
				}

				if (poData.Comment) {
					poData.Subtitle = (poData.Subtitle) ? poData.Subtitle.concat(" - ") : poData.Subtitle.concat("");
					poData.Subtitle = poData.Subtitle + poData.Comment;
				}

				if (poData.ContinuousOrd) {
					continousList.push(poData);
				} else {
					onedayList.push(poData);
				}
			}
			return maxPO;
		},

		onOffOrderConfirm: function() {
			var jsonmodel = this.getModel("jsonmodel");
			var targetObject = jsonmodel.getObject(this.offOrderPath);
			var RD1 = sap.ui.getCore().byId("RD1").getSelected();
			var date = null;
			var time = "";
			var offOrderReason = sap.ui.getCore().byId("offOrderReason").getValue();

			if (!RD1) {
				date = sap.ui.getCore().byId("OffOrderDate").getDateValue();
				time = sap.ui.getCore().byId("OffOrderTime").getValue();
				if (date === null) {
					sap.ui.getCore().byId("OffOrderDate").setValueState("Error");
					return;
				}
				if (time === "") {
					sap.ui.getCore().byId("OffOrderTime").setValueState("Error");
					return;
				}

			}

			targetObject.OffOptionImmediate = RD1;
			targetObject.OffDate = date;
			targetObject.OffTime = time;
			targetObject.OffOrderReason = offOrderReason;

			this.closeOffOrderPopover();
		},

		setOrderOff: function(oTarget, bFlag) {
			oTarget.pendingOff = bFlag;
			if (oTarget.type === "CO" && oTarget.ItemGrouping && oTarget.ItemGrouping.length > 0) {
				for (var j = 0; j < oTarget.ItemGrouping.length; j++) {
					oTarget.ItemGrouping[j].pendingOff = bFlag;
				}
			}
		},

		clearEditMultipleItem: function(targetObject) {
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");

			var isSkip = false;
			if (targetObject && targetObject.type) {
				isSkip = true;
			}

			for (var i = 0; i < reviewModel.orderListOneDay.length; i++) {
				if (isSkip) {
					if (reviewModel.orderListOneDay[i].type !== targetObject.type) {
						reviewModel.orderListOneDay[i].editingFlag = false;
					}
				} else {
					reviewModel.orderListOneDay[i].editingFlag = false;
				}
			}
			for (var i = 0; i < reviewModel.orderListContinuous.length; i++) {
				if (isSkip) {
					if (reviewModel.orderListContinuous[i].type !== targetObject.type) {
						reviewModel.orderListContinuous[i].editingFlag = false;
					}
				} else {
					reviewModel.orderListContinuous[i].editingFlag = false;
				}
			}
			reviewModel.editMOList = [];
			reviewModel.editCOList = [];
			reviewModel.editPOList = [];
			jsonmodel.setProperty("/reviewModel", reviewModel);
		},

		onOKCancelDialog: function(oEvent) {

			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			// var targetObject = this._oCancelDialog.targetObject;
			var targetObject = $.extend({}, this._oCancelDialog.targetObject);
			// var oNewTarget = $.extend({}, this._oCancelDialog.targetObject);

			var btnID = this._oCancelDialog.btnID;
			var sectionMode = reviewModel.sectionMode;

			if (reviewModel.sectionMode === "COPY") {

				if (btnID.indexOf("Edit") > -1) {
					this.clearEditMultipleItem(targetObject);
					this.onEditShowSection(btnID, targetObject);
					this.setPOCOMOToggleButtonState("EDITMODE");
				} else if (btnID.indexOf("Delete") > -1) {
					reviewModel.sectionMode = "";
					reviewModel.sectionType = "";
					this.clearEditMultipleItem();
					this.clearAllSections();
					this.setOrderOff(targetObject, true);
				} else if (btnID.indexOf("ContBtn") > -1 ||
					btnID.indexOf("OneDayBtn") > -1) {
					this.clearAllSections();
					reviewModel.editMOList = [];
					reviewModel.editCOList = [];
					reviewModel.editPOList = [];
					this.setNewOrderButton(btnID, oEvent);
					this.show5050Pane();
				} else if (btnID.indexOf("DischargeCopyOrderMO") > -1) {
					this.clearAllSections();
					reviewModel.editMOList = [];
					reviewModel.editCOList = [];
					reviewModel.editPOList = [];
					reviewModel.ContinuousOrd = false;
					reviewModel.editOrderFlag = false;
					// reviewModel.buttonID = btnID;
					this.byId("leftMenu").setVisible(true);
					this.getView().byId("PO").setPressed(false);
					this.getView().byId("CO").setPressed(false);
					this.getView().byId("MO").setPressed(false);
					this.getView().byId("DischargeCopyOrderMO").setPressed(true);
					this.setNewOrderButton(btnID, oEvent);
				} else if (btnID.indexOf("MO") > -1 ||
					btnID.indexOf("CO") > -1 ||
					btnID.indexOf("PO") > -1) {
					if (reviewModel.sectionMode === "COPY") {
						this.clearAllSections();
						reviewModel.sectionMode = "COPY";
						// this.byId("CopyBtn").setPressed(true);
						if (jsonmodel.getProperty("/dischargeMode")) {
							this.byId("DischargeCopyOrderMO").setPressed(true);
						} else {
							this.byId("CopyBtn").setPressed(true);
						}
					} else {
						var sectionMode = reviewModel.sectionMode;
						this.clearAllSections();
						if (sectionMode === "ONEDAY") {
							this.byId("OneDayBtn").setPressed(true);
						} else if (sectionMode === "CONT") {
							this.byId("ContBtn").setPressed(true);
						}
					}
					this.byId("leftMenu").setVisible(true);
					this.setSectionType(btnID);
				} else if (btnID.indexOf("Discharge") > -1) {
					this.onOpenDischarge(btnID, targetObject.type);
				} else if (btnID.indexOf("Copy") > -1) {
					this.clearEditMultipleItem();
					this.clearAllSections();
					reviewModel.editMOList = [];
					reviewModel.editCOList = [];
					reviewModel.editPOList = [];
					reviewModel.ContinuousOrd = false;
					reviewModel.sectionMode = "COPY";

					jsonmodel.refresh();
					this.setPOCOMOToggleButtonEnable(false);
					this.byId("CopyBtn").setPressed(true);
					this.byId("leftMenu").setVisible(true);
				} else if (btnID.indexOf("sIdNewOrderBtn") > -1) {
					// Medical Reconcile Only
					this.clearAllSections();
					reviewModel.editMOList = [];
					reviewModel.editCOList = [];
					reviewModel.editPOList = [];
					this.show5050Pane();
				}

			} else {

				if (reviewModel.sectionMode === "EDIT") {
					var oNewTarget = $.extend({}, this._oCancelDialog.targetObject);
					oNewTarget.editingFlag = true;
					oNewTarget.Mode = "E";
					jsonmodel.setProperty(targetObject.path, oNewTarget);
					// start comment cause this solution used reference value from editmolist to continue and oneday order
					// targetObject.editingFlag = true;
					// targetObject.Mode = "E";
					// jsonmodel.setProperty(targetObject.path, targetObject);
					// end comment
					jsonmodel.refresh();
				}
				if (reviewModel.editMOList.length > 0) {
					var errorFlag = this.validateBeforeAdd(reviewModel.editMOList);
					if (errorFlag) {
						jsonmodel.refresh();
						this.setNewOrderButton("MO", oEvent);
						this.byId("MO").setPressed(true);
						if (btnID.indexOf("DischargeCopyOrderMO") > -1) {
							this.byId("DischargeCopyOrderMO").setPressed(false);
						}
						if (btnID.indexOf("CopyBtn") > -1) {
							this.byId("CopyBtn").setPressed(false);
						}
						if (btnID.indexOf("sIdMRImport") > -1) {
							this.byId("sIdMRImport").setPressed(false);
						}

					} else {
						this.onAddMultipleMO(true);
					}
				} else if (reviewModel.editCOList.length > 0) {
					this.onAddMultipleCO(true);
					if (targetObject) {
						reviewModel.editCOList.push(targetObject);
						jsonmodel.refresh();
						this.fnCheckEnabledAddUpdate();
					}
				} else if (reviewModel.editPOList.length > 0) {
					this.onAddMultiplePO(true);
					if (targetObject) {
						reviewModel.editPOList.push(targetObject);
						jsonmodel.refresh();
						this.fnCheckEnabledAddUpdate();
					}
				}
			}

			if (!errorFlag) {
				if (btnID.indexOf("ContBtn") > -1 ||
					btnID.indexOf("OneDayBtn") > -1) {
					this.setNewOrderButton(btnID, oEvent);
				} else if (btnID.indexOf("CopyBtn") > -1 ||
					btnID.indexOf("DischargeCopyOrderMO") > -1) {
					this.clearAllSections();
					reviewModel.editMOList = [];
					reviewModel.editCOList = [];
					reviewModel.editPOList = [];
					reviewModel.ContinuousOrd = false;
					reviewModel.editOrderFlag = false;
					this.byId("leftMenu").setVisible(true);
					this.getView().byId("PO").setPressed(false);
					this.getView().byId("CO").setPressed(false);
					this.getView().byId("MO").setPressed(false);
					this.getView().byId("DischargeNewOrderBtn").setPressed(false);
					if (btnID.indexOf("DischargeCopyOrderMO") > -1) {
						this.getView().byId("DischargeCopyOrderMO").setPressed(true);
					} else {
						this.getView().byId("DischargeCopyOrderMO").setPressed(false);
					}
					this.setNewOrderButton(btnID, oEvent);
				} else if (btnID.indexOf("MO") > -1 ||
					btnID.indexOf("CO") > -1 ||
					btnID.indexOf("PO") > -1) {
					if (reviewModel.sectionMode === "COPY") {
						if (sectionMode === "DISCHARGE") {
							this.byId("DischargeCopyOrderMO").setPressed(true);
						} else {
							this.byId("CopyBtn").setPressed(true);
						}
					} else {
						if (sectionMode === "ONEDAY") {
							this.byId("OneDayBtn").setPressed(true);
						} else if (sectionMode === "CONT") {
							this.byId("ContBtn").setPressed(true);
						} else if (sectionMode === "DISCHARGE") {
							this.byId("DischargeNewOrderBtn").setPressed(true);
						}
						reviewModel.sectionMode = sectionMode;
					}
					this.byId("leftMenu").setVisible(true);
					this.setSectionType(btnID);
				} else if (btnID.indexOf("DischargeAllMed") > -1 || btnID.indexOf("DischargeMyMed") > -1) {
					// this.setNewOrderButton("MO");
					this.byId("DischargeNewOrderBtn").setPressed(true);
					this.byId("MO").setPressed(true);
					this.fnDischargeImport(btnID);
					// import discharge order
				} else if (jsonmodel.getProperty("/medReconcileMode")) {
					if (btnID.indexOf("sIdMRImport") > -1) {
						this.fnOpenMedReview(oEvent);
					}
					if (btnID.indexOf("sIdNewOrderBtn") > -1) {
						this.fnOpenNewOrderMRReview(oEvent);
					}
				} else if (btnID.indexOf("sIdNewOrderBtn") > -1) {
					this.onOpenMedReconcile();
				} else if (sectionMode === "EDIT") {
					reviewModel.sectionMode = sectionMode;
					// targetObject.editingFlag = true;
					// targetObject.Mode = "E";
					// jsonmodel.setProperty(targetObject.path, targetObject);
					jsonmodel.refresh();
					if (targetObject.type === "MO") {
						var oDrug = $.extend({}, targetObject);
						this.onMultipleMOCalInfusionWithCallback(oDrug, false, function(oDrugResponse) {
							targetObject.InfusionItem = oDrug.InfusionItem;
						}, function(oError) {});
					}
					this.onEditShowSection(btnID, targetObject);
					this.setPOCOMOToggleButtonState("EDITMODE");

				}
			}
			this.closeCancelDialog();
		},

		onFilterOrder: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			//var oData = reviewModel.allOrdersModel;
			//this.fillOrderHistory(oData);

			var filterArray = [];
			//Filter By Order Type MO, PO, CO
			if (reviewModel.filterType.MO) {
				filterArray.push(new sap.ui.model.Filter("type", sap.ui.model.FilterOperator.EQ, "MO"));
			}
			if (reviewModel.filterType.PO) {
				filterArray.push(new sap.ui.model.Filter("type", sap.ui.model.FilterOperator.EQ, "PO"));
			}
			if (reviewModel.filterType.CO) {
				filterArray.push(new sap.ui.model.Filter("type", sap.ui.model.FilterOperator.EQ, "CO"));
			}
			if (!reviewModel.filterType.MO && !reviewModel.filterType.PO && !reviewModel.filterType.CO) {
				filterArray.push(new sap.ui.model.Filter("type", sap.ui.model.FilterOperator.EQ, "XX"));
			}

			//DUMMY
			filterArray.push(new sap.ui.model.Filter("type", sap.ui.model.FilterOperator.EQ, "DUMMY"));

			//Filter By Inactive Flag
			var showInactive = this.byId("showInactiveCheckBox").getSelected();
			if (jsonmodel.getProperty("/reviewOrderMode")) {
				showInactive = false;
			}
			if (!showInactive) {
				filterArray.push(new sap.ui.model.Filter("ActiveFlag", sap.ui.model.FilterOperator.EQ, "X"));
			}
			this.fillBGColor();

			this.byId("OneDayTable").getBinding("rows").filter(filterArray);
			this.byId("ContTable").getBinding("rows").filter(filterArray);

			//this.byId("OneDayTable").setVisibleRowCount(this.formatter.countRowForDoctorOrd(reviewModel.orderListOneDay, reviewModel.showInactive));

		},

		onPressedDischargeOrder: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var dischargeMode = jsonmodel.getProperty("/dischargeMode");
			var bMedReconcileMode = jsonmodel.getProperty("/medReconcileMode");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var btnID = oEvent.getParameters().id;
			var sText = "";
			var oModelI18n = this.getView().getModel("i18n");
			var bFlagOneDay = true;
			var bFlagCont = true;
			if (dischargeMode) {
				sText = oModelI18n.getProperty("errorFromInpatient");
				if (reviewModel.sectionMode === "MRREVIEW" && reviewModel.sectionType === "Import") {
					if (this.fnFindBooleanInArrayWithKey(reviewModel.editMOList, "Select", true)) {
						this.fnOpenErrorDialog(sText);
						oEvent.getSource().setPressed(false);
						return;
					}
				} else {
					if (reviewModel.editMOList.length > 0 ||
						reviewModel.editCOList.length > 0 ||
						reviewModel.editPOList.length > 0) {
						this.fnOpenErrorDialog(sText);
						oEvent.getSource().setPressed(false);
						return;
					}
				}

				bFlagOneDay = this.fnCheckHasNewOrDelete(reviewModel.orderListOneDay, -1);
				if (!bFlagOneDay) {
					// this.onOpenCancelDialog(btnID);
					// popup alert can't pass
					this.fnOpenErrorDialog(sText);
					oEvent.getSource().setPressed(false);
					return;
				}
				bFlagCont = this.fnCheckHasNewOrDelete(reviewModel.orderListContinuous, -1);
				if (!bFlagCont) {
					// this.onOpenCancelDialog(btnID);
					// popup alert can't pass
					this.fnOpenErrorDialog(sText);
					oEvent.getSource().setPressed(false);
					return;
				}
				if (bMedReconcileMode) {
					jsonmodel.setProperty("/medReconcileMode", false);
				}
				this.onOpenDischarge(btnID, "MO");
			} else {
				sText = oModelI18n.getProperty("errorFromDischarge");
				if (reviewModel.editMOList.length > 0 ||
					reviewModel.editCOList.length > 0 ||
					reviewModel.editPOList.length > 0) {
					this.fnOpenErrorDialog(sText);
					oEvent.getSource().setPressed(true);
					return;
				}
				bFlagOneDay = this.fnCheckHasNewOrDelete(reviewModel.orderListOneDay, -1);
				if (!bFlagOneDay) {
					// this.onOpenCancelDialog(btnID);
					// popup alert can't pass
					this.fnOpenErrorDialog(sText);
					oEvent.getSource().setPressed(true);
					return;
				}
				bFlagCont = this.fnCheckHasNewOrDelete(reviewModel.orderListContinuous, -1);
				if (!bFlagCont) {
					// this.onOpenCancelDialog(btnID);
					// popup alert can't pass
					this.fnOpenErrorDialog(sText);
					oEvent.getSource().setPressed(true);
					return;
				}
				this.onCloseDischarge();
			}
			jsonmodel.refresh();
		},

		onPressedMedicationReconcileMode: function(oEvent) {
			if (oEvent.getSource() && oEvent.getSource().getPressed() === false) {
				oEvent.getSource().setPressed(true);
				return;
			}
		},

		onPressedMedRecileReview: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			jsonmodel.setProperty("/medReconcileMode", oEvent.getParameter("pressed"));
			var bDischargeMode = jsonmodel.getProperty("/dischargeMode");
			var sText = "";
			var oModelI18n = this.getView().getModel("i18n");
			var bFlagOneDay = true;
			var bFlagCont = true;
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			if (oEvent.getParameter("pressed")) {
				// do this logic when user click med reconcile review
				sText = oModelI18n.getProperty("errorBeforeMRReview");
				if (reviewModel.editMOList.length > 0) {
					this.fnOpenErrorDialog(sText);
					oEvent.getSource().setPressed(false);
					return;
				}
				bFlagOneDay = this.fnCheckHasNewOrDelete(reviewModel.orderListOneDay, -1);
				if (!bFlagOneDay) {
					// this.onOpenCancelDialog(btnID);
					// popup alert can't pass
					this.fnOpenErrorDialog(sText);
					oEvent.getSource().setPressed(false);
					return;
				}
				bFlagCont = this.fnCheckHasNewOrDelete(reviewModel.orderListContinuous, -1);
				if (!bFlagCont) {
					// this.onOpenCancelDialog(btnID);
					// popup alert can't pass
					this.fnOpenErrorDialog(sText);
					oEvent.getSource().setPressed(false);
					return;
				}
				if (bDischargeMode) {
					jsonmodel.setProperty("/dischargeMode", false);
					this.onCloseDischarge();
					this.byId("OneDayBtn").setVisible(false);
					this.byId("ContBtn").setVisible(false);
				}
				this.fnOpenMedReview(oEvent);
			} else {
				// toggle off
				sText = oModelI18n.getProperty("errorFromDischarge");
				if (reviewModel.sectionMode === "MRREVIEW" && reviewModel.sectionType === "Import") {
					if (this.fnFindBooleanInArrayWithKey(reviewModel.editMOList, "Select", true)) {
						this.fnOpenErrorDialog(sText);
						oEvent.getSource().setPressed(false);
						return;
					}
				} else if (reviewModel.editMOList.length > 0) {
					this.fnOpenErrorDialog(sText);
					oEvent.getSource().setPressed(true);
					return;
				}

				bFlagOneDay = this.fnCheckHasNewOrDelete(reviewModel.orderListOneDay, -1);
				if (!bFlagOneDay) {
					// this.onOpenCancelDialog(btnID);
					// popup alert can't pass
					this.fnOpenErrorDialog(sText);
					oEvent.getSource().setPressed(true);
					return;
				}
				bFlagCont = this.fnCheckHasNewOrDelete(reviewModel.orderListContinuous, -1);
				if (!bFlagCont) {
					// this.onOpenCancelDialog(btnID);
					// popup alert can't pass
					this.fnOpenErrorDialog(sText);
					oEvent.getSource().setPressed(true);
					return;
				}
				this.onCloseMRReview();
				// this.onCloseDischarge();
			}
			jsonmodel.refresh();
		},

		fnOpenMedReview: function(oEvent) {
			this.clearAllSections();
			this.show5050Pane();
			this.getView().byId("sIdNewOrderBtn").setPressed(false);
			this.getView().byId("CopyBtn").setPressed(false);
			this.getView().byId("sIdMRImport").setPressed(true);
			var btnID = oEvent.getParameter("id");
			var oJSONModel = this.getModel("jsonmodel");
			var reviewModel = oJSONModel.getProperty("/reviewModel");
			reviewModel.fromButtonId = btnID;
			reviewModel.sectionMode = "MRREVIEW";
			reviewModel.sectionType = "Import";
			reviewModel.buttonID = btnID;
			reviewModel.editOrderFlag = false;
			reviewModel.editCOList = [];
			reviewModel.editPOList = [];
			reviewModel.editMOList = [];
			this.getView().byId("sIdLayout").setSelectedKey("middle");
			var sKeyLayout = this.getView().byId("sIdLayout").getSelectedKey();
			var oFullHD = oJSONModel.getProperty("/FullHD");
			var iWidth = $(window).width();
			// var iHeight = $(window).height();
			if (sKeyLayout === "lower") {
				if (iWidth >= oFullHD.width) {
					reviewModel.visibleRowCount = oFullHD.LowerVisibleRowCount.max;
				} else {
					reviewModel.visibleRowCount = oFullHD.LowerVisibleRowCount.min;
				}
			} else {
				if (iWidth >= oFullHD.width) {
					reviewModel.visibleRowCount = oFullHD.VisibleRowCount.max;
				} else {
					reviewModel.visibleRowCount = oFullHD.VisibleRowCount.min;
				}
			}
			// if (sKeyLayout === "lower") {
			// 	reviewModel.visibleRowCount = 13;
			// } else {
			// 	reviewModel.visibleRowCount = 3;
			// }
			oJSONModel.setProperty("/reviewModel", reviewModel);
			this._loadSection("moSectionTarget");
			// logic get data from back-end (data pmd status = release)
			this.setAppBusy();
			var oPatientDetail = oJSONModel.getProperty("/patientDetail");
			var sPath = "/ImportMOFromPMDSet('" + oPatientDetail.FALNR + "')/"; // for fn test
			// var sPath = "/ImportMOFromPMDSet('3000003192')/"; // for dev test
			var sExpand = "DoctorOrdMOSet,DoctorOrdMOInfusionSet";
			var sFilter = "";
			var that = this;
			this.fnGetDataWithExpandFilter(sPath, sExpand, sFilter, function(oData, response) {
				// console.log(oData);
				// var aListMO = [];
				// aListMO = that.fnPrepareDataDrugForImportMR(oData);
				oJSONModel.setProperty("/cacheMOImportMR", []);
				oJSONModel.refresh();
				var aListMO = [];
				var aListMOInfusion = [];
				if (oData.DoctorOrdMOSet && oData.DoctorOrdMOSet.results && oData.DoctorOrdMOSet.results.length > 0) {
					aListMO = oData.DoctorOrdMOSet.results;
					if (oData.DoctorOrdMOInfusionSet && oData.DoctorOrdMOInfusionSet.results && oData.DoctorOrdMOInfusionSet.results.length > 0) {
						aListMOInfusion = oData.DoctorOrdMOInfusionSet.results;
					}
					// this.getModel().setUseBatch(false);
					for (var iIndex = 0; iIndex < aListMO.length; iIndex++) {
						that.fnNewMOFromImportMR(aListMO[iIndex], aListMOInfusion, iIndex, function(i) {
							if (i === aListMO.length - 1) {
								that.fnCallBackAfterImportFinish(i);
							}
						});
					}
					// aListMO.map(function(oItem) {
					// 	that.fnNewMOFromImportMR(oItem, aListMOInfusion);
					// });
				}
				that.setAppNotBusy();
			}, function(oError) {
				console.log(oError);
				that.setAppNotBusy();
			});
		},

		fnCallBackAfterImportFinish: function(iIndex) {
			var oJSONModel = this.getModel("jsonmodel");
			var reviewModel = oJSONModel.getProperty("/reviewModel");
			var that = this;
			if (iIndex === reviewModel.editMOList.length - 1) {
				// sort array
				reviewModel.editMOList = this.sortArrayByKey(reviewModel.editMOList, "ExtDrug");
				reviewModel.editMOList = this.sortArrayByKey(reviewModel.editMOList, "DrugName");
				oJSONModel.setProperty("/reviewModel", reviewModel);
				oJSONModel.setProperty("/cacheMOImportMR", reviewModel.editMOList);
				oJSONModel.refresh();
				this.fillBGColor();
			} else {
				setTimeout(function() {
					that.fnCallBackAfterImportFinish(iIndex);
				}, 100);
			}
		},

		fnNewMOFromImportMR: function(oItem, aInfusionItems, iIndex, fnSuccess) {
			var jsonmodel = this.getModel("jsonmodel");
			var patientInfo = jsonmodel.getProperty("/patientInfo");
			var bFlagShowDuration = true;
			var oReviewModel = jsonmodel.getProperty("/reviewModel");
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			var vma = "";
			if (loggedOnUser.isPhysician === 'X' || this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
				vma = loggedOnUser.VMA;
			} else {
				var overideVMA = jsonmodel.getProperty("/overridePhysicianInfo");
				vma = overideVMA.VMA;
			}
			var oNowDate = new Date();
			oNowDate.setHours(0, 0, 0, 0);
			var moData = {
				type: "MO",
				CompType: oItem.CompType,
				CompUsed: oItem.CompUsed,
				Agentid: (oItem.CompType === "A") ? oItem.CompUsed : "",
				ItemNo: oItem.ItemNo,
				CaseType: patientInfo.Falar,
				Drugid: oItem.Drugid,
				ContinuousOrd: this.formatter.convertABAPFlagToBoolean(oItem.ContinuousOrd),
				SolutionFlag: this.formatter.convertABAPFlagToBoolean(oItem.SolutionFlag),
				Motx: oItem.Motx,
				DrugName: oItem.Drugname,
				DrugActDate: oItem.DrugActDate,
				Motype: "INPATIENT",
				Motypid: "70",
				Moprint: oItem.Moprint === "020" ? true : false,
				Moprn: this.formatter.convertABAPFlagToBoolean(oItem.Moprn),
				Prncstx: oItem.Prncstx,
				PrncstxLtx: oItem.PrncstxLtx,
				Dose: this.formatter.removeInsignificantZero(oItem.Dose),
				DoseUnit: oItem.DoseUnit,
				DoseUnitDesc: oItem.DoseUnitDesc,
				DoseUnitList: [],
				DrugInactiveInd: oItem.DrugInactiveInd,
				Route: oItem.Route,
				RouteDesc: oItem.RouteDesc,
				RouteCategory: oItem.RouteCategory,
				Aprouid: oItem.Aprouid,
				Locdesc: oItem.Locdesc,
				Locid: oItem.Locid,
				CycleCode: oItem.CycleCode,
				CycleText: oItem.CycleText,
				Ordur: this.formatter.removeInsignificantZero(oItem.Ordur),
				Orduru: oItem.Orduru,
				OrduruDesc: oItem.OrduruDesc,
				// DateFrom: oItem.AdminStartDate,
				// TimeFrom: (oItem.AdminStartTime) ? this.formatter.formatTimeObjToStrNoSecond(oItem.AdminStartTime.ms) : "00:00",
				// DateTo: oItem.AdminEndDate,
				// TimeTo: (oItem.AdminEndTime) ? this.formatter.formatTimeObjToStrNoSecond(oItem.AdminEndTime.ms) : "00:00",
				Dispquan: this.formatter.removeInsignificantZero(oItem.Dispquan),
				Dispquanu: oItem.Dispquanu,
				DispquanuDec: oItem.DispquanuDec,
				Mostx: oItem.Mostx,
				DurstrOut: this.formatter.removeInsignificantZero(oItem.DurstrOut),
				Durstru: oItem.Durstru,
				Calcdur: this.formatter.removeInsignificantZero(oItem.Calcdur),
				Calcduru: oItem.Calcduru,
				Meal: oItem.Meal,
				Meordid: "",
				Mosid: oItem.Mosid,
				Mon: this.formatter.convertABAPFlagToBoolean(oItem.Mon),
				Tue: this.formatter.convertABAPFlagToBoolean(oItem.Tue),
				Wed: this.formatter.convertABAPFlagToBoolean(oItem.Wed),
				Thu: this.formatter.convertABAPFlagToBoolean(oItem.Thu),
				Fri: this.formatter.convertABAPFlagToBoolean(oItem.Fri),
				Sat: this.formatter.convertABAPFlagToBoolean(oItem.Sat),
				Sun: this.formatter.convertABAPFlagToBoolean(oItem.Sun),
				Seq: oItem.Seq,
				Sldose: oItem.Sldose,
				CpoeType: oItem.CpoeType,
				Indisdos: oItem.Indisdos,
				IsOff: this.formatter.convertABAPFlagToBoolean(oItem.IsOff),
				Disppkg: oItem.Disppkg,
				Purpose: this.formatter.getPurposeFromOrderType(oItem.Motypid, jsonmodel),
				Editable: this.formatter.convertABAPFlagToBoolean(oItem.Editable),
				color: (this.formatter.setActiveFlagMO(oItem.Mosid, oItem.ValidDateTo, oNowDate) === "X") ? "none" : "inactive",
				BolusDose: false,
				Compound: this.formatter.convertABAPFlagToBoolean(oItem.Compound),
				PhysicianID: vma,
				PhysicianName: loggedOnUser.Name,
				Strgthdos: oItem.StrgthDos,
				CreateDate: oItem.CreateDate,
				CreateTime: (oItem.CreateTime) ? this.formatter.formatTimeObjToStrNoSecond(oItem.CreateTime.ms) : "00:00",
				InfusionItem: [],
				IsNew: false,
				ActiveFlag: this.formatter.setActiveFlagMO(oItem.Mosid, oItem.ValidDateTo, oNowDate),
				DischargeOrd: oItem.DischargeOrd,
				UNDIVUNITIND: oItem.UNDIVUNITIND,
				AgentidTemp: (oItem.CompType === "A") ? oItem.CompUsed : "",
				CurrentMed: "",
				ExtDrug: (oItem.ExtDrug) ? oItem.ExtDrug : "",
				RestrictDrug: (oItem.RestrictDrug) ? oItem.RestrictDrug : "",
				PmdCompliance: this.formatter.convertABAPFlagToBoolean(oItem.PmdCompliance),
				PmdRemark: (oItem.PmdRemark) ? oItem.PmdRemark : "",
				PmdEmpRespId: (oItem.PmdEmpRespId) ? oItem.PmdEmpRespId : "",
				PmdEmpRespName: (oItem.PmdEmpRespName) ? oItem.PmdEmpRespName : "",
				PmdDokar: (oItem.PmdDokar) ? oItem.PmdDokar : "",
				PmdDoknr: (oItem.PmdDoknr) ? oItem.PmdDoknr : "",
				PmdDoktl: (oItem.PmdDoktl) ? oItem.PmdDoktl : "",
				PmdDokvr: (oItem.PmdDokvr) ? oItem.PmdDokvr : "",
				PmdDtid: (oItem.PmdDtid) ? oItem.PmdDtid : "",
				PmdLastDate: (oItem.PmdLastDate) ? oItem.PmdLastDate : null,
				PmdLastTime: (oItem.PmdLastTime) ? this.formatter.formatTimeObjToStrNoSecond(oItem.PmdLastTime.ms) : "00:00",
				FirstDoseInd: this.formatter.convertABAPFlagToBoolean(oItem.FirstDoseInd),
				DocordType: oItem.DocordType,
				RefMeordid: oItem.Meordid,
				DrugTypeIv: (oItem.DrugTypeIv) ? oItem.DrugTypeIv : ""
			};

			var timeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
				pattern: "HH:mm:ss"
			});

			moData.CurrentDate = new Date();
			moData.CurrentDate.setHours(0, 0, 0, 0);
			moData.DateFrom = new Date();
			// moData.DateFrom.setHours(0, 0, 0, 0);
			moData.TimeFrom = timeFormat.format(new Date(moData.DateFrom.getTime()));
			moData.CreateDate = moData.DateFrom;
			moData.CreateTime = moData.TimeFrom;

			//Assign Infusion
			var filterArray = jQuery.grep(aInfusionItems, function(data) {
				if (data.ItemNo === oItem.ItemNo) {
					return data.ItemNo;
				}
			});

			if (filterArray !== undefined && filterArray.length > 0) {
				for (var j = 0; j < filterArray.length; j++) {
					if (oItem.ItemNo === filterArray[j].ItemNo) {
						var infusion = {};
						infusion.InfSeqNo = filterArray[j].InfSeqNo;
						infusion.Drugid = filterArray[j].Drugid;
						infusion.DrugName = filterArray[j].Drugname;
						infusion.Motx = filterArray[j].Motx;
						infusion.Drugtyp = filterArray[j].Drugtyp;
						infusion.ActiveIngre = infusion.Drugtyp === "2" ? true : false;
						infusion.Solution = infusion.Drugtyp === "3" ? true : false;
						infusion.Recquan = this.formatter.removeInsignificantZero(filterArray[j].Recquan);
						infusion.RecquanVS = "None";
						infusion.Recquanu = filterArray[j].Recquanu;
						infusion.FinalDose = this.formatter.removeInsignificantZero(filterArray[j].FinalDose);
						infusion.FinalDoseu = filterArray[j].FinalDoseu;
						infusion.UOMSelectedKey = filterArray[j].Recquanu;
						infusion.UOMList = [];
						moData.InfusionItem.push(infusion);
					}
				}
			}
			moData = this.moCreateTextforDisplayTree(moData, moData.InfusionItem, bFlagShowDuration);
			moData.date = this.formatter.convertDateToThaiFormat(oItem.CreateDate);
			moData.time = moData.CreateTime;
			// moData.issueBy = moData.PhysicianName;
			moData.issueBy = loggedOnUser.Name;
			moData.activeDays = "";
			if (moData.DrugActDate) {
				var oDateToCompare = null;
				if (moData.IsOff) {
					oDateToCompare = moData.DateTo;
				} else {
					oDateToCompare = new Date();
				}
				// var iDateCount = this.formatter.convertMS(oDateToCompare - moData.DrugActDate);
				var iDateCount = this.formatter.convertMS(oDateToCompare - moData.DateFrom);
				if (iDateCount === 0 || iDateCount === 1) {
					moData.activeDays = 1;
				} else if (iDateCount > 1) {
					// moData.activeDays = this.formatter.convertMS(oDateToCompare - moData.DrugActDate);
					moData.activeDays = this.formatter.convertMS(oDateToCompare - moData.DateFrom);
				} else if (iDateCount < 0) {
					moData.activeDays = "0";
				}
			}
			if (moData.ContinuousOrd) {
				moData.AdminPeriod = this.formatter.formatShortDateLocal(moData.DateFrom);
				if (moData.DateFrom !== null || (this.formatter.isReconcileByMOTypeID(moData.Motypid) && moData.DateTo !== null)) {
					if (moData.DateFrom) {
						if (moData.DateTo !== null) {
							moData.AdminPeriod = moData.AdminPeriod + " - " + this.formatter.formatShortDateLocal(moData.DateTo);
						} else {
							moData.AdminPeriod = moData.AdminPeriod + " - " + this.formatter.formatShortDateLocal(new Date());
						}
					}
				}
			}
			moData = this.setMatrixforMOFields(moData);
			if (moData.Purpose === "1" && moData.CaseType === "1") {
				moData.OrduruEnabled = false;
				moData.MoprintEnabled = false;
				moData.MoprnEnabled = false;
				moData.CycleEnabled = false;
				moData.DateFromEnabled = false;
			}
			if (!moData.OwnQuant) {
				moData.OwnQuant = 0;
			}
			// if (this.formatter.convertABAPFlagToBoolean(moData.ExtDrug) && moData.Dose === "") {
			// 	moData.DoseUnit = "";
			// 	moData.DoseUnitDesc = "";
			// 	moData.Agentid = "";
			// 	moData.Aprouid = "";
			// 	moData.Route = "";
			// 	moData.RouteDesc = "";
			// }
			var that = this;
			that.setAppBusy();
			this.getDrugDetailforOrderMed(moData, function(oDataResponse, oResponse) {
				if (oDataResponse.DosageUnitSet && oDataResponse.DosageUnitSet.results) {
					oDataResponse.DosageUnitSet.results.map(function(oItemDosageUnit) {
						oItemDosageUnit.UnitComp = oItemDosageUnit.UnitComp.toUpperCase();
					});
				}
				if (that.formatter.convertABAPFlagToBoolean(oDataResponse.AdministrationAllow) &&
					!that.formatter.convertABAPFlagToBoolean(oDataResponse.DrugInactiveInd)) {
					moData.ActiveFlag = "X";
				} else {
					moData.ActiveFlag = "";
				}
				moData.color = (moData.ActiveFlag === "X") ? "none" : "inactive";
				moData.DrugCat = oDataResponse.Medgroup;
				moData.DoseUnitList = oDataResponse.DosageUnitSet.results;
				moData.DurationUnitList = oDataResponse.InfusionFRateDurUnitSet.results;
				moData.FlowrateADRate = oDataResponse.InfusionFRateADRateSet.results;
				moData.dosageUnit = oDataResponse.DosageUnitSet.results;
				for (var i = 0; i < oDataResponse.DosageUnitSet.results.length; i++) {
					if (oDataResponse.DosageUnitSet.results[i].Unit === oDataResponse.Unit && oDataResponse.DosageUnitSet.results[i].Agentid ===
						oDataResponse.Agentid) {
						moData.DoseUnitDesc = oDataResponse.DosageUnitSet.results[i].UnitComp;
						var iOwnQuant = 0;
						if (!isNaN(parseFloat(oDataResponse.DosageUnitSet.results[i].Quant))) {
							iOwnQuant = parseFloat(oDataResponse.DosageUnitSet.results[i].Quant);
						}
						moData.OwnQuant = iOwnQuant;
						break;
					}
				}
				// var aMOList = [];
				// aMOList = jsonmodel.getProperty("/cacheMOImportMR");
				// aMOList.unshift(moData);
				// jsonmodel.setProperty("/cacheMOImportMR", aMOList);
				// jsonmodel.refresh();
				// that.fillBGColor();
				// that.setAppNotBusy();
				// fnSuccess(iIndex);
				that.onMultipleMOCalInfusionWithCallback(moData, false, function(oDrugResponse) {
					oReviewModel.editMOList.unshift(moData);
					jsonmodel.setProperty("/reviewModel", oReviewModel);
					var aMOList = [];
					aMOList = jsonmodel.getProperty("/cacheMOImportMR");
					aMOList.unshift(moData);
					jsonmodel.setProperty("/cacheMOImportMR", aMOList);
					jsonmodel.refresh();
					that.fillBGColor();
					that.setAppNotBusy();
					fnSuccess(iIndex);
					// 	// oReviewModel.editMOList.unshift(oDrug);
					// 	oDrugResponse.InfusionItem.map(function(oItemDrug) {
					// 		oItemDrug.DrugName = oItemDrug.Drugname;
					// 		oItemDrug.ActiveIngre = oItemDrug.Drugtyp === "2" ? true : false;
					// 		oItemDrug.Solution = oItemDrug.Drugtyp === "3" ? true : false;
					// 	});
					// 	oDrugResponse.Calcdur = that.formatter.removeInsignificantZero(oDrugResponse.Calcdur);
					// 	oDrugResponse.DurstrOut = that.formatter.removeInsignificantZero(oDrugResponse.DurstrOut);
					// 	oReviewModel.editMOList.unshift(oDrugResponse);
					// 	jsonmodel.setProperty("/reviewModel", oReviewModel);
					// 	jsonmodel.refresh();
					// 	that.fillBGColor();
				}, function(oError) {
					// calculate error
				});
			}, function(oError) {
				// cannot get drug info
				that.setAppNotBusy();
			});
		},

		// fnPrepareDataDrugForImportMR: function(oData) {
		// 	var jsonmodel = this.getModel("jsonmodel");
		// 	var patientInfo = jsonmodel.getProperty("/patientInfo");
		// 	var bFlagShowDuration = true;
		// 	var aListMO = [];
		// 	var aListMOInfusion = [];
		// 	var aListMOReturn = [];
		// 	if (oData.DoctorOrdMOSet && oData.DoctorOrdMOSet.results && oData.DoctorOrdMOSet.results.length > 0) {
		// 		aListMO = oData.DoctorOrdMOSet.results;
		// 		if (oData.DoctorOrdMOInfusionSet && oData.DoctorOrdMOInfusionSet.results && oData.DoctorOrdMOInfusionSet.results.length > 0) {
		// 			aListMOInfusion = oData.DoctorOrdMOInfusionSet.results;
		// 		}
		// 		for (var i = 0; i < aListMO.length; i++) {
		// 			var moData = {
		// 				type: "MO",
		// 				CompType: aListMO[i].CompType,
		// 				CompUsed: aListMO[i].CompUsed,
		// 				Agentid: (aListMO[i].CompType === "A") ? aListMO[i].CompUsed : "",
		// 				ItemNo: aListMO[i].ItemNo,
		// 				CaseType: patientInfo.Falar,
		// 				Drugid: aListMO[i].Drugid,
		// 				ContinuousOrd: this.formatter.convertABAPFlagToBoolean(aListMO[i].ContinuousOrd),
		// 				SolutionFlag: this.formatter.convertABAPFlagToBoolean(aListMO[i].SolutionFlag),
		// 				Motx: aListMO[i].Motx,
		// 				DrugName: aListMO[i].Drugname,
		// 				DrugActDate: aListMO[i].DrugActDate,
		// 				Motype: aListMO[i].Motype,
		// 				Motypid: aListMO[i].Motypid,
		// 				Moprint: aListMO[i].Moprint === "020" ? true : false,
		// 				Moprn: this.formatter.convertABAPFlagToBoolean(aListMO[i].Moprn),
		// 				Prncstx: aListMO[i].Prncstx,
		// 				Dose: this.formatter.removeInsignificantZero(aListMO[i].Dose),
		// 				DoseUnit: aListMO[i].DoseUnit,
		// 				DoseUnitDesc: aListMO[i].DoseUnitDesc,
		// 				DoseUnitList: [],
		// 				DrugInactiveInd: aListMO[i].DrugInactiveInd,
		// 				Route: aListMO[i].Route,
		// 				RouteDesc: aListMO[i].RouteDesc,
		// 				RouteCategory: aListMO[i].RouteCategory,
		// 				Aprouid: aListMO[i].Aprouid,
		// 				Locdesc: aListMO[i].Locdesc,
		// 				Locid: aListMO[i].Locid,
		// 				CycleCode: aListMO[i].CycleCode,
		// 				CycleText: aListMO[i].CycleText,
		// 				Ordur: this.formatter.removeInsignificantZero(aListMO[i].Ordur),
		// 				Orduru: aListMO[i].Orduru,
		// 				OrduruDesc: aListMO[i].OrduruDesc,
		// 				DateFrom: aListMO[i].AdminStartDate,
		// 				TimeFrom: this.formatter.formatTimeObjToStrNoSecond(aListMO[i].AdminStartTime.ms),
		// 				DateTo: aListMO[i].AdminEndDate,
		// 				TimeTo: this.formatter.formatTimeObjToStrNoSecond(aListMO[i].AdminEndTime.ms),
		// 				Dispquan: this.formatter.removeInsignificantZero(aListMO[i].Dispquan),
		// 				Dispquanu: aListMO[i].Dispquanu,
		// 				DispquanuDec: aListMO[i].DispquanuDec,
		// 				Mostx: aListMO[i].Mostx,
		// 				DurstrOut: this.formatter.removeInsignificantZero(aListMO[i].DurstrOut),
		// 				Durstru: aListMO[i].Durstru,
		// 				Calcdur: this.formatter.removeInsignificantZero(aListMO[i].Calcdur),
		// 				Calcduru: aListMO[i].Calcduru,
		// 				Meal: aListMO[i].Meal,
		// 				Meordid: aListMO[i].Meordid,
		// 				Mosid: aListMO[i].Mosid,
		// 				Mon: this.formatter.convertABAPFlagToBoolean(aListMO[i].Mon),
		// 				Tue: this.formatter.convertABAPFlagToBoolean(aListMO[i].Tue),
		// 				Wed: this.formatter.convertABAPFlagToBoolean(aListMO[i].Wed),
		// 				Thu: this.formatter.convertABAPFlagToBoolean(aListMO[i].Thu),
		// 				Fri: this.formatter.convertABAPFlagToBoolean(aListMO[i].Fri),
		// 				Sat: this.formatter.convertABAPFlagToBoolean(aListMO[i].Sat),
		// 				Sun: this.formatter.convertABAPFlagToBoolean(aListMO[i].Sun),
		// 				Seq: aListMO[i].Seq,
		// 				Sldose: aListMO[i].Sldose,
		// 				CpoeType: aListMO[i].CpoeType,
		// 				Indisdos: aListMO[i].Indisdos,
		// 				IsOff: this.formatter.convertABAPFlagToBoolean(aListMO[i].IsOff),
		// 				Disppkg: aListMO[i].Disppkg,
		// 				Purpose: this.formatter.getPurposeFromOrderType(aListMO[i].Motypid, jsonmodel),
		// 				Editable: this.formatter.convertABAPFlagToBoolean(aListMO[i].Editable),
		// 				color: (this.formatter.setActiveFlagMO(aListMO[i].Mosid) === "X") ? "none" : "inactive",
		// 				BolusDose: false,
		// 				Compound: this.formatter.convertABAPFlagToBoolean(aListMO[i].Compound),
		// 				PhysicianID: aListMO[i].Physicianid,
		// 				PhysicianName: aListMO[i].PhysicianName,
		// 				Strgthdos: aListMO[i].StrgthDos,
		// 				CreateDate: aListMO[i].CreateDate,
		// 				CreateTime: this.formatter.formatTimeObjToStrNoSecond(aListMO[i].CreateTime.ms),
		// 				InfusionItem: [],
		// 				IsNew: false,
		// 				ActiveFlag: this.formatter.setActiveFlagMO(aListMO[i].Mosid),
		// 				DischargeOrd: aListMO[i].DischargeOrd,
		// 				UNDIVUNITIND: aListMO[i].UNDIVUNITIND,
		// 				AgentidTemp: (aListMO[i].CompType === "A") ? aListMO[i].CompUsed : "",
		// 				CurrentMed: "",
		// 				ExtDrug: (aListMO[i].ExtDrug) ? aListMO[i].ExtDrug : "",
		// 				RestrictDrug: (aListMO[i].RestrictDrug) ? aListMO[i].RestrictDrug : "",
		// 				PmdCompliance: this.formatter.convertABAPFlagToBoolean(aListMO[i].PmdCompliance),
		// 				PmdRemark: (aListMO[i].PmdRemark) ? aListMO[i].PmdRemark : "",
		// 				PmdEmpRespId: (aListMO[i].PmdEmpRespId) ? aListMO[i].PmdEmpRespId : "",
		// 				PmdEmpRespName: (aListMO[i].PmdEmpRespName) ? aListMO[i].PmdEmpRespName : "",
		// 				PmdDokar: (aListMO[i].PmdDokar) ? aListMO[i].PmdDokar : "",
		// 				PmdDoknr: (aListMO[i].PmdDoknr) ? aListMO[i].PmdDoknr : "",
		// 				PmdDoktl: (aListMO[i].PmdDoktl) ? aListMO[i].PmdDoktl : "",
		// 				PmdDokvr: (aListMO[i].PmdDokvr) ? aListMO[i].PmdDokvr : "",
		// 				PmdDtid: (aListMO[i].PmdDtid) ? aListMO[i].PmdDtid : "",
		// 				PmdLastDate: (aListMO[i].PmdLastDate) ? aListMO[i].PmdLastDate : null,
		// 				PmdLastTime: (aListMO[i].PmdLastTime) ? this.formatter.formatTimeObjToStrNoSecond(aListMO[i].PmdLastTime.ms) : "00:00",
		// 				FirstDoseInd: this.formatter.convertABAPFlagToBoolean(aListMO[i].FirstDoseInd),
		// 				DocordType: aListMO[i].DocordType
		// 			};

		// 			//Assign Infusion
		// 			var filterArray = jQuery.grep(aListMOInfusion, function(data) {
		// 				if (data.ItemNo === aListMO[i].ItemNo) {
		// 					return data.ItemNo;
		// 				}
		// 			});

		// 			if (filterArray !== undefined && filterArray.length > 0) {
		// 				for (var j = 0; j < filterArray.length; j++) {
		// 					if (aListMO[i].ItemNo === filterArray[j].ItemNo) {
		// 						var infusion = {};
		// 						infusion.InfSeqNo = filterArray[j].InfSeqNo;
		// 						infusion.Drugid = filterArray[j].Drugid;
		// 						infusion.DrugName = filterArray[j].Drugname;
		// 						infusion.Motx = filterArray[j].Motx;
		// 						infusion.Drugtyp = filterArray[j].Drugtyp;
		// 						infusion.ActiveIngre = infusion.Drugtyp === "2" ? true : false;
		// 						infusion.Solution = infusion.Drugtyp === "3" ? true : false;
		// 						infusion.Recquan = this.formatter.removeInsignificantZero(filterArray[j].Recquan);
		// 						infusion.RecquanVS = "None";
		// 						infusion.Recquanu = filterArray[j].Recquanu;
		// 						infusion.FinalDose = this.formatter.removeInsignificantZero(filterArray[j].FinalDose);
		// 						infusion.FinalDoseu = filterArray[j].FinalDoseu;
		// 						infusion.UOMSelectedKey = filterArray[j].Recquanu;
		// 						infusion.UOMList = [];
		// 						moData.InfusionItem.push(infusion);
		// 					}
		// 				}
		// 			}
		// 			moData = this.moCreateTextforDisplayTree(moData, moData.InfusionItem, bFlagShowDuration);
		// 			moData.date = this.formatter.convertDateToThaiFormat(aListMO[i].CreateDate);
		// 			moData.time = moData.CreateTime;
		// 			moData.issueBy = moData.PhysicianName;
		// 			moData.activeDays = "";
		// 			if (moData.DrugActDate) {
		// 				var oDateToCompare = null;
		// 				if (moData.IsOff) {
		// 					oDateToCompare = moData.DateTo;
		// 				} else {
		// 					oDateToCompare = new Date();
		// 				}
		// 				// var iDateCount = this.formatter.convertMS(oDateToCompare - moData.DrugActDate);
		// 				var iDateCount = this.formatter.convertMS(oDateToCompare - moData.DateFrom);
		// 				if (iDateCount === 0 || iDateCount === 1) {
		// 					moData.activeDays = 1;
		// 				} else if (iDateCount > 1) {
		// 					// moData.activeDays = this.formatter.convertMS(oDateToCompare - moData.DrugActDate);
		// 					moData.activeDays = this.formatter.convertMS(oDateToCompare - moData.DateFrom);
		// 				} else if (iDateCount < 0) {
		// 					moData.activeDays = "0";
		// 				}
		// 			}
		// 			if (moData.ContinuousOrd) {
		// 				moData.AdminPeriod = this.formatter.formatShortDateLocal(moData.DateFrom);
		// 				if (moData.DateFrom !== null || (this.formatter.isReconcileByMOTypeID(moData.Motypid) && moData.DateTo !== null)) {
		// 					if (moData.DateFrom) {
		// 						if (moData.DateTo !== null) {
		// 							moData.AdminPeriod = moData.AdminPeriod + " - " + this.formatter.formatShortDateLocal(moData.DateTo);
		// 						} else {
		// 							moData.AdminPeriod = moData.AdminPeriod + " - " + this.formatter.formatShortDateLocal(new Date());
		// 						}
		// 					}
		// 				}
		// 			}
		// 			moData = this.setMatrixforMOFields(moData);
		// 			if (moData.Purpose === "1" && moData.CaseType === "1") {
		// 				moData.OrduruEnabled = false;
		// 				moData.MoprintEnabled = false;
		// 				moData.MoprnEnabled = false;
		// 				moData.CycleEnabled = false;
		// 				moData.DateFromEnabled = false;
		// 			}
		// 			if (!moData.OwnQuant) {
		// 				moData.OwnQuant = 0;
		// 			}
		// 			if (this.formatter.convertABAPFlagToBoolean(moData.ExtDrug) && moData.Dose === "") {
		// 				moData.DoseUnit = "";
		// 				moData.DoseUnitDesc = "";
		// 				moData.Agentid = "";
		// 				moData.Aprouid = "";
		// 				moData.Route = "";
		// 				moData.RouteDesc = "";
		// 			}
		// 			this.getDrugDetailforOrderMed(moData, function(oDataResponse, oResponse) {

		// 			}, function(oError) {
		// 				// cannot get drug info
		// 			});
		// 			// this.getDrugUnit(moData, 0, aListMOReturn); // send 0 cause add new order to top node
		// 			// aListMOReturn.push(moData);
		// 		}
		// 	}
		// 	// return aListMOReturn;
		// },

		fnGetData: function(sPath, fnCallBackSuccess, fnCallBackError) {
			var oDataModel = this.getModel();
			oDataModel.read(sPath, {
				success: function(oData, response) {
					fnCallBackSuccess(oData, response);
				},
				error: function(oError) {
					fnCallBackError(oError);
				}
			});
		},

		fnGetDataWithExpand: function(sPath, sPathExpand, fnSuccess, fnError, oFilters) {
			this.setAppBusy();
			var oDataModel = this.getModel();
			oDataModel.read(sPath, {
				filters: oFilters,
				urlParameters: {
					"$expand": sPathExpand
				},
				success: fnSuccess,
				error: fnError
			});
		},

		fnGetDataWithExpandFilter: function(sPath, sExpand, sFilter, fnCallBackSuccess, fnCallBackError) {
			var oDataModel = this.getModel();
			oDataModel.read(sPath, {
				urlParameters: {
					"$expand": sExpand,
					"$filter": sFilter
				},
				success: function(oData, response) {
					fnCallBackSuccess(oData, response);
				},
				error: function(oError) {
					fnCallBackError(oError);
				}
			});
		},

		fnGetDrugFromPMD: function(fnCallBackSuccess, fnCallBackError) {
			// this.setAppBusy();
			// var that = this;
			var oJSONModel = this.getModel("jsonmodel");
			var oPatientDetail = oJSONModel.getProperty("/patientDetail");
			var oDataModel = this.getModel();
			var readPath = "/ImportMOFromPMDSet('" + oPatientDetail.FALNR + "')/";
			oDataModel.read(readPath, {
				urlParameters: {
					"$expand": "DoctorOrdMOSet,DoctorOrdMOInfusionSet"
				},
				success: function(oData, response) {
					fnCallBackSuccess(oData, response);
					// that.setAppNotBusy();
				},
				error: function(oError) {
					fnCallBackError(oError);
					// that.setAppNotBusy();
				}
			});
		},

		fnOpenErrorDialog: function(sText) {
			if (!this._oErorrDialog) {
				this._oErorrDialog = sap.ui.xmlfragment("com.siph.orderset.entry.view.orderreview.ErrorDialog", this);
				this.getView().addDependent(this._oErorrDialog);
				var oModelDialog = new sap.ui.model.json.JSONModel();
				oModelDialog.setData({
					ErrorText: sText
				});
				this._oErorrDialog.setModel(oModelDialog, "Value");
				this._oErorrDialog.setEscapeHandler(this.fnOnCloseErrorDialog.bind(this));
				this._oErorrDialog.addStyleClass("sapUiSizeCompact");
			}
			this._oErorrDialog.open();
		},

		fnOnCloseErrorDialog: function(oEvent) {
			if (this._oErorrDialog) {
				this._oErorrDialog.close();
				this._oErorrDialog.destroy();
				this._oErorrDialog = undefined;
			}
		},

		fnCheckHasNewOrDelete: function(aItemsLocal, iExcept) {
			var bFlag = true;
			var i = 0;
			while (bFlag && i < aItemsLocal.length) {
				if ((aItemsLocal[i].IsNew || aItemsLocal[i].pendingOff) && i !== iExcept) {
					bFlag = false;
				}
				i++;
			}
			return bFlag;
		},

		onCloseDischarge: function() {
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");

			this.byId("headerTitle").setText("New Order");
			this.byId("OneDayBtn").setVisible(true);
			this.byId("ContBtn").setVisible(true);
			this.byId("CopyBtn").setVisible(true);
			this.byId("DischargeNewOrderBtn").setVisible(false);
			this.byId("DischargeCopyOrderMO").setPressed(false);
			this.byId("DischargeCopyOrderMO").setVisible(false);
			this.byId("DischargeAllMed").setVisible(false);
			this.byId("DischargeMyMed").setVisible(false);
			this.byId("DischargeOrder").setPressed(false);
			this.clearAllSections();
			this.clearEditMultipleItem();
			//this.byId("leftMenu").setVisible(true);
			reviewModel.sectionMode = "";
			reviewModel.sectionType = "";
			reviewModel.editOrderFlag = false;
		},

		onCloseMRReview: function() {
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");

			this.byId("headerTitle").setText("New Order");
			this.byId("OneDayBtn").setVisible(true);
			this.byId("ContBtn").setVisible(true);
			this.byId("CopyBtn").setVisible(true);

			this.byId("CopyBtn").setPressed(false);
			this.byId("sIdNewOrderBtn").setVisible(false);
			this.byId("sIdNewOrderBtn").setPressed(false);
			this.byId("sIdMRImport").setVisible(false);
			this.byId("sIdMRImport").setPressed(false);
			this.byId("sIdMRReview").setPressed(false);

			this.clearAllSections();
			this.clearEditMultipleItem();
			reviewModel.sectionMode = "";
			reviewModel.sectionType = "";
			reviewModel.editOrderFlag = false;
		},

		onOpenDischarge: function(btnID, sType) {
			this.byId("headerTitle").setText("Discharge Order");
			this.byId("OneDayBtn").setVisible(false);
			this.byId("ContBtn").setVisible(false);
			this.byId("CopyBtn").setVisible(false);
			this.byId("DischargeNewOrderBtn").setVisible(true);
			this.byId("DischargeCopyOrderMO").setVisible(true);
			this.byId("DischargeAllMed").setVisible(true);
			this.byId("DischargeMyMed").setVisible(true);
			this.clearAllSections();
			this.clearEditMultipleItem();
			this.byId("leftMenu").setVisible(true); // change false to true bacause in scope discharge has po , co and mo
			var oJsonModel = this.getModel("jsonmodel");
			var oReviewModel = oJsonModel.getProperty("/reviewModel");
			oReviewModel.ContinuousOrd = false;
			oReviewModel.DefaultMass = "TAG";
			oJsonModel.setProperty("/reviewModel", oReviewModel);
			oJsonModel.refresh(true);
			this.setPOCOMOToggleButtonEnable(false);

			// this.getView().byId("PO").setEnabled(true);
			// this.getView().byId("CO").setEnabled(true);
			// this.getView().byId("MO").setEnabled(true);

			this.getView().byId("DischargeNewOrderBtn").setPressed(true);
			this.onDischargeOrder(btnID, sType);
		},

		onDischargeNewOrder: function(oEvent) {
			this.onDischargeOrder(oEvent, "MO");
		},

		onDischargeOrder: function(btnID, sType) {
			if (typeof(btnID) === "object" && btnID.getSource() && btnID.getSource().getPressed() === false) {
				btnID.getSource().setPressed(true);
				return;
			}

			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");

			reviewModel.fromButtonId = btnID;
			reviewModel.sectionMode = "DISCHARGE";
			reviewModel.sectionType = "New Order";
			reviewModel.buttonID = btnID;
			reviewModel.editOrderFlag = false;
			reviewModel.editCOList = [];
			reviewModel.editPOList = [];
			reviewModel.editMOList = [];
			var sKeyLayout = this.getView().byId("sIdLayout").getSelectedKey();
			var oFullHD = jsonmodel.getProperty("/FullHD");
			var iWidth = $(window).width();
			// var iHeight = $(window).height();
			if (sKeyLayout === "lower") {
				if (iWidth >= oFullHD.width) {
					reviewModel.visibleRowCount = oFullHD.LowerVisibleRowCount.max;
				} else {
					reviewModel.visibleRowCount = oFullHD.LowerVisibleRowCount.min;
				}
			} else {
				if (iWidth >= oFullHD.width) {
					reviewModel.visibleRowCount = oFullHD.VisibleRowCount.max;
				} else {
					reviewModel.visibleRowCount = oFullHD.VisibleRowCount.min;
				}
			}
			// if (sKeyLayout === "lower") {
			// 	reviewModel.visibleRowCount = 13;
			// } else {
			// 	reviewModel.visibleRowCount = 3;
			// }
			jsonmodel.setProperty("/reviewModel", reviewModel);
			this.clearEditMultipleItem();
			this.getView().byId("leftMenu").setVisible(true);

			this.setPOCOMOToggleButtonEnable(true);
			// this.getView().byId("PO").setPressed(false);
			// this.getView().byId("PO").setEnabled(true);
			// this.getView().byId("CO").setPressed(false);
			// this.getView().byId("CO").setEnabled(true);
			// this.getView().byId("MO").setPressed(true); // add when case discharge default to MO Type
			// this.getView().byId("MO").setEnabled(true);
			this.getView().byId("DischargeCopyOrderMO").setPressed(false);

			//jsonmodel.setProperty("/reviewModel", reviewModel);
			if (sType === "MO") {
				this._loadSection("moSectionTarget");
			} else if (sType === "PO") {
				this._loadSection("poSectionTarget");
			} else if (sType === "CO") {
				this._loadSection("coSectionTarget");
			}

		},

		onDischargeImport: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var oData = {};
			var oDataForCopy = {};
			var showPopupFlag = false;
			var btnID = oEvent.getParameters().id;
			if (reviewModel.sectionType.indexOf("PO") > -1) {
				if (reviewModel.sectionMode === "COPY") {
					oData.StdOrdPOSet = [];
					oDataForCopy = jsonmodel.getProperty("/dataForCopying");
					this.recursiveFillPOCopyData(oData, oDataForCopy);
					if (oData.StdOrdPOSet.length > 0) {
						// has data for copy
						showPopupFlag = true;
					}
				} else {
					if (reviewModel.editPOList.length > 0) {
						showPopupFlag = true;
					}
				}
			} else if (reviewModel.sectionType.indexOf("CO") > -1) {
				if (reviewModel.sectionMode === "COPY") {
					oData.StdOrdCOSet = [];
					oDataForCopy = jsonmodel.getProperty("/dataForCopying");
					this.recursiveFillCOCopyData(oData, oDataForCopy);
					if (oData.StdOrdCOSet.length > 0) {
						// has data for copy
						showPopupFlag = true;
					}
				} else {
					if (reviewModel.editCOList.length > 0) {
						showPopupFlag = true;
					}
				}
			} else if (reviewModel.sectionType.indexOf("MO") > -1 && reviewModel.sectionMode === "COPY") {
				oData.StdOrdMOSet = [];
				oDataForCopy = jsonmodel.getProperty("/dataForCopying");
				this.recursiveFillMOCopyData(oData, oDataForCopy);
				if (oData.StdOrdMOSet.length > 0) {
					// has data for copy
					showPopupFlag = true;
				}
			}
			if (showPopupFlag) {
				this.onOpenCancelDialog(btnID);
				return;
			}

			this.getView().byId("DischargeNewOrderBtn").setPressed(true);
			this.getView().byId("DischargeCopyOrderMO").setPressed(false);
			this.getView().byId("PO").setPressed(false);
			this.getView().byId("CO").setPressed(false);
			this.getView().byId("MO").setPressed(true);
			this.maxLowerPane();
			this.getView().byId("sIdLayout").setSelectedKey("lower");

			this.fnDischargeImport(btnID);
		},

		fnDischargeImport: function(btnID) {
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			reviewModel.sectionMode = "DISCHARGE";
			reviewModel.sectionType = "application-ZORDERSET-create-component---orderReviewHomeTarget--MO"; // set for use in case import all med set section to mo
			jsonmodel.setProperty("/reviewModel", reviewModel);
			var orderListContinuous = reviewModel.orderListContinuous;
			var loggedPhysicianInfo = jsonmodel.getProperty("/loggedPhysicianInfo");
			var importList = [];
			for (var i = 0; i < orderListContinuous.length; i++) {
				if (orderListContinuous[i].type === "MO") {
					if ((btnID.indexOf("MyMed") > -1 &&
							(loggedPhysicianInfo.VMA !== orderListContinuous[i].PhysicianID)) ||
						orderListContinuous[i].DrugActDate === null ||
						orderListContinuous[i].ActiveFlag === "" ||
						orderListContinuous[i].CpoeType.trim().toUpperCase() === this._sIVFluid) {
						continue;
					}
					var object = $.extend({}, orderListContinuous[i]);
					if (object.Orduru === "") {
						object.Orduru = "TAG";
					}
					object.MeordidOri = object.Meordid;
					object.Meordid = "";
					object.Motypid = "45";
					object.Select = true;
					object.OwnQuant = 0;
					object = this.setMatrixforMOFields(object);
					importList.push(object);
				}
			}
			var aEditMOList = $.extend([], importList);
			var targetObject = {};
			for (var j = 0; j < aEditMOList.length; j++) {
				var sourceObj = aEditMOList[j];
				targetObject = $.extend({}, sourceObj);
				if (sourceObj.InfusionItem) { //Deep Clone Array of objects
					delete targetObject.InfusionItem;
					targetObject.InfusionItem = $.extend(true, [], sourceObj.InfusionItem);
				}
				this.fnNewMOFromDischargeImport(jsonmodel, reviewModel, targetObject);
				// this.onMultipleMOCalInfusionWithCallback(targetObject, false, function(oDrugResponse) {
				// 	that.getDrugUnit(oDrugResponse, 0, reviewModel.editMOList); // send 0 cause add new order to top node
				// }, function(oError) {
				// 	// calculate error
				// });

			}

			this._loadSection("moSectionTarget");
		},

		fnNewMOFromDischargeImport: function(jsonmodel, reviewModel, targetObject) {
			var that = this;
			this.getDrugDetailforOrderMed(targetObject, function(oDataResponse, oResponse) {
				that.setAppNotBusy();
				targetObject.BaseUnit = oDataResponse.BaseUnit; // drug info	
				targetObject.DrugCat = oDataResponse.Medgroup;
				targetObject.DosageForm = oDataResponse.Phform;
				targetObject.DoseUnitList = oDataResponse.DosageUnitSet.results;
				targetObject.DoseUnitList.map(function(oItemDosageUnit) {
					oItemDosageUnit.UnitComp = oItemDosageUnit.UnitComp.toUpperCase();
				});
				var iIndex = 0;
				for (iIndex = 0; iIndex < targetObject.DoseUnitList.length; iIndex++) {
					if (targetObject.DoseUnitList[iIndex].Unit === targetObject.DoseUnit && targetObject.DoseUnitList[iIndex].Agentid ===
						targetObject.Agentid) {
						targetObject.DoseUnitDesc = targetObject.DoseUnitList[iIndex].UnitComp;
						var iOwnQuant = 0;
						if (!isNaN(parseFloat(targetObject.DoseUnitList[iIndex].Quant))) {
							iOwnQuant = parseFloat(targetObject.DoseUnitList[iIndex].Quant);
						}
						targetObject.OwnQuant = iOwnQuant;
						break;
					}
				}
				targetObject.DurationUnitList = oDataResponse.InfusionFRateDurUnitSet.results;
				targetObject.DurationUnitList.unshift({
					DrugId: "",
					Unit: "",
					UnitDesc: ""
				});
				targetObject.FlowrateADRate = oDataResponse.InfusionFRateADRateSet.results;
				var infUnitList = oDataResponse.InfusionDoseUnitSet.results;

				for (iIndex = 0; iIndex < targetObject.InfusionItem.length; iIndex++) {
					for (var InfusionIndex = 0; InfusionIndex < infUnitList.length; InfusionIndex++) {
						if (targetObject.InfusionItem[iIndex].Drugid === infUnitList[InfusionIndex].Drugid) {
							targetObject.InfusionItem[iIndex].UOMList.push(infUnitList[InfusionIndex]);
						}
					}
				}
				that.onMultipleMOCalInfusionWithCallback(targetObject, false, function(oDrugResponse) {
					reviewModel.editMOList.unshift(targetObject);
					jsonmodel.setProperty("/reviewModel", reviewModel);
					jsonmodel.refresh();
					that.fnCheckEnabledAddUpdate();
				}, function(oError) {
					// calculate error
				});
			});
		},

		onMRImport: function(oEvent) {
			if (oEvent.getSource() && oEvent.getSource().getPressed() === false) {
				oEvent.getSource().setPressed(true);
				return;
			}
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var btnID = oEvent.getParameters().id;
			reviewModel.buttonID = btnID;
			if (reviewModel.sectionMode === "MRREVIEW" && reviewModel.sectionType === "New Order") {
				if (reviewModel.editMOList.length > 0) {
					this.onOpenCancelDialog(btnID);
					return;
				}
			} else if (reviewModel.sectionMode === "COPY") {
				if (this.hasPendingCopyItem()) {
					this.onOpenCancelDialog(btnID);
					return;
				}
			} else if (reviewModel.sectionMode === "EDIT" && reviewModel.sectionType === "MO") {
				if (reviewModel.editMOList.length > 0) {
					this.onOpenCancelDialog(btnID);
					return;
				}
			}
			this.fnOpenMedReview(oEvent);
		},

		onPressDischargeCopy: function(oEvent) {
			if (oEvent.getSource() && oEvent.getSource().getPressed() === false) {
				oEvent.getSource().setPressed(true);
				return;
			}
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var btnID = oEvent.getParameters().id;
			reviewModel.buttonID = btnID;
			if (reviewModel.sectionMode === "EDIT") {
				if (reviewModel.editMOList.length > 0 ||
					reviewModel.editCOList.length > 0 ||
					reviewModel.editPOList.length > 0) {
					this.onOpenCancelDialog(btnID);
					return;
				}
			} else if (reviewModel.sectionMode === "ONEDAY" || reviewModel.sectionMode === "CONT") {
				if (btnID.indexOf("CopyBtn") > -1) {
					if (reviewModel.editMOList.length > 0 ||
						reviewModel.editCOList.length > 0 ||
						reviewModel.editPOList.length > 0) {
						this.onOpenCancelDialog(btnID);
						return;
					}
				} else if (reviewModel.sectionMode === "ONEDAY" && (btnID.indexOf("ContBtn") > -1)) {
					if (reviewModel.editCOList.length > 0) {
						this.onOpenCancelDialog(btnID);
						return;
					}
				}
			} else if (reviewModel.sectionMode === "COPY") {
				if (this.hasPendingCopyItem()) {
					this.onOpenCancelDialog(btnID);
					return;
				}
			} else if (reviewModel.sectionMode === "DISCHARGE") {

				if (reviewModel.sectionType === "New Order" ||
					reviewModel.sectionType.indexOf("PO") > -1 ||
					reviewModel.sectionType.indexOf("CO") > -1 ||
					reviewModel.sectionType.indexOf("MO") > -1) {
					// new order
					if (reviewModel.editMOList.length > 0 ||
						reviewModel.editCOList.length > 0 ||
						reviewModel.editPOList.length > 0) {
						this.onOpenCancelDialog(btnID);
						return;
					}
				} else {
					// copy order discharge
				}

			}
			// nothing to validate

			reviewModel.ContinuousOrd = false;
			reviewModel.editOrderFlag = false;
			reviewModel.editMOList = [];
			reviewModel.editCOList = [];
			reviewModel.editPOList = [];
			// reviewModel.sectionType = btnID;
			// reviewModel.sectionMode = "DISCHARGE";
			// reviewModel.sectionType = "COPY";
			this.clearAllSections();
			// reviewModel.sectionType = "COPY";
			reviewModel.sectionMode = "COPY";
			this.getView().byId("PO").setPressed(false);
			this.getView().byId("CO").setPressed(false);
			this.getView().byId("MO").setPressed(false);
			this.getView().byId("PO").setEnabled(true);
			this.getView().byId("CO").setEnabled(true);
			this.getView().byId("MO").setEnabled(true);
			// this.clearAllSections();
			oEvent.getSource().setPressed(true);
			this.byId("leftMenu").setVisible(true);
			this.getView().byId("DischargeNewOrderBtn").setPressed(false);
		},

		onChangeFavorite: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var createModel = jsonmodel.getProperty("/createModel");
			var loggedPhysicianInfo = jsonmodel.getProperty("/loggedPhysicianInfo");
			var oDataModel = this.getModel();
			var that = this;
			var favoriteData = {
				PhysicianId: loggedPhysicianInfo.VMA,
				OrdersetId: createModel.id,
				CancelFavortie: oEvent.mParameters.value === 1 ? "" : "X"
			};
			this.setAppBusy();
			oDataModel.create("/OrderSetFavSet", favoriteData, {
				success: function(oData, response) {
					that.setAppNotBusy();
					that.getOrderSetMasterList();
				},
				error: function(oError) {
					that.setAppNotBusy();
				}
			});

		},

		// clearAllUIState: function() {
		// 	if (this.byId("OneDayBtn") === undefined) {
		// 		var rootView = this.getOrderReviewHomeRootView();
		// 		rootView.byId("OneDayBtn").setPressed(false);
		// 		rootView.byId("ContBtn").setPressed(false);
		// 		rootView.byId("MO").setPressed(false);
		// 		rootView.byId("CO").setPressed(false);
		// 		rootView.byId("PO").setPressed(false);
		// 		rootView.byId("CopyBtn").setPressed(false);
		// 		rootView.byId("leftMenu").setVisible(false);
		// 	} else {
		// 		this.byId("OneDayBtn").setPressed(false);
		// 		this.byId("ContBtn").setPressed(false);
		// 		this.byId("MO").setPressed(false);
		// 		this.byId("CO").setPressed(false);
		// 		this.byId("PO").setPressed(false);
		// 		this.byId("CopyBtn").setPressed(false);
		// 		this.byId("leftMenu").setVisible(false);
		// 	}
		// },

		clearAllUIState: function() {
			var oJSONModel = this.getModel("jsonmodel");
			var oRootView = this.byId("OneDayBtn");
			if (oRootView === undefined) {
				oRootView = this.getOrderReviewHomeRootView();
			} else {
				oRootView = this;
			}
			var sMode = oJSONModel.getProperty("/patientDetail").MODE;
			oRootView.byId("OneDayBtn").setPressed(false);
			oRootView.byId("ContBtn").setPressed(false);
			oRootView.byId("PO").setPressed(false);
			oRootView.byId("CO").setPressed(false);
			oRootView.byId("MO").setPressed(oJSONModel.getProperty("/medReconcileMode"));
			oRootView.byId("CopyBtn").setPressed(false);
			oRootView.byId("leftMenu").setVisible(false);
			if (sMode === "MED_COMREC") {
				oRootView.byId("MO").setPressed(true);
			}
		},

		onDoctorOrdConfirm: function() {
			this.attachTableScrollEventToSetColor();
			var patientInfo = this.getModel("jsonmodel").getProperty("/patientInfo");

			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var that = this;

			if (reviewModel.editCOList.length > 0 ||
				reviewModel.editPOList.length > 0 ||
				reviewModel.editMOList.length > 0) {

				var dialogPending = new sap.m.Dialog({
					title: "แจ้งเตือน",
					state: "Information",
					icon: "sap-icon://message-information",
					type: 'Message',
					content: new sap.m.Text({
						text: "กรุณากดปุ่ม Add/Update or Discard สำหรับรายการปัจจุบันก่อนกดปุ่ม Release Order"
					}),
					endButton: new sap.m.Button({
						text: 'OK',
						press: function() {
							dialogPending.close();
						}
					}),
					afterClose: function() {
						dialogPending.destroy();
					}
				});

				dialogPending.open();

				return;
			}

			if (reviewModel.sectionMode === "COPY") {
				if (this.hasPendingCopyItem()) {
					var dialogPendingCopy = new sap.m.Dialog({
						title: "แจ้งเตือน",
						state: "Information",
						icon: "sap-icon://message-information",
						type: 'Message',
						content: new sap.m.Text({
							text: "กรุณากดปุ่ม Copy Order สำหรับรายการปัจจุบันก่อนกดปุ่ม Release Order"
						}),
						endButton: new sap.m.Button({
							text: 'OK',
							press: function() {
								dialogPendingCopy.close();
							}
						}),
						afterClose: function() {
							dialogPendingCopy.destroy();
						}
					});

					dialogPendingCopy.open();

					return;
				}
			}

			//Check CDS Reuired Fields
			// var cds = this.getModel("jsonmodel").getProperty("/messageListDoctor");
			// for (var i = 0; i < cds.length; i++) {
			// 	if (cds[i].isCDS && (cds[i].Severity === "E" || cds[i].Severity === "C") && cds[i].Reason === "") {
			// 		this.onMessagePopoverPressNew();
			// 		return;
			// 	}
			// }

			var confirmAllergy = this.confirmAllergyMap.get(patientInfo.Patnr);
			if (patientInfo.Allergie === "" && !confirmAllergy) {
				var dialog = new sap.m.Dialog({
					title: 'No allergic reaction data was found',
					type: 'Message',
					content: new sap.m.Text({
						text: 'Patient allerygy not found.\nDo you want to proceed?'
					}),
					beginButton: new sap.m.Button({
						text: 'Confirm',
						press: function() {
							dialog.close();
							that.confirmAllergyMap.set(patientInfo.Patnr, true);
							that.setAllergyToPatient(patientInfo.Patnr);
						}
					}),
					endButton: new sap.m.Button({
						text: 'Back',
						press: function() {
							dialog.close();
						}
					}),
					afterClose: function() {
						dialog.destroy();
					}
				});

				dialog.open();
			} else {
				this.confirmProcess(true);
			}

		},

		confirmProcess: function(hasIncludeCDS) {
			var jsonmodel = this.getModel("jsonmodel");
			var oDataModel = this.getModel();

			//Validations
			var errorFound = this.onValidateBeforeConfirm();
			if (errorFound) {
				return;
			}

			//Build Post Message
			var postData = this.convertLocalJsonToOdataObject(jsonmodel.getProperty("/"), hasIncludeCDS);
			// this.debugJSONObject(postData);
			this.setAppBusyGIF();

			var that = this;
			var oWindows = window;
			oDataModel.create("/DoctorOrdHeaderSet", postData, {
				success: function(oData, response) {
					// that.debugJSONObject(oData);

					var isError = false;
					var outputMessageArray = [];
					var oMsg = {};

					var jsonData = jsonmodel.getProperty("/");

					that.clearColorOnArray(jsonData.reviewModel.orderListOneDay);
					that.clearColorOnArray(jsonData.reviewModel.orderListContinuous);

					var oDate = new Date();
					var sDate = that.formatter.convertDateToThaiFormat(oDate);
					var sTime = that.formatter.formatTimeObjToStrWithSecond(oDate.getTime(), false);
					// var sTime = that.formatter.formatTimeObjToStr(oDate.getTime());

					if (oData.DoctorOrdHeaderSet !== null && oData.DoctorOrdMsgRetSet.results.length > 0) {
						for (var i = 0; i < oData.DoctorOrdMsgRetSet.results.length; i++) {
							if (oData.DoctorOrdMsgRetSet.results[i].Type === 'E') {
								isError = true;
							}
							oMsg = {};
							switch (oData.DoctorOrdMsgRetSet.results[i].Ordtype) {
								case 'CO':
									oMsg = {
										group: "CO",
										type: that.formatter.getMessageTypeByServerity(oData.DoctorOrdMsgRetSet.results[i].Type),
										title: that.formatter.getMessageTitle(oData.DoctorOrdMsgRetSet.results[i]),
										description: that.formatter.getMessageTitle(oData.DoctorOrdMsgRetSet.results[i]),
										MESSAGE_V1: oData.DoctorOrdMsgRetSet.results[i].MESSAGE_V1,
										MESSAGE_V2: oData.DoctorOrdMsgRetSet.results[i].MESSAGE_V2,
										MESSAGE_V3: oData.DoctorOrdMsgRetSet.results[i].MESSAGE_V3,
										MESSAGE_V4: oData.DoctorOrdMsgRetSet.results[i].MESSAGE_V4,
										ItemNo: oData.DoctorOrdMsgRetSet.results[i].Itemno,
										Severity: oData.DoctorOrdMsgRetSet.results[i].Type,
										isCDS: false,
										IsNew: true,
										CreateDate: sDate,
										CreateTime: sTime
									};
									outputMessageArray.push(oMsg);
									break;
								case 'PO':
									oMsg = {
										group: "PO",
										type: that.formatter.getMessageTypeByServerity(oData.DoctorOrdMsgRetSet.results[i].Type),
										title: that.formatter.getMessageTitle(oData.DoctorOrdMsgRetSet.results[i]),
										description: that.formatter.getMessageTitle(oData.DoctorOrdMsgRetSet.results[i]),
										MESSAGE_V1: oData.DoctorOrdMsgRetSet.results[i].MESSAGE_V1,
										MESSAGE_V2: oData.DoctorOrdMsgRetSet.results[i].MESSAGE_V2,
										MESSAGE_V3: oData.DoctorOrdMsgRetSet.results[i].MESSAGE_V3,
										MESSAGE_V4: oData.DoctorOrdMsgRetSet.results[i].MESSAGE_V4,
										ItemNo: oData.DoctorOrdMsgRetSet.results[i].Itemno,
										Severity: oData.DoctorOrdMsgRetSet.results[i].Type,
										isCDS: false,
										IsNew: true,
										CreateDate: sDate,
										CreateTime: sTime
									};
									outputMessageArray.push(oMsg);
									break;
								case 'MO':

									oMsg = {
										group: "MO",
										type: that.formatter.getMessageTypeByServerity(oData.DoctorOrdMsgRetSet.results[i].Type),
										title: that.formatter.getMessageTitle(oData.DoctorOrdMsgRetSet.results[i]),
										description: that.formatter.getMessageDesc(oData.DoctorOrdMsgRetSet.results[i]),
										MESSAGE_V1: oData.DoctorOrdMsgRetSet.results[i].MESSAGE_V1,
										MESSAGE_V2: oData.DoctorOrdMsgRetSet.results[i].MESSAGE_V2,
										MESSAGE_V3: oData.DoctorOrdMsgRetSet.results[i].MESSAGE_V3,
										MESSAGE_V4: oData.DoctorOrdMsgRetSet.results[i].MESSAGE_V4,
										ItemNo: oData.DoctorOrdMsgRetSet.results[i].Itemno,
										Severity: oData.DoctorOrdMsgRetSet.results[i].Type,
										isCDS: false,
										IsNew: true,
										CreateDate: sDate,
										CreateTime: sTime
									};
									outputMessageArray.push(oMsg);
									break;
							}
							if (oMsg.group) {
								that.findAndFillColor(jsonData.reviewModel.orderListOneDay, oMsg);
								that.findAndFillColor(jsonData.reviewModel.orderListContinuous, oMsg);
							}
						}
					}

					var hasCDSWithHighServerity = false;

					if (oData.DoctorOrdMOCDSSet !== null && oData.DoctorOrdMOCDSSet.results.length > 0) {
						var sShortMessage = "";
						for (var j = 0; j < oData.DoctorOrdMOCDSSet.results.length; j++) {
							if (oData.DoctorOrdMOCDSSet.results[j].Severity === 'E' || oData.DoctorOrdMOCDSSet.results[j].Severity === 'C') {
								hasCDSWithHighServerity = true;
							}
							var obj = $.grep(postData.DoctorOrdMOSet, function(moItem) {
								return parseInt(moItem.ItemNo) === parseInt(oData.DoctorOrdMOCDSSet.results[j].ItemNo);
							})[0];
							sShortMessage = "";
							sShortMessage = oData.DoctorOrdMOCDSSet.results[j].ShortMessage;
							if (oData.DoctorOrdMOCDSSet.results[j].Messagetype === "DRUG-LAB") {
								if (sShortMessage && sShortMessage.indexOf('\"Normal Dose\"') > 0) {
									sShortMessage = sShortMessage.substring(0, sShortMessage.indexOf('\"Normal Dose\"'));
								}
							}
							oMsg = {
								group: "MO",
								type: oData.DoctorOrdMOCDSSet.results[j].Messagetype,
								title: sShortMessage,
								description: oData.DoctorOrdMOCDSSet.results[j].Message,
								ItemNo: obj.ItemNo,
								Severity: oData.DoctorOrdMOCDSSet.results[j].Severity,
								isCDS: true,
								Reason: oData.DoctorOrdMOCDSSet.results[j].Reason,
								ReasonText: oData.DoctorOrdMOCDSSet.results[j].ReasonText,
								InputReasonPhys: oData.DoctorOrdMOCDSSet.results[j].InputReasonPhys,
								cdsObj: oData.DoctorOrdMOCDSSet.results[j],
								IsNew: true,
								CreateDate: sDate,
								CreateTime: sTime
							};

							that.findAndFillColor(jsonData.reviewModel.orderListOneDay, oMsg);
							that.findAndFillColor(jsonData.reviewModel.orderListContinuous, oMsg);

							if (oMsg.description.length > 0) {
								outputMessageArray.push(oMsg);
							}
						}
					}

					// var aCacheOutputMessageArray = that.sortMessagePopOverDoctor(outputMessageArray);
					// jsonmodel.setProperty("/messageListDoctorCache", aCacheOutputMessageArray);

					var CODupMsg = new Set();
					// var MODupMsg = new Set();
					var outputMessageArrayDeleteDup = [];

					// for (var l = 0; l < outputMessageArray.length; l++) {
					// 	if (outputMessageArray[l].group === "CO" || outputMessageArray[l].group === "MO") {
					// 		if (CODupMsg.has(outputMessageArray[l].title) === false && outputMessageArray[l].group === "CO") {
					// 			CODupMsg.add(outputMessageArray[l].title);
					// 			outputMessageArrayDeleteDup.push(outputMessageArray[l]);
					// 		} else if (MODupMsg.has(outputMessageArray[l].title) === false && outputMessageArray[l].group === "MO") {
					// 			MODupMsg.add(outputMessageArray[l].title);
					// 			outputMessageArrayDeleteDup.push(outputMessageArray[l]);
					// 		}
					// 	} else {
					// 		outputMessageArrayDeleteDup.push(outputMessageArray[l]);
					// 	}
					// }

					for (var l = 0; l < outputMessageArray.length; l++) {
						if (outputMessageArray[l].group === "CO") {
							if (CODupMsg.has(outputMessageArray[l].title) === false) {
								CODupMsg.add(outputMessageArray[l].title);
								outputMessageArrayDeleteDup.push(outputMessageArray[l]);
							}
						} else {
							outputMessageArrayDeleteDup.push(outputMessageArray[l]);
						}
					}

					that.setMessagePopOverDoctor(outputMessageArrayDeleteDup, that);
					that.setMessageDialogTitle(that, "CDS");

					if (isError || hasCDSWithHighServerity) {
						that.setAppNotBusyGIF();
						jsonmodel.setProperty("/isError", isError);
						jsonmodel.setProperty("/SelectedPeriodCDS", "new");
						jsonmodel.setProperty("/cacheNewMessageListDoctor", jsonmodel.getProperty("/messageListDoctor"));
						jsonmodel.refresh();
						that.fillBGColor();
						that.onMessagePopoverPressNew();
					} else {
						//Show success message and reload all data
						var doctorId = that.getDoctorIdFromReturnMsg(oData.DoctorOrdMsgRetSet.results);
						that.clearMsgPopoverData();
						that.closeCDSCheckDialog();
						that.showMessage("Doctor Order is created successfully.");
						jsonmodel.setProperty("/reviewModel/orderListOneDay", []);
						jsonmodel.setProperty("/reviewModel/orderListContinuous", []);
						jsonmodel.setProperty("/reviewModel/cacheOrderListOneDay", []);
						jsonmodel.setProperty("/reviewModel/cacheOrderListContinuous", []);
						jsonmodel.setProperty("/cacheNewMessageListDoctor", []);
						jsonmodel.setProperty("/cacheMessageListDoctor", []);
						jsonmodel.setProperty("/messageListDoctor", []);
						// jsonmodel.setProperty("/messageListDoctorCache", []);
						jsonmodel.setProperty("/SelectedPeriodCDS", "new");
						jsonmodel.setProperty("/lastBiggestSelectedPeriodCDS", -1);
						jsonmodel.refresh();
						if (that.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
							// window.close();
							// oWindows.close();
							// window.open("", "_self");
							// window.close();
							var sPath = "/WSPUpdateSet(Mode='" + jsonmodel.getProperty("/patientDetail").MODE;
							sPath += "',ChannelExt='" + jsonmodel.getProperty("/patientDetail").FALNR + "')/";
							oDataModel.read(sPath, {});
							var win = window.open(window.location, "_self");
							win.close();
						} else {
							that.getHistoryOrderbyCase(false);
							if (jsonmodel.getProperty("/medReconcileMode")) {
								that.onCloseMRReview();
								that.fnCheckDocumentStatus(jsonmodel);
							} else if (jsonmodel.getProperty("/reviewOrderMode")) {
								that.fnCloseReviewOrder();
							} else {
								that.onCloseDischarge();
							}
							that.printDoctorForm(doctorId, postData.DocordType);
							// that.printDoctorForm(doctorId, postData.DischargeOrd);
						}

					}
				},
				error: function(oError) {
					that.setAppNotBusyGIF();
					// that.debugJSONObject(oError);
				}
			});
		},

		onApprRevOrdDialog: function() {

			this.setAppBusy();
			var jsonmodel = this.getModel("jsonmodel");
			//Build Post Message
			var postData = this.convertLocalJsonToRevOrdOdataObject(jsonmodel.getProperty("/"));
			postData.Dmode = "SAVE";
			postData.FormType = "REV";

			// this.debugJSONObject(postData);
			this.setAppBusyGIF();

			var that = this;
			this.getModel().create("/RevOrderHeaderSet", postData, {
				success: function(oData, response) {

					// that.debugJSONObject(oData);

					var isError = false;
					var outputMessageArray = [];
					//var outputMessageArrayCO = [];
					var oMsg = {};
					//var moTarget = [];

					if (oData.RevOrderHeader !== null && oData.DoctorOrdMsgRetSet.results.length > 0) {
						for (var i = 0; i < oData.DoctorOrdMsgRetSet.results.length; i++) {
							if (oData.DoctorOrdMsgRetSet.results[i].Type === 'E') {
								isError = true;
							}
							switch (oData.DoctorOrdMsgRetSet.results[i].Ordtype) {
								case 'CO':
									oMsg = {
										group: "CO",
										type: that.formatter.getMessageTypeByServerity(oData.DoctorOrdMsgRetSet.results[i].Type),
										title: that.formatter.getMessageTitle(oData.DoctorOrdMsgRetSet.results[i]),
										description: that.formatter.getMessageTitle(oData.DoctorOrdMsgRetSet.results[i]),
										ItemNo: oData.DoctorOrdMsgRetSet.results[i].Itemno,
										Severity: oData.DoctorOrdMsgRetSet.results[i].Type,
										isCDS: false
									};

									//outputMessageArrayCO.push(oMsg);
									outputMessageArray.push(oMsg);
									break;
								case 'PO':
									oMsg = {
										group: "PO",
										type: that.formatter.getMessageTypeByServerity(oData.DoctorOrdMsgRetSet.results[i].Type),
										title: that.formatter.getMessageTitle(oData.DoctorOrdMsgRetSet.results[i]),
										description: that.formatter.getMessageTitle(oData.DoctorOrdMsgRetSet.results[i]),
										ItemNo: oData.DoctorOrdMsgRetSet.results[i].Itemno,
										Severity: oData.DoctorOrdMsgRetSet.results[i].Type,
										isCDS: false
									};

									//outputMessageArrayCO.push(oMsg);
									outputMessageArray.push(oMsg);
									break;
								case 'MO':

									oMsg = {
										group: "MO",
										type: that.formatter.getMessageTypeByServerity(oData.DoctorOrdMsgRetSet.results[i].Type),
										title: that.formatter.getMessageTitle(oData.DoctorOrdMsgRetSet.results[i]),
										description: that.formatter.getMessageDesc(oData.DoctorOrdMsgRetSet.results[i]),
										ItemNo: oData.DoctorOrdMsgRetSet.results[i].Itemno,
										Severity: oData.DoctorOrdMsgRetSet.results[i].Type,
										isCDS: false
									};

									//moTarget.push(oMsg);
									outputMessageArray.push(oMsg);
									break;
							}
						}
					}

					that.setMessagePopOverDoctor(outputMessageArray, that);
					that.setMessageDialogTitle(that, "");

					if (isError) {
						that.setAppNotBusy();
						that.setAppNotBusyGIF();
						jsonmodel.setProperty("/isError", isError);
						jsonmodel.refresh();
						that.onMessagePopoverPressNew();
					} else {
						//Show success message and reload all data
						var RevordId = that.getDoctorIdFromReturnMsg(oData.DoctorOrdMsgRetSet.results);
						that.setAppNotBusy();
						that.setAppNotBusyGIF();
						that.clearMsgPopoverData();
						that.closeCDSCheckDialog();
						that.showMessage("Review Order is created successfully.");
						that.clearAllSections();
						that.getHistoryOrderbyCase(false);
						if (RevordId !== "") {
							that.printRevOrdForm(RevordId);
						}
						that.closeReviewActiveOrderDialog();
					}
				},
				error: function(oError) {
					that.setAppNotBusy();
					that.setAppNotBusyGIF();
					// that.debugJSONObject(oError);
				}
			});

		},

		convertLocalJsonToOdataObject: function(jsonData, hasIncludeCDS) {
			var patientDetail = jsonData.patientDetail;
			var loggedOnUser = jsonData.loggedPhysicianInfo;
			var aOneDayCache = jsonData.onedayCache;
			var aContinueCache = jsonData.continueCache;

			var postData = {};

			postData.Einri = patientDetail.EINRI;
			postData.Patnr = patientDetail.PATNR;
			postData.Falnr = patientDetail.FALNR;
			postData.Lfdnr = patientDetail.MOVEMENT;
			postData.Orgfa = patientDetail.DEPTOU;
			postData.Orgpf = patientDetail.TREAOU;
			postData.Mode = patientDetail.MODE;
			// postData.PhysicianId = loggedOnUser.VMA;
			postData.PhysicianId = "";
			postData.UserOnBehalfId = "";
			if (loggedOnUser.isPhysician === 'X' || this.formatter.isModeMRPharmacist(patientDetail.MODE)) {
				postData.PhysicianId = loggedOnUser.VMA;
			} else {
				var overideVMA = jsonData.overridePhysicianInfo;
				postData.PhysicianId = overideVMA.VMA;
				postData.UserOnBehalfId = loggedOnUser.VMA;
			}
			postData.DischargeOrd = this.formatter.convertBooleanValueToX(jsonData.dischargeMode);
			postData.DocordType = "DOC";
			// if (patientDetail.MODE === "MED_COMREC") {
			if (this.formatter.isModeMRPharmacist(patientDetail.MODE)) {
				postData.DocordType = "PMR";
			} else if (jsonData.dischargeMode) {
				postData.DocordType = "DIS";
			} else if (jsonData.medReconcileMode) {
				postData.DocordType = "DMR";
			} else if (jsonData.reviewOrderMode) {
				postData.DocordType = "REV";
			}

			//Set Discharge Flag
			//postData.DischargeOrd = "";

			//Fill CO/PO/MO
			postData.DoctorOrdMOSet = [];
			postData.DoctorOrdMOInfusionSet = [];
			postData.DoctorOrdMOCDSSet = [];
			postData.DoctorOrdCOSet = [];
			postData.DoctorOrdPOSet = [];
			postData.DoctorOrdMsgRetSet = [];

			this.fillOrderData(postData, jsonData.reviewModel.orderListOneDay, aOneDayCache, false);
			this.fillOrderData(postData, jsonData.reviewModel.orderListContinuous, aContinueCache, false);

			if (jsonData.medReconcileMode) {
				var aCacheMOImportMR = [];
				aCacheMOImportMR = $.extend([], jsonData.cacheMOImportMR);
				for (var iIndexImport = aCacheMOImportMR.length - 1; iIndexImport >= 0; iIndexImport--) {
					for (var iIndexMO = 0; iIndexMO < postData.DoctorOrdMOSet.length; iIndexMO++) {
						if (postData.DoctorOrdMOSet[iIndexMO].RefMeordid &&
							aCacheMOImportMR[iIndexImport].RefMeordid === postData.DoctorOrdMOSet[iIndexMO].RefMeordid) {
							aCacheMOImportMR.splice(iIndexImport, 1);
							break;
						}
					}
				}
				if (aCacheMOImportMR.length > 0) {
					this.fillOrderData(postData, aCacheMOImportMR, [], true);
				}
			} else if (jsonData.reviewOrderMode) {
				var aCacheDataReview = [];
				aCacheDataReview = $.extend([], jsonData.reviewModel.orderListContinuous);
				this.fillReviewOrderData(postData, aCacheDataReview);
			}

			if (hasIncludeCDS) {
				//Fill CDS from CDS dialog
				this.fillCDSData(postData, jsonData.messageListDoctor);
				// for (var i = 0; i < jsonData.messageListDoctor.length; i++) {
				// 	for (var j = 0; j < jsonData.messageListDoctorCache.length; j++) {
				// 		if (jsonData.messageListDoctor[i].title === jsonData.messageListDoctorCache[j].title) {
				// 			jsonData.messageListDoctorCache[j].Reason = jsonData.messageListDoctor[i].Reason;
				// 			jsonData.messageListDoctorCache[j].ReasonText = jsonData.messageListDoctor[i].ReasonText;
				// 		}
				// 	}
				// }
				// this.fillCDSData(postData, jsonData.messageListDoctorCache);
			}
			return postData;
		},

		convertLocalJsonToRevOrdOdataObject: function(jsonData) {

			var patientDetail = jsonData.patientDetail;
			var loggedOnUser = jsonData.loggedPhysicianInfo;

			var postData = {};

			postData.Einri = patientDetail.EINRI;
			postData.Patnr = patientDetail.PATNR;
			postData.Falnr = patientDetail.FALNR;
			postData.Lfdnr = patientDetail.MOVEMENT;
			postData.Orgfa = patientDetail.DEPTOU;
			postData.Orgpf = patientDetail.TREAOU;
			postData.PhysicianId = loggedOnUser.VMA;
			// postData.PhysicianId = "";
			// postData.UserOnBehalfId = "";
			// if (loggedOnUser.isPhysician === 'X' || this.formatter.isModeMRPharmacist(patientDetail.MODE)) {
			// 	postData.PhysicianId = loggedOnUser.VMA;
			// } else {
			// 	var overideVMA = jsonData.overridePhysicianInfo;
			// 	postData.PhysicianId = overideVMA.VMA;
			// 	postData.UserOnBehalfId = loggedOnUser.VMA;
			// }

			//Fill CO/PO/MO
			postData.RevOrderMOSet = [];
			postData.RevOrderMOInfusionSet = [];
			postData.RevOrderPOSet = [];
			postData.DoctorOrdMsgRetSet = [];

			this.fillRevOrderData(postData, jsonData.reviewModel.RevList);

			return postData;
		},

		fillRevOrderData: function(postData, orderList) {
			// deprecated
			for (var i = 0; i < orderList.length; i++) {
				var sourceData = orderList[i];
				if (sourceData.ActiveFlag === "X") {
					// this.debugJSONObject(orderList[i]);
					if (sourceData.type === "MO") {
						var header = this.convertMODataForRevOrdOData(sourceData, postData.PhysicianId);
						postData.RevOrderMOSet.push(header.moData);
						postData.RevOrderMOInfusionSet = postData.RevOrderMOInfusionSet.concat(header.infusion);
					} else if (sourceData.type === "PO") {
						var poData = this.convertPODataForRevOrdOData(sourceData, postData);
						postData.RevOrderPOSet.push(poData);
					}
				}
			}
		},

		fillReviewOrderData: function(postData, orderList) {
			// deprecated
			for (var i = 0; i < orderList.length; i++) {
				var sourceData = orderList[i];
				if (!sourceData.IsNew && !sourceData.pendingOff && sourceData.ActiveFlag === "X") {
					// this.debugJSONObject(orderList[i]);
					if (sourceData.type === "MO") {
						var header = this.convertMODataForOData(sourceData, postData.PhysicianId, true);
						postData.DoctorOrdMOSet.push(header.moData);
						postData.DoctorOrdMOInfusionSet = postData.DoctorOrdMOInfusionSet.concat(header.infusion);
					} else if (sourceData.type === "PO") {
						var poData = this.convertPODataForOData(sourceData, postData, true);
						postData.DoctorOrdPOSet.push(poData);
					}
				}
			}
		},

		fillOrderData: function(postData, orderList, aCompareData, bIsDataAllItem) {
			for (var i = 0; i < orderList.length; i++) {
				var sourceData = orderList[i];
				if (sourceData.IsNew || sourceData.pendingOff || bIsDataAllItem) {
					// this.debugJSONObject(orderList[i]);
					if (sourceData.type === "MO") {
						var header = this.convertMODataForOData(sourceData, postData.PhysicianId, bIsDataAllItem);
						postData.DoctorOrdMOSet.push(header.moData);
						postData.DoctorOrdMOInfusionSet = postData.DoctorOrdMOInfusionSet.concat(header.infusion);
					} else if (sourceData.type === "PO") {
						var poData = this.convertPODataForOData(sourceData, postData, false);
						postData.DoctorOrdPOSet.push(poData);
					} else if (sourceData.type === "CO") {
						var coData = {};
						if (sourceData.IsNew && sourceData.hasGrouping) {
							if (sourceData.pendingOff || !this.fnCheckNoDataChange(sourceData, aCompareData)) {
								coData = this.convertCODataForOData(sourceData, postData.PhysicianId);
								postData.DoctorOrdCOSet.push(coData);
							}
						} else {
							coData = this.convertCODataForOData(sourceData, postData.PhysicianId);
							postData.DoctorOrdCOSet.push(coData);
						}

						if (sourceData.ItemGrouping && sourceData.ItemGrouping.length > 0) {
							for (var j = 0; j < sourceData.ItemGrouping.length; j++) {
								if (sourceData.pendingOff || sourceData.ItemGrouping[j].IsNew && !this.fnCheckNoDataChange(sourceData.ItemGrouping[j],
										aCompareData)) {
									sourceData.ItemGrouping[j].OffOrderReason = sourceData.OffOrderReason ? sourceData.OffOrderReason : "";
									// moData.OffBy = vma; // use sy-uname
									if (!sourceData.OffOptionImmediate) {
										sourceData.ItemGrouping[j].OffDate = this.formatter.formatDateToOdata(sourceData.OffDate);
										sourceData.ItemGrouping[j].OffTime = this.formatter.formatTimeStrToOdata(sourceData.OffTime);
									}
									coData = this.convertCODataForOData(sourceData.ItemGrouping[j], postData.PhysicianId);
									postData.DoctorOrdCOSet.push(coData);
								}
							}
						}
					}
				}
			}
		},

		fnCheckNoDataChange: function(oSourceData, aListCompareData) {
			var bFlagNoChange = false;
			var oNewData = $.extend({}, oSourceData);
			var aListData = $.extend([], aListCompareData);
			var aMatched = [];
			for (var i = 0; i < aListData.length; i++) {
				var oData = aListData[i];
				if (oData.ItemNo === oNewData.ItemNo && oData.type === oNewData.type) {
					aMatched.push(oData);
				}
				if (oData.hasGrouping && oData.ItemGrouping.length > 0) {
					for (var j = 0; j < oData.ItemGrouping.length; j++) {
						if (oData.ItemGrouping[j].ItemNo === oNewData.ItemNo && oData.ItemGrouping[j].type === oNewData.type) {
							aMatched.push(oData.ItemGrouping[j]);
						}
					}
				}
			}
			if (aMatched.length > 0) {
				bFlagNoChange = this.fnCompareData($.extend({}, oNewData), $.extend({}, aMatched[0]));
			}
			return bFlagNoChange;
		},

		fnCompareData: function(oNewData, oMatchData) {
			var bFlagNoChange = false;
			delete oNewData.IsNew;
			delete oNewData.COText;
			delete oNewData.date;
			delete oNewData.time;
			delete oNewData.CreateDate;
			delete oNewData.CreateTime;
			delete oNewData.DocordStatus;
			delete oNewData.CreateBy;
			delete oNewData.Mode;
			delete oNewData.PhysicianID;
			delete oNewData.Select;
			delete oNewData.SelectEnabled;
			delete oNewData.editingFlag;
			delete oNewData.path;
			delete oNewData.seq;
			delete oNewData.ItemGrouping;
			delete oNewData.issueBy;

			delete oMatchData.IsNew;
			delete oMatchData.COText;
			delete oMatchData.date;
			delete oMatchData.time;
			delete oMatchData.CreateDate;
			delete oMatchData.CreateTime;
			delete oMatchData.DocordStatus;
			delete oMatchData.CreateBy;
			delete oMatchData.Mode;
			delete oMatchData.PhysicianID;
			delete oMatchData.Select;
			delete oMatchData.SelectEnabled;
			delete oMatchData.editingFlag;
			delete oMatchData.path;
			delete oMatchData.seq;
			delete oMatchData.ItemGrouping;
			delete oMatchData.issueBy;
			if (JSON.stringify(oNewData) === JSON.stringify(oMatchData)) {
				bFlagNoChange = true;
			}
			return bFlagNoChange;
		},

		fillCDSData: function(postData, cdsArray) {
			for (var i = 0; i < cdsArray.length; i++) {
				var object = cdsArray[i];
				if (object.isCDS && object.IsNew) {
					var cds = object.cdsObj;
					cds.Reason = object.Reason;
					cds.ReasonText = object.ReasonText;
					//Check if item no is exist in MO List
					var objArray = $.grep(postData.DoctorOrdMOSet, function(moItem) {
						return parseInt(moItem.ItemNo) === parseInt(cds.ItemNo);
					});
					if (objArray && objArray.length > 0) {
						if (cds.Severity && cds.Severity === "E" && cds.Reason === "") {
							continue;
						} else {
							postData.ConfirmCdsError = "X";
							postData.DoctorOrdMOCDSSet.push(cds);
						}
					}
				}
			}
			return postData;
		},

		convertMODataForOData: function(currentObject, vma, bIsDataAllItem) {
			var header = {
				moData: "",
				infusion: []
			};
			var moData = {};

			moData.DocordId = "";
			moData.DocordItem = "";
			moData.Meordid = currentObject.Meordid;
			currentObject.Meordid = this.formatter.removeInsignificantZero(currentObject.Meordid);
			if (bIsDataAllItem) {
				moData.ChangeInd = "";
			} else {
				if (currentObject.Meordid) {
					moData.ChangeInd = "U"; // Update
				} else {
					moData.ChangeInd = "I"; // Insert/Create
				}
			}
			//moData.OrdersetId = currentObject.OrdersetId;
			//moData.OrdersetVersion = currentObject.OrdersetVersion;
			//moData.FolderId = currentObject.folderId + "";
			moData.ItemNo = currentObject.ItemNo.toString();
			moData.CurrentMed = (currentObject.CurrentMed) ? currentObject.CurrentMed : "";
			moData.Mosid = currentObject.Mosid;
			moData.ExtDrug = currentObject.ExtDrug;
			//moData.NewItem = this.formatter.convertBooleanValueToX(currentObject.IsNew);
			//moData.SelectedItem = this.formatter.convertTriStateCheckboxValueToX(currentObject.triCBState);
			moData.ContinuousOrd = this.formatter.convertBooleanValueToX(currentObject.ContinuousOrd);
			//moData.SolutionFlag = this.formatter.convertBooleanValueToX(currentObject.SolutionFlag);
			moData.Drugid = currentObject.Drugid;
			moData.Motx = currentObject.Motx;
			moData.Drugname = currentObject.DrugName;
			moData.Motypid = currentObject.Motypid;
			moData.Motype = currentObject.Motype;
			moData.Moprint = (currentObject.Moprint === true ? "020" : "010");
			moData.Moprn = this.formatter.convertBooleanValueToX(currentObject.Moprn);
			moData.Compound = this.formatter.convertBooleanValueToX(currentObject.Compound);
			moData.Prncstx = currentObject.Prncstx;
			moData.PrncstxLtx = currentObject.PrncstxLtx;
			moData.Dose = this.formatter.formatEmptyDecimal(currentObject.Dose);
			moData.DoseUnit = currentObject.DoseUnit;
			moData.StrgthDos = currentObject.Strgthdos;
			moData.CompUsed = currentObject.CompUsed;
			moData.CompType = currentObject.CompType;
			if (moData.StrgthDos !== "X" && moData.StrgthDos !== "1") {
				moData.CompType = "";
				moData.CompUsed = moData.Drugid;
			}
			moData.Aprouid = currentObject.Aprouid;
			moData.Locid = currentObject.Locid;
			moData.CycleCode = currentObject.CycleCode;
			moData.CycleText = currentObject.CycleText;
			moData.Ordur = this.formatter.formatEmptyDecimal(currentObject.Ordur);
			moData.Orduru = currentObject.Orduru;
			moData.Dispquan = this.formatter.formatEmptyDecimal(currentObject.Dispquan);
			moData.Dispquanu = currentObject.Dispquanu;
			//moData.DischargeOrd = currentObject.DischargeOrd; 
			//var today = new Date();
			//moData.AdminStartDate = (currentObject.DateFrom === "" ? null : currentObject.DateFrom);
			moData.AdminStartDate = this.formatter.formatDateToOdata(currentObject.DateFrom);
			moData.AdminStartTime = this.formatter.formatTimeStrToOdata(currentObject.TimeFrom);
			moData.PmdLastDate = this.formatter.formatDateToOdata(currentObject.PmdLastDate);
			moData.PmdLastTime = this.formatter.formatTimeStrToOdata(currentObject.PmdLastTime);
			moData.PmdCompliance = this.formatter.convertBooleanValueToX(currentObject.PmdCompliance);
			moData.PmdEmpRespId = currentObject.PmdEmpRespId;
			moData.PmdEmpRespName = currentObject.PmdEmpRespName;
			moData.PmdRemark = currentObject.PmdRemark;
			moData.PmdRemark = (moData.PmdRemark) ? moData.PmdRemark.substring(0, 256) : "";
			moData.PmdDokar = currentObject.PmdDokar;
			moData.PmdDoknr = currentObject.PmdDoknr;
			moData.PmdDoktl = currentObject.PmdDoktl;
			moData.PmdDokvr = currentObject.PmdDokvr;
			moData.PmdDtid = currentObject.PmdDtid;
			moData.FirstDoseInd = this.formatter.convertBooleanValueToX(currentObject.FirstDoseInd);
			moData.StatMeordid = currentObject.StatMeordid;
			moData.DocordType = currentObject.DocordType;

			//moData.AdminEndDate = (currentObject.DateTo === "" ? null : currentObject.DateTo);
			moData.AdminEndDate = this.formatter.formatDateToOdata(currentObject.DateTo);
			moData.AdminEndTime = this.formatter.formatTimeStrToOdata(currentObject.TimeTo);
			moData.Meal = currentObject.Meal;
			moData.Mon = this.formatter.convertBooleanValueToX(currentObject.Mon);
			moData.Tue = this.formatter.convertBooleanValueToX(currentObject.Tue);
			moData.Wed = this.formatter.convertBooleanValueToX(currentObject.Wed);
			moData.Thu = this.formatter.convertBooleanValueToX(currentObject.Thu);
			moData.Fri = this.formatter.convertBooleanValueToX(currentObject.Fri);
			moData.Sat = this.formatter.convertBooleanValueToX(currentObject.Sat);
			moData.Sun = this.formatter.convertBooleanValueToX(currentObject.Sun);
			moData.Mostx = currentObject.Mostx;
			moData.DurstrOut = this.formatter.formatEmptyDecimal(currentObject.DurstrOut);
			moData.Durstru = currentObject.Durstru;
			moData.Calcdur = this.formatter.formatEmptyDecimal(currentObject.Calcdur);
			moData.Calcduru = currentObject.Calcduru;
			//moData.Seq = currentObject.Seq.toString();
			moData.Indisdos = currentObject.Indisdos;
			moData.Disppkg = currentObject.Disppkg;
			moData.Purpose = currentObject.Purpose;
			// moData.DischargeOrd = currentObject.DischargeOrd; //use flag in header DischargeOrd

			if (currentObject.InfusionItem && currentObject.InfusionItem.length > 1) {
				moData.SolutionFlag = "X";
			} else {
				moData.SolutionFlag = "";
			}
			moData.RefMeordid = (currentObject.RefMeordid) ? currentObject.RefMeordid : "";

			//Infusion
			for (var i = 0; i < currentObject.InfusionItem.length; i++) {
				var currentInf = currentObject.InfusionItem[i];

				var inf = {};
				inf.DocordId = "";
				inf.DocordItem = "";
				inf.InfSeqNo = currentInf.InfSeqNo;
				//inf.OrdersetId = currentInf.OrdersetId;
				//inf.OrdersetVersion = currentInf.OrdersetVersion;
				inf.ItemNo = moData.ItemNo;
				//inf.FolderId = "";
				//inf.ParentId = "";
				inf.Drugid = currentInf.Drugid;
				inf.Drugname = currentInf.DrugName;
				inf.Motx = currentInf.Motx;
				// inf.Drugtyp = currentInf.Drugtyp;
				if (currentInf.ActiveIngre === true) {
					inf.Drugtyp = "2";
					// inf.aiFlag = true;
					// inf.activeDrugID = currentInf.Drugid;
				} else if (currentInf.Solution === true) {
					inf.Drugtyp = "3";
					// inf.solFlag = true;
					// inf.solutionDrugID = currentInf.Drugid;
				} else if (currentInf.Solution === false &&
					currentInf.ActiveIngre === false) {
					inf.Drugtyp = "1";
				}
				if (typeof(currentInf.Recquan) === 'number') {
					currentInf.Recquan = currentInf.Recquan + "";
				}
				inf.Recquan = this.formatter.formatEmptyDecimal(currentInf.Recquan);
				inf.Recquanu = currentInf.Recquanu;
				if (currentInf.UOMSelectedKey) {
					inf.Recquanu = currentInf.UOMSelectedKey;
				}
				inf.FinalDose = this.formatter.formatEmptyDecimal(currentInf.FinalDose);
				inf.FinalDoseu = currentInf.FinalDoseu;

				header.infusion.push(inf);
			}

			if (currentObject.pendingOff) {
				moData.IsOff = "X";
				moData.ChangeInd = "D";
				moData.OffReason = currentObject.OffOrderReason ? currentObject.OffOrderReason : "";
				// moData.OffBy = vma; // use sy-uname
				if (!currentObject.OffOptionImmediate) {
					moData.OffDate = this.formatter.formatDateToOdata(currentObject.OffDate);
					moData.OffTime = this.formatter.formatTimeStrToOdata(currentObject.OffTime);
				}
			}

			header.moData = moData;

			return header;
		},
		convertPODataForOData: function(currentObject, postData, bIsDataAllItem) {
			var poData = {};

			poData.DocordId = "";
			poData.DocordItem = "";
			if (bIsDataAllItem) {
				poData.ChangeInd = "";
			} else {
				if (currentObject.PorderId) {
					poData.ChangeInd = "U"; // Update
				} else {
					poData.ChangeInd = "I"; // Insert/Create
				}
			}
			//poData.OrdersetId = currentObject.OrdersetId;
			//poData.OrdersetVersion = currentObject.OrdersetVersion;
			//poData.FolderId = currentObject.folderId + "";
			poData.ItemNo = currentObject.ItemNo.toString();
			//poData.NewItem = this.formatter.convertBooleanValueToX(currentObject.IsNew);
			//poData.SelectedItem = this.formatter.convertTriStateCheckboxValueToX(currentObject.triCBState);
			poData.ContinuousOrd = this.formatter.convertBooleanValueToX(currentObject.ContinuousOrd);
			//poData.OrderDate = this.formatter.formatDateToOdata(currentObject.orderDate);
			poData.PorderId = currentObject.PorderId;
			poData.CaseType = currentObject.CaseType;
			poData.PorderTypId = currentObject.OrderType;
			poData.PorderTxt = currentObject.PorderTxt;
			poData.PorderStatus = currentObject.OrderStatus;
			poData.OrderTo = currentObject.OrderTo;
			poData.CommentTxt = currentObject.Comment;
			//poData.Seq = currentObject.seq.toString();
			poData.RecipientDeptOu = postData.Orgfa;
			poData.RecipientNursOu = postData.Orgpf;
			poData.PlacerDeptOu = postData.Orgfa;
			poData.PlacerNursOu = postData.Orgpf;

			//poData.PerformStartdate = (currentObject.PerformDate === "" ? null : currentObject.PerformDate);
			poData.PerformStartdate = this.formatter.formatDateToOdata(currentObject.PerformDate);
			poData.PerformStarttime = this.formatter.formatTimeStrToOdata(currentObject.PerformTime);

			//poData.PerformEnddate = (currentObject.PerformEndDate === "" ? null : currentObject.PerformEndDate);
			poData.PerformEnddate = this.formatter.formatDateToOdata(currentObject.PerformEndDate);
			poData.PerformEndtime = this.formatter.formatTimeStrToOdata(currentObject.PerformEndTime);
			poData.Priority = this.formatter.convertPOPriorityForOData(currentObject.Priority);

			// poData.Ordur = (currentObject.Ordur) ? currentObject.Ordur : "0";
			poData.Ordur = this.formatter.formatEmptyDecimal(currentObject.Ordur);
			poData.Orduru = "TAG";

			if (currentObject.pendingOff) {
				poData.IsOff = "X";
				poData.ChangeInd = "D";
				poData.OffReason = currentObject.OffOrderReason ? currentObject.OffOrderReason : "";
				// poData.OffBy = postData.PhysicianId; // use sy-uname
				if (!currentObject.OffOptionImmediate) {
					poData.OffDate = this.formatter.formatDateToOdata(currentObject.OffDate);
					poData.OffTime = this.formatter.formatTimeStrToOdata(currentObject.OffTime);
				}
			}

			return poData;
		},
		convertCODataForOData: function(currentObject, vma) {
			var coData = {};

			coData.DocordId = "";
			coData.DocordItem = "";
			coData.Corderid = currentObject.Corderid;
			if (currentObject.Corderid) {
				coData.ChangeInd = "U"; // Update
			} else {
				coData.ChangeInd = "I"; // Insert/Create
			}
			//coData.OrdersetId = currentObject.OrdersetId;
			//coData.OrdersetVersion = currentObject.OrdersetVersion;
			coData.Prgnr = currentObject.OrderNumber;
			coData.Vkgid = currentObject.Vkgid;
			coData.ItemNo = currentObject.ItemNo.toString();
			//coData.FolderId = currentObject.folderId + "";
			//coData.NewItem = this.formatter.convertBooleanValueToX(currentObject.IsNew);
			//coData.SelectedItem = this.formatter.convertTriStateCheckboxValueToX(currentObject.triCBState);
			//coData.ContinuousOrd = this.formatter.convertBooleanValueToX(currentObject.ContinuousOrd);
			coData.Talst = currentObject.Talst;
			coData.ServiceText = currentObject.ServiceText;
			coData.Cordtypid = currentObject.Cordtypid;
			coData.ServiceCat = currentObject.ServiceCat;
			coData.ServiceCatText = currentObject.ServiceCatText;
			coData.Orgpf = currentObject.Orgpf;
			coData.Orgfa = currentObject.Orgfa;
			coData.Hierarchy = currentObject.Hierarchy;
			coData.Qty = currentObject.Qty;
			coData.OrderDate = this.formatter.formatDateToOdata(currentObject.orderDate);
			coData.SupplementaryTxt = currentObject.Comment;
			//coData.Seq = currentObject.Seq.toString();
			coData.OrderDate = this.formatter.formatDateToOdata(currentObject.PerformDate);
			coData.OrderTime = this.formatter.formatTimeStrToOdata(currentObject.PerformTime);
			coData.Priority = this.formatter.convertPOPriorityForOData(currentObject.Priority);
			coData.Lnrls = currentObject.Lnrls;
			coData.Anesthetist = this.formatter.convertBooleanValueToX(currentObject.Anesthetist);
			coData.Contrast = this.formatter.convertBooleanValueToX(currentObject.Contrast);
			coData.SubGroupId = currentObject.SubGroupId ? currentObject.SubGroupId : "";
			if (currentObject.pendingOff || currentObject.pendingOffGrouping) {
				coData.IsOff = "X";
				coData.ChangeInd = "D";
				coData.OffReason = currentObject.OffOrderReason ? currentObject.OffOrderReason : "";
				// coData.OffBy = vma; // use sy-uname
				if (!currentObject.OffOptionImmediate) {
					coData.OffDate = this.formatter.formatDateToOdata(currentObject.OffDate);
					coData.OffTime = this.formatter.formatTimeStrToOdata(currentObject.OffTime);
				}
			}

			return coData;
		},

		convertMODataForRevOrdOData: function(currentObject, vma) {
			var header = {
				moData: "",
				infusion: []
			};
			var moData = {};

			moData.RevordId = "";
			moData.RevordItem = "";
			moData.Meordid = currentObject.Meordid;
			moData.Mosid = currentObject.Mosid;
			moData.ItemNo = currentObject.ItemNo.toString();
			moData.ContinuousOrd = this.formatter.convertBooleanValueToX(currentObject.ContinuousOrd);
			moData.SolutionFlag = this.formatter.convertBooleanValueToX(currentObject.SolutionFlag);
			moData.Drugid = currentObject.Drugid;
			moData.Motx = currentObject.Motx;
			moData.Drugname = currentObject.DrugName;
			moData.Motypid = currentObject.Motypid;
			moData.Motype = currentObject.Motype;
			moData.Moprint = (currentObject.Moprint === true ? "020" : "010");
			moData.Moprn = this.formatter.convertBooleanValueToX(currentObject.Moprn);
			moData.Compound = this.formatter.convertBooleanValueToX(currentObject.Compound);
			moData.Prncstx = currentObject.Prncstx;
			moData.Dose = this.formatter.formatEmptyDecimal(currentObject.Dose);
			moData.DoseUnit = currentObject.DoseUnit;
			moData.Aprouid = currentObject.Aprouid;
			moData.Locid = currentObject.Locid;
			moData.CycleCode = currentObject.CycleCode;
			moData.CycleText = currentObject.CycleText;
			moData.Ordur = this.formatter.formatEmptyDecimal(currentObject.Ordur);
			moData.Orduru = currentObject.Orduru;
			moData.Dispquan = this.formatter.formatEmptyDecimal(currentObject.Dispquan);
			moData.Dispquanu = currentObject.Dispquanu;

			//var today = new Date();
			//moData.AdminStartDate = (currentObject.DateFrom === "" ? null : currentObject.DateFrom);
			moData.AdminStartDate = this.formatter.formatDateToOdata(currentObject.DateFrom);
			moData.AdminStartTime = this.formatter.formatTimeStrToOdata(currentObject.TimeFrom);
			//moData.AdminEndDate = (currentObject.DateTo === "" ? null : currentObject.DateTo);
			moData.AdminEndDate = this.formatter.formatDateToOdata(currentObject.DateTo);
			moData.AdminEndTime = this.formatter.formatTimeStrToOdata(currentObject.TimeTo);
			moData.Meal = currentObject.Meal;
			moData.Mon = this.formatter.convertBooleanValueToX(currentObject.Mon);
			moData.Tue = this.formatter.convertBooleanValueToX(currentObject.Tue);
			moData.Wed = this.formatter.convertBooleanValueToX(currentObject.Wed);
			moData.Thu = this.formatter.convertBooleanValueToX(currentObject.Thu);
			moData.Fri = this.formatter.convertBooleanValueToX(currentObject.Fri);
			moData.Sat = this.formatter.convertBooleanValueToX(currentObject.Sat);
			moData.Sun = this.formatter.convertBooleanValueToX(currentObject.Sun);
			moData.Mostx = currentObject.Mostx;
			moData.DurstrOut = this.formatter.formatEmptyDecimal(currentObject.DurstrOut);
			moData.Durstru = currentObject.Durstru;
			moData.Calcdur = this.formatter.formatEmptyDecimal(currentObject.Calcdur);
			moData.Calcduru = currentObject.Calcduru;
			//moData.Seq = currentObject.Seq.toString();
			moData.Indisdos = currentObject.Indisdos;
			moData.Disppkg = currentObject.Disppkg;
			// moData.Purpose = currentObject.Purpose;
			// moData.DischargeOrd = currentObject.DischargeOrd;

			// moData.PmdLastDate = this.formatter.formatDateToOdata(currentObject.PmdLastDate);
			// moData.PmdLastTime = this.formatter.formatTimeStrToOdata(currentObject.PmdLastTime);
			// moData.PmdCompliance = this.formatter.convertBooleanValueToX(currentObject.PmdCompliance);
			// moData.PmdEmpRespId = currentObject.PmdEmpRespId;
			// moData.PmdEmpRespName = currentObject.PmdEmpRespName;
			// moData.PmdRemark = currentObject.PmdRemark;
			// moData.PmdDokar = currentObject.PmdDokar;
			// moData.PmdDoknr = currentObject.PmdDoknr;
			// moData.PmdDoktl = currentObject.PmdDoktl;
			// moData.PmdDokvr = currentObject.PmdDokvr;
			// moData.PmdDtid = currentObject.PmdDtid;
			// moData.FirstDoseInd = this.formatter.convertBooleanValueToX(currentObject.FirstDoseInd);
			// moData.StatMeordid = currentObject.StatMeordid;
			// moData.DocordType = currentObject.DocordType;

			//Infusion
			for (var i = 0; i < currentObject.InfusionItem.length; i++) {
				var currentInf = currentObject.InfusionItem[i];

				var inf = {};
				inf.RevordId = "";
				inf.RevordItem = "";
				inf.InfSeqNo = currentInf.InfSeqNo;
				inf.ItemNo = moData.ItemNo;
				inf.Drugid = currentInf.Drugid;
				inf.Motx = currentInf.Motx;
				inf.Drugtyp = currentInf.Drugtyp;
				if (typeof(currentInf.Recquan) === 'number') {
					currentInf.Recquan = currentInf.Recquan + "";
				}
				inf.Recquan = this.formatter.formatEmptyDecimal(currentInf.Recquan);
				inf.Recquanu = currentInf.Recquanu;
				inf.FinalDose = this.formatter.formatEmptyDecimal(currentInf.FinalDose);
				inf.FinalDoseu = currentInf.FinalDoseu;

				header.infusion.push(inf);
			}

			if (!currentObject.sel) {
				moData.IsOff = "X"; // Update
			}

			header.moData = moData;

			return header;
		},

		convertPODataForRevOrdOData: function(currentObject, postData) {
			var poData = {};

			poData.RevordId = "";
			poData.RevordItem = "";

			poData.ItemNo = currentObject.ItemNo.toString();
			poData.ContinuousOrd = this.formatter.convertBooleanValueToX(currentObject.ContinuousOrd);
			//poData.OrderDate = this.formatter.formatDateToOdata(currentObject.orderDate);
			poData.PorderId = currentObject.PorderId;
			poData.CaseType = currentObject.CaseType;
			poData.PorderTypId = currentObject.OrderType;
			poData.PorderTxt = currentObject.PorderTxt;
			poData.PorderStatus = currentObject.OrderStatus;
			poData.OrderTo = currentObject.OrderTo;
			poData.CommentTxt = currentObject.Comment;
			//poData.Seq = currentObject.seq.toString();
			poData.RecipientDeptOu = postData.Orgfa;
			poData.RecipientNursOu = postData.Orgpf;
			poData.PlacerDeptOu = postData.Orgfa;
			poData.PlacerNursOu = postData.Orgpf;

			//poData.PerformStartdate = (currentObject.PerformDate === "" ? null : currentObject.PerformDate);
			poData.PerformStartdate = this.formatter.formatDateToOdata(currentObject.PerformDate);
			poData.PerformStarttime = this.formatter.formatTimeStrToOdata(currentObject.PerformTime);

			//poData.PerformEnddate = (currentObject.PerformEndDate === "" ? null : currentObject.PerformEndDate);
			poData.PerformEnddate = this.formatter.formatDateToOdata(currentObject.PerformEndDate);
			poData.PerformEndtime = this.formatter.formatTimeStrToOdata(currentObject.PerformEndTime);
			poData.Priority = this.formatter.convertPOPriorityForOData(currentObject.Priority);

			// poData.Ordur = (currentObject.Ordur) ? currentObject.Ordur : "0";
			poData.Ordur = this.formatter.formatEmptyDecimal(currentObject.Ordur);
			poData.Orduru = "TAG";

			if (!currentObject.sel) {
				poData.IsOff = "X"; // Update
			}

			return poData;
		},

		fnGetChangeLog: function(currentObject) {
			var self = this;
			var fnGetChangeLogSuccess = function(oData, response) {
				// self.getModel().setUseBatch(true);
				if (response.data && response.data.hasOwnProperty("results")) {
					var oJSONmodel = self.getModel("jsonmodel");
					var oDataLocal = oJSONmodel.getProperty("/editingModel");
					oDataLocal.ChangeLog = response.data.results;
					oJSONmodel.setProperty("/editingModel", oDataLocal);
					oJSONmodel.refresh();
				}
			};

			var fnGetChangeLogFailed = function(error) {
				// self.getModel().setUseBatch(true);
				// console.log("fnGetChangeLogFailed");
				// console.log(error);
			};
			var aFilter = [];
			aFilter.push(new sap.ui.model.Filter({
				path: "OrderType",
				operator: sap.ui.model.FilterOperator.EQ,
				value1: currentObject.type
			}));
			if (currentObject.type !== "CO") {
				aFilter.push(new sap.ui.model.Filter({
					path: "OrderKey",
					operator: sap.ui.model.FilterOperator.EQ,
					value1: currentObject[this._oType[currentObject.type]]
				}));
			} else {
				aFilter.push(new sap.ui.model.Filter({
					path: "OrderKey",
					operator: sap.ui.model.FilterOperator.EQ,
					value1: currentObject.Lnrls
				}));
				aFilter.push(new sap.ui.model.Filter({
					path: "PreregKey",
					operator: sap.ui.model.FilterOperator.EQ,
					value1: currentObject.Vkgid
				}));
			}
			// aFilter.push(lv_pickedDateFilter);

			var oDataModel = this.getModel();
			// oDataModel.setUseBatch(false);
			var sPath = "/ChangelogSet";
			oDataModel.read(sPath, {
				filters: aFilter,
				success: fnGetChangeLogSuccess,
				error: fnGetChangeLogFailed
			});
		},

		attachTableScrollEventToSetColor: function() {

			//No need anymore, table won't have scrollbar
			/*
			var that = this;
			setTimeout(function() {
				$("[id$='-vsb-sb']").filter("[id!='__xmlview1--table-vsb-sb']").scroll(function() {
					that.onFirstVisibleRowChanged();
				});
			}, 150);
			setTimeout(function() {
				$("[id$='-vsb-sb']").filter("[id!='__xmlview1--table-vsb-sb']").scroll(function() {
					that.onFirstVisibleRowChanged();
				});
			}, 400);
			setTimeout(function() {
				$("[id$='-vsb-sb']").filter("[id!='__xmlview1--table-vsb-sb']").scroll(function() {
					that.onFirstVisibleRowChanged();
				});
			}, 700);
			*/
		},

		setAllergyToPatient: function(patnr) {
			var that = this;
			this.getModel().callFunction("/SetAllergyFlagToPatient", {
				method: "GET",
				urlParameters: {
					Patnr: patnr,
					State_total: "1"
				},
				success: function(oData, response) {
					that.confirmProcess(true);

				},
				error: function(oError) {
					var error = JSON.parse(oError.responseText).error.message.value;
					that.dialogWarningMessage(error, "Invalid Action", false);
				}
			});

		},

		onValidateBeforeConfirm: function() {
			//this.clearMsgPopoverData();
			var jsonmodel = this.getModel("jsonmodel");
			var postData = this.convertLocalJsonToOdataObject(jsonmodel.getProperty("/"), false);

			var errorFound = false;

			if (postData.DoctorOrdMOSet.length === 0 &&
				postData.DoctorOrdCOSet.length === 0 &&
				postData.DoctorOrdPOSet.length === 0) {
				this.dialogErrorMessage(
					"There is no new create or update.", "Validation",
					false);
				errorFound = true;
				return errorFound;
			}

			return errorFound;

		},

		onValidateBeforeReview: function() {
			var jsonmodel = this.getModel("jsonmodel");
			var errorFound = false;
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var that = this;

			if (reviewModel.editCOList.length > 0 ||
				reviewModel.editPOList.length > 0 ||
				reviewModel.editMOList.length > 0) {
				errorFound = true;
			}

			if (reviewModel.sectionMode === "COPY") {
				if (this.hasPendingCopyItem()) {
					errorFound = true;
				}
			}

			// Add validate for New order/Order to be off order
			var flagOrderOneDay = this.fnCheckHasNewOrDelete(reviewModel.orderListOneDay, -1);
			var flagOrderCont = this.fnCheckHasNewOrDelete(reviewModel.orderListContinuous, -1);

			if (!flagOrderOneDay || !flagOrderCont) {
				errorFound = true;
			}

			if (errorFound) {
				var dialogPendingCopy = new sap.m.Dialog({
					title: "แจ้งเตือน",
					state: "Information",
					icon: "sap-icon://message-information",
					type: 'Message',
					content: new sap.m.Text({
						text: "กรุณาทำรายการคงค้างให้เรียบร้อย ก่อนทำการ Review Order"
					}),
					endButton: new sap.m.Button({
						text: 'OK',
						press: function() {
							dialogPendingCopy.close();
						}
					}),
					afterClose: function() {
						dialogPendingCopy.destroy();
					}
				});

				dialogPendingCopy.open();
			}

			return errorFound;

		},

		clearMsgPopoverData: function() {
			this.getModel("jsonmodel").setProperty("/messageListDoctor", []);
			// this.getModel("jsonmodel").setProperty("/messageListDoctorCache", []);
			this.getModel("jsonmodel").setProperty("/isError", false);
			this.byId("messagePopoverId").setText("Error/Warning");
			// this.byId("messagePopoverId").setText("Error/Warning: 0");
		},

		fnClearDataWhenDiscard: function() {
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			reviewModel.orderListOneDay.map(function(oItem) {
				oItem.editingFlag = false;
			});
			reviewModel.orderListContinuous.map(function(oItem) {
				oItem.editingFlag = false;
			});
			// for (var i = 0; i < reviewModel.orderListOneDay.length; i++) {
			// 	reviewModel.orderListOneDay[i].editingFlag = false;
			// }

			// for (var i = 0; i < reviewModel.orderListContinuous.length; i++) {
			// 	reviewModel.orderListContinuous[i].editingFlag = false;
			// }

			reviewModel.editPOList = [];
			reviewModel.editCOList = [];
			reviewModel.editMOList = [];
			// if(this.getView().byId("PO").getPressed()){
			// 	reviewModel.editPOList = [];
			// }else if(this.getView().byId("CO").getPressed()){
			// 	reviewModel.editCOList = [];
			// }else if(this.getView().byId("MO").getPressed()){
			// 	reviewModel.editMOList = [];
			// }
			var oParent = {};
			if (reviewModel.sectionMode === "DISCHARGE") {
				this.show5050Pane();
				oParent = this.getOrderReviewHomeRootView();
				oParent.byId("sIdLayout").setSelectedKey("middle");
			} else if (jsonmodel.getProperty("/reviewOrderMode")) {
				oParent = this.getOrderReviewHomeRootView();
				oParent.byId("sIdNewOrderBtn").setPressed(false);
			}
			reviewModel.sectionMode = "";
			reviewModel.sectionType = "";

			this.clearAllSections();
			jsonmodel.refresh();

		},

		fnOpenDiscardConfirmDialog: function() {
			if (!this._oDiscardDialog) {
				this._oDiscardDialog = sap.ui.xmlfragment("com.siph.orderset.entry.view.orderreview.DiscardConfirmDialog", this);
				this.getView().addDependent(this._oDiscardDialog);
				this._oDiscardDialog.setEscapeHandler(this.onCloseDiscardDialog.bind(this));
				this._oDiscardDialog.addStyleClass("sapUiSizeCompact");
				// this._oDiscardDialog.targetObject = targetObject;
				// this._oDiscardDialog.btnID = btnID;
			}
			this._oDiscardDialog.open();
		},

		onOKDiscardDialog: function(oEvent) {
			this.fnClearMassData();
			this.fnClearDataWhenDiscard();
			if (this._oDiscardDialog) {
				this._oDiscardDialog.close();
				this._oDiscardDialog.destroy();
				this._oDiscardDialog = undefined;
			}
		},
		onCloseDiscardDialog: function(oEvent) {
			if (this._oDiscardDialog) {
				this._oDiscardDialog.close();
				this._oDiscardDialog.destroy();
				this._oDiscardDialog = undefined;
			}
		},

		clearColorOnArray: function(array) {
			if (array) {
				for (var i = 0; i < array.length; i++) {
					var currentObject = array[i];

					if (currentObject.color !== undefined) {
						currentObject.color = "none";
					}
				}
			}
		},

		findAndFillColor: function(startNode, target) {
			if (startNode !== undefined) {
				for (var i = 0; i < startNode.length; i++) {
					var currentObject = startNode[i];

					if (currentObject.type === target.group &&
						(parseInt(currentObject.ItemNo) === parseInt(target.ItemNo) || parseInt(currentObject.itemNo) === parseInt(target.ItemNo))) { //Fill Color by serverity
						currentObject.color = this.formatter.getMaxColor(target.Severity, currentObject.color);
					}
				}
			}
		},

		callODataGetDurationUnit: function() {
			//	this.setAppBusy();
			var that = this;

			var oDataModel = this.getModel();
			var orderSetODataKey = "/DurationUnitSet";

			oDataModel.read(orderSetODataKey, {
				success: function(oData, oResponse) {
					var jsonmodel = that.getModel("jsonmodel");
					var aDurationUnitSet = [];
					if (oData.results && oData.results.length > 0) {
						aDurationUnitSet = oData.results;
					}
					aDurationUnitSet.unshift({
						DrugId: "",
						Unit: "",
						UnitDesc: ""
					});
					jsonmodel.setProperty("/DurationUnitList", aDurationUnitSet);
				},
				error: function() {

				}
			});
		},

		fnOnResize: function() {
			var that = this;
			this.fillBGColor();
			setTimeout(function() {
				that.fillBGColor();
			}, 200);
		},

		onFirstVisibleRowChanged: function(oControlEvent) {
			this.fillBGColor();
		},

		onMessageServerityFilter: function(oControlEvent) {
			var jsonmodel = this.getModel("jsonmodel");

			var filterArray = [];
			//Filter By Order Type MO, PO, CO
			if (oControlEvent.getSource().getSelectedKey() === "E") {
				filterArray.push(new sap.ui.model.Filter("Severity", sap.ui.model.FilterOperator.EQ, "E"));
			} else if (oControlEvent.getSource().getSelectedKey() === "W") {
				filterArray.push(new sap.ui.model.Filter("Severity", sap.ui.model.FilterOperator.EQ, "W"));
			} else if (oControlEvent.getSource().getSelectedKey() === "C") {
				filterArray.push(new sap.ui.model.Filter("Severity", sap.ui.model.FilterOperator.EQ, "C"));
			} else if (oControlEvent.getSource().getSelectedKey() === "I") {
				filterArray.push(new sap.ui.model.Filter("Severity", sap.ui.model.FilterOperator.EQ, "I"));
			}

			sap.ui.getCore().byId("CDSCheckList").getBinding("rows").filter(filterArray);
		},

		onCDSRowSelectionChange: function(oControlEvent) {
			var selectedRow = oControlEvent.getParameters().rowContext.getObject();
			//sap.ui.getCore().byId("htmlDetailId").setContent(selectedRow.description);
			sap.ui.getCore().byId("htmlPanelId").destroyContent();

			var content = selectedRow.description;
			if (!selectedRow.isCDS) {
				content = "<H3>" + content + "</H3>";
			}

			if (selectedRow.type === "DRUG-LAB" || selectedRow.type === "DRUG-DOSE") {
				content = "";
			}

			var htmlUI = new sap.ui.core.HTML("htmlDetailId", {
				sanitizeContent: true,
				preferDOM: false,
				content: content
			});

			sap.ui.getCore().byId("htmlPanelId").addContent(htmlUI);
			// sap.ui.getCore().byId("htmlDetailId").setContent(selectedRow.description);

		},

		onOKCDSCheckDialog: function() {
			var cds = this.getModel("jsonmodel").getProperty("/messageListDoctor");
			var allOK = true;
			for (var i = 0; i < cds.length; i++) {
				if (cds[i].isCDS && cds[i].InputReasonPhys === "X" && (cds[i].Severity === "E" || cds[i].Severity === "C") && cds[i].Reason ===
					"") {
					allOK = false;
				}
			}

			if (allOK) {
				this.closeCDSCheckDialog();
				this.confirmProcess(true);
			} else {
				this.setCDSMandatoryColor();
				this.dialogErrorMessage("Please input Reason Text for items with High/Critical Severity.", "Error", false);
			}
		},

		gotoHistoryPage: function() {
			var jsonmodel = this.getModel("jsonmodel");
			var oPatientDetail = jsonmodel.getProperty("/patientDetail");
			// var url = location.protocol + window.location.hostname + ":" + location.port;
			// url += "/sap/bc/ui2/flp?sap-ushell-config=headerless&";
			var url = "?sap-ushell-config=headerless&";
			url += "BEWTY=" + oPatientDetail.BEWTY + "&";
			url += "DEPTOU=" + oPatientDetail.DEPTOU + "&";
			url += "EINRI=" + oPatientDetail.EINRI + "&";
			url += "FALNR=" + oPatientDetail.FALNR + "&";
			url += "MOVEMENT=" + oPatientDetail.MOVEMENT + "&";
			url += "PATNR=" + oPatientDetail.PATNR + "&";
			url += "TREAOU=" + oPatientDetail.TREAOU;
			if (window.location.pathname.indexOf("/test-resources") > -1) {
				url += "&sap-ushell-sandbox-config=..%2F..%2F..%2F..%2F..%2F..%2FfioriSandboxConfig.json";
			}
			// url += "#ZORDERSET-create&/OrderHistoryTab";
			// window.open(url, "_blank");
			// this.getRouter().navTo("orderHistoryTab", null, true);
			var path = window.location.pathname;
			// var hash = window.location.hash.replaceAll("orderReviewStart", "orderHistoryTab");
			var hash = window.location.hash.replace("orderReviewStart", "orderHistoryTab");
			var sUri = path + url + hash;
			sap.m.URLHelper.redirect(sUri, true);
		},

		getDoctorIdFromReturnMsg: function(arrayMsg) {
			for (var i = 0; i < arrayMsg.length; i++) {
				if (arrayMsg[i].Type === "S") {
					return arrayMsg[i].Id;
				}
			}
			return "";
		},

		printDoctorForm: function(doctorId, docType) {
			// var sDocTyp = "DOC";
			// if (docType === "X") {
			// 	sDocTyp = "DIS";
			// }
			var sUri = "/sap/opu/odata/SAP/ZORDERSET_ENTRY_SRV/OrderPDFSet(OrderId='" + doctorId + "',OrderFormTyp='" + docType + "')/$value";
			sap.m.URLHelper.redirect(sUri, true);
		},

		printRevOrdForm: function(RevOrdId) {
			var sDocTyp = "REV";
			var sUri = "/sap/opu/odata/SAP/ZORDERSET_ENTRY_SRV/OrderPDFSet(OrderId='" + RevOrdId + "',OrderFormTyp='" + sDocTyp + "')/$value";
			sap.m.URLHelper.redirect(sUri, true);
		},

		setMessageDialogTitleDefault: function() {
			var messageLog = {};
			var messageLogDialog = this.getModel("jsonmodel").getProperty("/messageLogDialog");

			if (messageLogDialog === undefined) {
				messageLog.Title = "CDS Check Result";
				messageLog.Type = "CDS";
				this.getModel("jsonmodel").setProperty("/messageLogDialog", messageLog);
			}

		},

		setMessageDialogTitle: function(that, messageLogType) {
			var jsonmodel = this.getModel("jsonmodel");
			var messageLog = {};

			messageLog.Type = messageLogType;
			if (messageLogType === "CDS") {
				messageLog.Title = "CDS Check Result";
			} else {
				messageLog.Title = "Message Log";
			}

			jsonmodel.setProperty("/messageLogDialog", messageLog);

		},

		sortMessagePopOverDoctor: function(outputMessageArray) {
			var sortMsg = outputMessageArray;

			sortMsg.sort(function(a, b) {

				var x = a.group.toLowerCase();

				switch (x) {
					case "mo":
						x = 1;
						break;
					case "co":
						x = 2;
						break;
					case "po":
						x = 3;
						break;
				}

				var y = b.group.toLowerCase();

				switch (y) {
					case "mo":
						y = 1;
						break;
					case "co":
						y = 2;
						break;
					case "po":
						y = 3;
						break;
				}

				if (x < y) {
					return -1;
				}
				if (x > y) {
					return 1;
				}
				return 0;
			});
			return sortMsg;
		},

		setMessagePopOverDoctor: function(outputMessageArray, that) {
			var jsonmodel = this.getModel("jsonmodel");
			var sortMsg = this.sortMessagePopOverDoctor(outputMessageArray);

			jsonmodel.setProperty("/messageListDoctor", sortMsg);
			if (that.byId("messagePopoverId") === undefined) {
				var parentView = that.getView();
				while (parentView && parentView.getParent) {
					parentView = parentView.getParent();
					if (parentView instanceof sap.ui.core.mvc.View) {
						break;
					}
				}
				if (parentView.createId) {
					var globalId = parentView.createId("messagePopoverId");
					sap.ui.getCore().byId(globalId).setText("Error/Warning: " + sortMsg.length);
				}
			} else {
				that.byId("messagePopoverId").setText("Error/Warning: " + sortMsg.length);
			}

		},

		recursiveFillPOCopyData: function(postData, startNode) {
			if (startNode.children !== undefined) {
				for (var i = 0; i < startNode.children.length; i++) {
					var currentObject = startNode.children[i];
					if (!currentObject.isFolder && currentObject.triCBState === 'Checked') {
						var poData = Object.assign({}, currentObject);
						postData.StdOrdPOSet.push(poData);
					}

					postData = this.recursiveFillPOCopyData(postData, currentObject);
				}
			}
			return postData;
		},

		addCOToMain: function(co, sMode) {
			//Check if Oneday or Continuous	
			// this.debugJSONObject(co);

			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			//var patientInfo = jsonmodel.setProperty("/patientInfo");
			var maxCO = reviewModel.maxItemNo.maxCO;
			var path = "/reviewModel/orderListOneDay";
			var orderListOneDay = jsonmodel.getProperty(path);

			var coItem = Object.assign({}, co);
			co = null;

			coItem.type = "CO";
			maxCO = maxCO + 1;
			coItem.ItemNo = maxCO + "";
			coItem.ChangeInd = "";
			coItem.ContinuousOrd = false;

			if (coItem.COItemNo === undefined) {
				coItem.Comment = coItem.comment;
				delete coItem.comment;
				coItem.Qty = coItem.qty;
				delete coItem.qty;
				coItem.Hierarchy = coItem.hierarchy;
				delete coItem.hierarchy;
				coItem.Talst = coItem.code;
				delete coItem.code;
				coItem.ServiceCat = coItem.orderType;
				coItem.ServiceCatText = coItem.orderTypeDesc;
				coItem.ServiceCat = coItem.orderType;
				coItem.line1 = coItem.desc;
				coItem.ServiceText = coItem.desc;
			} else {
				coItem.Comment = coItem.CommentTxt;
				coItem.CaseTypeDesc = this.formatter.formatCaseTypeDesc(coItem.CaseType);
				coItem.OrderType = coItem.CorderTypId;
				coItem.OrderTypeDesc = coItem.Costn;
			}

			coItem.PerformDate = new Date();

			if (coItem.day) {
				coItem.PerformDate.setDate(new Date().getDate() + parseInt(coItem.day));
			}

			coItem.PerformTime = this.formatter.formatTimeObjToStrNoSecond(coItem.PerformDate.getTime(), false);

			if (coItem.day && coItem.day > 0) {
				coItem.Subtitle = "Perform on " + this.formatter.convertDateToThaiFormat(coItem.PerformDate);
			} else {
				coItem.Subtitle = "";
			}

			if (coItem.Comment) {
				if (coItem.Subtitle) {
					coItem.Subtitle = (coItem.Subtitle) ? coItem.Subtitle.concat(" - ") : coItem.Subtitle.concat("");
				}
				coItem.Subtitle = coItem.Subtitle + coItem.Comment;
			}

			coItem.IsNew = true;
			coItem.ActiveFlag = "X";
			coItem.ChangeLog = [];
			coItem.DischargeOrd = "";
			if (jsonmodel.getProperty("/dischargeMode")) {
				coItem.DischargeOrd = "X";
			}
			if (typeof(coItem.Anesthetist) === "string") {
				coItem.Anesthetist = this.formatter.convertABAPFlagToBoolean(coItem.Anesthetist);
			}
			if (typeof(coItem.Contrast) === "string") {
				coItem.Contrast = this.formatter.convertABAPFlagToBoolean(coItem.Contrast);
			}
			coItem.CreateDate = new Date();
			coItem.CreateTime = this.formatter.formatTimeObjToStrNoSecond(coItem.CreateDate.getTime(), false);
			coItem.date = this.formatter.convertDateToThaiFormat(coItem.CreateDate);
			coItem.time = coItem.CreateTime;
			coItem.editingFlag = false;
			coItem.DocordStatus = "N";
			coItem.Priority = 0;
			// coItem.issueBy = loggedOnUser.FullName;
			coItem.issueBy = loggedOnUser.Name;
			coItem.IsConfirmed = "";
			coItem.hasGrouping = false;
			coItem.parentItemNo = "";
			coItem.SubGroupId = coItem.SubGroupId ? coItem.SubGroupId : "";
			coItem.ItemGrouping = [];
			coItem.pendingOffGrouping = false;

			//One Day
			if (sMode === "IMPORT") {
				orderListOneDay.push(coItem);
			} else {
				coItem.QtyVS = "None";
				coItem.QtyVSText = "";
				coItem.PerformDateVS = "None";
				coItem.PerformDateVSText = "";
				coItem.Select = true;
				reviewModel.editCOList.unshift(coItem);
			}
			// orderListOneDay.push(coItem);

			maxCO++;
			reviewModel.maxItemNo.maxCO = maxCO;
			jsonmodel.refresh(true);

		},

		addPOToMain: function(po, sMode) {
			//Check if Oneday or Continuous	
			// this.debugJSONObject(po);

			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			//var patientInfo = jsonmodel.setProperty("/patientInfo");
			var maxPO = reviewModel.maxItemNo.maxPO;
			var path1 = "/reviewModel/orderListOneDay";
			var path2 = "/reviewModel/orderListContinuous";
			var orderListOneDay = jsonmodel.getProperty(path1);
			var orderListContinuous = jsonmodel.getProperty(path2);

			var poItem = Object.assign({}, po);
			po = null;

			poItem.type = "PO";
			maxPO = maxPO + 1;
			poItem.ItemNo = maxPO + "";
			poItem.ContinuousOrd = this.formatter.convertABAPFlagToBoolean(poItem.ContinuousOrd);

			//Copy and Import feature has different strucuture***
			if (poItem.OrderTo === undefined) { //Import Structure
				poItem.OrderTo = poItem.orderTo;
				delete poItem.orderTo;
				poItem.CaseType = poItem.caseType;
				delete poItem.caseType;
				poItem.OrderType = poItem.orderType;
				delete poItem.orderType;
				//				poItem.OrderStatus = poItem.orderStatus;
				poItem.OrderStatus = "REL";
				delete poItem.orderStatus;

				if (!poItem.continuous) {
					poItem.Ordur = "1";
				} else {
					// poItem.Ordur = "0";
					poItem.Ordur = ""; // change '0' to '' in case continuous
				}

				poItem.Priority = 0;
				poItem.Comment = poItem.comment; //***
				poItem.PorderTxt = poItem.desc;
				poItem.PorderTypId = poItem.OrderType;
			} else { //Copy Structure
				poItem.Ordur = this.formatter.removeInsignificantZero(poItem.Ordur);
				poItem.Priority = parseInt(poItem.Priority);
				poItem.Comment = poItem.CommentTxt;
				poItem.OrderType = poItem.PorderTypId;
				//				poItem.OrderStatus = poItem.PorderStatus;
				poItem.OrderStatus = "REL";
			}

			poItem.Subtitle = poItem.Comment;
			poItem.PerformDate = new Date();
			poItem.PerformTime = this.formatter.formatTimeObjToStrNoSecond(poItem.PerformDate.getTime(), false);
			poItem.OrderToDesc = this.formatter.formatPOOrderToDesc(poItem.OrderTo);
			poItem.CaseTypeDesc = this.formatter.formatCaseTypeDesc(poItem.CaseType);
			poItem.OrderTypeDesc = this.formatter.formatOrderTypeDesc(this.getModel(), poItem.CaseType, poItem.OrderType);
			poItem.OrderStatusDesc = this.formatter.formatPOOrderStatusDesc(poItem.OrderStatus);
			// poItem.issueBy = loggedOnUser.FullName;
			poItem.issueBy = loggedOnUser.Name;

			poItem.IsNew = true;
			poItem.ActiveFlag = "X";
			poItem.DischargeOrd = "";
			if (jsonmodel.getProperty("/dischargeMode")) {
				poItem.DischargeOrd = "X";
			}
			poItem.ChangeLog = [];

			poItem.CreateDate = new Date();
			poItem.CreateTime = this.formatter.formatTimeObjToStrNoSecond(poItem.CreateDate.getTime(), false);
			poItem.date = this.formatter.convertDateToThaiFormat(poItem.CreateDate);
			poItem.time = poItem.CreateTime;
			poItem.editingFlag = false;
			poItem.DocordStatus = "N";

			poItem = this.changeDurationPO(poItem);
			poItem.DischargeOrd = "";
			if ((!isNaN(parseInt(poItem.Ordur)) && parseInt(poItem.Ordur) === 1) || jsonmodel.getProperty("/dischargeMode")) {
				if (jsonmodel.getProperty("/dischargeMode")) {
					poItem.DischargeOrd = "X";
				}
				poItem.ContinuousOrd = false;
				if (sMode === "IMPORT") {
					orderListOneDay.push(poItem);
				} else {
					poItem.Select = true;
					// poItem.ContinuousOrd = true;
					reviewModel.editPOList.unshift(poItem);
				}
				// orderListOneDay.push(poItem);
			} else {
				poItem.ContinuousOrd = true;
				if (sMode === "IMPORT") {
					orderListContinuous.push(poItem);
				} else {
					poItem.Select = true;
					reviewModel.editPOList.unshift(poItem);
				}
				// orderListContinuous.push(poItem);
			}

			maxPO++;
			reviewModel.maxItemNo.maxPO = maxPO;
			jsonmodel.refresh(true);
		},

		changeDurationPO: function(editingModel) {
			var copyArray = $.extend({}, editingModel);
			var endDate = new Date(editingModel.PerformDate.getTime());

			var duration = parseInt(editingModel.Ordur);
			if (duration > 0) {
				endDate.setDate(endDate.getDate() + duration);
				editingModel.PerformEndDate = endDate;
				editingModel.PerformEndTime = copyArray.PerformTime;
				editingModel.ContinuousOrd = (duration === 1) ? false : true;
			} else {
				editingModel.PerformEndDate = null;
				editingModel.PerformEndTime = "";
				editingModel.ContinuousOrd = true;
			}
			return editingModel;
		},

		onOrdHeaderSetSearch: function() {
			this.getOrderSetMasterList();
		},

		setMatrixforMOFields: function(moData) {
			//Disable Fields
			////////////////////////////////// Start New Logic //////////////////////////////////
			if (moData.CpoeType === "") {
				if (moData.Indisdos === "") {
					// Non-IV
					moData.MealEnabled = true;
					moData.DoseEnabled = true;
					moData.DoseUnitEnabled = true;
					moData.DurstrOutEnabled = false;
					moData.DurstruEnabled = false;
					moData.CalcdurEnabled = false;
					moData.CalcduruEnabled = false;
					moData.MoprintEnabled = true;
					moData.MoprnEnabled = true;
					moData.CycleEnabled = true;
					moData.OrdurEnabled = true;
					moData.OrduruEnabled = true;
					moData.DateFromEnabled = true;
					moData.DispquanEnabled = false; // condition
					if (moData.Motypid === "40" ||
						moData.Motypid === "45" ||
						moData.Motypid === "60") {
						// sap.ui.getCore().byId("inputMOIssue").setEnabled(false);
						// moData.DispquanEnabled = false;
						if (moData.Motypid !== "45" && (moData.CycleCode === "STAT" || moData.CurrentMed === "X")) {
							moData.DispquanEnabled = false;
						} else {
							moData.DispquanEnabled = true;
						}
						if (moData.CurrentMed === "X" || (moData.Motypid === "45" && moData.CycleCode === "STAT")) {
							moData.OrdurEnabled = false;
							moData.OrduruEnabled = false;
						}
					} else if (moData.Motypid === "70" ||
						moData.Motypid === "80") {
						if (moData.Disppkg === "X") {
							moData.DispquanRequired = true; // add in main logic requried dynamic
							moData.DispquanEnabled = true;
						} else {
							moData.DispquanEnabled = false;
							moData.Dispquan = "";
							moData.Dispquanu = ""; // assign unit to blank
						}
						if (moData.Motypid === "80") {
							// compound
							// sap.ui.getCore().byId("inputMO3008").setEnabled(true); //wait knot
						}
					}
					if (moData.CycleCode === "STAT" || moData.CycleCode === "HS" || moData.CycleCode === "1H") {
						moData.MealEnabled = false;
					}
				} else {
					// Non-IV (indiscrete)
					moData.MealEnabled = true;
					moData.DoseEnabled = false;
					moData.DoseUnitEnabled = false;
					moData.DurstrOutEnabled = false;
					moData.DurstruEnabled = false;
					moData.CalcdurEnabled = false;
					moData.CalcduruEnabled = false;
					moData.MoprintEnabled = true;
					moData.MoprnEnabled = true;
					moData.CycleEnabled = true;
					moData.OrdurEnabled = true;
					moData.OrduruEnabled = true;
					moData.DateFromEnabled = true;
					moData.DispquanEnabled = true;
					if (moData.Motypid === "45" && (moData.CurrentMed === "X" || moData.CycleCode === "STAT")) {
						moData.OrdurEnabled = false;
						moData.OrduruEnabled = false;
					}
				}
				if (moData.CycleCode === "STAT" || moData.CycleCode === "HS" || moData.CycleCode === "1H") {
					moData.MealEnabled = false;
				}
			} else if (moData.CpoeType.trim().toUpperCase() === this._sIVFluid) {
				// IV Fluid
				moData.MealEnabled = false;
				moData.DoseEnabled = false;
				moData.DoseUnitEnabled = false;
				moData.DurstrOutEnabled = true;
				moData.DurstruEnabled = true;
				moData.CalcdurEnabled = true;
				moData.CalcduruEnabled = true;
				moData.MoprintEnabled = true;
				moData.MoprnEnabled = true;
				moData.CycleEnabled = true;
				moData.OrdurEnabled = false;
				moData.OrduruEnabled = false;
				moData.DateFromEnabled = true;
				moData.DispquanEnabled = false; // condition
				if (moData.Motypid === "40" ||
					moData.Motypid === "45" ||
					moData.Motypid === "60") {
					// sap.ui.getCore().byId("inputMOIssue").setEnabled(false);
					// moData.DispquanEnabled = false;
					// if (moData.CycleCode === "STAT" || moData.CurrentMed === "X") {
					if (moData.Motypid !== "45" && (moData.CycleCode === "STAT" || moData.CurrentMed === "X")) {
						moData.DispquanEnabled = false;
					} else {
						moData.DispquanEnabled = true;
					}
					// if (moData.CurrentMed === "X") {
					if (moData.CurrentMed === "X" || (moData.Motypid === "45" && moData.CycleCode === "STAT")) {
						moData.OrdurEnabled = false;
						moData.OrduruEnabled = false;
					}
				} else if (moData.Motypid === "70" ||
					moData.Motypid === "80") {
					if (moData.InfusionItem.length > 1) {
						moData.DispquanEnabled = false;
						moData.Dispquan = ""; // assign unit to blank
						moData.Dispquanu = ""; // assign unit to blank
					} else {
						moData.DispquanRequired = true; // add in main logic requried dynamic
						moData.DispquanEnabled = true;
					}
					if (moData.Motypid === "80") {
						// compound case
						// sap.ui.getCore().byId("inputMO3008").setEnabled(true); //wait knot
					}
				}
			} else if (moData.CpoeType.trim().toUpperCase() === this._sIVInfusion) {
				// IV infusion
				moData.MealEnabled = false;
				moData.DoseEnabled = true;
				moData.DoseUnitEnabled = true;
				if (this.formatter.isReconcileByMOTypeID(moData.Motypid) && moData.InfusionItem.length > 1) {
					moData.DoseEnabled = false;
					moData.DoseUnitEnabled = false;
				}
				moData.DurstrOutEnabled = true;
				moData.DurstruEnabled = true;
				moData.CalcdurEnabled = true;
				moData.CalcduruEnabled = true;
				moData.MoprintEnabled = true;
				moData.MoprnEnabled = true;
				moData.CycleEnabled = true;
				moData.OrdurEnabled = true;
				moData.OrduruEnabled = true;
				moData.DateFromEnabled = true;
				moData.DispquanEnabled = true; // condition
				if (moData.Motypid === "40" ||
					moData.Motypid === "45" ||
					moData.Motypid === "60") {
					// moData.DispquanEnabled = false;
					// if (moData.CycleCode === "STAT" || moData.CurrentMed === "X") {
					if (moData.Motypid !== "45" && (moData.CycleCode === "STAT" || moData.CurrentMed === "X")) {
						moData.DispquanEnabled = false;
					} else {
						moData.DispquanEnabled = true;
					}
					// if (moData.CurrentMed === "X") {
					if (moData.CurrentMed === "X" || (moData.Motypid === "45" && moData.CycleCode === "STAT")) {
						moData.OrdurEnabled = false;
						moData.OrduruEnabled = false;
					}
					if (moData.Motypid === "40" ||
						moData.Motypid === "45") {
						if (moData.InfusionItem.length > 1) {
							moData.DoseEnabled = false;
							moData.DoseUnitEnabled = false;
							moData.DispquanEnabled = false; // add
						}
					}

				} else if (moData.Motypid === "70" ||
					moData.Motypid === "80") {
					if (moData.InfusionItem.length > 1) {
						moData.DispquanEnabled = false;
						moData.DoseEnabled = false;
						moData.DoseUnitEnabled = false;
						moData.Dispquan = ""; // assign unit to blank
						moData.Dispquanu = ""; // assign unit to blank
					} else {
						moData.DispquanRequired = true; // add in main logic requried dynamic
						moData.DispquanEnabled = true;
					}
					if (moData.Motypid === "80") {
						// compound
						// sap.ui.getCore().byId("inputMO3008").setEnabled(true); //wait knot
					}
				}
			}
			// For add medication OPD to case type IPD 
			// if (moData.Purpose === "1" && moData.CaseType === "1" && moData.Meordid === "") { //Only set field for new order
			// 	sap.ui.getCore().byId("inputMODurUnit").setEnabled(false);
			// 	sap.ui.getCore().byId("inputPriority").setEnabled(false);
			// 	sap.ui.getCore().byId("inputMOCycle").setEnabled(false);
			// 	sap.ui.getCore().byId("inputMODateFrom").setEnabled(false);
			// 	sap.ui.getCore().byId("inputMOTimeFrom").setEnabled(false);
			// }
			// Set disable fields (PRN, Cycle Code, Duration and Duration Unit for M/O STAT (M/O Type>INPATIENT)
			if (moData.Moprint && moData.Motypid === "70") {
				moData.CycleEnabled = false;
				moData.MoprnEnabled = false;
				moData.OrduruEnabled = false;
				moData.OrdurEnabled = false;
			}

			return moData;
		},

		fnOrderAddFavorite: function(oDataLocal) {
			// var jsonmodel = this.getModel("jsonmodel");
			var oDataModel = this.getModel();
			var that = this;
			var text = "";
			var title = "";
			var oModelI18n = this.getView().getModel("i18n");

			this.setAppBusy();
			oDataModel.create("/DoctorOrdFavSet", oDataLocal, {
				success: function(oData, response) {
					// var isError = false;
					// var outputMessageArray = [];
					// var oMsg = {};
					that.setAppNotBusy();
					if ((oData.DoctorOrdFavPOSet && oData.DoctorOrdFavPOSet.results.length > 0) ||
						(oData.DoctorOrdFavCOSet && oData.DoctorOrdFavCOSet.results.length > 0) ||
						(oData.DoctorOrdFavMOSet && oData.DoctorOrdFavMOSet.results.length > 0)) {
						text = oModelI18n.getProperty("successAddFavDocOrd");
						title = oModelI18n.getProperty("successAddFavDocOrdTitle");

						// zatosabap04
						// change from dialogMsg to showfooterStatusMessage
						// that.dialogMsg(title, text, "S");
						that.showfooterStatusMessage(text, "S", 5000);
					}
				},
				error: function(oError) {
					// that.debugJSONObject(oError);
					that.setAppNotBusy();
				}
			});
		},

		fnPostData: function(sPath, oDataLocal, fnSuccess, fnError) {
			var oDataModel = this.getModel();
			this.setAppBusy();
			// "/DoctorOrdFavSet"
			oDataModel.create(sPath, oDataLocal, {
				success: fnSuccess,
				error: fnError
			});
		},

		getDrugDetail: function(moData, fnSuccess, fnError) {
			this.setAppBusy();
			var jsonmodel = this.getModel("jsonmodel");
			var oDataModel = this.getModel();
			var drugId = moData.Drugid;
			var readPath = "/DrugInfoSet(Drugid='" + drugId + "')/";
			var patientObj = jsonmodel.getProperty("/patientDetail");
			var InfusionFlag = "";
			if (moData.InfusionItem.length > 0) {
				InfusionFlag = "X";
			}
			var filterStr = "Drugid eq '" + drugId + "' and Meordid eq '" + moData.Meordid + "' and InfusionFlag eq '" + InfusionFlag +
				"' and Bewty eq '" + patientObj.BEWTY + "'";
			oDataModel.read(readPath, {
				urlParameters: {
					"$expand": "DosageUnitSet,InfusionDoseUnitSet,InfusionFRateDurUnitSet,InfusionFRateADRateSet,InfusionItemSet,StdOrdMOSet",
					"$filter": filterStr
				},
				success: fnSuccess,
				error: fnError
			});
		},

		getDrugDetailforOrderMed: function(moData, fnSuccess, fnError) {
			this.setAppBusy();
			var jsonmodel = this.getModel("jsonmodel");
			var oDataModel = this.getModel();
			var drugId = moData.Drugid;
			var readPath = "/DrugInfoSet(Drugid='" + drugId + "')/";
			var patientObj = jsonmodel.getProperty("/patientDetail");
			var InfusionFlag = "";
			if (moData.InfusionItem && moData.InfusionItem.length > 0) {
				InfusionFlag = "X";
			}
			var Purpose = "3";
			if (patientObj.OUTYPE === "2") {
				if (this.byId("multipleMORadioIPDOPD")) {
					var SelectedPurpose = this.byId("multipleMORadioIPDOPD").getSelectedIndex();
					if (SelectedPurpose === 1) { //OPD
						Purpose = "1";
					}
				}
			}
			if (this.formatter.isModeMRPharmacist(patientObj.MODE)) {
				Purpose = "";
			}
			var filterStr = "Drugid eq '" + drugId + "' and Meordid eq '" + moData.Meordid + "' and InfusionFlag eq '" + InfusionFlag +
				"' and Bewty eq '" + patientObj.BEWTY + "' and Purpose eq '" + Purpose + "'";
			if (this.formatter.isModeMRPharmacist(patientObj.MODE)) {
				filterStr = filterStr + " and Mode eq '" + patientObj.MODE + "'";
			}

			oDataModel.read(readPath, {
				urlParameters: {
					"$expand": "DosageUnitSet,InfusionDoseUnitSet,InfusionFRateDurUnitSet,InfusionFRateADRateSet,InfusionItemSet,StdOrdMOSet",
					"$filter": filterStr
				},
				success: fnSuccess,
				error: fnError
			});
		},

		getDrugDetailNoTemplate: function(moData, fnSuccess, fnError) {
			this.setAppBusy();
			var jsonmodel = this.getModel("jsonmodel");
			var oDataModel = this.getModel();
			var drugId = moData.Drugid;
			var readPath = "/DrugInfoSet(Drugid='" + drugId + "')/";
			var patientObj = jsonmodel.getProperty("/patientDetail");
			var sGetTemplateFlag = "X";
			var TP_ID = "";
			var TP_group_id = "";

			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			var vma = "";
			// if (loggedOnUser.isPhysician === 'X') {
			// if (loggedOnUser.isPhysician === 'X' || patientObj.MODE === "MED_COMREC") {
			if (loggedOnUser.isPhysician === 'X' || this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
				vma = loggedOnUser.VMA;
			} else {
				var overideVMA = jsonmodel.getProperty("/overridePhysicianInfo");
				vma = overideVMA.VMA;
			}
			var Purpose = "3";
			if (patientObj.OUTYPE === "2") {
				var SelectedPurpose = this.byId("multipleMORadioIPDOPD").getSelectedIndex();
				if (SelectedPurpose === 1) { //OPD
					Purpose = "1";
				}
			}
			// var filterStr = "Drugid eq '" + drugId + "' and Meordid eq '" + moData.Meordid + "' and InfusionFlag eq '" + InfusionFlag +
			// 	"' and Bewty eq '" + patientObj.BEWTY + "'";
			var filterStr = "Patnr eq '" + patientObj.PATNR + "' and DeptOU eq '" + patientObj.DEPTOU + "' and TreatOU eq '" + patientObj.TREAOU +
				"' and Einri eq '" + patientObj.EINRI + "' and Falar eq '" + patientObj.FALAR + "' and Falnr eq '" + patientObj.FALNR +
				"' and Movement eq '" + patientObj.MOVEMENT +
				"' and Bewty eq '" + patientObj.BEWTY + "' and PhysicianId eq '" + vma + "' and TP_ID eq '" + TP_ID + "' and TP_group_id eq '" +
				TP_group_id + "' and Purpose eq '" + Purpose + "' and TPFlag eq '" + sGetTemplateFlag + "'";
			oDataModel.read(readPath, {
				urlParameters: {
					"$expand": "DosageUnitSet,InfusionDoseUnitSet,InfusionFRateDurUnitSet,InfusionFRateADRateSet,InfusionItemSet,StdOrdMOSet",
					"$filter": filterStr
				},
				success: fnSuccess,
				error: fnError
			});
		},

		fnCreateDialogChangetoStat: function(oCurrent) {
			var oCurrentLocal = (oCurrent) ? oCurrent : null;
			var that = this;
			var sText = this.getResourceBundle().getText("changetostatText");
			var dialogChangetoStat = new sap.m.Dialog({
				title: "แจ้งเตือน",
				state: "Information",
				icon: "sap-icon://message-information",
				type: 'Message',
				content: new sap.m.Text({
					text: sText
				}),
				endButton: new sap.m.Button({
					text: 'OK',
					press: function() {
						if (sap.ui.getCore().byId("MOItemDialog")) {
							var inputPriority = sap.ui.getCore().byId("inputPriority");
							inputPriority.setState(true);
							that.fnStatCheck();
						} else {
							var oJSONModel = that.getModel("jsonmodel");
							oCurrentLocal = that.fnSetStatMultiple(oCurrentLocal);
							oJSONModel.refresh();
						}

						dialogChangetoStat.close();
					}
				}),
				afterClose: function() {
					dialogChangetoStat.destroy();
				}
			});
			dialogChangetoStat.open();
		},

		fnStatCheck: function() {

			// if (bIsDialog) {
			var inputMOCheckCon = sap.ui.getCore().byId("inputMOCheckCon");
			var inputMOComment = sap.ui.getCore().byId("inputMOComment");
			var checkConText = inputMOCheckCon.getValue();
			var commentText = inputMOComment.getValue();
			if (checkConText.indexOf("With STAT dose") > -1) {
				checkConText = checkConText.replace("With STAT dose", "");
			}
			checkConText = checkConText.trim();
			if (commentText.indexOf("With STAT dose") > -1) {
				commentText = commentText.replace("With STAT dose", "");
			}
			commentText = commentText.trim();
			inputMOCheckCon.setValue(checkConText);
			inputMOComment.setValue(commentText);

			sap.ui.getCore().byId("inputMO1stDose").setSelected(false);
			sap.ui.getCore().byId("inputMOCycle").setEnabled(false);
			sap.ui.getCore().byId("inputMOCycle").setSelectedKey("STAT");
			sap.ui.getCore().byId("inputMODur").setValue("1");
			sap.ui.getCore().byId("inputMODurUnit").setSelectedKey("DOS");
			sap.ui.getCore().byId("inputMOCon").setSelected(false);
			sap.ui.getCore().byId("inputMOCon").setEnabled(false);
			sap.ui.getCore().byId("inputMOOneDay").setSelected(true);
			sap.ui.getCore().byId("inputMOOneDay").setEnabled(false);
			sap.ui.getCore().byId("inputMOPRN").setEnabled(false);
			sap.ui.getCore().byId("inputMOPRN").setSelected(false);
			sap.ui.getCore().byId("labelMOCheckCon").setRequired(false);
			sap.ui.getCore().byId("inputMODur").setEnabled(false);
			sap.ui.getCore().byId("inputMODurUnit").setEnabled(false);

			var inputMODateFrom = sap.ui.getCore().byId("inputMODateFrom");
			var inputMODateTo = sap.ui.getCore().byId("inputMODateTo");
			var oDate = new Date(inputMODateFrom.getDateValue().getTime());
			oDate.setDate(oDate.getDate() + 1);
			inputMODateTo.setDateValue(oDate);

			if (sap.ui.getCore().byId("inputMOCycle").getSelectedItem()) {
				var oJSONModel = this.getModel("jsonmodel");
				var cycleList = oJSONModel.getProperty("/cacheCycle");
				var cycleObject = {};
				var i = 0;
				var cycleSelectedKey = sap.ui.getCore().byId("inputMOCycle").getSelectedItem().getKey();
				for (i = 0; i < cycleList.length; i++) {
					if (cycleList[i].N1id === cycleSelectedKey) {
						break;
					}
				}
				var statValue = cycleList[i];
				// var statValue = sap.ui.getCore().byId("inputMOCycle").getSelectedItem().getBindingContext().getObject();
				var oDataModel = this.getModel();
				var path = oDataModel.createKey("/MOHelpCycleSet", {
					Einri: 'SIPH',
					N1znr: statValue.N1znr
				});
				cycleObject = oDataModel.getProperty(path);
				sap.ui.getCore().byId("inputMOCycleText").setValue(cycleObject.N1ztxt);
				sap.ui.getCore().byId("inputMOMon").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1mo));
				sap.ui.getCore().byId("inputMOTue").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1di));
				sap.ui.getCore().byId("inputMOWed").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1mi));
				sap.ui.getCore().byId("inputMOThu").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1do));
				sap.ui.getCore().byId("inputMOFri").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1fr));
				sap.ui.getCore().byId("inputMOSat").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1sa));
				sap.ui.getCore().byId("inputMOSun").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1so));
			}
			sap.ui.getCore().byId("inputMOMeal").setSelectedKey("");
			sap.ui.getCore().byId("inputMOMeal").setEnabled(false);
			// } 
			// else {
			// 	var oCurrent = oJSONModel.getProperty(sPath);
			// 	oCurrent = this.fnSetStatMultiple(oCurrent);
			// 	oJSONModel.setProperty(sPath, oCurrent);
			// 	oJSONModel.refresh();
			// }

		},

		fnSetStatMultiple: function(oCurrent) {
			var oJSONModel = this.getModel("jsonmodel");
			var cycleList = oJSONModel.getProperty("/cacheCycle");
			var cycleObject = {};
			var i = 0;
			if (oCurrent.Prncstx.indexOf("With STAT dose") > -1) {
				oCurrent.Prncstx = oCurrent.Prncstx.replace("With STAT dose", "");
			}
			oCurrent.Prncstx = oCurrent.Prncstx.trim();
			if (oCurrent.Mostx.indexOf("With STAT dose") > -1) {
				oCurrent.Mostx = oCurrent.Mostx.replace("With STAT dose", "");
			}
			oCurrent.Mostx = oCurrent.Mostx.trim();
			oCurrent.FirstDoseInd = false;

			cycleObject = {};
			for (i = 0; i < cycleList.length; i++) {
				if (cycleList[i].N1id === "STAT") {
					cycleObject = cycleList[i];
					break;
				}
			}
			oCurrent.Moprint = true;
			oCurrent.CycleCode = "STAT";
			oCurrent.CycleText = cycleObject.N1ztxt;
			oCurrent.CycleEnabled = false;
			oCurrent.Ordur = "1";
			oCurrent.Orduru = "DOS";
			oCurrent.OrduruDesc = "DOS";
			oCurrent.Meal = "";
			oCurrent.MealEnabled = false;

			var oDateTo = new Date(oCurrent.DateFrom.getTime());
			oDateTo.setDate(oDateTo.getDate() + 1);
			oCurrent.DateTo = oDateTo;

			oCurrent.OrduruEnabled = false;
			oCurrent.OrdurEnabled = false;
			oCurrent.ContinuousOrd = false;
			oCurrent.Moprn = false;
			oCurrent.MoprnEnabled = false;
			oCurrent.Mon = this.formatter.convertABAPFlagToBoolean(cycleObject.N1mo);
			oCurrent.Tue = this.formatter.convertABAPFlagToBoolean(cycleObject.N1di);
			oCurrent.Wed = this.formatter.convertABAPFlagToBoolean(cycleObject.N1mi);
			oCurrent.Thu = this.formatter.convertABAPFlagToBoolean(cycleObject.N1do);
			oCurrent.Fri = this.formatter.convertABAPFlagToBoolean(cycleObject.N1fr);
			oCurrent.Sat = this.formatter.convertABAPFlagToBoolean(cycleObject.N1sa);
			oCurrent.Sun = this.formatter.convertABAPFlagToBoolean(cycleObject.N1so);
			return oCurrent;
		},

		onMultipleMOCalInfusion: function(currentObject, isFromIssueQTY) {

			if (currentObject.CurrentMed === "X") { // if check current med don't calculate
				return false;
			}
			var jsonmodel = this.getModel("jsonmodel");
			//var path = "/editingModel/InfusionItem";
			var infData = currentObject.InfusionItem;
			var patientObj = jsonmodel.getProperty("/patientDetail");
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			var vma = "";
			// if (loggedOnUser.isPhysician === 'X') {
			// if (loggedOnUser.isPhysician === 'X' || patientObj.MODE === "MED_COMREC") {
			if (loggedOnUser.isPhysician === 'X' || this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
				vma = loggedOnUser.VMA;
			} else {
				var overideVMA = jsonmodel.getProperty("/overridePhysicianInfo");
				vma = overideVMA.VMA;
			}
			var noError = true;
			var aiFlag = false;
			var solFlag = false;
			var solutionDrugID = "";
			var activeDrugID = "";

			var calModel = {};
			var orderSetPatient = {};
			var orderSetPatientSet = [];
			var infusionSet = [];

			var drugID = currentObject.Drugid;
			var sDrugName = currentObject.DrugName;
			var inputOrderTypeId = currentObject.Motypid;
			var input3008 = currentObject.Compound;
			var inputAdminRouteId = currentObject.Aprouid;
			var inputMODosage = currentObject.Dose;
			var inputMODosageUnit = currentObject.DoseUnit;
			var inputMOCycle = currentObject.CycleCode;
			var inputPriority = currentObject.Moprint;
			var priority = "";
			if (inputPriority === false) {
				priority = "010";
			} else {
				priority = "020";
			}

			var inputMOIssue = currentObject.Dispquan;
			var inputMOIssueUnit = currentObject.Dispquanu;
			var inputMOLocalId = currentObject.Locid;
			var inputMOComment = currentObject.Mostx;
			var inputMOPRN = currentObject.Moprn;
			var inputMODur = currentObject.Ordur;
			var inputMODurUnit = currentObject.Orduru;
			var inputMOCheckCond = currentObject.Prncstx;
			var inputMOMeal = currentObject.Meal;
			var inputMOMon = currentObject.Mon;
			var inputMOTue = currentObject.Tue;
			var inputMOWed = currentObject.Wed;
			var inputMOThu = currentObject.Thu;
			var inputMOFri = currentObject.Fri;
			var inputMOSat = currentObject.Sat;
			var inputMOSun = currentObject.Sun;
			var inputMODateFrom = currentObject.DateFrom;
			var inputMOTimeFrom = currentObject.TimeFrom;
			var inputMODateTo = currentObject.DateTo;
			var inputMOTimeTo = currentObject.TimeTo;
			var purpose = currentObject.Purpose;

			purpose = purpose === "" ? this.formatter.getPurposeFromOrderType(inputOrderTypeId, jsonmodel) : purpose;

			var sDurstrOut = currentObject.DurstrOut;
			var sCalcdur = currentObject.Calcdur;
			var sDurstru = currentObject.Durstru;
			var sCalcduru = currentObject.Calcduru;

			calModel.IsCalFromIssueQty = this.formatter.convertBooleanValueToX(isFromIssueQTY);
			calModel.Drugid = drugID;
			calModel.Drugname = sDrugName;
			calModel.Motypid = inputOrderTypeId;
			calModel.Purpose = purpose;
			calModel.Compound = this.formatter.convertBooleanValueToX(input3008);
			calModel.Route = inputAdminRouteId;
			calModel.Dose = this.formatter.formatEmptyDecimal(inputMODosage);
			calModel.DoseUnit = inputMODosageUnit;
			calModel.CycleCode = inputMOCycle;
			calModel.Moprint = priority;

			calModel.Calcdur = this.formatter.formatEmptyDecimal(sCalcdur);
			calModel.Calcduru = sCalcduru;
			calModel.DurstrOut = this.formatter.formatEmptyDecimal(sDurstrOut);
			calModel.Durstru = sDurstru;

			calModel.Dispquan = this.formatter.formatEmptyDecimal(inputMOIssue);
			calModel.Dispquanu = inputMOIssueUnit;
			calModel.Locid = inputMOLocalId;
			calModel.Moprn = this.formatter.convertBooleanValueToX(inputMOPRN);
			calModel.Ordur = this.formatter.formatEmptyDecimal(inputMODur);
			calModel.Orduru = inputMODurUnit;
			calModel.Prncstx = inputMOCheckCond;
			calModel.Mostx = inputMOComment;
			calModel.Meal = inputMOMeal;
			calModel.Mon = this.formatter.convertBooleanValueToX(inputMOMon);
			calModel.Tue = this.formatter.convertBooleanValueToX(inputMOTue);
			calModel.Wed = this.formatter.convertBooleanValueToX(inputMOWed);
			calModel.Thu = this.formatter.convertBooleanValueToX(inputMOThu);
			calModel.Fri = this.formatter.convertBooleanValueToX(inputMOFri);
			calModel.Sat = this.formatter.convertBooleanValueToX(inputMOSat);
			calModel.Sun = this.formatter.convertBooleanValueToX(inputMOSun);
			// if (this.formatter.isModeMRPharmacist(patientObj.MODE) || jsonmodel.getProperty("/medReconcileMode")) {
			if (this.formatter.isModeMRPharmacist(patientObj.MODE)) {
				inputMODateFrom = null;
				inputMOTimeFrom = "";
			}
			calModel.AdminStartDate = this.formatter.formatDateToOdata(inputMODateFrom);
			calModel.AdminStartTime = this.formatter.formatTimeStrToOdata(inputMOTimeFrom);
			calModel.AdminEndDate = this.formatter.formatDateToOdata(inputMODateTo);
			calModel.AdminEndTime = this.formatter.formatTimeStrToOdata(inputMOTimeTo);
			calModel.StrgthDos = currentObject.Strgthdos;
			calModel.CompUsed = currentObject.CompUsed;
			calModel.CompType = currentObject.CompType;
			if (calModel.StrgthDos !== "X" && calModel.StrgthDos !== "1") {
				calModel.CompType = "";
				calModel.CompUsed = calModel.Drugid;
			}
			if (infData.length > 1) {
				calModel.SolutionFlag = "X";
			}

			for (var i = 0; i < infData.length; i++) {

				var infusion = {};
				infusion.Drugid = infData[i].Drugid;
				infusion.Motx = infData[i].Motx;
				if (infData[i].ActiveIngre === true) {
					infusion.Drugtyp = "2";
					aiFlag = true;
					activeDrugID = infData[i].Drugid;
				} else if (infData[i].Solution === true) {
					infusion.Drugtyp = "3";
					solFlag = true;
					solutionDrugID = infData[i].Drugid;
				} else if (infData[i].Solution === false &&
					infData[i].ActiveIngre === false) {
					infusion.Drugtyp = "1";
				}

				var recipeQuan = infData[i].Recquan;
				var recipeUnit = infData[i].UOMSelectedKey;

				if (infData.length === 1 && inputMODosage !== "") { //Available for 1 injection drug
					var selectedUnit = inputMODosageUnit;
					var baseUnit = currentObject.BaseUnit;
					var dosageQty = inputMODosage;
					var convertQty = "";
					var iOwnQuant = 0;
					if (!isNaN(parseFloat(currentObject.OwnQuant))) {
						iOwnQuant = parseFloat(currentObject.OwnQuant);
					}
					for (var j = 0; j < currentObject.DoseUnitList.length; j++) {
						if (currentObject.DoseUnitList[j].Unit === currentObject.DoseUnit && currentObject.DoseUnitList[j].Agentid === currentObject.Agentid) {
							var iDose = 0;
							if (!isNaN(parseFloat(currentObject.Dose))) {
								iDose = parseFloat(currentObject.Dose);
							}
							var iQuant = 0;
							if (!isNaN(parseFloat(currentObject.DoseUnitList[j].Quant))) {
								iQuant = parseFloat(currentObject.DoseUnitList[j].Quant);
							}
							dosageQty = iDose * iOwnQuant / iQuant;
							if (typeof(dosageQty) === 'number') {
								dosageQty = dosageQty + "";
							}
							break;
						}
					}
					if (selectedUnit !== infData[0].UOMSelectedKey) {
						if (selectedUnit !== baseUnit) {
							convertQty = this.formatter.convertDosageToRecipeWithAgentID(dosageQty, selectedUnit, baseUnit, currentObject.DoseUnitList,
								currentObject.Agentid);
							// convertQty = this.formatter.convertRecipeToDosage(this, dosageQty, baseUnit, selectedUnit);
						} else {
							convertQty = dosageQty;
						}
						recipeQuan = convertQty;
						recipeUnit = baseUnit;
					} else {
						recipeQuan = dosageQty;

					}
				}

				infusion.Recquan = this.formatter.removeInsignificantZero(recipeQuan);
				infusion.Recquanu = recipeUnit;
				infusionSet.push(infusion);

				//Check Recipe quantity
				if (parseFloat(infusion.Recquan) === 0 ||
					infusion.Recquan === "") {
					infData[i].RecquanVS = sap.ui.core.ValueState.Error;
					noError = false;
				} else {
					infData[i].RecquanVS = sap.ui.core.ValueState.None;
				}

			}

			if (noError === false) {
				return false;
			}

			if (infData.length > 1) {
				if (solFlag === false || aiFlag === false) {
					return false;
				}
			}

			orderSetPatient.TreatOU = patientObj.TREAOU;
			orderSetPatient.Patnr = patientObj.PATNR;
			orderSetPatient.DeptOU = patientObj.DEPTOU;
			orderSetPatient.Einri = patientObj.EINRI;
			orderSetPatient.Falnr = patientObj.FALNR;
			orderSetPatient.Movement = patientObj.MOVEMENT;
			orderSetPatient.Bewty = patientObj.BEWTY;
			orderSetPatient.PhysicianId = vma;

			orderSetPatientSet.push(orderSetPatient);

			calModel.InfusionItemSet = infusionSet;
			calModel.OrderSetPatientSet = orderSetPatientSet;

			var that = this;
			var oDataModel = this.getModel();
			oDataModel.create("/MedicalOrderSet", calModel, {
				success: function(oData, response) {
					var oNewStartDate = null;
					var oNewEndDate = null;
					if (oData.Orduru === "DOS") {
						oNewStartDate = that.formatter.formatDatefromDateTime(oData.AdminStartDate, oData.AdminStartTime);
						oNewEndDate = that.formatter.formatDatefromDateTime(oData.AdminEndDate, oData.AdminEndTime);
					} else {
						oNewStartDate = oData.AdminStartDate;
						oNewEndDate = oData.AdminEndDate;
					}
					currentObject.ContinuousOrd = that.formatter.isContinuousMO(oData.Orduru, oData.Ordur, oNewStartDate, oNewEndDate);
					currentObject.DrugTypeIv = oData.DrugTypeIv;

					currentObject.Motx = oData.Motx;
					currentObject.Indisdos = oData.Indisdos;
					currentObject.Disppkg = oData.Disppkg;
					var infReturn = [];
					if (oData.InfusionItemSet !== null) {
						infReturn = oData.InfusionItemSet.results;
					}
					var sIssueQTY = "";
					if (oData.Indisdos === "") {
						if (currentObject.Motypid === "40" ||
							currentObject.Motypid === "45" ||
							currentObject.Motypid === "60") {
							sIssueQTY = that.formatter.removeInsignificantZero(oData.Dispquan);
							if (!isNaN(parseFloat(sIssueQTY))) {
								currentObject.Dispquan = parseFloat(sIssueQTY).toFixed(oData.DispquanuDec);
							}
							currentObject.Dispquanu = oData.Dispquanu;
							if (inputMOCycle === "STAT" || currentObject.CurrentMed === "X") {
								// stat in case motype 40 , currentmed in case motype 45
								currentObject.DispquanEnabled = false;
							} else {
								currentObject.DispquanEnabled = true;
							}
						} else if (currentObject.Motypid === "70" ||
							currentObject.Motypid === "80") {
							if (oData.Disppkg !== "") {
								currentObject.DispquanEnabled = true;
							} else {
								currentObject.DispquanEnabled = false;
							}
							if ((currentObject.UNDIVUNITIND === "" && infReturn.length <= 1) ||
								(currentObject.UNDIVUNITIND === "X" && oData.Disppkg !== "")) {
								sIssueQTY = that.formatter.removeInsignificantZero(oData.Dispquan);
								if (!isNaN(parseFloat(sIssueQTY))) {
									currentObject.Dispquan = parseFloat(sIssueQTY).toFixed(oData.DispquanuDec);
								}
								currentObject.Dispquanu = oData.Dispquanu;
							} else {
								currentObject.Dispquan = "";
								currentObject.Dispquanu = "";
							}
						}
					} else {
						currentObject.DispquanEnabled = true;
					}

					if (oData.Drugid !== "") {
						currentObject.Drugid = oData.Drugid;
					}

					var patientDetail = jsonmodel.getProperty("/patientDetail");
					// if (patientDetail.MODE === "" && !jsonmodel.getProperty("/medReconcileMode")) {
					if (patientDetail.MODE === "") {
						currentObject.DateTo = oData.AdminEndDate;
						if (oData.AdminEndDate !== null) {
							currentObject.TimeTo = that.formatter.formatTimeObjToStrNoSecond(oData.AdminEndTime.ms);
						} else {
							currentObject.TimeTo = "";
						}
					}

					if (that.formatter.isModeMRPharmacist(patientDetail.MODE) || jsonmodel.getProperty("/medReconcileMode")) {
						currentObject.DateFrom = oData.AdminStartDate;
						if (oData.AdminStartDate !== null) {
							currentObject.TimeFrom = that.formatter.formatTimeObjToStrNoSecond(oData.AdminStartTime.ms);
						} else {
							currentObject.TimeFrom = "";
						}
					}

					currentObject.Prncstx = oData.Prncstx;
					currentObject.Mostx = oData.Mostx;
					currentObject.Ordur = that.formatter.removeInsignificantZero(oData.Ordur);
					currentObject.Orduru = oData.Orduru;
					currentObject.OrduruDesc = oData.OrduruDesc;

					i = 0;
					while (i < infData.length) {
						if (infReturn !== undefined) {
							infData[i].Recquan = that.formatter.removeInsignificantZero(infReturn[i].Recquan);
							infData[i].RecquanVS = sap.ui.core.ValueState.Success;
							infData[i].FinalDose = that.formatter.removeInsignificantZero(infReturn[i].FinalDose);
							infData[i].FinalDoseu = infReturn[i].FinalDoseu;
						} else {
							if (parseInt(infData[i].Recquan, 10) === 0) {
								infData[i].RecquanVS = sap.ui.core.ValueState.Error;
								noError = false;
							}
						}
						i++;
					}

					if (infData.length > 1) {
						currentObject.Dose = that.formatter.removeInsignificantZero(oData.Dose);
						currentObject.DoseEnabled = false;
						currentObject.Strgthdos = oData.StrgthDos;
						currentObject.CompUsed = oData.CompUsed;
						currentObject.CompType = oData.CompType;
						currentObject.Agentid = (currentObject.CompType === "A") ? currentObject.CompUsed : "";
						currentObject.DoseUnitVisible = false; // add the same calmultiple
						currentObject.DoseUnitInfVisible = true; // add the same calmultiple
						currentObject.DoseUnit = oData.DoseUnit; // add the same calmultiple
						currentObject.DispquanEnabled = false; // add the same calmultiple
					} else if (infData.length === 1) {
						if (oData.DoseUnit !== inputMODosageUnit) {
							// convertQty = that.formatter.convertDosageToRecipeWithAgentID(oData.Dose, inputMODosageUnit, oData.DoseUnit, currentObject.DoseUnitList,
							// 	currentObject.Agentid);
							convertQty = that.formatter.convertRecipeToDosageWithAgentID(oData.Dose, inputMODosageUnit, oData.DoseUnit, currentObject.DoseUnitList,
								currentObject.Agentid, currentObject.AgentidTemp);
							// var convertQty = that.formatter.convertRecipeToDosage(oData.Dose, inputMODosageUnit, oData.DoseUnit, currentObject.DoseUnitList);
							currentObject.Dose = that.formatter.removeInsignificantZero(convertQty);
						} else {
							currentObject.Dose = that.formatter.removeInsignificantZero(oData.Dose);
						}
						currentObject.DoseUnitVisible = true; // add the same calmultiple
						currentObject.DoseUnitInfVisible = false; // add the same calmultiple
						currentObject.DoseEnabled = true;
					}

					//Get Drug Detail
					if (solutionDrugID == "") {
						solutionDrugID = activeDrugID;
					}

					if (solutionDrugID !== "") {
						var readPath = "/DrugInfoSet(Drugid='" + solutionDrugID + "')/";
						var patientObj = jsonmodel.getProperty("/patientDetail");
						var TP_ID = "";
						var TP_group_id = "";
						var Purpose = "3";
						if (patientObj.OUTYPE === "2") {
							if (that.getView().byId("multipleMORadioIPDOPD")) {
								var SelectedPurpose = that.getView().byId("multipleMORadioIPDOPD").getSelectedIndex();
								if (SelectedPurpose === 1) { //OPD
									Purpose = "1";
								}
							}
						}
						var filterStr = "Patnr eq '" + patientObj.PATNR + "' and DeptOU eq '" + patientObj.DEPTOU +
							"' and TreatOU eq '" + patientObj.TREAOU +
							"' and Einri eq '" + patientObj.EINRI + "' and Falar eq '" + patientObj.FALAR + "' and Falnr eq '" + patientObj.FALNR +
							"' and Movement eq '" + patientObj.MOVEMENT +
							"' and Bewty eq '" + patientObj.BEWTY + "' and PhysicianId eq '" + vma + "' and TP_ID eq '" + TP_ID +
							"' and TP_group_id eq '" +
							TP_group_id + "' and Purpose eq '" + Purpose + "' and Mode eq '" + patientObj.MODE + "' and DrugName eq '" + sDrugName + "'";
						oDataModel.read(readPath, {
							urlParameters: {
								"$expand": "DosageUnitSet,InfusionDoseUnitSet,InfusionFRateDurUnitSet,InfusionFRateADRateSet,InfusionItemSet,InfusionItemSet,StdOrdMOSet",
								"$filter": filterStr
							},
							success: function(oData, response) {

								var adrateUnit = currentObject.Durstru;
								var adRateData = oData.InfusionFRateADRateSet.results;
								currentObject.FlowrateADRate = adRateData;
								currentObject.DoseUnitList = oData.DosageUnitSet.results;
								currentObject.DoseUnitList.map(function(oItemDosageUnit) {
									oItemDosageUnit.UnitComp = oItemDosageUnit.UnitComp.toUpperCase();
								});

								var matchFlag = "";

								if (adrateUnit != "") {
									for (var i = 0; i < adRateData.length; i++) {
										if (adrateUnit === adRateData[i].Unit) {
											matchFlag = "X";
											break;
										}
									}

									if (matchFlag === "") {
										currentObject.DurstrOut = "";
										currentObject.Durstru = oData.BaseUnit;
									} else {
										currentObject.Durstru = adrateUnit;
									}

								}
							},
							error: function(oError) {

							}
						});
					}
					currentObject = that.setMatrixforMOFields(currentObject);
					if (currentObject.Purpose === "1" && currentObject.CaseType === "1") {
						currentObject.OrduruEnabled = false;
						currentObject.MoprintEnabled = false;
						currentObject.MoprnEnabled = false;
						currentObject.CycleEnabled = false;
						currentObject.DateFromEnabled = false;
					}
					if (parseInt(currentObject.Dispquan) === 1 && currentObject.CycleCode !== "STAT" && currentObject.FirstDoseInd &&
						!currentObject.ContinuousOrd && !(parseInt(currentObject.Ordur) > 1 && currentObject.Orduru === "DOS")) {
						that.fnCreateDialogChangetoStat(currentObject);
					}
					jsonmodel.refresh();

				},
				error: function(oError) {

				}
			});

			return noError;

		},

		onMultipleMOCalInfusionWithCallback: function(currentObject, isFromIssueQTY, fnSuccess, fnError) {
			if (currentObject.CurrentMed === "X") { // if check current med don't calculate
				return false;
			}
			var jsonmodel = this.getModel("jsonmodel");
			var patientObj = jsonmodel.getProperty("/patientDetail");
			var infData = currentObject.InfusionItem;
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			var vma = "";
			// if (loggedOnUser.isPhysician === 'X') {
			// if (loggedOnUser.isPhysician === 'X' || patientObj.MODE === "MED_COMREC") {
			if (loggedOnUser.isPhysician === 'X' || this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
				vma = loggedOnUser.VMA;
			} else {
				var overideVMA = jsonmodel.getProperty("/overridePhysicianInfo");
				vma = overideVMA.VMA;
			}
			var calModel = this.fnPrepareDataforCalculation(currentObject, isFromIssueQTY);
			var sDrugName = currentObject.DrugName;
			if (calModel === false) {
				// can't calculate follow logic
				return false;
			}
			var solutionDrugID = "";
			var activeDrugID = "";
			var noError = true;
			var that = this;
			var oDataModel = this.getModel();
			oDataModel.create("/MedicalOrderSet", calModel, {
				success: function(oData, response) {
					var oNewStartDate = null;
					var oNewEndDate = null;
					if (oData.Orduru === "DOS") {
						oNewStartDate = that.formatter.formatDatefromDateTime(oData.AdminStartDate, oData.AdminStartTime);
						oNewEndDate = that.formatter.formatDatefromDateTime(oData.AdminEndDate, oData.AdminEndTime);
					} else {
						oNewStartDate = oData.AdminStartDate;
						oNewEndDate = oData.AdminEndDate;
					}
					currentObject.ContinuousOrd = that.formatter.isContinuousMO(oData.Orduru, oData.Ordur, oNewStartDate, oNewEndDate);
					currentObject.DrugTypeIv = oData.DrugTypeIv;
					currentObject.Motx = oData.Motx;
					currentObject.Indisdos = oData.Indisdos;
					currentObject.Disppkg = oData.Disppkg;
					var infReturn = [];
					if (oData.InfusionItemSet !== null) {
						infReturn = oData.InfusionItemSet.results;
					}
					var sIssueQTY = "";
					if (oData.Indisdos === "") {
						if (currentObject.Motypid === "40" ||
							currentObject.Motypid === "45" ||
							currentObject.Motypid === "60") {
							sIssueQTY = that.formatter.removeInsignificantZero(oData.Dispquan);
							if (!isNaN(parseFloat(sIssueQTY))) {
								currentObject.Dispquan = parseFloat(sIssueQTY).toFixed(oData.DispquanuDec);
							}
							currentObject.Dispquanu = oData.Dispquanu;
							// }
							if (currentObject.CycleCode === "STAT" || currentObject.CurrentMed === "X") {
								currentObject.DispquanEnabled = false;
							} else {
								currentObject.DispquanEnabled = true;
							}
						} else if (currentObject.Motypid === "70" ||
							currentObject.Motypid === "80") {
							if (oData.Disppkg !== "") {
								currentObject.DispquanEnabled = true;
							} else {
								currentObject.DispquanEnabled = false;
							}
							if ((currentObject.UNDIVUNITIND === "" && infReturn.length <= 1) ||
								(currentObject.UNDIVUNITIND === "X" && oData.Disppkg !== "")) { // add case vitamin and med 10% in prd
								sIssueQTY = that.formatter.removeInsignificantZero(oData.Dispquan);
								if (!isNaN(parseFloat(sIssueQTY))) {
									currentObject.Dispquan = parseFloat(sIssueQTY).toFixed(oData.DispquanuDec);
								}
								currentObject.Dispquanu = oData.Dispquanu;
							} else {
								currentObject.Dispquan = "";
								currentObject.Dispquanu = "";
							}
						}
					} else {
						currentObject.DispquanEnabled = true;
					}

					if (oData.Drugid !== "") {
						currentObject.Drugid = oData.Drugid;
					}
					var patientDetail = jsonmodel.getProperty("/patientDetail");
					// if (patientDetail.MODE === "" && !jsonmodel.getProperty("/medReconcileMode")) {
					if (patientDetail.MODE === "") {
						currentObject.DateTo = oData.AdminEndDate;
						if (oData.AdminEndDate !== null) {
							currentObject.TimeTo = that.formatter.formatTimeObjToStrNoSecond(oData.AdminEndTime.ms);
						} else {
							currentObject.TimeTo = "";
						}
					}

					if (that.formatter.isModeMRPharmacist(patientDetail.MODE) || jsonmodel.getProperty("/medReconcileMode")) {
						currentObject.DateFrom = oData.AdminStartDate;
						if (oData.AdminStartDate !== null) {
							currentObject.TimeFrom = that.formatter.formatTimeObjToStrNoSecond(oData.AdminStartTime.ms);
						} else {
							currentObject.TimeFrom = "";
						}

						if (currentObject.DateTo === null && oData.AdminEndDate === null) {
							currentObject.DateTo = new Date();
							currentObject.TimeTo = that.formatter.formatTimeObjToStrNoSecond(currentObject.DateTo.getTime(), false);
						}
					}

					currentObject.Prncstx = oData.Prncstx;
					currentObject.Mostx = oData.Mostx;
					currentObject.Ordur = that.formatter.removeInsignificantZero(oData.Ordur);
					currentObject.Orduru = oData.Orduru;
					currentObject.OrduruDesc = oData.OrduruDesc;

					var i = 0;
					while (i < infData.length) {
						if (infReturn !== undefined) {
							infData[i].Recquan = that.formatter.removeInsignificantZero(infReturn[i].Recquan);
							infData[i].RecquanVS = sap.ui.core.ValueState.Success;
							infData[i].FinalDose = that.formatter.removeInsignificantZero(infReturn[i].FinalDose);
							infData[i].FinalDoseu = infReturn[i].FinalDoseu;
						} else {
							if (parseInt(infData[i].Recquan, 10) === 0) {
								infData[i].RecquanVS = sap.ui.core.ValueState.Error;
								noError = false;
							}
						}
						i++;
					}

					if (infData.length > 1) {
						currentObject.Dose = that.formatter.removeInsignificantZero(oData.Dose);
						currentObject.DoseEnabled = false;
						currentObject.Strgthdos = oData.StrgthDos;
						currentObject.CompUsed = oData.CompUsed;
						currentObject.CompType = oData.CompType;
						currentObject.Agentid = (currentObject.CompType === "A") ? currentObject.CompUsed : "";
						currentObject.DoseUnitVisible = false; // add the same calmultiple
						currentObject.DoseUnitInfVisible = true; // add the same calmultiple
						currentObject.DoseUnit = oData.DoseUnit; // add the same calmultiple
						currentObject.DispquanEnabled = false; // add the same calmultiple
					} else if (infData.length === 1) {
						if (oData.DoseUnit !== currentObject.DoseUnit) {
							// var convertQty = that.formatter.convertDosageToRecipeWithAgentID(oData.Dose, currentObject.DoseUnit, oData.DoseUnit,
							// 	currentObject.DoseUnitList, currentObject.Agentid);
							var convertQty = that.formatter.convertRecipeToDosageWithAgentID(oData.Dose, currentObject.DoseUnit, oData.DoseUnit,
								currentObject.DoseUnitList, currentObject.Agentid, currentObject.AgentidTemp);
							// var convertQty = that.formatter.convertRecipeToDosage(oData.Dose, currentObject.DoseUnit, oData.DoseUnit, currentObject.DoseUnitList);
							currentObject.Dose = that.formatter.removeInsignificantZero(convertQty);
						} else {
							currentObject.Dose = that.formatter.removeInsignificantZero(oData.Dose);
						}
						currentObject.DoseUnitVisible = true; // add the same calmultiple
						currentObject.DoseUnitInfVisible = false; // add the same calmultiple
						currentObject.DoseEnabled = true;
					}

					//Get Drug Detail
					if (solutionDrugID == "") {
						solutionDrugID = activeDrugID;
					}

					if (solutionDrugID !== "") {
						var readPath = "/DrugInfoSet(Drugid='" + solutionDrugID + "')/";
						var patientObj = jsonmodel.getProperty("/patientDetail");
						var TP_ID = "";
						var TP_group_id = "";
						var Purpose = "3";
						if (patientObj.OUTYPE === "2") {
							if (that.getView().byId("multipleMORadioIPDOPD")) {
								var SelectedPurpose = that.getView().byId("multipleMORadioIPDOPD").getSelectedIndex();
								if (SelectedPurpose === 1) { //OPD
									Purpose = "1";
								}
							}
						}
						var filterStr = "Patnr eq '" + patientObj.PATNR + "' and DeptOU eq '" + patientObj.DEPTOU +
							"' and TreatOU eq '" + patientObj.TREAOU +
							"' and Einri eq '" + patientObj.EINRI + "' and Falar eq '" + patientObj.FALAR + "' and Falnr eq '" + patientObj.FALNR +
							"' and Movement eq '" + patientObj.MOVEMENT +
							"' and Bewty eq '" + patientObj.BEWTY + "' and PhysicianId eq '" + vma + "' and TP_ID eq '" + TP_ID +
							"' and TP_group_id eq '" +
							TP_group_id + "' and Purpose eq '" + Purpose + "' and Mode eq '" + patientObj.MODE + "' and DrugName eq '" + sDrugName + "'";
						oDataModel.read(readPath, {
							urlParameters: {
								"$expand": "DosageUnitSet,InfusionDoseUnitSet,InfusionFRateDurUnitSet,InfusionFRateADRateSet,InfusionItemSet,InfusionItemSet,StdOrdMOSet",
								"$filter": filterStr
							},
							success: function(oDataResDrugInfo, oResponseDrugInfo) {

								var adrateUnit = currentObject.Durstru;
								var adRateData = oDataResDrugInfo.InfusionFRateADRateSet.results;
								currentObject.FlowrateADRate = adRateData;
								currentObject.DoseUnitList = oDataResDrugInfo.DosageUnitSet.results;
								currentObject.DoseUnitList.map(function(oItemDosageUnit) {
									oItemDosageUnit.UnitComp = oItemDosageUnit.UnitComp.toUpperCase();
								});
								var matchFlag = "";
								if (adrateUnit != "") {
									for (i = 0; i < adRateData.length; i++) {
										if (adrateUnit === adRateData[i].Unit) {
											matchFlag = "X";
											break;
										}
									}

									if (matchFlag === "") {
										currentObject.DurstrOut = "";
										currentObject.Durstru = oDataResDrugInfo.BaseUnit;
									} else {
										currentObject.Durstru = adrateUnit;
									}
								}
								currentObject = that.setMatrixforMOFields(currentObject);
								if (currentObject.Purpose === "1" && currentObject.CaseType === "1") {
									currentObject.OrduruEnabled = false;
									currentObject.MoprintEnabled = false;
									currentObject.MoprnEnabled = false;
									currentObject.CycleEnabled = false;
									currentObject.DateFromEnabled = false;
								}
								fnSuccess(currentObject);
							},
							error: fnError
						});
					} else {
						currentObject = that.setMatrixforMOFields(currentObject);
						if (currentObject.Purpose === "1" && currentObject.CaseType === "1") {
							currentObject.OrduruEnabled = false;
							currentObject.MoprintEnabled = false;
							currentObject.MoprnEnabled = false;
							currentObject.CycleEnabled = false;
							currentObject.DateFromEnabled = false;
						}
						fnSuccess(currentObject);
					}
				},
				error: fnError
			});
			return noError;
		},

		fnPrepareDataforCalculation: function(currentObject, isFromIssueQTY) {
			var jsonmodel = this.getModel("jsonmodel");
			//var path = "/editingModel/InfusionItem";
			var infData = currentObject.InfusionItem;
			var patientObj = jsonmodel.getProperty("/patientDetail");
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			var vma = "";
			// if (loggedOnUser.isPhysician === 'X') {
			// if (loggedOnUser.isPhysician === 'X' || patientObj.MODE === "MED_COMREC") {
			if (loggedOnUser.isPhysician === 'X' || this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
				vma = loggedOnUser.VMA;
			} else {
				var overideVMA = jsonmodel.getProperty("/overridePhysicianInfo");
				vma = overideVMA.VMA;
			}
			var noError = true;
			var aiFlag = false;
			var solFlag = false;
			var solutionDrugID = "";
			var activeDrugID = "";

			var calModel = {};
			var orderSetPatient = {};
			var orderSetPatientSet = [];
			var infusionSet = [];

			var drugID = currentObject.Drugid;
			var sDrugName = currentObject.DrugName;
			var inputOrderTypeId = currentObject.Motypid;
			var input3008 = currentObject.Compound;
			var inputAdminRouteId = currentObject.Aprouid;
			var inputMODosage = currentObject.Dose;
			var inputMODosageUnit = currentObject.DoseUnit;
			var inputMOCycle = currentObject.CycleCode;
			var inputPriority = currentObject.Moprint;
			var priority = "";
			if (inputPriority === false) {
				priority = "010";
			} else {
				priority = "020";
			}

			var inputMOIssue = currentObject.Dispquan;
			var inputMOIssueUnit = currentObject.Dispquanu;
			var inputMOLocalId = currentObject.Locid;
			var inputMOComment = currentObject.Mostx;
			var inputMOPRN = currentObject.Moprn;
			var inputMODur = currentObject.Ordur;
			var inputMODurUnit = currentObject.Orduru;
			var inputMOCheckCond = currentObject.Prncstx;
			var inputMOMeal = currentObject.Meal;
			var inputMOMon = currentObject.Mon;
			var inputMOTue = currentObject.Tue;
			var inputMOWed = currentObject.Wed;
			var inputMOThu = currentObject.Thu;
			var inputMOFri = currentObject.Fri;
			var inputMOSat = currentObject.Sat;
			var inputMOSun = currentObject.Sun;
			var inputMODateFrom = currentObject.DateFrom;
			var inputMOTimeFrom = currentObject.TimeFrom;
			var inputMODateTo = currentObject.DateTo;
			var inputMOTimeTo = currentObject.TimeTo;
			var purpose = currentObject.Purpose;

			purpose = purpose === "" ? this.formatter.getPurposeFromOrderType(inputOrderTypeId, jsonmodel) : purpose;

			var sDurstrOut = currentObject.DurstrOut;
			var sCalcdur = currentObject.Calcdur;
			var sDurstru = currentObject.Durstru;
			var sCalcduru = currentObject.Calcduru;

			calModel.IsCalFromIssueQty = this.formatter.convertBooleanValueToX(isFromIssueQTY);
			calModel.Drugid = drugID;
			calModel.Drugname = sDrugName;
			calModel.Motypid = inputOrderTypeId;
			calModel.Purpose = purpose;
			calModel.Compound = this.formatter.convertBooleanValueToX(input3008);
			calModel.Route = inputAdminRouteId;
			calModel.Dose = this.formatter.formatEmptyDecimal(inputMODosage);
			calModel.DoseUnit = inputMODosageUnit;
			calModel.CycleCode = inputMOCycle;
			calModel.Moprint = priority;

			calModel.Calcdur = this.formatter.formatEmptyDecimal(sCalcdur);
			calModel.Calcduru = sCalcduru;
			calModel.DurstrOut = this.formatter.formatEmptyDecimal(sDurstrOut);
			calModel.Durstru = sDurstru;

			calModel.Dispquan = this.formatter.formatEmptyDecimal(inputMOIssue);
			calModel.Dispquanu = inputMOIssueUnit;
			calModel.Locid = inputMOLocalId;
			calModel.Moprn = this.formatter.convertBooleanValueToX(inputMOPRN);
			calModel.Ordur = this.formatter.formatEmptyDecimal(inputMODur);
			calModel.Orduru = inputMODurUnit;
			calModel.Prncstx = inputMOCheckCond;
			calModel.Mostx = inputMOComment;
			calModel.Meal = inputMOMeal;
			calModel.Mon = this.formatter.convertBooleanValueToX(inputMOMon);
			calModel.Tue = this.formatter.convertBooleanValueToX(inputMOTue);
			calModel.Wed = this.formatter.convertBooleanValueToX(inputMOWed);
			calModel.Thu = this.formatter.convertBooleanValueToX(inputMOThu);
			calModel.Fri = this.formatter.convertBooleanValueToX(inputMOFri);
			calModel.Sat = this.formatter.convertBooleanValueToX(inputMOSat);
			calModel.Sun = this.formatter.convertBooleanValueToX(inputMOSun);
			// if (this.formatter.isModeMRPharmacist(patientObj.MODE) || jsonmodel.getProperty("/medReconcileMode")) {
			if (this.formatter.isModeMRPharmacist(patientObj.MODE)) {
				inputMODateFrom = null;
				inputMOTimeFrom = "";
			}
			calModel.AdminStartDate = this.formatter.formatDateToOdata(inputMODateFrom);
			calModel.AdminStartTime = this.formatter.formatTimeStrToOdata(inputMOTimeFrom);
			calModel.AdminEndDate = this.formatter.formatDateToOdata(inputMODateTo);
			calModel.AdminEndTime = this.formatter.formatTimeStrToOdata(inputMOTimeTo);
			calModel.StrgthDos = currentObject.Strgthdos;
			calModel.CompUsed = currentObject.CompUsed;
			calModel.CompType = currentObject.CompType;
			if (calModel.StrgthDos !== "X" && calModel.StrgthDos !== "1") {
				calModel.CompType = "";
				calModel.CompUsed = calModel.Drugid;
			}
			if (infData.length > 1) {
				calModel.SolutionFlag = "X";
			}

			for (var i = 0; i < infData.length; i++) {

				var infusion = {};
				infusion.Drugid = infData[i].Drugid;
				infusion.Motx = infData[i].Motx;
				if (infData[i].ActiveIngre === true) {
					infusion.Drugtyp = "2";
					aiFlag = true;
					activeDrugID = infData[i].Drugid;
				} else if (infData[i].Solution === true) {
					infusion.Drugtyp = "3";
					solFlag = true;
					solutionDrugID = infData[i].Drugid;
				} else if (infData[i].Solution === false &&
					infData[i].ActiveIngre === false) {
					infusion.Drugtyp = "1";
				}

				var recipeQuan = infData[i].Recquan;
				var recipeUnit = infData[i].UOMSelectedKey;

				if (infData.length === 1 && inputMODosage !== "") { //Available for 1 injection drug
					var selectedUnit = inputMODosageUnit;
					var baseUnit = currentObject.BaseUnit;
					var dosageQty = inputMODosage;
					var convertQty = "";
					var iOwnQuant = 0;
					if (!isNaN(parseFloat(currentObject.OwnQuant))) {
						iOwnQuant = parseFloat(currentObject.OwnQuant);
					}
					for (var j = 0; j < currentObject.DoseUnitList.length; j++) {
						if (currentObject.DoseUnitList[j].Unit === currentObject.DoseUnit && currentObject.DoseUnitList[j].Agentid === currentObject.Agentid) {
							var iDose = 0;
							if (!isNaN(parseFloat(currentObject.Dose))) {
								iDose = parseFloat(currentObject.Dose);
							}
							var iQuant = 0;
							if (!isNaN(parseFloat(currentObject.DoseUnitList[j].Quant))) {
								iQuant = parseFloat(currentObject.DoseUnitList[j].Quant);
							}
							dosageQty = iDose * iOwnQuant / iQuant;
							if (typeof(dosageQty) === 'number') {
								dosageQty = dosageQty + "";
							}
							break;
						}
					}
					if (selectedUnit !== infData[0].UOMSelectedKey) {
						if (selectedUnit !== baseUnit) {
							convertQty = this.formatter.convertDosageToRecipeWithAgentID(dosageQty, selectedUnit, baseUnit, currentObject.DoseUnitList,
								currentObject.Agentid);
							// convertQty = this.formatter.convertRecipeToDosage(this, dosageQty, baseUnit, selectedUnit);
						} else {
							convertQty = dosageQty;
						}
						recipeQuan = convertQty;
						recipeUnit = baseUnit;
					} else {
						recipeQuan = dosageQty;
					}
				}
				infusion.Recquan = this.formatter.removeInsignificantZero(recipeQuan);
				infusion.Recquanu = recipeUnit;
				infusionSet.push(infusion);
				//Check Recipe quantity
				if (parseFloat(infusion.Recquan) === 0 ||
					infusion.Recquan === "") {
					infData[i].RecquanVS = sap.ui.core.ValueState.Error;
					noError = false;
				} else {
					infData[i].RecquanVS = sap.ui.core.ValueState.None;
				}
			}
			if (noError === false) {
				return false;
			}
			if (infData.length > 1) {
				if (solFlag === false || aiFlag === false) {
					return false;
				}
			}
			orderSetPatient.TreatOU = patientObj.TREAOU;
			orderSetPatient.Patnr = patientObj.PATNR;
			orderSetPatient.DeptOU = patientObj.DEPTOU;
			orderSetPatient.Einri = patientObj.EINRI;
			orderSetPatient.Falnr = patientObj.FALNR;
			orderSetPatient.Movement = patientObj.MOVEMENT;
			orderSetPatient.Bewty = patientObj.BEWTY;
			orderSetPatient.PhysicianId = vma;
			orderSetPatientSet.push(orderSetPatient);
			calModel.InfusionItemSet = infusionSet;
			calModel.OrderSetPatientSet = orderSetPatientSet;
			return calModel;
		},

		fnOnAddUpdate: function(oEvent) {
			var oJSONModel = this.getModel("jsonmodel");
			var oReviewModel = oJSONModel.getProperty("/reviewModel");
			if (this.byId("PO") && this.byId("PO").getPressed() || oReviewModel.sectionType.indexOf("PO") > -1) {
				this.onAddMultiplePO(oEvent);
			} else if (this.byId("CO") && this.byId("CO").getPressed() || oReviewModel.sectionType.indexOf("CO") > -1) {
				this.onAddMultipleCO(oEvent);
			} else if (this.byId("MO") && this.byId("MO").getPressed() || oReviewModel.sectionType.indexOf("MO") > -1) {
				this.onAddMultipleMO(oEvent);
			}
		},

		fnOnDiscard: function(oEvent) {
			this.onDiscardMultipleOrderType();
		},

		onDiscardMultipleOrderType: function() {
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");

			if (reviewModel.editPOList.length > 0 || reviewModel.editCOList.length > 0 || reviewModel.editMOList.length > 0) {
				this.fnOpenDiscardConfirmDialog();
				return;
			}
			this.fnClearMassData();
			this.fnClearDataWhenDiscard();
		},

		validateBeforeAdd: function(editMOList) {

			var errorFlag = false;
			var oJSONModel = this.getModel("jsonmodel");
			// var oPatientDetail = oJSONModel.getProperty("/patientDetail");

			for (var i = 0; i < editMOList.length; i++) {
				if (oJSONModel.getProperty("/medReconcileMode") && !editMOList[i].Select) {
					continue;
				}
				if (editMOList[i].CycleCode === "") {
					editMOList[i].CycleVS = "Error";
					errorFlag = true;
				} else {
					editMOList[i].CycleVS = "None";
				}
				// if (this.formatter.isModeMRPharmacist(oJSONModel.getProperty("/patientDetail").MODE) || oJSONModel.getProperty("/medReconcileMode")) {
				if (this.formatter.isModeMRPharmacist(oJSONModel.getProperty("/patientDetail").MODE)) {
					if (editMOList[i].DoseEnabled === true && editMOList[i].Dose === "" && !this.formatter.convertABAPFlagToBoolean(editMOList[i].ExtDrug)) {
						editMOList[i].DoseVS = "Error";
						errorFlag = true;
					} else {
						editMOList[i].DoseVS = "None";
					}
				} else {
					if (editMOList[i].DateFrom === null) {
						editMOList[i].DateFromVS = "Error";
						errorFlag = true;
					} else {
						editMOList[i].DateFromVS = "None";
					}

					if (editMOList[i].DispquanEnabled === true && editMOList[i].Dispquan === "") {
						editMOList[i].DispquanVS = "Error";
						errorFlag = true;
					} else {
						editMOList[i].DispquanVS = "None";
					}

					if (editMOList[i].DoseEnabled === true && editMOList[i].Dose === "") {
						editMOList[i].DoseVS = "Error";
						errorFlag = true;
					} else {
						editMOList[i].DoseVS = "None";
					}

					if (editMOList[i].BolusDose === false) {
						if (editMOList[i].DurstrOutEnabled === true && editMOList[i].DurstrOut === "") {
							editMOList[i].DurstrOutVS = "Error";
							errorFlag = true;
						} else {
							editMOList[i].DurstrOutVS = "None";
						}

						if (editMOList[i].DurstruEnabled === true && editMOList[i].Durstru === "") {
							editMOList[i].DurstruVS = "Error";
							errorFlag = true;
						} else {
							editMOList[i].DurstruVS = "None";
						}
					} else {
						// skip flowrate
						editMOList[i].DurstrOutVS = "None";
						editMOList[i].DurstruVS = "None";
					}

					// start comment #issue no.251
					// if (editMOList[i].OrdurEnabled === true &&
					// 	editMOList[i].Ordur === "" &&
					// 	editMOList[i].Orduru !== "") {
					// 	editMOList[i].OrdurVS = "Error";
					// 	errorFlag = true;
					// } else {
					// 	editMOList[i].OrdurVS = "None";
					// }
					// end comment #issue no.251

					if (editMOList[i].OrduruEnabled === true &&
						editMOList[i].Orduru === "" &&
						editMOList[i].Ordur !== "") {
						editMOList[i].OrduruVS = "Error";
						errorFlag = true;
					} else {
						editMOList[i].OrduruVS = "None";
					}

				}
				// if ((editMOList[i].Moprn ||
				// 		(editMOList[i].CycleCode === "DOC" && editMOList[i].CpoeType.trim().toUpperCase() !== this._sIVFluid)) &&
				// 	editMOList[i].Prncstx === "") {
				if (editMOList[i].Moprn && editMOList[i].Prncstx === "") {
					editMOList[i].PrncstxVS = "Error";
					errorFlag = true;
				} else {
					editMOList[i].PrncstxVS = "None";
				}
			}
			return errorFlag;
		},

		onAddMultipleMO: function(onCancelDialog) {
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			var oneDayList = reviewModel.orderListOneDay;
			var continueList = reviewModel.orderListContinuous;
			var maxMO = reviewModel.maxItemNo.maxMO;
			var editMOList = reviewModel.editMOList;
			var errorFlag = false;
			var bFlagShowDuration = true;
			var i = 0;
			var editMO = {};
			var oRootView = this.getOrderReviewHomeRootView();

			errorFlag = this.validateBeforeAdd(editMOList);

			if (errorFlag) {
				reviewModel.editMOList = editMOList;
				//jsonmodel.setProperty("/reviewModel", reviewModel);
				jsonmodel.refresh();
				return;
			}
			var oNewStartDate = null;
			var oNewEndDate = null;
			if (reviewModel.sectionMode !== "EDIT") {
				for (i = 0; i < editMOList.length; i++) {
					if (jsonmodel.getProperty("/medReconcileMode") && reviewModel.sectionType === "Import" && !editMOList[i].Select) {
						continue;
					}
					maxMO = maxMO + 1;
					// if (this.formatter.convertABAPFlagToBoolean(editMOList[i].ExtDrug) && editMOList[i].Dose === "") {
					// 	editMOList[i].DoseUnit = "";
					// 	editMOList[i].DoseUnitDesc = "";
					// 	editMOList[i].Agentid = "";
					// 	editMOList[i].Aprouid = "";
					// 	editMOList[i].Route = "";
					// 	editMOList[i].RouteDesc = "";
					// }
					editMO = {};
					editMO = this.moCreateTextforDisplayTree(editMOList[i], editMOList[i].InfusionItem, bFlagShowDuration); // never used editMO

					editMOList[i].CreateDate = new Date();
					editMOList[i].CreateTime = this.formatter.formatTimeObjToStrNoSecond(editMOList[i].CreateDate.getTime(), false);
					editMOList[i].date = this.formatter.convertDateToThaiFormat(editMOList[i].CreateDate);
					editMOList[i].time = editMOList[i].CreateTime;
					editMOList[i].editingFlag = false;
					editMOList[i].DocordStatus = "I";
					editMOList[i].IsNew = true;
					editMOList[i].ItemNo = maxMO + "";
					// if (editMOList[i].Prncstx) {
					// 	if (editMOList[i].PrncstxLtx) {
					// 		editMOList[i].PrncstxLtx = editMOList[i].PrncstxLtx.substring(editMOList[i].Prncstx.length, editMOList[i].PrncstxLtx.length);
					// 		editMOList[i].PrncstxLtx = editMOList[i].Prncstx + editMOList[i].PrncstxLtx;
					// 	} else {
					// 		editMOList[i].PrncstxLtx = editMOList[i].Prncstx;
					// 	}
					// }
					if (editMOList[i].Prncstx && editMOList[i].PrncstxLtx) {
						// editMOList[i].PrncstxLtx = editMOList[i].PrncstxLtx.substring(editMOList[i].Prncstx.length, editMOList[i].PrncstxLtx.length);
						// editMOList[i].PrncstxLtx = editMOList[i].Prncstx + editMOList[i].PrncstxLtx;
						if (editMOList[i].PrncstxLtx.length > 80 || editMOList[i].PrncstxLtx.indexOf("\n") > -1) {
							editMOList[i].PrncstxLtx = editMOList[i].PrncstxLtx.substring(editMOList[i].Prncstx.length, editMOList[i].PrncstxLtx.length);
							editMOList[i].PrncstxLtx = editMOList[i].Prncstx + editMOList[i].PrncstxLtx;
						} else {
							editMOList[i].PrncstxLtx = editMOList[i].Prncstx;
						}
					} else {
						editMOList[i].PrncstxLtx = editMOList[i].Prncstx;
					}
					editMOList[i].DischargeOrd = "";
					editMOList[i].DocordType = "DOC";
					oNewStartDate = null;
					oNewEndDate = null;
					if (editMOList[i].Orduru === "DOS") {
						oNewStartDate = this.formatter.formatDatefromDateTime(editMOList[i].DateFrom, editMOList[i].TimeFrom);
						oNewEndDate = this.formatter.formatDatefromDateTime(editMOList[i].DateTo, editMOList[i].TimeTo);
					} else {
						oNewStartDate = editMOList[i].DateFrom;
						oNewEndDate = editMOList[i].DateTo;
					}
					if (jsonmodel.getProperty("/dischargeMode")) {
						editMOList[i].DocordType = "DIS";
						editMOList[i].DischargeOrd = "X";
						editMOList[i].ContinuousOrd = false;
					} else if (this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
						editMOList[i].DocordType = "PMR";
						editMOList[i].ContinuousOrd = true;
					} else if (jsonmodel.getProperty("/medReconcileMode")) {
						editMOList[i].DocordType = "DMR";
						editMOList[i].ContinuousOrd = this.formatter.isContinuousMO(editMOList[i].Orduru, editMOList[i].Ordur, oNewStartDate,
							oNewEndDate);
					} else if (jsonmodel.getProperty("/reviewOrderMode")) {
						editMOList[i].DocordType = "REV";
						// editMOList[i].ContinuousOrd = true;
						editMOList[i].ContinuousOrd = this.formatter.isContinuousMO(editMOList[i].Orduru, editMOList[i].Ordur, oNewStartDate,
							oNewEndDate);
					} else {
						// start add issue #251
						if (editMOList[i].Ordur === "") {
							editMOList[i].Orduru = "";
						}
						// end add issue #251
						editMOList[i].ContinuousOrd = this.formatter.isContinuousMO(editMOList[i].Orduru, editMOList[i].Ordur, oNewStartDate,
							oNewEndDate);
					}
					if (!editMOList[i].ContinuousOrd || editMOList[i].Motypid === "45") {
						oneDayList.unshift(editMOList[i]);
					} else {
						continueList.unshift(editMOList[i]);
					}
				}

				continueList = this.sortOrder(continueList);
				oneDayList = this.sortOrder(oneDayList);

				reviewModel.orderListOneDay = oneDayList;
				reviewModel.orderListContinuous = continueList;
				reviewModel.maxItemNo.maxMO = maxMO;
				reviewModel.editMOList = [];

				//jsonmodel.setProperty("/reviewModel", reviewModel);
				if (reviewModel.sectionMode === "DISCHARGE") {
					this.show5050Pane();
					this.byId("sIdLayout").setSelectedKey("middle");
				}
				jsonmodel.refresh();
				if (jsonmodel.getProperty("/reviewOrderMode")) {
					oRootView.byId("sIdNewOrderBtn").setPressed(false);
				}
				this.fnClearMassData();
				if (!onCancelDialog) {
					this.clearAllSections();
					this.fnClearDataWhenDiscard();
				}
				if (typeof onCancelDialog === "object") {
					this.fnClearDataWhenDiscard();
				}

			} else {
				// for (i = 0; i < oneDayList.length; i++) { // back to use this because edit as new and end off
				for (i = oneDayList.length - 1; i >= 0; i--) { // loop from bottom cause in case delete index not wrong
					var matchedMO = jQuery.grep(editMOList, function(data) {
						if (data.ItemNo === oneDayList[i].ItemNo && data.type === oneDayList[i].type) {
							return data.ItemNo;
						}
					});
					if (matchedMO.length > 0) {
						if (matchedMO[0].Meordid && matchedMO[0].Mosid && matchedMO[0].Mosid === "200") {
							oneDayList[i].editingFlag = false;
							this.setOrderOff(oneDayList[i], true);
							editMO = {};
							// editMO = matchedMO[0];
							editMO = $.extend({}, matchedMO[0]);
							maxMO = maxMO + 1;
							editMO.ItemNo = maxMO + "";
							editMO = this.moCreateTextforDisplayTree(editMO, editMO.InfusionItem, bFlagShowDuration);
							this.checkDirtyToClearCDS(oneDayList[i], editMO);
							editMO.editingFlag = false;
							editMO.IsNew = true;
							editMO.CreateDate = new Date();
							editMO.CreateTime = this.formatter.formatTimeObjToStrNoSecond(editMO.CreateDate.getTime(), false);
							editMO.date = this.formatter.convertDateToThaiFormat(editMO.CreateDate);
							editMO.time = editMO.CreateTime;
							editMO.activeDays = "";
							editMO.DrugActDate = null;
							// if (editMO.Prncstx) {
							// 	if (editMO.PrncstxLtx) {
							// 		editMO.PrncstxLtx = editMO.PrncstxLtx.substring(editMO.Prncstx.length, editMO.PrncstxLtx.length);
							// 		editMO.PrncstxLtx = editMO.Prncstx + editMO.PrncstxLtx;
							// 	} else {
							// 		editMO.PrncstxLtx = editMO.Prncstx;
							// 	}
							// }
							if (editMO.Prncstx && editMO.PrncstxLtx) {
								// editMO.PrncstxLtx = editMO.PrncstxLtx.substring(editMO.Prncstx.length, editMO.PrncstxLtx.length);
								// editMO.PrncstxLtx = editMO.Prncstx + editMO.PrncstxLtx;
								if (editMO.PrncstxLtx.length > 80 || editMO.PrncstxLtx.indexOf("\n") > -1) {
									editMO.PrncstxLtx = editMO.PrncstxLtx.substring(editMO.Prncstx.length, editMO.PrncstxLtx.length);
									editMO.PrncstxLtx = editMO.Prncstx + editMO.PrncstxLtx;
								} else {
									editMO.PrncstxLtx = editMO.Prncstx;
								}
							} else {
								editMO.PrncstxLtx = editMO.Prncstx;
							}
							editMO.DocordType = "DOC";
							editMO.DischargeOrd = "";
							oNewStartDate = null;
							oNewEndDate = null;
							if (editMO.Orduru === "DOS") {
								oNewStartDate = this.formatter.formatDatefromDateTime(editMO.DateFrom, editMO.TimeFrom);
								oNewEndDate = this.formatter.formatDatefromDateTime(editMO.DateTo, editMO.TimeTo);
							} else {
								oNewStartDate = editMO.DateFrom;
								oNewEndDate = editMO.DateTo;
							}
							if (jsonmodel.getProperty("/dischargeMode")) {
								editMO.DocordType = "DIS";
								editMO.DischargeOrd = "X";
								editMO.ContinuousOrd = false;
							} else if (this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
								editMO.DocordType = "PMR";
								editMO.ContinuousOrd = true;
							} else if (jsonmodel.getProperty("/medReconcileMode")) {
								editMO.DocordType = "DMR";
								editMO.ContinuousOrd = this.formatter.isContinuousMO(editMO.Orduru, editMO.Ordur, oNewStartDate, oNewEndDate);
							} else if (jsonmodel.getProperty("/reviewOrderMode")) {
								editMO.DocordType = "REV";
								// editMO.ContinuousOrd = true;
								editMO.ContinuousOrd = this.formatter.isContinuousMO(editMO.Orduru, editMO.Ordur, oNewStartDate, oNewEndDate);
							} else {
								// start add issue #251
								if (editMO.Ordur === "") {
									editMO.Orduru = "";
								}
								// end add issue #251
								editMO.ContinuousOrd = this.formatter.isContinuousMO(editMO.Orduru, editMO.Ordur, oNewStartDate, oNewEndDate);
							}
							editMO.issueBy = loggedOnUser.Name;
							editMO.Meordid = "";
							editMO.DocordStatus = "I";
							if (!editMO.ContinuousOrd || editMO.Motypid === "45") {
								oneDayList.push(editMO);
							} else {
								continueList.push(editMO);
							}
						} else {
							editMO = {};
							// editMO = matchedMO[0];
							editMO = $.extend({}, matchedMO[0]);
							editMO = this.moCreateTextforDisplayTree(editMO, editMO.InfusionItem, bFlagShowDuration);
							this.checkDirtyToClearCDS(oneDayList[i], editMO);
							oneDayList[i] = editMO;
							oneDayList[i].editingFlag = false;
							oneDayList[i].IsNew = true;
							oneDayList[i].CreateDate = new Date();
							oneDayList[i].CreateTime = this.formatter.formatTimeObjToStrNoSecond(oneDayList[i].CreateDate.getTime(), false);
							oneDayList[i].date = this.formatter.convertDateToThaiFormat(oneDayList[i].CreateDate);
							oneDayList[i].time = oneDayList[i].CreateTime;
							// if (oneDayList[i].Prncstx) {
							// 	if (oneDayList[i].PrncstxLtx) {
							// 		oneDayList[i].PrncstxLtx = oneDayList[i].PrncstxLtx.substring(oneDayList[i].Prncstx.length, oneDayList[i].PrncstxLtx.length);
							// 		oneDayList[i].PrncstxLtx = oneDayList[i].Prncstx + oneDayList[i].PrncstxLtx;
							// 	} else {
							// 		oneDayList[i].PrncstxLtx = oneDayList[i].Prncstx;
							// 	}
							// }
							if (oneDayList[i].Prncstx && oneDayList[i].PrncstxLtx) {
								if (oneDayList[i].PrncstxLtx.length > 80 || oneDayList[i].PrncstxLtx.indexOf("\n") > -1) {
									oneDayList[i].PrncstxLtx = oneDayList[i].PrncstxLtx.substring(oneDayList[i].Prncstx.length, oneDayList[i].PrncstxLtx.length);
									oneDayList[i].PrncstxLtx = oneDayList[i].Prncstx + oneDayList[i].PrncstxLtx;
								} else {
									oneDayList[i].PrncstxLtx = oneDayList[i].Prncstx;
								}
							} else {
								oneDayList[i].PrncstxLtx = oneDayList[i].Prncstx;
							}
							oneDayList[i].DocordType = "DOC";
							oneDayList[i].DischargeOrd = "";
							if (oneDayList[i].Orduru === "DOS") {
								oNewStartDate = this.formatter.formatDatefromDateTime(oneDayList[i].DateFrom, oneDayList[i].TimeFrom);
								oNewEndDate = this.formatter.formatDatefromDateTime(oneDayList[i].DateTo, oneDayList[i].TimeTo);
							} else {
								oNewStartDate = oneDayList[i].DateFrom;
								oNewEndDate = oneDayList[i].DateTo;
							}
							if (jsonmodel.getProperty("/dischargeMode")) {
								oneDayList[i].DocordType = "DIS";
								oneDayList[i].DischargeOrd = "X";
							} else if (this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
								oneDayList[i].DocordType = "PMR";
							} else if (jsonmodel.getProperty("/medReconcileMode")) {
								oneDayList[i].DocordType = "DMR";
							} else if (jsonmodel.getProperty("/reviewOrderMode")) {
								oneDayList[i].DocordType = "REV";
								// editMO.DocordType = "REV";
								// editMO.ContinuousOrd = true;
							} else {
								editMO.ContinuousOrd = this.formatter.isContinuousMO(editMO.Orduru, editMO.Ordur, oNewStartDate, oNewEndDate);
							}
							oneDayList[i].issueBy = loggedOnUser.Name;
							if (oneDayList[i].Meordid !== "") {
								oneDayList[i].DocordStatus = "U";
							}
							if (oneDayList[i].DischargeOrd === "" && jsonmodel.getProperty("/patientDetail").MODE === "") {
								if ((oneDayList[i].ContinuousOrd !== this.formatter.isContinuousMO(oneDayList[i].Orduru, oneDayList[i].Ordur, oNewStartDate,
										oNewEndDate)) ||
									oneDayList[i].ContinuousOrd) { //Move from Oneday List To Continuous List
									oneDayList[i].ContinuousOrd = true;
									matchedMO[0].ContinuousOrd = true;
									continueList.push(oneDayList[i]);
									oneDayList.splice(i, 1);
								}
							} else {
								// incase discharge
								oneDayList[i].ContinuousOrd = false;
								matchedMO[0].ContinuousOrd = false;
							}
							jsonmodel.refresh();
						}
					}
				}

				// for (i = 0; i < continueList.length; i++) { // back to use this because edit as new and end off
				for (i = continueList.length - 1; i >= 0; i--) { // loop from bottom cause in case delete index not wrong
					var matchedMO = jQuery.grep(editMOList, function(data) {
						if (data.ItemNo === continueList[i].ItemNo && data.type === continueList[i].type) {
							return data.ItemNo;
						}
					});
					if (matchedMO.length > 0) {
						if (matchedMO[0].Meordid && matchedMO[0].Mosid && matchedMO[0].Mosid === "200") {
							continueList[i].editingFlag = false;
							editMO = {};
							// editMO = matchedMO[0];
							editMO = $.extend({}, matchedMO[0]);
							this.setOrderOff(continueList[i], true);
							maxMO = maxMO + 1;
							editMO.ItemNo = maxMO + "";
							editMO = this.moCreateTextforDisplayTree(editMO, editMO.InfusionItem, bFlagShowDuration);
							this.checkDirtyToClearCDS(continueList[i], editMO);
							editMO.editingFlag = false;
							editMO.IsNew = true;
							editMO.CreateDate = new Date();
							editMO.CreateTime = this.formatter.formatTimeObjToStrNoSecond(editMO.CreateDate.getTime(), false);
							editMO.date = this.formatter.convertDateToThaiFormat(editMO.CreateDate);
							editMO.time = editMO.CreateTime;
							editMO.activeDays = "";
							editMO.DrugActDate = null;
							// if (editMO.Prncstx) {
							// 	if (editMO.PrncstxLtx) {
							// 		editMO.PrncstxLtx = editMO.PrncstxLtx.substring(editMO.Prncstx.length, editMO.PrncstxLtx.length);
							// 		editMO.PrncstxLtx = editMO.Prncstx + editMO.PrncstxLtx;
							// 	} else {
							// 		editMO.PrncstxLtx = editMO.Prncstx;
							// 	}
							// }
							if (editMO.Prncstx && editMO.PrncstxLtx) {
								// editMO.PrncstxLtx = editMO.PrncstxLtx.substring(editMO.Prncstx.length, editMO.PrncstxLtx.length);
								// editMO.PrncstxLtx = editMO.Prncstx + editMO.PrncstxLtx;
								if (editMO.PrncstxLtx.length > 80 || editMO.PrncstxLtx.indexOf("\n") > -1) {
									editMO.PrncstxLtx = editMO.PrncstxLtx.substring(editMO.Prncstx.length, editMO.PrncstxLtx.length);
									editMO.PrncstxLtx = editMO.Prncstx + editMO.PrncstxLtx;
								} else {
									editMO.PrncstxLtx = editMO.Prncstx;
								}
							} else {
								editMO.PrncstxLtx = editMO.Prncstx;
							}
							editMO.DocordType = "DOC";
							oNewStartDate = null;
							oNewEndDate = null;
							if (editMO.Orduru === "DOS") {
								oNewStartDate = this.formatter.formatDatefromDateTime(editMO.DateFrom, editMO.TimeFrom);
								oNewEndDate = this.formatter.formatDatefromDateTime(editMO.DateTo, editMO.TimeTo);
							} else {
								oNewStartDate = editMO.DateFrom;
								oNewEndDate = editMO.DateTo;
							}
							if (this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
								editMO.DocordType = "PMR";
								editMO.ContinuousOrd = true;
							} else if (jsonmodel.getProperty("/medReconcileMode")) {
								editMO.DocordType = "DMR";
								editMO.ContinuousOrd = this.formatter.isContinuousMO(editMO.Orduru, editMO.Ordur, oNewStartDate, oNewEndDate);
							} else if (jsonmodel.getProperty("/reviewOrderMode")) {
								editMO.DocordType = "REV";
								// editMO.ContinuousOrd = true;
								editMO.ContinuousOrd = this.formatter.isContinuousMO(editMO.Orduru, editMO.Ordur, oNewStartDate, oNewEndDate);
							} else {
								// start add issue #251
								if (editMO.Ordur === "") {
									editMO.Orduru = "";
								}
								// end add issue #251
								editMO.ContinuousOrd = this.formatter.isContinuousMO(editMO.Orduru, editMO.Ordur, oNewStartDate, oNewEndDate);
							}
							editMO.issueBy = loggedOnUser.Name;
							editMO.Meordid = "";
							editMO.DocordStatus = "I";
							if (!editMO.ContinuousOrd || editMO.Motypid === "45") {
								oneDayList.push(editMO);
							} else {
								continueList.push(editMO);
							}
						} else {
							editMO = {};
							// editMO = matchedMO[0];
							editMO = $.extend({}, matchedMO[0]);
							editMO = this.moCreateTextforDisplayTree(editMO, editMO.InfusionItem, bFlagShowDuration);
							this.checkDirtyToClearCDS(continueList[i], editMO);
							continueList[i] = editMO;
							continueList[i].editingFlag = false;
							continueList[i].IsNew = true;
							continueList[i].CreateDate = new Date();
							continueList[i].CreateTime = this.formatter.formatTimeObjToStrNoSecond(continueList[i].CreateDate.getTime(), false);
							continueList[i].date = this.formatter.convertDateToThaiFormat(continueList[i].CreateDate);
							continueList[i].time = continueList[i].CreateTime;
							// if (continueList[i].Prncstx) {
							// 	if (continueList[i].PrncstxLtx) {
							// 		continueList[i].PrncstxLtx = continueList[i].PrncstxLtx.substring(continueList[i].Prncstx.length, continueList[i].PrncstxLtx.length);
							// 		continueList[i].PrncstxLtx = continueList[i].Prncstx + continueList[i].PrncstxLtx;
							// 	} else {
							// 		continueList[i].PrncstxLtx = continueList[i].Prncstx;
							// 	}
							// }
							if (continueList[i].Prncstx && continueList[i].PrncstxLtx) {
								// continueList[i].PrncstxLtx = continueList[i].PrncstxLtx.substring(continueList[i].Prncstx.length, continueList[i].PrncstxLtx.length);
								// continueList[i].PrncstxLtx = continueList[i].Prncstx + continueList[i].PrncstxLtx;
								if (continueList[i].PrncstxLtx.length > 80 || continueList[i].PrncstxLtx.indexOf("\n") > -1) {
									continueList[i].PrncstxLtx = continueList[i].PrncstxLtx.substring(continueList[i].Prncstx.length, continueList[i].PrncstxLtx.length);
									continueList[i].PrncstxLtx = continueList[i].Prncstx + continueList[i].PrncstxLtx;
								} else {
									continueList[i].PrncstxLtx = continueList[i].Prncstx;
								}
							} else {
								continueList[i].PrncstxLtx = continueList[i].Prncstx;
							}
							continueList[i].DocordType = "DOC";
							if (this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
								continueList[i].DocordType = "PMR";
							} else if (jsonmodel.getProperty("/medReconcileMode")) {
								continueList[i].DocordType = "DMR";
							} else if (jsonmodel.getProperty("/reviewOrderMode")) {
								continueList[i].DocordType = "REV";
							}
							continueList[i].issueBy = loggedOnUser.Name;
							if (continueList[i].Meordid !== "") {
								continueList[i].DocordStatus = "U";
							}
							oNewStartDate = null;
							oNewEndDate = null;
							if (continueList[i].Orduru === "DOS") {
								oNewStartDate = this.formatter.formatDatefromDateTime(continueList[i].DateFrom, continueList[i].TimeFrom);
								oNewEndDate = this.formatter.formatDatefromDateTime(continueList[i].DateTo, continueList[i].TimeTo);
							} else {
								oNewStartDate = continueList[i].DateFrom;
								oNewEndDate = continueList[i].DateTo;
							}
							if (jsonmodel.getProperty("/patientDetail").MODE === "") {
								if ((continueList[i].ContinuousOrd !== this.formatter.isContinuousMO(continueList[i].Orduru, continueList[i].Ordur,
											oNewStartDate, oNewEndDate) ||
										!continueList[i].ContinuousOrd)) { //Move from Con List To Oneday List
									continueList[i].ContinuousOrd = false;
									oneDayList.push(continueList[i]);
									continueList.splice(i, 1);
								}
							}
						}
					}
				}
				continueList = this.sortOrder(continueList);
				oneDayList = this.sortOrder(oneDayList);

				// add cause change logic to edit and off old order
				reviewModel.orderListOneDay = oneDayList;
				reviewModel.orderListContinuous = continueList;
				reviewModel.maxItemNo.maxMO = maxMO;
				// end add cause change logic to edit and off old order

				reviewModel.editMOList = [];
				//jsonmodel.setProperty("/reviewModel", reviewModel);
				jsonmodel.refresh();
				this.fnClearMassData();
				if (jsonmodel.getProperty("/reviewOrderMode")) {
					oRootView.byId("sIdNewOrderBtn").setPressed(false);
				}

				if (!onCancelDialog) {
					this.clearAllSections();
					this.fnClearDataWhenDiscard();
				}
				if (typeof onCancelDialog === "object") {
					this.fnClearDataWhenDiscard();
				}
			}

			this.fillBGColor();
		},
		onAddMultiplePO: function(onCancelDialog) {
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			var oneDayList = reviewModel.orderListOneDay;
			var continueList = reviewModel.orderListContinuous;
			var editPOList = reviewModel.editPOList;
			var maxPO = reviewModel.maxItemNo.maxPO;
			var oCurrentDate = new Date();
			oCurrentDate.setHours(0, 0, 0, 0);
			var oPerformDate = null;
			var i = 0;
			var oParent = this.getOrderReviewHomeRootView();
			var sText = "";
			if (reviewModel.sectionMode !== "EDIT") {
				for (i = 0; i < editPOList.length; i++) {
					maxPO = maxPO + 1;
					editPOList[i].CreateDate = new Date();
					editPOList[i].CreateTime = this.formatter.formatTimeObjToStrNoSecond(editPOList[i].CreateDate.getTime(), false);
					editPOList[i].date = this.formatter.convertDateToThaiFormat(editPOList[i].CreateDate);
					editPOList[i].time = editPOList[i].CreateTime;
					editPOList[i].editingFlag = false;
					editPOList[i].DocordStatus = "I";
					editPOList[i].IsNew = true;
					editPOList[i].ItemNo = maxPO + "";
					editPOList[i].Subtitle = "";
					oPerformDate = new Date(editPOList[i].PerformDate);
					oPerformDate.setHours(0, 0, 0, 0);
					if (oPerformDate && oPerformDate > oCurrentDate) {
						editPOList[i].Subtitle = "Perform on " + this.formatter.convertDateToThaiFormat(editPOList[i].PerformDate);
					}
					sText = "";
					if (editPOList[i].Priority > 0) {
						if (editPOList[i].Subtitle) {
							editPOList[i].Subtitle += " - ";
						}
						if (editPOList[i].Priority === 1) {
							// stat
							sText = this.getResourceBundle().getText("cbCommentSTAT");
							editPOList[i].Subtitle += sText;
						} else if (editPOList[i].Priority === 2) {
							// emergency
							sText = this.getResourceBundle().getText("cbCommentEmergency");
							editPOList[i].Subtitle += sText;
						}
					}
					if (editPOList[i].Comment) {
						editPOList[i].Subtitle = (editPOList[i].Subtitle) ? editPOList[i].Subtitle.concat(" - ") : editPOList[i].Subtitle.concat("");
						editPOList[i].Subtitle = editPOList[i].Subtitle + editPOList[i].Comment;
					}
					editPOList[i].DischargeOrd = "";
					editPOList[i].DocordType = "DOC";
					if (jsonmodel.getProperty("/dischargeMode")) {
						editPOList[i].DischargeOrd = "X";
						editPOList[i].ContinuousOrd = false;
						editPOList[i].DocordType = "DIS";
					} else if (this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
						editPOList[i].DocordType = "PMR";
					} else if (jsonmodel.getProperty("/medReconcileMode")) {
						editPOList[i].DocordType = "DMR";
					} else if (jsonmodel.getProperty("/reviewOrderMode")) {
						editPOList[i].DocordType = "REV";
					}

					if (!editPOList[i].ContinuousOrd) {
						oneDayList.unshift(editPOList[i]);
					} else {
						continueList.unshift(editPOList[i]);
					}
				}

				continueList = this.sortOrder(continueList);
				oneDayList = this.sortOrder(oneDayList);

				reviewModel.orderListOneDay = oneDayList;
				reviewModel.orderListContinuous = continueList;
				reviewModel.maxItemNo.maxPO = maxPO;
				reviewModel.editPOList = [];

				//jsonmodel.setProperty("/reviewModel", reviewModel);
				jsonmodel.refresh();
				this.fnClearMassData();
				if (!onCancelDialog) {
					this.clearAllSections();
					this.fnClearDataWhenDiscard();
				}
				if (typeof onCancelDialog === "object") {
					this.fnClearDataWhenDiscard();
				}

			} else {
				var editPO = {};
				// for (var i = 0; i < oneDayList.length; i++) {
				for (i = oneDayList.length - 1; i >= 0; i--) { // loop from bottom cause in case delete index not wrong
					var matchedPO = jQuery.grep(editPOList, function(data) {
						if (data.ItemNo === oneDayList[i].ItemNo && data.type === oneDayList[i].type) {
							return data.ItemNo;
						}
					});

					if (matchedPO.length > 0) {
						// if (matchedPO[0].PorderId && matchedPO[0].PorderStatus === "REL") {
						if (matchedPO[0].PorderId && (matchedPO[0].PorderStatus === "REL" || matchedPO[0].PorderStatus === "CON")) {
							oneDayList[i].editingFlag = false;
							editPO = {};
							// editPO = matchedPO[0];
							editPO = $.extend({}, matchedPO[0]);
							this.setOrderOff(oneDayList[i], true);
							maxPO = maxPO + 1;
							editPO.ItemNo = maxPO + "";
							editPO.editingFlag = false;
							editPO.IsNew = true;
							editPO.PorderId = "";
							editPO.CreateDate = new Date();
							editPO.CreateTime = this.formatter.formatTimeObjToStrNoSecond(editPO.CreateDate.getTime(), false);
							editPO.date = this.formatter.convertDateToThaiFormat(editPO.CreateDate);
							editPO.time = editPO.CreateTime;
							editPO.issueBy = loggedOnUser.Name;
							editPO.Subtitle = "";
							oPerformDate = new Date(editPO.PerformDate);
							oPerformDate.setHours(0, 0, 0, 0);
							if (oPerformDate && oPerformDate > oCurrentDate) {
								editPO.Subtitle = "Perform on " + this.formatter.convertDateToThaiFormat(editPO.PerformDate);
							}
							sText = "";
							if (editPO.Priority > 0) {
								if (editPO.Subtitle) {
									editPO.Subtitle += " - ";
								}
								if (editPO.Priority === 1) {
									// stat
									sText = this.getResourceBundle().getText("cbCommentSTAT");
									editPO.Subtitle += sText;
								} else if (editPO.Priority === 2) {
									// emergency
									sText = this.getResourceBundle().getText("cbCommentEmergency");
									editPO.Subtitle += sText;
								}
							}
							if (editPO.Comment) {
								editPO.Subtitle = (editPO.Subtitle) ? editPO.Subtitle.concat(" - ") : editPO.Subtitle.concat("");
								editPO.Subtitle = editPO.Subtitle + editPO.Comment;
							}
							editPO.DocordType = "DOC";
							editPO.DischargeOrd = "";
							if (jsonmodel.getProperty("/dischargeMode")) {
								editPO.DischargeOrd = "X";
								editPO.DocordType = "DIS";
							} else if (jsonmodel.getProperty("/reviewOrderMode")) {
								editPO.DocordType = "REV";
							}
							// if (!jsonmodel.getProperty("/reviewOrderMode")) {
							if (!jsonmodel.getProperty("/dischargeMode")) {
								if (editPO.ContinuousOrd || editPO.Ordur === "" || this.formatter.isContinuousPO("TAG", editPO.Ordur)) { //Move from Oneday List To Continuous List
									editPO.ContinuousOrd = true;
									// continueList.unshift(editPO);
									continueList.push(editPO);
								} /* start zatosabap04 */
								else {
									editPO.ContinuousOrd = false;
									// oneDayList.unshift(editPO);
									oneDayList.push(editPO);
								} /* end zatosabap04 */
							} else {
								editPO.ContinuousOrd = false;
								// oneDayList.unshift(editPO);
								oneDayList.push(editPO);
							}
							// }
						} else {
							editPO = {};
							// editPO = matchedPO[0];
							editPO = $.extend({}, matchedPO[0]);
							oneDayList[i] = editPO;
							oneDayList[i].editingFlag = false;
							oneDayList[i].IsNew = true;
							oneDayList[i].CreateDate = new Date();
							oneDayList[i].CreateTime = this.formatter.formatTimeObjToStrNoSecond(oneDayList[i].CreateDate.getTime(), false);
							oneDayList[i].date = this.formatter.convertDateToThaiFormat(oneDayList[i].CreateDate);
							oneDayList[i].time = oneDayList[i].CreateTime;
							// oneDayList[i].issueBy = loggedOnUser.FullName;
							oneDayList[i].issueBy = loggedOnUser.Name;
							oneDayList[i].Subtitle = "";
							oPerformDate = new Date(oneDayList[i].PerformDate);
							oPerformDate.setHours(0, 0, 0, 0);
							if (oPerformDate && oPerformDate > oCurrentDate) {
								oneDayList[i].Subtitle = "Perform on " + this.formatter.convertDateToThaiFormat(oneDayList[i].PerformDate);
							}
							sText = "";
							if (oneDayList[i].Priority > 0) {
								if (oneDayList[i].Subtitle) {
									oneDayList[i].Subtitle += " - ";
								}
								if (oneDayList[i].Priority === 1) {
									// stat
									sText = this.getResourceBundle().getText("cbCommentSTAT");
									oneDayList[i].Subtitle += sText;
								} else if (oneDayList[i].Priority === 2) {
									// emergency
									sText = this.getResourceBundle().getText("cbCommentEmergency");
									oneDayList[i].Subtitle += sText;
								}
							}
							if (oneDayList[i].Comment) {
								oneDayList[i].Subtitle = (oneDayList[i].Subtitle) ? oneDayList[i].Subtitle.concat(" - ") : oneDayList[i].Subtitle.concat("");
								oneDayList[i].Subtitle = oneDayList[i].Subtitle + oneDayList[i].Comment;
							}
							if (oneDayList[i].PorderId !== "") {
								oneDayList[i].DocordStatus = "U";
							}
							oneDayList[i].DocordType = "DOC";
							oneDayList[i].DischargeOrd = "";
							if (jsonmodel.getProperty("/dischargeMode")) {
								oneDayList[i].DischargeOrd = "X";
								oneDayList[i].DocordType = "DIS";
							} else if (jsonmodel.getProperty("/reviewOrderMode")) {
								oneDayList[i].DocordType = "REV";
							}
							// if (!jsonmodel.getProperty("/reviewOrderMode")) {
							if (!jsonmodel.getProperty("/dischargeMode") &&
								(oneDayList[i].ContinuousOrd || oneDayList[i].Ordur === "" || this.formatter.isContinuousPO("TAG", oneDayList[i].Ordur))) {
								oneDayList[i].ContinuousOrd = true;
								continueList.push(oneDayList[i]);
								oneDayList.splice(i, 1);
								// }
							} else {
								oneDayList[i].ContinuousOrd = false;
							}
							// }

						}

					}
				}

				// for (i = 0; i < continueList.length; i++) {
				for (i = continueList.length - 1; i >= 0; i--) { // loop from bottom cause in case delete index not wrong
					matchedPO = jQuery.grep(editPOList, function(data) {
						if (data.ItemNo === continueList[i].ItemNo && data.type === continueList[i].type) {
							return data.ItemNo;
						}
					});

					if (matchedPO.length > 0) {
						// if (matchedPO[0].PorderId && matchedPO[0].PorderStatus === "REL") {
						if (matchedPO[0].PorderId && (matchedPO[0].PorderStatus === "REL" || matchedPO[0].PorderStatus === "CON")) {
							continueList[i].editingFlag = false;
							editPO = {};
							// editPO = matchedPO[0];
							editPO = $.extend({}, matchedPO[0]);
							this.setOrderOff(continueList[i], true);
							maxPO = maxPO + 1;
							editPO.ItemNo = maxPO + "";
							editPO.editingFlag = false;
							editPO.IsNew = true;
							editPO.PorderId = "";
							editPO.CreateDate = new Date();
							editPO.CreateTime = this.formatter.formatTimeObjToStrNoSecond(editPO.CreateDate.getTime(), false);
							editPO.date = this.formatter.convertDateToThaiFormat(editPO.CreateDate);
							editPO.time = editPO.CreateTime;
							editPO.issueBy = loggedOnUser.Name;
							editPO.Subtitle = "";
							oPerformDate = new Date(editPO.PerformDate);
							oPerformDate.setHours(0, 0, 0, 0);
							if (oPerformDate && oPerformDate > oCurrentDate) {
								editPO.Subtitle = "Perform on " + this.formatter.convertDateToThaiFormat(editPO.PerformDate);
							}
							sText = "";
							if (editPO.Priority > 0) {
								if (editPO.Subtitle) {
									editPO.Subtitle += " - ";
								}
								if (editPO.Priority === 1) {
									// stat
									sText = this.getResourceBundle().getText("cbCommentSTAT");
									editPO.Subtitle += sText;
								} else if (editPO.Priority === 2) {
									// emergency
									sText = this.getResourceBundle().getText("cbCommentEmergency");
									editPO.Subtitle += sText;
								}
							}
							if (editPO.Comment) {
								editPO.Subtitle = (editPO.Subtitle) ? editPO.Subtitle.concat(" - ") : editPO.Subtitle.concat("");
								editPO.Subtitle = editPO.Subtitle + editPO.Comment;
							}
							if (editPO.PorderId !== "") {
								editPO.DocordStatus = "U";
							}
							editPO.DocordType = "DOC";
							editPO.DischargeOrd = "";
							if (jsonmodel.getProperty("/dischargeMode")) {
								editPO.DischargeOrd = "X";
								editPO.DocordType = "DIS";
							} else if (jsonmodel.getProperty("/reviewOrderMode")) {
								editPO.DocordType = "REV";
							}
							// if (!jsonmodel.getProperty("/reviewOrderMode")) {
							if (!jsonmodel.getProperty("/dischargeMode")) {
								if (!editPO.ContinuousOrd || (editPO.Ordur !== "" && !this.formatter.isContinuousPO("TAG", editPO.Ordur))) {
									editPO.ContinuousOrd = false;
									oneDayList.push(editPO);
								} else {
									editPO.ContinuousOrd = true;
									continueList.push(editPO);
								}
							} else {
								editPO.ContinuousOrd = false;
								oneDayList.push(editPO);
							}
							// } else {
							// 	editPO.ContinuousOrd = true;
							// 	continueList.push(editPO);
							// }
						} else {
							editPO = {};
							// editPO = matchedPO[0];
							editPO = $.extend({}, matchedPO[0]);
							continueList[i] = editPO;
							continueList[i].editingFlag = false;
							continueList[i].IsNew = true;
							continueList[i].CreateDate = new Date();
							continueList[i].CreateTime = this.formatter.formatTimeObjToStrNoSecond(continueList[i].CreateDate.getTime(), false);
							continueList[i].date = this.formatter.convertDateToThaiFormat(continueList[i].CreateDate);
							continueList[i].time = continueList[i].CreateTime;
							// continueList[i].issueBy = loggedOnUser.FullName;
							continueList[i].issueBy = loggedOnUser.Name;
							continueList[i].Subtitle = "";
							oPerformDate = new Date(continueList[i].PerformDate);
							oPerformDate.setHours(0, 0, 0, 0);
							if (oPerformDate && oPerformDate > oCurrentDate) {
								continueList[i].Subtitle = "Perform on " + this.formatter.convertDateToThaiFormat(continueList[i].PerformDate);
							}
							sText = "";
							if (continueList[i].Priority > 0) {
								if (continueList[i].Subtitle) {
									continueList[i].Subtitle += " - ";
								}
								if (continueList[i].Priority === 1) {
									// stat
									sText = this.getResourceBundle().getText("cbCommentSTAT");
									continueList[i].Subtitle += sText;
								} else if (continueList[i].Priority === 2) {
									// emergency
									sText = this.getResourceBundle().getText("cbCommentEmergency");
									continueList[i].Subtitle += sText;
								}
							}
							if (continueList[i].Comment) {
								continueList[i].Subtitle = (continueList[i].Subtitle) ? continueList[i].Subtitle.concat(" - ") : continueList[i].Subtitle.concat(
									"");
								continueList[i].Subtitle = continueList[i].Subtitle + continueList[i].Comment;
							}
							if (continueList[i].PorderId !== "") {
								continueList[i].DocordStatus = "U";
							}
							continueList[i].DocordType = "DOC";
							continueList[i].DischargeOrd = "";
							if (jsonmodel.getProperty("/dischargeMode")) {
								continueList[i].DischargeOrd = "X";
								continueList[i].DocordType = "DIS";
							} else if (jsonmodel.getProperty("/reviewOrderMode")) {
								continueList[i].DocordType = "REV";
							}
							// if (!jsonmodel.getProperty("/reviewOrderMode")) {
							if (!jsonmodel.getProperty("/dischargeMode")) {
								if (!continueList[i].ContinuousOrd || (continueList[i].Ordur !== "" && !this.formatter.isContinuousPO("TAG", continueList[i].Ordur))) { //Move from Oneday List To Continuous List
									continueList[i].ContinuousOrd = false;
									oneDayList.push(continueList[i]);
									continueList.splice(i, 1);
								}
							} else {
								oneDayList[i].ContinuousOrd = false;
							}
							// } else {
							// 	continueList[i].ContinuousOrd = true;
							// }
						}
					}
				}

				continueList = this.sortOrder(continueList);
				oneDayList = this.sortOrder(oneDayList);

				reviewModel.orderListOneDay = oneDayList;
				reviewModel.orderListContinuous = continueList;
				reviewModel.maxItemNo.maxPO = maxPO;
				reviewModel.editPOList = [];
				// jsonmodel.setProperty("/reviewModel", reviewModel);
				jsonmodel.refresh();
				this.fnClearMassData();
				if (!onCancelDialog) {
					this.clearAllSections();
					this.fnClearDataWhenDiscard();
				}
				if (typeof onCancelDialog === "object") {
					this.fnClearDataWhenDiscard();
				}
			}
			this.fillBGColor();
		},

		validateBeforeAddCO: function(aList) {
			// var oJSONModel = this.getModel("jsonmodel");
			var bIsFail = false;
			var day = 0;
			// var today = new Date();
			// today.setHours(0, 0, 0, 0);
			for (var i = 0; i < aList.length; i++) {
				day = 0;
				// validate co normal case
				if (parseInt(aList[i].Qty) <= 0) {
					bIsFail = true;
					aList[i].QtyVS = "Error";
					aList[i].QtyVSText = "Please enter valid quantity.";
				} else {
					aList[i].QtyVS = "None";
					aList[i].QtyVSText = "";
				}

				var newDate = aList[i].PerformDate;
				if (newDate === null) {
					bIsFail = true;
					aList[i].PerformDateVS = "Error";
					aList[i].PerformDateVSText = "Please enter valid date (Maximum is 365 days in advance).";
				}
				// else {
				// 	newDate.setHours(0, 0, 0, 0);
				// 	day = (newDate - today) / (1000 * 60 * 60 * 24);
				// }

				if (parseInt(day) > 365) {
					bIsFail = true;
					aList[i].PerformDateVS = "Error";
					aList[i].PerformDateVSText = "Please enter valid date (Maximum is 365 days in advance).";
				} else {
					aList[i].PerformDateVS = "None";
					aList[i].PerformDateVSText = "";
				}
			}
			return bIsFail;
		},

		onAddMultipleCO: function(onCancelDialog) {
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			var oneDayList = reviewModel.orderListOneDay;
			var editCOList = reviewModel.editCOList;
			var maxCO = reviewModel.maxItemNo.maxCO;
			var oCurrentDate = new Date();
			oCurrentDate.setHours(0, 0, 0, 0);
			var oPerformDate = null;
			var i = 0;

			var errorFlag = false;
			errorFlag = this.validateBeforeAddCO(editCOList);
			if (errorFlag) {
				reviewModel.editCOList = editCOList;
				jsonmodel.refresh();
				return;
			}
			var aCOListForCheck = [];
			var oCOGroup = {};
			var iPendingOff = 0;
			if (reviewModel.sectionMode !== "EDIT") {
				for (i = 0; i < editCOList.length; i++) {
					maxCO = maxCO + 1;
					editCOList[i].COText = "#####" + editCOList[i].ServiceText + "$$$$$";
					editCOList[i].CreateDate = new Date();
					editCOList[i].CreateTime = this.formatter.formatTimeObjToStrNoSecond(editCOList[i].CreateDate.getTime(), false);
					editCOList[i].date = this.formatter.convertDateToThaiFormat(editCOList[i].CreateDate);
					editCOList[i].time = editCOList[i].CreateTime;
					editCOList[i].editingFlag = false;
					editCOList[i].DocordStatus = "N";
					editCOList[i].IsNew = true;
					editCOList[i].ItemNo = maxCO + "";
					editCOList[i].Subtitle = "";
					oPerformDate = new Date(editCOList[i].PerformDate);
					oPerformDate.setHours(0, 0, 0, 0);
					if (oPerformDate && oPerformDate > oCurrentDate) {
						editCOList[i].Subtitle = "Perform on " + this.formatter.convertDateToThaiFormat(editCOList[i].PerformDate);
					}

					var sText = "";
					if (editCOList[i].Priority > 0) {
						if (editCOList[i].Subtitle) {
							editCOList[i].Subtitle += " - ";
						}
						if (editCOList[i].Priority === 1) {
							// stat
							sText = this.getResourceBundle().getText("cbCommentSTAT");
							editCOList[i].Subtitle += sText;
						} else if (editCOList[i].Priority === 2) {
							// emergency
							sText = this.getResourceBundle().getText("cbCommentEmergency");
							editCOList[i].Subtitle += sText;
						}
					}

					if (editCOList[i].Contrast || editCOList[i].Anesthetist) {
						if (editCOList[i].Subtitle) {
							editCOList[i].Subtitle += " - ";
						}
						if (editCOList[i].Contrast) {
							sText = this.getResourceBundle().getText("cbCommentContrast");
							editCOList[i].Subtitle += sText;
						}
						if (editCOList[i].Anesthetist) {
							if (editCOList[i].Contrast) {
								editCOList[i].Subtitle += " ";
							}
							sText = this.getResourceBundle().getText("cbCommentAnesthesia");
							editCOList[i].Subtitle += sText;
						}
					}

					if (editCOList[i].Comment) {
						editCOList[i].Subtitle = (editCOList[i].Subtitle) ? editCOList[i].Subtitle.concat(" - ") : editCOList[i].Subtitle.concat("");
						editCOList[i].Subtitle = editCOList[i].Subtitle + editCOList[i].Comment;
					}

					editCOList[i].DischargeOrd = "";
					editCOList[i].DocordType = "DOC";
					if (jsonmodel.getProperty("/dischargeMode")) {
						editCOList[i].DischargeOrd = "X";
						editCOList[i].DocordType = "DIS";
					}
					oneDayList.unshift(editCOList[i]);
				}
				reviewModel.maxItemNo.maxCO = maxCO;
				oneDayList = this.sortOrder(oneDayList);
				reviewModel.orderListOneDay = oneDayList;
				reviewModel.editCOList = [];
				jsonmodel.refresh();
				this.fillBGColor();
				this.fnClearMassData();
				if (!onCancelDialog) {
					this.clearAllSections();
					this.fnClearDataWhenDiscard();
				}
				if (typeof onCancelDialog === "object") {
					this.fnClearDataWhenDiscard();
				}
			} else {
				// var editCO = {};
				for (i = oneDayList.length - 1; i >= 0; i--) { // loop from bottom cause in case delete index not wrong
					var matchedCO = jQuery.grep(editCOList, function(data) {
						if (data.ItemNo === oneDayList[i].ItemNo && data.type === oneDayList[i].type) {
							return data.ItemNo;
						}
					});

					if (matchedCO.length > 0) {
						oneDayList[i] = this.fnEditCOData(oneDayList[i], matchedCO[0]);
						// editCO = {};
						// editCO = matchedCO[0];
						// oneDayList[i] = editCO;
						// oneDayList[i].editingFlag = false;
						// oneDayList[i].IsNew = true;
						// oneDayList[i].CreateDate = new Date();
						// oneDayList[i].CreateTime = this.formatter.formatTimeObjToStrNoSecond(oneDayList[i].CreateDate.getTime(), false);
						// oneDayList[i].date = this.formatter.convertDateToThaiFormat(oneDayList[i].CreateDate);
						// oneDayList[i].time = oneDayList[i].CreateTime;
						// oneDayList[i].issueBy = loggedOnUser.Name;
						// oneDayList[i].Subtitle = "";
						// if (oneDayList[i].color === "warning") {
						// 	oneDayList[i].IsConfirmed = "X";
						// }
						// if (oneDayList[i].PerformDate) {
						// 	oPerformDate = new Date(oneDayList[i].PerformDate);
						// 	oPerformDate.setHours(0, 0, 0, 0);
						// }
						// if (oPerformDate && oPerformDate > oCurrentDate) {
						// 	oneDayList[i].Subtitle = "Perform on " + this.formatter.convertDateToThaiFormat(oneDayList[i].PerformDate);
						// }
						// if (oneDayList[i].Comment) {
						// 	oneDayList[i].Subtitle = (oneDayList[i].Subtitle) ? oneDayList[i].Subtitle.concat(" - ") : oneDayList[i].Subtitle.concat("");
						// 	oneDayList[i].Subtitle = oneDayList[i].Subtitle + oneDayList[i].Comment;
						// }
						// if (oneDayList[i].Prgnr !== "") {
						// 	oneDayList[i].DocordStatus = "C";
						// }
						// break; // don't break cause in case edit more than 1 clinical order
					}
					// else if (matchedCO.length === 0 && oneDayList[i].type === "CO" && oneDayList[i].ItemGrouping.length > 0) {
					// 	for (var j = 0; j < oneDayList[i].ItemGrouping.length; j++) { // loop from bottom cause in case delete index not wrong
					// 		matchedCO = jQuery.grep(editCOList, function(data) {
					// 			if (data.ItemNo === oneDayList[i].ItemGrouping[j].ItemNo && data.type === oneDayList[i].ItemGrouping[j].type) {
					// 				return data.ItemNo;
					// 			}
					// 		});
					// 		if (matchedCO.length > 0) {
					// 			oneDayList[i].ItemGrouping[j] = this.fnEditCOData(oneDayList[i].ItemGrouping[j], matchedCO[0]);
					// 		}
					// 	}
					// }
					if (oneDayList[i].hasGrouping) {
						iPendingOff = 0;
						oneDayList[i].COText = "";
						oneDayList[i].COText += "#####" + oneDayList[i].ServiceText + "$$$$$";
						if (oneDayList[i].Comment) {
							oneDayList[i].COText += " [" + oneDayList[i].Comment + "]";
						}
						// if (oneDayList[i].pendingOff) {
						if (oneDayList[i].pendingOffGrouping) {
							iPendingOff++;
							oneDayList[i].COText = "#DELETEITEMICON" + oneDayList[i].COText;
						}
						for (var j = 0; j < oneDayList[i].ItemGrouping.length; j++) {
							matchedCO = jQuery.grep(editCOList, function(data) {
								if (data.ItemNo === oneDayList[i].ItemGrouping[j].ItemNo && data.type === oneDayList[i].ItemGrouping[j].type) {
									return data.ItemNo;
								}
							});
							if (matchedCO.length > 0) {
								oneDayList[i].ItemGrouping[j] = this.fnEditCOData(oneDayList[i].ItemGrouping[j], matchedCO[0]);
							}
							oCOGroup = {};
							oCOGroup = oneDayList[i].ItemGrouping[j];
							oneDayList[i] = this.fnGenerateTextGroupingFromChild(oneDayList[i], oCOGroup);
							// if (oCOGroup.pendingOff) {
							if (oCOGroup.pendingOffGrouping) {
								// is off item
								iPendingOff++;
							}
						}
						if (iPendingOff === oneDayList[i].ItemGrouping.length + 1) {
							// off all in Parent Only
							oneDayList[i].pendingOff = true;
						} else {
							oneDayList[i].pendingOff = false;
						}
					}
				}
				// oneDayList = this.fnConcatTextGrouping(oneDayList);
				jsonmodel.refresh();
				oneDayList = this.sortOrder(oneDayList);
				reviewModel.orderListOneDay = oneDayList;
				reviewModel.editCOList = [];
				jsonmodel.refresh();
				this.fillBGColor();
				this.fnClearMassData();
				if (!onCancelDialog) {
					this.clearAllSections();
					this.fnClearDataWhenDiscard();
				}
				if (typeof onCancelDialog === "object") {
					this.fnClearDataWhenDiscard();
				}
			}
			this.fillBGColor();
		},

		fnEditCOData: function(oTarget, oFound) {
			var jsonmodel = this.getModel("jsonmodel");
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			// var editCO = {};
			// editCO = oFound;
			oTarget = oFound;
			oTarget.editingFlag = false;
			oTarget.IsNew = true;
			oTarget.CreateDate = new Date();
			oTarget.CreateTime = this.formatter.formatTimeObjToStrNoSecond(oTarget.CreateDate.getTime(), false);
			oTarget.date = this.formatter.convertDateToThaiFormat(oTarget.CreateDate);
			oTarget.time = oTarget.CreateTime;
			oTarget.issueBy = loggedOnUser.Name;
			oTarget.Subtitle = "";
			if (oTarget.color === "warning") {
				oTarget.IsConfirmed = "X";
			}
			var oPerformDate = null;
			var oCurrentDate = new Date();
			oCurrentDate.setHours(0, 0, 0, 0);
			if (oTarget.PerformDate) {
				oPerformDate = new Date(oTarget.PerformDate);
				oPerformDate.setHours(0, 0, 0, 0);
			}
			if (oPerformDate && oPerformDate > oCurrentDate) {
				oTarget.Subtitle = "Perform on " + this.formatter.convertDateToThaiFormat(oTarget.PerformDate);
			}

			var sText = "";
			if (oTarget.Priority > 0) {
				if (oTarget.Subtitle) {
					oTarget.Subtitle += " - ";
				}
				if (oTarget.Priority === 1) {
					// stat
					sText = this.getResourceBundle().getText("cbCommentSTAT");
					oTarget.Subtitle += sText;
				} else if (oTarget.Priority === 2) {
					// emergency
					sText = this.getResourceBundle().getText("cbCommentEmergency");
					oTarget.Subtitle += sText;
				}
			}

			if (oTarget.Contrast || oTarget.Anesthetist) {
				if (oTarget.Subtitle) {
					oTarget.Subtitle += " - ";
				}
				if (oTarget.Contrast) {
					sText = this.getResourceBundle().getText("cbCommentContrast");
					oTarget.Subtitle += sText;
				}
				if (oTarget.Anesthetist) {
					if (oTarget.Contrast) {
						oTarget.Subtitle += " ";
					}
					sText = this.getResourceBundle().getText("cbCommentAnesthesia");
					oTarget.Subtitle += sText;
				}
			}

			if (!oTarget.hasGrouping && oTarget.Comment) {
				oTarget.Subtitle = (oTarget.Subtitle) ? oTarget.Subtitle.concat(" - ") : oTarget.Subtitle.concat("");
				oTarget.Subtitle = oTarget.Subtitle + oTarget.Comment;
			}
			if (oTarget.Prgnr !== "") {
				oTarget.DocordStatus = "C";
			}
			return oTarget;
		},

		fnGenerateTextGroupingFromChild: function(oParent, oCOGroup) {
			// if (oCOGroup.pendingOff) {
			if (oCOGroup.pendingOffGrouping) {
				// is off item
				if (oParent.COText.indexOf("#DELETEITEMICON") > -1) {
					oParent.COText += "," + "#####" + oCOGroup.ServiceText + "$$$$$";
				} else {
					oParent.COText += "#DELETEITEMICON";
					oParent.COText += "#####" + oCOGroup.ServiceText + "$$$$$";
				}
				if (oCOGroup.Comment) {
					oParent.COText += " [" + oCOGroup.Comment + "]";
				}
			} else {
				// normal item
				if (oParent.COText.indexOf("#DELETEITEMICON") > -1) {
					var iIndex = oParent.COText.indexOf("#DELETEITEMICON");
					var sStringAdd = "#####" + oCOGroup.ServiceText + "$$$$$";
					if (iIndex > 0) {
						sStringAdd = "," + sStringAdd;
					}
					if (oCOGroup.Comment) {
						sStringAdd += " [" + oCOGroup.Comment + "]";
					}
					oParent.COText = oParent.COText.substring(0, iIndex) + sStringAdd + oParent.COText.substring(iIndex,
						oParent.COText.length);
				} else {
					// normal case
					if (oParent.COText) {
						oParent.COText += ",";
					}
					oParent.COText += "#####" + oCOGroup.ServiceText + "$$$$$";
					if (oCOGroup.Comment) {
						oParent.COText += " [" + oCOGroup.Comment + "]";
					}
				}
			}
			return oParent;
		},

		// fnConcatTextGrouping: function(oneDayList) {
		// 	var oCOGroup = {};
		// 	var iPendingOff = 0;
		// 	for (var i = 0; i < oneDayList.length; i++) {
		// 		if (oneDayList[i].hasGrouping) {
		// 			iPendingOff = 0;
		// 			oneDayList[i].COText = "";
		// 			oneDayList[i].COText += "#####" + oneDayList[i].ServiceText + "$$$$$";
		// 			if (oneDayList[i].Comment) {
		// 				oneDayList[i].COText += " [" + oneDayList[i].Comment + "]";
		// 			}
		// 			if (oneDayList[i].pendingOff) {
		// 				iPendingOff++;
		// 				oneDayList[i].COText = "#DELETEITEMICON" + oneDayList[i].COText;
		// 			}
		// 			for (var j = 0; j < oneDayList[i].ItemGrouping.length; j++) {
		// 				oCOGroup = {};
		// 				oCOGroup = oneDayList[i].ItemGrouping[j];
		// 				if (oCOGroup.pendingOff) {
		// 					// is off item
		// 					iPendingOff++;
		// 					if (oneDayList[i].COText.indexOf("#DELETEITEMICON") > -1) {
		// 						oneDayList[i].COText += "," + "#####" + oCOGroup.ServiceText + "$$$$$";
		// 					} else {
		// 						oneDayList[i].COText += "#DELETEITEMICON";
		// 						oneDayList[i].COText += "#####" + oCOGroup.ServiceText + "$$$$$";
		// 					}
		// 					if (oCOGroup.Comment) {
		// 						oneDayList[i].COText += " [" + oCOGroup.Comment + "]";
		// 					}
		// 				} else {
		// 					// normal item
		// 					if (oneDayList[i].COText.indexOf("#DELETEITEMICON") > -1) {
		// 						var iIndex = oneDayList[i].COText.indexOf("#DELETEITEMICON");
		// 						var sStringAdd = "#####" + oCOGroup.ServiceText + "$$$$$";
		// 						if (iIndex > 0) {
		// 							sStringAdd = "," + sStringAdd;
		// 						}
		// 						if (oCOGroup.Comment) {
		// 							sStringAdd += " [" + oCOGroup.Comment + "]";
		// 						}
		// 						oneDayList[i].COText = oneDayList[i].COText.substring(0, iIndex) + sStringAdd + oneDayList[i].COText.substring(iIndex,
		// 							oneDayList[i].COText.length);
		// 					} else {
		// 						// normal case
		// 						if (oneDayList[i].COText) {
		// 							oneDayList[i].COText += ",";
		// 						}
		// 						oneDayList[i].COText += +"#####" + oCOGroup.ServiceText + "$$$$$";
		// 						if (oCOGroup.Comment) {
		// 							oneDayList[i].COText += " [" + oCOGroup.Comment + "]";
		// 						}
		// 					}
		// 				}
		// 			}
		// 			if (iPendingOff === oneDayList[i].ItemGrouping.length + 1) {
		// 				// off all in Parent Only
		// 				oneDayList[i].pendingOff = true;
		// 			} else {
		// 				oneDayList[i].pendingOff = false;
		// 			}
		// 		}
		// 	}
		// 	return oneDayList;
		// },

		fnClearMassData: function() {
			var oParent = this.getOrderReviewHomeRootView();
			var aFixFlex = oParent.byId("fixFlexLayout").getContent();
			for (var j = 0; j < aFixFlex.length; j++) {
				if (aFixFlex[j].byId("sIdPOPerformOnMass")) {
					aFixFlex[j].byId("sIdPOPerformOnMass").setDateValue(null);
				}
				if (aFixFlex[j].byId("sIdCOPerformOnMass")) {
					aFixFlex[j].byId("sIdCOPerformOnMass").setDateValue(null);
				}
				// if (aFixFlex[j].byId("sIdCOCommentOnMass")) {
				// 	aFixFlex[j].byId("sIdCOCommentOnMass").setValue("");
				// }
				if (aFixFlex[j].byId("updOrdurMass")) {
					aFixFlex[j].byId("updOrdurMass").setValue("");
					aFixFlex[j].byId("updOrdurUMass").setSelectedKey("TAG");
				}
			}
		},

		checkDirtyToClearCDS: function(oldData, newData) {
			var isDirty = false;
			if (oldData.Dose !== newData.Dose) {
				isDirty = true;
			}
			if (oldData.DoseUnit !== newData.DoseUnit) {
				isDirty = true;
			}
			if (oldData.CycleCode !== newData.CycleCode) {
				isDirty = true;
			}
			if (oldData.Mon !== newData.Mon) {
				isDirty = true;
			}
			if (oldData.Tue !== newData.Tue) {
				isDirty = true;
			}
			if (oldData.Wed !== newData.Wed) {
				isDirty = true;
			}
			if (oldData.Thu !== newData.Thu) {
				isDirty = true;
			}
			if (oldData.Fri !== newData.Fri) {
				isDirty = true;
			}
			if (oldData.Sat !== newData.Sat) {
				isDirty = true;
			}
			if (oldData.Sun !== newData.Sun) {
				isDirty = true;
			}
			if (oldData.DurstrOut !== newData.DurstrOut) {
				isDirty = true;
			}
			if (oldData.Durstru !== newData.Durstru) {
				isDirty = true;
			}
			if (oldData.Calcdur !== newData.Calcdur) {
				isDirty = true;
			}
			if (oldData.Calcduru !== newData.Calcduru) {
				isDirty = true;
			}

			if (oldData.InfusionItem && oldData.InfusionItem.length > 0) {
				for (var i = 0; i < oldData.InfusionItem.length; i++) {
					var oldInfusion = oldData.InfusionItem[i];
					var matchedInfusion = jQuery.grep(newData.InfusionItem, function(newData) {
						if (newData.InfSeqNo === oldInfusion.InfSeqNo) {
							return newData;
						}
					})[0];
					if (matchedInfusion) {
						if (oldInfusion.Recquan !== matchedInfusion.Recquan) {
							isDirty = true;
						}
						if (oldInfusion.Recquanu !== matchedInfusion.Recquanu) {
							isDirty = true;
						}
					}
				}
			}

			if (isDirty) { //Clear old CDS result by item no
				this.clearCDSReasonOfObject(newData);
			}
		},

		sortTable: function(oEvent) {
			var jsonmodel = this.getView().getModel("jsonmodel");
			var sortProperty = oEvent.getParameter("column").getProperty("sortProperty");
			var sortOption = oEvent.getParameter("sortOrder"); // Ascending, Descending
			var sPath = oEvent.getSource().getBinding().getPath();
			var orderList = jsonmodel.getProperty(sPath);
			var oTable = oEvent.getSource();

			if (!orderList) {
				return;
			}
			var cols = {};
			var i = 0;
			var oListBinding = {};
			if (sortProperty === "onedayType" || sortProperty === "contType") {
				cols = oTable.getColumns();
				for (i = 0; i < cols.length; i++) {
					if (cols[i].getSortProperty() !== "") {
						if (cols[i].getSortProperty() === sortProperty) {
							cols[i].setSorted(true);
							cols[i].setSortOrder(sortOption);
						} else {
							cols[i].setSorted(false);
						}
					}

				}
				oListBinding = oTable.getBinding();
				oListBinding.aSorters = null;

				this.sortOrderByTypeManual(orderList, sortOption);

				oEvent.preventDefault();
			} else {
				cols = oTable.getColumns();
				for (i = 0; i < cols.length; i++) {
					if (cols[i].getSortProperty() !== "") {
						if (cols[i].getSortProperty() === sortProperty) {
							cols[i].setSorted(true);
							cols[i].setSortOrder(sortOption);
						} else {
							cols[i].setSorted(false);
						}
					}

				}
				oListBinding = oTable.getBinding();
				oListBinding.aSorters = null;
				orderList.sort(function sortOrder(a, b) {
					var x = {};
					var y = {};
					if (sortOption === "Ascending") {
						x = a[sortProperty];
						y = b[sortProperty];
					} else {
						x = b[sortProperty];
						y = a[sortProperty];
					}
					if (a.type === "DUMMY" || b.type === "DUMMY") {
						return 1;
					}
					if (x < y) {
						return -1;
					}
					if (x === y) {
						return 0;
					}
					if (x > y) {
						return 1;
					}
				});
				oEvent.preventDefault();
			}
			jsonmodel.setProperty(sPath, orderList);
			jsonmodel.refresh(true);
		}
	});
});