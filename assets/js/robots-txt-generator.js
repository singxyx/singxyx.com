"use strict";

const form = document.querySelector("#robots-form");
const websiteInput = document.querySelector("#website-url");
const defaultRule = document.querySelector("#default-rule");
const disallowInput = document.querySelector("#disallow-paths");
const allowInput = document.querySelector("#allow-paths");
const includeSitemap = document.querySelector("#include-sitemap");
const formMessage = document.querySelector("#form-message");
const results = document.querySelector("#results");
const output = document.querySelector("#robots-output");
const copyStatus = document.querySelector("#copy-status");

function normalizePaths(value) {
  return value
    .split(/\r?\n/u)
    .map((path) => path.trim())
    .filter(Boolean)
    .map((path) => path.startsWith("/") ? path : `/${path}`);
}

function normalizeWebsiteUrl(value) {
  const trimmed = value.trim();
  if (!trimmed) return "";

  const url = new URL(trimmed);
  if (!/^https?:$/u.test(url.protocol) || url.username || url.password) {
    throw new Error("Enter a website URL that starts with https:// or http://.");
  }
  if (url.pathname !== "/" || url.search || url.hash) {
    throw new Error("Enter your website’s root URL without a page path or query.");
  }

  return url.origin;
}

function createRobotsText() {
  const lines = ["User-agent: *"];
  lines.push(defaultRule.value === "disallow" ? "Disallow: /" : "Allow: /");

  for (const path of normalizePaths(disallowInput.value)) {
    lines.push(`Disallow: ${path}`);
  }
  for (const path of normalizePaths(allowInput.value)) {
    lines.push(`Allow: ${path}`);
  }

  for (const checkbox of form.querySelectorAll('input[name="ai-crawler"]:checked')) {
    lines.push("", `User-agent: ${checkbox.value}`, "Disallow: /");
  }

  const website = normalizeWebsiteUrl(websiteInput.value);
  if (includeSitemap.checked && website) {
    lines.push("", `Sitemap: ${website}/sitemap.xml`);
  }

  return lines.join("\n");
}

async function copyRobotsText() {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(output.textContent);
      copyStatus.textContent = "Robots.txt copied to the clipboard.";
      return;
    }
  } catch {
    // Some browsers restrict Clipboard API access for local files.
  }

  const previousFocus = document.activeElement;
  const temporaryInput = document.createElement("textarea");
  temporaryInput.value = output.textContent;
  temporaryInput.readOnly = true;
  temporaryInput.style.cssText = "position: fixed; top: 0; opacity: 0";
  document.body.append(temporaryInput);
  temporaryInput.select();
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    // The browser may also block the clipboard fallback.
  } finally {
    temporaryInput.remove();
    previousFocus?.focus();
  }
  copyStatus.textContent = copied
    ? "Robots.txt copied to the clipboard."
    : "Clipboard access is unavailable. Select the text above and copy it.";
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  websiteInput.removeAttribute("aria-invalid");
  formMessage.classList.remove("error");

  try {
    output.textContent = createRobotsText();
    results.hidden = false;
    formMessage.textContent = "Robots.txt generated in your browser.";
    copyStatus.textContent = "";
  } catch (error) {
    results.hidden = true;
    output.textContent = "";
    websiteInput.setAttribute("aria-invalid", "true");
    formMessage.textContent = error.message;
    formMessage.classList.add("error");
    websiteInput.focus();
  }
});

document.querySelector("#copy-button").addEventListener("click", copyRobotsText);

document.querySelector("#download-button").addEventListener("click", () => {
  const file = new Blob([output.textContent], { type: "text/plain;charset=utf-8" });
  const downloadUrl = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = downloadUrl;
  link.download = "robots.txt";
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(downloadUrl);
  copyStatus.textContent = "robots.txt downloaded.";
});

document.querySelector("#clear-button").addEventListener("click", () => {
  form.reset();
  websiteInput.removeAttribute("aria-invalid");
  formMessage.textContent = "";
  formMessage.classList.remove("error");
  output.textContent = "";
  copyStatus.textContent = "";
  results.hidden = true;
  websiteInput.focus();
});
