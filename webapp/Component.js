sap.ui.define([
	"sap/ui/core/UIComponent",
	"sap/ui/Device",
	"com/siph/orderset/entry/model/models",
	"sap/ui/model/resource/ResourceModel",
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/IconPool"
], function(UIComponent, Device, models, ResourceModel, JSONModel, IconPool) {
	"use strict";

	return UIComponent.extend("com.siph.orderset.entry.Component", {

		metadata: {
			manifest: "json"
		},

		/**
		 * The component is initialized by UI5 automatically during the startup of the app and calls the init method once.
		 * @public
		 * @override
		 */
		onWindowBeforeUnload: function() {
			//document.body.style.zoom = "100%";
			return "";
		},

		onWindowUnload: function() {
			this.exitDoctorApp();
		},

		// exit: function() {
		// 	this.releaseAllLock();
		// },

		exitDoctorApp: function() {
			var jsonmodel = this.getModel("jsonmodel");
			var patientDetail = jsonmodel.getProperty("/patientDetail");

			if (patientDetail && patientDetail.MODE === "MED_COMREC" && patientDetail.FALNR) {
				var sPath = "/WSPUpdateSet(Mode='" + patientDetail.MODE;
				sPath += "',ChannelExt='" + patientDetail.FALNR + "')/";
				// sPath = this.getModel().sServiceUrl + sPath;
				// $.ajax({
				// 	type: "GET",
				// 	url: sPath,
				// 	async: false
				// });
				this.getModel().read(sPath, {
					success: function(oData, response) {
						// console.log(oData);
					}
				});
			}
		},
		/*
		onWindowUnload: function()
		{
			//this.releaseAllLock();
		},
		*/
		init: function() {
			// call the base component's init function
			UIComponent.prototype.init.apply(this, arguments);

			sap.ui.getCore().getConfiguration().setLanguage("th-TH");

			// set the device model
			this.setModel(models.createDeviceModel(), "device");

			// if (this.getModel('device').getProperty('/system/desktop')) {
			// 	this.getModel('device').setProperty('/system/tablet', false);
			// }

			// var deviceModel = this.getModel('device');
			// if(deviceModel.oData.system.desktop)
			// {
			// 	if(deviceModel.oData.resize.width > 1366)
			// 	{
			// 		document.body.style.zoom = "100%";
			// 	}else
			// 	{
			// 		document.body.style.zoom = "75%";
			// 	}
			// }

			// create the views based on the url/hash
			this.getRouter().initialize();

			var oUser = sap.ushell.Container.getService("UserInfo");

			//Cache Model
			var oODataJSONModelDLSet = new JSONModel();
			var constantObject = this.getApplicationConstantModel();
			var oFullHD = {
				height: 1024,
				width: 1920,
				LowerVisibleRowCount: {
					max: 18,
					min: 13
				},
				VisibleRowCount: {
					max: 6,
					min: 3
				},
				VisibleRowCountCopy: {
					max: 16,
					min: 10
				}
			};
			oODataJSONModelDLSet.setProperty("/constantModel", constantObject);
			oODataJSONModelDLSet.setProperty("/loggedUserFullName", oUser.getUser().getFullName());
			oODataJSONModelDLSet.setProperty("/hostname", window.location.hostname);
			oODataJSONModelDLSet.setProperty("/FullHD", oFullHD);

			this.setModel(oODataJSONModelDLSet, "jsonmodel");
			this.getModel().setSizeLimit(2000);
			//Get Logged on physician info
			if (jQuery.sap.getUriParameters().get("MODE") === "MED_COMREC") {
				if (jQuery.sap.getUriParameters().get("EMPLO")) {
					this.getAndSetPhysicianInfo(jQuery.sap.getUriParameters().get("EMPLO"));
				}
				// this.getDrugDummy(); // use for prd
			} else {
				this.getAndSetPhysicianInfo("");
			}

			this.getDrugDummy(); // use for dev

			this.getClinicalOrderHelpContext();

			//Constant
			sap.ui.getCore().ZORDSConstantSet = {};
			this.getZORDSConstantSet();
			this.getDefaultOrderPeriod();
			this.getDefaultInactive();
			this.getServerConstant("CO_ADMIN_ROUTE_GRP_SORT_IPDMAR"); // zatosabap04 add get CO_ADMIN_ROUTE_GRP_SORT_IPDMAR
			this.getServerConstant("CO_SEQ_ORD_PDF");

			//Get Authorization data for setting Screen Attribute
			this.getDoctorOrdScreenAttr();
			//Cache some master data
			this.getModel().read("/POHelpOrderTypeSet");
			this.getModel().read("/MOHelpLocalizationSet");
			this.getModel().read("/InfusionFRateDurUnitSet");
			this.getModel().read("/PhysicianRoleSet");
			this.getCDSReason();
			var sMode = (jQuery.sap.getUriParameters().get("MODE")) ? jQuery.sap.getUriParameters().get("MODE") : "";
			this.getAllMOOrderType(sMode);
			this.getCycle();
			this.getAdminRoute();

			sap.ui.getCore().busyArray = [];

			//Register Custom Icon
			IconPool.registerFont({
				collectionName: "icofont-medical",
				fontFamily: "icofont-medical",
				fontURI: sap.ui.require.toUrl("com/siph/orderset/entry/asset/font/icofont-medical"),
				lazy: false
			});
			IconPool.registerFont({
				collectionName: "manu",
				fontFamily: "manu",
				fontURI: sap.ui.require.toUrl("com/siph/orderset/entry/asset/font/manu"),
				lazy: false
			});
			IconPool.registerFont({
				collectionName: "custom",
				fontFamily: "custom",
				fontURI: sap.ui.require.toUrl("com/siph/orderset/entry/asset/font/custom"),
				lazy: false
			});
			//For PRD
			this.getModel().setUseBatch(false);
			//For Debug
			// this.getModel().setUseBatch(false);
			//alert(navigator.userAgent);
			/*
			window.onbeforeunload = function (e) {
			    e = e || window.event;
			
			    // For IE and Firefox prior to version 4
			    if (e) {
			        e.returnValue = 'Sure?';
			    }
			
			    // For Safari
			    return 'Sure?';
			};
			*/

			//Add custom icon
			//sap.ui.core.IconPool.addIcon('virus', 'customfont', 'fontello', 'e800');

		},
		getAndSetPhysicianInfo: function(sVMA) {
			var oDataModel = this.getModel();
			var jsonmodel = this.getModel("jsonmodel");
			var path = "/PhysicianInfoSet('" + sVMA + "')";
			oDataModel.metadataLoaded(true).then(
				function() {
					oDataModel.read(path, {
						success: function(oData, response) {
							oData.VMA = oData.VMA.replace(/^0+/, '');
							jsonmodel.setProperty("/loggedPhysicianInfo", oData);
							jsonmodel.setProperty("/originalLoggedPhysicianInfo", oData);
						}
					});
				},
				function() {
					// Display error information so that the user knows that the application does not work.
					// that.navigateToErrorPage();
				});
		},

		getDoctorOrdScreenAttr: function() {
			var oDataModel = this.getModel();
			var jsonmodel = this.getModel("jsonmodel");
			var path = "/DoctorOrdScreenAttrSet('')";
			oDataModel.metadataLoaded(true).then(
				function() {
					oDataModel.read(path, {
						success: function(oData, response) {
							// oData.VMA = oData.VMA.replace(/^0+/, '');
							jsonmodel.setProperty("/ScreenAttribute", oData);
						}
					});
				},
				function() {
					// Display error information so that the user knows that the application does not work.
					// that.navigateToErrorPage();
				});
		},
		getCDSReason: function() {
			var oDataModel = this.getModel();
			var jsonmodel = this.getModel("jsonmodel");
			var path = "/MOHelpCDSReasonSet";
			oDataModel.metadataLoaded(true).then(
				function() {
					oDataModel.read(path, {
						success: function(oData, response) {
							jsonmodel.setProperty("/cacheCDSReason", oData.results);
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

			oDataModel.metadataLoaded(true).then(
				function() {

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
				function() {
					// Display error information so that the user knows that the application does not work.
					// that.navigateToErrorPage();
				});
		},
		getCycle: function() {
			var oDataModel = this.getModel();
			var jsonmodel = this.getModel("jsonmodel");
			var path = "/MOHelpCycleSet";
			oDataModel.metadataLoaded(true).then(
				function() {
					oDataModel.read(path, {
						success: function(oData, response) {
							jsonmodel.setProperty("/cacheCycle", oData.results);
						}
					});
				},
				function() {
					// Display error information so that the user knows that the application does not work.
					// that.navigateToErrorPage();
				});
		},
		getAdminRoute: function() {
			var oDataModel = this.getModel();
			var jsonmodel = this.getModel("jsonmodel");
			var path = "/MOHelpRouteSet";
			oDataModel.metadataLoaded(true).then(
				function() {
					oDataModel.read(path, {
						success: function(oData, response) {
							jsonmodel.setProperty("/cacheAdmitRoute", oData.results);
						}
					});
				},
				function() {
					// Display error information so that the user knows that the application does not work.
					// that.navigateToErrorPage();
				});
		},
		getZORDSConstantSet: function() {
			var oDataModel = this.getModel();
			var path = "/ZORDSConstantSet('CO_CORDER_ACTIVE_STATUS')";
			oDataModel.metadataLoaded(true).then(
				function() {
					oDataModel.read(path, {
						success: function(oData, response) {
							// sap.ui.getCore().ZORDSConstantSet =  {'CO_CORDER_ACTIVE_STATUS': oData.ZmedConsValue};
							sap.ui.getCore().ZORDSConstantSet.CO_CORDER_ACTIVE_STATUS = oData.ZmedConsValue;
						}
					});
				},
				function() {
					// Display error information so that the user knows that the application does not work.
					// that.navigateToErrorPage();
				});
		},

		getDrugDummy: function() {
			var jsonmodel = this.getModel("jsonmodel");
			var oDataModel = this.getModel();
			var path = "/ZORDSConstantSet('CO_DUMMY_EXT_DRUGID')";
			oDataModel.metadataLoaded(true).then(
				function() {
					oDataModel.read(path, {
						success: function(oData, response) {
							jsonmodel.setProperty("/DrugDummy", oData.ZmedConsValue);
						}
					});
				},
				function() {
					// Display error information so that the user knows that the application does not work.
					// that.navigateToErrorPage();
				});
		},

		getClinicalOrderHelpContext: function() {
			var jsonmodel = this.getModel("jsonmodel");
			var oDataModel = this.getModel();
			var path = "/ClinicalOrderHelpContextSet";
			oDataModel.metadataLoaded(true).then(
				function() {
					oDataModel.read(path, {
						success: function(oData, response) {
							jsonmodel.setProperty("/ClinicalOrderHelpContextSet", oData.results);
						}
					});
				},
				function() {
					// Display error information so that the user knows that the application does not work.
					// that.navigateToErrorPage();
				});
		},

		getDefaultOrderPeriod: function() {
			var oDataModel = this.getModel();
			var path = "/ZORDSConstantSet('CO_DOCORD_1STLOAD_ORD_DAYS')";
			oDataModel.metadataLoaded(true).then(
				function() {
					oDataModel.read(path, {
						success: function(oData, response) {
							if (oData.ZmedConsValue === "") {
								oData.ZmedConsValue = "9999";
							}
							// jsonmodel.setProperty("/1stLoadOrdDays", oData.ZmedConsValue);
							sap.ui.getCore().ZORDSConstantSet.CO_DOCORD_1STLOAD_ORD_DAYS = oData.ZmedConsValue;
						}
					});
				},
				function() {
					// Display error information so that the user knows that the application does not work.
					// that.navigateToErrorPage();
				});
		},

		getDefaultInactive: function() {
			var oDataModel = this.getModel();
			var path = "/ZORDSConstantSet('CO_DOCORD_SHW_INACTIVE_ACT')";
			oDataModel.metadataLoaded(true).then(
				function() {
					oDataModel.read(path, {
						success: function(oData, response) {
							sap.ui.getCore().ZORDSConstantSet.CO_DOCORD_SHW_INACTIVE_ACT = oData.ZmedConsValue;
						}
					});
				},
				function() {
					// Display error information so that the user knows that the application does not work.
					// that.navigateToErrorPage();
				});
		},
		
		// zatosabap04 add function for get constant
		getServerConstant: function(key){
			if(sap.ui.getCore().ZORDSConstantSet[key] !== undefined){
				return sap.ui.getCore().ZORDSConstantSet[key];
			}
			
			var oDataModel = this.getModel();
			var path = "/ZORDSConstantSet('" + key + "')";
			oDataModel.metadataLoaded(true).then(
				function() {
					oDataModel.read(path, {
						success: function(oData, response) {
							sap.ui.getCore().ZORDSConstantSet[key] = oData.ZmedConsValue;
						},
						error: function(error) {
							// console.log(error.responseText);
						}
					});
				});
		},

		getApplicationConstantModel: function() {
			var constantModel = {
				aiOrSol: [{
					key: "Active Ingredient"
				}, {
					key: "Solution"
				}],

				meal: [{
					key: "",
					text: "N/A"
				}, {
					key: "1",
					text: "1hr before meals"
				}, {
					key: "B",
					text: "before meals"
				}, {
					key: "A",
					text: "after meals"
				}, {
					key: "W",
					text: "with meals"
				}]
			};

			return constantModel;
		},
		getContentDensityClass: function() {
			if (!this._sContentDensityClass) {
				this._sContentDensityClass = "sapUiSizeCompact";
				/*if (!sap.ui.Device.support.touch) {
					this._sContentDensityClass = "sapUiSizeCompact";
				} else {
					this._sContentDensityClass = "sapUiSizeCozy";
				}*/
			}
			return this._sContentDensityClass;
		}
	});
});