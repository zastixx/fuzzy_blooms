import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { GalleryItem } from './galleryTypes';

interface Props {
  items: GalleryItem[];
  onSelect: (item: GalleryItem) => void;
  onActiveChange?: (item: GalleryItem) => void;
  stepSignal: { dir: -1 | 1; seq: number };
  autoWander?: boolean;
}

type MountStyle = 'oak' | 'white' | 'frameless';

// Dual-wall concentric studio corridor, adapted from the Maison Lune white-cube
// renderer to Fuzzy Blooms' blush palette and product content.
const R_IN = 11.4;
const R_OUT = 20.6;
const R_CAM = 15.65;
const FLOOR_Y = -2.62;
const CEIL_Y = 5.45;
const WALL_H = CEIL_Y - FLOOR_Y;
const WALL_CENTER_Y = (FLOOR_Y + CEIL_Y) * 0.5;

const OUTER_SLOTS = 36;
const INNER_SLOTS = 18;
const TWO_PI = Math.PI * 2;

function createWhiteCubeWallTexture(isInner: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  if (isInner) {
    grad.addColorStop(0.0, '#f8ece8');
    grad.addColorStop(0.14, '#fff9f7');
    grad.addColorStop(0.56, '#fffdfc');
    grad.addColorStop(0.88, '#fbf1ed');
    grad.addColorStop(0.975, '#f3e2dd');
    grad.addColorStop(0.992, '#e4cfc9');
    grad.addColorStop(1.0, '#d8c1bb');
  } else {
    grad.addColorStop(0.0, '#f5e8e4');
    grad.addColorStop(0.12, '#fdf5f2');
    grad.addColorStop(0.55, '#fffbf9');
    grad.addColorStop(0.88, '#f9eeea');
    grad.addColorStop(0.978, '#f1dfda');
    grad.addColorStop(0.993, '#e0cbc5');
    grad.addColorStop(1.0, '#d3bcb6');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 512);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSatinFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(256, 256, 115, 256, 256, 256);
  grad.addColorStop(0.0, '#f0e2dd');
  grad.addColorStop(0.32, '#fbf1ec');
  grad.addColorStop(0.65, '#f8eee9');
  grad.addColorStop(1.0, '#eeddd7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCeilingSkylightTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(256, 256, 118, 256, 256, 256);
  grad.addColorStop(0.0, '#f2e4df');
  grad.addColorStop(0.28, '#fbf2ee');
  grad.addColorStop(0.42, '#fffdfb');
  grad.addColorStop(0.58, '#fffdfb');
  grad.addColorStop(0.72, '#f7ebe7');
  grad.addColorStop(1.0, '#efdfda');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSoftShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 320);
  ctx.filter = 'blur(18px)';
  ctx.fillStyle = 'rgba(65, 38, 48, 0.15)';
  ctx.fillRect(38, 40, 180, 242);
  ctx.filter = 'blur(6px)';
  ctx.fillStyle = 'rgba(65, 38, 48, 0.1)';
  ctx.fillRect(42, 42, 172, 236);
  return new THREE.CanvasTexture(canvas);
}

function createFloorReflectionMask(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y++) {
    const t = y / 255;
    const vFade =
      Math.sin(Math.min(1, t / 0.16) * (Math.PI / 2)) * Math.pow(Math.max(0, 1 - t), 1.55);
    const val = Math.round(vFade * 255);
    if (val <= 0) continue;
    const grad = ctx.createLinearGradient(0, y, 256, y);
    grad.addColorStop(0.0, 'rgb(0,0,0)');
    grad.addColorStop(0.18, `rgb(${Math.round(val * 0.65)},${Math.round(val * 0.65)},${Math.round(val * 0.65)})`);
    grad.addColorStop(0.5, `rgb(${val},${val},${val})`);
    grad.addColorStop(0.82, `rgb(${Math.round(val * 0.65)},${Math.round(val * 0.65)},${Math.round(val * 0.65)})`);
    grad.addColorStop(1.0, 'rgb(0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, 256, 1);
  }

  return new THREE.CanvasTexture(canvas);
}

function drawBloomArt(
  ctx: CanvasRenderingContext2D,
  accent: string,
  seed: number
): void {
  const grad = ctx.createLinearGradient(0, 0, 640, 800);
  grad.addColorStop(0, '#fffdfb');
  grad.addColorStop(1, accent);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 640, 800);

  const halo = ctx.createRadialGradient(320, 300, 20, 320, 300, 320);
  halo.addColorStop(0, 'rgba(255,255,255,0.68)');
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 640, 800);

  ctx.strokeStyle = '#8fae8b';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  for (const [x1, y1, x2, y2] of [
    [320, 650, 240, 390],
    [320, 650, 360, 330],
    [320, 650, 445, 440],
  ]) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.bezierCurveTo(x1, y1 - 90, x2, y2 + 100, x2, y2);
    ctx.stroke();
  }

  ctx.fillStyle = '#b9d3b4';
  for (const [x, y, rot] of [
    [268, 505, -0.55],
    [376, 470, 0.52],
    [356, 570, -0.35],
  ]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, 36, 15, 0, 0, TWO_PI);
    ctx.fill();
    ctx.restore();
  }

  const flower = (x: number, y: number, scale: number, petal: string, center: string) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.fillStyle = petal;
      ctx.beginPath();
      ctx.ellipse(0, -32, 22, 31, 0, 0, TWO_PI);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = center;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.arc(-4, -4, 6, 0, TWO_PI);
    ctx.fill();
    ctx.restore();
  };

  const pinks = ['#f1a4ba', '#f6c2cf', '#e98fa9'];
  flower(240, 360, 1.02, pinks[seed % 3], '#f4d58d');
  flower(360, 300, 1.16, pinks[(seed + 1) % 3], '#f0c97a');
  flower(446, 412, 0.86, pinks[(seed + 2) % 3], '#f4d58d');
  flower(300, 470, 0.62, pinks[(seed + 1) % 3], '#e8b86d');

  ctx.fillStyle = 'rgba(243,215,203,0.92)';
  ctx.beginPath();
  ctx.moveTo(272, 648);
  ctx.lineTo(368, 648);
  ctx.lineTo(348, 742);
  ctx.quadraticCurveTo(320, 760, 292, 742);
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < 22; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.7)' : 'rgba(217,125,155,0.28)';
    ctx.beginPath();
    ctx.arc((i * 97) % 620, (i * 151) % 780, 2 + (i % 3), 0, TWO_PI);
    ctx.fill();
  }
}

function createArtTexture(item: GalleryItem, seed: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 800;
  const ctx = canvas.getContext('2d')!;
  drawBloomArt(ctx, item.accent, seed);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  if (item.image) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      ctx.clearRect(0, 0, 640, 800);
      const ratio = Math.max(640 / img.width, 800 / img.height);
      const w = img.width * ratio;
      const h = img.height * ratio;
      ctx.drawImage(img, (640 - w) / 2, (800 - h) / 2, w, h);
      const shade = ctx.createLinearGradient(0, 620, 0, 800);
      shade.addColorStop(0, 'rgba(0,0,0,0)');
      shade.addColorStop(1, 'rgba(41,35,41,0.24)');
      ctx.fillStyle = shade;
      ctx.fillRect(0, 620, 640, 180);
      tex.needsUpdate = true;
    };
    img.src = item.image;
  }

  return tex;
}

function createReflectionTexture(item: GalleryItem): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = item.accent;
  ctx.fillRect(0, 0, 96, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  if (item.image) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      ctx.clearRect(0, 0, 96, 128);
      ctx.filter = 'blur(12px) saturate(1.2)';
      ctx.drawImage(img, -10, -10, 116, 148);
      tex.needsUpdate = true;
    };
    img.src = item.image;
  }

  return tex;
}

function createPlacardTexture(item: GalleryItem): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 128);
  ctx.textBaseline = 'top';

  ctx.fillStyle = '#4a3f47';
  ctx.font = '500 30px "Fraunces", Georgia, serif';
  const title = item.title.length > 30 ? `${item.title.slice(0, 29)}…` : item.title;
  ctx.fillText(title, 2, 8);

  ctx.fillStyle = '#9a8d94';
  ctx.font = '400 19px "DM Sans", sans-serif';
  ctx.fillText(item.subtitle, 2, 50);

  ctx.fillStyle = '#d97d9b';
  ctx.font = '500 16px "DM Sans", sans-serif';
  ctx.fillText(item.kicker.toUpperCase(), 2, 84);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function shortestAngleDiff(from: number, to: number): number {
  let diff = (to - from) % TWO_PI;
  if (diff > Math.PI) diff -= TWO_PI;
  if (diff < -Math.PI) diff += TWO_PI;
  return diff;
}

interface SlotRecord {
  wall: 'outer' | 'inner';
  frameGroup: THREE.Group;
  angle: number;
  item: GalleryItem;
  hoverProgress: number;
}

function mountFor(index: number): MountStyle {
  return (['oak', 'frameless', 'white'] as MountStyle[])[index % 3];
}

export default function BloomGallery3D({
  items,
  onSelect,
  onActiveChange,
  stepSignal,
  autoWander = false,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onSelectRef = useRef(onSelect);
  const onActiveRef = useRef(onActiveChange);
  onSelectRef.current = onSelect;
  onActiveRef.current = onActiveChange;

  const stateRef = useRef({
    targetAngle: 0.56,
    currentAngle: 0.56,
    isDragging: false,
    dragDistance: 0,
    lastPointerX: 0,
    lastPointerY: 0,
    hoveredSlot: -1,
    dollyTarget: 0,
    dollyCurrent: 0,
    focusWall: 'outer' as 'outer' | 'inner',
    pendingSelectSlot: -1,
    pendingSelectTimer: 0,
    autoWander,
    lastReportedId: '',
    visible: true,
  });

  useEffect(() => {
    stateRef.current.autoWander = autoWander;
  }, [autoWander]);

  useEffect(() => {
    if (stepSignal.seq === 0) return;
    const step = TWO_PI / OUTER_SLOTS;
    stateRef.current.targetAngle -= stepSignal.dir * step;
  }, [stepSignal]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || items.length === 0) return undefined;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#fbf1ee');
    scene.fog = new THREE.Fog('#fbf0ed', 26, 58);

    const initialWidth = Math.max(container.clientWidth, 1);
    const initialHeight = Math.max(container.clientHeight, 1);
    const camera = new THREE.PerspectiveCamera(52, initialWidth / initialHeight, 0.1, 120);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return undefined;
    }

    renderer.toneMapping = THREE.NoToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight('#ffffff', 1.4);
    scene.add(ambient);

    const hemi = new THREE.HemisphereLight('#ffffff', '#efdcd6', 0.85);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight('#fffdf8', 0.6);
    sun.position.set(10, 14, 6);
    scene.add(sun);

    // 1. Outer concave wall
    const outerWallTex = createWhiteCubeWallTexture(false);
    const outerWallGeo = new THREE.CylinderGeometry(R_OUT + 0.02, R_OUT + 0.02, WALL_H, 160, 1, true);
    const outerWallMat = new THREE.MeshBasicMaterial({
      map: outerWallTex,
      side: THREE.BackSide,
    });
    const outerWallMesh = new THREE.Mesh(outerWallGeo, outerWallMat);
    outerWallMesh.position.y = WALL_CENTER_Y;
    scene.add(outerWallMesh);

    // 2. Inner convex wall
    const innerWallTex = createWhiteCubeWallTexture(true);
    const innerWallGeo = new THREE.CylinderGeometry(R_IN + 0.01, R_IN + 0.01, WALL_H, 160, 1, true);
    const innerWallMat = new THREE.MeshBasicMaterial({
      map: innerWallTex,
      side: THREE.FrontSide,
    });
    const innerWallMesh = new THREE.Mesh(innerWallGeo, innerWallMat);
    innerWallMesh.position.y = WALL_CENTER_Y;
    scene.add(innerWallMesh);

    // 3. Satin limestone floor
    const floorTex = createSatinFloorTexture();
    const floorGeo = new THREE.RingGeometry(R_IN - 0.1, R_OUT + 0.15, 160, 1);
    const floorMat = new THREE.MeshBasicMaterial({
      map: floorTex,
      side: THREE.DoubleSide,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = FLOOR_Y;
    scene.add(floorMesh);

    // 4. Skylight ceiling cove
    const ceilTex = createCeilingSkylightTexture();
    const ceilGeo = new THREE.RingGeometry(R_IN - 0.1, R_OUT + 0.15, 160, 1);
    const ceilMat = new THREE.MeshBasicMaterial({
      map: ceilTex,
      side: THREE.DoubleSide,
    });
    const ceilMesh = new THREE.Mesh(ceilGeo, ceilMat);
    ceilMesh.rotation.x = Math.PI / 2;
    ceilMesh.position.y = CEIL_Y;
    scene.add(ceilMesh);

    const galleryGroup = new THREE.Group();
    scene.add(galleryGroup);

    const shadowTex = createSoftShadowTexture();
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    });

    const floorBounceTex = createFloorReflectionMask();

    const mountMaterials: Record<MountStyle, { front: THREE.MeshStandardMaterial; side: THREE.MeshStandardMaterial }> = {
      oak: {
        front: new THREE.MeshStandardMaterial({ color: '#d8bfa0', roughness: 0.6, metalness: 0.03 }),
        side: new THREE.MeshStandardMaterial({ color: '#bfa17c', roughness: 0.72, metalness: 0.03 }),
      },
      white: {
        front: new THREE.MeshStandardMaterial({ color: '#fbf7f4', roughness: 0.55, metalness: 0.02 }),
        side: new THREE.MeshStandardMaterial({ color: '#ead9d3', roughness: 0.65, metalness: 0.02 }),
      },
      frameless: {
        front: new THREE.MeshStandardMaterial({ color: '#f0e2dd', roughness: 0.78, metalness: 0.01 }),
        side: new THREE.MeshStandardMaterial({ color: '#f0e2dd', roughness: 0.78, metalness: 0.01 }),
      },
    };

    const disposableTextures: THREE.Texture[] = [];
    const disposableGeometries: THREE.BufferGeometry[] = [];
    const disposableMaterials: THREE.Material[] = [];

    const itemAssets = items.map((item, index) => {
      const artTex = createArtTexture(item, index);
      const bounceTex = createReflectionTexture(item);
      const placardTex = createPlacardTexture(item);
      disposableTextures.push(artTex, bounceTex, placardTex);

      const artMat = new THREE.MeshBasicMaterial({ map: artTex });
      const bounceMat = new THREE.MeshBasicMaterial({
        map: bounceTex,
        alphaMap: floorBounceTex,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      });
      const placardMat = new THREE.MeshBasicMaterial({
        map: placardTex,
        transparent: true,
        depthWrite: false,
      });
      disposableMaterials.push(artMat, bounceMat, placardMat);

      return {
        artMat,
        bounceMat,
        placardMat,
        mount: mountFor(index),
      };
    });

    const placardGeo = new THREE.PlaneGeometry(1.85, 0.4);
    const interactiveMeshes: THREE.Mesh[] = [];
    const slotRecords: SlotRecord[] = [];

    const addSlot = (wall: 'outer' | 'inner', theta: number, itemIndex: number) => {
      const item = items[itemIndex];
      const asset = itemAssets[itemIndex];
      const slotIndex = slotRecords.length;
      const slotGroup = new THREE.Group();

      const radius = wall === 'outer' ? R_OUT - 0.02 : R_IN + 0.02;
      const x = Math.cos(theta) * radius;
      const z = -Math.sin(theta) * radius;
      const y = wall === 'inner' ? 0.62 : 0.42;

      slotGroup.position.set(x, y, z);
      if (wall === 'outer') {
        slotGroup.lookAt(0, y, 0);
      } else {
        slotGroup.lookAt(x * 2, y, z * 2);
      }

      const scaleFactor = wall === 'inner' ? 0.84 : 1;
      const square = itemIndex % 5 === 3;
      const fw = (square ? 2.86 : 2.68 + (itemIndex % 3) * 0.08) * scaleFactor;
      const fh = (square ? 2.86 : 3.42 + (itemIndex % 2) * 0.12) * scaleFactor;
      const depth = asset.mount === 'frameless' ? 0.055 : 0.075;

      const shadowGeo = new THREE.PlaneGeometry(fw + 0.36, fh + 0.38);
      disposableGeometries.push(shadowGeo);
      const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
      shadowMesh.position.set(0.03, -0.045, 0.004);
      slotGroup.add(shadowMesh);

      const reflLen = 5.6;
      const bounceGeo = new THREE.PlaneGeometry(fw * 1.24, reflLen);
      disposableGeometries.push(bounceGeo);
      const bounceMesh = new THREE.Mesh(bounceGeo, asset.bounceMat);
      bounceMesh.rotation.x = -Math.PI / 2;
      bounceMesh.rotation.z = Math.PI;
      bounceMesh.position.set(0, FLOOR_Y - y + 0.012, reflLen * 0.5 + 0.08);
      slotGroup.add(bounceMesh);

      const frameGroup = new THREE.Group();
      slotGroup.add(frameGroup);

      const boxGeo = new THREE.BoxGeometry(fw, fh, depth);
      disposableGeometries.push(boxGeo);

      const mount = mountMaterials[asset.mount];
      const frameBox = new THREE.Mesh(boxGeo, [
        mount.side,
        mount.side,
        mount.side,
        mount.side,
        mount.front,
        mount.side,
      ]);
      frameBox.position.z = depth * 0.5 + 0.01;
      frameBox.userData = { slotIndex, item };
      frameGroup.add(frameBox);

      const inset = asset.mount === 'frameless' ? 0.004 : 0.11;
      const artGeo = new THREE.PlaneGeometry(fw - inset, fh - inset);
      disposableGeometries.push(artGeo);
      const artMesh = new THREE.Mesh(artGeo, asset.artMat);
      artMesh.position.z = depth + 0.016;
      artMesh.userData = { slotIndex, item };
      frameGroup.add(artMesh);

      interactiveMeshes.push(artMesh, frameBox);

      const placardMesh = new THREE.Mesh(placardGeo, asset.placardMat);
      placardMesh.position.set(-fw * 0.5 + 0.92, -fh * 0.5 - 0.34, 0.02);
      slotGroup.add(placardMesh);

      galleryGroup.add(slotGroup);
      slotRecords.push({
        wall,
        frameGroup,
        angle: theta,
        item,
        hoverProgress: 0,
      });
    };

    const outerOrder = items.map((_, index) => index);
    const innerOrder = [...items.keys()].reverse();
    const outerStep = TWO_PI / OUTER_SLOTS;

    for (let i = 0; i < OUTER_SLOTS; i++) {
      addSlot('outer', i * outerStep, outerOrder[i % outerOrder.length]);
    }

    const innerStep = TWO_PI / INNER_SLOTS;
    for (let i = 0; i < INNER_SLOTS; i++) {
      addSlot('inner', i * innerStep - 0.14, innerOrder[i % innerOrder.length]);
    }

    // Interaction & raycasting
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2(-99, -99);

    const updatePointerNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const pickSlot = (): number => {
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData?.slotIndex;
        if (typeof idx === 'number') return idx;
      }
      return -1;
    };

    const onWheel = (e: WheelEvent) => {
      const st = stateRef.current;
      if (!st.visible || st.pendingSelectSlot !== -1) return;
      const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.15;
      if (!horizontal && !(e.shiftKey && e.deltaY !== 0)) return;
      e.preventDefault();
      const delta = e.shiftKey && !horizontal ? e.deltaY : e.deltaX;
      st.targetAngle -= delta * 0.0016;
    };

    const onPointerDown = (e: PointerEvent) => {
      const st = stateRef.current;
      if (!st.visible || st.pendingSelectSlot !== -1 || e.button !== 0) return;
      st.isDragging = true;
      st.dragDistance = 0;
      st.lastPointerX = e.clientX;
      st.lastPointerY = e.clientY;
      renderer.domElement.setPointerCapture(e.pointerId);
      container.style.cursor = 'grabbing';
    };

    const onPointerMove = (e: PointerEvent) => {
      const st = stateRef.current;
      if (!st.visible) return;

      if (st.isDragging) {
        updatePointerNdc(e.clientX, e.clientY);
        const dx = e.clientX - st.lastPointerX;
        const dy = e.clientY - st.lastPointerY;
        st.dragDistance += Math.hypot(dx, dy);
        st.lastPointerX = e.clientX;
        st.lastPointerY = e.clientY;
        const primary = Math.abs(dx) >= Math.abs(dy) ? dx : dy * 0.8;
        const sensitivity = e.pointerType === 'touch' ? 0.0036 : 0.0021;
        st.targetAngle += primary * sensitivity;
        return;
      }

      if (e.pointerType === 'touch' || st.pendingSelectSlot !== -1) return;

      const rect = renderer.domElement.getBoundingClientRect();
      const inside =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;

      if (!inside) {
        st.hoveredSlot = -1;
        pointerNdc.set(-99, -99);
        container.style.cursor = '';
        return;
      }

      updatePointerNdc(e.clientX, e.clientY);
      const hit = pickSlot();
      st.hoveredSlot = hit;
      container.style.cursor = hit !== -1 ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      const st = stateRef.current;
      if (!st.isDragging) return;
      st.isDragging = false;
      try {
        renderer.domElement.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }

      updatePointerNdc(e.clientX, e.clientY);
      const hit = pickSlot();
      container.style.cursor = hit !== -1 ? 'pointer' : 'grab';

      if (e.pointerType === 'touch') {
        st.hoveredSlot = -1;
        pointerNdc.set(-99, -99);
      }

      if (st.dragDistance < 8 && hit !== -1) {
        const slot = slotRecords[hit];
        const desiredRot = 0.24 - slot.angle;
        const diff = shortestAngleDiff(st.currentAngle, desiredRot);
        st.targetAngle = st.currentAngle + diff;
        st.focusWall = slot.wall;
        st.dollyTarget = 1;
        st.pendingSelectSlot = hit;
        st.pendingSelectTimer = 0;
      }
    };

    const onPointerLeave = () => {
      stateRef.current.hoveredSlot = -1;
      pointerNdc.set(-99, -99);
      container.style.cursor = '';
    };

    const onPointerCancel = (e: PointerEvent) => {
      const st = stateRef.current;
      st.isDragging = false;
      st.pendingSelectSlot = -1;
      try {
        renderer.domElement.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      container.style.cursor = 'grab';
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const st = stateRef.current;
      if (!st.visible || st.pendingSelectSlot !== -1) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        st.targetAngle -= outerStep;
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        st.targetAngle += outerStep;
      }
    };

    const baseCamPos = new THREE.Vector3(R_CAM, 0.16, 0.0);
    const baseLookAt = new THREE.Vector3(7.4, -0.06, -18.2);

    const syncViewport = () => {
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      const aspect = w / h;
      const portraitBoost = aspect < 1 ? Math.min(1, 1 - aspect) : 0;

      camera.aspect = aspect;
      camera.fov = w <= 760 ? 50 + portraitBoost * 14 : 52 + portraitBoost * 20;
      camera.updateProjectionMatrix();

      // Center framed artworks vertically inside the dedicated mobile stage height.
      baseLookAt.y = w <= 760 ? 0.26 : -0.06 - portraitBoost * 0.2;

      renderer.setPixelRatio(Math.min(window.devicePixelRatio, w < 768 ? 1.5 : 2));
      renderer.setSize(w, h);
    };

    syncViewport();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncViewport) : null;
    resizeObserver?.observe(container);

    const dom = renderer.domElement;
    container.style.cursor = 'grab';
    container.addEventListener('wheel', onWheel, { passive: false });
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointerleave', onPointerLeave);
    dom.addEventListener('pointercancel', onPointerCancel);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    container.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', syncViewport);

    const outerFocusPos = new THREE.Vector3(16.0, 0.42, -3.95);
    const outerFocusLook = new THREE.Vector3(20.2, 0.42, -4.95);
    const innerFocusPos = new THREE.Vector3(15.2, 0.42, -3.65);
    const innerFocusLook = new THREE.Vector3(11.1, 0.42, -2.7);

    const curCamPos = new THREE.Vector3();
    const curLookAt = new THREE.Vector3();

    let raf = 0;
    let visible = true;
    const clock = new THREE.Clock();
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const animate = () => {
      if (!visible) return;
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const st = stateRef.current;

      if (
        st.autoWander &&
        !st.isDragging &&
        st.pendingSelectSlot === -1 &&
        !prefersReducedMotion
      ) {
        st.targetAngle -= dt * 0.068;
      }

      const rotLerp = prefersReducedMotion ? 1 : 1 - Math.exp(-6.2 * dt);
      st.currentAngle += (st.targetAngle - st.currentAngle) * rotLerp;
      galleryGroup.rotation.y = st.currentAngle;

      const dollyLerp = prefersReducedMotion ? 1 : 1 - Math.exp(-6.0 * dt);
      st.dollyCurrent += (st.dollyTarget - st.dollyCurrent) * dollyLerp;

      if (st.pendingSelectSlot !== -1) {
        st.pendingSelectTimer += dt;
        const angleSettled = Math.abs(st.targetAngle - st.currentAngle) < 0.045;
        if (
          (st.dollyCurrent > 0.84 && angleSettled) ||
          st.pendingSelectTimer > 0.54 ||
          prefersReducedMotion
        ) {
          const chosen = slotRecords[st.pendingSelectSlot].item;
          st.pendingSelectSlot = -1;
          onSelectRef.current(chosen);
        }
      }

      const focusPos = st.focusWall === 'outer' ? outerFocusPos : innerFocusPos;
      const focusLook = st.focusWall === 'outer' ? outerFocusLook : innerFocusLook;

      curCamPos.lerpVectors(baseCamPos, focusPos, st.dollyCurrent);
      curLookAt.lerpVectors(baseLookAt, focusLook, st.dollyCurrent);

      if (!prefersReducedMotion && !st.isDragging && pointerNdc.x > -2) {
        const pStrength = 1 - st.dollyCurrent;
        curLookAt.x += pointerNdc.x * 0.38 * pStrength;
        curLookAt.y += pointerNdc.y * 0.16 * pStrength;
      }

      camera.position.copy(curCamPos);
      camera.lookAt(curLookAt);

      for (let i = 0; i < slotRecords.length; i++) {
        const slot = slotRecords[i];
        const targetHover = st.hoveredSlot === i && !st.isDragging ? 1 : 0;
        slot.hoverProgress += (targetHover - slot.hoverProgress) * (1 - Math.exp(-10 * dt));
        slot.frameGroup.position.z = slot.hoverProgress * 0.16;
      }

      if (onActiveRef.current) {
        const normalized = (((0.4 - st.currentAngle) % TWO_PI) + TWO_PI) % TWO_PI;
        const idx = Math.round(normalized / outerStep) % OUTER_SLOTS;
        const active = items[outerOrder[idx % outerOrder.length]];
        if (active && active.id !== st.lastReportedId) {
          st.lastReportedId = active.id;
          onActiveRef.current(active);
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    const observer = new IntersectionObserver(
      (entries) => {
        const next = Boolean(entries[0]?.isIntersecting);
        if (next === visible) return;
        visible = next;
        stateRef.current.visible = next;
        if (visible) {
          clock.getDelta();
          animate();
        }
      },
      { threshold: 0.04 }
    );
    observer.observe(container);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      resizeObserver?.disconnect();
      container.removeEventListener('wheel', onWheel);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointerleave', onPointerLeave);
      dom.removeEventListener('pointercancel', onPointerCancel);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', syncViewport);

      outerWallGeo.dispose();
      outerWallMat.dispose();
      outerWallTex.dispose();
      innerWallGeo.dispose();
      innerWallMat.dispose();
      innerWallTex.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      floorTex.dispose();
      ceilGeo.dispose();
      ceilMat.dispose();
      ceilTex.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      floorBounceTex.dispose();
      Object.values(mountMaterials).forEach((mount) => {
        mount.front.dispose();
        mount.side.dispose();
      });
      placardGeo.dispose();
      disposableGeometries.forEach((geo) => geo.dispose());
      disposableMaterials.forEach((mat) => mat.dispose());
      disposableTextures.forEach((tex) => tex.dispose());
      renderer.dispose();
      if (dom.parentElement === container) {
        container.removeChild(dom);
      }
      container.style.cursor = '';
    };
  }, [items]);

  return (
    <div
      ref={containerRef}
      className="bloom-gallery-3d"
      role="group"
      tabIndex={0}
      aria-label="Interactive 3D bloom studio"
      aria-describedby="hero-studio-help"
    />
  );
}
