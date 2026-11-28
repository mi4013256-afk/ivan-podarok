(() => {
  const SITE_CONFIG = window.SITE_CONFIG;
  const { hydrateIcons, renderIcon } = window.IvanQuestIcons;
  const sound = window.IvanQuestSound;
  const { LootCatcherGame, formatClock } = window.IvanQuestGame;

  const OPTION_KEYS = ["A", "B", "C", "D"];

  function getDurationFromQuery() {
    const params = new URLSearchParams(window.location.search);
    const raw = Number(params.get("t"));
    if (Number.isFinite(raw) && raw >= 5 && raw <= 600) {
      return Math.round(raw);
    }
    return SITE_CONFIG.gameDurationSeconds;
  }

  const state = {
    screen: "intro",
    questionIndex: 0,
    quizCorrect: 0,
    answered: false,
    gameDuration: getDurationFromQuery(),
    gameResult: { score: 0, maxCombo: 1 },
  };

  const els = {
    headerTicketId: document.getElementById("header-ticket-id"),
    headerBrandTitle: document.getElementById("header-brand-title"),
    headerStepLabel: document.getElementById("header-step-label"),
    soundToggle: document.getElementById("sound-toggle"),

    introSerial: document.getElementById("intro-serial"),
    introRecipient: document.getElementById("intro-recipient"),
    introTitle: document.getElementById("intro-title"),
    introSubtitle: document.getElementById("intro-subtitle"),
    introQCount: document.getElementById("intro-q-count"),
    introGameTime: document.getElementById("intro-game-time"),
    btnStartQuiz: document.getElementById("btn-start-quiz"),

    quizCounter: document.getElementById("quiz-counter"),
    quizScorePill: document.getElementById("quiz-score-pill"),
    quizProgressTrack: document.getElementById("quiz-progress-track"),
    quizProgressFill: document.getElementById("quiz-progress-fill"),
    quizContext: document.getElementById("quiz-context"),
    quizQuestion: document.getElementById("quiz-question"),

    quizAudioWrap: document.getElementById("quiz-audio-wrap"),
    quizAudioEl: document.getElementById("quiz-audio-el"),
    audioPlayBtn: document.getElementById("audio-play-btn"),
    audioPlayIcon: document.getElementById("audio-play-icon"),
    audioTime: document.getElementById("audio-time"),
    audioEq: document.getElementById("audio-eq"),
    audioSeek: document.getElementById("audio-seek"),

    quizPhotoWrap: document.getElementById("quiz-photo-wrap"),
    quizPhotoBtn: document.getElementById("quiz-photo-btn"),
    quizPhotoImg: document.getElementById("quiz-photo-img"),
    photoLightbox: document.getElementById("photo-lightbox"),
    lightboxImg: document.getElementById("lightbox-img"),
    lightboxClose: document.getElementById("lightbox-close"),

    quizOptions: document.getElementById("quiz-options"),
    quizFeedback: document.getElementById("quiz-feedback"),
    quizFeedbackIcon: document.getElementById("quiz-feedback-icon"),
    quizFeedbackVerdict: document.getElementById("quiz-feedback-verdict"),
    quizFeedbackNote: document.getElementById("quiz-feedback-note"),
    btnNextQuestion: document.getElementById("btn-next-question"),
    btnNextLabel: document.getElementById("btn-next-label"),

    briefingQuizResult: document.getElementById("briefing-quiz-result"),
    briefingDurationText: document.getElementById("briefing-duration-text"),
    btnStartGame: document.getElementById("btn-start-game"),

    gameCanvas: document.getElementById("game-canvas"),
    gameTimer: document.getElementById("game-timer"),
    gameWave: document.getElementById("game-wave"),
    gameScore: document.getElementById("game-score"),
    gameCombo: document.getElementById("game-combo"),
    gameWaveName: document.getElementById("game-wave-name"),

    resultRankTitle: document.getElementById("result-rank-title"),
    resultRankDesc: document.getElementById("result-rank-desc"),
    resultQuizScore: document.getElementById("result-quiz-score"),
    resultGameScore: document.getElementById("result-game-score"),
    resultMaxCombo: document.getElementById("result-max-combo"),
    resultFinalClue: document.getElementById("result-final-clue"),
    btnReplayGame: document.getElementById("btn-replay-game"),
    btnRestartAll: document.getElementById("btn-restart-all"),
  };

  let activeGame = null;

  function showScreen(name) {
    state.screen = name;
    stopVoiceAudio();
    const screens = document.querySelectorAll(".screen");
    for (const s of screens) {
      const isTarget = s.dataset.screen === name;
      s.hidden = !isTarget;
      s.classList.toggle("is-active", isTarget);
    }

    const labels = {
      intro: "Старт",
      quiz: "Этап 1",
      briefing: "Этап 2",
      game: "Игра",
      result: "Финал",
    };
    els.headerStepLabel.textContent = labels[name] || "";
  }

  function updateSoundIcon() {
    const icon = sound.enabled ? "volume-2" : "volume-x";
    els.soundToggle.innerHTML = renderIcon(icon, 18);
    els.soundToggle.setAttribute("aria-pressed", String(sound.enabled));
  }

  function stopVoiceAudio() {
    const audio = els.quizAudioEl;
    if (!audio.paused) {
      audio.pause();
    }
    audio.currentTime = 0;
    els.audioEq.classList.remove("is-playing");
    els.audioPlayIcon.innerHTML = renderIcon("play", 18);
    els.audioSeek.value = "0";
  }

  function updateAudioUi() {
    const audio = els.quizAudioEl;
    const total = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 30;
    const current = audio.currentTime || 0;
    els.audioTime.textContent = `${formatClock(Math.floor(current))} / ${formatClock(Math.round(total))}`;
    els.audioSeek.value = String(Math.min(100, Math.round((current / total) * 100)));
  }

  function initStaticCopy() {
    els.headerTicketId.textContent = SITE_CONFIG.ticketNumber;
    els.headerBrandTitle.textContent = SITE_CONFIG.brandTitle;
    els.introSerial.textContent = SITE_CONFIG.serial;
    els.introRecipient.textContent = SITE_CONFIG.recipientTag;
    els.introTitle.textContent = SITE_CONFIG.intro.title;
    els.introSubtitle.textContent = SITE_CONFIG.intro.subtitle;
    els.introQCount.textContent = `${SITE_CONFIG.questions.length} шт`;
    els.introGameTime.textContent = formatClock(state.gameDuration);
    els.briefingDurationText.textContent = formatClock(state.gameDuration);
    els.resultFinalClue.textContent = SITE_CONFIG.finalClue;
    els.lightboxClose.innerHTML = renderIcon("x", 20);
  }

  function renderQuestion() {
    const total = SITE_CONFIG.questions.length;
    const q = SITE_CONFIG.questions[state.questionIndex];
    state.answered = false;

    const numStr = String(state.questionIndex + 1).padStart(2, "0");
    const totalStr = String(total).padStart(2, "0");
    els.quizCounter.textContent = `Вопрос ${numStr} / ${totalStr}`;
    els.quizScorePill.textContent = `Верно: ${state.quizCorrect}`;

    const pct = Math.round((state.questionIndex / total) * 100);
    els.quizProgressTrack.setAttribute("aria-valuenow", String(pct));
    els.quizProgressFill.style.width = `${pct}%`;

    els.quizContext.textContent = q.context;
    els.quizQuestion.textContent = q.question;

    // Audio attachment
    stopVoiceAudio();
    if (q.audio) {
      els.quizAudioEl.src = q.audio;
      els.quizAudioWrap.hidden = false;
      els.audioTime.textContent = "00:00 / 00:30";
    } else {
      els.quizAudioEl.removeAttribute("src");
      els.quizAudioWrap.hidden = true;
    }

    // Photo attachment
    if (q.image) {
      els.quizPhotoImg.src = q.image;
      els.quizPhotoImg.alt = q.imageAlt || "Фото к вопросу";
      els.lightboxImg.src = q.image;
      els.lightboxImg.alt = q.imageAlt || "Фото к вопросу";
      els.quizPhotoWrap.hidden = false;
    } else {
      els.quizPhotoWrap.hidden = true;
      els.quizPhotoImg.removeAttribute("src");
    }

    els.quizFeedback.hidden = true;
    els.quizFeedback.classList.remove("is-correct", "is-wrong");

    els.quizOptions.innerHTML = "";
    q.options.forEach((optText, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";
      btn.style.setProperty("--opt-i", String(idx));
      btn.dataset.index = String(idx);
      btn.innerHTML = `<span class="option-key mono">${OPTION_KEYS[idx]}</span><span class="option-text">${optText}</span>`;
      btn.addEventListener("click", () => handleAnswer(idx));
      els.quizOptions.appendChild(btn);
    });

    els.btnNextLabel.textContent =
      state.questionIndex === total - 1 ? "Перейти к финалу" : "Следующий вопрос";
  }

  function handleAnswer(selectedIndex) {
    if (state.answered) return;
    state.answered = true;

    const q = SITE_CONFIG.questions[state.questionIndex];
    const isCorrect = selectedIndex === q.correctIndex;
    if (isCorrect) {
      state.quizCorrect += 1;
      sound.correct();
    } else {
      sound.wrong();
    }

    els.quizScorePill.textContent = `Верно: ${state.quizCorrect}`;
    const total = SITE_CONFIG.questions.length;
    const pct = Math.round(((state.questionIndex + 1) / total) * 100);
    els.quizProgressTrack.setAttribute("aria-valuenow", String(pct));
    els.quizProgressFill.style.width = `${pct}%`;

    const buttons = els.quizOptions.querySelectorAll(".option-btn");
    buttons.forEach((btn, idx) => {
      btn.disabled = true;
      if (idx === q.correctIndex) {
        btn.classList.add("is-correct");
      } else if (idx === selectedIndex && !isCorrect) {
        btn.classList.add("is-wrong");
      } else {
        btn.classList.add("is-dimmed");
      }
    });

    els.quizFeedback.classList.add(isCorrect ? "is-correct" : "is-wrong");
    els.quizFeedbackIcon.innerHTML = renderIcon(isCorrect ? "check-circle-2" : "x-circle", 18);
    els.quizFeedbackVerdict.textContent = isCorrect ? "В точку" : "Мимо";
    els.quizFeedbackNote.textContent = isCorrect ? q.rightNote : q.wrongNote;
    els.quizFeedback.hidden = false;
  }

  function advanceQuiz() {
    sound.click();
    stopVoiceAudio();
    if (state.questionIndex < SITE_CONFIG.questions.length - 1) {
      state.questionIndex += 1;
      renderQuestion();
    } else {
      els.briefingQuizResult.textContent = `Вопросы: ${state.quizCorrect} / ${SITE_CONFIG.questions.length}`;
      showScreen("briefing");
    }
  }

  function launchMiniGame() {
    sound.click();
    showScreen("game");

    if (activeGame) {
      activeGame.stop();
    }

    activeGame = new LootCatcherGame({
      canvas: els.gameCanvas,
      durationSeconds: state.gameDuration,
      sound,
      onHudUpdate: ({ timeFormatted, score, combo, waveNumber, totalWaves, waveName, magnetActive }) => {
        els.gameTimer.textContent = timeFormatted;
        els.gameScore.textContent = String(score);
        els.gameWave.textContent = `${waveNumber} / ${totalWaves}`;
        els.gameCombo.textContent = magnetActive ? `Серия x${combo} · Магнит` : `Серия x${combo}`;
        els.gameWaveName.textContent = waveName;
      },
      onComplete: (result) => {
        state.gameResult = result;
        showResultScreen();
      },
    });

    activeGame.start();
  }

  function showResultScreen() {
    const { score, maxCombo } = state.gameResult;
    const rank =
      SITE_CONFIG.ranks.find((r) => score >= r.minScore) ||
      SITE_CONFIG.ranks[SITE_CONFIG.ranks.length - 1];

    els.resultRankTitle.textContent = rank.title;
    els.resultRankDesc.textContent = rank.description;
    els.resultQuizScore.textContent = `${state.quizCorrect} / ${SITE_CONFIG.questions.length}`;
    els.resultGameScore.textContent = String(score);
    els.resultMaxCombo.textContent = `x${maxCombo}`;

    showScreen("result");
  }

  function bindAudioEvents() {
    const audio = els.quizAudioEl;
    els.audioPlayIcon.innerHTML = renderIcon("play", 18);

    els.audioPlayBtn.addEventListener("click", () => {
      if (audio.paused) {
        audio.play().catch(() => {});
      } else {
        audio.pause();
      }
    });

    audio.addEventListener("play", () => {
      els.audioEq.classList.add("is-playing");
      els.audioPlayIcon.innerHTML = renderIcon("pause", 18);
    });

    audio.addEventListener("pause", () => {
      els.audioEq.classList.remove("is-playing");
      els.audioPlayIcon.innerHTML = renderIcon("play", 18);
    });

    audio.addEventListener("ended", () => {
      els.audioEq.classList.remove("is-playing");
      els.audioPlayIcon.innerHTML = renderIcon("play", 18);
      audio.currentTime = 0;
      updateAudioUi();
    });

    audio.addEventListener("timeupdate", updateAudioUi);
    audio.addEventListener("loadedmetadata", updateAudioUi);

    els.audioSeek.addEventListener("input", () => {
      const total = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 30;
      audio.currentTime = (Number(els.audioSeek.value) / 100) * total;
      updateAudioUi();
    });
  }

  function bindEvents() {
    els.soundToggle.addEventListener("click", () => {
      sound.toggle();
      updateSoundIcon();
      if (sound.enabled) sound.click();
    });

    els.btnStartQuiz.addEventListener("click", () => {
      sound.click();
      state.questionIndex = 0;
      state.quizCorrect = 0;
      renderQuestion();
      showScreen("quiz");
    });

    els.btnNextQuestion.addEventListener("click", advanceQuiz);
    els.btnStartGame.addEventListener("click", launchMiniGame);
    els.btnReplayGame.addEventListener("click", launchMiniGame);

    els.btnRestartAll.addEventListener("click", () => {
      sound.click();
      if (activeGame) activeGame.stop();
      state.questionIndex = 0;
      state.quizCorrect = 0;
      showScreen("intro");
    });

    els.quizPhotoBtn.addEventListener("click", () => {
      els.photoLightbox.hidden = false;
    });

    els.lightboxClose.addEventListener("click", () => {
      els.photoLightbox.hidden = true;
    });

    els.photoLightbox.addEventListener("click", (e) => {
      if (e.target === els.photoLightbox) {
        els.photoLightbox.hidden = true;
      }
    });

    window.addEventListener("keydown", (e) => {
      if (!els.photoLightbox.hidden && e.key === "Escape") {
        els.photoLightbox.hidden = true;
        return;
      }
      if (state.screen !== "quiz") return;
      if (!state.answered && ["1", "2", "3", "4"].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (idx < SITE_CONFIG.questions[state.questionIndex].options.length) {
          handleAnswer(idx);
        }
      } else if (state.answered && e.key === "Enter") {
        advanceQuiz();
      }
    });
  }

  hydrateIcons();
  updateSoundIcon();
  initStaticCopy();
  bindAudioEvents();
  bindEvents();
  showScreen("intro");
})();
