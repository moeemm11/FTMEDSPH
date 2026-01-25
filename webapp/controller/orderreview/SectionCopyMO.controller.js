sap.ui.define([
	"com/siph/orderset/entry/controller/orderreview/OrderReviewHome.controller",
	"sap/m/MessagePopover",
	"sap/m/MessageItem",
	"sap/ui/core/Fragment",
	"sap/m/MessageBox"
], function(BaseController, MessagePopover, MessageItem, Fragment, MessageBox) {
	"use strict";

	return BaseController.extend("com.siph.orderset.entry.controller.orderreview.SectionCopyMO", {

		/**
		 * Called when a controller is instantiated and its View controls (if available) are already created.
		 * Can be used to modify the View before it is displayed, to bind event handlers and do other one-time initialization.
		 * @memberOf com.hpc.pm.notification.create.ZHPC_PM_NOTI_CREATE..view.Master
		 */
		onInit: function() {
			this.getRouter().getTarget("copyMOSectionTarget").attachDisplay(this._onDisplay, this);
		},

		_onDisplay: function() {
			this.getCopyData("MO");
		},

		onDisplayAllChange: function() {
			this.getCopyData('MO', false);
		},

		getCopyData: function(orderType, openDialog) {
			var that = this;
			var jsonmodel = this.getModel("jsonmodel");
			var oDataModel = this.getModel();
			var patientObj = jsonmodel.getProperty("/patientDetail");
			var readPath = "/CopyOrdHierarchySet(OrderType='MO',Patnr='" + patientObj.PATNR + "')/";

			var displayAllFlag = this.byId("CopyMODisplayAll");
			if (displayAllFlag !== undefined) {
				displayAllFlag = displayAllFlag.getState();
				displayAllFlag = this.formatter.convertBooleanValueToX(displayAllFlag);
			} else {
				displayAllFlag = 'X';
			}

			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			var vma = "";
			// if (loggedOnUser.isPhysician === 'X') {
			if (loggedOnUser.isPhysician === 'X' || this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
				vma = loggedOnUser.VMA;
			} else {
				var overideVMA = jsonmodel.getProperty("/overridePhysicianInfo");
				vma = overideVMA.VMA;
			}

			var filterStr = "OrderType eq '" + orderType + "' and Orgfa eq '" + patientObj.DEPTOU + "' and Orgpf eq '" + patientObj.TREAOU +
				"' and Falnr eq '" + patientObj.FALNR + "' and DisplayAll eq '" + displayAllFlag +
				"' and PhysicianId eq '" + vma + "' and Mode eq '" + patientObj.MODE + "'";

			this.setAppBusy();

			oDataModel.read(readPath, {
				urlParameters: {
					"$expand": "MOCopyHierarchySet,StdOrdMOSet,StdOrdMOInfusionSet",
					"$filter": filterStr
				},
				success: function(oData, response) {
					that.setAppNotBusy();

					if (oData.StdOrdMOInfusionSet && oData.StdOrdMOInfusionSet.results && oData.StdOrdMOInfusionSet.results.length > 0) {
						oData.StdOrdMOInfusionSet.results.map(function(oItem) {
							oItem.DrugName = oItem.Drugname;
						});
					}
					jsonmodel.setProperty("/dataForSortCopy", oData);

					var dataForCopying = {
						children: []
					};

					that.setCopyDataToModel(oData, dataForCopying, orderType, "PHYSICIAN");
					that.fillBGColor();

					jsonmodel.setProperty("/dataForCopying", dataForCopying);

					that.byId("TreeTableCopyMO").expandToLevel(999);

				},
				error: function(oError) {
					// that.debugJSONObject(oError);
				}
			});
		},

		onPressSortBy: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var dataForSortCopy = jsonmodel.getProperty("/dataForSortCopy");
			var buttonText = oEvent.getSource().getText();
			var sortType = "";
			if (buttonText.indexOf("Date") > 0) {
				sortType = "DATE";
			} else if (buttonText.indexOf("Physician") > 0) {
				sortType = "PHYSICIAN";
			} else if (buttonText.indexOf("Order Type") > 0) {
				sortType = "ORDERTYPE";
			} else if (buttonText.indexOf("Group by MR") > -1) {
				sortType = "MEDRECON";
			}

			var dataForCopying = {
				children: []
			};

			this.setCopyDataToModel(dataForSortCopy, dataForCopying, "MO", sortType);
			this.fillBGColor();
			jsonmodel.setProperty("/dataForCopying", dataForCopying);
			this.byId("TreeTableCopyMO").expandToLevel(999);

		},

		setCopyDataToModel: function(oData, dataForCopying, orderType, sortType) {
			var bFlagShowDuration = false;
			var infusionData = [];
			if (orderType === 'MO') {
				var Hierarchy = oData.MOCopyHierarchySet.results;
				var MedOrder = oData.StdOrdMOSet.results;
				var InfusionItem = oData.StdOrdMOInfusionSet.results;
				var firstLevel = null;

				var jsonmodel = this.getModel("jsonmodel");
				jsonmodel.setProperty("/sortType", sortType);

				if (InfusionItem.length > 0) {
					this.fillInfusionForCopy(infusionData, InfusionItem);
				}

				for (var i = 0; i < Hierarchy.length; i++) {
					if (Hierarchy[i].SortType === sortType) {
						if (parseInt(Hierarchy[i].SecondLevelOrde) === 0) {
							firstLevel = {
								color: "first",
								triCBState: "Unchecked",
								isFolder: true,
								desc: Hierarchy[i].Description,
								vma: Hierarchy[i].VMA,
								children: []
							};
						} else {
							var secondLevel = {
								color: "second",
								triCBState: "Unchecked",
								isFolder: true,
								desc: Hierarchy[i].Description,
								vma: Hierarchy[i].VMA,
								falnr: Hierarchy[i].Falnr,
								motypid: Hierarchy[i].Motypid,
								children: []
							};

							for (var j = 0; j < MedOrder.length; j++) {
								MedOrder[j].DrugName = MedOrder[j].Drugname;
								MedOrder[j].ExtDrug = (MedOrder[j].ExtDrug) ? MedOrder[j].ExtDrug : "";
								MedOrder[j].Agentid = (MedOrder[j].CompType === "A") ? MedOrder[j].CompUsed : "";
								MedOrder[j].FirstDoseInd = false;
								var checkFlag = false;

								if (sortType === "ORDERTYPE" || sortType === "MEDRECON") {
									if (MedOrder[j].Falnr === secondLevel.falnr &&
										MedOrder[j].Motypid === secondLevel.motypid &&
										MedOrder[j].SortType === sortType) {
										checkFlag = true;
									}
								} else {
									if (MedOrder[j].Falnr === secondLevel.falnr &&
										MedOrder[j].PhysicianID === secondLevel.vma &&
										MedOrder[j].SortType === sortType) {
										checkFlag = true;
									}
								}

								if (checkFlag) {
									var moItemObject = MedOrder[j];
									moItemObject.Moprn = this.formatter.convertABAPFlagToBoolean(moItemObject.Moprn);
									moItemObject.Ordur = this.formatter.removeInsignificantZero(moItemObject.Ordur);
									if(!isNaN(parseFloat(moItemObject.Ordur)) && parseFloat(moItemObject.Ordur) > 0){
										if(!Number.isInteger(parseFloat(moItemObject.Ordur))){
											// remove duration and duration unit
											moItemObject.Ordur = "";
											moItemObject.Orduru = "";
											moItemObject.OrduruDesc = "";
										}
									}
									moItemObject.Dispquan = this.formatter.removeInsignificantZero(moItemObject.Dispquan);
									if (!isNaN(parseInt(moItemObject.Dispquan))) {
										moItemObject.Dispquan = parseInt(moItemObject.Dispquan).toFixed(moItemObject.DispquanuDec);
									}
									moItemObject.DurstrOut = this.formatter.removeInsignificantZero(moItemObject.DurstrOut);
									moItemObject.Calcdur = this.formatter.removeInsignificantZero(moItemObject.Calcdur);
									moItemObject.Mon = this.formatter.convertABAPFlagToBoolean(moItemObject.Mon);
									moItemObject.Tue = this.formatter.convertABAPFlagToBoolean(moItemObject.Tue);
									moItemObject.Wed = this.formatter.convertABAPFlagToBoolean(moItemObject.Wed);
									moItemObject.Thu = this.formatter.convertABAPFlagToBoolean(moItemObject.Thu);
									moItemObject.Fri = this.formatter.convertABAPFlagToBoolean(moItemObject.Fri);
									moItemObject.Sat = this.formatter.convertABAPFlagToBoolean(moItemObject.Sat);
									moItemObject.Sun = this.formatter.convertABAPFlagToBoolean(moItemObject.Sun);
									var aInfusion = [];
									for (var k = 0; k < infusionData.length; k++) {
										if (parseInt(moItemObject.ItemNo) === parseInt(infusionData[k].ItemNo)) {
											aInfusion.push(infusionData[k]);
										}
									}
									moItemObject = this.moCreateTextforDisplayTree(moItemObject, aInfusion, bFlagShowDuration);
									// moItemObject = this.moCreateTextforDisplayTree(moItemObject, infusionData, bFlagShowDuration);
									moItemObject.isFolder = false;
									moItemObject.triCBState = "Unchecked";
									if (moItemObject.AdminEndDate === null) {
										var date = this.formatter.convertDateToThaiFormat(moItemObject.AdminStartDate);
										date = date.replace(/\//g, ".");
										moItemObject.validity = "ตั้งแต่ " + date;
									} else {
										var dateFrom = this.formatter.convertDateToThaiFormat(moItemObject.AdminStartDate);
										dateFrom = dateFrom.replace(/\//g, ".");

										var dateTo = this.formatter.convertDateToThaiFormat(moItemObject.AdminEndDate);
										dateTo = dateTo.replace(/\//g, ".");

										if (this.formatter.isReconcileByMOTypeID(moItemObject.Motypid) && moItemObject.AdminStartDate === null) {
											moItemObject.validity = "จนถึง  " + dateTo;
										} else {
											moItemObject.validity = dateFrom + " - " + dateTo;
										}
									}

									secondLevel.children.push(moItemObject);
								}
							}

							firstLevel.children.push(secondLevel);

							if (Hierarchy[i + 1] === undefined || parseInt(Hierarchy[i + 1].SecondLevelOrde) === 0) {
								dataForCopying.children.push(firstLevel);
							}

						}
					}
				}
			}

		},

		onPressMOCopyOrder: function(oEvent) {
			var oDataModel = this.getModel();
			var jsonmodel = this.getModel("jsonmodel");
			var dataForCopy = jsonmodel.getProperty("/dataForCopying");
			var postData = {};

			var patientDetail = jsonmodel.getProperty("/patientDetail");
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			var vma = "";
			var onBehalfVMA = "";
			// if (loggedOnUser.isPhysician === 'X') {
			if (loggedOnUser.isPhysician === 'X' || this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
				vma = loggedOnUser.VMA;
			} else {
				var overideVMA = jsonmodel.getProperty("/overridePhysicianInfo");
				vma = overideVMA.VMA;
				onBehalfVMA = loggedOnUser.VMA;
			}

			postData.StdOrdMOSet = [];
			this.recursiveFillMOCopyData(postData, dataForCopy);

			if (postData.StdOrdMOSet.length === 0) {
				var dialog = new sap.m.Dialog({
					title: "แจ้งเตือน",
					state: "Information",
					icon: "sap-icon://copy",
					type: 'Message',
					content: new sap.m.Text({
						text: "กรุณาเลือกอย่างน้อยหนึ่งรายการ เพื่อทำการคัดลอก"
					}),
					endButton: new sap.m.Button({
						text: 'OK',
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
			}

			//Inpatient 70
			//Discharge 45
			if (jsonmodel.oData.dischargeMode) {
				postData.Motypid = '45';
			} else {
				postData.Motypid = '70';
			}
			//Do not show and use drugsub
			if(this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE))
			{
				postData.Motypid = '';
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

			//Fill Infusion Detail
			var infusionArray = jsonmodel.getProperty("/dataForSortCopy").StdOrdMOInfusionSet.results;
			jsonmodel.setProperty("/infusionTempListForImportAndCopy", infusionArray);
			postData.StdOrdMOInfusionSet = [];
			this.fillInfusionCopyData(postData, infusionArray);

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
					//Do not show and use drugsub
					if(that.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE))
					{
						showDrugSub = false;
					}
					that.show5050Pane();
					var oParent = that.getOrderReviewHomeRootView();
					oParent.byId("sIdLayout").setSelectedKey("middle");
					var usableDrug = {};
					var j = 0;
					if (showDrugSub) {
						that.fillSubstituteDrugData(oData);

						if (that.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
							usableDrug = jsonmodel.getProperty("/usableDrug");
							for (j = 0; j < usableDrug.length; j++) {
								usableDrug[j].Ordur = "";
								usableDrug[j].Orduru = "";
								usableDrug[j].OrduruDesc = "";
							}
							jsonmodel.setProperty("/usableDrug", usableDrug);
						}

						that.openSubstituteDrugDialog("COPY");
					} else {
						that.fillSubstituteDrugData(oData);

						if (that.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
							usableDrug = jsonmodel.getProperty("/usableDrug");
							for (j = 0; j < usableDrug.length; j++) {
								usableDrug[j].Ordur = "";
								usableDrug[j].Orduru = "";
								usableDrug[j].OrduruDesc = "";
							}
							jsonmodel.setProperty("/usableDrug", usableDrug);
						}

						that.importCopyMOtoMainTable("COPY");
					}
					that.fillBGColor();
				},
				error: function(oError) {
					// that.debugJSONObject(oError);
				}
			});

		},

		hideAllSection: function() {
			var parent = this.getOrderReviewHomeRootView();
			parent.byId("leftMenu").setVisible(false);
			var fixFlexArray = parent.byId("fixFlexLayout").getContent();
			for (var i = 0; i < fixFlexArray.length; i++) {
				fixFlexArray[i].setVisible(false);
			}
		}

	});
});