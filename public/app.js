const dateInput = document.querySelector("#dateInput");
const timeInput = document.querySelector("#timeInput");
const questionInput = document.querySelector("#questionInput");
const form = document.querySelector("#reflectionForm");
const submitButton = document.querySelector("#submitButton");
const formError = document.querySelector("#formError");
const serviceStatus = document.querySelector("#serviceStatus");
const resultText = document.querySelector("#resultText");
const copyButton = document.querySelector("#copyButton");
const installButton = document.querySelector("#installButton");
let installPrompt;

function setCurrentMoment() {
  const now = new Date();
  const localNow = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  const value = localNow.toISOString();
  dateInput.value = value.slice(0, 10);
  timeInput.value = value.slice(11, 16);
  updateNumbers();
}

function updateNumbers() {
  const [year, month, day] = (dateInput.value || "").split("-");
  const [hour, minute] = (timeInput.value || "").split(":");
  document.querySelector("#hourDigits").textContent = hour || "--";
  document.querySelector("#minuteDigits").textContent = minute || "--";
  document.querySelector("#dateDigits").textContent =
    year && month && day ? `${day}.${month}.${year}` : "--";
}

function setServiceState(state, message) {
  serviceStatus.dataset.state = state;
  serviceStatus.lastElementChild.textContent = message;
}

async function checkApi() {
  try {
    const response = await fetch("/api/status", { cache: "no-store" });
    const status = await response.json();
    if (!response.ok) throw new Error(status.error || "API niedostępne.");
    setServiceState(
      status.configured ? "ready" : "error",
      status.configured ? "API Gemini gotowe" : "API Gemini wymaga konfiguracji"
    );
    document.querySelector("#apiNote").textContent = status.configured
      ? "Pytanie jest przetwarzane przez API; klucz pozostaje po stronie serwera."
      : "Dodaj GEMINI_API_KEY w konfiguracji serwera, aby włączyć interpretacje.";
  } catch {
    setServiceState("error", "Nie można połączyć się z API");
  }
}

async function requestInterpretation(prompt) {
  const response = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || `Błąd serwera (${response.status}).`);
  if (typeof result.text !== "string" || !result.text.trim()) {
    throw new Error("API nie zwróciło interpretacji.");
  }
  return result.text.trim();
}

dateInput.addEventListener("input", updateNumbers);
timeInput.addEventListener("input", updateNumbers);
document.querySelector("#nowButton").addEventListener("click", setCurrentMoment);

form.addEventListener("submit", async event => {
  event.preventDefault();
  formError.hidden = true;
  copyButton.hidden = true;

  const date = dateInput.value;
  const time = timeInput.value;
  if (!date || !time) {
    formError.textContent = "Wybierz datę i godzinę.";
    formError.hidden = false;
    return;
  }

  const question = questionInput.value.trim();
  const prompt = [
    `Wybrany moment: ${date} o ${time}.`,
    `Cyfry godziny: ${time.slice(0, 2)}; cyfry minut: ${time.slice(3, 5)}.`,
    question ? `Pytanie lub temat użytkownika: ${question}` : "",
    "Napisz po polsku krótką, uważną interpretację tych danych jako inspirację do refleksji. Nie przedstawiaj jej jako przewidywania przyszłości."
  ].filter(Boolean).join("\n");

  submitButton.disabled = true;
  submitButton.firstElementChild.textContent = "Przygotowuję…";
  resultText.className = "result-placeholder";
  resultText.textContent = "Chwila skupienia…";
  try {
    const text = await requestInterpretation(prompt);
    resultText.className = "result-text";
    resultText.textContent = text;
    copyButton.hidden = false;
  } catch (error) {
    resultText.className = "result-placeholder";
    resultText.textContent = "Nie udało się przygotować interpretacji.";
    formError.textContent = error.message;
    formError.hidden = false;
  } finally {
    submitButton.disabled = false;
    submitButton.firstElementChild.textContent = "Przygotuj interpretację";
  }
});

copyButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(resultText.textContent);
    copyButton.textContent = "Skopiowano";
    window.setTimeout(() => { copyButton.textContent = "Kopiuj tekst"; }, 1600);
  } catch {
    formError.textContent = "Nie udało się skopiować tekstu w tej przeglądarce.";
    formError.hidden = false;
  }
});

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  installPrompt = event;
});

installButton.addEventListener("click", async () => {
  if (!installPrompt) {
    formError.textContent = "Wybierz „Zainstaluj aplikację” lub „Dodaj do ekranu głównego” w menu przeglądarki.";
    formError.hidden = false;
    return;
  }

  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
});

window.addEventListener("appinstalled", () => {
  installPrompt = null;
  installButton.hidden = true;
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/service-worker.js")
      .catch(error => console.error("Nie udało się przygotować instalacji aplikacji:", error));
  });
}

setCurrentMoment();
checkApi();
