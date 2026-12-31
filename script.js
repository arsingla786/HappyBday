(() => {
  const cakeScene = document.getElementById("cakeScene");
  const celebrateScene = document.getElementById("celebrateScene");
  const candles = Array.from(document.querySelectorAll(".candle"));
  const candlesCounter = document.getElementById("candlesCounter");
  const ambientGlow = document.getElementById("ambientGlow");
  const micBtn = document.getElementById("micBtn");
  const micBtnText = document.getElementById("micBtnText");
  const micStatus = document.getElementById("micStatus");
  const mailboxSection = document.getElementById("mailboxSection");
  const mailboxBtn = document.getElementById("mailboxBtn");
  const mailboxTapHint = document.getElementById("mailboxTapHint");
  const mailboxBubble = document.getElementById("mailboxBubble");
  const letterModal = document.getElementById("letterModal");
  const envelopeStage = document.getElementById("envelopeStage");
  const letterBackdrop = document.getElementById("letterBackdrop");
  const letterCloseBtn = document.getElementById("letterCloseBtn");
  const balloonsLayer = document.getElementById("balloonsLayer");
  const bgSparkles = document.getElementById("bgSparkles");
  const bgHearts = document.getElementById("bgHearts");
  const confettiCanvas = document.getElementById("confettiCanvas");
  const ctx = confettiCanvas.getContext("2d");

  const TOTAL_CANDLES = candles.length;
  let remaining = TOTAL_CANDLES;
  let celebrationStarted = false;

  // Web Audio state
  let audioCtx = null;
  let micStream = null;
  let analyser = null;
  let micRaf = null;
  let isListening = false;
  let lastBlowTime = 0;

  // Balloon & confetti state
  let balloonTimeouts = [];
  let celebrationRevealTimeout = null;
  let activeTuneNodes = [];
  let tuneLoopTimeout = null;
  let confettiPieces = [];
  let confettiRaf = null;

  const BALLOON_COLORS = [
    "#ff6b9e",
    "#c8a2ff",
    "#8ce9c0",
    "#ffd166",
    "#8ad8ff",
    "#ffb694",
    "#ff9ebb"
  ];

  function ensureAudioContext() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
  }

  function playWhooshSound() {
    ensureAudioContext();
    if (!audioCtx) return;

    const now = audioCtx.currentTime;
    // Soft magical sparkle chime that rises gently with each candle
    const baseFreq = 587.33 + (TOTAL_CANDLES - remaining) * 65;

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, now + 0.14);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  function playPopSound() {
    ensureAudioContext();
    if (!audioCtx) return;

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(420, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(120, audioCtx.currentTime + 0.09);

    gain.gain.setValueAtTime(0.22, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.09);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.1);
  }

  function stopHappyBirthdayTune() {
    if (tuneLoopTimeout) {
      clearTimeout(tuneLoopTimeout);
      tuneLoopTimeout = null;
    }
    activeTuneNodes.forEach((osc) => {
      try {
        osc.stop();
      } catch {
        // already stopped
      }
    });
    activeTuneNodes = [];
  }

  function playCelebrationChime() {
    ensureAudioContext();
    if (!audioCtx) return;
    stopHappyBirthdayTune();

    // "Happy Birthday to You" melody in C major (freq in Hz, duration in seconds)
    const melody = [
      // Happy birthday to you
      [392.00, 0.26], [392.00, 0.24], [440.00, 0.48], [392.00, 0.48], [523.25, 0.48], [493.88, 0.90],
      // Happy birthday to you
      [392.00, 0.26], [392.00, 0.24], [440.00, 0.48], [392.00, 0.48], [587.33, 0.48], [523.25, 0.90],
      // Happy birthday dear Khushi
      [392.00, 0.26], [392.00, 0.24], [783.99, 0.48], [659.25, 0.48], [523.25, 0.48], [493.88, 0.48], [440.00, 0.78],
      // Happy birthday to you
      [698.46, 0.26], [698.46, 0.24], [659.25, 0.48], [523.25, 0.48], [587.33, 0.48], [523.25, 1.05]
    ];

    const startTime = audioCtx.currentTime + 0.05;
    let cursor = startTime;
    melody.forEach(([freq, dur]) => {
      const osc = audioCtx.createOscillator();
      const overtone = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, cursor);

      overtone.type = "triangle";
      overtone.frequency.setValueAtTime(freq * 2, cursor);

      const overtoneGain = audioCtx.createGain();
      overtoneGain.gain.setValueAtTime(0.03, cursor);

      gain.gain.setValueAtTime(0.001, cursor);
      gain.gain.linearRampToValueAtTime(0.16, cursor + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, cursor + dur * 0.95);

      osc.connect(gain);
      overtone.connect(overtoneGain);
      overtoneGain.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start(cursor);
      overtone.start(cursor);
      osc.stop(cursor + dur);
      overtone.stop(cursor + dur);

      activeTuneNodes.push(osc, overtone);
      cursor += dur;
    });

    const totalMs = (cursor - startTime) * 1000;
    tuneLoopTimeout = setTimeout(() => {
      if (celebrationStarted) {
        playCelebrationChime();
      }
    }, totalMs + 600);
  }

  // Ambient sparkles & floating hearts
  function initSparkles() {
    for (let i = 0; i < 20; i++) {
      const dot = document.createElement("span");
      dot.className = "sparkle-dot";
      const size = 6 + Math.random() * 10;
      dot.style.width = `${size}px`;
      dot.style.height = `${size}px`;
      dot.style.left = `${Math.random() * 100}%`;
      dot.style.top = `${Math.random() * 100}%`;
      dot.style.setProperty("--dur", `${2.8 + Math.random() * 3.5}s`);
      dot.style.animationDelay = `${Math.random() * 3}s`;
      bgSparkles.appendChild(dot);
    }
  }

  function initHearts() {
    if (!bgHearts) return;
    const heartChars = ["💗", "💖", "🌸", "✨"];
    for (let i = 0; i < 10; i++) {
      const heart = document.createElement("span");
      heart.className = "floating-heart";
      heart.textContent = heartChars[i % heartChars.length];
      heart.style.left = `${6 + Math.random() * 88}%`;
      heart.style.setProperty("--h-size", `${12 + Math.random() * 8}px`);
      heart.style.setProperty("--h-dur", `${8 + Math.random() * 6}s`);
      heart.style.setProperty("--h-sway", `${(Math.random() - 0.5) * 32}px`);
      heart.style.animationDelay = `${Math.random() * 8}s`;
      bgHearts.appendChild(heart);
    }
  }

  function triggerHaptic(el) {
    if (navigator.vibrate) {
      navigator.vibrate(12);
    }
    if (el) {
      el.classList.add("is-tapped");
      setTimeout(() => el.classList.remove("is-tapped"), 160);
    }
  }

  function updateCounter() {
    ambientGlow.style.opacity = String(remaining / TOTAL_CANDLES);
    if (!candlesCounter) return;
    if (remaining > 0) {
      candlesCounter.textContent = `Tap each flame (or use your mic) • ${remaining} left`;
    } else {
      candlesCounter.textContent = "Yay! All candles blown out! ✨";
    }
  }

  function blowOutCandle(candle) {
    if (candle.classList.contains("is-out") || celebrationStarted) return;
    candle.classList.add("is-out");
    remaining -= 1;
    playWhooshSound();
    updateCounter();

    if (remaining === 0) {
      startCelebration();
    }
  }

  function blowNextLitCandle() {
    const lit = candles.find((c) => !c.classList.contains("is-out"));
    if (lit) blowOutCandle(lit);
  }

  // Mic blowing detection
  function stopMic() {
    isListening = false;
    if (micRaf) {
      cancelAnimationFrame(micRaf);
      micRaf = null;
    }
    if (micStream) {
      micStream.getTracks().forEach((t) => t.stop());
      micStream = null;
    }
    micBtn.classList.remove("is-listening");
    micBtnText.textContent = "Blow into Mic";
  }

  async function toggleMic() {
    if (isListening) {
      stopMic();
      micStatus.textContent = "Mic paused — tap any candle!";
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      micStatus.textContent = "Mic not supported here — tap the candles!";
      return;
    }

    try {
      ensureAudioContext();
      if (audioCtx && audioCtx.state === "suspended") {
        await audioCtx.resume();
      }
      try {
        micStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: true
          }
        });
      } catch {
        micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }
      const source = audioCtx.createMediaStreamSource(micStream);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.35;
      source.connect(analyser);

      isListening = true;
      micBtn.classList.add("is-listening");
      micBtnText.textContent = "Listening... Blow!";
      micStatus.textContent = "Blow gently toward your phone's mic 🌬️";

      const freqData = new Uint8Array(analyser.frequencyBinCount);
      const timeData = new Uint8Array(analyser.fftSize);
      let consecutiveBlowFrames = 0;
      let calibrationFrames = 0;
      let baselineSum = 0;
      let baseline = 14;

      const detectBlow = () => {
        if (!isListening || celebrationStarted) return;
        analyser.getByteFrequencyData(freqData);
        analyser.getByteTimeDomainData(timeData);

        let lowSum = 0;
        for (let i = 1; i <= 18; i++) {
          lowSum += freqData[i];
        }
        const lowAvg = lowSum / 18;

        let peak = 0;
        for (let i = 0; i < timeData.length; i++) {
          const d = Math.abs(timeData[i] - 128);
          if (d > peak) peak = d;
        }

        // Quick 10-frame (~160ms) room-noise baseline, capped so early blowing never locks out
        if (calibrationFrames < 10) {
          baselineSum += lowAvg;
          calibrationFrames += 1;
          baseline = Math.min(24, baselineSum / calibrationFrames);
          micRaf = requestAnimationFrame(detectBlow);
          return;
        }

        const isAirBlow = lowAvg > Math.max(30, baseline + 14) || peak > 18;
        if (isAirBlow) {
          consecutiveBlowFrames += 1;
        } else {
          consecutiveBlowFrames = 0;
        }

        const now = performance.now();
        if (consecutiveBlowFrames >= 2 && now - lastBlowTime > 300) {
          lastBlowTime = now;
          consecutiveBlowFrames = 0;
          blowNextLitCandle();
        }
        micRaf = requestAnimationFrame(detectBlow);
      };
      detectBlow();
    } catch {
      micStatus.textContent = "Mic permission needed — you can tap the candles instead!";
    }
  }

  // Confetti system
  function resizeCanvas() {
    confettiCanvas.width = window.innerWidth * window.devicePixelRatio;
    confettiCanvas.height = window.innerHeight * window.devicePixelRatio;
    ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
  }

  function launchConfetti(count = 110, originX = window.innerWidth / 2, originY = window.innerHeight * 0.45) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 8;
      confettiPieces.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 4,
        size: 6 + Math.random() * 6,
        color: BALLOON_COLORS[Math.floor(Math.random() * BALLOON_COLORS.length)],
        rot: Math.random() * 360,
        vRot: (Math.random() - 0.5) * 12,
        life: 1
      });
    }

    if (!confettiRaf) {
      const tick = () => {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        confettiPieces = confettiPieces.filter((p) => p.y < window.innerHeight + 30 && p.life > 0.02);

        confettiPieces.forEach((p) => {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.22; // gravity
          p.vx *= 0.99;
          p.rot += p.vRot;
          p.life -= 0.006;

          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rot * Math.PI) / 180);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size * 0.55);
          ctx.restore();
        });

        if (confettiPieces.length > 0) {
          confettiRaf = requestAnimationFrame(tick);
        } else {
          ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
          confettiRaf = null;
        }
      };
      confettiRaf = requestAnimationFrame(tick);
    }
  }

  // Balloons spawner
  function spawnBalloon() {
    const balloon = document.createElement("div");
    balloon.className = "balloon";

    const color = BALLOON_COLORS[Math.floor(Math.random() * BALLOON_COLORS.length)];
    const size = 56 + Math.random() * 40;
    const left = -6 + Math.random() * 98;
    const duration = 3.2 + Math.random() * 1.6;

    balloon.style.left = `${left}%`;
    balloon.style.setProperty("--b-color", color);
    balloon.style.setProperty("--size", `${size}px`);
    balloon.style.setProperty("--float-dur", `${duration}s`);
    balloon.style.setProperty("--sway-x", `${(Math.random() - 0.5) * 44}px`);
    balloon.style.setProperty("--sway-start", `${(Math.random() - 0.5) * 10}deg`);
    balloon.style.setProperty("--sway-mid", `${(Math.random() - 0.5) * 14}deg`);
    balloon.style.setProperty("--sway-end", `${(Math.random() - 0.5) * 10}deg`);

    const string = document.createElement("span");
    string.className = "balloon-string";
    balloon.appendChild(string);

    balloon.addEventListener("animationend", (e) => {
      if (e.animationName === "floatUp") {
        balloon.remove();
      }
    });

    balloonsLayer.appendChild(balloon);
  }

  function startBalloons() {
    // Single dense wave of balloons covering the whole screen once
    for (let i = 0; i < 42; i++) {
      const id = setTimeout(spawnBalloon, i * 45);
      balloonTimeouts.push(id);
    }
  }

  function stopBalloons() {
    balloonTimeouts.forEach((id) => clearTimeout(id));
    balloonTimeouts = [];
    balloonsLayer.innerHTML = "";
  }

  function startCelebration() {
    celebrationStarted = true;
    stopMic();

    setTimeout(() => {
      cakeScene.classList.add("is-leaving");
      playCelebrationChime();
      launchConfetti(120);
      startBalloons();

      setTimeout(() => {
        cakeScene.hidden = true;
        cakeScene.classList.remove("is-leaving");
      }, 420);

      // Reveal the wish + dancing bears right after the balloons float up
      celebrationRevealTimeout = setTimeout(() => {
        celebrateScene.hidden = false;
      }, 2400);
    }, 550);
  }

  // Scroll-reveal observer for mailbox section
  if ("IntersectionObserver" in window && mailboxSection) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            mailboxSection.classList.add("is-visible");
          }
        });
      },
      { threshold: 0.2 }
    );
    observer.observe(mailboxSection);
  } else if (mailboxSection) {
    mailboxSection.classList.add("is-visible");
  }

  let mailboxOpened = false;

  function openLetterModal() {
    if (!letterModal) return;
    if (envelopeStage) {
      envelopeStage.classList.remove("is-unfolding");
    }
    letterModal.hidden = false;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (envelopeStage) {
          envelopeStage.classList.add("is-unfolding");
        }
      });
    });
  }

  if (mailboxBtn && letterModal) {
    mailboxBtn.addEventListener("click", (e) => {
      triggerHaptic(mailboxBtn);
      playPopSound();

      if (!mailboxOpened) {
        mailboxOpened = true;
        mailboxBtn.classList.add("is-open");
        launchConfetti(65, e.clientX || window.innerWidth / 2, e.clientY || window.innerHeight * 0.5);

        if (mailboxBubble) {
          mailboxBubble.textContent = "Yay! A letter for Khushi! 💌";
        }
        if (mailboxTapHint) {
          mailboxTapHint.textContent = "Tap to read letter again 💌";
        }

        setTimeout(openLetterModal, 420);
      } else {
        openLetterModal();
      }
    });
  }

  function closeLetterModal() {
    if (letterModal) {
      letterModal.hidden = true;
    }
    if (envelopeStage) {
      envelopeStage.classList.remove("is-unfolding");
    }
  }

  if (letterCloseBtn) {
    letterCloseBtn.addEventListener("click", () => {
      triggerHaptic(letterCloseBtn);
      closeLetterModal();
    });
  }

  if (letterBackdrop) {
    letterBackdrop.addEventListener("click", closeLetterModal);
  }

  // Event listeners
  candles.forEach((candle) => {
    candle.addEventListener("pointerdown", () => {
      triggerHaptic(candle);
      blowOutCandle(candle);
    });
  });

  micBtn.addEventListener("click", () => {
    triggerHaptic(micBtn);
    toggleMic();
  });

  window.addEventListener("resize", resizeCanvas);

  // Init
  resizeCanvas();
  initSparkles();
  initHearts();
  updateCounter();
})();
