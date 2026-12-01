/* =========================================================
   El Archivo Secreto de Detalles — lógica
   Navegación tipo Stories + reproductor real + atmósfera
   ========================================================= */

(() => {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const cover = $("#cover");
  const story = $("#story");
  const stage = $("#stage");
  const navCount = $("#navCount");
  const prevBtn = $("#prevBtn");
  const nextBtn = $("#nextBtn");

  const cards = $$(".card");
  const total = cards.length;
  let current = 0;

  /* =========================================================
     APARICIÓN ESCALONADA (línea por línea)
     Cada .reveal recibe un índice --i para desfasar su entrada.
     ========================================================= */
  function assignRevealIndex(container) {
    Array.from(container.querySelectorAll(".reveal")).forEach((el, i) => {
      el.style.setProperty("--i", String(i));
    });
  }
  assignRevealIndex($(".cover-inner"));
  cards.forEach((card) => assignRevealIndex(card));

  /* =========================================================
     PARTÍCULAS DE LUZ — flotan muy despacio
     ========================================================= */
  (function buildParticles() {
    const layer = $("#particles");
    if (!layer || reduceMotion) return;
    const count = window.innerWidth < 760 ? 16 : 26;
    for (let i = 0; i < count; i++) {
      const dot = document.createElement("span");
      dot.className = "particle";
      const size = 1.5 + Math.random() * 3.5;
      dot.style.left = `${Math.random() * 100}%`;
      dot.style.width = `${size}px`;
      dot.style.height = `${size}px`;
      dot.style.opacity = `${0.25 + Math.random() * 0.5}`;
      dot.style.animationDuration = `${16 + Math.random() * 20}s`;
      dot.style.animationDelay = `${-Math.random() * 24}s`;
      layer.appendChild(dot);
    }
  })();

  /* =========================================================
     PROGRESO Y NAVEGACIÓN
     ========================================================= */
  $("#progress").innerHTML = cards
    .map(() => `<div class="progress-seg"><span class="progress-fill"></span></div>`)
    .join("");
  const segs = $$(".progress-seg");

  /* Celebración (corazones / destellos) en la tarjeta final */
  const celebrate = $("#celebrate");
  let celebrateTimer = null;
  const GLYPHS = ["\u2665", "\u2726", "\u273F", "\u2665", "\u2727"];

  function spawnHeart() {
    if (!celebrate) return;
    const bit = document.createElement("span");
    bit.className = "heart-bit";
    bit.textContent = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
    bit.style.left = `${6 + Math.random() * 88}%`;
    bit.style.fontSize = `${11 + Math.random() * 16}px`;
    bit.style.color = Math.random() > 0.5 ? "#FFD1DC" : "#F8BBD0";
    const duration = 6 + Math.random() * 5;
    bit.style.animationDuration = `${duration}s`;
    celebrate.appendChild(bit);
    window.setTimeout(() => bit.remove(), duration * 1000 + 200);
  }

  function startCelebrate() {
    if (!celebrate || reduceMotion || celebrateTimer) return;
    for (let i = 0; i < 14; i++) window.setTimeout(spawnHeart, i * 160);
    celebrateTimer = window.setInterval(spawnHeart, 520);
  }
  function stopCelebrate() {
    if (celebrateTimer) { window.clearInterval(celebrateTimer); celebrateTimer = null; }
  }

  function update() {
    cards.forEach((card, i) => {
      card.classList.toggle("is-active", i === current);
      card.classList.toggle("is-prev", i < current);
      if (i === current) card.scrollTop = 0;
    });
    segs.forEach((seg, i) => seg.classList.toggle("is-done", i <= current));

    navCount.textContent = `${current + 1} / ${total}`;
    prevBtn.disabled = current === 0;
    nextBtn.disabled = current === total - 1;

    if (current === total - 1) startCelebrate();
    else stopCelebrate();
  }

  function goTo(index) {
    if (index < 0 || index >= total || index === current) return;
    current = index;
    update();
  }

  const next = () => goTo(current + 1);
  const prev = () => goTo(current - 1);

  /* Abrir el archivo */
  $("#openBtn").addEventListener("click", () => {
    cover.classList.remove("is-active");
    story.classList.add("is-active");
    story.setAttribute("aria-hidden", "false");
    current = 0;
    update();
  });

  /* Reiniciar desde el cierre */
  $("#replayBtn").addEventListener("click", () => {
    current = total;
    goTo(0);
  });

  /* Botones discretos */
  prevBtn.addEventListener("click", prev);
  nextBtn.addEventListener("click", next);

  /* Tocar los lados de la pantalla */
  stage.addEventListener("click", (event) => {
    if (event.target.closest("button, a, input, audio")) return;
    const rect = stage.getBoundingClientRect();
    const x = event.clientX - rect.left;
    if (x < rect.width * 0.4) prev();
    else next();
  });

  /* Flechas del teclado (escritorio) */
  document.addEventListener("keydown", (event) => {
    if (!story.classList.contains("is-active")) return;
    if (event.key === "ArrowRight") next();
    if (event.key === "ArrowLeft") prev();
  });

  /* Deslizar en móvil */
  let startX = 0;
  let startY = 0;
  let ignoreSwipe = false;

  story.addEventListener("touchstart", (event) => {
    ignoreSwipe = !!event.target.closest("input, button, a");
    startX = event.changedTouches[0].clientX;
    startY = event.changedTouches[0].clientY;
  }, { passive: true });

  story.addEventListener("touchend", (event) => {
    if (ignoreSwipe) return;
    const dx = event.changedTouches[0].clientX - startX;
    const dy = event.changedTouches[0].clientY - startY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) next();
      else prev();
    }
  }, { passive: true });

  /* =========================================================
     REPRODUCTOR DE AUDIO REAL
     ========================================================= */
  const player = $("#player");
  const audio = $("#audio");
  const playBtn = $("#playBtn");
  const seek = $("#seek");
  const timeCur = $("#timeCur");
  const timeDur = $("#timeDur");
  const audioHint = $("#audioHint");

  const formatTime = (seconds) => {
    if (!isFinite(seconds) || seconds < 0) return "0:00";
    const min = Math.floor(seconds / 60);
    const sec = Math.floor(seconds % 60);
    return `${min}:${String(sec).padStart(2, "0")}`;
  };

  function paintSeek(percent) {
    seek.style.background =
      `linear-gradient(90deg, #FFD1DC 0%, #F8BBD0 ${percent}%, rgba(255,255,255,0.14) ${percent}%)`;
  }
  paintSeek(0);

  playBtn.addEventListener("click", () => {
    if (audio.paused) {
      const attempt = audio.play();
      if (attempt && typeof attempt.catch === "function") {
        attempt.catch(() => { audioHint.hidden = false; });
      }
    } else {
      audio.pause();
    }
  });

  /* El vinilo gira y la onda vibra mientras suena */
  audio.addEventListener("play", () => player.classList.add("is-playing"));
  audio.addEventListener("pause", () => player.classList.remove("is-playing"));

  audio.addEventListener("ended", () => {
    player.classList.remove("is-playing");
    seek.value = 0;
    paintSeek(0);
    timeCur.textContent = "0:00";
  });

  audio.addEventListener("loadedmetadata", () => {
    timeDur.textContent = formatTime(audio.duration);
  });

  audio.addEventListener("timeupdate", () => {
    timeCur.textContent = formatTime(audio.currentTime);
    if (isFinite(audio.duration) && audio.duration > 0) {
      const percent = (audio.currentTime / audio.duration) * 100;
      seek.value = percent;
      paintSeek(percent);
    }
  });

  seek.addEventListener("input", () => {
    if (!isFinite(audio.duration) || audio.duration <= 0) return;
    const percent = Number(seek.value);
    audio.currentTime = (percent / 100) * audio.duration;
    timeCur.textContent = formatTime(audio.currentTime);
    paintSeek(percent);
  });

  /* Si el archivo de audio no existe, se avisa dónde colocarlo */
  audio.addEventListener("error", () => { audioHint.hidden = false; });

  /* =========================================================
     RESPALDO DE FOTOS
     Si /fotos/*.jpg no existe aún, se muestra el nombre exacto
     del archivo en un recuadro elegante en negro y rosa.
     ========================================================= */
  $$(".polaroid-shot").forEach((shot) => {
    const img = shot.querySelector("img");
    if (!img) return;
    const markMissing = () => shot.classList.add("is-missing");
    img.addEventListener("error", markMissing);
    if (img.complete && img.naturalWidth === 0) markMissing();
  });

  /* =========================================================
     LIGHTBOX — tocar una polaroid para verla en grande
     ========================================================= */
  const lightbox = $("#lightbox");
  const lightboxImg = $("#lightboxImg");
  const lightboxClose = $("#lightboxClose");

  function openLightbox(src, alt) {
    if (!lightbox || !src) return;
    lightboxImg.src = src;
    lightboxImg.alt = alt || "";
    lightbox.hidden = false;
    requestAnimationFrame(() => lightbox.classList.add("is-open"));
  }
  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove("is-open");
    window.setTimeout(() => {
      lightbox.hidden = true;
      lightboxImg.src = "";
    }, 300);
  }

  $$("[data-zoom]").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const shot = trigger.querySelector(".polaroid-shot");
      if (shot && shot.classList.contains("is-missing")) return;
      const img = trigger.querySelector("img");
      if (img) openLightbox(img.currentSrc || img.src, img.alt);
    });
  });

  if (lightbox) {
    lightboxClose.addEventListener("click", closeLightbox);
    lightbox.addEventListener("click", (event) => {
      if (event.target === lightbox) closeLightbox();
    });
  }
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && lightbox && !lightbox.hidden) closeLightbox();
  });

  /* =========================================================
     INICIALIZACIÓN
     ========================================================= */
  update();
})();
