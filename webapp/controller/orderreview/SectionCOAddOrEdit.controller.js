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

	return BaseController.extend("com.siph.orderset.entry.controller.orderreview.SectionCOAddOrEdit", {

		/**
		 * Called when a controller is instantiated and its View controls (if available) are already created.
		 * Can be used to modify the View before it is displayed, to bind event handlers and do other one-time initialization.
		 * @memberOf com.hpc.pm.notification.create.ZHPC_PM_NOTI_CREATE..view.Master
		 */
		onInit: function() {
			this.getRouter().getTarget("coSectionTarget").attachDisplay(this._onSectionDisplay, this);
		},

		_onSectionDisplay: function() {

		},

		handleVHClinicalOrderQuickSelect: function(oControlEvent) {
			var selectedObj = oControlEvent.getParameters().selectedRow.getBindingContext().getObject();
			var jsonmodel = this.getModel("jsonmodel");
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			var editCOList = jsonmodel.getProperty("/reviewModel/editCOList");

			var newCO = {
				type: "CO",
				Select: true,
				SelectEnabled: true,
				ContinuousOrd: false,
				date: "",
				time: "19:30",
				line1: selectedObj.Ktext,
				line2: "",
				issueBy: loggedOnUser.Name,
				color: "none",
				IsNew: true,
				Cordtypid: selectedObj.Cordtypid,
				Orgfa: selectedObj.Orgfa,
				Orgpf: selectedObj.Orgpf,
				OrderNumber: "",
				Priority: 0,
				Seq: "",
				Talst: selectedObj.Talst,
				ServiceText: selectedObj.Ktext,
				COText: selectedObj.Ktext,
				ServiceCat: selectedObj.Tagru,
				ServiceCatText: selectedObj.Ltext,
				Hierarchy: selectedObj.Hierarchy,
				Qty: "1",
				QtyVS: "None",
				QtyVSText: "",
				PerformDateVS: "None",
				PerformDateVSText: "",
				// QuestionVS: "None",
				// QuestionVSText: "",
				CurrentDate: null,
				PerformDate: null,
				PerformTime: "",
				Comment: "",
				ActiveFlag: "X",
				AnesthetistFlag: (selectedObj.AnesthetistFlag) ? selectedObj.AnesthetistFlag : "",
				ContrastFlag: (selectedObj.ContrastFlag) ? selectedObj.ContrastFlag : "",
				Anesthetist: false,
				Contrast: false,
				IsConfirmed: "",
				hasGrouping: false,
				parentItemNo: "",
				SubGroupId: selectedObj.SubGroupId ? selectedObj.SubGroupId : "",
				ItemGrouping: [],
				ChangeLog: [{
					Action: "Create",
					ActionBy: "Doctor John",
					ActionDate: null,
					ActionTime: ""
				}]
			};
			var timeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
				pattern: "HH:mm:ss"
			});
			newCO.CurrentDate = new Date();
			newCO.CurrentDate.setHours(0, 0, 0, 0);
			newCO.PerformDate = new Date();
			// newCO.PerformDate.setHours(0, 0, 0, 0);
			newCO.PerformTime = timeFormat.format(new Date(newCO.PerformDate.getTime()));

			editCOList.unshift(newCO); //add at index 0
			jsonmodel.setProperty("/reviewModel/editCOList", editCOList);
			jsonmodel.refresh();
			this.byId("inputCODesc").setValue("");
			// this.fnCheckEnabledAddUpdate();
		},

		onCOEditItem: function(rowObject) {

			if (!rowObject.isFolder) { //Edit CO Item
				//Set Data Back for Edit
				var inputCODesc = this.byId("inputCODesc");
				var inputCOHierarchy = this.byId("inputCOHierarchy");
				var inputCOServiceCode = this.byId("inputCOServiceCode");
				var inputCOOrderType = this.byId("inputCOOrderType");
				var inputCOOrderTypeDesc = this.byId("inputCOOrderTypeDesc");
				var inputCOQty = this.byId("inputCOQty");
				var inputCODate = this.byId("inputCODate");
				var inputCOComment = this.byId("inputCOComment");
				var inputCOCon = this.byId("inputCOCon");
				var inputCOOneDay = this.byId("inputCOOneDay");
				var hiddenMode = this.byId("hiddenMode");
				//var coButtonText = this.byId("coButtonText");

				inputCODesc.setValue(rowObject.desc);
				inputCOHierarchy.setValue(rowObject.hierarchy);
				inputCOServiceCode.setValue(rowObject.code);
				inputCOOrderType.setValue(rowObject.orderType);
				inputCOOrderTypeDesc.setValue(rowObject.orderTypeDesc);
				inputCOQty.setValue(rowObject.qty);
				inputCOComment.setValue(rowObject.comment);
				inputCOCon.setSelected(rowObject.continuous);
				inputCOOneDay.setSelected(!rowObject.continuous);
				inputCODate.setDateValue(rowObject.orderDate);

				hiddenMode.setValue("E");
			}
		},

		onOrderEditDialog: function(oEvent) {
			var selectedPath = oEvent.getSource().oPropagatedProperties.oBindingContexts.jsonmodel.getPath();
			var jsonmodel = this.getModel("jsonmodel");
			var arrayObject = jsonmodel.getObject(selectedPath);
			var cloneArray = $.extend({}, arrayObject);

			this.savedPath = selectedPath;

			jsonmodel.setProperty("/beforeEditModel", cloneArray);
			jsonmodel.setProperty("/editingModel", arrayObject);

			this.onOpenCOItemDialog(arrayObject);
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

		closeCOItemDialog: function(saveCO) {
			if (this._oCOItemDialog) {
				this._oCOItemDialog.close();
				this._oCOItemDialog.destroy();
				this._oCOItemDialog = undefined;

				if (saveCO !== true) {
					var jsonmodel = this.getModel("jsonmodel");
					var beforeEditCOPath = "/beforeEditModel";
					var beforeEditCO = jsonmodel.getProperty(beforeEditCOPath);
					jsonmodel.setProperty(this.savedPath, beforeEditCO);

				}

			}
		},

		onClearMultipleCO: function() {
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			for (var i = 0; i < reviewModel.orderListOneDay.length; i++) {
				reviewModel.orderListOneDay[i].editingFlag = false;
			}
			reviewModel.editMOList = [];
			jsonmodel.setProperty("/reviewModel", reviewModel);
		},

		onOrderDeleteFromList: function(oEvent) {
			var fullPath = oEvent.getSource().oPropagatedProperties.oBindingContexts.jsonmodel.getPath();
			var jsonmodel = this.getModel("jsonmodel");
			var cutIndex = fullPath.lastIndexOf("/");
			var arrayPath = fullPath.slice(0, cutIndex);
			var arrayIndex = fullPath.slice(cutIndex + 1);
			var arrayObject = jsonmodel.getObject(arrayPath);
			var sItemNo = arrayObject[arrayIndex].ItemNo;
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

						// aEditCOList = reviewModel.editCOList
						var bFlagFound = false;
						if (arrayObject[arrayIndex].hasGrouping) {
							for (var iIndex = 0; iIndex < arrayObject.length; iIndex++) {
								if (arrayObject[arrayIndex].parentItemNo === arrayObject[iIndex].parentItemNo && parseInt(arrayIndex) !== iIndex) {
									bFlagFound = true;
									break;
								}
							}
						}
						if (!bFlagFound) {
							var path = "";
							// if (!arrayObject.ContinuousOrd) {
							if (!arrayObject[arrayIndex].ContinuousOrd) {
								path = "/reviewModel/orderListOneDay";
							} else {
								path = "/reviewModel/orderListContinuous";
							}
							var reviewModelList = jsonmodel.getProperty(path);
							for (var i = 0; i < reviewModelList.length; i++) {
								if (reviewModelList[i].ItemNo === sItemNo) {
									reviewModelList[i].editingFlag = false;
									// reviewModelList[i].color = "none";
									break;
								}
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

		onOKCOItemDialog: function() {
			var jsonmodel = this.getModel("jsonmodel");
			var inputCOQty = sap.ui.getCore().byId("inputCOQty");
			var inputCODate = sap.ui.getCore().byId("inputCODate");
			var inputCOTime = sap.ui.getCore().byId("inputCOTime");
			var inputCOMessageStrip = sap.ui.getCore().byId("inputCOMessageStrip");
			inputCOMessageStrip.setText(this.getResourceBundle().getText("msgRequiredField"));
			var day = 0;
			//Validate Data
			var isFail = false;
			var editingModel = jsonmodel.getProperty("/editingModel");
			//Qty
			if (parseInt(inputCOQty.getValue()) <= 0) {
				isFail = true;
				inputCOQty.setValueState("Error");
				inputCOQty.setValueStateText("Please enter valid quantity.");
			} else {
				inputCOQty.setValueState("None");
				inputCOQty.setValueStateText("");
			}
			//Calculate day from date
			var today = new Date();
			today.setHours(0, 0, 0, 0);
			var newDate = inputCODate.getDateValue();
			if (newDate === null) {
				isFail = true;
				inputCODate.setValueState("Error");
				inputCODate.setValueStateText("Please enter valid date (Maximum is 365 days in advance).");
			} else {
				newDate.setHours(0, 0, 0, 0);
				day = (newDate - today) / (1000 * 60 * 60 * 24);
			}

			if (parseInt(day) > 365) {
				isFail = true;
				inputCODate.setValueState("Error");
				inputCODate.setValueStateText("Please enter valid date (Maximum is 365 days in advance).");
			} else {
				inputCODate.setValueState("None");
				inputCODate.setValueStateText("");
			}

			if (inputCOTime.getValue() === "") {
				isFail = true;
				inputCOTime.setValueState("Error");
				inputCOTime.setValueStateText("Please enter valid time.");
			} else {
				inputCOTime.setValueState("None");
				inputCOTime.setValueStateText("");
			}

			//Qty
			if (parseInt(inputCOQty.getValue()) <= 0 ||
				isNaN(parseInt(inputCOQty.getValue()))) {
				isFail = true;
				inputCOQty.setValueState("Error");
				inputCOQty.setValueStateText("Please enter valid quantity.");
			} else {
				inputCOQty.setValueState("None");
				inputCOQty.setValueStateText("");
			}
			if (isFail) {
				inputCOMessageStrip.setVisible(true);
				return;
			} else {
				inputCOMessageStrip.setVisible(false);

				var editingModel = jsonmodel.getProperty("/editingModel");
				var cloneArray = $.extend({}, editingModel);
				jsonmodel.setProperty(this.savedPath, cloneArray);

			}

			this.closeCOItemDialog(true);

		},

		onDiscardMultipleCO: function() {
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");

			if (reviewModel.editCOList.length > 0) {
				this.fnOpenDiscardConfirmDialog();
				return;
			}
			this.fnClearDataWhenDiscard();
		},

		fnOnCOAddFavorite: function(oEvent) {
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
			favoriteData.OrderType = "CO";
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
			this.populateCOFavorite(favoriteData, cloneArray);
			// call method to send data to back-end
			this.fnOrderAddFavorite(favoriteData);
		},

		populateCOFavorite: function(favoriteData, coData) {

			var favoriteCOData = {};
			favoriteCOData.Indicator = "A";
			favoriteCOData.Ordpri = this.formatter.convertPOPriorityForOData(coData.Priority);
			favoriteCOData.Talst = (coData.Talst) ? coData.Talst : "";
			favoriteCOData.ServiceText = (coData.ServiceText) ? coData.ServiceText : "";
			favoriteCOData.Cordtypid = (coData.Cordtypid) ? coData.Cordtypid : "";
			favoriteCOData.ServiceCat = (coData.ServiceCat) ? coData.ServiceCat : "";
			favoriteCOData.ServiceCatText = (coData.ServiceCatText) ? coData.ServiceCatText : "";
			favoriteCOData.Orgpf = (coData.Orgpf) ? coData.Orgpf : "";
			favoriteCOData.Orgfa = (coData.Orgfa) ? coData.Orgfa : "";
			favoriteCOData.Hierarchy = (coData.Hierarchy) ? coData.Hierarchy : "";
			favoriteCOData.Qty = this.formatter.formatEmptyDecimal(coData.Qty);
			favoriteCOData.SupplementaryTxt = (coData.Comment) ? coData.Comment : "";
			favoriteCOData.Anesthetist = this.formatter.convertBooleanValueToX(coData.Anesthetist);
			favoriteCOData.Contrast = this.formatter.convertBooleanValueToX(coData.Contrast);
			favoriteCOData.SubGroupId = (coData.SubGroupId) ? coData.SubGroupId : "";
			favoriteData.DoctorOrdFavCOSet.push(favoriteCOData);
		},

		onDisplayCOSearchHierarchy: function(oEvent) {
			var that = this;
			var sPath = "/ClinicalOrderHelpHierarchySet";
			var sPathExpand = "";
			var oJSONModel = this.getModel("jsonmodel");
			var patientDetail = oJSONModel.getProperty("/patientDetail");
			var oCOSearchHierarchy = oJSONModel.getProperty("/COSearchHierarchy");
			if (oCOSearchHierarchy && oCOSearchHierarchy.aData && oCOSearchHierarchy.aData.length > 0) {
				// has data
				oCOSearchHierarchy = this.fnPrepareDataCOHierarchy(oCOSearchHierarchy.aData);
				oJSONModel.setProperty("/COSearchHierarchy", oCOSearchHierarchy);
				this.fnOpenDialogCOHierarchy();
				setTimeout(function() {
					this.fillBGColor();
				}, 100);
			} else {
				var oFilters = [];
				oFilters.push(new sap.ui.model.Filter("Orgpf", sap.ui.model.FilterOperator.EQ, patientDetail.TREAOU));
				oFilters.push(new sap.ui.model.Filter("Orgfa", sap.ui.model.FilterOperator.EQ, patientDetail.DEPTOU));
				this.fnGetDataWithExpand(sPath, sPathExpand, function(oData, response) {
					that.setAppNotBusy();
					var aResults = [];
					if (oData.results && oData.results.length > 0) {
						aResults = oData.results;
					}
					oCOSearchHierarchy = that.fnPrepareDataCOHierarchy(aResults);
					oJSONModel.setProperty("/COSearchHierarchy", oCOSearchHierarchy);
					that.fnOpenDialogCOHierarchy();
					setTimeout(function() {
						that.fillBGColor();
					}, 100);
				}, function(oError) {
					that.setAppNotBusy();
				}, oFilters);
			}
		},

		fnPrepareDataCOHierarchy: function(aData) {
			var oJSONModel = this.getModel("jsonmodel");
			var aClinicalOrderHelpContextSet = oJSONModel.getProperty("/ClinicalOrderHelpContextSet");
			var aCOHierarchyTree = this.transformTreeData(JSON.parse(JSON.stringify(aData)));
			var oCOSearchHierarchy = {
				SearchText: "",
				TypeSelected: "",
				TypeSelectedText: "",
				COHierarchy: aCOHierarchyTree,
				SelectedOrder: [],
				SelectedOrderLength: 0,
				Types: aClinicalOrderHelpContextSet,
				History: [],
				aData: aData
			};
			return oCOSearchHierarchy;
		},

		fnOpenDialogCOHierarchy: function() {
			if (!this._oCOSearchHierarchyDialog) {
				this._oCOSearchHierarchyDialog = sap.ui.xmlfragment("com.siph.orderset.entry.view.orderreview.COSearchHierarchyDialog", this);
				this._oCOSearchHierarchyDialog.addStyleClass("sapUiSizeCompact");
				this._oCOSearchHierarchyDialog.setEscapeHandler(this.fnOnCloseCOSearchHierarchy.bind(this));
				this.getView().addDependent(this._oCOSearchHierarchyDialog);
			}
			this._oCOSearchHierarchyDialog.open();
		},

		fnOnChangeSelectTypeCOHierarchy: function(oEvent) {
			var oJSONModel = this.getModel("jsonmodel");
			var oCOSearchHierarchy = oJSONModel.getProperty("/COSearchHierarchy");
			var sKey = oEvent.getParameter("selectedItem").getKey();
			var sText = oEvent.getParameter("selectedItem").getText();
			oCOSearchHierarchy.TypeSelected = sKey;
			oCOSearchHierarchy.TypeSelectedText = sText;
			if (sKey) {
				this.fnSetFirstVisibleCOSearchTree(sKey);
			} else {
				// reset tree	
				oCOSearchHierarchy.COHierarchy = this.transformTreeData(JSON.parse(JSON.stringify(oCOSearchHierarchy.aData)));
			}
			oJSONModel.setProperty("/COSearchHierarchy", oCOSearchHierarchy);
			oJSONModel.refresh();

		},

		fnSetFirstVisibleCOSearchTree: function(sKey) {
			var oTableCOTree = sap.ui.getCore().byId("vIdTableCOTree");
			oTableCOTree.collapseAll(); // collapse all before search
			for (var i = 0; i < oTableCOTree.getBinding().getLength(); i++) {
				if (oTableCOTree.getBinding().getContextByIndex(i).getProperty("ContextID") === sKey) {
					oTableCOTree.setFirstVisibleRow(i);
					break;
				}
			}
		},

		fnOnPressTypeCOHierarchy: function(oEvent) {
			// if (oEvent.getSource() && oEvent.getSource().getPressed() === false) {
			// 	//oEvent.getSource().setPressed(true);
			// 	return;
			// }
			var sKey = oEvent.getSource().data("Type");
			var sText = oEvent.getSource().data("TypeText");
			// var oTableCOTree = sap.ui.getCore().byId("vIdTableCOTree");
			var oJSONModel = this.getModel("jsonmodel");
			var oCOSearchHierarchy = oJSONModel.getProperty("/COSearchHierarchy");
			oCOSearchHierarchy.TypeSelected = sKey;
			oCOSearchHierarchy.TypeSelectedText = sText;
			oJSONModel.setProperty("/COSearchHierarchy", oCOSearchHierarchy);
			this.fnSetFirstVisibleCOSearchTree(sKey);
			oJSONModel.refresh();
		},

		fnOnSearchCOHierarchy: function(oEvent) {
			var oTableCOTree = sap.ui.getCore().byId("vIdTableCOTree");
			var oJSONModel = this.getModel("jsonmodel");
			var oCOSearchHierarchy = oJSONModel.getProperty("/COSearchHierarchy");
			var sTextSearch = sap.ui.getCore().byId("sIdSearchTextCOHierarchy").getValue();
			var aHistory = JSON.parse(JSON.stringify(oCOSearchHierarchy.History));
			if (oCOSearchHierarchy.SearchText !== sTextSearch) {
				// check if search text in model not equal text box = clear history and search at begin of data
				aHistory = [];
				oCOSearchHierarchy.SearchText = sTextSearch;
				oCOSearchHierarchy.COHierarchy = this.transformTreeData(JSON.parse(JSON.stringify(oCOSearchHierarchy.aData)));
				oJSONModel.setProperty("/COSearchHierarchy", oCOSearchHierarchy);
				oJSONModel.refresh();
				oTableCOTree.collapseAll(); // collapse all before search
			}
			if (!sTextSearch) {
				return;
			}
			var oTreeData = {};
			var iIndex = 0;
			var iInitSearch = 0;
			if (aHistory.length > 0) {

				iInitSearch = aHistory[0];
				aHistory.shift();
				// claer color
				oCOSearchHierarchy.COHierarchy = this.transformTreeData(JSON.parse(JSON.stringify(oCOSearchHierarchy.aData)));
				oJSONModel.setProperty("/COSearchHierarchy", oCOSearchHierarchy);
				oJSONModel.refresh();
				oTableCOTree.collapseAll(); // collapse all before search
			}
			var bFound = false;
			oTreeData = {};
			var aReturn = [];

			for (var i = iInitSearch; i < oCOSearchHierarchy.COHierarchy.length; i++) {
				oTreeData = oCOSearchHierarchy.COHierarchy[i];
				if (oTreeData.children.length > 0) {
					bFound = this.recursiveSearchOnCOHierarchy(oTreeData, sTextSearch, aReturn, aHistory);
				} else {
					// leaf node
					if (oTreeData.ParentNodekey !== "" && oTreeData.Talst !== "" && oTreeData.Ktext.toLowerCase().includes(sTextSearch.toLowerCase())) {
						bFound = true;
						oTreeData.color = "yellow";
						oJSONModel.setProperty(oTableCOTree.getBinding().getContextByIndex(i).sPath, oTreeData);
					}
				}
				if (bFound) {
					// aReturn.push(i);
					aReturn.unshift(i); //add at index 0
					break;
				}
			}
			if (!bFound) {
				bFound = aReturn.find(function(oItem) {
					return oItem > -1;
				});
			}
			if (bFound) {
				var iExpand = 0;
				iIndex = 0;
				for (iIndex = 0; iIndex < aReturn.length; iIndex++) {
					iExpand += aReturn[iIndex];
					if (iIndex > 0) {
						iExpand += 1;
					}
					oTableCOTree.expand(iExpand);
				}
				oTableCOTree.setFirstVisibleRow(iExpand);
			} else {
				this.dialogErrorMessage("Not Found.", "Error", false);
			}
			oCOSearchHierarchy.History = aReturn;
			oJSONModel.setProperty("/COSearchHierarchy", oCOSearchHierarchy);
			oJSONModel.refresh();
			this.fillBGColor();
		},

		recursiveSearchOnCOHierarchy: function(startNode, sTextSearch, aReturn, aHistory) {
			var bFound = false;
			if (startNode.children !== undefined) {
				var iIndexInit = 0;
				if (aHistory.length > 0) {
					iIndexInit = aHistory[0];
					if (aHistory.length === 1) {
						iIndexInit += 1; // search next result
					}
					aHistory.shift(); // delete data first index
				}
				for (var i = iIndexInit; i < startNode.children.length; i++) {
					if (startNode.children[i].children.length > 0) {
						bFound = this.recursiveSearchOnCOHierarchy(startNode.children[i], sTextSearch, aReturn, aHistory);
					} else {
						startNode.children[i].color = "none";
						if (startNode.children[i].ParentNodekey !== "" && startNode.children[i].Talst !== "" &&
							startNode.children[i].Ktext.toLowerCase().includes(sTextSearch.toLowerCase())) {
							bFound = true;
							startNode.children[i].color = "yellow";
						}
					}
					if (bFound) {
						// aReturn.push(i + 1);
						aReturn.unshift(i); //add at index 0
						break;
					}
				}
			}
			return bFound;
		},

		// recursiveSearchOnCOHierarchy: function(startNode, sTextSearch, aReturn) {
		// 	var bFound = false;
		// 	if (startNode.children !== undefined) {
		// 		for (var i = 0; i < startNode.children.length; i++) {
		// 			if (startNode.children[i].children.length > 0) {
		// 				bFound = this.recursiveSearchOnCOHierarchy(startNode.children[i], sTextSearch, aReturn);
		// 			} else {
		// 				startNode.children[i].color = "none";
		// 				if (startNode.children[i].ParentNodekey !== "" && startNode.children[i].Talst !== "" &&
		// 					startNode.children[i].Ktext.includes(sTextSearch)) {
		// 					bFound = true;
		// 					startNode.children[i].color = "yellow";
		// 				}
		// 			}
		// 			if (bFound) {
		// 				// aReturn.push(i + 1);
		// 				aReturn.unshift(i + 1); //add at index 0
		// 				break;
		// 			}
		// 		}
		// 	}
		// 	return bFound;
		// },

		// recursiveResetColorOnCOHierarchy: function(status, startNode) {
		// 	if (startNode.children !== undefined) {
		// 		var oJSONModel = this.getModel("jsonmodel");
		// 		var oCOSearchHierarchy = oJSONModel.getProperty("/COSearchHierarchy");
		// 		// var oCurrent = {};
		// 		for (var i = 0; i < startNode.children.length; i++) {
		// 			if (status === "Checked" && startNode.children[i].ParentNodekey !== "" && startNode.children[i].Talst !== "") {
		// 				oCOSearchHierarchy.SelectedOrder = this.fnValidateAddSelectOrder(oCOSearchHierarchy.SelectedOrder, startNode.children[i]);
		// 			}
		// 			startNode.children[i].triCBState = status;
		// 			if (startNode.children[i].children.length > 0) {
		// 				this.recursiveCheckedOnCOHierarchy(status, startNode.children[i]);
		// 			}
		// 		}
		// 		oCOSearchHierarchy.SelectedOrderLength = this.fnCountArraySelect(oCOSearchHierarchy.SelectedOrder);
		// 		oJSONModel.setProperty("/COSearchHierarchy", oCOSearchHierarchy);
		// 		oJSONModel.refresh();
		// 	}
		// },

		fnOnSelectAllCOHierarchy: function(oEvent) {
			var oJSONModel = this.getModel("jsonmodel");
			var oCOSearchHierarchy = oJSONModel.getProperty("/COSearchHierarchy");
			oCOSearchHierarchy.SelectedOrder = this.fnSelectByKey(oCOSearchHierarchy.SelectedOrder, "Select", true);
			oCOSearchHierarchy.SelectedOrderLength = this.fnCountArraySelect(oCOSearchHierarchy.SelectedOrder);
			oJSONModel.setProperty("/COSearchHierarchy", oCOSearchHierarchy);
			oJSONModel.refresh();
		},

		fnOnDeSelectAllCOHierarchy: function(oEvent) {
			var oJSONModel = this.getModel("jsonmodel");
			var oCOSearchHierarchy = oJSONModel.getProperty("/COSearchHierarchy");
			oCOSearchHierarchy.SelectedOrder = this.fnSelectByKey(oCOSearchHierarchy.SelectedOrder, "Select", false);
			oCOSearchHierarchy.SelectedOrderLength = this.fnCountArraySelect(oCOSearchHierarchy.SelectedOrder);
			oJSONModel.setProperty("/COSearchHierarchy", oCOSearchHierarchy);
			oJSONModel.refresh();
		},

		fnOnSelectOrderCOHierarchy: function(oEvent) {
			var oJSONModel = this.getModel("jsonmodel");
			var oCOSearchHierarchy = oJSONModel.getProperty("/COSearchHierarchy");
			oCOSearchHierarchy.SelectedOrderLength = this.fnCountArraySelect(oCOSearchHierarchy.SelectedOrder);
			oJSONModel.setProperty("/COSearchHierarchy", oCOSearchHierarchy);
			oJSONModel.refresh();
		},

		fnOnImportCOHierarchyDialog: function(oEvent) {
			var oJSONModel = this.getModel("jsonmodel");
			var oCOSearchHierarchy = oJSONModel.getProperty("/COSearchHierarchy");
			var editCOList = oJSONModel.getProperty("/reviewModel/editCOList");
			var i = 0;
			var aFound = [];
			for (i = 0; i < oCOSearchHierarchy.SelectedOrder.length; i++) {
				if (oCOSearchHierarchy.SelectedOrder[i].Select) {
					oCOSearchHierarchy.SelectedOrder[i] = this.fnNewCO(oCOSearchHierarchy.SelectedOrder[i]);
					aFound.push(oCOSearchHierarchy.SelectedOrder[i]);
					// editCOList.unshift(oCOSearchHierarchy.SelectedOrder[i]);
				}
			}
			if (aFound.length > 0) {
				aFound = aFound.concat(editCOList);
				oJSONModel.setProperty("/reviewModel/editCOList", aFound);
				oJSONModel.refresh();
				this.fnOnCloseCOSearchHierarchy();
			} else {
				var oModelI18n = this.getView().getModel("i18n");
				this.dialogMsg(oModelI18n.getProperty("importNotificationTitle"), oModelI18n.getProperty("importNotification"), "I");
			}

		},

		fnNewCO: function(oItem) {
			// var selectedObj = oControlEvent.getParameters().selectedRow.getBindingContext().getObject();
			var jsonmodel = this.getModel("jsonmodel");
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");

			var newCO = {
				type: "CO",
				Select: true,
				ContinuousOrd: false,
				date: "",
				time: "19:30",
				line1: oItem.Ktext,
				line2: "",
				issueBy: loggedOnUser.Name,
				color: "none",
				IsNew: true,
				Cordtypid: oItem.Cordtypid,
				Orgfa: oItem.Orgfa,
				Orgpf: oItem.Orgpf,
				OrderNumber: "",
				Priority: 0,
				Seq: "",
				Talst: oItem.Talst,
				ServiceText: oItem.Ktext,
				COText: oItem.Ktext,
				ServiceCat: oItem.Tagru,
				ServiceCatText: oItem.Ltext,
				Hierarchy: oItem.ContextID,
				Qty: "1",
				QtyVS: "None",
				QtyVSText: "",
				PerformDateVS: "None",
				PerformDateVSText: "",
				CurrentDate: null,
				PerformDate: null,
				PerformTime: "",
				Comment: "",
				ActiveFlag: "X",
				AnesthetistFlag: (oItem.AnesthetistFlag) ? oItem.AnesthetistFlag : "",
				ContrastFlag: (oItem.ContrastFlag) ? oItem.ContrastFlag : "",
				Anesthetist: false,
				Contrast: false,
				SubGroupId: oItem.SubGroupId ? oItem.SubGroupId : "",
				hasGrouping: false,
				parentItemNo: "",
				ItemGrouping: [],
				ChangeLog: [{
					Action: "Create",
					ActionBy: "Doctor John",
					ActionDate: null,
					ActionTime: ""
				}]

			};

			var timeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
				pattern: "HH:mm:ss"
			});
			newCO.CurrentDate = new Date();
			newCO.CurrentDate.setHours(0, 0, 0, 0);
			newCO.PerformDate = new Date();
			// newCO.PerformDate.setHours(0, 0, 0, 0);
			newCO.PerformTime = timeFormat.format(new Date(newCO.PerformDate.getTime()));

			return newCO;
		},

		fnSelectByKey: function(aItems, sKey, bFlag) {
			var i = 0;
			for (i = 0; i < aItems.length; i++) {
				aItems[i][sKey] = bFlag;
			}
			return aItems;
		},

		fnCountArraySelect: function(aItems) {
			var i = 0;
			var iCount = 0;
			for (i = 0; i < aItems.length; i++) {
				if (aItems[i].Select) {
					iCount++;
				}
			}
			return iCount;
		},

		fnOnCloseCOSearchHierarchy: function(oEvent) {
			if (this._oCOSearchHierarchyDialog) {
				// this.setAppNotBusy();
				this._oCOSearchHierarchyDialog.close();
				this._oCOSearchHierarchyDialog.destroy();
				this._oCOSearchHierarchyDialog = undefined;
			}
		},

		transformTreeData: function(nodesIn) {
			var nodes = []; //'deep' object structure
			var nodeMap = {}; //'map', each node is an attribute
			if (nodesIn) {
				// var nodeOut;
				var sParentId;
				for (var i = 0; i < nodesIn.length; i++) {
					var nodeIn = nodesIn[i];
					nodeIn.triCBState = "Unchecked";
					if (nodeIn.Ltext && nodeIn.Ltext === '***') {
						nodeIn.color = "highlight";
					} else {
						nodeIn.color = "none";
					}
					// nodeIn.TatRemarkCut = nodeIn.TatRemark.substring(0, 15);
					nodeIn.children = [];
					// type: nodeIn.Type,
					sParentId = nodeIn.ParentNodekey;
					if (sParentId && sParentId.length > 0 && sParentId !== "00000") {
						//we have a parent, add the node there
						//NB because object references are used, changing the node
						//in the nodeMap changes it in the nodes array too
						//(we rely on parents always appearing before their children)
						var parent = nodeMap[nodeIn.ParentNodekey];
						if (parent) {
							parent.children.push(nodeIn);
						}
					} else {
						//there is no parent, must be top level
						nodes.push(nodeIn);
					}
					//add the node to the node map, which is a simple 1-level list of all nodes
					nodeMap[nodeIn.Nodekey] = nodeIn;
				}
			}
			return nodes;
		},

		fnOnToggleOpenStateCOHierachy: function(oEvent) {
			this.fillBGColor();
		},

		fnOnRowSelectionCOHierachyChange: function(oEvent) {
			var oJSONModel = this.getModel("jsonmodel");
			var currentJsonModel = oEvent.getParameter("rowContext");
			if (!oEvent.getParameter("rowContext") || !oEvent.getParameter("rowContext").sPath) {
				return;
			}
			var currentObject = oJSONModel.getProperty(oEvent.getParameter("rowContext").sPath);
			if ((currentObject.ParentNodekey === "" || currentObject.Talst === "")) {
				// toggle expand or collapse if head of node
				if (sap.ui.getCore().byId("vIdTableCOTree").isExpanded(oEvent.getParameter("rowIndex"))) {
					sap.ui.getCore().byId("vIdTableCOTree").collapse(oEvent.getParameter("rowIndex"));
				} else {
					sap.ui.getCore().byId("vIdTableCOTree").expand(oEvent.getParameter("rowIndex"));
				}
				// sap.ui.getCore().byId("vIdTableCOTree").removeSelectionInterval(oEvent.getSource().getSelectedIndex(), oEvent.getSource().getSelectedIndex());
				return;
			}
			if (currentObject.triCBState === "Unchecked") {
				currentObject.triCBState = "Checked";
			} else if (currentObject.triCBState === "Checked") {
				currentObject.triCBState = "Unchecked";
			}
			oJSONModel.setProperty(oEvent.getParameter("rowContext").sPath, currentObject);
			oJSONModel.refresh();
			this.fnSelectCOHierarchy(currentObject.triCBState, currentObject, currentJsonModel);
		},

		onTCBSelectInCOHierarchy: function(oEvent) {
			var oJSONModel = this.getModel("jsonmodel");
			var currentJsonModel = oEvent.getSource()._getPropertiesToPropagate().oBindingContexts.jsonmodel;
			if (!currentJsonModel) {
				currentJsonModel = oEvent.getParameter("rowContext");
			}
			var currentObject = currentJsonModel.getObject();
			if (currentJsonModel.getObject()) {
				currentObject = currentJsonModel.getObject();
			} else {
				currentObject = oJSONModel.getProperty(oEvent.getParameter("rowContext").sPath);
			}
			// Reset Status Checkbox before continue in function standard
			if (currentObject.triCBState === "Unchecked") {
				currentObject.triCBState = "Checked";
			} else if (currentObject.triCBState === "Checked") {
				currentObject.triCBState = "Unchecked";
			}
			// continue in function fnOnRowSelectionCOHierachyChange because standard handle
		},

		fnSelectCOHierarchy: function(status, currentObject, currentJsonModel) {
			var oJSONModel = this.getModel("jsonmodel");
			var oCOSearchHierarchy = oJSONModel.getProperty("/COSearchHierarchy");
			if (currentObject.children.length > 0) {
				this.recursiveCheckedOnCOHierarchy(status, currentObject);
			} else {
				if ((status === "Checked" || status === "Unchecked") && (currentObject.ParentNodekey !== "" && currentObject.Talst !== "")) {
					if (status === "Checked") {
						currentObject.Select = true;
						oCOSearchHierarchy.SelectedOrder.push(currentObject);
						// oCOSearchHierarchy.SelectedOrder = this.fnValidateAddSelectOrder(oCOSearchHierarchy.SelectedOrder, currentObject);
					} else if (status === "Unchecked") {
						oCOSearchHierarchy.SelectedOrder = this.fnRemoveSelectOrder(oCOSearchHierarchy.SelectedOrder, currentObject);
					}
					oCOSearchHierarchy.SelectedOrderLength = this.fnCountArraySelect(oCOSearchHierarchy.SelectedOrder);
					oJSONModel.setProperty("/COSearchHierarchy", oCOSearchHierarchy);
					oJSONModel.refresh();
				}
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
					this.getModel("jsonmodel").setProperty(parentPath, parentObj);
				}
				oJSONModel.refresh();
			}
		},

		recursiveCheckedOnCOHierarchy: function(status, startNode) {
			if (startNode.children !== undefined) {
				var oJSONModel = this.getModel("jsonmodel");
				var oCOSearchHierarchy = oJSONModel.getProperty("/COSearchHierarchy");
				// var oCurrent = {};
				for (var i = 0; i < startNode.children.length; i++) {
					if (status === "Checked" && startNode.children[i].ParentNodekey !== "" && startNode.children[i].Talst !== "") {
						startNode.children[i].Select = true;
						oCOSearchHierarchy.SelectedOrder.push(startNode.children[i]);
						// oCOSearchHierarchy.SelectedOrder = this.fnValidateAddSelectOrder(oCOSearchHierarchy.SelectedOrder, startNode.children[i]);
					} else if (status === "Unchecked" && startNode.children[i].ParentNodekey !== "" && startNode.children[i].Talst !== "") {
						oCOSearchHierarchy.SelectedOrder = this.fnRemoveSelectOrder(oCOSearchHierarchy.SelectedOrder, startNode.children[i]);
					}
					startNode.children[i].triCBState = status;
					if (startNode.children[i].children.length > 0) {
						this.recursiveCheckedOnCOHierarchy(status, startNode.children[i]);
					}
				}
				oCOSearchHierarchy.SelectedOrderLength = this.fnCountArraySelect(oCOSearchHierarchy.SelectedOrder);
				oJSONModel.setProperty("/COSearchHierarchy", oCOSearchHierarchy);
				oJSONModel.refresh();
			}
		},

		fnValidateAddSelectOrder: function(aItems, oCurrent) {
			var bFound = false;
			for (var iIndex = 0; iIndex < aItems.length; iIndex++) {
				if (aItems[iIndex].Nodekey === oCurrent.Nodekey) {
					bFound = true;
					break;
				}
			}
			if (!bFound) {
				var oSelectedCO = {};
				oSelectedCO = JSON.parse(JSON.stringify(oCurrent));
				oSelectedCO.Select = true;
				aItems.push(oSelectedCO);
			}
			return aItems;
		},

		fnRemoveSelectOrder: function(aItems, oCurrent) {
			for (var iIndex = aItems.length - 1; iIndex >= 0; iIndex--) {
				if (aItems[iIndex].Nodekey === oCurrent.Nodekey) {
					aItems.splice(iIndex, 1);
					break;
				}
			}
			return aItems;
		},

		setCommentContrastAnesthesia: function(oEvent) {
			// var txtContrast = this.getResourceBundle().getText("cbCommentContrast");
			// var txtAnesthesia = this.getResourceBundle().getText("cbCommentAnesthesia");
			// var txtComment = sap.ui.getCore().byId("inputCOComment").getValue();
			// if (txtComment !== '') {
			// 	txtContrast = " " + txtContrast;
			// 	txtAnesthesia = " " + txtAnesthesia;
			// }
			// if (oEvent.getParameters().id === "sIdCheckboxAnesthesia") {
			// 	if (oEvent.getParameters().selected) {
			// 		txtComment = txtComment + txtAnesthesia;
			// 	} else {
			// 		txtComment = txtComment.replace(new RegExp(txtAnesthesia, "g"), "");
			// 		txtComment = txtComment.replace(new RegExp(txtAnesthesia.trim(), "g"), "");
			// 	}
			// } else if (oEvent.getParameters().id === "sIdCheckboxContrast") {
			// 	if (oEvent.getParameters().selected) {
			// 		txtComment = txtComment + txtContrast;
			// 	} else {
			// 		txtComment = txtComment.replace(new RegExp(txtContrast, "g"), "");
			// 		txtComment = txtComment.replace(new RegExp(txtContrast.trim(), "g"), "");
			// 	}
			// }

			// sap.ui.getCore().byId("inputCOComment").setValue(txtComment);
		},

		setInlineCommentContrast: function(oEvent) {
			// var txtContrast = this.getResourceBundle().getText("cbCommentContrast");
			// var txtComment = oEvent.getSource().getBindingContext("jsonmodel").getObject().Comment;
			// if (txtComment !== "") {
			// 	txtContrast = " " + txtContrast;
			// }
			// if (oEvent.getParameters().selected) {
			// 	var sTextStat = this.getResourceBundle().getText("cbCommentSTAT");
			// 	var sTextEmergency = this.getResourceBundle().getText("cbCommentEmergency");
			// 	if (txtComment.indexOf(sTextStat) > -1) {
			// 		txtComment = txtComment.replace(sTextStat, "");
			// 		txtComment = txtComment.trim();
			// 		if (txtComment.length > 0) {
			// 			txtComment = sTextStat + txtContrast + " " + txtComment;
			// 		} else {
			// 			txtComment = sTextStat + txtContrast;
			// 		}
			// 	} else if (txtComment.indexOf(sTextEmergency) > -1) {
			// 		txtComment = txtComment.replace(sTextEmergency, "");
			// 		txtComment = txtComment.trim();
			// 		if (txtComment.length > 0) {
			// 			txtComment = sTextEmergency + txtContrast + " " + txtComment;
			// 		} else {
			// 			txtComment = sTextEmergency + txtContrast;
			// 		}
			// 	} else {
			// 		txtComment = txtContrast + " " + txtComment;
			// 	}
			// } else {
			// 	txtComment = txtComment.replace(new RegExp(txtContrast, "g"), "");
			// 	txtComment = txtComment.replace(new RegExp(txtContrast.trim(), "g"), "");
			// }
			// txtComment = txtComment.trim();
			// oEvent.getSource().getBindingContext("jsonmodel").getObject().Comment = txtComment;
		},

		setInlineCommentAnesthesia: function(oEvent) {
			// var txtAnesthesia = this.getResourceBundle().getText("cbCommentAnesthesia");
			// var txtComment = oEvent.getSource().getBindingContext("jsonmodel").getObject().Comment;
			// if (txtComment !== "") {
			// 	txtAnesthesia = " " + txtAnesthesia;
			// }

			// if (oEvent.getParameters().selected) {
			// 	var sTextStat = this.getResourceBundle().getText("cbCommentSTAT");
			// 	var sTextEmergency = this.getResourceBundle().getText("cbCommentEmergency");
			// 	if (txtComment.indexOf(sTextStat) > -1) {
			// 		txtComment = txtComment.replace(sTextStat, "");
			// 		txtComment = txtComment.trim();
			// 		if (txtComment.length > 0) {
			// 			txtComment = sTextStat + txtAnesthesia + " " + txtComment;
			// 		} else {
			// 			txtComment = sTextStat + txtAnesthesia;
			// 		}
			// 	} else if (txtComment.indexOf(sTextEmergency) > -1) {
			// 		txtComment = txtComment.replace(sTextEmergency, "");
			// 		txtComment = txtComment.trim();
			// 		if (txtComment.length > 0) {
			// 			txtComment = sTextEmergency + txtAnesthesia + " " + txtComment;
			// 		} else {
			// 			txtComment = sTextEmergency + txtAnesthesia;
			// 		}
			// 	} else {
			// 		txtComment = txtAnesthesia + " " + txtComment;
			// 	}
			// } else {
			// 	txtComment = txtComment.replace(new RegExp(txtAnesthesia, "g"), "");
			// 	txtComment = txtComment.replace(new RegExp(txtAnesthesia.trim(), "g"), "");
			// }
			// txtComment = txtComment.trim();
			// oEvent.getSource().getBindingContext("jsonmodel").getObject().Comment = txtComment;
		},

		onUpdateMultipleCO: function(oEvent) {
			var oJSONModel = this.getModel("jsonmodel");
			var oReviewModel = oJSONModel.getProperty("/reviewModel");
			var aCOList = oReviewModel.editCOList;

			var sPerformDate = this.getView().byId("sIdCOPerformOnMass").getDateValue();
			this.getView().byId("sIdCOPerformOnMass").setValueState("None");
			if (sPerformDate === "") {
				this.getView().byId("sIdCOPerformOnMass").setValueState((sPerformDate === "") ? "Error" : "None");
			} else {
				for (var i = 0; i < aCOList.length; i++) {
					if (aCOList[i].Select) {
						aCOList[i].PerformDate = sPerformDate;
					}
				}
				oReviewModel.editCOList = aCOList;
				oJSONModel.setProperty("/reviewModel", oReviewModel);
				oJSONModel.refresh();
			}
		}

	});
});