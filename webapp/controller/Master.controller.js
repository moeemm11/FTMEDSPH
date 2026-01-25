sap.ui.define([
	"com/siph/orderset/entry/controller/BaseController",
	'sap/ui/layout/HorizontalLayout',
	'sap/ui/layout/VerticalLayout'
], function(BaseController, HorizontalLayout, VerticalLayout) {
	"use strict";

	return BaseController.extend("com.siph.orderset.entry.controller.Master", {

		savedListItem: null,
		iPOTextLength: 117,

		/**
		 * Called when a controller is instantiated and its View controls (if available) are already created.
		 * Can be used to modify the View before it is displayed, to bind event handlers and do other one-time initialization.
		 * @memberOf com.hpc.pm.notification.create.ZHPC_PM_NOTI_CREATE..view.Master
		 */
		onInit: function() {

			this.getRouter().getRoute("orderStart").attachPatternMatched(this._onObjectMatched, this);
		},

		_onObjectMatched: function() {
			var patientDetail = {};
			var jsonmodel = this.getModel("jsonmodel");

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

			this.callODataGetOrderSetMasterList(patientObj, "");
			this.callODataGetPatientInfo(patientKeyObject);

			//Fix
			if (this.getView().getParent().getParent().getMode() === "HideMode") {
				var that = this;
				setTimeout(function() {
					that.getView().getParent().getParent().setMode("ShowHideMode");
				}, 100);
			}

		},

		setMasterBusy: function() {
			var oCalBusyDialog = "";
			if (sap.ui.getCore().byId("calBusy") === undefined) {
				oCalBusyDialog = new sap.m.BusyDialog("calBusy");
			} else {
				oCalBusyDialog = sap.ui.getCore().byId("calBusy");
			}

			oCalBusyDialog.open();
		},

		setMasterNotBusy: function() {
			sap.ui.getCore().byId("calBusy").close();
		},

		callODataGetOrderSetMasterList: function(patientObj, searchStr) {
			//Set List Binding
			var oFilters = [];
			var filterOU = patientObj.TREAOU;
			var filterDeptOU = patientObj.DEPTOU;

			oFilters.push(new sap.ui.model.Filter("TreatOU", sap.ui.model.FilterOperator.EQ, filterOU));
			oFilters.push(new sap.ui.model.Filter("DeptOU", sap.ui.model.FilterOperator.EQ, filterDeptOU));

			var oList = this.byId("masterList");
			/*oList.bindAggregation("items", {
				path: '/OrderSetHeaderSet',
				filters: oFilters,
				template: new sap.m.ObjectListItem({
					title: "{OrdersetName}",
					type: sap.m.ListType.Active,
					press: [this.onItemPress, this]
				})
			});*/
			var that = this;
			var Path = "/OrderSetHeaderSet";
			var oDataModel = this.getModel();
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
				},
				error: function(oError) {

				}
			});

		},

		callODataGetPatientInfo: function(patientKeyObject) {
			var that = this;
			this.setAppBusy();
			//this.setMasterBusy();
			var jsonmodel = this.getModel("jsonmodel");
			var patientDetail = jsonmodel.getProperty("/patientDetail");
			var oDataModel = this.getModel();
			var patientInfoKeyPath = "/PatientInfoSet(Einri='" + patientKeyObject.Einri +
				"',Patnr='" + patientKeyObject.Patnr +
				"',Falnr='" + patientKeyObject.Falnr +
				"',Lfdbew='" + patientKeyObject.Lfdbew + "')";

			var filterStr = "Bewty eq '" + patientDetail.BEWTY + "'";

			oDataModel.read(patientInfoKeyPath, {
				success: function(oData, response) {
					oData.confirmAllergy = false;
					oData.Notification = that.formatter.convertABAPFlagToBoolean(oData.Notification);
					oData.DthInd = that.formatter.convertABAPFlagToBoolean(oData.Notification);
					jsonmodel.setProperty("/patientInfo", oData);

					//	if (patientDetail.MOVEMENT == "00000") {
					patientDetail.MOVEMENT = oData.Lfdbew;
					patientDetail.BEWTY = oData.Bewty;
					patientDetail.TREAOU = oData.Orgpf;
					patientDetail.DEPTOU = oData.Orgfa;
					patientDetail.FALAR = oData.Falar;
					patientDetail.OUTYPE = oData.OuType;
					//	}

					jsonmodel.setProperty("/patientDetail", patientDetail);

					filterStr = "Bewty eq '" + patientDetail.BEWTY + "'";

					oDataModel.read("/MOHelpOrderTypeSet/", {
						urlParameters: {
							"$filter": filterStr
						},
						success: function(oData, response) {
							jsonmodel.setProperty("/MOHelpOrderTypeSet", oData.results);
							jsonmodel.setProperty("/cacheCommonMOOrderType", oData.results);
							that.setAppNotBusy();
							//that.setMasterNotBusy();
						},
						error: function(oError) {
							that.setAppNotBusy();
							//that.setMasterNotBusy();
						}
					});
				},
				error: function(oError) {
					that.setAppNotBusy();
					//	that.setMasterNotBusy();
				}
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
		//	onAfterRendering: function() {
		//
		//	},

		/**
		 * Called when the Controller is destroyed. Use this one to free resources and finalize activities.
		 * @memberOf com.hpc.pm.notification.create.ZHPC_PM_NOTI_CREATE..view.Master
		 */
		//	onExit: function() {
		//
		//	}

		gotoSearchPatient: function() {
			this.getRouter().navTo("main", {}, true);
		},

		onSearch: function(oControlEvent) {
			// var oList = this.byId("masterList");
			// var oBindingInfo = oList.getBindingInfo("items");
			// oBindingInfo.parameters = {
			// 	custom: {
			// 		search: oControlEvent.getParameters().query
			// 	}
			// };

			// oList.bindAggregation("items", oBindingInfo);
			var jsonmodel = this.getModel("jsonmodel");
			var patientObj = jsonmodel.getProperty("/patientDetail");
			this.callODataGetOrderSetMasterList(patientObj, oControlEvent.getParameters().query);
		},

		onItemPress: function(oControlEvent, orderReview) {
			if (orderReview !== undefined) {
				this.oView = orderReview.oView;
			}
			//Check if current logged user is doctor
			var jsonmodel = this.getModel("jsonmodel");
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			var selectedObject = oControlEvent.getParameters().listItem.getBindingContext().oModel.getObject(oControlEvent.getParameters().listItem
				.getBindingContext().sPath);
			var listItem = oControlEvent.getParameters().listItem;
			var list = oControlEvent.getSource();
			var that = this;

			if (this.savedListItem !== null && sap.ui.getCore().zIsDirty) {
				var dialog = new sap.m.Dialog({
					title: 'Confirm',
					type: 'Message',
					content: new sap.m.Text({
						text: 'Are you sure you want to change an order set?'
					}),
					beginButton: new sap.m.Button({
						text: 'Continue',
						press: function() {

							dialog.close();
							that.savedListItem = listItem;
							if (loggedOnUser.isPhysician === 'X') {
								//Get Order Set Detail
								that.getOrderSetDetail(selectedObject);
							} else {
								that.showVMAInputDialog(selectedObject);
							}
						}
					}),
					endButton: new sap.m.Button({
						text: 'Back',
						press: function() {

							dialog.close();
							list.setSelectedItem(that.savedListItem, true);
						}
					}),
					afterClose: function() {
						dialog.destroy();
					}
				});

				dialog.open();
			} else {
				this.savedListItem = listItem;
				if (loggedOnUser.isPhysician === 'X') {
					//Get Order Set Detail
					this.getOrderSetDetail(selectedObject);
				} else {
					this.showVMAInputDialog(selectedObject);
				}
			}
		},

		showVMAInputDialog: function(selectedOrderSet) {
			var jsonmodel = this.getModel("jsonmodel");
			var oDataModel = this.getModel();
			var oPatientDetail = jsonmodel.getProperty("/patientDetail");
			var that = this;

			var dialog = new sap.m.Dialog({
				title: 'Please enter Physician ID',
				type: 'Message',
				content: [
					new sap.m.Input({
						width: '100%',
						maxLength: 10,
						value: '',
						type: sap.m.InputType.Text,
						showValueStateMessage: false,
						submit: function(oControlEvent) {
							oControlEvent.getSource().getParent().getBeginButton().firePress();
						}
					}),
					new sap.m.MessageStrip({
						type: sap.ui.core.MessageType.Error,
						text: '',
						showIcon: true,
						visible: false
					}),
					new HorizontalLayout({
						content: [
							new VerticalLayout({
								width: '180px',
								content: [
									new sap.m.Text({
										text: 'Prescribing Department:'
									}),
									new sap.m.Text({
										text: 'Prescribing OU:'
									})
								]
							}),
							new VerticalLayout({
								content: [
									new sap.m.Text({
										text: oPatientDetail.DEPTOU
									}),
									new sap.m.Text({
										text: oPatientDetail.TREAOU
									})
								]
							})
						]
					})
				],
				beginButton: new sap.m.Button({
					text: 'Submit',
					press: function() {
						var oInput = dialog.getContent()[0];
						var oMsgError = dialog.getContent()[1];
						var sText = oInput.getValue();
						if (sText === "") {
							oInput.setValueState(sap.ui.core.ValueState.Error);
							oMsgError.setText("Please input Physician ID.");
							oMsgError.setVisible(true);
							return;
						}
						//Check if VMA is valid
						var path = "/PhysicianInfoSet('" + sText + "')";
						oDataModel.read(path, {
							success: function(oData, response) {
								if (oData.isPhysician === "X") {
									oData.VMA = oData.VMA.replace(/^0+/, '');
									jsonmodel.setProperty("/overridePhysicianInfo", oData);
									that.getOrderSetDetail(selectedOrderSet);
									dialog.close();
								} else {
									oInput.setValueState(sap.ui.core.ValueState.Error);
									oMsgError.setText("This VMA is not Physician.");
									oMsgError.setVisible(true);
								}
							},
							error: function(error) {
								// that.debugJSONObject(error);
								oMsgError.setText("Cannot validate Physician VMA.");
								oMsgError.setVisible(true);
							}
						});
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

		getOrderSetDetail: function(selectedOrderSet) {
			var that = this;

			if (selectedOrderSet.OrdersetId === "") {
				return;
			}

			if (this.getView().sViewName.indexOf("OrderReview") < 0) {
				that = this.getView().getParent().getParent().getDetailPages()[0].getController();
				var isTablet = this.getModel('device').getData().system.tablet;
				if (isTablet) {
					this.getView().getParent().getParent().setMode("ShowHideMode");
					this.getView().getParent().getParent().setMode("HideMode");
				}
			}

			var tempModel = {
				authOUHeader: "",
				itemNumberMO: 0,
				itemNumberPO: 0,
				itemNumberCO: 0,
				dosageUnit: [],
				infusion: [],
				flowrateDurUnit: [],
				floweateADRate: [],
				orderType: [],
				currentStatus: "",
				COStatus: "",
				MOStatus: "",
				POStatus: ""
			};

			var jsonmodel = that.getModel("jsonmodel");
			jsonmodel.setProperty("/tempModel", tempModel);

			that.setMessagePopOver([], that);

			var statusModel = {
				mode: "E" //For Edit Mode
			};
			jsonmodel.setProperty("/statusModel", statusModel);

			sap.ui.getCore().zIsDirty = false;

			var readPath = "/OrderSetHeaderSet(OrdersetId='" + selectedOrderSet.OrdersetId + "',OrdersetVersion='" + selectedOrderSet.OrdersetVersion +
				"')/";
			this.callODataGetOrderSetDetail(readPath);
		},

		callODataGetOrderSetDetail: function(readPath) {
			var that = this;
			this.setAppBusy();
			//this.setMasterBusy();
			var jsonmodel = that.getModel("jsonmodel");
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

			var filterStr = "Patnr eq '" + patientObj.PATNR + "' and DeptOU eq '" + patientObj.DEPTOU + "' and TreatOU eq '" + patientObj.TREAOU +
				"' and Einri eq '" + patientObj.EINRI + "' and Falar eq '" + patientObj.FALAR + "' and Falnr eq '" + patientObj.FALNR +
				"' and Movement eq '" + patientObj.MOVEMENT +
				"' and Bewty eq '" + patientObj.BEWTY + "' and PhysicianId eq '" + vma + "'";

			var oDataModel = that.getModel();

			oDataModel.read(readPath, {
				urlParameters: {
					"$expand": "UserGroupCOSet,UserGroupMOSet,UserGroupPOSet,OrderSetFolderSet,ClinicalOrderSet,MedicalOrderSet,PhysicianOrderSet,InfusionItemSet,InfusionDoseUnitSet",
					"$filter": filterStr
				},
				success: function(oData, response) {
					//Convert OData to JSONModel
					var oCreateModel = that.convertOdataModelToJSONModel(oData);
					jsonmodel.setProperty("/createModel", oCreateModel);
					jsonmodel.setProperty("/messageList", []);
					jsonmodel.setProperty("/tempModel/currentStatus", oData.OrdersetStatus);
					if (that.getView().sViewName.indexOf("OrderReview") < 0) { //Master App
						that.getView().getParent().getParent().getDetailPages()[0].getController().expandAllTree();
						that.fillBGColor();
					} else { //Import Order Set in Order Review
						var headerModel = {
							OrdersetName: oData.OrdersetName,
							OrdersetDesc: oData.OrdersetDesc,
							OrdersetVersion: oData.OrdersetVersion,
							OrdersetFavorite: oData.IsFavorite === "" ? 0 : 1,
							Visible: true
						};
						jsonmodel.setProperty("/orderSetMasterDetail", headerModel);
					}
					that.setAppNotBusy();

				},
				error: function(oError) {
					that.setAppNotBusy();
				}
			});

		},

		convertOdataModelToJSONModel: function(oData) {
			var createModel = {
				id: oData.OrdersetId,
				version: oData.OrdersetVersion,
				name: oData.OrdersetName,
				desc: oData.OrdersetDesc,
				ordersetStatus: oData.OrdersetStatus,
				createOn: oData.CreateOn,
				createBy: oData.CreateBy,
				validFrom: this.formatter.formatShortDate(oData.ValidFrom),
				validTo: this.formatter.formatShortDate(oData.ValidTo),
				authCO: [],
				authMO: [],
				authPO: [],
				authOU: [],
				rootCO: {
					children: []
				},
				rootMO: {
					children: []
				},
				rootPO: {
					children: []
				},
				infusion: []
			};

			//Fill Auth CO/MO/PO
			createModel.authCO = this.convertOrderSetAuthFromODataToJSON(oData.UserGroupCOSet, "CO");
			createModel.authMO = this.convertOrderSetAuthFromODataToJSON(oData.UserGroupMOSet, "MO");
			createModel.authPO = this.convertOrderSetAuthFromODataToJSON(oData.UserGroupPOSet, "PO");

			//Fill Folder
			for (var j = 0; j < oData.OrderSetFolderSet.results.length; j++) {
				var currentFolder = oData.OrderSetFolderSet.results[j];
				var oFolder = {
					desc: currentFolder.FolderNam,
					isFolder: true,
					cardinality: currentFolder.SelMode,
					children: [],
					OrdersetId: currentFolder.OrdersetId,
					OrdersetVersion: currentFolder.OrdersetVersion,
					OrderTypeId: currentFolder.OrderTypeId,
					folderId: currentFolder.FolderId,
					parentId: currentFolder.ParentId,
					Seq: currentFolder.Seq,
					IsNew: false
				};

				if (currentFolder.OrderTypeId === "CO") {
					createModel.rootCO.children.push(oFolder);
				} else if (currentFolder.OrderTypeId === "MO") {
					createModel.rootMO.children.push(oFolder);
				} else if (currentFolder.OrderTypeId === "PO") {
					createModel.rootPO.children.push(oFolder);
				}
			}

			//Fill CO Item
			this.fillCOItem(createModel.rootCO.children, oData);
			this.sortRootLevelBySeq(createModel.rootCO.children);

			//Infusion
			this.fillInfusion(createModel.infusion, oData);

			//Fill MO Item
			this.fillMOItem(createModel.rootMO.children, oData, createModel.infusion);
			this.sortRootLevelBySeq(createModel.rootMO.children);

			//Fill PO Item
			this.fillPOItem(createModel.rootPO.children, oData);
			this.sortRootLevelBySeq(createModel.rootPO.children);

			//Adjust tristate checkbox for folder type = multiple
			this.adjustFolderTriState(createModel.rootCO.children);
			this.adjustFolderTriState(createModel.rootMO.children);
			this.adjustFolderTriState(createModel.rootPO.children);

			return createModel;
		},

		removeEmptyFolder: function(node) {
			for (var i = 0; i < node.length; i++) {
				if (node[i].isFolder) {
					if (node[i].children.length === 0) { //remove folder
						node.splice(i, 1);
					}
				}
			}
		},

		sortRootLevelBySeq: function(node) {
			node.sort(function(a, b) {
				if (parseInt(a.Seq) < parseInt(b.Seq)) {
					return -1;
				} else if (parseInt(a.Seq) > parseInt(b.Seq)) {
					return 1;
				} else if (parseInt(a.Seq) === parseInt(b.Seq)) {
					return 0;
				}
			});
		},

		convertOrderSetAuthFromODataToJSON: function(oData, type) {
			var returnArray = [];
			var roleMatchFlag = "";
			var uname = this.getModel("jsonmodel").getProperty("/loggedPhysicianInfo").uName;

			for (var i = 0; i < oData.results.length; i++) {
				var oSource = oData.results[i];
				var oAuth = {
					AgrName: oSource.RoleName,
					ItemNo: oSource.ItemNo,
					OrderTypeId: oSource.OrderTypeId,
					OrdersetVersion: oSource.OrdersetVersion,
					OrdersetId: oSource.OrdersetId
				};
				returnArray.push(oAuth);

				var rolePath = "/PhysicianRoleSet(UNAME='" + uname + "',ROLE_NAME='" + oSource.RoleName + "')";
				var obj = this.getModel().getProperty(rolePath);
				if (obj !== undefined) {
					roleMatchFlag = "X";
				}
			}

			if (roleMatchFlag !== "") {
				var path = "/tempModel/" + type + "Status";
				this.getModel("jsonmodel").setProperty(path, "X");
			}

			return returnArray;
		},

		fillCOItem: function(rootNode, oData) {

			var jsonmodel = this.getModel("jsonmodel");
			var maxNumber = 0;

			for (var i = 0; i < oData.ClinicalOrderSet.results.length; i++) {
				var item = oData.ClinicalOrderSet.results[i];
				var coItemObject = {
					OrdersetId: item.OrdersetId,
					OrdersetVersion: item.OrdersetVersion,
					itemNo: item.ItemNo,
					isFolder: false,
					code: item.Talst,
					desc: item.ServiceText,
					hierarchy: item.Hierarchy,
					orderType: item.CoType,
					orderTypeDesc: item.TypeText,
					qty: parseInt(item.Qty).toString(),
					day: item.Odate,
					orderDate: today,
					Cordtypid: item.Cordtypid,
					Orgpf: item.Orgpf,
					Orgfa: item.Orgfa,
					continuous: this.formatter.convertABAPFlagToBoolean(item.ContinuousOrd),
					mandatory: this.formatter.convertABAPFlagToBoolean(item.ReqField),
					comment: item.SupplementaryTxt,
					isActive: this.formatter.convertItemStatusValueToBoolean(item.ItemStatus),
					triCBState: this.formatter.convertXToTriStateCheckboxValue(item.AutoSelect),
					Seq: item.Seq,
					folderId: item.FolderId,
					IsNew: false,
					color: "none"
				};

				if (jsonmodel.getProperty("/tempModel/COStatus") === "") {
					coItemObject.triCBState = "Unchecked";
				}

				//Calculate default date by number of day
				if (coItemObject.day !== "") {
					var today = new Date();
					var newDate = new Date();
					today.setHours(0, 0, 0, 0);
					newDate.setHours(0, 0, 0, 0);
					newDate.setDate(today.getDate() + parseInt(coItemObject.day));
					coItemObject.orderDate = newDate;
				} else {
					var today = new Date();
					today.setHours(0, 0, 0, 0);
					coItemObject.orderDate = today;
				}

				//Find Folder to put item
				this.findFolderAndPutItem(rootNode, coItemObject);

				if (maxNumber === 0) {
					maxNumber = parseInt(item.ItemNo);
				} else {
					if (parseInt(item.ItemNo) > maxNumber) {
						maxNumber = parseInt(item.ItemNo);
					}
				}
			}

			if (maxNumber > 0) {
				jsonmodel.setProperty("/tempModel/itemNumberCO", maxNumber);
			} else {
				jsonmodel.setProperty("/tempModel/itemNumberCO", 0);
			}
		},

		fillMOItem: function(rootNode, oData, infusionArray) {

			var jsonmodel = this.getModel("jsonmodel");
			var patientObj = jsonmodel.getProperty("/patientDetail");

			var maxItemNumberMO = 0;

			for (var i = 0; i < oData.MedicalOrderSet.results.length; i++) {
				var item = oData.MedicalOrderSet.results[i];

				/*	if (item.Motypid !== "00") {
						if (parseInt(patientObj.BEWTY) === 4) { //OPD - 40,60
							if (item.Motypid !== "40" && item.Motypid !== "60") {
								continue;
							}
						} else { //IPD - 45,70,80
							if (item.Motypid !== "45" && item.Motypid !== "70" && item.Motypid !== "80") {
								continue;
							}
						}
					} else {
						console.log("Default Order Type for BEWTY" + patientObj.BEWTY);
						if (parseInt(patientObj.BEWTY) === 4) { //OPD
							item.Motypid = "40";
						} else {
							item.Motypid = "70";
						}
					}*/

				var moItemObject = {
					CpoeType: item.CpoeType,
					CompType: item.CompType,
					CompUsed: item.CompUsed,
					Strgthdos: item.StrgthDos,
					OrdersetId: item.OrdersetId,
					OrdersetVersion: item.OrdersetVersion,
					isFolder: false,
					isActive: this.formatter.convertItemStatusValueToBoolean(item.ItemStatus),
					triCBState: this.formatter.convertXToTriStateCheckboxValue(item.AutoSelect),
					mandatory: this.formatter.convertABAPFlagToBoolean(item.ReqField),
					folderId: item.FolderId,
					ItemNo: item.ItemNo,
					CaseType: patientObj.FALAR,
					Drugid: item.Drugid,
					DrugCat: item.DrugCat,
					DosageForm: item.DosageForm,
					ReqField: this.formatter.convertABAPFlagToBoolean(item.ReqField),
					ContinuousOrd: this.formatter.convertABAPFlagToBoolean(item.ContinuousOrd),
					SolutionFlag: this.formatter.convertABAPFlagToBoolean(item.SolutionFlag),
					Motx: item.Motx,
					DrugName: item.Drugname,
					Motype: item.Motype,
					Motypid: item.Motypid,
					Moprint: item.Moprint,
					Moprn: this.formatter.convertABAPFlagToBoolean(item.Moprn),
					Prncstx: item.Prncstx,
					Dose: this.formatter.removeInsignificantZero(item.Dose),
					DoseUnit: item.DoseUnit,
					DoseUnitDesc: item.DoseUnitDesc,
					DoseUnitList: item.DoseUnitList,
					Route: item.Route,
					RouteDesc: item.RouteDesc,
					Aprouid: item.Aprouid,
					// Localization: item.Localization,
					Locdesc: item.Locdesc,
					Locid: item.Locid,
					CycleCode: item.CycleCode,
					CycleText: item.CycleText,
					Ordur: this.formatter.removeInsignificantZero(item.Ordur),
					Orduru: item.Orduru,
					OrduruDesc: item.OrduruDesc,
					DateFrom: item.AdminStartDate,
					TimeFrom: this.formatter.formatTimeObjToStr(item.AdminStartTime.ms),
					DateTo: item.AdminEndDate,
					TimeTo: this.formatter.formatTimeObjToStr(item.AdminEndTime.ms),
					Dispquan: this.formatter.removeInsignificantZero(item.Dispquan),
					Dispquanu: item.Dispquanu,
					DispquanuDec: item.DispquanuDec,
					Mostx: item.Mostx,
					DurstrOut: this.formatter.removeInsignificantZero(item.DurstrOut),
					Durstru: item.Durstru,
					Calcdur: this.formatter.removeInsignificantZero(item.Calcdur),
					Calcduru: item.Calcduru,
					Meal: item.Meal,
					Mon: this.formatter.convertABAPFlagToBoolean(item.Mon),
					Tue: this.formatter.convertABAPFlagToBoolean(item.Tue),
					Wed: this.formatter.convertABAPFlagToBoolean(item.Wed),
					Thu: this.formatter.convertABAPFlagToBoolean(item.Thu),
					Fri: this.formatter.convertABAPFlagToBoolean(item.Fri),
					Sat: this.formatter.convertABAPFlagToBoolean(item.Sat),
					Sun: this.formatter.convertABAPFlagToBoolean(item.Sun),
					Seq: item.Seq,
					Indisdos: item.Indisdos,
					Disppkg: item.Disppkg,
					Purpose: item.Purpose,
					IsNew: false,
					color: "none",
					BolusDose: false
				};

				if (jsonmodel.getProperty("/tempModel/MOStatus") === "") {
					moItemObject.triCBState = "Unchecked";
				}
				var bFlagShowDuration = false;
				var aInfusion = [];
				for (var j = 0; j < infusionArray.length; j++) {
					if (parseInt(moItemObject.ItemNo) === parseInt(infusionArray[j].ItemNo)) {
						aInfusion.push(infusionArray[j]);
					}
				}
				if (aInfusion.length > 1) {
					moItemObject.Dispquan = "";
					moItemObject.Dispquanu = "";
					moItemObject.DispquanuDec = 0;
				}
				moItemObject = this.moCreateTextforDisplayTree(moItemObject, aInfusion, bFlagShowDuration);
				// moItemObject = this.moCreateTextforDisplayTree(moItemObject, infusionArray, bFlagShowDuration);

				if (maxItemNumberMO < parseInt(item.ItemNo)) {
					maxItemNumberMO = parseInt(item.ItemNo);
				}

				//Find Folder to put item
				this.findFolderAndPutItem(rootNode, moItemObject);
			}

			jsonmodel.setProperty("/tempModel/itemNumberMO", maxItemNumberMO);

		},

		fillPOItem: function(rootNode, oData) {

			var jsonmodel = this.getModel("jsonmodel");
			var maxNumber = 0;

			var today = new Date();
			today.setHours(0, 0, 0, 0);
			for (var i = 0; i < oData.PhysicianOrderSet.results.length; i++) {
				var item = oData.PhysicianOrderSet.results[i];
				if (item.PorderTxt) {
					item.PorderTxt = item.PorderTxt.substring(0, this.iPOTextLength);
				}
				var poItemObject = {
					OrdersetId: item.OrdersetId,
					OrdersetVersion: item.OrdersetVersion,
					itemNo: item.ItemNo,
					isFolder: false,
					code: item.Talst,
					desc: item.PorderTxt,
					hierarchy: item.Hierarchy,
					caseType: item.CaseType,
					caseTypeDesc: this.formatter.formatCaseTypeDesc(item.CaseType),
					orderType: item.PorderTypId,
					orderTypeDesc: this.formatter.formatOrderTypeDesc(this.getModel(), item.CaseType, item.PorderTypId),
					orderStatus: item.PorderStatus,
					orderStatusDesc: this.formatter.formatPOOrderStatusDesc(item.PorderStatus),
					orderTo: item.OrderTo,
					orderToDesc: this.formatter.formatPOOrderToDesc(item.OrderTo),
					orderDate: today,
					continuous: this.formatter.convertABAPFlagToBoolean(item.ContinuousOrd),
					mandatory: this.formatter.convertABAPFlagToBoolean(item.ReqField),
					comment: item.CommentTxt,
					isActive: this.formatter.convertItemStatusValueToBoolean(item.ItemStatus),
					triCBState: this.formatter.convertXToTriStateCheckboxValue(item.AutoSelect),
					Seq: item.Seq,
					folderId: item.FolderId,
					IsNew: false,
					color: "none"

				};

				if (jsonmodel.getProperty("/tempModel/POStatus") === "") {
					poItemObject.triCBState = "Unchecked";
				}

				//Find Folder to put item
				this.findFolderAndPutItem(rootNode, poItemObject);

				if (maxNumber === 0) {
					maxNumber = parseInt(item.ItemNo);
				} else {
					if (parseInt(item.ItemNo) > maxNumber) {
						maxNumber = parseInt(item.ItemNo);
					}
				}
			}

			if (maxNumber > 0) {
				jsonmodel.setProperty("/tempModel/itemNumberPO", maxNumber);
			} else {
				jsonmodel.setProperty("/tempModel/itemNumberPO", 0);
			}
		},

		adjustFolderTriState: function(rootNode) {
			for (var i = 0; i < rootNode.length; i++) {
				var node = rootNode[i];
				if (node.isFolder && node.cardinality === "M") {
					node.triCBState = this.formatter.getFolderTriState(node);
				}
			}
		},

		fillInfusion: function(Infusion, oData) {
			var infOdata = oData.InfusionItemSet.results;
			for (var i = 0; i < infOdata.length; i++) {
				var inf = {};
				inf.OrdersetId = infOdata[i].OrdersetId;
				inf.OrdersetVersion = infOdata[i].OrdersetVersion;
				inf.ItemNo = parseInt(infOdata[i].ItemNo);
				inf.InfSeqNo = infOdata[i].InfSeqNo;
				inf.Drugid = infOdata[i].Drugid;
				inf.Motx = infOdata[i].Motx;
				inf.DrugName = infOdata[i].Drugname;
				inf.Drugtyp = infOdata[i].Drugtyp;
				inf.Recquan = infOdata[i].Recquan;
				inf.Recquanu = infOdata[i].Recquanu;
				inf.FinalDose = infOdata[i].FinalDose;
				inf.FinalDoseu = infOdata[i].FinalDoseu;
				inf.UOMList = [];

				var infDose = oData.InfusionDoseUnitSet.results;
				for (var j = 0; j < infDose.length; j++) {
					if (inf.Drugid === infDose[j].Drugid) {
						inf.UOMList.push(infDose[j]);
					}
				}

				Infusion.push(inf);
			}
		},

		findFolderAndPutItem: function(rootNode, item) {
			//Find Folder to put item
			if (item.folderId === "") {
				rootNode.push(item);
			} else {
				for (var j = 0; j < rootNode.length; j++) {
					var folder = rootNode[j];
					if (item.folderId === folder.folderId) {
						folder.children.push(item);
						break;
					}
				}
			}
		}

	});

});