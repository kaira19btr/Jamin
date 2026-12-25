import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RefreshCw, ShieldAlert, ShieldCheck, Sparkles } from 'lucide-react';
import { ShieldVisualState } from '../types';

interface IntiJaminan3DProps {
  visualState: ShieldVisualState;
  lite2D: boolean;
  onToggleLite2D: () => void;
  onTap: () => void;
}

const STATE_LABELS: Record<
  ShieldVisualState,
  { title: string; subtitle: string; badgeClass: string; Icon: React.ElementType }
> = {
  aktif: {
    title: 'Aktif · Cahaya Biru Tenang',
    subtitle: 'Perisai utuh dengan cahaya biru stabil. Ketuk untuk rincian penuh.',
    badgeClass: 'bg-sky-500/20 text-sky-100 border border-sky-400/60',
    Icon: ShieldCheck,
  },
  nonaktif: {
    title: 'Nonaktif · Retakan Emas',
    subtitle: 'Retakan emas berkedip tanda perlu tindakan segera. Tetap berangkat berobat.',
    badgeClass: 'bg-amber-500/25 text-amber-100 border border-gold/80',
    Icon: ShieldAlert,
  },
  diproses: {
    title: 'Diproses · Cincin Orbit',
    subtitle: 'Dua cincin orbit berputar menandakan tiket sedang diproses.',
    badgeClass: 'bg-blue-500/30 text-blue-100 border border-cyan-beam/80',
    Icon: RefreshCw,
  },
  pulih: {
    title: 'Pulih · Kepingan Menyatu',
    subtitle: 'Kepingan perisai menyatu kembali. Lanjutkan konfirmasi di JAMIN JAGA.',
    badgeClass: 'bg-emerald-500/25 text-emerald-100 border border-emerald-400/70',
    Icon: Sparkles,
  },
};

function createShieldShape(scale = 1): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 1.35 * scale);
  s.bezierCurveTo(0.65 * scale, 1.25 * scale, 1.05 * scale, 1.05 * scale, 1.05 * scale, 0.72 * scale);
  s.bezierCurveTo(1.05 * scale, -0.15 * scale, 0.72 * scale, -0.92 * scale, 0, -1.42 * scale);
  s.bezierCurveTo(-0.72 * scale, -0.92 * scale, -1.05 * scale, -0.15 * scale, -1.05 * scale, 0.72 * scale);
  s.bezierCurveTo(-1.05 * scale, 1.05 * scale, -0.65 * scale, 1.25 * scale, 0, 1.35 * scale);
  return s;
}

function createQuadrantShape(quad: 'tl' | 'tr' | 'bl' | 'br'): THREE.Shape {
  const q = new THREE.Shape();
  const w = 0.86;
  const hTop = 1.08;
  const hBot = -1.16;
  if (quad === 'tl') {
    q.moveTo(-0.02, 0.04);
    q.lineTo(-0.02, hTop);
    q.bezierCurveTo(-0.52, 0.98, -w, 0.8, -w, 0.56);
    q.lineTo(-w, 0.04);
    q.closePath();
  } else if (quad === 'tr') {
    q.moveTo(0.02, 0.04);
    q.lineTo(w, 0.04);
    q.lineTo(w, 0.56);
    q.bezierCurveTo(w, 0.8, 0.52, 0.98, 0.02, hTop);
    q.closePath();
  } else if (quad === 'bl') {
    q.moveTo(-0.02, -0.02);
    q.lineTo(-w, -0.02);
    q.bezierCurveTo(-0.82, -0.5, -0.55, -0.88, -0.02, hBot);
    q.closePath();
  } else {
    q.moveTo(0.02, -0.02);
    q.lineTo(0.02, hBot);
    q.bezierCurveTo(0.55, -0.88, 0.82, -0.5, w, -0.02);
    q.closePath();
  }
  return q;
}

const Shield2DFallback: React.FC<{ visualState: ShieldVisualState }> = ({
  visualState,
}) => {
  const isCrack = visualState === 'nonaktif';
  const isOrbit = visualState === 'diproses';
  const isRecover = visualState === 'pulih';
  const primaryColor = isCrack ? '#EDB104' : isRecover ? '#34D399' : '#38BDF8';
  const fillGradStart = isCrack ? '#5A3A00' : isRecover ? '#065F46' : '#04498A';
  const fillGradEnd = isCrack ? '#1A1200' : '#041438';

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      <div
        className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-52 h-52 sm:w-60 sm:h-60 rounded-full blur-2xl pointer-events-none ${
          isCrack ? 'opacity-70 animate-soft-glow' : isOrbit ? 'opacity-65' : 'opacity-50'
        }`}
        style={{ background: primaryColor }}
        aria-hidden="true"
      />
      <svg
        viewBox="0 0 280 280"
        className="w-56 h-56 sm:w-64 sm:h-64 relative z-10 drop-shadow-2xl shrink-0"
        role="img"
        aria-label={`Perisai Inti Jaminan status ${visualState}`}
      >
        <defs>
          <linearGradient id="shield2dBody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={fillGradStart} />
            <stop offset="100%" stopColor={fillGradEnd} />
          </linearGradient>
        </defs>

        {isOrbit && (
          <>
            <ellipse
              cx="140"
              cy="140"
              rx="124"
              ry="34"
              fill="none"
              stroke="#56C2FF"
              strokeWidth="4"
              strokeDasharray="18 10"
              className="animate-flow-fast"
              transform="rotate(-20 140 140)"
            />
            <ellipse
              cx="140"
              cy="140"
              rx="112"
              ry="28"
              fill="none"
              stroke="#EDB104"
              strokeWidth="3.5"
              strokeDasharray="12 10"
              className="animate-flow-fast"
              transform="rotate(24 140 140)"
            />
          </>
        )}

        {/* Separated/rejoining shield body */}
        <g transform={isCrack ? 'translate(-2, -2)' : ''}>
          <path
            d="M140 24 C188 32 224 48 224 80 C224 158 192 214 140 252 C88 214 56 158 56 80 C56 48 92 32 140 24 Z"
            fill="url(#shield2dBody)"
            stroke={isCrack ? '#EDB104' : isRecover ? '#34D399' : '#56C2FF'}
            strokeWidth="6"
          />
        </g>

        {isRecover && (
          <>
            <line x1="140" y1="36" x2="140" y2="240" stroke="#6EE7B7" strokeWidth="3" strokeDasharray="8 6" className="animate-flow-fast" />
            <line x1="68" y1="138" x2="212" y2="138" stroke="#6EE7B7" strokeWidth="3" strokeDasharray="8 6" className="animate-flow-fast" />
          </>
        )}

        {isCrack ? (
          <g className="animate-soft-glow">
            <path
              d="M142 36 L124 96 L154 134 L122 184 L138 242 M124 96 L78 118 M154 134 L202 118 M136 160 L96 178"
              fill="none"
              stroke="#FFE066"
              strokeWidth="7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M142 36 L124 96 L154 134 L122 184 L138 242 M124 96 L78 118 M154 134 L202 118"
              fill="none"
              stroke="#EDB104"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        ) : isOrbit ? (
          /* Centered progress icon for Diproses (never checkmark) */
          <g transform="translate(140 138)">
            <g className="animate-radar-spin">
              <circle
                cx="0"
                cy="0"
                r="32"
                fill="none"
                stroke="rgba(86,194,255,0.28)"
                strokeWidth="8"
              />
              <path
                d="M 0 -32 A 32 32 0 1 1 -28 15"
                fill="none"
                stroke="#EDB104"
                strokeWidth="8"
                strokeLinecap="round"
              />
              <circle cx="0" cy="-32" r="5" fill="#FFE066" />
            </g>
          </g>
        ) : (
          /* Checkmark shown ONLY when Aktif or Pulih */
          <path
            d="M110 138 L132 160 L174 114"
            fill="none"
            stroke={isRecover ? '#6EE7B7' : '#FFFFFF'}
            strokeWidth="11"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>
    </div>
  );
};

export const IntiJaminan3D: React.FC<IntiJaminan3DProps> = ({
  visualState,
  lite2D,
  onToggleLite2D,
  onTap,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const statusRef = useRef<ShieldVisualState>(visualState);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  statusRef.current = visualState;

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const use2D = lite2D || webglUnavailable || prefersReducedMotion;

  useEffect(() => {
    if (use2D) return;
    const container = mountRef.current;
    if (!container) return;

    let glOk = false;
    let isSoftwareGl = true;
    try {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (probe) {
        glOk = true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      }
    } catch {
      glOk = false;
    }

    if (!glOk) {
      setWebglUnavailable(true);
      return;
    }

    const width = Math.max(container.clientWidth, 260);
    const height = Math.max(container.clientHeight, 260);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0.08, 6.2); // wider framing so entire shield & rings fit cleanly

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0x7cc8ff, 0x041438, 1.35);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff1cc, 2.3);
    key.position.set(3.5, 4.5, 5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x38bdf8, 2.4);
    rim.position.set(-4, -1, -3);
    scene.add(rim);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // 1. Primary Shield Backing
    const backingGeo = new THREE.ExtrudeGeometry(createShieldShape(1.06), {
      depth: 0.18,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 4,
    });
    backingGeo.center();
    const backingMat = new THREE.MeshPhysicalMaterial({
      color: 0x042652,
      metalness: 0.85,
      roughness: 0.25,
      clearcoat: 0.8,
      emissive: 0x063978,
      emissiveIntensity: 0.5,
    });
    const backingMesh = new THREE.Mesh(backingGeo, backingMat);
    backingMesh.position.z = -0.14;
    rootGroup.add(backingMesh);

    // 2. Gold Outer Rim
    const rimGeo = new THREE.ExtrudeGeometry(createShieldShape(1.13), {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 3,
    });
    rimGeo.center();
    const rimMat = new THREE.MeshPhysicalMaterial({
      color: 0xedb104,
      metalness: 0.92,
      roughness: 0.2,
      emissive: 0x705000,
      emissiveIntensity: 0.28,
    });
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rimMesh.position.z = -0.22;
    rootGroup.add(rimMesh);

    // 3. Four Segmented Front Plates
    const plates: { mesh: THREE.Mesh; offset: THREE.Vector3; rotZ: number }[] = [];
    const quadDefs: { id: 'tl' | 'tr' | 'bl' | 'br'; ox: number; oy: number; rz: number }[] = [
      { id: 'tl', ox: -0.26, oy: 0.2, rz: 0.1 },
      { id: 'tr', ox: 0.26, oy: 0.2, rz: -0.1 },
      { id: 'bl', ox: -0.22, oy: -0.22, rz: -0.09 },
      { id: 'br', ox: 0.22, oy: -0.22, rz: 0.09 },
    ];
    const plateMat = new THREE.MeshPhysicalMaterial({
      color: 0x0a5ea8,
      metalness: 0.55,
      roughness: 0.22,
      clearcoat: 1.0,
      emissive: 0x1e88e5,
      emissiveIntensity: 0.48,
    });
    quadDefs.forEach((qd) => {
      const geo = new THREE.ExtrudeGeometry(createQuadrantShape(qd.id), {
        depth: 0.12,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.025,
        bevelSegments: 3,
      });
      const mesh = new THREE.Mesh(geo, plateMat);
      mesh.position.z = 0.02;
      rootGroup.add(mesh);
      plates.push({ mesh, offset: new THREE.Vector3(qd.ox, qd.oy, 0.22), rotZ: qd.rz });
    });

    // 4. Visible Animated Gold Crack Bolts (ONLY visible in 'nonaktif')
    const crackGroup = new THREE.Group();
    const crackMat = new THREE.MeshStandardMaterial({
      color: 0xffe066,
      emissive: 0xedb104,
      emissiveIntensity: 2.6,
      roughness: 0.15,
    });
    const crackPaths = [
      [
        new THREE.Vector3(0.02, 1.02, 0.26),
        new THREE.Vector3(-0.18, 0.34, 0.3),
        new THREE.Vector3(0.18, -0.08, 0.3),
        new THREE.Vector3(-0.16, -0.62, 0.28),
        new THREE.Vector3(0.0, -1.08, 0.26),
      ],
      [
        new THREE.Vector3(-0.18, 0.34, 0.3),
        new THREE.Vector3(-0.74, 0.16, 0.26),
      ],
      [
        new THREE.Vector3(0.18, -0.08, 0.3),
        new THREE.Vector3(0.76, 0.12, 0.26),
      ],
    ];
    const crackGeos: THREE.BufferGeometry[] = [];
    crackPaths.forEach((pts) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = new THREE.TubeGeometry(curve, 16, 0.048, 8, false);
      crackGeos.push(geo);
      crackGroup.add(new THREE.Mesh(geo, crackMat));
    });
    rootGroup.add(crackGroup);

    // 5. Inner Glowing Core Crystal
    const coreGeo = new THREE.OctahedronGeometry(0.32, 0);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x56c2ff,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.6,
      roughness: 0.15,
      metalness: 0.2,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.position.z = 0.26;
    rootGroup.add(coreMesh);

    // 6. Prominent Orbiting Gyro Rings (ONLY prominent in 'diproses')
    const ringGeo1 = new THREE.TorusGeometry(1.76, 0.048, 16, 64);
    const ringMat1 = new THREE.MeshStandardMaterial({
      color: 0x56c2ff,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.6,
      transparent: true,
      opacity: 0,
    });
    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
    ring1.rotation.x = Math.PI * 0.36;
    rootGroup.add(ring1);

    const ringGeo2 = new THREE.TorusGeometry(2.02, 0.04, 16, 64);
    const ringMat2 = new THREE.MeshStandardMaterial({
      color: 0xedb104,
      emissive: 0xedb104,
      emissiveIntensity: 1.4,
      transparent: true,
      opacity: 0,
    });
    const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
    ring2.rotation.x = -Math.PI * 0.3;
    ring2.rotation.y = Math.PI * 0.24;
    rootGroup.add(ring2);

    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.55;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.35;
    };
    const onPointerLeave = () => {
      pointerX = 0;
      pointerY = 0;
    };
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerleave', onPointerLeave);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 240);
      const h = Math.max(container.clientHeight, 240);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const cBlue = new THREE.Color(0x0a5ea8);
    const cBlueEmissive = new THREE.Color(0x2ca2ff);
    const cGoldCrack = new THREE.Color(0x6e4700);
    const cGoldEmissive = new THREE.Color(0xedb104);
    const cRecover = new THREE.Color(0x0b7f61);
    const cRecoverEmissive = new THREE.Color(0x34d399);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;
    let spread = statusRef.current === 'nonaktif' ? 1 : statusRef.current === 'pulih' ? 0.8 : 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      const st = statusRef.current;

      // Distinct target spread: Nonaktif stays cracked apart, Pulih smoothly rejoins & pulses gently
      const targetSpread =
        st === 'nonaktif'
          ? 0.95 + 0.08 * Math.sin(elapsed * 3.0)
          : st === 'pulih'
            ? 0.08 + 0.08 * Math.abs(Math.sin(elapsed * 1.4))
            : 0;
      spread = THREE.MathUtils.damp(spread, targetSpread, 4.2, dt);

      const pulse = 0.5 + 0.5 * Math.sin(elapsed * (st === 'nonaktif' ? 3.5 : 1.5));

      crackGroup.visible = st === 'nonaktif';
      if (st === 'nonaktif') {
        crackMat.emissiveIntensity = 1.6 + pulse * 2.4;
        plateMat.color.lerp(cGoldCrack, dt * 4);
        plateMat.emissive.lerp(cGoldEmissive, dt * 4);
        plateMat.emissiveIntensity = 0.25 + pulse * 0.45;
        coreMat.color.lerp(cGoldEmissive, dt * 4);
        coreMat.emissive.lerp(cGoldEmissive, dt * 4);
        coreMat.emissiveIntensity = 1.5 + pulse * 1.2;
      } else if (st === 'pulih') {
        plateMat.color.lerp(cRecover, dt * 4);
        plateMat.emissive.lerp(cRecoverEmissive, dt * 4);
        plateMat.emissiveIntensity = 0.6 + pulse * 0.35;
        coreMat.color.lerp(cRecoverEmissive, dt * 4);
        coreMat.emissive.lerp(cRecoverEmissive, dt * 4);
        coreMat.emissiveIntensity = 1.5 + pulse * 0.5;
      } else {
        plateMat.color.lerp(cBlue, dt * 4);
        plateMat.emissive.lerp(cBlueEmissive, dt * 4);
        plateMat.emissiveIntensity = st === 'aktif' ? 0.52 : 0.48 + pulse * 0.25;
        coreMat.color.lerp(cBlueEmissive, dt * 4);
        coreMat.emissive.lerp(cBlueEmissive, dt * 4);
        coreMat.emissiveIntensity = st === 'aktif' ? 1.35 : 1.5 + pulse * 0.5;
      }

      plates.forEach((pl) => {
        pl.mesh.position.x = pl.offset.x * spread;
        pl.mesh.position.y = pl.offset.y * spread;
        pl.mesh.position.z = 0.02 + pl.offset.z * spread;
        pl.mesh.rotation.z = pl.rotZ * spread;
      });

      // Rings ONLY brightly visible in 'diproses'
      const ringTargetOpacity = st === 'diproses' ? 0.98 : 0.0;
      ringMat1.opacity = THREE.MathUtils.damp(ringMat1.opacity, ringTargetOpacity, 5, dt);
      ringMat2.opacity = THREE.MathUtils.damp(ringMat2.opacity, ringTargetOpacity * 0.92, 5, dt);
      ring1.visible = ringMat1.opacity > 0.02;
      ring2.visible = ringMat2.opacity > 0.02;
      ring1.rotation.z += dt * 1.9;
      ring2.rotation.z -= dt * 1.45;

      coreMesh.rotation.y += dt * (st === 'diproses' ? 2.0 : st === 'aktif' ? 0.45 : 0.9);
      coreMesh.rotation.x += dt * 0.35;

      rootGroup.rotation.y = THREE.MathUtils.damp(
        rootGroup.rotation.y,
        pointerX + Math.sin(elapsed * 0.55) * (st === 'aktif' ? 0.08 : 0.14),
        4,
        dt
      );
      rootGroup.rotation.x = THREE.MathUtils.damp(
        rootGroup.rotation.x,
        pointerY + Math.cos(elapsed * 0.45) * 0.05,
        4,
        dt
      );
      rootGroup.position.y = Math.sin(elapsed * 1.1) * 0.07;

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      backingGeo.dispose();
      backingMat.dispose();
      rimGeo.dispose();
      rimMat.dispose();
      plateMat.dispose();
      plates.forEach((p) => p.mesh.geometry.dispose());
      crackGeos.forEach((g) => g.dispose());
      crackMat.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      ringGeo1.dispose();
      ringMat1.dispose();
      ringGeo2.dispose();
      ringMat2.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, [use2D]);

  const info = STATE_LABELS[visualState];
  const BadgeIcon = info.Icon;

  return (
    <div data-demo-id="inti-jaminan-shield" className="relative flex flex-col items-center gap-3 w-full">
      <button
        type="button"
        onClick={onTap}
        aria-label={`Inti Jaminan: ${info.title}. Ketuk untuk melihat rincian status.`}
        className="relative w-full h-80 sm:h-96 rounded-2xl border border-sky-glow/30 bg-[#041438]/80 overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold group"
      >
        {use2D ? (
          <Shield2DFallback visualState={visualState} />
        ) : (
          <div ref={mountRef} className="w-full h-full" />
        )}

        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[16px] font-semibold max-w-full ${info.badgeClass}`}
          >
            <BadgeIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{info.title}</span>
          </span>
        </div>

        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-center pointer-events-none">
          <span className="px-4 py-1.5 rounded-full bg-black/60 text-white text-[16px] font-medium border border-white/15 group-hover:border-gold/70 transition-colors">
            Ketuk perisai untuk rincian status
          </span>
        </div>
      </button>

      <div className="flex flex-wrap items-center justify-between gap-2 w-full px-1">
        <p className="text-slate-100 text-[16px] flex-1 min-w-[200px]">{info.subtitle}</p>
        <button
          type="button"
          onClick={onToggleLite2D}
          className="min-h-[48px] px-3 rounded-md border border-white/30 text-white text-[16px] font-medium hover:bg-white/10 cursor-pointer shrink-0"
        >
          {use2D ? 'Aktifkan 3D' : 'Mode Ringan 2D'}
        </button>
      </div>
    </div>
  );
};
