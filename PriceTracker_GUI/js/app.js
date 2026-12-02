/* =========================================================
   4. NAVIGATION
   ========================================================= */
function navigate(page) {
  currentPage = page;

  $$('[data-view]').forEach((element) => {
    element.hidden = element.dataset.view !== page;
  });

  $$('[data-page]').forEach((button) => {
    button.classList.toggle("active", button.dataset.page === page);
  });

  const pageNames = {
    dashboard: "لوحة التحكم / نظرة عامة",
    products: "منتجاتي / قائمة المراقبة",
    add: "إضافة منتج",
    assistant: "AI Assistant / الاستفسارات",
    settings: "الإعدادات",
  };

  $("#crumb").textContent = pageNames[page] || "لوحة التحكم";
}

$$('[data-page]').forEach((button) => {
  button.onclick = () => navigate(button.dataset.page);
});

$$('[data-go]').forEach((button) => {
  button.onclick = () => navigate(button.dataset.go);
});

$("#logout").onclick = () => {
  if (confirm("هل تريد تسجيل الخروج؟")) {
    clearSession();
  }
};

$("#refreshBtn").onclick = () => loadDashboard();

