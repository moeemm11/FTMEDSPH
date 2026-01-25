sap.ui.define([
	"com/siph/orderset/entry/controller/orderreview/OrderReviewHome.controller",
	"sap/m/MessagePopover",
	"sap/m/MessageItem",
	"sap/ui/core/Fragment",
	"sap/m/Button",
	"sap/m/Dialog",
	"sap/m/Text"
], function(BaseController, MessagePopover, MessageItem, Fragment, Button, Dialog, Text) {
	"use strict";

	return BaseController.extend("com.siph.orderset.entry.controller.orderreview.SectionMOAddOrEdit", {

		_oLongTextDialog: null,

		timeFormatter: sap.ui.core.format.DateFormat.getTimeInstance({
			pattern: "HH:mm:ss"
		}),
		/**
		 * Called when a controller is instantiated and its View controls (if available) are already created.
		 * Can be used to modify the View before it is displayed, to bind event handlers and do other one-time initialization.
		 * @memberOf com.hpc.pm.notification.create.ZHPC_PM_NOTI_CREATE..view.Master
		 */
		onInit: function() {
			this.getRouter().getTarget("moSectionTarget").attachDisplay(this._onSectionDisplay, this);
		},

		_onSectionDisplay: function() {
			/*	
				if (rowObject !== undefined) {

					//this.findDrugIdForVH(jsonmodel, rowObject)
					rowObject.DateFrom = new Date();
					this.getDrugDetailForEdit(rowObject.Drugid, rowObject);
				}*/

		},

		fnOnLiveChangeMODrugname: function(oEvent) {
			var textValue = oEvent.getParameters().newValue;
			if (textValue && textValue.length > 60) {
				oEvent.getSource().setValue(textValue.substring(0, 60));
			}
			// var jsonmodel = this.getModel("jsonmodel");
			// var oEditModel = jsonmodel.getProperty("/editingModel");
			// for (var i = 0; i < oEditModel.InfusionItem.length; i++) {
			// 	if (oEditModel.Drugid === oEditModel.InfusionItem[i].Drugid) {
			// 		oEditModel.InfusionItem[i].DrugName = oEvent.getSource().getValue();
			// 		oEditModel.InfusionItem[i].Motx = oEvent.getSource().getValue();
			// 		jsonmodel.refresh();
			// 		break;
			// 	}
			// }
		},

		onSubmitMOSearch: function(oEvent) {
			var oJSONModel = this.getModel("jsonmodel");
			// var oPatientDetail = oJSONModel.getProperty("/patientDetail");
			if (this.formatter.isModeMRPharmacist(oJSONModel.getProperty("/patientDetail").MODE) && oEvent.getParameter("value")) {
				var oSelectMed = {
					DeptOU: "",
					DrugDesc: oEvent.getParameter("value"),
					DrugName: oEvent.getParameter("value"),
					Drugid: "",
					InfusionFlag: "",
					OrderType: "",
					PhysicianId: "",
					Purpose: "",
					TP_ID: "",
					TP_group: "",
					TP_group_id: "",
					TreatOU: ""
				};
				this.getDrugDetailForNewDrug(oSelectMed);
			}
		},

		onQuickSubmitMOSearch: function(oEvent) {
			var oJSONModel = this.getModel("jsonmodel");
			if (this.formatter.isModeMRPharmacist(oJSONModel.getProperty("/patientDetail").MODE) && oEvent.getParameter("value")) {
				oEvent.getSource().setValue(oEvent.getParameter("value").substring(0, 60));
				// var jsonmodel = this.getModel("jsonmodel");
				// var path = oEvent.getSource().getParent().oPropagatedProperties.oBindingContexts.jsonmodel.sPath;
				// var currentObject = jsonmodel.getProperty(path);
				// for (var i = 0; i < currentObject.InfusionItem.length; i++) {
				// 	if (currentObject.Drugid === currentObject.InfusionItem[i].Drugid) {
				// 		currentObject.InfusionItem[i].DrugName = oEvent.getSource().getValue();
				// 		currentObject.InfusionItem[i].Motx = oEvent.getSource().getValue();
				// 		jsonmodel.refresh();
				// 		break;
				// 	}
				// }
			}
		},

		handleQuickVHItemDesc: function(oControlEvent) {
			var oItemDesc = oControlEvent.getSource();
			var sValue = oControlEvent.getParameter("suggestValue");
			var oBindingInfo = oItemDesc.getBindingInfo("suggestionRows");
			if (!oBindingInfo.parameters) {
				oBindingInfo.parameters = {};
			}
			if (!oBindingInfo.parameters.custom) {
				oBindingInfo.parameters.custom = {};
			}
			oBindingInfo.parameters.custom.search = sValue;
			oItemDesc.bindAggregation("suggestionRows", oBindingInfo);
		},

		handleVHItemDesc: function(oControlEvent) {
			var oItemDesc = oControlEvent.getSource();

			var sValue = oControlEvent.getParameter("suggestValue");

			var oBindingInfo = oItemDesc.getBindingInfo("suggestionRows");
			if (!oBindingInfo.parameters) {
				oBindingInfo.parameters = {};
			}
			if (!oBindingInfo.parameters.custom) {
				oBindingInfo.parameters.custom = {};
			}
			oBindingInfo.parameters.custom.search = sValue;

			var jsonmodel = this.getModel("jsonmodel");
			var patientObj = jsonmodel.getProperty("/patientDetail");
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			var aFilters = [];
			var sPurpose = ""; // incase "MED_COMREC" Purpose = ""
			if (patientObj.MODE === "") {
				sPurpose = "3";
				if (patientObj.OUTYPE === "2") {
					var SelectedPurpose = this.byId("multipleMORadioIPDOPD").getSelectedIndex();
					if (SelectedPurpose === 1) { //OPD
						sPurpose = "1";
					}
				}
			}
			var sOrderType = "40"; //Dispensing
			if (sPurpose === "3") {
				//IPD
				sOrderType = (jsonmodel.getProperty("/dischargeMode")) ? "45" : "70"; // check discharge if true ordertype = 'Discharge' if not ordertype = 'Inpatient'
			}

			var oFilterPurpose = new sap.ui.model.Filter("Purpose", sap.ui.model.FilterOperator.EQ, sPurpose);
			aFilters.push(oFilterPurpose);
			var oFilterOrderType = new sap.ui.model.Filter("OrderType", sap.ui.model.FilterOperator.EQ, sOrderType);
			aFilters.push(oFilterOrderType);
			var oFilterMode = new sap.ui.model.Filter("Mode", sap.ui.model.FilterOperator.EQ, patientObj.MODE);
			aFilters.push(oFilterMode);
			// var oFilterVMA = new sap.ui.model.Filter("PhysicianId", sap.ui.model.FilterOperator.EQ, loggedOnUser.VMA);
			// aFilters.push(oFilterVMA);
			// var oFilterDeptOU = new sap.ui.model.Filter("DeptOU", sap.ui.model.FilterOperator.EQ, patientObj.DEPTOU);
			// aFilters.push(oFilterDeptOU);
			// var oFilterTreatOU = new sap.ui.model.Filter("TreatOU", sap.ui.model.FilterOperator.EQ, patientObj.TREAOU);
			// aFilters.push(oFilterTreatOU);
			//Set Filter Value for MO
			if (oItemDesc.getId() === "inputMOInfSearch") {
				// var oFilters = [];
				// oFilters = [];
				var infFilter = new sap.ui.model.Filter("InfusionFlag", sap.ui.model.FilterOperator.EQ, "X");
				// oFilters.push(infFilter);
				aFilters.push(infFilter);

				// oBindingInfo.filters = oFilters;
			}

			oBindingInfo.filters = aFilters;

			oItemDesc.bindAggregation("suggestionRows", oBindingInfo);
		},

		handleVHMedOrderSelect: function(oControlEvent) {
			var selectedObj = oControlEvent.getParameters().selectedRow.getBindingContext().getObject();
			this.getDrugDetailForNewDrug(selectedObj);
		},

		handleQuickVHMedOrderSelect: function(oControlEvent) {
			var selectedObj = oControlEvent.getParameters().selectedRow.getBindingContext().getObject();
			if (selectedObj.TMTDrug) {
				oControlEvent.getSource().setValue(selectedObj.TMTDrug.substring(0, 60));
				// var jsonmodel = this.getModel("jsonmodel");
				// var path = oControlEvent.getSource().getParent().oPropagatedProperties.oBindingContexts.jsonmodel.sPath;
				// var currentObject = jsonmodel.getProperty(path);
				// for (var i = 0; i < currentObject.InfusionItem.length; i++) {
				// 	if (currentObject.Drugid === currentObject.InfusionItem[i].Drugid) {
				// 		currentObject.InfusionItem[i].DrugName = oControlEvent.getSource().getValue();
				// 		currentObject.InfusionItem[i].Motx = oControlEvent.getSource().getValue();
				// 		jsonmodel.refresh();
				// 		break;
				// 	}
				// }
			}
		},

		getDrugDetailForNewDrug: function(selectedObj) {

			var that = this;
			var jsonmodel = this.getModel("jsonmodel");
			var drugId = selectedObj.Drugid;
			var drugDesc = selectedObj.DrugDesc;
			var drugName = selectedObj.DrugName;
			var TP_ID = selectedObj.TP_ID;
			var TP_group_id = selectedObj.TP_group_id;
			var oDataModel = this.getModel();
			var readPath = "/DrugInfoSet(Drugid='" + drugId + "')/";
			//var readPath = "/DrugInfoSet";

			var patientObj = jsonmodel.getProperty("/patientDetail");
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			var vma = "";
			if (loggedOnUser.isPhysician === 'X' || this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
				vma = loggedOnUser.VMA;
			} else {
				var overideVMA = jsonmodel.getProperty("/overridePhysicianInfo");
				vma = overideVMA.VMA;
			}

			var caseType = patientObj.FALAR;
			var Purpose = "3";
			if (patientObj.OUTYPE === "2") {
				var SelectedPurpose = this.byId("multipleMORadioIPDOPD").getSelectedIndex();
				if (SelectedPurpose === 1) { //OPD
					Purpose = "1";
				}
			}
			var sCheckRestrictDrug = "X";
			if (this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
				// ignore restrict drug when mode med_comrec
				sCheckRestrictDrug = "";
			}

			var filterStr = "Patnr eq '" + patientObj.PATNR + "' and DeptOU eq '" + patientObj.DEPTOU + "' and TreatOU eq '" + patientObj.TREAOU +
				"' and Einri eq '" + patientObj.EINRI + "' and Falar eq '" + patientObj.FALAR + "' and Falnr eq '" + patientObj.FALNR +
				"' and Movement eq '" + patientObj.MOVEMENT +
				"' and Bewty eq '" + patientObj.BEWTY + "' and PhysicianId eq '" + vma + "' and TP_ID eq '" + TP_ID + "' and TP_group_id eq '" +
				TP_group_id + "' and Purpose eq '" + Purpose + "' and Mode eq '" + patientObj.MODE + "' and DrugName eq '" + drugName +
				"' and CheckRestrictDrug eq '" + sCheckRestrictDrug + "'";
			// TP_group_id + "' and Purpose eq '" + Purpose + "'";

			this.setAppBusy();
			this.byId("inputMOSearch").setValue(); // add this sequence cause when select suggestion filter by enter this sap.m.input trigger 1.suggestionItemSelected 2.submit both function together
			oDataModel.read(readPath, {
				urlParameters: {
					"$expand": "DosageUnitSet,InfusionDoseUnitSet,InfusionFRateDurUnitSet,InfusionFRateADRateSet,InfusionItemSet,StdOrdMOSet",
					"$filter": filterStr
				},
				success: function(oData, response) {

					// that.setAppNotBusy();

					var reviewModel = jsonmodel.getProperty("/reviewModel");
					var editingModel = reviewModel.editMOList;
					if (oData.DosageUnitSet.results && oData.DosageUnitSet.results.length > 0) {
						oData.DosageUnitSet.results.map(function(oItemDosageUnit) {
							oItemDosageUnit.UnitComp = oItemDosageUnit.UnitComp.toUpperCase();
						});
					}
					drugId = oData.Drugid;
					drugDesc = oData.Descrlt;
					drugName = oData.DrugName;

					var newDrugData = {
						type: "MO",
						Agentid: oData.Agentid,
						CompType: (oData.Agentid) ? "A" : "",
						CompUsed: (oData.Agentid) ? oData.Agentid : oData.Drugid,
						ContinuousOrd: true,
						// issueBy: loggedOnUser.FullName,
						issueBy: loggedOnUser.Name,
						color: "none",
						IsNew: true,
						Aprouid: oData.Aprouteid,
						BolusDose: false,
						Calcdur: "1",
						CalcdurEnabled: true,
						Calcduru: "STD",
						CalcduruEnabled: true,
						Compound: false,
						CaseType: caseType,
						CycleCode: "",
						CycleEnabled: true,
						CycleText: "",
						CurrentDate: null,
						DateFrom: "",
						DateFromEnabled: true,
						DateFromState: "None",
						DateTo: null,
						Disppkg: oData.DispPackage,
						Dispquan: "",
						DispquanEnabled: true,
						Dispquanu: oData.Pkgunit !== "" ? oData.Pkgunit : oData.Dispquanu,
						DispquanuDec: oData.Pkgunit !== "" ? oData.PkgunitDec : oData.DispquanuDec,
						DosageForm: oData.Phform,
						Dose: that.formatter.removeInsignificantZero(oData.Quan),
						DoseEnabled: true,
						DoesState: "None",
						DoseUnit: oData.Unit,
						// DoseUnitDesc: oData.DoseUnitDesc,
						DoseUnitDesc: oData.DoseUnitDesc.toUpperCase(),
						DoseUnitEnabled: true,
						DoseUnitList: oData.DosageUnitSet.results,
						DoseUnitInfVisible: false,
						DrugCat: oData.Medgroup,
						Descrlt: oData.Descrlt,
						DrugName: oData.DrugName,
						Drugid: oData.Drugid,
						DrugActDate: null,
						DrugInactiveInd: oData.DrugInactiveInd,
						DurationUnitList: oData.InfusionFRateDurUnitSet.results,
						DurstrOut: "",
						DurstrOutEnabled: true,
						DurstrOutState: "None",
						Durstru: oData.BaseUnit,
						DurstruEnabled: true,
						DurstruState: "None",
						FlowrateADRate: oData.InfusionFRateADRateSet.results,
						Fri: false,
						CpoeType: oData.CpoeType,
						Indisdos: oData.Indisdos,
						ItemNo: "",
						InfusionFlag: oData.InfusionFlag,
						// Localization: "",
						Locdesc: oData.Locdesc,
						Locid: oData.Locid,
						Meal: oData.Meal,
						Meordid: "",
						Mon: true,
						Moprint: false,
						Moprn: false,
						MoprnEnabled: true,
						Mostx: "",
						Motx: oData.Descrlt,
						Motype: "",
						Motypid: oData.Motype,
						OrdersetId: "",
						OrdersetVersion: "",
						Ordur: "",
						OrdurEnabled: true,
						Orduru: oData.Orduru,
						OrduruEnabled: true,
						OrduruDesc: "",
						Prncstx: "",
						PrncstxLtx: "",
						Purpose: Purpose,
						ReqField: false,
						Route: oData.Aprou,
						RouteDesc: oData.AprouDesc,
						Sat: false,
						Seq: "",
						SolutionFlag: false,
						Sun: false,
						Thu: false,
						TimeFrom: "",
						TimeTo: "",
						Tue: false,
						Wed: false,
						FirstDoseInd: false,
						StatMeordid: "",
						dayOfWeekText: "",
						descrText: "",
						duration: "",
						folderId: "",
						isActive: true,
						isFolder: false,
						mandatory: false,
						drugType: "",
						Strgthdos: oData.Strgthdos,
						dosageUnit: oData.DosageUnitSet.results,
						MainDrug: "",
						BaseUnit: oData.BaseUnit,
						InfusionItem: [],
						ActiveFlag: "X",
						updOrdurMass: "",
						updOrduruMass: oData.Orduru,
						UNDIVUNITIND: oData.UNDIVUNITIND,
						OwnQuant: 0,
						AgentidTemp: oData.Agentid,
						ExtDrug: (oData.ExtDrug) ? oData.ExtDrug : "",
						PmdCompliance: true,
						PmdRemark: (oData.PmdRemark) ? oData.PmdRemark : "",
						PmdEmpRespId: vma,
						PmdEmpRespName: loggedOnUser.Name,
						PmdDokar: (patientObj.DOKAR) ? patientObj.DOKAR : "",
						PmdDoknr: (patientObj.DOKNR) ? patientObj.DOKNR : "",
						PmdDoktl: (patientObj.DOKTL) ? patientObj.DOKTL : "",
						PmdDokvr: (patientObj.DOKVR) ? patientObj.DOKVR : "",
						PmdDtid: (patientObj.MODE) ? patientObj.MODE : "",
						// PmdDokar: (oData.PmdDokar) ? oData.PmdDokar : "",
						// PmdDoknr: (oData.PmdDoknr) ? oData.PmdDoknr : "",
						// PmdDoktl: (oData.PmdDoktl) ? oData.PmdDoktl : "",
						// PmdDokvr: (oData.PmdDokvr) ? oData.PmdDokvr : "",
						// PmdDtid: (oData.PmdDtid) ? oData.PmdDtid : "",
						PmdLastDate: (oData.PmdLastDate) ? oData.PmdLastDate : null,
						PmdLastTime: (oData.PmdLastTime) ? that.formatter.formatTimeObjToStrNoSecond(oData.PmdLastTime.ms) : "00:00",
						RefMeordid: "",
						ValidationTime: null,
						DrugTypeIv: (oData.DrugTypeIv) ? oData.DrugTypeIv : ""
					};
					newDrugData.DurationUnitList.unshift({
						DrugId: "",
						Unit: "",
						UnitDesc: ""
					});

					var timeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
						pattern: "HH:mm:ss"
					});
					newDrugData.LastDate = new Date();
					newDrugData.LastDate.setHours(0, 0, 0, 0);
					newDrugData.LastDateVS = "None";
					newDrugData.LastTime = timeFormat.format(new Date(newDrugData.LastDate.getTime()));
					newDrugData.LastTimeVS = "None";

					newDrugData.CurrentDate = new Date();
					newDrugData.CurrentDate.setHours(0, 0, 0, 0);
					newDrugData.DateFrom = new Date();
					// newDrugData.DateFrom.setHours(0, 0, 0, 0);
					newDrugData.TimeFrom = timeFormat.format(new Date(newDrugData.DateFrom.getTime()));
					newDrugData.CreateDate = newDrugData.DateFrom;
					newDrugData.CreateTime = newDrugData.TimeFrom;

					if (reviewModel.sectionMode === "DISCHARGE") {
						newDrugData.Motypid = "45";
					} else {
						//Set 1 day to duration in case of create in One Day mode
						if (reviewModel.ContinuousOrd === false && patientObj.MODE === "" && !jsonmodel.getProperty("/medReconcileMode")) {
							newDrugData.ContinuousOrd = false;
							newDrugData.DateTo = new Date();
							newDrugData.DateTo.setHours(24);
							newDrugData.TimeTo = newDrugData.TimeFrom;
							newDrugData.Ordur = "1";
							newDrugData.Orduru = "TAG";
							newDrugData.OrduruDesc = "DAY";
						}

						//Set Data for Medication Reconcile (Pharmacist)
						if (that.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
							newDrugData.ContinuousOrd = true;
							reviewModel.ContinuousOrd = true;
							newDrugData.DateFrom = null;
							newDrugData.TimeFrom = "";
							newDrugData.DateTo = new Date();
							newDrugData.TimeTo = timeFormat.format(new Date(newDrugData.DateTo.getTime()));
							newDrugData.Ordur = "";
							newDrugData.Orduru = "TAG";
							newDrugData.OrduruDesc = "DAY";
							newDrugData.Dispquan = "";
							newDrugData.Dispquanu = "";
						}
					}

					// Get Unit Description for create text for display 
					for (var i = 0; i < oData.DosageUnitSet.results.length; i++) {
						if (oData.DosageUnitSet.results[i].Unit === oData.Unit && oData.DosageUnitSet.results[i].Agentid === oData.Agentid) {
							newDrugData.DoseUnitDesc = oData.DosageUnitSet.results[i].UnitComp;
							var iOwnQuant = 0;
							if (!isNaN(parseFloat(oData.DosageUnitSet.results[i].Quant))) {
								iOwnQuant = parseFloat(oData.DosageUnitSet.results[i].Quant);
							}
							newDrugData.OwnQuant = iOwnQuant;
							break;
						}
					}

					if (TP_ID !== "") {
						newDrugData = that.setDataFromTemplate(oData, newDrugData, that);
					} else {
						//Determine Infusion
						if (that.formatter.isInfusionDrug(oData.Medgroup)) {
							newDrugData.MainDrug = drugId;
							var infusion = {};
							infusion.InfSeqNo = "1";
							infusion.IsNew = true;
							infusion.Drugid = drugId;
							infusion.Motx = drugDesc;
							infusion.DrugName = drugName;
							infusion.Drugtyp = "2";
							infusion.ActiveIngre = true;
							infusion.Solution = false;
							infusion.Recquan = newDrugData.Dose;
							infusion.RecquanVS = "None";
							infusion.Recquanu = oData.Unit;
							infusion.FinalDose = that.formatter.removeInsignificantZero(oData.FinalDose);
							infusion.FinalDoseu = oData.FinalDoseu;
							infusion.UOMSelectedKey = oData.BaseUnit;
							infusion.UOMList = oData.InfusionDoseUnitSet.results;

							for (var i = 0; i < oData.DosageUnitSet.results.length; i++) {
								if (oData.DosageUnitSet.results[i].Unit === infusion.UOMSelectedKey) {
									infusion.Recquan = that.formatter.removeInsignificantZero(oData.DosageUnitSet.results[i].Quant);
									break;
								}
							}

							newDrugData.InfusionItem.push(infusion);
						}

					}

					var aOrderType = jsonmodel.getProperty("/cacheAllMOOrderType");
					for (var iIndex = 0; iIndex < aOrderType.length; iIndex++) {
						if (newDrugData.Motypid === aOrderType[iIndex].Motypid) {
							newDrugData.Motype = aOrderType[iIndex].Motyp;
							break;
						}
					}

					//Set Field Status for multiple list
					//Disable Fields
					newDrugData = that.setMatrixforMOFields(newDrugData);
					that.onMultipleMOCalInfusionWithCallback(newDrugData, false, function(oDataResponse) {
						that.setAppNotBusy();
						if (that.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
							newDrugData.DateFrom = null;
							newDrugData.TimeFrom = "";
						}
						newDrugData.Dispquan = oDataResponse.Dispquan;
						newDrugData = that.setMatrixOPDIPD(newDrugData, oData);
						// if (that.formatter.convertABAPFlagToBoolean(newDrugData.ExtDrug)) {
						// 	newDrugData.DoseUnit = "";
						// 	newDrugData.DoseUnitDesc = "";
						// 	newDrugData.Agentid = "";
						// }
						editingModel.unshift(newDrugData); //add at index 0
						reviewModel.editMOList = editingModel;
						jsonmodel.setProperty("/reviewModel", reviewModel);
						jsonmodel.refresh();
						that.fnCheckEnabledAddUpdate();
						that.fillBGColor();
					}, function(oError) {
						//this.debugJSONObject(oError);
						that.setAppNotBusy();
					});

					// that.byId("inputMOSearch").setValue();

				},
				error: function(oError) {
					// console.log(oError);
					that.setAppNotBusy();
					var error = JSON.parse(oError.responseText).error.message.value;
					that.dialogErrorMessage(error, "Error", false);
				}

			});

		},

		setMatrixOPDIPD: function(newDrugData, oData) {
			var jsonmodel = this.getModel("jsonmodel");

			if (newDrugData.Moprint === false) { // "010"
				newDrugData.MoprnEnabled = true;
			} else if (newDrugData.Moprint === true) { //"020"
				newDrugData.MoprnEnabled = false;
				newDrugData.CycleEnabled = true;
			}
			// start comment old logic
			// if (newDrugData.DispquanEnabled === false && !jsonmodel.getProperty("/dischargeMode")) {
			// 	//if (newDrugData.DispquanEnabled === false)
			// 	newDrugData.Dispquan = "";
			// 	newDrugData.Dispquanu = "";
			// }
			// end comment old logic
			// For add medication OPD to case type IPD 
			if (newDrugData.Purpose === "1" && newDrugData.CaseType === "1") {
				var MOObject = oData.StdOrdMOSet.results[0];
				newDrugData.Moprint = MOObject.Moprint === "020" ? true : false;
				newDrugData.Ordur = MOObject.Ordur;
				if (!isNaN(parseInt(newDrugData.Ordur))) {
					newDrugData.Ordur = parseInt(newDrugData.Ordur).toString();
				}
				newDrugData.Orduru = MOObject.Orduru;
				newDrugData.OrduruDesc = MOObject.OrduruDesc;
				newDrugData.Moprn = false;
				newDrugData.ContinuousOrd = false;
				newDrugData.CycleCode = MOObject.CycleCode;
				newDrugData.CycleText = MOObject.CycleText;
				newDrugData.Mon = this.formatter.convertABAPFlagToBoolean(MOObject.Mon);
				newDrugData.Tue = this.formatter.convertABAPFlagToBoolean(MOObject.Tue);
				newDrugData.Wed = this.formatter.convertABAPFlagToBoolean(MOObject.Wed);
				newDrugData.Thu = this.formatter.convertABAPFlagToBoolean(MOObject.Thu);
				newDrugData.Fri = this.formatter.convertABAPFlagToBoolean(MOObject.Fri);
				newDrugData.Sat = this.formatter.convertABAPFlagToBoolean(MOObject.Sat);
				newDrugData.Sun = this.formatter.convertABAPFlagToBoolean(MOObject.Sun);
				newDrugData = this.setMatrixforMOFields(newDrugData); // add logic matrix again after change cycle code
				// overide matrix
				newDrugData.OrduruEnabled = false;
				newDrugData.MoprintEnabled = false;
				newDrugData.MoprnEnabled = false;
				newDrugData.CycleEnabled = false;
				newDrugData.DateFromEnabled = false;
			}

			newDrugData.Select = true;
			newDrugData.CurrentMed = "";
			return newDrugData;
		},

		setDataFromTemplate: function(oData, currentObject, that) {
			var jsonmodel = that.getModel("jsonmodel");
			var template = oData.StdOrdMOSet.results[0];
			var infusionItem = oData.InfusionItemSet.results;
			var infModel = [];

			currentObject.Motx = template.Motx;
			currentObject.DrugName = currentObject.DrugName;
			currentObject.Aprouid = template.Aprouid;
			currentObject.Route = template.Route;
			currentObject.RouteDesc = template.RouteDesc;
			currentObject.DateFrom = (template.AdminStartDate === null ? null : template.AdminStartDate);
			currentObject.TimeFrom = that.formatter.formatTimeObjToStrNoSecond(template.AdminStartTime.ms);
			currentObject.DateTo = (template.AdminEndDate === null ? null : template.AdminEndDate);
			currentObject.TimeTo = that.formatter.formatTimeObjToStrNoSecond(template.AdminStartTime.ms);
			currentObject.Moprint = template.Moprint === "020" ? true : false;
			currentObject.Moprn = that.formatter.convertABAPFlagToBoolean(template.Moprn);
			currentObject.Prncstx = template.Prncstx;
			currentObject.Locid = template.Locid;
			currentObject.Locdesc = template.Locdesc;
			currentObject.CycleCode = template.CycleCode;
			currentObject.CycleText = template.CycleText;
			// don't use drug template (duration , duration unit , duration unit desc)
			if (currentObject.ContinuousOrd) {
				currentObject.Ordur = "";
			} else {
				currentObject.Ordur = "1";
			}
			currentObject.Orduru = "TAG";
			currentObject.OrduruDesc = "DAY";
			currentObject.Dose = that.formatter.removeInsignificantZero(template.Dose);
			currentObject.DoseUnit = template.DoseUnit;
			currentObject.DoseUnitDesc = template.DoseUnitDesc;

			if (infusionItem.length < 2) {
				currentObject.Dispquan = that.formatter.removeInsignificantZero(template.Dispquan);
				currentObject.Dispquanu = template.Dispquanu === "" ? currentObject.Dispquanu : template.Dispquanu;
				currentObject.DispquanuDec = template.Dispquanu === "" ? currentObject.DispquanuDec : template.DispquanuDec;
				if (!isNaN(parseFloat(currentObject.Dispquan))) {
					currentObject.Dispquan = parseFloat(currentObject.Dispquan).toFixed(currentObject.DispquanuDec);
				}
			}
			if (that.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
				currentObject.Dispquan = "";
				currentObject.Dispquanu = "";
			}
			currentObject.Mostx = template.Mostx;
			currentObject.DurstrOut = that.formatter.removeInsignificantZero(template.DurstrOut);
			currentObject.Durstru = template.Durstru === "" ? currentObject.Durstru : template.Durstru;
			currentObject.Calcdur = that.formatter.removeInsignificantZero(template.Calcdur);
			// currentObject.Calcdur = that.formatter.removeInsignificantZero(template.Calcdur) === "" ? currentObject.Calcdur : template.Calcdur;
			currentObject.Calcduru = template.Calcduru === "" ? currentObject.Calcduru : template.Calcduru;
			currentObject.Mon = that.formatter.convertABAPFlagToBoolean(template.Mon);
			currentObject.Tue = that.formatter.convertABAPFlagToBoolean(template.Tue);
			currentObject.Wed = that.formatter.convertABAPFlagToBoolean(template.Wed);
			currentObject.Thu = that.formatter.convertABAPFlagToBoolean(template.Thu);
			currentObject.Fri = that.formatter.convertABAPFlagToBoolean(template.Fri);
			currentObject.Sat = that.formatter.convertABAPFlagToBoolean(template.Sat);
			currentObject.Sun = that.formatter.convertABAPFlagToBoolean(template.Sun);

			currentObject.CompUsed = template.CompUsed;
			currentObject.CompType = template.CompType;
			currentObject.Strgthdos = template.Strgthdos;
			currentObject.Agentid = (template.CompType === "A") ? template.CompUsed : "";

			for (var i = 0; i < oData.DosageUnitSet.results.length; i++) {
				if (oData.DosageUnitSet.results[i].Unit === currentObject.DoseUnit && oData.DosageUnitSet.results[i].Agentid === currentObject.Agentid) {
					currentObject.DoseUnitDesc = oData.DosageUnitSet.results[i].UnitComp;
					var iOwnQuant = 0;
					if (!isNaN(parseFloat(oData.DosageUnitSet.results[i].Quant))) {
						iOwnQuant = parseFloat(oData.DosageUnitSet.results[i].Quant);
					}
					currentObject.OwnQuant = iOwnQuant;
					break;
				}
			}

			//Determine Infusion
			if (that.formatter.isInfusionDrug(oData.Medgroup)) {

				for (var i = 0; i < infusionItem.length; i++) {
					var infusion = {};
					infusion.InfSeqNo = i + 1 + "";
					infusion.Drugid = infusionItem[i].Drugid;
					infusion.DrugName = infusionItem[i].Drugname;
					infusion.Motx = infusionItem[i].Motx;
					infusion.Drugtyp = infusionItem[i].Drugtyp;
					infusion.Recquan = that.formatter.removeInsignificantZero(infusionItem[i].Recquan);
					infusion.RecquanVS = "None";
					infusion.Recquanu = infusionItem[i].Recquanu;
					infusion.FinalDose = that.formatter.removeInsignificantZero(infusionItem[i].FinalDose);
					infusion.FinalDoseu = infusionItem[i].FinalDoseu;
					infusion.UOMSelectedKey = infusionItem[i].Recquanu;
					infusion.ActiveIngre = infusion.Drugtyp === "2" ? true : false;
					infusion.Solution = infusion.Drugtyp === "3" ? true : false;
					infusion.UOMList = [];

					if (infusion.ActiveIngre) {
						currentObject.MainDrug = infusionItem[i].Drugid;
					}

					var infDose = oData.InfusionDoseUnitSet.results;
					for (var j = 0; j < infDose.length; j++) {
						if (infusion.Drugid === infDose[j].Drugid) {
							infusion.UOMList.push(infDose[j]);
						}
					}

					infModel.push(infusion);
				}
			}

			currentObject.InfusionItem = infModel;

			return currentObject;
		},

		handleVHItemInfDesc: function(oControlEvent) {
			var oItemDesc = oControlEvent.getSource();

			var sValue = oControlEvent.getParameter("suggestValue");

			var oBindingInfo = oItemDesc.getBindingInfo("suggestionRows");
			if (!oBindingInfo.parameters) {
				oBindingInfo.parameters = {};
			}
			if (!oBindingInfo.parameters.custom) {
				oBindingInfo.parameters.custom = {};
			}
			oBindingInfo.parameters.custom.search = sValue;

			var jsonmodel = this.getModel("jsonmodel");
			var patientObj = jsonmodel.getProperty("/patientDetail");
			var aFilters = [];
			var sPurpose = "3";
			if (patientObj.OUTYPE === "2") {
				var SelectedPurpose = this.byId("multipleMORadioIPDOPD").getSelectedIndex();
				if (SelectedPurpose === 1) { //OPD
					sPurpose = "1";
				}
			}
			var sOrderType = "40"; //Dispensing
			if (sPurpose === "3") {
				//IPD
				sOrderType = (jsonmodel.getProperty("/dischargeMode")) ? "45" : "70"; // check discharge if true ordertype = 'Discharge' if not ordertype = 'Inpatient'
			}
			var oFilterPurpose = new sap.ui.model.Filter("Purpose", sap.ui.model.FilterOperator.EQ, sPurpose);
			aFilters.push(oFilterPurpose);
			var oFilterOrderType = new sap.ui.model.Filter("OrderType", sap.ui.model.FilterOperator.EQ, sOrderType);
			aFilters.push(oFilterOrderType);

			if (oItemDesc.getId() === "inputMOInfSearch") {

				// var oFilters = [];
				var infFilter = new sap.ui.model.Filter("InfusionFlag", sap.ui.model.FilterOperator.EQ, "X");
				// oFilters.push(infFilter);
				aFilters.push(infFilter);

				// oBindingInfo.filters = oFilters;
			}

			oBindingInfo.filters = aFilters;

			oItemDesc.bindAggregation("suggestionRows", oBindingInfo);
		},

		handleVHInfOrderSelect: function(oControlEvent) {
			var that = this;
			var jsonmodel = that.getModel("jsonmodel");
			var pathInf = "/editingModel/InfusionItem";
			var infObj = jsonmodel.getProperty(pathInf);

			if (infObj.length === 3) {
				var errorStr = this.getResourceBundle().getText("MaxInfusion");
				this.dialogErrorMessage(errorStr, "Error", false);
				sap.ui.getCore().byId("inputMOInfSearch").setValue("");
				return;
			}

			var selectedObj = oControlEvent.getParameters().selectedRow.getBindingContext().getObject();

			if (selectedObj.Drugid === sap.ui.getCore().byId("drugID").getValue()) {
				errorStr = this.getResourceBundle().getText("AddMainDrug");
				this.dialogErrorMessage(errorStr, "Error", false);
				sap.ui.getCore().byId("inputMOInfSearch").setValue("");
				return;
			}

			var oDataModel = this.getModel();
			var readPath = "/DrugInfoSet(Drugid='" + selectedObj.Drugid + "')/";

			var patientObj = jsonmodel.getProperty("/patientDetail");
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			var vma = "";
			// if (loggedOnUser.isPhysician === 'X') {
			if (loggedOnUser.isPhysician === 'X' || this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
				vma = loggedOnUser.VMA;
			} else {
				var overideVMA = jsonmodel.getProperty("/overridePhysicianInfo");
				vma = overideVMA.VMA;
			}
			var sCheckRestrictDrug = "X";
			if (this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
				// ignore restrict drug when mode med_comrec
				sCheckRestrictDrug = "";
			}

			var filterStr = "Patnr eq '" + patientObj.PATNR + "' and DeptOU eq '" + patientObj.DEPTOU + "' and TreatOU eq '" + patientObj.TREAOU +
				"' and Einri eq '" + patientObj.EINRI + "' and Falnr eq '" + patientObj.FALNR + "' and Movement eq '" + patientObj.MOVEMENT +
				"' and Bewty eq '" + patientObj.BEWTY + "' and PhysicianId eq '" + vma + "' and InfusionFlag eq 'X' and CheckRestrictDrug eq '" +
				sCheckRestrictDrug + "'";

			oDataModel.read(readPath, {
				urlParameters: {
					"$expand": "DosageUnitSet,InfusionDoseUnitSet,InfusionFRateDurUnitSet,InfusionFRateADRateSet,InfusionItemSet,InfusionItemSet,StdOrdMOSet",
					"$filter": filterStr
				},
				success: function(oData, response) {
					var max = -1;
					for (var i = 0; i < infObj.length; i++) {
						if (infObj[i].Solution === true) {
							infObj[i].Solution = false;
							infObj[i].Drugtyp = "1";
						}
						if (!isNaN(infObj[i].InfSeqNo) && parseInt(infObj[i].InfSeqNo) > 0) {
							max = parseInt(infObj[i].InfSeqNo);
						}
					}

					var inf = {};
					inf.InfSeqNo = (max + 1).toString();
					inf.IsNew = true;
					inf.Solution = true;
					inf.ActiveIngre = false;
					inf.Drugtyp = "3";
					inf.Drugid = oData.Drugid;
					inf.DrugName = oData.DrugName;
					inf.Motx = oData.Descrlt;
					inf.UOMList = oData.InfusionDoseUnitSet.results;
					inf.Recquan = that.formatter.removeInsignificantZero(oData.Quan);
					inf.RecquanVS = "None";
					inf.UOMSelectedKey = oData.BaseUnit;
					inf.Recquanu = oData.BaseUnit;
					inf.FinalDose = that.formatter.removeInsignificantZero(oData.FinalDose);
					inf.FinalDoseu = oData.FinalDoseu;
					for (var j = 0; j < oData.DosageUnitSet.results.length; j++) {
						if (oData.DosageUnitSet.results[j].Unit === inf.UOMSelectedKey) {
							inf.Recquan = that.formatter.removeInsignificantZero(oData.DosageUnitSet.results[j].Quant);
							break;
						}
					}
					// inf = that.setMatrixforMOFields(inf);
					infObj.push(inf);

					jsonmodel.setProperty(pathInf, infObj);
					sap.ui.getCore().byId("inputMOInfSearch").setValue("");

					if (infObj.length > 1) {
						sap.ui.getCore().byId("btnCalInfMO").setEnabled(true);
						sap.ui.getCore().byId("inputMOIssue").setEnabled(false);
						sap.ui.getCore().byId("inputMOIssue").setValue("");
						sap.ui.getCore().byId("inputMOIssueUnit").setValue("");
					}

					jsonmodel.refresh();
				},
				error: function(oError) {
					// that.debugJSONObject(oError);
					var error = JSON.parse(oError.responseText).error.message.value;
					that.dialogErrorMessage(error, "Error", false);
				}
			});

		},

		fnFindMax: function(aItemsLocal, sKey) {
			var max = 0;
			aItemsLocal.map(function(oItem) {
				if (!isNaN(oItem[sKey]) && parseInt(oItem[sKey]) > max) {
					max = parseInt(oItem[sKey]);
				}
			});
			return max;
		},

		onCalTotalPriceForMultiDialog: function() {

			var jsonmodel = this.getModel("jsonmodel");
			var path = "/AddMultipleDialogData/infusion";
			var infData = jsonmodel.getProperty(path);
			var patientObj = jsonmodel.getProperty("/patientDetail");
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			var vma = "";
			// if (loggedOnUser.isPhysician === 'X') {
			if (loggedOnUser.isPhysician === 'X' || this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
				vma = loggedOnUser.VMA;
			} else {
				var overideVMA = jsonmodel.getProperty("/overridePhysicianInfo");
				vma = overideVMA.VMA;
			}
			var noError = true;

			var calModel = {};
			var orderSetPatient = {};
			var orderSetPatientSet = [];
			var infusionSet = [];

			var drugID = this.byId("drugID").getValue();
			var inputOrderTypeId = this.byId("inputOrderType").getSelectedKey();
			var input3008 = this.byId("inputMO3008").getSelected();

			var inputAdminRouteId = this.byId("inputAdminRoute").getSelectedItem() === null ? "" : this.byId(
				"inputAdminRoute").getSelectedItem().getBindingContext().getObject().Aprouid;
			var inputMODosage = this.byId("inputMODosage").getValue();
			var inputMODosageUnit = this.byId("inputMODosageUnit").getSelectedKey();

			var inputMOCycle = this.byId("inputMOCycle").getSelectedItem() === null ? "" : this.byId(
				"inputMOCycle").getSelectedItem().getText();

			var inputPriority = this.byId("inputPriority").getState();
			var priority = "";
			if (inputPriority === false) {
				priority = "010";
			} else {
				priority = "020";
			}

			var inputMOIssue = this.byId("inputMOIssue").getValue();
			var inputMOIssueUnit = this.byId("inputMOIssueUnit").getValue();

			var inputMOLocalId = this.byId("inputMOLocal").getSelectedKey();
			var inputMOPRN = this.byId("inputMOPRN").getSelected();
			var inputMODur = this.byId("inputMODur").getValue();
			var inputMODurUnit = this.byId("inputMODurUnit").getSelectedKey();
			var inputMOCheckCond = this.byId("inputMOCheckCon").getValue();
			var inputMOComment = this.byId("inputMOComment").getValue();
			var inputMOMeal = this.byId("inputMOMeal").getSelectedKey();
			var inputMOMon = this.byId("inputMOMon").getSelected();
			var inputMOTue = this.byId("inputMOTue").getSelected();
			var inputMOWed = this.byId("inputMOWed").getSelected();
			var inputMOThu = this.byId("inputMOThu").getSelected();
			var inputMOFri = this.byId("inputMOFri").getSelected();
			var inputMOSat = this.byId("inputMOSat").getSelected();
			var inputMOSun = this.byId("inputMOSun").getSelected();
			var inputMODateFrom = this.byId("inputMODateFrom").getDateValue();
			var inputMOTimeFrom = this.byId("inputMOTimeFrom").getValue();
			var purpose = this.byId("purpose").getValue();

			calModel.Drugid = drugID;
			calModel.Motypid = inputOrderTypeId;
			calModel.Purpose = purpose;
			calModel.Compound = this.formatter.convertBooleanValueToX(input3008);
			calModel.Route = inputAdminRouteId;
			calModel.Dose = this.formatter.formatEmptyDecimal(inputMODosage);
			calModel.DoseUnit = inputMODosageUnit;
			calModel.CycleCode = inputMOCycle;
			calModel.Moprint = priority;
			calModel.Dispquan = this.formatter.formatEmptyDecimal(inputMOIssue);
			// calModel.Dispquan = calModel.Dispquan.toFixed(calModel.Dispquan); // this function not used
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
			calModel.AdminStartDate = this.formatter.formatDateToOdata(inputMODateFrom);
			calModel.AdminStartTime = this.formatter.formatTimeStrToOdata(inputMOTimeFrom);

			if (infData.length > 1) {
				calModel.SolutionFlag = "X";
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

			this.setAppBusy();

			var that = this;
			var oDataModel = this.getModel();
			oDataModel.create("/MedicalOrderSet", calModel, {
				success: function(oData, response) {
					that.byId("TotalPrice").setValue(oData.TotalPrice);
					that.setAppNotBusy();
				},
				error: function(oError) {

				}
			});

			return noError;

		},

		onOrderDeleteFromList: function(oEvent) {
			var fullPath = oEvent.getSource().oPropagatedProperties.oBindingContexts.jsonmodel.getPath();
			var jsonmodel = this.getModel("jsonmodel");
			var cutIndex = fullPath.lastIndexOf("/");
			var arrayPath = fullPath.slice(0, cutIndex);
			var arrayIndex = fullPath.slice(cutIndex + 1);
			var arrayObject = jsonmodel.getObject(arrayPath);
			var itemNo = arrayObject[arrayIndex].ItemNo;
			var that = this;

			var dialog = new Dialog({
				title: 'ยืนยันการยกเลิก',
				state: "Error",
				icon: "sap-icon://sys-cancel-2",
				type: 'Message',
				content: new Text({
					text: 'คุณต้องการยกเลิกรายการดังกล่าวหรือไม่?'
				}),
				beginButton: new Button({
					text: 'Confirm',
					type: 'Accept',
					press: function() {

						var path = "";
						if (!arrayObject[arrayIndex].ContinuousOrd) {
							path = "/reviewModel/orderListOneDay";
						} else {
							path = "/reviewModel/orderListContinuous";
						}

						var reviewModelList = jsonmodel.getProperty(path);

						for (var i = 0; i < reviewModelList.length; i++) {
							if (reviewModelList[i].ItemNo === itemNo &&
								reviewModelList[i].type === "MO") {
								reviewModelList[i].editingFlag = false;
								reviewModelList[i].color = "none";
								break;
							}
						}

						arrayObject.splice(arrayIndex, 1);
						jsonmodel.setProperty(path, reviewModelList);
						jsonmodel.refresh(true);
						that.fillBGColor();
						if (arrayObject.length === 0) {
							// discard
							that.fnClearDataWhenDiscard();
						}

						dialog.close();
					}
				}),
				endButton: new Button({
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
		},

		onOrderEditDialog: function(oEvent) {
			var selectedPath = oEvent.getSource().oPropagatedProperties.oBindingContexts.jsonmodel.getPath();
			var jsonmodel = this.getModel("jsonmodel");
			var oTarget = jsonmodel.getObject(selectedPath);

			this.fnPrepareDataforCalculation(oTarget, false);

			var cloneArray = $.extend({}, oTarget);
			var cloneEdit = $.extend({}, cloneArray);
			if (oTarget.InfusionItem) { //Deep Clone Array of objects
				delete cloneArray.InfusionItem;
				cloneArray.InfusionItem = $.extend(true, [], oTarget.InfusionItem);
				delete cloneEdit.InfusionItem;
				cloneEdit.InfusionItem = $.extend(true, [], oTarget.InfusionItem);
			}
			cloneEdit.IsEnableDayofWeek = true;
			var aCycleList = jsonmodel.getProperty("/cacheCycle");
			if (cloneEdit.CycleCode && aCycleList && aCycleList.length > 0) {
				for (var iIndexCycle = 0; iIndexCycle < aCycleList.length; iIndexCycle++) {
					if (aCycleList[iIndexCycle].N1id === cloneEdit.CycleCode) {
						cloneEdit.IsEnableDayofWeek = this.formatter.convertABAPFlagToBoolean(aCycleList[iIndexCycle].IsEnableDayofWeek);
						break;
					}
				}
			}
			this.savedPath = selectedPath;
			jsonmodel.setProperty("/beforeEditModel", cloneArray);
			jsonmodel.setProperty("/editingModel", cloneEdit);

			this.onOpenMOItemDialog(cloneEdit);
		},

		onOpenMOItemDialog: function(moData) {
			if (!this._oMOItemDialog) {
				this._oMOItemDialog = sap.ui.xmlfragment("com.siph.orderset.entry.view.orderreview.MOItemDialog", this);
				this.getView().addDependent(this._oMOItemDialog);
				this._oMOItemDialog.setEscapeHandler(this.closeMOItemDialog.bind(this));
				this._oMOItemDialog.addStyleClass("sapUiSizeCompact");
			}
			this.setStatusforMOFields(moData);
			this._oMOItemDialog.open();

		},

		fnOnMOAddFavorite: function(oEvent) {
			var selectedPath = oEvent.getSource().oPropagatedProperties.oBindingContexts.jsonmodel.getPath();
			var jsonmodel = this.getModel("jsonmodel");
			var arrayObject = jsonmodel.getObject(selectedPath);
			var cloneArray = $.extend({}, arrayObject);
			var oPatientDetail = jsonmodel.getProperty("/patientDetail");
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			var vma = "";
			// if (loggedOnUser.isPhysician === 'X') {
			if (loggedOnUser.isPhysician === 'X' || this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
				vma = loggedOnUser.VMA;
			} else {
				var overideVMA = jsonmodel.getProperty("/overridePhysicianInfo");
				vma = overideVMA.VMA;
			}
			var favoriteData = {};
			favoriteData.Einri = oPatientDetail.EINRI;
			favoriteData.PhysicianId = vma;
			favoriteData.OrderType = "MO";
			var oFavHeaderSet = {
				DocfavId: "",
				Einri: favoriteData.Einri,
				PhysicianId: favoriteData.PhysicianId,
				Indicator: "A"
			};
			favoriteData.DoctorOrdFavHeaderSet = [];
			favoriteData.DoctorOrdFavHeaderSet.push(oFavHeaderSet);
			favoriteData.DoctorOrdFavPOSet = [];
			favoriteData.DoctorOrdFavCOSet = [];
			favoriteData.DoctorOrdFavMOSet = [];
			favoriteData.DoctorOrdFavMOInfSet = [];
			// call fullfill data
			this.populateMOFavorite(favoriteData, cloneArray);
			// call method to send data to back-end
			this.fnOrderAddFavorite(favoriteData);
		},

		fnOnMOAddFavoriteMODialog: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var oTargetObject = jsonmodel.getProperty("/editingModel");
			var oCloneTarget = $.extend({}, oTargetObject);
			var oPatientDetail = jsonmodel.getProperty("/patientDetail");
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			var vma = "";
			// if (loggedOnUser.isPhysician === 'X') {
			if (loggedOnUser.isPhysician === 'X' || this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
				vma = loggedOnUser.VMA;
			} else {
				var overideVMA = jsonmodel.getProperty("/overridePhysicianInfo");
				vma = overideVMA.VMA;
			}
			var favoriteData = {};
			favoriteData.Einri = oPatientDetail.EINRI;
			favoriteData.PhysicianId = vma;
			favoriteData.OrderType = "MO";
			var oFavHeaderSet = {
				DocfavId: "",
				Einri: favoriteData.Einri,
				PhysicianId: favoriteData.PhysicianId,
				Indicator: "A"
			};
			favoriteData.DoctorOrdFavHeaderSet = [];
			favoriteData.DoctorOrdFavHeaderSet.push(oFavHeaderSet);
			favoriteData.DoctorOrdFavPOSet = [];
			favoriteData.DoctorOrdFavCOSet = [];
			favoriteData.DoctorOrdFavMOSet = [];
			favoriteData.DoctorOrdFavMOInfSet = [];
			// call fullfill data
			this.populateMOFavorite(favoriteData, oCloneTarget);
			// call method to send data to back-end
			this.fnOrderAddFavorite(favoriteData);
		},

		populateMOFavorite: function(favoriteData, moData) {

			var favoriteMOData = {};
			favoriteMOData.Indicator = "A";
			favoriteMOData.ContinuousOrd = this.formatter.convertBooleanValueToX(moData.ContinuousOrd);
			favoriteMOData.SolutionFlag = this.formatter.convertBooleanValueToX(moData.SolutionFlag);
			favoriteMOData.Drugid = (moData.Drugid) ? moData.Drugid : "";
			favoriteMOData.Drugname = (moData.DrugName) ? moData.DrugName : "";
			favoriteMOData.Motx = (moData.Motx) ? moData.Motx : "";
			favoriteMOData.Moprint = (moData.Moprint) ? "020" : "010";
			favoriteMOData.Moprn = this.formatter.convertBooleanValueToX(moData.Moprn);
			favoriteMOData.Compound = this.formatter.convertBooleanValueToX(moData.Compound);
			favoriteMOData.Prncstx = (moData.Prncstx) ? moData.Prncstx : "";
			// if (favoriteMOData.Prncstx) {
			// 	if (favoriteMOData.PrncstxLtx) {
			// 		favoriteMOData.PrncstxLtx = favoriteMOData.PrncstxLtx.substring(favoriteMOData.Prncstx.length, favoriteMOData.PrncstxLtx.length);
			// 		favoriteMOData.PrncstxLtx = favoriteMOData.Prncstx + favoriteMOData.PrncstxLtx;
			// 	} else {
			// 		favoriteMOData.PrncstxLtx = favoriteMOData.Prncstx;
			// 	}
			// }
			if (favoriteMOData.Prncstx && favoriteMOData.PrncstxLtx) {
				// favoriteMOData.PrncstxLtx = favoriteMOData.PrncstxLtx.substring(favoriteMOData.Prncstx.length, favoriteMOData.PrncstxLtx.length);
				// favoriteMOData.PrncstxLtx = favoriteMOData.Prncstx + favoriteMOData.PrncstxLtx;
				if (favoriteMOData.PrncstxLtx.length > 80 || favoriteMOData.PrncstxLtx.indexOf("\n") > -1) {
					favoriteMOData.PrncstxLtx = favoriteMOData.PrncstxLtx.substring(favoriteMOData.Prncstx.length, favoriteMOData.PrncstxLtx.length);
					favoriteMOData.PrncstxLtx = favoriteMOData.Prncstx + favoriteMOData.PrncstxLtx;
				} else {
					favoriteMOData.PrncstxLtx = favoriteMOData.Prncstx;
				}
			} else {
				favoriteMOData.PrncstxLtx = favoriteMOData.Prncstx;
			}
			favoriteMOData.Dose = this.formatter.formatEmptyDecimal(moData.Dose);
			favoriteMOData.DoseUnit = (moData.DoseUnit) ? moData.DoseUnit : "";
			// favoriteMOData.DoseUnitDesc = (moData.DoseUnitDesc) ? moData.DoseUnitDesc : "";
			favoriteMOData.Aprouid = (moData.Aprouid) ? moData.Aprouid : "";
			favoriteMOData.AprouDesc = (moData.RouteDesc) ? moData.RouteDesc : "";
			favoriteMOData.Locid = (moData.Locid) ? moData.Locid : "";
			favoriteMOData.Locdesc = (moData.Locdesc) ? moData.Locdesc : "";
			favoriteMOData.CycleCode = (moData.CycleCode) ? moData.CycleCode : "";
			favoriteMOData.CycleText = (moData.CycleText) ? moData.CycleText : "";
			favoriteMOData.Ordur = this.formatter.formatEmptyDecimal(moData.Ordur);
			favoriteMOData.Orduru = (moData.Orduru) ? moData.Orduru : "";
			favoriteMOData.OrduruDesc = (moData.OrduruDesc) ? moData.OrduruDesc : "";
			favoriteMOData.Dispquan = this.formatter.formatEmptyDecimal(moData.Dispquan);
			favoriteMOData.Dispquanu = (moData.Dispquanu) ? moData.Dispquanu : "";
			favoriteMOData.Pdur = this.formatter.formatEmptyDecimal(moData.Pdur);
			favoriteMOData.Pduru = (moData.Pduru) ? moData.Pduru : "";
			favoriteMOData.Meal = (moData.Meal) ? moData.Meal : "";
			favoriteMOData.Mon = this.formatter.convertBooleanValueToX(moData.Mon);
			favoriteMOData.Tue = this.formatter.convertBooleanValueToX(moData.Tue);
			favoriteMOData.Wed = this.formatter.convertBooleanValueToX(moData.Wed);
			favoriteMOData.Thu = this.formatter.convertBooleanValueToX(moData.Thu);
			favoriteMOData.Fri = this.formatter.convertBooleanValueToX(moData.Fri);
			favoriteMOData.Sat = this.formatter.convertBooleanValueToX(moData.Sat);
			favoriteMOData.Sun = this.formatter.convertBooleanValueToX(moData.Sun);
			favoriteMOData.Mostx = (moData.Mostx) ? moData.Mostx : "";
			favoriteMOData.DurstrOut = this.formatter.formatEmptyDecimal(moData.DurstrOut);
			favoriteMOData.Durstru = (moData.Durstru) ? moData.Durstru : "";
			favoriteMOData.Calcdur = this.formatter.formatEmptyDecimal(moData.Calcdur);
			favoriteMOData.Calcduru = (moData.Calcduru) ? moData.Calcduru : "";
			favoriteMOData.Adrate = this.formatter.formatEmptyDecimal(moData.Adrate);
			favoriteMOData.Adrateu = (moData.Adrateu) ? moData.Adrateu : "";
			favoriteMOData.Adrateo = this.formatter.formatEmptyDecimal(moData.Adrateo);
			favoriteMOData.Adrateou = (moData.Adrateou) ? moData.Adrateou : "";
			favoriteMOData.Indisdos = (moData.Indisdos) ? moData.Indisdos : "";
			favoriteMOData.Disppkg = (moData.Disppkg) ? moData.Disppkg : "";
			favoriteMOData.StrgthDos = (moData.Strgthdos) ? moData.Strgthdos : "";
			favoriteMOData.CompUsed = (moData.CompUsed) ? moData.CompUsed : "";
			favoriteMOData.CompType = (moData.CompType) ? moData.CompType : "";
			//favoriteMOData.DoseOut = this.formatter.formatEmptyDecimal(moData.DoseOut);
			//favoriteMOData.DoseUnitOut = (moData.DoseUnitOut) ? moData.DoseUnitOut : "";

			favoriteData.DoctorOrdFavMOSet.push(favoriteMOData);

			for (var i = 0; i < moData.InfusionItem.length; i++) {
				var favoriteMOInfData = {};
				favoriteMOInfData.InfSeqNo = (moData.InfusionItem[i].InfSeqNo) ? moData.InfusionItem[i].InfSeqNo : "";
				favoriteMOInfData.Drugid = (moData.InfusionItem[i].Drugid) ? moData.InfusionItem[i].Drugid : "";
				favoriteMOInfData.Drugname = (moData.InfusionItem[i].DrugName) ? moData.InfusionItem[i].DrugName : "";
				favoriteMOInfData.Motx = (moData.InfusionItem[i].Motx) ? moData.InfusionItem[i].Motx : "";
				favoriteMOInfData.Drugtyp = (moData.InfusionItem[i].Drugtyp) ? moData.InfusionItem[i].Drugtyp : "";
				favoriteMOInfData.Recquan = this.formatter.formatEmptyDecimal(moData.InfusionItem[i].Recquan);
				favoriteMOInfData.Recquanu = (moData.InfusionItem[i].Recquanu) ? moData.InfusionItem[i].Recquanu : "";
				favoriteMOInfData.FinalDose = this.formatter.formatEmptyDecimal(moData.InfusionItem[i].FinalDose);
				favoriteMOInfData.FinalDoseu = (moData.InfusionItem[i].FinalDoseu) ? moData.InfusionItem[i].FinalDoseu : "";
				favoriteData.DoctorOrdFavMOInfSet.push(favoriteMOInfData);
			}

		},

		setStatusforMOFields: function(moData) {
			//Disable Fields
			if (moData.Indisdos === "X") {

				sap.ui.getCore().byId("inputMODosage").setEnabled(false);
				sap.ui.getCore().byId("inputMODosageUnit").setEnabled(false);
				sap.ui.getCore().byId("inputMOIssue").setEnabled(true);
				sap.ui.getCore().byId("labelMOIssue").setRequired(true);
				sap.ui.getCore().byId("indisdos").setValue("X");

			} else {

				if (moData.Strgthdos === "1" ||
					moData.Strgthdos === "2" ||
					moData.Strgthdos === "3") {
					sap.ui.getCore().byId("inputMODosageUnit").setEnabled(false);
				} else {
					sap.ui.getCore().byId("inputMODosageUnit").setEnabled(true);
				}

				var sIssueQTY = "";

				sap.ui.getCore().byId("inputMODosage").setEnabled(true);
				sap.ui.getCore().byId("inputMODosageUnit").setEnabled(true);
				var inputMOIssue = sap.ui.getCore().byId("inputMOIssue");
				if (moData.Motypid === "40" ||
					moData.Motypid === "45" ||
					moData.Motypid === "60") {
					sIssueQTY = this.formatter.removeInsignificantZero(moData.Dispquan);
					if (!isNaN(parseFloat(sIssueQTY))) {
						inputMOIssue.setValue(parseFloat(sIssueQTY).toFixed(moData.DispquanuDec));
					}
					sap.ui.getCore().byId("inputMOIssueUnit").setValue(moData.Dispquanu);
					if (moData.Motypid !== "45" && (moData.CycleCode === "STAT" || moData.CurrentMed === "X")) {
						inputMOIssue.setEnabled(false);
					} else {
						inputMOIssue.setEnabled(true);
					}
					if (moData.CurrentMed === "X" || (moData.Motypid === "45" && moData.CycleCode === "STAT")) {
						moData.OrdurEnabled = false;
						moData.OrduruEnabled = false;
					}
					if (moData.CpoeType.trim().toUpperCase() === this._sIVFluid) {
						if ((moData.Motypid === "45" && moData.CurrentMed === "") ||
							((moData.Motypid === "40" || moData.Motypid === "60") && (!moData.Moprint))) {
							moData.OrdurEnabled = true;
							moData.OrduruEnabled = true;
						}
					}
				} else if (moData.Motypid === "70" ||
					moData.Motypid === "80") {
					if (moData.Disppkg !== "") {
						sap.ui.getCore().byId("inputMOIssue").setEnabled(true);
						sap.ui.getCore().byId("labelMOIssue").setRequired(true);
					} else {
						sap.ui.getCore().byId("inputMOIssue").setEnabled(false);
					}
					if (moData.CpoeType.trim().toUpperCase() === this._sIVFluid && !moData.Moprint) {
						moData.OrdurEnabled = true;
						moData.OrduruEnabled = true;
					}
					if ((moData.UNDIVUNITIND === "" && moData.InfusionItem.length <= 1) || (moData.UNDIVUNITIND === "X" && moData.Disppkg !== "")) {
						sIssueQTY = this.formatter.removeInsignificantZero(moData.Dispquan);
						if (!isNaN(parseFloat(sIssueQTY))) {
							inputMOIssue.setValue(parseFloat(sIssueQTY).toFixed(moData.DispquanuDec));
						}
					} else {
						inputMOIssue.setValue("");
					}
					if (moData.Motypid === "80") {
						sap.ui.getCore().byId("inputMO3008").setEnabled(true);
					}
				} else if (moData.Motypid === "20") {
					if (moData.CpoeType.trim().toUpperCase() === this._sIVFluid && !moData.Moprint) {
						moData.OrdurEnabled = true;
						moData.OrduruEnabled = true;
					}
				}

				sap.ui.getCore().byId("inputMOMeal").setEnabled(moData.MealEnabled);

			}

			var jsonmodel = this.getModel("jsonmodel");
			var patientDetail = jsonmodel.getProperty("/patientDetail");
			//Load VH For OrderType Dropdown
			if (moData.Purpose === "3") //IPD  1
			{
				jsonmodel.setProperty("/MOHelpOrderTypeSet", jsonmodel.getProperty("/cacheIPDMOOrderType"));
			} else if (moData.Purpose === "1") //OPD 2
			{
				jsonmodel.setProperty("/MOHelpOrderTypeSet", jsonmodel.getProperty("/cacheOPDMOOrderType"));
			} else //Common
			{
				jsonmodel.setProperty("/MOHelpOrderTypeSet", jsonmodel.getProperty("/cacheCommonMOOrderType"));
			}

			if (moData.Moprint === false) { // "010"

				sap.ui.getCore().byId("inputMOPRN").setEnabled(true);

			} else if (moData.Moprint === true && moData.Motypid !== "45") { //"020"
				sap.ui.getCore().byId("inputMOPRN").setEnabled(false);
				sap.ui.getCore().byId("inputMOCycle").setEnabled(false);
				sap.ui.getCore().byId("inputMOCon").setEnabled(false);
				sap.ui.getCore().byId("inputMOOneDay").setEnabled(false);
			}

			// start comment old logic
			// if (sap.ui.getCore().byId("inputMOIssue").getEnabled() === false) {
			// 	sap.ui.getCore().byId("inputMOIssue").setValue("");
			// 	sap.ui.getCore().byId("inputMOIssueUnit").setValue("");
			// }
			// end comment old logic

			if (moData.Moprn === true) {
				sap.ui.getCore().byId("labelMOCheckCon").setRequired(true);
			}

			if (moData.BolusDose === true) {
				sap.ui.getCore().byId("labelMOFlowDosage").setRequired(false);
			} else {
				sap.ui.getCore().byId("labelMOFlowDosage").setRequired(true);
			}

			if (moData.DateTo !== null) {
				if (moData.DateFrom === "") {
					sap.ui.getCore().byId("inputMOTimeTo").setDateValue(new Date()); //To set time to current as time from
				}
			} else {
				sap.ui.getCore().byId("inputMOTimeTo").setValue("");
			}

			if (moData.DateFrom === "" && patientDetail.MODE === "" && !jsonmodel.getProperty("/medReconcileMode")) {
				sap.ui.getCore().byId("inputMODateFrom").setDateValue(new Date());
				sap.ui.getCore().byId("inputMOTimeFrom").setDateValue(new Date());
			}

			// For add medication OPD to case type IPD 

			if (moData.Purpose === "1" && moData.CaseType === "1" && moData.Meordid === "") { //Only set field for new order
				sap.ui.getCore().byId("inputMODurUnit").setEnabled(false);
				sap.ui.getCore().byId("inputPriority").setEnabled(false);
				sap.ui.getCore().byId("inputMOCycle").setEnabled(false);
				sap.ui.getCore().byId("inputMODateFrom").setEnabled(false);
				sap.ui.getCore().byId("inputMOTimeFrom").setEnabled(false);
			}

			if (this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
				// comment in case edit and close and re-open dialog value lost
				// sap.ui.getCore().byId("inputMODateFrom").setDateValue(null);
				// sap.ui.getCore().byId("inputMOTimeFrom").setDateValue(null);
				sap.ui.getCore().byId("inputMODateFrom").setEnabled(false);
				sap.ui.getCore().byId("inputMOTimeFrom").setEnabled(false);
				if (this.formatter.isReconcileByMOTypeID(moData.Motypid)) {
					sap.ui.getCore().byId("inputMOIssue").setEnabled(false);
					sap.ui.getCore().byId("labelMOIssue").setRequired(false);
				}
			}

			//sap.ui.getCore().byId("mainDrug").setValue(infusion.drugID); //Put mainDrug in model

			if (moData.InfusionItem.length > 1) {
				sap.ui.getCore().byId("inputMOIssue").setEnabled(false);
				sap.ui.getCore().byId("labelMOIssue").setRequired(false);
				sap.ui.getCore().byId("btnCalInfMO").setEnabled(true);
				sap.ui.getCore().byId("inputMODosage").setValue(this.formatter.removeInsignificantZero(moData.Dose));
				sap.ui.getCore().byId("inputMODosageUnit").setVisible(false);
				sap.ui.getCore().byId("inputMODosageUnit").setSelectedKey(moData.Agentid + moData.DoseUnit);
				sap.ui.getCore().byId("inputMODosageUnitInf").setVisible(true);
				sap.ui.getCore().byId("inputMODosageUnitInf").setValue(moData.DoseUnit);
				sap.ui.getCore().byId("inputMODosage").setEnabled(false);
			} else if (moData.InfusionItem.length === 1 || moData.InfusionItem.length === 0) {
				sap.ui.getCore().byId("inputMODosageUnit").setVisible(true);
				sap.ui.getCore().byId("inputMODosageUnitInf").setVisible(false);
			}

		},

		closeMOItemDialog: function(saveMO) {
			if (this._oMOItemDialog) {
				this._oMOItemDialog.close();
				this._oMOItemDialog.destroy();
				this._oMOItemDialog = undefined;
				var jsonmodel = this.getModel("jsonmodel");
				var sPath = "";
				if (saveMO !== true) {
					sPath = "/beforeEditModel";
				} else {
					sPath = "/editingModel";
				}
				var oTarget = jsonmodel.getProperty(sPath);
				jsonmodel.setProperty(this.savedPath, oTarget);
			}
		},

		validateMOBeforeCal: function() {
			var isFail = false;

			var inputMODosage = sap.ui.getCore().byId("inputMODosage");
			var inputMOFlowDosage = sap.ui.getCore().byId("inputMOFlowDosage");
			var inputMOBolus = sap.ui.getCore().byId("inputMOBolus");
			var vBoxFlowrate = sap.ui.getCore().byId("FlowrateVBox");

			if (inputMODosage.getValue() === '') {
				isFail = true;
				inputMODosage.focus();
				inputMODosage.setValueState("Error");
			} else {
				inputMODosage.setValueState("None");
			}

			if (vBoxFlowrate.getVisible() && inputMOBolus.getSelected() === false) {
				if (inputMOFlowDosage.getValue() === "") {
					isFail = true;
					inputMOFlowDosage.focus();
					inputMOFlowDosage.setValueState("Error");
				} else {
					inputMOFlowDosage.setValueState("None");
				}
			}

			if (isFail) {
				sap.ui.getCore().byId("inputMOMessageStrip").setVisible(true);
			} else {
				sap.ui.getCore().byId("inputMOMessageStrip").setVisible(false);
			}

			return isFail;
		},

		fnValidateDialogMO: function() {
			var jsonmodel = this.getModel("jsonmodel");
			var oEditModel = jsonmodel.getProperty("/editingModel");
			var infPath = "/editingModel/InfusionItem";
			var aInfusion = jsonmodel.getProperty(infPath);
			var isFail = false;

			var inputMODosage = sap.ui.getCore().byId("inputMODosage");
			var inputMOFlowDosage = sap.ui.getCore().byId("inputMOFlowDosage");
			var inputMOBolus = sap.ui.getCore().byId("inputMOBolus");
			var vBoxFlowrate = sap.ui.getCore().byId("FlowrateVBox");
			if (aInfusion.length > 0) {
				if (inputMODosage.getValue() === '') {
					isFail = true;
					inputMODosage.focus();
					inputMODosage.setValueState("Error");
				} else {
					inputMODosage.setValueState("None");
				}
				if (vBoxFlowrate.getVisible() && inputMOBolus.getSelected() === false) {
					if (inputMOFlowDosage.getValue() === "") {
						isFail = true;
						inputMOFlowDosage.focus();
						inputMOFlowDosage.setValueState("Error");
					} else {
						inputMOFlowDosage.setValueState("None");
					}
				}
			}
			var inputMOCycle = sap.ui.getCore().byId("inputMOCycle");
			if (inputMOCycle.getSelectedKey() === '') {
				isFail = true;
				inputMOCycle.focus();
				inputMOCycle.setValueState("Error");
			} else {
				inputMOCycle.setValueState("None");
			}

			// if (oEditModel.ExtDrug && oEditModel.ExtDrug === "X") {
			// 	if (inputMODosage.getValue() === '') {
			// 		isFail = true;
			// 		inputMODosage.focus();
			// 		inputMODosage.setValueState("Error");
			// 	} else {
			// 		inputMODosage.setValueState("None");
			// 	}
			// }

			var labelMOCheckCon = sap.ui.getCore().byId("labelMOCheckCon");
			var inputMOCheckCon = sap.ui.getCore().byId("inputMOCheckCon");
			if (labelMOCheckCon.getRequired() && inputMOCheckCon.getValue() === "") {
				isFail = true;
				inputMOCheckCon.focus();
				inputMOCheckCon.setValueState("Error");
			} else {
				inputMOCheckCon.setValueState("None");
			}

			var labelMOIssue = sap.ui.getCore().byId("labelMOIssue");
			var inputMOIssue = sap.ui.getCore().byId("inputMOIssue");
			if ((oEditModel.Indisdos === "X" && !this.formatter.isReconcileByMOTypeID(oEditModel.Motypid)) ||
				(labelMOIssue.getRequired() && inputMOIssue.getEnabled())) {
				if (inputMOIssue.getValue() === "") {
					isFail = true;
					inputMOIssue.focus();
					inputMOIssue.setValueState("Error");
				} else {
					inputMOIssue.setValueState("None");
				}
			}

			if (isFail) {
				sap.ui.getCore().byId("inputMOMessageStrip").setVisible(true);
			} else {
				sap.ui.getCore().byId("inputMOMessageStrip").setVisible(false);
			}
			return isFail;
		},

		onOKMOItemDialog: function(oEvent) {
			var oJSONModel = this.getView().getModel("jsonmodel");
			var oEditingModel = oJSONModel.getProperty("/editingModel");

			var oNewStartDate = null;
			var oNewEndDate = null;
			if (oEditingModel.Orduru === "DOS") {
				oNewStartDate = this.formatter.formatDatefromDateTime(oEditingModel.DateFrom, oEditingModel.TimeFrom);
				oNewEndDate = this.formatter.formatDatefromDateTime(oEditingModel.DateTo, oEditingModel.TimeTo);
			} else {
				oNewStartDate = oEditingModel.DateFrom;
				oNewEndDate = oEditingModel.DateTo;
			}
			oEditingModel.ContinuousOrd = this.formatter.isContinuousMO(oEditingModel.Orduru, oEditingModel.Ordur, oNewStartDate,
				oNewEndDate);
			if (parseInt(oEditingModel.Dispquan) === 1 && oEditingModel.CycleCode !== "STAT" && oEditingModel.FirstDoseInd && !oEditingModel.ContinuousOrd &&
				!(parseInt(oEditingModel.Ordur) > 1 && oEditingModel.Orduru === "DOS")) {
				this.fnCreateDialogChangetoStat();
				return;
			}
			var bValidateFail = false;
			bValidateFail = this.fnValidateDialogMO();
			if (!bValidateFail) {
				this.onCalInfusion(true, false, false);
			}
		},

		fnOnPressCalculate: function(oEvent) {
			this.onCalInfusion(false, false, true);
		},

		onCalInfusion: function(isNavigate, isFromIssueQTY, isCallFromRecipetoDose) {
			var jsonmodel = this.getModel("jsonmodel");
			var path = "/editingModel/InfusionItem";
			var infData = jsonmodel.getProperty(path);
			var patientObj = jsonmodel.getProperty("/patientDetail");
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			var editModel = jsonmodel.getProperty("/editingModel");
			if (editModel.CurrentMed === "X") { // if check current med don't calculate
				if (isNavigate) {
					this.closeMOItemDialog(true);
				}
				return;
			}

			if (isNavigate) {
				// add logic for phase 3
				isFromIssueQTY = true;
			}

			var vma = "";
			// if (loggedOnUser.isPhysician === 'X') {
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

			var drugID = sap.ui.getCore().byId("drugID").getValue();
			var sDrugName = editModel.DrugName;
			var inputOrderTypeId = sap.ui.getCore().byId("inputOrderType").getSelectedKey();
			var input3008 = sap.ui.getCore().byId("inputMO3008").getSelected();

			var inputAdminRouteId = sap.ui.getCore().byId("inputAdminRoute").getSelectedItem() === null ? "" : sap.ui.getCore().byId(
				"inputAdminRoute").getSelectedItem().getBindingContext().getObject().Aprouid;
			var inputMODosage = sap.ui.getCore().byId("inputMODosage").getValue();
			// var inputMODosageUnit = sap.ui.getCore().byId("inputMODosageUnit").getSelectedKey();
			var inputMODosageUnit = editModel.DoseUnit;
			var inputMOCycle = sap.ui.getCore().byId("inputMOCycle").getSelectedItem() === null ? "" : sap.ui.getCore().byId(
				"inputMOCycle").getSelectedItem().getText();

			var inputPriority = sap.ui.getCore().byId("inputPriority").getState();
			var priority = "";
			if (inputPriority === false) {
				priority = "010";
			} else {
				priority = "020";
			}

			var sDurstrOut = sap.ui.getCore().byId("inputMOFlowDosage").getValue();
			var sDurstru = sap.ui.getCore().byId("inputMOFlowDoseUnit").getSelectedKey();
			var sCalcdur = sap.ui.getCore().byId("inputMOFlowDur").getValue();
			var sCalcduru = sap.ui.getCore().byId("inputMOFlowDurUnit").getSelectedKey();

			var inputMOIssue = sap.ui.getCore().byId("inputMOIssue").getValue();
			var inputMOIssueUnit = sap.ui.getCore().byId("inputMOIssueUnit").getValue();

			var inputMOLocalId = sap.ui.getCore().byId("inputMOLocal").getSelectedKey();
			var inputMOPRN = sap.ui.getCore().byId("inputMOPRN").getSelected();
			var inputMODur = sap.ui.getCore().byId("inputMODur").getValue();
			var inputMODurUnit = sap.ui.getCore().byId("inputMODurUnit").getSelectedKey();
			var inputMOCheckCond = sap.ui.getCore().byId("inputMOCheckCon").getValue();
			var inputMOComment = sap.ui.getCore().byId("inputMOComment").getValue();
			var inputMOMeal = sap.ui.getCore().byId("inputMOMeal").getSelectedKey();
			var inputMOMon = sap.ui.getCore().byId("inputMOMon").getSelected();
			var inputMOTue = sap.ui.getCore().byId("inputMOTue").getSelected();
			var inputMOWed = sap.ui.getCore().byId("inputMOWed").getSelected();
			var inputMOThu = sap.ui.getCore().byId("inputMOThu").getSelected();
			var inputMOFri = sap.ui.getCore().byId("inputMOFri").getSelected();
			var inputMOSat = sap.ui.getCore().byId("inputMOSat").getSelected();
			var inputMOSun = sap.ui.getCore().byId("inputMOSun").getSelected();
			var inputMODateFrom = sap.ui.getCore().byId("inputMODateFrom").getDateValue();
			var inputMOTimeFrom = sap.ui.getCore().byId("inputMOTimeFrom").getValue();
			var inputMODateTo = sap.ui.getCore().byId("inputMODateTo").getDateValue();
			var inputMOTimeTo = sap.ui.getCore().byId("inputMOTimeTo").getValue();
			var purpose = sap.ui.getCore().byId("purpose").getValue();
			purpose = purpose === "" ? this.formatter.getPurposeFromOrderType(inputOrderTypeId, jsonmodel) : purpose;
			calModel.IsCalFromIssueQty = this.formatter.convertBooleanValueToX(isFromIssueQTY);
			calModel.Drugid = drugID;
			calModel.Drugname = sDrugName;
			calModel.Motypid = inputOrderTypeId;
			calModel.Purpose = purpose;
			calModel.Compound = this.formatter.convertBooleanValueToX(input3008);
			calModel.Calcdur = this.formatter.formatEmptyDecimal(sCalcdur);
			calModel.Calcduru = sCalcduru;
			calModel.DurstrOut = this.formatter.formatEmptyDecimal(sDurstrOut);
			calModel.Durstru = sDurstru;
			calModel.Route = inputAdminRouteId;
			calModel.Dose = this.formatter.formatEmptyDecimal(inputMODosage);
			calModel.DoseUnit = inputMODosageUnit;
			calModel.CycleCode = inputMOCycle;
			calModel.Moprint = priority;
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
			calModel.StrgthDos = editModel.Strgthdos;
			calModel.CompUsed = editModel.CompUsed;
			calModel.CompType = editModel.CompType;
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

				if (infData.length === 1 && isNavigate === true && inputMODosage !== "") { //Available for 1 injection drug
					var selectedUnit = inputMODosageUnit;
					var baseUnit = sap.ui.getCore().byId("baseUnit").getValue();
					var dosageQty = inputMODosage;
					var convertQty = "";
					var iOwnQuant = 0;
					if (!isNaN(parseFloat(editModel.OwnQuant))) {
						iOwnQuant = parseFloat(editModel.OwnQuant);
					}
					for (var j = 0; j < editModel.DoseUnitList.length; j++) {
						if (editModel.DoseUnitList[j].Unit === editModel.DoseUnit && editModel.DoseUnitList[j].Agentid === editModel.Agentid) {
							var iDose = 0;
							if (!isNaN(parseFloat(editModel.Dose))) {
								iDose = parseFloat(editModel.Dose);
							}
							var iQuant = 0;
							if (!isNaN(parseFloat(editModel.DoseUnitList[j].Quant))) {
								iQuant = parseFloat(editModel.DoseUnitList[j].Quant);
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
							convertQty = this.formatter.convertDosageToRecipeWithAgentID(dosageQty, selectedUnit, baseUnit, editModel.DoseUnitList,
								editModel.Agentid);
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
				if (infData.length === 1 && isCallFromRecipetoDose === true) {
					calModel.Dose = ""; // for case toujeo
					calModel.Dose = this.formatter.formatEmptyDecimal(calModel.Dose);
				}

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
				var oTable = sap.ui.getCore().byId("infusionTable");
				oTable.getRows()[0].getCells()[3].focus();
				jsonmodel.setProperty(path, infData);
				return false;
			}

			if (infData.length > 1) {
				if (solFlag === false || aiFlag === false) {
					var errorStr = "Please select Active Ingredient and Solution";
					this.dialogErrorMessage(errorStr, "Error", false);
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

			this.setAppBusy();

			var that = this;
			var oDataModel = this.getModel();
			oDataModel.create("/MedicalOrderSet", calModel, {
				success: function(oData, response) {

					that.setAppNotBusy();
					var oNewStartDate = null;
					var oNewEndDate = null;
					if (oData.Orduru === "DOS") {
						oNewStartDate = that.formatter.formatDatefromDateTime(oData.AdminStartDate, oData.AdminStartTime);
						oNewEndDate = that.formatter.formatDatefromDateTime(oData.AdminEndDate, oData.AdminEndTime);
					} else {
						oNewStartDate = oData.AdminStartTime;
						oNewEndDate = oData.AdminEndDate;
					}
					editModel.ContinuousOrd = that.formatter.isContinuousMO(oData.Orduru, oData.Ordur, oNewStartDate, oNewEndDate);
					editModel.DrugTypeIv = oData.DrugTypeIv;

					sap.ui.getCore().byId("inputMODesc").setValue(oData.Drugname);
					sap.ui.getCore().byId("indisdos").setValue(oData.Indisdos);
					sap.ui.getCore().byId("disppkg").setValue(oData.Disppkg);

					inputMOIssue = sap.ui.getCore().byId("inputMOIssue");
					var inputMOIssueUnit = sap.ui.getCore().byId("inputMOIssueUnit");
					var infReturn = [];
					if (oData.InfusionItemSet !== null) {
						infReturn = oData.InfusionItemSet.results;
					}

					var indisdos = oData.Indisdos;
					var disppkg = oData.Disppkg;
					var motypid = sap.ui.getCore().byId("inputOrderType").getSelectedKey();
					var sIssueQTY = "";
					if ((isNavigate !== true && inputMOIssue.getEnabled() == true) ||
						inputMOIssue.getEnabled() == false) {
						if (indisdos === "") {
							if (motypid === "40" ||
								motypid === "45" ||
								motypid === "60") {
								sIssueQTY = that.formatter.removeInsignificantZero(oData.Dispquan);
								if (!isNaN(parseFloat(sIssueQTY))) {
									inputMOIssue.setValue(parseFloat(sIssueQTY).toFixed(oData.DispquanuDec));
								}
								inputMOIssueUnit.setValue(oData.Dispquanu);
								// }
								if (motypid !== "45" && (inputMOCycle === "STAT" || editModel.CurrentMed === "X")) {
									inputMOIssue.setEnabled(false);
								} else {
									inputMOIssue.setEnabled(true);
								}
								if (editModel.CurrentMed === "X" || (editModel.Motypid === "45" && editModel.CycleCode === "STAT")) {
									sap.ui.getCore().byId("inputMODur").setEnabled(false);
									sap.ui.getCore().byId("inputMODurUnit").setEnabled(false);
								}
								// inputMOIssue.setEnabled(false);
							} else if (motypid === "70" ||
								motypid === "80") {
								if (disppkg !== "") {
									inputMOIssue.setEnabled(true);
									inputMOIssue.setValue(that.formatter.removeInsignificantZero(oData.Dispquan));
									inputMOIssueUnit.setValue(oData.Dispquanu);
								} else {
									inputMOIssue.setEnabled(false);
									inputMOIssue.setValue("");
									inputMOIssueUnit.setValue("");
								}
								// if (editModel.UNDIVUNITIND === "" && infReturn.length <= 1) {
								if ((editModel.UNDIVUNITIND === "" && infReturn.length <= 1) ||
									(editModel.UNDIVUNITIND === "X" && disppkg !== "")) {
									sIssueQTY = that.formatter.removeInsignificantZero(oData.Dispquan);
									if (!isNaN(parseFloat(sIssueQTY))) {
										inputMOIssue.setValue(parseFloat(sIssueQTY).toFixed(oData.DispquanuDec));
									}
									inputMOIssueUnit.setValue(oData.Dispquanu);
								} else {
									inputMOIssue.setValue("");
									inputMOIssueUnit.setValue("");
								}
							}
						} else {
							sap.ui.getCore().byId("inputMOIssue").setEnabled(true);
						}
					}

					if (oData.Drugid !== "") {
						sap.ui.getCore().byId("drugID").setValue(oData.Drugid);
					}
					var patientDetail = jsonmodel.getProperty("/patientDetail");
					// if (patientDetail.MODE === "" && !jsonmodel.getProperty("/medReconcileMode")) {
					if (patientDetail.MODE === "") {
						sap.ui.getCore().byId("inputMODateTo").setDateValue(oData.AdminEndDate);
						if (oData.AdminEndDate !== null) {
							sap.ui.getCore().byId("inputMOTimeTo").setValue(that.formatter.formatTimeObjToStrNoSecond(oData.AdminEndTime.ms));
						} else {
							sap.ui.getCore().byId("inputMOTimeTo").setValue("");
						}
					}

					if (that.formatter.isModeMRPharmacist(patientDetail.MODE) || jsonmodel.getProperty("/medReconcileMode")) {
						if (oData.Ordur === "0.000") {
							sap.ui.getCore().byId("inputMODateFrom").setDateValue(null);
							sap.ui.getCore().byId("inputMOTimeFrom").setValue("");
						} else {
							sap.ui.getCore().byId("inputMODateFrom").setDateValue(oData.AdminStartDate);
							if (oData.AdminStartDate !== null) {
								sap.ui.getCore().byId("inputMOTimeFrom").setValue(that.formatter.formatTimeObjToStrNoSecond(oData.AdminStartTime.ms));
							} else {
								sap.ui.getCore().byId("inputMOTimeFrom").setValue("");
							}
						}
					}

					sap.ui.getCore().byId("inputMOCheckCon").setValue(oData.Prncstx);
					sap.ui.getCore().byId("inputMOComment").setValue(oData.Mostx);
					sap.ui.getCore().byId("inputMODur").setValue(that.formatter.removeInsignificantZero(oData.Ordur));
					sap.ui.getCore().byId("inputMODurUnit").setSelectedKey(oData.Orduru);
					editModel.OrduruDesc = oData.OrduruDesc;
					jsonmodel.setProperty("/editingModel", editModel);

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

					jsonmodel.setProperty(path, infData);

					if (infData.length > 1) {
						editModel.Dose = that.formatter.removeInsignificantZero(oData.Dose);
						editModel.Strgthdos = oData.StrgthDos;
						editModel.CompUsed = oData.CompUsed;
						editModel.CompType = oData.CompType;
						editModel.Agentid = (editModel.CompType === "A") ? editModel.CompUsed : "";
						editModel.DoseUnitVisible = false;
						editModel.DoseUnitInfVisible = true;
						editModel.DoseUnit = oData.DoseUnit;
						editModel.DoseEnabled = false;
						editModel.DispquanEnabled = false;
					} else if (infData.length === 1) {

						if (oData.DoseUnit !== inputMODosageUnit) {
							var convertQty = that.formatter.convertRecipeToDosageWithAgentID(oData.Dose, inputMODosageUnit, oData.DoseUnit, editModel.DoseUnitList,
								editModel.Agentid, editModel.AgentidTemp);
							// var convertQty = that.formatter.convertRecipeToDosage(that, oData.Dose, inputMODosageUnit, oData.DoseUnit);
							editModel.Dose = that.formatter.removeInsignificantZero(convertQty);
						} else {
							editModel.Dose = that.formatter.removeInsignificantZero(oData.Dose);
						}
						editModel.DoseUnitVisible = true;
						editModel.DoseUnitInfVisible = false;
						editModel.DoseEnabled = true;
					}

					//Get Drug Detail
					if (solutionDrugID == "") {
						solutionDrugID = activeDrugID;
					}

					if (solutionDrugID !== "") {
						var readPath = "/DrugInfoSet(Drugid='" + solutionDrugID + "')/";
						var TP_ID = "";
						var TP_group_id = "";
						var patientObj = jsonmodel.getProperty("/patientDetail");
						// var filterStr = "Drugid eq '" + solutionDrugID + "' and Bewty eq '" + patientObj.BEWTY + "'";
						var caseType = patientObj.FALAR;
						var Purpose = "3";
						if (patientObj.OUTYPE === "2") {
							if (that.getView().byId("multipleMORadioIPDOPD")) {
								var SelectedPurpose = that.getView().byId("multipleMORadioIPDOPD").getSelectedIndex();
								if (SelectedPurpose === 1) { //OPD
									Purpose = "1";
								}
							}
						}
						var filterStr = "Patnr eq '" + patientObj.PATNR + "' and DeptOU eq '" + patientObj.DEPTOU + "' and TreatOU eq '" + patientObj
							.TREAOU +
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

								var adrateUnit = sap.ui.getCore().byId("inputMOFlowDoseUnit").getSelectedKey();
								var pathFRateADRate = "/editingModel/FlowrateADRate";
								var adRateData = oData.InfusionFRateADRateSet.results;
								var matchFlag = "";
								jsonmodel.setProperty(pathFRateADRate, adRateData);
								var sPathDoseUnit = "/editingModel/DoseUnitList";
								var aDosageUnit = oData.DosageUnitSet.results;
								aDosageUnit.map(function(oItemDosageUnit) {
									oItemDosageUnit.UnitComp = oItemDosageUnit.UnitComp.toUpperCase();
								});
								jsonmodel.setProperty(sPathDoseUnit, aDosageUnit);

								if (adrateUnit != "") {
									for (var i = 0; i < adRateData.length; i++) {
										if (adrateUnit === adRateData[i].Unit) {
											matchFlag = "X";
											break;
										}
									}
									if (matchFlag === "") {
										sap.ui.getCore().byId("inputMOFlowDosage").setValue("");
										sap.ui.getCore().byId("inputMOFlowDoseUnit").setSelectedKey(oData.BaseUnit);
									} else {
										sap.ui.getCore().byId("inputMOFlowDoseUnit").setSelectedKey(adrateUnit);
									}

								}

								if (isNavigate === true) {
									editModel = that.setMatrixforMOFields(editModel);
									if (editModel.Purpose === "1" && editModel.CaseType === "1") {
										editModel.OrduruEnabled = false;
										editModel.MoprintEnabled = false;
										editModel.MoprnEnabled = false;
										editModel.CycleEnabled = false;
										editModel.DateFromEnabled = false;
									}
									jsonmodel.setProperty("/editingModel", editModel);
									that.closeMOItemDialog(true);
								}

							},
							error: function(oError) {

							}
						});
					} else {
						if (isNavigate === true) {
							editModel = that.setMatrixforMOFields(editModel);
							if (editModel.Purpose === "1" && editModel.CaseType === "1") {
								editModel.OrduruEnabled = false;
								editModel.MoprintEnabled = false;
								editModel.MoprnEnabled = false;
								editModel.CycleEnabled = false;
								editModel.DateFromEnabled = false;
							}
							that.closeMOItemDialog(true);
						}
					}
					jsonmodel.setProperty("/editingModel", editModel);
				},
				error: function(oError) {
					var sError = JSON.parse(oError.responseText).error.message.value;
					var sErrorText = "";
					if (sError.indexOf("cannot be checked as Solution") > -1) {
						sErrorText = "The selected item, ";
						for (var iIndex = 0; iIndex < infData.length; iIndex++) {
							if (infData[iIndex].Solution === true) {
								sErrorText += infData[iIndex].DrugName;
							}
						}
						sErrorText += ", is an active ingredient, and hence it cannot be chosen as a \"Solution\"";
					} else {
						sErrorText = sError;
					}
					that.dialogWarningMessage(sErrorText, "Invalid Action", false);
					that.setAppNotBusy();
				}
			});

			return noError;

		},

		onDelInfusion: function(oEvent) {

			var jsonmodel = this.getModel("jsonmodel");
			var path = "/editingModel/InfusionItem";
			var oTableData = jsonmodel.getProperty(path);

			var oInf = sap.ui.getCore().byId("infusionTable");
			var oSelectedIndex = oInf.getSelectedIndices();

			if (oSelectedIndex.length < 1) {
				return;
			}
			var selIndex = 0;
			// var bFlag = false;
			// for (var iIndex = 0; iIndex < oSelectedIndex.length; iIndex++) {
			// 	selIndex = oSelectedIndex[iIndex];
			// 	if (oTableData[selIndex] !== undefined) {
			// 		var oTarget = oTableData[selIndex];
			// 		if (!oTarget.IsNew) {
			// 			bFlag = true;
			// 			break;
			// 		}
			// 	}
			// }
			// if (bFlag) {
			// 	var errorText = this.getResourceBundle().getText("DeleteIngredient");
			// 	var sTitleText = this.getResourceBundle().getText("title.Warning");
			// 	this.dialogMsg(sTitleText, errorText, "E");
			// 	return;
			// }
			for (var i = oSelectedIndex.length - 1; i >= 0; i--) {
				selIndex = oSelectedIndex[i];
				var mainDrugID = sap.ui.getCore().byId('mainDrug').getValue();
				if (oTableData[selIndex] !== undefined) {
					if (mainDrugID !== oTableData[selIndex].Drugid) {
						oTableData.splice(selIndex, 1);
						jsonmodel.setProperty(path, oTableData);
					} else {
						if (oTableData.length < 2) {
							sap.ui.getCore().byId("inputMODosageUnit").setVisible(true);
							sap.ui.getCore().byId("inputMODosageUnit").setEnabled(false);
							sap.ui.getCore().byId("inputMODosageUnitInf").setVisible(false);
							if (sap.ui.getCore().byId("disppkg").getValue() !== "") {
								sap.ui.getCore().byId("inputMOIssue").setEnabled(true);
								var unit = sap.ui.getCore().byId("Dispquanu").getValue();
								sap.ui.getCore().byId("inputMOIssueUnit").setValue(unit);
							}
						}
						var errorStr = this.getResourceBundle().getText("DeleteMainDrug");
						this.dialogErrorMessage(errorStr, "Error", false);
						return;
					}
				}
			}

			oInf.setSelectionMode("MultiToggle");

			if (oTableData.length < 2) {
				sap.ui.getCore().byId("inputMODosage").setEnabled(true);
				sap.ui.getCore().byId("inputMODosageUnit").setVisible(true);
				sap.ui.getCore().byId("inputMODosageUnit").setEnabled(true);
				sap.ui.getCore().byId("inputMODosageUnitInf").setVisible(false);
				if (sap.ui.getCore().byId("disppkg").getValue() !== "") {
					sap.ui.getCore().byId("inputMOIssue").setEnabled(true);
					unit = sap.ui.getCore().byId("Dispquanu").getValue();
					sap.ui.getCore().byId("inputMOIssueUnit").setValue(unit);
				}

				if (oTableData.length === 1) {
					var oEditModel = jsonmodel.getProperty("/editingModel");
					// in case delete except main drug restore dose unit and dose unit desc
					oEditModel.Drugid = oTableData[0].Drugid; // assign drug id main drug
					this.getDrugDetailNoTemplate(oEditModel, function(oDrugResponse, oResponse) {
						this.setAppNotBusy();
						oEditModel.Agentid = oDrugResponse.Agentid;
						oEditModel.DoseUnit = oDrugResponse.Unit;
						oEditModel.OwnQuant = 0;
						var aDoseUnitSet = oDrugResponse.DosageUnitSet.results;
						for (var i = 0; i < aDoseUnitSet.length; i++) {
							if (aDoseUnitSet[i].Unit === oEditModel.DoseUnit && aDoseUnitSet[i].Agentid === oEditModel.Agentid) {
								oEditModel.DoseUnitDesc = aDoseUnitSet[i].UnitComp;
								var iOwnQuant = 0;
								if (!isNaN(parseFloat(aDoseUnitSet[i].Quant))) {
									iOwnQuant = parseFloat(aDoseUnitSet[i].Quant);
								}
								oEditModel.OwnQuant = iOwnQuant;
								break;
							}
						}
						oEditModel.DoseUnitDesc = oDrugResponse.DoseUnitDesc.toUpperCase();
						jsonmodel.setProperty("/editingModel", oEditModel);
						this.onCalInfusion(false, false, false);
					}.bind(this), function(oError) {
						this.setAppNotBusy();
						this.dialogErrorMessage("Cannot Get Drug Detail", "Error", false);
					}.bind(this));
					jsonmodel.setProperty("beforeEditModel", oEditModel);
					return;
				}
			}
			this.onCalInfusion(false, false, false);

		},

		onIngredientSelect: function(oEvent) {
			var returnObject = this.getRowfromJsonModel(oEvent);
			var arrayObject = returnObject.arrayObject;
			var status = oEvent.getParameters().selected;
			var checkFlag = "";

			var sColumnName = oEvent.getSource().mBindingInfos.selected.parts[0].path;
			if (status) {
				if (sColumnName === "ActiveIngre") {
					// Active Ingredient
					arrayObject[returnObject.arrayIndex].Solution = false;
				} else {
					// Solution
					arrayObject[returnObject.arrayIndex].ActiveIngre = false;
				}
			}

			if (arrayObject[returnObject.arrayIndex].ActiveIngre) {
				arrayObject[returnObject.arrayIndex].Drugtyp = "2";
			} else if (arrayObject[returnObject.arrayIndex].Solution) {
				arrayObject[returnObject.arrayIndex].Drugtyp = "3";
			} else if (!arrayObject[returnObject.arrayIndex].Solution &&
				!arrayObject[returnObject.arrayIndex].ActiveIngre) {
				arrayObject[returnObject.arrayIndex].Drugtyp = "1";
			}

			if (status === true) {

				if (sColumnName === "ActiveIngre") {
					arrayObject[returnObject.arrayIndex].Solution = false;
				} else {
					arrayObject[returnObject.arrayIndex].ActiveIngre = false;
				}

				for (var i = 0; i < arrayObject.length; i++) {
					if (i != returnObject.arrayIndex) {
						if (sColumnName === "ActiveIngre") {
							arrayObject[i].ActiveIngre = false;
							if (checkFlag != "") {
								arrayObject[i].Solution = true;
								checkFlag = "X";
							}
						} else {
							if (checkFlag != "") {
								arrayObject[i].ActiveIngre = true;
								checkFlag = "X";
							}
							arrayObject[i].Solution = false;
						}
					}

				}
			} else if (status === false) {
				if (sColumnName === "ActiveIngre") {
					arrayObject[returnObject.arrayIndex].Solution = true;
				} else {
					arrayObject[returnObject.arrayIndex].ActiveIngre = true;
				}
				for (var i = 0; i < arrayObject.length; i++) {
					if (i != returnObject.arrayIndex) {
						if (sColumnName === "ActiveIngre") {
							arrayObject[i].Solution = false;
						} else {
							arrayObject[i].ActiveIngre = false;
						}
					}
				}

			}

			var jsonmodel = this.getModel("jsonmodel");
			var path = "/editingModel/InfusionItem";
			jsonmodel.setProperty(path, arrayObject);
		},

		onInfSelect: function(oEvent) {
			var returnObject = this.getRowfromJsonModel(oEvent);
			var arrayObject = returnObject.arrayObject;
			/*var row = arrayObject[returnObject.arrayIndex];
			var lastIndexCol = oEvent.getParameters().id.lastIndexOf('col') + 3;*/
			var column = oEvent.getSource().mBindingInfos.selected.parts[0].path;
			var status = oEvent.getParameters().selected;
			var checkFlag = "";

			if (column === "activeIngre") {
				column = "1";
			} else if (column === "solution") {
				column = "2";
			}

			if (status === true) {

				if (column === "1") {
					arrayObject[returnObject.arrayIndex].solution = "false";
				} else {
					arrayObject[returnObject.arrayIndex].activeIngre = "false";
				}

				for (var i = 0; i < arrayObject.length; i++) {
					if (i != returnObject.arrayIndex) {
						if (column === "1") {
							arrayObject[i].activeIngre = "false";
							if (checkFlag != "") {
								arrayObject[i].solution = "true";
								checkFlag = "X";
							}
						} else {
							if (checkFlag != "") {
								arrayObject[i].activeIngre = "true";
								checkFlag = "X";
							}
							arrayObject[i].solution = "false";
						}
					}

				}
			} else if (status === false) {
				if (column === "1") {
					arrayObject[returnObject.arrayIndex].solution = "true";
				} else {
					arrayObject[returnObject.arrayIndex].activeIngre = "true";
				}
				for (var i = 0; i < arrayObject.length; i++) {
					if (i != returnObject.arrayIndex) {
						if (column === "1") {
							arrayObject[i].solution = "false";
						} else {
							arrayObject[i].activeIngre = "false";
						}
					}

				}

			}
			//Set to model
			var jsonmodel = this.getModel("jsonmodel");
			var path = "/editingModel/InfusionItem";
			jsonmodel.setProperty(path, arrayObject);

		},

		onCycleSelected: function(oEvent) {
			var oJSONmodel = this.getModel("jsonmodel");
			var cycleList = oJSONmodel.getProperty("/cacheCycle");
			var cycleSelectedKey = oEvent.getParameter("newValue");
			// var cycleObject = oEvent.getSource().getSelectedItem().getBindingContext().getObject();
			// var sPath = oEvent.getParameter("selectedItem").oBindingContexts.jsonmodel.sPath;
			// var cycleObject = oJSONmodel.getProperty(sPath);
			for (var i = 0; i < cycleList.length; i++) {
				if (cycleList[i].N1id === cycleSelectedKey) {
					break;
				}
			}
			var cycleObject = cycleList[i];
			sap.ui.getCore().byId("inputMOCycleText").setValue(cycleObject.N1ztxt);

			sap.ui.getCore().byId("inputMOMon").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1mo));
			sap.ui.getCore().byId("inputMOTue").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1di));
			sap.ui.getCore().byId("inputMOWed").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1mi));
			sap.ui.getCore().byId("inputMOThu").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1do));
			sap.ui.getCore().byId("inputMOFri").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1fr));
			sap.ui.getCore().byId("inputMOSat").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1sa));
			sap.ui.getCore().byId("inputMOSun").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1so));
			var oDataEditing = oJSONmodel.getProperty("/editingModel");
			if (cycleObject) {
				var IsEnableDayofWeek = this.formatter.convertABAPFlagToBoolean(cycleObject.IsEnableDayofWeek);
				sap.ui.getCore().byId("inputMOMon").setEnabled(IsEnableDayofWeek);
				sap.ui.getCore().byId("inputMOTue").setEnabled(IsEnableDayofWeek);
				sap.ui.getCore().byId("inputMOWed").setEnabled(IsEnableDayofWeek);
				sap.ui.getCore().byId("inputMOThu").setEnabled(IsEnableDayofWeek);
				sap.ui.getCore().byId("inputMOFri").setEnabled(IsEnableDayofWeek);
				sap.ui.getCore().byId("inputMOSat").setEnabled(IsEnableDayofWeek);
				sap.ui.getCore().byId("inputMOSun").setEnabled(IsEnableDayofWeek);
			}
			if (cycleObject.N1id === "STAT") {
				sap.ui.getCore().byId("inputPriority").setState(true);
				sap.ui.getCore().byId("inputMODur").setValue("1");
				sap.ui.getCore().byId("inputMODurUnit").setSelectedKey("DOS");
			} else {
				sap.ui.getCore().byId("inputPriority").setState(false);
				// comment cause logic can't check old value
				var sDurationValue = sap.ui.getCore().byId("inputMODur").getValue();
				var sDurationUnit = sap.ui.getCore().byId("inputMODurUnit").getSelectedKey();
				if ((sDurationValue && !isNaN(parseInt(sDurationValue)) && parseInt(sDurationValue) === 1) && sDurationUnit === "DOS") {
					sap.ui.getCore().byId("inputMODur").setValue("");
					sap.ui.getCore().byId("inputMODurUnit").setSelectedKey("");

					var oDataEditing = oJSONmodel.getProperty("/editingModel");
					oDataEditing.OrduruDesc = "";
					oJSONmodel.setProperty("/editingModel", oDataEditing);
					oJSONmodel.refresh();
				}

			}
			// var jsonmodel = this.getModel("jsonmodel");
			// var currentObject = jsonmodel.getProperty("/editingModel");
			// if (cycleObject.N1id === "DOC" && currentObject.CpoeType.trim().toUpperCase() !== this._sIVFluid) {
			// 	sap.ui.getCore().byId("labelMOCheckCon").setRequired(true);
			// } else {
			// 	sap.ui.getCore().byId("labelMOCheckCon").setRequired(false);
			// 	sap.ui.getCore().byId("inputMOCheckCon").setValueState("None");
			// }
			if (cycleObject.N1id === "STAT" || cycleObject.N1id === "HS" || cycleObject.N1id === "1H") {
				sap.ui.getCore().byId("inputMOMeal").setSelectedKey("");
				sap.ui.getCore().byId("inputMOMeal").setEnabled(false);
			} else {
				sap.ui.getCore().byId("inputMOMeal").setEnabled(true);
			}

			if ((sap.ui.getCore().byId("inputMOIssue").getEnabled() === true &&
					sap.ui.getCore().byId("indisdos").getValue() === "") || this.formatter.isModeMRPharmacist(oJSONmodel.getProperty("/patientDetail")
					.MODE)) {
				// this.onCalMO(true);
				this.onCalInfusion(false, false, false);
			}
		},

		onMultipleMOCycleSelected: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var path = oEvent.getSource().getParent().oPropagatedProperties.oBindingContexts.jsonmodel.sPath;
			var cycleList = jsonmodel.getProperty("/cacheCycle");
			// var cycleSelectedKey = oEvent.getParameters().selectedItem.mProperties.key;
			// var cycleSelectedKey = oEvent.getParameter("selectedItem").getKey();
			var cycleSelectedKey = oEvent.getParameter("newValue");
			var currentObject = jsonmodel.getProperty(path);

			for (var i = 0; i < cycleList.length; i++) {
				if (cycleList[i].N1id === cycleSelectedKey) {
					break;
				}
			}

			currentObject.CycleText = cycleList[i].N1ztxt;
			currentObject.Mon = this.formatter.convertABAPFlagToBoolean(cycleList[i].N1mo);
			currentObject.Tue = this.formatter.convertABAPFlagToBoolean(cycleList[i].N1di);
			currentObject.Wed = this.formatter.convertABAPFlagToBoolean(cycleList[i].N1mi);
			currentObject.Thu = this.formatter.convertABAPFlagToBoolean(cycleList[i].N1do);
			currentObject.Fri = this.formatter.convertABAPFlagToBoolean(cycleList[i].N1fr);
			currentObject.Sat = this.formatter.convertABAPFlagToBoolean(cycleList[i].N1sa);
			currentObject.Sun = this.formatter.convertABAPFlagToBoolean(cycleList[i].N1so);

			if (cycleList[i].N1id === "STAT") {
				currentObject.Moprint = true;
				currentObject.Ordur = "1";
				currentObject.Orduru = "DOS";
				currentObject.OrduruDesc = "DOS";
			} else {
				currentObject.Moprint = false;
				if ((currentObject.Ordur && !isNaN(parseInt(currentObject.Ordur)) && parseInt(currentObject.Ordur) === 1) &&
					currentObject.Orduru === "DOS") {
					currentObject.Ordur = "";
					currentObject.Orduru = "";
					currentObject.OrduruDesc = "";
				}
			}

			if (cycleSelectedKey === "STAT" || cycleSelectedKey === "HS" || cycleSelectedKey === "1H") {
				currentObject.Meal = "";
			}

			if ((currentObject.DispquanEnabled === true &&
					currentObject.Indisdos === "") || this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
				// this.onMultipleMOCalMO(currentObject);
				this.onMultipleMOCalInfusion(currentObject, false);
			} else {
				currentObject = this.setMatrixforMOFields(currentObject);
			}

			jsonmodel.setProperty(path, currentObject);
		},

		onPRNChecked: function(oEvent) {
			var checked = oEvent.getParameters().selected;
			if (checked === true) {
				sap.ui.getCore().byId("labelMOCheckCon").setRequired(true);
			} else {
				sap.ui.getCore().byId("labelMOCheckCon").setRequired(false);
				sap.ui.getCore().byId("inputMOCheckCon").setValueState("None");
			}
		},

		onDurSubmit: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var infPath = "/editingModel/InfusionItem";
			var infData = jsonmodel.getProperty(infPath);

			var value = parseInt(sap.ui.getCore().byId("inputMODur").getValue());

			if (isNaN(value)) {
				if (!this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
					sap.ui.getCore().byId("inputMODateTo").setDateValue(null);
					sap.ui.getCore().byId("inputMOTimeTo").setValue("PT00H00M00S");
				}
				return;
			}

			var moreThan1Flag = false;

			var unit = sap.ui.getCore().byId("inputMODurUnit").getSelectedKey();
			if (value > 0 && unit !== "") {
				var oNewStartDate = null;
				var oNewEndDate = null;
				var oDateFrom = sap.ui.getCore().byId("inputMODateFrom").getDateValue();
				var oDateTo = sap.ui.getCore().byId("inputMODateTo").getDateValue();
				var sTimeFrom = sap.ui.getCore().byId("inputMOTimeFrom").getValue();
				var sTimeTo = sap.ui.getCore().byId("inputMOTimeTo").getValue();
				if (unit === "DOS") {
					oNewStartDate = this.formatter.formatDatefromDateTime(oDateFrom, sTimeFrom);
					oNewEndDate = this.formatter.formatDatefromDateTime(oDateTo, sTimeTo);
				} else {
					oNewStartDate = oDateFrom;
					oNewEndDate = oDateTo;
				}
				moreThan1Flag = this.formatter.isContinuousMO(unit, value, oNewStartDate, oNewEndDate);
			}

			if (moreThan1Flag === false) {
				sap.ui.getCore().byId("inputMOOneDay").setSelected(true);
				sap.ui.getCore().byId("inputMOCon").setSelected(false);
			} else {
				sap.ui.getCore().byId("inputMOOneDay").setSelected(false);
				sap.ui.getCore().byId("inputMOCon").setSelected(true);
			}
			if (sap.ui.getCore().byId("inputMODurUnit").getSelectedKey() !== "") {
				this.onCalInfusion(false, false, false); //call create deep only
			}
		},

		onMultipleMODurSubmit: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var path = oEvent.getSource().getParent().oPropagatedProperties.oBindingContexts.jsonmodel.sPath;
			var currentObject = jsonmodel.getProperty(path);

			var value = currentObject.Ordur;

			if (isNaN(value)) {
				currentObject.Ordur = "";
				currentObject.DateTo = null;
				currentObject.TimeTo = "";
				return;
			}

			var unit = currentObject.Orduru;
			var moreThan1Flag = this.formatter.checkMoreThan1Day(value, unit);

			if (moreThan1Flag === false) {
				currentObject.ContinuousOrd = false;
			} else {
				currentObject.ContinuousOrd = true;
			}

			if (unit !== "") {
				this.onMultipleMOCalInfusion(currentObject, false);
			}
		},

		onMOFlowRateSubmit: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var infPath = "/editingModel/InfusionItem";
			var infData = jsonmodel.getProperty(infPath);
			var sFlowDosage = parseInt(sap.ui.getCore().byId("inputMOFlowDosage").getValue());
			var sFlowDur = parseInt(sap.ui.getCore().byId("inputMOFlowDur").getValue());
			if (isNaN(sFlowDosage) || isNaN(sFlowDur)) {
				return;
			}
			var sFlowDoseUnit = sap.ui.getCore().byId("inputMOFlowDoseUnit").getSelectedKey();
			var sFlowDurUnit = sap.ui.getCore().byId("inputMOFlowDurUnit").getSelectedKey();
			if (sFlowDosage !== "" && sFlowDoseUnit !== "" && sFlowDur !== "" && sFlowDurUnit !== "") {
				this.onCalInfusion(false, false, false); // call create deep only
			}
		},

		onMultipleMOFlowRateSubmit: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var path = oEvent.getSource().getParent().oPropagatedProperties.oBindingContexts.jsonmodel.sPath;
			var currentObject = jsonmodel.getProperty(path);
			var value = currentObject.DurstrOut;
			var sCalcdur = currentObject.Calcdur;
			if (isNaN(value) || isNaN(sCalcdur)) {
				currentObject.DurstrOut = (isNaN(currentObject.DurstrOut)) ? "" : currentObject.DurstrOut;
				currentObject.Calcdur = (isNaN(currentObject.Calcdur)) ? "" : currentObject.Calcdur;
				return;
			}
			var unit = currentObject.Durstru;
			var sCalcduru = currentObject.Calcduru;
			if (value !== "" && unit !== "" && sCalcdur !== "" && sCalcduru !== "") {
				this.onMultipleMOCalInfusion(currentObject, false);
			}
		},

		fnOnMultipleLiveChangeIssueQTYDecimal: function(oEvent) {
			var oJSONModel = this.getView().getModel("jsonmodel");
			var sPath = oEvent.getSource().getParent().oPropagatedProperties.oBindingContexts.jsonmodel.sPath;
			var oCurrent = oJSONModel.getProperty(sPath);
			this.allowNumberWithDecimalPoint(oEvent, oCurrent.DispquanuDec);
		},

		fnOnLiveChangeIssueQTYDecimal: function(oEvent) {
			var oJSONModel = this.getView().getModel("jsonmodel");
			var oCurrent = oJSONModel.getProperty("/editingModel");
			this.allowNumberWithDecimalPoint(oEvent, oCurrent.DispquanuDec);
		},

		fnOnMultipleIssueQtySubmit: function(oEvent) {
			var oJSONModel = this.getView().getModel("jsonmodel");
			var sPath = oEvent.getSource().getParent().oPropagatedProperties.oBindingContexts.jsonmodel.sPath;
			// var sPathInfusion = sPath + "/InfusionItem";
			var oCurrent = oJSONModel.getProperty(sPath);
			var sValue = oEvent.getParameter("value");
			if (sValue !== "") {
				if (oCurrent.Indisdos === "" && oCurrent.CycleCode !== "STAT" &&
					(oCurrent.Motypid === "40" && oCurrent.CaseType === "2") ||
					(oCurrent.Motypid === "45" && oCurrent.CaseType === "1") ||
					(oCurrent.Motypid === "70" && oCurrent.CpoeType.trim().toUpperCase() === this._sIVFluid)) {
					this.onMultipleMOCalInfusion(oCurrent, true);
				}

				if (parseInt(sValue) === 1 && oCurrent.CycleCode !== "STAT" && oCurrent.FirstDoseInd && !oCurrent.ContinuousOrd && oCurrent.ContinuousOrd &&
					!(parseInt(oCurrent.Ordur) > 1 && oCurrent.Orduru === "DOS")) {
					this.fnCreateDialogChangetoStat(oCurrent);
				}
			}
		},

		fnOnIssueQtySubmit: function(oEvent) {
			var oJSONModel = this.getView().getModel("jsonmodel");
			var oEditingModel = oJSONModel.getProperty("/editingModel");
			// if (oEditingModel.Indisdos === "" && oEditingModel.CycleCode !== "STAT" &&
			// 	oEvent.getParameter("value") !== "" &&
			// 	(oEditingModel.Motypid === "40" && oEditingModel.CaseType === "2") ||
			// 	(oEditingModel.Motypid === "45" && oEditingModel.CaseType === "1")) {
			// 	// recal
			// 	this.onCalInfusion(false, true);
			// 	// wait function cal issue to duration
			// }
			var sValue = oEvent.getParameter("value");
			if (sValue !== "") {
				if (oEditingModel.Indisdos === "" && oEditingModel.CycleCode !== "STAT" &&
					(oEditingModel.Motypid === "40" && oEditingModel.CaseType === "2") ||
					(oEditingModel.Motypid === "45" && oEditingModel.CaseType === "1") ||
					(oEditingModel.Motypid === "70" && oEditingModel.CpoeType.trim().toUpperCase() === this._sIVFluid)) {
					// recal
					this.onCalInfusion(false, true, false);
					// wait function cal issue to duration
				}
				var inputMOOneDay = sap.ui.getCore().byId("inputMOOneDay");
				if (parseInt(sValue) === 1 && oEditingModel.CycleCode !== "STAT" && oEditingModel.FirstDoseInd && inputMOOneDay.getSelected() &&
					!(parseInt(oEditingModel.Ordur) > 1 && oEditingModel.Orduru === "DOS")) {
					this.fnCreateDialogChangetoStat();
				}
			}
		},

		onRadio1DayChange: function(oControlEvent) {
			var radioID = oControlEvent.getParameter("id");
			if (radioID === "inputMOOneDay" && oControlEvent.mParameters.selected === true) {
				var jsonmodel = this.getModel("jsonmodel");
				var editingModel = jsonmodel.getProperty("/editingModel");
				sap.ui.getCore().byId("inputMODur").setValue("1");
				sap.ui.getCore().byId("inputMODurUnit").setSelectedKey("TAG");

				editingModel.DateTo = new Date(editingModel.DateFrom.getTime());
				editingModel.DateTo.setDate(editingModel.DateTo.getDate() + 1);
				editingModel.TimeTo = this.timeFormatter.format(editingModel.DateTo);
			}
		},

		onRadioConChange: function(oControlEvent) {
			var radioID = oControlEvent.getParameter("id");
			if (radioID === "inputMOCon" && oControlEvent.mParameters.selected === true) {
				var jsonmodel = this.getModel("jsonmodel");
				var editingModel = jsonmodel.getProperty("/editingModel");
				sap.ui.getCore().byId("inputMODur").setValue("");
				sap.ui.getCore().byId("inputMODurUnit").setSelectedKey("");

				editingModel.DateTo = null;
				editingModel.TimeTo = "";
			}
		},

		onDurUnitChange: function(oEvent) {
			var value = sap.ui.getCore().byId("inputMODurUnit").getSelectedKey();
			var sUnitText = oEvent.getSource()._getSelectedItemText();
			var oJSONModel = this.getView().getModel("jsonmodel");
			var oEditingModel = oJSONModel.getProperty("/editingModel");
			oEditingModel.OrduruDesc = sUnitText;
			if (value === "") {
				oEditingModel.OrduruDesc = "";
				if (this.formatter.isModeMRPharmacist(oJSONModel.getProperty("/patientDetail").MODE)) {
					sap.ui.getCore().byId("inputMODateFrom").setDateValue(null);
					sap.ui.getCore().byId("inputMOTimeFrom").setValue("");
				} else {
					sap.ui.getCore().byId("inputMODateTo").setDateValue(null);
					sap.ui.getCore().byId("inputMOTimeTo").setValue("PT00H00M00S");
				}
				return;
			}
			this.onDurSubmit();
		},

		onMultipleMODurUnitChange: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var path = oEvent.getSource().getParent().oPropagatedProperties.oBindingContexts.jsonmodel.sPath;
			var value = oEvent.getParameters().selectedItem.mProperties.key;
			var currentObject = jsonmodel.getProperty(path);
			currentObject.OrduruDesc = oEvent.getParameters().selectedItem.mProperties.text;
			jsonmodel.setProperty(path, currentObject);
			if (value === "") {
				currentObject.DateTo = null;
				currentObject.TimeTo = "";
				return;
			}
			this.onMultipleMODurSubmit(oEvent);
		},

		onDosageSubmit: function(oEvent) {

			var jsonmodel = this.getModel("jsonmodel");
			var path = "/editingModel/InfusionItem";
			var infData = jsonmodel.getProperty(path);

			if (infData.length === 1) { //Available for 1 injection drug
				// var selectedUnit = sap.ui.getCore().byId("inputMODosageUnit").getSelectedKey();
				var selectedUnit = jsonmodel.getProperty("/editingModel").DoseUnit;
				var baseUnit = sap.ui.getCore().byId("baseUnit").getValue();
				var dosageQty = sap.ui.getCore().byId("inputMODosage").getValue();
				var convertQty = "";
				var editingData = jsonmodel.getProperty("/editingModel");
				selectedUnit = editingData.DoseUnit;
				var iOwnQuant = editingData.OwnQuant;
				for (var i = 0; i < editingData.DoseUnitList.length; i++) {
					if (editingData.DoseUnitList[i].Unit === editingData.DoseUnit && editingData.DoseUnitList[i].Agentid === editingData.Agentid) {
						var iDose = 0;
						if (!isNaN(parseFloat(editingData.Dose))) {
							iDose = parseFloat(editingData.Dose);
						}
						var iQuant = 0;
						if (!isNaN(parseFloat(editingData.DoseUnitList[i].Quant))) {
							iQuant = parseFloat(editingData.DoseUnitList[i].Quant);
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
						convertQty = this.formatter.convertDosageToRecipeWithAgentID(dosageQty, selectedUnit, baseUnit, editingData.DoseUnitList,
							editingData.Agentid);
						// convertQty = this.formatter.convertRecipeToDosage(this, dosageQty, baseUnit, selectedUnit);
					} else {
						convertQty = dosageQty;
					}
					infData[0].Recquan = convertQty;
					infData[0].UOMSelectedKey = baseUnit;
					jsonmodel.setProperty(path, infData);
				} else {
					infData[0].Recquan = dosageQty;
					jsonmodel.setProperty(path, infData);
				}
			}

			if (sap.ui.getCore().byId("inputMODosageUnit").getSelectedKey() !== "") {
				this.onCalInfusion(false, false, false); //call create deep only
			}

		},

		onDosageUnitChange: function(oEvent) {

			var jsonmodel = this.getModel("jsonmodel");
			var path = "/editingModel";
			var infPath = "/editingModel/InfusionItem";
			var editingData = jsonmodel.getProperty(path);
			var infData = editingData.InfusionItem;
			var iOwnQuant = 0;
			for (var i = 0; i < editingData.DoseUnitList.length; i++) {
				if (editingData.DoseUnitList[i].Agentid + editingData.DoseUnitList[i].Unit === oEvent.getParameter("selectedItem").getKey()) {
					editingData.Agentid = editingData.DoseUnitList[i].Agentid;
					editingData.DoseUnit = editingData.DoseUnitList[i].Unit;
					editingData.Strgthdos = editingData.DoseUnitList[i].Strgthdos;
					if (!isNaN(parseFloat(editingData.DoseUnitList[i].Quant))) {
						iOwnQuant = parseFloat(editingData.DoseUnitList[i].Quant);
					}
					editingData.OwnQuant = iOwnQuant;
					if (editingData.DoseUnitList[i].Strgthdos === "X" || editingData.DoseUnitList[i].Strgthdos === "1") {
						editingData.CompType = "A";
						editingData.CompUsed = editingData.Agentid;
					} else {
						editingData.CompType = "";
						editingData.CompUsed = editingData.Drugid;
					}
					break;
				}
			}
			editingData.DoseUnitDesc = oEvent.getParameters().selectedItem.mProperties.text;
			jsonmodel.setProperty(path, editingData);

			if (infData.length !== 1) {
				this.onCalInfusion(false, false, false);
				return;
			} else {
				var selectedUnit = editingData.DoseUnit;
				var baseUnit = sap.ui.getCore().byId("baseUnit").getValue();
				var dosageQty = sap.ui.getCore().byId("inputMODosage").getValue();
				var convertQty = "";
				for (i = 0; i < editingData.DoseUnitList.length; i++) {
					if (editingData.DoseUnitList[i].Unit === editingData.DoseUnit && editingData.DoseUnitList[i].Agentid === editingData.Agentid) {
						var iDose = 0;
						if (!isNaN(parseFloat(editingData.Dose))) {
							iDose = parseFloat(editingData.Dose);
						}
						var iQuant = 0;
						if (!isNaN(parseFloat(editingData.DoseUnitList[i].Quant))) {
							iQuant = parseFloat(editingData.DoseUnitList[i].Quant);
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
						var unitList = editingData.DoseUnitList;
						convertQty = this.formatter.convertDosageToRecipeWithAgentID(dosageQty, selectedUnit, baseUnit, editingData.DoseUnitList,
							editingData.Agentid);
						// convertQty = this.formatter.convertRecipeToDosage(dosageQty, baseUnit, selectedUnit, unitList);
					} else {
						convertQty = dosageQty;
					}
					infData[0].Recquan = convertQty;
					infData[0].UOMSelectedKey = baseUnit;
					jsonmodel.setProperty(infPath, infData);
				} else {
					infData[0].Recquan = dosageQty;
					jsonmodel.setProperty(infPath, infData);
				}
			}

		},

		on3008Check: function(oEvent) {
			var checked = oEvent.getParameters().selected;
			if (checked === true) {
				sap.ui.getCore().byId("inputMOCycle").setSelectedKey("SGLADM");
				sap.ui.getCore().byId("inputMOCycleText").setValue("Single Administration");
				sap.ui.getCore().byId("inputMODur").setValue("1");
				sap.ui.getCore().byId("inputMODurUnit").setSelectedKey("DOS");

				// var statValue = sap.ui.getCore().byId("inputMOCycle").getSelectedItem().getBindingContext().getObject();
				var oJSONmodel = this.getModel("jsonmodel");
				var cycleList = oJSONmodel.getProperty("/cacheCycle");
				var cycleSelectedKey = sap.ui.getCore().byId("inputMOCycle").getSelectedItem().getKey();
				for (var i = 0; i < cycleList.length; i++) {
					if (cycleList[i].N1id === cycleSelectedKey) {
						break;
					}
				}
				var statValue = cycleList[i];
				var oDataModel = this.getModel();
				var path = oDataModel.createKey("/MOHelpCycleSet", {
					Einri: 'SIPH',
					N1znr: statValue.N1znr
				});

				var cycleObject = oDataModel.getProperty(path);

				sap.ui.getCore().byId("inputMOMon").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1mo));
				sap.ui.getCore().byId("inputMOTue").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1di));
				sap.ui.getCore().byId("inputMOWed").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1mi));
				sap.ui.getCore().byId("inputMOThu").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1do));
				sap.ui.getCore().byId("inputMOFri").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1fr));
				sap.ui.getCore().byId("inputMOSat").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1sa));
				sap.ui.getCore().byId("inputMOSun").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1so));

			} else {
				sap.ui.getCore().byId("inputMOCycle").setSelectedKey("");
				sap.ui.getCore().byId("inputMOCycleText").setValue("");
				sap.ui.getCore().byId("inputMODur").setValue("");
				sap.ui.getCore().byId("inputMODurUnit").setSelectedKey("");
			}
		},

		onPriorityChange: function(oEvent, calMO) {
			var checked = (oEvent !== "" ? oEvent.getParameters().state : "");
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			// var infPath = "/editingModel/InfusionItem";
			// var infData = jsonmodel.getProperty(infPath);

			if (checked === true || calMO === false) {

				// sap.ui.getCore().byId("inputMOCycle").setEnabled(false);
				// sap.ui.getCore().byId("inputMOCycle").setSelectedKey("STAT");
				// //sap.ui.getCore().byId("inputMOCycleText").setValue("STAT");
				// sap.ui.getCore().byId("inputMODur").setValue("1");
				// sap.ui.getCore().byId("inputMODurUnit").setSelectedKey("DOS");
				// sap.ui.getCore().byId("inputMOCon").setSelected(false);
				// sap.ui.getCore().byId("inputMOCon").setEnabled(false);
				// sap.ui.getCore().byId("inputMOOneDay").setSelected(true);
				// sap.ui.getCore().byId("inputMOOneDay").setEnabled(false);
				// sap.ui.getCore().byId("inputMOPRN").setEnabled(false);
				// sap.ui.getCore().byId("inputMOPRN").setSelected(false);
				// sap.ui.getCore().byId("labelMOCheckCon").setRequired(false);
				// sap.ui.getCore().byId("inputMODur").setEnabled(false);
				// sap.ui.getCore().byId("inputMODurUnit").setEnabled(false);

				// var inputMODateFrom = sap.ui.getCore().byId("inputMODateFrom");
				// var inputMODateTo = sap.ui.getCore().byId("inputMODateTo");
				// var oDate = new Date(inputMODateFrom.getDateValue().getTime());
				// oDate.setDate(oDate.getDate() + 1);
				// inputMODateTo.setDateValue(oDate);

				// if (sap.ui.getCore().byId("inputMOCycle").getSelectedItem()) {
				// 	var statValue = sap.ui.getCore().byId("inputMOCycle").getSelectedItem().getBindingContext().getObject();
				// 	var oDataModel = this.getModel();
				// 	var path = oDataModel.createKey("/MOHelpCycleSet", {
				// 		Einri: 'SIPH',
				// 		N1znr: statValue.N1znr
				// 	});
				// 	var cycleObject = oDataModel.getProperty(path);
				// 	sap.ui.getCore().byId("inputMOCycleText").setValue(cycleObject.N1ztxt);
				// 	sap.ui.getCore().byId("inputMOMon").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1mo));
				// 	sap.ui.getCore().byId("inputMOTue").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1di));
				// 	sap.ui.getCore().byId("inputMOWed").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1mi));
				// 	sap.ui.getCore().byId("inputMOThu").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1do));
				// 	sap.ui.getCore().byId("inputMOFri").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1fr));
				// 	sap.ui.getCore().byId("inputMOSat").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1sa));
				// 	sap.ui.getCore().byId("inputMOSun").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1so));
				// }
				// sap.ui.getCore().byId("inputMOMeal").setSelectedKey("");
				// sap.ui.getCore().byId("inputMOMeal").setEnabled(false);

				//this.onCalMO();
				this.fnStatCheck();
				if (calMO !== false) {
					this.onCalInfusion(false, false, false);
				}

			} else {
				sap.ui.getCore().byId("inputMOCycle").setEnabled(true);
				sap.ui.getCore().byId("inputMOCycle").setSelectedKey("");
				sap.ui.getCore().byId("inputMOCycleText").setValue("");
				if (reviewModel.sectionMode === "ONEDAY" || sap.ui.getCore().byId("inputMOOneDay").getSelected()) {
					sap.ui.getCore().byId("inputMOOneDay").setSelected(true);
					sap.ui.getCore().byId("inputMOCon").setSelected(false);
					sap.ui.getCore().byId("inputMODur").setValue("1");
					sap.ui.getCore().byId("inputMODurUnit").setSelectedKey("TAG");
				} else {
					sap.ui.getCore().byId("inputMOOneDay").setSelected(false);
					sap.ui.getCore().byId("inputMOCon").setSelected(true);
					sap.ui.getCore().byId("inputMODur").setValue("");
					sap.ui.getCore().byId("inputMODurUnit").setSelectedKey("");
				}
				sap.ui.getCore().byId("inputMOIssue").setValue("");
				sap.ui.getCore().byId("inputMOPRN").setEnabled(true);
				sap.ui.getCore().byId("inputMOCon").setEnabled(true);
				sap.ui.getCore().byId("inputMOOneDay").setEnabled(true);
				sap.ui.getCore().byId("inputMODur").setEnabled(true);
				sap.ui.getCore().byId("inputMODurUnit").setEnabled(true);
				sap.ui.getCore().byId("inputMOMeal").setEnabled(true);

				var inputDateFrom = sap.ui.getCore().byId("inputMODateFrom");
				sap.ui.getCore().byId("inputMODateTo").setDateValue(inputDateFrom.getDateValue());
			}
		},

		onCalMO: function(fromCycle, saveMO) {
			var that = this;
			var jsonmodel = this.getModel("jsonmodel");
			var patientDetail = jsonmodel.getProperty("/patientDetail");
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			var sPathInfusion = "/AddMultipleDialogData/infusion";
			var infData = jsonmodel.getProperty(sPathInfusion);
			var vma = "";
			// if (loggedOnUser.isPhysician === 'X') {
			if (loggedOnUser.isPhysician === 'X' || this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
				vma = loggedOnUser.VMA;
			} else {
				var overideVMA = jsonmodel.getProperty("/overridePhysicianInfo");
				vma = overideVMA.VMA;
			}

			var drugID = sap.ui.getCore().byId("drugID").getValue();
			var inputOrderTypeId = sap.ui.getCore().byId("inputOrderType").getSelectedKey();
			var input3008 = sap.ui.getCore().byId("inputMO3008").getSelected();

			var inputAdminRouteId = sap.ui.getCore().byId("inputAdminRoute").getSelectedItem() === null ? "" : sap.ui.getCore().byId(
				"inputAdminRoute").getSelectedItem().getBindingContext().getObject().Aprouid;
			var inputMODosage = sap.ui.getCore().byId("inputMODosage").getValue();
			// var inputMODosageUnit = sap.ui.getCore().byId("inputMODosageUnit").getSelectedKey();
			var inputMODosageUnit = jsonmodel.getProperty("/editingModel").DoseUnit;

			var inputMOCycle = sap.ui.getCore().byId("inputMOCycle").getSelectedItem() === null ? "" : sap.ui.getCore().byId(
				"inputMOCycle").getSelectedItem().getText();

			var inputPriority = sap.ui.getCore().byId("inputPriority").getState();
			var priority = "";
			if (inputPriority === false) {
				priority = "010";
			} else {
				priority = "020";
			}

			var sDurstrOut = sap.ui.getCore().byId("inputMOFlowDosage").getValue();
			var sDurstru = sap.ui.getCore().byId("inputMOFlowDoseUnit").getSelectedKey();
			var sCalcdur = sap.ui.getCore().byId("inputMOFlowDur").getValue();
			var sCalcduru = sap.ui.getCore().byId("inputMOFlowDurUnit").getSelectedKey();

			var inputMOIssue = sap.ui.getCore().byId("inputMOIssue").getValue();
			var inputMOIssueUnit = sap.ui.getCore().byId("inputMOIssueUnit").getValue();

			var inputMOLocalId = sap.ui.getCore().byId("inputMOLocal").getSelectedKey();
			var inputMOComment = sap.ui.getCore().byId("inputMOComment").getValue();
			var inputMOPRN = sap.ui.getCore().byId("inputMOPRN").getSelected();
			var inputMODur = sap.ui.getCore().byId("inputMODur").getValue();
			var inputMODurUnit = sap.ui.getCore().byId("inputMODurUnit").getSelectedKey();
			var inputMOCheckCond = sap.ui.getCore().byId("inputMOCheckCon").getValue();
			var inputMOMeal = sap.ui.getCore().byId("inputMOMeal").getSelectedKey();
			var inputMOMon = sap.ui.getCore().byId("inputMOMon").getSelected();
			var inputMOTue = sap.ui.getCore().byId("inputMOTue").getSelected();
			var inputMOWed = sap.ui.getCore().byId("inputMOWed").getSelected();
			var inputMOThu = sap.ui.getCore().byId("inputMOThu").getSelected();
			var inputMOFri = sap.ui.getCore().byId("inputMOFri").getSelected();
			var inputMOSat = sap.ui.getCore().byId("inputMOSat").getSelected();
			var inputMOSun = sap.ui.getCore().byId("inputMOSun").getSelected();
			var purpose = sap.ui.getCore().byId("purpose").getValue();

			purpose = purpose === "" ? this.formatter.getPurposeFromOrderType(inputOrderTypeId, jsonmodel) : purpose;

			var inputMODateFrom = sap.ui.getCore().byId("inputMODateFrom").getDateValue();
			var inputMOTimeFrom = sap.ui.getCore().byId("inputMOTimeFrom").getValue();

			if (!fromCycle) {
				this.setDetailBusy();
			}
			var sRecquan = "";
			var sRecquanU = "";
			if (infData && infData.length > 0) {
				sRecquan = infData[0].Recquan;
				sRecquanU = infData[0].Recquanu;
			}
			var editingModel = jsonmodel.getProperty("/editingModel");
			this.getModel().callFunction("/MOCalculate", {
				method: "GET",
				urlParameters: {
					Aprouid: inputAdminRouteId,
					Compound: this.formatter.convertBooleanValueToX(input3008),
					CycleCode: inputMOCycle,
					InfusionFlag: editingModel.InfusionFlag,
					Recquan: (editingModel.InfusionFlag === "X") ? sRecquan : "",
					Recquanu: (editingModel.InfusionFlag === "X") ? sRecquanU : "",
					Calcdur: this.formatter.formatEmptyDecimal(sCalcdur),
					Calcduru: sCalcduru,
					DurstrOut: this.formatter.formatEmptyDecimal(sDurstrOut),
					Durstru: sDurstru,
					DeptOU: patientDetail.DEPTOU,
					Dispquan: this.formatter.formatEmptyDecimal(inputMOIssue),
					Dispquanu: inputMOIssueUnit,
					Dose: this.formatter.formatEmptyDecimal(inputMODosage),
					DoseUnit: inputMODosageUnit,
					Drugid: drugID,
					Einri: patientDetail.EINRI,
					Falnr: patientDetail.FALNR,
					Fri: this.formatter.convertBooleanValueToX(inputMOFri),
					ItemNo: parseInt(sap.ui.getCore().byId("itemNoMO").getValue()),
					Locid: inputMOLocalId,
					Meal: inputMOMeal,
					Mon: this.formatter.convertBooleanValueToX(inputMOMon),
					Moprint: priority,
					Moprn: this.formatter.convertBooleanValueToX(inputMOPRN),
					Mostx: inputMOComment,
					Motypid: inputOrderTypeId,
					Movement: patientDetail.MOVEMENT,
					Ordur: this.formatter.formatEmptyDecimal(inputMODur),
					Orduru: inputMODurUnit,
					Patnr: patientDetail.PATNR,
					PhysicianId: vma,
					Prncstx: inputMOCheckCond,
					Purpose: purpose,
					Sat: this.formatter.convertBooleanValueToX(inputMOSat),
					Sun: this.formatter.convertBooleanValueToX(inputMOSun),
					Thu: this.formatter.convertBooleanValueToX(inputMOThu),
					TreatOU: patientDetail.TREAOU,
					Tue: this.formatter.convertBooleanValueToX(inputMOTue),
					AdminStartDate: this.formatter.formatDateToOdata(inputMODateFrom),
					AdminStartTime: this.formatter.formatTimeStrToOdata(inputMOTimeFrom),
					Wed: this.formatter.convertBooleanValueToX(inputMOWed)
				},
				success: function(oData, response) {

					if (!fromCycle) {
						that.setDetailNotBusy();
					}

					var med = oData.results[0];
					var indisdos = sap.ui.getCore().byId("indisdos").getValue();
					var disppkg = sap.ui.getCore().byId("disppkg").getValue();

					if (!saveMO) {
						if (sap.ui.getCore().byId("inputMOIssue").getEnabled() === true) {
							var issueQuan = that.formatter.removeInsignificantZero(med.Dispquan);
							sap.ui.getCore().byId("inputMOIssue").setValue(issueQuan);
						} else {
							sap.ui.getCore().byId("inputMOIssue").setValue("");
							sap.ui.getCore().byId("inputMOIssueUnit").setValue("");
							if (indisdos === "") {
								if (inputOrderTypeId === "40" ||
									inputOrderTypeId === "45" ||
									inputOrderTypeId === "60") {
									sap.ui.getCore().byId("inputMOIssue").setValue(that.formatter.removeInsignificantZero(med.Dispquan));
									sap.ui.getCore().byId("inputMOIssueUnit").setValue(med.Dispquanu);
								} else if (inputOrderTypeId === "70" ||
									inputOrderTypeId === "80") {
									if (disppkg !== "") {
										sap.ui.getCore().byId("inputMOIssue").setValue(that.formatter.removeInsignificantZero(med.Dispquan));
										sap.ui.getCore().byId("inputMOIssueUnit").setValue(med.Dispquanu);
									}
								}
							}
						}
					}

					sap.ui.getCore().byId("inputMODateTo").setDateValue(med.AdminEndDate);
					if (med.AdminEndDate !== null) {
						// var timeStr = that.formatter.formatTimeObjToOData(med.AdminEndTime.ms);
						sap.ui.getCore().byId("inputMOTimeTo").setValue(that.formatter.formatTimeObjToStrNoSecond(med.AdminEndTime.ms));
					} else {
						sap.ui.getCore().byId("inputMOTimeTo").setValue("");
					}

					sap.ui.getCore().byId("inputMOCheckCon").setValue(med.Prncstx);
					sap.ui.getCore().byId("inputMOComment").setValue(med.Mostx);
					sap.ui.getCore().byId("inputMODur").setValue(that.formatter.removeInsignificantZero(med.Ordur));
					sap.ui.getCore().byId("inputMODurUnit").setSelectedKey(med.Orduru);

					if (saveMO) {
						that.closeMOItemDialog(true);
						//that.saveMODataToJSON();
					}

				},
				error: function(oError) {
					var error = JSON.parse(oError.responseText).error.message.value;
					that.dialogWarningMessage(error, "Invalid Action", false);
				}
			});
		},

		onMultipleMOCalMO: function(currentObject) {
			var that = this;
			var jsonmodel = this.getModel("jsonmodel");
			var patientDetail = jsonmodel.getProperty("/patientDetail");
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			var sPathInfusion = "/AddMultipleDialogData/infusion";
			var infData = jsonmodel.getProperty(sPathInfusion);
			var vma = "";
			// if (loggedOnUser.isPhysician === 'X') {
			if (loggedOnUser.isPhysician === 'X' || this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
				vma = loggedOnUser.VMA;
			} else {
				var overideVMA = jsonmodel.getProperty("/overridePhysicianInfo");
				vma = overideVMA.VMA;
			}

			var drugID = currentObject.Drugid;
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

			var sDurstrOut = currentObject.DurstrOut;
			var sCalcdur = currentObject.Calcdur;
			var sDurstru = currentObject.Durstru;
			var sCalcduru = currentObject.Calcduru;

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
			var purpose = currentObject.Purpose;

			purpose = purpose === "" ? this.formatter.getPurposeFromOrderType(inputOrderTypeId, jsonmodel) : purpose;

			var inputMODateFrom = currentObject.DateFrom;
			var inputMOTimeFrom = currentObject.TimeFrom;
			var editingModel = jsonmodel.getProperty("/editingModel");
			var sRecquan = "";
			var sRecquanU = "";
			if (infData && infData.length > 0) {
				sRecquan = infData[0].Recquan;
				sRecquanU = infData[0].Recquanu;
			}
			this.getModel().callFunction("/MOCalculate", {
				method: "GET",
				urlParameters: {
					Aprouid: inputAdminRouteId,
					Compound: this.formatter.convertBooleanValueToX(input3008),
					InfusionFlag: editingModel.InfusionFlag,
					Recquan: (editingModel.InfusionFlag === "X") ? sRecquan : "",
					Recquanu: (editingModel.InfusionFlag === "X") ? sRecquanU : "",
					CycleCode: inputMOCycle,
					Calcdur: this.formatter.formatEmptyDecimal(sCalcdur),
					Calcduru: sCalcduru,
					DurstrOut: this.formatter.formatEmptyDecimal(sDurstrOut),
					Durstru: sDurstru,
					DeptOU: patientDetail.DEPTOU,
					Dispquan: this.formatter.formatEmptyDecimal(inputMOIssue),
					Dispquanu: inputMOIssueUnit,
					Dose: this.formatter.formatEmptyDecimal(inputMODosage),
					DoseUnit: inputMODosageUnit,
					Drugid: drugID,
					Einri: patientDetail.EINRI,
					Falnr: patientDetail.FALNR,
					Fri: this.formatter.convertBooleanValueToX(inputMOFri),
					ItemNo: currentObject.ItemNo,
					Locid: inputMOLocalId,
					Meal: inputMOMeal,
					Mon: this.formatter.convertBooleanValueToX(inputMOMon),
					Moprint: priority,
					Moprn: this.formatter.convertBooleanValueToX(inputMOPRN),
					Mostx: inputMOComment,
					Motypid: inputOrderTypeId,
					Movement: patientDetail.MOVEMENT,
					Ordur: this.formatter.formatEmptyDecimal(inputMODur),
					Orduru: inputMODurUnit,
					OrduruDesc: currentObject.OrduruDesc,
					Patnr: patientDetail.PATNR,
					PhysicianId: vma,
					Prncstx: inputMOCheckCond,
					Purpose: purpose,
					Sat: this.formatter.convertBooleanValueToX(inputMOSat),
					Sun: this.formatter.convertBooleanValueToX(inputMOSun),
					Thu: this.formatter.convertBooleanValueToX(inputMOThu),
					TreatOU: patientDetail.TREAOU,
					Tue: this.formatter.convertBooleanValueToX(inputMOTue),
					AdminStartDate: this.formatter.formatDateToOdata(inputMODateFrom),
					AdminStartTime: this.formatter.formatTimeStrToOdata(inputMOTimeFrom),
					Wed: this.formatter.convertBooleanValueToX(inputMOWed)
				},
				success: function(oData, response) {

					var med = oData.results[0];
					var indisdos = currentObject.Indisdos;
					var disppkg = currentObject.Disppkg;

					if (currentObject.DispquanEnabled === true) {
						var issueQuan = that.formatter.removeInsignificantZero(med.Dispquan);
						currentObject.Dispquan = issueQuan;
					} else {
						currentObject.Dispquan = "";
						currentObject.Dispquanu = "";
						if (indisdos === "") {
							if (inputOrderTypeId === "40" ||
								inputOrderTypeId === "45" ||
								inputOrderTypeId === "60") {
								currentObject.Dispquan = that.formatter.removeInsignificantZero(med.Dispquan);
								currentObject.Dispquanu = med.Dispquanu;
							} else if (inputOrderTypeId === "70" ||
								inputOrderTypeId === "80") {
								if (disppkg !== "") {
									currentObject.Dispquan = that.formatter.removeInsignificantZero(med.Dispquan);
									currentObject.Dispquanu = med.Dispquanu;
								}
							}
						}
					}

					currentObject.DateTo = med.AdminEndDate;
					if (med.AdminEndDate !== null) {
						currentObject.TimeTo = that.formatter.formatTimeObjToStrNoSecond(med.AdminEndTime.ms);
					} else {
						currentObject.TimeTo = "";
					}

					currentObject.Prncstx = med.Prncstx;
					currentObject.Mostx = med.Mostx;
					currentObject.Ordur = that.formatter.removeInsignificantZero(med.Ordur);
					currentObject.Orduru = med.Orduru;
					jsonmodel.refresh();
				},
				error: function(oError) {
					var error = JSON.parse(oError.responseText).error.message.value;
					that.dialogWarningMessage(error, "Invalid Action", false);
				}
			});
		},

		onDateFromChange: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var infPath = "/editingModel/InfusionItem";
			var infData = jsonmodel.getProperty(infPath);

			if (oEvent.getSource().getDateValue() === null) {
				sap.ui.getCore().byId("inputMODateFrom").setDateValue(new Date());
			}

			if (sap.ui.getCore().byId("inputMODateFrom").getDateValue().getTime() > new Date().getTime()) {
				sap.ui.getCore().byId("inputMOTimeFrom").setValue("00:00:00");
			}

			this.onCalInfusion(false, false, false); // call create deep always
		},

		onTimeFromChange: function(oEvent) {
			this.onCalInfusion(false, false, false); // call create deep always
		},

		onRecipeQuanSubmit: function(oEvent) {
			this.onCalInfusion(false, false, true);
		},

		fnOnUOMChange: function(oEvent) {
			var oJSONModel = this.getModel("jsonmodel");
			var sPath = "/editingModel";
			var sInfPath = sPath + "/InfusionItem";
			var editingData = oJSONModel.getProperty(sPath);
			var aInfData = oJSONModel.getProperty(sInfPath);
			var iOwnQuant = 0;
			if (aInfData.length === 1) {
				var selectedUnit = editingData.DoseUnit;
				var baseUnit = sap.ui.getCore().byId("baseUnit").getValue();
				var dosageQty = sap.ui.getCore().byId("inputMODosage").getValue();
				var convertQty = "";
				for (var i = 0; i < editingData.DoseUnitList.length; i++) {
					if (editingData.DoseUnitList[i].Unit === editingData.DoseUnit && editingData.DoseUnitList[i].Agentid === editingData.Agentid) {
						var iDose = 0;
						if (!isNaN(parseFloat(editingData.Dose))) {
							iDose = parseFloat(editingData.Dose);
						}
						var iQuant = 0;
						if (!isNaN(parseFloat(editingData.DoseUnitList[i].Quant))) {
							iQuant = parseFloat(editingData.DoseUnitList[i].Quant);
						}
						dosageQty = iDose * iOwnQuant / iQuant;
						if (typeof(dosageQty) === 'number') {
							dosageQty = dosageQty + "";
						}
						break;
					}
				}
				if (selectedUnit !== aInfData[0].UOMSelectedKey) {
					if (selectedUnit !== baseUnit) {
						var unitList = editingData.DoseUnitList;
						convertQty = this.formatter.convertDosageToRecipeWithAgentID(dosageQty, selectedUnit, baseUnit, unitList, editingData.Agentid);
						// convertQty = this.formatter.convertRecipeToDosage(dosageQty, baseUnit, selectedUnit, unitList);
					} else {
						convertQty = dosageQty;
					}
					aInfData[0].Recquan = convertQty;
					aInfData[0].UOMSelectedKey = baseUnit;
					oJSONModel.setProperty(sInfPath, aInfData);
				} else {
					aInfData[0].Recquan = dosageQty;
					oJSONModel.setProperty(sInfPath, aInfData);
				}
			}
		},

		onBolusCheck: function(oEvent) {
			var checked = oEvent.getParameters().selected;
			var labelMOFlowDosage = sap.ui.getCore().byId('labelMOFlowDosage');
			if (checked) {
				labelMOFlowDosage.setRequired(false);
				sap.ui.getCore().byId("inputMOFlowDosage").setValueState("None");
			} else {
				labelMOFlowDosage.setRequired(true);
			}
		},

		on1stDoseChecked: function(oEvent) {
			var checked = oEvent.getParameters().selected;
			var inputMOCheckCon = sap.ui.getCore().byId("inputMOCheckCon");
			var inputMOComment = sap.ui.getCore().byId("inputMOComment");
			var checkConText = inputMOCheckCon.getValue();
			var commentText = inputMOComment.getValue();
			var oJSONModel = this.getModel("jsonmodel");
			var sPath = "/editingModel";
			var oEditData = oJSONModel.getProperty(sPath);
			if (checked) {
				var inputMOIssue = sap.ui.getCore().byId("inputMOIssue");
				var inputMOOneDay = sap.ui.getCore().byId("inputMOOneDay");
				var sValueIssueQTY = inputMOIssue.getValue();
				var sValueDuration = sap.ui.getCore().byId("inputMODur").getValue();
				var sKeyDurationUnit = sap.ui.getCore().byId("inputMODurUnit").getSelectedKey();
				if (parseInt(sValueIssueQTY) === 1 && inputMOOneDay.getSelected() && !(parseInt(sValueDuration) > 1 && sKeyDurationUnit === "DOS")) {
					this.fnCreateDialogChangetoStat();
				} else {
					if (commentText.indexOf("With STAT dose") < 0) {
						commentText = " With STAT dose " + inputMOComment.getValue();
					}
					sap.ui.getCore().byId("inputMOComment").setValue(commentText);
				}
			} else {
				if (commentText.indexOf("With STAT dose") > -1) {
					commentText = commentText.replace("With STAT dose", "");
				}
				commentText = commentText.trim();
				sap.ui.getCore().byId("inputMOComment").setValue(commentText);
			}
			oJSONModel.refresh();

		},

		onMultipleMODosageSubmit: function(oEvent) {

			var oJSONModel = this.getModel("jsonmodel");
			var sPath = oEvent.getSource().getParent().oPropagatedProperties.oBindingContexts.jsonmodel.sPath;
			var currentObject = oJSONModel.getProperty(sPath);
			var sPathInfusion = sPath + "/InfusionItem";
			var infData = oJSONModel.getProperty(sPathInfusion);
			if (infData.length === 1) { //Available for 1 injection drug
				var selectedUnit = currentObject.DoseUnit;
				var baseUnit = currentObject.BaseUnit;
				var dosageQty = currentObject.Dose;
				var convertQty = "";
				selectedUnit = currentObject.DoseUnit;
				var iOwnQuant = currentObject.OwnQuant;
				for (var i = 0; i < currentObject.DoseUnitList.length; i++) {
					if (currentObject.DoseUnitList[i].Unit === currentObject.DoseUnit && currentObject.DoseUnitList[i].Agentid === currentObject.Agentid) {
						var iDose = 0;
						if (!isNaN(parseFloat(currentObject.Dose))) {
							iDose = parseFloat(currentObject.Dose);
						}
						var iQuant = 0;
						if (!isNaN(parseFloat(currentObject.DoseUnitList[i].Quant))) {
							iQuant = parseFloat(currentObject.DoseUnitList[i].Quant);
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
					infData[0].Recquan = convertQty;
					infData[0].UOMSelectedKey = baseUnit;
					oJSONModel.setProperty(sPathInfusion, infData);
				} else {
					infData[0].Recquan = dosageQty;
					oJSONModel.setProperty(sPathInfusion, infData);
				}
			}
			if (currentObject.DoseUnit !== "") {
				this.onMultipleMOCalInfusion(currentObject, false);
			}
		},

		onMultipleMODosageUnitChange: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var unitComp = oEvent.getParameters().selectedItem.mProperties.text;
			var path = oEvent.getSource().getParent().oPropagatedProperties.oBindingContexts.jsonmodel.sPath;
			var currentObject = jsonmodel.getProperty(path);
			var iOwnQuant = 0;
			for (var i = 0; i < currentObject.DoseUnitList.length; i++) {
				if (currentObject.DoseUnitList[i].Agentid + currentObject.DoseUnitList[i].Unit === oEvent.getParameter("selectedItem").getKey()) {
					currentObject.Agentid = currentObject.DoseUnitList[i].Agentid;
					currentObject.DoseUnit = currentObject.DoseUnitList[i].Unit;
					currentObject.Strgthdos = currentObject.DoseUnitList[i].Strgthdos;
					if (!isNaN(parseFloat(currentObject.DoseUnitList[i].Quant))) {
						iOwnQuant = parseFloat(currentObject.DoseUnitList[i].Quant);
					}
					currentObject.OwnQuant = iOwnQuant;
					if (currentObject.DoseUnitList[i].Strgthdos === "X" || currentObject.DoseUnitList[i].Strgthdos === "1") {
						currentObject.CompType = "A";
						currentObject.CompUsed = currentObject.Agentid;
					} else {
						currentObject.CompType = "";
						currentObject.CompUsed = currentObject.Drugid;
					}
					break;
				}
			}
			currentObject.DoseUnitDesc = unitComp;
			jsonmodel.setProperty(path, currentObject);
			var infData = currentObject.InfusionItem;
			var infPath = path + "/InfusionItem";
			if (infData.length !== 1) {
				this.onMultipleMOCalInfusion(currentObject, false);
				return;
			} else {
				var selectedUnit = currentObject.DoseUnit;
				var baseUnit = currentObject.BaseUnit;
				var dosageQty = currentObject.Dose;
				var convertQty = "";
				selectedUnit = currentObject.DoseUnit;
				for (i = 0; i < currentObject.DoseUnitList.length; i++) {
					if (currentObject.DoseUnitList[i].Unit === currentObject.DoseUnit && currentObject.DoseUnitList[i].Agentid === currentObject.Agentid) {
						var iDose = 0;
						if (!isNaN(parseFloat(currentObject.Dose))) {
							iDose = parseFloat(currentObject.Dose);
						}
						var iQuant = 0;
						if (!isNaN(parseFloat(currentObject.DoseUnitList[i].Quant))) {
							iQuant = parseFloat(currentObject.DoseUnitList[i].Quant);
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
						var unitList = currentObject.DoseUnitList;
						convertQty = this.formatter.convertDosageToRecipeWithAgentID(dosageQty, selectedUnit, baseUnit, unitList, currentObject.Agentid);
						// convertQty = this.formatter.convertRecipeToDosage(dosageQty, baseUnit, selectedUnit, unitList);
					} else {
						convertQty = dosageQty;
					}
					infData[0].Recquan = convertQty;
					infData[0].UOMSelectedKey = baseUnit;
					jsonmodel.setProperty(infPath, infData);
				} else {
					infData[0].Recquan = dosageQty;
					jsonmodel.setProperty(infPath, infData);
				}
			}
		},

		setDetailBusy: function() {
			var oCalBusyDialog = "";
			if (sap.ui.getCore().byId("calBusy") == undefined) {
				oCalBusyDialog = new sap.m.BusyDialog("calBusy");
			} else {
				oCalBusyDialog = sap.ui.getCore().byId("calBusy");
			}

			oCalBusyDialog.open();
		},

		setDetailNotBusy: function() {
			sap.ui.getCore().byId("calBusy").close();
		},

		onMultipleMOStatCheck: function(oEvent) {
			var path = oEvent.getSource().mBindingInfos.selected.binding.oContext.sPath;
			var checked = oEvent.getParameters().selected;
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var cycleList = jsonmodel.getProperty("/cacheCycle");
			var currentObject = jsonmodel.getProperty(path);

			if (checked === true) {

				var cycleObject = "";
				for (var i = 0; i < cycleList.length; i++) {
					if (cycleList[i].N1id === "STAT") {
						cycleObject = cycleList[i];
						break;
					}
				}

				currentObject.CycleCode = "STAT";
				currentObject.CycleText = cycleObject.N1ztxt;
				currentObject.CycleEnabled = false;
				currentObject.Ordur = "1";
				currentObject.Orduru = "DOS";
				currentObject.OrduruDesc = "DOS";
				currentObject.Meal = "";
				currentObject.MealEnabled = false;

				var oDate = new Date(currentObject.DateFrom.getTime());
				oDate.setDate(oDate.getDate() + 1);
				currentObject.DateTo = oDate;

				currentObject.OrduruEnabled = false;
				currentObject.OrdurEnabled = false;
				currentObject.ContinuousOrd = false;
				currentObject.Moprn = false;
				currentObject.MoprnEnabled = false;
				currentObject.Mon = this.formatter.convertABAPFlagToBoolean(cycleObject.N1mo);
				currentObject.Tue = this.formatter.convertABAPFlagToBoolean(cycleObject.N1di);
				currentObject.Wed = this.formatter.convertABAPFlagToBoolean(cycleObject.N1mi);
				currentObject.Thu = this.formatter.convertABAPFlagToBoolean(cycleObject.N1do);
				currentObject.Fri = this.formatter.convertABAPFlagToBoolean(cycleObject.N1fr);
				currentObject.Sat = this.formatter.convertABAPFlagToBoolean(cycleObject.N1sa);
				currentObject.Sun = this.formatter.convertABAPFlagToBoolean(cycleObject.N1so);

				this.onMultipleMOCalInfusion(currentObject, false);
				// if (currentObject.InfusionItem.length > 1) {
				// 	this.onCalInfusion(false, false);
				// } else {
				// 	this.onMultipleMOCalInfusion(currentObject, false);
				// 	// this.onMultipleMOCalMO(currentObject);
				// }

			} else {
				currentObject.CycleCode = "";
				currentObject.CycleText = "";
				currentObject.CycleEnabled = true;
				if (reviewModel.sectionMode === "ONEDAY" || !currentObject.ContinuousOrd) {
					currentObject.ContinuousOrd = false;
					currentObject.Ordur = "1";
					currentObject.Orduru = "TAG";
				} else {
					currentObject.ContinuousOrd = true;
					currentObject.Ordur = "";
					currentObject.Orduru = "";
				}
				currentObject.Dispquan = "";
				currentObject.OrduruEnabled = true;
				currentObject.OrdurEnabled = true;
				currentObject.MoprnEnabled = true;
				currentObject = this.setMatrixforMOFields(currentObject);
			}

		},

		onMultipleMOCurrentMed: function(oEvent) {
			var path = oEvent.getSource().mBindingInfos.selected.binding.oContext.sPath;
			var jsonmodel = this.getModel("jsonmodel");
			var currentObject = jsonmodel.getProperty(path);
			if (oEvent.getParameter("selected")) {
				currentObject.CurrentMed = "X";
				currentObject.Dispquan = "1";
				currentObject.Ordur = "1";
				currentObject.Orduru = "TAG";
				currentObject.OrduruDesc = "DAY";
				currentObject.OrdurEnabled = false;
				currentObject.OrduruEnabled = false;
				currentObject.DispquanEnabled = false;
			} else {
				currentObject.CurrentMed = "";
				currentObject.Dispquan = "";
				currentObject.Ordur = "";
				currentObject.Orduru = "";
				currentObject.OrduruDesc = "";
				currentObject.OrdurEnabled = true;
				currentObject.OrduruEnabled = true;
				currentObject.DispquanEnabled = true;
			}
			jsonmodel.setProperty(path, currentObject);
		},

		onDiscardMultipleMO: function() {
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");

			if (reviewModel.editMOList.length > 0) {
				this.fnOpenDiscardConfirmDialog();
				return;
			}
			this.fnClearDataWhenDiscard();
		},

		fnOnAdminRouteTableChange: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var sPath = oEvent.getSource().getParent().oPropagatedProperties.oBindingContexts.jsonmodel.sPath;
			var currentObject = jsonmodel.getProperty(sPath);
			if (oEvent.getSource().getSelectedItem()) {
				currentObject.RouteDesc = oEvent.getSource().getSelectedItem().getAdditionalText();
			} else {
				currentObject.RouteDesc = "";
			}
			jsonmodel.setProperty(sPath, currentObject);
		},

		fnOnAdminRouteChange: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var currentObject = jsonmodel.getProperty("/editingModel");
			if (oEvent.getSource().getSelectedItem()) {
				currentObject.RouteDesc = oEvent.getSource().getSelectedItem().getAdditionalText();
			} else {
				currentObject.RouteDesc = "";
			}
			jsonmodel.setProperty("/editingModel", currentObject);
		},

		fnOnLocalizationChange: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var currentObject = jsonmodel.getProperty("/editingModel");
			if (oEvent.getSource().getSelectedItem()) {
				currentObject.Locdesc = oEvent.getSource().getSelectedItem().getAdditionalText();
			} else {
				currentObject.Locdesc = "";
			}
			jsonmodel.setProperty("/editingModel", currentObject);
		},

		fnOnLocalizationTableChange: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var sPath = oEvent.getSource().getParent().oPropagatedProperties.oBindingContexts.jsonmodel.sPath;
			var currentObject = jsonmodel.getProperty(sPath);
			if (oEvent.getSource().getSelectedItem()) {
				currentObject.Locdesc = oEvent.getSource().getSelectedItem().getAdditionalText();
			} else {
				currentObject.Locdesc = "";
			}
			jsonmodel.setProperty(sPath, currentObject);
		},

		fnOnPressCheckConDetail: function(oEvent) {
			var oJSONModel = this.getModel("jsonmodel");
			var oCurrentEdit = oJSONModel.getProperty("/editingModel");
			// if (oCurrentEdit.Prncstx) {
			// 	if (oCurrentEdit.PrncstxLtx) {
			// 		oCurrentEdit.PrncstxLtx = oCurrentEdit.PrncstxLtx.substring(oCurrentEdit.Prncstx.length, oCurrentEdit.PrncstxLtx.length);
			// 		oCurrentEdit.PrncstxLtx = oCurrentEdit.Prncstx + oCurrentEdit.PrncstxLtx;
			// 	} else {
			// 		oCurrentEdit.PrncstxLtx = oCurrentEdit.Prncstx;
			// 	}
			// }
			if (oCurrentEdit.Prncstx && oCurrentEdit.PrncstxLtx) {
				// oCurrentEdit.PrncstxLtx = oCurrentEdit.PrncstxLtx.substring(oCurrentEdit.Prncstx.length, oCurrentEdit.PrncstxLtx.length);
				// oCurrentEdit.PrncstxLtx = oCurrentEdit.Prncstx + oCurrentEdit.PrncstxLtx;
				if (oCurrentEdit.PrncstxLtx.length > 80 || oCurrentEdit.PrncstxLtx.indexOf("\n") > -1) {
					oCurrentEdit.PrncstxLtx = oCurrentEdit.PrncstxLtx.substring(oCurrentEdit.Prncstx.length, oCurrentEdit.PrncstxLtx.length);
					oCurrentEdit.PrncstxLtx = oCurrentEdit.Prncstx + oCurrentEdit.PrncstxLtx;
				} else {
					oCurrentEdit.PrncstxLtx = oCurrentEdit.Prncstx;
				}
			} else {
				oCurrentEdit.PrncstxLtx = oCurrentEdit.Prncstx;
			}
			var oModelDialogLongText = new sap.ui.model.json.JSONModel();
			oModelDialogLongText.setData({
				Title: "Check Condition (For Sticker Label - Note to Nurse)"
			});
			if (!this._oLongTextDialog) {
				this._oLongTextDialog = sap.ui.xmlfragment("com.siph.orderset.entry.view.orderreview.DialogLongText", this);
				this.getView().addDependent(this._oLongTextDialog);
				this._oLongTextDialog.setEscapeHandler(this.closeReviewActiveOrderDialog.bind(this));
				this._oLongTextDialog.addStyleClass("sapUiSizeCompact");
				this._oLongTextDialog.setModel(oModelDialogLongText, "Text");
			}
			this._oLongTextDialog.open();
		},

		fnOnOKLongTextDialog: function(oEvent) {
			var oJSONModel = this.getModel("jsonmodel");
			var oCurrentEdit = oJSONModel.getProperty("/editingModel");
			if (oCurrentEdit.PrncstxLtx) {
				if (oCurrentEdit.PrncstxLtx.indexOf("\n") > -1 && oCurrentEdit.PrncstxLtx.indexOf("\n") <= 80) {
					oCurrentEdit.Prncstx = oCurrentEdit.PrncstxLtx.substring(0, oCurrentEdit.PrncstxLtx.indexOf("\n"));
				} else {
					oCurrentEdit.Prncstx = oCurrentEdit.PrncstxLtx.substring(0, 80);
				}
			} else {
				// in case delete all long text
				oCurrentEdit.Prncstx = "";
			}
			oJSONModel.refresh();
			this.fnCloseLongTextDialog();
		},

		fnOnCloseLongTextDialog: function(oEvent) {
			this.fnCloseLongTextDialog();
		},

		fnCloseLongTextDialog: function() {
			if (this._oLongTextDialog) {
				this._oLongTextDialog.close();
				this._oLongTextDialog.destroy();
				this._oLongTextDialog = undefined;
			}
		},

		onDateFromChangeForMultiDialog: function(oEvent) {

			var jsonmodel = this.getModel("jsonmodel");
			var sPath = oEvent.getSource().mBindingInfos.dateValue.binding.oContext.sPath;
			var targetObject = jsonmodel.getProperty(sPath);

			if (oEvent.getSource().getDateValue() === null) {
				oEvent.getSource().setDateValue(new Date());
			}
			if (oEvent.getSource().getDateValue().getTime() > new Date().getTime()) {
				targetObject.TimeFrom = "00:00:00";
			}
			this.onMultipleMOCalInfusion(targetObject, false);
		},

		fnOnMultipleSubmitLastDateChange: function(oEvent) {
			var oTargetObject = oEvent.getSource().getBindingContext("jsonmodel").getObject();
			if (oTargetObject.PmdLastDate !== null) {
				oTargetObject.DateTo = oTargetObject.PmdLastDate;
				oTargetObject.TimeTo = oTargetObject.PmdLastTime;
				this.onMultipleMOCalInfusion(oTargetObject, false);
			}
		},

		fnOnMultipleSubmitLastTimeChange: function(oEvent) {
			var oTargetObject = oEvent.getSource().getBindingContext("jsonmodel").getObject();
			if (oTargetObject.PmdLastTime) {
				oTargetObject.TimeTo = oTargetObject.PmdLastTime;
				oTargetObject.DateTo = oTargetObject.PmdLastDate;
				this.onMultipleMOCalInfusion(oTargetObject, false);
			}
		},

		onSubmitLastDateChange: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var oTargetObject = jsonmodel.getProperty("/editingModel");
			if (oTargetObject.PmdLastDate !== null) {
				oTargetObject.DateTo = oTargetObject.PmdLastDate;
				oTargetObject.TimeTo = oTargetObject.PmdLastTime;
			}
		},

		onSubmitLastTimeChange: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var oTargetObject = jsonmodel.getProperty("/editingModel");
			if (oTargetObject.PmdLastTime) {
				oTargetObject.TimeTo = oTargetObject.PmdLastTime;
				oTargetObject.DateTo = oTargetObject.PmdLastDate;
			}
		},

		onUpdateMultipleMO: function() {

			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var updOrdur = this.getView().byId("updOrdurMass").getValue();
			var updOrdurU = this.getView().byId("updOrdurUMass").getSelectedKey();
			this.getView().byId("updOrdurMass").setValueState("None");
			if (updOrdur === "") {
				this.getView().byId("updOrdurMass").setValueState((updOrdur === "") ? "Error" : "None");
			} else {
				for (var i = 0; i < reviewModel.editMOList.length; i++) {
					if (reviewModel.editMOList[i].Select) {
						reviewModel.editMOList[i].Ordur = updOrdur;
						reviewModel.editMOList[i].Orduru = updOrdurU;
						this.onMultipleMOCalInfusion(reviewModel.editMOList[i], false);
					}
				}
				jsonmodel.setProperty("/reviewModel", reviewModel);
			}
		},

		onSelectAllMed: function(oEvent) {
			this.fnSetSelectedMO(true);
		},

		onDeSelectAllMed: function(oEvent) {
			this.fnSetSelectedMO(false);
		},

		fnSetSelectedMO: function(bSelected) {
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			for (var i = 0; i < reviewModel.editMOList.length; i++) {
				if (reviewModel.editMOList[i].ExtDrug === "") {
					// and logic when add update can't selected
					reviewModel.editMOList[i].Select = bSelected;
				}
			}
			jsonmodel.setProperty("/reviewModel", reviewModel);
		}

		// checkDirtyToClearCDS: function(oldData, newData) {
		// 	var isDirty = false;
		// 	if (oldData.Dose !== newData.Dose) {
		// 		isDirty = true;
		// 	}
		// 	if (oldData.DoseUnit !== newData.DoseUnit) {
		// 		isDirty = true;
		// 	}
		// 	if (oldData.CycleCode !== newData.CycleCode) {
		// 		isDirty = true;
		// 	}
		// 	if (oldData.Mon !== newData.Mon) {
		// 		isDirty = true;
		// 	}
		// 	if (oldData.Tue !== newData.Tue) {
		// 		isDirty = true;
		// 	}
		// 	if (oldData.Wed !== newData.Wed) {
		// 		isDirty = true;
		// 	}
		// 	if (oldData.Thu !== newData.Thu) {
		// 		isDirty = true;
		// 	}
		// 	if (oldData.Fri !== newData.Fri) {
		// 		isDirty = true;
		// 	}
		// 	if (oldData.Sat !== newData.Sat) {
		// 		isDirty = true;
		// 	}
		// 	if (oldData.Sun !== newData.Sun) {
		// 		isDirty = true;
		// 	}
		// 	if (oldData.DurstrOut !== newData.DurstrOut) {
		// 		isDirty = true;
		// 	}
		// 	if (oldData.Durstru !== newData.Durstru) {
		// 		isDirty = true;
		// 	}
		// 	if (oldData.Calcdur !== newData.Calcdur) {
		// 		isDirty = true;
		// 	}
		// 	if (oldData.Calcduru !== newData.Calcduru) {
		// 		isDirty = true;
		// 	}

		// 	if (oldData.InfusionItem && oldData.InfusionItem.length > 0) {
		// 		for (var i = 0; i < oldData.InfusionItem.length; i++) {
		// 			var oldInfusion = oldData.InfusionItem[i];
		// 			var matchedInfusion = jQuery.grep(newData.InfusionItem, function(newData) {
		// 				if (newData.InfSeqNo === oldInfusion.InfSeqNo) {
		// 					return newData;
		// 				}
		// 			})[0];
		// 			if (matchedInfusion) {
		// 				if (oldInfusion.Recquan !== matchedInfusion.Recquan) {
		// 					isDirty = true;
		// 				}
		// 				if (oldInfusion.Recquanu !== matchedInfusion.Recquanu) {
		// 					isDirty = true;
		// 				}
		// 			}
		// 		}
		// 	}

		// 	if (isDirty) { //Clear old CDS result by item no
		// 		this.clearCDSReasonOfObject(newData);
		// 	}
		// }

	});
});