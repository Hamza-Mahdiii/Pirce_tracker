/* =========================================================
   9. SETTINGS AND APPLICATION STARTUP
   ========================================================= */
$("#saveSettings").onclick = (event) =>
  withBusy(event.currentTarget, "جارٍ الحفظ…", async () => {
    try {
      await request(CONFIG.settingsUrl, {
        body: {
          token,
          channel: $("#setChannel").value,
        },
      });

      msg("#settingsMsg", "تم حفظ الإعدادات.", "ok");
    } catch (error) {
      if (!isWebhookError(error)) msg("#settingsMsg", errorMessage(error), "err");
    }
  });

if (token) {
  showApp();
} else {
  showAuth("login");
}
