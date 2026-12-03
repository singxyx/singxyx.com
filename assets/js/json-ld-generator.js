"use strict";

const schemaForm = document.querySelector("#schema-form");
const schemaTypeInputs = document.querySelectorAll('input[name="schema-type"]');
const faqFields = document.querySelector("#faq-fields");
const articleFields = document.querySelector("#article-fields");
const qaList = document.querySelector("#qa-list");
const addQuestionButton = document.querySelector("#add-question-button");
const qaLimitNote = document.querySelector("#qa-limit-note");
const formMessage = document.querySelector("#form-message");
const results = document.querySelector("#results");
const schemaOutput = document.querySelector("#schema-output");
const copyStatus = document.querySelector("#copy-status");
const datePublished = document.querySelector("#date-published");
const maxQuestionCount = 8;

function todayAsLocalDate() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function createQuestionPair(index) {
  const item = document.createElement("fieldset");
  item.className = "qa-item";

  const heading = document.createElement("div");
  heading.className = "qa-item-heading";

  const title = document.createElement("h3");
  title.textContent = `Question ${index + 1}`;
  heading.append(title);

  if (index > 0) {
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "qa-remove";
    remove.textContent = "Remove";
    remove.setAttribute("aria-label", `Remove question ${index + 1}`);
    remove.addEventListener("click", () => {
      item.remove();
      updateQuestionLabels();
      clearOutput();
    });
    heading.append(remove);
  }

  const questionField = document.createElement("div");
  questionField.className = "form-field";
  const questionLabel = document.createElement("label");
  const questionId = `question-${index + 1}`;
  questionLabel.htmlFor = questionId;
  questionLabel.textContent = "Question";
  const question = document.createElement("input");
  question.type = "text";
  question.id = questionId;
  question.name = "question";
  question.placeholder = "What is a meta description?";
  questionField.append(questionLabel, question);

  const answerField = document.createElement("div");
  answerField.className = "form-field";
  const answerLabel = document.createElement("label");
  const answerId = `answer-${index + 1}`;
  answerLabel.htmlFor = answerId;
  answerLabel.textContent = "Answer";
  const answer = document.createElement("textarea");
  answer.id = answerId;
  answer.name = "answer";
  answer.placeholder = "A meta description is a short summary of a web page shown under the title in search results.";
  answerField.append(answerLabel, answer);

  item.append(heading, questionField, answerField);
  return item;
}

function updateQuestionLabels() {
  for (const [index, item] of [...qaList.children].entries()) {
    item.querySelector("h3").textContent = `Question ${index + 1}`;
    const remove = item.querySelector(".qa-remove");
    if (remove) remove.setAttribute("aria-label", `Remove question ${index + 1}`);
  }
  const atLimit = qaList.children.length >= maxQuestionCount;
  addQuestionButton.disabled = atLimit;
  qaLimitNote.hidden = !atLimit;
}

function clearOutput() {
  schemaOutput.textContent = "";
  results.hidden = true;
  copyStatus.textContent = "";
}

function setSchemaType(type) {
  faqFields.hidden = type !== "FAQPage";
  articleFields.hidden = type !== "Article";
  clearOutput();
  formMessage.textContent = "";
  formMessage.classList.remove("error");
}

function currentSchemaType() {
  return schemaForm.querySelector('input[name="schema-type"]:checked').value;
}

function createFaqSchema() {
  const entries = [...qaList.querySelectorAll(".qa-item")]
    .map((item) => ({
      question: item.querySelector('input[name="question"]').value.trim(),
      answer: item.querySelector('textarea[name="answer"]').value.trim()
    }))
    .filter((entry) => entry.question && entry.answer);

  if (entries.length < 2) {
    throw new Error("Please fill in at least 2 questions and answers.");
  }

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: entries.map((entry) => ({
      "@type": "Question",
      name: entry.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: entry.answer
      }
    }))
  };
}

function createArticleSchema() {
  const required = [
    ["headline", "Headline"],
    ["author-name", "Author name"],
    ["date-published", "Date published"],
    ["page-url", "Page URL"]
  ];
  const missing = required
    .filter(([id]) => !document.getElementById(id).value.trim())
    .map(([, label]) => label);

  if (missing.length) {
    throw new Error(`Please fill in the required field${missing.length === 1 ? "" : "s"}: ${missing.join(", ")}.`);
  }

  const pageUrl = document.querySelector("#page-url").value.trim();
  let parsedUrl;
  try {
    parsedUrl = new URL(pageUrl);
  } catch {
    throw new Error("Page URL must be a valid absolute URL, such as https://example.com/article.");
  }
  if (!/^https?:$/u.test(parsedUrl.protocol)) {
    throw new Error("Page URL must start with https:// or http://.");
  }

  const schema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: document.querySelector("#headline").value.trim(),
    author: {
      "@type": "Person",
      name: document.querySelector("#author-name").value.trim()
    },
    datePublished: datePublished.value,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": parsedUrl.href
    }
  };
  const description = document.querySelector("#article-description").value.trim();
  if (description) schema.description = description;
  return schema;
}

schemaForm.addEventListener("submit", (event) => {
  event.preventDefault();
  formMessage.textContent = "";
  formMessage.classList.remove("error");

  try {
    const schema = currentSchemaType() === "FAQPage" ? createFaqSchema() : createArticleSchema();
    schemaOutput.textContent = JSON.stringify(schema, null, 2);
    results.hidden = false;
    formMessage.textContent = "Valid JSON-LD generated in your browser.";
  } catch (error) {
    clearOutput();
    formMessage.textContent = error.message;
    formMessage.classList.add("error");
  }
});

for (const input of schemaTypeInputs) {
  input.addEventListener("change", () => setSchemaType(input.value));
}

addQuestionButton.addEventListener("click", () => {
  if (qaList.children.length < maxQuestionCount) {
    qaList.append(createQuestionPair(qaList.children.length));
    updateQuestionLabels();
    clearOutput();
    qaList.lastElementChild.querySelector("input").focus();
  }
});

async function copyJsonLd() {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(schemaOutput.textContent);
      copyStatus.textContent = "JSON-LD copied to the clipboard.";
      return;
    }
  } catch {
    // Some browsers restrict Clipboard API access for local files.
  }

  const previousFocus = document.activeElement;
  const temporaryInput = document.createElement("textarea");
  temporaryInput.value = schemaOutput.textContent;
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
    ? "JSON-LD copied to the clipboard."
    : "Clipboard access is unavailable. Select the code above and copy it.";
}

document.querySelector("#copy-button").addEventListener("click", copyJsonLd);

document.querySelector("#download-button").addEventListener("click", () => {
  const file = new Blob([schemaOutput.textContent], { type: "application/ld+json;charset=utf-8" });
  const downloadUrl = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = downloadUrl;
  link.download = "schema.json";
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(downloadUrl);
  copyStatus.textContent = "schema.json downloaded.";
});

document.querySelector("#clear-button").addEventListener("click", () => {
  schemaForm.reset();
  qaList.replaceChildren(...Array.from({ length: 3 }, (_, index) => createQuestionPair(index)));
  datePublished.value = todayAsLocalDate();
  updateQuestionLabels();
  clearOutput();
  formMessage.textContent = "";
  formMessage.classList.remove("error");
  setSchemaType("FAQPage");
  qaList.querySelector('input[name="question"]').focus();
});

qaList.replaceChildren(...Array.from({ length: 3 }, (_, index) => createQuestionPair(index)));
datePublished.value = todayAsLocalDate();
updateQuestionLabels();
