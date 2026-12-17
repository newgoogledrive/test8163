const glyphRanges = [
  { block: "supplement", start: 0x1cc00, end: 0x1ccf9 },
  { block: "supplement", start: 0x1cd00, end: 0x1ceb3 },
  { block: "legacy", start: 0x1fb00, end: 0x1fb92 },
  { block: "legacy", start: 0x1fb94, end: 0x1fbf9 },
];

const glyphs = glyphRanges.flatMap(({ block, start, end }) =>
  Array.from({ length: end - start + 1 }, (_, index) => ({
    codePoint: start + index,
    block,
    character: String.fromCodePoint(start + index),
  })),
);

const glyphGrid = document.querySelector("#glyph-grid");
const resultsLabel = document.querySelector("#results-label");
const loadMoreButton = document.querySelector("#load-more");
const searchInput = document.querySelector("#glyph-search");
const filterButtons = [...document.querySelectorAll(".filter-tab")];
const pageSize = 48;
let activeFilter = "all";
let visibleCount = pageSize;
let toastTimer;

function formatCodePoint(codePoint) {
  return `U+${codePoint.toString(16).toUpperCase().padStart(4, "0")}`;
}

function getFilteredGlyphs() {
  const search = searchInput.value.trim().toUpperCase().replace(/^U\+/, "");
  return glyphs.filter((glyph) => {
    const matchesBlock = activeFilter === "all" || glyph.block === activeFilter;
    const matchesSearch = !search || formatCodePoint(glyph.codePoint).includes(search);
    return matchesBlock && matchesSearch;
  });
}

function renderGlyphs() {
  const filtered = getFilteredGlyphs();
  const visible = filtered.slice(0, visibleCount);
  glyphGrid.replaceChildren();

  if (visible.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-results";
    empty.textContent = "No glyphs found. Try a code point such as 1FB00.";
    glyphGrid.append(empty);
  } else {
    const fragment = document.createDocumentFragment();
    for (const glyph of visible) {
      const button = document.createElement("button");
      button.className = "glyph-card";
      button.type = "button";
      button.setAttribute("aria-label", `Copy ${glyph.character}, ${formatCodePoint(glyph.codePoint)}`);

      const symbol = document.createElement("span");
      symbol.className = "glyph-card-symbol";
      symbol.setAttribute("aria-hidden", "true");
      symbol.textContent = glyph.character;

      const code = document.createElement("span");
      code.className = "glyph-card-code";
      code.textContent = formatCodePoint(glyph.codePoint);

      button.append(symbol, code);
      button.addEventListener("click", () => copyGlyph(glyph));
      fragment.append(button);
    }
    glyphGrid.append(fragment);
  }

  resultsLabel.textContent = `SHOWING ${visible.length} OF ${filtered.length} GLYPHS`;
  loadMoreButton.hidden = visible.length >= filtered.length;
  document.querySelector('[data-count="all"]').textContent = glyphs.length;
  document.querySelector('[data-count="legacy"]').textContent = glyphs.filter((glyph) => glyph.block === "legacy").length;
  document.querySelector('[data-count="supplement"]').textContent = glyphs.filter((glyph) => glyph.block === "supplement").length;
}

async function copyGlyph(glyph) {
  try {
    await navigator.clipboard.writeText(glyph.character);
    showToast(`${formatCodePoint(glyph.codePoint)} copied`);
  } catch (error) {
    const field = document.createElement("textarea");
    field.value = glyph.character;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.append(field);
    field.select();
    const copied = document.execCommand("copy");
    field.remove();
    showToast(copied ? `${formatCodePoint(glyph.codePoint)} copied` : "Copy isn’t available in this browser");
  }
}

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 1800);
}

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    visibleCount = pageSize;
    filterButtons.forEach((tab) => {
      const isActive = tab === button;
      tab.classList.toggle("is-active", isActive);
      tab.setAttribute("aria-pressed", String(isActive));
    });
    renderGlyphs();
  });
});

searchInput.addEventListener("input", () => {
  visibleCount = pageSize;
  renderGlyphs();
});

loadMoreButton.addEventListener("click", () => {
  visibleCount += pageSize;
  renderGlyphs();
});

const gameDialog = document.querySelector("#game-dialog");
const gameStart = document.querySelector("#game-start");
const gameMessage = document.querySelector("#game-message");
const roundNumber = document.querySelector("#round-number");
const sequencePreview = document.querySelector("#sequence-preview");
const gameTiles = document.querySelector("#game-tiles");
let round = 0;
let sequence = [];
let playerIndex = 0;
let isPlayingSequence = false;
let isAcceptingInput = false;
let playbackTimer;
let availableGameGlyphs = [];

function setGameMessage(message) {
  gameMessage.textContent = message;
}

function makeGameGlyphs() {
  const pool = glyphs.filter((glyph) => glyph.block === "legacy" || glyph.block === "supplement");
  const shuffled = pool.sort(() => Math.random() - 0.5);
  availableGameGlyphs = shuffled.slice(0, 8);
  gameTiles.replaceChildren();
  availableGameGlyphs.forEach((glyph, index) => {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "game-tile";
    tile.textContent = glyph.character;
    tile.setAttribute("aria-label", `Glyph ${index + 1}, ${formatCodePoint(glyph.codePoint)}`);
    tile.disabled = true;
    tile.addEventListener("click", () => handlePlayerPick(index));
    gameTiles.append(tile);
  });
}

function openGame() {
  if (!gameDialog.open) {
    gameDialog.showModal();
    document.querySelector("#game-start").focus();
  }
}

function closeGame() {
  window.clearTimeout(playbackTimer);
  isPlayingSequence = false;
  isAcceptingInput = false;
  gameDialog.close();
}

document.querySelectorAll("[data-open-game]").forEach((button) => button.addEventListener("click", openGame));
document.querySelector("[data-close-game]").addEventListener("click", closeGame);
gameDialog.addEventListener("click", (event) => {
  if (event.target === gameDialog) closeGame();
});

function renderSequence() {
  sequencePreview.replaceChildren();
  sequence.forEach((tileIndex) => {
    const item = document.createElement("span");
    item.className = "sequence-glyph";
    item.textContent = availableGameGlyphs[tileIndex].character;
    sequencePreview.append(item);
  });
}

function setTilesEnabled(enabled) {
  [...gameTiles.children].forEach((tile) => {
    tile.disabled = !enabled;
  });
  isAcceptingInput = enabled;
}

function startRound() {
  round += 1;
  roundNumber.textContent = String(round).padStart(2, "0");
  sequence.push(Math.floor(Math.random() * availableGameGlyphs.length));
  playerIndex = 0;
  renderSequence();
  setTilesEnabled(false);
  gameStart.disabled = true;
  gameStart.textContent = "Watch the signal…";
  setGameMessage(`Round ${round}: watch closely.`);
  isPlayingSequence = true;
  let step = 0;

  const showStep = () => {
    if (!isPlayingSequence) return;
    const items = [...sequencePreview.children];
    if (step > 0) items[step - 1].classList.remove("is-lit");
    if (step >= sequence.length) {
      isPlayingSequence = false;
      setTilesEnabled(true);
      setGameMessage("Your turn. Repeat the sequence.");
      gameStart.disabled = false;
      gameStart.innerHTML = 'Restart round <span aria-hidden="true">↻</span>';
      return;
    }
    items[step].classList.add("is-lit");
    step += 1;
    playbackTimer = window.setTimeout(showStep, step === 1 ? 650 : 720);
  };
  playbackTimer = window.setTimeout(showStep, 450);
}

function handlePlayerPick(index) {
  if (!isAcceptingInput) return;
  const tile = gameTiles.children[index];
  tile.classList.add("is-lit");
  window.setTimeout(() => tile.classList.remove("is-lit"), 180);

  if (sequence[playerIndex] !== index) {
    setTilesEnabled(false);
    setGameMessage(`Signal lost on round ${round}. Give it another try.`);
    gameStart.disabled = false;
    gameStart.textContent = "Play again";
    gameStart.onclick = resetGame;
    return;
  }

  playerIndex += 1;
  if (playerIndex === sequence.length) {
    setTilesEnabled(false);
    setGameMessage(`Signal received. Round ${round} complete.`);
    gameStart.disabled = false;
    gameStart.innerHTML = 'Next round <span aria-hidden="true">→</span>';
    gameStart.onclick = startRound;
  }
}

function resetGame() {
  window.clearTimeout(playbackTimer);
  round = 0;
  sequence = [];
  playerIndex = 0;
  gameStart.onclick = null;
  gameStart.disabled = false;
  gameStart.innerHTML = 'Start game <span aria-hidden="true">▶</span>';
  roundNumber.textContent = "—";
  setGameMessage("Ready when you are.");
  sequencePreview.replaceChildren();
  makeGameGlyphs();
}

gameStart.addEventListener("click", () => {
  if (round === 0) {
    makeGameGlyphs();
    startRound();
  } else if (gameStart.onclick === null) {
    resetGame();
  }
});

gameDialog.addEventListener("close", resetGame);
renderGlyphs();
resetGame();