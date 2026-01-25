sap.ui.define([
	"com/siph/orderset/entry/controller/BaseController",
	"sap/m/MessageToast",
	"sap/m/Button",
	"sap/m/Dialog",
	"sap/m/Text",
	'sap/m/MessagePopover',
	'sap/m/MessagePopoverItem'
], function(BaseController, MessageToast, Button, Dialog, Text, MessagePopover, MessagePopoverItem) {
	"use strict";

	return BaseController.extend("com.siph.orderset.entry.controller.Detail", {

		savedPath: "",
		savedRowIndex: "",
		savedTableObject: {},
		oMessagePopover: null,
		confirmAllergyMap: new Map(),
		oReviewFilter: new sap.ui.model.Filter({
			and: false,
			filters: [
				new sap.ui.model.Filter("triCBState", sap.ui.model.FilterOperator.EQ, "Mixed"),
				new sap.ui.model.Filter("triCBState", sap.ui.model.FilterOperator.EQ, "Checked")
			]
		}),

		/**
		 * Called when a controller is instantiated and its View controls (if available) are already created.
		 * Can be used to modify the View before it is displayed, to bind event handlers and do other one-time initialization.
		 * @memberOf com.hpc.pm.notification.create.ZHPC_PM_NOTI_CREATE..view.Master
		 */
		onInit: function() {

			this.getRouter().getRoute("reviewOrder").attachPatternMatched(this._onObjectMatchedReviewOrder, this);
			this.getRouter().getRoute("orderStart").attachPatternMatched(this._onObjectMatchedOrderStart, this);

			var oMessageTemplate = new MessagePopoverItem({
				title: '{jsonmodel>title}',
				type: '{jsonmodel>type}',
				description: '{jsonmodel>description}',
				markupDescription: true

			});

			this.oMessagePopover = new MessagePopover({
				items: {
					path: 'jsonmodel>/messageList',
					template: oMessageTemplate
				}
			});

			this.getView().addDependent(this.oMessagePopover);

			if (this.getView().sViewName === "com.siph.orderset.entry.view.Detail") {
				this.setKeyboardShortcuts();
			}
		},

		getGroupName: function(group) {
			return group;

		},

		setKeyboardShortcuts: function() {
			$(document).keyup($.proxy(function(evt) {
				if (sap.ui.core.routing.History.getInstance()._oHashChanger.getHash() === "reviewOrder" || sap.ui.core.routing.History.getInstance()
					._oHashChanger.getHash() === "orderStart") {
					if (evt.altKey && evt.which === 49) { //Alt+1
						if (this.byId("btnAddHeaderItemCO").getVisible() && this.byId("btnAddHeaderItemCO").getEnabled()) {
							this.byId("btnAddHeaderItemCO").firePress();
						}
					} else if (evt.altKey && evt.which === 50) { //Alt+2
						if (this.byId("btnAddHeaderItemMO").getVisible() && this.byId("btnAddHeaderItemMO").getEnabled()) {
							this.byId("btnAddHeaderItemMO").firePress();
						}
					} else if (evt.altKey && evt.which === 51) { //Alt+3
						if (this.byId("btnAddHeaderItemPO").getVisible() && this.byId("btnAddHeaderItemPO").getEnabled()) {
							this.byId("btnAddHeaderItemPO").firePress();
						}
					}
				}
			}, this));
		},

		onMessagePopoverPress: function(oEvent) {
			this.oMessagePopover.openBy(oEvent.getSource());
		},

		_onObjectMatchedOrderStart: function() {
			//this.setDetailNotBusy();
			var calBusy = sap.ui.getCore().byId("calBusy");
			if (calBusy !== undefined) {
				this.setDetailNotBusy();
			}
			this.setAllTableVisibleRowCount(false);
			this.callODataGetDurationUnit();
		},

		_onObjectMatchedReviewOrder: function() {

			if (this.byId("TreeTableCO").getParent().getParent().getParent().getTitle().indexOf("Summary") > -1) {
				this.expandAllTree();
				this.byId("TreeTableCO").getBinding("rows").filter(this.oReviewFilter);
				this.byId("TreeTableMO").getBinding("rows").filter(this.oReviewFilter);
				this.byId("TreeTablePO").getBinding("rows").filter(this.oReviewFilter);
				this.setAllTableVisibleRowCount(true);
				var that = this;
				setTimeout(function() {
					that.setAppNotBusy();
				}, 100);
			}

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
			$("input[id*='QuickInput']").attr('autocomplete', 'off');
			this.fillBGColor();
			this.attachTableScrollEventToSetColor();
		},

		onTableTreeToggleState: function() {
			this.onFirstVisibleRowChanged();
			this.attachTableScrollEventToSetColor();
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

		onFirstVisibleRowChanged: function() {
			var that = this;

			$("input[id*='QuickInput']").attr('autocomplete', 'off');
			this.fillBGColor();
			setTimeout(function() {
				$("input[id*='QuickInput']").attr('autocomplete', 'off');
				that.fillBGColor();
			}, 100);
			setTimeout(function() {
				$("input[id*='QuickInput']").attr('autocomplete', 'off');
				that.fillBGColor();
			}, 500);
		},

		/**
		 * Called when the Controller is destroyed. Use this one to free resources and finalize activities.
		 * @memberOf com.hpc.pm.notification.create.ZHPC_PM_NOTI_CREATE..view.Master
		 */
		onExit: function() {
			if (this.oMessagePopover) {
				this.oMessagePopover.close();
				this.oMessagePopover.destroy();
				this.oMessagePopover = undefined;
			}
		},

		toggleFullScreen: function() {
			var oSplitApp = this.getOwnerComponent()._oSplitApp;
			if (oSplitApp.getMode() === "HideMode") {
				oSplitApp.setMode("ShowHideMode");
			} else {
				oSplitApp.setMode("HideMode");
			}
		},

		openMessagePopover: function() {
			var oMsgPopover = this.byId("messagePopoverId");
			this.oMessagePopover.openBy(oMsgPopover);
		},

		hidePatInfo: function() {
			var oPanel = this.getView().byId("patInfoPanel");
			if (oPanel.getVisible()) {
				oPanel.setVisible(false);
			} else {
				oPanel.setVisible(true);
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

		onValidateBeforeReview: function() {
			this.clearMsgPopoverData();
			var jsonmodel = this.getModel("jsonmodel");
			var createObj = jsonmodel.getProperty("/createModel");
			var coData = {
				isError: false,
				array: []
			};
			var moData = {
				isError: false,
				array: []
			};
			var poData = {
				isError: false,
				array: []
			};

			var outputMessageArray = [];
			var errorFound = false;
			var that = this;

			poData = this.recursiveFillDataToValidate(poData, createObj.rootPO, "PO");
			coData = this.recursiveFillDataToValidate(coData, createObj.rootCO, "CO");
			moData = this.recursiveFillDataToValidate(moData, createObj.rootMO, "MO");

			var rootCO = createObj.rootCO;

			if (coData.array.length === 0 &&
				moData.array.length === 0 &&
				poData.array.length === 0) {
				this.dialogErrorMessage(
					"Please select at least one item", "Validation Error",
					false);
				errorFound = true;
				return errorFound;
			}

			/*	var duplicate = new Set();

				coData.array.forEach(function(coDataitem) {
					var filterArray = jQuery.grep(coData.array, function(data) {
						if (data.code === coDataitem.code &&
							data.orderDate.toDateString() === coDataitem.orderDate.toDateString() &&
							data.itemNo !== coDataitem.itemNo) {
							return data.code;
						}

					});

					if (filterArray.length > 0) {
						duplicate.add(coDataitem.code);
					}

				});

				for (var i = 0; i < rootCO.children.length; i++) {
					if (rootCO.children[i].children !== undefined) {
						for (var j = 0; j < rootCO.children[i].children.length; j++) {
							if (rootCO.children[i].children[j].triCBState === "Checked") {
								var coItem = rootCO.children[i].children[j];
								if (duplicate.has(coItem.code)) {
									errorFound = true;
									rootCO.children[i].children[j].color = "error";
									var message = "Cannot create duplicate service " + coItem.desc + " " + " (" + coItem.code + ") " + that.formatter.formatShortDateLocal(
										coItem.orderDate);
									var outputMessageArrayGroup = jQuery.grep(outputMessageArray, function(data) {

										return data.title === message;

									});
									if (outputMessageArrayGroup.length === 0) {
										var oMsg = {
											group: "CO",
											type: "Error",
											title: message,
											description: ""
										};
										outputMessageArray.push(oMsg);
									}
								} else {
									rootCO.children[i].children[j].color = "none";
								}
							} else {
								rootCO.children[i].children[j].color = "none";
							}
						}
					} else {
						if (rootCO.children[i].triCBState === "Checked") {
							var coItem = rootCO.children[i];
							if (duplicate.has(coItem.code)) {
								rootCO.children[i].color = "error";
								errorFound = true;

								var message = "Cannot create duplicate service " + coItem.desc + " " + " (" + coItem.code + ") " + that.formatter.formatShortDateLocal(
									coItem.orderDate);
								var outputMessageArrayGroup = jQuery.grep(outputMessageArray, function(data) {

									return data.title === message;

								});
								if (outputMessageArrayGroup.length === 0) {
									var oMsg = {
										group: "CO",
										type: "Error",
										title: message,
										description: ""
									};
									outputMessageArray.push(oMsg);
								}

							} else {
								rootCO.children[i].color = "none";
							}
						} else {
							rootCO.children[i].color = "none";
						}
					}
				}

				that.setMessagePopOver(outputMessageArray, that);
				jsonmodel.refresh();
				this.fillBGColor();*/

			if (coData.isError === true ||
				moData.isError === true ||
				poData.isError === true) {
				errorFound = true;
			}

			return errorFound;

		},

		onValidateBeforePost: function() {
			var jsonmodel = this.getModel("jsonmodel");
			var createObj = jsonmodel.getProperty("/createModel");
			var coData = {
				isError: false,
				array: []
			};
			var moData = {
				isError: false,
				array: []
			};
			var poData = {
				isError: false,
				array: []
			};

			var outputMessageArray = jsonmodel.getProperty("/messageList");
			var errorFound = false;
			var that = this;

			poData = this.recursiveFillDataToValidate(poData, createObj.rootPO, "PO");
			coData = this.recursiveFillDataToValidate(coData, createObj.rootCO, "CO");
			moData = this.recursiveFillDataToValidate(moData, createObj.rootMO, "MO");

			/*		var rootCO = createObj.rootCO;
					var duplicate = new Set();

					coData.array.forEach(function(coDataitem) {
						var filterArray = jQuery.grep(coData.array, function(data) {
							if (data.code === coDataitem.code &&
								data.orderDate.toDateString() === coDataitem.orderDate.toDateString() &&
								data.itemNo !== coDataitem.itemNo) {
								return data.code;
							}

						});

						if (filterArray.length > 0) {
							duplicate.add(coDataitem.code);
						}

					});

					for (var i = 0; i < rootCO.children.length; i++) {
						if (rootCO.children[i].children !== undefined) {
							for (var j = 0; j < rootCO.children[i].children.length; j++) {
								if (rootCO.children[i].children[j].triCBState === "Checked") {
									var coItem = rootCO.children[i].children[j];
									if (duplicate.has(coItem.code)) {
										errorFound = true;
										rootCO.children[i].children[j].color = "error";
										var message = "Cannot create duplicate service " + coItem.desc + " " + " (" + coItem.code + ") " + that.formatter.formatShortDateLocal(
											coItem.orderDate);
										var outputMessageArrayGroup = jQuery.grep(outputMessageArray, function(data) {

											return data.title === message;

										});
										if (outputMessageArrayGroup.length === 0) {
											var oMsg = {
												group: "CO",
												type: "Error",
												title: message,
												description: ""
											};
											outputMessageArray.push(oMsg);
										}
									} else {
										rootCO.children[i].children[j].color = "none";
									}
								} else {
									rootCO.children[i].children[j].color = "none";
								}
							}
						} else {
							if (rootCO.children[i].triCBState === "Checked") {
								var coItem = rootCO.children[i];
								if (duplicate.has(coItem.code)) {
									rootCO.children[i].color = "error";
									errorFound = true;

									var message = "Cannot create duplicate service " + coItem.desc + " " + " (" + coItem.code + ") " + that.formatter.formatShortDateLocal(
										coItem.orderDate);
									var outputMessageArrayGroup = jQuery.grep(outputMessageArray, function(data) {

										return data.title === message;

									});
									if (outputMessageArrayGroup.length === 0) {
										var oMsg = {
											group: "CO",
											type: "Error",
											title: message,
											description: ""
										};
										outputMessageArray.push(oMsg);
									}

								} else {
									rootCO.children[i].color = "none";
								}
							} else {
								rootCO.children[i].color = "none";
							}
						}
					}

					if (outputMessageArray.length > 0) {
						this.setMessagePopOver(outputMessageArray, that);
					}
					jsonmodel.refresh();
					this.fillBGColor();*/

			if (coData.isError === true ||
				moData.isError === true ||
				poData.isError === true) {
				errorFound = true;
			}

			return errorFound;

		},

		recursiveFillDataToValidate: function(postData, startNode, type) {

			if (startNode.children !== undefined) {
				for (var i = 0; i < startNode.children.length; i++) {
					var currentObject = startNode.children[i];

					if (!currentObject.isFolder) {
						var key = "";
						if (type === "CO") {
							key = currentObject.code;
						} else if (type === "MO") {
							key = currentObject.Drugid;
						} else if (type === "PO") {
							key = currentObject.desc;
						}

						if (currentObject.triCBState === "Checked" && key !== "") {
							postData.array.push(currentObject);
						}

						if (key === "") {
							var jsonmodel = this.getModel('jsonmodel');
							if (jsonmodel.getProperty("/createModel/errorRow") === '') {
								jsonmodel.setProperty('/createModel/errorRow', currentObject.rowTS);
							}
							currentObject.valueState = sap.ui.core.ValueState.Error;
							postData.isError = true;

						} else {
							currentObject.valueState = sap.ui.core.ValueState.None;
						}
					}
					postData = this.recursiveFillDataToValidate(postData, currentObject, type);
				}

			}

			return postData;
		},

		onPrintPreview: function() {
			this.setAppBusy();
			var jsonmodel = this.getModel("jsonmodel");
			var oDataModel = this.getModel();
			this.fillSequence();
			var postData = this.convertLocalJsonToOdataObject(jsonmodel.getProperty("/createModel"), jsonmodel);
			postData.Mode = "PREVIEW";

			var that = this;
			oDataModel.create("/StdOrdHeaderSet", postData, {
				success: function(oData, response) {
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
						//window.location.href = _pdfurl;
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
						var anchor = document.createElement('a');
						anchor.href = _pdfurl;
						anchor.target = '_blank';
						anchor.click();
						window.URL.revokeObjectURL(_pdfurl);
					}

					that.setAppNotBusy();

				},
				error: function(oError) {
					// that.debugJSONObject(oError);
				}
			});

		},

		onOrderReview: function() {
			this.attachTableScrollEventToSetColor();
			var patientInfo = this.getModel("jsonmodel").getProperty("/patientInfo");
			var confirmAllergy = this.confirmAllergyMap.get(patientInfo.Patnr);
			if (patientInfo.Allergie === "" && !confirmAllergy) {
				var that = this;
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
				this.reviewProcess();
			}

		},

		reviewProcess: function() {
			var jsonmodel = this.getModel("jsonmodel");
			//Validation Check
			jsonmodel.setProperty("/createModel/errorRow", '');
			var errorFound = this.onValidateBeforeReview();
			if (errorFound) {
				this.focusNewRow(jsonmodel.getProperty("/createModel/errorRow"));
				jsonmodel.refresh();
				return;
			}

			var oDataModel = this.getModel();
			this.fillSequence();
			var postData = this.convertLocalJsonToOdataObject(jsonmodel.getProperty("/createModel"), jsonmodel);

			postData.Mode = "TEST";

			// this.debugJSONObject(postData);

			this.setAppBusy();
			//this.setDetailBusy();

			var that = this;
			oDataModel.create("/StdOrdHeaderSet", postData, {
				success: function(oData, response) {
					//	that.setDetailNotBusy();
					// that.debugJSONObject(oData);

					var isError = false;
					var outputMessageArray = [];
					var outputMessageArrayCO = [];
					var oMsg = {};
					var moTarget = [];

					var coNode = jsonmodel.getProperty("/createModel/rootCO");
					that.recursiveClearColor(coNode);

					var moNode = jsonmodel.getProperty("/createModel/rootMO");
					that.recursiveClearColor(moNode);

					if (oData.StdOrdMsgRetSet !== null && oData.StdOrdMsgRetSet.results.length > 0) {
						for (var i = 0; i < oData.StdOrdMsgRetSet.results.length; i++) {
							if (oData.StdOrdMsgRetSet.results[i].Type === 'E') {
								isError = true;
							}
							switch (oData.StdOrdMsgRetSet.results[i].StdordTypeId) {
								case 'CO':
									oMsg = {
										group: "CO",
										type: that.formatter.getMessageTypeByServerity(oData.StdOrdMsgRetSet.results[i].Type),
										title: that.formatter.getMessageTitle(oData.StdOrdMsgRetSet.results[i]),
										ItemNo: oData.StdOrdMsgRetSet.results[i].StdordItem,
										Severity: oData.StdOrdMsgRetSet.results[i].Type
									};

									outputMessageArrayCO.push(oMsg);
									outputMessageArray.push(oMsg);
									break;
								case 'MO':

									oMsg = {
										group: "MO",
										type: that.formatter.getMessageTypeByServerity(oData.StdOrdMsgRetSet.results[i].Type),
										title: that.formatter.getMessageTitle(oData.StdOrdMsgRetSet.results[i]),
										description: that.formatter.getMessageDesc(oData.StdOrdMsgRetSet.results[i]),
										ItemNo: oData.StdOrdMsgRetSet.results[i].StdordItem,
										Severity: oData.StdOrdMsgRetSet.results[i].Type
									};

									moTarget.push(oMsg);
									outputMessageArray.push(oMsg);
									break;
							}

						}

					}

					for (var k = 0; k < outputMessageArrayCO.length; k++) {
						that.recursiveFindAndFillColor(coNode, outputMessageArrayCO[k]);
					}

					var hasCDS = false;
					if (oData.StdOrdMOCDSSet !== null && oData.StdOrdMOCDSSet.results.length > 0) {

						for (var j = 0; j < oData.StdOrdMOCDSSet.results.length; j++) {
							hasCDS = true;
							var obj = $.grep(oData.StdOrdMOSet.results, function(moItem) {
								return moItem.StdordItem === oData.StdOrdMOCDSSet.results[j].StdordItem;
							})[0];

							oMsg = {
								group: "MO",
								type: that.formatter.getMessageTypeByServerity(oData.StdOrdMOCDSSet.results[j].Severity),
								title: oData.StdOrdMOCDSSet.results[j].ShortMessage,
								description: oData.StdOrdMOCDSSet.results[j].Message,
								StdordItem: obj.StdordItem,
								ItemNo: obj.ItemNo,
								Severity: oData.StdOrdMOCDSSet.results[j].Severity
							};

							if (oMsg.description.length > 0) {
								outputMessageArray.push(oMsg);
							}
							moTarget.push(oMsg);
						}
					}

					if (moTarget.length > 0) {

						for (var k = 0; k < moTarget.length; k++) {
							that.recursiveFindAndFillColor(moNode, moTarget[k]);
						}
					}

					var CODupMsg = new Set();
					var outputMessageArrayDeleteDup = [];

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

					that.setMessagePopOver(outputMessageArrayDeleteDup, that);

					if (isError) {
						jsonmodel.refresh();
						that.fillBGColor();
						that.openMessagePopover();
						that.setAppNotBusy();
						//that.setDetailNotBusy();
					} else {
						that.getRouter().navTo("reviewOrder");
						//jsonmodel.refresh();
						//that.fillBGColor();
					}
				},
				error: function(oError) {
					//that.setDetailNotBusy();
					that.setAppNotBusy();
					// that.debugJSONObject(oError);
				}
			});

		},

		recursiveFindAndFillColor: function(startNode, target) {
			if (startNode.children !== undefined) {
				for (var i = 0; i < startNode.children.length; i++) {
					var currentObject = startNode.children[i];

					if (parseInt(currentObject.ItemNo) === parseInt(target.ItemNo) ||
						parseInt(currentObject.itemNo) === parseInt(target.ItemNo)) { //Fill Color by serverity
						currentObject.color = this.formatter.getMaxColor(target.Severity, currentObject.color);
					}
					if (currentObject.isFolder) {
						this.recursiveFindAndFillColor(startNode.children[i], target);
					}
				}
			}
		},

		recursiveClearColor: function(startNode) {
			if (startNode.children !== undefined) {
				for (var i = 0; i < startNode.children.length; i++) {
					var currentObject = startNode.children[i];

					if (currentObject.color !== undefined) {
						currentObject.color = "none";
					}

					if (currentObject.isFolder) {
						this.recursiveClearColor(startNode.children[i]);
					}
				}
			}
		},

		clearMsgPopoverData: function() {
			this.getModel("jsonmodel").setProperty("/messageList", []);
			this.byId("messagePopoverId").setText("Error/Warning: 0");
		},

		onCollapseAll: function(oControlEvent) {
			var oTreeTable = oControlEvent.getSource().getParent().getParent();
			oTreeTable.collapseAll();

			this.onFirstVisibleRowChanged();
			this.attachTableScrollEventToSetColor();
		},

		onExpandAll: function(oControlEvent) {
			var oTreeTable = oControlEvent.getSource().getParent().getParent();
			oTreeTable.expandToLevel(999);

			this.onFirstVisibleRowChanged();
			this.attachTableScrollEventToSetColor();
		},

		expandAllTree: function() {
			this.byId("TreeTableCO").expandToLevel(999);
			this.byId("TreeTablePO").expandToLevel(999);
			this.byId("TreeTableMO").expandToLevel(999);

			this.byId("TreeTableCO").setVisible(true);
			this.byId("TreeTablePO").setVisible(true);
			this.byId("TreeTableMO").setVisible(true);

			this.onFirstVisibleRowChanged();
			this.attachTableScrollEventToSetColor();
		},

		onTCBSelect: function(oControlEvent, flagDialogue, dialogJson, dialogObject) {
			sap.ui.getCore().zIsDirty = true;
			//If flag Dialogue = "X" then use data from dialogue fragment instead 
			if (flagDialogue === "X") {
				var currentJsonModel = dialogJson;
				var currentObject = dialogObject;
			} else {
				var currentJsonModel = oControlEvent.getSource()._getPropertiesToPropagate().oBindingContexts.jsonmodel;
				var currentObject = currentJsonModel.getObject();
			}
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

		onDeleteItem: function(oControlEvent) {
			sap.ui.getCore().zIsDirty = true;
			var fullPath = oControlEvent.getSource().oPropagatedProperties.oBindingContexts.jsonmodel.getPath();
			var jsonmodel = this.getModel("jsonmodel");
			var cutIndex = fullPath.lastIndexOf("/");
			var arrayPath = fullPath.slice(0, cutIndex);
			var arrayIndex = fullPath.slice(cutIndex + 1);
			var arrayObject = jsonmodel.getObject(arrayPath);
			var itemNo = arrayObject[arrayIndex].itemNo;
			var that = this;

			if (arrayObject[arrayIndex].desc === "" ||
				arrayObject[arrayIndex].DrugName === "") {
				arrayObject.splice(arrayIndex, 1);
				jsonmodel.refresh();
				this.fillBGColor();
				return;
			}

			var dialog = new Dialog({
				title: 'Warning',
				type: 'Message',
				content: new Text({
					text: 'Do you want to delete this item?'
				}),
				beginButton: new Button({
					text: 'Confirm',
					press: function() {

						arrayObject.splice(arrayIndex, 1);

						if (fullPath.indexOf("rootMO") > -1) {
							var path = "/createModel/infusion";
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
						that.attachTableScrollEventToSetColor();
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

		reapplyFilter: function(tableId) {
			if (tableId.indexOf("rootCO") > -1) {
				this.byId("TreeTableCO").getBinding("rows").filter(this.oReviewFilter);
			} else if (tableId.indexOf("rootMO") > -1) {
				this.byId("TreeTableMO").getBinding("rows").filter(this.oReviewFilter);
			} else if (tableId.indexOf("rootPO") > -1) {
				this.byId("TreeTablePO").getBinding("rows").filter(this.oReviewFilter);
			} else {
				this.byId("TreeTableCO").getBinding("rows").filter(this.oReviewFilter);
				this.byId("TreeTableMO").getBinding("rows").filter(this.oReviewFilter);
				this.byId("TreeTablePO").getBinding("rows").filter(this.oReviewFilter);
			}
		},

		onUncheckItem: function(oControlEvent) {
			var fullPath = oControlEvent.getSource().oPropagatedProperties.oBindingContexts.jsonmodel.getPath();
			var jsonmodel = this.getModel("jsonmodel");
			var cutIndex = fullPath.lastIndexOf("/");
			var arrayPath = fullPath.slice(0, cutIndex);
			var arrayIndex = fullPath.slice(cutIndex + 1);
			var arrayObject = jsonmodel.getObject(arrayPath);
			var that = this;

			if (arrayObject[arrayIndex].desc === "" ||
				arrayObject[arrayIndex].DrugName === "") {
				arrayObject.splice(arrayIndex, 1);
				jsonmodel.refresh();
				this.fillBGColor();
				return;
			}

			var dialog = new Dialog({
				title: 'Warning',
				type: 'Message',
				content: new Text({
					text: 'Do you want to unselect this item?'
				}),
				beginButton: new Button({
					text: 'Confirm',
					press: function() {

						arrayObject[arrayIndex].triCBState = "Unchecked";

						jsonmodel.refresh();
						that.reapplyFilter(fullPath);
						that.fillBGColor();
						that.attachTableScrollEventToSetColor();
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

		onCOEditItem: function(oControlEvent) {
			this.saveSelectedData(oControlEvent);
			var rowObject = this.getModel("jsonmodel").getObject(this.savedPath);

			if (!rowObject.isFolder) { //Edit CO Item
				this.onOpenCOItemDialog();
				//Set Data Back for Edit
				var inputCODesc = sap.ui.getCore().byId("inputCODesc");
				var inputCOHierarchy = sap.ui.getCore().byId("inputCOHierarchy");
				var inputCOServiceCode = sap.ui.getCore().byId("inputCOServiceCode");
				var inputCOOrderType = sap.ui.getCore().byId("inputCOOrderType");
				var inputCOOrderTypeDesc = sap.ui.getCore().byId("inputCOOrderTypeDesc");
				var inputCOQty = sap.ui.getCore().byId("inputCOQty");
				var inputCODate = sap.ui.getCore().byId("inputCODate");
				var inputCOComment = sap.ui.getCore().byId("inputCOComment");
				var inputCOCon = sap.ui.getCore().byId("inputCOCon");
				var inputCOOneDay = sap.ui.getCore().byId("inputCOOneDay");
				var hiddenMode = sap.ui.getCore().byId("hiddenMode");
				var coButtonText = sap.ui.getCore().byId("coButtonText");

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
				coButtonText.setText("Update");
			}
		},

		onMOEditItem: function(oControlEvent) {

			this.saveSelectedData(oControlEvent);
			var jsonmodel = this.getModel("jsonmodel");
			var rowObject = jsonmodel.getObject(this.savedPath);
			if (rowObject.Drugid === "") { //Change from Motx to Drugid
				return; //Dialog wont open when data doesnt has Drug ID
			}

			this.setAppBusy();

			var mode = jsonmodel.getProperty("/statusModel/mode");
			var that = this;

			if (!rowObject.isFolder) { //Edit MO Item
				this.onOpenMOItemDialog(false);
				//Set Data Back for Edit
				if (mode !== "D") {
					this.getDrugDetailForEdit(this.findDrugIdForVH(jsonmodel, rowObject), rowObject);
				} else {
					this.getDrugDetailForDisplay(this.findDrugIdForVH(jsonmodel, rowObject), rowObject.Motx);
				}

			}
		},

		setMOEditItemFields: function() {
			var jsonmodel = this.getModel("jsonmodel");
			var patientDetail = jsonmodel.getProperty("/patientDetail");
			var mode = jsonmodel.getProperty("/statusModel/mode");
			var rowObject = jsonmodel.getObject(this.savedPath);
			this.checkDuration(rowObject);

			sap.ui.getCore().byId("hiddenMode").setValue("E");
			if (mode !== "D") {
				sap.ui.getCore().byId("moButtonText").setText("Update");
			} else {
				sap.ui.getCore().byId("moButtonText").setText("OK");
			}
			sap.ui.getCore().byId("drugID").setValue(rowObject.Drugid);
			sap.ui.getCore().byId("itemNoMO").setValue(rowObject.ItemNo);
			sap.ui.getCore().byId("indisdos").setValue(rowObject.Indisdos);
			sap.ui.getCore().byId("disppkg").setValue(rowObject.Disppkg);
			sap.ui.getCore().byId("purpose").setValue(rowObject.Purpose);
			sap.ui.getCore().byId("inputMODesc").setValue(rowObject.DrugName);
			sap.ui.getCore().byId("inputMODrugName").setValue(rowObject.DrugName);
			if (rowObject.DrugCat !== undefined) {
				sap.ui.getCore().byId("inputMODrugCat").setValue(rowObject.DrugCat);
			}

			if (rowObject.DrugCat !== undefined) {
				sap.ui.getCore().byId("inputMODosageForm").setValue(rowObject.DosageForm);
			}

			//Load VH For OrderType Dropdown
			if (rowObject.Purpose === "3") //IPD  1
			{
				if (rowObject.folderId !== "" && patientDetail.OUTYPE === "2") { //For add in folder to OPD case
					jsonmodel.setProperty("/MOHelpOrderTypeSet", jsonmodel.getProperty("/cacheAllMOOrderType"));
				} else {
					jsonmodel.setProperty("/MOHelpOrderTypeSet", jsonmodel.getProperty("/cacheIPDMOOrderType"));
				}

			} else if (rowObject.Purpose === "1") //OPD 2
			{
				if (rowObject.folderId === "") {
					jsonmodel.setProperty("/MOHelpOrderTypeSet", jsonmodel.getProperty("/cacheOPDMOOrderType"));
				} else {
					jsonmodel.setProperty("/MOHelpOrderTypeSet", jsonmodel.getProperty("/cacheAllMOOrderType"));
				}
			} else if (rowObject.Purpose === "") //Folder add
			{
				jsonmodel.setProperty("/MOHelpOrderTypeSet", jsonmodel.getProperty("/cacheAllMOOrderType"));

			} else //Common
			{
				jsonmodel.setProperty("/MOHelpOrderTypeSet", jsonmodel.getProperty("/cacheCommonMOOrderType"));
			}

			sap.ui.getCore().byId("inputOrderType").setSelectedKey(rowObject.Motypid);

			if (rowObject.Moprint === "010") {
				sap.ui.getCore().byId("inputPriority").setState(false);
				if (mode !== "D") {
					sap.ui.getCore().byId("inputMOPRN").setEnabled(true);
				}
			} else if (rowObject.Moprint === "020") {
				sap.ui.getCore().byId("inputPriority").setState(true);
				sap.ui.getCore().byId("inputMOPRN").setEnabled(false);
				sap.ui.getCore().byId("inputMOCycle").setEnabled(false);
				sap.ui.getCore().byId("inputMOCon").setEnabled(false);
				sap.ui.getCore().byId("inputMOOneDay").setEnabled(false);
			}

			sap.ui.getCore().byId("inputMO3008").setSelected(rowObject.Compound);
			sap.ui.getCore().byId("inputAdminRoute").setSelectedKey(rowObject.Aprouid);
			sap.ui.getCore().byId("inputMODosage").setValue(this.formatter.removeInsignificantZero(rowObject.Dose));
			sap.ui.getCore().byId("inputMODosageUnit").setSelectedKey(rowObject.DoseUnit);
			sap.ui.getCore().byId("inputMODosageUnitInf").setValue(rowObject.DoseUnit);
			sap.ui.getCore().byId("inputMOCycle").setSelectedKey(rowObject.CycleCode);
			sap.ui.getCore().byId("inputMOCycleText").setValue(rowObject.CycleText);

			if (sap.ui.getCore().byId("inputMOIssue").getEnabled() === true) {
				sap.ui.getCore().byId("inputMOIssue").setValue(this.formatter.removeInsignificantZero(rowObject.Dispquan));
				sap.ui.getCore().byId("inputMOIssueUnit").setValue(rowObject.Dispquanu);
			} else {
				sap.ui.getCore().byId("inputMOIssue").setValue("");
				sap.ui.getCore().byId("inputMOIssueUnit").setValue("");
				if (rowObject.Indisdos === "") {
					if (rowObject.Motypid === "40" ||
						rowObject.Motypid === "45" ||
						rowObject.Motypid === "60") {
						sap.ui.getCore().byId("inputMOIssue").setValue(this.formatter.removeInsignificantZero(rowObject.Dispquan));
						sap.ui.getCore().byId("inputMOIssueUnit").setValue(rowObject.Dispquanu);
					} else if (rowObject.Motypid === "70" ||
						rowObject.Motypid === "80") {
						if (rowObject.Disppkg !== "") {
							sap.ui.getCore().byId("inputMOIssue").setValue(this.formatter.removeInsignificantZero(rowObject.Dispquan));
							sap.ui.getCore().byId("inputMOIssueUnit").setValue(rowObject.Dispquanu);
						}
					}
				}
			}

			sap.ui.getCore().byId("Dispquanu").setValue(rowObject.Dispquanu);
			sap.ui.getCore().byId("baseUnit").setValue(rowObject.BaseUnit);
			sap.ui.getCore().byId("inputMOLocal").setSelectedKey(rowObject.Locid);
			sap.ui.getCore().byId("inputMOPRN").setSelected(rowObject.Moprn === "" ? false : rowObject.Moprn);
			sap.ui.getCore().byId("inputMODur").setValue(this.formatter.removeInsignificantZero(rowObject.Ordur));
			sap.ui.getCore().byId("inputMODurUnit").setSelectedKey(rowObject.Orduru);
			sap.ui.getCore().byId("inputMOCheckCon").setValue(rowObject.Prncstx);
			sap.ui.getCore().byId("inputMOComment").setValue(rowObject.Mostx);
			sap.ui.getCore().byId("inputMOCon").setSelected(rowObject.ContinuousOrd);
			sap.ui.getCore().byId("inputMOOneDay").setSelected(!rowObject.ContinuousOrd);
			sap.ui.getCore().byId("inputMOFlowDosage").setValue(this.formatter.removeInsignificantZero(rowObject.DurstrOut));
			sap.ui.getCore().byId("inputMOFlowDoseUnit").setSelectedKey(rowObject.Durstru);
			sap.ui.getCore().byId("inputMOFlowDur").setValue(this.formatter.removeInsignificantZero(rowObject.Calcdur));
			sap.ui.getCore().byId("inputMOFlowDurUnit").setSelectedKey(rowObject.Calcduru);
			sap.ui.getCore().byId("inputMOMeal").setSelectedKey(rowObject.Meal);
			sap.ui.getCore().byId("inputMOMon").setSelected(rowObject.Mon);
			sap.ui.getCore().byId("inputMOTue").setSelected(rowObject.Tue);
			sap.ui.getCore().byId("inputMOWed").setSelected(rowObject.Wed);
			sap.ui.getCore().byId("inputMOThu").setSelected(rowObject.Thu);
			sap.ui.getCore().byId("inputMOFri").setSelected(rowObject.Fri);
			sap.ui.getCore().byId("inputMOSat").setSelected(rowObject.Sat);
			sap.ui.getCore().byId("inputMOSun").setSelected(rowObject.Sun);
			sap.ui.getCore().byId("inputMOBolus").setSelected(rowObject.BolusDose);
			sap.ui.getCore().byId("inputMO1stDose").setSelected(rowObject.FirstDoseInd);

			if (rowObject.Moprn === true) {
				sap.ui.getCore().byId("labelMOCheckCon").setRequired(true);
			}

			if (rowObject.BolusDose === true) {
				sap.ui.getCore().byId("labelMOFlowDosage").setRequired(false);
			} else {
				sap.ui.getCore().byId("labelMOFlowDosage").setRequired(true);
			}

			//Fix
			sap.ui.getCore().byId("inputMODateTo").setDateValue(rowObject.DateTo);
			if (rowObject.DateTo !== null) {
				if (rowObject.DateFrom === "") {
					sap.ui.getCore().byId("inputMOTimeTo").setDateValue(new Date()); //To set time to current as time from
				} else {
					sap.ui.getCore().byId("inputMOTimeTo").setValue(rowObject.TimeTo);
				}
			} else {
				sap.ui.getCore().byId("inputMOTimeTo").setValue("");
			}

			if (rowObject.DateFrom === "") {
				sap.ui.getCore().byId("inputMODateFrom").setDateValue(new Date());
				sap.ui.getCore().byId("inputMOTimeFrom").setDateValue(new Date());
			} else { //Fix by Bt
				sap.ui.getCore().byId("inputMODateFrom").setDateValue(rowObject.DateFrom);
				sap.ui.getCore().byId("inputMOTimeFrom").setValue(rowObject.TimeFrom);
			}

			sap.ui.getCore().byId("inputMODateFrom").setMinDate(new Date());

			// For add medication OPD to case type IPD 

			if (rowObject.Purpose === "1" && rowObject.CaseType === "1") {
				sap.ui.getCore().byId("inputMODurUnit").setEnabled(false);
				sap.ui.getCore().byId("inputPriority").setEnabled(false);
				sap.ui.getCore().byId("inputMOCycle").setEnabled(false);
				sap.ui.getCore().byId("inputMODateFrom").setEnabled(false);
				sap.ui.getCore().byId("inputMOTimeFrom").setEnabled(false);
			}

			var infPath = "/tempModel/infusion";
			var infData = [];
			var infModelPath = "/createModel/infusion";
			var infModel = jsonmodel.getProperty(infModelPath);

			for (var i = 0; i < infModel.length; i++) {
				if (parseInt(infModel[i].ItemNo) === parseInt(rowObject.ItemNo)) {
					var infusion = {};
					infusion.ItemNo = infModel[i].ItemNo;
					infusion.InfSeqNo = infModel[i].InfSeqNo;
					infusion.drugID = infModel[i].Drugid;
					infusion.drugdesc = infModel[i].Motx;
					infusion.activeIngre = "false";
					infusion.solution = "false";
					if (infModel[i].Drugtyp === "2") {
						infusion.activeIngre = "true";
						sap.ui.getCore().byId("mainDrug").setValue(infusion.drugID);
					} else if (infModel[i].Drugtyp === "3") {
						infusion.solution = "true";
					}
					infusion.recipeQuan = this.formatter.removeInsignificantZero(infModel[i].Recquan);
					if (infModel[i].UOMSelectedKey !== undefined) {
						infusion.UOMSelectedKey = infModel[i].UOMSelectedKey;
					} else {
						infusion.UOMSelectedKey = infModel[i].Recquanu;
					}
					infusion.UOMList = infModel[i].UOMList;
					infusion.finalDose = this.formatter.removeInsignificantZero(infModel[i].FinalDose);
					infusion.finalDoseUnit = infModel[i].FinalDoseu;
					infData.push(infusion);
					infusion = {};
				}

			}

			if (infData.length > 1) {
				sap.ui.getCore().byId("panelIngre").setVisible(true);
				sap.ui.getCore().byId("FlowrateVBox").setVisible(true);
				//Disable Dosage
				if (mode !== "D") {
					sap.ui.getCore().byId("inputMOIssue").setEnabled(false);
					sap.ui.getCore().byId("labelMOIssue").setRequired(false);
					sap.ui.getCore().byId("btnCalInfMO").setEnabled(true);
					sap.ui.getCore().byId("inputMODosage").setValue(this.formatter.removeInsignificantZero(rowObject.Dose));
					sap.ui.getCore().byId("inputMODosageUnit").setVisible(false);
					sap.ui.getCore().byId("inputMODosageUnitInf").setVisible(true);
					sap.ui.getCore().byId("inputMODosageUnitInf").setValue(rowObject.DoseUnit);
					sap.ui.getCore().byId("inputMODosage").setEnabled(false);
					sap.ui.getCore().byId("VBoxLocalization").setVisible(false);
					sap.ui.getCore().byId("VBoxMeal").setVisible(false);

				}
			} else if (infData.length === 1) {
				sap.ui.getCore().byId("panelIngre").setVisible(true);
				sap.ui.getCore().byId("FlowrateVBox").setVisible(true);
				sap.ui.getCore().byId("VBoxMeal").setVisible(false);
				sap.ui.getCore().byId("VBoxLocalization").setVisible(false);
				/*	if (mode !== "D") {
						sap.ui.getCore().byId("inputMODosage").setEnabled(false);
						sap.ui.getCore().byId("inputMODosageUnit").setEnabled(false);
					} else {
						sap.ui.getCore().byId("inputMODosageUnit").setEnabled(false);
					}*/
			} else {
				sap.ui.getCore().byId("panelIngre").setVisible(false);
				sap.ui.getCore().byId("FlowrateVBox").setVisible(false);
			}

			jsonmodel.setProperty(infPath, infData);
			jsonmodel.refresh();
		},

		onPOEditItem: function(oControlEvent) {
			this.saveSelectedData(oControlEvent);
			var rowObject = this.getModel("jsonmodel").getObject(this.savedPath);

			if (!rowObject.isFolder) { //Edit PO Item
				this.onOpenPOItemDialog();
				//Set Data Back for Edit
				var inputPODesc = sap.ui.getCore().byId("inputPODesc");
				var inputPOCaseType = sap.ui.getCore().byId("inputPOCaseType");
				var inputPOCaseTypeDesc = sap.ui.getCore().byId("inputPOCaseTypeDesc");
				var inputPOOrderType = sap.ui.getCore().byId("inputPOOrderType");
				var inputPOOrderTypeDesc = sap.ui.getCore().byId("inputPOOrderTypeDesc");
				var inputPOOrderStatus = sap.ui.getCore().byId("inputPOOrderStatus");
				var inputPOOrderTo = sap.ui.getCore().byId("inputPOOrderTo");
				var inputPOComment = sap.ui.getCore().byId("inputPOComment");
				var inputPOCon = sap.ui.getCore().byId("inputPOCon");
				var inputPOOneDay = sap.ui.getCore().byId("inputPOOneDay");
				var inputPODate = sap.ui.getCore().byId("inputPODate");
				var hiddenMode = sap.ui.getCore().byId("hiddenMode");
				var poButtonText = sap.ui.getCore().byId("poButtonText");
				var inputPOPriority = sap.ui.getCore().byId("inputPOPriority");
				var inputPOOrdur = sap.ui.getCore().byId("inputPOOrdur");
				var inputPOTime = sap.ui.getCore().byId("inputPOTime");
				var inputPOEndDate = sap.ui.getCore().byId("inputPOEndDate");
				var inputPOEndTime = sap.ui.getCore().byId("inputPOEndTime");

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
				inputPOPriority.setSelectedIndex(rowObject.priority);
				inputPOOrdur.setValue(rowObject.duration);

				//Calculate Date based on day value
				//var today = new Date();
				//today.setHours(0, 0, 0, 0);

				inputPODate.setDateValue(rowObject.orderDate);
				inputPOTime.setValue(rowObject.orderTime);
				inputPOEndDate.setValue(rowObject.endDate);
				inputPOEndTime.setValue(rowObject.endTime);

				hiddenMode.setValue("E");
				poButtonText.setText("Update");

			}
		},

		saveSelectedData: function(oControlEvent) {
			sap.ui.getCore().zIsDirty = true;
			if (oControlEvent.getParameters().id.indexOf("Header") > -1) {
				if (oControlEvent.getParameters().id.indexOf("CO") > -1) {
					this.savedPath = "/createModel/rootCO";
				} else if (oControlEvent.getParameters().id.indexOf("MO") > -1) {
					this.savedPath = "/createModel/rootMO";
				} else if (oControlEvent.getParameters().id.indexOf("PO") > -1) {
					this.savedPath = "/createModel/rootPO";
				}
				this.savedRowIndex = "";
				this.savedTableObject = oControlEvent.getSource().getParent().getParent();
			} else {
				this.savedPath = oControlEvent.getSource()._getPropertiesToPropagate().oBindingContexts.jsonmodel.getPath();
				this.savedRowIndex = oControlEvent.getSource().getParent().getParent().getIndex();
				this.savedTableObject = oControlEvent.getSource().getParent().getParent().getParent();
			}
		},

		onOpenCOItemDialog: function() {
			if (!this._oCOItemDialog) {
				this._oCOItemDialog = sap.ui.xmlfragment("com.siph.orderset.entry.view.COItemDialog", this);
				this.getView().addDependent(this._oCOItemDialog);

				//Default Value
				var inputCOQty = sap.ui.getCore().byId("inputCOQty");
				var hiddenMode = sap.ui.getCore().byId("hiddenMode");
				inputCOQty.setValue("1");
				hiddenMode.setValue("C"); //Create Mode
			}

			this._oCOItemDialog.open();
		},

		onOpenMOItemDialog: function(openRightAway) {
			if (!this._oMOItemDialog) {
				this._oMOItemDialog = sap.ui.xmlfragment("com.siph.orderset.entry.view.MOItemDialog", this);
				this.getView().addDependent(this._oMOItemDialog);
				this._oMOItemDialog.setEscapeHandler(this.closeMOItemDialog.bind(this));
				//Default Value
				var hiddenMode = sap.ui.getCore().byId("hiddenMode");
				hiddenMode.setValue("C"); //Create Mode
				this._oMOItemDialog.addStyleClass("sapUiSizeCozy");
			}

			if (openRightAway) {
				this._oMOItemDialog.open();
			}
		},

		onOpenPOItemDialog: function() {
			if (!this._oPOItemDialog) {
				this._oPOItemDialog = sap.ui.xmlfragment("com.siph.orderset.entry.view.POItemDialog", this);
				this.getView().addDependent(this._oPOItemDialog);

				//Default Value
				var hiddenMode = sap.ui.getCore().byId("hiddenMode");
				hiddenMode.setValue("C"); //Create Mode

			}

			this._oPOItemDialog.open();
		},

		onOpenCDSDialog: function() {
			if (!this._oCDSDialog) {
				this._oCDSDialog = sap.ui.xmlfragment("com.siph.orderset.entry.view.CDSDialog", this);
				this.getView().addDependent(this._oCDSDialog);
			}

			this._oCDSDialog.open();
		},

		closeCOItemDialog: function() {
			if (this._oCOItemDialog) {
				this._oCOItemDialog.close();
				this._oCOItemDialog.destroy();
				this._oCOItemDialog = undefined;
			}
		},

		closeMOItemDialog: function() {
			if (this._oMOItemDialog) {
				var jsonmodel = this.getModel("jsonmodel");
				var currentObject = jsonmodel.getObject(this.savedPath);
				if (currentObject.SaveToJSON === false) {

					currentObject.BaseUnit = "";
					currentObject.Disppkg = "";
					currentObject.isEnabled = true;
					currentObject.desc = "";
					currentObject.isFolder = false;
					currentObject.Drugid = "";
					currentObject.DrugCat = "";
					currentObject.DosageForm = "";
					currentObject.ContinuousOrd = false;
					currentObject.SolutionFlag = false;
					currentObject.Motx = "";
					currentObject.DrugName = "";
					currentObject.Motype = "";
					currentObject.Motypid = "";
					currentObject.Moprint = "";
					currentObject.Compound = false;
					currentObject.Moprn = false;
					currentObject.Prncstx = "";
					currentObject.Dose = "";
					currentObject.DoseUnit = "";
					currentObject.DoseUnitDesc = "";
					currentObject.DoseUnitList = "";
					currentObject.Route = "";
					currentObject.Aprouid = "";
					// currentObject.Localization = "";
					currentObject.Locdesc = "";
					currentObject.Locid = "";
					currentObject.CycleCode = "";
					currentObject.CycleText = "";
					currentObject.Ordur = "";
					currentObject.Orduru = "";
					currentObject.DateFrom = null;
					currentObject.TimeFrom = "";
					currentObject.DateTo = null;
					currentObject.TimeTo = "";
					currentObject.Dispquan = "";
					currentObject.Dispquanu = "";
					currentObject.Mostx = "";
					currentObject.DurstrOut = "";
					currentObject.Durstru = "";
					currentObject.Calcdur = "";
					currentObject.Calcduru = "";
					currentObject.Meal = "";
					currentObject.Mon = false;
					currentObject.Tue = false;
					currentObject.Wed = false;
					currentObject.Thu = false;
					currentObject.Fri = false;
					currentObject.Sat = false;
					currentObject.Sun = false;
					currentObject.Indisdos = "";
					currentObject.Disppk = "";
					currentObject.descrTextDose = "";
					currentObject.descrText = "";
					//currentObject.Purpose = "";
					currentObject.BolusDose = false;
					currentObject.FirstDoseInd = false;
					currentObject.SaveToJSON = false;

					var path = "/createModel/infusion";
					var infData = jsonmodel.getProperty(path);
					var infDataTemp = infData;
					for (var i = infData.length - 1; i > -1; i--) {
						if (parseInt(infData[i].ItemNo) === parseInt(currentObject.ItemNo)) {
							infDataTemp.splice(i, 1);
						}
					}
					jsonmodel.setProperty(path, infDataTemp);
				}
				this.clearAllMOFields();
				this.getModel("jsonmodel").setProperty("/tempModel/infusion", {});
				this.getModel("jsonmodel").setProperty("/tempModel/dosageUnit", {});
				this._oMOItemDialog.close();
				this._oMOItemDialog.destroy();
				this._oMOItemDialog = undefined;
			}
		},

		closePOItemDialog: function() {
			if (this._oPOItemDialog) {
				this._oPOItemDialog.close();
				this._oPOItemDialog.destroy();
				this._oPOItemDialog = undefined;
			}
		},

		closeCDSDialog: function() {
			if (this._oCDSDialog) {
				this._oCDSDialog.close();
				this._oCDSDialog.destroy();
				this._oCDSDialog = undefined;
			}
		},

		onOKCOItemDialog: function() {
			var that = this;
			var jsonmodel = this.getModel("jsonmodel");
			var node = jsonmodel.getObject(this.savedPath);
			var patienInfo = jsonmodel.getProperty("/patientInfo");
			var outputMessageArray = jsonmodel.getProperty("/messageList");
			var inputCODesc = sap.ui.getCore().byId("inputCODesc");
			var inputCOHierarchy = sap.ui.getCore().byId("inputCOHierarchy");
			var inputCOServiceCode = sap.ui.getCore().byId("inputCOServiceCode");
			var inputCOOrderType = sap.ui.getCore().byId("inputCOOrderType");
			var inputCOQty = sap.ui.getCore().byId("inputCOQty");
			var inputCODate = sap.ui.getCore().byId("inputCODate");
			var inputCOComment = sap.ui.getCore().byId("inputCOComment");
			var inputCOCon = sap.ui.getCore().byId("inputCOCon");
			var inputCOMessageStrip = sap.ui.getCore().byId("inputCOMessageStrip");
			inputCOMessageStrip.setText(this.getResourceBundle().getText("msgRequiredField"));
			var day = 0;
			//Validate Data
			var isFail = false;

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
			}

			this.getModel().callFunction("/CheckCODuplicate", {
				method: "GET",
				urlParameters: {
					ServiceCode: node.code,
					ServiceText: node.desc,
					NoDay: day,
					PatientNo: patienInfo.Patnr,
					CaseNo: patienInfo.Falnr
				},
				success: function(oData, response) {
					var warningFlag = "";
					if (oData.results.length > 0) {
						var data = oData.results;
						for (var i = 0; i < data.length; i++) {
							if (data[i].Type === "W") {
								warningFlag = "X";
								var oMsg = {
									group: "CO",
									type: "Warning",
									title: data[i].Message
								};
								outputMessageArray.push(oMsg);
								break;
							}

						}
					}

					var changeFlag = "";

					var COServiceCodeValue = inputCOServiceCode.getValue();
					if (node.code !== COServiceCodeValue) {
						changeFlag = "X";
					}
					var CODescValue = inputCODesc.getValue();
					if (node.desc !== CODescValue) {
						changeFlag = "X";
					}
					var COHierarchyValue = inputCOHierarchy.getValue();
					if (node.hierarchy !== COHierarchyValue) {
						changeFlag = "X";
					}
					var COOrderTypeValue = inputCOOrderType.getValue();
					if (node.orderType !== COOrderTypeValue) {
						changeFlag = "X";
					}
					var COQtyValue = inputCOQty.getValue();
					if (node.qty !== COQtyValue || node.qty > 0) {
						changeFlag = "X";
					}
					var COConValue = inputCOCon.getSelected();
					if (node.continuous !== COConValue) {
						changeFlag = "X";
					}
					var newDateValue = newDate;
					if (node.orderDate !== newDateValue) {
						changeFlag = "X";
					}
					var COCommentValue = inputCOComment.getValue();
					if (node.comment !== COCommentValue) {
						changeFlag = "X";
					}

					node.isFolder = false;
					node.code = inputCOServiceCode.getValue();
					node.desc = inputCODesc.getValue();
					node.hierarchy = inputCOHierarchy.getValue();
					node.orderType = inputCOOrderType.getValue();
					node.qty = inputCOQty.getValue();
					node.day = day;
					node.continuous = inputCOCon.getSelected();
					node.orderDate = newDate;
					node.comment = inputCOComment.getValue();

					if (warningFlag !== "") {
						node.color = "warning";
					}
					if (changeFlag === "X") {
						that.onAutoCheckWhenEdit(node);
					}

					that.closeCOItemDialog();
					that.setMessagePopOver(outputMessageArray, that);
					jsonmodel.refresh();
					that.fillBGColor();

				},
				error: function(oError) {
					var error = JSON.parse(oError.responseText).error.message.value;
					that.dialogWarningMessage(error, "Invalid Action", false);
				}
			});

		},

		validateMOBeforeCal: function() {
			var isFail = false;

			var inputMODosage = sap.ui.getCore().byId("inputMODosage");
			var inputMOFlowDosage = sap.ui.getCore().byId("inputMOFlowDosage");
			var inputMOBolus = sap.ui.getCore().byId("inputMOBolus");

			if (inputMODosage.getValue() === '') {
				isFail = true;
				inputMODosage.focus();
				inputMODosage.setValueState("Error");
			} else {
				inputMODosage.setValueState("None");
			}

			if (inputMOBolus.getSelected() === false) {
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

		onOKMOItemDialog: function() {

			var jsonmodel = this.getModel("jsonmodel");
			var infPath = "/tempModel/infusion";
			var infData = jsonmodel.getProperty(infPath);

			if (infData.length > 0) {
				var isFail = this.validateMOBeforeCal();
				if (!isFail) {
					this.onCalInfusion(true);
				}
			} else {
				this.onCalMO(false, true);
			}

		},

		saveMODataToJSON: function() {
			var jsonmodel = this.getModel("jsonmodel");
			var infPath = "/tempModel/infusion";
			var infData = jsonmodel.getProperty(infPath);
			var numberPath = "/tempModel/itemNumberMO";
			var dosageUnitPath = "/tempModel/dosageUnit";
			var dosageUnitList = jsonmodel.getProperty(dosageUnitPath);
			var node = jsonmodel.getObject(this.savedPath);
			var drugID = sap.ui.getCore().byId("drugID").getValue();
			var inputMODesc = sap.ui.getCore().byId("inputMODesc").getValue();
			var inputMODrugName = sap.ui.getCore().byId("inputMODrugName").getValue();
			var inputMODrugCat = sap.ui.getCore().byId("inputMODrugCat").getValue();
			var inputMODosageForm = sap.ui.getCore().byId("inputMODosageForm").getValue();
			var inputOrderTypeId = sap.ui.getCore().byId("inputOrderType").getSelectedKey();
			var inputOrderType = "";

			if (inputOrderTypeId !== "") {
				var MOHelpOrderType = jsonmodel.getProperty("/MOHelpOrderTypeSet");
				var filterArray = jQuery.grep(MOHelpOrderType, function(data) {
					if (data.Motypid === inputOrderTypeId) {
						return data.Motyp;
					}

				});

				if (filterArray !== undefined) {
					inputOrderType = filterArray[0].Motyp;
				}
			}

			var input3008 = sap.ui.getCore().byId("inputMO3008").getSelected();
			var inputPriority = sap.ui.getCore().byId("inputPriority").getState();
			var priority = "";
			if (inputPriority === false) {
				priority = "010";
			} else {
				priority = "020";
			}
			var inputAdminRoute = sap.ui.getCore().byId("inputAdminRoute").getSelectedKey();
			var inputAdminRouteDesc = sap.ui.getCore().byId("inputAdminRoute").getSelectedItem();
			inputAdminRouteDesc = inputAdminRouteDesc === null ? "" : inputAdminRouteDesc.getBindingContext().getObject().Aprou;
			var inputMODosage = sap.ui.getCore().byId("inputMODosage").getValue();
			var inputMODosageUnit = sap.ui.getCore().byId("inputMODosageUnit").getSelectedKey();
			var inputMODosageUnitComp = sap.ui.getCore().byId("inputMODosageUnit").getSelectedItem() === null ? "" : sap.ui.getCore().byId(
				"inputMODosageUnit").getSelectedItem().getText();
			var inputMODosageUnitInf = sap.ui.getCore().byId("inputMODosageUnitInf").getValue();
			var inputMOCycle = sap.ui.getCore().byId("inputMOCycle").getSelectedKey();
			var inputMOCycleText = sap.ui.getCore().byId("inputMOCycleText").getValue();
			var inputMOIssue = sap.ui.getCore().byId("inputMOIssue").getValue();
			var inputMOIssueUnit = sap.ui.getCore().byId("inputMOIssueUnit").getValue();
			var inputMOLocal = sap.ui.getCore().byId("inputMOLocal").getSelectedItem() === null ? "" : sap.ui.getCore().byId("inputMOLocal")
				.getSelectedItem()
				.getBindingContext().getObject().Local;
			var inputMOLocalId = sap.ui.getCore().byId("inputMOLocal").getSelectedKey();
			var inputMOPRN = sap.ui.getCore().byId("inputMOPRN").getSelected();
			var inputMODur = sap.ui.getCore().byId("inputMODur").getValue();
			var inputMODurUnit = sap.ui.getCore().byId("inputMODurUnit").getSelectedKey();
			var inputMOCheckCond = sap.ui.getCore().byId("inputMOCheckCon").getValue();
			var inputMOComment = sap.ui.getCore().byId("inputMOComment").getValue();
			var inputMOCon = sap.ui.getCore().byId("inputMOCon").getSelected();
			var inputMOFlowDosage = sap.ui.getCore().byId("inputMOFlowDosage").getValue();
			var inputMOFlowDoseUnit = sap.ui.getCore().byId("inputMOFlowDoseUnit").getSelectedKey();
			var inputMOFlowDur = sap.ui.getCore().byId("inputMOFlowDur").getValue();
			var inputMOFlowDurUnit = sap.ui.getCore().byId("inputMOFlowDurUnit").getSelectedKey();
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
			var indisdos = sap.ui.getCore().byId("indisdos").getValue();
			var disppkg = sap.ui.getCore().byId("disppkg").getValue();
			var purpose = sap.ui.getCore().byId("purpose").getValue();
			var inputMOBolus = sap.ui.getCore().byId("inputMOBolus").getSelected();
			var inputMO1stDose = sap.ui.getCore().byId("inputMO1stDose").getSelected();

			//Infusion
			var infModelPath = "/createModel/infusion";
			var infModel = jsonmodel.getProperty(infModelPath);
			var solutionFlag = false;

			var hiddenMode = sap.ui.getCore().byId("hiddenMode");

			//Validate Data
			var isFail = false;
			//Service Code
			if (sap.ui.getCore().byId("inputMODesc").getValue() === "") {
				isFail = true;
				sap.ui.getCore().byId("inputMODesc").setValueState("Error");
				sap.ui.getCore().byId("inputMODesc").setValueStateText("Please select Medical Order from Search String.");
			} else {
				sap.ui.getCore().byId("inputMODesc").setValueState("None");
				sap.ui.getCore().byId("inputMODesc").setValueStateText("");
			}

			if (sap.ui.getCore().byId("labelMOCheckCon").getRequired() === true &&
				sap.ui.getCore().byId("inputMOCheckCon").getValue() === "") {
				isFail = true;
				sap.ui.getCore().byId("inputMOCheckCon").setValueState("Error");
				sap.ui.getCore().byId("inputMOCheckCon").setValueStateText("Please input check condition.");
			} else {
				sap.ui.getCore().byId("inputMOCheckCon").setValueState("None");
				sap.ui.getCore().byId("inputMOCheckCon").setValueStateText("");
			}

			//Admin Route
			if (sap.ui.getCore().byId("inputAdminRoute").getValue() !== "" && sap.ui.getCore().byId("inputAdminRoute").getSelectedKey() ===
				"") {
				isFail = true;
				sap.ui.getCore().byId("inputAdminRoute").setValueState("Error"); //addStyleClass("myStateError");
				sap.ui.getCore().byId("inputAdminRoute").focus();
			} else {
				sap.ui.getCore().byId("inputAdminRoute").setValueState("None"); //addStyleClass("myStateNone");
			}

			//Localization
			if (sap.ui.getCore().byId("inputMOLocal").getValue() !== "" && sap.ui.getCore().byId("inputMOLocal").getSelectedKey() === "") {
				isFail = true;
				sap.ui.getCore().byId("inputMOLocal").setValueState("Error");
				sap.ui.getCore().byId("inputMOLocal").focus();
			} else {
				sap.ui.getCore().byId("inputMOLocal").setValueState("None");
			}

			//Cycle
			if (inputMOCycle === "") {
				isFail = true;
				//sap.ui.getCore().byId("inputMOCycle").addStyleClass("myStateError");
				sap.ui.getCore().byId("inputMOCycle").setValueState("Error");
				sap.ui.getCore().byId("inputMOCycle").focus();
			} else {
				sap.ui.getCore().byId("inputMOCycle").setValueState("None");
			}

			//Dosage
			if (parseFloat(sap.ui.getCore().byId("inputMODosage").getValue()) === 0 ||
				sap.ui.getCore().byId("inputMODosage").getValue() === "") {
				if (sap.ui.getCore().byId("inputMODosage").getEnabled()) {
					isFail = true;
					sap.ui.getCore().byId("inputMODosage").setValueState("Error");
				} else {
					sap.ui.getCore().byId("inputMODosage").setValueState("None");
				}
			} else {
				sap.ui.getCore().byId("inputMODosage").setValueState("None");
			}

			//Issue Quan
			if (parseInt(sap.ui.getCore().byId("inputMOIssue").getValue()) === 0 ||
				sap.ui.getCore().byId("inputMOIssue").getValue() === "") {
				if (sap.ui.getCore().byId("inputMOIssue").getEnabled()) {
					isFail = true;
					sap.ui.getCore().byId("inputMOIssue").setValueState("Error");
				} else {
					sap.ui.getCore().byId("inputMOIssue").setValueState("None");
				}
			} else {
				sap.ui.getCore().byId("inputMOIssue").setValueState("None");
			}

			//Duration
			if (inputMODur === "" && inputMODurUnit !== "") {
				isFail = true;
				sap.ui.getCore().byId("inputMODur").setValueState("Error");
			}

			if (inputMODur !== "" && inputMODurUnit === "") {
				isFail = true;
				sap.ui.getCore().byId("inputMODurUnit").setValueState("Error");
			}

			if (inputMODur === "" && inputMODurUnit === "") {
				sap.ui.getCore().byId("inputMODur").setValueState("None");
				sap.ui.getCore().byId("inputMODurUnit").setValueState("None");
			}

			if (inputMOFlowDosage === "") {
				inputMOFlowDoseUnit = "";

				sap.ui.getCore().byId("inputMOFlowDoseUnit").setValueState("None");
				sap.ui.getCore().byId("inputMOFlowDurUnit").setValueState("None");
				sap.ui.getCore().byId("inputMOFlowDur").setValueState("None");

			} else {
				if (inputMOFlowDoseUnit === "" ||
					inputMOFlowDur === "" ||
					inputMOFlowDurUnit === "") {
					isFail = true;
					sap.ui.getCore().byId("inputMOFlowDoseUnit").setValueState("Error");
					sap.ui.getCore().byId("inputMOFlowDurUnit").setValueState("Error");
					sap.ui.getCore().byId("inputMOFlowDur").setValueState("Error");
				} else {
					sap.ui.getCore().byId("inputMOFlowDoseUnit").setValueState("None");
					sap.ui.getCore().byId("inputMOFlowDurUnit").setValueState("None");
					sap.ui.getCore().byId("inputMOFlowDur").setValueState("None");
				}
			}

			//Flow rate duration
			if (inputMOFlowDur === "") {
				inputMOFlowDurUnit = "";
			}

			//Date from
			if (inputMODateFrom === null) {
				isFail = true;
				sap.ui.getCore().byId("inputMODateFrom").setValueState("Error");
			} else {
				sap.ui.getCore().byId("inputMODateFrom").setValueState("None");
			}

			//Time to
			if (inputMOTimeTo === "") {
				inputMOTimeTo = "PT00H00M00S";
			}

			if (isFail) {
				sap.ui.getCore().byId("inputMOMessageStrip").setVisible(true);
				return;
			} else {
				sap.ui.getCore().byId("inputMOMessageStrip").setVisible(false);
			}

			//Calculate Duration Again
			var value = parseInt(inputMODur);

			if (isNaN(value)) {
				inputMODateTo = null;
				inputMOTimeTo = "PT00H00M00S";
			}

			//Set time to date 
			//inputMODateFrom = this.formatter.setTimeToDate(inputMODateFrom, inputMOTimeFrom);
			inputMODateFrom.setHours(7, 0, 0, 0);

			var unit = inputMODurUnit;

			var moreThan1Flag = false;
			if (value > 0 && unit !== "") {

				switch (unit) {
					case 'S':
						if (value > 86400) {
							moreThan1Flag = true;
						}
						break;
					case 'MIN':
						if (value > 1440) {
							moreThan1Flag = true;
						}
						break;
					case 'STD':
						if (value > 24) {
							moreThan1Flag = true;
						}
						break;
					case 'TAG':
						if (value > 1) {
							moreThan1Flag = true;
						} else {
							moreThan1Flag = false;
						}
						break;
					case 'DOS':
						moreThan1Flag = false;
						break;
					default:
						moreThan1Flag = true;
				}

			}

			if (moreThan1Flag === false) {
				inputMOCon = false;
			} else {
				inputMOCon = true;
			}

			if (inputMODateTo === null) {
				inputMOCon = true;
			}

			// --- Put data into JSON --- //
			var bFlagShowDuration = true;
			if (hiddenMode.getValue() === "C") { //For Create
				var itemNumberMO = jsonmodel.getProperty(numberPath);
				itemNumberMO = itemNumberMO + 1;
				//Create CO Item Object

				for (var i = 0; i < infData.length; i++) {
					var infusion = {};
					infusion.ItemNo = itemNumberMO;
					infusion.InfSeqNo = "" + (i + 1);
					infusion.Drugid = infData[i].drugID;
					infusion.Motx = infData[i].drugdesc;
					if (infData[i].activeIngre === "true") {
						infusion.Drugtyp = "2";
					} else if (infData[i].solution === "true") {
						infusion.Drugtyp = "3";
						solutionFlag = true;
					} else if (infData[i].solution === "false" &&
						infData[i].activeIngre === "false") {
						infusion.Drugtyp = "1";
					}

					infusion.Recquan = infData[i].recipeQuan;
					infusion.Recquanu = infData[i].UOMSelectedKey;
					infusion.FinalDose = infData[i].finalDose;
					infusion.FinalDoseu = infData[i].finalDoseUnit;
					infusion.UOMList = infData[i].UOMList;
					infModel.push(infusion);
					infusion = {};
				}

				if (infData.length === 1 && solutionFlag === true) {
					var errorStr = "Solution cannot be checked";
					this.dialogErrorMessage(errorStr, "Error", false);
					return;
				}

				var moItemObject = {
					isFolder: false,
					ItemNo: itemNumberMO,
					Drugid: drugID,
					DrugCat: inputMODrugCat,
					DosageForm: inputMODosageForm,
					ContinuousOrd: inputMOCon,
					SolutionFlag: solutionFlag,
					ItemStatus: true,
					Motx: inputMODesc,
					DrugName: inputMODrugName,
					Motypid: inputOrderTypeId,
					Motype: inputOrderType,
					Moprint: priority,
					Compound: input3008,
					Moprn: inputMOPRN,
					Prncstx: inputMOCheckCond,
					Dose: inputMODosage,
					DoseUnit: inputMODosageUnit,
					DoseUnitDesc: inputMODosageUnitComp,
					DoseUnitList: dosageUnitList,
					Aprouid: inputAdminRoute, //inputAdminRouteId,
					Route: inputAdminRouteDesc, //Use for create text display
					// Localization: inputMOLocal,
					Locdesc: inputMOLocal,
					Locid: inputMOLocalId,
					CycleCode: inputMOCycle,
					CycleText: inputMOCycleText,
					Ordur: inputMODur,
					Orduru: inputMODurUnit,
					DateFrom: inputMODateFrom,
					TimeFrom: inputMOTimeFrom,
					DateTo: inputMODateTo,
					TimeTo: inputMOTimeTo,
					Dispquan: inputMOIssue,
					Dispquanu: inputMOIssueUnit,
					Mostx: inputMOComment,
					DurstrOut: inputMOFlowDosage,
					Durstru: inputMOFlowDoseUnit,
					Calcdur: inputMOFlowDur,
					Calcduru: inputMOFlowDurUnit,
					Meal: inputMOMeal,
					Mon: inputMOMon,
					Tue: inputMOTue,
					Wed: inputMOWed,
					Thu: inputMOThu,
					Fri: inputMOFri,
					Sat: inputMOSat,
					Sun: inputMOSun,
					isActive: true,
					triCBState: "Unchecked",
					Indisdos: indisdos,
					Disppkg: disppkg,
					Purpose: purpose,
					BolusDose: inputMOBolus,
					FirstDoseInd: inputMO1stDose
				};
				moItemObject = this.moCreateTextforDisplayTree(moItemObject, undefined, bFlagShowDuration);

				if (moItemObject.ReqField) {
					moItemObject.triCBState = "Checked";
				}

				//Add to node
				node.children.push(moItemObject);
				jsonmodel.setProperty(numberPath, itemNumberMO);
				jsonmodel.setProperty(infModelPath, infModel);
				jsonmodel.setProperty(infPath, {});
				jsonmodel.setProperty(dosageUnitPath, "");
				jsonmodel.refresh();
				if (this.savedRowIndex !== "") {
					this.savedTableObject.expand(this.savedRowIndex);
				}
				this.closeMOItemDialog();
			} else { //Edit Item

				itemNumberMO = parseInt(sap.ui.getCore().byId("itemNoMO").getValue());

				for (var i = 0; i < infModel.length; i++) {
					if (parseInt(infModel[i].ItemNo) === parseInt(itemNumberMO)) {
						infModel.splice(i, 1);
						i--;
					}
				}

				for (var i = 0; i < infData.length; i++) {
					var infusion = {};
					infusion.ItemNo = itemNumberMO;
					infusion.InfSeqNo = "" + (i + 1);
					infusion.Drugid = infData[i].drugID;
					infusion.Motx = infData[i].drugdesc;
					if (infData[i].activeIngre === "true") {
						infusion.Drugtyp = "2";
					} else if (infData[i].solution === "true") {
						infusion.Drugtyp = "3";
						solutionFlag = true;
					} else if (infData[i].solution === "false" &&
						infData[i].activeIngre === "false") {
						infusion.Drugtyp = "1";
					}
					infusion.Recquan = infData[i].recipeQuan;
					infusion.Recquanu = infData[i].UOMSelectedKey;
					infusion.FinalDose = infData[i].finalDose;
					infusion.FinalDoseu = infData[i].finalDoseUnit;
					infusion.UOMList = infData[i].UOMList;
					infModel.push(infusion);
					infusion = {};
				}

				if (infData.length > 1) {
					inputMODosageUnit = inputMODosageUnitInf;
					inputMODosageUnitComp = inputMODosageUnitInf;
				}

				node.isFolder = false;
				node.ItemNo = itemNumberMO;
				node.Drugid = drugID;
				node.DrugCat = inputMODrugCat;
				node.DosageForm = inputMODosageForm;
				node.ContinuousOrd = inputMOCon;
				node.SolutionFlag = solutionFlag;
				node.ItemStatus = true;
				node.Motx = inputMODesc;
				node.DrugName = inputMODrugName;
				node.Motype = inputOrderType;
				node.Motypid = inputOrderTypeId;
				node.Moprint = priority;
				node.Compound = input3008;
				node.Moprn = inputMOPRN;
				node.Prncstx = inputMOCheckCond;
				node.Dose = inputMODosage;
				node.DoseUnit = inputMODosageUnit;
				node.DoseUnitDesc = inputMODosageUnitComp;
				node.DoseUnitList = dosageUnitList;
				node.Aprouid = inputAdminRoute;
				node.Route = inputAdminRouteDesc; //Use for create text display
				// node.Localization = inputMOLocal;
				node.Locdesc = inputMOLocal;
				node.Locid = inputMOLocalId;
				node.CycleCode = inputMOCycle;
				node.CycleText = inputMOCycleText;
				node.Ordur = inputMODur;
				node.Orduru = inputMODurUnit;
				node.DateFrom = inputMODateFrom;
				node.TimeFrom = inputMOTimeFrom;
				node.DateTo = inputMODateTo;
				node.TimeTo = inputMOTimeTo;
				node.Dispquan = inputMOIssue;
				node.Dispquanu = inputMOIssueUnit;
				node.Mostx = inputMOComment;
				node.DurstrOut = inputMOFlowDosage;
				node.Durstru = inputMOFlowDoseUnit;
				node.Calcdur = inputMOFlowDur;
				node.Calcduru = inputMOFlowDurUnit;
				node.Meal = inputMOMeal;
				node.Mon = inputMOMon;
				node.Tue = inputMOTue;
				node.Wed = inputMOWed;
				node.Thu = inputMOThu;
				node.Fri = inputMOFri;
				node.Sat = inputMOSat;
				node.Sun = inputMOSun;
				node.Indisdos = indisdos;
				node.Disppk = disppkg;
				node.Purpose = purpose;
				node.BolusDose = inputMOBolus;
				node.FirstDoseInd = inputMO1stDose;
				node.SaveToJSON = true;

				if (node.ReqField) {
					node.triCBState = "Checked";
				}
				node = this.moCreateTextforDisplayTree(node, undefined, bFlagShowDuration);

				//Add auto check when user edit item
				this.onAutoCheckWhenEdit(node);

				jsonmodel.setProperty(infModelPath, infModel);
				jsonmodel.setProperty(infPath, {});
				jsonmodel.refresh();
				this.closeMOItemDialog();
			}
		},

		onOKPOItemDialog: function() {
			var jsonmodel = this.getModel("jsonmodel");
			var node = jsonmodel.getObject(this.savedPath);
			var inputPOSearch = sap.ui.getCore().byId("inputPOSearch");
			var inputPODesc = sap.ui.getCore().byId("inputPODesc");
			var inputPOCaseType = sap.ui.getCore().byId("inputPOCaseType");
			var inputPOCaseTypeDesc = sap.ui.getCore().byId("inputPOCaseTypeDesc");
			var inputPOOrderType = sap.ui.getCore().byId("inputPOOrderType");
			var inputPOOrderTypeDesc = sap.ui.getCore().byId("inputPOOrderTypeDesc");
			var inputPOOrderStatus = sap.ui.getCore().byId("inputPOOrderStatus");
			var inputPOOrderTo = sap.ui.getCore().byId("inputPOOrderTo");
			var inputPOComment = sap.ui.getCore().byId("inputPOComment");
			var inputPOCon = sap.ui.getCore().byId("inputPOCon");
			var inputPODate = sap.ui.getCore().byId("inputPODate");
			var inputPOMessageStrip = sap.ui.getCore().byId("inputPOMessageStrip");
			var inputPOPriority = sap.ui.getCore().byId("inputPOPriority");
			var inputPOOrdur = sap.ui.getCore().byId("inputPOOrdur");
			var inputPOTime = sap.ui.getCore().byId("inputPOTime");
			var inputPOEndDate = sap.ui.getCore().byId("inputPOEndDate");
			var inputPOEndTime = sap.ui.getCore().byId("inputPOEndTime");

			//Validate Data
			var isFail = false;
			//Service Code
			if (inputPODesc.getValue() === "") {
				isFail = true;
				inputPODesc.setValueState("Error");
				inputPOCaseTypeDesc.setValueState("Error");
				inputPOOrderTypeDesc.setValueState("Error");
				inputPOSearch.setValueState("Error");
				inputPOSearch.setValueStateText("Please select Physician Order from Search String.");
			} else {
				inputPODesc.setValueState("None");
				inputPOCaseTypeDesc.setValueState("None");
				inputPOOrderTypeDesc.setValueState("None");
				inputPOSearch.setValueState("None");
				inputPOSearch.setValueStateText("");
			}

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
			}

			//Add begin of onAutoCheckWhenEdit
			var changeFlag = "";

			var OrderTypeValue = inputPOOrderType.getValue();
			var orderTypeDescValue = inputPOOrderTypeDesc.getValue();
			var caseTypeValue = inputPOCaseType.getValue();
			var descValue = inputPODesc.getValue();
			var orderStatusValue = inputPOOrderStatus.getSelectedKey();
			var orderToValue = inputPOOrderTo.getSelectedKey();
			var orderToDescValue = inputPOOrderTo.getSelectedItem().getText();
			var continuousValue = inputPOCon.getSelected();
			var commentValue = inputPOComment.getValue();

			var priorityValue = parseInt(inputPOPriority.getSelectedIndex());
			var durationValue = inputPOOrdur.getValue();
			var orderDateValue = inputPODate.getDateValue();
			var orderTimeValue = this.formatter.formatTimeObjToStrNoSecond(inputPOTime.getDateValue().getTime(), false);
			var endDateValue = inputPOEndDate.getDateValue();
			var endTimeValue = "";
			if (inputPOEndTime.getDateValue() !== null) {
				endTimeValue = this.formatter.formatTimeObjToStrNoSecond(inputPOEndTime.getDateValue().getTime(), false);
			}

			if (node.orderType !== OrderTypeValue) {
				changeFlag = "X";
			}
			if (node.orderTypeDesc !== orderTypeDescValue) {
				changeFlag = "X";
			}
			if (node.caseType !== caseTypeValue) {
				changeFlag = "X";
			}
			if (node.desc !== descValue) {
				changeFlag = "X";
			}
			if (node.orderStatus !== orderStatusValue) {
				changeFlag = "X";
			}
			if (node.orderTo !== orderToValue) {
				changeFlag = "X";
			}
			if (node.continuous !== continuousValue) {
				changeFlag = "X";
			}
			if (node.comment !== commentValue) {
				changeFlag = "X";
			}
			if (node.priority !== priorityValue) {
				changeFlag = "X";
			}
			if (node.duration !== durationValue) {
				changeFlag = "X";
			}
			if (node.orderDate !== orderDateValue) {
				changeFlag = "X";
			}
			if (node.orderTime !== orderTimeValue) {
				changeFlag = "X";
			}
			if (node.endDate !== endDateValue) {
				changeFlag = "X";
			}
			if (node.endTime !== endTimeValue) {
				changeFlag = "X";
			}

			node.isFolder = false;
			node.orderType = OrderTypeValue;
			node.orderTypeDesc = orderTypeDescValue;
			node.caseType = caseTypeValue;
			node.desc = descValue;
			node.orderStatus = orderStatusValue;
			node.orderTo = orderToValue;
			node.orderToDesc = orderToDescValue;
			node.continuous = continuousValue;
			node.comment = commentValue;
			node.priority = priorityValue;
			node.duration = durationValue;
			node.orderDate = orderDateValue;
			node.orderTime = orderTimeValue;
			node.endDate = endDateValue;
			node.endTime = endTimeValue;

			if (changeFlag === "X") {
				this.onAutoCheckWhenEdit(node);
			}
			//End begin of onAutoCheckWhenEdit

			jsonmodel.refresh();
			this.closePOItemDialog();

		},

		handleVHItemDesc: function(oControlEvent) {
			var oItemDesc = oControlEvent.getSource();
			var sValue = oControlEvent.getParameter("suggestValue");
			var oView = this.getView().byId("detailPageId");

			/*	if (this.isTablet()) {
					//var rowTS = oItemDesc.getDomRef().getAttribute("data-myrowdata");
					//var selector = "div[data-myrowdata=\"" + rowTS + "\"]";
					oView.scrollToElement(oItemDesc, 0);
					// var oFlex = this.getView().byId("TreeTableMO");
					// oView.scrollToElement(oFlex, 0);
				}*/

			var oBindingInfo = {
				templateShareable: true,
				parameters: {
					custom: {}
				}
			};

			oBindingInfo.parameters.custom.search = sValue;

			if (oItemDesc.getId() === "inputPOSearch") { //Set Filter Value for PO
				var oFilters = [];
				var filterCaseType = sap.ui.getCore().byId("filterCaseType");
				var filterOrderType = sap.ui.getCore().byId("filterOrderType");
				if (filterCaseType.getSelectedKey() !== "") {
					var oFilter1 = new sap.ui.model.Filter("CaseType", 'EQ', filterCaseType.getSelectedKey());
					oFilters.push(oFilter1);
				}

				if (filterOrderType.getSelectedKey() !== "") {
					var oFilter2 = new sap.ui.model.Filter("PorderTypId", 'EQ', filterOrderType.getSelectedKey());
					oFilters.push(oFilter2);
				}

				oBindingInfo.path = "/POHelpNameSet";
				oBindingInfo.template = this.byId("poColumnList");
				oBindingInfo.filters = oFilters;
			} else if (oItemDesc.getId() === "inputCOSearch" || oItemDesc.getId().indexOf("QuickInputCO") > -1) { //Set Filter Value for CO
				var oCOFilters = [];
				var patientObj = this.getModel("jsonmodel").getProperty("/patientDetail");
				var oFilter3 = new sap.ui.model.Filter("Orgpf", 'EQ', patientObj.TREAOU);
				oCOFilters.push(oFilter3);

				oBindingInfo.path = "/ClinicalOrderHelpSet";
				oBindingInfo.template = this.byId("coColumnList");
				oBindingInfo.filters = oCOFilters;
			} else if (oItemDesc.getId() === "inputMOInfSearch") { //For infusion
				oFilters = [];
				var infFilter = new sap.ui.model.Filter("InfusionFlag", sap.ui.model.FilterOperator.EQ, "X");
				oFilters.push(infFilter);
				oBindingInfo.path = "/MOHelpDrugNameSet";
				oBindingInfo.template = sap.ui.getCore().byId("infColumnList");
				oBindingInfo.filters = oFilters;

			} else if (oItemDesc.getId() === "inputMOSearch" || oItemDesc.getId().indexOf("QuickInputMO") > -1) { //Set Filter Value for MO
				var jsonmodel = this.getModel("jsonmodel");
				var patientObj = jsonmodel.getProperty("/patientDetail");
				var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
				var moObject = oItemDesc._getPropertiesToPropagate().oBindingContexts.jsonmodel.getObject();
				var vma = "";
				// if (loggedOnUser.isPhysician === 'X') {
				if (loggedOnUser.isPhysician === 'X' || this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
					vma = loggedOnUser.VMA;
				} else {
					var overideVMA = jsonmodel.getProperty("/overridePhysicianInfo");
					vma = overideVMA.VMA;
				}

				oFilters = [];

				//Use after interim 
				/*var deptOU = new sap.ui.model.Filter("DeptOU", sap.ui.model.FilterOperator.EQ, patientObj.DEPTOU);
				oFilters.push(deptOU);

				var treatOU = new sap.ui.model.Filter("TreatOU", sap.ui.model.FilterOperator.EQ, patientObj.TREAOU);
				oFilters.push(treatOU);

				var physicianId = new sap.ui.model.Filter("PhysicianId", sap.ui.model.FilterOperator.EQ, vma);
				oFilters.push(physicianId);*/

				if (moObject.Purpose === "1" || moObject.Purpose === "3") {
					var oPurposeFilter = new sap.ui.model.Filter("Purpose", sap.ui.model.FilterOperator.EQ, moObject.Purpose);
					oFilters.push(oPurposeFilter);
				}

				oBindingInfo.path = "/MOHelpDrugNameSet";
				oBindingInfo.template = this.byId("moColumnList");
				oBindingInfo.filters = oFilters;
			} else if (oItemDesc.getId().indexOf("QuickInputPO") > -1) {
				oBindingInfo.path = "/POHelpNameSet";
				oBindingInfo.template = this.byId("poColumnList");
			}

			//oItemDesc.bindAggregation("suggestionRows", oBindingInfo);
			/*if (this.isTablet()) {//For iPad
				setTimeout(function() {
					document.activeElement.blur(); //Hide onscreen keyboard
					oItemDesc.bindAggregation("suggestionRows", oBindingInfo);
				}, 150);
			}else
			{*/
			oItemDesc.bindAggregation("suggestionRows", oBindingInfo);
			//}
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
			if (oItemDesc.getId() === "inputMOInfSearch") {

				var oFilters = [];
				var infFilter = new sap.ui.model.Filter("InfusionFlag", sap.ui.model.FilterOperator.EQ, "X");
				oFilters.push(infFilter);

				oBindingInfo.filters = oFilters;
			}

			oItemDesc.bindAggregation("suggestionRows", oBindingInfo);
		},

		handleVHClinicalOrderQuickSelect: function(oControlEvent) {
			var selectedObj = oControlEvent.getParameters().selectedRow.getBindingContext().getObject();
			var currentJsonModel = oControlEvent.getSource()._getPropertiesToPropagate().oBindingContexts.jsonmodel;
			var currentObject = currentJsonModel.getObject();
			var jsonmodel = this.getModel("jsonmodel");
			var patienInfo = jsonmodel.getProperty("/patientInfo");
			var outputMessageArray = jsonmodel.getProperty("/messageList");
			var numberPath = "/tempModel/itemNumberCO";
			var itemNumberCO = "";
			var that = this;

			this.getModel().callFunction("/CheckCODuplicate", {
				method: "GET",
				urlParameters: {
					ServiceCode: selectedObj.Talst,
					ServiceText: selectedObj.Ktext,
					NoDay: "",
					PatientNo: patienInfo.Patnr,
					CaseNo: patienInfo.Falnr
				},
				success: function(oData, response) {
					var warningFlag = "";
					if (oData.results.length > 0) {
						var data = oData.results;
						for (var i = 0; i < data.length; i++) {
							if (data[i].Type === "W") {
								warningFlag = "X";
								var oMsg = {
									group: "CO",
									type: "Warning",
									title: data[i].Message
								};
								outputMessageArray.push(oMsg);
								break;
							}

						}
					}

					var today = new Date();
					today.setHours(0, 0, 0, 0);

					itemNumberCO = jsonmodel.getProperty(numberPath);
					itemNumberCO = itemNumberCO + 1;

					currentObject.itemNo = itemNumberCO;
					currentObject.desc = selectedObj.Ktext;
					currentObject.hierarchy = selectedObj.Hierarchy;
					currentObject.code = selectedObj.Talst;
					currentObject.orderType = selectedObj.Tagru;
					currentObject.orderTypeDesc = selectedObj.Ltext;
					currentObject.orderDate = today;
					currentObject.day = 0;
					currentObject.Cordtypid = selectedObj.Cordtypid;
					currentObject.Orgpf = selectedObj.Orgpf;
					currentObject.Orgfa = selectedObj.Orgfa;
					currentObject.isEnabled = false;
					currentObject.triCBState = "Checked";
					if (warningFlag !== "") {
						currentObject.color = "warning";
					}
					currentObject.createNew = true;

					jsonmodel.setProperty(numberPath, itemNumberCO);
					that.setMessagePopOver(outputMessageArray, that);
					jsonmodel.refresh();
					that.fillBGColor();

				},
				error: function(oError) {
					var error = JSON.parse(oError.responseText).error.message.value;
					that.dialogWarningMessage(error, "Invalid Action", false);
				}
			});

		},

		handleVHPhysicianOrderQuickSelect: function(oControlEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var numberPath = "/tempModel/itemNumberPO";
			var itemNumberPO = "";
			var selectedObj = oControlEvent.getParameters().selectedRow.getBindingContext().getObject();
			var currentJsonModel = oControlEvent.getSource()._getPropertiesToPropagate().oBindingContexts.jsonmodel;
			var currentObject = currentJsonModel.getObject();

			itemNumberPO = jsonmodel.getProperty(numberPath);
			itemNumberPO = itemNumberPO + 1;

			currentObject.itemNo = itemNumberPO;
			currentObject.desc = selectedObj.PorderTxt;
			currentObject.orderType = selectedObj.PorderTypId;
			currentObject.orderTypeDesc = selectedObj.Porder_typ_txt;
			currentObject.caseType = selectedObj.CaseType;
			currentObject.caseTypeDesc = this.formatter.formatCaseTypeDesc(selectedObj.CaseType);
			currentObject.isEnabled = false;
			currentObject.createNew = true;

			jsonmodel.setProperty(numberPath, itemNumberPO);
		},

		handleVHPhysicianOrderSelect: function(oControlEvent) {
			var selectedObj = oControlEvent.getParameters().selectedRow.getBindingContext().getObject();
			sap.ui.getCore().byId("inputPODesc").setValue(selectedObj.PorderTxt);
			sap.ui.getCore().byId("inputPOCaseTypeDesc").setValue(this.formatter.formatCaseTypeDesc(selectedObj.CaseType));
			sap.ui.getCore().byId("inputPOOrderTypeDesc").setValue(selectedObj.Porder_typ_txt);
			sap.ui.getCore().byId("inputPOCaseType").setValue(selectedObj.CaseType);
			sap.ui.getCore().byId("inputPOOrderType").setValue(selectedObj.PorderTypId);
			oControlEvent.getSource().setValue(oControlEvent.getSource().getValue());
		},

		focusNewRow: function(rowTS) {
			setTimeout(function() {
				var selector = "div[data-myrowdata=\"" + rowTS + "\"]";
				$(selector).find('input').focus();
			}, 200);
		},

		setTableVisibleRowCount: function(oTable, node, isReviewMode) {
			if (isReviewMode) {
				oTable.setVisibleRowCount(this.formatter.countTableRowReviewMode(node));
			} else {
				oTable.setVisibleRowCount(this.formatter.countTableRow(node));
			}
		},

		setAllTableVisibleRowCount: function(isReviewMode) {
			var jsonmodel = this.getModel("jsonmodel");
			var rootCO = jsonmodel.getObject("/createModel/rootCO");
			var rootMO = jsonmodel.getObject("/createModel/rootMO");
			var rootPO = jsonmodel.getObject("/createModel/rootPO");
			if (isReviewMode) {
				this.byId("TreeTableCO").setVisibleRowCount(this.formatter.countTableRowReviewMode(rootCO));
				this.byId("TreeTableMO").setVisibleRowCount(this.formatter.countTableRowReviewMode(rootMO));
				this.byId("TreeTablePO").setVisibleRowCount(this.formatter.countTableRowReviewMode(rootPO));
			} else {
				this.byId("TreeTableCO").setVisibleRowCount(this.formatter.countTableRow(rootCO));
				this.byId("TreeTableMO").setVisibleRowCount(this.formatter.countTableRow(rootMO));
				this.byId("TreeTablePO").setVisibleRowCount(this.formatter.countTableRow(rootPO));
			}
		},

		onCOAddItem: function(oControlEvent) {
			this.saveSelectedData(oControlEvent);
			var jsonmodel = this.getModel("jsonmodel");
			var node = jsonmodel.getObject(this.savedPath);
			var rootNode = jsonmodel.getObject("/createModel/rootCO");
			if (node === undefined || node === null) {
				this.dialogWarningMessage("Please select Standing Order first", "Invalid Action", false);
				return;
			}

			var rowTS = new Date().getTime() + "";
			var coItemObject = {
				isFolder: false,
				folderId: node.folderId ? node.folderId : "",
				code: "",
				desc: "",
				hierarchy: "",
				orderType: "",
				qty: "1",
				day: "1",
				Cordtypid: "",
				Orgpf: "",
				Orgfa: "",
				continuous: false,
				mandatory: false,
				comment: "",
				isActive: true,
				triCBState: "Checked",
				IsNew: true,
				isEnabled: true,
				createNew: true,
				rowTS: rowTS
			};

			if (node.cardinality === "S") {
				for (var i = 0; i < node.children.length; i++) {
					node.children[i].triCBState = "Unchecked";
				}
			}

			//Add to node
			node.children.push(coItemObject);
			jsonmodel.refresh();
			var isReviewMode = false;
			if (this.getView().getViewName() === "com.siph.orderset.entry.view.ReviewOrder") {
				this.byId("TreeTableCO").getBinding("rows").filter(this.oReviewFilter);
				isReviewMode = true;
			}
			this.attachTableScrollEventToSetColor();

			var rowIndex = this.getRowIndexToSetFirstVisible(this.savedPath, this.savedRowIndex, node);

			/*var that = this;
			setTimeout(function() {
				$("input[id*='QuickInput']").attr('autocomplete', 'off');
			}, 500);*/
			this.onFirstVisibleRowChanged();
			this.setTableVisibleRowCount(this.savedTableObject, rootNode, isReviewMode);
			this.focusNewRow(rowTS);

		},

		onPOAddItem: function(oControlEvent) {
			this.saveSelectedData(oControlEvent);
			var jsonmodel = this.getModel("jsonmodel");
			var node = jsonmodel.getObject(this.savedPath);
			var rootNode = jsonmodel.getObject("/createModel/rootPO");
			if (node === undefined || node === null) {
				this.dialogWarningMessage("Please select Standing Order first", "Invalid Action", false);
				return;
			}

			var today = new Date();
			//today.setHours(0, 0, 0, 0);

			var numberPath = "/tempModel/itemNumberPO";
			var itemNumberPO = jsonmodel.getProperty(numberPath);
			itemNumberPO = itemNumberPO + 1;
			jsonmodel.setProperty(numberPath, itemNumberPO);

			var rowTS = new Date().getTime() + "";
			var poItemObject = {
				isFolder: false,
				folderId: node.folderId ? node.folderId : "",
				orderType: "99",
				orderTypeDesc: "Other",
				caseType: "3",
				caseTypeDesc: this.formatter.formatCaseTypeDesc("3"),
				desc: "",
				orderStatus: "REL",
				orderTo: "NURS",
				orderToDesc: "Nursing",
				continuous: oControlEvent.getParameters().id.indexOf("OneDay") > -1 ? false : true,
				mandatory: false,
				comment: "",
				isActive: true,
				triCBState: "Checked",
				IsNew: true,
				isEnabled: true,
				createNew: true,
				itemNo: itemNumberPO,
				rowTS: rowTS,
				priority: 0,
				duration: oControlEvent.getParameters().id.indexOf("OneDay") > -1 ? "1" : "",
				orderDate: today,
				orderTime: this.formatter.formatTimeObjToStrNoSecond(today.getTime(), false),
				endDate: "",
				endTime: ""
			};

			if (node.cardinality === "S") {
				for (var i = 0; i < node.children.length; i++) {
					node.children[i].triCBState = "Unchecked";
				}
			}

			//Add to node
			node.children.push(poItemObject);
			jsonmodel.refresh();
			var isReviewMode = false;
			if (this.getView().getViewName() === "com.siph.orderset.entry.view.ReviewOrder") {
				this.byId("TreeTablePO").getBinding("rows").filter(this.oReviewFilter);
				isReviewMode = true;
			}
			this.attachTableScrollEventToSetColor();

			var rowIndex = this.getRowIndexToSetFirstVisible(this.savedPath, this.savedRowIndex, node);

			var that = this;
			setTimeout(function() {
				$("input[id*='QuickInput']").attr('autocomplete', 'off');
			}, 500);
			this.onFirstVisibleRowChanged();
			this.setTableVisibleRowCount(this.savedTableObject, rootNode, isReviewMode);
			this.focusNewRow(rowTS);

		},

		onMOAddItemIPD: function(oControlEvent) {
			this.onMOAddItem(oControlEvent, "IPD");
		},
		onMOAddItemOPD: function(oControlEvent) {
			this.onMOAddItem(oControlEvent, "OPD");
		},
		onMOAddItemFolder: function(oControlEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			if (jsonmodel.getProperty("/patientDetail/OUTYPE") === "2") {
				this.onMOAddItem(oControlEvent, "FOLDER_OPD");
			} else {
				this.onMOAddItem(oControlEvent);
			}
		},

		onMOAddItem: function(oControlEvent, medType) {
			this.saveSelectedData(oControlEvent);
			var jsonmodel = this.getModel("jsonmodel");
			var node = jsonmodel.getObject(this.savedPath);
			var rootNode = jsonmodel.getObject("/createModel/rootMO");
			if (node === undefined || node === null) {
				this.dialogWarningMessage("Please select Standing Order first", "Invalid Action", false);
				return;
			}

			var today = new Date();
			today.setHours(0, 0, 0, 0);
			var numberPath = "/tempModel/itemNumberMO";
			var itemNumberMO = jsonmodel.getProperty(numberPath);
			itemNumberMO = itemNumberMO + 1;

			var rowTS = new Date().getTime() + "";
			var moItemObject = {
				isFolder: false,
				folderId: node.folderId ? node.folderId : "",
				ItemNo: itemNumberMO,
				Drugid: "",
				DrugCat: "",
				DrugName: "",
				DosageForm: "",
				ContinuousOrd: false,
				SolutionFlag: "",
				ItemStatus: true,
				Motx: "",
				Motype: "",
				Motypid: "",
				Moprint: "",
				Compound: false,
				Moprn: "",
				Prncstx: "",
				Dose: "",
				DoseUnit: "",
				DoseUnitDesc: "",
				DoseUnitList: "",
				Route: "",
				Aprouid: "",
				// Localization: "",
				Locdesc: "",
				Locid: "",
				CycleCode: "",
				CycleText: "",
				Ordur: "",
				Orduru: "",
				Dispquan: "",
				Dispquanu: "",
				Mostx: "",
				DurstrOut: "",
				Durstru: "",
				Calcdur: "",
				Calcduru: "",
				Meal: "",
				Mon: false,
				Tue: false,
				Wed: false,
				Thu: false,
				Fri: false,
				Sat: false,
				Sun: false,
				DateTo: null,
				TimeTo: "PT00H00M00S",
				isActive: true,
				triCBState: "Checked",
				IsNew: true,
				isEnabled: true,
				createNew: true,
				rowTS: rowTS,
				Purpose: "",
				BolusDose: false,
				SaveToJSON: false
			};

			if (medType === "OPD") {
				//moItemObject.Purpose = "2";
				moItemObject.Purpose = "1";
			} else if (medType === "IPD") {
				//	moItemObject.Purpose = "1";
				moItemObject.Purpose = "3";
			} else if (medType === "FOLDER_OPD") {
				//	moItemObject.Purpose = "2";
				//moItemObject.Purpose = "1";
				moItemObject.Purpose = "";
			} else if (medType === undefined) { //pressed from add med in IPD
				moItemObject.Purpose = "3";
			}

			if (node.cardinality === "S") {
				for (var i = 0; i < node.children.length; i++) {
					node.children[i].triCBState = "Unchecked";
				}
			}

			//Add to node
			node.children.push(moItemObject);
			jsonmodel.refresh();
			var isReviewMode = false;
			if (this.getView().getViewName() === "com.siph.orderset.entry.view.ReviewOrder") {
				this.byId("TreeTableMO").getBinding("rows").filter(this.oReviewFilter);
				isReviewMode = true;
			}
			this.attachTableScrollEventToSetColor();

			var rowIndex = this.getRowIndexToSetFirstVisible(this.savedPath, this.savedRowIndex, node);

			setTimeout(function() {
				$("input[id*='QuickInput']").attr('autocomplete', 'off');
			}, 500);
			this.onFirstVisibleRowChanged();
			this.setTableVisibleRowCount(this.savedTableObject, rootNode, isReviewMode);
			this.focusNewRow(rowTS);
		},

		onClearCOItem: function(oControlEvent) {
			var currentJsonModel = oControlEvent.getSource()._getPropertiesToPropagate().oBindingContexts.jsonmodel;
			var currentObject = currentJsonModel.getObject();
			var size = oControlEvent.getSource().getParent().getAggregation("items").length - 2;
			var item = oControlEvent.getSource().getParent().getAggregation("items");

			if (currentObject.desc !== "") {

				var dialog = new Dialog({
					title: 'Warning',
					type: 'Message',
					content: new Text({
						text: 'Do you want to clear this item?'
					}),
					beginButton: new Button({
						text: 'Confirm',
						press: function() {

							currentObject.desc = "";
							currentObject.hierarchy = "";
							currentObject.code = "";
							currentObject.orderType = "";
							currentObject.isEnabled = true;

							item[size].setValue("");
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

			} else {
				currentObject.desc = "";
				currentObject.hierarchy = "";
				currentObject.code = "";
				currentObject.orderType = "";
				currentObject.isEnabled = true;
				item[size].setValue("");
			}

		},

		onClearPOItem: function(oControlEvent) {
			var currentJsonModel = oControlEvent.getSource()._getPropertiesToPropagate().oBindingContexts.jsonmodel;
			var currentObject = currentJsonModel.getObject();
			var size = oControlEvent.getSource().getParent().getAggregation("items").length - 2;
			var item = oControlEvent.getSource().getParent().getAggregation("items");

			if (currentObject.desc !== "") {
				var dialog = new Dialog({
					title: 'Warning',
					type: 'Message',
					content: new Text({
						text: 'Do you want to delete this item?'
					}),
					beginButton: new Button({
						text: 'Confirm',
						press: function() {
							currentObject.desc = "";
							currentObject.orderType = "";
							currentObject.orderTypeDesc = "";
							currentObject.caseType = "";
							currentObject.caseTypeDesc = "";
							currentObject.isEnabled = true;

							item[size].setValue("");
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
			} else {
				currentObject.desc = "";
				currentObject.orderType = "";
				currentObject.orderTypeDesc = "";
				currentObject.caseType = "";
				currentObject.caseTypeDesc = "";
				currentObject.isEnabled = true;

				item[size].setValue("");
			}

		},

		onClearMOItem: function(oControlEvent) {
			var currentJsonModel = oControlEvent.getSource()._getPropertiesToPropagate().oBindingContexts.jsonmodel;
			var currentObject = currentJsonModel.getObject();
			var size = oControlEvent.getSource().getParent().getAggregation("items").length - 2;
			var item = oControlEvent.getSource().getParent().getAggregation("items");
			var jsonmodel = this.getModel("jsonmodel");
			var that = this;

			if (currentObject.desc !== "" ||
				currentObject.Motx !== "") {

				var dialog = new Dialog({
					title: 'Warning',
					type: 'Message',
					content: new Text({
						text: 'Do you want to clear this item?'
					}),
					beginButton: new Button({
						text: 'Confirm',
						press: function() {

							currentObject.BaseUnit = "";
							currentObject.Disppkg = "";

							currentObject.desc = "";
							currentObject.isEnabled = true;

							currentObject.isFolder = false;
							currentObject.Drugid = "";
							currentObject.DrugCat = "";
							currentObject.DosageForm = "";
							currentObject.ContinuousOrd = false;
							currentObject.SolutionFlag = false;
							currentObject.Motx = "";
							currentObject.Motype = "";
							currentObject.Motypid = "";
							currentObject.Moprint = "";
							currentObject.Compound = false;
							currentObject.Moprn = false;
							currentObject.Prncstx = "";
							currentObject.Dose = "";
							currentObject.DoseUnit = "";
							currentObject.DoseUnitDesc = "";
							currentObject.DoseUnitList = "";
							currentObject.Route = "";
							currentObject.Aprouid = "";
							// currentObject.Localization = "";
							currentObject.Locdesc = "";
							currentObject.Locid = "";
							currentObject.CycleCode = "";
							currentObject.CycleText = "";
							currentObject.Ordur = "";
							currentObject.Orduru = "";
							currentObject.DateFrom = null;
							currentObject.TimeFrom = "";
							currentObject.DateTo = null;
							currentObject.TimeTo = "";
							currentObject.Dispquan = "";
							currentObject.Dispquanu = "";
							currentObject.Mostx = "";
							currentObject.DurstrOut = "";
							currentObject.Durstru = "";
							currentObject.Calcdur = "";
							currentObject.Calcduru = "";
							currentObject.Meal = "";
							currentObject.Mon = false;
							currentObject.Tue = false;
							currentObject.Wed = false;
							currentObject.Thu = false;
							currentObject.Fri = false;
							currentObject.Sat = false;
							currentObject.Sun = false;
							currentObject.Indisdos = "";
							currentObject.Disppk = "";
							currentObject.descrTextDose = "";
							currentObject.descrText = "";
							currentObject.Purpose = "";
							currentObject.SaveToJSON = false;

							var path = "/createModel/infusion";
							var infData = jsonmodel.getProperty(path);
							var infDataTemp = infData;
							for (var i = infData.length - 1; i > -1; i--) {
								if (parseInt(infData[i].ItemNo) === parseInt(currentObject.ItemNo)) {
									infDataTemp.splice(i, 1);
								}
							}
							jsonmodel.setProperty(path, infDataTemp);

							item[size].setValue("");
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
			} else {
				currentObject.desc = "";
				currentObject.isEnabled = true;
				item[size].setValue("");
				dialog.close();
			}
		},

		onSegmentSelect: function(oControlEvent) {
			var oView = this.getView().byId("detailPageId");
			var key = oControlEvent.getSource().getId();
			key = key.substring(key.lastIndexOf("segment") + 7);
			if (key === "TOP") {
				oView.scrollTo(0, 2);
			} else {
				var path = "TreeTable" + key;
				var panelPath = key + "Panel";
				var oTable = this.getView().byId(path);
				//oTable.focus();
				this.getView().byId(panelPath).setExpanded(true);
				oView.scrollToElement(oTable, 500);
			}
		},

		getDrugDetailForEdit: function(drugId, currentObject) {
			var that = this;
			var jsonmodel = this.getModel("jsonmodel");
			var oDataModel = this.getModel();
			var readPath = "/DrugInfoSet(Drugid='" + drugId + "')/";

			var patientObj = jsonmodel.getProperty("/patientDetail");
			// var filterStr = "Drugid eq '" + drugId + "' and Bewty eq '" + patientObj.BEWTY + "'"; // Old Logic
			// Start Add New Logic
			var TP_ID = (currentObject.TP_ID) ? currentObject.TP_ID : "";
			var TP_group_id = (currentObject.TP_group_id) ? currentObject.TP_group_id : "";
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			var vma = "";
			// if (loggedOnUser.isPhysician === 'X') {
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

			var filterStr = "Patnr eq '" + patientObj.PATNR + "' and DeptOU eq '" + patientObj.DEPTOU + "' and TreatOU eq '" + patientObj.TREAOU +
				"' and Einri eq '" + patientObj.EINRI + "' and Falar eq '" + patientObj.FALAR + "' and Falnr eq '" + patientObj.FALNR +
				"' and Movement eq '" + patientObj.MOVEMENT +
				"' and Bewty eq '" + patientObj.BEWTY + "' and PhysicianId eq '" + vma + "' and TP_ID eq '" + TP_ID + "' and TP_group_id eq '" +
				TP_group_id + "' and Purpose eq '" + Purpose + "'";
			// End Add New Logic
			oDataModel.read(readPath, {
				urlParameters: {
					"$expand": "DosageUnitSet,InfusionDoseUnitSet,InfusionFRateDurUnitSet,InfusionFRateADRateSet,InfusionItemSet,StdOrdMOSet",
					"$filter": filterStr
				},
				success: function(oData, response) {

					//Set Flow Rate
					var pathFRateDurUnit = "/tempModel/flowrateDurUnit";
					jsonmodel.setProperty(pathFRateDurUnit, oData.InfusionFRateDurUnitSet.results);

					var pathFRateADRate = "/tempModel/flowrateADRate";
					jsonmodel.setProperty(pathFRateADRate, oData.InfusionFRateADRateSet.results);

					var pathDose = "/tempModel/dosageUnit";

					currentObject.BaseUnit = oData.BaseUnit;

					//Disable Fields
					if (oData.Indisdos === "X") {
						jsonmodel.setProperty(pathDose, "");
						sap.ui.getCore().byId("inputMODosage").setEnabled(false);
						sap.ui.getCore().byId("inputMODosageUnit").setEnabled(false);
						sap.ui.getCore().byId("inputMOIssue").setEnabled(true);
						sap.ui.getCore().byId("labelMOIssue").setRequired(true);
						sap.ui.getCore().byId("indisdos").setValue("X");

					} else {

						jsonmodel.setProperty(pathDose, oData.DosageUnitSet.results);

						if (oData.Strgthdos === "1" ||
							oData.Strgthdos === "2" ||
							oData.Strgthdos === "3") {
							sap.ui.getCore().byId("inputMODosageUnit").setEnabled(false);
						} else {
							sap.ui.getCore().byId("inputMODosageUnit").setEnabled(true);
						}

						sap.ui.getCore().byId("inputMODosage").setEnabled(true);
						sap.ui.getCore().byId("inputMODosageUnit").setEnabled(true);

						if (currentObject.Motypid === "40" ||
							currentObject.Motypid === "45" ||
							currentObject.Motypid === "60") {
							sap.ui.getCore().byId("inputMOIssue").setEnabled(false);
						} else if (currentObject.Motypid === "70" ||
							currentObject.Motypid === "80") {
							if (oData.DispPackage !== "") {
								sap.ui.getCore().byId("inputMOIssue").setEnabled(true);
								sap.ui.getCore().byId("labelMOIssue").setRequired(true);
							} else {
								sap.ui.getCore().byId("inputMOIssue").setEnabled(false);
								sap.ui.getCore().byId("inputMOIssueUnit").setValue("");
							}
						}

					}

					//jsonmodel.refresh();
					that.setAppNotBusy();
					that._oMOItemDialog.open();
					that.setMOEditItemFields();
				},
				error: function(oError) {
					// that.debugJSONObject(oError);
				}
			});

		},

		getDrugDetailForQuickSelect: function(selectedObj, currentObject) {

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
			// if (loggedOnUser.isPhysician === 'X') {
			if (loggedOnUser.isPhysician === 'X' || this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
				vma = loggedOnUser.VMA;
			} else {
				var overideVMA = jsonmodel.getProperty("/overridePhysicianInfo");
				vma = overideVMA.VMA;
			}

			var caseType = patientObj.FALAR;

			//Infusion
			var infModelPath = "/createModel/infusion";
			var infModel = jsonmodel.getProperty(infModelPath);

			var filterStr = "Patnr eq '" + patientObj.PATNR + "' and DeptOU eq '" + patientObj.DEPTOU + "' and TreatOU eq '" + patientObj.TREAOU +
				"' and Einri eq '" + patientObj.EINRI + "' and Falar eq '" + patientObj.FALAR + "' and Falnr eq '" + patientObj.FALNR +
				"' and Movement eq '" + patientObj.MOVEMENT +
				"' and Bewty eq '" + patientObj.BEWTY + "' and PhysicianId eq '" + vma + "' and TP_ID eq '" + TP_ID + "' and TP_group_id eq '" +
				TP_group_id + "' and Purpose eq '" + currentObject.Purpose + "'";

			oDataModel.read(readPath, {
				urlParameters: {
					"$expand": "DosageUnitSet,InfusionDoseUnitSet,InfusionFRateDurUnitSet,InfusionFRateADRateSet,InfusionItemSet,StdOrdMOSet",
					"$filter": filterStr
				},
				success: function(oData, response) {

					var itemNo = jsonmodel.getProperty("/tempModel/itemNumberMO") + 1;

					currentObject.createNew = true;
					currentObject.CaseType = caseType;
					currentObject.ItemNo = itemNo;
					currentObject.Motx = drugDesc;
					currentObject.DrugName = drugName;
					currentObject.Drugid = drugId;
					currentObject.Motypid = oData.Motype;
					if (currentObject.Purpose === "3") //IPD  1
					{
						currentObject.Motypid = "70"; //INPATIENT
					} else if (currentObject.Purpose === "1") //OPD  2
					{
						currentObject.Motypid = "40"; //DISPENSING
					} else if (currentObject.Purpose === "") {
						currentObject.Purpose = "3"; //In case add in folder, set default Purpose with IPD
					}
					currentObject.DrugCat = oData.Medgroup;
					currentObject.DosageForm = oData.Phform;
					currentObject.Indisdos = oData.Indisdos;
					currentObject.Disppkg = oData.DispPackage;
					currentObject.BaseUnit = oData.BaseUnit;
					currentObject.Dose = that.formatter.removeInsignificantZero(oData.Quan);
					currentObject.DoseUnit = oData.Unit;
					currentObject.Calcdur = "1";
					currentObject.Calcduru = "STD"; //HR
					currentObject.Durstru = oData.BaseUnit;

					//Disable Fields
					if (oData.Indisdos === "X") {
						if (oData.Pkgunit !== "") {
							currentObject.Dispquanu = oData.Pkgunit;
						} else {
							currentObject.Dispquanu = oData.Dispquanu;
						}
					}

					if (TP_ID !== "") {
						currentObject = that.setDataFromTemplate(oData, currentObject, that, itemNo);
					} else {

						//	currentObject.Route = oData.Aprou; //Template
						currentObject.Aprouid = oData.Aprouteid;

						currentObject.DateFrom = ""; //Template + DateTo
						currentObject.TimeFrom = ""; //Template + TimeTo

						/*} else {
							currentObject.DoseUnit = oData.Unit;
						}*/

						for (var i = 0; i < oData.DosageUnitSet.results.length; i++) {
							if (oData.DosageUnitSet.results[i].Unit === oData.Unit) {
								currentObject.DoseUnitDesc = oData.DosageUnitSet.results[i].UnitComp;
								break;
							}
						}

						//Default flow rate for new creation drug
						currentObject.Dispquan = "";
						currentObject.Dispquanu = oData.Dispquanu;

						//Determine Infusion
						if (that.formatter.isInfusionDrug(oData.Medgroup)) {
							var infusion = {};
							infusion.ItemNo = itemNo;
							infusion.InfSeqNo = "1";
							infusion.Drugid = drugId;
							infusion.Motx = drugDesc;
							infusion.Drugtyp = "2";
							infusion.Recquan = currentObject.Dose;
							infusion.Recquanu = oData.Unit;
							infusion.FinalDose = oData.FinalDose;
							infusion.FinalDoseu = oData.FinalDoseu;
							infusion.UOMSelectedKey = oData.BaseUnit;
							infusion.UOMList = oData.InfusionDoseUnitSet.results;

							for (var i = 0; i < oData.DosageUnitSet.results.length; i++) {
								if (oData.DosageUnitSet.results[i].Unit === infusion.UOMSelectedKey) {
									infusion.Recquan = that.formatter.removeInsignificantZero(oData.DosageUnitSet.results[i].Quant);
									break;
								}
							}

							infModel.push(infusion);
							jsonmodel.setProperty(infModelPath, infModel);
						}
					}

					jsonmodel.setProperty("/tempModel/itemNumberMO", itemNo);
					//Set Flow Rate
					var pathFRateDurUnit = "/tempModel/flowrateDurUnit";
					jsonmodel.setProperty(pathFRateDurUnit, oData.InfusionFRateDurUnitSet.results);

					var pathFRateADRate = "/tempModel/flowrateADRate";
					jsonmodel.setProperty(pathFRateADRate, oData.InfusionFRateADRateSet.results);

					var pathDose = "/tempModel/dosageUnit";

					//Disable Fields
					if (oData.Indisdos === "X") {
						jsonmodel.setProperty(pathDose, "");
						sap.ui.getCore().byId("inputMODosage").setEnabled(false);
						sap.ui.getCore().byId("inputMODosageUnit").setEnabled(false);
						sap.ui.getCore().byId("inputMOIssue").setEnabled(true);
						sap.ui.getCore().byId("labelMOIssue").setRequired(true);
						sap.ui.getCore().byId("indisdos").setValue("X");

					} else {

						jsonmodel.setProperty(pathDose, oData.DosageUnitSet.results);

						sap.ui.getCore().byId("inputMODosage").setEnabled(true);
						sap.ui.getCore().byId("inputMODosageUnit").setEnabled(true);

						if (oData.Strgthdos === "1" ||
							oData.Strgthdos === "2" ||
							oData.Strgthdos === "3") {
							sap.ui.getCore().byId("inputMODosageUnit").setEnabled(false);
						} else {
							sap.ui.getCore().byId("inputMODosageUnit").setEnabled(true);
						}

						if (currentObject.Motypid === "40" ||
							currentObject.Motypid === "45" ||
							currentObject.Motypid === "60") {
							sap.ui.getCore().byId("inputMOIssue").setEnabled(false);
						} else if (currentObject.Motypid === "70" ||
							currentObject.Motypid === "80") {
							if (oData.DispPackage !== "") {
								sap.ui.getCore().byId("inputMOIssue").setEnabled(true);
								sap.ui.getCore().byId("labelMOIssue").setRequired(true);
							} else {
								sap.ui.getCore().byId("inputMOIssue").setEnabled(false);
								sap.ui.getCore().byId("inputMOIssueUnit").setValue("");
							}
							if (currentObject.Motypid === "80") {
								sap.ui.getCore().byId("inputMO3008").setEnabled(true);
							}
						}

					}

					//Set STAT for add OPD med to IPD case
					if (currentObject.Purpose === "1" && currentObject.CaseType === "1") {
						var MOObject = oData.StdOrdMOSet.results[0];
						currentObject.Moprint = MOObject.Moprint;
						currentObject.Ordur = MOObject.Ordur;
						currentObject.Orduru = MOObject.Orduru;
						currentObject.Moprn = false;
						currentObject.ContinuousOrd = false;
						currentObject.CycleCode = MOObject.CycleCode;
						currentObject.CycleText = MOObject.CycleText;
						currentObject.Mon = that.formatter.convertABAPFlagToBoolean(MOObject.Mon);
						currentObject.Tue = that.formatter.convertABAPFlagToBoolean(MOObject.Tue);
						currentObject.Wed = that.formatter.convertABAPFlagToBoolean(MOObject.Wed);
						currentObject.Thu = that.formatter.convertABAPFlagToBoolean(MOObject.Thu);
						currentObject.Fri = that.formatter.convertABAPFlagToBoolean(MOObject.Fri);
						currentObject.Sat = that.formatter.convertABAPFlagToBoolean(MOObject.Sat);
						currentObject.Sun = that.formatter.convertABAPFlagToBoolean(MOObject.Sun);
					}

					that.setAppNotBusy();
					that._oMOItemDialog.open();
					that.setMOEditItemFields();

				},
				error: function(oError) {
					// that.debugJSONObject(oError);
				}
			});

		},
		checkDuration: function(currentObject) {
			switch (currentObject.Orduru) {
				case 'S':
					if (currentObject.Ordur > 86400) {
						currentObject.ContinuousOrd = true;
					}
					break;
				case 'MIN':
					if (currentObject.Ordur > 1440) {
						currentObject.ContinuousOrd = true;
					}
					break;
				case 'STD':
					if (currentObject.Ordur > 24) {
						currentObject.ContinuousOrd = true;
					}
					break;
				case 'TAG':
					if (currentObject.Ordur > 1) {
						currentObject.ContinuousOrd = true;
					} else {
						currentObject.ContinuousOrd = false;
					}
					break;
				case 'DOS':
					currentObject.ContinuousOrd = false;
					break;
				default:
					currentObject.ContinuousOrd = true;
			}

		},

		setDataFromTemplate: function(oData, currentObject, that, itemNo) {

			var jsonmodel = this.getModel("jsonmodel");
			var infModelPath = "/createModel/infusion";
			var infModel = jsonmodel.getProperty(infModelPath);

			var template = oData.StdOrdMOSet.results[0];
			var infusionItem = oData.InfusionItemSet.results;

			currentObject.Aprouid = template.Aprouid;
			currentObject.DateFrom = (template.AdminStartDate === null ? null : template.AdminStartDate);
			currentObject.TimeFrom = that.formatter.formatTimeObjToStr(template.AdminStartTime.ms);
			currentObject.DateTo = (template.AdminEndDate === null ? null : template.AdminEndDate);
			currentObject.TimeTo = that.formatter.formatTimeObjToStr(template.AdminStartTime.ms);
			currentObject.Moprint = template.Moprint;
			currentObject.Moprn = that.formatter.convertABAPFlagToBoolean(template.Moprn);
			currentObject.Prncstx = template.Prncstx;
			currentObject.Locid = template.Locid;
			currentObject.CycleCode = template.CycleCode;
			currentObject.CycleText = template.CycleText;
			currentObject.Ordur = that.formatter.removeInsignificantZero(template.Ordur);
			currentObject.Orduru = currentObject.Ordur === "" ? "" : template.Orduru;
			currentObject.Dose = that.formatter.removeInsignificantZero(template.Dose);
			currentObject.DoseUnit = template.DoseUnit;

			if (infusionItem.length < 2) {
				currentObject.Dispquan = that.formatter.removeInsignificantZero(template.Dispquan);
				currentObject.Dispquanu = template.Dispquanu === "" ? currentObject.Dispquanu : template.Dispquanu;
			}
			currentObject.Mostx = template.Mostx;
			currentObject.DurstrOut = that.formatter.removeInsignificantZero(template.DurstrOut);
			currentObject.Durstru = template.Durstru === "" ? currentObject.Durstru : template.Durstru;
			currentObject.Calcdur = that.formatter.removeInsignificantZero(template.Calcdur) === "" ? currentObject.Calcdur : template.Calcdur;
			currentObject.Calcduru = template.Calcduru === "" ? currentObject.Calcduru : template.Calcduru;
			currentObject.Mon = that.formatter.convertABAPFlagToBoolean(template.Mon);
			currentObject.Tue = that.formatter.convertABAPFlagToBoolean(template.Tue);
			currentObject.Wed = that.formatter.convertABAPFlagToBoolean(template.Wed);
			currentObject.Thu = that.formatter.convertABAPFlagToBoolean(template.Thu);
			currentObject.Fri = that.formatter.convertABAPFlagToBoolean(template.Fri);
			currentObject.Sat = that.formatter.convertABAPFlagToBoolean(template.Sat);
			currentObject.Sun = that.formatter.convertABAPFlagToBoolean(template.Sun);

			for (var i = 0; i < oData.DosageUnitSet.results.length; i++) {
				if (oData.DosageUnitSet.results[i].Unit === currentObject.DoseUnit) {
					currentObject.DoseUnitDesc = oData.DosageUnitSet.results[i].UnitComp;
					break;
				}
			}

			//Determine Infusion
			if (that.formatter.isInfusionDrug(oData.Medgroup)) {

				for (var i = 0; i < infusionItem.length; i++) {
					var infusion = {};
					infusion.ItemNo = itemNo;
					infusion.InfSeqNo = i + 1 + "";
					infusion.Drugid = infusionItem[i].Drugid;
					infusion.Motx = infusionItem[i].Motx;
					infusion.Drugtyp = infusionItem[i].Drugtyp;
					infusion.Recquan = infusionItem[i].Recquan;
					infusion.Recquanu = infusionItem[i].Recquanu;
					infusion.FinalDose = infusionItem[i].FinalDose;
					infusion.FinalDoseu = infusionItem[i].FinalDoseu;
					infusion.UOMSelectedKey = infusionItem[i].Recquanu;
					infusion.UOMList = [];

					var infDose = oData.InfusionDoseUnitSet.results;
					for (var j = 0; j < infDose.length; j++) {
						if (infusion.Drugid === infDose[j].Drugid) {
							infusion.UOMList.push(infDose[j]);
						}
					}

					infModel.push(infusion);
				}
			}

			jsonmodel.setProperty(infModelPath, infModel);

			return currentObject;
		},

		getDrugDetailForDisplay: function(drugId, drugDesc) {

			var that = this;
			var oDataModel = this.getModel();
			var readPath = "/DrugInfoSet(Drugid='" + drugId + "')/";

			oDataModel.read(readPath, {
				urlParameters: {
					"$expand": "DosageUnitSet,InfusionDoseUnitSet,InfusionFRateDurUnitSet,InfusionFRateADRateSet,InfusionItemSet"
				},
				success: function(oData, response) {
					var jsonmodel = that.getModel("jsonmodel");

					sap.ui.getCore().byId("inputMODrugCat").setValue(oData.Medgroup);
					sap.ui.getCore().byId("inputMODosageForm").setValue(oData.Phform);

					var pathDose = "/tempModel/dosageUnit";
					jsonmodel.setProperty(pathDose, oData.DosageUnitSet.results);

					var pathFRateDurUnit = "/tempModel/flowrateDurUnit";
					jsonmodel.setProperty(pathFRateDurUnit, oData.InfusionFRateDurUnitSet.results);

					var pathFRateADRate = "/tempModel/flowrateADRate";
					jsonmodel.setProperty(pathFRateADRate, oData.InfusionFRateADRateSet.results);

					that.setAppNotBusy();
					that._oMOItemDialog.open();
					that.setMOEditItemFields();
				},
				error: function(oError) {
					// that.debugJSONObject(oError);
				}
			});

		},

		handleVHInfOrderSelect: function(oControlEvent) {
			var that = this;
			var jsonmodel = that.getModel("jsonmodel");
			var pathInf = "/tempModel/infusion";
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

			var filterStr = "Patnr eq '" + patientObj.PATNR + "' and DeptOU eq '" + patientObj.DEPTOU + "' and TreatOU eq '" + patientObj.TREAOU +
				"' and Einri eq '" + patientObj.EINRI + "' and Falnr eq '" + patientObj.FALNR + "' and Movement eq '" + patientObj.MOVEMENT +
				"' and Bewty eq '" + patientObj.BEWTY + "' and PhysicianId eq '" + vma + "' and InfusionFlag eq 'X'";

			oDataModel.read(readPath, {
				urlParameters: {
					"$expand": "DosageUnitSet,InfusionDoseUnitSet,InfusionFRateDurUnitSet,InfusionFRateADRateSet,InfusionItemSet,InfusionItemSet,StdOrdMOSet",
					"$filter": filterStr
				},
				success: function(oData, response) {
					for (var i = 0; i < infObj.length; i++) {
						if (infObj[i].solution === "true") {
							infObj[i].solution = "false";
						}
					}

					var inf = {};
					inf.solution = "true";
					inf.activeIngre = "false";
					inf.drugID = oData.Drugid;
					inf.drugdesc = oData.Descrlt;
					inf.UOMList = oData.InfusionDoseUnitSet.results;
					inf.recipeQuan = that.formatter.removeInsignificantZero(oData.Quan);
					inf.UOMSelectedKey = oData.BaseUnit;
					inf.finalDose = that.formatter.removeInsignificantZero(oData.FinalDose);
					inf.finalDoseUnit = oData.FinalDoseu;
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
				}
			});

		},

		clearAllMOFields: function() {

			sap.ui.getCore().byId("inputOrderType").setSelectedKey("");
			sap.ui.getCore().byId("inputMO3008").setSelected(false);
			sap.ui.getCore().byId("inputPriority").setState(false);
			sap.ui.getCore().byId("inputAdminRoute").setSelectedKey("");
			sap.ui.getCore().byId("inputMODosage").setValue("");
			sap.ui.getCore().byId("inputMODosageUnit").setSelectedKey("");
			sap.ui.getCore().byId("inputMODosageUnitInf").setValue("");
			sap.ui.getCore().byId("inputMOCycle").setSelectedKey("");
			sap.ui.getCore().byId("inputMOCycleText").setValue("");
			sap.ui.getCore().byId("inputMOIssue").setValue("");
			sap.ui.getCore().byId("inputMOIssueUnit").setValue("");
			sap.ui.getCore().byId("inputMOLocal").setSelectedKey("");
			sap.ui.getCore().byId("inputMOPRN").setSelected(false);
			sap.ui.getCore().byId("inputMODur").setValue("");
			sap.ui.getCore().byId("inputMODurUnit").setSelectedKey("");
			sap.ui.getCore().byId("inputMOCheckCon").setValue("");
			sap.ui.getCore().byId("labelMOCheckCon").setRequired(false);
			sap.ui.getCore().byId("inputMOComment").setValue("");
			sap.ui.getCore().byId("inputMOCon").setSelected(false);
			sap.ui.getCore().byId("inputMOOneDay").setSelected(true);
			sap.ui.getCore().byId("inputMOFlowDosage").setValue("");
			sap.ui.getCore().byId("inputMOFlowDur").setValue("");
			sap.ui.getCore().byId("inputMOMeal").setSelectedKey("");
			sap.ui.getCore().byId("inputMOMon").setSelected(false);
			sap.ui.getCore().byId("inputMOTue").setSelected(false);
			sap.ui.getCore().byId("inputMOWed").setSelected(false);
			sap.ui.getCore().byId("inputMOThu").setSelected(false);
			sap.ui.getCore().byId("inputMOFri").setSelected(false);
			sap.ui.getCore().byId("inputMOSat").setSelected(false);
			sap.ui.getCore().byId("inputMOSun").setSelected(false);
			sap.ui.getCore().byId("indisdos").setValue("");
			sap.ui.getCore().byId("disppkg").setValue("");
			sap.ui.getCore().byId("mainDrug").setValue("");
			sap.ui.getCore().byId("baseUnit").setValue("");
			sap.ui.getCore().byId("Dispquanu").setValue("");

			this.getModel("jsonmodel").setProperty("/tempModel/infusion", {});
			this.getModel("jsonmodel").setProperty("/tempModel/dosageUnit", {});
		},

		/*handleVHMedOrderSelect: function(oControlEvent) {
			var selectedObj = oControlEvent.getParameters().selectedRow.getBindingContext().getObject();
			this.clearAllMOFields();
			this.getModel("jsonmodel").refresh(true);
			this.getDrugDetail(selectedObj.Drugid, selectedObj.DrugDesc);
			if (this.formatter.isInfusionDrug(sap.ui.getCore().byId("inputMODrugCat").getValue())) {
				sap.ui.getCore().byId("inputMOFlowDoseUnit").setSelectedKey("ML");
				sap.ui.getCore().byId("inputMOFlowDur").setValue("1");
				sap.ui.getCore().byId("inputMOFlowDurUnit").setSelectedKey("STD");
			}
		},*/

		handleVHMedOrderQuickSelect: function(oControlEvent) {
			this.setAppBusy();
			this.savedPath = oControlEvent.getSource()._getPropertiesToPropagate().oBindingContexts.jsonmodel.getPath();

			var selectedObj = oControlEvent.getParameters().selectedRow.getBindingContext().getObject();
			var currentJsonModel = oControlEvent.getSource()._getPropertiesToPropagate().oBindingContexts.jsonmodel;
			var currentObject = currentJsonModel.getObject();

			currentObject.isEnabled = false;
			//currentObject.Motx = selectedObj.DrugDesc; //Fix
			this.onOpenMOItemDialog(false);
			this.getDrugDetailForQuickSelect(selectedObj, currentObject);

		},

		findDrugIdForVH: function(jsonmodel, rowObject) {
			var infusionArray = jsonmodel.getProperty("/createModel/infusion");
			var filterInfArray = jQuery.grep(infusionArray, function(data) {
				return parseInt(data.ItemNo) === parseInt(rowObject.ItemNo);
			});

			if (filterInfArray.length > 1) {
				var solutionDrugId = "";
				for (var i = 0; i < filterInfArray.length; i++) {
					if (filterInfArray[i].Drugtyp === "3") {
						solutionDrugId = filterInfArray[i].Drugid;
						break;
					}
				}
				if (solutionDrugId === "") {
					return rowObject.Drugid;
				} else {
					return solutionDrugId;
				}
			} else {
				return rowObject.Drugid;
			}
		},

		onDelInfusion: function(oEvent) {

			var jsonmodel = this.getModel("jsonmodel");
			var path = "/tempModel/infusion";
			var oTableData = jsonmodel.getProperty(path);

			var oInf = sap.ui.getCore().byId("infusionTable");
			var oSelectedIndex = oInf.getSelectedIndices();

			if (oSelectedIndex.length < 1) {
				return;
			}

			for (var i = oSelectedIndex.length - 1; i >= 0; i--) {
				var selIndex = oSelectedIndex[i];
				var mainDrugID = sap.ui.getCore().byId('mainDrug').getValue();
				if (oTableData[selIndex] !== undefined) {
					if (mainDrugID !== oTableData[selIndex].drugID) {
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
			}

			this.onCalInfusion(false);
		},
		onCalInfusion: function(isNavigate) {

			var jsonmodel = this.getModel("jsonmodel");
			var path = "/tempModel/infusion";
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
			var aiFlag = false;
			var solFlag = false;
			var solutionDrugID = "";
			var activeDrugID = "";

			var calModel = {};
			var orderSetPatient = {};
			var orderSetPatientSet = [];
			var infusionSet = [];

			var drugID = sap.ui.getCore().byId("drugID").getValue();
			var inputOrderTypeId = sap.ui.getCore().byId("inputOrderType").getSelectedKey();
			var input3008 = sap.ui.getCore().byId("inputMO3008").getSelected();

			var inputAdminRouteId = sap.ui.getCore().byId("inputAdminRoute").getSelectedItem() === null ? "" : sap.ui.getCore().byId(
				"inputAdminRoute").getSelectedItem().getBindingContext().getObject().Aprouid;
			var inputMODosage = sap.ui.getCore().byId("inputMODosage").getValue();
			var inputMODosageUnit = sap.ui.getCore().byId("inputMODosageUnit").getSelectedKey();

			var inputMOCycle = sap.ui.getCore().byId("inputMOCycle").getSelectedItem() === null ? "" : sap.ui.getCore().byId(
				"inputMOCycle").getSelectedItem().getText();

			var inputPriority = sap.ui.getCore().byId("inputPriority").getState();
			var priority = "";
			if (inputPriority === false) {
				priority = "010";
			} else {
				priority = "020";
			}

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
			var purpose = sap.ui.getCore().byId("purpose").getValue();
			purpose = purpose === "" ? this.formatter.getPurposeFromOrderType(inputOrderTypeId, jsonmodel) : purpose;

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

			for (var i = 0; i < infData.length; i++) {

				var infusion = {};
				infusion.Drugid = infData[i].drugID;
				infusion.Motx = infData[i].drugdesc;
				if (infData[i].activeIngre === "true") {
					infusion.Drugtyp = "2";
					aiFlag = true;
					activeDrugID = infData[i].drugID;
				} else if (infData[i].solution === "true") {
					infusion.Drugtyp = "3";
					solFlag = true;
					solutionDrugID = infData[i].drugID;
				} else if (infData[i].solution === "false" &&
					infData[i].activeIngre === "false") {
					infusion.Drugtyp = "1";
				}

				var recipeQuan = infData[i].recipeQuan;
				var recipeUnit = infData[i].UOMSelectedKey;

				if (infData.length === 1 && isNavigate === true && inputMODosage !== "") { //Available for 1 injection drug
					var selectedUnit = inputMODosageUnit;
					var baseUnit = sap.ui.getCore().byId("baseUnit").getValue();
					var dosageQty = inputMODosage;
					var convertQty = "";
					if (selectedUnit !== infData[0].UOMSelectedKey) {
						if (selectedUnit !== baseUnit) {
							var unitList = jsonmodel.getProperty("/tempModel/dosageUnit");
							convertQty = this.formatter.convertRecipeToDosage(dosageQty, baseUnit, selectedUnit, unitList);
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
					infData[i].recipeVS = sap.ui.core.ValueState.Error;
					noError = false;
				} else {
					infData[i].recipeVS = sap.ui.core.ValueState.None;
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

			this.setDetailBusy();

			var that = this;
			var oDataModel = this.getModel();
			oDataModel.create("/MedicalOrderSet", calModel, {
				success: function(oData, response) {

					sap.ui.getCore().byId("inputMODesc").setValue(oData.Motx);
					sap.ui.getCore().byId("indisdos").setValue(oData.Indisdos);
					sap.ui.getCore().byId("disppkg").setValue(oData.Disppkg);

					inputMOIssue = sap.ui.getCore().byId("inputMOIssue");
					var inputMOIssueUnit = sap.ui.getCore().byId("inputMOIssueUnit");
					/*if (inputMOIssue.getEnabled() === true &&
						isNavigate !== true) {
						inputMOIssue.setValue(that.formatter.removeInsignificantZero(oData.Dispquan));
					}*/

					var indisdos = oData.Indisdos;
					var disppkg = oData.Disppkg;
					var motypid = sap.ui.getCore().byId("inputOrderType").getSelectedKey();

					if ((isNavigate !== true && inputMOIssue.getEnabled() == true) ||
						inputMOIssue.getEnabled() == false) {
						if (indisdos === "") {
							if (motypid === "40" ||
								motypid === "45" ||
								motypid === "60") {
								inputMOIssue.setEnabled(false);
								inputMOIssue.setValue(that.formatter.removeInsignificantZero(oData.Dispquan));
								inputMOIssueUnit.setValue(oData.Dispquanu);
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
							}
						} else {
							sap.ui.getCore().byId("inputMOIssue").setEnabled(true);
						}
					}

					if (oData.Drugid !== "") {
						sap.ui.getCore().byId("drugID").setValue(oData.Drugid);
					}

					sap.ui.getCore().byId("inputMODateTo").setDateValue(oData.AdminEndDate);

					if (oData.AdminEndDate !== null) {
						// var timeStr = that.formatter.formatTimeObjToOData(oData.AdminEndTime.ms);
						sap.ui.getCore().byId("inputMOTimeTo").setValue(that.formatter.formatTimeObjToStr(oData.AdminEndTime.ms));

					} else {
						sap.ui.getCore().byId("inputMOTimeTo").setValue("");
					}

					sap.ui.getCore().byId("inputMOCheckCon").setValue(oData.Prncstx);
					sap.ui.getCore().byId("inputMOComment").setValue(oData.Mostx);
					sap.ui.getCore().byId("inputMODur").setValue(that.formatter.removeInsignificantZero(oData.Ordur));
					sap.ui.getCore().byId("inputMODurUnit").setSelectedKey(oData.Orduru);

					if (oData.InfusionItemSet !== null) {
						var infReturn = oData.InfusionItemSet.results;
					}
					i = 0;
					while (i < infData.length) {
						if (infReturn !== undefined) {
							infData[i].recipeQuan = that.formatter.removeInsignificantZero(infReturn[i].Recquan);
							infData[i].recipeVS = sap.ui.core.ValueState.Success;
							infData[i].finalDose = that.formatter.removeInsignificantZero(infReturn[i].FinalDose);
							infData[i].finalDoseUnit = infReturn[i].FinalDoseu;
						} else {
							if (parseInt(infData[i].recipeQuan, 10) === 0) {
								infData[i].recipeVS = sap.ui.core.ValueState.Error;
								noError = false;
							}
						}
						i++;
					}

					jsonmodel.setProperty(path, infData);

					if (infData.length > 1) {
						sap.ui.getCore().byId("inputMODosage").setValue(that.formatter.removeInsignificantZero(oData.Dose));
						sap.ui.getCore().byId("inputMODosageUnit").setVisible(false);
						sap.ui.getCore().byId("inputMODosageUnitInf").setVisible(true);
						sap.ui.getCore().byId("inputMODosageUnitInf").setValue(oData.DoseUnit);
						sap.ui.getCore().byId("inputMODosage").setEnabled(false);
					} else if (infData.length === 1) {

						if (oData.DoseUnit !== inputMODosageUnit) {
							var doseUnitList = jsonmodel.getProperty("/tempModel/dosageUnit");
							var convertQty = that.formatter.convertRecipeToDosage(oData.Dose, inputMODosageUnit, oData.DoseUnit, doseUnitList);
							sap.ui.getCore().byId("inputMODosage").setValue(that.formatter.removeInsignificantZero(convertQty));
						} else {
							sap.ui.getCore().byId("inputMODosage").setValue(that.formatter.removeInsignificantZero(oData.Dose));
						}

						sap.ui.getCore().byId("inputMODosageUnit").setVisible(true);
						sap.ui.getCore().byId("inputMODosageUnit").setEnabled(true);
						sap.ui.getCore().byId("inputMODosageUnitInf").setVisible(false);
						sap.ui.getCore().byId("inputMODosage").setEnabled(true);
					}

					//Get Drug Detail
					if (solutionDrugID == "") {
						solutionDrugID = activeDrugID;
					}

					if (solutionDrugID !== "") {
						var patientObj = jsonmodel.getProperty("/patientDetail");
						var filterStr = "Drugid eq '" + solutionDrugID + "' and Bewty eq '" + patientObj.BEWTY + "'";
						var readPath = "/DrugInfoSet(Drugid='" + solutionDrugID + "')/";
						oDataModel.read(readPath, {
							urlParameters: {
								"$expand": "DosageUnitSet,InfusionDoseUnitSet,InfusionFRateDurUnitSet,InfusionFRateADRateSet,InfusionItemSet,InfusionItemSet,StdOrdMOSet",
								"$filter": filterStr
							},
							success: function(oData, response) {

								var adrateUnit = sap.ui.getCore().byId("inputMOFlowDoseUnit").getSelectedKey();
								var pathFRateADRate = "/tempModel/flowrateADRate";
								var adRateData = oData.InfusionFRateADRateSet.results;
								var matchFlag = "";
								jsonmodel.setProperty(pathFRateADRate, adRateData);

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

								that.setDetailNotBusy();

								if (isNavigate === true) {
									that.saveMODataToJSON();
								}

							},
							error: function(oError) {

							}
						});
					} else {
						that.setDetailNotBusy();
						if (isNavigate === true) {
							that.saveMODataToJSON();
						}
					}

				},
				error: function(oError) {
					sap.ui.getCore().byId("calBusy").close();
					noError = false;
					var obj = JSON.parse(oError.responseText);
					that.dialogErrorMessage(obj.error.message.value, "Error", false);
				}
			});

			return noError;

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
			var path = "/tempModel/infusion";
			jsonmodel.setProperty(path, arrayObject);

		},

		onCycleSelected: function(oEvent) {
			var cycleObject = oEvent.getSource().getSelectedItem().getBindingContext().getObject();
			sap.ui.getCore().byId("inputMOCycleText").setValue(cycleObject.N1ztxt);

			sap.ui.getCore().byId("inputMOMon").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1mo));
			sap.ui.getCore().byId("inputMOTue").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1di));
			sap.ui.getCore().byId("inputMOWed").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1mi));
			sap.ui.getCore().byId("inputMOThu").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1do));
			sap.ui.getCore().byId("inputMOFri").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1fr));
			sap.ui.getCore().byId("inputMOSat").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1sa));
			sap.ui.getCore().byId("inputMOSun").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1so));

			if (sap.ui.getCore().byId("inputMOIssue").getEnabled() === true &&
				sap.ui.getCore().byId("indisdos").getValue() === "") {
				this.onCalMO(true);
			}
		},

		onPRNChecked: function(oEvent) {
			var checked = oEvent.getParameters().selected;
			if (checked === true) {
				sap.ui.getCore().byId("labelMOCheckCon").setRequired(true);
			} else {
				sap.ui.getCore().byId("labelMOCheckCon").setRequired(false);
			}
		},

		onOrderTypeSelect: function(oEvent) {
			var selectedItem = oEvent.getParameters().selectedItem;
			var jsonmodel = this.getModel("jsonmodel");
			var patientDetail = jsonmodel.getProperty("/patientDetail");
			//sap.ui.getCore().byId("purpose").getValue() !== "3"
			if (patientDetail.FALAR === "1" && patientDetail.OUTYPE === "2") {
				if (jsonmodel.getProperty(selectedItem.oBindingContexts.jsonmodel.sPath).Bewty === "O") {
					sap.ui.getCore().byId("inputMODurUnit").setEnabled(false);
					sap.ui.getCore().byId("inputPriority").setEnabled(false);
					sap.ui.getCore().byId("inputMODateFrom").setEnabled(false);
					sap.ui.getCore().byId("inputMOTimeFrom").setEnabled(false);
					sap.ui.getCore().byId("inputPriority").setState(true);
					sap.ui.getCore().byId("inputMODateFrom").setDateValue(new Date());
					sap.ui.getCore().byId("inputMOTimeFrom").setDateValue(new Date());
					this.onPriorityChange("", false);
				} else {
					sap.ui.getCore().byId("inputMODurUnit").setEnabled(true);
					sap.ui.getCore().byId("inputPriority").setEnabled(true);

					sap.ui.getCore().byId("inputMODateFrom").setEnabled(true);
					sap.ui.getCore().byId("inputMOTimeFrom").setEnabled(true);
				}
			}

			sap.ui.getCore().byId("purpose").setValue(this.formatter.getPurposeFromOrderType(selectedItem.getKey(), jsonmodel));

			if (selectedItem.getKey() === "80") {
				sap.ui.getCore().byId("inputMO3008").setEnabled(true);
			} else {
				sap.ui.getCore().byId("inputMO3008").setEnabled(false);
				if (sap.ui.getCore().byId("inputMO3008").getSelected() === true) {
					sap.ui.getCore().byId("inputMO3008").setSelected(false);
					sap.ui.getCore().byId("inputMOCycle").setSelectedKey("");
					sap.ui.getCore().byId("inputMOCycleText").setValue("");
					sap.ui.getCore().byId("inputMODur").setValue("");
					sap.ui.getCore().byId("inputMODurUnit").setSelectedKey("");
				}
			}

			/*if (this.formatter.isOneDay(selectedItem.getKey())) {
				sap.ui.getCore().byId("inputMOOneDay").setSelected(true);
				sap.ui.getCore().byId("inputMOCon").setSelected(false);
			} else {*/
			var value = parseInt(sap.ui.getCore().byId("inputMODur").getValue());
			var unit = sap.ui.getCore().byId("inputMODurUnit").getSelectedKey();
			var moreThan1Flag = false;
			if (value > 0 && unit !== "") {

				switch (unit) {
					case 'S':
						if (value > 86400) {
							moreThan1Flag = true;
						}
						break;
					case 'MIN':
						if (value > 1440) {
							moreThan1Flag = true;
						}
						break;
					case 'STD':
						if (value > 24) {
							moreThan1Flag = true;
						}
						break;
					case 'TAG':
						if (value > 1) {
							moreThan1Flag = true;
						} else {
							moreThan1Flag = false;
						}
						break;
					case 'DOS':
						moreThan1Flag = false;
						break;
					default:
						moreThan1Flag = true;
				}

			}

			if (moreThan1Flag === false) {
				sap.ui.getCore().byId("inputMOOneDay").setSelected(true);
				sap.ui.getCore().byId("inputMOCon").setSelected(false);
			} else {
				sap.ui.getCore().byId("inputMOOneDay").setSelected(false);
				sap.ui.getCore().byId("inputMOCon").setSelected(true);
			}
			//}

			var indisdos = sap.ui.getCore().byId("indisdos").getValue();
			var disppkg = sap.ui.getCore().byId("disppkg").getValue();
			var motypid = selectedItem.getKey();

			if (indisdos === "") {
				if (motypid === "40" ||
					motypid === "45" ||
					motypid === "60") {
					sap.ui.getCore().byId("inputMOIssue").setEnabled(false);
					this.onCalMO();
				} else if (motypid === "70" ||
					motypid === "80") {
					if (disppkg !== "") {
						sap.ui.getCore().byId("inputMOIssue").setEnabled(true);
						this.onCalMO();
					} else {
						sap.ui.getCore().byId("inputMOIssue").setEnabled(false);
						sap.ui.getCore().byId("inputMOIssue").setValue("");
						sap.ui.getCore().byId("inputMOIssueUnit").setValue("");
					}
				}
			} else {
				sap.ui.getCore().byId("inputMOIssue").setEnabled(true);
			}

		},

		//No use, can delete
		onDosageChange: function(oEvent) {
			var infModel = this.getModel("jsonmodel").getProperty("/tempModel/infusion");
			var val = this.allowDecimal3DigitOnly(oEvent);
			if (infModel.length === 1) {
				infModel[0].recipeQuan = val;
				this.getModel("jsonmodel").setProperty("/tempModel/infusion", infModel);
			}
		},

		onDurSubmit: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var infPath = "/tempModel/infusion";
			var infData = jsonmodel.getProperty(infPath);

			var value = parseInt(sap.ui.getCore().byId("inputMODur").getValue());

			if (isNaN(value)) {
				sap.ui.getCore().byId("inputMODateTo").setDateValue(null);
				sap.ui.getCore().byId("inputMOTimeTo").setValue("PT00H00M00S");
				return;
			}

			// if (!this.formatter.isOneDay(sap.ui.getCore().byId("inputOrderType").getSelectedKey())) {
			var unit = sap.ui.getCore().byId("inputMODurUnit").getSelectedKey();

			var moreThan1Flag = false;
			if (value > 0 && unit !== "") {

				switch (unit) {
					case 'S':
						if (value > 86400) {
							moreThan1Flag = true;
						}
						break;
					case 'MIN':
						if (value > 1440) {
							moreThan1Flag = true;
						}
						break;
					case 'STD':
						if (value > 24) {
							moreThan1Flag = true;
						}
						break;
					case 'TAG':
						if (value > 1) {
							moreThan1Flag = true;
						} else {
							moreThan1Flag = false;
						}
						break;
					case 'DOS':
						moreThan1Flag = false;
						break;
					default:
						moreThan1Flag = true;
				}

			}

			if (moreThan1Flag === false) {
				sap.ui.getCore().byId("inputMOOneDay").setSelected(true);
				sap.ui.getCore().byId("inputMOCon").setSelected(false);
			} else {
				sap.ui.getCore().byId("inputMOOneDay").setSelected(false);
				sap.ui.getCore().byId("inputMOCon").setSelected(true);
			}
			//}

			if (sap.ui.getCore().byId("inputMODurUnit").getSelectedKey() !== "") {
				//	this.onCalMO();
				if (infData.length > 1) {
					this.onCalInfusion();
				} else {
					this.onCalMO();
				}
			}
		},

		onRadio1DayChange: function(oControlEvent) {
			var radioID = oControlEvent.getParameter("id");
			if (radioID === "inputMOOneDay" && oControlEvent.mParameters.selected === true) {
				sap.ui.getCore().byId("inputMODur").setValue("1");
				sap.ui.getCore().byId("inputMODurUnit").setSelectedKey("TAG");
			}
		},

		onRadioConChange: function(oControlEvent) {
			var radioID = oControlEvent.getParameter("id");
			if (radioID === "inputMOCon" && oControlEvent.mParameters.selected === true) {
				sap.ui.getCore().byId("inputMODur").setValue("");
				sap.ui.getCore().byId("inputMODurUnit").setSelectedKey("");
			}
		},

		onDurUnitChange: function() {
			var value = sap.ui.getCore().byId("inputMODurUnit").getSelectedKey();
			if (value === "") {
				sap.ui.getCore().byId("inputMODateTo").setDateValue(null);
				sap.ui.getCore().byId("inputMOTimeTo").setValue("PT00H00M00S");
				return;
			}
			this.onDurSubmit();
		},

		onDosageSubmit: function(oEvent) {

			var jsonmodel = this.getModel("jsonmodel");
			var path = "/tempModel/infusion";
			var infData = jsonmodel.getProperty(path);

			if (infData.length === 1) { //Available for 1 injection drug
				var selectedUnit = sap.ui.getCore().byId("inputMODosageUnit").getSelectedKey();
				var baseUnit = sap.ui.getCore().byId("baseUnit").getValue();
				var dosageQty = sap.ui.getCore().byId("inputMODosage").getValue();
				var convertQty = "";
				if (selectedUnit !== infData[0].UOMSelectedKey) {
					if (selectedUnit !== baseUnit) {
						var unitList = jsonmodel.getProperty("/tempModel/dosageUnit");
						convertQty = this.formatter.convertRecipeToDosage(dosageQty, baseUnit, selectedUnit, unitList);
					} else {
						convertQty = dosageQty;
					}
					infData[0].recipeQuan = convertQty;
					infData[0].UOMSelectedKey = baseUnit;
					jsonmodel.setProperty(path, infData);
				} else {
					infData[0].recipeQuan = dosageQty;
					jsonmodel.setProperty(path, infData);
				}
			}

			if (sap.ui.getCore().byId("inputMODosageUnit").getSelectedKey() !== "") {
				if (infData.length > 0) {
					this.onCalInfusion();
				} else {
					this.onCalMO();
				}

			}

		},

		onDosageUnitChange: function(oEvent) {

			var jsonmodel = this.getModel("jsonmodel");
			var path = "/tempModel/infusion";
			var infData = jsonmodel.getProperty(path);

			if (infData.length !== 1) {
				this.onCalMO();
				return;
			} else {
				var selectedUnit = oEvent.getParameters().selectedItem.getKey();
				var baseUnit = sap.ui.getCore().byId("baseUnit").getValue();
				var dosageQty = sap.ui.getCore().byId("inputMODosage").getValue();
				var convertQty = "";
				if (selectedUnit !== infData[0].UOMSelectedKey) {
					if (selectedUnit !== baseUnit) {
						var unitList = jsonmodel.getProperty("/tempModel/dosageUnit");
						convertQty = this.formatter.convertRecipeToDosage(dosageQty, baseUnit, selectedUnit, unitList);
					} else {
						convertQty = dosageQty;
					}
					infData[0].recipeQuan = convertQty;
					infData[0].UOMSelectedKey = baseUnit;
					jsonmodel.setProperty(path, infData);
				} else {
					infData[0].recipeQuan = dosageQty;
					jsonmodel.setProperty(path, infData);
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

				var statValue = sap.ui.getCore().byId("inputMOCycle").getSelectedItem().getBindingContext().getObject();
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
			var infPath = "/tempModel/infusion";
			var infData = jsonmodel.getProperty(infPath);

			if (checked === true || calMO === false) {
				sap.ui.getCore().byId("inputMOCycle").setEnabled(false);
				sap.ui.getCore().byId("inputMOCycle").setSelectedKey("STAT");
				//sap.ui.getCore().byId("inputMOCycleText").setValue("STAT");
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

				var statValue = sap.ui.getCore().byId("inputMOCycle").getSelectedItem().getBindingContext().getObject();
				var oDataModel = this.getModel();
				var path = oDataModel.createKey("/MOHelpCycleSet", {
					Einri: 'SIPH',
					N1znr: statValue.N1znr
				});

				var cycleObject = oDataModel.getProperty(path);

				sap.ui.getCore().byId("inputMOCycleText").setValue(cycleObject.N1ztxt);
				sap.ui.getCore().byId("inputMOMon").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1mo));
				sap.ui.getCore().byId("inputMOTue").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1di));
				sap.ui.getCore().byId("inputMOWed").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1mi));
				sap.ui.getCore().byId("inputMOThu").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1do));
				sap.ui.getCore().byId("inputMOFri").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1fr));
				sap.ui.getCore().byId("inputMOSat").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1sa));
				sap.ui.getCore().byId("inputMOSun").setSelected(this.formatter.convertABAPFlagToBoolean(cycleObject.N1so));

				//this.onCalMO();
				if (calMO !== false) {
					if (infData.length > 1) {
						this.onCalInfusion();
					} else {
						this.onCalMO();
					}
				}

			} else {
				sap.ui.getCore().byId("inputMOCycle").setEnabled(true);
				sap.ui.getCore().byId("inputMOCycle").setSelectedKey("");
				sap.ui.getCore().byId("inputMOCycleText").setValue("");
				sap.ui.getCore().byId("inputMODur").setValue("");
				sap.ui.getCore().byId("inputMODur").setEnabled(true);
				sap.ui.getCore().byId("inputMODurUnit").setSelectedKey("");
				sap.ui.getCore().byId("inputMODurUnit").setEnabled(true);
				sap.ui.getCore().byId("inputMOPRN").setEnabled(true);
				sap.ui.getCore().byId("inputMOCon").setEnabled(true);
				sap.ui.getCore().byId("inputMOOneDay").setEnabled(true);
			}
		},

		onConfirmOrder: function() {

			var jsonmodel = this.getModel("jsonmodel");

			jsonmodel.setProperty("/createModel/errorRow", '');
			var errorFound = this.onValidateBeforePost();

			if (errorFound) {
				this.focusNewRow(jsonmodel.getProperty("/createModel/errorRow"));
				jsonmodel.refresh();
				return;
			}

			this.setAppBusy();
			//this.setDetailBusy();
			//Final Check and CDS Check

			var oDataModel = this.getModel();

			//prepare data to post to backend
			this.fillSequence();
			var postData = this.convertLocalJsonToOdataObject(jsonmodel.getProperty("/createModel"), jsonmodel);
			postData.Mode = "TEST";

			// this.debugJSONObject(postData);
			var that = this;
			oDataModel.create("/StdOrdHeaderSet", postData, {
				success: function(oData, response) {
					// that.debugJSONObject(oData);

					var isError = false;
					var outputMessageArray = [];
					var outputMessageArrayCO = [];
					if (oData.StdOrdMsgRetSet !== null && oData.StdOrdMsgRetSet.results.length > 0) {
						for (var i = 0; i < oData.StdOrdMsgRetSet.results.length; i++) {
							if (oData.StdOrdMsgRetSet.results[i].Type === 'E') {
								isError = true;
							}
							var oMsg = [];
							switch (oData.StdOrdMsgRetSet.results[i].StdordTypeId) {
								case 'CO':
									oMsg = {
										group: "CO",
										type: that.formatter.getMessageTypeByServerity(oData.StdOrdMsgRetSet.results[i].Type),
										title: that.formatter.getMessageTitle(oData.StdOrdMsgRetSet.results[i]),
										ItemNo: oData.StdOrdMsgRetSet.results[i].StdordItem,
										Severity: oData.StdOrdMsgRetSet.results[i].Type
									};

									outputMessageArrayCO.push(oMsg);

									break;
								case 'MO':
									oMsg = {
										group: "MO",
										type: that.formatter.getMessageTypeByServerity(oData.StdOrdMsgRetSet.results[i].Type),
										title: that.formatter.getMessageTitle(oData.StdOrdMsgRetSet.results[i]),
										description: that.formatter.getMessageDesc(oData.StdOrdMsgRetSet.results[i])
									};
									break;
							}

							outputMessageArray.push(oMsg);
						}

					}

					var coNode = jsonmodel.getProperty("/createModel/rootCO");

					for (var k = 0; k < outputMessageArrayCO.length; k++) {
						that.recursiveFindAndFillColor(coNode, outputMessageArrayCO[k]);
					}

					var hasCDSWithHighServerity = false;
					if (oData.StdOrdMOCDSSet !== null && oData.StdOrdMOCDSSet.results.length > 0) {
						var cdsArray = [];
						var moTarget = [];
						for (var j = 0; j < oData.StdOrdMOCDSSet.results.length; j++) {
							if (oData.StdOrdMOCDSSet.results[j].Severity === 'E') {
								hasCDSWithHighServerity = true;
							}
							var obj = $.grep(oData.StdOrdMOSet.results, function(moItem) {
								return moItem.StdordItem === oData.StdOrdMOCDSSet.results[j].StdordItem;
							})[0];

							oMsg = {
								group: "MO",
								type: that.formatter.getMessageTypeByServerity(oData.StdOrdMOCDSSet.results[j].Severity),
								title: oData.StdOrdMOCDSSet.results[j].ShortMessage,
								description: oData.StdOrdMOCDSSet.results[j].Message,
								StdordItem: obj.StdordItem,
								ItemNo: obj.ItemNo,
								Severity: oData.StdOrdMOCDSSet.results[j].Severity
							};

							if (oMsg.description.length > 0) {
								outputMessageArray.push(oMsg);
								cdsArray.push(oData.StdOrdMOCDSSet.results[j]);
							}
							moTarget.push(oMsg);
						}

						var moNode = jsonmodel.getProperty("/createModel/rootMO");

						for (var k = 0; k < moTarget.length; k++) {
							that.recursiveFindAndFillColor(moNode, moTarget[k]);
						}

					}

					var CODupMsg = new Set();
					var outputMessageArrayDeleteDup = [];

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

					that.setMessagePopOver(outputMessageArrayDeleteDup, that);
					jsonmodel.refresh();
					that.fillBGColor();

					if (isError) {
						that.setAppNotBusy();
						//that.setDetailNotBusy();
						that.openMessagePopover();
					} else {
						if (hasCDSWithHighServerity) { //Popup CDS Error for input reason
							jsonmodel.setProperty("/createModel/cds", cdsArray);
							that.setAppNotBusy();
							//that.setDetailNotBusy();
							that.onOpenCDSDialog();
						} else {
							//	that.setDetailNotBusy();
							jsonmodel.setProperty("/createModel/cds", []);
							that.postOrder();
						}
					}
				},
				error: function(oError) {
					var obj = JSON.parse(oError.responseText);
					that.dialogErrorMessage(obj.error.message.value, "Error", false);
				}
			});

		},

		onConfirmCDSDialog: function() {
			//Check mandatory
			var cds = this.getModel("jsonmodel").getProperty("/createModel/cds");
			var allOK = true;
			for (var i = 0; i < cds.length; i++) {
				if (cds[i].Severity === "E" && cds[i].Reason === "") {
					allOK = false;
				}
			}

			if (allOK) {
				this.postOrder();
			} else {
				this.setCDSMandatoryColor();
				this.dialogErrorMessage("Please input Reason Text for items with High/Critical Severity.", "Error", false);
			}
		},

		postOrder: function() {

			this.setAppBusy();
			//this.setDetailBusy();
			//	this.byId("reviewOrderComfirmButton").setEnabled(false);
			var jsonmodel = this.getModel("jsonmodel");
			var oDataModel = this.getModel();

			//prepare data to post to backend
			this.fillSequence();
			var postData = this.convertLocalJsonToOdataObject(jsonmodel.getProperty("/createModel"), jsonmodel);
			postData.Mode = "SAVE";

			var mParameters = {
				success: this._createSuccess.bind(this),
				error: this._createError.bind(this)
			};

			// this.debugJSONObject(postData);
			oDataModel.create("/StdOrdHeaderSet", postData, mParameters);
		},

		_createSuccess: function(oData, response) {

			if (oData.StdordId !== "" && oData.Severity === "S") { //Success
				this.printFormAfterCreated(oData.StdordId);
				this.getRouter().navTo("orderStart", {}, true);
				var jsonmodel = this.getModel("jsonmodel");
				jsonmodel.setProperty("/createModel", null);
				this.clearMsgPopoverData();
				this.closeCDSDialog();
				this.showMessage("Standing Order " + oData.StdordId + " is created successfully.");
			} else { //There is an error
				//	this.setDetailNotBusy();
				//	this.byId("reviewOrderComfirmButton").setEnabled(true);
				if (oData.StdOrdMsgRetSet) {
					var msgArray = this.getOutputMessage(oData.StdOrdMsgRetSet);
					this.setMessagePopOver(msgArray, this);
				}
			}
			this.setAppNotBusy();
		},

		_createError: function(oError) {
			this.setAppNotBusy();
			//this.setDetailNotBusy();
			var obj = JSON.parse(oError.responseText);
			this.dialogErrorMessage(obj.error.message.value, "Error", false);
		},

		recursiveFillSequence: function(startNode, startSeq) {
			var seq = startSeq;
			if (startNode.children !== undefined) {
				for (var i = 0; i < startNode.children.length; i++) {
					var currentObject = startNode.children[i];
					startNode.children[i].Seq = seq;
					seq++;
					if (currentObject.isFolder) {
						seq = this.recursiveFillSequence(startNode.children[i], seq);
					}
				}
			}
			return seq;
		},

		fillSequence: function() {
			var jsonmodel = this.getModel("jsonmodel");
			var createObj = jsonmodel.getProperty("/createModel");

			this.recursiveFillSequence(createObj.rootCO, 1);
			this.recursiveFillSequence(createObj.rootMO, 1);
			this.recursiveFillSequence(createObj.rootPO, 1);
		},

		addFolderToPostData: function(postData, node, orderType) {
			for (var i = 0; i < node.children.length; i++) {
				var object = node.children[i];
				if (object.isFolder) {
					var folderObject = {};
					folderObject.StdordId = "";
					folderObject.OrderTypeId = orderType;
					folderObject.FolderId = object.folderId + "";
					folderObject.FolderName = object.desc;
					folderObject.ParentId = object.parentId;
					folderObject.Seq = object.Seq.toString();

					postData.StdOrdFolderSet.push(folderObject);
				}
			}
			return postData;
		},

		recursiveFillCOData: function(postData, startNode) {
			if (startNode.children !== undefined) {
				for (var i = 0; i < startNode.children.length; i++) {
					var currentObject = startNode.children[i];
					if (!currentObject.isFolder &&
						currentObject.desc !== "") {
						var coData = {};

						coData.StdordId = "";
						coData.StdordItem = i.toString();
						coData.OrdersetId = currentObject.OrdersetId;
						coData.OrdersetVersion = currentObject.OrdersetVersion;
						coData.ItemNo = currentObject.itemNo.toString();
						coData.FolderId = currentObject.folderId + "";
						coData.NewItem = this.formatter.convertBooleanValueToX(currentObject.IsNew);
						coData.SelectedItem = this.formatter.convertTriStateCheckboxValueToX(currentObject.triCBState);
						coData.ContinuousOrd = this.formatter.convertBooleanValueToX(currentObject.continuous);
						coData.Talst = currentObject.code;
						coData.ServiceText = currentObject.desc;
						coData.Cordtypid = currentObject.Cordtypid;
						coData.ServiceCat = currentObject.orderType;
						coData.ServiceCatText = currentObject.orderTypeDesc;
						coData.Orgpf = currentObject.Orgpf;
						coData.Orgfa = currentObject.Orgfa;
						coData.Hierarchy = currentObject.hierarchy;
						coData.Qty = currentObject.qty;
						coData.OrderDate = this.formatter.formatDateToOdata(currentObject.orderDate);
						coData.SupplementaryTxt = currentObject.comment;
						coData.Seq = currentObject.Seq.toString();

						postData.StdOrdCOSet.push(coData);
					}

					postData = this.recursiveFillCOData(postData, currentObject);
				}
			}
			return postData;
		},

		recursiveFillPOData: function(postData, startNode) {
			if (startNode.children !== undefined) {
				for (var i = 0; i < startNode.children.length; i++) {
					var currentObject = startNode.children[i];
					if (!currentObject.isFolder &&
						currentObject.desc !== "") {
						var poData = {};

						poData.StdordId = "";
						poData.StdordItem = i.toString();
						poData.OrdersetId = currentObject.OrdersetId;
						poData.OrdersetVersion = currentObject.OrdersetVersion;
						poData.FolderId = currentObject.folderId + "";
						poData.ItemNo = currentObject.itemNo.toString();
						poData.NewItem = this.formatter.convertBooleanValueToX(currentObject.IsNew);
						poData.SelectedItem = this.formatter.convertTriStateCheckboxValueToX(currentObject.triCBState);
						poData.ContinuousOrd = this.formatter.convertBooleanValueToX(currentObject.continuous);
						poData.CaseType = currentObject.caseType;
						poData.PorderTypId = currentObject.orderType;
						poData.PorderTxt = currentObject.desc;
						poData.PorderStatus = currentObject.orderStatus;
						poData.OrderTo = currentObject.orderTo;
						poData.CommentTxt = currentObject.comment;
						poData.Seq = currentObject.Seq.toString();

						poData.OrderDate = this.formatter.formatDateToOdata(currentObject.orderDate);
						//poData.PerformStartdate = this.formatter.formatDateToOdata(currentObject.PerformDate);
						poData.PerformStarttime = this.formatter.formatTimeStrToOdata(currentObject.orderTime);
						poData.PerformEnddate = this.formatter.formatDateToOdata(currentObject.endDate);
						poData.PerformEndtime = this.formatter.formatTimeStrToOdata(currentObject.endTime);
						poData.Priority = this.formatter.convertPOPriorityForOData(currentObject.priority);
						poData.Ordur = this.formatter.formatEmptyDecimal(currentObject.duration);
						poData.Orduru = "TAG";

						postData.StdOrdPOSet.push(poData);
					}

					postData = this.recursiveFillPOData(postData, currentObject);
				}
			}
			return postData;
		},

		recursiveFillMOData: function(postData, startNode) {
			if (startNode.children !== undefined) {
				for (var i = 0; i < startNode.children.length; i++) {
					var currentObject = startNode.children[i];
					if (!currentObject.isFolder && currentObject.Motx !== "") {
						var moData = {};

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
						moData.Motx = currentObject.Motx;
						moData.Drugname = currentObject.DrugName;
						moData.Motypid = currentObject.Motypid;
						moData.Motype = currentObject.Motype;
						moData.Moprint = currentObject.Moprint;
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
						moData.AdminStartDate = (currentObject.DateFrom === "" ? null : currentObject.DateFrom);
						moData.AdminStartTime = this.formatter.formatTimeStrToOdata(currentObject.TimeFrom);
						moData.AdminEndDate = (currentObject.DateTo === "" ? null : currentObject.DateTo);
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
						moData.Seq = currentObject.Seq.toString();
						moData.Indisdos = currentObject.Indisdos;
						moData.Disppkg = currentObject.Disppkg;
						moData.Purpose = currentObject.Purpose;

						postData.StdOrdMOSet.push(moData);
					}

					postData = this.recursiveFillMOData(postData, currentObject);
				}
			}
			return postData;
		},

		fillInfusionData: function(postData, infusion) {
			for (var i = 0; i < infusion.length; i++) {
				var inf = {};
				inf.StdordId = "";
				inf.StdordItem = infusion[i].ItemNo + '';
				inf.InfSeqNo = infusion[i].InfSeqNo;
				inf.OrdersetId = infusion[i].OrdersetId;
				inf.OrdersetVersion = infusion[i].OrdersetVersion;
				inf.ItemNo = infusion[i].ItemNo + '';
				inf.FolderId = "";
				inf.ParentId = "";
				inf.Drugid = infusion[i].Drugid;
				inf.Motx = infusion[i].Motx;
				inf.Drugtyp = infusion[i].Drugtyp;
				inf.Recquan = this.formatter.formatEmptyDecimal(infusion[i].Recquan);
				inf.Recquanu = infusion[i].Recquanu;
				inf.FinalDose = this.formatter.formatEmptyDecimal(infusion[i].FinalDose);
				inf.FinalDoseu = infusion[i].FinalDoseu;

				postData.StdOrdMOInfusionSet.push(inf);
			}
			return postData;
		},

		fillCDSData: function(postData, cdsArray) {
			if (cdsArray && cdsArray.length > 0) {
				postData.StdOrdMOCDSSet = cdsArray;
			}
			return postData;
		},

		fillStdordItem: function(node) {
			for (var i = 0; i < node.length; i++) {
				var tempItemNo = i + 1;
				node[i].StdordItem = tempItemNo.toString();
			}
		},

		convertLocalJsonToOdataObject: function(createObj, jsonmodel) {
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

			//Header Data
			postData.OrdersetId = createObj.id;
			postData.OrdersetVersion = createObj.version;
			postData.StdordId = "";
			postData.Einri = patientDetail.EINRI;
			postData.Patnr = patientDetail.PATNR;
			postData.Falnr = patientDetail.FALNR;
			postData.Lfdnr = patientDetail.MOVEMENT;
			postData.Orgfa = patientDetail.DEPTOU;
			postData.Orgpf = patientDetail.TREAOU;
			postData.PhysicianId = vma;
			postData.UserOnBehalfId = onBehalfVMA;

			//Folder
			postData.StdOrdFolderSet = [];
			postData = this.addFolderToPostData(postData, createObj.rootCO, "CO");
			postData = this.addFolderToPostData(postData, createObj.rootMO, "MO");
			postData = this.addFolderToPostData(postData, createObj.rootPO, "PO");

			//CO
			postData.StdOrdCOSet = [];
			postData = this.recursiveFillCOData(postData, createObj.rootCO);

			//MO
			postData.StdOrdMOSet = [];
			postData.StdOrdMOInfusionSet = [];
			postData = this.recursiveFillMOData(postData, createObj.rootMO);
			postData = this.fillInfusionData(postData, createObj.infusion);

			//PO
			postData.StdOrdPOSet = [];
			postData = this.recursiveFillPOData(postData, createObj.rootPO);

			//Expand Result
			postData.StdOrdMOCDSSet = [];
			postData = this.fillCDSData(postData, createObj.cds);

			postData.StdOrdMsgRetSet = [];

			//Fill running StdordItem
			this.fillStdordItem(postData.StdOrdCOSet);
			//this.fillStdordItem(postData.StdOrdMOSet);
			//this.fillStdordItem(postData.StdOrdMOInfusionSet);
			this.fillStdordItem(postData.StdOrdPOSet);

			return postData;
		},

		onCalMO: function(fromCycle, saveMO) {
			var that = this;
			var jsonmodel = this.getModel("jsonmodel");
			var patientDetail = jsonmodel.getProperty("/patientDetail");
			var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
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
			var inputMODosageUnit = sap.ui.getCore().byId("inputMODosageUnit").getSelectedKey();

			var inputMOCycle = sap.ui.getCore().byId("inputMOCycle").getSelectedItem() === null ? "" : sap.ui.getCore().byId(
				"inputMOCycle").getSelectedItem().getText();

			var inputPriority = sap.ui.getCore().byId("inputPriority").getState();
			var priority = "";
			if (inputPriority === false) {
				priority = "010";
			} else {
				priority = "020";
			}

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

			this.getModel().callFunction("/MOCalculate", {
				method: "GET",
				urlParameters: {
					Aprouid: inputAdminRouteId,
					Compound: this.formatter.convertBooleanValueToX(input3008),
					CycleCode: inputMOCycle,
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
						sap.ui.getCore().byId("inputMOTimeTo").setValue(that.formatter.formatTimeObjToStr(med.AdminEndTime.ms));
					} else {
						sap.ui.getCore().byId("inputMOTimeTo").setValue("");
					}

					sap.ui.getCore().byId("inputMOCheckCon").setValue(med.Prncstx);
					sap.ui.getCore().byId("inputMOComment").setValue(med.Mostx);
					sap.ui.getCore().byId("inputMODur").setValue(that.formatter.removeInsignificantZero(med.Ordur));
					sap.ui.getCore().byId("inputMODurUnit").setSelectedKey(med.Orduru);

					if (saveMO) {
						that.saveMODataToJSON();
					}

				},
				error: function(oError) {
					var error = JSON.parse(oError.responseText).error.message.value;
					that.dialogWarningMessage(error, "Invalid Action", false);
				}
			});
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
					that.reviewProcess();

				},
				error: function(oError) {
					var error = JSON.parse(oError.responseText).error.message.value;
					that.dialogWarningMessage(error, "Invalid Action", false);
				}
			});

		},

		onDateFromChange: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var infPath = "/tempModel/infusion";
			var infData = jsonmodel.getProperty(infPath);

			if (oEvent.getSource().getDateValue() === null) {
				sap.ui.getCore().byId("inputMODateFrom").setDateValue(new Date());
			}

			if (sap.ui.getCore().byId("inputMODateFrom").getDateValue().getTime() > new Date().getTime()) {
				sap.ui.getCore().byId("inputMOTimeFrom").setValue("00:00:00");
			}

			if (infData.length > 1) {
				this.onCalInfusion();
			} else {
				this.onCalMO();
			}

		},

		onTimeFromChange: function(oEvent) {
			var jsonmodel = this.getModel("jsonmodel");
			var infPath = "/tempModel/infusion";
			var infData = jsonmodel.getProperty(infPath);

			if (infData.length > 1) {
				this.onCalInfusion();
			} else {
				this.onCalMO();
			}

		},

		onAutoCheckWhenEdit: function(node) {
			node.triCBState = "Checked";
			sap.ui.getCore().zIsDirty = true;
			var jsonmodel = this.getModel("jsonmodel");
			var aPath = this.savedPath;
			var currentJsonModel = {
				oModel: jsonmodel.oData,
				sPath: aPath
			};

			var currentObject = jsonmodel.getObject(this.savedPath);

			this.onTCBSelect("", "X", currentJsonModel, currentObject);

		},

		onRecipeQuanSubmit: function(oEvent) {
			this.onCalInfusion(false);
		},

		printFormAfterCreated: function(sId) {
			var sUri = "/sap/opu/odata/SAP/ZORDERSET_ENTRY_SRV/OrdSetPDFSet(StdordId='" + sId + "',Active='X')/$value";
			sap.m.URLHelper.redirect(sUri, true);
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
			if (checked) {
				var inputMOCheckCon = sap.ui.getCore().byId("inputMOCheckCon");
				var inputMOComment = sap.ui.getCore().byId("inputMOComment");
				var checkConText = inputMOCheckCon.getValue();
				var commentText = inputMOComment.getValue();

				if (checkConText.indexOf("With STAT dose") < 0) {
					checkConText = "With STAT dose " + inputMOCheckCon.getValue();
				}

				if (commentText.indexOf("With STAT dose") < 0) {
					commentText = " With STAT dose " + inputMOComment.getValue();
				}

				sap.ui.getCore().byId("inputMOCheckCon").setValue(checkConText);
				sap.ui.getCore().byId("inputMOComment").setValue(commentText);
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

		onLiveChangeIntegerNoZeroOnly: function(oControlEvent) {
			this.liveChangeIntegerNoZeroOnly(oControlEvent);
			this.changeDurationPO();
		},

		onSubmitDuration: function(oEvent) {
			this.changeDurationPO();
		},

		changeDurationPO: function() {
			var inputPOOneDay = sap.ui.getCore().byId("inputPOOneDay");
			var inputPOCon = sap.ui.getCore().byId("inputPOCon");
			var inputPOOrdur = sap.ui.getCore().byId("inputPOOrdur");
			var inputPODate = sap.ui.getCore().byId("inputPODate");
			var inputPOTime = sap.ui.getCore().byId("inputPOTime");
			var inputPOEndDate = sap.ui.getCore().byId("inputPOEndDate");
			var inputPOEndTime = sap.ui.getCore().byId("inputPOEndTime");

			//var continuousValue = inputPOCon.getSelected();
			var durationValue = inputPOOrdur.getValue();
			var orderDateValue = inputPODate.getDateValue();
			var orderTimeValue = this.formatter.formatTimeObjToStrNoSecond(inputPOTime.getDateValue().getTime(), false);

			var endDate = new Date(orderDateValue.getTime());
			var duration = parseInt(durationValue);
			if (duration > 0) {
				endDate.setDate(endDate.getDate() + duration);
				inputPOEndDate.setDateValue(endDate);
				inputPOEndTime.setValue(orderTimeValue);
				inputPOCon.setSelected((duration === 1) ? false : true);
				inputPOOneDay.setSelected((duration === 1) ? true : false);
			} else {
				inputPOEndDate.setDateValue(null);
				inputPOEndTime.setValue("");
				inputPOCon.setSelected(true);
				inputPOOneDay.setSelected(false);
			}
		},

		onChangeRadioOneDay: function(oEvent) {
			if (oEvent.getParameters().selected) {
				var inputPOOrdur = sap.ui.getCore().byId("inputPOOrdur");
				inputPOOrdur.setValue("1");
				this.changeDurationPO();
			}
		},

		onChangeRadioContinuous: function(oEvent) {
			if (oEvent.getParameters().selected) {
				var inputPOOrdur = sap.ui.getCore().byId("inputPOOrdur");
				inputPOOrdur.setValue("");
				this.changeDurationPO();
			}
		}

	});

});