'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import styles from './car-background-3d.module.css';

/** Real 3D car background (Three.js), fixed behind every section.
 *
 * A low-poly coupe built from geometry: extruded body profile with
 * real wheel-arch cutouts, glass cabin, torus tyres with spoked
 * rims, glowing headlights/taillight, mirrors, spoiler, ground
 * grid with a soft contact shadow and a light ring. Blue metallic
 * paint, rim lighting and fog for depth. Slow sway + scroll
 * parallax camera, idle headlight/ring glow pulse.
 *
 * Three.js is loaded in its own chunk after mount so it never
 * blocks first paint or the loader. Mobile gets a lower pixel
 * ratio and fewer particles; the loop pauses when the tab is
 * hidden; reduced motion renders one static frame; if WebGL is
 * unavailable the clean gradient fallback stays. Decorative only:
 * aria-hidden, pointer-events none, calmer on staff/login. */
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

    import('three').then((THREE) => {
      if (disposed || !mountRef.current) return;
      try {
        cleanup = buildScene(THREE, mountRef.current);
      } catch {
        setFailed(true);
      }
    }).catch(() => setFailed(true));

    return () => {
      disposed = true;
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

type Three = typeof import('three');

function buildScene(THREE: Three, mount: HTMLDivElement): () => void {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  const isSmall = () => window.innerWidth < 720;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmall() ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x0d1522, 10, 24);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);

  // ---- lights -------------------------------------------------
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

  // ---- materials ----------------------------------------------
  const paint = new THREE.MeshPhysicalMaterial({
    color: 0x2a6396, metalness: 0.85, roughness: 0.27,
    clearcoat: 0.85, clearcoatRoughness: 0.22,
  });
  const paintDark = new THREE.MeshPhysicalMaterial({
    color: 0x14324f, metalness: 0.8, roughness: 0.35, clearcoat: 0.6,
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x132e4a, metalness: 0.9, roughness: 0.08,
    clearcoat: 1, transparent: true, opacity: 0.94,
  });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xa9c4dc, metalness: 1, roughness: 0.22 });
  const tyre = new THREE.MeshStandardMaterial({ color: 0x0b0f14, metalness: 0.2, roughness: 0.92 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x0d1622, metalness: 0.6, roughness: 0.5 });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xdff1ff, emissive: 0xbfe2ff, emissiveIntensity: 2.2, roughness: 0.2,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0x5a0f14, emissive: 0xd92b35, emissiveIntensity: 1.5, roughness: 0.3,
  });
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x9fc3e8, transparent: true, opacity: 0.16 });

  const car = new THREE.Group();

  // ---- body: extruded coupe profile with wheel-arch cutouts ---
  const profile = new THREE.Shape();
  profile.moveTo(-2.32, 0.34);
  profile.lineTo(-2.38, 0.68);
  profile.quadraticCurveTo(-2.38, 0.88, -2.12, 0.94);
  profile.lineTo(-1.15, 1.0);
  profile.lineTo(1.05, 0.98);
  profile.quadraticCurveTo(1.85, 0.94, 2.22, 0.76);
  profile.quadraticCurveTo(2.42, 0.64, 2.4, 0.48);
  profile.lineTo(2.34, 0.34);
  profile.lineTo(-2.32, 0.34);
  for (const wx of [-1.45, 1.45]) {
    const arch = new THREE.Path();
    arch.absarc(wx, 0.36, 0.44, 0, Math.PI * 2, true);
    profile.holes.push(arch);
  }
  const bodyGeo = new THREE.ExtrudeGeometry(profile, {
    depth: 1.58, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.14,
    bevelSegments: 4, curveSegments: 24,
  });
  bodyGeo.translate(0, 0, -0.79);
  const body = new THREE.Mesh(bodyGeo, paint);
  car.add(body);
  car.add(new THREE.LineSegments(new THREE.EdgesGeometry(bodyGeo, 28), edgeMat));

  // ---- cabin / glasshouse --------------------------------------
  const cabinProfile = new THREE.Shape();
  cabinProfile.moveTo(-1.28, 0.96);
  cabinProfile.quadraticCurveTo(-0.95, 1.28, -0.45, 1.36);
  cabinProfile.lineTo(0.28, 1.37);
  cabinProfile.quadraticCurveTo(0.85, 1.3, 1.22, 0.98);
  cabinProfile.lineTo(-1.28, 0.96);
  const cabinGeo = new THREE.ExtrudeGeometry(cabinProfile, {
    depth: 1.16, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1,
    bevelSegments: 4, curveSegments: 24,
  });
  cabinGeo.translate(0, 0, -0.58);
  car.add(new THREE.Mesh(cabinGeo, glass));
  car.add(new THREE.LineSegments(new THREE.EdgesGeometry(cabinGeo, 28), edgeMat));
  // B-pillar + roof spine
  const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.42, 1.28), paintDark);
  pillar.position.set(0.02, 1.15, 0);
  car.add(pillar);

  // ---- details --------------------------------------------------
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.14, 1.86), trim);
  skirt.position.set(0, 0.3, 0);
  car.add(skirt);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 1.15), trim);
  grille.position.set(2.38, 0.5, 0);
  car.add(grille);
  const spoiler = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.045, 1.6), paintDark);
  spoiler.position.set(-2.28, 1.06, 0);
  spoiler.rotation.z = 0.1;
  car.add(spoiler);
  for (const side of [-1, 1]) {
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.1), paintDark);
    stalk.position.set(0.98, 1.08, side * 0.86);
    car.add(stalk);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.13, 0.2), paint);
    mirror.position.set(0.94, 1.13, side * 0.97);
    car.add(mirror);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 20, 14), headlightMat);
    head.scale.set(1.7, 0.62, 2.1);
    head.position.set(2.3, 0.7, side * 0.56);
    car.add(head);
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 16), chrome);
    exhaust.rotation.z = Math.PI / 2;
    exhaust.position.set(-2.42, 0.34, side * 0.52);
    car.add(exhaust);
  }
  const tailStrip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 1.5), taillightMat);
  tailStrip.position.set(-2.4, 0.8, 0);
  car.add(tailStrip);

  // ---- wheels ---------------------------------------------------
  const makeWheel = () => {
    const wheel = new THREE.Group();
    const tyreMesh = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.135, 18, 40), tyre);
    wheel.add(tyreMesh);
    const rimMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.17, 28), trim);
    rimMesh.rotation.x = Math.PI / 2;
    wheel.add(rimMesh);
    for (let i = 0; i < 5; i++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.42, 0.19), chrome);
      spoke.rotation.z = (i / 5) * Math.PI * 2;
      wheel.add(spoke);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.21, 18), chrome);
    hub.rotation.x = Math.PI / 2;
    wheel.add(hub);
    return wheel;
  };
  for (const wx of [-1.45, 1.45]) {
    for (const side of [-1, 1]) {
      const wheel = makeWheel();
      wheel.position.set(wx, 0.36, side * 0.8);
      car.add(wheel);
    }
  }
  scene.add(car);

  // ---- ground: grid, disc, light ring, contact shadow ----------
  const ground = new THREE.Group();
  const grid = new THREE.GridHelper(26, 52, 0x2c5a86, 0x1a3350);
  (grid.material as InstanceType<typeof THREE.LineBasicMaterial>).transparent = true;
  (grid.material as InstanceType<typeof THREE.LineBasicMaterial>).opacity = 0.32;
  ground.add(grid);
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(3.55, 48),
    new THREE.MeshStandardMaterial({ color: 0x0c1624, metalness: 0.55, roughness: 0.42, transparent: true, opacity: 0.52 }),
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.005;
  ground.add(disc);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x4d94cc, transparent: true, opacity: 0.5 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.95, 0.014, 8, 90), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.02;
  ground.add(ring);
  // soft contact shadow from a radial-gradient sprite texture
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
      // portrait phone: car lower and further back, text stays clear
      camera.position.set(5.6, 2.6, 9.8);
      car.position.set(0, -1.3, 0);
      ground.position.set(0, -1.32, 0);
      car.scale.setScalar(0.68);
    } else {
      camera.position.set(7.0, 2.3, 8.4);
      car.position.set(1.75, -0.78, 0);
      ground.position.set(1.75, -0.8, 0);
      car.scale.setScalar(0.8);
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
    car.rotation.y = -0.34 + sway + scrollSmooth * 0.62;
    car.position.y += ((camera.aspect < 0.85 ? -1.3 : -0.78) + (reduced ? 0 : Math.sin(t * 0.0009) * 0.018) - car.position.y) * 0.08;
    ground.rotation.y = scrollSmooth * 0.35;
    dust.rotation.y = reduced ? 0 : t * 0.000012;
    const pulse = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(t * 0.0016);
    headlightMat.emissiveIntensity = 1.8 + pulse * 1.1;
    ringMat.opacity = 0.34 + pulse * 0.3;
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
