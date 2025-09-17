// Modern, User-Friendly JavaScript for AutoU Email Classifier
// ==========================================================

// Configuration
const CONFIG = {
  API_BASE_URL: "http://localhost:8000",
  MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
  SUPPORTED_TYPES: [".txt", ".eml", ".msg", ".pdf"],
  MAX_CHAR_LIMIT: 10000,
  ANIMATION_DURATION: 300,
  TOAST_DURATION: 5000,
};

// Global State
const state = {
  currentFiles: [],
  isProcessing: false,
  currentTab: "text",
  results: [],
  apiStatus: "checking",
};

// DOM Elements Cache
const elements = {
  // Tabs
  textTab: document.getElementById("textTab"),
  fileTab: document.getElementById("fileTab"),
  tabButtons: document.querySelectorAll(".tab-button"),

  // Text Input
  emailText: document.getElementById("emailText"),
  analyzeTextBtn: document.getElementById("analyzeTextBtn"),
  charCounter: document.querySelector(".char-counter"),

  // File Upload
  uploadZone: document.getElementById("uploadZone"),
  fileInput: document.getElementById("fileInput"),
  fileList: document.getElementById("fileList"),
  fileItems: document.getElementById("fileItems"),
  processFilesBtn: document.getElementById("processFilesBtn"),

  // Results
  resultsSection: document.getElementById("resultsSection"),
  singleResult: document.getElementById("singleResult"),
  batchResultsSection: document.getElementById("batchResultsSection"),
  batchSummary: document.getElementById("batchSummary"),
  resultsTableBody: document.getElementById("resultsTableBody"),
  statsSection: document.getElementById("statsSection"),

  // Statistics
  productiveCount: document.getElementById("productiveCount"),
  unproductiveCount: document.getElementById("unproductiveCount"),
  errorCount: document.getElementById("errorCount"),
  totalCount: document.getElementById("totalCount"),

  // Modals
  loadingModal: document.getElementById("loadingModal"),
  loadingMessage: document.getElementById("loadingMessage"),
  progressFill: document.getElementById("progressFill"),
  progressText: document.getElementById("progressText"),

  // Toast
  toastContainer: document.getElementById("toastContainer"),

  // Other
  downloadBtn: document.getElementById("downloadBtn"),
  welcomeCard: document.getElementById("welcomeCard"),
  apiStatus: document.getElementById("apiStatus"),
};

// Initialize Application
document.addEventListener("DOMContentLoaded", () => {
  console.log("🚀 AutoU Email Classifier - Initializing...");
  initializeApp();
});

// Main Initialization
async function initializeApp() {
  try {
    setupEventListeners();
    await checkAPIStatus();
    setupCharCounter();
    showWelcomeMessage();
    console.log("✅ Application initialized successfully");
  } catch (error) {
    console.error("❌ Failed to initialize application:", error);
    showToast("Erro ao inicializar aplicação", "error");
  }
}

// Event Listeners Setup
function setupEventListeners() {
  // Tab switching
  elements.tabButtons.forEach((button) => {
    button.addEventListener("click", (e) => {
      const tabName = e.currentTarget.onclick.toString().match(/'(\w+)'/)?.[1];
      if (tabName) switchTab(tabName);
    });
  });

  // Text input
  elements.emailText?.addEventListener("input", updateCharCounter);
  elements.emailText?.addEventListener("keydown", handleTextareaKeydown);
  elements.analyzeTextBtn?.addEventListener("click", handleTextAnalysis);

  // File upload
  elements.uploadZone?.addEventListener("click", () =>
    elements.fileInput?.click(),
  );
  elements.uploadZone?.addEventListener("dragover", handleDragOver);
  elements.uploadZone?.addEventListener("dragleave", handleDragLeave);
  elements.uploadZone?.addEventListener("drop", handleFileDrop);
  elements.fileInput?.addEventListener("change", handleFileSelect);
  elements.processFilesBtn?.addEventListener("click", handleFileProcessing);

  // Download
  elements.downloadBtn?.addEventListener("click", downloadResults);

  // Global keyboard shortcuts
  document.addEventListener("keydown", handleGlobalKeydown);

  // Window events
  window.addEventListener("beforeunload", handleBeforeUnload);
  window.addEventListener("online", () => checkAPIStatus());
  window.addEventListener("offline", () => updateAPIStatus("offline"));
}

// API Status Check
async function checkAPIStatus() {
  try {
    updateAPIStatus("checking");
    const response = await fetch(`${CONFIG.API_BASE_URL}/docs`, {
      method: "GET",
      cache: "no-cache",
    });

    if (response.ok) {
      updateAPIStatus("online");
      state.apiStatus = "online";
    } else {
      throw new Error(`HTTP ${response.status}`);
    }
  } catch (error) {
    console.warn("API Status Check Failed:", error.message);
    updateAPIStatus("offline");
    state.apiStatus = "offline";
    showToast(
      "API não está disponível. Verifique se o servidor está rodando.",
      "warning",
    );
  }
}

// Update API Status Display
function updateAPIStatus(status) {
  const statusElement = elements.apiStatus;
  if (!statusElement) return;

  const statusConfig = {
    online: { icon: "fas fa-circle", text: "API Online", class: "online" },
    offline: { icon: "fas fa-circle", text: "API Offline", class: "offline" },
    checking: {
      icon: "fas fa-spinner fa-spin",
      text: "Verificando...",
      class: "",
    },
  };

  const config = statusConfig[status] || statusConfig.checking;
  statusElement.className = `api-status ${config.class}`;
  statusElement.innerHTML = `<i class="${config.icon}"></i><span>${config.text}</span>`;
}

// Tab Switching
function switchTab(tabName) {
  if (state.isProcessing) {
    showToast("Aguarde o processamento atual terminar", "info");
    return;
  }

  state.currentTab = tabName;

  // Update tab buttons
  elements.tabButtons.forEach((btn) => {
    btn.classList.remove("active");
    if (
      btn.textContent
        .toLowerCase()
        .includes(tabName === "text" ? "texto" : "arquivo")
    ) {
      btn.classList.add("active");
    }
  });

  // Update tab content
  elements.textTab?.classList.toggle("hidden", tabName !== "text");
  elements.fileTab?.classList.toggle("hidden", tabName !== "file");

  // Hide results when switching tabs
  hideAllResults();

  showToast(
    `Aba ${tabName === "text" ? "Texto" : "Arquivos"} selecionada`,
    "info",
  );
}

// Character Counter
function setupCharCounter() {
  if (elements.charCounter && elements.emailText) {
    updateCharCounter();
  }
}

function updateCharCounter() {
  const text = elements.emailText?.value || "";
  const count = text.length;

  if (elements.charCounter) {
    elements.charCounter.textContent = `${count.toLocaleString()} caracteres`;

    // Color coding based on length
    if (count > CONFIG.MAX_CHAR_LIMIT * 0.9) {
      elements.charCounter.style.color = "var(--error-color)";
    } else if (count > CONFIG.MAX_CHAR_LIMIT * 0.7) {
      elements.charCounter.style.color = "var(--warning-color)";
    } else {
      elements.charCounter.style.color = "var(--gray-500)";
    }
  }
}

// Text Area Keyboard Handling
function handleTextareaKeydown(event) {
  if (event.ctrlKey && event.key === "Enter") {
    event.preventDefault();
    handleTextAnalysis();
  }
}

// Global Keyboard Shortcuts
function handleGlobalKeydown(event) {
  if (event.ctrlKey) {
    switch (event.key) {
      case "1":
        event.preventDefault();
        switchTab("text");
        break;
      case "2":
        event.preventDefault();
        switchTab("file");
        break;
      case "Enter":
        if (state.currentTab === "text" && !state.isProcessing) {
          event.preventDefault();
          handleTextAnalysis();
        }
        break;
    }
  }

  if (event.key === "Escape") {
    closeAllModals();
  }
}

// Before Unload Handler
function handleBeforeUnload(event) {
  if (state.isProcessing) {
    event.preventDefault();
    event.returnValue =
      "Processamento em andamento. Tem certeza que deseja sair?";
    return event.returnValue;
  }
}

// Text Analysis
async function handleTextAnalysis() {
  const text = elements.emailText?.value?.trim();

  if (!text) {
    showToast("Por favor, insira o texto do email", "warning");
    elements.emailText?.focus();
    return;
  }

  if (text.length > CONFIG.MAX_CHAR_LIMIT) {
    showToast(
      `Texto muito longo. Máximo ${CONFIG.MAX_CHAR_LIMIT.toLocaleString()} caracteres`,
      "error",
    );
    return;
  }

  if (state.apiStatus !== "online") {
    showToast("API não está disponível no momento", "error");
    return;
  }

  if (state.isProcessing) {
    showToast("Processamento já em andamento", "info");
    return;
  }

  try {
    state.isProcessing = true;
    updateAnalyzeButton(true);
    hideAllResults();

    showToast("Analisando email...", "info");

    const result = await analyzeEmailText(text);
    displaySingleResult(result, text);

    showToast("Análise concluída com sucesso!", "success");

    // Scroll to results
    setTimeout(() => {
      elements.resultsSection?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 300);
  } catch (error) {
    console.error("Text analysis failed:", error);
    showToast(`Erro na análise: ${error.message}`, "error");
  } finally {
    state.isProcessing = false;
    updateAnalyzeButton(false);
  }
}

// Update Analyze Button State
function updateAnalyzeButton(processing) {
  const btn = elements.analyzeTextBtn;
  if (!btn) return;

  btn.disabled = processing;

  if (processing) {
    btn.innerHTML = `
            <div class="btn-content">
                <i class="fas fa-spinner fa-spin"></i>
                <span>Analisando...</span>
            </div>
        `;
  } else {
    btn.innerHTML = `
            <div class="btn-content">
                <i class="fas fa-brain"></i>
                <span>Analisar Email</span>
            </div>
            <div class="btn-ripple"></div>
        `;
  }
}

// File Handling
function handleDragOver(event) {
  event.preventDefault();
  elements.uploadZone?.classList.add("dragover");
}

function handleDragLeave(event) {
  event.preventDefault();
  if (!elements.uploadZone?.contains(event.relatedTarget)) {
    elements.uploadZone?.classList.remove("dragover");
  }
}

function handleFileDrop(event) {
  event.preventDefault();
  elements.uploadZone?.classList.remove("dragover");

  const files = Array.from(event.dataTransfer.files);
  processNewFiles(files);
}

function handleFileSelect(event) {
  const files = Array.from(event.target.files);
  processNewFiles(files);
}

function processNewFiles(files) {
  if (!files.length) return;

  const validFiles = [];
  const invalidFiles = [];

  files.forEach((file) => {
    const isValidType = CONFIG.SUPPORTED_TYPES.some((type) =>
      file.name.toLowerCase().endsWith(type),
    );

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    if (!isValidType && !isPdf) {
      invalidFiles.push(file.name);
    } else if (file.size > CONFIG.MAX_FILE_SIZE) {
      invalidFiles.push(
        `${file.name} (muito grande - máx ${Math.round(CONFIG.MAX_FILE_SIZE / 1024 / 1024)}MB)`,
      );
    } else {
      validFiles.push(file);
    }
  });

  if (invalidFiles.length) {
    showToast(`Arquivos inválidos: ${invalidFiles.join(", ")}`, "warning");
  }

  if (validFiles.length) {
    state.currentFiles = [...state.currentFiles, ...validFiles];
    updateFileList();
    showToast(`${validFiles.length} arquivo(s) adicionado(s)`, "success");
  }
}

function updateFileList() {
  const hasFiles = state.currentFiles.length > 0;

  if (elements.fileList) {
    elements.fileList.style.display = hasFiles ? "block" : "none";
  }

  if (!elements.fileItems || !hasFiles) return;

  elements.fileItems.innerHTML = state.currentFiles
    .map((file, index) => {
      const isPdf =
        file.type === "application/pdf" ||
        file.name.toLowerCase().endsWith(".pdf");
      const iconClass = isPdf ? "fas fa-file-pdf" : "fas fa-file-text";
      const iconColor = isPdf ? "color: #dc3545;" : "";

      return `
        <div class="file-item">
            <div class="file-icon" style="${iconColor}">
                <i class="${iconClass}"></i>
            </div>
            <div class="file-info">
                <div class="file-name">${escapeHtml(file.name)}</div>
                <div class="file-size">${formatFileSize(file.size)}</div>
            </div>
            <button class="remove-file" onclick="removeFile(${index})" title="Remover arquivo">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    })
    .join("");
}

function removeFile(index) {
  if (state.isProcessing) {
    showToast(
      "Não é possível remover arquivos durante o processamento",
      "warning",
    );
    return;
  }

  state.currentFiles.splice(index, 1);
  updateFileList();
  showToast("Arquivo removido", "info");

  // Reset file input
  if (elements.fileInput) {
    elements.fileInput.value = "";
  }
}

async function handleFileProcessing() {
  if (!state.currentFiles.length) {
    showToast("Nenhum arquivo selecionado", "warning");
    return;
  }

  if (state.apiStatus !== "online") {
    showToast("API não está disponível no momento", "error");
    return;
  }

  if (state.isProcessing) {
    showToast("Processamento já em andamento", "info");
    return;
  }

  try {
    state.isProcessing = true;
    hideAllResults();
    showLoadingModal(true);

    const results = [];
    const totalFiles = state.currentFiles.length;

    for (let i = 0; i < totalFiles; i++) {
      const file = state.currentFiles[i];
      const progress = ((i + 1) / totalFiles) * 100;

      updateProgress(
        progress,
        `Processando ${i + 1} de ${totalFiles} arquivos...`,
      );

      try {
        const text = await readFileContent(file);
        const result = await analyzeEmailText(text);

        results.push({
          filename: file.name,
          result: result,
          status: "success",
          originalText: text,
        });
      } catch (error) {
        results.push({
          filename: file.name,
          result: {
            categoria: "Erro",
            sugestao_resposta: `Erro: ${error.message}`,
          },
          status: "error",
          error: error.message,
        });
      }

      // Small delay to prevent overwhelming
      if (i < totalFiles - 1) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    }

    state.results = results;
    displayBatchResults();
    showToast("Processamento em lote concluído!", "success");
  } catch (error) {
    console.error("Batch processing failed:", error);
    showToast(`Erro no processamento: ${error.message}`, "error");
  } finally {
    state.isProcessing = false;
    showLoadingModal(false);
  }
}

// File Reading
function readFileContent(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    // Check if it's a PDF file
    if (
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf")
    ) {
      // For PDF files, use PDF.js to extract text properly
      reader.onload = async (e) => {
        try {
          const arrayBuffer = e.target.result;

          // Check if PDF.js is available
          if (typeof pdfjsLib === "undefined") {
            reject(
              new Error(
                `PDF.js não está disponível. Não é possível processar PDF: ${file.name}`,
              ),
            );
            return;
          }

          const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
          let fullText = "";

          // Extract text from all pages
          for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
            const page = await pdf.getPage(pageNum);
            const textContent = await page.getTextContent();

            const pageText = textContent.items
              .map((item) => item.str)
              .join(" ");

            fullText += pageText + "\n";
          }

          if (fullText.trim().length === 0) {
            reject(
              new Error(
                `O PDF ${file.name} não contém texto extraível. Tente um arquivo de texto simples.`,
              ),
            );
          } else {
            resolve(fullText.trim());
          }
        } catch (error) {
          reject(
            new Error(`Erro ao processar PDF ${file.name}: ${error.message}`),
          );
        }
      };

      reader.onerror = () => reject(new Error(`Erro ao ler PDF: ${file.name}`));
      reader.readAsArrayBuffer(file);
    } else {
      // For text files
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = () => reject(new Error(`Erro ao ler ${file.name}`));
      reader.readAsText(file, "utf-8");
    }
  });
}

// API Communication
async function analyzeEmailText(text) {
  const response = await fetch(`${CONFIG.API_BASE_URL}/process-email`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ text: text }),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  const data = await response.json();

  // Normalize response
  if (data.Categoria) {
    data.categoria = data.Categoria;
    delete data.Categoria;
  }

  return data;
}

// Results Display
function displaySingleResult(result, originalText) {
  if (!elements.singleResult) return;

  const category = result.categoria || "Erro";
  const response = result.sugestao_resposta || "Resposta não disponível";

  elements.singleResult.innerHTML = `
        <div class="result-item">
            <div class="result-header">
                <h3><i class="fas fa-envelope"></i> Resultado da Análise</h3>
                <div class="result-category category-${category.toLowerCase()}">
                    <i class="fas fa-${getCategoryIcon(category)}"></i>
                    ${category}
                </div>
            </div>
            <div class="result-response">
                <strong>Sugestão de Resposta:</strong><br>
                "${escapeHtml(response)}"
            </div>
            <details class="mt-md">
                <summary style="cursor: pointer; color: var(--gray-600);">
                    <i class="fas fa-eye"></i> Ver texto original
                </summary>
                <div style="background: var(--gray-50); padding: var(--spacing-md); border-radius: var(--radius-sm); margin-top: var(--spacing-sm); white-space: pre-wrap; font-family: monospace; max-height: 200px; overflow-y: auto;">
                    ${escapeHtml(originalText.substring(0, 1000))}${originalText.length > 1000 ? "..." : ""}
                </div>
            </details>
        </div>
    `;

  showSection(elements.resultsSection);
}

function displayBatchResults() {
  updateBatchSummary();
  updateResultsTable();
  updateStatistics();

  showSection(elements.batchResultsSection);
  showSection(elements.statsSection);

  hideSection(elements.resultsSection);
}

function updateBatchSummary() {
  if (!elements.batchSummary) return;

  const summary = calculateSummary();

  elements.batchSummary.innerHTML = `
        <div class="summary-item">
            <h4>${summary.total}</h4>
            <p>Total de Emails</p>
        </div>
        <div class="summary-item">
            <h4 style="color: var(--success-color);">${summary.produtivo}</h4>
            <p>Produtivos</p>
        </div>
        <div class="summary-item">
            <h4 style="color: var(--warning-color);">${summary.improdutivo}</h4>
            <p>Improdutivos</p>
        </div>
        <div class="summary-item">
            <h4 style="color: var(--error-color);">${summary.erro}</h4>
            <p>Erros</p>
        </div>
        <div class="summary-item">
            <h4 style="color: var(--success-color);">${summary.success}</h4>
            <p>Processados</p>
        </div>
    `;
}

function updateResultsTable() {
  if (!elements.resultsTableBody) return;

  elements.resultsTableBody.innerHTML = state.results
    .map((item, index) => {
      const category = item.result.categoria || "Erro";
      const response =
        item.result.sugestao_resposta || "Resposta não disponível";

      return `
            <tr onclick="showItemDetails(${index})" style="cursor: pointer;">
                <td><strong>${escapeHtml(item.filename)}</strong></td>
                <td>
                    <span class="result-category category-${category.toLowerCase()}">
                        <i class="fas fa-${getCategoryIcon(category)}"></i>
                        ${category}
                    </span>
                </td>
                <td style="max-width: 300px;">
                    <div style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                        ${escapeHtml(response.substring(0, 100))}${response.length > 100 ? "..." : ""}
                    </div>
                </td>
                <td>
                    <span class="status-badge ${item.status === "success" ? "status-success" : "status-error"}">
                        <i class="fas fa-${item.status === "success" ? "check" : "times"}"></i>
                        ${item.status === "success" ? "Sucesso" : "Erro"}
                    </span>
                </td>
            </tr>
        `;
    })
    .join("");
}

function updateStatistics() {
  const summary = calculateSummary();

  if (elements.productiveCount)
    elements.productiveCount.textContent = summary.produtivo;
  if (elements.unproductiveCount)
    elements.unproductiveCount.textContent = summary.improdutivo;
  if (elements.errorCount) elements.errorCount.textContent = summary.erro;
  if (elements.totalCount) elements.totalCount.textContent = summary.total;
}

function calculateSummary() {
  const summary = {
    total: state.results.length,
    produtivo: 0,
    improdutivo: 0,
    erro: 0,
    success: 0,
  };

  state.results.forEach((item) => {
    const category = item.result.categoria?.toLowerCase() || "erro";

    if (category === "produtivo") summary.produtivo++;
    else if (category === "improdutivo") summary.improdutivo++;
    else summary.erro++;

    if (item.status === "success") summary.success++;
  });

  return summary;
}

// Item Details Modal
function showItemDetails(index) {
  const item = state.results[index];
  if (!item) return;

  const modal = document.createElement("div");
  modal.className = "modal-overlay";
  modal.style.display = "flex";

  modal.innerHTML = `
        <div class="modal">
            <div class="loading-content">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--spacing-lg);">
                    <h3><i class="fas fa-file-alt"></i> ${escapeHtml(item.filename)}</h3>
                    <button onclick="this.closest('.modal-overlay').remove()" style="background: none; border: none; font-size: 1.5rem; cursor: pointer; color: var(--gray-500);">&times;</button>
                </div>

                <div style="text-align: left;">
                    <div style="margin-bottom: var(--spacing-md);">
                        <strong>Categoria:</strong>
                        <span class="result-category category-${item.result.categoria?.toLowerCase() || "erro"}" style="margin-left: var(--spacing-sm);">
                            <i class="fas fa-${getCategoryIcon(item.result.categoria || "Erro")}"></i>
                            ${item.result.categoria || "Erro"}
                        </span>
                    </div>

                    <div style="margin-bottom: var(--spacing-md);">
                        <strong>Sugestão de Resposta:</strong>
                        <div style="background: var(--gray-50); padding: var(--spacing-md); border-radius: var(--radius-sm); margin-top: var(--spacing-sm);">
                            "${escapeHtml(item.result.sugestao_resposta || "Resposta não disponível")}"
                        </div>
                    </div>

                    ${
                      item.originalText
                        ? `
                        <div>
                            <strong>Texto Original:</strong>
                            <div style="background: var(--gray-50); padding: var(--spacing-md); border-radius: var(--radius-sm); margin-top: var(--spacing-sm); max-height: 300px; overflow-y: auto; white-space: pre-wrap; font-family: monospace; font-size: var(--font-size-sm);">
                                ${escapeHtml(item.originalText)}
                            </div>
                        </div>
                    `
                        : ""
                    }
                </div>

                <button onclick="this.closest('.modal-overlay').remove()" class="primary-btn mt-lg" style="width: 100%;">
                    Fechar
                </button>
            </div>
        </div>
    `;

  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.remove();
  });

  document.body.appendChild(modal);
}

// Loading Modal
function showLoadingModal(show) {
  if (elements.loadingModal) {
    elements.loadingModal.classList.toggle("hidden", !show);

    if (show) {
      updateProgress(0, "Iniciando processamento...");
    }
  }
}

function updateProgress(percentage, message = "") {
  if (elements.progressFill) {
    elements.progressFill.style.width = `${percentage}%`;
  }

  if (elements.progressText) {
    elements.progressText.textContent = `${Math.round(percentage)}%`;
  }

  if (message && elements.loadingMessage) {
    elements.loadingMessage.textContent = message;
  }
}

// Section Management
function showSection(element) {
  if (element) {
    element.classList.remove("hidden");
    element.classList.add("fade-in");
  }
}

function hideSection(element) {
  if (element) {
    element.classList.add("hidden");
    element.classList.remove("fade-in");
  }
}

function hideAllResults() {
  hideSection(elements.resultsSection);
  hideSection(elements.batchResultsSection);
  hideSection(elements.statsSection);
}

// Close Modals
function closeAllModals() {
  // Close loading modal
  showLoadingModal(false);

  // Close any custom modals
  document
    .querySelectorAll(".modal-overlay")
    .forEach((modal) => modal.remove());
}

// Download Results
function downloadResults() {
  if (!state.results.length) {
    showToast("Nenhum resultado para download", "warning");
    return;
  }

  try {
    const csv = generateCSV();
    downloadCSV(
      csv,
      `analise_emails_${new Date().toISOString().split("T")[0]}.csv`,
    );
    showToast("Resultados baixados com sucesso!", "success");
  } catch (error) {
    console.error("Download failed:", error);
    showToast("Erro ao baixar resultados", "error");
  }
}

function generateCSV() {
  const headers = ["Arquivo", "Categoria", "Sugestão de Resposta", "Status"];
  const rows = state.results.map((item) => [
    `"${(item.filename || "").replace(/"/g, '""')}"`,
    `"${(item.result.categoria || "Erro").replace(/"/g, '""')}"`,
    `"${(item.result.sugestao_resposta || "N/A").replace(/"/g, '""')}"`,
    `"${item.status === "success" ? "Sucesso" : "Erro"}"`,
  ]);

  return [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
}

function downloadCSV(content, filename) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");

  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}

// Toast Notifications
function showToast(message, type = "info", duration = CONFIG.TOAST_DURATION) {
  if (!elements.toastContainer) return;

  const toast = document.createElement("div");
  const id = `toast-${Date.now()}`;

  const icons = {
    success: "fas fa-check-circle",
    error: "fas fa-times-circle",
    warning: "fas fa-exclamation-triangle",
    info: "fas fa-info-circle",
  };

  toast.className = `toast ${type}`;
  toast.id = id;
  toast.innerHTML = `
        <div class="toast-icon">
            <i class="${icons[type] || icons.info}"></i>
        </div>
        <div class="toast-content">
            <div class="toast-message">${escapeHtml(message)}</div>
        </div>
        <button class="toast-close" onclick="removeToast('${id}')">
            <i class="fas fa-times"></i>
        </button>
    `;

  toast.addEventListener("click", () => removeToast(id));

  elements.toastContainer.appendChild(toast);

  // Auto remove
  setTimeout(() => removeToast(id), duration);
}

function removeToast(id) {
  const toast = document.getElementById(id);
  if (toast) {
    toast.style.animation = "slideOutRight 0.3s ease-in";
    setTimeout(() => toast.remove(), 300);
  }
}

// Quick Examples
function useExample(type) {
  if (state.isProcessing) {
    showToast("Aguarde o processamento atual terminar", "info");
    return;
  }

  const examples = {
    produtivo:
      "Olá, estou com problemas para acessar minha conta no sistema financeiro. Sempre que tento fazer login, recebo uma mensagem de erro. Meu usuário é joao.silva@empresa.com. Poderia me ajudar a resolver este problema? É urgente pois preciso acessar meus dados para uma apresentação importante.",
    improdutivo:
      "Muito obrigado pela ajuda de ontem! Vocês foram fantásticos em resolver meu problema tão rapidamente. A equipe de suporte está de parabéns! Desejo a todos uma excelente semana.",
  };

  if (!elements.emailText) return;

  elements.emailText.value = examples[type] || "";
  updateCharCounter();

  // Switch to text tab if not already there
  if (state.currentTab !== "text") {
    switchTab("text");
  }

  // Focus on textarea
  elements.emailText.focus();

  showToast(
    `Exemplo ${type === "produtivo" ? "produtivo" : "de agradecimento"} carregado!`,
    "success",
  );
}

// Welcome Message
function showWelcomeMessage() {
  setTimeout(() => {
    showToast(
      "👋 Bem-vindo ao AutoU! Cole um email ou arraste arquivos para começar.",
      "info",
      8000,
    );
  }, 1000);
}

// Clear Text
function clearText() {
  if (state.isProcessing) {
    showToast("Não é possível limpar durante o processamento", "warning");
    return;
  }

  if (elements.emailText) {
    elements.emailText.value = "";
    updateCharCounter();
    elements.emailText.focus();
    showToast("Texto limpo", "info");
  }
}

// Show About Modal
function showAbout() {
  const modal = document.createElement("div");
  modal.className = "modal-overlay";
  modal.style.display = "flex";

  modal.innerHTML = `
        <div class="modal">
            <div class="loading-content">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--spacing-lg);">
                    <h3><i class="fas fa-info-circle"></i> Sobre o AutoU AI</h3>
                    <button onclick="this.closest('.modal-overlay').remove()" style="background: none; border: none; font-size: 1.5rem; cursor: pointer; color: var(--gray-500);">&times;</button>
                </div>

                <div style="text-align: left; max-height: 400px; overflow-y: auto;">
                    <p style="margin-bottom: var(--spacing-md);">
                        <strong>AutoU AI</strong> é um classificador inteligente de emails que utiliza
                        inteligência artificial para analisar e categorizar emails automaticamente.
                    </p>

                    <h4 style="margin: var(--spacing-md) 0 var(--spacing-sm) 0;">🎯 Funcionalidades:</h4>
                    <ul style="margin-left: var(--spacing-md); margin-bottom: var(--spacing-md);">
                        <li>Classificação automática em "Produtivo" ou "Improdutivo"</li>
                        <li>Sugestões de resposta personalizadas</li>
                        <li>Processamento em lote de múltiplos arquivos</li>
                        <li>Suporte a formatos .txt, .eml e .msg</li>
                        <li>Estatísticas detalhadas</li>
                        <li>Download de resultados em CSV</li>
                    </ul>

                    <h4 style="margin: var(--spacing-md) 0 var(--spacing-sm) 0;">⌨️ Atalhos:</h4>
                    <ul style="margin-left: var(--spacing-md); margin-bottom: var(--spacing-md);">
                        <li><kbd>Ctrl + 1</kbd> - Aba Texto</li>
                        <li><kbd>Ctrl + 2</kbd> - Aba Arquivos</li>
                        <li><kbd>Ctrl + Enter</kbd> - Analisar texto</li>
                        <li><kbd>Esc</kbd> - Fechar modais</li>
                    </ul>

                    <p style="margin-bottom: var(--spacing-md); padding: var(--spacing-md); background: var(--gray-50); border-radius: var(--radius-sm);">
                        <i class="fas fa-lightbulb" style="color: var(--warning-color);"></i>
                        <strong>Dica:</strong> Para melhores resultados, forneça contexto suficiente nos emails.
                    </p>

                    <p style="font-size: var(--font-size-sm); color: var(--gray-600); text-align: center;">
                        Desenvolvido para o Desafio AutoU • 2025
                    </p>
                </div>

                <button onclick="this.closest('.modal-overlay').remove()" class="primary-btn mt-lg" style="width: 100%;">
                    Entendi
                </button>
            </div>
        </div>
    `;

  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.remove();
  });

  document.body.appendChild(modal);
}

// Show Info Modal
function showInfo() {
  const modal = document.createElement("div");
  modal.className = "modal-overlay";
  modal.style.display = "flex";

  modal.innerHTML = `
        <div class="modal">
            <div class="loading-content">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--spacing-lg);">
                    <h3><i class="fas fa-question-circle"></i> Como usar</h3>
                    <button onclick="this.closest('.modal-overlay').remove()" style="background: none; border: none; font-size: 1.5rem; cursor: pointer; color: var(--gray-500);">&times;</button>
                </div>

                <div style="text-align: left;">
                    <div style="margin-bottom: var(--spacing-lg);">
                        <h4 style="color: var(--primary-color); margin-bottom: var(--spacing-sm);">
                            📝 Analisando Texto
                        </h4>
                        <ol style="margin-left: var(--spacing-md);">
                            <li>Clique na aba "Texto"</li>
                            <li>Cole o conteúdo do email na área de texto</li>
                            <li>Clique em "Analisar Email" ou use <kbd>Ctrl + Enter</kbd></li>
                            <li>Veja o resultado da classificação e sugestão de resposta</li>
                        </ol>
                    </div>

                    <div style="margin-bottom: var(--spacing-lg);">
                        <h4 style="color: var(--primary-color); margin-bottom: var(--spacing-sm);">
                            📁 Processamento em Lote
                        </h4>
                        <ol style="margin-left: var(--spacing-md);">
                            <li>Clique na aba "Arquivos"</li>
                            <li>Arraste arquivos ou clique para selecionar</li>
                            <li>Formatos suportados: .txt, .eml, .msg, .pdf</li>
                            <li>Clique em "Processar Arquivos"</li>
                            <li>Veja resultados em tabela e baixe como CSV</li>
                        </ol>
                    </div>

                    <div style="padding: var(--spacing-md); background: var(--info-light); border-radius: var(--radius-sm); border-left: 4px solid var(--info-color);">
                        <strong>💡 Dicas:</strong>
                        <ul style="margin: var(--spacing-sm) 0 0 var(--spacing-md);">
                            <li>Use os exemplos rápidos para testar</li>
                            <li>Limite de ${CONFIG.MAX_CHAR_LIMIT.toLocaleString()} caracteres por texto</li>
                            <li>Arquivos até ${Math.round(CONFIG.MAX_FILE_SIZE / 1024 / 1024)}MB</li>
                        </ul>
                    </div>
                </div>

                <button onclick="this.closest('.modal-overlay').remove()" class="primary-btn mt-lg" style="width: 100%;">
                    Começar
                </button>
            </div>
        </div>
    `;

  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.remove();
  });

  document.body.appendChild(modal);
}

// Utility Functions
function getCategoryIcon(category) {
  const icons = {
    produtivo: "arrow-up",
    improdutivo: "heart",
    erro: "exclamation-triangle",
  };

  return icons[category?.toLowerCase()] || "question";
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function formatFileSize(bytes) {
  if (bytes === 0) return "0 Bytes";

  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

function formatDate(date = new Date()) {
  return date.toLocaleDateString("pt-BR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Global Functions (called from HTML)
window.switchTab = switchTab;
window.useExample = useExample;
window.clearText = clearText;
window.removeFile = removeFile;
window.showItemDetails = showItemDetails;
window.removeToast = removeToast;
window.showAbout = showAbout;
window.showInfo = showInfo;

// Development helpers
if (typeof window !== "undefined") {
  window.AutoU = {
    state,
    config: CONFIG,
    elements,
    // Debug functions
    debug: {
      showState: () => console.table(state),
      clearResults: () => {
        state.results = [];
        hideAllResults();
        showToast("Estado limpo", "info");
      },
      testToast: (type = "info") => showToast(`Teste ${type}`, type),
      simulateError: () => showToast("Erro simulado", "error"),
    },
  };

  console.log("🎉 AutoU Email Classifier carregado!");
  console.log("💡 Use window.AutoU.debug para funções de debug");
}
