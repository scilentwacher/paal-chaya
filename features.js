/* PAAL CHAYA — extra features (loads AFTER script.js) */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  let fade = 1;

  /* ---------- Inject UI ---------- */
  const grid = $(".sound-grid");
  [["birds", "🐦 Birds", 20], ["wind", "🌬 Wind", 15]].forEach(([n, label, v]) => {
    grid.insertAdjacentHTML("beforeend",
      `<label class="sound-row"><span>${label}</span>
       <input class="sound-slider" data-sound="${n}" type="range" min="0" max="100" value="${v}">
       <b class="volume-value">${v}%</b></label>`);
  });

  const strip = $(".preset-strip");
  strip.insertAdjacentHTML("beforeend",
    `<button class="preset" data-preset="study">📖 Study</button>
     <button class="preset" data-preset="morning">🌅 Morning Chai</button>`);

  strip.insertAdjacentHTML("afterend",
    `<div class="sleep-box">
       <span>SLEEP TIMER</span>
       <button class="paper-btn" data-sleep="30">30 min</button>
       <button class="paper-btn" data-sleep="60">60 min</button>
       <button class="paper-btn" data-sleep="90">90 min</button>
       <input id="sleepCustom" type="number" min="1" max="600" placeholder="min">
       <button class="paper-btn" id="sleepSet">Set</button>
       <button class="paper-btn" id="sleepCancel">Cancel</button>
       <p class="sleep-status" id="sleepStatus">Sounds fade out slowly, then stop.</p>
     </div>
     <div class="time-suggest" id="timeSuggest"></div>`);

  $("#nav a[href='#experience']").insertAdjacentHTML("afterend",
    `<a class="nav-link" href="#menu">☕<span>Menu</span></a>`);

  $("#explore").insertAdjacentHTML("beforebegin",
    `<section class="section" id="menu">
       <div class="section-heading"><p class="eyebrow">THE BOARD</p>
       <h2>Today's chaya.</h2><p>Hand-written, the way it used to be.</p></div>
       <div class="chalk-board">
         <h3>പാൽ ചായ കട</h3><small>— ഇന്നത്തെ വില —</small>
         ${[["ചായ","Chaya","40 പൈസ"],["പാൽ ചായ","Milk chaya","50 പൈസ"],["സുലൈമാനി","Sulaimani","50 പൈസ"],
            ["പഴംപൊരി","Pazham pori","30 പൈസ"],["പരിപ്പുവട","Parippuvada","25 പൈസ"],["ബോണ്ട","Bonda","25 പൈസ"]]
           .map(([m, e, p]) => `<div class="chalk-item"><span>${m}<small>${e}</small></span><i></i><em>${p}</em></div>`).join("")}
       </div></section>`);

  $("footer").insertAdjacentHTML("beforeend",
    `<a class="support-link" href="https://buymeacoffee.com/YOUR-NAME" target="_blank" rel="noopener">☕ Buy me a chai</a>`);

  /* ---------- Helpers ---------- */
  const slider = (n) => $(`.sound-slider[data-sound="${n}"]`);
  const vol = (n) => (slider(n) ? slider(n).value / 100 : 0);
  const status = (t) => typeof setAudioStatus === "function" && setAudioStatus(t);
  const active = () => audioPlaying && !audioMuted;

  /* ---------- Extra presets ---------- */
  const extra = {
    study:   { rain:45, thunder:0, crickets:10, fire:25, train:0, birds:0,  wind:10 },
    morning: { rain:10, thunder:0, crickets:0,  fire:20, train:0, birds:70, wind:25 }
  };
  function applyExtra(name) {
    Object.entries(extra[name]).forEach(([n, v]) => {
      const s = slider(n); if (!s) return;
      s.value = v; s.dispatchEvent(new Event("input"));
    });
    $$(".preset").forEach((b) => b.classList.toggle("selected", b.dataset.preset === name));
    status("Preset applied: " + name);
  }
  $$(".preset").forEach((b) => b.addEventListener("click", () => {
    if (extra[b.dataset.preset]) applyExtra(b.dataset.preset);
  }));

  /* ---------- Time-of-day suggestion ---------- */
  const h = new Date().getHours();
  const pick = h < 5 ? ["Good night", "night", "Night"]
    : h < 11 ? ["Good morning", "morning", "Morning Chai"]
    : h < 16 ? ["Good afternoon", "study", "Study"]
    : h < 20 ? ["Good evening", "chaya", "Chaya Kada"]
    : ["Good night", "night", "Night"];
  $("#timeSuggest").innerHTML =
    `${pick[0]} — try <b>${pick[2]}</b> <button class="paper-btn" id="trySuggest">Try it</button>`;
  $("#trySuggest").addEventListener("click", () =>
    extra[pick[1]] ? applyExtra(pick[1]) : $(`.preset[data-preset="${pick[1]}"]`).click());

  /* ---------- Sleep timer with fade-out ---------- */
  let sleepEnd = 0, sleepTick = null;
  const setFade = (f) => {
    fade = f;
    audioNames.forEach((n) => { sounds[n].volume = vol(n) * 0.72 * f; });
  };
  function startSleep(min) {
    min = Number(min);
    if (!min || min <= 0) return;
    clearInterval(sleepTick);
    sleepEnd = Date.now() + min * 60000;
    sleepTick = setInterval(tick, 1000); tick();
  }
  function tick() {
    const left = sleepEnd - Date.now();
    if (left <= 0) {
      clearInterval(sleepTick); sleepTick = null;
      if (audioPlaying) stopAudio();
      setFade(1);
      $("#sleepStatus").textContent = "Good night 🌙 Sounds stopped.";
      return;
    }
    const m = Math.floor(left / 60000), s = Math.floor((left % 60000) / 1000);
    $("#sleepStatus").textContent = `Stopping in ${m}:${String(s).padStart(2, "0")}`;
    if (left < 20000) setFade(left / 20000);
  }
  $$("[data-sleep]").forEach((b) => b.addEventListener("click", () => startSleep(b.dataset.sleep)));
  $("#sleepSet").addEventListener("click", () => startSleep($("#sleepCustom").value));
  $("#sleepCancel").addEventListener("click", () => {
    clearInterval(sleepTick); sleepTick = null; setFade(1);
    $("#sleepStatus").textContent = "Sleep timer cancelled.";
  });
  /* keep sliders honest while fading is off */
  $$(".sound-slider").forEach((s) => s.addEventListener("input", () => {
    if (!sleepTick || fade === 1) return;
    setFade(fade);
  }));

  /* ---------- Synthesised birds + wind (no audio files needed) ---------- */
  let ctx, windGain, gust, birdGain;
  function initSynth() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 500;
    gust = ctx.createGain(); windGain = ctx.createGain(); windGain.gain.value = 0;
    src.connect(lp); lp.connect(gust); gust.connect(windGain); windGain.connect(ctx.destination); src.start();
    birdGain = ctx.createGain(); birdGain.gain.value = 0; birdGain.connect(ctx.destination);
    setInterval(() => gust.gain.setTargetAtTime(0.4 + Math.random() * 0.9, ctx.currentTime, 1.5), 3000);
    setInterval(chirp, 1100);
  }
  function chirp() {
    if (!ctx || !active() || vol("birds") < 0.02 || Math.random() > 0.55) return;
    const base = 2000 + Math.random() * 1800, n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      const t = ctx.currentTime + i * 0.16;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(base, t);
      o.frequency.exponentialRampToValueAtTime(base * 1.4, t + 0.1);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.35, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      o.connect(g); g.connect(birdGain); o.start(t); o.stop(t + 0.14);
    }
  }
  setInterval(() => {
    if (active() && !ctx) initSynth();
    if (!ctx) return;
    if (active() && ctx.state === "suspended") ctx.resume();
    const on = active();
    windGain.gain.setTargetAtTime(on ? vol("wind") * 0.35 * fade : 0, ctx.currentTime, 0.3);
    birdGain.gain.setTargetAtTime(on ? vol("birds") * 0.25 * fade : 0, ctx.currentTime, 0.3);
  }, 250);


  /* ---------- Test Rain fix: obey Mute and Stop ---------- */
  let testAudio = null;
  const stopTest = () => {
    if (testAudio) { testAudio.pause(); testAudio.src = ""; testAudio = null; }
  };
  const oldTest = $("#testBtn");
  const newTest = oldTest.cloneNode(true);       /* removes the old click handler */
  oldTest.replaceWith(newTest);
  newTest.addEventListener("click", async () => {
    stopTest();
    try {
      testAudio = new Audio("audio/rain.wav");
      testAudio.volume = 0.9;
      testAudio.muted = audioMuted;
      testAudio.addEventListener("ended", () => { testAudio = null; }, { once: true });
      await testAudio.play();
      status("Rain test playing 🌧️");
    } catch (e) { status("Rain could not play. Tap again."); }
  });
  $("#muteBtn").addEventListener("click", () => { if (testAudio) testAudio.muted = audioMuted; });
  $("#masterBtn").addEventListener("click", stopTest);

  console.log("PAAL CHAYA extras loaded ☕");
})();
