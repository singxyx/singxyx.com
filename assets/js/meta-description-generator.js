"use strict";

const form = document.querySelector("#generator-form");
const topicInput = document.querySelector("#topic");
const pageTypeInput = document.querySelector("#page-type");
const detailInput = document.querySelector("#key-detail");
const toneInput = document.querySelector("#tone");
const urlInput = document.querySelector("#page-url");
const formMessage = document.querySelector("#form-message");
const results = document.querySelector("#results");
const resultUrl = document.querySelector("#result-url");
const variantList = document.querySelector("#variant-list");
const copyAllButton = document.querySelector("#copy-all-button");
const clearButton = document.querySelector("#clear-button");
const copyStatus = document.querySelector("#copy-status");

const toneOpeners = {
  neutral: { product: "Explore", service: "Learn about", article: "Read" },
  friendly: { product: "Take a look at", service: "Find out about", article: "Explore" },
  professional: { product: "View", service: "Review", article: "Review" },
  urgent: { product: "Check out", service: "Check the details for", article: "Start with" }
};

function sentence(text) {
  return /[.!?]$/u.test(text) ? text : `${text}.`;
}

function createDescriptions(topic, detail, pageType, tone) {
  const opener = toneOpeners[tone][pageType];
  const subject = topic[0].toUpperCase() + topic.slice(1);
  const detailNote = detail ? ` ${sentence(detail[0].toUpperCase() + detail.slice(1))}` : "";
  const detailPhrase = detail ? ` (${detail})` : "";

  switch (pageType) {
    case "product":
      return [
        `${sentence(`${opener} ${topic}${detailPhrase}`)} See the product details before you decide.`,
        `${sentence(`Discover ${topic}`)}${detailNote} Take a closer look at the product.`,
        `${sentence(`${subject}${detailPhrase}`)} Find out more on the product page.`,
        `Considering ${topic}?${detailNote} View the product details to see if it suits your needs.`,
        `See the product page for ${topic}${detailPhrase} and review the details before buying.`
      ];
    case "service":
      return [
        `${sentence(`${opener} ${topic}${detailPhrase}`)} See what the service covers.`,
        `Looking for ${topic}?${detailNote} Read the service details before you get in touch.`,
        `${sentence(`${subject}${detailPhrase}`)} See how to take the next step.`,
        `${sentence(`See the service page for ${topic}`)}${detailNote} Find out what to ask before you decide.`,
        `Find out more about ${topic}${detailPhrase} and decide whether the service is right for you.`
      ];
    default:
      return [
        sentence(`${opener} this guide on ${topic}${detailPhrase}`),
        `${sentence(subject)}${detailNote} Read the article for practical tips.`,
        `Get practical tips on ${topic}${detailPhrase}, with key points to keep in mind.`,
        `This article walks through ${topic}${detailPhrase} and covers what to consider.`,
        `${sentence(`See what to know about ${topic}${detailPhrase}`)} Use this article as a starting point.`
      ];
  }
}

function estimatePixelWidth(text) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  if (!context) return Math.round(text.length * 6.5);

  context.font = "14px Arial";
  return Math.round(context.measureText(text).width);
}

function renderDescriptions(descriptions) {
  variantList.replaceChildren();

  descriptions.forEach((description, index) => {
    const card = document.createElement("article");
    card.className = "variant-card";

    const text = document.createElement("p");
    text.className = "variant-text";
    text.textContent = description;

    const meta = document.createElement("div");
    meta.className = "variant-meta";

    const count = document.createElement("span");
    const length = Array.from(description).length;
    count.textContent = `${length} characters`;

    const width = document.createElement("span");
    width.textContent = `~${estimatePixelWidth(description)}px`;

    const indicator = document.createElement("span");
    const withinReference = length >= 140 && length <= 160;
    indicator.className = `length-indicator ${withinReference ? "length-green" : "length-yellow"}`;
    indicator.textContent = withinReference
      ? "Within the 140–160 character reference"
      : `${length < 140 ? "Below" : "Above"} the 140–160 character reference`;

    const copyButton = document.createElement("button");
    copyButton.className = "copy-button";
    copyButton.type = "button";
    copyButton.textContent = "Copy";
    copyButton.setAttribute("aria-label", `Copy description ${index + 1}`);
    copyButton.addEventListener("click", () => copyText(description, `Description ${index + 1} copied.`));

    meta.append(count, width, indicator, copyButton);
    card.append(text, meta);
    variantList.append(card);
  });

  results.hidden = false;
}

async function copyText(text, successMessage) {
  let copied = false;

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      copied = true;
    }
  } catch {}

  if (!copied) {
    const temporaryInput = document.createElement("textarea");
    temporaryInput.value = text;
    temporaryInput.setAttribute("readonly", "");
    temporaryInput.setAttribute("aria-hidden", "true");
    temporaryInput.style.position = "fixed";
    temporaryInput.style.opacity = "0";
    document.body.append(temporaryInput);
    temporaryInput.select();

    try {
      copied = document.execCommand("copy");
    } catch {}

    temporaryInput.remove();
  }

  copyStatus.textContent = copied
    ? successMessage
    : "Clipboard access is unavailable. Select and copy the text instead.";
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const topic = topicInput.value.trim();
  formMessage.classList.remove("error");

  if (!topic) {
    results.hidden = true;
    variantList.replaceChildren();
    copyStatus.textContent = "";
    formMessage.textContent = "Enter a page topic or keyword to continue.";
    formMessage.classList.add("error");
    topicInput.focus();
    return;
  }

  const descriptions = createDescriptions(topic, detailInput.value.trim(), pageTypeInput.value, toneInput.value);
  formMessage.textContent = "Descriptions are generated in your browser. No information is sent to a server.";
  formMessage.classList.remove("error");
  copyStatus.textContent = "";
  const url = urlInput.value.trim();
  resultUrl.textContent = url ? `Page URL: ${url}` : "";
  resultUrl.hidden = !url;
  renderDescriptions(descriptions);
});

copyAllButton.addEventListener("click", () => {
  const descriptions = [...variantList.querySelectorAll(".variant-text")].map((item) => item.textContent);
  copyText(descriptions.join("\n\n"), "All descriptions copied.");
});

clearButton.addEventListener("click", () => {
  form.reset();
  results.hidden = true;
  resultUrl.textContent = "";
  resultUrl.hidden = true;
  variantList.replaceChildren();
  formMessage.textContent = "";
  formMessage.classList.remove("error");
  copyStatus.textContent = "";
  topicInput.focus();
});
