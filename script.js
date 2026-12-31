(() => {
  const cakeScene = document.getElementById("cakeScene");
  const celebrateScene = document.getElementById("celebrateScene");
  const candles = Array.from(document.querySelectorAll(".candle"));
  const candlesCounter = document.getElementById("candlesCounter");
  const ambientGlow = document.getElementById("ambientGlow");
  const micBtn = document.getElementById("micBtn");
  const micBtnText = document.getElementById("micBtnText");
  const micStatus = document.getElementById("micStatus");
  const replayBtn = document.getElementById("replayBtn");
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

    let cursor = audioCtx.currentTime + 0.05;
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
      source.connect(analyser);

      isListening = true;
      micBtn.classList.add("is-listening");
      micBtnText.textContent = "Listening... Blow!";
      micStatus.textContent = "Blow gently toward your phone's mic 🌬️";

      const freqData = new Uint8Array(analyser.frequencyBinCount);
      let consecutiveBlowFrames = 0;

      const detectBlow = () => {
        if (!isListening || celebrationStarted) return;
        analyser.getByteFrequencyData(freqData);

        // Wind/air blowing produces strong low-frequency rumble (bins 1..6)
        // compared to mid/high speech or ambient room noise (bins 12..40).
        let lowSum = 0;
        for (let i = 1; i <= 6; i++) {
          lowSum += freqData[i];
        }
        const lowAvg = lowSum / 6;

        let midSum = 0;
        for (let i = 12; i <= 40; i++) {
          midSum += freqData[i];
        }
        const midAvg = midSum / 29;

        const isAirBlow = lowAvg > 130 && lowAvg > midAvg * 1.45;
        if (isAirBlow) {
          consecutiveBlowFrames += 1;
        } else {
          consecutiveBlowFrames = Math.max(0, consecutiveBlowFrames - 1);
        }

        const now = performance.now();
        if (consecutiveBlowFrames >= 4 && now - lastBlowTime > 450) {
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

  function resetExperience() {
    triggerHaptic(replayBtn);
    celebrationStarted = false;
    remaining = TOTAL_CANDLES;
    if (celebrationRevealTimeout) {
      clearTimeout(celebrationRevealTimeout);
      celebrationRevealTimeout = null;
    }
    stopHappyBirthdayTune();
    stopBalloons();
    micStatus.textContent = "";

    celebrateScene.hidden = true;
    cakeScene.hidden = false;

    // Staggered candle-lighting animation
    candles.forEach((c, idx) => {
      c.classList.remove("is-relighting");
      setTimeout(() => {
        c.classList.remove("is-out");
        c.classList.add("is-relighting");
        setTimeout(() => c.classList.remove("is-relighting"), 500);
      }, idx * 110);
    });
    updateCounter();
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
  replayBtn.addEventListener("click", resetExperience);
  window.addEventListener("resize", resizeCanvas);

  // Init
  resizeCanvas();
  initSparkles();
  initHearts();
  updateCounter();
})();
