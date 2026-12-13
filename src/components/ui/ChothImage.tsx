'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './ChothImage.module.scss';

export type ClothAnglePreset =
  | 'interactive'
  | 'top-bottom'
  | 'bottom-top'
  | 'diag-br-tl'
  | 'diag-bl-tr';

interface ClothImageProps {
  src: string;
  alt: string;
  /** 'interactive' sigue el ángulo del cursor y cambia suavemente en reposo */
  angleMode?: ClothAnglePreset;
  /** Intensidad base de la onda en reposo (0.015–0.035 para efecto sutil) */
  baseAmplitude?: number;
  /** Frecuencia de los pliegues (menor = pliegues más amplios y suaves) */
  frequency?: number;
  /** Radio de redondeo de las esquinas en píxeles */
  borderRadius?: number;
  className?: string;
}

const VERTEX_SHADER = `
  precision mediump float;
  attribute vec2 aPosition;
  attribute vec2 aUv;
  uniform float uTime;
  uniform vec2 uDir;
  uniform float uAmp;
  uniform float uFreq;
  varying vec2 vUv;
  varying float vShade;

  void main() {
    vUv = aUv;
    vec2 centered = aUv - 0.5;
    vec2 perp = vec2(-uDir.y, uDir.x);

    float proj = dot(centered, uDir);
    float crossProj = dot(centered, perp);

    float wave1 = sin(proj * uFreq - uTime * 1.25);
    float wave2 = sin(crossProj * (uFreq * 0.58) - uTime * 0.85 + 1.3) * 0.28;
    float wave = wave1 + wave2;

    float z = wave * uAmp;

    // Movimiento suave del contorno para simular tela ligera sin deformación agresiva
    vec2 pos = aPosition;
    pos += uDir * (wave1 * uAmp * 0.14);
    pos += perp * (wave2 * uAmp * 0.09);

    float perspective = 1.0 / (2.55 - z * 0.85);
    gl_Position = vec4(pos * perspective * 2.236, 0.0, 1.0);

    vShade =
      cos(proj * uFreq - uTime * 1.25) * 0.72 +
      cos(crossProj * (uFreq * 0.58) - uTime * 0.85 + 1.3) * 0.28;
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;
  uniform sampler2D uTexture;
  uniform float uPlaneAspect;
  uniform float uImageAspect;
  uniform float uAmp;
  uniform float uRadius;
  varying vec2 vUv;
  varying float vShade;

  void main() {
    // Máscara SDF de esquinas redondeadas con bordes suaves (sigue el ondeo de la tela)
    vec2 p = (vUv - 0.5) * vec2(uPlaneAspect, 1.0);
    vec2 halfBox = vec2(uPlaneAspect * 0.5, 0.5) - vec2(uRadius);
    vec2 q = abs(p) - halfBox;
    float dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
    float alpha = 1.0 - smoothstep(-0.004, 0.004, dist);
    if (alpha <= 0.001) discard;

    vec2 ratio = vec2(
      min(uPlaneAspect / uImageAspect, 1.0),
      min(uImageAspect / uPlaneAspect, 1.0)
    );
    vec2 coverUv = vec2(
      vUv.x * ratio.x + (1.0 - ratio.x) * 0.5,
      vUv.y * ratio.y + (1.0 - ratio.y) * 0.5
    );

    vec4 color = texture2D(uTexture, coverUv);
    float foldLight = 1.0 + vShade * uAmp * 0.95;
    color.rgb *= clamp(foldLight, 0.92, 1.08);

    // Alpha premultiplicado para bordes redondeados limpios sobre fondos oscuros
    gl_FragColor = vec4(color.rgb * alpha, alpha);
  }
`;

function presetToVector(mode: ClothAnglePreset): [number, number] {
  switch (mode) {
    case 'top-bottom':
      return [0, 1];
    case 'bottom-top':
      return [0, -1];
    case 'diag-bl-tr':
      return [0.707, -0.707];
    case 'diag-br-tl':
    case 'interactive':
    default:
      return [-0.707, -0.707];
  }
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function ClothImage({
  src,
  alt,
  angleMode = 'interactive',
  baseAmplitude = 0.022,
  frequency = 4.8,
  borderRadius = 12,
  className = '',
}: ClothImageProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [webglReady, setWebglReady] = useState(false);
  const [nearViewport, setNearViewport] = useState(false);

  const initialDir = presetToVector(angleMode);
  const simRef = useRef({
    dirX: initialDir[0],
    dirY: initialDir[1],
    targetDirX: initialDir[0],
    targetDirY: initialDir[1],
    amp: baseAmplitude,
    targetAmp: baseAmplitude,
    hovered: false,
    lastPointerX: 0,
    lastPointerY: 0,
    hasPointer: false,
  });

  // Diferir la creación del contexto WebGL hasta acercarse al viewport (evita agotar contextos GPU)
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const preIo = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setNearViewport(true);
          preIo.disconnect();
        }
      },
      { rootMargin: '280px 0px' }
    );
    preIo.observe(wrap);
    return () => preIo.disconnect();
  }, []);

  useEffect(() => {
    if (!nearViewport) return;

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    // En modo reduced-motion el fallback <img> ya se ve idéntico (amplitud 0) sin gastar WebGL ni RAF
    if (reducedMotion) return;

    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      powerPreference: 'high-performance',
    });
    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return;
    }

    gl.useProgram(program);

    const cols = 32;
    const rows = 22;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let r = 0; r <= rows; r++) {
      const v = r / rows;
      for (let c = 0; c <= cols; c++) {
        const u = c / cols;
        positions.push(u * 2 - 1, (1 - v) * 2 - 1);
        uvs.push(u, v);
      }
    }

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i0 = r * (cols + 1) + c;
        const i1 = i0 + 1;
        const i2 = i0 + (cols + 1);
        const i3 = i2 + 1;
        indices.push(i0, i2, i1, i1, i2, i3);
      }
    }

    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);
    const aPosition = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(aPosition);
    gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 0, 0);

    const uvBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uvs), gl.STATIC_DRAW);
    const aUv = gl.getAttribLocation(program, 'aUv');
    gl.enableVertexAttribArray(aUv);
    gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);

    const idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(
      gl.ELEMENT_ARRAY_BUFFER,
      new Uint16Array(indices),
      gl.STATIC_DRAW
    );

    const uTime = gl.getUniformLocation(program, 'uTime');
    const uDir = gl.getUniformLocation(program, 'uDir');
    const uAmp = gl.getUniformLocation(program, 'uAmp');
    const uFreq = gl.getUniformLocation(program, 'uFreq');
    const uPlaneAspect = gl.getUniformLocation(program, 'uPlaneAspect');
    const uImageAspect = gl.getUniformLocation(program, 'uImageAspect');
    const uRadius = gl.getUniformLocation(program, 'uRadius');
    const uTexture = gl.getUniformLocation(program, 'uTexture');

    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    // Uniforms estáticos subidos una sola vez
    gl.uniform1f(uFreq, frequency);
    gl.uniform1i(uTexture, 0);
    gl.clearColor(0, 0, 0, 0);

    let destroyed = false;
    let textureLoaded = false;
    let inViewport = false;
    let rafId = 0;

    function resize() {
      if (!canvas || !wrap || !gl || destroyed) return;
      const canvasRect = canvas.getBoundingClientRect();
      const wrapRect = wrap.getBoundingClientRect();
      if (canvasRect.width <= 0 || canvasRect.height <= 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvasRect.width * dpr);
      canvas.height = Math.round(canvasRect.height * dpr);
      const planeAspect = wrapRect.width / Math.max(wrapRect.height, 1);
      const normRadius = Math.min(
        borderRadius / Math.max(wrapRect.height, 1),
        Math.min(planeAspect, 1) * 0.45
      );
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(uPlaneAspect, planeAspect);
      gl.uniform1f(uRadius, normRadius);
    }

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    function uploadTexture(sourceImg: HTMLImageElement) {
      if (destroyed || !gl) return;
      try {
        const imageAspect =
          sourceImg.naturalWidth / Math.max(sourceImg.naturalHeight, 1);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          sourceImg
        );
        gl.uniform1f(uImageAspect, imageAspect);
        textureLoaded = true;
        setWebglReady(true);
      } catch {
        // Si el origen de la imagen no permite CORS, mantenemos el fallback <img> limpio
        setWebglReady(false);
      }
    }

    // Reutilizar el <img> ya montado con crossOrigin="anonymous" (evita descargar la foto 2 veces)
    const domImg = imgRef.current;
    let detachedImg: HTMLImageElement | null = null;
    const onDomLoad = () => {
      if (domImg) uploadTexture(domImg);
    };

    if (domImg && domImg.complete && domImg.naturalWidth > 0) {
      uploadTexture(domImg);
    } else if (domImg) {
      domImg.addEventListener('load', onDomLoad, { once: true });
    } else {
      detachedImg = new Image();
      detachedImg.crossOrigin = 'anonymous';
      detachedImg.onload = () => {
        if (detachedImg) uploadTexture(detachedImg);
      };
      detachedImg.src = src;
    }

    let elapsed = 0;
    let lastTs = performance.now();

    function startLoop() {
      if (destroyed || rafId !== 0 || document.hidden) return;
      lastTs = performance.now();
      rafId = window.requestAnimationFrame(render);
    }

    function stopLoop() {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function render(ts: number) {
      rafId = 0;
      if (destroyed || !gl || !inViewport || document.hidden) return;

      const dt = Math.min((ts - lastTs) / 1000, 0.05);
      lastTs = ts;

      if (textureLoaded) {
        const sim = simRef.current;

        if (angleMode === 'interactive' && !sim.hovered) {
          const driftAngle = elapsed * 0.16 - Math.PI * 0.75;
          sim.targetDirX = Math.cos(driftAngle);
          sim.targetDirY = Math.sin(driftAngle);
          sim.targetAmp = baseAmplitude;
        }

        const lerp = 1 - Math.exp(-dt * 3.5);
        sim.dirX += (sim.targetDirX - sim.dirX) * lerp;
        sim.dirY += (sim.targetDirY - sim.dirY) * lerp;
        const len = Math.hypot(sim.dirX, sim.dirY) || 1;
        sim.dirX /= len;
        sim.dirY /= len;

        sim.amp += (sim.targetAmp - sim.amp) * lerp;
        elapsed += dt;

        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(uTime, elapsed);
        gl.uniform2f(uDir, sim.dirX, sim.dirY);
        gl.uniform1f(uAmp, sim.amp);

        gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
      }

      if (inViewport && !document.hidden) {
        rafId = window.requestAnimationFrame(render);
      }
    }

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? false;
        inViewport = visible;
        if (visible) {
          startLoop();
        } else {
          stopLoop();
        }
      },
      { threshold: 0.01 }
    );
    io.observe(wrap);

    const onVisibility = () => {
      if (document.hidden) stopLoop();
      else if (inViewport) startLoop();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      destroyed = true;
      stopLoop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      if (domImg) domImg.removeEventListener('load', onDomLoad);
      if (detachedImg) detachedImg.onload = null;
      gl.deleteTexture(texture);
      gl.deleteBuffer(posBuf);
      gl.deleteBuffer(uvBuf);
      gl.deleteBuffer(idxBuf);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [nearViewport, src, angleMode, baseAmplitude, frequency, borderRadius]);

  function handlePointerEnter(e: React.PointerEvent<HTMLDivElement>) {
    if (angleMode !== 'interactive') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = cx - e.clientX;
    const dy = cy - e.clientY;
    const len = Math.hypot(dx, dy) || 1;

    simRef.current.hovered = true;
    simRef.current.targetDirX = dx / len;
    simRef.current.targetDirY = dy / len;
    simRef.current.targetAmp = Math.min(baseAmplitude * 1.55, 0.038);
    simRef.current.lastPointerX = e.clientX;
    simRef.current.lastPointerY = e.clientY;
    simRef.current.hasPointer = true;
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (angleMode !== 'interactive' || !simRef.current.hasPointer) return;
    const dx = e.clientX - simRef.current.lastPointerX;
    const dy = e.clientY - simRef.current.lastPointerY;
    const dist = Math.hypot(dx, dy);

    if (dist > 8) {
      simRef.current.targetDirX = dx / dist;
      simRef.current.targetDirY = dy / dist;
      simRef.current.targetAmp = Math.min(baseAmplitude * 1.65, 0.042);
      simRef.current.lastPointerX = e.clientX;
      simRef.current.lastPointerY = e.clientY;
    }
  }

  function handlePointerLeave() {
    simRef.current.hovered = false;
    simRef.current.hasPointer = false;
    simRef.current.targetAmp = baseAmplitude;
  }

  return (
    <div
      ref={wrapRef}
      className={`${styles.wrap} ${className}`}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        crossOrigin="anonymous"
        decoding="async"
        className={styles.fallbackImg}
        style={{
          opacity: webglReady ? 0 : 1,
          borderRadius: `${borderRadius}px`,
        }}
        loading="lazy"
      />
      <canvas
        ref={canvasRef}
        className={styles.canvas}
        style={{ opacity: webglReady ? 1 : 0 }}
        aria-hidden="true"
      />
    </div>
  );
}
