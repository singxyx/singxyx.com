"use strict";

const ogForm = document.querySelector("#og-form");
const ogTitleInput = document.querySelector("#page-title");
const ogDescriptionInput = document.querySelector("#page-description");
const ogUrlInput = document.querySelector("#page-url");
const ogImageInput = document.querySelector("#image-url");
const ogCardTypeInput = document.querySelector("#card-type");
const ogFormMessage = document.querySelector("#form-message");
const ogResults = document.querySelector("#results");
const ogOutput = document.querySelector("#og-output");
const ogCopyStatus = document.querySelector("#copy-status");

function updateCounter(input, counter, limit) {
  const count = Array.from(input.value).length;
  counter.textContent = `${count} characters`;
  counter.classList.toggle("over-limit", count > limit);
}

function truncateTitle(title) {
  const characters = Array.from(title);
  return characters.length > 60 ? `${characters.slice(0, 57).join("").trimEnd()}...` : title;
}

function validHttpUrl(value, label, required) {
  const trimmed = value.trim();
  if (!trimmed) {
    if (required) throw new Error(`${label} is required.`);
    return "";
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`${label} must be a valid absolute URL.`);
  }
  if (!/^https?:$/u.test(parsed.protocol)) {
    throw new Error(`${label} must start with https:// or http://.`);
  }
  return trimmed;
}

function htmlAttribute(value) {
  return value
    .replace(/&/gu, "&amp;")
    .replace(/"/gu, "&quot;")
    .replace(/</gu, "&lt;")
    .replace(/>/gu, "&gt;")
    .replace(/'/gu, "&#39;")
    .replace(/\r\n|\r|\n/gu, "&#10;");
}

function updatePreview() {
  const title = ogTitleInput.value.trim();
  const description = ogDescriptionInput.value.trim();
  const pageUrl = ogUrlInput.value.trim();
  const imageUrl = ogImageInput.value.trim();
  const previewTitle = title ? truncateTitle(title) : "Page title";
  const previewDescription = description || "Page description";

  for (const element of document.querySelectorAll("[data-preview-title]")) {
    element.textContent = previewTitle;
  }
  for (const element of document.querySelectorAll("[data-preview-description]")) {
    element.textContent = previewDescription;
  }

  let domain = "example.com";
  try {
    domain = pageUrl ? new URL(pageUrl).hostname : domain;
  } catch {
    domain = "example.com";
  }
  for (const element of document.querySelectorAll("[data-preview-domain]")) {
    element.textContent = domain;
  }

  for (const image of document.querySelectorAll("[data-preview-image]")) {
    const noImage = image.parentElement.querySelector("[data-no-image]");
    if (imageUrl) {
      image.src = imageUrl;
      image.hidden = false;
      noImage.hidden = true;
      image.onerror = () => {
        image.hidden = true;
        noImage.hidden = false;
      };
    } else {
      image.removeAttribute("src");
      image.hidden = true;
      noImage.hidden = false;
    }
  }

  const typeLabel = ogCardTypeInput.value === "summary" ? "Summary (small image)" : "Summary with large image";
  for (const element of document.querySelectorAll("[data-preview-kind]")) {
    element.textContent = typeLabel;
  }
}

function createTags() {
  const title = ogTitleInput.value.trim();
  const description = ogDescriptionInput.value.trim();
  if (!title) throw new Error("Page title is required.");
  if (!description) throw new Error("Page description is required.");
  const pageUrl = validHttpUrl(ogUrlInput.value, "Page URL", true);
  const imageUrl = validHttpUrl(ogImageInput.value, "Image URL", false);
  const cardType = ogCardTypeInput.value;

  const lines = [
    `<meta property="og:title" content="${htmlAttribute(title)}">`,
    `<meta property="og:description" content="${htmlAttribute(description)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:url" content="${htmlAttribute(pageUrl)}">`
  ];
  if (imageUrl) lines.push(`<meta property="og:image" content="${htmlAttribute(imageUrl)}">`);
  lines.push(`<meta name="twitter:card" content="${cardType}">`);
  lines.push(`<meta name="twitter:title" content="${htmlAttribute(title)}">`);
  lines.push(`<meta name="twitter:description" content="${htmlAttribute(description)}">`);
  if (imageUrl) lines.push(`<meta name="twitter:image" content="${htmlAttribute(imageUrl)}">`);
  return lines.join("\n");
}

ogTitleInput.addEventListener("input", () => {
  updateCounter(ogTitleInput, document.querySelector("#title-count"), 60);
  updatePreview();
});
ogDescriptionInput.addEventListener("input", () => {
  updateCounter(ogDescriptionInput, document.querySelector("#description-count"), 200);
  updatePreview();
});
ogUrlInput.addEventListener("input", updatePreview);
ogImageInput.addEventListener("input", updatePreview);
ogCardTypeInput.addEventListener("change", updatePreview);

ogForm.addEventListener("submit", (event) => {
  event.preventDefault();
  ogFormMessage.classList.remove("error");

  try {
    ogOutput.textContent = createTags();
    ogResults.hidden = false;
    ogFormMessage.textContent = "Open Graph and X tags generated in your browser.";
    ogCopyStatus.textContent = "";
    updatePreview();
  } catch (error) {
    ogResults.hidden = true;
    ogOutput.textContent = "";
    ogFormMessage.textContent = error.message;
    ogFormMessage.classList.add("error");
  }
});

async function copyTags() {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(ogOutput.textContent);
      ogCopyStatus.textContent = "Tags copied to the clipboard.";
      return;
    }
  } catch {
    // Some browsers restrict Clipboard API access for local files.
  }

  const previousFocus = document.activeElement;
  const temporaryInput = document.createElement("textarea");
  temporaryInput.value = ogOutput.textContent;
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
  ogCopyStatus.textContent = copied
    ? "Tags copied to the clipboard."
    : "Clipboard access is unavailable. Select the tags above and copy them.";
}

document.querySelector("#copy-button").addEventListener("click", copyTags);

document.querySelector("#clear-button").addEventListener("click", () => {
  ogForm.reset();
  ogFormMessage.textContent = "";
  ogFormMessage.classList.remove("error");
  ogResults.hidden = true;
  ogOutput.textContent = "";
  ogCopyStatus.textContent = "";
  updateCounter(ogTitleInput, document.querySelector("#title-count"), 60);
  updateCounter(ogDescriptionInput, document.querySelector("#description-count"), 200);
  updatePreview();
  ogTitleInput.focus();
});

updateCounter(ogTitleInput, document.querySelector("#title-count"), 60);
updateCounter(ogDescriptionInput, document.querySelector("#description-count"), 200);
updatePreview();
