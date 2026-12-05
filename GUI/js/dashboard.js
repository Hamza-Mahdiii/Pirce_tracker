/* =========================================================
   5. PRODUCT DATA AND DASHBOARD
   ========================================================= */
function historyRecordsOf(product) {
  const history = Array.isArray(product.history) ? product.history : [];
  return history
    .map((item) =>
      Array.isArray(item)
        ? { date: item[0], price: Number(item[1]) }
        : { ...item, date: item.checkedAt || item.date, price: Number(item.price) }
    )
    .filter((item) => Number.isFinite(Date.parse(item.date)))
    .sort((first, second) => Date.parse(first.date) - Date.parse(second.date));
}

function historyOf(product) {
  return historyRecordsOf(product).filter(item => item.price > 0 && Number.isFinite(item.price));
}

function currentPrice(product) {
  const history = historyOf(product);

  return (
    Number(
      product.currentPrice ??
        product.price ??
        history.at(-1)?.price ??
        0
    ) || 0
  );
}

function previousPrice(product) {
  const history = historyOf(product);
  return history.length > 1 ? history.at(-2).price : 0;
}

function isActive(product) {
  return String(product.active ?? product.Active ?? "TRUE").trim().toUpperCase() !== "FALSE";
}

/* ---------------------------------------------------------
   PRICE CHANGE - single source of truth.
   Every "change" shown in the app (dashboard rows, the Change chip
   and the history table) comes from this one calculation:
   each valid price compared with the previous valid price.
   The "Change %" column stored in the sheet is NOT used, so the
   numbers can never disagree between the views.
   --------------------------------------------------------- */
function changesOf(records) {
  let previous = null;

  return records.map((item) => {
    const valid = item.price > 0 && Number.isFinite(item.price);
    const pct = valid && previous ? ((item.price - previous) / previous) * 100 : null;

    if (valid) previous = item.price;

    return { item, valid, pct };
  });
}

function latestChangeOf(records) {
  const rows = changesOf(records).filter((row) => row.valid);
  return rows.length ? rows[rows.length - 1].pct : null;
}

function changePct(product) {
  return latestChangeOf(historyRecordsOf(product));
}

function changePill(pct, emptyHtml = "—") {
  if (pct === null || pct === undefined || !Number.isFinite(pct)) return emptyHtml;

  const kind = pct < 0 ? "green" : pct > 0 ? "red" : "gray";
  const arrow = pct < 0 ? "↓ " : pct > 0 ? "↑ " : "";

  return `<span class="pill ${kind}">${arrow}${Math.abs(pct).toFixed(1)}%</span>`;
}

function targetHit(product) {
  const current = currentPrice(product);
  const target = Number(product.target);

  return current > 0 && target > 0 && current <= target;
}

function renderDashboard() {
  const activeProducts = products.filter(isActive);
  const droppedProducts = products.filter(
    (product) => changePct(product) !== null && changePct(product) < 0
  );
  const targetProducts = products.filter(targetHit);

  $("#mTotal").textContent = products.length;
  $("#mActive").textContent = activeProducts.length;
  $("#mDrops").textContent = droppedProducts.length;
  $("#mTargets").textContent = targetProducts.length;

  $("#welcome").textContent = "أهلًا " + (customer.name || "بيك") + " 👋";

  $("#summaryText").textContent = products.length
    ? `تتابع حاليًا ${activeProducts.length} منتج نشط. ${
        droppedProducts.length
          ? `يوجد ${droppedProducts.length} منتج انخفض سعره مقارنة بالفحص السابق.`
          : "لم يتم رصد انخفاض بين آخر فحصين للمنتجات حتى الآن."
      } ${
        targetProducts.length
          ? `${targetProducts.length} منتج وصل للسعر المستهدف.`
          : ""
      }`
    : "ابدأ بإضافة أول منتج، وستظهر هنا إحصائيات حركة الأسعار الفعلية من حسابك.";

  const recentProducts = products.slice(0, 5);
  $("#recentRows").innerHTML = recentProducts.map(productRow).join("");
  $("#recentEmpty").hidden = products.length > 0;

  $("#chartProduct").innerHTML =
    '<option value="">اختر المنتج</option>' +
    products
      .map(
        (product, index) =>
          `<option value="${index}">${safe(product.name)}</option>`
      )
      .join("");

  $("#productCount").textContent = products.length + " منتج";
  $("#allRows").innerHTML = products.map(productRow).join("");
  $("#allEmpty").hidden = products.length > 0;

  bindProductActions();
}

function productRow(product) {
  const price = currentPrice(product);
  const changePercent = changePct(product);
  const active = isActive(product);

  const change = changePill(
    changePercent,
    '<span class="pill gray">لا توجد مقارنة</span>'
  );

  return `
    <tr data-id="${safe(product.productId ?? product.product_id ?? product["Product ID"] ?? product.id)}">
      <td>
        <div class="product-name">${safe(product.name || "منتج بدون اسم")}</div>
        <a
          class="product-url"
          href="${safe(product.url || "#")}" target="_blank" rel="noopener"
        >${safe(product.url || "")}</a>
      </td>
      <td class="num price-cell"><span class="price-value">${price ? money(price) + " EGP" : "—"}</span></td>
      <td class="num price-cell"><span class="price-value">${product.target ? money(product.target) + " EGP" : "—"}</span></td>
      <td>${change}</td>
      <td>
        <div class="actions">
          <button class="action edit" data-action="edit" title="تعديل السعر المستهدف"><span class="action-icon">✎</span><span>تعديل الهدف</span></button>
          <button class="action ${active ? "pause" : "resume"}" data-action="${active ? "pause" : "resume"}" title="${active ? "إيقاف متابعة السعر" : "استئناف متابعة السعر"}"><span class="action-icon">${active ? "Ⅱ" : "▶"}</span><span>${active ? "إيقاف" : "استئناف"}</span></button>
          <button class="action delete" data-action="delete" title="حذف المنتج نهائيًا"><span class="action-icon">×</span><span>حذف</span></button>
        </div>
      </td>
    </tr>
  `;
}

function bindProductActions() {
  $$('[data-action]').forEach((button) => {
    button.onclick = () =>
      manageProduct(button.closest("tr").dataset.id, button.dataset.action, button);
  });
}

async function loadDashboard() {
  if (!token) {
    return showAuth("login");
  }

  if (!CONFIG.dashboardUrl) {
    products = [];
    renderDashboard();
    $("#summaryText").textContent =
      "Dashboard Webhook غير مضبوط بعد. أضف رابطه في CONFIG لعرض بياناتك الحقيقية.";
    return;
  }

  try {
    const separator = CONFIG.dashboardUrl.includes("?") ? "&" : "?";
    const response = await request(
      CONFIG.dashboardUrl + separator + "token=" + encodeURIComponent(token)
    );

    products = response.products || response.data?.products || [];
    customer = response.customer || customer;

    try {
      localStorage.setItem("pt_customer", JSON.stringify(customer));
    } catch (error) {
      // Continue rendering with the in-memory customer data.
    }

    $("#sideName").textContent = customer.name || "حسابي";
    $("#sideEmail").textContent = customer.email || "";
    $("#setName").value = customer.name || "";
    $("#setEmail").value = customer.email || "";

    renderDashboard();
  } catch (error) {
    products = [];
    renderDashboard();
    // Keep the dashboard clean when the webhook is unavailable.
    if (!isWebhookError(error)) {
      $("#summaryText").textContent = errorMessage(error);
    } else {
      $("#summaryText").textContent = "";
    }
  }
}
