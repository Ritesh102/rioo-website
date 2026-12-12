import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Pill from './Pill'

const VERT = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`

const FRAG = `
precision mediump float;
varying vec2 v_uv;
uniform float u_time;
uniform vec2 u_res;
uniform float u_intensity;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = p * 2.02 + vec2(11.0, 19.0);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = v_uv;
  float aspect = max(u_res.x, 1.0) / max(u_res.y, 1.0);
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y);

  float t = u_time * 0.32;
  float breathe = 0.82 + 0.18 * sin(u_time * 0.55);

  vec2 q = vec2(p.x * 1.25, uv.y * 1.7);
  vec2 w1 = vec2(
    fbm(q * 1.3 + vec2(t * 0.9, -t * 0.55)),
    fbm(q * 1.3 + vec2(-t * 0.7, t * 0.8))
  );
  q += 0.35 * w1;
  float n = fbm(q * 2.0 + t * 0.25);
  float n2 = fbm(q * 3.1 - vec2(t * 0.35, -t * 0.2));

  float band = pow(smoothstep(1.02, 0.12, uv.y), 1.35);
  float dome = exp(-pow(length(vec2(p.x * 1.15, (uv.y - 0.02) * 1.35)), 2.0) * 2.1);
  float horizon = exp(-pow((uv.y - 0.18) * 6.5, 2.0)) * exp(-pow(p.x * 1.8, 2.0));
  float filaments = 0.5 + 0.4 * n + 0.2 * n2;
  float glow = (band * dome * 1.15 + horizon * 0.85) * filaments * breathe * u_intensity;
  glow = clamp(glow * 1.55, 0.0, 1.0);
  glow *= smoothstep(0.0, 0.05, uv.y) * 0.4 + 0.6;

  vec3 pink = vec3(1.0, 0.48, 0.68);
  vec3 magenta = vec3(0.95, 0.32, 0.55);
  vec3 yellow = vec3(1.0, 0.86, 0.38);
  vec3 gold = vec3(1.0, 0.72, 0.28);

  float side = smoothstep(-0.35, 0.28, p.x);
  vec3 leftCol = mix(magenta, pink, 0.45 + 0.35 * n);
  vec3 rightCol = mix(gold, yellow, 0.4 + 0.4 * n2);
  vec3 col = mix(leftCol, rightCol, side);
  col = mix(col, yellow, 0.2 * horizon);

  float luma = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(col, col * vec3(1.05, 0.98, 0.95), smoothstep(0.8, 1.0, luma));

  float alpha = clamp(glow * 0.92, 0.0, 0.88);
  gl_FragColor = vec4(col * alpha, alpha);
}
`

function createShader(gl, type, source) {
  const shader = gl.createShader(type)
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader)
    gl.deleteShader(shader)
    throw new Error(info || 'shader compile failed')
  }
  return shader
}

function createProgram(gl, vertSrc, fragSrc) {
  const vs = createShader(gl, gl.VERTEX_SHADER, vertSrc)
  const fs = createShader(gl, gl.FRAGMENT_SHADER, fragSrc)
  const program = gl.createProgram()
  gl.attachShader(program, vs)
  gl.attachShader(program, fs)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) || 'program link failed')
  }
  gl.deleteShader(vs)
  gl.deleteShader(fs)
  return program
}

export default function Footer({
  fixedPill = true,
  mode = null,
  onOpenPanel,
  spotlight = false,
}) {
  const ref = useRef(null)
  const canvasRef = useRef(null)
  const visibleRef = useRef(false)
  const readyRef = useRef(false)
  const [ready, setReady] = useState(false)
  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const toggle = (next) => {
    if (!onOpenPanel) return
    onOpenPanel(mode === next ? null : next)
  }

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        const on = entry.isIntersecting
        visibleRef.current = on
        if (on && !readyRef.current) {
          readyRef.current = true
          setReady(true)
        }
      },
      { threshold: 0.28 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    const footer = ref.current
    if (!canvas || !footer || reduced) return

    const gl =
      canvas.getContext('webgl', {
        alpha: true,
        premultipliedAlpha: true,
        antialias: false,
        depth: false,
        stencil: false,
      }) ||
      canvas.getContext('experimental-webgl', {
        alpha: true,
        premultipliedAlpha: true,
        antialias: false,
      })

    if (!gl || gl.isContextLost()) return

    let program
    try {
      program = createProgram(gl, VERT, FRAG)
    } catch {
      return
    }

    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)

    const aPos = gl.getAttribLocation(program, 'a_pos')
    const uTime = gl.getUniformLocation(program, 'u_time')
    const uRes = gl.getUniformLocation(program, 'u_res')
    const uIntensity = gl.getUniformLocation(program, 'u_intensity')

    gl.disable(gl.DEPTH_TEST)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.clearColor(0, 0, 0, 0)
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.enableVertexAttribArray(aPos)
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

    let raf = 0
    let running = true
    const start = performance.now()

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = Math.max(1, canvas.clientWidth)
      const h = Math.max(1, canvas.clientHeight)
      const bw = Math.floor(w * dpr)
      const bh = Math.floor(h * dpr)
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw
        canvas.height = bh
      }
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(uRes, w, h)
    }

    const draw = (now) => {
      if (!running) return
      if (!visibleRef.current) {
        raf = 0
        return
      }
      if (gl.isContextLost()) {
        raf = 0
        return
      }
      gl.useProgram(program)
      gl.bindBuffer(gl.ARRAY_BUFFER, buf)
      gl.enableVertexAttribArray(aPos)
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

      const t = (now - start) / 1000
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform2f(uRes, Math.max(1, canvas.clientWidth), Math.max(1, canvas.clientHeight))
      gl.uniform1f(uTime, t)
      gl.uniform1f(uIntensity, readyRef.current ? 1 : 0.45)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      raf = requestAnimationFrame(draw)
    }

    const kick = () => {
      if (!running || raf) return
      raf = requestAnimationFrame(draw)
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        visibleRef.current = entry.isIntersecting
        if (entry.isIntersecting) kick()
      },
      { threshold: 0.02, rootMargin: '40px 0px' }
    )
    io.observe(footer)

    resize()
    window.addEventListener('resize', resize)
    const rect = footer.getBoundingClientRect()
    if (rect.top < window.innerHeight && rect.bottom > 0) {
      visibleRef.current = true
      kick()
    }

    return () => {
      running = false
      cancelAnimationFrame(raf)
      io.disconnect()
      window.removeEventListener('resize', resize)
    }
  }, [reduced])

  return (
    <footer
      ref={ref}
      className={`footer ${ready ? 'ready' : ''} ${reduced ? 'reduced' : ''} ${spotlight ? 'spotlight' : ''}`}
    >
      <div className="glow-base" aria-hidden="true" />
      <canvas ref={canvasRef} className="glow" aria-hidden="true" />
      <div className="copy">
        <h2>
          <span>
            <em>Good work gets noticed.</em>
          </span>
          <span>
            <em>Great work gets remembered.</em>
          </span>
        </h2>
        <div className="links">
          <Link to="/about">About</Link>
          <Link to="/contact">Get in touch</Link>
        </div>
        <div className="rule" />
        <p className="tag">A global driven creative agency based in India</p>
        <p className="addr">#123 Address, Road, Area Bangalore 560004</p>
      </div>
      {fixedPill && (
        <div className="pill-wrap">
          {onOpenPanel ? (
            <Pill>
              We create across{' '}
              <button
                type="button"
                className={`link ${mode === 'industries' ? 'on' : ''}`}
                onClick={() => toggle('industries')}
              >
                industries<span className="caret">^</span>
              </button>{' '}
              in every{' '}
              <button
                type="button"
                className={`link ${mode === 'form' ? 'on' : ''}`}
                onClick={() => toggle('form')}
              >
                form<span className="caret">^</span>
              </button>
            </Pill>
          ) : (
            <Pill>We create across industries^ in every form^</Pill>
          )}
        </div>
      )}
    </footer>
  )
}
