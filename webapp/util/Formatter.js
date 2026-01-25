sap.ui.define([
	"sap/ui/core/format/NumberFormat",
	"sap/ui/core/format/DateFormat",
	"sap/ca/ui/model/format/FormattingLibrary",
	"sap/ca/ui/model/format/FileSizeFormat"
], function(NumberFormat, DateFormat, FormattingLibrary, FileSizeFormat) {
	"use strict";

	var formatCurrencyValue = function(sValue) {
		if (!sValue) {
			return "";
		}

		var locale = new sap.ui.core.Locale("en-US");
		var oFormatOptions = {
			minFractionDigits: 2,
			maxFractionDigits: 2
		};

		var oFloatFormatter = NumberFormat.getFloatInstance(oFormatOptions, locale);

		return oFloatFormatter.format(sValue);
	};

	// create a function that converts Strings into Dates
	var fConvert = function(sDate) {
		var oDate = sDate;
		if (typeof sDate === "string") {
			// Handle the format /Date(miliseconds)/
			if (sDate.indexOf("Date") != -1) {
				sDate = sDate.substring(sDate.indexOf("(") + 1, sDate
					.indexOf(")"));
				sDate = new Number(sDate);
			}
			oDate = new Date(sDate);
		} else if (typeof sDate !== "object" || sDate === null) {
			// console.warn("DateTimeFormatter:: Neither a Date Object nor a
			// String was passed. Unable to format " + typeof sDate);
			oDate = "";
		}
		return oDate;
	};

	var fRecursiveCountRow = function(node, count, isReviewMode) {
		if (node.children !== undefined) {
			for (var i = 0; i < node.children.length; i++) {
				var currentObject = node.children[i];
				if (isReviewMode) {
					if (currentObject.triCBState === "Checked" || currentObject.triCBState === "Mixed") {
						count++;
					}
				} else {
					count++;
				}
				if (currentObject.isFolder) {
					var oldCount = count;
					count = fRecursiveCountRow(currentObject, count, isReviewMode);
					if (isReviewMode && currentObject.cardinality === "S" && count > oldCount) {
						count++;
					}
				}
			}
		}
		return count;
	};

	var selfObj = {

		formatLongDate: function(oDate, bUTC) {
			var formatter = DateFormat.getDateTimeInstance({
				pattern: "dd/MM/yyyy HH:mm:ss"
			}, sap.ui.getCore().getConfiguration().getLocale());

			oDate = fConvert(oDate);
			if (oDate === "") {
				return "";
			}
			return formatter.format(oDate, bUTC);
		},

		formatShortDate: function(oDate, bUTC) {
			var formatter = DateFormat.getDateTimeInstance({
				pattern: "dd/MM/yyyy"
			}, sap.ui.getCore().getConfiguration().getLocale());

			oDate = fConvert(oDate);
			if (oDate === "") {
				return "";
			}
			return formatter.format(oDate, bUTC);
		},

		formatShortDashDate: function(oDate, bUTC) {
			var formatter = DateFormat.getDateTimeInstance({
				pattern: "YYYY-MM-dd"
			}, sap.ui.getCore().getConfiguration().getLocale());

			oDate = fConvert(oDate);
			if (oDate === "") {
				return "";
			}
			return formatter.format(oDate, bUTC);
		},

		formatPatternDate: function(oDate, sPattern, bUTC) {
			var formatter = DateFormat.getDateTimeInstance({
				pattern: sPattern
			});

			oDate = fConvert(oDate);
			if (oDate === "") {
				return "";
			}
			return formatter.format(oDate, bUTC);
		},

		formatLongDateLocal: function(oDate) {
			return selfObj.formatLongDate(oDate, false);
		},

		formatShortDateLocal: function(oDate) {
			return selfObj.formatShortDate(oDate, false);
		},

		formatShortDashDatefromDate: function(oDate) {
			if (oDate) {
				var sMonth = (oDate.getMonth() + 1).toString();
				if (oDate.getMonth() < 9) {
					sMonth = "0" + sMonth;
				}
				var sDate = (oDate.getDate()).toString();
				if (oDate.getDate() < 10) {
					sDate = "0" + sDate;
				}
				return oDate.getFullYear().toString() + "-" + sMonth + "-" + sDate;
			} else {
				return "";
			}
		},

		formatLongDatefromDateTime: function(oDate, oTime) {
			// var sDate = selfObj.formatShortDashDate(oDate, false);
			var sDate = selfObj.formatShortDashDatefromDate(oDate);
			if (sDate === "") {
				return "";
			}
			if (oTime) {
				var sTime = "";
				if (typeof(oTime) === "string") {
					sTime = oTime;
				} else {
					var iMS = (oTime.ms) ? oTime.ms : 0;
					sTime = this.formatTimeObjToStrNoSecond(iMS);
				}
			}
			return sDate + " " + sTime;
		},

		formatDatefromDateTime: function(oDate, oTime) {
			var sDate = selfObj.formatLongDatefromDateTime(oDate, oTime);
			if (sDate === "") {
				return null;
			}
			return new Date(sDate);
		},

		formatPlannerGroupKey: function(iwerk, ingrp) {
			if (ingrp !== "") {
				return ingrp + "/" + iwerk;
			} else {
				return "";
			}
		},

		formatPlannerGroupText: function(iwerk, ingrp, innam) {
			if (ingrp !== "") {
				return ingrp + "/" + iwerk + " " + innam;
			} else {
				return "";
			}
		},

		formatWorkCenterKey: function(arbpl, werks) {
			if (arbpl !== "") {
				return arbpl + "/" + werks;
			} else {
				return "";
			}
		},

		formatWorkCenterText: function(arbpl, werks, ktext) {
			if (arbpl !== "") {
				return arbpl + "/" + werks + " " + ktext;
			} else {
				return "";
			}
		},

		formatBnameFull: function(bname, fullname) {
			return bname + " " + fullname;
		},

		formatAttachmentIcon: function(sMimeType) {
			return FormattingLibrary.formatAttachmentIcon(sMimeType);
		},

		formatAttachmentSize: function(sFileSize) {
			var formatter = FileSizeFormat.getInstance();
			return formatter.format(sFileSize);
		},

		formatFileCreateDateUTC: function(CreateBy, oDate) {
			var formatter = DateFormat.getDateTimeInstance({
				style: "medium"
			}, sap.ui.getCore().getConfiguration().getLocale());

			oDate = fConvert(oDate);
			if (oDate === "") {
				return "";
			}
			var str = formatter.format(oDate, false);
			return CreateBy + " (" + str + ")";
		},

		formatFLDesc: function(fl, flDesc) {
			if (fl !== "") {
				return flDesc + " (" + fl + ")";
			} else {
				return "";
			}
		},

		formatFolderDesc: function(folderCardinality) {
			if (folderCardinality === "N") {
				return "None";
			} else if (folderCardinality === "S") {
				return "Single";
			} else if (folderCardinality === "M") {
				return "Multiple";
			}
			return "";
		},

		tCheckboxCOEnabled: function(isFolder, mandatory, cardinality, status) {

			if (status === "") {
				return false;
			}

			if (isFolder) {
				if (cardinality === "S") {
					return false;
				} else {
					return true;
				}
			}
			/*else {
				if (mandatory) {
					return false;
				} else {
					return true;
				}
			}*/
		},

		formatDeleteButtonEnabled: function(isFolder, mandatory) {
			if (isFolder) {
				return false;
			}
			/*else {
				if (mandatory) {
					return false;
				} else {
					return true;
				}
			}*/
		},

		tCheckboxCOVisible: function(isFolder, mandatory, cardinality) {
			if (cardinality === "S") {
				return false;
			} else {
				return true;
			}
		},

		convertIntToStringWithZeroPad: function(num, size) {
			var s = "000000000" + num;
			return s.substr(s.length - size);
		},

		formatCaseTypeDesc: function(caseId) {
			if (caseId === "1") {
				return "IPD";
			} else if (caseId === "2") {
				return "OPD";
			} else if (caseId === "3") {
				return "IPD/OPD";
			}
			return "";
		},

		formatPOOrderStatusDesc: function(key) {
			if (key === "REL") {
				return "Released";
			} else {
				return "Prepared";
			}
		},

		formatPOOrderToDesc: function(key) {
			switch (key) {
				case "ADMN":
					return "Administration";
				case "DOCT":
					return "Physician";
				case "NURS":
					return "Nursing";
				case "OTHE":
					return "Other";
				case "PHYS":
					return "Physiotherapy";
				case "ZPHA":
					return "Pharmacist";
				default:
					return "Unknown";
			}

		},

		formatOrderTypeDesc: function(oDataModel, caseType, typeId) {
			var path = oDataModel.createKey("/POHelpOrderTypeSet", {
				CaseType: caseType,
				PorderTypId: typeId
			});
			//var path = "/POHelpOrderTypeSet(CaseType='" + caseType + "',PorderTypId='" + typeId + "')";
			var obj = oDataModel.getProperty(path);
			if (obj === undefined) {
				return "";
			}
			if (obj.PorderTypTxt) {
				return obj.PorderTypTxt;
			} else {
				return "";
			}
		},

		convertTriStateCheckboxValueToX: function(value) {
			if (value === "Checked") {
				return "X";
			} else {
				return "";
			}
		},

		convertXToTriStateCheckboxValue: function(value) {
			if (value === "X") {
				return "Checked";
			} else {
				return "Unchecked";
			}
		},

		convertBooleanValueToX: function(value) {
			if (value) {
				return "X";
			} else {
				return "";
			}
		},

		convertABAPFlagToBoolean: function(flag) {
			if (typeof flag === "boolean") {
				return flag;
			}
			if (flag === "X") {
				return true;
			} else {
				return false;
			}
		},

		convertABAPTrueAndRequireToBoolean: function(flag) {
			if (typeof flag === "boolean") {
				return flag;
			}
			if (flag === "X" || flag === "M") {
				return true;
			} else {
				return false;
			}
		},

		convertABAPFlagRequireToBoolean: function(flag) {
			if (typeof flag === "boolean") {
				return flag;
			}
			if (flag === "M") {
				return true;
			} else {
				return false;
			}
		},

		convertItemStatusValueToX: function(value) {
			if (value) {
				return "";
			} else {
				return "X";
			}
		},

		convertItemStatusValueToBoolean: function(flag) {
			if (flag === "X") {
				return false;
			} else {
				return true;
			}
		},

		toUppercase: function(value) {
			return value.toUpperCase();
		},

		isLaunchpadMode: function() {
			var PATNR = jQuery.sap.getUriParameters().get("PATNR");
			if (PATNR === null) {
				return true;
			} else {
				return false;
			}
		},

		formatPatientPhotoURL: function(einri, patnr, falnr, lfdbew) {
			///sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/PatientInfoSet(Einri='',Patnr='0001900138',Falnr='',Lfdbew='')/$value
			if (!einri) {
				einri = "";
			}
			if (!patnr) {
				patnr = "";
			}
			if (!falnr) {
				falnr = "";
			}
			if (!lfdbew) {
				lfdbew = "";
			}
			var path = "/sap/opu/odata/sap/ZORDERSET_ENTRY_SRV/PatientInfoSet(Einri='";
			path = path + einri;
			path = path + "',Patnr='";
			path = path + patnr;
			path = path + "',Falnr='";
			path = path + falnr;
			path = path + "',Lfdbew='";
			path = path + lfdbew;
			path = path + "')/$value";

			return path;
		},

		formatEmptyDecimal: function(value) {
			if (value === "" || value === undefined) {
				return "0.000";
			} else {
				return value;
			}
		},

		setVisibleForDisplay: function(mode) {
			if (mode === "D") {
				return true;
			} else {
				return false;
			}
		},

		setVisibleForStatus: function(mode) {
			if (mode === "D") {
				return false;
			} else {
				return true;
			}
		},

		setEnableQuestionForStatusCOdialog: function(sMode, sOrderNumber, sOrderStatus) {
			if (sMode === "D" || (sMode === "E" && sOrderNumber && sOrderNumber !== "" && sOrderStatus === "CON")) {
				return false;
			} else {
				return true;
			}
		},

		setVisibleForStatusCOdialog: function(mode, OrderNumber) {
			if (mode === "D" || (mode === "E" && OrderNumber && OrderNumber !== "")) {
				return false;
			} else {
				return true;
			}
		},

		setVisibleChangeLog: function(sMode, bIsNew) {
			if (sMode === "D" && !bIsNew) {
				return true;
			} else {
				return false;
			}
		},

		setVisibleForAddItemButton: function(isFolder, mode) {
			if (mode === "D") {
				return false;
			}

			return isFolder;
		},

		setVisibleForCalButton: function(mode, infModel) {
			if (mode === "D") {
				return false;
			}

			if (infModel !== null && infModel.length == 1) {
				return false;
			} else {
				return true;
			}
		},

		getFolderTriState: function(parentObj) {
			var countChecked = 0;
			var mixFlag = false;
			for (var l = 0; l < parentObj.children.length; l++) {
				if (parentObj.children[l].triCBState === "Checked" || parentObj.children[l].triCBState === "Mixed") {
					countChecked++;
					if (parentObj.children[l].triCBState === "Mixed") {
						mixFlag = true;
					}
				}
			}
			if (countChecked === 0) {
				return "Unchecked";
			} else if (parentObj.children.length === countChecked) {
				if (mixFlag === false) {
					return "Checked";
				} else {
					return "Mixed";
				}
			} else if (countChecked > 0) {
				return "Mixed";
			} else {
				return "Unchecked";
			}
		},

		convertZeroToBlank: function(val) {

			var valParse = parseInt(val);

			if (valParse === 0) {
				return "";
			}

			return val;
		},

		removeInsignificantZero: function(numberStr) {
			if (numberStr === "") {
				return "";
			} else if (isNaN(numberStr)) {
				return "";
			} else {
				var number = parseFloat(numberStr).toString();
				if (number === "0") {
					return "";
				} else {
					return number;
				}
			}
		},

		escapeNewLine: function(text) {
			if (text && text !== "") {
				return text.replace(/\\n/g, "\\\rn");
				//return text.replace(/\n/g, "\\n");
			} else {
				return "";
			}
		},

		isInfusionDrug: function(drugCat) {
			if (drugCat === "IVV" || drugCat === "MIXV" || drugCat === "IV-STD" || drugCat === "TPN-STD" || drugCat === "MIX-STD") {
				return true;
			} else {
				return false;
			}
		},

		isInfusionDrugForVisibleIngredient: function(drugCat, sExtDrug) {
			if (drugCat === "IVV" || drugCat === "MIXV" || (drugCat === "IV-STD" && !this.convertABAPFlagToBoolean(sExtDrug)) ||
				drugCat === "TPN-STD" || drugCat === "MIX-STD") {
				return true;
			} else {
				return false;
			}
		},

		isOneDay: function(orderType) {
			if (orderType === "40" || orderType === "45" || orderType === "60") {
				return true;
			} else {
				return false;
			}
		},

		setEnableForStatus: function(mode) {
			if (mode === "D") {
				return false;
			}
		},

		setVisibleForCreateButton: function(status, originalStatus, mode) {

			if (status === "INACTIVE" && originalStatus !== "INACTIVE") {
				return true;
			}

			if (status === "ACTIVE") {
				return true;
			}

			if (mode === "D") {
				return false;
			}
		},

		setVisibleForDosageUnit: function(infusion) {
			if (infusion === undefined) {
				return true;
			}
			for (var i = 0; i < infusion.length; i++) {
				if (infusion[i].solution == "true") {
					return false;
				}
			}
			return true;
		},

		setVisibleForInfusion: function(mode, infusion) {
			if (mode === "D") {
				return false;
			}

			/*	if(infusion.length < 2){
					return false;
				}*/

			return true;

		},

		formatDurationUnitDesc: function(oDataModel, durationUnit) {
			//InfusionFRateDurUnitSet(DrugId='',Unit='YR')
			var path = "/InfusionFRateDurUnitSet(DrugId='',Unit='" + durationUnit + "')";
			var obj = oDataModel.getProperty(path);
			if (obj !== undefined && obj.UnitDesc) {
				return obj.UnitDesc;
			} else {
				return "";
			}
		},

		setVisibleForButton: function(status) {
			if (status === "X") {
				return true;
			} else {
				return false;
			}
		},

		setVisibleForItemButton: function(isFolder, status) {
			if (isFolder === true) {
				return false;
			}

			if (status === "X") {
				return true;
			} else {
				return false;
			}
		},

		setVisibleForAddItemButtonReview: function(isFolder, cardinality) {
			if (isFolder === true) {
				if (cardinality === "S") {
					return false;
				} else {
					return true;
				}
			}
		},

		setVisibleForAddButton: function(isFolder, status) {
			if (status === "X") {
				return isFolder;
			} else {
				return false;
			}

		},

		setVisibleForDeleteItemButton: function(isFolder, status, createNew) {
			if (isFolder === true) {
				return false;
			}

			if (createNew !== true) {
				return false;
			}

			if (status === "X") {
				return true;
			} else {
				return false;
			}
		},

		setColor: function(code) {
			if (code === "" || code === undefined || code === null) {
				return "none";
			} else {
				return code;
			}
		},

		setColorInactive: function(code) {
			if (code === "X") {
				return "Active";
			} else {
				return "InActive";
			}
		},

		setColorExternalDrug: function(code) {
			if (code === "" || code === undefined || code === null) {
				return "none";
			} else {
				return "Grey";
			}
		},

		setCDSMandatory: function(serverity, reason) {
			if (serverity === "E" && reason === "") {
				return "E";
			} else {
				return "I";
			}
		},

		formatLocalizationDesc: function(oDataModel, locId) {
			var path = "/MOHelpLocalizationSet('" + locId + "')";
			var obj = oDataModel.getProperty(path);
			if (obj.Locdesc) {
				return obj.Locdesc;
			} else {
				return "";
			}
		},

		formatDurationAndIssueQty: function(Ordur, Orduru, Dispquan, Dispquanu) {
			var msg = "";
			if (Ordur !== undefined) {
				if (Ordur !== "") {
					msg = Ordur + " " + this.formatter.formatDurationUnitDesc(this.getModel(), Orduru);
				}
			}

			if (Dispquan !== undefined) {
				if (Dispquan !== "") {
					msg = msg + " (" + Dispquan + " " + Dispquanu + ")";
				}
			}

			return msg;
		},

		formatDurationWithDescAndIssueQtywithDesc: function(Ordur, OrduruDesc, Dispquan, Dispquanu) {
			var msg = "";
			if (Ordur !== undefined) {
				if (Ordur !== "") {
					msg = Ordur + " " + OrduruDesc;
				}
			}

			if (Dispquan !== undefined) {
				if (Dispquan !== "" && Dispquanu !== "") {
					msg = msg + " (" + Dispquan + " " + Dispquanu + ")";
				}
			}

			return msg;
		},

		formatDurationAndIssueQtyRemoveZero: function(Ordur, OrduruDesc, Dispquan, Dispquanu) {
			Ordur = this.formatter.removeInsignificantZero(Ordur);
			Dispquan = this.formatter.removeInsignificantZero(Dispquan);
			var msg = "";
			if (Ordur !== undefined) {
				if (Ordur) {
					msg = Ordur + " " + OrduruDesc;
				}
			}

			if (Dispquan !== undefined) {
				if (Dispquan) {
					msg = msg + " (" + Dispquan + " " + Dispquanu + ")";
				}
			}

			return msg;
		},

		setPopoverBtnType: function(list) {
			if (list === undefined) {
				return "Transparent";
			} else {
				var hasAnyError = false;
				for (var i = 0; i < list.length; i++) {
					if (list[i].type === "Error") {
						hasAnyError = true;
						break;
					}
				}
				if (hasAnyError) {
					return "Reject";
				} else {
					return "Emphasized";
				}
			}
			return "Transparent";
		},

		setInactiveColumn: function(status) {
			if (status === "" || status === null || status === undefined) {
				return true;
			} else {
				return false;
			}
		},

		getNOofMsgList: function(msgList) {
			if (msgList !== undefined) {
				var no = msgList.length.toString();
				return no;
			} else {
				return "0";
			}
		},

		settriCBStateValue: function(value, status) {
			if (status === "") {
				return "Unchecked";
			} else {
				return value;
			}
		},

		getMessageTypeByServerity: function(severity) {
			if (severity === "E") {
				return "Error";
			} else if (severity === "W") {
				return "Warning";
			} else if (severity === "I") {
				return "Information";
			} else if (severity === "S") {
				return "Success";
			} else if (severity === "C") {
				return "Critical";
			} else {
				return "None";
			}
		},

		getMessageTitle: function(obj) {
			if (obj.Id === "CHECK_INACTIVE_DRUG") {
				return obj.Message + " is inactive drug.";
			} else if (obj.Id === "VALIDATE_DOSAGE") {
				return obj.Message + ", enter dose strength or unit";
			} else if (obj.Id === "RESTRICTED_DRUG") {
				return obj.Message + ".\n You are not authorized to order this medication.";
			} else {
				return obj.Message;
			}
		},

		getMessageDesc: function(obj) {
			if (obj.Id === "CHECK_INACTIVE_DRUG") {
				return "Please unselect the order item.";
			} else if (obj.Id === "VALIDATE_DOSAGE") {
				return "Please enter dose strength or unit.";
			} else if (obj.Id === "RESTRICTED_DRUG") {
				return "คุณไม่มีสิทธิ์สั่งยาตัวนี้ กรุณาติดต่อแพทย์ที่เกี่ยวข้อง";
			} else {
				return obj.Message;
			}
		},

		getMaxColor: function(serverity, currentColor) {
			if (serverity === "C") {
				return "critical";
			} else if (serverity === "E") {
				if (currentColor !== "critical") {
					return "error";
				} else {
					return currentColor;
				}
			} else if (serverity === "W") {
				if (currentColor !== "critical" && currentColor !== "error") {
					return "warning";
				} else {
					return currentColor;
				}
			} else if (serverity === "I") {
				if (currentColor !== "critical" && currentColor !== "error" && currentColor !== "warning") {
					return "info";
				} else {
					return currentColor;
				}
			} else {
				if (currentColor !== "critical" && currentColor !== "error" && currentColor !== "warning" && currentColor !== "info") {
					return "none";
				} else {
					return currentColor;
				}
			}
		},

		setVisibleForTreeTable: function(createModelName) {
			if (createModelName) {
				return true;
			} else {
				return false;
			}
		},

		getIconByServerity: function(serverity) {
			if (serverity === "E") {
				return "sap-icon://message-error";
			} else if (serverity === "W") {
				return "sap-icon://message-warning";
			} else if (serverity === "S") {
				return "sap-icon://message-success";
			} else {
				return "sap-icon://message-information";
			}
		},

		getColorByServerity: function(serverity) {
			if (serverity === "E") {
				return "#b90c0d";
			} else if (serverity === "W") {
				return "#f29b1d";
			} else if (serverity === "S") {
				return "#358a4d";
			} else {
				return "#5899DA";
			}
		},

		formatDateToOdata: function(oDate) {
			if (oDate === undefined ||
				oDate === null) {
				return null;
			}
			var TZOffsetMs = new Date(0).getTimezoneOffset() * 60 * 1000;
			return new Date(oDate.getTime() - TZOffsetMs);
		},

		formatTimeObjToStr: function(time) {
			/*var timeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
				pattern: "KK:mm:ss a"
			});*/
			var timeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
				pattern: "HH:mm:ss"
			});
			var TZOffsetMs = new Date(0).getTimezoneOffset() * 60 * 1000;
			var timeStr = timeFormat.format(new Date(time + TZOffsetMs));
			return timeStr;
		},

		formatTimeObjToOData: function(time) {
			var timeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
				pattern: "PTHH'H'mm'M'ss'S'"
			});
			var TZOffsetMs = new Date(0).getTimezoneOffset() * 60 * 1000;
			var timeStr = timeFormat.format(new Date(time + TZOffsetMs));
			return timeStr;
		},

		formatTimeStrToOdata: function(time) {
			if (time === "" || time === undefined) {
				return "PT00H00M00S";
			} else if (time.indexOf("PT") > -1) {
				return time;
			} else {
				return "PT" + time.substring(0, 2) + "H" + time.substring(3, 5) + "M" + "00S";
			}
		},

		formatTimeFromODataToDisplay: function(time) {
			if (time === undefined) {
				return "";
			} else {
				return time.substring(2, 4) + ":" + time.substring(5, 7) + ":" + time.substring(8, 10);
			}
		},

		setTableWidth: function(isTablet) {
			if (isTablet) {
				return "950px";
			} else {
				var width = screen.width - 70;
				return width + "px";
			}
		},

		formatRowTS: function(rowTS) {
			if (rowTS) {
				return rowTS;
			} else {
				return "";
			}
		},

		formatPhysicianVMA: function(vma, isPhysician) {
			if (isPhysician === "X") {
				return vma;
			} else {
				return "";
			}
		},

		//Prototype - CDS Check
		formatAvailableToIcon: function(serverity) {
			if (serverity === "E") {
				return "sap-icon://message-error";
			} else if (serverity === "W") {
				return "sap-icon://message-warning";
			} else if (serverity === "S") {
				return "sap-icon://message-success";
			} else if (serverity === "C") {
				return "sap-icon://SAP-icons-TNT/manual-task";
			} else {
				return "sap-icon://message-information";
			}
		},

		formatAvailableToColor: function(serverity) {
			if (serverity === "E") {
				return "#BF0000";
			} else if (serverity === "W") {
				return "#E69A17";
			} else if (serverity === "S") {
				return "#51A373";
			} else if (serverity === "C") {
				return "#D8AEC3";
			} else {
				return "#085CAF";
			}
		},

		//End Prototype

		formatDateTimeForOrderHistory: function(date, time) {
			var dateFormatted = "";
			if (date !== null) {
				var dateFormat = sap.ui.core.format.DateFormat.getDateInstance({
					pattern: "dd/MM/yyyy"
				});
				dateFormatted = dateFormat.format(date);
			}
			//	var timeFormatted = this.formatter.formatTimeObjToStr(time);

			var timeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
				pattern: "HH:mm:ss"
			});
			var TZOffsetMs = new Date(0).getTimezoneOffset() * 60 * 1000;
			var timeFormatted = timeFormat.format(new Date(time + TZOffsetMs));

			// return dateFormatted + "\n" + timeFormatted;
			return dateFormatted + " " + timeFormatted;
		},

		formatDateTimeForPrintOn: function(date, time) {
			var dateFormatted = "";
			if (date !== null) {
				var dateFormat = sap.ui.core.format.DateFormat.getDateInstance({
					pattern: "dd/MM/yyyy"
				});
				dateFormatted = dateFormat.format(date);
			}
			//	var timeFormatted = this.formatter.formatTimeObjToStr(time);

			var timeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
				pattern: "HH:mm:ss"
			});
			var TZOffsetMs = new Date(0).getTimezoneOffset() * 60 * 1000;
			var timeFormatted = timeFormat.format(new Date(time + TZOffsetMs));
			if (dateFormatted === "" && timeFormatted === "00:00:00") {
				return "";
			} else {
				return dateFormatted + " " + timeFormatted;
			}
			// // return dateFormatted + "\n" + timeFormatted;
			// return dateFormatted + " " + timeFormatted;
		},

		countTableRow: function(node) {
			if (node) {
				return fRecursiveCountRow(node, 0, false);
			} else {
				return 1;
			}
		},
		countTableRowReviewMode: function(node) {
			if (node) {
				return fRecursiveCountRow(node, 0, true);
			} else {
				return 1;
			}
		},
		convertRecipeToDosage: function(recipeQty, dosageUnit, baseUnit, unitList) {
			var baseUnitQuant = "";
			var dosageUnitQuant = "";
			var result = "";

			for (var i = 0; i < unitList.length; i++) {
				if (unitList[i].Unit === baseUnit) {
					baseUnitQuant = unitList[i].Quant;
				} else if (unitList[i].Unit === dosageUnit) {
					dosageUnitQuant = unitList[i].Quant;
				}
			}

			result = recipeQty * dosageUnitQuant;
			result = result / baseUnitQuant;
			if (typeof(result) === 'number') {
				result = result + "";
			}
			return result;
		},

		convertRecipeToDosageWithAgentID: function(recipeQty, dosageUnit, baseUnit, unitList, agentID, agentIDTemp) {
			var baseUnitQuant = "";
			var dosageUnitQuant = "";
			var result = "";
			for (var i = 0; i < unitList.length; i++) {
				if (unitList[i].Unit === dosageUnit && unitList[i].Agentid === agentID) {
					dosageUnitQuant = unitList[i].Quant;
				} else if (unitList[i].Unit === baseUnit && unitList[i].Agentid === "") {
					baseUnitQuant = unitList[i].Quant;
				}
			}
			result = recipeQty * dosageUnitQuant;
			result = result / baseUnitQuant;
			if (typeof(result) === 'number') {
				result = result + "";
			}
			return result;
		},

		convertDosageToRecipeWithAgentID: function(dosageQty, dosageUnit, baseUnit, unitList, agentID) {
			var baseUnitQuant = "";
			var dosageUnitQuant = "";
			var result = "";

			for (var i = 0; i < unitList.length; i++) {
				if (unitList[i].Unit === dosageUnit && unitList[i].Agentid === agentID) {
					dosageUnitQuant = unitList[i].Quant;
				} else if (unitList[i].Unit === baseUnit && unitList[i].Agentid === "") {
					baseUnitQuant = unitList[i].Quant;
				}
			}

			result = dosageQty * baseUnitQuant;
			result = result / dosageUnitQuant;
			if (typeof(result) === 'number') {
				result = result + "";
			}
			return result;
		},

		// convertRecipeToDosageWithAgentID: function(dosageQty, dosageUnit, baseUnit, unitList, agentID) {
		// 	var baseUnitQuant = "";
		// 	var dosageUnitQuant = "";
		// 	var result = "";

		// 	for (var i = 0; i < unitList.length; i++) {
		// 		if (unitList[i].Unit === baseUnit) {
		// 			baseUnitQuant = unitList[i].Quant;
		// 		} else if (unitList[i].Unit === dosageUnit && unitList[i].Agentid === agentID) {
		// 			dosageUnitQuant = unitList[i].Quant;
		// 		}
		// 	}

		// 	result = dosageQty * dosageUnitQuant;
		// 	result = result / baseUnitQuant;
		// 	return result;
		// },
		calculateBMI: function(weight, height) {
			var bmi = 0;
			var parsedWeight = parseFloat(weight);
			var paeseHeight = parseFloat(height);
			if (!isNaN(parsedWeight) && !isNaN(paeseHeight)) {
				paeseHeight = paeseHeight / 100;
				paeseHeight = paeseHeight * paeseHeight;
				bmi = parsedWeight / paeseHeight;
				return bmi.toFixed(2);
			} else {
				return "-";
			}

		},

		setTimeToDate: function(date, time) {
			var dateTime = date;
			if (time.indexOf("PT") > -1) {
				dateTime.setHours(time.substring(2, 4));
				dateTime.setMinutes(time.substring(5, 7));
				dateTime.setSeconds(time.substring(8, 10));
			} else {
				dateTime.setHours(time.substring(0, 2));
				dateTime.setMinutes(time.substring(3, 5));
				dateTime.setSeconds(time.substring(6, 8));
			}
			return dateTime;
		},

		getPurposeFromOrderType: function(orderType, jsonmodel) {
			if (orderType === "20") {
				return "";
			}
			var orderTypeList = jsonmodel.getProperty("/cacheAllMOOrderType");
			for (var i = 0; i < orderTypeList.length; i++) {
				if (orderTypeList[i].Motypid === orderType) {
					return orderTypeList[i].Bewty === "I" ? "3" : "1";
				}
			}
			return "";
		},

		setVisibleEditButton: function(type, drugType, buttonType) {
			if (type === "MO") {
				if (drugType === buttonType) {
					return true;
				} else {
					return false;
				}
			} else {
				return false;
			}
		},

		checkMoreThan1Day: function(value, unit) {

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
			return moreThan1Flag;
		},

		convertDateToThaiFormat: function(date) {
			if (date === null) {
				return "";
			}
			var dateFormat = sap.ui.core.format.DateFormat.getDateInstance({
				pattern: "dd MMM yyyy",
				calendarType: "Buddhist"
			}, new sap.ui.core.Locale("th-TH"));
			return dateFormat.format(date);

		},

		convertTimeToThaiFormat: function(time) {
			var timeStr = "";
			if (time !== undefined && time !== null) {
				timeStr = selfObj.formatTimeObjToStr(time.ms);
			}
			return timeStr;
		},

		convertDateTimeToThaiFormat: function(date, time) {

			var dateFormat = sap.ui.core.format.DateFormat.getDateInstance({
				pattern: "dd MMM yyyy",
				calendarType: "Buddhist"
			}, new sap.ui.core.Locale("th-TH"));

			var timeStr = "";
			if (time !== undefined && time !== null) {
				timeStr = this.formatter.formatTimeObjToStr(time.ms);
			}

			var dateStr = "";
			if (date !== undefined && date !== null) {
				dateStr = dateFormat.format(date);
			}

			return dateStr + " " + timeStr;

		},

		convertMS: function(ms) {
			var d, h, m, s;
			s = Math.floor(ms / 1000);
			m = Math.floor(s / 60);
			s = s % 60;
			h = Math.floor(m / 60);
			m = m % 60;
			d = Math.floor(h / 24);
			h = h % 24;

			var pad = function(n) {
				return n < 10 ? '0' + n : n;
			};

			// var result = d + '.' + pad(h) + ':' + pad(m);
			var result = d;
			return result;
		},

		formatTimeObjToStrWithSecond: function(time, utc) {
			if (utc === undefined) {
				utc = true;
			}
			// if (time === 0) {
			// 	return "";
			// }
			var timeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
				pattern: "HH:mm:ss",
				UTC: utc
			});
			//var TZOffsetMs = new Date(0).getTimezoneOffset() * 60 * 1000;
			//var timeStr = timeFormat.format(new Date(time + TZOffsetMs));
			var timeStr = timeFormat.format(new Date(time));
			return timeStr;
		},

		formatTimeObjToStrNoSecond: function(time, utc) {
			if (utc === undefined) {
				utc = true;
			}
			// if (time === 0) {
			// 	return "";
			// }
			var timeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
				pattern: "HH:mm",
				UTC: utc
			});
			//var TZOffsetMs = new Date(0).getTimezoneOffset() * 60 * 1000;
			//var timeStr = timeFormat.format(new Date(time + TZOffsetMs));
			var timeStr = timeFormat.format(new Date(time));
			return timeStr;
		},

		formatTimeObjToStrNoSecondTimeZoneBKK: function(time) {
			if (time === 0) {
				return "";
			}
			var timeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
				pattern: "HH:mm",
				UTC: false
			});
			//var TZOffsetMs = new Date(0).getTimezoneOffset() * 60 * 1000;
			//var timeStr = timeFormat.format(new Date(time + TZOffsetMs));
			var timeStr = timeFormat.format(new Date(time));
			return timeStr;
		},

		setActiveFlagMO: function(mosid, oValidDateTo, oNowDate) {
			if (oValidDateTo) {
				oValidDateTo.setHours(0, 0, 0, 0);
			}
			if (mosid !== undefined && mosid === "400" || (oValidDateTo && oValidDateTo < oNowDate)) {
				return "";
			} else {
				return "X";
			}
		},

		setActiveFlagPO: function(status) {
			if (status !== undefined && (status === "PRE" || status === "REL")) {
				return "X";
			} else {
				return "";
			}
		},

		setActiveFlagCO: function(status) {
			var constantActiveStatus = sap.ui.getCore().ZORDSConstantSet.CO_CORDER_ACTIVE_STATUS;
			var activeArray = constantActiveStatus.split(",");
			if (activeArray.includes(status)) {
				return "X";
			} else {
				return "";
			}
		},

		setEditButtonEnableState: function(Mmod, Cmod, Pmod, type, editingFlag, isNew, moStatus, poStatus, coStatus, pendingOff, sSldose,
			sMOTypeId, sMode, Mrec, bMRReviewMode, sDocOrdType, bReviewOrderMode, isOff, oValidationTime, sActiveFlag) {
			var isEnabled = false;

			if ((type === "MO") && ((sMode === "" && Mmod === "X") || (sMode === "MED_COMREC" && Mrec === "X"))) {
				if (isNew) {
					isEnabled = true;
				} else {
					if ((((moStatus === "100" && !oValidationTime) || moStatus === "200") && sSldose === "" && sMOTypeId !== "80" &&
							sMOTypeId !== "60" && sMOTypeId !== "20" && sMode === "" && !(bMRReviewMode && sDocOrdType !== "DMR")) ||
						(sMode === "MED_COMREC" && sMOTypeId === "20")) {
						isEnabled = true;
					}
				}
			} else if ((type === "PO") && ((sMode === "" && Pmod === "X") || (sMode === "MED_COMREC" && Mrec === "X" && Pmod === "X")) &&
				(!bMRReviewMode)) {
				if (isNew) {
					isEnabled = true;
				} else {
					// if (poStatus === "PRE" || (bReviewOrderMode && poStatus === "REL")) {
					if ((poStatus === "PRE" || ((poStatus === "CON" || poStatus === "REL") && isOff === "") && sActiveFlag === "X")) {
						isEnabled = true;
					}
				}
				if (sMode === "MED_COMREC") {
					isEnabled = false;
				}
			} else if ((type === "CO") && ((sMode === "" && Cmod === "X") || (sMode === "MED_COMREC" && Mrec === "X" && Cmod === "X")) &&
				(!bMRReviewMode)) {
				if (isNew) {
					isEnabled = true;
				} else {
					//|| coStatus === "CON" || coStatus === "COM")
					// && sActiveFlag === "X"
					if (coStatus === "UCN") {
						isEnabled = true;
					}
				}
			}

			if (editingFlag) {
				isEnabled = false;
			} else if (pendingOff) {
				isEnabled = true;
			}
			return isEnabled;

			// if (isNew) {
			// 	isEnabled = true;
			// } else if (type === "MO") {
			// 	if (moStatus === "100") {
			// 		isEnabled = true;
			// 	}
			// } else if (type === "PO") {
			// 	if (poStatus === "PRE") {
			// 		isEnabled = true;
			// 	}
			// } else if (type === "CO") {
			// 	if (coStatus === "UCN") {
			// 		isEnabled = true;
			// 	}
			// }

			// if (editingFlag) {
			// 	isEnabled = false;
			// } else if (pendingOff) {
			// 	isEnabled = true;
			// }
			// return isEnabled;
		},

		setOffButtonEnableState: function(Moff, Coff, Poff, type, editingFlag, isNew, moStatus, poStatus, coStatus, sActiveFlag, sIsOff,
			sMOTypeID, sMode, Mrec, bMRReviewMode, sDocOrdType) {
			var isEnabled = false;
			if (isNew) {
				isEnabled = true;
			} else if (type === "MO" && (sMode === "" || (sMode === "MED_COMREC" && Mrec === "X"))) {
				if ((((moStatus === "100" || moStatus === "200") && (Moff === "X") && (sMode === "") && !(bMRReviewMode && sDocOrdType !== "DMR")) ||
						(sMode === "MED_COMREC" && sMOTypeID === "20"))) {
					isEnabled = true;
				}
			} else if (type === "PO" && (sMode === "" || (sMode === "MED_COMREC" && Mrec === "X"))) {
				if ((poStatus === "PRE" || poStatus === "CON" || (poStatus === "REL" && sActiveFlag === "X" && sIsOff === "")) && (Poff === "X") &&
					(!bMRReviewMode)) {
					isEnabled = true;
				}
				if (sMode === "MED_COMREC") {
					isEnabled = false;
				}
			} else if (type === "CO" && (sMode === "" || (sMode === "MED_COMREC" && Mrec === "X"))) {
				// || coStatus === "CON" || coStatus === "COM"
				// && (sActiveFlag === "X")
				if ((coStatus === "UCN" || coStatus === "REL") &&
					(Coff === "X") &&
					(!bMRReviewMode)
				) {
					isEnabled = true;
				}
			}

			if (editingFlag) {
				return false;
			}
			return isEnabled;
		},

		isReconcileByMOTypeID: function(sMOTypeID) {
			if (sMOTypeID === "20") {
				return true;
			} else {
				return false;
			}
		},

		isNotReconcileByMOTypeID: function(sMOTypeID) {
			if (sMOTypeID !== "20") {
				return true;
			} else {
				return false;
			}
		},

		convertPOPriorityForOData: function(priority) {
			if (priority === null) {
				return "00";
			} else if (priority === 1) {
				return "01";
			} else if (priority === 2) {
				return "02";
			} else {
				return "00";
			}

		},

		convertPOPriorityForJSON: function(priority) {
			if (priority === "") {
				return 0;
			} else if (priority === "01") {
				return 1;
			} else if (priority === "02") {
				return 2;
			} else {
				return 0;
			}

		},

		isContinuousMO: function(sOrduru, sOrdur, oDateFrom, oDateTo) {
			if (sOrduru === null || sOrduru === undefined || sOrduru === "") {
				return true;
			} else if (sOrduru === "DOS") //Dosage
			{
				return this.isContinuousFromDate(oDateFrom, oDateTo);
			} else if (sOrduru === "TAG") //Day
			{
				// add logic ordur = blank and tag = day is continuous
				if (sOrdur === "" || parseInt(sOrdur) > 1) {
					return true;
				}
			} else if (sOrduru === "STD") //Hour
			{
				if (parseInt(sOrdur) > 24) {
					return true;
				}
			} else if (sOrduru === "MIN") //Minute
			{
				if (parseInt(sOrdur) > 1440) {
					return true;
				}
			} else if (sOrduru === "S") //Second
			{
				if (parseInt(sOrdur) > 86400) {
					return true;
				}
			} else if (sOrduru === "WCH" || sOrduru === "YR" || sOrduru === "MON") //Week/Year/Month
			{
				return true;
			}

			return false;
		},

		isContinuousFromDate: function(oDateFrom, oDateTo) {
			if (oDateTo === null) {
				return true;
			}
			if (oDateFrom) {
				var iDay = (oDateTo - oDateFrom) / (1000 * 60 * 60 * 24);
				if (iDay > 1) {
					return true;
				} else {
					return false;
				}
			} else {
				return false;
			}
		},

		isContinuousPO: function(sOrduru, sOrdur) {
			if (sOrduru === null || sOrduru === undefined || sOrduru === "") {
				return true;
			} else if (sOrduru === "DOS") //Dosage
			{
				return false;
			} else if (sOrduru === "TAG") //Day
			{
				// add logic ordur = blank and tag = day is continuous
				if (sOrdur === "" || parseInt(sOrdur) > 1) {
					return true;
				}
			} else if (sOrduru === "STD") //Hour
			{
				if (parseInt(sOrdur) > 24) {
					return true;
				}
			} else if (sOrduru === "MIN") //Minute
			{
				if (parseInt(sOrdur) > 1440) {
					return true;
				}
			} else if (sOrduru === "S") //Second
			{
				if (parseInt(sOrdur) > 86400) {
					return true;
				}
			} else if (sOrduru === "WCH" || sOrduru === "YR" || sOrduru === "MON") //Week/Year/Month
			{
				return true;
			}

			return false;
		},

		// isContinuousMO: function(orduru, ordur) {
		// 	if (orduru === null || orduru === undefined || orduru === "") {
		// 		return true;
		// 	} else if (orduru === "DOS") //Dosage
		// 	{
		// 		return false;
		// 	} else if (orduru === "TAG") //Day
		// 	{
		// 		// add logic ordur = blank and tag = day is continuous
		// 		if (ordur === "" || parseInt(ordur) > 1) {
		// 			return true;
		// 		}
		// 	} else if (orduru === "STD") //Hour
		// 	{
		// 		if (parseInt(ordur) > 24) {
		// 			return true;
		// 		}
		// 	} else if (orduru === "MIN") //Minute
		// 	{
		// 		if (parseInt(ordur) > 1440) {
		// 			return true;
		// 		}
		// 	} else if (orduru === "S") //Second
		// 	{
		// 		if (parseInt(ordur) > 86400) {
		// 			return true;
		// 		}
		// 	} else if (orduru === "WCH" || orduru === "YR" || orduru === "MON") //Week/Year/Month
		// 	{
		// 		return true;
		// 	}

		// 	return false;
		// },

		fnSetVisibleforHasValueAbapTrue: function(sValue, sActiveFlag) {
			if (sValue && this.convertABAPFlagToBoolean(sActiveFlag)) {
				return true;
			} else {
				return false;
			}
		},

		fnSetVisibleforHasValueAbapFalse: function(sValue, sActiveFlag) {
			if (sValue && !this.convertABAPFlagToBoolean(sActiveFlag)) {
				return true;
			} else {
				return false;
			}
		},

		countErrorMessage: function(arrayMsg) {
			var count = 0;
			for (var i = 0; i < arrayMsg.length; i++) {
				if (arrayMsg[i].Severity === "E") {
					count++;
				}
			}
			return count;
		},

		countWarningMessage: function(arrayMsg) {
			var count = 0;
			for (var i = 0; i < arrayMsg.length; i++) {
				if (arrayMsg[i].Severity === "W") {
					count++;
				}
			}
			return count;
		},

		countCriticalMessage: function(arrayMsg) {
			var count = 0;
			for (var i = 0; i < arrayMsg.length; i++) {
				if (arrayMsg[i].Severity === "C") {
					count++;
				}
			}
			return count;
		},

		countInformationMessage: function(arrayMsg) {
			var count = 0;
			for (var i = 0; i < arrayMsg.length; i++) {
				if (arrayMsg[i].Severity === "I") {
					count++;
				}
			}
			return count;
		},

		checkTrue: function(bFlag) {
			if (bFlag) {
				return true;
			} else {
				return false;
			}
		},

		checkFalse: function(bFlag) {
			if (!bFlag) {
				return true;
			} else {
				return false;
			}
		},

		isFavoriteGroupGeneral: function(sText, sIndicator) {
			if (sText === "General" && (sIndicator === "" || sIndicator === "A")) {
				return true;
			} else {
				return false;
			}
		},

		isNotFavoriteGroupGeneral: function(sText, sIndicator) {
			if (sText === "General" && (sIndicator === "" || sIndicator === "A")) {
				return false;
			} else {
				return true;
			}
		},
		isVisibleIPDOPD: function(bFlagEditMode, sOUTYPE, bFlagDischarge, sMode) {
			if (!bFlagEditMode && sOUTYPE === "2" && !bFlagDischarge && sMode === "") {
				return true;
			} else {
				return false;
			}
		},

		columnTextFromMode: function(sMode, sText1, sText2) {
			if (sMode === "MO") {
				return sText1;
			} else {
				return sText2;
			}
		},

		isDeletefromIndicator: function(sMode) {
			if (sMode === "D") {
				return true;
			} else {
				return false;
			}
		},

		fnVisibleRowCountFavorite: function(aItems) {
			if (Array.isArray(aItems) && aItems.length > 10) {
				return aItems.length;
			} else {
				return 10;
			}
		},

		fnDisplayDuration: function(sDuration, sDurationUnit) {
			sDuration = this.formatter.removeInsignificantZero(sDuration);
			if (sDuration) {
				return sDuration + " " + sDurationUnit;
			} else {
				return "";
			}
		},

		countRowForDoctorOrd: function(node, inactive) {
			if (node && node.length > 0) {
				var count = 0;
				for (var i = 0; i < node.length; i++) {
					if (inactive) {
						count++;
					} else {
						if (node[i].ActiveFlag === "X") {
							count++;
						}
					}
				}
				return count;
			} else {
				return 1;
			}
		},

		fnFindTextforFilterBy: function(sMode) {
			if (sMode === "") {
				return "All";
			} else {
				return "M/O";
			}
		},

		fnEnabledDrugName: function(sMode, sDrugIDConstant, sDrugID, sExternalDrug) {
			// if (sMode === "MED_COMREC" && sDrugIDConstant === sDrugID && sExternalDrug !== "") {
			if (sMode === "MED_COMREC" && sExternalDrug !== "") {
				return true;
			} else {
				return false;
			}
		},

		fnWidthforActionColumn: function(bDischargeMode) {
			if (bDischargeMode) {
				return "13%";
			} else {
				return "10%";
			}
		},

		fnWidthforCheckConColumn: function(sMode) {
			if (sMode === "MED_COMREC") {
				return "15%";
			} else {
				// Docter Order Mode
				return "10%";
			}
		},

		fnWidthforColumnByMode: function(sMode, sWidthDoctorOrder, sWidthMedRec) {
			if (sMode === "MED_COMREC") {
				return sWidthMedRec;
			} else {
				// Docter Order Mode
				return sWidthDoctorOrder;
			}
		},

		// deprecate re-use isModeMRPharmacist
		// isModeReconcile: function(sMode) {
		// 	if (sMode === "MED_COMREC") {
		// 		return true;
		// 	} else {
		// 		return false;
		// 	}
		// },

		visiblePMDLogs: function(sMode, sMOTypeID, sMeordid) {
			if (this.formatter.isModeMRPharmacist(sMode) && this.formatter.isReconcileByMOTypeID(sMOTypeID) && sMeordid &&
				sMeordid !== "0000000000") {
				return true;
			} else {
				return false;
			}
		},

		isModeMRPharmacist: function(sMode) {
			if (sMode === "MED_COMREC") {
				return true;
			} else {
				return false;
			}
		},

		isNotModeMRPharmacist: function(sMode) {
			if (sMode !== "MED_COMREC") {
				return true;
			} else {
				return false;
			}
		},

		setMedicationOrderText: function(sExtDrug, sDrugName, sMotx) {
			if (this.formatter.convertABAPFlagToBoolean(sExtDrug)) {
				return sMotx;
			} else {
				return sDrugName;
			}
		},

		visibleButtonTypeCOHierarchy: function(aTypes, iConstant1, iContant2) {
			if (aTypes.length > iConstant1 && aTypes.length <= iContant2) {
				return true;
			} else {
				return false;
			}
		},

		fnColumnNameIssueBy: function(sMode) {
			if (sMode === "MED_COMREC") {
				return "Emp. Res.";
			} else {
				return "Issue By";
			}
		},

		isMRReviewMode: function(sDocOrdType) {
			if (sDocOrdType === "DMR") {
				return true;
			} else {
				return false;
			}
		},

		isDischargeMode: function(sDocOrdType) {
			if (sDocOrdType === "DIS") {
				return true;
			} else {
				return false;
			}
		},

		isDoctorOrderMode: function(sDocOrdType) {
			if (sDocOrdType === "DOC") {
				return true;
			} else {
				return false;
			}
		},

		isSameOrderType: function(sDocOrdType, oJSONModel) {
			if ((sDocOrdType === "DOC" || sDocOrdType === "PMR") &&
				!oJSONModel.getProperty("/dischargeMode") && !oJSONModel.getProperty("/medReconcileMode")) {
				return true;
			} else if (sDocOrdType === "DIS" && !oJSONModel.getProperty("/medReconcileMode")) {
				return true;
			} else if (sDocOrdType === "DMR" && !oJSONModel.getProperty("/dischargeMode")) {
				return true;
			} else {
				return false;
			}
		},

		setVisibleRowCountforCopy: function(oFullHD) {
			var iWidth = $(window).width();
			if (iWidth >= oFullHD.width) {
				return oFullHD.VisibleRowCountCopy.max;
			} else {
				return oFullHD.VisibleRowCountCopy.min;
			}
		},

		colorIconPrintbyIconName: function(sIconName) {
			if (sIconName === "sap-icon://flag") {
				return "#FF0000";
			} else {
				return "#22ac00";
			}
		},

		fnTextButtonRelease: function(bReviewMR) {
			if (bReviewMR) {
				return "Approve";
			} else {
				return "Release Order";
			}
		},

		fnIconButtonRelease: function(bReviewMR) {
			if (bReviewMR) {
				return "sap-icon://accept";
			} else {
				return "sap-icon://cart-approval";
			}
		},

		fnTextforLongTextMO: function(bFirstDoseInd, sLongText) {
			if (this.formatter.convertABAPFlagToBoolean(bFirstDoseInd)) {
				return "With STAT dose " + sLongText;
			} else {
				return sLongText;
			}
		},

		fnEnableMRReviewBTN: function(sRemr, bPMDReleased, bDoctorReleased) {
			if (this.formatter.convertABAPFlagToBoolean(sRemr) && bPMDReleased && !bDoctorReleased) {
				return true;
			} else {
				return false;
			}
		},

		isVisibleIngredient: function(aInfusion, sDrugCat, sExtDrug, sDrugTypeIv) {
			// if (aInfusion.length > 0 && this.formatter.isInfusionDrugForVisibleIngredient(sDrugCat, sExtDrug)) {
			if (aInfusion.length > 0 &&
				(this.formatter.isInfusionDrugForVisibleIngredient(sDrugCat, sExtDrug) || this.formatter.convertABAPFlagToBoolean(sDrugTypeIv))) {
				return true;
			} else {
				return false;
			}
		},

		isEnableAddUpdateButton: function(aEditPOList, aEditCOList, aEditMOList) {
			if (aEditPOList && aEditCOList && aEditMOList) {
				if (aEditPOList.length > 0 || aEditCOList.length > 0 || aEditMOList.length > 0) {
					return true;
				} else {
					return false;
				}
			} else {
				return false;
			}
		},

		isEnableDiscardButton: function(aEditPOList, aEditCOList, aEditMOList) {
			if (aEditPOList && aEditCOList && aEditMOList) {
				if (aEditPOList.length > 0 || aEditCOList.length > 0 || aEditMOList.length > 0) {
					return true;
				} else {
					return false;
				}
			} else {
				return false;
			}
		},

		isEnableReleaseButton: function(sConfirmable, aEditPOList, aEditCOList, aEditMOList, aListOneDay, aListContinuous, bReviewOrderMode) {
			if (aEditPOList && aEditCOList && aEditMOList && aListOneDay && aListContinuous) {
				if (aEditPOList.length === 0 && aEditCOList.length === 0 && aEditMOList.length === 0 &&
					(selfObj.fnCheckItemHasNewOrDelete(aListOneDay, -1) || selfObj.fnCheckItemHasNewOrDelete(aListContinuous, -1) ||
						bReviewOrderMode) && selfObj.convertABAPFlagToBoolean(sConfirmable)) {
					return true;
				} else {
					return false;
				}
			} else {
				return false;
			}
		},

		fnCheckItemHasNewOrDelete: function(aItemsLocal, iExcept) {
			var bFlag = false;
			var i = 0;
			while (!bFlag && i < aItemsLocal.length) {
				if ((aItemsLocal[i].IsNew || aItemsLocal[i].pendingOff) && i !== iExcept) {
					bFlag = true;
				}
				i++;
			}
			return bFlag;
		},

		fnEnablePeriodButton: function(sDisp, bReviewOrderMode) {
			if (this.formatter.convertABAPFlagToBoolean(sDisp) && !bReviewOrderMode) {
				return true;
			} else {
				return false;
			}
		},

		fnEnableDischargeButton: function(sDisp, bDischargeMode) {
			if (this.formatter.convertABAPFlagToBoolean(sDisp) && !bDischargeMode) {
				return true;
			} else {
				return false;
			}
		},

		setDrugNamePatientOrder: function(sCpoeType, sMotypid, sDrugName, sDispquan, sDispquanu) {
			// Comment for check
			// if (sCpoeType && sCpoeType.trim().toUpperCase() === "IV FLUID" && sMotypid === "70" && sDispquan) {
			// 	return sDrugName + " (" + sDispquan + " " + sDispquanu + ")";
			// } else {
			// 	return sDrugName;
			// }
			return sDrugName;
		},

		fnShowButtonCDSText: function(aMessageListDoctor) {
			var sTextReturn = "Error/Warning";
			if (aMessageListDoctor && aMessageListDoctor.length > 0) {
				var iFoundNew = 0;
				for (var i = 0; i < aMessageListDoctor.length; i++) {
					if (aMessageListDoctor[i].IsNew) {
						iFoundNew++;
					}
				}
				if (iFoundNew > 0) {
					sTextReturn += ": " + iFoundNew.toString();
				}
			}
			return sTextReturn;
		},

		isDevelopment: function(sHostName) {
			if (sHostName === "siphvmfi81.siph.com" || window.location.hostname === "localhost") {
				return true;
			} else {
				return false;
			}
		}

	};

	return selfObj;

});