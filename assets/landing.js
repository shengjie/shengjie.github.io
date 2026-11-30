/* =========================================================================
   Shengjie YU — access points (hub)
   - canvas: drifting data flows, travelling packets, a slow radar sweep
   - audio: synthesized hover / click tones (no audio files, no requests)
   - readout: the little console line that narrates the hovered destination
   ========================================================================= */

/* ------------------------------------------------------------------ canvas */

(function dataFlows() {
  const canvas = document.getElementById("flow");
  if (!canvas) return;
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;

  const TAU = Math.PI * 2;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduced = motion.matches;

  let W = 0;
  let H = 0;
  let DPR = 1;
  let lanes = [];
  let glyphs = [];
  let grid = null;
  let gridSpacing = 36;
  let pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
  let raf = 0;
  let last = 0;
  let time = 0;
  let glyphClock = 0;

  const GLYPHS = "01010101100110abcdef#·";

  const signal = [56, 169, 133];
  const accent = [215, 107, 65];

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function buildLanes() {
    const count = Math.round(Math.min(28, Math.max(16, W / 64)));
    lanes = Array.from({ length: count }, () => {
      const warm = Math.random() < 0.2;
      return {
        y: rand(0.04, 0.96),
        amp: rand(0.012, 0.07),
        wave: rand(0.5, 1.5),
        phase: rand(0, TAU),
        speed: rand(0.02, 0.055),
        drift: rand(0.004, 0.018),
        alpha: rand(0.06, 0.14),
        color: warm ? accent : signal,
        packets: Array.from({ length: Math.random() < 0.35 ? 2 : 1 }, () => ({
          t: Math.random(),
          speed: rand(0.03, 0.075),
        })),
      };
    });
    glyphs = [];
  }

  function buildGrid() {
    gridSpacing = Math.max(30, Math.min(46, Math.min(W, H) / 23));
    const margin = 60;
    grid = document.createElement("canvas");
    grid.width = Math.round((W + margin * 2) * DPR);
    grid.height = Math.round((H + margin * 2) * DPR);
    const g = grid.getContext("2d");
    if (!g) return;
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    g.fillStyle = "rgba(238, 232, 216, 0.075)";
    for (let x = 0; x <= W + margin * 2; x += gridSpacing) {
      for (let y = 0; y <= H + margin * 2; y += gridSpacing) {
        g.fillRect(x, y, 1, 1);
      }
    }
  }

  function point(lane, t, at) {
    const x = -0.1 + t * 1.2;
    const breathe = Math.sin(at * 0.14 + lane.phase) * lane.drift;
    const steer = (pointer.y - 0.5) * 0.014;
    const y =
      lane.y +
      breathe +
      steer +
      Math.sin(t * TAU * 1.18 + lane.phase + at * lane.wave) * lane.amp;
    return [x * W, y * H];
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    buildLanes();
    buildGrid();
    if (reduced) draw(1.1);
  }

  function drawGrid() {
    if (!grid) return;
    const ox = (pointer.x - 0.5) * 10;
    const oy = (pointer.y - 0.5) * 10;
    ctx.drawImage(grid, -60 + ox, -60 + oy, W + 120, H + 120);
  }

  function drawLanes(at) {
    for (const lane of lanes) {
      const [cr, cg, cb] = lane.color;

      // the route itself
      ctx.beginPath();
      for (let i = 0; i <= 36; i += 1) {
        const [x, y] = point(lane, i / 36, at);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${lane.alpha})`;
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // packets and their short trails
      ctx.globalCompositeOperation = "lighter";
      for (const packet of lane.packets) {
        for (let k = 1; k <= 9; k += 1) {
          const t = packet.t - k * 0.0045;
          if (t < 0) continue;
          const [tx, ty] = point(lane, t, at);
          ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${0.45 * (1 - k / 9)})`;
          ctx.beginPath();
          ctx.arc(tx, ty, 0.9, 0, TAU);
          ctx.fill();
        }

        const [x, y] = point(lane, packet.t, at);
        const glow = ctx.createRadialGradient(x, y, 0, x, y, 12);
        glow.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, 0.65)`);
        glow.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, 12, 0, TAU);
        ctx.fill();

        ctx.fillStyle = "rgba(255, 250, 235, 0.9)";
        ctx.beginPath();
        ctx.arc(x, y, 1.5, 0, TAU);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
    }
  }

  function drawSweep(at) {
    const cycle = 12;
    for (let i = 0; i < 2; i += 1) {
      const t = ((at + i * cycle * 0.5) % cycle) / cycle;
      const radius = Math.max(W, H) * 0.62 * (0.25 + t * 0.75);
      ctx.beginPath();
      ctx.arc(W * 0.5, H * 0.48, radius, 0, TAU);
      ctx.strokeStyle = `rgba(180, 68, 28, ${0.11 * (1 - t)})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  function drawGlyphs() {
    ctx.font = '9px "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    for (const glyph of glyphs) {
      const alpha = Math.sin((glyph.life / glyph.ttl) * Math.PI) * 0.5;
      if (alpha <= 0) continue;
      const [cr, cg, cb] = glyph.color;
      ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${alpha})`;
      ctx.fillText(glyph.char, glyph.x, glyph.y);
    }
  }

  function draw(at) {
    ctx.clearRect(0, 0, W, H);
    drawGrid();
    drawSweep(at);
    drawLanes(at);
    drawGlyphs();
  }

  function spawnGlyph() {
    if (!lanes.length || glyphs.length >= 18) return;
    const lane = lanes[Math.floor(Math.random() * lanes.length)];
    const t = rand(0.08, 0.92);
    const [x, y] = point(lane, t, time);
    glyphs.push({
      x,
      y,
      char: GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
      life: 0,
      ttl: rand(1.8, 3),
      color: Math.random() < 0.25 ? accent : [200, 192, 170],
    });
  }

  function step(now) {
    raf = requestAnimationFrame(step);
    if (!last) last = now;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;

    pointer.x += (pointer.tx - pointer.x) * 0.045;
    pointer.y += (pointer.ty - pointer.y) * 0.045;

    for (const lane of lanes) {
      for (const packet of lane.packets) {
        packet.t += packet.speed * dt;
        if (packet.t > 1) packet.t -= 1;
      }
    }

    glyphClock += dt;
    if (glyphClock > 0.65) {
      glyphClock = 0;
      spawnGlyph();
    }
    for (const glyph of glyphs) glyph.life += dt;
    glyphs = glyphs.filter((glyph) => glyph.life < glyph.ttl);

    draw(time);
  }

  function start() {
    if (raf || reduced) return;
    last = 0;
    raf = requestAnimationFrame(step);
  }

  function stop() {
    if (!raf) return;
    cancelAnimationFrame(raf);
    raf = 0;
  }

  window.addEventListener(
    "pointermove",
    (event) => {
      pointer.tx = event.clientX / Math.max(1, W);
      pointer.ty = event.clientY / Math.max(1, H);
    },
    { passive: true },
  );

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(resize, 140);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });

  motion.addEventListener?.("change", (event) => {
    reduced = event.matches;
    stop();
    if (reduced) draw(1.1);
    else start();
  });

  resize();
  if (reduced) draw(1.1);
  else start();
})();

/* ------------------------------------------------------------------ sound */

(function hubUi() {
  const stage = document.getElementById("stage");
  if (!stage) return;

  const readout = document.getElementById("readout");
  const readoutId = document.getElementById("readout-id");
  const readoutText = document.getElementById("readout-text");
  const audioBtn = document.getElementById("audio-toggle");
  const audioLabel = audioBtn?.querySelector(".audio__label");
  const year = document.getElementById("year");
  const avatar = stage.querySelector(".avatar");
  const cvSpoke = stage.querySelector(".spoke--cv");

  if (year) year.textContent = String(new Date().getFullYear());

  const IDLE = { id: "00", text: "Select an access point" };
  const STORAGE_KEY = "hub:audio";
  let enabled = true;
  try {
    enabled = window.localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    enabled = true;
  }

  let ctx = null;
  let master = null;
  let unlocked = false;

  function audioContext() {
    if (!ctx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      try {
        ctx = new AudioCtor({ latencyHint: "interactive" });
      } catch {
        ctx = new AudioCtor();
      }
      master = ctx.createGain();
      master.gain.value = 0.24;
      master.connect(ctx.destination);
    }
    return ctx;
  }

  function unlock() {
    if (!enabled) return;
    const wasLocked = !unlocked;
    unlocked = true;
    const context = audioContext();
    if (context && context.state === "suspended") {
      context.resume().catch(() => {});
    }
    if (wasLocked) renderAudio();
  }

  function tone(freq, options = {}) {
    if (!enabled || !unlocked) return;
    const context = audioContext();
    if (!context) return;

    const play = () => {
      const { at = 0, dur = 0.18, gain = 0.34, type = "sine", detune = 0 } = options;
      const start = context.currentTime + at;
      const osc = context.createOscillator();
      const filter = context.createBiquadFilter();
      const env = context.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      osc.detune.value = detune;

      filter.type = "lowpass";
      filter.frequency.value = 2600;
      filter.Q.value = 0.7;

      env.gain.setValueAtTime(0.0001, start);
      env.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), start + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      osc.connect(filter);
      filter.connect(env);
      env.connect(master);
      osc.start(start);
      osc.stop(start + dur + 0.04);
    };

    if (context.state === "suspended") {
      context.resume().then(play).catch(() => {});
    } else if (context.state === "running") {
      play();
    }
  }

  function hoverSound(freq) {
    tone(freq, { dur: 0.15, gain: 0.3, type: "sine" });
    tone(freq * 2, { dur: 0.09, gain: 0.06, type: "triangle", at: 0.012 });
  }

  function clickSound(freq) {
    tone(freq, { dur: 0.2, gain: 0.4, type: "sine" });
    tone(freq * 1.5, { dur: 0.32, gain: 0.26, at: 0.06 });
    tone(freq * 2, { dur: 0.14, gain: 0.07, type: "triangle", at: 0.06 });
  }

  function renderAudio() {
    if (!audioBtn) return;
    audioBtn.setAttribute("aria-pressed", String(enabled));
    audioBtn.classList.toggle("is-locked", enabled && !unlocked);
    if (!enabled) {
      audioBtn.setAttribute("aria-label", "Sound is off. Turn sound on");
      if (audioLabel) audioLabel.textContent = "Muted";
    } else if (!unlocked) {
      audioBtn.setAttribute(
        "aria-label",
        "Sound is ready but the browser needs one gesture. Click to enable hover tones",
      );
      if (audioLabel) audioLabel.textContent = "Enable audio";
    } else {
      audioBtn.setAttribute("aria-label", "Sound is on. Turn sound off");
      if (audioLabel) audioLabel.textContent = "Audio on";
    }
  }
  renderAudio();

  audioBtn?.addEventListener("click", () => {
    if (!enabled) {
      // Re-arm after a mute.
      enabled = true;
      try {
        window.localStorage.setItem(STORAGE_KEY, "on");
      } catch {
        /* ignore */
      }
      unlock();
      renderAudio();
      tone(523.25, { dur: 0.22, gain: 0.32 });
      return;
    }
    if (!unlocked) {
      // First click arms the browser's audio gate without muting.
      unlock();
      tone(523.25, { dur: 0.22, gain: 0.32 });
      return;
    }
    tone(349.23, { dur: 0.18, gain: 0.3 });
    enabled = false;
    try {
      window.localStorage.setItem(STORAGE_KEY, "off");
    } catch {
      /* storage may be unavailable; the toggle still works for this page */
    }
    renderAudio();
  });

  // Browsers only allow audio after a real gesture. Any click or key that is
  // not the audio button arms it silently; the header then reads "Audio on".
  window.addEventListener(
    "pointerdown",
    (event) => {
      if (event.target instanceof Element && event.target.closest("#audio-toggle")) return;
      if (enabled && !unlocked) unlock();
    },
    { passive: true },
  );
  window.addEventListener("keydown", (event) => {
    if (event.target instanceof Element && event.target.closest("#audio-toggle")) return;
    if (enabled && !unlocked) unlock();
  });

  function setReadout(id, text) {
    readoutId.textContent = id;
    readoutText.textContent = text;
    readout.classList.add("is-live");
  }

  function resetReadout() {
    readoutId.textContent = IDLE.id;
    readoutText.textContent = IDLE.text;
    readout.classList.remove("is-live");
  }

  const nodes = [...stage.querySelectorAll(".sat")].map((el) => ({
    el,
    key: el.dataset.key,
    id: el.dataset.id,
    title: el.dataset.title,
    text: el.dataset.readout,
    freq: Number(el.dataset.freq) || 440,
    spoke: stage.querySelector(`.spoke--${el.dataset.key}`),
  }));

  let active = null;

  function activate(node) {
    if (active === node.key) return;
    active = node.key;
    for (const other of nodes) {
      other.spoke?.classList.toggle("is-hot", other === node);
    }
    setReadout(node.id, node.text);
    hoverSound(node.freq);
  }

  function deactivate(node) {
    if (active !== node.key) return;
    active = null;
    for (const other of nodes) other.spoke?.classList.remove("is-hot");
    resetReadout();
  }

  function shouldFollow(event) {
    if (!event) return true;
    if (event.defaultPrevented) return false;
    if (event.button !== undefined && event.button !== 0) return false;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
    return true;
  }

  function navigate(event, freq) {
    if (!shouldFollow(event)) return;
    if (enabled) clickSound(freq);
    if (!enabled) return;

    const link = event.currentTarget;
    if (!(link instanceof HTMLAnchorElement)) return;
    const url = new URL(link.href, window.location.href);
    if (url.origin !== window.location.origin || link.target === "_blank") return;

    // Give the confirmation tone a beat, then follow the link.
    event.preventDefault();
    const href = link.getAttribute("href");
    window.setTimeout(() => {
      window.location.assign(href);
    }, 150);
  }

  for (const node of nodes) {
    node.el.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "touch") return;
      activate(node);
    });
    node.el.addEventListener("pointerleave", () => deactivate(node));
    node.el.addEventListener("focus", () => {
      if (node.el.matches(":focus-visible")) activate(node);
    });
    node.el.addEventListener("blur", () => deactivate(node));
    node.el.addEventListener("click", (event) => navigate(event, node.freq));
  }

  if (avatar) {
    avatar.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "touch") return;
      cvSpoke?.classList.add("is-hot");
      setReadout("01", "Open the dossier you can interrogate");
      hoverSound(329.63);
    });
    avatar.addEventListener("pointerleave", () => {
      cvSpoke?.classList.remove("is-hot");
      resetReadout();
    });
    avatar.addEventListener("focus", () => {
      if (!avatar.matches(":focus-visible")) return;
      cvSpoke?.classList.add("is-hot");
      setReadout("01", "Open the dossier you can interrogate");
      hoverSound(329.63);
    });
    avatar.addEventListener("blur", () => {
      cvSpoke?.classList.remove("is-hot");
      resetReadout();
    });
    avatar.addEventListener("click", (event) => navigate(event, 329.63));
  }

  // A soft spotlight follows the pointer across the hub.
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (!motion.matches) {
    stage.addEventListener("pointermove", (event) => {
      const rect = stage.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      stage.style.setProperty("--mx", `${x.toFixed(2)}%`);
      stage.style.setProperty("--my", `${y.toFixed(2)}%`);
    });
  }
})();
