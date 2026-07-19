// popup.js — Gringottss Popup Logic

const baseUrlInput = document.getElementById("baseUrl");
const saveBtn = document.getElementById("saveBtn");
const statusEl = document.getElementById("status");
const envNoticeEl = document.getElementById("envNotice");
const currentUrlEl = document.getElementById("currentUrl");
const credDot = document.getElementById("credDot");
const credStatus = document.getElementById("credStatus");

let baseUrlSource = "none"; // "env" | "manual" | "none"

// ─── Load resolved base URL (env takes priority over manual) ──────────────

async function loadBaseUrlInfo() {
  const info = await chrome.runtime.sendMessage({ type: "GET_BASE_URL_INFO" });
  baseUrlSource = info?.source || "none";

  if (baseUrlSource === "env") {
    baseUrlInput.value = info.baseUrl;
    baseUrlInput.disabled = true;
    saveBtn.disabled = true;
    envNoticeEl.style.display = "block";
  } else {
    baseUrlInput.disabled = false;
    saveBtn.disabled = false;
    envNoticeEl.style.display = "none";
    if (info?.baseUrl) baseUrlInput.value = info.baseUrl;
  }
}

loadBaseUrlInfo()

// ─── Save base URL (only used when no .env is present) ────────────────────

saveBtn.addEventListener("click", async () => {
  const url = baseUrlInput.value.trim().replace(/\/$/, ""); // strip trailing slash

  if (!url) {
    showStatus("Please enter a valid URL.", "err");
    return;
  }

  try {
    new URL(url); // validate format
  } catch {
    showStatus("Invalid URL format.", "err");
    return;
  }

  await chrome.storage.local.set({ baseUrl: url });
  showStatus("Saved! Reload the page to apply.", "ok");
});

// Enter key saves
baseUrlInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") saveBtn.click();
});

function showStatus(msg, type) {
  statusEl.textContent = msg;
  statusEl.className = `status ${type}`;
  setTimeout(() => {
    statusEl.className = "status";
  }, 3000);
}

// ─── Current Page Info ─────────────────────────────────────────────────────

async function loadCurrentPageInfo() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.url) return;

  const url = tab.url;

  // Show URL (truncated)
  const display = url.length > 55 ? url.slice(0, 52) + "…" : url;
  currentUrlEl.textContent = display;
  currentUrlEl.title = url;

  // Skip non-http pages
  if (!url.startsWith("http")) {
    credDot.className = "dot";
    credStatus.textContent = "Not a web page";
    return;
  }

  // Check base URL is configured (env or manual), then query via background
  const info = await chrome.runtime.sendMessage({ type: "GET_BASE_URL_INFO" });
  if (!info?.baseUrl) {
    credDot.className = "dot";
    credStatus.textContent = "API URL not configured";
    return;
  }

  credStatus.textContent = "Checking credentials…";

  const result = await chrome.runtime.sendMessage({
    type: "GET_CREDENTIALS",
    url
  });

  if (result?.data && Array.isArray(result.data) && result.data.length > 0) {
    credDot.className = "dot active";
    credStatus.textContent = `${result.data.length} credential field(s) found`;
  } else if (result?.error) {
    credDot.className = "dot";
    credStatus.textContent = "Could not reach API";
  } else {
    credDot.className = "dot";
    credStatus.textContent = "No credentials for this page";
  }
}

loadCurrentPageInfo();

// ─── NEW: Scoped Credentials Fetching (Hostname / Domain) ──────────────────

// Create a container dynamically to show the scoped results
const slider = document.getElementById('slider');
const backBtn = document.getElementById('backBtn');
const credCountContainer = document.querySelector('.cred-count').parentElement;
const scopedResultsList = document.getElementById('scopedResultsList'); // New target in the side panel

// scopedResultsDiv.style.marginTop = '12px';
// credCountContainer.appendChild(scopedResultsDiv);

const radioButtons = document.querySelectorAll('input[name="fetchScope"]');

// Triggered when user selects a radio button
radioButtons.forEach(radio => {
  radio.addEventListener('change', async (e) => {
    const scope = e.target.value;
    
    // 1. Slide to the side panel
    slider.classList.add('show-results');
    scopedResultsList.innerHTML = '<div style="color: var(--text-muted); padding: 20px;">Fetching credentials...</div>';

    // 2. Fetch data
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.url) return;

    const result = await chrome.runtime.sendMessage({
      type: "GET_SCOPED_CREDENTIALS",
      url: tab.url,
      scope: scope 
    });

    // 3. Render in the new side panel
    renderScopedResults(result?.data);
  });
});

backBtn.addEventListener('click', () => {
    slider.classList.remove('show-results');
    // Optional: reset radio buttons so they can be clicked again
    radioButtons.forEach(r => r.checked = false);
});

function renderScopedResults(scopedData) {
  if (!scopedData || Object.keys(scopedData).length === 0) {
    scopedResultsList.innerHTML = '<div style="color: var(--text-muted); padding: 10px;">No credentials found for this ' + (document.querySelector('input[name="fetchScope"]:checked')?.value || 'scope') + '.</div>';
    return;
  }

  let html = '<div style="display:flex; flex-direction:column; gap:12px;">';
  
  for (const [fieldType, creds] of Object.entries(scopedData)) {
    html += `
      <div style="background: var(--bg-input); border: 1px solid var(--border); border-radius: 6px; padding: 10px;">
        <div style="color: var(--gold); font-size: 11px; font-weight: bold; margin-bottom: 8px; border-bottom: 1px solid var(--border); padding-bottom: 4px;">
          ${fieldType.toUpperCase()} (${creds.length})
        </div>`;
        
    creds.forEach(cred => {
      html += `
          <div style="background: #0a0a0a; border: 1px solid #333; border-radius: 4px; padding: 8px; margin-bottom: 6px;">
            <div style="color: #fff; font-size: 12px; font-family: monospace; word-break: break-all;">${cred.FormInputVal}</div>
            <!-- URL Displayed in muted/comment-like style -->
            <div style="font-size: 10px; color: var(--text-muted); word-break: break-all; margin: 8px 0px;">
              ${cred.Url}
            </div>
            <button class="copy-cred-btn" data-val="${cred.FormInputVal}" style="margin-top: 6px; width: 100%; cursor: pointer;">Copy Value</button>
          </div>`;
    });
    html += `</div>`;
  }
  html += '</div>';
  
  scopedResultsList.innerHTML = html;

  // Add click events to copy buttons
  scopedResultsList.querySelectorAll('.copy-cred-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const val = e.target.getAttribute('data-val');
      navigator.clipboard.writeText(val);
      const original = e.target.textContent;
      e.target.textContent = "Copied!";
      setTimeout(() => e.target.textContent = original, 1500);
    });
  });
}
// ─── NEW: Password Generator Logic ──────────────────────────────────────────

const pwPreview = document.getElementById("pw-preview");
const pwLen = document.getElementById("pw-len");
const pwLenVal = document.getElementById("pw-len-val");
const pwRegen = document.getElementById("pw-regen");
const pwCopy = document.getElementById("pw-copy");

function generatePassword(length) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+~`|}{[]:;?><,./-=";
  let password = "";
  // Ensure cryptographic randomness
  const randomValues = new Uint32Array(length);
  window.crypto.getRandomValues(randomValues);
  
  for (let i = 0; i < length; i++) {
    password += chars[randomValues[i] % chars.length];
  }
  return password;
}

function updatePasswordPreview() {
  const newPw = generatePassword(pwLen.value);
  pwPreview.textContent = newPw;
  pwPreview.classList.add("active");
  pwCopy.disabled = false;
}

pwLen.addEventListener("input", (e) => {
  pwLenVal.textContent = e.target.value;
  updatePasswordPreview();
});

pwRegen.addEventListener("click", updatePasswordPreview);

pwCopy.addEventListener("click", () => {
  navigator.clipboard.writeText(pwPreview.textContent);
  const originalText = pwCopy.textContent;
  pwCopy.textContent = "Copied!";
  setTimeout(() => pwCopy.textContent = originalText, 1500);
});

pwPreview.addEventListener("click", () => {
  if (!pwPreview.classList.contains("active")) return;
  pwCopy.click();
});
