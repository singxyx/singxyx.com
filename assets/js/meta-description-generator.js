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

function selectProductDetails(detail, topic) {
  const topicWords = new Set(topic.toLowerCase().match(/[a-z0-9]+(?:-[a-z0-9]+)*/gu) || []);
  const ignoredWords = new Set([
    "a", "an", "and", "capacity", "feature", "features", "finish", "finished",
    "for", "from", "has", "have", "holds", "hold", "in", "includes", "including",
    "is", "made", "of", "the", "with"
  ]);
  const selectedDetails = [];

  for (const phrase of detail.split(/[,;|]/u).map((part) => part.trim()).filter(Boolean)) {
    const capacity = phrase.match(/\b\d+(?:\.\d+)?\s*(?:oz|ounces?|ml|l|liters?|litres?|cups?)\b/iu);
    if (capacity) {
      selectedDetails.push(`a ${capacity[0].replace(/\s+/gu, " ")} capacity`);
      continue;
    }

    const words = phrase.toLowerCase().match(/[a-z0-9]+(?:-[a-z0-9]+)*/gu) || [];
    const concreteWord = words.find((word) => !ignoredWords.has(word) && !topicWords.has(word));
    if (!concreteWord) continue;

    if (concreteWord === "glazed") {
      selectedDetails.push("a glazed finish");
    } else if (concreteWord === "dishwasher-safe") {
      selectedDetails.push("a dishwasher-safe option");
    } else {
      selectedDetails.push(concreteWord);
    }
  }

  return [...new Set(selectedDetails)];
}

function createDescriptions(topic, detail, pageType, tone) {
  const opener = toneOpeners[tone][pageType];
  const subject = topic[0].toUpperCase() + topic.slice(1);
  const detailNote = detail ? ` ${sentence(detail[0].toUpperCase() + detail.slice(1))}` : "";
  const detailPhrase = detail ? ` (${detail})` : "";

  switch (pageType) {
    case "product": {
      const selectedDetails = selectProductDetails(detail, topic);
      const productDetails = Array.from({ length: 5 }, (_, index) => {
        return selectedDetails.length
          ? selectedDetails[index % selectedDetails.length]
          : "product details";
      });

      return [
        `${opener} ${topic} featuring ${productDetails[0]}. Review the listing and see if this product suits your style, needs, and the way you plan to use it.`,
        `Discover ${subject} with ${productDetails[1]}. Consider whether this product fits your style and use, and review the listing details first.`,
        `See ${subject} featuring ${productDetails[2]}. Review the product page to decide whether this item fits your needs and is right for everyday use.`,
        `Looking at ${topic}? This listing notes ${productDetails[3]}. Review the page details and see whether it suits your preferences and intended use.`,
        `Find ${subject} featuring ${productDetails[4]}. Compare the product details with your preferences and consider whether this item fits your needs.`
      ];
    }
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
