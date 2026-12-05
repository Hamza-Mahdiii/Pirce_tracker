/* =========================================================
   2. SHARED STATE AND UTILITIES
   ========================================================= */
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

let token = "";
let customer = {};
let products = [];
let currentPage = "dashboard";

try {
  token = localStorage.getItem("pt_token") || "";
  customer = JSON.parse(localStorage.getItem("pt_customer") || "{}");
} catch (error) {
  // Ignore invalid or unavailable local storage data.
}

const money = (value) =>
  Number(value).toLocaleString("en-US", {
    maximumFractionDigits: 2,
  });

const safe = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);

const msg = (selector, text, kind = "info") => {
  const element = $(selector);
  element.textContent = text;
  element.className = "notice " + kind;
  element.hidden = false;
};

const saveSession = (newToken, newCustomer = {}) => {
  token = newToken;
  customer = newCustomer || {};

  try {
    localStorage.setItem("pt_token", token);
    localStorage.setItem("pt_customer", JSON.stringify(customer));
  } catch (error) {
    // The session remains available in memory if local storage is unavailable.
  }
};

function clearSession() {
  token = "";
  customer = {};
  products = [];

  try {
    localStorage.removeItem("pt_token");
    localStorage.removeItem("pt_customer");
  } catch (error) {
    // Continue to the login screen even if local storage is unavailable.
  }

  showAuth("login");
}

function isWebhookError(error) {
  return error?.isWebhookError === true;
}

function errorMessage(error) {
  const message = String(error?.message || error || "حدث خطأ غير متوقع");

  if (message === "Failed to fetch" || message.includes("NetworkError")) {
    return "تعذر الاتصال. تأكد من Webhook URL وحالة الـ Workflow وإعدادات CORS في n8n.";
  }

  return message;
}

async function request(url, { method = "GET", body = null } = {}) {
  if (!url) {
    const error = new Error("Webhook الخاص بهذه الوظيفة غير مضبوط في CONFIG داخل الملف.");
    error.isWebhookError = true;
    throw error;
  }

  // Keep text/plain to avoid triggering an OPTIONS preflight request.
  const options =
    body === null
      ? { method, mode: "cors" }
      : {
          method: "POST",
          mode: "cors",
          headers: {
            "Content-Type": "text/plain;charset=UTF-8",
          },
          body: JSON.stringify(body),
        };

  let response;
  try {
    response = await fetch(url, options);
  } catch (cause) {
    const error = new Error(cause?.message || "Webhook request failed");
    error.isWebhookError = true;
    throw error;
  }
  const rawResponse = await response.text();
  let data = {};

  if (rawResponse) {
    try {
      data = JSON.parse(rawResponse);
    } catch (error) {
      data = { message: rawResponse };
    }
  }

  if (!response.ok || data.error) {
    const error = new Error(
      data.message || data.error || "HTTP " + response.status
    );
    error.isWebhookError = true;
    throw error;
  }

  return data;
}

/* =========================================================
   BUSY-STATE HELPER
   Locks a button (plus optional extra controls) until the task
   finishes, so the same action can never be triggered twice.
   ========================================================= */
async function withBusy(button, busyText, task, extraControls = []) {
  if (!button) return task();
  if (button.dataset.busy === "1") return;

  const controls = [button, ...extraControls.filter(Boolean)];
  const originalHtml = button.innerHTML;

  button.dataset.busy = "1";
  button.classList.add("is-busy");
  controls.forEach((control) => { control.disabled = true; });
  button.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>${safe(busyText)}</span>`;

  try {
    return await task();
  } finally {
    // After a re-render the old button is detached; nothing to restore then.
    if (button.isConnected) {
      button.innerHTML = originalHtml;
      button.classList.remove("is-busy");
      delete button.dataset.busy;
    }
    controls.forEach((control) => { if (control.isConnected) control.disabled = false; });
  }
}
