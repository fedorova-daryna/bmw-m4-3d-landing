import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// ===== Полотно =====
const canvas = document.querySelector('.scene');

// ===== Рендерер =====
const renderer = new THREE.WebGLRenderer({
  canvas: canvas,
  antialias: true,
  alpha: true,
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.toneMapping = THREE.NeutralToneMapping;

// ===== Сцена =====
const scene = new THREE.Scene();

// ===== Світло (віртуальна фотостудія) =====
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.6; // яскравість студії: менше = темніше й насиченіше

// ===== Камера =====
const camera = new THREE.PerspectiveCamera(
  35,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);

// ракурси камери: по одному на кожну секцію
const views = [
  { position: [5, 1.5, 7],      target: [-1.2, 0.6, 0] },    // hero: 3/4 спереду
  { position: [0, 0.9, 8.5],    target: [-1.3, 0.6, 0] },    // дизайн: профіль
  { position: [2.7, 0.6, 2.7],  target: [0.9, 0.35, 0.74] }, // колеса: переднє колесо
  { position: [-0.6, 1.35, 2.6], target: [0.6, 0.85, 0] },   // салон: бокове вікно
  { position: [-6, 3.5, 6],     target: [0, 0.3, 0] },       // характеристики: 3/4 ззаду
];

// ракурси для телефона: камера далі, об'єкт над текстом
const mobileViews = [
  { position: [7, 2.2, 10.5],   target: [0.4, 1.5, 0] },      // hero: 3/4 спереду
  { position: [0, 1.2, 16],     target: [0, 2.4, 0] },        // дизайн: профіль
  { position: [3.1, 0.8, 4],    target: [1.4, -0.05, 0.74] }, // колеса: переднє колесо
  { position: [0.3, 1.45, 3.6], target: [0.2, 0.75, 0.3] },   // салон: бокове вікно
  { position: [-8, 4.5, 9],     target: [0, 1.6, 0] },        // характеристики: 3/4 ззаду
];

const cameraTarget = new THREE.Vector3(...views[0].target);
camera.position.set(...views[0].position);
camera.lookAt(cameraTarget);

// ===== Рух камери під час прокрутки =====
const timeline = gsap.timeline({
  scrollTrigger: {
    trigger: 'main',
    start: 'top top',
    end: 'bottom bottom',
    scrub: 1,
  },
});

views.slice(1).forEach((view) => {
  timeline
    .to(camera.position, {
      x: view.position[0],
      y: view.position[1],
      z: view.position[2],
    })
    .to(cameraTarget, {
      x: view.target[0],
      y: view.target[1],
      z: view.target[2],
    }, '<');
});

// показуємо мітки, тільки коли на екрані секція «Колеса»
ScrollTrigger.create({
  trigger: '#wheels',
  start: 'top center',
  end: 'bottom center',
  toggleClass: { targets: '.wheels__hotspots', className: 'wheels__hotspots--visible' },
});

// ===== Модель =====
const loader = new GLTFLoader();

loader.load('assets/bmw_m4_red_eyes.glb', (gltf) => {
  const car = gltf.scene;

  // повертаємо на 90°, щоб перед дивився вздовж осі x, як у ракурсах камери
  car.rotation.y = Math.PI / 2;

  // вимірюємо машину
  const box = new THREE.Box3().setFromObject(car);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());

  // зменшуємо до довжини ~4,5 м
  const scale = 4.5 / Math.max(size.x, size.y, size.z);
  car.scale.setScalar(scale);

  // ставимо в центр і колесами на підлогу
  car.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

  scene.add(car);
});

// ===== Зміна розміру вікна =====
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight, false);
});

// ===== Мітки на колесі =====
const hotspots = [
  { element: document.querySelector('.hotspot--rim'),   point: new THREE.Vector3(1.51, 0.42, 0.87) },
  { element: document.querySelector('.hotspot--tire'),  point: new THREE.Vector3(1.61, 0.1, 0.86) },
  { element: document.querySelector('.hotspot--brake'), point: new THREE.Vector3(1.26, 0.3, 0.79) },
];

const screenPoint = new THREE.Vector3();

function updateHotspots() {
  hotspots.forEach((hotspot) => {
    screenPoint.copy(hotspot.point).project(camera);

    const x = (screenPoint.x + 1) / 2 * window.innerWidth;
    const y = (1 - screenPoint.y) / 2 * window.innerHeight;

    hotspot.element.style.left = `${x}px`;
    hotspot.element.style.top = `${y}px`;
  });
}

// ===== Анімація: кадр за кадром =====
renderer.setAnimationLoop(() => {
  camera.lookAt(cameraTarget);
  renderer.render(scene, camera);
  updateHotspots();
});
