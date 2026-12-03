"use strict";

const form = document.querySelector("#sitemap-form");
const pageUrlsInput = document.querySelector("#page-urls");
const changeFrequencyInput = document.querySelector("#change-frequency");
const priorityInput = document.querySelector("#priority");
const formMessage = document.querySelector("#form-message");
const results = document.querySelector("#results");
const output = document.querySelector("#sitemap-output");
const copyStatus = document.querySelector("#copy-status");

function getToday() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function escapeXml(value) {
  return value
    .replace(/&/gu, "&amp;")
    .replace(/</gu, "&lt;")
    .replace(/>/gu, "&gt;")
    .replace(/"/gu, "&quot;")
    .replace(/'/gu, "&apos;");
}

function readPageUrls() {
  const lines = pageUrlsInput.value.split(/\r?\n/u);
  const entries = lines
    .map((value, index) => ({ value: value.trim(), lineNumber: index + 1 }))
    .filter((entry) => entry.value);

  if (entries.length === 0) {
    throw new Error("Enter at least one page URL.");
  }

  const invalidLines = entries
    .filter(({ value }) => {
      if (!/^https?:\/\//iu.test(value)) return true;
      try {
        const url = new URL(value);
        return !/^https?:$/iu.test(url.protocol) || !url.hostname;
      } catch {
        return true;
      }
    })
    .map(({ lineNumber }) => lineNumber);

  if (invalidLines.length > 0) {
    throw new Error(`Invalid URL on line${invalidLines.length === 1 ? "" : "s"} ${invalidLines.join(", ")}. Each URL must start with http:// or https:// and be valid.`);
  }

  if (entries.length > 500) {
    throw new Error("Enter no more than 500 page URLs.");
  }

  return entries.map(({ value }) => new URL(value).href);
}

function createSitemapXml(urls, frequency, priority) {
  const lastmod = getToday();
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
  ];

  for (const url of urls) {
    lines.push(
      "  <url>",
      `    <loc>${escapeXml(url)}</loc>`,
      `    <lastmod>${lastmod}</lastmod>`,
      `    <changefreq>${frequency}</changefreq>`,
      `    <priority>${priority}</priority>`,
      "  </url>"
    );
  }

  lines.push("</urlset>");
  return lines.join("\n");
}

function clearValidationState() {
  pageUrlsInput.removeAttribute("aria-invalid");
  priorityInput.removeAttribute("aria-invalid");
  formMessage.classList.remove("error");
}

async function copySitemap() {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(output.textContent);
      copyStatus.textContent = "Sitemap XML copied to the clipboard.";
      return;
    }
  } catch {
    // Continue to the legacy clipboard fallback when the Clipboard API is unavailable.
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
    // The browser may block the legacy clipboard fallback too.
  } finally {
    temporaryInput.remove();
    previousFocus?.focus();
  }

  copyStatus.textContent = copied
    ? "Sitemap XML copied to the clipboard."
    : "Clipboard access is unavailable. Select the XML above and copy it.";
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  clearValidationState();

  let urls;
  try {
    urls = readPageUrls();
  } catch (error) {
    results.hidden = true;
    output.textContent = "";
    copyStatus.textContent = "";
    pageUrlsInput.setAttribute("aria-invalid", "true");
    formMessage.textContent = error.message;
    formMessage.classList.add("error");
    pageUrlsInput.focus();
    return;
  }

  const priority = Number(priorityInput.value);
  if (priorityInput.value.trim() === "" || !Number.isFinite(priority) || priority < 0 || priority > 1) {
    results.hidden = true;
    output.textContent = "";
    copyStatus.textContent = "";
    priorityInput.setAttribute("aria-invalid", "true");
    formMessage.textContent = "Priority must be a number from 0.0 to 1.0.";
    formMessage.classList.add("error");
    priorityInput.focus();
    return;
  }

  output.textContent = createSitemapXml(urls, changeFrequencyInput.value, String(priority));
  results.hidden = false;
  formMessage.textContent = `Sitemap generated with ${urls.length} ${urls.length === 1 ? "URL" : "URLs"}.`;
  copyStatus.textContent = "";
});

document.querySelector("#copy-button").addEventListener("click", copySitemap);

document.querySelector("#download-button").addEventListener("click", () => {
  const file = new Blob([output.textContent], { type: "application/xml;charset=utf-8" });
  const downloadUrl = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = downloadUrl;
  link.download = "sitemap.xml";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 0);
  copyStatus.textContent = "sitemap.xml downloaded.";
});

form.addEventListener("input", clearValidationState);
