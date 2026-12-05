/* =========================================================
   3. AUTHENTICATION AND SESSION MANAGEMENT
   ========================================================= */
function showAuth(tab = "login") {
  $("#appView").hidden = true;
  $("#authView").hidden = false;
  switchAuth(tab);
}

function showApp() {
  $("#authView").hidden = true;
  $("#appView").hidden = false;

  $("#sideName").textContent = customer.name || "حسابي";
  $("#sideEmail").textContent = customer.email || "";
  $("#avatar").textContent = (customer.name || "U").trim().charAt(0).toUpperCase();
  $("#setName").value = customer.name || "";
  $("#setEmail").value = customer.email || "";

  navigate("dashboard");
  loadDashboard();
}

function switchAuth(tab) {
  const showLogin = tab === "login";

  $("#loginForm").hidden = !showLogin;
  $("#registerForm").hidden = showLogin;
  $("#tabLogin").classList.toggle("active", showLogin);
  $("#tabRegister").classList.toggle("active", !showLogin);
  $("#authMsg").hidden = true;
}

$("#tabLogin").onclick = () => switchAuth("login");
$("#tabRegister").onclick = () => switchAuth("register");

$("#fLogin").addEventListener("submit", async (event) => {
  event.preventDefault();

  const form = event.currentTarget;
  const submitButton = form.querySelector('button[type="submit"]');
  const formData = Object.fromEntries(new FormData(form));

  await withBusy(submitButton, "جارٍ تسجيل الدخول…", async () => {
    try {
      const response = await request(CONFIG.loginUrl, {
        body: formData,
      });

      const newToken = response.token || response.data?.token;

      if (!newToken) {
        throw new Error("استجابة تسجيل الدخول لا تحتوي على token.");
      }

      saveSession(
        newToken,
        response.customer || response.data?.customer || {
          email: formData.email,
        }
      );

      showApp();
    } catch (error) {
      if (!isWebhookError(error)) msg("#authMsg", errorMessage(error), "err");
    }
  });
});

$("#fRegister").addEventListener("submit", async (event) => {
  event.preventDefault();

  const form = event.currentTarget;
  const submitButton = form.querySelector('button[type="submit"]');
  if (submitButton.dataset.busy === "1") return;

  const formData = Object.fromEntries(new FormData(form));
  formData.consent = !!form.elements.consent.checked;

  if (formData.password.length < 8) {
    return msg("#authMsg", "كلمة المرور لازم تكون 8 أحرف على الأقل.", "err");
  }

  await withBusy(submitButton, "جارٍ إنشاء الحساب…", async () => {
    try {
      const response = await request(CONFIG.registerUrl, {
        body: formData,
      });

      const newToken =
        response.token || response.data?.token || response.customer?.token;

      if (!newToken) {
        throw new Error("تم استلام رد التسجيل لكن لم يتم العثور على token في الاستجابة.");
      }

      saveSession(
        newToken,
        response.customer || {
          name: formData.name,
          email: formData.email,
        }
      );

      showApp();
    } catch (error) {
      if (!isWebhookError(error)) msg("#authMsg", errorMessage(error), "err");
    }
  });
});
