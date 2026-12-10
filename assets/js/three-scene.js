import * as THREE from "../../vendor/three.module.min.js";

const COLORS = {
  ground: 0xd8d5bf,
  groundEdge: 0x9f9c85,
  mint: 0xa9dfcd,
  green: 0x5d9878,
  field: 0x3d805f,
  blue: 0x315f83,
  navy: 0x1d3b58,
  coral: 0xe47a62,
  cream: 0xf3eee1,
  water: 0x72bed5,
  mountain: 0x557a6b,
  mountainFar: 0x789489,
};

function mesh(geometry, color, options = {}) {
  return new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.74,
      metalness: 0.03,
      ...options,
    }),
  );
}

function box(group, size, position, color, options) {
  const item = mesh(new THREE.BoxGeometry(...size), color, options);
  item.position.set(...position);
  group.add(item);
  return item;
}

function cylinder(group, radius, height, position, color, segments = 20) {
  const item = mesh(
    new THREE.CylinderGeometry(radius, radius, height, segments),
    color,
  );
  item.position.set(...position);
  group.add(item);
  return item;
}

function createHome() {
  const group = new THREE.Group();
  box(group, [1.7, 0.9, 1.35], [0, 0.5, 0], COLORS.cream);
  const roof = mesh(new THREE.ConeGeometry(1.3, 0.78, 4), COLORS.coral);
  roof.position.y = 1.32;
  roof.rotation.y = Math.PI / 4;
  group.add(roof);
  box(group, [0.34, 0.65, 0.06], [0, 0.37, 0.69], COLORS.navy);
  for (const x of [-0.5, 0.5]) {
    box(group, [0.34, 0.34, 0.06], [x, 0.67, 0.7], COLORS.water);
  }
  for (const x of [-0.76, 0.76]) {
    cylinder(group, 0.09, 1.05, [x, 0.55, 0.45], COLORS.green, 12);
  }
  return group;
}

function createCompany() {
  const group = new THREE.Group();
  box(group, [1.1, 2.35, 1.1], [0, 1.2, 0], COLORS.navy);
  for (let y = 0.35; y < 2.1; y += 0.42) {
    for (let x = -0.34; x <= 0.34; x += 0.22) {
      box(group, [0.12, 0.13, 0.05], [x, y, 0.58], COLORS.mint);
    }
  }
  box(group, [0.08, 0.55, 0.08], [0.25, 2.65, 0], COLORS.coral);
  return group;
}

function createFootball() {
  const group = new THREE.Group();
  const field = box(
    group,
    [3.9, 0.08, 2.45],
    [0, 0.1, 0],
    COLORS.field,
    { roughness: 0.9 },
  );
  const white = 0xe7eee5;
  for (const z of [-0.08, 0.08]) {
    box(group, [3.55, 0.018, 0.025], [0, 0.16, z], white);
  }
  for (const x of [0]) {
    box(group, [0.025, 0.018, 2.1], [x, 0.16, 0], white);
  }
  const centerCircle = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.018, 5, 32),
    new THREE.MeshBasicMaterial({ color: white }),
  );
  centerCircle.rotation.x = Math.PI / 2;
  centerCircle.position.y = 0.17;
  group.add(centerCircle);
  for (const x of [-1.9, 1.9]) {
    box(group, [0.05, 0.62, 0.75], [x, 0.46, 0], white);
    const net = box(group, [0.025, 0.5, 0.62], [x + (x < 0 ? 0.015 : -0.015), 0.45, 0], 0xd7e8dd, {
      transparent: true,
      opacity: 0.32,
    });
    net.material.wireframe = true;
  }
  const ball = mesh(new THREE.IcosahedronGeometry(0.16, 1), 0xf7f2df);
  ball.position.set(0.55, 0.28, 0.35);
  group.add(ball);
  field.userData.noOutline = true;
  return group;
}

function createMall() {
  const group = new THREE.Group();
  box(group, [1.8, 1.15, 1.35], [0, 0.62, 0], 0xb99c72);
  box(group, [1.95, 0.12, 1.48], [0, 1.28, 0], COLORS.cream);
  for (let x = -0.68; x <= 0.68; x += 0.34) {
    box(group, [0.24, 0.36, 0.05], [x, 0.83, 0.71], x < 0 ? COLORS.mint : COLORS.coral);
  }
  box(group, [0.52, 0.52, 0.05], [0, 0.26, 0.72], COLORS.navy);
  return group;
}

function createCinema() {
  const group = new THREE.Group();
  box(group, [1.9, 1.1, 1.3], [0, 0.6, 0], 0x293b4d);
  box(group, [2.05, 0.28, 1.42], [0, 1.27, 0], COLORS.coral);
  box(group, [1.4, 0.45, 0.06], [0, 0.78, 0.69], COLORS.cream);
  const screen = box(group, [1.12, 0.2, 0.035], [0, 0.78, 0.73], COLORS.mint);
  screen.material.emissive = new THREE.Color(COLORS.mint);
  screen.material.emissiveIntensity = 0.15;
  return group;
}

function createMusicRoom() {
  const group = new THREE.Group();
  box(group, [1.3, 0.9, 1.1], [0, 0.5, 0], 0x536d61);
  const roof = mesh(new THREE.ConeGeometry(1, 0.55, 4), COLORS.navy);
  roof.position.y = 1.2;
  roof.rotation.y = Math.PI / 4;
  group.add(roof);
  const guitarBody = mesh(new THREE.SphereGeometry(0.22, 16, 12), COLORS.coral);
  guitarBody.scale.set(0.78, 1.05, 0.35);
  guitarBody.position.set(0, 0.78, 0.62);
  group.add(guitarBody);
  const neck = box(group, [0.07, 0.48, 0.06], [0, 1.06, 0.62], COLORS.cream);
  neck.rotation.z = -0.25;
  return group;
}

function createStudy() {
  const group = new THREE.Group();
  box(group, [1.45, 0.9, 1.05], [0, 0.5, 0], 0x7f765d);
  box(group, [1.6, 0.1, 1.18], [0, 1, 0], COLORS.cream);
  const bookColors = [COLORS.coral, COLORS.mint, COLORS.blue, COLORS.cream];
  for (let i = 0; i < 8; i += 1) {
    box(
      group,
      [0.1, 0.24 + (i % 3) * 0.08, 0.32],
      [-0.35 + i * 0.1, 1.18 + (i % 2) * 0.05, 0],
      bookColors[i % bookColors.length],
    );
  }
  return group;
}

function createSolitude() {
  const group = new THREE.Group();
  const platform = mesh(new THREE.CylinderGeometry(0.85, 0.9, 0.14, 24), COLORS.cream);
  platform.position.y = 0.07;
  group.add(platform);
  for (const x of [-0.45, 0.45]) {
    for (const z of [-0.35, 0.35]) {
      cylinder(group, 0.045, 1.1, [x, 0.64, z], 0x6d6a59, 8);
    }
  }
  const roof = mesh(new THREE.ConeGeometry(0.95, 0.55, 4), COLORS.coral);
  roof.position.y = 1.4;
  roof.rotation.y = Math.PI / 4;
  group.add(roof);
  box(group, [0.7, 0.14, 0.24], [0, 0.45, 0], COLORS.coral);
  return group;
}

function createTree(color = COLORS.green) {
  const group = new THREE.Group();
  cylinder(group, 0.07, 0.7, [0, 0.35, 0], 0x6b5944, 8);
  const crown = mesh(new THREE.ConeGeometry(0.36, 0.82, 7), color);
  crown.position.y = 0.98;
  group.add(crown);
  return group;
}

function createMountain(scale, color) {
  const group = new THREE.Group();
  const peak = mesh(new THREE.ConeGeometry(0.95 * scale, 2.1 * scale, 7), color);
  peak.position.y = 1.05 * scale;
  group.add(peak);
  const snow = mesh(new THREE.ConeGeometry(0.38 * scale, 0.55 * scale, 7), COLORS.cream);
  snow.position.y = 1.78 * scale;
  group.add(snow);
  return group;
}

function markPlace(group, id) {
  group.userData.placeId = id;
  group.traverse((object) => {
    if (object.isMesh) object.userData.placeId = id;
  });
}

function addWorld(scene, places) {
  const ground = mesh(new THREE.CylinderGeometry(8.8, 9.2, 0.34, 64), COLORS.ground, {
    roughness: 0.94,
  });
  ground.position.y = -0.18;
  ground.scale.z = 0.72;
  scene.add(ground);

  const edge = mesh(
    new THREE.TorusGeometry(8.85, 0.045, 6, 80),
    COLORS.groundEdge,
  );
  edge.rotation.x = Math.PI / 2;
  edge.position.y = 0;
  edge.scale.y = 0.72;
  scene.add(edge);

  const waterCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-8.2, 0.035, -3.6),
    new THREE.Vector3(-4.5, 0.04, -4.05),
    new THREE.Vector3(-0.7, 0.04, -3.75),
    new THREE.Vector3(3.2, 0.04, -4.35),
    new THREE.Vector3(7.8, 0.04, -3.45),
  ]);
  const river = mesh(
    new THREE.TubeGeometry(waterCurve, 80, 0.52, 8, false),
    COLORS.water,
    { roughness: 0.3, transparent: true, opacity: 0.82 },
  );
  river.scale.y = 0.08;
  scene.add(river);
  markPlace(river, "river");

  const mountains = [
    [-6.4, -5.5, 1.25],
    [-4.4, -6.0, 1.55],
    [-2.3, -5.55, 1.1],
    [3.8, -5.8, 1.2],
    [5.6, -5.5, 1.55],
    [7.1, -5.0, 0.9],
  ];
  mountains.forEach(([x, z, scale], index) => {
    const mountain = createMountain(scale, index % 2 ? COLORS.mountainFar : COLORS.mountain);
    mountain.position.set(x, 0, z);
    scene.add(mountain);
    markPlace(mountain, "mountains");
  });

  const placeBuilders = {
    home: createHome,
    company: createCompany,
    football: createFootball,
    mall: createMall,
    cinema: createCinema,
    music: createMusicRoom,
    study: createStudy,
    solitude: createSolitude,
  };

  for (const place of places) {
    if (!placeBuilders[place.id]) continue;
    const group = placeBuilders[place.id]();
    group.position.set(place.position.x, 0.03, place.position.z);
    scene.add(group);
    markPlace(group, place.id);
  }

  const treePositions = [
    [-7.1, 1.9, 0.8],
    [-6.7, 3.4, 0.7],
    [-2.1, 2.5, 0.6],
    [1.9, -2.8, 0.7],
    [4.2, 0.4, 0.55],
    [7.2, 1.8, 0.65],
    [-7.2, -1.1, 0.75],
  ];
  treePositions.forEach(([x, z, scale], index) => {
    const tree = createTree(index % 2 ? 0x6a9f82 : COLORS.green);
    tree.position.set(x, 0, z);
    tree.scale.setScalar(scale);
    scene.add(tree);
  });

  const roads = [
    [[-4.4, 1.2], [-1.3, -0.2]],
    [[1.2, 0.3], [4.2, -0.45]],
    [[-0.7, 2.2], [-2.7, 3.15]],
    [[1.25, 2.45], [2.0, 3.9]],
  ];
  roads.forEach(([[x1, z1], [x2, z2]]) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const road = box(
      scene,
      [Math.hypot(dx, dz), 0.02, 0.18],
      [(x1 + x2) / 2, 0.02, (z1 + z2) / 2],
      0xc4bca8,
      { roughness: 1 },
    );
    road.rotation.y = -Math.atan2(dz, dx);
  });
}

function findPlaceId(object) {
  let current = object;
  while (current) {
    if (current.userData?.placeId) return current.userData.placeId;
    current = current.parent;
  }
  return null;
}

function createWalker() {
  const group = new THREE.Group();
  group.position.set(0, 0.04, 0.2);
  group.scale.setScalar(0.78);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.32, 24),
    new THREE.MeshBasicMaterial({
      color: 0x284038,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;
  group.add(shadow);

  const body = mesh(new THREE.CapsuleGeometry(0.25, 0.42, 7, 18), COLORS.blue);
  body.position.y = 0.86;
  body.scale.set(1.05, 1, 0.8);
  group.add(body);

  const shirt = box(group, [0.22, 0.34, 0.04], [0, 0.86, 0.22], COLORS.cream);
  shirt.material.roughness = 0.82;

  const headGroup = new THREE.Group();
  headGroup.position.y = 1.38;
  group.add(headGroup);
  const head = mesh(new THREE.SphereGeometry(0.24, 22, 18), 0xe0a27c);
  head.scale.set(1.02, 1.08, 0.95);
  headGroup.add(head);
  const hair = mesh(
    new THREE.SphereGeometry(0.25, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    0x26211e,
  );
  hair.position.y = 0.035;
  headGroup.add(hair);
  const glasses = new THREE.Mesh(
    new THREE.BoxGeometry(0.31, 0.055, 0.025),
    new THREE.MeshBasicMaterial({ color: 0x3c3933 }),
  );
  glasses.position.set(0, 0.02, 0.225);
  headGroup.add(glasses);

  const leftArm = new THREE.Group();
  const rightArm = new THREE.Group();
  for (const [side, arm] of [
    [-1, leftArm],
    [1, rightArm],
  ]) {
    const sleeve = mesh(new THREE.CapsuleGeometry(0.075, 0.32, 5, 12), COLORS.navy);
    sleeve.position.y = -0.2;
    arm.add(sleeve);
    const hand = mesh(new THREE.SphereGeometry(0.08, 14, 10), 0xe0a27c);
    hand.position.y = -0.43;
    arm.add(hand);
    arm.position.set(side * 0.3, 0.98, 0);
    arm.rotation.z = side * 0.08;
    arm.userData.base = arm.rotation.z;
    group.add(arm);
  }

  const leftLeg = new THREE.Group();
  const rightLeg = new THREE.Group();
  for (const [side, leg] of [
    [-1, leftLeg],
    [1, rightLeg],
  ]) {
    const trouser = mesh(new THREE.CapsuleGeometry(0.095, 0.32, 5, 12), COLORS.navy);
    trouser.position.y = -0.2;
    leg.add(trouser);
    const shoe = box(leg, [0.15, 0.09, 0.23], [0, -0.44, 0.055], 0x37271f);
    shoe.rotation.x = 0.04;
    leg.position.set(side * 0.12, 0.52, 0);
    group.add(leg);
  }

  return { group, headGroup, leftArm, rightArm, leftLeg, rightLeg };
}

export async function initLifeMap(container) {
  if (!container || !window.WebGLRenderingContext) return;
  const root = container.closest("[data-life-map]");
  if (!root) return;

  let places;
  try {
    const response = await fetch("./content/places.json", { cache: "no-store" });
    places = await response.json();
  } catch {
    return;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
  } catch {
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  container.prepend(renderer.domElement);
  root.classList.add("is-3d");

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xe7eee7, 0.018);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
  const target = new THREE.Vector3(0, 0.35, 0);
  let azimuth = 0.62;
  let polar = 0.88;
  let radius = 20.5;
  let userAdjustedView = false;

  scene.add(new THREE.HemisphereLight(0xfff8e9, 0x648074, 2.35));
  const key = new THREE.DirectionalLight(0xfff7e7, 3.4);
  key.position.set(-5, 10, 7);
  scene.add(key);
  const fill = new THREE.PointLight(COLORS.mint, 12, 22);
  fill.position.set(7, 6, 6);
  scene.add(fill);
  const warm = new THREE.PointLight(COLORS.coral, 8, 16);
  warm.position.set(-7, 3, -2);
  scene.add(warm);

  addWorld(scene, places);

  const walker = createWalker();
  scene.add(walker.group);
  const walkPath = [];
  let walkPhase = 0;
  let tourMode = false;

  const selectionRing = mesh(
    new THREE.RingGeometry(0.66, 0.86, 40),
    COLORS.coral,
    { transparent: true, opacity: 0.8, side: THREE.DoubleSide },
  );
  selectionRing.rotation.x = -Math.PI / 2;
  selectionRing.position.y = 0.15;
  selectionRing.visible = false;
  scene.add(selectionRing);

  const labelsRoot = root.querySelector("[data-map-labels]");
  const card = root.querySelector("[data-map-card]");
  const cardIndex = root.querySelector("[data-map-place-index]");
  const cardTitle = root.querySelector("[data-map-place-title]");
  const cardSubtitle = root.querySelector("[data-map-place-subtitle]");
  const cardDescription = root.querySelector("[data-map-place-description]");
  const cardLink = root.querySelector("[data-map-place-link]");

  const labelEntries = places.map((place, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "map-label";
    button.textContent = place.name;
    button.dataset.placeId = place.id;
    labelsRoot.append(button);
    button.addEventListener("click", () => selectPlace(place, index));
    return {
      place,
      button,
      world: new THREE.Vector3(
        place.position.x,
        place.labelHeight,
        place.position.z,
      ),
    };
  });

  let selectedId = null;
  function selectPlace(place, index) {
    selectedId = place.id;
    cardIndex.textContent = `PLACE / ${String(index + 1).padStart(2, "0")}`;
    cardTitle.textContent = place.name;
    cardSubtitle.textContent = place.subtitle;
    cardDescription.textContent = place.description;
    cardLink.href = place.target || "#life";
    card.classList.add("is-visible");
    selectionRing.position.set(place.position.x, 0.16, place.position.z);
    selectionRing.visible = true;
    setWalkerDestination(place);
    labelEntries.forEach((entry) => {
      entry.button.classList.toggle("is-active", entry.place.id === place.id);
    });
    window.dispatchEvent(
      new CustomEvent("life-map:select", { detail: { id: place.id } }),
    );
  }

  root.querySelector("[data-map-card-close]").addEventListener("click", () => {
    card.classList.remove("is-visible");
    selectionRing.visible = false;
    selectedId = null;
    labelEntries.forEach((entry) => entry.button.classList.remove("is-active"));
  });

  function updateCamera() {
    const sinPolar = Math.sin(polar);
    camera.position.set(
      target.x + radius * sinPolar * Math.sin(azimuth),
      target.y + radius * Math.cos(polar),
      target.z + radius * sinPolar * Math.cos(azimuth),
    );
    camera.lookAt(target);
  }

  function setWalkerDestination(place) {
    const destination = place.walkPosition || place.position;
    walkPath.length = 0;
    walkPath.push(
      new THREE.Vector3(0, 0.04, 0.8),
      new THREE.Vector3(destination.x, 0.04, destination.z),
    );
  }

  function updateWalker(delta, elapsed) {
    const moving = walkPath.length > 0;
    if (moving) {
      const target = walkPath[0];
      const direction = target.clone().sub(walker.group.position);
      const distance = direction.length();
      if (distance < 0.08) {
        walkPath.shift();
      } else {
        direction.normalize();
        walker.group.position.addScaledVector(direction, delta * 1.8);
        walker.group.rotation.y = Math.atan2(direction.x, direction.z);
      }
    }

    walkPhase += moving ? delta * 9 : delta * 1.6;
    const swing = moving ? Math.sin(walkPhase) * 0.55 : Math.sin(walkPhase) * 0.04;
    walker.leftLeg.rotation.x = swing;
    walker.rightLeg.rotation.x = -swing;
    walker.leftArm.rotation.x = -swing * 0.72;
    walker.rightArm.rotation.x = swing * 0.72;
    walker.leftArm.rotation.z = walker.leftArm.userData.base;
    walker.rightArm.rotation.z = walker.rightArm.userData.base;
    walker.group.position.y =
      0.04 + (moving ? Math.abs(Math.sin(walkPhase)) * 0.035 : Math.sin(elapsed * 1.4) * 0.01);
    walker.headGroup.rotation.y = Math.sin(elapsed * 0.8) * 0.12;
  }

  function resize() {
    const { width, height } = container.getBoundingClientRect();
    const safeWidth = Math.max(1, width);
    const safeHeight = Math.max(1, height);
    renderer.setSize(safeWidth, safeHeight, false);
    camera.aspect = safeWidth / safeHeight;
    camera.updateProjectionMatrix();
    if (!userAdjustedView) {
      radius = safeWidth < 520 ? 22.5 : 20.5;
    }
    updateCamera();
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let dragging = false;
  let moved = 0;
  let previousX = 0;
  let previousY = 0;

  renderer.domElement.addEventListener("pointerdown", (event) => {
    dragging = true;
    moved = 0;
    previousX = event.clientX;
    previousY = event.clientY;
    renderer.domElement.setPointerCapture(event.pointerId);
  });

  renderer.domElement.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const dx = event.clientX - previousX;
    const dy = event.clientY - previousY;
    previousX = event.clientX;
    previousY = event.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    userAdjustedView = true;
    azimuth -= dx * 0.006;
    polar = THREE.MathUtils.clamp(polar - dy * 0.004, 0.56, 1.18);
    updateCamera();
  });

  renderer.domElement.addEventListener("pointerup", (event) => {
    dragging = false;
    if (moved > 7) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(scene.children, true);
    for (const hit of hits) {
      const placeId = findPlaceId(hit.object);
      if (!placeId) continue;
      const index = places.findIndex((place) => place.id === placeId);
      if (index >= 0) selectPlace(places[index], index);
      break;
    }
  });

  renderer.domElement.addEventListener("pointercancel", () => {
    dragging = false;
  });

  renderer.domElement.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      userAdjustedView = true;
      radius = THREE.MathUtils.clamp(radius + event.deltaY * 0.012, 11.5, 25);
      updateCamera();
    },
    { passive: false },
  );

  root.querySelector("[data-map-zoom-in]").addEventListener("click", () => {
    userAdjustedView = true;
    radius = Math.max(11.5, radius - 1.8);
    updateCamera();
  });
  root.querySelector("[data-map-zoom-out]").addEventListener("click", () => {
    userAdjustedView = true;
    radius = Math.min(25, radius + 1.8);
    updateCamera();
  });
  root.querySelector("[data-map-reset]").addEventListener("click", () => {
    userAdjustedView = false;
    azimuth = 0.62;
    polar = 0.88;
    radius = container.clientWidth < 520 ? 22.5 : 20.5;
    updateCamera();
  });

  const enterTourButton = root.querySelector("[data-map-tour]");
  const exitTourButton = root.querySelector("[data-map-exit]");

  function enterTourMode() {
    tourMode = true;
    root.classList.add("is-touring");
    document.body.classList.add("map-tour-open");
    enterTourButton.hidden = true;
    exitTourButton.hidden = false;
    target.lerp(walker.group.position, 0.5);
    target.y = 0.6;
    radius = 9.5;
    polar = 0.96;
    userAdjustedView = true;
    updateCamera();
  }

  function exitTourMode() {
    tourMode = false;
    root.classList.remove("is-touring");
    document.body.classList.remove("map-tour-open");
    enterTourButton.hidden = false;
    exitTourButton.hidden = true;
    target.set(0, 0.35, 0);
    azimuth = 0.62;
    polar = 0.88;
    radius = container.clientWidth < 520 ? 22.5 : 20.5;
    userAdjustedView = false;
    updateCamera();
  }

  enterTourButton.addEventListener("click", enterTourMode);
  exitTourButton.addEventListener("click", exitTourMode);
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && tourMode) exitTourMode();
  });

  const projected = new THREE.Vector3();
  function updateLabels() {
    const width = container.clientWidth;
    const height = container.clientHeight;
    labelEntries.forEach((entry) => {
      projected.copy(entry.world).project(camera);
      const visible = projected.z < 1;
      entry.button.hidden = !visible;
      if (!visible) return;
      const x = THREE.MathUtils.clamp(
        (projected.x * 0.5 + 0.5) * width,
        48,
        width - 48,
      );
      const y = THREE.MathUtils.clamp(
        (-projected.y * 0.5 + 0.5) * height,
        54,
        height - 52,
      );
      entry.button.style.left = `${x}px`;
      entry.button.style.top = `${y}px`;
    });
  }

  let frame = 0;
  let visible = true;
  let elapsed = 0;
  const clock = new THREE.Clock();
  function render() {
    frame = window.requestAnimationFrame(render);
    if (!visible) return;
    const delta = Math.min(clock.getDelta(), 0.05);
    elapsed += delta;
    fill.position.x = 7 + Math.sin(elapsed * 0.3) * 0.5;
    updateWalker(delta, elapsed);
    if (tourMode) {
      target.lerp(
        new THREE.Vector3(
          walker.group.position.x,
          0.62,
          walker.group.position.z,
        ),
        0.065,
      );
      updateCamera();
    }
    renderer.render(scene, camera);
    updateLabels();
  }

  const visibilityObserver = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting && !document.hidden;
    },
    { threshold: 0.02 },
  );
  visibilityObserver.observe(container);
  document.addEventListener("visibilitychange", () => {
    visible = !document.hidden;
  });

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  resize();
  render();

  window.addEventListener(
    "pagehide",
    () => {
      window.cancelAnimationFrame(frame);
      visibilityObserver.disconnect();
      resizeObserver.disconnect();
      renderer.dispose();
    },
    { once: true },
  );
}
