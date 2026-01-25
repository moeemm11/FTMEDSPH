sap.ui.define([
	"com/siph/orderset/entry/controller/BaseController"
], function(BaseController) {
	"use strict";

	return BaseController.extend("com.siph.orderset.entry.controller.SplitView", {
		onInit: function () {
			this.getOwnerComponent()._oSplitApp = this.byId("splitContainerControl");
		}
	});
});