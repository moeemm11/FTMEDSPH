sap.ui.define([
	"com/siph/orderset/entry/controller/orderreview/OrderReviewHome.controller",
	"sap/m/MessagePopover",
	"sap/m/MessageItem",
	"sap/ui/core/Fragment",
	"sap/ui/model/json/JSONModel"
], function(BaseController, MessagePopover, MessageItem, Fragment, JSONModel) {
	"use strict";

	return BaseController.extend("com.siph.orderset.entry.controller.orderreview.SectionEditOrder", {


		/**
		 * Called when a controller is instantiated and its View controls (if available) are already created.
		 * Can be used to modify the View before it is displayed, to bind event handlers and do other one-time initialization.
		 * @memberOf com.hpc.pm.notification.create.ZHPC_PM_NOTI_CREATE..view.Master
		 */
		onInit: function() {
				var oData = {
				"EndDate": new Date(),
				"EndTime": "13:56:00",
				"OffOrderReason": [
					{
						"ReasonId": "HT-1000",
						"Name": "Reason 1"
					},
					{
						"ReasonId": "HT-1001",
						"Name": "Reason 2"
					},
					{
						"ReasonId": "HT-1002",
						"Name": "Reason 3"
					},
					{
						"ReasonId": "HT-1003",
						"Name": "Reason 4"
					}
					]

			};

			// set explored app's demo model on this sample
			var oModel = new JSONModel(oData);
			this.getView().setModel(oModel);
		}
		
		

	});
});