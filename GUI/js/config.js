/* =========================================================
   1. API CONFIGURATION
   Keep Content-Type: text/plain to avoid browser OPTIONS preflight
   in the current n8n setup. Existing endpoints are preserved.
   ========================================================= */
const CONFIG = {
  registerUrl: "https://mahdi32112345.app.n8n.cloud/webhook/pdt/register",
  addProductUrl: "https://mahdi32112345.app.n8n.cloud/webhook/pdt/products/add",
  loginUrl: "https://mahdi32112345.app.n8n.cloud/webhook/pdt/login",
  dashboardUrl: "https://mahdi32112345.app.n8n.cloud/webhook/pdt/dashboard",
  manageProductUrl: "https://mahdi32112345.app.n8n.cloud/webhook/pdt/products/manage",
  assistantUrl: "https://mahdi32112345.app.n8n.cloud/webhook/pdt/assistant",
  settingsUrl: "",
  stores: ["amazon.eg", "jumia.com.eg"],
};
