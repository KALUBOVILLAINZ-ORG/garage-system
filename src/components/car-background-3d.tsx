'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import styles from './car-background-3d.module.css';

/** Real 3D car background (Three.js), fixed behind every section.
 *
 * The car is a licensed 3D model (see docs/ASSETS.md), optimized to
 * a meshopt-compressed GLB and served only as part of this site
 * experience. It loads lazily after idle so it never blocks first
 * paint or the brand loader, then fades in over the clean gradient.
 * Slow sway + scroll parallax camera, idle headlight/ring glow.
 *
 * Mobile gets a lower pixel ratio and fewer particles; the loop
 * pauses when the tab is hidden; reduced motion renders one static
 * frame; if WebGL or the model fails, the gradient + ring fallback
 * stays. Decorative only: aria-hidden, pointer-events none, calmer
 * on staff/login. */
export function CarBackground3D() {
  const mountRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const calm = pathname?.startsWith('/staff') || pathname === '/login';
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let disposed = false;
    let cleanup: (() => void) | undefined;
    let idleId = 0;
    let timeoutId = 0;

    const start = () => {
      if (disposed) return;
      Promise.all([
        import('three'),
        import('three/addons/loaders/GLTFLoader.js'),
        import('three/addons/libs/meshopt_decoder.module.js'),
      ]).then(([THREE, gltf, meshopt]) => {
        if (disposed || !mountRef.current) return;
        try {
          cleanup = buildScene(THREE, gltf.GLTFLoader, meshopt.MeshoptDecoder, mountRef.current);
        } catch {
          setFailed(true);
        }
      }).catch(() => setFailed(true));
    };
    // Lazy: wait for idle so the model never affects page loading.
    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(start, { timeout: 2500 });
    } else {
      timeoutId = window.setTimeout(start, 600);
    }

    return () => {
      disposed = true;
      if (idleId) window.cancelIdleCallback(idleId);
      if (timeoutId) window.clearTimeout(timeoutId);
      cleanup?.();
    };
  }, []);

  return (
    <div className={`${styles.wrap} ${calm ? styles.calm : ''}`} aria-hidden="true">
      <div className={styles.gradient} />
      <div className={styles.glow} />
      {!failed ? <div ref={mountRef} className={styles.canvasMount} /> : null}
      <div className={styles.vignette} />
    </div>
  );
}

/** Fetches encrypted model chunks and decrypts them in memory.
 * The decryption key is split and masked in this bundle; that is
 * obfuscation, not secrecy — see docs/ASSETS.md residual risk. */
async function fetchProtectedModel(): Promise<ArrayBuffer> {
  const tokenRes = await fetch('/api/model-token', { credentials: 'same-origin' });
  if (!tokenRes.ok) throw new Error('model token denied');
  const { token, chunks } = (await tokenRes.json()) as {
    token: string;
    chunks: { iv: string; bytes: number }[];
  };
  const mask = Uint8Array.from(atob('jhGBnPf8wQVPJL0CWDnx6tm2G4oUkz9xkNp1/fzWDR8='), (c) => c.charCodeAt(0));
  const parts = ['O860X6QjGYk=', 'yZniF/FBl8s=', 'tKQjIKl7AKM=', 'cFQTjKT1u/A='];
  const keyBytes = new Uint8Array(32);
  parts.forEach((part, i) => {
    const bytes = Uint8Array.from(atob(part), (c) => c.charCodeAt(0));
    bytes.forEach((b, j) => { keyBytes[i * 8 + j] = b ^ mask[i * 8 + j]; });
  });
  const key = await crypto.subtle.importKey('raw', keyBytes, 'AES-GCM', false, ['decrypt']);
  keyBytes.fill(0);
  const plain: Uint8Array[] = [];
  let total = 0;
  for (let i = 0; i < chunks.length; i++) {
    const res = await fetch(`/api/model-chunk/${i}?t=${encodeURIComponent(token)}`, {
      credentials: 'same-origin',
    });
    if (!res.ok) throw new Error('model chunk denied');
    const encrypted = new Uint8Array(await res.arrayBuffer());
    const iv = Uint8Array.from(atob(chunks[i].iv), (c) => c.charCodeAt(0));
    const decrypted = new Uint8Array(
      await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, encrypted),
    );
    encrypted.fill(0);
    plain.push(decrypted);
    total += decrypted.length;
  }
  const buffer = new Uint8Array(total);
  let offset = 0;
  for (const part of plain) {
    buffer.set(part, offset);
    part.fill(0);
    offset += part.length;
  }
  return buffer.buffer;
}

type Three = typeof import('three');
type GLTFLoaderCtor = typeof import('three/addons/loaders/GLTFLoader.js').GLTFLoader;
type MeshoptDecoderType = typeof import('three/addons/libs/meshopt_decoder.module.js').MeshoptDecoder;

function buildScene(
  THREE: Three,
  GLTFLoader: GLTFLoaderCtor,
  MeshoptDecoder: MeshoptDecoderType,
  mount: HTMLDivElement,
): () => void {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  const isSmall = () => window.innerWidth < 720;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmall() ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
  renderer.domElement.addEventListener('dragstart', (e) => e.preventDefault());
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x0d1522, 12, 26);
  // Procedural studio environment: emissive light strips baked to a
  // PMREM so paint/glass/chrome pick up long soft reflections.
  {
    const env = new THREE.Scene();
    env.background = new THREE.Color(0x0a1220);
    const strip = (w: number, h: number, x: number, y: number, z: number, ry: number, c: number, i: number) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide }),
      );
      m.position.set(x, y, z);
      m.rotation.y = ry;
      env.add(m);
    };
    strip(14, 1.1, 0, 6, 0, 0, 0xdceeff, 5);
    strip(10, 0.55, -7, 3, -3, Math.PI / 3, 0x7fb6e8, 3.2);
    strip(10, 0.55, 7, 2.4, 3, -Math.PI / 3, 0xbfd9f2, 2.6);
    strip(12, 0.35, 0, 1.2, -8, 0, 0x3f8fd2, 2.2);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(env, 0.04).texture;
    pmrem.dispose();
  }
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);

  scene.add(new THREE.HemisphereLight(0xbcd7f2, 0x0a1018, 1.15));
  const key = new THREE.DirectionalLight(0xeaf4ff, 2.9);
  key.position.set(5, 7, 6);
  scene.add(key);
  const rim = new THREE.PointLight(0x3f8fd2, 60, 30);
  rim.position.set(-6, 3.2, -5);
  scene.add(rim);
  const under = new THREE.PointLight(0x2b6ea8, 6, 10);
  under.position.set(0, 0.4, 4.6);
  scene.add(under);

  // ---- car model (licensed asset, optimized GLB) ----------------
  const car = new THREE.Group();
  scene.add(car);
  const fadeMaterials: InstanceType<typeof THREE.MeshStandardMaterial>[] = [];
  let headlightMat: InstanceType<typeof THREE.MeshStandardMaterial> | undefined;
  let modelReadyAt = 0;
  let disposed = false;
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  // Protected delivery: no model URL exists. Encrypted chunks are
  // fetched with a short-lived signed token, decrypted in memory and
  // parsed directly; buffers are zeroed after parse. See
  // docs/ASSETS.md for the honest residual-risk note.
  fetchProtectedModel()
    .then((buffer) => loader.parseAsync(buffer, ''))
    .then((gltf) => {
      if (disposed) return;
      const model = gltf.scene;
      // Centre the model (source bbox z: -3.58..0.30, y: 0..1.13)
      // and orient its length along X, nose toward +X.
      model.position.z = 1.64;
      const orient = new THREE.Group();
      orient.rotation.y = Math.PI / 2;
      orient.add(model);
      model.traverse((obj) => {
        const mesh = obj as InstanceType<typeof THREE.Mesh>;
        if (!mesh.isMesh) return;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const mat of mats) {
          const std = mat as InstanceType<typeof THREE.MeshStandardMaterial>;
          if (std.isMeshStandardMaterial) {
            std.envMapIntensity = 1.25;
            if (!reduced) {
              std.transparent = true;
              std.opacity = 0;
              if (!fadeMaterials.includes(std)) fadeMaterials.push(std);
            }
            if (std.name === 'Headlights') headlightMat = std;
          }
        }
      });
      car.add(orient);
      modelReadyAt = performance.now();
      if (reduced) render(0);
    })
    .catch(() => {
      // Model failed: gradient + ground ring fallback stays.
    });

  // ---- ground: grid, disc, light ring, contact shadow ----------
  const ground = new THREE.Group();
  const grid = new THREE.GridHelper(26, 52, 0x2c5a86, 0x1a3350);
  (grid.material as InstanceType<typeof THREE.LineBasicMaterial>).transparent = true;
  (grid.material as InstanceType<typeof THREE.LineBasicMaterial>).opacity = 0.32;
  ground.add(grid);
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(3.55, 48),
    new THREE.MeshStandardMaterial({ color: 0x0d1a2c, metalness: 0.92, roughness: 0.18, envMapIntensity: 0.55, transparent: true, opacity: 0.46 }),
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.005;
  ground.add(disc);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x4d94cc, transparent: true, opacity: 0.5 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.95, 0.014, 8, 90), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.02;
  ground.add(ring);
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = shadowCanvas.height = 256;
  const sctx = shadowCanvas.getContext('2d');
  if (sctx) {
    const grad = sctx.createRadialGradient(128, 128, 8, 128, 128, 128);
    grad.addColorStop(0, 'rgba(0,0,0,0.62)');
    grad.addColorStop(0.65, 'rgba(0,0,0,0.34)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 256, 256);
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(6.4, 3.1),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.012;
    ground.add(shadow);
  }
  ground.position.y = -0.02;
  scene.add(ground);

  // ---- floating dust --------------------------------------------
  const dustCount = isSmall() ? 90 : 220;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 16;
    dustPos[i * 3 + 1] = Math.random() * 4.6;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 10 - 1;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    color: 0x8fc0e8, size: 0.028, transparent: true, opacity: 0.34, depthWrite: false,
  }));
  scene.add(dust);

  // ---- framing / resize -----------------------------------------
  const frame = () => {
    const w = mount.clientWidth || window.innerWidth;
    const h = mount.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmall() ? 1.5 : 2));
    renderer.setSize(w, h);
    camera.aspect = w / h;
    if (camera.aspect < 0.85) {
      camera.position.set(5.6, 2.6, 9.8);
      car.position.set(0, -1.52, 0);
      ground.position.set(0, -1.54, 0);
      car.scale.setScalar(0.78);
    } else {
      camera.position.set(6.0, 1.95, 9.4);
      car.position.set(1.75, -0.78, 0);
      ground.position.set(1.75, -0.8, 0);
      car.scale.setScalar(1.02);
    }
    camera.lookAt(0.35, 0.35, 0);
    camera.updateProjectionMatrix();
  };
  frame();

  let scrollSmooth = 0;
  const render = (t: number) => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    scrollSmooth += (progress - scrollSmooth) * 0.06;
    const sway = reduced ? 0 : Math.sin(t * 0.00016) * 0.13;
    car.rotation.y = -0.2 + sway + scrollSmooth * 0.62;
    car.position.y += ((camera.aspect < 0.85 ? -1.52 : -0.78) + (reduced ? 0 : Math.sin(t * 0.0009) * 0.018) - car.position.y) * 0.08;
    ground.rotation.y = scrollSmooth * 0.35;
    dust.rotation.y = reduced ? 0 : t * 0.000012;
    const pulse = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(t * 0.0016);
    if (headlightMat) headlightMat.emissiveIntensity = 0.9 + pulse * 0.9;
    ringMat.opacity = 0.34 + pulse * 0.3;
    if (modelReadyAt && fadeMaterials.length) {
      const fade = Math.min(1, (performance.now() - modelReadyAt) / 1100);
      for (const mat of fadeMaterials) mat.opacity = fade;
      if (fade >= 1) {
        for (const mat of fadeMaterials) mat.transparent = false;
        fadeMaterials.length = 0;
      }
    }
    camera.position.y = (camera.aspect < 0.85 ? 2.6 : 2.3) + scrollSmooth * 0.9;
    camera.lookAt(0.35, 0.35, 0);
    renderer.render(scene, camera);
  };

  let raf = 0;
  let running = false;
  const loop = (t: number) => {
    if (!running) return;
    render(t);
    raf = requestAnimationFrame(loop);
  };
  const start = () => {
    if (running || reduced) return;
    running = true;
    raf = requestAnimationFrame(loop);
  };
  const stop = () => {
    running = false;
    cancelAnimationFrame(raf);
  };
  const onVisibility = () => {
    if (document.hidden) stop();
    else start();
  };
  const onResize = () => {
    frame();
    if (reduced) render(0);
  };
  window.addEventListener('resize', onResize, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  if (reduced) render(0);
  else start();

  return () => {
    disposed = true;
    stop();
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVisibility);
    scene.traverse((obj) => {
      const mesh = obj as InstanceType<typeof THREE.Mesh>;
      mesh.geometry?.dispose?.();
      const mat = mesh.material as { dispose?: () => void; map?: { dispose?: () => void } } | undefined;
      mat?.map?.dispose?.();
      mat?.dispose?.();
    });
    renderer.dispose();
    renderer.domElement.remove();
  };
}
