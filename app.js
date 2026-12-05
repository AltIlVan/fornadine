import { BouquetEngine } from './bouquet3d.js?v=7';
import { sound } from './audio.js?v=7';

// Calculate days between March 15, 2026 (when we met) and December 6, 2026
function calculateDaysSinceMarch() {
  const startDate = new Date(2026, 2, 15); // March 15, 2026
  const targetDate = new Date(2026, 11, 6); // December 6, 2026
  const diffTime = Math.abs(targetDate.getTime() - startDate.getTime());
  return Math.floor(diffTime / (1000 * 60 * 60 * 24));
}

function init() {
  window.__nadineStarted = true;
  const termStream = document.getElementById('term-stream');
  const prologueFooter = document.getElementById('prologue-footer');
  const btnToStudio = document.getElementById('btn-to-studio');
  const viewPrologue = document.getElementById('view-prologue');
  const viewStudio = document.getElementById('view-studio');
  const canvas = document.getElementById('bouquet-canvas');
  const btnAudio = document.getElementById('btn-audio');
  const sysClock = document.getElementById('sys-clock');

  // Modal elements
  const modalLetter = document.getElementById('modal-letter');
  const btnRevealLetter = document.getElementById('btn-reveal-letter');
  const btnCloseLetter = document.getElementById('btn-close-letter');

  // Clock in terminal header
  function updateClock() {
    const d = new Date();
    sysClock.textContent = d.toTimeString().split(' ')[0];
  }
  setInterval(updateClock, 1000);
  updateClock();

  // Audio Toggle
  btnAudio.addEventListener('click', () => {
    sound.init();
    const muted = sound.toggleMute();
    btnAudio.textContent = muted ? '🔇' : '🔊';
  });

  // Start Ambient Music on First User Interaction
  const unlockAudio = () => {
    sound.init();
    sound.startAmbientMusic();
  };
  window.addEventListener('click', unlockAudio, { once: true });
  window.addEventListener('touchstart', unlockAudio, { once: true });

  // Bouquet engine is created lazily & safely, so it can never block the prologue
  let engine = null;
  const engineConfig = {
    message: "for you, Nadine ✦",
    state: {
      flowerType: 'sunset_mix',
      flowerCount: 11,
      hasBabyBreath: true,
      hasSparkles: true,
      hasPetals: true,
      wrapColor: 'kraft',
      ribbonColor: 'amber'
    }
  };
  function getEngine() {
    if (!engine) engine = new BouquetEngine(canvas, engineConfig);
    return engine;
  }
  // Proxy so all existing `engine.xxx` calls below keep working
  const engineProxy = new Proxy({}, {
    get: (_, k) => { const e = getEngine(); const v = e[k]; return typeof v === 'function' ? v.bind(e) : v; },
    set: (_, k, v) => { getEngine()[k] = v; return true; }
  });

  function resizeCanvas() {
    if (engine) engine.resize();
  }
  window.addEventListener('resize', resizeCanvas);

  // Keep canvas crisp & bouquet centered whenever its container changes size
  const canvasWrapper = document.getElementById('canvas-wrapper');
  if (window.ResizeObserver) {
    new ResizeObserver(() => resizeCanvas()).observe(canvasWrapper);
  }

  // Collapsible customizer panel (bouquet re-centers & grows when hidden)
  const viewStudioEl = document.getElementById('view-studio');
  const btnPanel = document.getElementById('btn-toggle-panel');
  const panelLabel = document.getElementById('panel-toggle-label');
  btnPanel.addEventListener('click', () => {
    sound.playTap();
    const collapsed = viewStudioEl.classList.toggle('panel-collapsed');
    btnPanel.setAttribute('aria-expanded', String(!collapsed));
    panelLabel.textContent = collapsed ? 'Show customizer' : 'Hide customizer';
  });

  // --- POETIC ENGLISH PROLOGUE SEQUENCE ---
  const daysElapsed = calculateDaysSinceMarch();

  const storyScript = [
    { type: 'cmd', text: '> mounting archive: march_2026 -> dec_06_2026...' },
    {
      type: 'counter',
      label: 'Sejak pertama kali kita kenal di bulan Maret:',
      days: daysElapsed,
      unit: 'hari.'
    },
    { type: 'cmd', text: '> chapter_01 // pertama_kenal' },
    { type: 'text', text: 'Maret itu, tanpa direncanain, aku ketemu seseorang yang bikin hari-hari biasa jadi terasa lebih ringan.\n\nKamu hadir dengan cara yang tulus, dan itu bukan hal kecil buat aku.' },
    { type: 'cmd', text: '> chapter_02 // hal_hal_kecil' },
    { type: 'text', text: 'Ngobrol santai, cerita random, ketawa di tengah hari yang capek.\n\nHal-hal kecil itu ternyata nempel banget di ingatanku.' },
    { type: 'cmd', text: '> chapter_03 // 06_desember' },
    { type: 'text', text: 'Hari ini kamu nambah satu tahun lagi, dan ada satu hal yang pengen banget aku bilang.' },
    {
      type: 'highlight',
      text: 'Aku ga pernah anggap kamu sepele kok, aku bener2 ngerasa saat2 itu merupakan saat2 yang indah dalam hidupku, aku bener2 bersyukur ketemu kamu.'
    },
    { type: 'cmd', text: '> happy_birthday, Nadine 🎂\n> rendering bloom_sequence...\n> [01] unwrap the sunset bouquet.' }
  ];

  let currentBlockIndex = 0;

  function typeText(element, text, speed = 24, onComplete) {
    let i = 0;
    const interval = setInterval(() => {
      element.textContent += text[i];
      if (i % 3 === 0) sound.playTypeSound();
      i++;
      termStream.scrollTop = termStream.scrollHeight;
      if (i >= text.length) {
        clearInterval(interval);
        if (onComplete) onComplete();
      }
    }, speed);
  }

  function runNextStoryBlock() {
    if (currentBlockIndex >= storyScript.length) {
      prologueFooter.style.display = 'block';
      sound.playChime(587.33); // D5 warm chime
      return;
    }

    const item = storyScript[currentBlockIndex];
    currentBlockIndex++;

    if (item.type === 'cmd') {
      const p = document.createElement('div');
      p.className = 'term-cmd';
      termStream.appendChild(p);
      typeText(p, item.text, 20, () => {
        setTimeout(runNextStoryBlock, 450);
      });
    } else if (item.type === 'counter') {
      const box = document.createElement('div');
      box.className = 'term-counter-box';
      box.innerHTML = `<div>${item.label}</div><div class="counter-days">0</div><div>${item.unit}</div>`;
      termStream.appendChild(box);
      termStream.scrollTop = termStream.scrollHeight;

      sound.playChime(440.0);

      const counterEl = box.querySelector('.counter-days');
      let currentVal = 0;
      const targetVal = item.days;
      const step = Math.max(1, Math.floor(targetVal / 32));
      const countTimer = setInterval(() => {
        currentVal += step;
        if (currentVal >= targetVal) {
          currentVal = targetVal;
          clearInterval(countTimer);
          setTimeout(runNextStoryBlock, 750);
        }
        counterEl.textContent = currentVal.toLocaleString('en-US');
      }, 28);
    } else if (item.type === 'highlight') {
      const p = document.createElement('div');
      p.className = 'term-text term-highlight';
      termStream.appendChild(p);
      sound.playChime(523.25);
      typeText(p, item.text, 30, () => {
        setTimeout(runNextStoryBlock, 850);
      });
    } else {
      const p = document.createElement('div');
      p.className = 'term-text';
      termStream.appendChild(p);
      typeText(p, item.text, 24, () => {
        setTimeout(runNextStoryBlock, 700);
      });
    }
  }

  setTimeout(() => {
    runNextStoryBlock();
  }, 550);

  // Transition from Prologue to 3D Bouquet Studio with Bloom
  btnToStudio.addEventListener('click', () => {
    sound.playTap();
    viewPrologue.classList.add('view-hidden');
    setTimeout(() => {
      viewPrologue.style.display = 'none';
      viewStudio.classList.remove('view-hidden');
      try {
        engineProxy.resize();
        engineProxy.bloomProgress = 0.0;
        engineProxy.start();
        engineProxy.triggerBloom(() => {
          sound.playChime(659.25);
        });
      } catch (err) {
        console.error(err);
        const note = document.createElement('div');
        note.style.cssText = 'padding:24px;color:#f87171;font-size:12px';
        note.textContent = '[ERROR] ' + err.message;
        viewStudio.prepend(note);
      }
      sound.playChime(440.0);
    }, 700);
  });

  // Re-bloom Button
  const btnRebloom = document.getElementById('btn-rebloom');
  if (btnRebloom) {
    btnRebloom.addEventListener('click', () => {
      sound.playTap();
      engineProxy.triggerBloom(() => {
        sound.playChime(659.25);
      });
    });
  }

  // --- STUDIO CONTROLS ---
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      sound.playTap();
      tabBtns.forEach(b => b.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));

      btn.classList.add('active');
      const target = btn.getAttribute('data-tab');
      document.getElementById(target).classList.add('active');
    });
  });

  // Flower Type Selection
  const flowerChips = document.querySelectorAll('[data-type]');
  flowerChips.forEach(chip => {
    chip.addEventListener('click', () => {
      sound.playTap();
      flowerChips.forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      engineProxy.updateConfig({ flowerType: chip.getAttribute('data-type') });
    });
  });

  // Flower Count Inc / Dec
  const countDisplay = document.getElementById('flower-count-display');
  document.getElementById('btn-count-inc').addEventListener('click', () => {
    if (engineProxy.state.flowerCount < 14) {
      sound.playTap();
      engineProxy.updateConfig({ flowerCount: engineProxy.state.flowerCount + 1 });
      countDisplay.textContent = engineProxy.state.flowerCount;
    }
  });
  document.getElementById('btn-count-dec').addEventListener('click', () => {
    if (engineProxy.state.flowerCount > 6) {
      sound.playTap();
      engineProxy.updateConfig({ flowerCount: engineProxy.state.flowerCount - 1 });
      countDisplay.textContent = engineProxy.state.flowerCount;
    }
  });

  // Toggle Switches (Fillers)
  function setupToggle(elementId, configKey) {
    const el = document.getElementById(elementId);
    el.addEventListener('click', () => {
      sound.playTap();
      const isActive = el.classList.toggle('on');
      engineProxy.updateConfig({ [configKey]: isActive });
    });
  }
  setupToggle('toggle-baby', 'hasBabyBreath');
  setupToggle('toggle-petals', 'hasPetals');
  setupToggle('toggle-sparkles', 'hasSparkles');

  // Paper Wrap Selection
  const wrapChips = document.querySelectorAll('[data-wrap]');
  wrapChips.forEach(chip => {
    chip.addEventListener('click', () => {
      sound.playTap();
      wrapChips.forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      engineProxy.updateConfig({ wrapColor: chip.getAttribute('data-wrap') });
    });
  });

  // Ribbon Color Selection
  const ribbonChips = document.querySelectorAll('[data-ribbon]');
  ribbonChips.forEach(chip => {
    chip.addEventListener('click', () => {
      sound.playTap();
      ribbonChips.forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      engineProxy.updateConfig({ ribbonColor: chip.getAttribute('data-ribbon') });
    });
  });

  // Motion Mode (Gentle Sway vs 360 Turn)
  const motionChips = document.querySelectorAll('[data-motion]');
  motionChips.forEach(chip => {
    chip.addEventListener('click', () => {
      sound.playTap();
      motionChips.forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      engineProxy.motionMode = chip.getAttribute('data-motion');
      engineProxy.userYaw = 0;
      engineProxy.rotY = 0;
    });
  });

  // Breeze Speed
  const speedChips = document.querySelectorAll('[data-speed]');
  speedChips.forEach(chip => {
    chip.addEventListener('click', () => {
      sound.playTap();
      speedChips.forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      engineProxy.breezeSpeed = parseFloat(chip.getAttribute('data-speed'));
    });
  });

  // --- LETTER MODAL (long-read friendly) ---
  const letterScroll = document.getElementById('letter-scroll');
  const letterBar = document.getElementById('letter-progress-bar');
  const letterHint = document.getElementById('letter-hint');
  const btnCloseLetterTop = document.getElementById('btn-close-letter-top');
  let revealObserver = null;

  function updateProgress() {
    const max = letterScroll.scrollHeight - letterScroll.clientHeight;
    const pct = max > 0 ? Math.min(100, (letterScroll.scrollTop / max) * 100) : 100;
    letterBar.style.width = pct + '%';
    letterHint.classList.toggle('hide', letterScroll.scrollTop > 24 || max <= 0);
  }
  letterScroll.addEventListener('scroll', updateProgress, { passive: true });

  function setupReveal() {
    const items = letterScroll.querySelectorAll('.letter-body > *:not(.letter-end)');
    if (!('IntersectionObserver' in window)) return;
    if (revealObserver) revealObserver.disconnect();
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          revealObserver.unobserve(en.target);
        }
      });
    }, { root: letterScroll, threshold: 0.12 });
    items.forEach(el => {
      el.classList.remove('in');
      el.classList.add('reveal');
      revealObserver.observe(el);
    });
  }

  function openLetter() {
    sound.playChime(587.33);
    modalLetter.classList.add('show');
    modalLetter.setAttribute('aria-hidden', 'false');
    letterScroll.style.scrollBehavior = 'auto';
    letterScroll.scrollTop = 0;
    letterScroll.style.scrollBehavior = '';
    setupReveal();
    updateProgress();
    setTimeout(() => letterScroll.focus({ preventScroll: true }), 350);
  }

  const closeModal = () => {
    if (!modalLetter.classList.contains('show')) return;
    sound.playTap();
    modalLetter.classList.remove('show');
    modalLetter.setAttribute('aria-hidden', 'true');
    btnRevealLetter.focus({ preventScroll: true });
  };

  btnRevealLetter.addEventListener('click', openLetter);
  btnCloseLetter.addEventListener('click', closeModal);
  btnCloseLetterTop.addEventListener('click', closeModal);
  modalLetter.addEventListener('click', (ev) => { if (ev.target === modalLetter) closeModal(); });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') closeModal(); });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
