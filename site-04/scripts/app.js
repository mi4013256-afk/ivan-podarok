(() => {
  const SITE_CONFIG = window.SITE_CONFIG;
  const { hydrateIcons, renderIcon } = window.IvanQuestIcons;
  const sound = window.IvanQuestSound;

  const OPTION_KEYS = ["A", "B", "C", "D"];

  function formatClock(totalSeconds) {
    const clamped = Math.max(0, Math.floor(totalSeconds));
    const mins = Math.floor(clamped / 60);
    const secs = clamped % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  const state = {
    screen: "intro",
    questionIndex: 0,
    quizCorrect: 0,
    answered: false,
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
    audioLabel: document.getElementById("audio-label"),
    audioTime: document.getElementById("audio-time"),
    audioEq: document.getElementById("audio-eq"),
    audioSeek: document.getElementById("audio-seek"),

    quizVideoWrap: document.getElementById("quiz-video-wrap"),
    quizVideoEl: document.getElementById("quiz-video-el"),
    videoLabel: document.getElementById("video-label"),
    videoReplayBtn: document.getElementById("video-replay-btn"),

    quizOptions: document.getElementById("quiz-options"),
    quizFeedback: document.getElementById("quiz-feedback"),
    quizFeedbackIcon: document.getElementById("quiz-feedback-icon"),
    quizFeedbackVerdict: document.getElementById("quiz-feedback-verdict"),
    quizFeedbackNote: document.getElementById("quiz-feedback-note"),
    btnNextQuestion: document.getElementById("btn-next-question"),
    btnNextLabel: document.getElementById("btn-next-label"),

    resultRankTitle: document.getElementById("result-rank-title"),
    resultRankDesc: document.getElementById("result-rank-desc"),
    resultQuizScore: document.getElementById("result-quiz-score"),
    resultAccuracy: document.getElementById("result-accuracy"),
    resultFinalClue: document.getElementById("result-final-clue"),
    btnRestartAll: document.getElementById("btn-restart-all"),
  };

  function stopMedia() {
    const a = els.quizAudioEl;
    if (!a.paused) a.pause();
    a.currentTime = 0;
    els.audioEq.classList.remove("is-playing");
    els.audioPlayIcon.innerHTML = renderIcon("play", 18);
    els.audioSeek.value = "0";

    const v = els.quizVideoEl;
    if (!v.paused) v.pause();
    v.currentTime = 0;
  }

  function updateAudioUi() {
    const audio = els.quizAudioEl;
    const total = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 1.5;
    const current = audio.currentTime || 0;
    els.audioTime.textContent = `${formatClock(current)} / ${formatClock(Math.ceil(total))}`;
    els.audioSeek.value = String(Math.min(100, Math.round((current / total) * 100)));
  }

  function showScreen(name) {
    state.screen = name;
    stopMedia();
    const screens = document.querySelectorAll(".screen");
    for (const s of screens) {
      const isTarget = s.dataset.screen === name;
      s.hidden = !isTarget;
      s.classList.toggle("is-active", isTarget);
    }

    const labels = {
      intro: "Старт",
      quiz: "Вопросы",
      result: "Финал",
    };
    els.headerStepLabel.textContent = labels[name] || "";
  }

  function updateSoundIcon() {
    const icon = sound.enabled ? "volume-2" : "volume-x";
    els.soundToggle.innerHTML = renderIcon(icon, 18);
    els.soundToggle.setAttribute("aria-pressed", String(sound.enabled));
  }

  function initStaticCopy() {
    els.headerTicketId.textContent = SITE_CONFIG.ticketNumber;
    els.headerBrandTitle.textContent = SITE_CONFIG.brandTitle;
    els.introSerial.textContent = SITE_CONFIG.serial;
    els.introRecipient.textContent = SITE_CONFIG.recipientTag;
    els.introTitle.textContent = SITE_CONFIG.intro.title;
    els.introSubtitle.textContent = SITE_CONFIG.intro.subtitle;
    els.introQCount.textContent = `${SITE_CONFIG.questions.length} шт`;
    els.resultFinalClue.textContent = SITE_CONFIG.finalClue;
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

    stopMedia();

    if (q.audio) {
      els.quizAudioEl.src = q.audio;
      els.audioLabel.textContent = q.audioLabel || "Голосовое";
      els.audioTime.textContent = `00:00 / ${q.audioDurationLabel || "00:02"}`;
      els.quizAudioWrap.hidden = false;
    } else {
      els.quizAudioEl.removeAttribute("src");
      els.quizAudioWrap.hidden = true;
    }

    if (q.video) {
      els.quizVideoEl.src = q.video;
      els.videoLabel.textContent = q.videoLabel || "Видео";
      els.quizVideoWrap.hidden = false;
    } else {
      els.quizVideoEl.removeAttribute("src");
      els.quizVideoWrap.hidden = true;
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
      state.questionIndex === total - 1 ? "Открыть подсказку" : "Следующий вопрос";
  }

  function handleAnswer(selectedIndex) {
    if (state.answered) return;
    state.answered = true;

    const q = SITE_CONFIG.questions[state.questionIndex];
    const isAllCorrect = Boolean(q.allCorrect);
    const isCorrect = isAllCorrect || selectedIndex === q.correctIndex;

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
      if (isAllCorrect || idx === q.correctIndex) {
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
    stopMedia();
    if (state.questionIndex < SITE_CONFIG.questions.length - 1) {
      state.questionIndex += 1;
      renderQuestion();
    } else {
      sound.finish();
      showResultScreen();
    }
  }

  function showResultScreen() {
    const total = SITE_CONFIG.questions.length;
    const rank =
      SITE_CONFIG.ranks.find((r) => state.quizCorrect >= r.minScore) ||
      SITE_CONFIG.ranks[SITE_CONFIG.ranks.length - 1];

    const accuracy = Math.round((state.quizCorrect / total) * 100);
    els.resultRankTitle.textContent = rank.title;
    els.resultRankDesc.textContent = rank.description;
    els.resultQuizScore.textContent = `${state.quizCorrect} / ${total}`;
    els.resultAccuracy.textContent = `${accuracy}%`;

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
      const total = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 1.5;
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

    els.videoReplayBtn.addEventListener("click", () => {
      const v = els.quizVideoEl;
      v.currentTime = 0;
      v.play().catch(() => {});
    });

    els.btnNextQuestion.addEventListener("click", advanceQuiz);

    els.btnRestartAll.addEventListener("click", () => {
      sound.click();
      state.questionIndex = 0;
      state.quizCorrect = 0;
      showScreen("intro");
    });

    window.addEventListener("keydown", (e) => {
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
