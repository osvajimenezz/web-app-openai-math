/**
 * app.js
 * ---------------------------------------------------------------
 * Calculadora web que utiliza la API de OpenAI para evaluar
 * expresiones matemáticas.
 * Ahora la API key se obtiene dinámicamente desde MockAPI.
 *
 * Autor: Osvaldo Jimenez Hernandez
 * Fecha: 04 de Noviembre de 2025
 */

/* ============================
   Configuración y referencias
   ============================ */

// URL de MockAPI donde está guardada la API key
const MOCKAPI_URL = "https://690a3d841a446bb9cc21e993.mockapi.io/apikey/apiKeyOpenAI";

let OPENAI_API_KEY = ""; // Se cargará dinámicamente

// Referencias a elementos del DOM
const btnEvaluate = document.getElementById("btnEvaluate");
const btnClear = document.getElementById("btnClear");
const operationInput = document.getElementById("operationInput");
const statusMessage = document.getElementById("statusMessage");
const resultValue = document.getElementById("resultValue");
const resultLatex = document.getElementById("resultLatex");

/* ==========================================================
   Cargar API key desde MockAPI antes de usar OpenAI
   ========================================================== */
async function loadApiKey() {
  try {
    const response = await fetch(MOCKAPI_URL);
    if (!response.ok) throw new Error("Error HTTP al cargar la API key");
    const data = await response.json();

    // Si MockAPI devuelve un arreglo, tomamos el primero
    const apiRecord = Array.isArray(data) ? data[0] : data;

    // Intenta leer el campo donde está la clave (ajústalo si tu campo se llama distinto)
    OPENAI_API_KEY = apiRecord.apiKey || apiRecord.key || apiRecord.value || "";

    if (!OPENAI_API_KEY) {
      throw new Error("No se encontró el campo 'apiKey' en la respuesta de MockAPI.");
    }

    console.log("✅ API key cargada correctamente desde MockAPI.");
  } catch (err) {
    console.error("❌ Error al cargar la API key desde MockAPI:", err);
    statusMessage.textContent = "Error al cargar la clave de API desde MockAPI.";
    statusMessage.classList.add("text-danger");
  }
}

// Cargar la clave apenas inicie la página
loadApiKey();

/* ==========================================================
   Manejador: click en "Evaluar"
   ========================================================== */
btnEvaluate.addEventListener("click", async () => {
  const operation = operationInput.value.trim();
  if (!operation) {
    statusMessage.textContent = "Escribe una operación primero.";
    statusMessage.classList.remove("text-muted");
    statusMessage.classList.add("text-danger");
    return;
  }

  if (!OPENAI_API_KEY) {
    statusMessage.textContent = "Esperando cargar la API key desde MockAPI...";
    statusMessage.classList.add("text-warning");
    return;
  }

  statusMessage.textContent = "Consultando OpenAI...";
  statusMessage.classList.remove("text-danger");
  statusMessage.classList.add("text-muted");

  resultValue.innerHTML = '<span class="text-muted">Calculando…</span>';
  resultLatex.innerHTML = '<span class="text-muted">Calculando…</span>';

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        input: `
          Eres una calculadora matemática.
          Evalúa la siguiente operación y responde solo JSON:
          {
            "resultado": number,
            "latex": string
          }
          Operación: ${operation}
        `,
        temperature: 0,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Error HTTP:", response.status, errorText);
      throw new Error(`Error HTTP ${response.status}`);
    }

    const data = await response.json();
    let rawText = data.output_text || data.output?.[0]?.content?.[0]?.text || "";
    rawText = rawText.trim();

    if (rawText.startsWith("```")) {
      const firstNewline = rawText.indexOf("\n");
      if (firstNewline !== -1) rawText = rawText.slice(firstNewline + 1);
      if (rawText.endsWith("```")) rawText = rawText.slice(0, -3);
      rawText = rawText.trim();
    }

    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      console.error("Respuesta sin formato JSON válido:", rawText);
      throw new Error("La respuesta no contiene JSON válido.");
    }

    const { resultado, latex } = parsed;
    if (resultado === undefined || typeof latex !== "string") {
      throw new Error("El JSON no contiene 'resultado' o 'latex'.");
    }

    resultValue.textContent = resultado;
    resultLatex.innerHTML = `$$${latex}$$`;

    if (window.MathJax?.typesetPromise) {
      window.MathJax.typesetPromise();
    }

    statusMessage.textContent = "Operación evaluada correctamente ✅";
    statusMessage.classList.remove("text-danger");
    statusMessage.classList.add("text-success");

  } catch (err) {
    console.error(err);
    statusMessage.textContent = "Error al comunicarse con OpenAI o parsear JSON.";
    statusMessage.classList.remove("text-success", "text-muted");
    statusMessage.classList.add("text-danger");
    resultValue.innerHTML = '<span class="text-muted">Sin resultado por error…</span>';
    resultLatex.innerHTML = '<span class="text-muted">Sin resultado por error…</span>';
  }
});

/* ==========================================================
   Manejador: click en "Limpiar"
   ========================================================== */
btnClear.addEventListener("click", () => {
  operationInput.value = "";
  statusMessage.textContent = "";
  resultValue.innerHTML = '<span class="text-muted">Sin resultado aún…</span>';
  resultLatex.innerHTML = '<span class="text-muted">Sin resultado aún…</span>';
});
