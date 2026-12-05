/* ==========================================================
   script.js — lógica compartida de todo el sitio.
   Cada bloque comprueba que sus elementos existan antes de
   engancharse, así este mismo archivo sirve para todas las
   páginas (index, portafolio, categorías, contacto, etc.)
   sin duplicar código ni romper páginas que no tienen cierto
   componente (slider, filtros, canvas...).
   ========================================================== */

// ── PREFERENCIA DE MOVIMIENTO REDUCIDO ───────────────────
// Si la persona pidió reducir el movimiento en su sistema, no se inician
// las partículas ni el avance automático del slider.
const prefersReducedMotion =
  window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── SCROLL REVEAL ────────────────────────────────────────
const reveals = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const obs = new IntersectionObserver(entries => {
    entries.forEach((e, i) => {
      if (e.isIntersecting) {
        setTimeout(() => e.target.classList.add('visible'), i * 60);
      }
    });
  }, { threshold: 0.1 });
  reveals.forEach(r => obs.observe(r));
} else {
  // Navegadores sin IntersectionObserver: mostrar todo de una vez
  reveals.forEach(r => r.classList.add('visible'));
}

// ── FILTRO DE PORTAFOLIO (solo existe en index.html) ─────
const filterBtns = document.querySelectorAll('.filter-btn');
const portItems = document.querySelectorAll('.port-item');
filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const f = btn.dataset.filter;

    const categoryCounts = {};
    portItems.forEach(item => {
      if (f === 'all') {
        const cat = item.dataset.cat;
        if (!categoryCounts[cat]) categoryCounts[cat] = 0;

        item.style.display = categoryCounts[cat] < 3 ? '' : 'none';
        if (item.style.display === '') categoryCounts[cat]++;
      } else {
        item.style.display = item.dataset.cat === f ? '' : 'none';
      }
    });
  });
});
document.querySelector('.filter-btn.active')?.click();

// ── NAV: estilo al hacer scroll + sección activa ─────────
const nav = document.querySelector('nav');
const sectionIds = document.querySelectorAll('section[id]');
const menuLinks = document.querySelectorAll('.nav-links a');

// Agrega .is-scrolled a la barra cuando se ha bajado más de 60px
function updateNavScrolled() {
  if (nav) nav.classList.toggle('is-scrolled', window.scrollY > 60);
}
updateNavScrolled(); // por si la página se abre a mitad de scroll

window.addEventListener('scroll', () => {
  updateNavScrolled();

  let current = '';
  sectionIds.forEach(section => {
    if (window.scrollY >= section.offsetTop - 180) {
      current = section.getAttribute('id');
    }
  });

  menuLinks.forEach(link => {
    link.classList.remove('active');
    if (current && link.getAttribute('href')?.includes(current)) {
      link.classList.add('active');
    }
  });
});

// ── FONDO DE PARTÍCULAS ──────────────────────────────────
const canvas = document.getElementById('bgCanvas');
if (canvas && !prefersReducedMotion) {
  const ctx = canvas.getContext('2d');

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  const PARTICLE_COUNT = 55;
  const ORANGE = '226,103,46';

  class Particle {
    constructor() { this.reset(true); }
    reset(initial) {
      this.x = Math.random() * canvas.width;
      this.y = initial ? Math.random() * canvas.height : canvas.height + 10;
      this.r = Math.random() * 1.2 + 0.2;          // tamaño diminuto
      this.vy = -(Math.random() * 0.25 + 0.08);    // deriva lenta hacia arriba
      this.vx = (Math.random() - 0.5) * 0.12;
      this.life = 0;
      this.maxLife = Math.random() * 300 + 200;
      this.type = Math.random() < 0.25 ? 'line' : 'dot'; // 25% son líneas cortas
      this.len = Math.random() * 18 + 6;
    }
    update() {
      this.x += this.vx;
      this.y += this.vy;
      this.life++;
      if (this.life > this.maxLife || this.y < -20) this.reset(false);
    }
    draw() {
      const progress = this.life / this.maxLife;
      const alpha = progress < 0.15 ? progress / 0.15 : progress > 0.75 ? (1 - progress) / 0.25 : 1;
      const a = alpha * 0.18; // muy sutil

      ctx.save();
      if (this.type === 'dot') {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${ORANGE},${a})`;
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(this.x + this.vx * 20, this.y + this.len);
        ctx.strokeStyle = `rgba(${ORANGE},${a * 0.6})`;
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  const particles = Array.from({ length: PARTICLE_COUNT }, () => new Particle());

  function animCanvas() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => { p.update(); p.draw(); });
    requestAnimationFrame(animCanvas);
  }
  animCanvas();
}

// ── MENÚ MÓVIL ────────────────────────────────────────────
const navToggle = document.querySelector('.nav-toggle');
const navLinks = document.querySelector('.nav-links');

if (navToggle && navLinks) {
  navToggle.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('active');
    navToggle.classList.toggle('active', isOpen);
    navToggle.setAttribute('aria-expanded', String(isOpen));
  });

  navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('active');
      navToggle.classList.remove('active');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });
}

// ── SLIDER DE PORTAFOLIO (inicio y páginas de categoría) ─
// Un solo código para todos los sliders (#slider). El avance automático
// se pausa con el cursor encima o con la pestaña oculta, y no se activa
// con movimiento reducido. Con el foco en el slider, ← y → cambian de slide.
document.addEventListener('DOMContentLoaded', () => {
  const slider = document.getElementById('slider');
  if (!slider) return; // esta página no tiene slider

  const slides = slider.querySelectorAll('.hero-slide');
  const dotsContainer = slider.querySelector('.dots');
  const btnNext = slider.querySelector('.next');
  const btnPrev = slider.querySelector('.prev');
  if (!slides.length || !dotsContainer || !btnNext || !btnPrev) return;

  let index = 0;
  let interval;

  slides.forEach((_, i) => {
    const dot = document.createElement('div');
    dot.className = 'dot' + (i === 0 ? ' active' : '');
    dot.addEventListener('click', (e) => {
      e.stopPropagation();
      goTo(i);
    });
    dotsContainer.appendChild(dot);
  });

  const dots = dotsContainer.querySelectorAll('.dot');

  // Las diapositivas ocultas no reciben foco ni clics (sus enlaces quedan inactivos)
  function syncInert() {
    slides.forEach((s, k) => s.toggleAttribute('inert', k !== index));
  }

  // Miniaturas: si la página tiene un contenedor .slider-thumbs,
  // se crea una miniatura por cada diapositiva del slider.
  const thumbsContainer = document.querySelector('.slider-thumbs');
  const thumbs = [];
  if (thumbsContainer) {
    slides.forEach((slide, i) => {
      // La imagen puede venir como fondo del slide o como <img> dentro de él
      const match = /url\(\s*["']?(.*?)["']?\s*\)/.exec(slide.style.backgroundImage || '');
      const innerImg = slide.querySelector('.content img');
      const src = match ? match[1] : (innerImg ? innerImg.getAttribute('src') : '');
      if (!src) return;
      const label = slide.querySelector('.slide-label');
      const title = label ? label.textContent.replace(/\s+/g, ' ').trim() : 'Trabajo ' + (i + 1);

      const asGrid = thumbsContainer.dataset.style === 'grid';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = (asGrid ? 'port-item slider-thumb-card' : 'slider-thumb') + (i === 0 ? ' active' : '');
      btn.setAttribute('aria-label', 'Ver ' + title);

      const img = document.createElement('img');
      img.src = src;
      img.alt = title;
      img.loading = 'lazy';

      if (asGrid) {
        // Misma estructura que las tarjetas del portafolio del index
        btn.innerHTML =
          '<div class="port-overlay"><div class="port-info">' +
          '<div class="port-cat"></div><div class="port-title"></div>' +
          '</div></div>';
        btn.querySelector('.port-cat').textContent = thumbsContainer.dataset.catLabel || '';
        btn.querySelector('.port-title').textContent = title;
        btn.prepend(img);
      } else {
        const cap = document.createElement('span');
        cap.className = 'slider-thumb-caption';
        cap.textContent = title;
        btn.append(img, cap);
      }
      btn.addEventListener('click', () => {
        goTo(i);
        slider.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      thumbsContainer.appendChild(btn);
      thumbs[i] = btn;
    });
  }

  function goTo(i) {
    slides[index].classList.remove('active');
    dots[index].classList.remove('active');
    if (thumbs[index]) thumbs[index].classList.remove('active');
    index = i;
    slides[index].classList.add('active');
    dots[index].classList.add('active');
    if (thumbs[index]) thumbs[index].classList.add('active');
    syncInert();
    resetAuto();
  }

  function next() { goTo((index + 1) % slides.length); }
  function prev() { goTo((index - 1 + slides.length) % slides.length); }

  btnNext.addEventListener('click', (e) => { e.stopPropagation(); next(); });
  btnPrev.addEventListener('click', (e) => { e.stopPropagation(); prev(); });

  // Click a la derecha/izquierda del slide para avanzar/retroceder
  slider.addEventListener('click', (e) => {
    if (e.target.closest('.content, img, button')) return;
    const mid = window.innerWidth / 2;
    e.clientX > mid ? next() : prev();
  });

  // Teclado: ← y → cuando el slider (o algo dentro de él) tiene el foco
  slider.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
  });

  // Avance automático cada 5 s: no con movimiento reducido, y en pausa
  // mientras el cursor está encima o la pestaña no está visible
  let hovering = false;
  function startAuto() {
    clearInterval(interval);
    if (prefersReducedMotion || hovering || document.hidden) return;
    interval = setInterval(next, 5000);
  }
  function resetAuto() { startAuto(); }

  slider.addEventListener('mouseenter', () => { hovering = true; clearInterval(interval); });
  slider.addEventListener('mouseleave', () => { hovering = false; startAuto(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearInterval(interval);
    else startAuto();
  });

  syncInert();
  startAuto();
});

// ── PROGRAMAS: porcentaje de dominio por casilla ─────────
// Pasa data-pct a la variable --pct (ancho de la barra) y, como en
// celular no hay hover, al tocar una casilla alterna .is-active y cierra
// la que estuviera abierta.
document.addEventListener('DOMContentLoaded', () => {
  const toolBoxes = document.querySelectorAll('.tool-box[data-pct]');
  if (!toolBoxes.length) return;

  toolBoxes.forEach(box => {
    box.style.setProperty('--pct', box.dataset.pct + '%');

    box.addEventListener('click', () => {
      const willOpen = !box.classList.contains('is-active');
      toolBoxes.forEach(b => b.classList.remove('is-active'));
      if (willOpen) box.classList.add('is-active');
    });
  });

  // Tocar fuera de las casillas cierra la que esté abierta
  document.addEventListener('click', e => {
    if (!e.target.closest('.tool-box')) {
      toolBoxes.forEach(b => b.classList.remove('is-active'));
    }
  });

  // Indicación "Pasa el cursor / Toca…": se oculta en la primera interacción
  // y no vuelve a aparecer en la misma visita (sessionStorage).
  const hint = document.querySelector('.tools-hint');
  const HINT_KEY = 'toolsHintSeen';
  if (hint) {
    let seen = false;
    try { seen = sessionStorage.getItem(HINT_KEY) === '1'; } catch (err) { /* sin almacenamiento */ }
    if (seen) hint.classList.add('is-hidden');

    const hideHint = () => {
      if (hint.classList.contains('is-hidden')) return;
      hint.classList.add('is-hidden');
      try { sessionStorage.setItem(HINT_KEY, '1'); } catch (err) { /* sin almacenamiento */ }
    };
    toolBoxes.forEach(box => {
      box.addEventListener('mouseenter', hideHint);
      box.addEventListener('click', hideHint);
      box.addEventListener('focus', hideHint);
    });
  }

  // Demostración automática: la primera vez que la sección entra en pantalla,
  // Illustrator muestra su porcentaje y su barra durante 1,5 s. Una sola vez,
  // y nunca si la persona pidió reducir el movimiento.
  const toolsSection = document.querySelector('.tools');
  const demoBox = toolBoxes[0]; // Illustrator
  if (toolsSection && demoBox && !prefersReducedMotion && 'IntersectionObserver' in window) {
    const demoObs = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      demoObs.disconnect();
      // Pequeña espera para que termine la animación de aparición (.reveal)
      setTimeout(() => {
        demoBox.classList.add('is-demo');
        setTimeout(() => demoBox.classList.remove('is-demo'), 1500);
      }, 700);
    }, { threshold: 0.3 });
    demoObs.observe(toolsSection);
  }
});

// ── VIDEOS NATIVOS: solo uno a la vez ──────────────────────
// Si la página tiene más de un <video> (MP4 propios), al reproducir uno
// se pausan los demás. Los iframes de Drive o YouTube no se pueden controlar.
document.addEventListener('DOMContentLoaded', () => {
  const videos = document.querySelectorAll('video');
  if (videos.length < 2) return;

  videos.forEach(video => {
    video.addEventListener('play', () => {
      videos.forEach(other => { if (other !== video) other.pause(); });
    });
  });
});

// ── ACCESIBILIDAD (contraste, tamaño de fuente, lector) ──
document.addEventListener('DOMContentLoaded', () => {
  const accBtn = document.createElement('button');
  accBtn.className = 'acc-toggle';
  accBtn.innerHTML = '♿';
  accBtn.setAttribute('aria-label', 'Opciones de accesibilidad');
  document.body.appendChild(accBtn);

  const accPanel = document.createElement('div');
  accPanel.className = 'acc-panel';
  accPanel.innerHTML = `
    <button class="acc-btn" id="btn-contrast">👁️ Alto Contraste</button>
    <button class="acc-btn" id="btn-fontsize">A⁺ Aumentar Fuente</button>
    <button class="acc-btn" id="btn-reader">🔊 Leer Texto</button>
  `;
  document.body.appendChild(accPanel);

  accBtn.addEventListener('click', () => accPanel.classList.toggle('active'));

  document.addEventListener('click', (e) => {
    if (accPanel.classList.contains('active') && !accPanel.contains(e.target) && e.target !== accBtn) {
      accPanel.classList.remove('active');
    }
  });

  let elementToHighlight = null;
  let originalText = '';

  document.getElementById('btn-contrast').addEventListener('click', () => {
    document.body.classList.toggle('high-contrast');
  });

  document.getElementById('btn-fontsize').addEventListener('click', () => {
    document.body.classList.toggle('font-large');
  });

  document.getElementById('btn-reader').addEventListener('click', () => {
    // Algunos navegadores no tienen síntesis de voz: no hacer nada en vez de fallar
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return;

    // Si ya se está leyendo algo, detenerlo y restaurar el texto original
    if (elementToHighlight) {
      elementToHighlight.textContent = originalText;
    }
    window.speechSynthesis.cancel();

    elementToHighlight = null;
    originalText = '';

    let targetEl = null;
    const activeSlideLabel = document.querySelector('.hero-slide.active .slide-label');
    const mainTitle = document.querySelector('h1, h2');

    if (activeSlideLabel) targetEl = activeSlideLabel;
    else if (mainTitle) targetEl = mainTitle;

    const textToRead = targetEl ? targetEl.textContent : document.title;
    if (!textToRead) return;

    const utterance = new SpeechSynthesisUtterance(textToRead);
    utterance.lang = 'es-ES';

    // Solo resaltar si el elemento no tiene hijos complejos (evita romper el diseño)
    if (targetEl && targetEl.children.length === 0) {
      elementToHighlight = targetEl;
      originalText = textToRead;

      utterance.onboundary = (event) => {
        if (event.name === 'word') {
          const { charIndex, charLength } = event;
          elementToHighlight.innerHTML =
            originalText.substring(0, charIndex) +
            `<span class="tts-highlight">${originalText.substring(charIndex, charIndex + charLength)}</span>` +
            originalText.substring(charIndex + charLength);
        }
      };

      utterance.onend = () => {
        if (elementToHighlight) {
          elementToHighlight.textContent = originalText;
          elementToHighlight = null;
          originalText = '';
        }
      };
    }

    window.speechSynthesis.speak(utterance);
  });
});
