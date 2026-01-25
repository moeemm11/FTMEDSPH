sap.ui.define([
	"com/siph/orderset/entry/controller/BaseController",
	"sap/m/MessagePopover",
	"sap/m/MessageItem",
	"sap/ui/core/Fragment"
], function(BaseController, MessagePopover, MessageItem, Fragment) {
	"use strict";

	return BaseController.extend("com.siph.orderset.entry.controller.orderreview.ReviewNewOrder", {

		oMessagePopover: null,

		/**
		 * Called when a controller is instantiated and its View controls (if available) are already created.
		 * Can be used to modify the View before it is displayed, to bind event handlers and do other one-time initialization.
		 * @memberOf com.hpc.pm.notification.create.ZHPC_PM_NOTI_CREATE..view.Master
		 */
		onInit: function() {

			this.getRouter().getRoute("reviewNewOrder").attachPatternMatched(this._onObjectMatched, this);

		},

		_onObjectMatched: function() {

		
		}

	});
});