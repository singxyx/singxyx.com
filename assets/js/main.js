"use strict";

const searchInput = document.querySelector("#tool-search");
const toolCards = [...document.querySelectorAll("[data-tool-card]")];
const noResults = document.querySelector("#no-results");
const searchStatus = document.querySelector("#search-status");

searchInput?.addEventListener("input", () => {
  const query = searchInput.value.trim().toLowerCase();
  let visibleCount = 0;

  for (const card of toolCards) {
    const searchableText = `${card.textContent} ${card.dataset.search || ""}`.toLowerCase();
    const matches = searchableText.includes(query);
    card.hidden = !matches;
    visibleCount += Number(matches);
  }

  noResults.hidden = visibleCount !== 0;
  searchStatus.textContent = query ? `${visibleCount} ${visibleCount === 1 ? "tool" : "tools"} found` : "";
});
