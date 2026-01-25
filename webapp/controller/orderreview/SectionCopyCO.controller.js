sap.ui.define([
	"com/siph/orderset/entry/controller/orderreview/OrderReviewHome.controller",
	"sap/m/MessagePopover",
	"sap/m/MessageItem",
	"sap/ui/core/Fragment"
], function(BaseController, MessagePopover, MessageItem, Fragment) {
	"use strict";

	return BaseController.extend("com.siph.orderset.entry.controller.orderreview.SectionCopyCO", {

		/**
		 * Called when a controller is instantiated and its View controls (if available) are already created.
		 * Can be used to modify the View before it is displayed, to bind event handlers and do other one-time initialization.
		 * @memberOf com.hpc.pm.notification.create.ZHPC_PM_NOTI_CREATE..view.Master
		 */
		onInit: function() {
			this.getRouter().getTarget("copyCOSectionTarget").attachDisplay(this._onDisplay, this);
		},

		_onDisplay: function() {
			this.getCopyData("CO");
		},

		onDisplayAllChange: function() {
			this.getCopyData('CO', false);
		},

		getCopyData: function(orderType, openDialog) {
			var that = this;
			var jsonmodel = this.getModel("jsonmodel");
			var oDataModel = this.getModel();
			var patientObj = jsonmodel.getProperty("/patientDetail");
			var readPath = "/CopyOrdHierarchySet(OrderType='CO',Patnr='" + patientObj.PATNR + "')/";
			var displayAllFlag = this.byId("CopyCODisplayAll");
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
					"$expand": "COCopyHierarchySet,DoctorOrdCOSet",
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

					that.byId("TreeTableCopyCO").expandToLevel(999);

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
			}

			var dataForCopying = {
				children: []
			};

			this.setCopyDataToModel(dataForSortCopy, dataForCopying, "CO", sortType);
			this.fillBGColor();
			jsonmodel.setProperty("/dataForCopying", dataForCopying);
			this.byId("TreeTableCopyCO").expandToLevel(999);

		},

		setCopyDataToModel: function(oData, dataForCopying, orderType, sortType) {
			if (orderType === 'CO') {
				var Hierarchy = oData.COCopyHierarchySet.results;
				var CoOrder = oData.DoctorOrdCOSet.results;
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
								ordertype: Hierarchy[i].Cordtypid,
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
								ordertype: Hierarchy[i].Cordtypid,
								children: []
							};

							for (var j = 0; j < CoOrder.length; j++) {

								var checkFlag = false;

								if (sortType !== 'ORDERTYPE') {
									if (CoOrder[j].Falnr === secondLevel.falnr &&
										CoOrder[j].PhysicianId === secondLevel.vma &&
										CoOrder[j].Sorttype === sortType) {
										checkFlag = true;
									}
								} else {
									if (CoOrder[j].Falnr === secondLevel.falnr &&
										CoOrder[j].Cordtypid === secondLevel.ordertype &&
										CoOrder[j].Sorttype === sortType) {
										checkFlag = true;
									}
								}

								if (checkFlag) {
									var coItemObject = CoOrder[j];

									coItemObject.isFolder = false;
									coItemObject.triCBState = "Unchecked";

									secondLevel.children.push(coItemObject);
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

		onPressCOCopyOrder: function(oEvent) {
			var oDataModel = this.getModel();
			var jsonmodel = this.getModel("jsonmodel");
			var dataForCopy = jsonmodel.getProperty("/dataForCopying");
			var postData = {};

			// var patientDetail = jsonmodel.getProperty("/patientDetail");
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

			postData.StdOrdCOSet = [];
			this.recursiveFillCOCopyData(postData, dataForCopy);

			if (postData.StdOrdCOSet.length === 0) {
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

			for (var i = 0; i < postData.StdOrdCOSet.length; i++) {
				var coItem = postData.StdOrdCOSet[i];
				this.addCOToMain(coItem, "COPY");
			}

			// change logic add co to main to data entry  don't re-sort list oneday
			// var orderListOneDay = jsonmodel.getProperty("/reviewModel/orderListOneDay");
			// orderListOneDay = this.sortOrder(orderListOneDay);

			this.show5050Pane();
			var oParent = this.getOrderReviewHomeRootView();
			oParent.byId("sIdLayout").setSelectedKey("middle");

			jsonmodel.refresh();
			this.clearAllSections();

			// add logic to open section po
			this._loadSectionCO();

			oParent.byId("CO").setPressed(true);
			var oReviewModel = jsonmodel.getProperty("/reviewModel");
			oReviewModel.sectionType = "application-ZORDERSET-create-component---orderReviewHomeTarget--CO";
			if (jsonmodel.getProperty("/dischargeMode")) {
				oParent.byId("DischargeNewOrderBtn").setPressed(true);
				oReviewModel.buttonID = "application-ZORDERSET-create-component---orderReviewHomeTarget--DischargeOrder";
				oReviewModel.sectionMode = "DISCHARGE";
			} else {
				oParent.byId("OneDayBtn").setPressed(true);
				oReviewModel.buttonID = "application-ZORDERSET-create-component---orderReviewHomeTarget--OneDayBtn";
				oReviewModel.sectionMode = "ONEDAY";
			}

			jsonmodel.setProperty("/reviewModel", oReviewModel);
			jsonmodel.refresh();
		},

		_loadSectionCO: function() {
			var sSectionName = "coSectionTarget";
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