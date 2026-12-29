'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import styles from './car-background-3d.module.css';

/** Real 3D car background (Three.js), fixed behind every section.
 *
 * A coupe built from geometry: sculpted extruded body with real
 * wheel-arch cutouts and fender flares, glasshouse with pillars,
 * detailed wheels (tread blocks, brake disc/caliper, twin spokes),
 * DRL headlights, grille, door creases/handles, mirrors, diffuser
 * and exhausts. Metallic clearcoat paint lit by a procedural
 * environment of studio light strips, rim lighting and fog.
 * Slow sway + scroll parallax camera, idle glow pulse.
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
    strip(14, 1.1, 0, 6, 0, 0, 0xdceeff, 5);        // overhead softbox
    strip(10, 0.55, -7, 3, -3, Math.PI / 3, 0x7fb6e8, 3.2);
    strip(10, 0.55, 7, 2.4, 3, -Math.PI / 3, 0xbfd9f2, 2.6);
    strip(12, 0.35, 0, 1.2, -8, 0, 0x3f8fd2, 2.2);  // blue back strip
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(env, 0.04).texture;
    pmrem.dispose();
  }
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
    color: 0x2f6ea6, metalness: 0.72, roughness: 0.3,
    clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 1.35,
  });
  const paintDark = new THREE.MeshPhysicalMaterial({
    color: 0x14324f, metalness: 0.8, roughness: 0.35, clearcoat: 0.6,
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x1e4666, metalness: 0.65, roughness: 0.05,
    clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.7,
    transparent: true, opacity: 0.96,
  });
  const brakeMat = new THREE.MeshStandardMaterial({ color: 0x8fa3b5, metalness: 1, roughness: 0.34 });
  const caliperMat = new THREE.MeshStandardMaterial({ color: 0xb4232c, metalness: 0.4, roughness: 0.45 });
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
  profile.moveTo(-2.34, 0.32);
  profile.quadraticCurveTo(-2.44, 0.52, -2.42, 0.74);   // tapered tail
  profile.quadraticCurveTo(-2.4, 0.92, -2.08, 0.97);    // decklid lip
  profile.bezierCurveTo(-1.7, 1.02, -1.35, 1.04, -0.9, 1.02); // rear haunch swell
  profile.lineTo(0.95, 0.99);                            // shoulder line
  profile.bezierCurveTo(1.5, 0.95, 2.0, 0.84, 2.32, 0.66);    // long sloping hood
  profile.quadraticCurveTo(2.5, 0.56, 2.46, 0.42);      // rounded nose
  profile.quadraticCurveTo(2.44, 0.34, 2.3, 0.32);
  profile.lineTo(-2.34, 0.32);
  for (const wx of [-1.45, 1.45]) {
    const arch = new THREE.Path();
    arch.absarc(wx, 0.36, 0.44, 0, Math.PI * 2, true);
    profile.holes.push(arch);
  }
  const bodyGeo = new THREE.ExtrudeGeometry(profile, {
    depth: 1.66, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.085,
    bevelSegments: 6, curveSegments: 36,
  });
  bodyGeo.translate(0, 0, -0.83);
  const body = new THREE.Mesh(bodyGeo, paint);
  car.add(body);
  car.add(new THREE.LineSegments(new THREE.EdgesGeometry(bodyGeo, 28), edgeMat));

  // ---- cabin / glasshouse --------------------------------------
  const cabinProfile = new THREE.Shape();
  cabinProfile.moveTo(-1.42, 0.95);
  cabinProfile.bezierCurveTo(-1.15, 1.24, -0.8, 1.37, -0.34, 1.4); // fastback rear glass
  cabinProfile.lineTo(0.3, 1.4);                                    // roof
  cabinProfile.bezierCurveTo(0.78, 1.37, 1.12, 1.2, 1.34, 0.97);    // raked windshield
  cabinProfile.lineTo(-1.42, 0.95);
  const cabinGeo = new THREE.ExtrudeGeometry(cabinProfile, {
    depth: 1.16, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1,
    bevelSegments: 4, curveSegments: 24,
  });
  cabinGeo.translate(0, 0, -0.58);
  car.add(new THREE.Mesh(cabinGeo, glass));
  car.add(new THREE.LineSegments(new THREE.EdgesGeometry(cabinGeo, 28), edgeMat));
  // Pillars, roof panel and chrome window surround
  const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.44, 1.3), paintDark);
  pillar.position.set(0.02, 1.16, 0);
  car.add(pillar);
  for (const side of [-1, 1]) {
    const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.055, 0.05), paintDark);
    aPillar.position.set(1.02, 1.18, side * 0.62);
    aPillar.rotation.z = -0.62;
    car.add(aPillar);
    const cPillar = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.06, 0.05), paint);
    cPillar.position.set(-1.05, 1.16, side * 0.62);
    cPillar.rotation.z = 0.5;
    car.add(cPillar);
    const surround = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.028, 0.03), chrome);
    surround.position.set(-0.04, 0.985, side * 0.665);
    car.add(surround);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.035, 1.08), paint);
  roof.position.set(-0.02, 1.415, 0);
  car.add(roof);

  // ---- details --------------------------------------------------
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.14, 1.86), trim);
  skirt.position.set(0, 0.3, 0);
  car.add(skirt);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 1.2), trim);
  grille.position.set(2.44, 0.46, 0);
  car.add(grille);
  for (let i = 0; i < 3; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.022, 1.08), chrome);
    bar.position.set(2.49, 0.39 + i * 0.07, 0);
    car.add(bar);
  }
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 1.72), trim);
  splitter.position.set(2.34, 0.27, 0);
  car.add(splitter);
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 1.5), trim);
  diffuser.position.set(-2.36, 0.32, 0);
  car.add(diffuser);
  for (let i = 0; i < 5; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.13, 0.025), paintDark);
    fin.position.set(-2.42, 0.3, -0.48 + i * 0.24);
    car.add(fin);
  }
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
    // Headlight: dark housing, DRL strip, twin projector lenses
    const housing = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), trim);
    housing.scale.set(1.8, 0.66, 2.25);
    housing.position.set(2.34, 0.64, side * 0.6);
    car.add(housing);
    const drl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.028, 0.4), headlightMat);
    drl.position.set(2.47, 0.68, side * 0.6);
    drl.rotation.y = side * -0.18;
    car.add(drl);
    for (const dz of [-0.11, 0.11]) {
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 12), headlightMat);
      lens.scale.set(0.7, 1, 1);
      lens.position.set(2.48, 0.61, side * 0.6 + dz);
      car.add(lens);
    }
    // Door shut-line, shoulder crease and flush handle
    const creasePts = [
      new THREE.Vector3(-2.05, 0.86, side * 0.945),
      new THREE.Vector3(-0.9, 0.9, side * 0.965),
      new THREE.Vector3(0.6, 0.88, side * 0.955),
      new THREE.Vector3(1.95, 0.78, side * 0.9),
    ];
    const crease = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(creasePts), 32, 0.008, 6),
      chrome,
    );
    car.add(crease);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.028, 0.025), chrome);
    handle.position.set(-0.32, 0.9, side * 0.955);
    car.add(handle);
    const doorLine = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.56, 0.012), paintDark);
    doorLine.position.set(0.72, 0.64, side * 0.95);
    car.add(doorLine);
    // Fender flares over both arches
    for (const wx of [-1.45, 1.45]) {
      const flare = new THREE.Mesh(
        new THREE.TorusGeometry(0.46, 0.045, 10, 28, Math.PI),
        paintDark,
      );
      flare.position.set(wx, 0.36, side * 0.94);
      car.add(flare);
    }
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 16), chrome);
    exhaust.rotation.z = Math.PI / 2;
    exhaust.position.set(-2.42, 0.34, side * 0.52);
    car.add(exhaust);
  }
  const tailStrip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.055, 1.52), taillightMat);
  tailStrip.position.set(-2.43, 0.82, 0);
  car.add(tailStrip);
  for (let i = 0; i < 7; i++) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.075, 0.045), trim);
    seg.position.set(-2.455, 0.82, -0.66 + i * 0.22);
    car.add(seg);
  }

  // ---- wheels ---------------------------------------------------
  const treadCount = isSmall() ? 18 : 28;
  const makeWheel = (side: number) => {
    const wheel = new THREE.Group();
    const tyreMesh = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.14, 20, 44), tyre);
    wheel.add(tyreMesh);
    // Tread blocks around the circumference
    for (let i = 0; i < treadCount; i++) {
      const a = (i / treadCount) * Math.PI * 2;
      const block = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.035, 0.24), tyre);
      block.position.set(Math.cos(a) * 0.455, Math.sin(a) * 0.455, 0);
      block.rotation.z = a + Math.PI / 2;
      wheel.add(block);
    }
    // Brake disc + red caliper behind the spokes
    const discMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.035, 32), brakeMat);
    discMesh.rotation.x = Math.PI / 2;
    discMesh.position.z = side * -0.03;
    wheel.add(discMesh);
    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.17, 0.07), caliperMat);
    caliper.position.set(0.15, 0.05, side * -0.01);
    wheel.add(caliper);
    // Rim lip + five twin spokes
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.028, 10, 36), chrome);
    lip.position.z = side * 0.085;
    wheel.add(lip);
    for (let i = 0; i < 5; i++) {
      for (const off of [-0.085, 0.085]) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.44, 0.05), chrome);
        const holder = new THREE.Group();
        spoke.position.y = 0;
        holder.add(spoke);
        holder.rotation.z = (i / 5) * Math.PI * 2 + off;
        holder.position.z = side * 0.07;
        wheel.add(holder);
      }
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 18), chrome);
    hub.rotation.x = Math.PI / 2;
    wheel.add(hub);
    return wheel;
  };
  for (const wx of [-1.45, 1.45]) {
    for (const side of [-1, 1]) {
      const wheel = makeWheel(side);
      wheel.position.set(wx, 0.36, side * 0.87);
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
      car.position.set(0, -1.52, 0);
      ground.position.set(0, -1.54, 0);
      car.scale.setScalar(0.6);
    } else {
      camera.position.set(6.0, 1.95, 9.4);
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
    car.rotation.y = -0.2 + sway + scrollSmooth * 0.62;
    car.position.y += ((camera.aspect < 0.85 ? -1.52 : -0.78) + (reduced ? 0 : Math.sin(t * 0.0009) * 0.018) - car.position.y) * 0.08;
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
