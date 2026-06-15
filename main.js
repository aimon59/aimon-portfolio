/* ============================================================
   AIMON PORTFOLIO — main.js
   Three.js 3D scene + cursor + scroll animations + form
   ============================================================ */

import * as THREE from 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.module.js';

/* ─── CURSOR ──────────────────────────────────────────────── */
const dot  = document.getElementById('cursor-dot');
const ring = document.getElementById('cursor-ring');
let mx = 0, my = 0, rx = 0, ry = 0;

document.addEventListener('mousemove', e => {
  mx = e.clientX; my = e.clientY;
  dot.style.left  = mx + 'px';
  dot.style.top   = my + 'px';
});

(function lerpRing() {
  rx += (mx - rx) * 0.10;
  ry += (my - ry) * 0.10;
  ring.style.left = rx + 'px';
  ring.style.top  = ry + 'px';
  requestAnimationFrame(lerpRing);
})();

/* ─── THREE.JS SCENE ──────────────────────────────────────── */
const canvas = document.getElementById('three-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x000000, 0);

const scene  = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.z = 50;

/* — Stars particle system — */
const starCount = 3000;
const starGeo   = new THREE.BufferGeometry();
const positions  = new Float32Array(starCount * 3);
const sizes      = new Float32Array(starCount);
const colors     = new Float32Array(starCount * 3);

const palette = [
  new THREE.Color('#7c5cfc'),
  new THREE.Color('#fc5cf5'),
  new THREE.Color('#5cf4fc'),
  new THREE.Color('#ffffff'),
  new THREE.Color('#b45cf5'),
];

for (let i = 0; i < starCount; i++) {
  positions[i*3]   = (Math.random() - 0.5) * 200;
  positions[i*3+1] = (Math.random() - 0.5) * 200;
  positions[i*3+2] = (Math.random() - 0.5) * 200;
  sizes[i] = Math.random() * 2.5 + 0.3;
  const c = palette[Math.floor(Math.random() * palette.length)];
  colors[i*3]   = c.r;
  colors[i*3+1] = c.g;
  colors[i*3+2] = c.b;
}

starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
starGeo.setAttribute('size',     new THREE.BufferAttribute(sizes,     1));
starGeo.setAttribute('color',    new THREE.BufferAttribute(colors,    3));

const starMat = new THREE.ShaderMaterial({
  uniforms: {
    uTime:       { value: 0 },
    uPixelRatio: { value: renderer.getPixelRatio() },
  },
  vertexShader: `
    attribute float size;
    attribute vec3 color;
    varying vec3 vColor;
    varying float vAlpha;
    uniform float uTime;
    uniform float uPixelRatio;
    void main() {
      vColor = color;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      float dist = length(mv.xyz);
      vAlpha = smoothstep(100.0, 10.0, dist) * (0.6 + 0.4 * sin(uTime * 1.5 + position.x * 0.5));
      gl_PointSize = size * uPixelRatio * (60.0 / -mv.z);
      gl_Position = projectionMatrix * mv;
    }
  `,
  fragmentShader: `
    varying vec3 vColor;
    varying float vAlpha;
    void main() {
      vec2 uv = gl_PointCoord - 0.5;
      float d = length(uv);
      if (d > 0.5) discard;
      float alpha = (1.0 - d * 2.0) * vAlpha;
      gl_FragColor = vec4(vColor, alpha);
    }
  `,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  vertexColors: true,
});

scene.add(new THREE.Points(starGeo, starMat));

/* — Floating torus knots — */
const torusGeo = new THREE.TorusKnotGeometry(8, 2.5, 200, 24);
const torusMat = new THREE.MeshBasicMaterial({
  color: 0x7c5cfc,
  wireframe: true,
  transparent: true,
  opacity: 0.06,
});
const torus = new THREE.Mesh(torusGeo, torusMat);
torus.position.set(30, -10, -20);
scene.add(torus);

const torus2Mat = new THREE.MeshBasicMaterial({
  color: 0xfc5cf5,
  wireframe: true,
  transparent: true,
  opacity: 0.05,
});
const torus2 = new THREE.Mesh(new THREE.TorusGeometry(12, 3, 24, 60), torus2Mat);
torus2.position.set(-35, 15, -30);
scene.add(torus2);

/* — Icosahedron center piece — */
const icoGeo = new THREE.IcosahedronGeometry(6, 1);
const icoMat = new THREE.MeshBasicMaterial({
  color: 0x5cf4fc,
  wireframe: true,
  transparent: true,
  opacity: 0.04,
});
const ico = new THREE.Mesh(icoGeo, icoMat);
ico.position.set(-20, -20, -10);
scene.add(ico);

/* — Nebula planes — */
function makeNebula(color, x, y, z, scale) {
  const geo = new THREE.PlaneGeometry(80, 80);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uTime:  { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec2 c = vUv - 0.5;
        float d = length(c);
        float a = smoothstep(0.5, 0.0, d) * 0.08 * (0.8 + 0.2 * sin(uTime * 0.5));
        gl_FragColor = vec4(uColor, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.scale.setScalar(scale);
  return { mesh, mat };
}

const nebulas = [
  makeNebula('#7c5cfc', 0,  10, -60, 1.8),
  makeNebula('#fc5cf5', 40, -20, -80, 1.4),
  makeNebula('#5cf4fc', -40, 20, -70, 1.2),
];
nebulas.forEach(n => scene.add(n.mesh));

/* — Mouse parallax — */
let targetX = 0, targetY = 0;
document.addEventListener('mousemove', e => {
  targetX = (e.clientX / window.innerWidth  - 0.5) * 0.3;
  targetY = (e.clientY / window.innerHeight - 0.5) * 0.2;
});

/* — Resize — */
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  starMat.uniforms.uPixelRatio.value = renderer.getPixelRatio();
});

/* — Animate loop — */
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();

  starMat.uniforms.uTime.value = t;
  nebulas.forEach(n => n.mat.uniforms.uTime.value = t);

  torus.rotation.x  = t * 0.12;
  torus.rotation.y  = t * 0.18;
  torus2.rotation.x = t * 0.08;
  torus2.rotation.z = t * 0.10;
  ico.rotation.y    = t * 0.15;
  ico.rotation.x    = t * 0.08;

  // Parallax
  camera.position.x += (targetX * 8 - camera.position.x) * 0.04;
  camera.position.y += (-targetY * 6 - camera.position.y) * 0.04;
  camera.lookAt(scene.position);

  renderer.render(scene, camera);
}
animate();

/* ─── HERO CARD MOUSE TILT ────────────────────────────────── */
const heroCard = document.querySelector('.hero-card');
if (heroCard) {
  document.addEventListener('mousemove', e => {
    const rect = heroCard.getBoundingClientRect();
    const cx = rect.left + rect.width  / 2;
    const cy = rect.top  + rect.height / 2;
    const dx = (e.clientX - cx) / (window.innerWidth  / 2);
    const dy = (e.clientY - cy) / (window.innerHeight / 2);
    heroCard.style.transform = `rotateY(${dx * 18}deg) rotateX(${-dy * 12}deg)`;
    heroCard.style.setProperty('--mx', `${(e.clientX - rect.left) / rect.width  * 100}%`);
    heroCard.style.setProperty('--my', `${(e.clientY - rect.top)  / rect.height * 100}%`);
  });
  document.addEventListener('mouseleave', () => {
    heroCard.style.transform = '';
  });
}

/* ─── SCROLL REVEAL ───────────────────────────────────────── */
const revealEls = document.querySelectorAll('.reveal, .reveal-left, .reveal-right');
const revealObs = new IntersectionObserver((entries) => {
  entries.forEach((e, i) => {
    if (e.isIntersecting) {
      e.target.style.transitionDelay = `${(i % 4) * 0.07}s`;
      e.target.classList.add('visible');
    }
  });
}, { threshold: 0.12 });
revealEls.forEach(el => revealObs.observe(el));

/* ─── SKILL BARS ──────────────────────────────────────────── */
const barObs = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.querySelectorAll('.sk-fill').forEach(bar => {
        setTimeout(() => { bar.style.width = bar.dataset.w + '%'; }, 300);
      });
    }
  });
}, { threshold: 0.3 });
document.querySelectorAll('.sk-card').forEach(c => barObs.observe(c));

/* ─── COUNTER ANIMATION ───────────────────────────────────── */
function animateCount(el, target, suffix = '') {
  let start = 0;
  const step = target / 60;
  const tick = () => {
    start = Math.min(start + step, target);
    el.textContent = Math.round(start) + suffix;
    if (start < target) requestAnimationFrame(tick);
  };
  tick();
}
const countObs = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      const el = e.target;
      const val = parseInt(el.dataset.count);
      const sfx = el.dataset.suffix || '';
      animateCount(el, val, sfx);
      countObs.unobserve(el);
    }
  });
}, { threshold: 0.5 });
document.querySelectorAll('[data-count]').forEach(el => countObs.observe(el));

/* ─── CONTACT FORM ────────────────────────────────────────── */
const form    = document.getElementById('contact-form');
const success = document.getElementById('form-success');

if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('.form-submit');
    btn.textContent = 'Sending…';
    btn.style.opacity = '0.7';

    // Netlify handles the form submission automatically
    const data = new FormData(form);
    try {
      await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(data).toString(),
      });
      form.style.display = 'none';
      success.classList.add('show');
    } catch {
      btn.textContent = 'Send Message →';
      btn.style.opacity = '1';
      alert('Something went wrong. Please email me directly!');
    }
  });
}

/* ─── TYPED HERO SUBTITLE ─────────────────────────────────── */
const typedEl = document.getElementById('typed-role');
const roles   = ['UI/UX Designer', 'Creative Thinker', 'Problem Solver', 'Student & Builder'];
let ri = 0, ci = 0, deleting = false;

function type() {
  const current = roles[ri];
  if (!deleting) {
    typedEl.textContent = current.slice(0, ++ci);
    if (ci === current.length) { deleting = true; setTimeout(type, 1800); return; }
  } else {
    typedEl.textContent = current.slice(0, --ci);
    if (ci === 0) { deleting = false; ri = (ri + 1) % roles.length; }
  }
  setTimeout(type, deleting ? 50 : 90);
}
if (typedEl) type();

/* ─── NAV ACTIVE LINK ─────────────────────────────────────── */
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.nav-links a');
window.addEventListener('scroll', () => {
  let current = '';
  sections.forEach(s => { if (window.scrollY >= s.offsetTop - 120) current = s.id; });
  navLinks.forEach(a => {
    a.style.color = a.getAttribute('href') === `#${current}` ? 'var(--white)' : '';
  });
}, { passive: true });
