/* =========================================================
   6. PRODUCT MANAGEMENT
   ========================================================= */
function closeTargetModal() {
  const modal = document.getElementById("targetPriceModal");
  if (modal) modal.remove();
}

function showTargetPriceModal(product) {
  closeTargetModal();
  const modal = document.createElement("div");
  modal.id = "targetPriceModal";
  modal.style.cssText = "position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.58);display:flex;align-items:center;justify-content:center;padding:20px";
  modal.innerHTML = `
    <section role="dialog" aria-modal="true" aria-labelledby="targetModalTitle" style="width:min(440px,100%);background:var(--card,#fff);color:var(--text,#172033);border:1px solid var(--border,#ddd);border-radius:16px;padding:24px;box-shadow:0 20px 60px rgba(0,0,0,.25)">
      <h2 id="targetModalTitle" style="margin:0 0 8px;font-size:1.2rem">تعديل السعر المستهدف</h2>
      <p style="margin:0 0 18px;opacity:.75">${safe(product.name || "المنتج")}</p>
      <form id="targetPriceForm">
        <label for="targetPriceInput" style="display:block;margin-bottom:8px">السعر المستهدف الجديد (${safe(product.currency || "EGP")})</label>
        <input id="targetPriceInput" name="target" type="number" min="0.01" step="0.01" required value="${safe(product.target ?? "")}" style="box-sizing:border-box;width:100%;padding:12px;border:1px solid var(--border,#ccc);border-radius:10px;background:var(--input-bg,transparent);color:inherit;font:inherit">
        <p id="targetPriceError" hidden style="color:#d33;margin:8px 0 0"></p>
        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:20px">
          <button type="button" id="targetPriceCancel" class="btn secondary">إلغاء</button>
          <button type="submit" class="btn primary">حفظ السعر</button>
        </div>
      </form>
    </section>`;
  document.body.append(modal);
  const input = modal.querySelector("#targetPriceInput");
  const cancelButton = modal.querySelector("#targetPriceCancel");
  modal.addEventListener("click", (event) => { if (event.target === modal && !modal.dataset.saving) closeTargetModal(); });
  cancelButton.onclick = closeTargetModal;
  modal.querySelector("#targetPriceForm").onsubmit = async (event) => {
    event.preventDefault();
    if (modal.dataset.saving === "1") return;
    const target = Number(input.value);
    const error = modal.querySelector("#targetPriceError");
    if (!Number.isFinite(target) || target <= 0) {
      error.textContent = "اكتب سعرًا مستهدفًا صحيحًا أكبر من صفر.";
      error.hidden = false;
      input.focus();
      return;
    }
    const saveButton = modal.querySelector('button[type="submit"]');
    modal.dataset.saving = "1";
    saveButton.disabled = true;
    cancelButton.disabled = true;
    input.disabled = true;
    saveButton.textContent = "جارٍ الحفظ…";
    try {
      await sendProductManagement(product, "update", { target_price: target });
      closeTargetModal();
      await loadDashboard();
    } catch (err) {
      if (!isWebhookError(err)) {
        error.textContent = errorMessage(err);
        error.hidden = false;
      }
      delete modal.dataset.saving;
      saveButton.disabled = false;
      cancelButton.disabled = false;
      input.disabled = false;
      saveButton.textContent = "حفظ السعر";
    }
  };
  input.focus();
  input.select();
}

async function sendProductManagement(product, action, extra = {}) {
  const productId = product.productId ?? product.product_id ?? product["Product ID"] ?? product.id;
  if (productId === undefined || productId === null || String(productId).trim() === "") {
    throw new Error("معرّف المنتج غير موجود في بيانات المنتج (productId). أعد تحميل المنتجات وتأكد أن الرد يحتوي على Product ID.");
  }
  return request(CONFIG.manageProductUrl, {
    body: {
      token,
      action,
      product_id: String(productId),
      ...extra,
    },
  });
}

function showDeleteConfirmation(product) {
  return new Promise((resolve) => {
    const existing = document.getElementById("deleteConfirmModal");
    if (existing) existing.remove();
    const modal = document.createElement("div");
    modal.id = "deleteConfirmModal";
    modal.style.cssText = "position:fixed;inset:0;z-index:10000;background:rgba(15,25,45,.48);backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;padding:20px";
    modal.innerHTML = `
      <section role="dialog" aria-modal="true" aria-labelledby="deleteConfirmTitle" style="width:min(440px,100%);background:#fff;color:#172033;border:1px solid #e7ebf2;border-radius:20px;padding:25px;box-shadow:0 24px 70px rgba(20,35,70,.25)">
        <div style="width:48px;height:48px;border-radius:14px;background:#fff0f1;color:#df5360;display:grid;place-items:center;font-size:23px;margin-bottom:15px">⌫</div>
        <h2 id="deleteConfirmTitle" style="margin:0 0 8px;font-size:19px">حذف المنتج نهائيًا</h2>
        <p style="margin:0 0 12px;color:#718098;font-size:13px">هل أنت متأكد أنك تريد حذف المنتج التالي؟</p>
        <div style="background:#f7f9fc;border:1px solid #e7ebf2;border-radius:12px;padding:13px;margin-bottom:14px;font-weight:700;overflow-wrap:anywhere">${safe(product.name || "منتج بدون اسم")}</div>
        <div style="background:#fff0f1;border:1px solid #f5d4d8;border-radius:12px;padding:12px 14px;margin-bottom:12px;color:#b4303f;font-size:13px;line-height:1.9">
          <div style="font-weight:700;margin-bottom:2px">⚠ تنبيه: هذا الإجراء لا يمكن التراجع عنه</div>
          <ul style="margin:0;padding:0 18px 0 0">
            <li>سيتم حذف المنتج نهائيًا ولن يمكن استرجاعه مرة أخرى.</li>
            <li>سيتم حذف كل تاريخ أسعاره واختفاؤه من لوحة التحكم.</li>
            <li>لن تتمكن من السؤال عنه في المساعد الذكي (AI Assistant) بعد الحذف.</li>
          </ul>
        </div>
        <p style="margin:0 0 18px;color:#718098;font-size:12px">لو عايز بس توقف متابعة السعر من غير ما تفقد البيانات، استخدم زر «إيقاف» بدل الحذف.</p>
        <div style="display:flex;justify-content:flex-start;gap:10px">
          <button type="button" id="deleteConfirmCancel" style="padding:10px 18px;border:1px solid #e1e6ef;background:#fff;color:#53627a;border-radius:10px;font:inherit;font-weight:600">إلغاء</button>
          <button type="button" id="deleteConfirmOk" style="padding:10px 18px;border:1px solid #df5360;background:#df5360;color:#fff;border-radius:10px;font:inherit;font-weight:700">نعم، احذف نهائيًا</button>
        </div>
      </section>`;
    document.body.append(modal);
    let settled = false;
    const finish = (value) => {
      if (settled) return; // ignore double clicks
      settled = true;
      modal.remove();
      document.removeEventListener("keydown", keyHandler);
      resolve(value);
    };
    modal.addEventListener("click", (event) => { if (event.target === modal) finish(false); });
    modal.querySelector("#deleteConfirmCancel").onclick = () => finish(false);
    modal.querySelector("#deleteConfirmOk").onclick = () => finish(true);
    function keyHandler(event) { if (event.key === "Escape") finish(false); }
    document.addEventListener("keydown", keyHandler);
    modal.querySelector("#deleteConfirmCancel").focus(); // safe default focus
  });
}

function showActionToast(text, kind="error") {
  let toast = document.getElementById("ptActionToast");
  if (!toast) { toast = document.createElement("div"); toast.id="ptActionToast"; document.body.append(toast); }
  toast.textContent = text;
  toast.style.cssText = `position:fixed;z-index:10001;bottom:24px;left:24px;max-width:min(460px,calc(100vw - 48px));padding:13px 18px;border-radius:13px;color:#fff;background:${kind === "success" ? "#07966b" : "#df5360"};box-shadow:0 10px 28px rgba(20,35,70,.18);font-weight:600`;
  clearTimeout(window.__ptToastTimer);
  window.__ptToastTimer=setTimeout(()=>toast.remove(),3500);
}

const busyProducts = new Set();

async function manageProduct(productId, action, button = null) {
  const product = products.find((item) =>
    String(item.productId ?? item.product_id ?? item["Product ID"] ?? item.id) === String(productId)
  );
  if (!product) return;

  if (action === "edit") {
    showTargetPriceModal(product);
    return;
  }

  // This product already has an action in progress: ignore repeated clicks.
  const key = String(productId);
  if (busyProducts.has(key)) return;

  if (action === "delete" && !(await showDeleteConfirmation(product))) return;
  if (busyProducts.has(key)) return;
  busyProducts.add(key);

  // Lock every button of this product (it can appear in two tables).
  const rowButtons = $$("tr[data-id] button").filter(
    (item) => item.closest("tr").dataset.id === key
  );
  const busyLabels = {
    delete: "جارٍ الحذف…",
    pause: "جارٍ الإيقاف…",
    resume: "جارٍ الاستئناف…",
  };

  try {
    await withBusy(button, busyLabels[action] || "جارٍ التنفيذ…", async () => {
      try {
        await sendProductManagement(product, action);
        await loadDashboard();
        if (action === "delete") showActionToast("تم حذف المنتج نهائيًا", "success");
        else if (action === "pause") showActionToast("تم إيقاف متابعة المنتج", "success");
        else if (action === "resume") showActionToast("تم استئناف متابعة المنتج", "success");
      } catch (error) {
        if (!isWebhookError(error)) showActionToast(errorMessage(error));
      }
    }, rowButtons.filter((item) => item !== button));
  } finally {
    busyProducts.delete(key);
  }
}

$("#fAdd").addEventListener("submit", async (event) => {
  event.preventDefault();

  // Capture the form before awaiting the API request.
  const form = event.currentTarget;
  const submitButton = form.querySelector('button[type="submit"]');
  if (submitButton.dataset.busy === "1") return; // already submitting
  const formData = Object.fromEntries(new FormData(form));

  const host = (() => {
    try {
      return new URL(formData.url).hostname.toLowerCase().replace(/^www\./, "");
    } catch (error) {
      return "";
    }
  })();

  const supportedStore = CONFIG.stores.some(
    (store) => host === store || host.endsWith("." + store)
  );

  if (!supportedStore) {
    return msg(
      "#addMsg",
      "الموقع غير مدعوم حاليًا. استخدم Amazon.eg أو Jumia.com.eg.",
      "err"
    );
  }

  if (!token) {
    return showAuth("login");
  }

  await withBusy(submitButton, "جارٍ الإضافة…", async () => {
    try {
      const response = await request(CONFIG.addProductUrl, {
        body: {
          token,
          products: [
            {
              name: formData.name.trim(),
              url: formData.url.trim(),
              target: formData.target ? Number(formData.target) : null,
              currency: formData.currency,
            },
          ],
        },
      });

      if (response.error) {
        throw new Error(response.message || response.error);
      }

      form.reset();
      msg("#addMsg", "تم إرسال المنتج للإضافة بنجاح.", "ok");
      navigate("products");
      await loadDashboard();
    } catch (error) {
      if (!isWebhookError(error)) msg("#addMsg", errorMessage(error), "err");
    }
  });
});

/* =========================================================
   7. PRICE HISTORY CHART
   ========================================================= */
/* History table: one Price column, Change column, no Status column */
function historyTableHtml(allHistory, product) {
  const currencyOf = (item) => safe(item.currency || product.currency || "EGP");
  let previous = null;
  const rows = allHistory.map((item) => {
    const valid = item.price > 0 && Number.isFinite(item.price);
    let pct = null;
    if (valid && previous) pct = ((item.price - previous) / previous) * 100;
    else if (item.changePercent != null && item.changePercent !== "" && Number.isFinite(Number(item.changePercent))) pct = Number(item.changePercent);
    if (valid) previous = item.price;
    return { item, valid, pct };
  });

  const changeCell = (pct) =>
    pct === null
      ? "—"
      : `<span class="pill ${pct < 0 ? "green" : pct > 0 ? "red" : "gray"}">${pct < 0 ? "↓ " : pct > 0 ? "↑ " : ""}${Math.abs(pct).toFixed(1)}%</span>`;

  return `<div class="history-table-wrap"><table class="history-table"><thead><tr><th>Date</th><th>Price</th><th>Change</th><th>Stock</th><th>Verdict</th></tr></thead><tbody>${rows
    .slice()
    .reverse()
    .map(({ item, valid, pct }) => `<tr><td>${safe(new Date(item.date).toLocaleString("en-GB"))}</td><td>${valid ? money(item.price) + " " + currencyOf(item) : safe(item.rawPrice || "—")}</td><td>${changeCell(pct)}</td><td>${safe(item.stock || "Unknown")}</td><td>${safe(item.verdict || "—")}</td></tr>`)
    .join("")}</tbody></table></div>`;
}

$("#chartProduct").onchange = (event) =>
  renderChart(Number(event.target.value));

function renderChart(index) {
  const product = products[index];
  const area = $("#chartArea");

  const details = $("#historyDetails");
  if (!product) {
    area.className = "chart-empty";
    area.textContent = "اختر منتجًا لعرض سجل أسعاره.";
    if (details) details.innerHTML = "";
    return;
  }

  const allHistory = historyRecordsOf(product);
  const history = allHistory.filter(item => item.price > 0 && Number.isFinite(item.price));

  if (!history.length) {
    area.className = "chart-empty";
    area.textContent = "لا يوجد سجل أسعار لهذا المنتج حتى الآن.";
    if (details) details.innerHTML = `<div class="history-summary"><span class="history-chip">Stock: ${safe(product.latestStock || "Unknown")}</span><span class="history-chip">Verdict: ${safe(product.latestVerdict || "—")}</span></div>` + (allHistory.length ? historyTableHtml(allHistory, product) : "");
    return;
  }

  area.className = "";

  const width = 850;
  const height = 210;
  const left = 55;
  const right = 18;
  const top = 18;
  const bottom = 30;

  const lowestPrice = Math.min(...history.map((item) => item.price));
  const highestPrice = Math.max(...history.map((item) => item.price));
  const padding = (highestPrice - lowestPrice || highestPrice * 0.08) * 0.16;
  const min = lowestPrice - padding;
  const max = highestPrice + padding;

  const x = (pointIndex) =>
    left +
    (pointIndex / Math.max(1, history.length - 1)) *
      (width - left - right);

  const y = (value) =>
    top + ((max - value) / (max - min)) * (height - top - bottom);

  let grid = "";

  for (let index = 0; index < 4; index++) {
    const value = min + ((max - min) * index) / 3;
    const yPosition = y(value);

    grid += `
      <line
        x1="${left}" y1="${yPosition}"
        x2="${width - right}" y2="${yPosition}"
        stroke="#edf0f5"
      />
      <text x="${left - 8}" y="${yPosition + 4}" text-anchor="end">
        ${money(value)}
      </text>
    `;
  }

  const path = history
    .map(
      (item, pointIndex) =>
        (pointIndex ? "L" : "M") + x(pointIndex) + " " + y(item.price)
    )
    .join(" ");

  area.innerHTML = `
    <svg
      class="chart"
      viewBox="0 0 ${width} ${height}"
      role="img"
      aria-label="تاريخ أسعار ${safe(product.name)}"
    >
      ${grid}
      <path
        d="${path} L${x(history.length - 1)} ${height - bottom} L${x(0)} ${height - bottom} Z"
        fill="#3569e8"
        opacity=".07"
      />
      <path
        d="${path}"
        fill="none"
        stroke="#3569e8"
        stroke-width="3"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      ${history
        .map(
          (item, pointIndex) => `
            <circle
              cx="${x(pointIndex)}"
              cy="${y(item.price)}"
              r="3.5"
              fill="#3569e8"
            >
              <title>
                ${new Date(item.date).toLocaleDateString("ar-EG")} — ${money(item.price)} EGP
              </title>
            </circle>
          `
        )
        .join("")}
      <text x="${left}" y="${height - 7}">
        ${new Date(history[0].date).toLocaleDateString("en-GB")}
      </text>
      <text x="${width - right}" y="${height - 7}" text-anchor="end">
        ${new Date(history.at(-1).date).toLocaleDateString("en-GB")}
      </text>
    </svg>
  `;
  if (details) {
    const latest = history.at(-1);
    details.innerHTML = `
      <div class="history-summary">
        <span class="history-chip">Stock: <b>${safe(product.latestStock || latest.stock || "Unknown")}</b></span>
        <span class="history-chip">Verdict: <b>${safe(product.latestVerdict || latest.verdict || "—")}</b></span>
        <span class="history-chip">Change: <b>${latest.changePercent == null ? "—" : Number(latest.changePercent).toFixed(2) + "%"}</b></span>
      </div>
      ${historyTableHtml(allHistory, product)}`;
  }
}
