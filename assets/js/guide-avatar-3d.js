import * as THREE from "../../vendor/three.module.min.js";
import { GLTFLoader } from "../../vendor/GLTFLoader.js";

export async function initGuideAvatar3D(container) {
  if (!container) throw new Error("缺少导游 3D 容器");
  const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduceMotion = reduceMotionQuery.matches;
  const handleMotionPreference = (event) => {
    reduceMotion = event.matches;
    if (reduceMotion) {
      currentTilt = 0;
      targetTilt = 0;
      pivot.position.set(0, 0, 0);
      pivot.rotation.z = 0;
      pivot.scale.setScalar(1);
    }
  };

  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  container.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(31, 1, 0.1, 20);
  camera.position.set(0, 0.88, 3.76);
  camera.lookAt(0, 0.68, 0);

  scene.add(new THREE.HemisphereLight(0xfff8e8, 0x4a6d78, 2.35));
  const key = new THREE.DirectionalLight(0xffffff, 3.0);
  key.position.set(-2.5, 4, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x78dcff, 2.2);
  rim.position.set(2.5, 2.5, -3);
  scene.add(rim);

  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync("./media/avatar/personal-cartoon-standard.glb");
  const model = gltf.scene;
  const bounds = new THREE.Box3().setFromObject(model);
  const size = bounds.getSize(new THREE.Vector3());
  const scale = 1.28 / Math.max(0.001, size.y);
  model.scale.setScalar(scale);
  model.updateMatrixWorld(true);
  const scaledBounds = new THREE.Box3().setFromObject(model);
  model.position.y -= scaledBounds.min.y;
  model.traverse((object) => {
    if (!object.isMesh) return;
    if (object.material?.map) {
      object.material.map.colorSpace = THREE.SRGBColorSpace;
      object.material.map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    }
    if (object.material) {
      object.material.needsUpdate = true;
    }
  });

  const outlineMaterial = new THREE.MeshBasicMaterial({
    color: 0x173451,
    side: THREE.BackSide,
  });
  const sourceMeshes = [];
  model.traverse((object) => {
    if (object.isMesh) sourceMeshes.push(object);
  });
  for (const source of sourceMeshes) {
    const outline = new THREE.Mesh(source.geometry, outlineMaterial);
    outline.position.copy(source.position);
    outline.quaternion.copy(source.quaternion);
    outline.scale.copy(source.scale).multiplyScalar(1.018);
    source.parent.add(outline);
  }

  const pivot = new THREE.Group();
  pivot.rotation.y = -0.16;
  pivot.add(model);
  scene.add(pivot);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 28),
    new THREE.MeshBasicMaterial({
      color: 0x23404b,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.01;
  scene.add(shadow);

  let active = true;
  let frame = 0;
  let dragging = false;
  let previousX = 0;
  let previousY = 0;
  const frontRotation = 0.32;
  let targetRotation = frontRotation;
  let currentRotation = frontRotation;
  let targetTilt = 0;
  let currentTilt = 0;
  let celebrationUntil = 0;
  let lastInteraction = 0;
  const clock = new THREE.Clock();

  function resize() {
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function render() {
    if (!active) {
      frame = 0;
      return;
    }
    frame = window.requestAnimationFrame(render);
    const delta = Math.min(clock.getDelta(), 0.05);
    const now = performance.now();
    if (!dragging && now - lastInteraction > 2200) {
      targetRotation += (frontRotation - targetRotation) * 0.045;
    }
    currentRotation += (targetRotation - currentRotation) * 0.1;
    currentTilt += (targetTilt - currentTilt) * 0.1;
    pivot.rotation.y = currentRotation;
    if (reduceMotion) {
      pivot.rotation.x = currentTilt;
      pivot.rotation.z = 0;
      pivot.position.set(0, 0, 0);
      pivot.scale.setScalar(1);
    } else {
      const celebrating = now < celebrationUntil;
      const breath = Math.sin(clock.elapsedTime * 1.08);
      const greetingPulse = celebrating ? Math.abs(Math.sin(now * 0.014)) : 0;
      pivot.rotation.x = currentTilt - greetingPulse * 0.018;
      pivot.rotation.z = breath * 0.006;
      pivot.position.x = breath * 0.014;
      pivot.position.y = breath * 0.003 + greetingPulse * 0.008;
      pivot.scale.setScalar(1 + greetingPulse * 0.012);
    }
    renderer.render(scene, camera);
  }

  renderer.domElement.addEventListener("pointerdown", (event) => {
    dragging = true;
    lastInteraction = performance.now();
    previousX = event.clientX;
    previousY = event.clientY;
    renderer.domElement.setPointerCapture(event.pointerId);
  });
  renderer.domElement.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const deltaX = event.clientX - previousX;
    const deltaY = event.clientY - previousY;
    previousX = event.clientX;
    previousY = event.clientY;
    targetRotation += deltaX * 0.012;
    lastInteraction = performance.now();
    targetTilt = THREE.MathUtils.clamp(targetTilt + deltaY * 0.002, -0.12, 0.12);
  });
  renderer.domElement.addEventListener("pointerup", () => {
    dragging = false;
  });
  renderer.domElement.addEventListener("pointercancel", () => {
    dragging = false;
  });
  renderer.domElement.addEventListener("pointerleave", () => {
    dragging = false;
  });

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  reduceMotionQuery.addEventListener?.("change", handleMotionPreference);
  resize();
  render();

  return {
    celebrate() {
      if (reduceMotion) {
        targetTilt = -0.025;
        currentTilt = -0.025;
        renderer.render(scene, camera);
        return;
      }
      celebrationUntil = performance.now() + 1800;
      targetTilt = -0.07;
    },
    setActive(nextActive) {
      active = nextActive;
      if (nextActive && !frame) {
        clock.getDelta();
        render();
      } else if (!nextActive && frame) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      }
    },
    dispose() {
      active = false;
      window.cancelAnimationFrame(frame);
      reduceMotionQuery.removeEventListener?.("change", handleMotionPreference);
      resizeObserver.disconnect();
      renderer.dispose();
    },
  };
}
