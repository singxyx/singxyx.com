"use strict";

const form = document.querySelector("#generator-form");
const topicInput = document.querySelector("#topic");
const toneInput = document.querySelector("#tone");
const urlInput = document.querySelector("#page-url");
const formMessage = document.querySelector("#form-message");
const results = document.querySelector("#results");
const resultUrl = document.querySelector("#result-url");
const variantList = document.querySelector("#variant-list");
const copyAllButton = document.querySelector("#copy-all-button");
const clearButton = document.querySelector("#clear-button");
const copyStatus = document.querySelector("#copy-status");

const closings = [
  "Start exploring today.",
  "Get started with a clear plan today.",
  "Find useful answers before you choose.",
  "Use these tips to move forward with confidence.",
  "See what matters and choose with confidence.",
  "Explore the details and plan your next step.",
  "Get the practical details you need to decide.",
  "Make your next step clear with helpful guidance.",
  "Find a clear next step that works for you.",
  "Use the guide to make a confident choice today."
];

const patterns = [
  (topic, tone) => `${tone.open} useful information about "${topic}". Use clear tips to compare options and choose what works for you.`,
  (topic, tone) => `If you are searching for "${topic}", ${tone.compare.toLowerCase()} key details and make a confident choice.`,
  (topic, tone) => `${tone.open} this practical guide to "${topic}". Learn what to look for, what to avoid, and how to choose.`,
  (topic, tone) => `${tone.question} "${topic}"? Get straightforward advice to compare options and plan your next step.`,
  (topic) => `Get useful information about "${topic}". Review helpful tips, key details, and options suited to your needs.`
];

const tones = {
  neutral: { open: "Read", compare: "Compare", question: "Need help with" },
  friendly: { open: "Explore", compare: "Look at", question: "Looking for" },
  professional: { open: "Review", compare: "Review", question: "Researching" },
  urgent: { open: "Use", compare: "Check", question: "Need help finding" }
};

function createDescriptions(topic, tone) {
  const options = [];

  for (const makePattern of patterns) {
    const base = makePattern(topic, tone);
    const candidates = [base, ...closings.map((closing) => `${base} ${closing}`)];
    const matching = candidates
      .filter((text) => text.length >= 140 && text.length <= 160)
      .sort((a, b) => Math.abs(150 - a.length) - Math.abs(150 - b.length));
    const selected = matching.find((text) => !options.includes(text));

    if (selected) options.push(selected);
  }

  return options;
}

function estimatePixelWidth(text) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  if (!context) return Math.round(text.length * 6.5);

  context.font = "14px Arial";
  return Math.round(context.measureText(text).width);
}

function lengthClass(length) {
  if (length >= 140 && length <= 160) return "length-green";
  if ((length >= 120 && length <= 139) || (length >= 161 && length <= 170)) return "length-yellow";
  return "length-red";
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
    count.textContent = `${description.length} characters`;

    const width = document.createElement("span");
    width.textContent = `~${estimatePixelWidth(description)}px`;

    const indicator = document.createElement("span");
    indicator.className = `length-indicator ${lengthClass(description.length)}`;
    indicator.textContent = description.length >= 140 && description.length <= 160
      ? "Recommended length"
      : "Outside recommended length";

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

  if (!topic) {
    formMessage.textContent = "Enter a page topic or keyword to continue.";
    formMessage.classList.add("error");
    topicInput.focus();
    return;
  }

  const descriptions = createDescriptions(topic, tones[toneInput.value]);
  if (descriptions.length < 3) {
    formMessage.textContent = "We could not fit three natural descriptions into the recommended length. Try a shorter topic phrase.";
    formMessage.classList.add("error");
    results.hidden = true;
    variantList.replaceChildren();
    return;
  }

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
