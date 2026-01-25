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

	return BaseController.extend("com.siph.orderset.entry.controller.orderreview.SectionPOAddOrEdit", {

		/**
		 * Called when a controller is instantiated and its View controls (if available) are already created.
		 * Can be used to modify the View before it is displayed, to bind event handlers and do other one-time initialization.
		 * @memberOf com.hpc.pm.notification.create.ZHPC_PM_NOTI_CREATE..view.Master
		 */
		onInit: function() {
			this.getRouter().getTarget("poSectionTarget").attachDisplay(this._onSectionDisplay, this);
		},

		_onSectionDisplay: function() {},

		handleVHItemDesc: function(oControlEvent) {
			var oItemDesc = oControlEvent.getSource();
			var sValue = oControlEvent.getParameter("suggestValue");
			var oBindingInfo = {
				templateShareable: true,
				parameters: {
					custom: {}
				}
			};

			oBindingInfo.parameters.custom.search = sValue;
			if (oItemDesc.getId().indexOf("inputPOSearch") > -1) {
				oBindingInfo.path = "/POHelpNameSet";
				oBindingInfo.template = this.byId("poColumnList");
			} else if (oItemDesc.getId().indexOf("QuickInputPO") > -1) {
				oBindingInfo.path = "/POHelpNameSet";
				oBindingInfo.template = this.byId("poItemColumnList");
			}

			oItemDesc.bindAggregation("suggestionRows", oBindingInfo);

		},

		handleVHPhysicianOrderSelect: function(oControlEvent) {
			var selectedObj = oControlEvent.getParameters().selectedRow.getBindingContext().getObject();
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			var editPOList = jsonmodel.getProperty("/reviewModel/editPOList");
			var iPriority = 0;
			if (!isNaN(parseInt(selectedObj.Priority))) {
				iPriority = parseInt(selectedObj.Priority);
			}

			var sOrderStatusDesc = "";

			if (selectedObj.PorderStatus === "PRE") {
				sOrderStatusDesc = "Prepared";
			} else if (selectedObj.PorderStatus === "REL") {
				sOrderStatusDesc = "Released";
			} else if (selectedObj.PorderStatus === "CON") {
				sOrderStatusDesc = "Confirmed";
			}

			var newPO = {
				type: "PO",
				Select: true,
				issueBy: loggedOnUser.Name,
				ContinuousOrd: reviewModel.ContinuousOrd,
				OrderTo: selectedObj.OrderTo,
				OrderToDesc: "",
				Ordur: "",
				Editable: true,
				PorderId: "",
				PorderStatus: selectedObj.PorderStatus,
				PorderTxt: selectedObj.PorderTxt,
				Priority: iPriority,
				RecipientDeptOu: "",
				RecipientNursOu: "",
				Comment: "",
				PerformDate: null,
				PerformTime: "",
				PerformEndDate: null,
				PerformEndTime: "",
				CaseType: selectedObj.CaseType,
				CaseTypeDesc: this.formatter.formatCaseTypeDesc(selectedObj.CaseType),
				OrderType: selectedObj.PorderTypId,
				OrderTypeDesc: selectedObj.Porder_typ_txt,
				OrderStatus: selectedObj.PorderStatus,
				OrderStatusDesc: sOrderStatusDesc,
				ChangeLog: [],
				ActiveFlag: "X"

			};

			var timeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
				pattern: "HH:mm:ss"
			});
			newPO.CurrentDate = new Date();
			newPO.CurrentDate.setHours(0, 0, 0, 0);
			newPO.PerformDate = new Date();
			// newPO.PerformDate.setHours(0, 0, 0, 0);
			newPO.PerformTime = timeFormat.format(new Date(newPO.PerformDate.getTime()));

			//Set 1 day to duration in case of create in One Day mode
			if (reviewModel.ContinuousOrd === false) {
				newPO.ContinuousOrd = false;
				newPO.PerformEndDate = new Date();
				newPO.PerformEndDate.setHours(24);
				newPO.PerformEndTime = newPO.PerformTime;
				newPO.Ordur = "1";
			}

			editPOList.unshift(newPO); //add at index 0

			jsonmodel.setProperty("/reviewModel/editPOList", editPOList);
			jsonmodel.refresh();
			this.byId("inputPOSearch").setValue("");
			this.fnCheckEnabledAddUpdate();

		},

		handleVHPhysicianOrderQuickSelect: function(oControlEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var selectedObj = oControlEvent.getParameters().selectedRow.getBindingContext().getObject();
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var iIndex = oControlEvent.getSource().getParent().getParent().getIndex();
			var oEditPO = {};
			oEditPO = reviewModel.editPOList[iIndex];
			// var newPO = this.fnNewPOData(selectedObj);
			oEditPO = this.fnEditPOData(oEditPO, selectedObj);
			reviewModel.editPOList[iIndex] = oEditPO;
			jsonmodel.setProperty("/reviewModel", reviewModel);
		},

		fnEditPOData: function(oPOData, oData) {
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			var iPriority = 0;
			if (!isNaN(parseInt(oData.Priority))) {
				iPriority = parseInt(oData.Priority);
			}
			var sOrderStatusDesc = "";
			if (!isNaN(parseInt(oData.Priority))) {
				iPriority = parseInt(oData.Priority);
			}
			if (oData.PorderStatus === "PRE") {
				sOrderStatusDesc = "Prepared";
			} else if (oData.PorderStatus === "REL") {
				sOrderStatusDesc = "Released";
			} else if (oData.PorderStatus === "CON") {
				sOrderStatusDesc = "Confirmed";
			}

			oPOData.type = "PO";
			oPOData.Select = true;
			oPOData.issueBy = loggedOnUser.Name;
			// oPOData.ContinuousOrd = reviewModel.ContinuousOrd;
			oPOData.OrderTo = oData.OrderTo;
			oPOData.OrderToDesc = "";
			oPOData.Ordur = "";
			oPOData.Editable = true;
			// oPOData.PorderId = "";
			oPOData.PorderStatus = oData.PorderStatus;
			oPOData.PorderTxt = oData.PorderTxt;
			oPOData.Priority = iPriority;
			oPOData.RecipientDeptOu = "";
			oPOData.RecipientNursOu = "";
			oPOData.Comment = "";
			oPOData.CurrentDate = null;
			oPOData.PerformDate = null;
			oPOData.PerformTime = "";
			oPOData.PerformEndDate = null;
			oPOData.PerformEndTime = "";
			oPOData.CaseType = oData.CaseType;
			oPOData.CaseTypeDesc = this.formatter.formatCaseTypeDesc(oData.CaseType);
			oPOData.OrderType = oData.PorderTypId;
			oPOData.OrderTypeDesc = oData.Porder_typ_txt;
			oPOData.OrderStatus = oData.PorderStatus;
			oPOData.OrderStatusDesc = sOrderStatusDesc;
			oPOData.ChangeLog = [];
			oPOData.ActiveFlag = "X";

			var timeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
				pattern: "HH:mm:ss"
			});
			oPOData.CurrentDate = new Date();
			oPOData.CurrentDate.setHours(0, 0, 0, 0);
			oPOData.PerformDate = new Date();
			// oPOData.PerformDate.setHours(0, 0, 0, 0);
			oPOData.PerformTime = timeFormat.format(new Date(oPOData.PerformDate.getTime()));

			//Set 1 day to duration in case of create in One Day mode

			if (oPOData.ContinuousOrd === false) {
				oPOData.ContinuousOrd = false;
				oPOData.PerformEndDate = new Date();
				oPOData.PerformEndDate.setHours(24);
				oPOData.PerformEndTime = oPOData.PerformTime;
				oPOData.Ordur = "1";
			}

			return oPOData;
		},

		fnNewPOData: function(oData) {
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			var iPriority = 0;
			if (!isNaN(parseInt(oData.Priority))) {
				iPriority = parseInt(oData.Priority);
			}

			var sOrderStatusDesc = "";

			if (oData.PorderStatus === "PRE") {
				sOrderStatusDesc = "Prepared";
			} else if (oData.PorderStatus === "REL") {
				sOrderStatusDesc = "Released";
			} else if (oData.PorderStatus === "CON") {
				sOrderStatusDesc = "Confirmed";
			}

			var newPO = {
				type: "PO",
				Select: true,
				issueBy: loggedOnUser.Name,
				ContinuousOrd: reviewModel.ContinuousOrd,
				OrderTo: oData.OrderTo,
				OrderToDesc: "",
				Ordur: "",
				Editable: true,
				PorderId: "",
				PorderStatus: oData.PorderStatus,
				PorderTxt: oData.PorderTxt,
				Priority: iPriority,
				RecipientDeptOu: "",
				RecipientNursOu: "",
				Comment: "",
				CurrentDate: null,
				PerformDate: null,
				PerformTime: "",
				PerformEndDate: null,
				PerformEndTime: "",
				CaseType: oData.CaseType,
				CaseTypeDesc: this.formatter.formatCaseTypeDesc(oData.CaseType),
				OrderType: oData.PorderTypId,
				OrderTypeDesc: oData.Porder_typ_txt,
				OrderStatus: oData.PorderStatus,
				OrderStatusDesc: sOrderStatusDesc,
				ChangeLog: [],
				ActiveFlag: "X"
			};

			var timeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
				pattern: "HH:mm:ss"
			});
			newPO.CurrentDate = new Date();
			newPO.CurrentDate.setHours(0, 0, 0, 0);
			newPO.PerformDate = new Date();
			// newPO.PerformDate.setHours(0, 0, 0, 0);
			newPO.PerformTime = timeFormat.format(new Date(newPO.PerformDate.getTime()));

			//Set 1 day to duration in case of create in One Day mode

			if (reviewModel.ContinuousOrd === false) {
				newPO.ContinuousOrd = false;
				newPO.PerformEndDate = new Date();
				newPO.PerformEndDate.setHours(24);
				newPO.PerformEndTime = newPO.PerformTime;
				newPO.Ordur = "1";
			}
			return newPO;
		},

		onSubmitPOSearch: function(oEvent) {
			if (oEvent.getParameter("value")) {
				var jsonmodel = this.getModel("jsonmodel");
				var editPOList = jsonmodel.getProperty("/reviewModel/editPOList");
				//Defaut value like Other Case in Table ZISH_PORDM
				var oData = {
					PorderTxt: oEvent.getParameter("value"),
					CaseType: "3",
					PorderTypId: "99",
					Porder_typ_txt: "Other",
					Priority: "0",
					PorderStatus: "REL",
					OrderTo: "NURS"
				};
				var newPO = this.fnNewPOData(oData);
				editPOList.unshift(newPO); //add at index 0

				jsonmodel.setProperty("/reviewModel/editPOList", editPOList);
				jsonmodel.refresh();
				this.byId("inputPOSearch").setValue("");
				this.fnCheckEnabledAddUpdate();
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

			this.onOpenPOItemDialog(arrayObject);
		},

		onOpenPOItemDialog: function(poData) {
			if (!this._oPOItemDialog) {
				this._oPOItemDialog = sap.ui.xmlfragment("com.siph.orderset.entry.view.orderreview.POItemDialog", this);
				this.getView().addDependent(this._oPOItemDialog);
				this._oPOItemDialog.setEscapeHandler(this.closePOItemDialog.bind(this));
				this._oPOItemDialog.addStyleClass("sapUiSizeCompact");
			}
			this._oPOItemDialog.open();

		},

		closePOItemDialog: function(savePO) {
			if (this._oPOItemDialog) {
				this._oPOItemDialog.close();
				this._oPOItemDialog.destroy();
				this._oPOItemDialog = undefined;

				if (savePO !== true) {
					var jsonmodel = this.getModel("jsonmodel");
					var beforeEditPOPath = "/beforeEditModel";
					var beforeEditPO = jsonmodel.getProperty(beforeEditPOPath);
					jsonmodel.setProperty(this.savedPath, beforeEditPO);

				}

			}
		},

		onPOEditItem: function(rowObject) {

			if (!rowObject.isFolder) { //Edit PO Item
				//Set Data Back for Edit
				var inputPODesc = this.byId("inputPODesc");
				var inputPOCaseType = this.byId("inputPOCaseType");
				var inputPOCaseTypeDesc = this.byId("inputPOCaseTypeDesc");
				var inputPOOrderType = this.byId("inputPOOrderType");
				var inputPOOrderTypeDesc = this.byId("inputPOOrderTypeDesc");
				var inputPOOrderStatus = this.byId("inputPOOrderStatus");
				var inputPOOrderTo = this.byId("inputPOOrderTo");
				var inputPOComment = this.byId("inputPOComment");
				var inputPOCon = this.byId("inputPOCon");
				var inputPOOneDay = this.byId("inputPOOneDay");
				var inputPODate = this.byId("inputPODate");
				var hiddenMode = this.byId("hiddenMode");

				inputPODesc.setValue(rowObject.desc);
				inputPOCaseType.setValue(rowObject.caseType);
				inputPOCaseTypeDesc.setValue(rowObject.caseTypeDesc);
				inputPOOrderType.setValue(rowObject.orderType);
				inputPOOrderTypeDesc.setValue(rowObject.orderTypeDesc);
				inputPOOrderStatus.setSelectedKey(rowObject.orderStatus);
				inputPOOrderTo.setSelectedKey(rowObject.orderTo);
				inputPOComment.setValue(rowObject.comment);
				inputPOCon.setSelected(rowObject.continuous);
				inputPOOneDay.setSelected(!rowObject.continuous);

				inputPODate.setDateValue(rowObject.orderDate);

				hiddenMode.setValue("E");

			}
		},

		onOKPOItemDialog: function() {
			var jsonmodel = this.getModel("jsonmodel");
			var inputPOCaseTypeDesc = sap.ui.getCore().byId("inputPOCaseTypeDesc");
			var inputPOOrderTypeDesc = sap.ui.getCore().byId("inputPOOrderTypeDesc");
			var inputPODate = sap.ui.getCore().byId("inputPODate");
			var inputPOMessageStrip = sap.ui.getCore().byId("inputPOMessageStrip");

			//Validate Data
			var isFail = false;
			//Service Code
			if (inputPODate.getDateValue() === null) {
				isFail = true;
				inputPODate.setValueState("Error");
				inputPODate.setValueStateText("Please enter valid date.");
			} else {
				inputPODate.setValueState("None");
				inputPODate.setValueStateText("");
			}

			if (isFail) {
				inputPOMessageStrip.setVisible(true);
				return;
			} else {
				inputPOMessageStrip.setVisible(false);

				var editingModel = jsonmodel.getProperty("/editingModel");
				var cloneArray = $.extend({}, editingModel);
				jsonmodel.setProperty(this.savedPath, cloneArray);
			}

			this.closePOItemDialog(true);

		},

		onOrderDeleteFromList: function(oEvent) {
			var fullPath = oEvent.getSource().oPropagatedProperties.oBindingContexts.jsonmodel.getPath();
			var jsonmodel = this.getModel("jsonmodel");
			var cutIndex = fullPath.lastIndexOf("/");
			var arrayPath = fullPath.slice(0, cutIndex);
			var arrayIndex = fullPath.slice(cutIndex + 1);
			var arrayObject = jsonmodel.getObject(arrayPath);
			var seq = arrayObject[arrayIndex].seq;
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
						// if (!arrayObject.ContinuousOrd) {
						if (!arrayObject[arrayIndex].ContinuousOrd) {
							path = "/reviewModel/orderListOneDay";
						} else {
							path = "/reviewModel/orderListContinuous";
						}

						var reviewModelList = jsonmodel.getProperty(path);

						for (var i = 0; i < reviewModelList.length; i++) {
							if (reviewModelList[i].seq === seq) {
								reviewModelList[i].editingFlag = false;
								reviewModelList[i].color = "none";
								break;
							}
						}

						arrayObject.splice(arrayIndex, 1);
						jsonmodel.setProperty(path, reviewModelList);
						jsonmodel.refresh(true);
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

		onChangeRadioOneDay: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var editingModel = jsonmodel.getProperty("/editingModel");
			if (!editingModel.ContinuousOrd) {
				editingModel.Ordur = "1";
				var endDate = new Date(editingModel.PerformDate.getTime());
				endDate.setDate(endDate.getDate() + parseInt(editingModel.Ordur));
				editingModel.PerformEndDate = endDate;
				var copyArray = $.extend({}, editingModel);
				editingModel.PerformEndTime = copyArray.PerformTime;
				jsonmodel.setProperty("/editingModel", editingModel);
			}
		},

		onChangeRadioContinuous: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var editingModel = jsonmodel.getProperty("/editingModel");
			if (editingModel.ContinuousOrd) {
				editingModel.Ordur = "";
				editingModel.PerformEndDate = null;
				editingModel.PerformEndTime = "";
				jsonmodel.setProperty("/editingModel", editingModel);
			}
		},

		onLiveChangeIntegerNoZeroOnly: function(oControlEvent) {
			this.liveChangeIntegerNoZeroOnly(oControlEvent);
			var jsonmodel = this.getModel("jsonmodel");
			var editingModel = jsonmodel.getProperty("/editingModel");
			editingModel = this.changeDurationPO(editingModel);
			jsonmodel.setProperty("/editingModel", editingModel);
		},

		onSubmitDuration: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var editingModel = jsonmodel.getProperty("/editingModel");
			editingModel = this.changeDurationPO(editingModel);
			jsonmodel.setProperty("/editingModel", editingModel);
		},

		onLiveChangeTableIntegerNoZeroOnly: function(oControlEvent) {
			this.liveChangeIntegerNoZeroOnly(oControlEvent);
			var iIndex = oControlEvent.getSource().getParent().getParent().getIndex();
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var aPoList = reviewModel.editPOList;
			aPoList[iIndex] = this.changeDurationPO(aPoList[iIndex]);
			reviewModel.editPOList = aPoList;
			jsonmodel.setProperty("/reviewModel", reviewModel);
		},

		onSubmitTableDuration: function(oEvent) {
			var iIndex = oEvent.getSource().getParent().getParent().getIndex();
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");
			var aPoList = reviewModel.editPOList;
			aPoList[iIndex] = this.changeDurationPO(aPoList[iIndex]);
			reviewModel.editPOList = aPoList;
			jsonmodel.setProperty("/reviewModel", reviewModel);
		},

		onDiscardMultiplePO: function() {
			var jsonmodel = this.getModel("jsonmodel");
			var reviewModel = jsonmodel.getProperty("/reviewModel");

			if (reviewModel.editPOList.length > 0) {
				this.fnOpenDiscardConfirmDialog();
				return;
			}
			this.fnClearDataWhenDiscard();
		},

		fnOnPOAddFavorite: function(oEvent) {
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
			favoriteData.OrderType = "PO";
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
			this.populatePOFavorite(favoriteData, cloneArray);
			// call method to send data to back-end
			this.fnOrderAddFavorite(favoriteData);
		},

		populatePOFavorite: function(favoriteData, poData) {
			var favoritePOData = {};
			//favoritePOData.DocfavItem
			favoritePOData.Indicator = "A";
			favoritePOData.ContinuousOrd = this.formatter.convertBooleanValueToX(poData.ContinuousOrd);
			favoritePOData.CaseType = (poData.CaseType) ? poData.CaseType : "";
			favoritePOData.Priority = this.formatter.convertIntToStringWithZeroPad(poData.Priority, 2);
			favoritePOData.PorderTypId = (poData.OrderType) ? poData.OrderType : "";
			favoritePOData.PorderTxt = (poData.PorderTxt) ? poData.PorderTxt : "";
			favoritePOData.PorderStatus = (poData.PorderStatus) ? poData.PorderStatus : "";
			favoritePOData.OrderTo = (poData.OrderTo) ? poData.OrderTo : "";
			favoritePOData.PorderId = (poData.PorderId) ? poData.PorderId : "";
			favoritePOData.PlacerDeptOu = (poData.PlacerDeptOu) ? poData.PlacerDeptOu : "";
			favoritePOData.PlacerNursOu = (poData.PlacerNursOu) ? poData.PlacerNursOu : "";
			favoritePOData.RecipientDeptOu = (poData.RecipientDeptOu) ? poData.RecipientDeptOu : "";
			favoritePOData.RecipientNursOu = (poData.RecipientNursOu) ? poData.RecipientNursOu : "";
			favoritePOData.Ordur = this.formatter.formatEmptyDecimal(poData.Ordur);
			favoritePOData.Orduru = (poData.Orduru) ? poData.Orduru : "";
			favoritePOData.CommentTxt = (poData.Comment) ? poData.Comment : "";
			favoriteData.DoctorOrdFavPOSet.push(favoritePOData);
		},

		onUpdateMultiplePO: function(oEvent) {
			var oJSONModel = this.getModel("jsonmodel");
			var oReviewModel = oJSONModel.getProperty("/reviewModel");
			var aPOList = oReviewModel.editPOList;

			var sPerformDate = this.getView().byId("sIdPOPerformOnMass").getDateValue();
			this.getView().byId("sIdPOPerformOnMass").setValueState("None");
			if (sPerformDate === "") {
				this.getView().byId("sIdPOPerformOnMass").setValueState((sPerformDate === "") ? "Error" : "None");
			} else {
				for (var i = 0; i < aPOList.length; i++) {
					if (aPOList[i].Select) {
						aPOList[i].PerformDate = sPerformDate;
						aPOList[i] = this.changeDurationPO(aPOList[i]);
					}
				}
				oReviewModel.editPOList = aPOList;
				oJSONModel.setProperty("/reviewModel", oReviewModel);
				oJSONModel.refresh();
			}
		}

	});
});