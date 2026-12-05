/* =========================================================
   8. AI ASSISTANT
   ========================================================= */
$("#fAsk").addEventListener("submit", async (event) => {
  event.preventDefault();

  const input = $("#question");
  const sendButton = event.currentTarget.querySelector('button[type="submit"]');

  // A question is already being answered: ignore Enter / extra clicks.
  if (sendButton.dataset.busy === "1") {
    return;
  }

  const question = input.value.trim();

  if (!question) {
    return;
  }

  appendBubble(question, "user");
  input.value = "";

  await withBusy(sendButton, "جارٍ الإرسال…", async () => {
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
  }, [input]);

  input.focus();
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
