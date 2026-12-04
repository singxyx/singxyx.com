"use strict";

const form = document.querySelector("#title-form");
const topicInput = document.querySelector("#topic");
const pageTypeInput = document.querySelector("#page-type");
const detailInput = document.querySelector("#key-detail");
const brandInput = document.querySelector("#brand-name");
const toneInput = document.querySelector("#tone");
const formMessage = document.querySelector("#form-message");
const results = document.querySelector("#results");
const variantList = document.querySelector("#variant-list");
const copyStatus = document.querySelector("#copy-status");
const previewLinks = document.querySelectorAll("[data-preview-link]");

const descriptionInput = document.querySelector("#preview-description");
const previewDescriptions = document.querySelectorAll("[data-preview-description]");

const minTitleLength = 50;
const maxTitleLength = 60;
const maxTopicLength = 50;
const maxBrandedLength = 51;

const toneOpeners = {
  neutral: { product: "Shop", service: "Find", article: "Read" },
  friendly: { product: "Explore", service: "Explore", article: "Start Here" },
  professional: { product: "View", service: "View", article: "Overview" },
  urgent: { product: "See", service: "Ask About", article: "Quick Read" }
};

function characterCount(text) {
  return Array.from(text).length;
}

function selectProductDetail(detail, topic) {
  const topicWords = new Set(topic.toLowerCase().match(/[a-z0-9]+(?:-[a-z0-9]+)*/gu) || []);
  const ignoredWords = new Set(["finish", "finished", "holds", "hold", "with", "includes", "including", "features", "feature", "capacity"]);
  const phrases = detail.split(/[,;|]/u).map((phrase) => phrase.trim()).filter(Boolean);

  for (const phrase of phrases) {
    const words = phrase.toLowerCase().match(/[a-z0-9]+(?:-[a-z0-9]+)*/gu) || [];
    if (words.some((word) => topicWords.has(word))) continue;

    const capacity = phrase.match(/\b\d+(?:\.\d+)?\s*(?:oz|ounces?|ml|l|liters?|litres?|cups?)\b/iu);
    if (capacity) return capacity[0].replace(/\s+/gu, " ");

    const concreteDetail = words.find((word) => !ignoredWords.has(word));

    if (concreteDetail) return concreteDetail;
  }

  return "";
}

function createTitles(topic, detail, brand, pageType, tone) {
  const subject = topic[0].toUpperCase() + topic.slice(1);
  const opener = toneOpeners[tone][pageType];
  const brandSuffix = brand ? ` | ${brand}` : "";
  const lead = detail ? `${subject} — ${detail}` : subject;

  switch (pageType) {
    case "product": {
      const selectedDetail = selectProductDetail(detail, topic);
      const displayDetail = selectedDetail
        ? selectedDetail[0].toUpperCase() + selectedDetail.slice(1)
        : "";
      const titleBase = `${subject}${brandSuffix}`;
      const endings = selectedDetail
        ? [
            ` | Product details for ${displayDetail} items`,
            ` | ${displayDetail} product overview and details`,
            ` | Product details and ${displayDetail} overview`,
            ` | ${displayDetail} details and product overview`,
            ` | Product info and details: ${displayDetail}`
          ]
        : [
            " | Product details and information",
            " | Product overview and details",
            " | Product information for buyers",
            " | Product details and features",
            " | Product page: key information"
          ];

      return endings
        .map((ending) => titleBase + ending)
        .filter((title) => {
          const length = characterCount(title);
          return length >= minTitleLength && length <= maxTitleLength;
        })
        .filter((title, index, titles) => titles.indexOf(title) === index)
        .slice(0, 5);
    }
    case "service":
      return [
        lead + brandSuffix,
        `${opener} ${topic}${detail ? ` — ${detail}` : ""}`,
        `${subject} | Service Details${brandSuffix}`,
        `${subject} ${detail ? `(${detail})` : "| Service Overview"}`,
        `${subject} | Service Inquiries`
      ];
    default:
      return [
        lead + brandSuffix,
        `${subject} | A Practical Guide`,
        `${opener}: ${subject}${brandSuffix}`,
        `${subject} ${detail ? `(${detail})` : "| Tips and Key Points"}`,
        `${subject} | What to Know`
      ];
  }
}

function lengthIndicator(length) {
  if (length < minTitleLength) return ["yellow", "Below the 50–60 character reference"];
  if (length > maxTitleLength) return ["yellow", "Above the 50–60 character reference"];
  return ["green", "Within the 50–60 character reference"];
}

function selectTitle(title, choice) {
  for (const button of variantList.querySelectorAll(".title-choice")) {
    button.setAttribute("aria-pressed", String(button === choice));
  }
  for (const preview of previewLinks) preview.textContent = title;
  updatePreviewDescription();
}

function renderTitles(titles) {
  const cards = titles.map((title, index) => {
    const card = document.createElement("article");
    card.className = "variant-card";

    const choice = document.createElement("button");
    choice.type = "button";
    choice.className = "button button-secondary variant-text title-choice";
    choice.textContent = title;
    choice.addEventListener("click", () => selectTitle(title, choice));

    const length = characterCount(title);
    const count = document.createElement("span");
    count.textContent = `${length} characters`;

    const [color, label] = lengthIndicator(length);
    const indicator = document.createElement("span");
    indicator.className = `length-indicator length-${color}`;
    indicator.textContent = label;

    const copy = document.createElement("button");
    copy.type = "button";
    copy.className = "copy-button";
    copy.textContent = "Copy";
    copy.setAttribute("aria-label", `Copy title ${index + 1}`);
    copy.addEventListener("click", () => copyText(title, `Title ${index + 1} copied.`));

    const details = document.createElement("div");
    details.className = "variant-meta";
    details.append(count, indicator, copy);
    card.append(choice, details);
    return card;
  });

  variantList.replaceChildren(...cards);
  selectTitle(titles[0], cards[0].querySelector(".title-choice"));
  results.hidden = false;
}

async function copyText(text, successMessage) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      copyStatus.textContent = successMessage;
      return;
    }
  } catch {
    // Some browsers restrict Clipboard API access for local files.
  }

  const previousFocus = document.activeElement;
  const input = document.createElement("textarea");
  input.value = text;
  input.readOnly = true;
  input.style.cssText = "position: fixed; top: 0; opacity: 0";
  document.body.append(input);
  input.select();

  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    // The browser may also block the fallback.
  } finally {
    input.remove();
    previousFocus?.focus();
  }
  copyStatus.textContent = copied ? successMessage : "Clipboard access is unavailable. Select and copy the title text.";
}

function clearResults() {
  results.hidden = true;
  variantList.replaceChildren();
  for (const preview of previewLinks) preview.textContent = "";
  copyStatus.textContent = "";
}

function showInputError(input, message) {
  input.setAttribute("aria-invalid", "true");
  formMessage.textContent = message;
  formMessage.classList.add("error");
  input.focus();
}

function clearInputError() {
  topicInput.removeAttribute("aria-invalid");
  brandInput.removeAttribute("aria-invalid");
  formMessage.textContent = "";
  formMessage.classList.remove("error");
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  clearInputError();
  clearResults();

  const topic = topicInput.value.trim();
  const brand = brandInput.value.trim();

  if (!topic) {
    showInputError(topicInput, "Enter a page topic or keyword.");
    return;
  }
  if (characterCount(topic) > maxTopicLength) {
    showInputError(topicInput, "Shorten your page topic to 50 characters or fewer.");
    return;
  }
  if (brand && characterCount(topic + brand) > maxBrandedLength) {
    showInputError(brandInput, "Shorten the topic or brand so they total 51 characters or fewer.");
    return;
  }
  const titles = createTitles(topic, detailInput.value.trim(), brand, pageTypeInput.value, toneInput.value);
  if (titles.length !== 5) {
    showInputError(topicInput, "Shorten the topic or brand so five titles can fit within 50–60 characters.");
    return;
  }
  renderTitles(titles);
  formMessage.textContent = "Five titles generated.";
});

function updatePreviewDescription() {
  const description = descriptionInput.value.trim();
  for (const preview of previewDescriptions) preview.textContent = description;
}

descriptionInput.addEventListener("input", updatePreviewDescription);

document.querySelector("#copy-all-button").addEventListener("click", () => {
  const titles = [...variantList.querySelectorAll(".title-choice")].map((choice) => choice.textContent);
  copyText(titles.join("\n"), "All five titles copied.");
});

document.querySelector("#clear-button").addEventListener("click", () => {
  form.reset();
  descriptionInput.value = "";
  updatePreviewDescription();
  clearInputError();
  clearResults();
  topicInput.focus();
});
