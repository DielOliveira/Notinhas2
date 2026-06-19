const NOTES = [
  { id: "fa-high-line", label: "Fá agudo", kind: "line", y: 24 },
  { id: "mi-high-space", label: "Mi agudo", kind: "space", y: 31 },
  { id: "re-line", label: "Ré", kind: "line", y: 38 },
  { id: "do-space", label: "Dó", kind: "space", y: 45 },
  { id: "si-line", label: "Si", kind: "line", y: 52 },
  { id: "la-space", label: "Lá", kind: "space", y: 59 },
  { id: "sol-line", label: "Sol", kind: "line", y: 66 },
  { id: "fa-space", label: "Fá", kind: "space", y: 73 },
  { id: "mi-line", label: "Mi", kind: "line", y: 80 }
];

const LINE_POSITIONS = [24, 38, 52, 66, 80];
const TOTAL_PHASES = 5;
const NOTES_PER_PHASE = 10;
const RESPONSE_SECONDS = 10;
const PHASE_CASTLE_START = {
  1: "assets/story/castle/base.png",
  2: "assets/story/castle/damage-1-ice.png",
  3: "assets/story/castle/damage-2-stars.png",
  4: "assets/story/castle/damage-3-thunder.png",
  5: "assets/story/castle/damage-4-meteors.png"
};

const elements = {
  gamePanel: document.querySelector(".game-panel"),
  storyPanel: document.querySelector("#story-panel"),
  storyCastle: document.querySelector("#story-castle"),
  storyProjectile: document.querySelector("#story-projectile"),
  storyWizard: document.querySelector("#story-wizard"),
  weaponPanel: document.querySelector("#weapon-panel"),
  storyContinue: document.querySelector("#story-continue"),
  staffCard: document.querySelector("#staff-card"),
  missionImage: document.querySelector("#mission-image"),
  staff: document.querySelector("#staff"),
  phaseTrack: document.querySelector("#phase-track"),
  noteTrack: document.querySelector("#note-track"),
  spokenNote: document.querySelector("#spoken-note"),
  timerBar: document.querySelector("#timer-bar"),
  playButton: document.querySelector("#play-button"),
  repeatNoteButton: document.querySelector("#repeat-note-button"),
  installButton: document.querySelector("#install-button")
};

let deferredInstallPrompt = null;

const sounds = {
  correct: new Audio("audios/acertou.mp3"),
  wrong: new Audio("audios/ahh-nao.mp3"),
  finish: new Audio("audios/comemoracao.mp3"),
  missileWhoosh: new Audio("audios/story/missile-whoosh.mp3"),
  castleExplosion: new Audio("audios/story/castle-explosion.mp3"),
  wizardCry: new Audio("audios/story/wizard-cry.mp3")
};

sounds.wizardCry.loop = true;

const STORY_TRANSITIONS = {
  1: {
    weapons: {
      ice: {
        label: "Míssil de Gelo",
        projectile: "assets/story/weapons/ice-missile.png",
        damagedCastle: "assets/story/castle/damage-1-ice.png"
      },
      lava: {
        label: "Míssil de Lava",
        projectile: "assets/story/weapons/lava-missile.png",
        damagedCastle: "assets/story/castle/damage-1-lava.png"
      }
    }
  },
  2: {
    weapons: {
      hammer: {
        label: "Martelo Musical",
        projectile: "assets/story/weapons/music-hammer.png",
        damagedCastle: "assets/story/castle/damage-2-hammer.png"
      },
      stars: {
        label: "Canhão de Estrelas",
        icon: "assets/story/weapons/star-cannon.png",
        projectile: "assets/story/weapons/star-burst.png",
        damagedCastle: "assets/story/castle/damage-2-stars.png"
      }
    }
  },
  3: {
    weapons: {
      thunder: {
        label: "Raio de Trovão",
        projectile: "assets/story/weapons/thunder-bolt.png",
        damagedCastle: "assets/story/castle/damage-3-thunder.png"
      },
      hurricane: {
        label: "Furacão Colorido",
        projectile: "assets/story/weapons/color-hurricane.png",
        damagedCastle: "assets/story/castle/damage-3-hurricane.png"
      }
    }
  },
  4: {
    weapons: {
      smoke: {
        label: "Dragão de Fumaça",
        projectile: "assets/story/weapons/smoke-dragon.png",
        damagedCastle: "assets/story/castle/damage-4-smoke.png"
      },
      meteors: {
        label: "Chuva de Meteoros",
        projectile: "assets/story/weapons/meteor-shower.png",
        damagedCastle: "assets/story/castle/damage-4-meteors.png"
      }
    }
  },
  5: {
    final: true,
    weapons: {
      radiation: {
        label: "Catapulta de Radiação",
        icon: "assets/story/weapons/radiation-catapult.png",
        projectile: "assets/story/weapons/radiation-boulders.png",
        damagedCastle: "assets/story/castle/damage-5-radiation.png"
      },
      plasma: {
        label: "Flecha de Plasma",
        projectile: "assets/story/weapons/plasma-arrow.png",
        damagedCastle: "assets/story/castle/damage-5-plasma.png"
      }
    }
  }
};

const game = {
  phase: 1,
  noteInPhase: 0,
  score: 0,
  activeNote: null,
  acceptingInput: false,
  started: false,
  finished: false,
  inStory: false,
  castleState: "assets/story/castle/base.png",
  roundState: "pending",
  failedNotes: new Set(),
  resolvedStoryPhases: new Set(),
  roundStart: 0,
  timerFrame: null,
  lastNoteId: null
};

function createStaff() {
  LINE_POSITIONS.forEach((position) => {
    const line = document.createElement("div");
    line.className = "staff-line";
    line.style.top = `${position}%`;
    elements.staff.appendChild(line);
  });

  NOTES.forEach((note) => {
    const target = document.createElement("button");
    target.type = "button";
    target.className = "staff-target";
    target.dataset.noteId = note.id;
    target.dataset.note = note.label;
    target.dataset.kind = note.kind;
    target.style.top = `${note.y}%`;
    target.setAttribute("aria-label", `${note.kind === "line" ? "Linha" : "Espaço"} ${note.label}`);
    elements.staff.appendChild(target);
  });
}

function createProgressTrack() {
  elements.phaseTrack.innerHTML = "";
  elements.noteTrack.innerHTML = "";

  for (let phase = 1; phase <= TOTAL_PHASES; phase += 1) {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "phase-step";
    item.textContent = phase;
    item.dataset.phase = phase;
    item.setAttribute("aria-label", `Pular para a fase ${phase}`);
    elements.phaseTrack.appendChild(item);
  }

  for (let note = 1; note <= NOTES_PER_PHASE; note += 1) {
    const item = document.createElement("div");
    item.className = "note-step";
    item.textContent = note;
    item.dataset.note = note;
    elements.noteTrack.appendChild(item);
  }
}

function resetGame() {
  stopTimer();
  clearFeedback();
  game.phase = 1;
  game.noteInPhase = 0;
  game.score = 0;
  game.activeNote = null;
  game.acceptingInput = false;
  game.roundState = "pending";
  game.failedNotes.clear();
  game.started = true;
  game.finished = false;
  game.inStory = false;
  game.castleState = "assets/story/castle/base.png";
  game.storyImpactTimer = null;
  game.storyContinueTimer = null;
  game.resolvedStoryPhases.clear();
  game.lastNoteId = null;
  hideStoryInterlude();
  elements.spokenNote.textContent = "Escute a nota";
  updateHud();
  startRound();
}

function startRound() {
  if (game.phase > TOTAL_PHASES) {
    finishGame();
    return;
  }

  if (game.noteInPhase >= NOTES_PER_PHASE) {
    if (shouldShowStoryInterlude()) {
      showStoryInterlude();
      return;
    }

    game.phase += 1;
    game.noteInPhase = 0;
    game.failedNotes.clear();

    if (game.phase > TOTAL_PHASES) {
      finishGame();
      return;
    }
  }

  clearFeedback();
  game.noteInPhase += 1;
  game.activeNote = pickNote();
  game.acceptingInput = true;
  game.roundState = "pending";
  game.roundStart = performance.now();
  setPlayVisible(false);
  elements.spokenNote.textContent = "Escute a nota";
  updateHud();
  speakActiveNote();
  startTimer();
}

function shouldShowStoryInterlude() {
  return Boolean(
    STORY_TRANSITIONS[game.phase] &&
    !game.resolvedStoryPhases.has(game.phase)
  );
}

function jumpToPhase(phase) {
  stopTimer();
  clearStoryTimers();
  clearFeedback();
  hideStoryInterlude();
  game.phase = phase;
  game.noteInPhase = 0;
  game.activeNote = null;
  game.acceptingInput = false;
  game.started = true;
  game.finished = false;
  game.inStory = false;
  game.roundState = "pending";
  game.failedNotes.clear();
  game.resolvedStoryPhases.clear();
  game.lastNoteId = null;
  game.castleState = PHASE_CASTLE_START[phase] || PHASE_CASTLE_START[1];

  for (let resolvedPhase = 1; resolvedPhase < phase; resolvedPhase += 1) {
    game.resolvedStoryPhases.add(resolvedPhase);
  }

  elements.spokenNote.textContent = "Escute a nota";
  elements.timerBar.style.transform = "scaleY(1)";
  updateHud();
  startRound();
}

function pickNote() {
  let options = NOTES;

  if (game.lastNoteId) {
    options = NOTES.filter((note) => note.id !== game.lastNoteId);
  }

  const note = options[Math.floor(Math.random() * options.length)];
  game.lastNoteId = note.id;
  return note;
}

function speakActiveNote() {
  const text = `Nota ${game.activeNote.label}`;

  if (!("speechSynthesis" in window)) {
    return;
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "pt-BR";
  utterance.rate = .9;
  utterance.pitch = 1.05;
  window.speechSynthesis.speak(utterance);
}

function startTimer() {
  stopTimer();
  elements.timerBar.style.transform = "scaleY(1)";
  game.roundStart = performance.now();

  const duration = RESPONSE_SECONDS * 1000;

  const tick = (now) => {
    if (!game.acceptingInput) {
      return;
    }

    const elapsed = now - game.roundStart;
    const remaining = Math.max(0, 1 - elapsed / duration);
    elements.timerBar.style.transform = `scaleY(${remaining})`;

    if (remaining <= 0) {
      game.timerFrame = null;
      handleIncorrect(null, true);
      return;
    }

    game.timerFrame = window.requestAnimationFrame(tick);
  };

  game.timerFrame = window.requestAnimationFrame(tick);
}

function stopTimer() {
  if (game.timerFrame) {
    window.cancelAnimationFrame(game.timerFrame);
    game.timerFrame = null;
  }
}

function handleGuess(noteId) {
  if (!game.acceptingInput || !game.activeNote) {
    return;
  }

  if (noteId === game.activeNote.id) {
    handleCorrect(noteId);
  } else {
    handleIncorrect(noteId, false);
  }
}

function handleStaffTap(event) {
  if (!game.acceptingInput || !game.activeNote) {
    return;
  }

  const rect = elements.staff.getBoundingClientRect();
  const y = ((event.clientY - rect.top) / rect.height) * 100;
  const nearestNote = NOTES.reduce((closest, note) => {
    const currentDistance = Math.abs(note.y - y);
    const closestDistance = Math.abs(closest.y - y);
    return currentDistance < closestDistance ? note : closest;
  }, NOTES[0]);

  handleGuess(nearestNote.id);
}

function handleStaffKeydown(event) {
  const target = event.target.closest("[data-note-id]");

  if ((event.key === "Enter" || event.key === " ") && target) {
    event.preventDefault();
    handleGuess(target.dataset.noteId);
  }
}

function handleCorrect(noteId) {
  game.acceptingInput = false;
  game.roundState = "correct";
  game.score += 1;
  stopTimer();
  markTarget(noteId, "correct");
  showNoteDot(game.activeNote);
  playSound(sounds.correct);
  updateHud();
  setPlayVisible(true);
}

function handleIncorrect(noteId, timedOut) {
  game.acceptingInput = false;
  game.roundState = "wrong";
  game.failedNotes.add(game.noteInPhase);
  stopTimer();

  if (noteId) {
    markTarget(noteId, "wrong");
  }

  markTarget(game.activeNote.id, "correct");
  showNoteDot(game.activeNote);
  playSound(sounds.wrong);
  updateHud();
  setPlayVisible(true);
}

function retryCurrentStep() {
  clearFeedback();
  game.acceptingInput = true;
  game.roundState = "wrong";
  setPlayVisible(false);
  elements.spokenNote.textContent = "Escute a nota";
  updateHud();
  speakActiveNote();
  startTimer();
}

function markTarget(noteId, className) {
  const target = elements.staff.querySelector(`[data-note-id="${noteId}"]`);

  if (target) {
    target.classList.add(className);
  }
}

function clearFeedback() {
  elements.staff.querySelectorAll(".staff-target").forEach((target) => {
    target.classList.remove("correct", "wrong");
  });
  elements.staff.querySelector(".note-dot")?.remove();
}

function showNoteDot(note) {
  const dot = document.createElement("div");
  dot.className = "note-dot";
  dot.style.top = `${note.y}%`;
  elements.staff.appendChild(dot);
}

function updateHud() {
  const answeredNotes = Math.max(0, game.noteInPhase - (game.roundState === "correct" ? 0 : 1));

  elements.phaseTrack.querySelectorAll(".phase-step").forEach((item) => {
    const phase = Number(item.dataset.phase);
    const completedCurrentPhase = phase === game.phase && answeredNotes >= NOTES_PER_PHASE && !game.acceptingInput;
    item.classList.toggle("done", phase < game.phase || completedCurrentPhase);
    item.classList.toggle("current", phase === game.phase && !completedCurrentPhase);
  });

  elements.noteTrack.querySelectorAll(".note-step").forEach((item) => {
    const note = Number(item.dataset.note);
    item.classList.toggle("done", note <= answeredNotes);
    item.classList.toggle("wrong", game.failedNotes.has(note) && note > answeredNotes);
    item.classList.toggle("current", game.acceptingInput && !game.failedNotes.has(note) && note === game.noteInPhase);
  });
}

function finishGame() {
  stopTimer();
  game.acceptingInput = false;
  game.activeNote = null;
  game.finished = true;
  clearFeedback();
  elements.spokenNote.textContent = "Fim de jogo";
  elements.timerBar.style.transform = "scaleY(1)";
  setPlayVisible(true);
  playSound(sounds.finish);

  elements.phaseTrack.querySelectorAll(".phase-step").forEach((item) => {
    item.classList.add("done");
    item.classList.remove("current");
  });
}

function showStoryInterlude() {
  const transition = STORY_TRANSITIONS[game.phase];
  game.inStory = true;
  stopTimer();
  clearFeedback();
  setPlayVisible(false);
  elements.gamePanel.hidden = true;
  elements.storyPanel.hidden = false;
  elements.storyPanel.classList.remove("attacking", "resolved", "final", "ice", "lava", "hammer", "stars", "thunder", "hurricane", "smoke", "meteors", "radiation", "plasma");
  elements.storyPanel.classList.toggle("final", Boolean(transition.final));
  elements.storyCastle.src = game.castleState;
  elements.storyProjectile.removeAttribute("src");
  elements.storyProjectile.classList.remove("fly");
  elements.storyProjectile.hidden = true;
  elements.storyWizard.hidden = true;
  elements.weaponPanel.hidden = false;
  elements.storyContinue.hidden = true;
  elements.weaponPanel.querySelectorAll("button").forEach((button, index) => {
    const weaponId = Object.keys(transition.weapons)[index];
    const weapon = transition.weapons[weaponId];
    button.dataset.weapon = weaponId;
    button.querySelector("img").src = weapon.icon || weapon.projectile;
    button.querySelector("span").textContent = weapon.label;
    button.disabled = false;
  });
}

function hideStoryInterlude() {
  clearStoryTimers();
  elements.storyPanel.hidden = true;
  elements.gamePanel.hidden = false;
  elements.storyProjectile.classList.remove("fly");
  elements.storyProjectile.hidden = true;
  elements.storyWizard.hidden = true;
}

function runStoryAttack(weaponId) {
  const transition = STORY_TRANSITIONS[game.phase];
  const weapon = transition?.weapons[weaponId];

  if (!weapon) {
    return;
  }

  elements.weaponPanel.querySelectorAll("button").forEach((button) => {
    button.disabled = true;
  });
  elements.weaponPanel.hidden = true;
  elements.storyContinue.hidden = true;
  elements.storyPanel.classList.add("attacking", weaponId);
  elements.storyProjectile.src = weapon.projectile;
  elements.storyProjectile.hidden = false;
  elements.storyProjectile.classList.remove("fly");
  clearStoryTimers();
  playSound(sounds.missileWhoosh);

  window.requestAnimationFrame(() => {
    elements.storyProjectile.classList.add("fly");
  });

  game.storyImpactTimer = window.setTimeout(() => {
    elements.storyCastle.src = weapon.damagedCastle;
    game.castleState = weapon.damagedCastle;
    elements.storyCastle.classList.remove("impact");
    void elements.storyCastle.offsetWidth;
    elements.storyCastle.classList.add("impact");
    playSound(sounds.castleExplosion);
    elements.storyPanel.classList.remove("attacking");
    elements.storyPanel.classList.add("resolved");
    elements.storyProjectile.hidden = true;
    elements.storyWizard.hidden = !transition.final;
    elements.storyContinue.querySelector("strong").textContent = transition.final ? "Finalizar" : "Continuar";
    if (transition.final) {
      playSound(sounds.wizardCry);
      game.storyContinueTimer = window.setTimeout(() => {
        stopSound(sounds.wizardCry);
        elements.storyContinue.hidden = false;
      }, 13200);
    } else {
      elements.storyContinue.hidden = false;
    }
  }, 1450);
}

function clearStoryTimers() {
  stopSound(sounds.wizardCry);

  if (game.storyImpactTimer) {
    window.clearTimeout(game.storyImpactTimer);
    game.storyImpactTimer = null;
  }

  if (game.storyContinueTimer) {
    window.clearTimeout(game.storyContinueTimer);
    game.storyContinueTimer = null;
  }
}

function finishStoryInterlude() {
  game.resolvedStoryPhases.add(game.phase);
  game.inStory = false;
  hideStoryInterlude();
  startRound();
}

function playSound(sound) {
  sound.currentTime = 0;
  sound.play().catch(() => {});
}

function stopSound(sound) {
  sound.pause();
  sound.currentTime = 0;
}

function setPlayVisible(visible) {
  elements.playButton.hidden = !visible;
  elements.repeatNoteButton.hidden = visible || !game.acceptingInput || !game.activeNote;
  elements.staffCard.classList.toggle("waiting", visible && !game.started);
  elements.staffCard.classList.toggle("paused", visible && game.started && !game.finished);
  elements.staffCard.classList.toggle("finished", visible && game.finished);
  elements.staffCard.classList.toggle("has-scene-image", visible && (!game.started || game.finished));

  if (visible && (!game.started || game.finished)) {
    elements.missionImage.src = game.finished ? "assets/story/scenes/ending-victory.png" : "assets/story/scenes/intro-mission.png";
    elements.missionImage.alt = game.finished ? "Vitória: o castelo do bruxo foi destruído" : "Missão: destruir o castelo do bruxo";
    elements.missionImage.hidden = false;
  } else {
    elements.missionImage.hidden = true;
  }

  if (!visible) {
    return;
  }

  const icon = elements.playButton.querySelector(".play-icon");
  const text = elements.playButton.querySelector(".play-text");
  const label = !game.started ? "Começar" : game.finished ? "Recomeçar" : "Próxima";
  const iconText = !game.started ? "♪" : game.finished ? "↺" : "→";

  icon.textContent = iconText;
  text.textContent = label;
  elements.playButton.setAttribute("aria-label", label);
  elements.playButton.title = label;
}

function handlePlayRequest() {
  if (!game.started || game.finished) {
    resetGame();
    return;
  }

  if (game.roundState === "correct") {
    startRound();
    return;
  }

  if (game.roundState === "wrong") {
    retryCurrentStep();
  }
}

elements.playButton.addEventListener("click", handlePlayRequest);
elements.repeatNoteButton.addEventListener("click", speakActiveNote);
elements.staff.addEventListener("click", handleStaffTap);
elements.staff.addEventListener("keydown", handleStaffKeydown);
elements.weaponPanel.addEventListener("click", (event) => {
  const button = event.target.closest("[data-weapon]");

  if (button) {
    runStoryAttack(button.dataset.weapon);
  }
});
elements.storyContinue.addEventListener("click", finishStoryInterlude);
elements.phaseTrack.addEventListener("click", (event) => {
  const button = event.target.closest("[data-phase]");

  if (button) {
    jumpToPhase(Number(button.dataset.phase));
  }
});

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  elements.installButton.hidden = false;
});

window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  elements.installButton.hidden = true;
});

elements.installButton.addEventListener("click", async () => {
  if (!deferredInstallPrompt) {
    window.alert("Se o botão nativo não aparecer, abra o menu do navegador e escolha Adicionar à tela inicial ou Instalar app.");
    return;
  }

  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  elements.installButton.hidden = true;
});

createStaff();
createProgressTrack();
updateHud();
setPlayVisible(true);
