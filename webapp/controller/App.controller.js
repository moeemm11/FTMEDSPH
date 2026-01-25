sap.ui.define([
	"com/siph/orderset/entry/controller/BaseController"
], function(BaseController) {
	"use strict";

	return BaseController.extend("com.siph.orderset.entry.controller.App", {
		onInit: function () {
			this.getView().addStyleClass(this.getOwnerComponent().getContentDensityClass());
			this.byId("nativeHTMLId").setContent("<div id='busyGIF' class='busyGIF'/>");
		}
	});
});