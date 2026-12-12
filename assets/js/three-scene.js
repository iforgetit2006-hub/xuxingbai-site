import * as THREE from "../../vendor/three.module.min.js";

const COLORS = {
  ground: 0x8fdf77,
  groundEdge: 0x55ad63,
  mint: 0xa8f4d2,
  green: 0x3c9e65,
  field: 0x47b85f,
  blue: 0x347fa6,
  navy: 0x173f5c,
  coral: 0xff765f,
  cream: 0xffe4ac,
  water: 0x43cfeb,
  mountain: 0x63b9a1,
  mountainFar: 0x9bd9e7,
  path: 0xffda8d,
  pathEdge: 0xe0a958,
  asphalt: 0x536e8b,
  wood: 0xa76543,
  window: 0x83e9ff,
  glow: 0xffdd63,
};

let surfaceTexture;

function getSurfaceTexture() {
  if (surfaceTexture) return surfaceTexture;
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  let seed = 37;
  for (let index = 0; index < 720; index += 1) {
    seed = (seed * 16807) % 2147483647;
    const x = seed % canvas.width;
    seed = (seed * 16807) % 2147483647;
    const y = seed % canvas.height;
    const shade = 208 + (seed % 34);
    const alpha = 0.035 + (seed % 5) * 0.008;
    context.fillStyle = `rgba(${shade}, ${shade}, ${shade}, ${alpha})`;
    context.fillRect(x, y, 1 + (seed % 2), 1 + (seed % 2));
  }
  surfaceTexture = new THREE.CanvasTexture(canvas);
  surfaceTexture.wrapS = THREE.RepeatWrapping;
  surfaceTexture.wrapT = THREE.RepeatWrapping;
  surfaceTexture.colorSpace = THREE.SRGBColorSpace;
  surfaceTexture.repeat.set(12, 12);
  return surfaceTexture;
}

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

function addContactShadow(group, x, z, radiusX, radiusZ = radiusX, opacity = 0.16) {
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(1, 32),
    new THREE.MeshBasicMaterial({
      color: 0x1f302a,
      transparent: true,
      opacity,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(x, 0.018, z);
  shadow.scale.set(radiusX, radiusZ, 1);
  group.add(shadow);
  return shadow;
}

function addGableRoof(group, width, depth, eaveY, height, color) {
  const halfWidth = width / 2;
  const slopeLength = Math.hypot(halfWidth, height);
  const angle = Math.atan2(height, halfWidth);
  for (const side of [-1, 1]) {
    const panel = box(
      group,
      [slopeLength, 0.09, depth],
      [side * width / 4, eaveY + height / 2, 0],
      color,
      { roughness: 0.82 },
    );
    panel.rotation.z = side * -angle;
  }
}

function createPath(parent, points, width, color = COLORS.path, edgeColor = COLORS.pathEdge) {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, z]) => new THREE.Vector3(x, 0.18, z)),
    false,
    "catmullrom",
    0.28,
  );
  const border = mesh(
    new THREE.TubeGeometry(curve, 72, width * 0.7, 8, false),
    edgeColor,
    { roughness: 1 },
  );
  border.scale.y = 0.1;
  parent.add(border);
  const walkway = mesh(
    new THREE.TubeGeometry(curve, 72, width * 0.58, 8, false),
    color,
    { roughness: 0.96, map: getSurfaceTexture() },
  );
  walkway.scale.y = 0.12;
  walkway.position.y = 0.012;
  parent.add(walkway);
  return walkway;
}

function createLamp(parent, x, z, scale = 1) {
  cylinder(parent, 0.035 * scale, 0.9 * scale, [x, 0.48 * scale, z], 0x3d423e, 8);
  const light = mesh(
    new THREE.SphereGeometry(0.09 * scale, 12, 8),
    COLORS.glow,
    { emissive: COLORS.glow, emissiveIntensity: 0.55, roughness: 0.35 },
  );
  light.position.set(x, 0.94 * scale, z);
  parent.add(light);
  const cap = mesh(
    new THREE.ConeGeometry(0.14 * scale, 0.11 * scale, 10),
    0x313733,
  );
  cap.position.set(x, 1.04 * scale, z);
  parent.add(cap);
}

function createHome() {
  const group = new THREE.Group();
  addContactShadow(group, 0, 0.12, 1.22, 0.92);
  box(group, [1.82, 1.08, 1.42], [0, 0.56, 0], COLORS.cream, {
    roughness: 0.92,
  });
  box(group, [0.78, 0.86, 1.16], [0.96, 0.46, -0.08], 0xc4b79f, {
    roughness: 0.94,
  });
  addGableRoof(group, 1.94, 1.54, 1.1, 0.64, 0x6f4c42);
  addGableRoof(group, 0.9, 1.24, 0.9, 0.36, 0x604339);

  box(group, [0.34, 0.66, 0.07], [-0.1, 0.36, 0.735], COLORS.wood);
  box(group, [0.09, 0.09, 0.03], [0.06, 0.38, 0.775], COLORS.glow);
  for (const x of [-0.62, 0.4, 1.08]) {
    box(group, [0.34, 0.36, 0.055], [x, 0.69, 0.735], COLORS.window, {
      emissive: COLORS.glow,
      emissiveIntensity: 0.07,
      roughness: 0.24,
      metalness: 0.05,
    });
    box(group, [0.38, 0.035, 0.07], [x, 0.51, 0.752], COLORS.navy);
    box(group, [0.38, 0.035, 0.07], [x, 0.87, 0.752], COLORS.navy);
  }
  box(group, [0.34, 0.62, 0.08], [0.96, 0.34, 0.53], COLORS.navy);
  box(group, [0.26, 0.55, 0.28], [0.16, 1.25, -0.18], 0x584b42);
  return group;
}

function createCompany() {
  const group = new THREE.Group();
  addContactShadow(group, 0, 0.08, 1.12, 0.92, 0.2);
  box(group, [1.22, 2.62, 1.12], [0, 1.33, 0], 0x2f4653, {
    roughness: 0.64,
    metalness: 0.12,
  });
  box(group, [0.88, 2.15, 0.055], [0, 1.45, 0.59], COLORS.window, {
    roughness: 0.2,
    metalness: 0.3,
    transparent: true,
    opacity: 0.84,
  });
  for (let y = 0.45; y < 2.35; y += 0.38) {
    box(group, [0.94, 0.035, 0.075], [0, y, 0.622], 0x263b45);
  }
  for (let x = -0.34; x <= 0.34; x += 0.23) {
    box(group, [0.035, 2.05, 0.075], [x, 1.45, 0.622], 0x6f858a);
  }
  box(group, [0.7, 0.08, 0.5], [0, 0.18, 0.9], COLORS.navy);
  for (const x of [-0.28, 0.28]) {
    box(group, [0.045, 0.72, 0.045], [x, 0.56, 0.95], 0x9ba3a0);
  }
  box(group, [0.42, 0.11, 0.72], [0, 2.75, 0], 0x4a5b61);
  box(group, [0.13, 0.38, 0.13], [0.3, 2.98, -0.15], 0x6f7774);
  return group;
}

function createFootball() {
  const group = new THREE.Group();
  addContactShadow(group, 0, 0, 2.55, 1.75, 0.14);
  const field = box(
    group,
    [4.15, 0.08, 2.58],
    [0, 0.1, 0],
    COLORS.field,
    { roughness: 0.96, map: getSurfaceTexture() },
  );
  const white = 0xd7dfd7;
  for (const z of [-0.08, 0.08]) {
    box(group, [3.75, 0.018, 0.024], [0, 0.16, z], white);
  }
  for (const x of [0]) {
    box(group, [0.024, 0.018, 2.24], [x, 0.16, 0], white);
  }
  const centerCircle = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.018, 5, 32),
    new THREE.MeshBasicMaterial({ color: white }),
  );
  centerCircle.rotation.x = Math.PI / 2;
  centerCircle.position.y = 0.17;
  group.add(centerCircle);
  for (const x of [-2.02, 2.02]) {
    box(group, [0.05, 0.68, 0.78], [x, 0.49, 0], 0xc7d1c9);
    const net = box(group, [0.025, 0.54, 0.65], [x + (x < 0 ? 0.015 : -0.015), 0.47, 0], 0xd7e1da, {
      transparent: true,
      opacity: 0.28,
    });
    net.material.wireframe = true;
  }
  for (const z of [-1.48, 1.48]) {
    box(group, [2.7, 0.28, 0.35], [0, 0.22, z], 0x6c7470);
    box(group, [2.5, 0.09, 0.42], [0, 0.4, z], 0xa5aaa2);
  }
  for (const x of [-2.18, 2.18]) {
    for (const z of [-1.48, 1.48]) {
      cylinder(group, 0.032, 1.32, [x, 0.68, z], 0x666d68, 8);
      for (const dx of [-0.14, 0.1]) {
        box(group, [0.2, 0.11, 0.08], [x + dx, 1.36, z], 0xd6cfb7, {
          emissive: 0xd6cfb7,
          emissiveIntensity: 0.18,
        });
      }
    }
  }
  const ball = mesh(new THREE.IcosahedronGeometry(0.16, 1), 0xf7f2df);
  ball.position.set(0.55, 0.28, 0.35);
  group.add(ball);
  field.userData.noOutline = true;
  return group;
}

function createMall() {
  const group = new THREE.Group();
  addContactShadow(group, 0, 0.08, 1.15, 0.94);
  box(group, [1.82, 1.16, 1.38], [0, 0.63, 0], 0xa18a6d, {
    roughness: 0.8,
  });
  box(group, [0.72, 1.02, 0.42], [0, 0.69, 0.8], COLORS.window, {
    transparent: true,
    opacity: 0.74,
    roughness: 0.16,
    metalness: 0.24,
  });
  box(group, [2.02, 0.12, 1.56], [0, 1.3, 0], 0x6a675f);
  box(group, [0.58, 0.5, 0.055], [0, 0.31, 0.905], COLORS.navy);
  for (const x of [-0.62, -0.35, 0.35, 0.62]) {
    box(group, [0.045, 0.92, 0.06], [x, 0.64, 0.797], 0x676d6a);
  }
  for (const x of [-0.62, 0.62]) {
    box(group, [0.19, 0.52, 0.05], [x, 0.69, 0.713], COLORS.glow, {
      emissive: COLORS.glow,
      emissiveIntensity: 0.12,
    });
  }
  box(group, [1.2, 0.08, 0.5], [0, 1.16, 0.98], 0x71695c);
  return group;
}

function createCinema() {
  const group = new THREE.Group();
  addContactShadow(group, 0, 0.08, 1.2, 0.94, 0.22);
  box(group, [1.96, 1.18, 1.34], [0, 0.63, 0], 0x303d48, {
    roughness: 0.7,
  });
  box(group, [2.12, 0.26, 1.48], [0, 1.35, 0], COLORS.coral);
  box(group, [1.55, 0.52, 0.06], [0, 0.86, 0.7], 0x1c2831);
  const screen = box(group, [1.22, 0.22, 0.035], [0, 0.86, 0.74], COLORS.glow, {
    emissive: COLORS.glow,
    emissiveIntensity: 0.3,
  });
  box(group, [0.48, 0.58, 0.055], [-0.7, 0.68, 0.715], 0x9f5849);
  box(group, [0.48, 0.58, 0.055], [0.7, 0.68, 0.715], 0x476f78);
  box(group, [1.32, 0.08, 0.48], [0, 1.14, 0.91], 0x50534f);
  for (const x of [-0.86, 0.86]) {
    box(group, [0.06, 0.9, 0.06], [x, 0.52, 0.72], COLORS.glow, {
      emissive: COLORS.glow,
      emissiveIntensity: 0.38,
    });
  }
  return group;
}

function createMusicRoom() {
  const group = new THREE.Group();
  addContactShadow(group, 0, 0.05, 0.9, 0.8);
  box(group, [1.38, 0.95, 1.14], [0, 0.52, 0], 0x596d60);
  addGableRoof(group, 1.48, 1.22, 0.99, 0.46, 0x364953);
  box(group, [0.34, 0.52, 0.055], [0, 0.66, 0.6], COLORS.window, {
    emissive: COLORS.glow,
    emissiveIntensity: 0.08,
    roughness: 0.2,
  });
  box(group, [0.28, 0.6, 0.055], [-0.47, 0.38, 0.6], COLORS.wood);
  const guitarBody = mesh(new THREE.SphereGeometry(0.22, 16, 12), COLORS.coral);
  guitarBody.scale.set(0.78, 1.05, 0.35);
  guitarBody.position.set(0.45, 0.77, 0.65);
  group.add(guitarBody);
  const neck = box(group, [0.07, 0.48, 0.06], [0.45, 1.05, 0.65], COLORS.cream);
  neck.rotation.z = -0.25;
  return group;
}

function createStudy() {
  const group = new THREE.Group();
  addContactShadow(group, 0, 0.04, 0.95, 0.82);
  box(group, [1.46, 0.94, 1.08], [0, 0.5, 0], 0x776a58, {
    roughness: 0.94,
  });
  addGableRoof(group, 1.58, 1.18, 0.97, 0.52, 0x51443a);
  for (const x of [-0.42, 0, 0.42]) {
    box(group, [0.22, 0.54, 0.055], [x, 0.63, 0.57], COLORS.window, {
      emissive: COLORS.glow,
      emissiveIntensity: 0.09,
      roughness: 0.2,
    });
    box(group, [0.26, 0.035, 0.065], [x, 0.36, 0.582], COLORS.wood);
  }
  box(group, [0.22, 0.52, 0.055], [0, 0.28, 0.575], 0x2a3840);
  for (let index = 0; index < 5; index += 1) {
    box(group, [0.055, 0.18 + (index % 2) * 0.04, 0.08], [-0.14 + index * 0.07, 0.19, 0.62], index % 2 ? COLORS.coral : COLORS.mint);
  }
  return group;
}

function createSolitude() {
  const group = new THREE.Group();
  addContactShadow(group, 0, 0, 1.02, 0.95, 0.13);
  const platform = mesh(new THREE.CylinderGeometry(0.85, 0.9, 0.14, 24), 0x998b76);
  platform.position.y = 0.07;
  group.add(platform);
  for (const x of [-0.45, 0.45]) {
    for (const z of [-0.35, 0.35]) {
      cylinder(group, 0.045, 1.1, [x, 0.64, z], 0x5f6257, 8);
    }
  }
  const roof = mesh(new THREE.ConeGeometry(0.95, 0.55, 4), 0x644c42);
  roof.position.y = 1.4;
  roof.rotation.y = Math.PI / 4;
  group.add(roof);
  box(group, [0.72, 0.1, 0.28], [0, 0.47, 0], COLORS.wood);
  for (const x of [-0.46, 0.46]) {
    box(group, [0.08, 0.36, 0.28], [x, 0.3, 0], 0x5a5146);
  }
  cylinder(group, 0.16, 0.26, [0, 0.28, -0.36], 0x545b50, 10);
  return group;
}

function createTree(color = COLORS.green) {
  const group = new THREE.Group();
  addContactShadow(group, 0, 0, 0.42, 0.4, 0.1);
  const trunk = mesh(new THREE.CylinderGeometry(0.055, 0.1, 0.78, 8), 0x5e4e3e);
  trunk.position.y = 0.4;
  group.add(trunk);
  const crown = mesh(new THREE.IcosahedronGeometry(0.42, 1), color, {
    roughness: 0.92,
  });
  crown.scale.set(0.88, 1.18, 0.84);
  crown.position.y = 1.04;
  group.add(crown);
  const crownSide = mesh(new THREE.IcosahedronGeometry(0.28, 1), color, {
    roughness: 0.94,
  });
  crownSide.position.set(0.23, 0.9, 0.08);
  group.add(crownSide);
  return group;
}

function createMountain(scale, color) {
  const group = new THREE.Group();
  const base = mesh(new THREE.ConeGeometry(1.18 * scale, 0.72 * scale, 9), 0x5e6d61);
  base.position.y = 0.35 * scale;
  group.add(base);
  const peak = mesh(new THREE.ConeGeometry(0.95 * scale, 2.1 * scale, 9), color, {
    roughness: 0.98,
  });
  peak.position.y = 1.05 * scale;
  group.add(peak);
  const snow = mesh(new THREE.ConeGeometry(0.38 * scale, 0.55 * scale, 9), 0xc9cec7);
  snow.position.y = 1.78 * scale;
  group.add(snow);
  return group;
}

function createBridge(parent) {
  const group = new THREE.Group();
  group.position.set(0.8, 0, -4.0);
  box(group, [1.2, 0.1, 1.78], [0, 0.15, 0], COLORS.wood);
  for (let index = -4; index <= 4; index += 1) {
    box(group, [1.16, 0.018, 0.035], [0, 0.21, index * 0.2], 0x5e4636);
  }
  for (const x of [-0.49, 0.49]) {
    box(group, [0.05, 0.34, 1.72], [x, 0.38, 0], 0x4f4033);
    for (let index = -3; index <= 3; index += 1) {
      box(group, [0.045, 0.42, 0.045], [x, 0.34, index * 0.27], 0x4f4033);
    }
  }
  parent.add(group);
  markPlace(group, "river");
}

function createCloud(parent, x, y, z, scale) {
  const cloud = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({
    color: 0xf2f1e8,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  });
  const parts = [
    [-0.38, 0, 0.16],
    [0, 0.08, 0.24],
    [0.4, 0, 0.18],
    [0.1, -0.04, 0.3],
  ];
  for (const [px, py, radius] of parts) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 8), material);
    puff.position.set(px, py, 0);
    cloud.add(puff);
  }
  cloud.position.set(x, y, z);
  cloud.scale.setScalar(scale);
  parent.add(cloud);
}

function addWildflowers(parent) {
  const clusters = [
    [-6.7, 3.2],
    [-6.2, 2.6],
    [-5.6, 2.9],
    [-2.3, 2.8],
    [5.5, 3.1],
    [6.2, 2.7],
    [6.5, 1.8],
    [-6.7, 0.4],
    [6.8, -1.9],
  ];
  const count = 72;
  const geometry = new THREE.SphereGeometry(0.04, 6, 4);
  const material = new THREE.MeshStandardMaterial({
    color: 0xd3c48d,
    roughness: 0.9,
  });
  const flowers = new THREE.InstancedMesh(geometry, material, count);
  const dummy = new THREE.Object3D();
  for (let index = 0; index < count; index += 1) {
    const [baseX, baseZ] = clusters[index % clusters.length];
    const angle = index * 2.399;
    const radius = 0.12 + (index % 7) * 0.055;
    dummy.position.set(
      baseX + Math.cos(angle) * radius,
      0.08 + (index % 3) * 0.014,
      baseZ + Math.sin(angle) * radius,
    );
    dummy.scale.setScalar(0.7 + (index % 4) * 0.12);
    dummy.updateMatrix();
    flowers.setMatrixAt(index, dummy.matrix);
  }
  flowers.instanceMatrix.needsUpdate = true;
  parent.add(flowers);
  return clusters;
}

function markPlace(group, id) {
  group.userData.placeId = id;
  group.traverse((object) => {
    if (object.isMesh) object.userData.placeId = id;
  });
}

function addWorld(scene, places) {
  const obstacles = [];
  const addObstacle = (x, z, radius) => obstacles.push({ x, z, radius });
  const ground = mesh(new THREE.CylinderGeometry(8.8, 9.2, 0.34, 64), COLORS.ground, {
    roughness: 0.98,
    map: getSurfaceTexture(),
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

  const districtMaterial = (color, opacity) =>
    mesh(new THREE.CircleGeometry(1, 64), color, {
      roughness: 1,
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
  const districts = [
    [-3.4, 2.45, 3.8, 2.35, 0x8d9b81, 0.58, -0.08],
    [3.75, 0.45, 3.25, 2.6, 0x9b9787, 0.56, -0.06],
    [0.75, 3.75, 4.15, 1.7, 0x6f896b, 0.56, 0.04],
  ];
  districts.forEach(([x, z, scaleX, scaleZ, color, opacity, rotation]) => {
    const district = districtMaterial(color, opacity);
    district.rotation.x = -Math.PI / 2;
    district.rotation.z = rotation;
    district.scale.set(scaleX, scaleZ, 1);
    district.position.set(x, 0.01, z);
    scene.add(district);
  });

  const plaza = mesh(new THREE.CircleGeometry(1.42, 48), COLORS.path, {
    roughness: 0.96,
    map: getSurfaceTexture(),
  });
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(0.65, 0.022, 0.62);
  scene.add(plaza);
  const plazaRing = mesh(
    new THREE.RingGeometry(1.03, 1.1, 48),
    0xe1d8c5,
    { roughness: 0.92, side: THREE.DoubleSide },
  );
  plazaRing.rotation.x = -Math.PI / 2;
  plazaRing.position.set(0.65, 0.032, 0.62);
  scene.add(plazaRing);

  const waterCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-8.2, 0.035, -3.6),
    new THREE.Vector3(-4.5, 0.04, -4.05),
    new THREE.Vector3(-0.7, 0.04, -3.75),
    new THREE.Vector3(3.2, 0.04, -4.35),
    new THREE.Vector3(7.8, 0.04, -3.45),
  ]);
  const riverBank = mesh(
    new THREE.TubeGeometry(waterCurve, 80, 0.72, 10, false),
    0x677365,
    { roughness: 1 },
  );
  riverBank.scale.y = 0.07;
  scene.add(riverBank);
  const river = mesh(
    new THREE.TubeGeometry(waterCurve, 80, 0.52, 8, false),
    COLORS.water,
    { roughness: 0.2, metalness: 0.08, transparent: true, opacity: 0.9 },
  );
  river.scale.y = 0.065;
  river.position.y = 0.01;
  scene.add(river);
  markPlace(river, "river");
  for (const point of waterCurve.getPoints(32)) {
    if (Math.abs(point.x - 0.8) > 0.72) addObstacle(point.x, point.z, 0.48);
  }
  createBridge(scene);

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
    addObstacle(x, z, 0.92 * scale);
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
    const obstacleRadii = {
      home: 0.72,
      company: 0.76,
      football: 1.24,
      mall: 0.82,
      cinema: 0.86,
      music: 0.72,
      study: 0.72,
      solitude: 0.72,
    };
    addObstacle(
      place.position.x,
      place.position.z,
      obstacleRadii[place.id] || 0.65,
    );
  }

  createPath(
    scene,
    [
      [-7.0, 1.55],
      [-4.9, 1.65],
      [-2.3, 1.15],
      [0.65, 0.62],
      [2.4, 0.2],
      [4.7, -0.35],
      [7.0, 0.05],
    ],
    1.02,
    COLORS.asphalt,
    0x74786d,
  );
  createPath(
    scene,
    [
      [-6.0, 4.55],
      [-5.25, 3.3],
      [-3.6, 2.35],
      [-1.6, -0.4],
      [0.4, -1.1],
      [1.2, -2.9],
      [0.8, -4.0],
    ],
    0.62,
  );
  createPath(
    scene,
    [
      [-5.75, 3.9],
      [-3.2, 3.5],
      [-0.4, 4.05],
      [2.45, 3.72],
      [5.55, 2.2],
      [4.7, -0.25],
    ],
    0.54,
  );

  const treePositions = [
    [-7.15, 1.8, 0.9],
    [-6.8, 3.55, 0.74],
    [-2.25, 2.82, 0.68],
    [1.75, -2.45, 0.72],
    [4.2, 1.08, 0.58],
    [7.15, 1.72, 0.7],
    [-7.15, -1.1, 0.82],
    [6.6, -4.65, 0.76],
  ];
  treePositions.forEach(([x, z, scale], index) => {
    const tree = createTree(index % 2 ? 0x6a9f82 : COLORS.green);
    tree.position.set(x, 0, z);
    tree.scale.setScalar(scale);
    scene.add(tree);
    addObstacle(x, z, 0.34 * scale);
  });

  for (const [x, z] of addWildflowers(scene)) {
    addObstacle(x, z, 0.22);
  }
  [
    [-5.9, 1.8],
    [-3.6, 1.9],
    [-1.2, 1.25],
    [2.0, 0.6],
    [4.0, 0.0],
    [5.8, 0.65],
    [1.55, 3.55],
  ].forEach(([x, z]) => {
    createLamp(scene, x, z, 0.85);
    addObstacle(x, z, 0.11);
  });

  createCloud(scene, -5.7, 5.7, -6.4, 1.15);
  createCloud(scene, 4.8, 6.4, -7.0, 0.9);
  return obstacles;
}

function findPlaceId(object) {
  let current = object;
  while (current) {
    if (current.userData?.placeId) return current.userData.placeId;
    current = current.parent;
  }
  return null;
}

const WALKER_RADIUS = 0.24;
const NAV_BOUNDS = {
  minX: -8.1,
  maxX: 8.1,
  minZ: -5.55,
  maxZ: 5.55,
  cell: 0.36,
};

function isWalkBlocked(x, z, obstacles, padding = WALKER_RADIUS) {
  const nx = x / 8.55;
  const nz = z / 6.05;
  if (nx * nx + nz * nz > 1) return true;
  return obstacles.some((obstacle) => {
    const dx = x - obstacle.x;
    const dz = z - obstacle.z;
    const radius = obstacle.radius + padding;
    return dx * dx + dz * dz < radius * radius;
  });
}

function lineOfSightClear(start, end, obstacles) {
  const distance = Math.hypot(end.x - start.x, end.z - start.z);
  const steps = Math.max(1, Math.ceil(distance / 0.18));
  for (let step = 1; step <= steps; step += 1) {
    const amount = step / steps;
    const x = start.x + (end.x - start.x) * amount;
    const z = start.z + (end.z - start.z) * amount;
    if (isWalkBlocked(x, z, obstacles)) return false;
  }
  return true;
}

function planWalkPath(start, goal, obstacles) {
  const { minX, minZ, cell } = NAV_BOUNDS;
  const columns = Math.floor((NAV_BOUNDS.maxX - minX) / cell) + 1;
  const rows = Math.floor((NAV_BOUNDS.maxZ - minZ) / cell) + 1;
  const total = columns * rows;
  const indexOf = (column, row) => row * columns + column;
  const toWorld = (index) => ({
    x: minX + (index % columns) * cell,
    z: minZ + Math.floor(index / columns) * cell,
  });
  const toGrid = (x, z) => ({
    column: Math.max(0, Math.min(columns - 1, Math.round((x - minX) / cell))),
    row: Math.max(0, Math.min(rows - 1, Math.round((z - minZ) / cell))),
  });
  const blocked = new Uint8Array(total);
  for (let index = 0; index < total; index += 1) {
    const point = toWorld(index);
    blocked[index] = isWalkBlocked(point.x, point.z, obstacles) ? 1 : 0;
  }
  const nearestOpen = (x, z) => {
    const origin = toGrid(x, z);
    let best = -1;
    let bestDistance = Infinity;
    for (let radius = 0; radius <= 12; radius += 1) {
      for (let row = origin.row - radius; row <= origin.row + radius; row += 1) {
        for (let column = origin.column - radius; column <= origin.column + radius; column += 1) {
          if (column < 0 || row < 0 || column >= columns || row >= rows) continue;
          const index = indexOf(column, row);
          if (blocked[index]) continue;
          const point = toWorld(index);
          const distance = (point.x - x) ** 2 + (point.z - z) ** 2;
          if (distance < bestDistance) {
            bestDistance = distance;
            best = index;
          }
        }
      }
      if (best >= 0) return best;
    }
    return -1;
  };

  const startIndex = nearestOpen(start.x, start.z);
  const goalIndex = nearestOpen(goal.x, goal.z);
  if (startIndex < 0 || goalIndex < 0) return [];

  const scores = new Float32Array(total);
  scores.fill(Infinity);
  const estimates = new Float32Array(total);
  estimates.fill(Infinity);
  const previous = new Int32Array(total);
  previous.fill(-1);
  const closed = new Uint8Array(total);
  const open = [startIndex];
  const inOpen = new Set(open);
  const goalPoint = toWorld(goalIndex);
  const heuristic = (index) => {
    const point = toWorld(index);
    return Math.hypot(point.x - goalPoint.x, point.z - goalPoint.z);
  };
  scores[startIndex] = 0;
  estimates[startIndex] = heuristic(startIndex);
  const directions = [
    [-1, 0, 1],
    [1, 0, 1],
    [0, -1, 1],
    [0, 1, 1],
    [-1, -1, 1.414],
    [1, -1, 1.414],
    [-1, 1, 1.414],
    [1, 1, 1.414],
  ];

  while (open.length) {
    let bestPosition = 0;
    for (let index = 1; index < open.length; index += 1) {
      if (estimates[open[index]] < estimates[open[bestPosition]]) bestPosition = index;
    }
    const current = open.splice(bestPosition, 1)[0];
    inOpen.delete(current);
    if (current === goalIndex) break;
    closed[current] = 1;
    const column = current % columns;
    const row = Math.floor(current / columns);
    for (const [dx, dz, cost] of directions) {
      const nextColumn = column + dx;
      const nextRow = row + dz;
      if (nextColumn < 0 || nextRow < 0 || nextColumn >= columns || nextRow >= rows) {
        continue;
      }
      const next = indexOf(nextColumn, nextRow);
      if (blocked[next] || closed[next]) continue;
      if (dx && dz) {
        if (
          blocked[indexOf(column + dx, row)] ||
          blocked[indexOf(column, row + dz)]
        ) {
          continue;
        }
      }
      const candidate = scores[current] + cost;
      if (candidate >= scores[next]) continue;
      previous[next] = current;
      scores[next] = candidate;
      estimates[next] = candidate + heuristic(next);
      if (!inOpen.has(next)) {
        open.push(next);
        inOpen.add(next);
      }
    }
  }

  const indices = [];
  let cursor = goalIndex;
  while (cursor >= 0) {
    indices.unshift(cursor);
    if (cursor === startIndex) break;
    cursor = previous[cursor];
  }
  if (indices[0] !== startIndex) return [];
  const points = indices.map(toWorld);
  points[0] = start;
  points[points.length - 1] = goal;

  const simplified = [];
  let anchor = 0;
  while (anchor < points.length - 1) {
    let next = points.length - 1;
    while (next > anchor + 1 && !lineOfSightClear(points[anchor], points[next], obstacles)) {
      next -= 1;
    }
    simplified.push(points[next]);
    anchor = next;
  }
  return simplified;
}

function createWalker() {
  const group = new THREE.Group();
  group.position.set(0, 0.04, 0.2);
  group.scale.setScalar(0.84);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.36, 28),
    new THREE.MeshBasicMaterial({
      color: 0x284038,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;
  group.add(shadow);

  const skin = 0xd89a72;
  const skinLight = 0xe4aa82;
  const hairColor = 0x17191c;
  const shirtColor = 0x173d5b;

  const torso = mesh(new THREE.CapsuleGeometry(0.235, 0.45, 8, 20), shirtColor);
  torso.position.y = 0.94;
  torso.scale.set(1.24, 1, 0.84);
  group.add(torso);

  const lowerTorso = mesh(new THREE.SphereGeometry(0.2, 20, 14), shirtColor);
  lowerTorso.position.set(0, 0.74, 0.015);
  lowerTorso.scale.set(1.16, 0.56, 0.86);
  group.add(lowerTorso);

  for (const side of [-1, 1]) {
    const shoulder = mesh(new THREE.SphereGeometry(0.105, 18, 12), shirtColor);
    shoulder.position.set(side * 0.29, 1.1, 0);
    shoulder.scale.set(1, 0.86, 0.86);
    group.add(shoulder);
  }

  const waist = mesh(new THREE.CapsuleGeometry(0.18, 0.16, 6, 16), 0x24394b);
  waist.position.y = 0.61;
  waist.scale.set(1.02, 1, 0.74);
  group.add(waist);

  for (const side of [-1, 1]) {
    const collar = box(group, [0.13, 0.04, 0.035], [side * 0.075, 1.16, 0.19], COLORS.cream);
    collar.rotation.z = side * -0.34;
  }
  box(group, [0.035, 0.28, 0.03], [0, 0.94, 0.208], 0x315d7b);
  box(group, [0.09, 0.035, 0.035], [-0.16, 1.07, 0.205], COLORS.coral);
  box(group, [0.09, 0.035, 0.035], [0.16, 1.07, 0.205], 0x5a88c7);

  cylinder(group, 0.085, 0.16, [0, 1.27, 0], skin, 16);

  const headGroup = new THREE.Group();
  headGroup.position.y = 1.46;
  headGroup.scale.setScalar(1.08);
  group.add(headGroup);
  const head = mesh(new THREE.SphereGeometry(0.25, 28, 22), skin);
  head.scale.set(0.99, 1.1, 0.94);
  headGroup.add(head);
  const chin = mesh(new THREE.SphereGeometry(0.11, 18, 12), skin);
  chin.position.set(0, -0.17, 0.18);
  chin.scale.set(1.08, 0.58, 0.68);
  headGroup.add(chin);
  for (const side of [-1, 1]) {
    const cheek = mesh(new THREE.SphereGeometry(0.1, 18, 12), skin);
    cheek.position.set(side * 0.105, -0.045, 0.19);
    cheek.scale.set(0.92, 0.72, 0.44);
    headGroup.add(cheek);
  }

  for (const side of [-1, 1]) {
    const ear = mesh(new THREE.SphereGeometry(0.055, 14, 10), skinLight);
    ear.scale.set(0.55, 1, 0.6);
    ear.position.set(side * 0.24, 0, 0);
    headGroup.add(ear);
  }

  const hairCap = mesh(
    new THREE.SphereGeometry(0.258, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.43),
    hairColor,
    { roughness: 0.9 },
  );
  hairCap.position.set(0, 0.025, -0.01);
  hairCap.scale.set(1.02, 1.04, 0.98);
  headGroup.add(hairCap);
  const hairPieces = [
    [-0.17, 0.17, 0.06, 0.115, 0.1, 0.09, -0.12],
    [-0.08, 0.225, 0.075, 0.13, 0.105, 0.1, -0.04],
    [0.04, 0.235, 0.08, 0.13, 0.11, 0.1, 0.03],
    [0.16, 0.19, 0.06, 0.12, 0.1, 0.09, 0.11],
    [-0.2, 0.08, 0.02, 0.085, 0.12, 0.08, -0.2],
    [0.2, 0.08, 0.02, 0.085, 0.12, 0.08, 0.2],
    [-0.1, 0.15, -0.17, 0.14, 0.13, 0.11, -0.1],
    [0.1, 0.16, -0.17, 0.14, 0.13, 0.11, 0.1],
  ];
  for (const [x, y, z, sx, sy, sz, rotation] of hairPieces) {
    const tuft = mesh(new THREE.SphereGeometry(1, 14, 10), hairColor, {
      roughness: 0.96,
    });
    tuft.scale.set(sx, sy, sz);
    tuft.position.set(x, y, z);
    tuft.rotation.z = rotation;
    headGroup.add(tuft);
  }
  for (const side of [-1, 1]) {
    const sideburn = box(
      headGroup,
      [0.035, 0.16, 0.045],
      [side * 0.215, -0.015, 0.04],
      hairColor,
    );
    sideburn.rotation.z = side * 0.08;
  }

  const eyes = [];
  const brows = [];
  for (const side of [-1, 1]) {
    const eyeWhite = mesh(new THREE.SphereGeometry(0.031, 14, 10), 0xf8f4ea);
    eyeWhite.scale.set(1.12, 0.74, 0.58);
    eyeWhite.position.set(side * 0.08, 0.038, 0.232);
    headGroup.add(eyeWhite);
    const pupil = mesh(new THREE.SphereGeometry(0.0145, 12, 8), 0x151313);
    pupil.position.set(side * 0.08, 0.038, 0.253);
    headGroup.add(pupil);
    const brow = box(
      headGroup,
      [0.092, 0.016, 0.014],
      [side * 0.082, 0.119, 0.236],
      0x242124,
    );
    brow.rotation.z = side * -0.08;
    brow.userData.baseY = 0.112;
    eyes.push({ white: eyeWhite, pupil });
    brows.push(brow);
  }

  const noseBridge = mesh(new THREE.CapsuleGeometry(0.018, 0.068, 4, 10), skinLight);
  noseBridge.position.set(0, 0.015, 0.248);
  headGroup.add(noseBridge);
  const nose = mesh(new THREE.SphereGeometry(0.036, 14, 10), 0xd39b78);
  nose.scale.set(0.82, 0.92, 1);
  nose.position.set(0, -0.024, 0.255);
  headGroup.add(nose);
  for (const side of [-1, 1]) {
    const nostril = box(
      headGroup,
      [0.012, 0.009, 0.008],
      [side * 0.013, -0.041, 0.278],
      0x66463c,
    );
    nostril.rotation.z = side * 0.18;
  }
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.058, 0.008, 7, 22, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0x7b493d }),
  );
  smile.position.set(0, -0.085, 0.239);
  smile.rotation.z = Math.PI;
  headGroup.add(smile);

  const glassesMaterial = new THREE.MeshBasicMaterial({ color: 0x2e3034 });
  for (const side of [-1, 1]) {
    const lens = new THREE.Mesh(
      new THREE.BoxGeometry(0.134, 0.084, 0.008),
      new THREE.MeshBasicMaterial({
        color: 0x9edbe8,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
      }),
    );
    lens.position.set(side * 0.08, 0.034, 0.269);
    headGroup.add(lens);
    for (const y of [-0.043, 0.043]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.011, 0.012), glassesMaterial);
      bar.position.set(side * 0.08, 0.034 + y, 0.274);
      headGroup.add(bar);
    }
    for (const x of [-0.066, 0.066]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.095, 0.012), glassesMaterial);
      post.position.set(side * 0.08 + x, 0.034, 0.274);
      headGroup.add(post);
    }
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.01, 0.012), glassesMaterial);
  bridge.position.set(0, 0.035, 0.275);
  headGroup.add(bridge);
  for (const side of [-1, 1]) {
    const temple = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.01, 0.01), glassesMaterial);
    temple.position.set(side * 0.17, 0.04, 0.215);
    temple.rotation.y = side * 0.42;
    headGroup.add(temple);
  }

  const leftArm = new THREE.Group();
  const rightArm = new THREE.Group();
  for (const [side, arm] of [
    [-1, leftArm],
    [1, rightArm],
  ]) {
    const sleeve = mesh(new THREE.CapsuleGeometry(0.085, 0.18, 5, 12), shirtColor);
    sleeve.position.y = -0.11;
    arm.add(sleeve);
    const forearm = mesh(new THREE.CapsuleGeometry(0.065, 0.2, 5, 12), skin);
    forearm.position.y = -0.31;
    arm.add(forearm);
    const hand = mesh(new THREE.SphereGeometry(0.072, 14, 10), skinLight);
    hand.scale.set(0.88, 1.08, 0.78);
    hand.position.y = -0.45;
    arm.add(hand);
    for (let finger = 0; finger < 4; finger += 1) {
      const digit = mesh(
        new THREE.CapsuleGeometry(0.009, 0.038, 3, 8),
        skinLight,
      );
      digit.position.set((finger - 1.5) * 0.018, -0.512, 0.018);
      digit.rotation.x = -0.16;
      arm.add(digit);
    }
    const thumb = mesh(new THREE.CapsuleGeometry(0.012, 0.03, 3, 8), skinLight);
    thumb.position.set(side * -0.058, -0.475, 0.03);
    thumb.rotation.z = side * 0.55;
    arm.add(thumb);
    if (side === -1) {
      box(arm, [0.085, 0.035, 0.075], [0, -0.405, 0], 0x28333e);
      const watchFace = mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.012, 16), 0xd8e2e3);
      watchFace.rotation.x = Math.PI / 2;
      watchFace.position.set(0, -0.405, 0.044);
      arm.add(watchFace);
    }
    arm.position.set(side * 0.3, 1.11, 0);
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
    const trouser = mesh(new THREE.CapsuleGeometry(0.1, 0.34, 6, 14), 0x263c4e);
    trouser.position.y = -0.2;
    leg.add(trouser);
    const shoe = box(leg, [0.16, 0.09, 0.25], [0, -0.45, 0.06], 0x20252b);
    shoe.rotation.x = 0.04;
    box(leg, [0.17, 0.025, 0.26], [0, -0.5, 0.065], 0xe7e2d7);
    leg.position.set(side * 0.12, 0.52, 0);
    group.add(leg);
  }

  return {
    group,
    headGroup,
    torso,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    eyes,
    brows,
    mouth: smile,
  };
}

const PLANET_POINTS = {
  home: [-0.5, 0.16, 0.78],
  study: [-0.63, 0.42, 0.58],
  solitude: [-0.72, 0.03, 0.43],
  company: [0.55, 0.2, 0.66],
  mall: [0.73, 0.02, 0.5],
  cinema: [0.46, 0.42, 0.58],
  football: [0.02, 0.52, 0.74],
  music: [-0.24, 0.62, 0.62],
  river: [0.16, -0.36, 0.82],
  mountains: [-0.3, -0.16, 0.68],
};

const PLANET_ZONE_COLORS = {
  life: 0x76e2b1,
  city: 0xffd45c,
  sport: 0xff8974,
  nature: 0x72d9e8,
};

function planetVector(values, radius) {
  return new THREE.Vector3(...values).normalize().multiplyScalar(radius);
}

function createMiniLandmark(place) {
  const group = new THREE.Group();
  const zone = PLACE_ZONES[place.id] || "life";
  const color = PLANET_ZONE_COLORS[zone];
  const base = mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.055, 16), 0xffffff, {
    roughness: 0.72,
  });
  base.position.y = 0.08;
  group.add(base);

  if (place.id === "company") {
    box(group, [0.17, 0.46, 0.17], [0, 0.31, 0], 0x3b8bc8);
    box(group, [0.09, 0.33, 0.025], [0, 0.33, 0.095], COLORS.window);
  } else if (place.id === "football") {
    box(group, [0.48, 0.035, 0.3], [0, 0.12, 0], COLORS.field);
    box(group, [0.025, 0.025, 0.25], [0, 0.145, 0], 0xffffff);
  } else if (place.id === "mall") {
    box(group, [0.38, 0.24, 0.28], [0, 0.22, 0], color);
    box(group, [0.16, 0.15, 0.03], [0, 0.18, 0.155], COLORS.window);
  } else if (place.id === "cinema") {
    box(group, [0.38, 0.25, 0.26], [0, 0.22, 0], 0x3d5b83);
    box(group, [0.28, 0.08, 0.035], [0, 0.23, 0.148], COLORS.glow);
  } else if (place.id === "music") {
    box(group, [0.28, 0.22, 0.22], [0, 0.2, 0], 0x6fd7b8);
    const guitar = mesh(new THREE.SphereGeometry(0.075, 10, 8), COLORS.coral);
    guitar.scale.set(0.8, 1.15, 0.55);
    guitar.position.set(0, 0.27, 0.13);
    group.add(guitar);
  } else if (place.id === "mountains") {
    const mountain = mesh(new THREE.ConeGeometry(0.22, 0.45, 7), 0x6ec4ad);
    mountain.position.y = 0.32;
    group.add(mountain);
  } else if (place.id === "river") {
    const river = mesh(new THREE.TorusGeometry(0.17, 0.035, 6, 18, Math.PI * 1.5), COLORS.water);
    river.rotation.x = Math.PI / 2;
    river.position.y = 0.13;
    group.add(river);
  } else {
    box(group, [0.26, 0.2, 0.22], [0, 0.2, 0], COLORS.cream);
    const roof = mesh(new THREE.ConeGeometry(0.2, 0.15, 4), COLORS.coral);
    roof.position.y = 0.37;
    roof.rotation.y = Math.PI / 4;
    group.add(roof);
  }
  return group;
}

function createPlanetStars(parent) {
  const positions = [];
  let seed = 73;
  for (let index = 0; index < 320; index += 1) {
    seed = (seed * 16807) % 2147483647;
    const z = ((seed % 2000) / 1000) - 1;
    seed = (seed * 16807) % 2147483647;
    const angle = (seed % 10000) / 10000 * Math.PI * 2;
    seed = (seed * 16807) % 2147483647;
    const radius = 8 + (seed % 1800) / 100;
    const planar = Math.sqrt(Math.max(0, 1 - z * z));
    positions.push(
      Math.cos(angle) * planar * radius,
      z * radius,
      Math.sin(angle) * planar * radius,
    );
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  const stars = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      color: 0xe7fbff,
      size: 0.075,
      transparent: true,
      opacity: 0.76,
      depthWrite: false,
      sizeAttenuation: true,
    }),
  );
  parent.add(stars);
  return stars;
}

function createFloatingShard(parent, position, scale, color) {
  const shard = new THREE.Group();
  const top = mesh(new THREE.CylinderGeometry(0.56, 0.4, 0.14, 7), color, {
    roughness: 0.74,
  });
  top.position.y = 0.04;
  shard.add(top);
  const rock = mesh(new THREE.ConeGeometry(0.42, 0.82, 7), 0x314c67, {
    roughness: 0.9,
  });
  rock.rotation.z = Math.PI;
  rock.position.y = -0.37;
  shard.add(rock);
  shard.position.set(...position);
  shard.scale.setScalar(scale);
  parent.add(shard);
  return shard;
}

function createPlanet(places) {
  const group = new THREE.Group();
  group.position.set(0, 3.25, 0);
  group.rotation.set(0.04, 0.3, -0.1);
  const radius = 4.65;
  const ocean = mesh(new THREE.SphereGeometry(radius, 64, 42), 0x24b7dd, {
    roughness: 0.52,
    metalness: 0.02,
  });
  ocean.material.emissive = new THREE.Color(0x063958);
  ocean.material.emissiveIntensity = 0.04;
  group.add(ocean);

  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.075, 48, 30),
    new THREE.MeshBasicMaterial({
      color: 0x67e8ff,
      transparent: true,
      opacity: 0.22,
      side: THREE.BackSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  group.add(atmosphere);

  const up = new THREE.Vector3(0, 1, 0);
  const zones = [
    { values: [-0.55, 0.16, 0.7], color: PLANET_ZONE_COLORS.life, scale: [1.45, 1.15] },
    { values: [0.55, 0.18, 0.58], color: PLANET_ZONE_COLORS.city, scale: [1.3, 1.02] },
    { values: [-0.05, 0.5, 0.7], color: PLANET_ZONE_COLORS.sport, scale: [1.18, 0.82] },
    { values: [-0.07, -0.22, 0.86], color: PLANET_ZONE_COLORS.nature, scale: [1.42, 0.92] },
  ];
  for (const zone of zones) {
    const normal = new THREE.Vector3(...zone.values).normalize();
    const shore = mesh(new THREE.SphereGeometry(1, 24, 14), 0xe8f0d8, {
      roughness: 0.88,
    });
    shore.scale.set(zone.scale[0] * 1.08, 0.07, zone.scale[1] * 1.08);
    shore.position.copy(normal).multiplyScalar(radius + 0.005);
    shore.quaternion.setFromUnitVectors(up, normal);
    group.add(shore);
    const patch = mesh(new THREE.SphereGeometry(1, 24, 14), zone.color, {
      roughness: 0.82,
    });
    patch.scale.set(zone.scale[0], 0.115, zone.scale[1]);
    patch.position.copy(normal).multiplyScalar(radius + 0.022);
    patch.quaternion.setFromUnitVectors(up, normal);
    group.add(patch);
  }

  const ringMaterial = new THREE.MeshBasicMaterial({
    color: 0xffe384,
    transparent: true,
    opacity: 0.6,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(5.72, 0.035, 6, 100), ringMaterial);
  ring.rotation.x = 1.22;
  ring.rotation.z = -0.16;
  group.add(ring);
  const secondRing = new THREE.Mesh(
    new THREE.TorusGeometry(5.96, 0.022, 6, 100),
    new THREE.MeshBasicMaterial({
      color: 0xb7a7ff,
      transparent: true,
      opacity: 0.52,
    }),
  );
  secondRing.rotation.x = 1.38;
  secondRing.rotation.z = 0.2;
  group.add(secondRing);

  for (let index = 0; index < 7; index += 1) {
    const angle = index / 7 * Math.PI * 2;
    const satellite = mesh(
      new THREE.SphereGeometry(0.055 + (index % 2) * 0.02, 10, 8),
      index % 3 === 0 ? 0xffcf5b : index % 3 === 1 ? 0x70e8d0 : 0xbca8ff,
      { roughness: 0.38 },
    );
    satellite.position.set(Math.cos(angle) * 5.72, Math.sin(angle * 1.4) * 0.65, Math.sin(angle) * 5.72);
    group.add(satellite);
  }

  const anchors = new Map();
  for (const place of places) {
    const normal = new THREE.Vector3(
      ...(PLANET_POINTS[place.id] || [0, 0.2, 0.9]),
    ).normalize();
    const marker = new THREE.Group();
    marker.position.copy(normal).multiplyScalar(radius + 0.045);
    marker.quaternion.setFromUnitVectors(up, normal);

    const landmark = createMiniLandmark(place);
    marker.add(landmark);
    const pin = mesh(
      new THREE.SphereGeometry(0.09, 12, 8),
      PLANET_ZONE_COLORS[PLACE_ZONES[place.id] || "life"],
      { emissive: PLANET_ZONE_COLORS[PLACE_ZONES[place.id] || "life"], emissiveIntensity: 0.18 },
    );
    pin.position.y = 0.47;
    marker.add(pin);

    const anchor = new THREE.Object3D();
    anchor.position.y = 0.64;
    marker.add(anchor);
    anchors.set(place.id, anchor);
    markPlace(marker, place.id);
    group.add(marker);
  }

  const moon = mesh(new THREE.SphereGeometry(0.22, 18, 12), 0xffe69b);
  moon.position.set(4.8, 1.0, 2.7);
  group.add(moon);

  createFloatingShard(group, [-6.5, 1.8, -1.6], 0.94, 0x75e1bb);
  createFloatingShard(group, [6.6, 2.3, -0.7], 0.74, 0xffca61);
  createFloatingShard(group, [-5.7, -2.3, 2.4], 0.64, 0xff8d7b);
  createFloatingShard(group, [5.2, -2.5, 2.8], 0.56, 0x8eddf5);
  createFloatingShard(group, [0.4, 4.2, -4.2], 0.46, 0xb7a3ff);
  const stars = createPlanetStars(group);
  return { group, anchors, baseY: group.position.y, stars };
}

const PLACE_ZONES = {
  home: "life",
  study: "life",
  solitude: "life",
  company: "city",
  mall: "city",
  cinema: "city",
  football: "sport",
  music: "sport",
  river: "nature",
  mountains: "nature",
};

export async function initLifeMap(container, options = {}) {
  if (!container || !window.WebGLRenderingContext) return;
  const root = container.closest("[data-life-map]");
  if (!root) return;
  const getStore = typeof options.getStore === "function" ? options.getStore : () => null;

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

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, window.innerWidth < 720 ? 1.35 : 1.6),
  );
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  container.prepend(renderer.domElement);
  root.classList.add("is-3d");

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xcdeff8, 17, 43);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
  const target = new THREE.Vector3(0, 0.38, 0);
  let azimuth = 0.68;
  let polar = 0.8;
  let radius = 19.2;
  let userAdjustedView = false;
  let tourManualUntil = 0;

  const hemisphere = new THREE.HemisphereLight(0xfff7d8, 0x6aa98f, 2.25);
  scene.add(hemisphere);
  const key = new THREE.DirectionalLight(0xfff6df, 2.8);
  key.position.set(-5, 10, 7);
  scene.add(key);
  const fill = new THREE.PointLight(0x8feaff, 9.5, 26);
  fill.position.set(7, 6, 6);
  scene.add(fill);
  const warm = new THREE.PointLight(0xffa17a, 6.8, 19);
  warm.position.set(-7, 3, -2);
  scene.add(warm);
  const rim = new THREE.DirectionalLight(0x65dcff, 2.2);
  rim.position.set(8, 5, -9);
  scene.add(rim);

  const worldRoot = new THREE.Group();
  scene.add(worldRoot);
  const obstacles = addWorld(worldRoot, places);
  const planet = createPlanet(places);
  scene.add(planet.group);

  const walker = createWalker();
  worldRoot.add(walker.group);
  walker.group.userData.isAvatar = true;
  walker.group.traverse((object) => {
    object.userData.isAvatar = true;
  });
  const walkPath = [];
  let walkPhase = 0;
  let tourMode = false;
  let greetingUntil = 0;
  let talkingUntil = 0;
  let pointingUntil = 0;
  let greetingIndex = 0;

  const selectionRing = mesh(
    new THREE.RingGeometry(0.66, 0.86, 40),
    COLORS.coral,
    { transparent: true, opacity: 0.8, side: THREE.DoubleSide },
  );
  selectionRing.rotation.x = -Math.PI / 2;
  selectionRing.position.y = 0.15;
  selectionRing.visible = false;
  worldRoot.add(selectionRing);
  let viewMode = "planet";

  const labelsRoot = root.querySelector("[data-map-labels]");
  const card = root.querySelector("[data-map-card]");
  const cardIndex = root.querySelector("[data-map-place-index]");
  const cardTitle = root.querySelector("[data-map-place-title]");
  const cardSubtitle = root.querySelector("[data-map-place-subtitle]");
  const cardDescription = root.querySelector("[data-map-place-description]");
  const cardLink = root.querySelector("[data-map-place-link]");
  const collectionsRoot = root.querySelector("[data-map-place-collections]");
  const avatarSpeech = root.querySelector("[data-avatar-speech]");
  const avatarSpeechText = root.querySelector("[data-avatar-speech-text]");
  const avatarAction = root.querySelector("[data-avatar-action]");
  let collectionsRequest = 0;

  const labelEntries = places.map((place, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "map-label";
    button.dataset.zone = PLACE_ZONES[place.id] || "life";
    button.dataset.placeId = place.id;
    const indexLabel = document.createElement("span");
    indexLabel.className = "map-label__index";
    indexLabel.textContent = String(index + 1).padStart(2, "0");
    const nameLabel = document.createElement("span");
    nameLabel.className = "map-label__name";
    nameLabel.textContent = place.name;
    button.append(indexLabel, nameLabel);
    labelsRoot.append(button);
    button.addEventListener("click", () => selectPlace(place, index));
    return {
      place,
      button,
      localWorld: new THREE.Vector3(
        place.position.x,
        place.labelHeight,
        place.position.z,
      ),
      planetAnchor: planet.anchors.get(place.id),
    };
  });

  let selectedId = null;
  const GENERAL_GREETINGS = [
    "你好，我是阿衡。今天想先去哪里看看？",
    "欢迎来到我的小星球。拖动可以环绕，点地点就能走进去。",
    "最近在练吉他，也想去球场跑一跑。你今天过得怎么样？",
    "如果愿意，可以在交流区给我留一句话。",
  ];
  const PLACE_GREETINGS = {
    home: ["欢迎来到家里。这里最适合慢慢放松。", "家是重新整理生活节奏的地方。"],
    study: ["书房里放着最近在读的书，点开地点就能看到书架。", "今天想读一点什么？"],
    music: ["琴房里最近在循环几首歌，点开地点可以看歌单。", "弹得不完美也没关系，和弦会慢慢连起来。"],
    football: ["到球场了。先热身，再认真踢一场。", "喜欢足球，也喜欢那种只盯住下一脚球的感觉。"],
    company: ["公司是协作和解决问题的地方，节奏快，但也要保持清醒。", "这一站先不多聊工作，去别处走走？"],
    solitude: ["这里适合一个人待一会儿，不需要解释什么。", "安静不是无聊，是让思绪重新落回自己的位置。"],
  };

  function isAvatarObject(object) {
    let current = object;
    while (current) {
      if (current.userData?.isAvatar) return true;
      current = current.parent;
    }
    return false;
  }

  function greetWalker() {
    const messages = selectedId
      ? (PLACE_GREETINGS[selectedId] || GENERAL_GREETINGS)
      : GENERAL_GREETINGS;
    const message = messages[greetingIndex % messages.length];
    greetingIndex += 1;
    greetingUntil = performance.now() + 6200;
    talkingUntil = performance.now() + 2300;
    if (avatarSpeech && avatarSpeechText) {
      avatarSpeechText.textContent = message;
      avatarSpeech.hidden = false;
    }
    walkPath.length = 0;
    walker.group.rotation.y = azimuth;
    if (tourMode) {
      tourManualUntil = performance.now() + 6400;
      target.set(walker.group.position.x, 1.02, walker.group.position.z);
      radius = Math.min(radius, 4.35);
      polar = 1.03;
      updateCamera();
    } else {
      target.set(walker.group.position.x, 1.02, walker.group.position.z);
      polar = 1.0;
      radius = Math.min(radius, 5.4);
      userAdjustedView = true;
      updateCamera();
    }
  }

  function createCollectionGroup(label, items) {
    const section = document.createElement("section");
    section.className = "map-collection";
    const heading = document.createElement("h3");
    heading.textContent = label;
    section.append(heading);
    const list = document.createElement("div");
    list.className = "map-collection__list";
    for (const item of items) {
      const article = document.createElement("article");
      article.className = "map-collection__item";
      const title = document.createElement("strong");
      title.textContent = item.title;
      article.append(title);
      if (item.subtitle) {
        const subtitle = document.createElement("span");
        subtitle.textContent = item.subtitle;
        article.append(subtitle);
      }
      if (item.description) {
        const description = document.createElement("p");
        description.textContent = item.description;
        article.append(description);
      }
      if (item.link_url && /^https?:\/\//i.test(item.link_url)) {
        const link = document.createElement("a");
        link.href = item.link_url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "打开链接";
        article.append(link);
      }
      list.append(article);
    }
    section.append(list);
    return section;
  }

  async function renderPlaceCollections(place) {
    if (!collectionsRoot) return;
    const request = ++collectionsRequest;
    if (!["study", "music"].includes(place.id)) {
      collectionsRoot.hidden = true;
      collectionsRoot.replaceChildren();
      return;
    }
    collectionsRoot.hidden = false;
    const loading = document.createElement("p");
    loading.className = "map-collection__state";
    loading.textContent = "正在整理这个房间的内容…";
    collectionsRoot.replaceChildren(loading);
    try {
      const store = getStore();
      const items = store?.getPlaceItems
        ? await store.getPlaceItems(place.id)
        : [];
      if (request !== collectionsRequest || selectedId !== place.id) return;
      if (!items.length) {
        const empty = document.createElement("p");
        empty.className = "map-collection__state";
        empty.textContent = "这个房间还没有公开内容。";
        collectionsRoot.replaceChildren(empty);
        return;
      }
      const groups = new Map();
      for (const item of items) {
        if (!groups.has(item.kind)) groups.set(item.kind, []);
        groups.get(item.kind).push(item);
      }
      const labels = { book: "书架", song: "歌单", note: "手记" };
      const fragments = [];
      for (const [kind, groupItems] of groups) {
        fragments.push(createCollectionGroup(labels[kind] || "内容", groupItems));
      }
      collectionsRoot.replaceChildren(...fragments);
    } catch (error) {
      if (request !== collectionsRequest) return;
      const failed = document.createElement("p");
      failed.className = "map-collection__state";
      failed.textContent = "内容暂时无法读取，请稍后重试。";
      collectionsRoot.replaceChildren(failed);
      console.warn("地点内容读取失败", error);
    }
  }

  function selectPlace(place, index) {
    if (viewMode === "planet") {
      setViewMode("local", place);
    }
    selectedId = place.id;
    tourManualUntil = 0;
    cardIndex.textContent = `PLACE / ${String(index + 1).padStart(2, "0")}`;
    cardTitle.textContent = place.name;
    cardSubtitle.textContent = place.subtitle;
    cardDescription.textContent = place.description;
    cardLink.href = place.target || "#life";
    card.classList.add("is-visible");
    selectionRing.position.set(place.position.x, 0.16, place.position.z);
    selectionRing.visible = true;
    setWalkerDestination(place);
    if (avatarSpeech) avatarSpeech.hidden = true;
    renderPlaceCollections(place);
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
    collectionsRequest += 1;
    if (collectionsRoot) {
      collectionsRoot.hidden = true;
      collectionsRoot.replaceChildren();
    }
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

  function setViewMode(mode, focusPlace = null) {
    viewMode = mode;
    const isPlanet = mode === "planet";
    planet.group.visible = isPlanet;
    worldRoot.visible = !isPlanet;
    selectionRing.visible = !isPlanet && Boolean(selectedId);
    root.classList.toggle("is-planet-view", isPlanet);
    root.classList.toggle("is-local-view", !isPlanet);
    tourManualUntil = 0;
    if (isPlanet) {
      target.set(0, planet.baseY, 0);
      azimuth = 0.68;
      polar = 0.92;
      radius = container.clientWidth < 520 ? 22.6 : 21.3;
      userAdjustedView = false;
      hemisphere.intensity = 1.05;
      key.intensity = 2.45;
      fill.intensity = 2.2;
      warm.intensity = 3.4;
      rim.intensity = 2.2;
      if (avatarAction) avatarAction.hidden = true;
      if (avatarSpeech) avatarSpeech.hidden = true;
    } else {
      target.set(
        focusPlace?.position.x || 0,
        focusPlace ? 0.55 : 0.38,
        focusPlace?.position.z || 0,
      );
      azimuth = 0.68;
      polar = focusPlace ? 0.9 : 0.8;
      radius = focusPlace
        ? (container.clientWidth < 520 ? 13.2 : 12.2)
        : (container.clientWidth < 520 ? 20.4 : 19.2);
      userAdjustedView = Boolean(focusPlace);
      hemisphere.intensity = 2.25;
      key.intensity = 2.8;
      fill.intensity = 9.5;
      warm.intensity = 6.8;
      rim.intensity = 1.2;
      if (avatarAction) avatarAction.hidden = false;
    }
    updateCamera();
  }

  function lerpAngle(current, destination, amount) {
    const delta =
      THREE.MathUtils.euclideanModulo(destination - current + Math.PI, Math.PI * 2) -
      Math.PI;
    return current + delta * amount;
  }

  function setWalkerDestination(place) {
    const destination = place.walkPosition || place.position;
    const route = planWalkPath(
      { x: walker.group.position.x, z: walker.group.position.z },
      { x: destination.x, z: destination.z },
      obstacles,
    );
    walkPath.length = 0;
    for (const point of route) {
      walkPath.push(new THREE.Vector3(point.x, 0.04, point.z));
    }
    pointingUntil = performance.now() + 1250;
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
        const step = delta * 1.8;
        const nextX = walker.group.position.x + direction.x * step;
        const nextZ = walker.group.position.z + direction.z * step;
        if (isWalkBlocked(nextX, nextZ, obstacles)) {
          walkPath.length = 0;
        } else {
          walker.group.position.x = nextX;
          walker.group.position.z = nextZ;
        }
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
    walker.torso.scale.y = 1 + Math.sin(elapsed * 1.5) * 0.012;
    const now = performance.now();
    const blinkCycle = (elapsed + 0.8) % 4.6;
    const blinking = blinkCycle > 4.46 || (blinkCycle > 0.12 && blinkCycle < 0.22);
    for (const eye of walker.eyes) {
      eye.white.scale.y = blinking ? 0.06 : 0.72;
      eye.pupil.scale.y = blinking ? 0.08 : 1;
    }
    const talking = now < talkingUntil;
    walker.mouth.scale.y = talking
      ? 0.72 + Math.abs(Math.sin(now * 0.021)) * 0.9
      : 1;
    walker.mouth.position.y = -0.085 + (talking ? Math.sin(now * 0.018) * 0.005 : 0);
    const greeting = now < greetingUntil;
    walker.brows.forEach((brow) => {
      brow.position.y = greeting ? brow.userData.baseY + 0.014 : brow.userData.baseY;
    });
    if (greeting) {
      walker.rightArm.rotation.z = 1.34 - Math.sin(now * 0.013) * 0.24;
      walker.rightArm.rotation.x = -0.24;
      walker.headGroup.rotation.y = Math.sin(elapsed * 3.2) * 0.08;
      walker.headGroup.rotation.x = Math.sin(elapsed * 2.6) * 0.025;
    } else if (now < pointingUntil) {
      walker.rightArm.rotation.x = -1.12;
      walker.rightArm.rotation.z = 0.16;
      walker.headGroup.rotation.x = -0.04;
    } else if (avatarSpeech && !avatarSpeech.hidden) {
      avatarSpeech.hidden = true;
      walker.headGroup.rotation.x = 0;
    } else {
      walker.headGroup.rotation.x = 0;
    }
  }

  function resize() {
    const { width, height } = container.getBoundingClientRect();
    const safeWidth = Math.max(1, width);
    const safeHeight = Math.max(1, height);
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, safeWidth < 720 ? 1.35 : 1.6),
    );
    renderer.setSize(safeWidth, safeHeight, false);
    camera.aspect = safeWidth / safeHeight;
    camera.updateProjectionMatrix();
    if (!userAdjustedView) {
      radius =
        viewMode === "planet"
          ? (safeWidth < 520 ? 22.6 : 21.3)
          : (safeWidth < 520 ? 20.4 : 19.2);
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
    if (tourMode) tourManualUntil = performance.now() + 3200;
    azimuth -= dx * 0.006;
    polar = THREE.MathUtils.clamp(polar - dy * 0.004, tourMode ? 0.82 : 0.56, 1.28);
    updateCamera();
  });

  renderer.domElement.addEventListener("pointerup", (event) => {
    dragging = false;
    if (moved > 7) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hitRoots = viewMode === "planet" ? [planet.group] : [worldRoot];
    const hits = raycaster.intersectObjects(hitRoots, true);
    for (const hit of hits) {
      if (isAvatarObject(hit.object)) {
        greetWalker();
        return;
      }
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
      if (tourMode) tourManualUntil = performance.now() + 3200;
      radius = THREE.MathUtils.clamp(
        radius + event.deltaY * 0.012,
        tourMode ? 5.4 : viewMode === "planet" ? 14 : 11.5,
        tourMode ? 12 : viewMode === "planet" ? 28 : 25,
      );
      updateCamera();
    },
    { passive: false },
  );

  root.querySelector("[data-map-zoom-in]").addEventListener("click", () => {
    userAdjustedView = true;
    if (tourMode) tourManualUntil = performance.now() + 3200;
    radius = Math.max(
      tourMode ? 5.4 : viewMode === "planet" ? 14 : 11.5,
      radius - 1.8,
    );
    updateCamera();
  });
  root.querySelector("[data-map-zoom-out]").addEventListener("click", () => {
    userAdjustedView = true;
    if (tourMode) tourManualUntil = performance.now() + 3200;
    radius = Math.min(
      tourMode ? 12 : viewMode === "planet" ? 28 : 25,
      radius + 1.8,
    );
    updateCamera();
  });
  root.querySelector("[data-map-reset]").addEventListener("click", () => {
    if (tourMode) exitTourMode();
    card.classList.remove("is-visible");
    selectionRing.visible = false;
    selectedId = null;
    labelEntries.forEach((entry) => entry.button.classList.remove("is-active"));
    setViewMode("planet");
  });

  const enterTourButton = root.querySelector("[data-map-tour]");
  const exitTourButton = root.querySelector("[data-map-exit]");

  function enterTourMode() {
    if (viewMode === "planet") setViewMode("local");
    tourMode = true;
    root.classList.add("is-touring");
    document.body.classList.add("map-tour-open");
    enterTourButton.hidden = true;
    exitTourButton.hidden = false;
    target.set(walker.group.position.x, 0.7, walker.group.position.z);
    azimuth = walker.group.rotation.y + Math.PI;
    radius = container.clientWidth < 520 ? 8.1 : 7.5;
    polar = 1.16;
    tourManualUntil = 0;
    userAdjustedView = true;
    updateCamera();
    window.setTimeout(greetWalker, 420);
  }

  function exitTourMode() {
    tourMode = false;
    root.classList.remove("is-touring");
    document.body.classList.remove("map-tour-open");
    enterTourButton.hidden = false;
    exitTourButton.hidden = true;
    setViewMode("local");
  }

  enterTourButton.addEventListener("click", enterTourMode);
  exitTourButton.addEventListener("click", exitTourMode);
  if (avatarAction) avatarAction.addEventListener("click", greetWalker);
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && tourMode) exitTourMode();
  });

  const projected = new THREE.Vector3();
  const labelWorld = new THREE.Vector3();
  const planetCenter = new THREE.Vector3();
  const cameraDirection = new THREE.Vector3();
  const avatarSpeechAnchor = new THREE.Vector3();
  function updateLabels() {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (viewMode === "planet") planet.group.getWorldPosition(planetCenter);
    labelEntries.forEach((entry) => {
      let visible;
      if (viewMode === "planet" && entry.planetAnchor) {
        entry.planetAnchor.getWorldPosition(labelWorld);
        cameraDirection.copy(camera.position).sub(labelWorld);
        labelWorld.subVectors(labelWorld, planetCenter);
        visible = labelWorld.dot(cameraDirection) > 0;
      } else {
        labelWorld.copy(entry.localWorld);
        visible = true;
      }
      if (viewMode === "planet" && entry.planetAnchor) {
        entry.planetAnchor.getWorldPosition(labelWorld);
      }
      projected.copy(labelWorld).project(camera);
      visible = visible && projected.z < 1;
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
    if (avatarSpeech && !avatarSpeech.hidden && viewMode !== "planet") {
      walker.headGroup.getWorldPosition(avatarSpeechAnchor);
      avatarSpeechAnchor.y += 0.42;
      projected.copy(avatarSpeechAnchor).project(camera);
      const speechVisible = projected.z < 1;
      avatarSpeech.style.opacity = speechVisible ? "1" : "0";
      avatarSpeech.style.left = `${(projected.x * 0.5 + 0.5) * width}px`;
      avatarSpeech.style.top = `${(-projected.y * 0.5 + 0.5) * height}px`;
    }
  }

  let frame = 0;
  let labelTick = 0;
  let visible = true;
  let elapsed = 0;
  const clock = new THREE.Clock();
  const tourLookAhead = new THREE.Vector3();
  function render() {
    frame = window.requestAnimationFrame(render);
    if (!visible) return;
    const delta = Math.min(clock.getDelta(), 0.05);
    elapsed += delta;
    fill.position.x = 7 + Math.sin(elapsed * 0.3) * 0.5;
    updateWalker(delta, elapsed);
    if (viewMode === "planet") {
      if (!dragging && !userAdjustedView) planet.group.rotation.y += delta * 0.055;
      planet.group.position.y = planet.baseY + Math.sin(elapsed * 0.72) * 0.055;
    }
    if (tourMode) {
      const heading = walker.group.rotation.y;
      if (performance.now() > tourManualUntil) {
        azimuth = lerpAngle(azimuth, heading + Math.PI, 0.045);
      }
      tourLookAhead.set(
        walker.group.position.x + Math.sin(heading) * 1.35,
        0.72,
        walker.group.position.z + Math.cos(heading) * 1.35,
      );
      target.lerp(tourLookAhead, 0.075);
      updateCamera();
    }
    renderer.render(scene, camera);
    labelTick += 1;
    if (labelTick % 2 === 0) updateLabels();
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
  setViewMode("planet");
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
