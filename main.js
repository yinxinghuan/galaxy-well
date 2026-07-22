import * as THREE from 'three/webgpu';
import { pass } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GalaxySimulation } from './galaxy.js';
import { GalaxyUI } from './ui.js';
import { GalaxyWellExperience } from './experience.js';

const baseline = new URLSearchParams(location.search).get('baseline') === '1';
document.documentElement.classList.add(baseline ? 'baseline' : 'product');

const config = {
  starCount: 750000, rotationSpeed: 0.1, spiralTightness: 1.75,
  mouseForce: 7.0, mouseRadius: 10.0, galaxyRadius: 13.0,
  galaxyThickness: 3, armCount: 2, armWidth: 2.25, randomness: 1.8,
  particleSize: 0.06, starBrightness: 0.3, denseStarColor: '#1885ff',
  sparseStarColor: '#ffb28a', bloomStrength: 0.2, bloomRadius: 0.2,
  bloomThreshold: 0.1, cloudCount: 5000, cloudSize: 3,
  cloudOpacity: 0.02, cloudTintColor: '#ffdace'
};

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 1000);
camera.position.set(0, 12, 17);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGPURenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enabled = baseline;
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.minDistance = 5;
controls.maxDistance = 30;
controls.target.set(0, -2, 0);

let postProcessing = null;
let bloomPassNode = null;
const mouse3D = new THREE.Vector3();
const raycaster = new THREE.Raycaster();
const intersectionPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
let baselinePressed = false;

function updatePointerWorld(clientX, clientY) {
  const pointer = new THREE.Vector2(clientX / innerWidth * 2 - 1, -(clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  raycaster.ray.intersectPlane(intersectionPlane, mouse3D);
}

if (baseline) {
  window.addEventListener('mousedown', () => baselinePressed = true);
  window.addEventListener('mouseup', () => baselinePressed = false);
  window.addEventListener('mousemove', (event) => updatePointerWorld(event.clientX, event.clientY));
}

function createStarryBackground(count = 5000) {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const radius = 100 + Math.random() * 100;
    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = radius * Math.cos(phi);
    const color = 0.8 + Math.random() * 0.2;
    const tint = Math.random();
    colors[i * 3] = tint < 0.1 ? color * 0.8 : color;
    colors[i * 3 + 1] = tint < 0.1 ? color * 0.9 : tint < 0.2 ? color * 0.8 : color;
    colors[i * 3 + 2] = tint < 0.1 ? color : tint < 0.2 ? color * 0.6 : color;
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({ size: 0.3, vertexColors: true, transparent: true, opacity: 0.8, sizeAttenuation: true });
  scene.add(new THREE.Points(geometry, material));
}

const cloudTexture = new THREE.TextureLoader().load('./cloud.png');
const galaxy = new GalaxySimulation(scene, config, cloudTexture);
galaxy.createGalaxySystem();
galaxy.createClouds();
createStarryBackground();

function setupBloom() {
  const scenePass = pass(scene, camera);
  const color = scenePass.getTextureNode();
  bloomPassNode = bloom(color);
  bloomPassNode.threshold.value = config.bloomThreshold;
  bloomPassNode.strength.value = config.bloomStrength;
  bloomPassNode.radius.value = config.bloomRadius;
  postProcessing.outputNode = color.add(bloomPassNode);
}

let ui = null;
if (baseline) {
  ui = new GalaxyUI(config, {
    onUniformChange: (key, value) => galaxy.updateUniforms({ [key]: value }),
    onBloomChange: (property, value) => { if (bloomPassNode) bloomPassNode[property].value = value; },
    onStarCountChange: (count) => { galaxy.updateStarCount(count); document.querySelector('#star-count').textContent = count.toLocaleString(); },
    onCloudCountChange: (count) => { galaxy.updateUniforms({ cloudCount: count }); galaxy.createClouds(); },
    onCloudTintChange: (color) => { galaxy.updateUniforms({ cloudTintColor: color }); galaxy.createClouds(); },
    onRegenerate: () => { galaxy.updateUniforms(config); galaxy.createClouds(); galaxy.regenerate(); }
  });
}

const experience = baseline ? null : new GalaxyWellExperience({ onPointer: updatePointerWorld });
let frameCount = 0;
let fpsTime = performance.now();
let lastFrame = performance.now();

async function animate(now = performance.now()) {
  requestAnimationFrame(animate);
  const delta = Math.min((now - lastFrame) / 1000, 0.033);
  lastFrame = now;
  controls.update();
  let active = baselinePressed;
  if (experience) {
    const state = experience.update(now);
    galaxy.updateUniforms({ mouseForce: state.force, mouseRadius: state.radius });
    bloomPassNode.strength.value = state.bloom;
    active = state.active;
  }
  await galaxy.update(renderer, delta, mouse3D, active);
  postProcessing.render();
  if (baseline && ++frameCount % 30 === 0) {
    const elapsed = now - fpsTime;
    const fps = Math.round(30000 / elapsed);
    frameCount = 0;
    fpsTime = now;
    document.querySelector('#fps').textContent = fps;
    ui.updateFPS(fps);
  }
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

async function initialize() {
  let lastError = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      if (attempt) await new Promise((resolve) => setTimeout(resolve, 240 * attempt));
      await renderer.init();
      postProcessing = new THREE.PostProcessing(renderer);
      setupBloom();
      if (ui) {
        ui.setBloomNode(bloomPassNode);
        document.querySelector('#star-count').textContent = config.starCount.toLocaleString();
      }
      document.documentElement.classList.add('is-ready');
      experience?.armDemo();
      animate();
      return;
    } catch (error) {
      lastError = error;
    }
  }
  console.error('Failed to initialize renderer:', lastError);
  document.querySelector('[data-error]').hidden = false;
  document.querySelector('[data-loading]').hidden = true;
}

initialize();
