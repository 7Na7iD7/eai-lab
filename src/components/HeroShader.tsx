import { useEffect, useRef } from 'react'

const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'
const FS = `precision highp float;
uniform vec2 uRes;uniform float uT;uniform vec2 uM;uniform float uDark;uniform float uS;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y;
  float t=uT*.06;
  vec2 q=uv*1.5+vec2(0.,uS*.25);
  vec2 w=vec2(fbm(q+t),fbm(q+vec2(5.2,1.3)-t));
  float f=fbm(q+2.1*w+t*.5);
  vec3 teal=vec3(.1,.85,.75),blue=vec3(.3,.58,1.),vio=vec3(.52,.34,1.);
  vec3 base=mix(vec3(.015,.03,.06),vec3(.93,.96,.99),1.-uDark);
  vec3 aur=mix(mix(blue,teal,f),vio,smoothstep(.55,.95,w.x));
  vec3 col=mix(base,aur,smoothstep(.28,.9,f)*mix(.7,.34,1.-uDark));
  vec2 g=uv*6.+vec2(t*3.,uS*.5);
  vec2 id=floor(g),fr=fract(g);
  float glow=0.;
  for(int y=0;y<=1;y++)for(int x=0;x<=1;x++){
    vec2 o=vec2(float(x),float(y));
    vec2 c=id+o;
    vec2 pt=o+.35+.3*sin(uT*.5+6.2831*vec2(h(c),h(c+3.1)));
    float d=length(pt-fr);
    glow+=exp(-d*16.)*(.5+.5*sin(uT*1.4+h(c)*20.));
  }
  col+=glow*mix(vec3(.55,.95,.9),vec3(.1,.45,.5),1.-uDark)*mix(.55,.4,1.-uDark);
  vec2 mm=(uM-.5)*vec2(uRes.x/uRes.y,1.);
  col+=exp(-length(uv-mm)*3.2)*teal*.22*uDark;
  float vg=smoothstep(1.25,.25,length(uv*vec2(.8,1.)));
  col*=mix(.55,1.,vg);
  col+=(h(gl_FragCoord.xy+uT)-.5)*.03;
  gl_FragColor=vec4(col,1.);
}`

export default function HeroShader({
  dark,
  scroll,
}: {
  dark: boolean
  scroll: React.MutableRefObject<number>
}) {
  const host = useRef<HTMLDivElement>(null)
  const darkRef = useRef(dark)
  darkRef.current = dark

  useEffect(() => {
    const hostEl = host.current
    if (!hostEl) return
    const c = document.createElement('canvas')
    c.className = 'hero-canvas'
    c.setAttribute('aria-hidden', 'true')
    hostEl.appendChild(c)
    const gl = c.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' })
    if (!gl) {
      c.remove()
      return
    }
    const mk = (type: number, src: string) => {
      const s = gl.createShader(type)!
      gl.shaderSource(s, src)
      gl.compileShader(s)
      return s
    }
    const pr = gl.createProgram()!
    gl.attachShader(pr, mk(gl.VERTEX_SHADER, VS))
    gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FS))
    gl.linkProgram(pr)
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) {
      c.remove()
      return
    }
    gl.useProgram(pr)
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(pr, 'p')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    const U = (n: string) => gl.getUniformLocation(pr, n)
    const uRes = U('uRes')
    const uT = U('uT')
    const uM = U('uM')
    const uD = U('uDark')
    const uS = U('uS')
    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    let visible = true
    let w = 0
    let h = 0
    const t0 = performance.now()
    let dk = darkRef.current ? 1 : 0
    const fit = () => {
      const scale = 0.42
      w = Math.max(2, Math.floor(c.clientWidth * scale))
      h = Math.max(2, Math.floor(c.clientHeight * scale))
      c.width = w
      c.height = h
      gl.viewport(0, 0, w, h)
    }
    const draw = (now: number) => {
      mouse.x += (mouse.tx - mouse.x) * 0.06
      mouse.y += (mouse.ty - mouse.y) * 0.06
      dk += ((darkRef.current ? 1 : 0) - dk) * 0.08
      gl.uniform2f(uRes, w, h)
      gl.uniform1f(uT, reduced ? 12 : (now - t0) / 1000)
      gl.uniform2f(uM, mouse.x, mouse.y)
      gl.uniform1f(uD, dk)
      gl.uniform1f(uS, scroll.current)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    let last = 0
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      if (!visible || document.hidden || now - last < 33) return
      last = now
      draw(now)
    }
    fit()
    draw(performance.now())
    if (!reduced) raf = requestAnimationFrame(loop)
    const ro = new ResizeObserver(() => {
      fit()
      draw(performance.now())
    })
    ro.observe(c)
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
    io.observe(c)
    const move = (e: PointerEvent) => {
      const r = c.getBoundingClientRect()
      mouse.tx = (e.clientX - r.left) / r.width
      mouse.ty = 1 - (e.clientY - r.top) / r.height
    }
    window.addEventListener('pointermove', move)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      window.removeEventListener('pointermove', move)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
      c.remove()
    }
  }, [scroll])

  return <div ref={host} className="hero-host" />
}
