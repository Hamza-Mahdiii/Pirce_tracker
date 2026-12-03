/* =========================================================
   8. AI ASSISTANT
   ========================================================= */
$("#fAsk").addEventListener("submit", async (event) => {
  event.preventDefault();

  const question = $("#question").value.trim();

  if (!question) {
    return;
  }

  appendBubble(question, "user");
  $("#question").value = "";

  try {
    const response = await request(CONFIG.assistantUrl, {
      body: {
        token,
        question,
      },
    });

    appendBubble(
      response.answer || response.message || "لم يصل رد نصي من المساعد.",
      "bot"
    );
  } catch (error) {
    if (!isWebhookError(error)) {
      appendBubble("تعذر الحصول على إجابة: " + errorMessage(error), "bot");
    }
  }
});

function appendBubble(text, sender) {
  const bubble = document.createElement("div");
  bubble.className = "bubble " + sender;
  bubble.textContent = text;

  $("#messages").append(bubble);
  $("#messages").scrollTop = $("#messages").scrollHeight;
}

$$('.suggestions button').forEach((button) => {
  button.onclick = () => {
    $("#question").value = button.textContent;
    $("#question").focus();
  };
});
