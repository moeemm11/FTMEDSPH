/*global history */
sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/core/routing/History",
	"sap/m/MessageToast",
	"sap/m/MessageBox",
	"sap/m/MessageStrip",
	"com/siph/orderset/entry/util/Formatter",
	"sap/ui/core/Fragment",
	'sap/ui/layout/HorizontalLayout',
	'sap/ui/layout/VerticalLayout',
	"sap/m/Dialog"
], function(Controller, History, MessageToast, MessageBox, MessageStrip, Formatter, Fragment, HorizontalLayout, VerticalLayout, Dialog) {
	"use strict";

	return Controller.extend("com.siph.orderset.entry.controller.BaseController", {

		formatter: Formatter,
		CONST_MO_TAB: "moTab",
		CONST_PO_TAB: "poTab",
		CONST_CO_TAB: "coTab",
		savedPathMultiDialog: "",
		savedRowIndexMultiDialog: "",
		savedTableObjectMultiDialog: {},
		savedPathSingleDialog: "",
		savedRowIndexSingleDialog: "",
		savedTableObjectSingleDialog: {},
		_oVMAPhysicianDialog: null,
		_sIVFluid: "IV FLUID",
		_sIVInfusion: "IV INFUSION",
		/**
		 * Convenience method for accessing the router in every controller of the application.
		 * @public
		 * @returns {sap.ui.core.routing.Router} the router for this component
		 */
		getRouter: function() {
			return this.getOwnerComponent().getRouter();
		},

		/**
		 * Convenience method for getting the view model by name in every controller of the application.
		 * @public
		 * @param {string} sName the model name
		 * @returns {sap.ui.model.Model} the model instance
		 */
		getModel: function(sName) {
			return this.getView().getModel(sName);
		},

		/**
		 * Convenience method for setting the view model in every controller of the application.
		 * @public
		 * @param {sap.ui.model.Model} oModel the model instance
		 * @param {string} sName the model name
		 * @returns {sap.ui.mvc.View} the view instance
		 */
		setModel: function(oModel, sName) {
			return this.getView().setModel(oModel, sName);
		},

		/**
		 * Convenience method for getting the resource bundle.
		 * @public
		 * @returns {sap.ui.model.resource.ResourceModel} the resourceModel of the component
		 */
		getResourceBundle: function() {
			return this.getOwnerComponent().getModel("i18n").getResourceBundle();
		},

		/**
		 * Event handler for navigating back.
		 * It there is a history entry or an previous app-to-app navigation we go one step back in the browser history
		 * If not, it will replace the current entry of the browser history with the master route.
		 * @public
		 */
		onNavBack: function() {
			var sPreviousHash = History.getInstance().getPreviousHash(),
				oCrossAppNavigator = sap.ushell.Container.getService("CrossApplicationNavigation");

			if (sPreviousHash !== undefined || !oCrossAppNavigator.isInitialNavigation()) {
				history.go(-1);
			} else {
				this.getRouter().navTo("master", {}, true);
			}
		},

		setAppBusy: function() {

			var oDialog = this.byId("BusyDialog");
			oDialog.open();

			var busyArray = sap.ui.getCore().busyArray;
			var isNotExist = true;
			for (var i = 0; i < busyArray.length; i++) {
				if (busyArray[i].sId === oDialog.sId) {
					isNotExist = false;
					break;
				}
			}
			if (isNotExist) {
				sap.ui.getCore().busyArray.push(oDialog);
			}

		},
		setAppNotBusy: function() {

			var busyArray = sap.ui.getCore().busyArray;
			for (var i = 0; i < busyArray.length; i++) {
				busyArray[i].close();
			}

		},

		setAppBusyGIF: function() {
			$("#busyGIF").show();
		},

		setAppNotBusyGIF: function() {
			$("#busyGIF").hide();
		},

		showMessage: function(str) {
			MessageToast.show(str, {
				duration: 5000,
				closeOnBrowserNavigation: false
			});
		},

		dialogMsg: function(title, text, msgType) {

			var icon = "";
			var state = "";

			switch (msgType) {
				case 'S':
					icon = "sap-icon://message-success";
					state = "Success";
					break;
				case 'E':
					icon = "sap-icon://message-error";
					state = "Error";
					break;
				case 'W':
					icon = "sap-icon://message-warning";
					state = "Warning";
					break;
				case 'C':
					icon = "sap-icon://sys-cancel-2";
					state = "Warning";
					break;
				default:
					icon = "sap-icon://message-information";
					state = "Information";
			}

			var dialog = new sap.m.Dialog({
				title: title,
				state: state,
				icon: icon,
				type: 'Message',
				content: new sap.m.Text({
					text: text
				}),
				initialFocus: "sIdDialogMsg",
				beginButton: new sap.m.Button("sIdDialogMsg", {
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

		},

		dialogSuccessMessage: function(responseText, errorTitle, back) {

			if (responseText) {
				var fnClose = function() {
					if (back === true) {
						window.history.back();
					}
				};

				MessageBox.show(responseText, {
					icon: sap.m.MessageBox.Icon.SUCCESS,
					title: errorTitle,
					actions: [sap.m.MessageBox.Action.CLOSE],
					onClose: fnClose
				});
			}

		},

		dialogErrorMessage: function(responseText, errorTitle, back) {

			if (responseText) {
				var fnClose = function() {
					if (back === true) {
						window.history.back();
					}
				};

				MessageBox.show(responseText, {
					icon: sap.m.MessageBox.Icon.ERROR,
					title: errorTitle,
					actions: [sap.m.MessageBox.Action.CLOSE],
					onClose: fnClose
				});
			}

		},
		dialogWarningMessage: function(responseText, errorTitle, back) {

			if (responseText) {
				var fnClose = function() {
					if (back === true) {
						window.history.back();
					}
				};

				MessageBox.show(responseText, {
					icon: sap.m.MessageBox.Icon.WARNING,
					title: errorTitle,
					actions: [sap.m.MessageBox.Action.CLOSE],
					onClose: fnClose
				});
			}

		},

		dialogNoneMessage: function(responseText, errorTitle, back) {

			if (responseText) {
				var fnClose = function() {
					if (back === true) {
						window.history.back();
					}
				};

				MessageBox.show(responseText, {
					icon: sap.m.MessageBox.Icon.NONE,
					title: errorTitle,
					actions: [sap.m.MessageBox.Action.CLOSE],
					onClose: fnClose
				});
			}

		},

		dialogWarningMessageStrip: function(responseText, oControl) {

			var oMsgStrip = new MessageStrip({
				text: responseText,
				showCloseButton: true,
				showIcon: true,
				type: "Warning"
			});

			oControl.addContent(oMsgStrip);
		},

		liveChangeIntegerOnly: function(oControlEvent) {
			var textValue = oControlEvent.getParameters().newValue;
			oControlEvent.getSource().setValue(textValue.replace(/[^\d]/g, ''));
		},

		liveChangeIntegerNoZeroOnly: function(oControlEvent) {
			var textValue = oControlEvent.getParameters().newValue;
			if (!isNaN(parseInt(textValue)) && parseInt(textValue) > 0) {
				oControlEvent.getSource().setValue(textValue.replace(/[^\d]/g, ''));
			} else {
				oControlEvent.getSource().setValue("");
			}
		},

		setStatusModel: function(statusValue) {
			var jsonmodel = this.getModel("jsonmodel");

			if (jsonmodel === undefined) {
				return;
			}

			var statusList = {};

			if (statusValue === "DRAFT") {

				jsonmodel.setProperty("/statusModel/selectedKey", "DRAFT");
				jsonmodel.setProperty("/statusModel/enabled", true);
				statusList = [{
					statusKey: "DRAFT",
					statusText: "Draft"
				}, {
					statusKey: "ACTIVE",
					statusText: "Active"
				}];

				jsonmodel.setProperty("/statusModel/statusList", statusList);
			} else if (statusValue === "ACTIVE" ||
				statusValue === "REVISION") {
				jsonmodel.setProperty("/statusModel/selectedKey", statusValue);
				jsonmodel.setProperty("/statusModel/enabled", true);
				statusList = [{
					statusKey: "ACTIVE",
					statusText: "Active"
				}, {
					statusKey: "REVISION",
					statusText: "Revision"
				}, {
					statusKey: "INACTIVE",
					statusText: "Inactive"
				}];

				jsonmodel.setProperty("/statusModel/statusList", statusList);
			} else if (statusValue === "INACTIVE") {
				jsonmodel.setProperty("/statusModel/selectedKey", statusValue);
				jsonmodel.setProperty("/statusModel/enabled", true);
				statusList = [{
					statusKey: "INACTIVE",
					statusText: "Inactive"
				}, {
					statusKey: "DELETE",
					statusText: "Delete"
				}];

				jsonmodel.setProperty("/statusModel/statusList", statusList);
			}

		},

		allowNumberOnly: function(oControlEvent) {
			var _oInput = oControlEvent.getSource();
			var val = _oInput.getValue();
			val = val.replace(/[^\d]/g, '');
			_oInput.setValue(val);
		},

		allowDecimal3DigitOnly: function(oControlEvent) {
			var decimalPoint = 4; //Change this number to control decimal place including .(dot)
			var _oInput = oControlEvent.getSource();
			var val = _oInput.getValue();
			val = val.replace(/[^\d\.]/g, '');

			var count = (val.match(/\./g) || []).length;
			if (count > 1) { //Remove exceed dot
				var strArray = val.split('');
				strArray.splice(val.lastIndexOf('.'), 1);
				val = strArray.join('');
			}

			//Cut exceed decimal
			var lastIndex = val.lastIndexOf('.');
			if (lastIndex !== -1 && val.length - lastIndex > decimalPoint) {
				val = val.substring(0, lastIndex + decimalPoint);
			}

			if (val === ".") {
				val = "";
			}

			_oInput.setValue(val);
		},

		allowNumberWithDecimalPoint: function(oControlEvent, sDecimalPoint) {
			var decimalPoint = 0; //Change this number to control decimal place including .(dot)
			if (isNaN(parseInt(sDecimalPoint))) {
				decimalPoint = parseInt(sDecimalPoint);
			}
			var _oInput = oControlEvent.getSource();
			var val = _oInput.getValue();
			val = val.replace(/[^\d\.]/g, '');

			var count = (val.match(/\./g) || []).length;
			if (count > 1) { //Remove exceed dot
				var strArray = val.split('');
				strArray.splice(val.lastIndexOf('.'), 1);
				val = strArray.join('');
			}

			//Cut exceed decimal
			var lastIndex = val.lastIndexOf('.');
			if (lastIndex !== -1 && val.length - lastIndex > decimalPoint) {
				val = val.substring(0, lastIndex + decimalPoint);
			}

			if (val === ".") {
				val = "";
			}

			_oInput.setValue(val);
		},

		debugJSONObject: function(obj) {
			console.log(JSON.stringify(obj, null, "\t"));
		},

		moCreateTextforDisplayTree: function(moObject, infusionArray, bDurationFlag) {
			var moOjbectModif = moObject;
			var dosage = moObject.Dose;
			var descr = "";
			var dayofWeek = [];
			var dayofWeekExcept = [];
			var dayOfWeekText = "";
			var infusionFlag = false;
			var jsonmodel = this.getModel("jsonmodel");

			if (moObject.Indisdos === "" && moObject.hasOwnProperty("CpoeType") && moObject.CpoeType.trim().toUpperCase() !== this._sIVFluid) {

				//Concat Long Drug Name (Header + Infusion)
				//|| infusionArray.length === 0
				if (infusionArray === undefined) {

					infusionArray = jsonmodel.getProperty("/createModel/infusion");
				}

				dosage = this.deleteZero(dosage);

				if (dosage !== "0" && infusionArray && infusionArray.length <= 1) {
					var unitDesc = moObject.DoseUnitDesc;
					var char1 = unitDesc.lastIndexOf(";");
					var char2 = unitDesc.lastIndexOf("(");
					var char3 = unitDesc.lastIndexOf(",");
					var unitDescCut = unitDesc;
					if (char1 > -1) {
						unitDescCut = unitDescCut.substring(0, char1);
					} else if (char2 > -1) {
						unitDescCut = unitDescCut.substring(0, char2);
					} else if (char3 > -1) {
						unitDescCut = unitDescCut.substring(0, char3);
					}

					descr = descr + dosage + " " + unitDescCut;
				}

				//Clear Issue quan for these condition..
				// if (moObject.Indisdos === "" &&
				// 	moObject.Disppkg === "") {
				// 	if (moObject.Motypid === "70" ||
				// 		moObject.Motypid === "80") {
				// 		moObject.Dispquan = "";
				// 	}
				// }

			}

			if (moObject.RouteDesc !== undefined && moObject.RouteDesc !== "") {
				if (descr === "") {
					descr = moObject.RouteDesc;
				} else {
					descr = descr + " - " + moObject.RouteDesc;
				}
			}

			if (moObject.Locdesc !== "" && infusionFlag === false) {
				descr = descr + " - " + this.formatter.formatLocalizationDesc(this.getModel(), moObject.Locid);
			}

			var DurstrOut = this.deleteZero(moObject.DurstrOut);
			var Calcdur = this.deleteZero(moObject.Calcdur);
			if (DurstrOut !== "0") {
				descr = descr + " - " + "Rate: " + DurstrOut + " " + moObject.Durstru;
				descr = descr + "/" + Calcdur + " " + this.formatter.formatDurationUnitDesc(this.getModel(), moObject.Calcduru);
			}

			if (moObject.CycleText !== "" && moObject.CycleCode !== "DOC") {
				if (descr === "") {
					descr = moObject.CycleText;
				} else {
					descr = descr + " - " + moObject.CycleText;
				}
			}

			if (moObject.Meal !== "" && infusionFlag === false) {
				var mealText = "";
				switch (moObject.Meal) {
					case "1":
						mealText = "1hr before meals";
						break;
					case "B":
						mealText = "before meals";
						break;
					case "A":
						mealText = "after meals";
						break;
					case "W":
						mealText = "with meals";
						break;
				}
				descr = descr + " " + mealText;
			}

			if (moObject.Moprn !== false) {
				descr = descr + " - " + "PRN";
			}

			if (moObject.Mon !== false) {
				dayofWeek.push("Mon");
			} else {
				dayofWeekExcept.push("Mon");
			}

			if (moObject.Tue !== false) {
				dayofWeek.push("Tue");
			} else {
				dayofWeekExcept.push("Tue");
			}

			if (moObject.Wed !== false) {
				dayofWeek.push("Wed");
			} else {
				dayofWeekExcept.push("Wed");
			}

			if (moObject.Thu !== false) {
				dayofWeek.push("Thu");
			} else {
				dayofWeekExcept.push("Thu");
			}

			if (moObject.Fri !== false) {
				dayofWeek.push("Fri");
			} else {
				dayofWeekExcept.push("Fri");
			}

			if (moObject.Sat !== false) {
				dayofWeek.push("Sat");
			} else {
				dayofWeekExcept.push("Sat");
			}

			if (moObject.Sun !== false) {
				dayofWeek.push("Sun");
			} else {
				dayofWeekExcept.push("Sun");
			}

			if (dayofWeek.length <= 3 &&
				dayofWeekExcept.length !== 7) {
				dayOfWeekText = "On ";
				for (var i = 0; i < dayofWeek.length; i++) {
					dayOfWeekText = dayOfWeekText + dayofWeek[i] + ", ";
				}
				dayOfWeekText = dayOfWeekText.slice(0, -2);
			} else if (dayofWeekExcept.length <= 3 &&
				dayofWeek.length !== 7) {
				dayOfWeekText = "Except ";
				for (var j = 0; j < dayofWeekExcept.length; j++) {
					dayOfWeekText = dayOfWeekText + dayofWeekExcept[j] + ", ";
				}
				dayOfWeekText = dayOfWeekText.slice(0, -2);
			} else {
				dayOfWeekText = "";
			}

			moOjbectModif.dayOfWeekText = dayOfWeekText;
			if (dayOfWeekText !== "") {
				moOjbectModif.descrText = descr + " - " + dayOfWeekText;
			} else {
				moOjbectModif.descrText = descr;
			}
			var ordur = this.deleteZero(moObject.Ordur);
			// if (ordur !== "0" && !moObject.Moprn) {
			if (ordur !== "0" && (moObject.Motypid === "70" || moObject.Motypid === "40")) {
				moOjbectModif.duration = ordur + " " + this.formatter.formatDurationUnitDesc(this.getModel(), moObject.Orduru);
				if (parseInt(ordur) > 1 && bDurationFlag) {
					moOjbectModif.descrText = moOjbectModif.descrText + " - " + ordur + " " + moObject.OrduruDesc;
				}
			} else {
				moOjbectModif.duration = "";
			}

			return moOjbectModif;
		},

		getRowfromJsonModel: function(oControlEvent) {
			var fullPath = oControlEvent.getSource().oPropagatedProperties.oBindingContexts.jsonmodel.getPath();
			var jsonmodel = this.getModel("jsonmodel");
			var cutIndex = fullPath.lastIndexOf("/");
			var arrayPath = fullPath.slice(0, cutIndex);
			var arrayIndex = fullPath.slice(cutIndex + 1);
			var arrayObject = jsonmodel.getObject(arrayPath);
			var returnObject = {};
			returnObject.arrayObject = arrayObject;
			returnObject.arrayIndex = arrayIndex;

			return returnObject;
		},

		deleteZero: function(number) {

			if (number === "") {
				return "0";
			}

			if (number.indexOf(".") > -1) {

				var noLength = number.length - 1;

				while (number[noLength] === "0") {
					number = number.slice(0, -1);
					noLength--;
				}

				if (number[noLength] === ".") {
					number = number.slice(0, -1);
				}

			}

			return number;
		},

		fillBGColor: function() {
			var that = this;
			$('div[data-mydata="error"]').parent().parent().parent().children().css({
				'cssText': 'background-color: #f9aea2 !important'
			});
			$('div[data-mydata="warning"]').parent().parent().parent().children().css({
				'cssText': 'background-color: #fef9c5 !important'
			});
			$('div[data-mydata="none"]').parent().parent().parent().children().css({
				'cssText': 'background-color: #ffffff !important'
			});
			$('div[data-mydata="inactive"]').parent().parent().parent().children().css({
				'cssText': 'background-color: #a5b2bb8f !important'
			});
			$('div[data-mydata="info"]').parent().parent().parent().children().css({
				'cssText': 'background-color: #D5E1EC !important'
			});
			$('div[data-mydata="critical"]').parent().parent().parent().children().css({
				'cssText': 'background-color: #D8AEC3 !important'
			});
			$('div[data-folder="first"]').parent().parent().parent().children().css({
				'cssText': 'background-color: #C5E8F2 !important'
			});
			$('div[data-folder="second"]').parent().parent().parent().children().css({
				'cssText': 'background-color: #E4F9FF !important'
			});
			$('div[data-folder="none"]').parent().parent().parent().children().css({
				'cssText': 'background-color: #ffffff !important'
			});
			$('div[data-cosearchtree="none"]').parent().parent().parent().children().css({
				'cssText': 'background-color: #ffffff !important'
			});
			$('div[data-cosearchtree="yellow"]').parent().parent().parent().children().css({
				'cssText': 'background-color: #fef9c5 !important'
			});
			$('div[data-cosearchtree="highlight"]').parent().parent().parent().children().css({
				'cssText': 'background-color: #e6eeef !important'
			});

			// Data-Entry
			$('div[data-ext_drug="Grey"]').parent().parent().css({
				'cssText': 'background-color: #cdcdcd !important'
			});
			$('div[data-ext_drug="none"]').parent().parent().css({
				// 'cssText': 'background-color: #ffffff !important'
				'cssText': 'background-color: transparent !important'
			});

			this.findAndReplaceBold();

			//Dummy Row
			// $('span[data-mydata="DUMMYROW"]').parent().parent().parent().parent().parent().children().css({
			// 	'cssText': 'background-color: #F7F7F7 !important;border-bottom-color: #F7F7F7 !important'
			// });

			setTimeout(function() {
				$('div[data-mydata="error"]').parent().parent().parent().children().css({
					'cssText': 'background-color: #f9aea2 !important'
				});
				$('div[data-mydata="warning"]').parent().parent().parent().children().css({
					'cssText': 'background-color: #fef9c5 !important'
				});
				$('div[data-mydata="none"]').parent().parent().parent().children().css({
					'cssText': 'background-color: #ffffff !important'
				});
				$('div[data-mydata="inactive"]').parent().parent().parent().children().css({
					'cssText': 'background-color: #a5b2bb8f !important'
				});
				$('div[data-mydata="info"]').parent().parent().parent().children().css({
					'cssText': 'background-color: #D5E1EC !important'
				});
				$('div[data-mydata="info"]').parent().parent().parent().children().css({
					'cssText': 'background-color: #D5E1EC !important'
				});
				$('div[data-mydata="critical"]').parent().parent().parent().children().css({
					'cssText': 'background-color: #D8AEC3 !important'
				});
				$('div[data-folder="first"]').parent().parent().parent().children().css({
					'cssText': 'background-color: #C5E8F2 !important'
				});
				$('div[data-folder="second"]').parent().parent().parent().children().css({
					'cssText': 'background-color: #E4F9FF !important'
				});
				$('div[data-folder="none"]').parent().parent().parent().children().css({
					'cssText': 'background-color: #ffffff !important'
				});
				$('div[data-cosearchtree="none"]').parent().parent().parent().children().css({
					'cssText': 'background-color: #ffffff !important'
				});
				$('div[data-cosearchtree="yellow"]').parent().parent().parent().children().css({
					'cssText': 'background-color: #fef9c5 !important'
				});
				$('div[data-cosearchtree="highlight"]').parent().parent().parent().children().css({
					'cssText': 'background-color: #e6eeef !important'
				});
				// Data-Entry
				$('div[data-ext_drug="Grey"]').parent().parent().css({
					'cssText': 'background-color: #cdcdcd !important'
				});
				$('div[data-ext_drug="none"]').parent().parent().css({
					// 'cssText': 'background-color: #ffffff !important'
					'cssText': 'background-color: transparent !important'
				});

				that.findAndReplaceBold();
				//Dummy Row
				// $('span[data-mydata="DUMMYROW"]').parent().parent().parent().parent().parent().children().css({
				// 	'cssText': 'background-color: #F7F7F7 !important;border-bottom-color: #F7F7F7 !important'
				// });
			}, 50);

		},

		findAndReplaceBold: function() {
			var sId = "";
			var trashIcon = "style=";
			trashIcon += '"font-family: ';
			trashIcon += "'SAP\\2dicons'";
			trashIcon += '; color: #FF0000; font-size: 1rem !important;"';
			var sIcon =
				'<span role="presentation" aria-hidden="true" title="OFF" data-sap-ui-icon-content="" class="sapUiIcon sapUiIconMirrorInRTL sapUiTinyMarginBegin sapUiTinyMarginEnd"';
			sIcon = sIcon + trashIcon + "></span>";
			setTimeout(function() {
				if ($('div>span[data-type="co"]')["0"] && $('div>span[data-type="co"]')["0"].id) {
					for (var i = 0; i < $('div>span[data-type="co"]').length; i++) {
						sId = "#" + $('div>span[data-type="co"]')[i].id;
						$(sId).each(function(index, element) {
							if (element.innerHTML.indexOf("#####") > -1 && element.innerHTML.indexOf("$$$$$") > -1) {
								element.innerHTML = element.innerHTML.replaceAll("#####", "<b>");
								element.innerHTML = element.innerHTML.replaceAll("$$$$$", "</b>");
							}
							element.innerHTML = element.innerHTML.replaceAll("#DELETEITEMICON", sIcon);
						});
					}
				}
			}, 50);
		},

		setCDSMandatoryColor: function() {
			$('div[data-mydatacds="E"]').css({
				'cssText': 'border-color: red;'
			});
			$('div[data-mydatacds="I"]').css({
				'cssText': 'border-color: none;'
			});
		},

		setMessagePopOver: function(outputMessageArray, that) {
			var jsonmodel = this.getModel("jsonmodel");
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

			jsonmodel.setProperty("/messageList", sortMsg);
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

		getOutputMessage: function(sapReturnMsg) {
			var outputMessageArray = [];
			if (sapReturnMsg !== null && sapReturnMsg.results.length > 0) {
				for (var i = 0; i < sapReturnMsg.results.length; i++) {
					var oMsg = {
						type: this.formatter.getMessageTypeByServerity(sapReturnMsg.results[i].Type),
						title: this.formatter.getMessageTitle(sapReturnMsg.results[i]),
						description: this.formatter.getMessageDesc(sapReturnMsg.results[i])
					};
					outputMessageArray.push(oMsg);
				}
			}
			return outputMessageArray;
		},

		getRowIndexToSetFirstVisible: function(savedPath, savedRowIndex, folderNode) {
			if (savedPath.indexOf("children") > -1) {
				var rowIndex = savedRowIndex + folderNode.children.length - 5;
				if (rowIndex < 0) {
					return 0;
				} else {
					return rowIndex;
				}
			} else {
				return 9999;
			}
		},

		isTablet: function() {
			return this.getModel("device").getProperty("/system/tablet");
		},

		//#####################################################################################
		//Start Add Multiple MO/PO/CO Dialog - Functions

		multiHandleVHItemDesc: function(oControlEvent) {
			var oItemDesc = oControlEvent.getSource();
			var sValue = oControlEvent.getParameter("suggestValue");

			var oBindingInfo = {
				templateShareable: true,
				parameters: {
					custom: {}
				}
			};

			oBindingInfo.parameters.custom.search = sValue;

			if (oItemDesc.getId() === "inputPOSearch" || oItemDesc.getId().indexOf("inputPODesc") > -1) { //Set Filter Value for PO
				var oFilters = [];
				var filterCaseType = this.byId("filterCaseType");
				var filterOrderType = this.byId("filterOrderType");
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
			} else if (oItemDesc.getId().indexOf("inputCODesc") > -1) { //Set Filter Value for CO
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
				oBindingInfo.template = this.byId("infColumnList");
				oBindingInfo.filters = oFilters;

			} else if (oItemDesc.getId().indexOf("multipleMOSearchInput") > -1) { //Set Filter Value for MO
				var jsonmodel = this.getModel("jsonmodel");
				// var patientObj = jsonmodel.getProperty("/patientDetail");
				var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
				var vma = "";
				// if (loggedOnUser.isPhysician === 'X') {
				if (loggedOnUser.isPhysician === 'X' || this.formatter.isModeMRPharmacist(jsonmodel.getProperty("/patientDetail").MODE)) {
					vma = loggedOnUser.VMA;
				} else {
					var overideVMA = jsonmodel.getProperty("/overridePhysicianInfo");
					vma = overideVMA.VMA;
				}

				oFilters = [];

				var deptOU = new sap.ui.model.Filter("DeptOU", sap.ui.model.FilterOperator.EQ, patientObj.DEPTOU);
				oFilters.push(deptOU);

				var treatOU = new sap.ui.model.Filter("TreatOU", sap.ui.model.FilterOperator.EQ, patientObj.TREAOU);
				oFilters.push(treatOU);

				var physicianId = new sap.ui.model.Filter("PhysicianId", sap.ui.model.FilterOperator.EQ, vma);
				oFilters.push(physicianId);

				var radioSelected = this.byId("multipleMORadioIPDOPD").getSelectedIndex();
				var purpose = "";
				if (radioSelected === 0) {
					purpose = "3"; //IPD
				} else if (radioSelected === 1) {
					purpose = "1"; //OPD
				}

				if (purpose === "1" || purpose === "3") {
					var oPurposeFilter = new sap.ui.model.Filter("Purpose", sap.ui.model.FilterOperator.EQ, purpose);
					oFilters.push(oPurposeFilter);
				}

				oBindingInfo.path = "/MOHelpDrugNameSet";
				oBindingInfo.template = this.byId("multipleMOSuggestList");
				oBindingInfo.filters = oFilters;
			} else if (oItemDesc.getId().indexOf("QuickInputPO") > -1) {
				oBindingInfo.path = "/POHelpNameSet";
				oBindingInfo.template = this.byId("poColumnList");
			} else if (oItemDesc.getId().indexOf("multipleCOSearchInput") > -1) {
				var oCOFilters = [];
				var patientObj = this.getModel("jsonmodel").getProperty("/patientDetail");
				var oFilter3 = new sap.ui.model.Filter("Orgpf", 'EQ', patientObj.TREAOU);
				oCOFilters.push(oFilter3);

				oBindingInfo.path = "/ClinicalOrderHelpSet";
				oBindingInfo.template = this.byId("multipleCOSuggestList");
				oBindingInfo.filters = oCOFilters;

			}

			oItemDesc.bindAggregation("suggestionRows", oBindingInfo);
		},

		clearAllMOFieldsForMultiDialog: function() {

			this.byId("inputOrderType").setSelectedKey("");
			this.byId("inputMO3008").setSelected(false);
			this.byId("inputPriority").setState(false);
			this.byId("inputAdminRoute").setSelectedKey("");
			this.byId("inputMODosage").setValue("");
			this.byId("inputMODosageUnit").setSelectedKey("");
			this.byId("inputMODosageUnitInf").setValue("");
			this.byId("inputMOCycle").setSelectedKey("");
			this.byId("inputMOCycleText").setValue("");
			this.byId("inputMOIssue").setValue("");
			this.byId("inputMOIssueUnit").setValue("");
			this.byId("inputMOLocal").setSelectedKey("");
			this.byId("inputMOPRN").setSelected(false);
			this.byId("inputMODur").setValue("");
			this.byId("inputMODurUnit").setSelectedKey("");
			this.byId("inputMOCheckCon").setValue("");
			this.byId("labelMOCheckCon").setRequired(false);
			this.byId("inputMOComment").setValue("");
			this.byId("inputMOCon").setSelected(false);
			this.byId("inputMOOneDay").setSelected(true);
			this.byId("inputMOFlowDosage").setValue("");
			this.byId("inputMOFlowDur").setValue("");
			this.byId("inputMOMeal").setSelectedKey("");
			this.byId("inputMOMon").setSelected(false);
			this.byId("inputMOTue").setSelected(false);
			this.byId("inputMOWed").setSelected(false);
			this.byId("inputMOThu").setSelected(false);
			this.byId("inputMOFri").setSelected(false);
			this.byId("inputMOSat").setSelected(false);
			this.byId("inputMOSun").setSelected(false);
			this.byId("indisdos").setValue("");
			this.byId("disppkg").setValue("");
			this.byId("mainDrug").setValue("");
			this.byId("baseUnit").setValue("");
			this.byId("Dispquanu").setValue("");

			this.getModel("jsonmodel").setProperty("/AddMultipleDialogData/infusion", {});
			this.getModel("jsonmodel").setProperty("/AddMultipleDialogData/dosageUnit", {});
		},

		onCancelMOForMultiDialog: function() {
			this.byId("moDetailInputSection").setVisible(false);
			this.byId("multipleMOSearchInput").focus();

			//Clear Temp Value
			this.clearAllMOFieldsForMultiDialog();
		},

		onConfirmMOForMultiDialog: function() {

			var jsonmodel = this.getModel("jsonmodel");
			var infPath = "/AddMultipleDialogData/infusion";
			var infData = jsonmodel.getProperty(infPath);

			if (infData.length > 0) {
				this.onCalInfusionForMultiDialog(true);
			} else {
				this.onCalTotalPriceForMultiDialog();
				this.onCalMOForMultiDialog(false, true);
			}

		},

		saveMODataToJSONForMultiDialog: function() {
			var jsonmodel = this.getModel("jsonmodel");
			var infPath = "/AddMultipleDialogData/infusion";
			var infData = jsonmodel.getProperty(infPath);
			var numberPath = "/AddMultipleDialogData/itemNumberMO";
			var dosageUnitPath = "/AddMultipleDialogData/dosageUnit";
			var dosageUnitList = jsonmodel.getProperty(dosageUnitPath);
			var hiddenMode = this.byId("hiddenMode");
			var node = jsonmodel.getObject("/AddMultipleDialogData/moList");
			if (hiddenMode.getValue() === "E") {
				node = jsonmodel.getObject(this.savedPathMultiDialog);
			}
			var drugID = this.byId("drugID").getValue();
			var inputMODesc = this.byId("inputMODesc").getValue();
			var inputMODrugCat = this.byId("inputMODrugCat").getValue();
			var inputMODosageForm = this.byId("inputMODosageForm").getValue();
			var inputOrderTypeId = this.byId("inputOrderType").getSelectedKey();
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

			var input3008 = this.byId("inputMO3008").getSelected();
			var inputPriority = this.byId("inputPriority").getState();
			var priority = "";
			if (inputPriority === false) {
				priority = "010";
			} else {
				priority = "020";
			}
			var inputAdminRoute = this.byId("inputAdminRoute").getSelectedKey();
			var inputMODosage = this.byId("inputMODosage").getValue();
			var inputMODosageUnit = this.byId("inputMODosageUnit").getSelectedKey();
			var inputMODosageUnitComp = this.byId("inputMODosageUnit").getSelectedItem() === null ? "" : this.byId(
				"inputMODosageUnit").getSelectedItem().getText();
			var inputMODosageUnitInf = this.byId("inputMODosageUnitInf").getValue();
			var inputMOCycle = this.byId("inputMOCycle").getSelectedKey();
			var inputMOCycleText = this.byId("inputMOCycleText").getValue();
			var inputMOIssue = this.byId("inputMOIssue").getValue();
			var inputMOIssueUnit = this.byId("inputMOIssueUnit").getValue();
			var inputMOLocal = this.byId("inputMOLocal").getSelectedItem() === null ? "" : this.byId("inputMOLocal")
				.getSelectedItem()
				.getBindingContext().getObject().Local;
			var inputMOLocalId = this.byId("inputMOLocal").getSelectedKey();
			var inputMOPRN = this.byId("inputMOPRN").getSelected();
			var inputMODur = this.byId("inputMODur").getValue();
			var inputMODurUnit = this.byId("inputMODurUnit").getSelectedKey();
			var inputMOCheckCond = this.byId("inputMOCheckCon").getValue();
			var inputMOComment = this.byId("inputMOComment").getValue();
			var inputMOCon = this.byId("inputMOCon").getSelected();
			var inputMOFlowDosage = this.byId("inputMOFlowDosage").getValue();
			var inputMOFlowDoseUnit = this.byId("inputMOFlowDoseUnit").getSelectedKey();
			var inputMOFlowDur = this.byId("inputMOFlowDur").getValue();
			var inputMOFlowDurUnit = this.byId("inputMOFlowDurUnit").getSelectedKey();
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
			var inputMODateTo = this.byId("inputMODateTo").getDateValue();
			var inputMOTimeTo = this.byId("inputMOTimeTo").getValue();
			var indisdos = this.byId("indisdos").getValue();
			var disppkg = this.byId("disppkg").getValue();
			var purpose = this.byId("purpose").getValue();
			var TotalPrice = this.byId("TotalPrice").getValue();

			//Infusion
			var infModelPath = "/AddMultipleDialogData/infusionCreate";
			var infModel = jsonmodel.getProperty(infModelPath);
			var solutionFlag = false;

			//Validate Data
			var isFail = false;
			//Service Code
			if (this.byId("inputMODesc").getValue() === "") {
				isFail = true;
				this.byId("inputMODesc").setValueState("Error");
				this.byId("inputMODesc").setValueStateText("Please select Medical Order from Search String.");
			} else {
				this.byId("inputMODesc").setValueState("None");
				this.byId("inputMODesc").setValueStateText("");
			}

			if (this.byId("labelMOCheckCon").getRequired() === true &&
				this.byId("inputMOCheckCon").getValue() === "") {
				isFail = true;
				this.byId("inputMOCheckCon").setValueState("Error");
				this.byId("inputMOCheckCon").setValueStateText("Please input check condition.");
			} else {
				this.byId("inputMOCheckCon").setValueState("None");
				this.byId("inputMOCheckCon").setValueStateText("");
			}

			//Admin Route
			if (this.byId("inputAdminRoute").getValue() !== "" && this.byId("inputAdminRoute").getSelectedKey() ===
				"") {
				isFail = true;
				this.byId("inputAdminRoute").setValueState("Error"); //addStyleClass("myStateError");
				this.byId("inputAdminRoute").focus();
			} else {
				this.byId("inputAdminRoute").setValueState("None"); //addStyleClass("myStateNone");
			}

			//Localization
			if (this.byId("inputMOLocal").getValue() !== "" && this.byId("inputMOLocal").getSelectedKey() === "") {
				isFail = true;
				this.byId("inputMOLocal").setValueState("Error");
				this.byId("inputMOLocal").focus();
			} else {
				this.byId("inputMOLocal").setValueState("None");
			}

			//Cycle
			if (inputMOCycle === "") {
				isFail = true;
				//this.byId("inputMOCycle").addStyleClass("myStateError");
				this.byId("inputMOCycle").setValueState("Error");
				this.byId("inputMOCycle").focus();
			} else {
				this.byId("inputMOCycle").setValueState("None");
			}

			//Dosage
			if (parseFloat(this.byId("inputMODosage").getValue()) === 0 ||
				this.byId("inputMODosage").getValue() === "") {
				if (this.byId("inputMODosage").getEnabled()) {
					isFail = true;
					this.byId("inputMODosage").setValueState("Error");
				} else {
					this.byId("inputMODosage").setValueState("None");
				}
			} else {
				this.byId("inputMODosage").setValueState("None");
			}

			//Issue Quan
			if (parseInt(this.byId("inputMOIssue").getValue()) === 0 ||
				this.byId("inputMOIssue").getValue() === "") {
				if (this.byId("inputMOIssue").getEnabled()) {
					isFail = true;
					this.byId("inputMOIssue").setValueState("Error");
				} else {
					this.byId("inputMOIssue").setValueState("None");
				}
			} else {
				this.byId("inputMOIssue").setValueState("None");
			}

			//Duration
			if (inputMODur === "" && inputMODurUnit !== "") {
				isFail = true;
				this.byId("inputMODur").setValueState("Error");
			}

			if (inputMODur !== "" && inputMODurUnit === "") {
				isFail = true;
				this.byId("inputMODurUnit").setValueState("Error");
			}

			if (inputMODur === "" && inputMODurUnit === "") {
				this.byId("inputMODur").setValueState("None");
				this.byId("inputMODurUnit").setValueState("None");
			}

			if (inputMOFlowDosage === "") {
				inputMOFlowDoseUnit = "";

				this.byId("inputMOFlowDoseUnit").setValueState("None");
				this.byId("inputMOFlowDurUnit").setValueState("None");
				this.byId("inputMOFlowDur").setValueState("None");

			} else {
				if (inputMOFlowDoseUnit === "" ||
					inputMOFlowDur === "" ||
					inputMOFlowDurUnit === "") {
					isFail = true;
					this.byId("inputMOFlowDoseUnit").setValueState("Error");
					this.byId("inputMOFlowDurUnit").setValueState("Error");
					this.byId("inputMOFlowDur").setValueState("Error");
				} else {
					this.byId("inputMOFlowDoseUnit").setValueState("None");
					this.byId("inputMOFlowDurUnit").setValueState("None");
					this.byId("inputMOFlowDur").setValueState("None");
				}
			}

			//Flow rate duration
			if (inputMOFlowDur === "") {
				inputMOFlowDurUnit = "";
			}

			//Date from
			if (inputMODateFrom === null) {
				isFail = true;
				this.byId("inputMODateFrom").setValueState("Error");
			} else {
				this.byId("inputMODateFrom").setValueState("None");
			}

			//Time to
			if (inputMOTimeTo === "") {
				inputMOTimeTo = "PT00H00M00S";
			}

			if (isFail) {
				this.byId("inputMOMessageStrip").setVisible(true);
				return;
			} else {
				this.byId("inputMOMessageStrip").setVisible(false);
			}

			//Calculate Duration Again
			var value = parseInt(inputMODur);

			if (isNaN(value)) {
				inputMODateTo = null;
				inputMOTimeTo = "PT00H00M00S";
			}

			//Set time to date 
			inputMODateFrom.setHours(7, 0, 0, 0);

			if (!this.formatter.isOneDay(inputOrderTypeId)) {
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
					AprouidText: this.byId("inputAdminRoute").getSelectedItem().getText(),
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
					isValidated: true,
					Type: "MO",
					color: "none",
					TotalPrice: TotalPrice,
					orderDate: inputMODateFrom
				};
				moItemObject = this.moCreateTextforDisplayTree(moItemObject, infModel, bFlagShowDuration);

				if (moItemObject.ReqField) {
					moItemObject.triCBState = "Checked";
				}

				//Add to node
				node.push(moItemObject);
				jsonmodel.setProperty(numberPath, itemNumberMO);
				jsonmodel.setProperty(infModelPath, infModel);
				jsonmodel.setProperty(infPath, {});
				jsonmodel.setProperty(dosageUnitPath, "");
				jsonmodel.refresh();
				// if (this.savedRowIndex !== "") {
				// 	this.savedTableObject.expand(this.savedRowIndex);
				// }
				this.onCancelMOForMultiDialog();
			} else { //Edit Item

				itemNumberMO = parseInt(this.byId("itemNoMO").getValue());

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
				node.AprouidText = this.byId("inputAdminRoute").getSelectedItem().getText();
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
				node.isValidated = true;
				node.Type = "MO";
				node.color = "none";
				node.TotalPrice = TotalPrice;
				node.orderDate = node.DateFrom;

				if (node.ReqField) {
					node.triCBState = "Checked";
				}
				node = this.moCreateTextforDisplayTree(node, infModel, bFlagShowDuration);

				jsonmodel.setProperty(infModelPath, infModel);
				jsonmodel.setProperty(infPath, {});
				jsonmodel.refresh();
				this.fillBGColor();
				this.onCancelMOForMultiDialog();
			}
		},

		onDeleteItemForMultiDialog: function(oControlEvent) {
			//sap.ui.getCore().zIsDirty = true;
			var fullPath = oControlEvent.getSource().oPropagatedProperties.oBindingContexts.jsonmodel.getPath();
			var jsonmodel = this.getModel("jsonmodel");
			var cutIndex = fullPath.lastIndexOf("/");
			var arrayPath = fullPath.slice(0, cutIndex);
			var arrayIndex = fullPath.slice(cutIndex + 1);
			var arrayObject = jsonmodel.getObject(arrayPath);
			var itemNo = arrayObject[arrayIndex].ItemNo;
			var that = this;

			var dialog = new Dialog({
				title: 'Warning',
				type: 'Message',
				content: new sap.m.Text({
					text: 'Do you want to delete this item?'
				}),
				beginButton: new sap.m.Button({
					text: 'Confirm',
					press: function() {

						arrayObject.splice(arrayIndex, 1);

						if (fullPath.indexOf("moList") > -1) {
							var path = "/AddMultipleDialogData/infusionCreate";
							var infData = jsonmodel.getProperty(path);
							var infDataTemp = infData;
							for (var i = infData.length; i--;) {
								if (parseInt(infData[i].ItemNo) === parseInt(itemNo)) {
									infDataTemp.splice(i, 1);
								}
							}
							jsonmodel.setProperty(path, infDataTemp);
						}

						jsonmodel.refresh(true);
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

		onMOEditItemForMultiDialog: function(oControlEvent) {
			//this.saveSelectedDataForMultiDialog(oControlEvent);
			this.setAppBusy();

			var jsonmodel = this.getModel("jsonmodel");
			jsonmodel.setProperty("/AddMultipleDialogData/mode", "E");
			var mode = jsonmodel.getProperty("/AddMultipleDialogData/mode");
			var rowObject = jsonmodel.getProperty("/AddMultipleDialogData/moObject");

			//Set Data Back for Edit
			if (mode !== "D") {
				this.getDrugDetailForEditForMultiDialog(this.findDrugIdForVHForMultiDialog(jsonmodel, rowObject), rowObject);
			} else {
				//this.getDrugDetailForDisplay(this.findDrugIdForVHForMultiDialog(jsonmodel, rowObject), rowObject.Motx);
			}
		},

		saveSelectedDataForMultiDialog: function(oControlEvent) {
			this.savedPathMultiDialog = oControlEvent.getSource()._getPropertiesToPropagate().oBindingContexts.jsonmodel.getPath();
			this.savedRowIndexMultiDialog = oControlEvent.getSource().getParent().getParent().getParent().getIndex();
			this.savedTableObjectMultiDialog = oControlEvent.getSource().getParent().getParent().getParent().getParent();
		},

		findDrugIdForVHForMultiDialog: function(jsonmodel, rowObject) {
			var infusionArray = jsonmodel.getProperty("/AddMultipleDialogData/infusionCreate");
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

		getDrugDetailForEditForMultiDialog: function(drugId, currentObject) {
			var that = this;
			var jsonmodel = this.getModel("jsonmodel");
			var oDataModel = this.getModel();
			var readPath = "/DrugInfoSet(Drugid='" + drugId + "')/";

			var patientObj = jsonmodel.getProperty("/patientDetail");
			var filterStr = "Drugid eq '" + drugId + "' and Bewty eq '" + patientObj.BEWTY + "'";

			oDataModel.read(readPath, {
				urlParameters: {
					"$expand": "DosageUnitSet,InfusionDoseUnitSet,InfusionFRateDurUnitSet,InfusionFRateADRateSet,InfusionItemSet,StdOrdMOSet",
					"$filter": filterStr
				},
				success: function(oData, response) {

					//Set Flow Rate
					var pathFRateDurUnit = "/AddMultipleDialogData/flowrateDurUnit";
					jsonmodel.setProperty(pathFRateDurUnit, oData.InfusionFRateDurUnitSet.results);

					var pathFRateADRate = "/AddMultipleDialogData/flowrateADRate";
					jsonmodel.setProperty(pathFRateADRate, oData.InfusionFRateADRateSet.results);

					var pathDose = "/AddMultipleDialogData/dosageUnit";

					currentObject.BaseUnit = oData.BaseUnit;

					//Disable Fields
					if (oData.Indisdos === "X") {
						jsonmodel.setProperty(pathDose, "");
						that.byId("inputMODosage").setEnabled(false);
						that.byId("inputMODosageUnit").setEnabled(false);
						that.byId("inputMOIssue").setEnabled(true);
						that.byId("labelMOIssue").setRequired(true);
						that.byId("indisdos").setValue("X");

					} else {

						jsonmodel.setProperty(pathDose, oData.DosageUnitSet.results);

						if (oData.Strgthdos === "1" ||
							oData.Strgthdos === "2" ||
							oData.Strgthdos === "3") {
							that.byId("inputMODosageUnit").setEnabled(false);
						} else {
							that.byId("inputMODosageUnit").setEnabled(true);
						}

						that.byId("inputMODosage").setEnabled(true);
						that.byId("inputMODosageUnit").setEnabled(true);

						if (currentObject.Motypid === "40" ||
							currentObject.Motypid === "45" ||
							currentObject.Motypid === "60") {
							that.byId("inputMOIssue").setEnabled(false);
						} else if (currentObject.Motypid === "70" ||
							currentObject.Motypid === "80") {
							if (oData.DispPackage !== "") {
								that.byId("inputMOIssue").setEnabled(true);
								that.byId("labelMOIssue").setRequired(true);
							} else {
								that.byId("inputMOIssue").setEnabled(false);
								that.byId("inputMOIssueUnit").setValue("");
							}
						}

					}

					//jsonmodel.refresh();
					that.setAppNotBusy();
					//that._oMOItemDialog.open();
					//that.byId("moDetailInputSection").setVisible(true);
					//that.byId("MultipleMOEditToolbar").setVisible(true);
					that.setMOEditItemFieldsForMultiDialog(currentObject);
				},
				error: function(oError) {
					// that.debugJSONObject(oError);
				}
			});

		},

		validateMultipleDialogBeforeImport: function() {
			var jsonmodel = this.getModel("jsonmodel");
			var dialogImportObject = jsonmodel.getProperty("/AddMultipleDialogData");

			var resultMO = this.validateMO(dialogImportObject);
			var resultCO = this.validateCO(dialogImportObject);
			var resultPO = this.validatePO(dialogImportObject);

			if (resultMO.length + resultCO.length + resultPO.length === 0) {
				return true; //Pass
			} else {
				this.dialogErrorMessage("Please validate all items.", "Error", false);
				jsonmodel.refresh();
				this.fillBGColor();
				return false; //Not Pass
			}
		},

		validateMO: function(dialogImportObject) {
			var resultMO = [];
			for (var i = 0; i < dialogImportObject.moList.length; i++) {
				var moItem = dialogImportObject.moList[i];
				if (!moItem.isValidated) {
					moItem.color = "error";
					resultMO.push(moItem);
				} else {
					moItem.color = "none";
				}
			}
			return resultMO;
		},

		validateCO: function(dialogImportObject) {
			var resultCO = [];
			for (var i = 0; i < dialogImportObject.coList.length; i++) {
				var coItem = dialogImportObject.coList[i];
				if (!coItem.isvalidate) {
					coItem.color = "error";
					resultCO.push(coItem);
				} else {
					coItem.color = "none";
				}
			}
			return resultCO;
			//return [];
		},

		validatePO: function(dialogImportObject) {
			return [];
		},

		handleVHMultiVHClinicalOrderQuickSelect: function(oControlEvent) {

			this.setAppBusy();

			var selectedObj = oControlEvent.getParameters().selectedRow.getBindingContext().getObject();
			var currentObject = {};

			currentObject.isEnabled = false;
			currentObject.isValidated = false;

			this.getCoDetailForMultiDialog(selectedObj, currentObject);

			this.byId("multipleCOSearchInput").setValue("");

			this.setAppNotBusy();

		},

		getCoDetailForMultiDialog: function(selectedObj, currentObject) {

			var jsonmodel = this.getModel("jsonmodel");
			var that = this;

			var dialogModel = jsonmodel.getProperty("/AddMultipleDialogData");
			var patientInfo = jsonmodel.getProperty("/patientInfo");
			var outputMessage = jsonmodel.getProperty("/messageList");

			//var oDataModel		= this.getModel();
			//var readPath		= "/ClinicalOrderHelpSet(Talst='" + selectedObj.Talst + "')/";

			dialogModel.Mode = "C";

			this.getModel().callFunction("/CheckCODuplicate", {
				method: "GET",
				urlParameters: {
					ServiceCode: selectedObj.Talst,
					ServiceText: selectedObj.Ktext,
					NoDay: "",
					PatientNo: patientInfo.Patnr,
					CaseNo: patientInfo.Falnr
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
								outputMessage.push(oMsg);
								break;
							}
						}
					}

					var itemNumberCO = jsonmodel.getProperty("/AddMultipleDialogData/itemNumberCO") + 1;

					var today = new Date();
					today.setHours(0, 0, 0, 0);

					currentObject.createNew = true;

					currentObject.itemNo = itemNumberCO;
					currentObject.Type = "CO";
					currentObject.continuous = false;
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

					jsonmodel.setProperty("/AddMultipleDialogData/itemNumberCO", itemNumberCO);
					dialogModel.coList.push(currentObject);

					that.setMessagePopOver(outputMessage, that);
					jsonmodel.refresh(true);
					that.fillBGColor();

				},
				error: function(oError) {
					var error = JSON.parse(oError.responseText).error.message.value;
					that.dialogWarningMessage(error, "Invalid Action", false);
				}
			});
		},

		onCOEditItemForMultiDialog: function(oControlEvent) {
			this.saveSelectedDataForMultiDialog(oControlEvent);
			this.setAppBusy();

			var jsonmodel = this.getModel("jsonmodel");
			jsonmodel.setProperty("/AddMultipleDialogData/mode", "E");
			var mode = jsonmodel.getProperty("/AddMultipleDialogData/mode");
			var rowObject = jsonmodel.getObject(this.savedPathMultiDialog);

			//Set Data Back for Edit
			if (mode !== "D") {
				this.getCODetailForEditForMultiDialog(rowObject);
			} else {
				//this.getDrugDetailForDisplay(this.findDrugIdForVHForMultiDialog(jsonmodel, rowObject), rowObject.Motx);
			}

		},

		getCODetailForEditForMultiDialog: function(currentObject) {

			var jsonmodel = this.getModel("jsonmodel");
			var mode = jsonmodel.getProperty("/AddMultipleDialogData/mode");
			var oneDay = jsonmodel.getProperty("/AddMultipleDialogData/isOneDay");

			this.byId("hiddenMode").setValue(mode);

			this.byId("MultipleCOEditSection").setVisible(true);
			this.byId("MultipleCOEditToolbar").setVisible(true);

			if (oneDay === true) {
				this.byId("inputCOOneD").setSelected(true);
				this.byId("inputCOConD").setSelected(false);
			} else {
				this.byId("inputCOConD").setSelected(true);
				this.byId("inputCOOneD").setSelected(false);
			}

			this.byId("inputCOhierarchy").setValue(currentObject.hierarchy);
			this.byId("inputCOquan").setValue("1");

			this.byId("inputCODateFrom").setDateValue(currentObject.orderDate);
			this.byId("inputCODateTo").setDateValue(currentObject.orderDate);

			this.byId("inputCOTimeFrom").setDateValue(new Date());
			this.byId("inputCOTimeTo").setDateValue(new Date());

			this.setAppNotBusy();

		},

		clearAllCOFieldsForMultiDialog: function() {

			this.byId("inputCOOneD").setSelected(false);
			this.byId("inputCOConD").setSelected(false);

			this.byId("inputCOhierarchy").setValue("");
			this.byId("inputCOquan").setValue("");
			this.byId("inputCODateFrom").setValue("");
			this.byId("inputCODateTo").setValue("");
			this.byId("inputCOTimeFrom").setValue("");
			this.byId("inputCOTimeTo").setValue("");
			this.byId("inputCOComment").setValue("");

			//			this.getModel("jsonmodel").setProperty("/AddMultipleDialogData/coList", {});

		},

		onCancelCOForMultiDialog: function() {
			this.byId("MultipleCOEditSection").setVisible(false);
			this.byId("MultipleCOEditToolbar").setVisible(false);
			this.byId("multipleCOSearchInput").focus();

			//Clear Temp Value
			this.clearAllCOFieldsForMultiDialog();
		},

		onConfirmCOForMultiDialog: function() {

			var jsonmodel = this.getModel("jsonmodel");

			//this.onCalTotalPriceForMultiDialog();
			this.onCalCOForMultiDialog(false, true);
			//}

		},

		onCalCOForMultiDialog: function(fromCycle, saveMO) {
			//var that = this;
			//var jsonmodel = this.getModel("jsonmodel");
			//var patientDetail = jsonmodel.getProperty("/patientDetail");
			//var loggedOnUser = jsonmodel.getProperty("/loggedPhysicianInfo");
			//var vma = "";
			//
			//if (loggedOnUser.isPhysician === 'X') {
			//	vma = loggedOnUser.VMA;
			//} else {
			//	var overideVMA = jsonmodel.getProperty("/overridePhysicianInfo");
			//	vma = overideVMA.VMA;
			//}
			//that.saveMODataToJSONForMultiDialog();
		},

		//End Add Multiple MO/PO/CO Dialog - Functions
		//=============================================================================================
		hidePatInfo: function() {
			var oPanel = this.getView().byId("patInfoPanel");
			var jsonmodel = this.getModel("jsonmodel");
			if (oPanel.getVisible()) {
				oPanel.setVisible(false);
				// this.getView().byId("orderReviewHomePageId").setTitle(jsonmodel.getProperty("/patientInfo/Fullname"));
				this.getView().byId("sIdTextTitle").setText(jsonmodel.getProperty("/patientInfo/Fullname"));
			} else {
				oPanel.setVisible(true);
				// this.getView().byId("orderReviewHomePageId").setTitle("Doctor’s Order");
				this.getView().byId("sIdTextTitle").setText("Doctor’s Order");
			}
		},

		//=============================================================================================
		//Start Single CO Edit Dialog - Functions

		saveSelectedDataForSingle: function(oControlEvent) {

			this.savedPathSingleDialog = oControlEvent.getSource()._getPropertiesToPropagate().oBindingContexts.jsonmodel.getPath();
			this.savedRowIndexSingleDialog = oControlEvent.getSource().getParent().getParent().getIndex();
			this.savedTableObjectSingleDialog = oControlEvent.getSource().getParent().getParent().getParent();
		},

		onOpenCOItemDialogForSingle: function() {
			if (!this._oCOItemDialog) {
				this._oCOItemDialog = sap.ui.xmlfragment("com.siph.orderset.entry.view.orderreview.SingleCOEditDialog", this);
				this.getView().addDependent(this._oCOItemDialog);

				//Default Value
				var inputCOQty = sap.ui.getCore().byId("inputCOQty");
				var hiddenMode = sap.ui.getCore().byId("hiddenMode");
				inputCOQty.setValue("1");
				hiddenMode.setValue("C"); //Create Mode
			}

			this._oCOItemDialog.open();
		},

		openSingleCOEdit: function(rowObject) {
			this.onOpenCOItemDialogForSingle();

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
		},

		closeCOItemDialogForSingle: function() {
			if (this._oCOItemDialog) {
				this._oCOItemDialog.close();
				this._oCOItemDialog.destroy();
				this._oCOItemDialog = undefined;
			}
		},

		onOKCOItemDialogForSingle: function() {
			var that = this;
			var jsonmodel = this.getModel("jsonmodel");
			var node = jsonmodel.getObject(this.savedPathSingleDialog);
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

					that.closeCOItemDialogForSingle();
					//that.setMessagePopOver(outputMessageArray, that);
					jsonmodel.refresh();
					that.fillBGColor();

				},
				error: function(oError) {
					var error = JSON.parse(oError.responseText).error.message.value;
					that.dialogWarningMessage(error, "Invalid Action", false);
				}
			});

		},

		addDummyRow: function(list) {
			var dummyObj = {
				"type": "DUMMY",
				"IsNew": false,
				"ActiveFlag": "X"
			};
			if (list.length > 0) {
				var iNum = this.getView().byId("OneDayTable").getVisibleRowCount();
				iNum += Math.round(iNum / 2);
				for (var i = 0; i < iNum; i++) {
					list.push(dummyObj);
				}
			}
		},

		//End Single CO Edit Dialog - Functions
		//=============================================================================================

		sortOrder: function(Array) {

			if (Array === []) {
				return;
			}
			var sortedArray = Array;

			for (var i = sortedArray.length - 1; i > 0; i--) {
				if (sortedArray[i].type === "DUMMY") {
					sortedArray.splice(i, 1);
				}
			}

			// BOI zatosabap04 sort for logic review order mode
			if (this.getModel("jsonmodel").getProperty("/reviewOrderMode")) {
				sortedArray = this.sortOrderByReviewOrderMode(sortedArray);
			} else {
				// EOI zatosabap04 sort for logic review order mode

				//1. Sort by Perform Date
				sortedArray = this.sortOrderByPerformDate(sortedArray);
				//2. Sort by Order Type
				sortedArray = this.sortOrderByType(sortedArray);
				//3. Sort by Created Date
				sortedArray = this.sortOrderByCreatedDate(sortedArray);

				//var jsonmodel = this.getModel("jsonmodel");
				//var reviewModel = jsonmodel.getProperty("/reviewModel");

				//this.getOrderReviewHomeRootView().byId("OneDayTable").setVisibleRowCount(this.formatter.countRowForDoctorOrd(reviewModel.orderListOneDay, reviewModel.showInactive));
			}
			this.addDummyRow(sortedArray);

			return sortedArray;

		},

		sortOrderByPerformDate: function(Array) {
			var that = this;
			Array.sort(function(a, b) {
				var date1 = "";
				var time1 = "";
				var date2 = "";
				var time2 = "";
				var hour = "";
				var min = "";

				//console.log(a);
				if (a.type === "CO") {
					date1 = a.CreateDate;
					time1 = a.CreateTime;
				} else if (a.type === "PO") {
					date1 = a.PerformDate;
					time1 = a.PerformTime;
				} else {
					date1 = a.DateFrom;
					time1 = a.TimeFrom;
				}

				hour = time1.substring(0, 2);
				min = time1.substring(3, 5);
				if (date1) {
					date1.setHours(hour, min);
				} else {
					return 0;
				}

				if (b.type === "CO") {
					date2 = b.CreateDate;
					time2 = b.CreateTime;
				} else if (b.type === "PO") {
					date2 = b.PerformDate;
					time2 = b.PerformTime;
				} else {
					if (that.formatter.isReconcileByMOTypeID(b.Motypid)) {
						date2 = b.DateTo;
						time2 = b.TimeTo;
					} else {
						date2 = b.DateFrom;
						time2 = b.TimeFrom;
					}
				}

				hour = time2.substring(0, 2);
				min = time2.substring(3, 5);
				if (date2) {
					date2.setHours(hour, min);
				} else {
					return 0;
				}

				var x = date1;
				var y = date2;
				if (x < y) {
					return 1;
				}
				if (x > y) {
					return -1;
				}
				return 0;
			});

			return Array;
		},

		sortOrderByType: function(Array) {

			Array.sort(function(a, b) {
				var type1 = "";
				var type2 = "";

				if (a.type === "PO") {
					type1 = 3;
				} else if (a.type === "CO") {
					type1 = 2;
				} else if (a.type === "MO") {
					type1 = 1;
				}

				if (b.type === "PO") {
					type2 = 3;
				} else if (a.type === "CO") {
					type2 = 2;
				} else if (a.type === "MO") {
					type2 = 1;
				}

				var x = type1;
				var y = type2;
				if (x < y) {
					return 1;
				}
				if (x > y) {
					return -1;
				}
				return 0;
			});

			return Array;
		},

		sortOrderByCreatedDate: function(Array) {

			Array.sort(function(a, b) {
				var date1 = "";
				var time1 = "";
				var date2 = "";
				var time2 = "";
				var hour = "";
				var min = "";

				date1 = a.CreateDate;
				time1 = a.CreateTime;

				hour = time1.substring(0, 2);
				min = time1.substring(3, 5);

				date1.setHours(hour, min);

				date2 = b.CreateDate;
				time2 = b.CreateTime;

				hour = time2.substring(0, 2);
				min = time2.substring(3, 5);

				date2.setHours(hour, min);

				var x = date1;
				var y = date2;
				if (x < y) {
					return 1;
				}
				if (x > y) {
					return -1;
				}
				return 0;
			});

			return Array;

		},

		sortArrayByKey: function(aArray, sKey) {
			aArray.sort(function(a, b) {
				if (a[sKey] < b[sKey]) {
					return -1;
				}
				if (a[sKey] > b[sKey]) {
					return 1;
				}
				return 0;
			});

			return aArray;
		},

		// zatosabap04 sort MO by admin_group
		sortOrderByReviewOrderMode: function(Array) {
			var sortConfig = this.getOwnerComponent().getServerConstant("CO_ADMIN_ROUTE_GRP_SORT_IPDMAR");
			var sortBy = sortConfig.split(",");
			if (sortBy.lenght < 3) {
				return;
			}
			var sortTypeConfig = this.getOwnerComponent().getServerConstant("CO_SEQ_ORD_PDF");
			var aSortType = sortTypeConfig.split(",");
			for (var i = aSortType.length - 1; i >= 0; i--) {
				if (aSortType[i] !== "PO" && aSortType[i] !== "CO" && aSortType[i] !== "MO") {
					aSortType.splice(i, 1);
				}
			}

			var oType = {
				PO: "PorderTxt",
				CO: "ServiceText",
				MO: "DrugName"
			};

			Array.sort(function(a, b) {

				var group1 = "0",
					type1 = "0",
					name1 = "",
					date1 = "",
					time1 = "",
					group2 = "0",
					type2 = "0",
					name2 = "",
					date2 = "",
					time2 = "";

				/* A */
				/* a.AdminRouteGroup */
				if (a.IsNew) {
					group1 = "4";
				} else if (a.AdminRouteGroup === sortBy[0]) {
					group1 = "3";
				} else if (a.AdminRouteGroup === sortBy[1]) {
					group1 = "2";
				} else if (a.AdminRouteGroup === sortBy[2]) {
					group1 = "1";
				}

				/* a.type, a.name */
				// if (a.type === "MO") {
				// 	type1 = "3";
				// 	name1 = a.DrugName;
				// } else if (a.type === "PO") {
				// 	type1 = "2";
				// 	name1 = a.PorderTxt;
				// } else if (a.type === "CO") {
				// 	type1 = "1";
				// 	name1 = a.ServiceText;
				// }
				if (a.IsNew) {
					type1 = "4";
				} else if (a.type === aSortType[0]) {
					type1 = "3";
					name1 = a[oType[aSortType[0]]];
				} else if (a.type === aSortType[1]) {
					type1 = "2";
					name1 = a[oType[aSortType[1]]];
				} else if (a.type === aSortType[2]) {
					type1 = "1";
					name1 = a[oType[aSortType[2]]];
				}

				/* B */
				/* b.AdminRouteGroup */
				if (b.IsNew) {
					group2 = "4";
				} else if (b.AdminRouteGroup === sortBy[0]) {
					group2 = "3";
				} else if (b.AdminRouteGroup === sortBy[1]) {
					group2 = "2";
				} else if (b.AdminRouteGroup === sortBy[2]) {
					group2 = "1";
				}

				/* b.type, b.name */
				// if (b.type === "MO") {
				// 	type2 = "3";
				// 	name2 = b.DrugName;
				// } else if (b.type === "PO") {
				// 	type2 = "2";
				// 	name2 = b.PorderTxt;
				// } else if (b.type === "CO") {
				// 	type2 = "1";
				// 	name2 = b.ServiceText;
				// }
				if (b.IsNew) {
					type2 = "4";
				} else if (b.type === aSortType[0]) {
					type2 = "3";
					name2 = b[oType[aSortType[0]]];
				} else if (b.type === aSortType[1]) {
					type2 = "2";
					name2 = b[oType[aSortType[1]]];
				} else if (b.type === aSortType[2]) {
					type2 = "1";
					name2 = b[oType[aSortType[2]]];
				}

				/* date compare */
				date1 = a.CreateDate;
				time1 = a.CreateTime;

				var hour = time1.substring(0, 2);
				var min = time1.substring(3, 5);

				date1.setHours(hour, min);

				date2 = b.CreateDate;
				time2 = b.CreateTime;

				hour = time2.substring(0, 2);
				min = time2.substring(3, 5);

				date2.setHours(hour, min);

				var x = "",
					y = "";

				function compareName() {
					if (name1 < name2) {
						x = x.concat("2");
						y = y.concat("1");
					}
					if (name1 > name2) {
						x = x.concat("1");
						y = y.concat("2");
					}
				}

				function compareDate() {
					if (date1 < date2) {
						x = x.concat("1");
						y = y.concat("2");
					}
					if (date1 > date2) {
						x = x.concat("2");
						y = y.concat("1");
					}
				}

				try {
					// x = group1.concat(type1);
					// y = group2.concat(type2);
					x = type1.concat(group1);
					y = type2.concat(group2);

					if (a.type === "MO" || b.type === "MO") {
						compareName();
						compareDate();
					} else {
						compareDate();
						compareName();
					}

					x = parseInt(x);
					y = parseInt(y);
				} catch (e) {
					// console.log(e.toString());
				}
				if (x < y) {
					return 1;
				}
				if (x > y) {
					return -1;
				}
				return 0;
			});

			return Array;
		},

		getOrderReviewHomeRootView: function() {
			return sap.ui.getCore().byId("application-ZORDERSET-create-component---orderReviewHomeTarget"); //for Deploy
			// return sap.ui.getCore().byId("application-orderset-entry-component---orderReviewHomeTarget"); //for Local (Change Fiori Sandbox follow Fiori FD1 Configurable)
		},

		buildOrderSetHeaderTree: function(oData) {
			var previosGroup = "";
			var child = {
				nodes: []
			};
			var masterList = oData.results;
			var tree = [{
				title: "Favorite",
				icon: "sap-icon://favorite",
				OrdersetId: "",
				OrdersetVersion: "",
				nodes: []
			}, {
				title: "General",
				icon: "",
				OrdersetId: "",
				OrdersetVersion: "",
				nodes: []
			}];

			for (var i = 0; i < masterList.length; i++) {

				if (masterList[i].OrdersetGroup === "FAVORITE") { //Favorite Order Set
					var favorite = {
						title: masterList[i].OrdersetName,
						icon: "",
						OrdersetId: masterList[i].OrdersetId,
						OrdersetVersion: masterList[i].OrdersetVersion,
						nodes: []
					};
					tree[0].nodes.push(favorite);
				} else if (masterList[i].OrdersetGroup === "") { //Order Set with No Group
					// if (child.nodes.length > 0) {
					// 	tree[1].nodes.push(child);
					// 	child = {
					// 		nodes: []
					// 	};
					// }
					var childNoGroup = {
						title: masterList[i].OrdersetName,
						icon: "",
						OrdersetId: masterList[i].OrdersetId,
						OrdersetVersion: masterList[i].OrdersetVersion,
						nodes: []
					};
					tree[1].nodes.push(childNoGroup);
				} else if (previosGroup !== masterList[i].OrdersetGroup) { //Order Set with Group (Starting new node for group)
					// if (child.nodes.length > 0) {
					// 	tree[1].nodes.push(child);
					// }

					child = {
						title: masterList[i].OrdersetGroup,
						icon: "sap-icon://folder",
						nodes: [{
							title: masterList[i].OrdersetName,
							icon: "",
							OrdersetId: masterList[i].OrdersetId,
							OrdersetVersion: masterList[i].OrdersetVersion,
							nodes: []
						}]
					};

					previosGroup = masterList[i].OrdersetGroup;
					tree[1].nodes.push(child);

				} else if (previosGroup === masterList[i].OrdersetGroup) { //Order Set with Group (Same group)
					var child2 = {
						title: masterList[i].OrdersetName,
						icon: "",
						OrdersetId: masterList[i].OrdersetId,
						OrdersetVersion: masterList[i].OrdersetVersion,
						nodes: []
					};
					child.nodes.push(child2);
				}
			}
			return tree;
		},

		getAndSetPhysicianInfoWithVMA: function(sVMA) {
			var oDataModel = this.getModel();
			var jsonmodel = this.getModel("jsonmodel");
			var path = "/PhysicianInfoSet('" + sVMA + "')";
			oDataModel.metadataLoaded(true).then(
				function() {
					oDataModel.read(path, {
						success: function(oData, response) {
							oData.VMA = oData.VMA.replace(/^0+/, '');
							jsonmodel.setProperty("/loggedPhysicianInfo", oData);
						}
					});
				},
				function() {
					// Display error information so that the user knows that the application does not work.
					// that.navigateToErrorPage();
				});
		},

		getAllMOOrderType: function(sMode) {
			var oDataModel = this.getModel();
			var jsonmodel = this.getModel("jsonmodel");

			var filterStrIPD = "Bewty eq 'I' and Mode eq '" + sMode + "'"; //IPD
			var filterStrOPD = "Bewty eq 'O' and Mode eq '" + sMode + "'"; //OPD
			var filterStrAll = "Bewty eq 'A' and Mode eq '" + sMode + "'"; //All

			oDataModel.read("/MOHelpOrderTypeSet", {
				urlParameters: {
					"$filter": filterStrIPD
				},
				success: function(oData, response) {
					jsonmodel.setProperty("/cacheIPDMOOrderType", oData.results);
				}
			});

			oDataModel.read("/MOHelpOrderTypeSet", {
				urlParameters: {
					"$filter": filterStrOPD
				},
				success: function(oData, response) {
					jsonmodel.setProperty("/cacheOPDMOOrderType", oData.results);
				}
			});

			oDataModel.read("/MOHelpOrderTypeSet", {
				urlParameters: {
					"$filter": filterStrAll
				},
				success: function(oData, response) {
					jsonmodel.setProperty("/cacheAllMOOrderType", oData.results);
				}
			});
		},

		focusRowInput: function(sKey, sValue) {
			setTimeout(function() {
				var selector = "div[data-" + sKey + "=\"" + sValue + "\"]";
				$(selector).find('input').focus();
			}, 200);
		},

		focusRowCheckbox: function(sKey, sValue) {
			setTimeout(function() {
				var selector = "span[data-" + sKey + "=\"" + sValue + "\"]";
				$(selector).find('span').focus();
			}, 200);
		},

		sortOrderByTypeManual: function(order, sortOption) {
			order.sort(function sortOrder(a, b) {
				var type1 = {},
					type2 = {};
				var x = {},
					y = {};

				if (b.type === "DUMMY") {
					type1.id = 40;
				} else if (a.type === "PO") {
					type1.id = 30;
					type1.desc = a.PorderTxt + "" + a.Subtitle;
				} else if (a.type === "CO") {
					type1.id = 20;
					type1.desc = a.line1 + "" + a.Subtitle;
				} else if (a.type === "MO") {
					type1.id = 10;
					// if (a.CpoeType.toUpperCase() === "IV INFUSION") {
					// 	type1.id = 14;
					// } else if (a.CpoeType.toUpperCase() === "IV FLUID") {
					// 	type1.id = 13;
					// } else {
					// 	if (a.RouteCategory && a.RouteCategory.toUpperCase() === "INT") {
					// 		type1.id = 12;
					// 	} else if (a.RouteCategory && a.RouteCategory.toUpperCase() === "EXT") {
					// 		type1.id = 11;
					// 	} else {
					// 		type1.id = 10;
					// 	}
					// }
					type1.desc = a.DrugName + "" + a.descrText + "" + a.Prncstx;
				}
				if (b.type === "DUMMY") {
					type2.id = 40;
				} else if (b.type === "PO") {
					type2.id = 30;
					type2.desc = b.PorderTxt + "" + b.Subtitle;
				} else if (b.type === "CO") {
					type2.id = 20;
					type2.desc = b.line1 + "" + b.Subtitle;
				} else if (b.type === "MO") {
					type2.id = 10;
					// if (b.CpoeType.toUpperCase() === "IV INFUSION") {
					// 	type2.id = 14;
					// } else if (b.CpoeType.toUpperCase() === "IV FLUID") {
					// 	type2.id = 13;
					// } else {
					// 	if (b.RouteCategory && b.RouteCategory.toUpperCase() === "INT") {
					// 		type2.id = 12;
					// 	} else if (b.RouteCategory && b.RouteCategory.toUpperCase() === "EXT") {
					// 		type2.id = 11;
					// 	} else {
					// 		type2.id = 10;
					// 	}
					// }
					type2.desc = b.DrugName + "" + b.descrText + "" + b.Prncstx;
				}

				if (sortOption === "Ascending") {
					x.id = type1.id;
					y.id = type2.id;

					x.desc = type1.desc;
					y.desc = type2.desc;
				} else {
					x.id = type2.id;
					y.id = type1.id;

					x.desc = type2.desc;
					y.desc = type1.desc;
				}
				if (x.id === 40 || y.id === 40) {
					return -1;
				}
				if (x.id < y.id) {
					return 1;
				}
				if (x.id > y.id) {
					return -1;
				}

				if (x.id === y.id) {
					return x.desc.localeCompare(y.desc);
				}

			});
		},

		showVMAInputDialog: function(fnCallBackOK) {
			var jsonmodel = this.getModel("jsonmodel");
			var oDataModel = this.getModel();
			var oPatientDetail = jsonmodel.getProperty("/patientDetail");

			var oModelDialogVMAPhysician = new sap.ui.model.json.JSONModel();
			oModelDialogVMAPhysician.setData({
				Title: "Please enter Physician ID",
				VMAPhysician: "",
				Name: "",
				Surname: ""
			});
			if (!this._oVMAPhysicianDialog) {
				this._oVMAPhysicianDialog = sap.ui.xmlfragment("com.siph.orderset.entry.view.orderreview.DialogVMAPhysician", this);
				this.getView().addDependent(this._oVMAPhysicianDialog);
				this._oVMAPhysicianDialog.setEscapeHandler(this.fnOnCloseVMAPhysicianDialog.bind(this));
				this._oVMAPhysicianDialog.CallBackFunction = fnCallBackOK;
				this._oVMAPhysicianDialog.addStyleClass("sapUiSizeCompact");
				this._oVMAPhysicianDialog.setModel(oModelDialogVMAPhysician, "Text");
			}
			this._oVMAPhysicianDialog.open();

			// var dialog = new sap.m.Dialog({
			// 	title: 'Please enter Physician ID',
			// 	type: 'Message',
			// 	content: [
			// 		new sap.m.Input({
			// 			width: '100%',
			// 			maxLength: 10,
			// 			value: '',
			// 			type: sap.m.InputType.Text,
			// 			showValueStateMessage: false,
			// 			submit: function(oControlEvent) {
			// 				oControlEvent.getSource().getParent().getBeginButton().firePress();
			// 			}
			// 		}),
			// 		new sap.m.MessageStrip({
			// 			type: sap.ui.core.MessageType.Error,
			// 			text: '',
			// 			showIcon: true,
			// 			visible: false
			// 		}),
			// 		new HorizontalLayout({
			// 			content: [
			// 				new VerticalLayout({
			// 					width: '180px',
			// 					content: [
			// 						new sap.m.Text({
			// 							text: 'Prescribing Department:'
			// 						}),
			// 						new sap.m.Text({
			// 							text: 'Prescribing OU:'
			// 						})
			// 					]
			// 				}),
			// 				new VerticalLayout({
			// 					content: [
			// 						new sap.m.Text({
			// 							text: oPatientDetail.DEPTOU
			// 						}),
			// 						new sap.m.Text({
			// 							text: oPatientDetail.TREAOU
			// 						})
			// 					]
			// 				})
			// 			]
			// 		})
			// 	],
			// 	beginButton: new sap.m.Button({
			// 		text: 'Submit',
			// 		press: function() {
			// 			var oInput = dialog.getContent()[0];
			// 			var oMsgError = dialog.getContent()[1];
			// 			var sText = oInput.getValue();
			// 			if (sText === "") {
			// 				oInput.setValueState(sap.ui.core.ValueState.Error);
			// 				oMsgError.setText("Please input Physician ID.");
			// 				oMsgError.setVisible(true);
			// 				return;
			// 			}
			// 			//Check if VMA is valid
			// 			var path = "/PhysicianInfoSet('" + sText + "')";
			// 			oDataModel.read(path, {
			// 				success: function(oData, response) {
			// 					if (oData.isPhysician === "X") {
			// 						oData.VMA = oData.VMA.replace(/^0+/, '');
			// 						jsonmodel.setProperty("/overridePhysicianInfo", oData);
			// 						fnCallBackOK();
			// 						dialog.close();
			// 					} else {
			// 						oInput.setValueState(sap.ui.core.ValueState.Error);
			// 						oMsgError.setText("This VMA is not Physician.");
			// 						oMsgError.setVisible(true);
			// 					}
			// 				},
			// 				error: function(error) {
			// 					oMsgError.setText("Cannot validate Physician VMA.");
			// 					oMsgError.setVisible(true);
			// 				}
			// 			});
			// 		}
			// 	}),
			// 	endButton: new sap.m.Button({
			// 		text: 'Cancel',
			// 		press: function() {
			// 			var win = window.open(window.location, "_self");
			// 			win.close();
			// 			dialog.close();
			// 		}
			// 	}),
			// 	afterClose: function() {
			// 		dialog.destroy();
			// 	}
			// });

			// dialog.open();
		},

		fnOnSuggestVMAPhysicianName: function(oEvent) {
			var oItemDesc = oEvent.getSource();
			var sValue = oEvent.getParameter("suggestValue");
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

		fnOnVMAPhysicianSelect: function(oEvent) {
			var oSelected = oEvent.getParameters().selectedRow.getBindingContext().getObject();
			var oModelDialogVMAPhysician = new sap.ui.model.json.JSONModel();
			oModelDialogVMAPhysician = this._oVMAPhysicianDialog.getModel("Text");
			oModelDialogVMAPhysician.setData({
				Title: "Please enter Physician ID",
				PhysicianID: oSelected.PhysicianID,
				PhysicianName: oSelected.PhysicianName + " " + oSelected.PhysicianLastName
			});
			oModelDialogVMAPhysician.refresh();
			sap.ui.getCore().byId("sIdVMAPhysician").setValue(oSelected.PhysicianID);
		},

		// fnOnSubmitVMAPhysicianSearch: function(oEvent) {
		// 	var oDataModel = this.getModel();
		// 	var jsonmodel = this.getModel("jsonmodel");
		// 	var oInput = this._oVMAPhysicianDialog.getContent()[1];
		// 	var oMsgError = this._oVMAPhysicianDialog.getContent()[2];
		// 	var sText = oInput.getValue();
		// 	if (sText === "") {
		// 		oInput.setValueState(sap.ui.core.ValueState.Error);
		// 		oMsgError.setText("Please input Physician ID.");
		// 		oMsgError.setVisible(true);
		// 		return;
		// 	}
		// 	//Check if VMA is valid
		// 	this.fnSearchPhysician(sText);
		// },

		fnOnOKVMAPhysician: function(oEvent) {
			var oInput = this._oVMAPhysicianDialog.getContent()[1];
			var oMsgError = this._oVMAPhysicianDialog.getContent()[2];
			var sText = oInput.getValue();
			if (sText === "") {
				oInput.setValueState(sap.ui.core.ValueState.Error);
				oMsgError.setText("Please input Physician ID.");
				oMsgError.setVisible(true);
				return;
			}
			//Check if VMA is valid
			var oDataModel = this.getModel();
			var jsonmodel = this.getModel("jsonmodel");
			var that = this;
			var path = "/PhysicianInfoSet('" + sText + "')";
			oDataModel.read(path, {
				success: function(oData, response) {
					var oModelDialogVMAPhysician = new sap.ui.model.json.JSONModel();
					oModelDialogVMAPhysician = that._oVMAPhysicianDialog.getModel("Text");
					if (oData.VMA) {
						oData.VMA = oData.VMA.replace(/^0+/, '');
					}
					oModelDialogVMAPhysician.setData({
						Title: "Please enter Physician ID",
						PhysicianID: (oData.VMA) ? oData.VMA : "",
						PhysicianName: (oData.Name) ? oData.Name : ""
					});
					if (oData.isPhysician === "X") {
						oData.VMA = oData.VMA.replace(/^0+/, '');
						jsonmodel.setProperty("/overridePhysicianInfo", oData);
						var oCallBack = that._oVMAPhysicianDialog.CallBackFunction;
						oCallBack();
						that._oVMAPhysicianDialog.close();
						that.fnCloseVMAPhysicianDialog();
					} else {
						oInput.setValueState(sap.ui.core.ValueState.Error);
						oMsgError.setText("This VMA is not Physician.");
						oMsgError.setVisible(true);
					}
				},
				error: function(error) {
					oMsgError.setText("Cannot validate Physician VMA.");
					oMsgError.setVisible(true);
				}
			});
		},

		fnOnCloseVMAPhysicianDialog: function(oEvent) {
			var win = window.open(window.location, "_self");
			win.close();
			this.fnCloseVMAPhysicianDialog();
		},

		fnCloseVMAPhysicianDialog: function() {
			if (this._oVMAPhysicianDialog) {
				this._oVMAPhysicianDialog.close();
				this._oVMAPhysicianDialog.destroy();
				this._oVMAPhysicianDialog = undefined;
			}
		},

		fnOnSelectedPOCOSTAT: function(oEvent) {
			var oJSONModel = this.getModel("jsonmodel");
			// var sTextStat = this.getResourceBundle().getText("cbCommentSTAT");
			// var txtComment = oEvent.getSource().getBindingContext("jsonmodel").getObject().Comment;
			if (oEvent.getParameters().selected) {
				// var sTextEmergency = this.getResourceBundle().getText("cbCommentEmergency");
				// txtComment = txtComment.replace(sTextEmergency, "");
				// txtComment = txtComment.trim();
				// if (txtComment !== "") {
				// 	sTextStat = sTextStat + " ";
				// }
				// txtComment = sTextStat + txtComment;
				oEvent.getSource().getBindingContext("jsonmodel").getObject().Priority = 1;
			} else {
				// replace all
				// txtComment = txtComment.replace(new RegExp(sTextStat, "g"), "");
				// txtComment = txtComment.replace(new RegExp(sTextStat.trim(), "g"), "");
				// txtComment = txtComment.trim();
				oEvent.getSource().getBindingContext("jsonmodel").getObject().Priority = 0;
			}
			// oEvent.getSource().getBindingContext("jsonmodel").getObject().Comment = txtComment;
			oJSONModel.refresh();
		},

		fnOnSelectedPOCOEmergency: function(oEvent) {
			var oJSONModel = this.getModel("jsonmodel");
			// var sTextEmergency = this.getResourceBundle().getText("cbCommentEmergency");
			// var txtComment = oEvent.getSource().getBindingContext("jsonmodel").getObject().Comment;

			if (oEvent.getParameters().selected) {
				// var sTextStat = this.getResourceBundle().getText("cbCommentSTAT");
				// txtComment = txtComment.replace(sTextStat, "");
				// txtComment = txtComment.trim();
				// if (txtComment !== "") {
				// 	sTextEmergency = sTextEmergency + " ";
				// }
				// txtComment = sTextEmergency + txtComment;
				oEvent.getSource().getBindingContext("jsonmodel").getObject().Priority = 2;
			} else {
				// replace all
				// txtComment = txtComment.replace(new RegExp(sTextEmergency, "g"), "");
				// txtComment = txtComment.replace(new RegExp(sTextEmergency.trim(), "g"), "");
				// txtComment = txtComment.trim();
				oEvent.getSource().getBindingContext("jsonmodel").getObject().Priority = 0;
			}
			// oEvent.getSource().getBindingContext("jsonmodel").getObject().Comment = txtComment;
			oJSONModel.refresh();
		},

		// zatosabap04 set footer bar message
		showfooterStatusMessage: function(message, msgType, delayTime) {
			var oJSONModel = this.getModel("jsonmodel");
			var footerMessage = {};
			footerMessage.visible = true;
			footerMessage.message = message;

			switch (msgType) {
				case 'S':
					footerMessage.icon = "sap-icon://message-success";
					footerMessage.color = "#4BB543";
					break;
				case 'E':
					footerMessage.icon = "sap-icon://message-error";
					footerMessage.color = "#f9aea2";
					break;
				case 'W':
					footerMessage.icon = "sap-icon://message-warning";
					footerMessage.color = "#fef9c5";
					break;
				case 'C':
					footerMessage.icon = "sap-icon://sys-cancel-2";
					footerMessage.color = "#a5b2bb8f";
					break;
				default:
					footerMessage.icon = "sap-icon://message-information";
					footerMessage.color = "#D5E1EC";
			}
			oJSONModel.setProperty("/footerMessage", footerMessage);
			oJSONModel.refresh();

			setTimeout(function() {
				oJSONModel.setProperty("/footerMessage/visible", false);
				oJSONModel.refresh();
			}, delayTime);
		}

	});

});