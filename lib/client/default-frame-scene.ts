import type * as THREE_NS from "three";

type Three = typeof THREE_NS;

interface CurveKey {
  t: number;
  v: number;
  out: number;
  c0: number;
  c1: number;
}

interface SceneNode {
  id: number;
  path: string;
  name: string;
  parent: number;
  active: boolean;
  children: number[];
  pos?: [number, number, number];
  quat?: [number, number, number, number];
  scale?: [number, number, number];
  size?: [number, number];
  anchored?: [number, number];
  image?: string;
  mesh?: string;
  materials?: string[];
}

interface MeshData {
  positions: number[][];
  uvs: number[][];
  indices: number[];
  groups: Array<{ name: string; start: number; count: number }>;
}

interface SceneData {
  nodes: SceneNode[];
  tracks: Record<
    string,
    {
      position?: CurveKey[][];
      euler?: CurveKey[][];
      anchoredX?: CurveKey[][];
      anchoredY?: CurveKey[][];
    }
  >;
  face: Array<{ t: number; face: string }>;
  sprite_sizes: Record<string, { w: number; h: number }>;
}

const CLIP_LENGTH = 10;

const MESH_TEXTURE: Record<string, string> = {
  cube: "tex_object",
  star: "tex_object",
  slide_a: "tex_slide_a",
  slide_b: "tex_slide_b",
  padkun: "tex_padkun",
  gyunyubin: "tex_gyunyubin",
};

function nextInSlope(prev: CurveKey, next: CurveKey): number {
  if (prev.c0 === 0 && prev.c1 === 0 && prev.out === 0) return Number.POSITIVE_INFINITY;
  const dx = Math.max(next.t - prev.t, 0.0001);
  const dy = next.v - prev.v;
  const length = 1 / (dx * dx);
  const d1 = prev.out * dx;
  const d2 = dy + dy + dy - d1 - d1 - prev.c1 / length;
  return d2 / dx;
}

export function evaluateCurve(keys: CurveKey[] | undefined, time: number): number {
  if (!keys || keys.length === 0) return 0;
  if (time <= keys[0].t) return keys[0].v;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (time <= b.t) {
      const m0 = a.out;
      const m1 = nextInSlope(a, b);
      if (!Number.isFinite(m1)) return a.v;
      const dt = b.t - a.t;
      if (dt <= 0) return b.v;
      const s = (time - a.t) / dt;
      const s2 = s * s;
      const s3 = s2 * s;
      const h00 = 2 * s3 - 3 * s2 + 1;
      const h10 = s3 - 2 * s2 + s;
      const h01 = -2 * s3 + 3 * s2;
      const h11 = s3 - s2;
      return h00 * a.v + h10 * dt * m0 + h01 * b.v + h11 * dt * m1;
    }
  }
  return keys[keys.length - 1].v;
}

function faceAt(keys: Array<{ t: number; face: string }>, time: number): string {
  let face = "padkun_face_00";
  for (const key of keys) {
    if (key.t <= time) face = key.face;
    else break;
  }
  return face;
}

function makeGeometry(THREE: Three, data: MeshData): THREE_NS.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(data.positions.flat(), 3),
  );
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(data.uvs.flat(), 2));
  geometry.setIndex(data.indices);
  geometry.computeVertexNormals();
  return geometry;
}

export interface DefaultFrameController {
  render(time: number): void;
  resize(width: number, height: number): void;
  dispose(): void;
}

export async function createDefaultFrameScene(
  canvas: HTMLCanvasElement,
  onReady: () => void,
): Promise<DefaultFrameController> {
  const THREE = await import("three");
  const loader = new THREE.TextureLoader();

  const sceneData: SceneData = await fetch("/default-frame/scene.json").then((r) => r.json());
  const textureKeys = Object.keys(sceneData.sprite_sizes);
  const [textures, meshEntries] = await Promise.all([
    Promise.all(
      textureKeys.map(async (key) => {
        const texture = await loader.loadAsync(`/default-frame/textures/${key}.webp`);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.minFilter = THREE.LinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.generateMipmaps = false;
        return [key, texture] as const;
      }),
    ),
    Promise.all(
      ["cube", "star", "slide_a", "slide_b", "padkun", "gyunyubin"].map(async (key) => {
        const data: MeshData = await fetch(`/default-frame/meshes/${key}.json`).then((r) =>
          r.json(),
        );
        return [key, data] as const;
      }),
    ),
  ]);
  const textureMap = new Map(textures);
  const meshMap = new Map(meshEntries);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    premultipliedAlpha: false,
    preserveDrawingBuffer: true,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-540, 540, 226, -226, 1, 4000);
  camera.position.set(0, 0, 1000);
  camera.lookAt(0, 0, 0);

  const objects: THREE_NS.Object3D[] = new Array(sceneData.nodes.length);
  const faceMaterials: Array<{ material: THREE_NS.MeshBasicMaterial; base: string }> = [];
  const geometries: THREE_NS.BufferGeometry[] = [];
  const materials: THREE_NS.Material[] = [];

  for (const node of sceneData.nodes) {
    const group = new THREE.Object3D();
    const pos = node.pos ?? [0, 0, 0];
    const quat = node.quat ?? [0, 0, 0, 1];
    const scale = node.scale ?? [1, 1, 1];
    group.position.set(pos[0], pos[1], -pos[2]);
    group.quaternion.set(quat[0], quat[1], quat[2], quat[3]).normalize();
    group.scale.set(scale[0], scale[1], scale[2]);
    group.visible = node.active;
    objects[node.id] = group;

    if (node.image) {
      const size = node.size ?? [100, 100];
      const geometry = new THREE.PlaneGeometry(size[0], size[1]);
      const material = new THREE.MeshBasicMaterial({
        map: textureMap.get(node.image) ?? null,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      });
      geometries.push(geometry);
      materials.push(material);
      const mesh = new THREE.Mesh(geometry, material);
      if (node.name === "padkun_face") {
        faceMaterials.push({ material, base: node.image });
      }
      group.add(mesh);
    }

    if (node.mesh) {
      const data = meshMap.get(node.mesh);
      if (data) {
        const geometry = makeGeometry(THREE, data);
        geometries.push(geometry);
        if (node.mesh === "padkun" && data.groups.length >= 2) {
          const bodyMat = new THREE.MeshBasicMaterial({
            map: textureMap.get("tex_padkun") ?? null,
            side: THREE.DoubleSide,
            toneMapped: false,
          });
          const ledMat = new THREE.MeshBasicMaterial({
            color: 0x00f0e8,
            side: THREE.DoubleSide,
            toneMapped: false,
          });
          materials.push(bodyMat, ledMat);
          data.groups.forEach((g, index) => {
            geometry.addGroup(g.start, g.count, index === 0 ? 0 : 1);
          });
          group.add(new THREE.Mesh(geometry, [bodyMat, ledMat]));
        } else {
          const texKey = MESH_TEXTURE[node.mesh];
          const material = new THREE.MeshBasicMaterial({
            map: texKey ? textureMap.get(texKey) ?? null : null,
            side: THREE.DoubleSide,
            toneMapped: false,
          });
          materials.push(material);
          group.add(new THREE.Mesh(geometry, material));
        }
      }
    }
  }

  for (const node of sceneData.nodes) {
    if (node.parent >= 0 && objects[node.parent]) {
      objects[node.parent].add(objects[node.id]);
    } else {
      scene.add(objects[node.id]);
    }
  }

  const tracked = Object.entries(sceneData.tracks).map(([id, track]) => ({
    node: sceneData.nodes[Number(id)],
    obj: objects[Number(id)],
    track,
  }));

  const tmpEuler = new THREE.Euler();
  const tmpQuat = new THREE.Quaternion();

  function applyTime(time: number) {
    const t = ((time % CLIP_LENGTH) + CLIP_LENGTH) % CLIP_LENGTH;
    for (const { node, obj, track } of tracked) {
      const basePos = node.pos ?? [0, 0, 0];
      const anchored = node.anchored ?? [basePos[0], basePos[1]];
      let x = basePos[0];
      let y = basePos[1];
      let z = basePos[2];

      if (track.position?.length === 3) {
        x = evaluateCurve(track.position[0], t);
        y = evaluateCurve(track.position[1], t);
        z = evaluateCurve(track.position[2], t);
      }
      if (track.anchoredX?.[0]) {
        x = basePos[0] + (evaluateCurve(track.anchoredX[0], t) - anchored[0]);
      }
      if (track.anchoredY?.[0]) {
        y = basePos[1] + (evaluateCurve(track.anchoredY[0], t) - anchored[1]);
      }
      obj.position.set(x, y, -z);

      if (track.euler?.length === 3) {
        const ex = evaluateCurve(track.euler[0], t);
        const ey = evaluateCurve(track.euler[1], t);
        const ez = evaluateCurve(track.euler[2], t);
        tmpEuler.set(
          THREE.MathUtils.degToRad(ex),
          THREE.MathUtils.degToRad(ey),
          THREE.MathUtils.degToRad(ez),
          "ZYX",
        );
        tmpQuat.setFromEuler(tmpEuler);
        obj.quaternion.set(tmpQuat.x, tmpQuat.y, tmpQuat.z, tmpQuat.w).normalize();
      }
    }
    const face = faceAt(sceneData.face, t);
    for (const entry of faceMaterials) {
      const next = textureMap.get(face);
      if (next && entry.material.map !== next) {
        entry.material.map = next;
        entry.material.needsUpdate = true;
      }
    }
  }

  let width = canvas.width || 1080;
  let height = canvas.height || 452;
  function resize(w: number, h: number) {
    width = Math.max(1, Math.round(w));
    height = Math.max(1, Math.round(h));
    renderer.setSize(width, height, false);
    camera.updateProjectionMatrix();
  }

  applyTime(0);
  resize(width, height);
  renderer.render(scene, camera);
  onReady();

  return {
    render(time: number) {
      applyTime(time);
      renderer.render(scene, camera);
    },
    resize,
    dispose() {
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) material.dispose();
      for (const texture of textureMap.values()) texture.dispose();
      renderer.dispose();
    },
  };
}
