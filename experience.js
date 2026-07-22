const COPY = {
  zh: { gesture: '双指按住星盘' },
  en: { gesture: 'TWO FINGERS ON THE GALAXY' }
};

function locale() {
  const stored = localStorage.getItem('game_locale');
  if (stored === 'zh' || stored === 'en') return stored;
  return navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

class Tone {
  constructor() {
    this.ctx = null;
  }

  unlock() {
    if (!this.ctx) this.ctx = new AudioContext();
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  play(from, to, duration, type = 'sine', gain = 0.012) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const volume = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), now + duration);
    volume.gain.setValueAtTime(0.0001, now);
    volume.gain.exponentialRampToValueAtTime(gain, now + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(volume).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }
}

export class GalaxyWellExperience {
  constructor({ onPointer, controls }) {
    this.onPointer = onPointer;
    this.controls = controls;
    this.copy = COPY[locale()];
    this.hint = document.querySelector('[data-hint]');
    this.cursor = document.querySelector('[data-well]');
    this.guide = document.querySelector('[data-guide]');
    this.state = 'idle';
    this.startedAt = 0;
    this.charge = 0;
    this.pointerId = null;
    this.x = innerWidth * 0.67;
    this.y = innerHeight * 0.58;
    this.synthetic = false;
    this.demoTimer = null;
    this.fullTonePlayed = false;
    this.tone = new Tone();
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.touchPoints = new Map();
    this.effectTouchIds = new Set();
    this.defaultTwoTouchAction = controls.touches.TWO;

    this.bind();
    this.setState('idle');
  }

  armDemo() {
    if (!this.reduced && this.state === 'idle') {
      this.demoTimer = setTimeout(() => this.startDemo(), 1100);
    }
  }

  bind() {
    window.addEventListener('pointerdown', (event) => this.onTouchDown(event), true);
    window.addEventListener('pointermove', (event) => this.onTouchMove(event), true);
    window.addEventListener('pointerup', (event) => this.onTouchEnd(event), true);
    window.addEventListener('pointercancel', (event) => this.onTouchEnd(event), true);
    window.addEventListener('keydown', (event) => {
      if (event.code !== 'Space' || event.repeat || this.state !== 'idle') return;
      event.preventDefault();
      this.cancelDemo();
      this.tone.unlock();
      this.tone.play(68, 68, 0.12);
      this.begin(innerWidth / 2, innerHeight / 2, false);
    });
    window.addEventListener('keyup', (event) => {
      if (event.code === 'Space' && this.state === 'charging') this.finishCharge();
    });
  }

  onTouchDown(event) {
    if (event.pointerType !== 'touch') return;
    this.touchPoints.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (this.touchPoints.size !== 2 || this.state !== 'idle') return;
    const points = [...this.touchPoints.entries()];
    const radius = Math.min(innerWidth, innerHeight) * 0.42;
    const insideGalaxy = points.every(([, point]) => Math.hypot(point.x - innerWidth / 2, point.y - innerHeight / 2) <= radius);
    if (!insideGalaxy) return;

    this.controls.touches.TWO = -1;
    this.effectTouchIds = new Set(points.map(([id]) => id));
    const x = (points[0][1].x + points[1][1].x) / 2;
    const y = (points[0][1].y + points[1][1].y) / 2;
    this.tone.unlock();
    this.tone.play(68, 68, 0.12);
    this.begin(x, y, false);
  }

  onTouchMove(event) {
    if (event.pointerType !== 'touch' || !this.touchPoints.has(event.pointerId)) return;
    this.touchPoints.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (this.state !== 'charging' || !this.effectTouchIds.has(event.pointerId)) return;
    const points = [...this.effectTouchIds].map((id) => this.touchPoints.get(id)).filter(Boolean);
    if (points.length === 2) this.move((points[0].x + points[1].x) / 2, (points[0].y + points[1].y) / 2);
  }

  onTouchEnd(event) {
    if (event.pointerType !== 'touch') return;
    const wasEffectTouch = this.effectTouchIds.has(event.pointerId);
    this.touchPoints.delete(event.pointerId);
    this.effectTouchIds.delete(event.pointerId);
    if (wasEffectTouch && this.state === 'charging') this.finishCharge();
    if (this.touchPoints.size === 0) {
      this.effectTouchIds.clear();
      this.controls.touches.TWO = this.defaultTwoTouchAction;
    }
  }

  begin(x, y, synthetic) {
    this.synthetic = synthetic;
    this.startedAt = performance.now();
    this.fullTonePlayed = false;
    this.charge = 0;
    this.move(x, y);
    this.setState('charging');
    this.cursor.classList.add('is-visible');
    this.guide.classList.toggle('is-visible', synthetic);
    if (!synthetic) this.hint.classList.add('is-discovered');
  }

  move(x, y) {
    this.x = x;
    this.y = y;
    this.onPointer(x, y);
    const tx = `${x}px`;
    const ty = `${y}px`;
    this.cursor.style.setProperty('--x', tx);
    this.cursor.style.setProperty('--y', ty);
    this.guide.style.setProperty('--x', tx);
    this.guide.style.setProperty('--y', ty);
  }

  finishCharge() {
    if (this.state !== 'charging') return;
    const held = performance.now() - this.startedAt;
    if (held < 450) {
      this.cursor.classList.remove('is-visible');
      this.guide.classList.remove('is-visible');
      this.setState('idle');
      return;
    }
    this.charge = Math.min(1, held / 1800);
    this.startedAt = performance.now();
    this.setState('collapse');
    if (!this.synthetic) this.tone.play(95, 48, 0.62, 'sine', 0.018);
  }

  setState(next) {
    this.state = next;
    this.hint.textContent = this.copy.gesture;
    document.documentElement.dataset.phase = next;
  }

  startDemo() {
    if (this.state !== 'idle') return;
    this.begin(innerWidth * 0.67, innerHeight * 0.58, true);
    setTimeout(() => {
      if (this.synthetic && this.state === 'charging') this.finishCharge();
    }, 1350);
  }

  cancelDemo() {
    clearTimeout(this.demoTimer);
    if (!this.synthetic) return;
    this.synthetic = false;
    this.guide.classList.remove('is-visible');
    this.cursor.classList.remove('is-visible');
    this.setState('idle');
  }

  update(now) {
    let active = false;
    let force = 7;
    let radius = 10;
    let bloom = 0.2;
    const elapsed = now - this.startedAt;

    if (this.state === 'charging') {
      this.charge = Math.min(1, elapsed / 1800);
      active = true;
      force = 7 + 4 * this.charge;
      radius = 6 + 4 * this.charge;
      this.cursor.style.setProperty('--charge', this.charge);
      if (this.charge >= 1 && !this.fullTonePlayed) {
        this.fullTonePlayed = true;
        if (!this.synthetic) this.tone.play(150, 150, 0.08, 'triangle', 0.009);
      }
    } else if (this.state === 'collapse') {
      active = true;
      force = -10 - 12 * this.charge;
      radius = 9 + 7 * this.charge;
      bloom = 0.2 + 0.16 * Math.min(1, elapsed / 620);
      if (elapsed >= 620) {
        this.startedAt = now;
        this.setState('release');
        if (!this.synthetic) {
          this.tone.play(48, 720, 0.3, 'sine', 0.018);
          this.tone.play(180, 180, 0.22, 'triangle', 0.01);
        }
      }
    } else if (this.state === 'release') {
      active = true;
      force = 18 + 18 * this.charge;
      radius = 9 + 7 * this.charge;
      bloom = this.reduced ? 0.38 : 0.62;
      if (elapsed >= 260) {
        this.startedAt = now;
        this.setState('recover');
        this.cursor.classList.remove('is-visible');
        this.guide.classList.remove('is-visible');
      }
    } else if (this.state === 'recover') {
      bloom = 0.2 + 0.16 * Math.max(0, 1 - elapsed / 700);
      if (elapsed >= 2200) {
        this.synthetic = false;
        this.setState('idle');
      }
    }

    return { active, force, radius, bloom };
  }
}
