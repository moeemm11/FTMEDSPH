sap.ui.define([
	"com/siph/orderset/entry/controller/orderreview/OrderReviewHome.controller",
	"sap/m/MessagePopover",
	"sap/m/MessageItem",
	"sap/ui/core/Fragment"
], function(BaseController, MessagePopover, MessageItem, Fragment) {
	"use strict";

	return BaseController.extend("com.siph.orderset.entry.controller.orderreview.SectionCopyPO", {

		iPOTextLength: 117,

		/**
		 * Called when a controller is instantiated and its View controls (if available) are already created.
		 * Can be used to modify the View before it is displayed, to bind event handlers and do other one-time initialization.
		 * @memberOf com.hpc.pm.notification.create.ZHPC_PM_NOTI_CREATE..view.Master
		 */
		onInit: function() {
			this.getRouter().getTarget("copyPOSectionTarget").attachDisplay(this._onDisplay, this);
		},

		_onDisplay: function() {
			this.getCopyData("PO");
		},

		onDisplayAllChange: function() {
			this.getCopyData("PO");
		},

		getCopyData: function(orderType) {
			var that = this;
			var jsonmodel = this.getModel("jsonmodel");
			var oDataModel = this.getModel();
			var patientObj = jsonmodel.getProperty("/patientDetail");
			var readPath = "/CopyOrdHierarchySet(OrderType='PO',Patnr='" + patientObj.PATNR + "')/";
			var displayAllFlag = this.byId("CopyPODisplayAll");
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
				"' and PhysicianId eq '" + vma + "'";

			this.setAppBusy();

			oDataModel.read(readPath, {
				urlParameters: {
					"$expand": "POCopyHierarchySet,DoctorOrdPOSet",
					"$filter": filterStr
				},
				success: function(oData, response) {
					that.setAppNotBusy();
					jsonmodel.setProperty("/dataForSortCopy", oData);

					var dataForCopying = {
						children: []
					};

					that.setCopyDataToModel(oData, dataForCopying, orderType, "PHYSICIAN");
					that.fillBGColor();

					jsonmodel.setProperty("/dataForCopying", dataForCopying);

					that.byId("TreeTableCopyPO").expandToLevel(999);

				},
				error: function(oError) {
					// that.debugJSONObject(oError);
				}
			});
		},

		setCopyDataToModel: function(oData, dataForCopying, orderType, sortType) {

			if (orderType === 'PO') {
				var Hierarchy = oData.POCopyHierarchySet.results;
				var PhyOrder = oData.DoctorOrdPOSet.results;

				var firstLevel = null;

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

							for (var j = 0; j < PhyOrder.length; j++) {

								var checkFlag = false;

								if (PhyOrder[j].Falnr === secondLevel.falnr &&
									PhyOrder[j].PhysicianID === secondLevel.vma &&
									PhyOrder[j].SortType === sortType) {
									checkFlag = true;
								}

								if (checkFlag) {
									var poItemObject = PhyOrder[j];

									poItemObject.isFolder = false;
									poItemObject.triCBState = "Unchecked";

									poItemObject.Ordur = this.formatter.removeInsignificantZero(poItemObject.Ordur);
									if (poItemObject.PorderTxt) {
										poItemObject.PorderTxt = poItemObject.PorderTxt.substring(0, this.iPOTextLength);
									}
									if (poItemObject.PerformEnddate === null) {
										var date = this.formatter.convertDateToThaiFormat(poItemObject.PerformStartdate);
										date = date.replace(/\//g, ".");
										poItemObject.validity = "ตั้งแต่ " + date;
									} else {
										var dateFrom = this.formatter.convertDateToThaiFormat(poItemObject.PerformStartdate);
										dateFrom = dateFrom.replace(/\//g, ".");

										var dateTo = this.formatter.convertDateToThaiFormat(poItemObject.PerformEnddate);
										dateTo = dateTo.replace(/\//g, ".");

										poItemObject.validity = dateFrom + " - " + dateTo;
									}

									secondLevel.children.push(poItemObject);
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
			}

			var dataForCopying = {
				children: []
			};

			this.setCopyDataToModel(dataForSortCopy, dataForCopying, "PO", sortType);
			this.fillBGColor();
			jsonmodel.setProperty("/dataForCopying", dataForCopying);
			this.byId("TreeTableCopyPO").expandToLevel(999);

		},

		hideAllSection: function() {
			var parent = this.getOrderReviewHomeRootView();
			parent.byId("leftMenu").setVisible(false);
			var fixFlexArray = parent.byId("fixFlexLayout").getContent();
			for (var i = 0; i < fixFlexArray.length; i++) {
				fixFlexArray[i].setVisible(false);
			}
		},

		onPressPOCopyOrder: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var dataForCopy = jsonmodel.getProperty("/dataForCopying");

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

			var postData = {};
			postData.StdOrdPOSet = [];
			this.recursiveFillPOCopyData(postData, dataForCopy);

			if (postData.StdOrdPOSet.length === 0) {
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

			for (var i = 0; i < postData.StdOrdPOSet.length; i++) {
				var poItem = postData.StdOrdPOSet[i];
				this.addPOToMain(poItem, "COPY");
			}

			// change logic add po to main to data entry  don't re-sort list oneday and continue
			// var path1 = "/reviewModel/orderListOneDay";
			// var path2 = "/reviewModel/orderListContinuous";
			// var orderListOneDay = jsonmodel.getProperty(path1);
			// var orderListContinuous = jsonmodel.getProperty(path2);

			// orderListOneDay = this.sortOrder(orderListOneDay);
			// orderListContinuous = this.sortOrder(orderListContinuous);

			this.show5050Pane();
			var oParent = this.getOrderReviewHomeRootView();
			oParent.byId("sIdLayout").setSelectedKey("middle");

			this.fillBGColor();
			jsonmodel.refresh();

			this.clearAllSections();

			// add logic to open section po
			this._loadSectionPO();
			oParent.byId("PO").setPressed(true);
			var oReviewModel = jsonmodel.getProperty("/reviewModel");
			oReviewModel.sectionType = "application-ZORDERSET-create-component---orderReviewHomeTarget--PO";
			if (jsonmodel.getProperty("/dischargeMode")) {
				oParent.byId("DischargeNewOrderBtn").setPressed(true);
				oReviewModel.buttonID = "application-ZORDERSET-create-component---orderReviewHomeTarget--DischargeOrder";
				oReviewModel.sectionMode = "DISCHARGE";
			} else if (jsonmodel.getProperty("/reviewOrderMode")) {
				oParent.byId("sIdNewOrderBtn").setPressed(true);
				oReviewModel.buttonID = "application-ZORDERSET-create-component---orderReviewHomeTarget--sIdReviewMode"; // manual get id
				oReviewModel.sectionMode = "ReviewMode";
			} else {
				oReviewModel.buttonID = "application-ZORDERSET-create-component---orderReviewHomeTarget--ContBtn";
				oReviewModel.sectionMode = "CONT";
				oParent.byId("ContBtn").setPressed(true);
			}

			jsonmodel.setProperty("/reviewModel", oReviewModel);
			jsonmodel.refresh();
		},

		_loadSectionPO: function() {
			var sSectionName = "poSectionTarget";
			var oParent = this.getOrderReviewHomeRootView();
			var fixFlexArray = oParent.byId("fixFlexLayout").getContent();
			var isNotFound = true;

			for (var i = 0; i < fixFlexArray.length; i++) {
				if (fixFlexArray[i].getId().indexOf(sSectionName) > -1) {
					fixFlexArray[i].setVisible(true);
					this.getRouter().getTarget(sSectionName).fireDisplay();
					isNotFound = false;
				} else {
					fixFlexArray[i].setVisible(false);
				}
			}

			if (!oParent.byId("leftMenu").getVisible()) {
				oParent.byId("leftMenu").setVisible(true);
			}

			if (isNotFound) {
				this.getRouter().getTargets().display(sSectionName);
			}
		}

	});
});