"use strict";

const form = document.querySelector("#title-form");
const topicInput = document.querySelector("#topic");
const brandInput = document.querySelector("#brand-name");
const toneInput = document.querySelector("#tone");
const formMessage = document.querySelector("#form-message");
const results = document.querySelector("#results");
const variantList = document.querySelector("#variant-list");
const copyStatus = document.querySelector("#copy-status");
const previewLinks = document.querySelectorAll("[data-preview-link]");

const minTitleLength = 50;
const maxTitleLength = 60;
const maxTopicLength = 50;
const maxBrandedLength = 51;

// Each family has short and long alternatives so the keyword stays intact.
const patterns = [
  (topic, tone) => [
    `${topic}: ${tone.benefit}`, `${topic}: Help`, `${topic}: Guide`,
    `${topic}: A Starting Point`, `${topic}: Find What Works for You`,
    `${topic}: Find the Right Fit for You`,
    `${topic}: Find the Option That Fits Your Needs`,
    `${topic}: Find the Right Option for Your Needs and Budget`
  ],
  (topic, tone) => [
    `${topic}: ${tone.howTo}`, `${topic}: Plan`, `${topic}: How to Start`,
    `How to Get Started With ${topic}`, `${topic}: How to Get Started With a Plan`,
    `${topic}: How to Get Started With a Clear Plan`,
    `${topic}: How to Get Started and Plan Your Next Step`,
    `${topic}: How to Get Started and Decide What to Do Next`,
    `${topic}: How to Get Started and Plan Your Next Steps Today`
  ],
  (topic, tone) => [
    `${topic}: ${tone.checklist}`, `${topic}: Tips`, `${topic}: Checklist`,
    `${topic}: Points to Check`, `${topic}: A Checklist of Key Details`,
    `${topic}: A Checklist for Comparing Options`, `${topic}: A Checklist to Use Before Making a Choice`,
    `${topic}: A Checklist of Details to Check Before You Choose`
  ],
  (topic, tone) => [
    `${topic}: ${tone.question}`, `${topic} FAQs`, `${topic}: What to Know?`, `${topic}: What Matters Most?`,
    `${topic}: What Should You Look for First?`, `${topic}: Which Details Matter When You Compare?`,
    `${topic}: What Should You Check Before Making a Choice?`,
    `${topic}: What Should You Know Before Taking the Next Step?`
  ],
  (topic, tone) => [
    `${topic}: ${tone.overview}`, `${topic}: Info`, `${topic}: An Overview`,
    `${topic}: A Guide to the Basics`, `${topic}: A Guide to the Essential Details`,
    `${topic}: A Guide to Compare Options and Next Steps`,
    `${topic}: A Guide to the Basics and the Details That Matter`
  ]
];

const tones = {
  neutral: {
    benefit: "Find the Right Option",
    howTo: "How to Decide What Fits",
    checklist: "Key Things to Check",
    question: "What Are Your Options?",
    overview: "A Quick Guide to the Basics"
  },
  friendly: {
    benefit: "Find Your Best Fit",
    howTo: "An Easy Way to Get Started",
    checklist: "A Handy Checklist",
    question: "Where Should You Start?",
    overview: "A Simple Guide to Get You Started"
  },
  professional: {
    benefit: "Choose With Confidence",
    howTo: "How to Assess Your Options",
    checklist: "Key Selection Criteria",
    question: "What Should You Consider?",
    overview: "A Practical Overview"
  },
  urgent: {
    benefit: "Make Your Choice Today",
    howTo: "What to Do First Today",
    checklist: "Checks to Make Today",
    question: "What Can You Do Right Now?",
    overview: "Start Here With the Essentials"
  }
};

function characterCount(text) {
  return Array.from(text).length;
}

function createTitles(topic, brand, tone) {
  const families = patterns.map((pattern) => pattern(topic, tone));
  const titles = [];

  function choose(candidates, suffix) {
    const matching = candidates
      .map((candidate) => candidate + suffix)
      .filter((title) => {
        const length = characterCount(title);
        return length >= minTitleLength && length <= maxTitleLength && !titles.includes(title);
      });

    const toneTitle = candidates[0] + suffix;
    if (matching.includes(toneTitle)) return toneTitle;

    return matching.sort((a, b) => Math.abs(55 - characterCount(a)) - Math.abs(55 - characterCount(b)))[0];
  }

  let brandedCount = 0;
  for (const [index, family] of families.entries()) {
    const shouldAddBrand = brand && (brandedCount === 0 || (brandedCount === 1 && index >= 2));
    const branded = shouldAddBrand ? choose(family, ` | ${brand}`) : undefined;
    const title = branded ?? choose(family, "");

    if (branded) brandedCount += 1;
    if (title) titles.push(title);
  }

  return titles.length === 5 && (!brand || brandedCount >= 2) ? titles : [];
}

function previewTitle(title) {
  const characters = Array.from(title);
  if (characters.length <= maxTitleLength) return title;
  return characters.slice(0, maxTitleLength - 3).join("").trimEnd() + "...";
}

function lengthIndicator(length) {
  if (length >= minTitleLength && length <= maxTitleLength) {
    return ["green", "Recommended length"];
  }
  if (length >= 45 && length <= 65) return ["yellow", "Near recommended length"];
  return ["red", "Outside recommended length"];
}

function selectTitle(title, choice) {
  for (const button of variantList.querySelectorAll(".title-choice")) {
    button.setAttribute("aria-pressed", String(button === choice));
  }
  for (const preview of previewLinks) preview.textContent = previewTitle(title);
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

  const titles = createTitles(topic, brand, tones[toneInput.value]);
  if (!titles.length) {
    showInputError(topicInput, "Try a shorter topic or brand to fit five distinct titles.");
    return;
  }
  renderTitles(titles);
  formMessage.textContent = "Five titles generated.";
});

document.querySelector("#copy-all-button").addEventListener("click", () => {
  const titles = [...variantList.querySelectorAll(".title-choice")].map((choice) => choice.textContent);
  copyText(titles.join("\n"), "All five titles copied.");
});

document.querySelector("#clear-button").addEventListener("click", () => {
  form.reset();
  clearInputError();
  clearResults();
  topicInput.focus();
});
