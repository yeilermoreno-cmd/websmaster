/* ============================================================
   WEBSMASTER — Motor 3D en tiempo real
   Raymarching + PBR + reflejos de doble rebote, en WebGL puro.
   Cero dependencias. Todo el render vive en un solo fragment shader.
   ============================================================ */
(function () {
  'use strict';

  var canvas = document.getElementById('gl');
  if (!canvas) return;

  var gl = canvas.getContext('webgl', {
    antialias: false,
    alpha: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false
  }) || canvas.getContext('experimental-webgl');

  if (!gl) { fail(); return; }

  function fail() {
    document.body.classList.add('no-webgl', 'gl-ready');
    document.body.classList.remove('is-loading');
  }

  /* ---------------------------------------------------------
     VERTEX — triángulo de pantalla completa
     --------------------------------------------------------- */
  var VERT = [
    'attribute vec2 aPos;',
    'void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }'
  ].join('\n');

  /* ---------------------------------------------------------
     FRAGMENT — la escena completa
     --------------------------------------------------------- */
  var FRAG = [
    'precision highp float;',

    'uniform vec2  uRes;',
    'uniform float uTime;',
    'uniform vec2  uMouse;',
    'uniform float uScroll;',
    'uniform float uPulse;',
    'uniform float uRough;',
    'uniform float uGlow;',
    'uniform float uHue;',
    'uniform float uReflect;',
    'uniform float uShadow;',
    'uniform float uWire;',
    'uniform float uFade;',

    '#define PI 3.14159265',
    '#define MAXD 46.0',
    '#define GROUND -2.15',

    'const vec3 SUN = vec3(0.5145, 0.6860, -0.5145);',

    'vec3 lightCol(){ return mix(vec3(1.00,0.60,0.30), vec3(0.55,0.78,1.00), uHue); }',

    'mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }',

    /* ---------- primitivas SDF ---------- */
    'float sdCapsule(vec3 p, vec3 a, vec3 b, float r){',
    '  vec3 pa = p-a, ba = b-a;',
    '  float h = clamp(dot(pa,ba)/dot(ba,ba), 0.0, 1.0);',
    '  return length(pa - ba*h) - r;',
    '}',
    'float sdTorus(vec3 p, vec2 t){',
    '  vec2 q = vec2(length(p.xz)-t.x, p.y);',
    '  return length(q)-t.y;',
    '}',
    'float smin(float a, float b, float k){',
    '  float h = clamp(0.5 + 0.5*(b-a)/k, 0.0, 1.0);',
    '  return mix(b,a,h) - k*h*(1.0-h);',
    '}',

    /* ---------- la "W" de Websmaster, como escultura ---------- */
    'float sdW(vec3 p, float r){',
    '  vec3 a = vec3(-1.30, 1.05, 0.0);',
    '  vec3 b = vec3(-0.65,-1.05, 0.0);',
    '  vec3 c = vec3( 0.00, 0.42, 0.0);',
    '  vec3 d = vec3( 0.65,-1.05, 0.0);',
    '  vec3 e = vec3( 1.30, 1.05, 0.0);',
    '  float s = sdCapsule(p,a,b,r);',
    '  s = smin(s, sdCapsule(p,b,c,r), 0.10);',
    '  s = smin(s, sdCapsule(p,c,d,r), 0.10);',
    '  s = smin(s, sdCapsule(p,d,e,r), 0.10);',
    '  return s;',
    '}',

    /* ---------- mapa de la escena: x = distancia, y = material ---------- */
    'vec2 map(vec3 p){',
    '  vec2 res = vec2(p.y - float(GROUND), 2.0);',

    /* la W oscila en lugar de girar: siempre se lee como letra */
    '  vec3 q = p;',
    '  q.y -= 0.10*sin(uTime*0.7);',
    '  q.xz *= rot(sin(uTime*0.20)*0.62 + uMouse.x*0.62);',
    '  q.yz *= rot(sin(uTime*0.27)*0.13 + uMouse.y*0.24);',
    '  float w = sdW(q, 0.185 + 0.055*uPulse);',
    '  if(w < res.x) res = vec2(w, 1.0);',

    '  vec3 t = p;',
    '  t.xz *= rot(-uTime*0.17);',
    '  t.yz *= rot(1.05 + 0.18*sin(uTime*0.31));',
    '  float ring = sdTorus(t, vec2(2.35, 0.030));',
    '  if(ring < res.x) res = vec2(ring, 4.0);',

    '  vec3 t2 = p;',
    '  t2.xz *= rot(uTime*0.11);',
    '  t2.xy *= rot(1.25);',
    '  float ring2 = sdTorus(t2, vec2(3.05, 0.018));',
    '  if(ring2 < res.x) res = vec2(ring2, 4.0);',

    '  for(int i=0;i<5;i++){',
    '    float fi = float(i);',
    '    float a = uTime*(0.42 + fi*0.06) + fi*1.2566;',
    '    vec3 c = vec3(cos(a)*(2.9+fi*0.24), sin(a*1.4 + fi*2.0)*1.15 - 0.2, sin(a)*(2.9+fi*0.24));',
    '    float s = length(p-c) - (0.055 + 0.014*sin(uTime*2.0+fi));',
    '    if(s < res.x) res = vec2(s, 3.0);',
    '  }',
    '  return res;',
    '}',

    /* ---------- trazado ---------- */
    'vec3 trace(vec3 ro, vec3 rd){',
    '  float t = 0.02, id = -1.0, st = 0.0;',
    '  for(int i=0;i<84;i++){',
    '    vec3 p = ro + rd*t;',
    '    vec2 h = map(p);',
    '    if(h.x < 0.0012*t + 0.0009){ id = h.y; break; }',
    '    t += h.x*0.93;',
    '    st += 1.0;',
    '    if(t > MAXD) break;',
    '  }',
    '  return vec3(t, id, st);',
    '}',

    'vec3 traceRef(vec3 ro, vec3 rd){',
    '  float t = 0.05, id = -1.0;',
    '  for(int i=0;i<34;i++){',
    '    vec2 h = map(ro + rd*t);',
    '    if(h.x < 0.004*t + 0.003){ id = h.y; break; }',
    '    t += h.x;',
    '    if(t > 26.0) break;',
    '  }',
    '  return vec3(t, id, 0.0);',
    '}',

    'vec3 calcNormal(vec3 p){',
    '  vec2 e = vec2(1.0,-1.0)*0.0018;',
    '  return normalize(',
    '    e.xyy*map(p+e.xyy).x + e.yyx*map(p+e.yyx).x +',
    '    e.yxy*map(p+e.yxy).x + e.xxx*map(p+e.xxx).x);',
    '}',

    'float softShadow(vec3 ro, vec3 rd){',
    '  float res = 1.0, t = 0.05;',
    '  for(int i=0;i<22;i++){',
    '    float h = map(ro + rd*t).x;',
    '    res = min(res, 9.0*h/t);',
    '    t += clamp(h, 0.03, 0.65);',
    '    if(res < 0.004 || t > 16.0) break;',
    '  }',
    '  return clamp(res, 0.0, 1.0);',
    '}',

    'float calcAO(vec3 p, vec3 n){',
    '  float occ = 0.0, sca = 1.0;',
    '  for(int i=0;i<5;i++){',
    '    float hr = 0.022 + 0.13*float(i)/4.0;',
    '    occ += (hr - map(p + n*hr).x)*sca;',
    '    sca *= 0.80;',
    '  }',
    '  return clamp(1.0 - 2.6*occ, 0.0, 1.0);',
    '}',

    /* ---------- cielo / entorno ---------- */
    'vec3 sky(vec3 rd){',
    '  float h = clamp(rd.y*0.5 + 0.5, 0.0, 1.0);',
    '  vec3 col = mix(vec3(0.008,0.011,0.024), vec3(0.030,0.052,0.110), pow(h,0.85));',
    '  col += vec3(0.05,0.09,0.20)*pow(1.0-abs(rd.y), 9.0)*0.75;',
    '  float s = max(dot(rd, SUN), 0.0);',
    '  col += lightCol()*pow(s, 320.0)*26.0;',
    '  col += lightCol()*pow(s, 7.0)*0.26;',
    '  vec3 rim = vec3(-0.686,0.343,0.641);',
    '  col += vec3(0.30,0.17,0.72)*pow(max(dot(rd,rim),0.0), 6.0)*0.55;',
    '  return col;',
    '}',

    /* ---------- materiales ---------- */
    'void material(float id, vec3 p, out vec3 alb, out float rough, out float metal, out vec3 emis){',
    '  emis = vec3(0.0);',
    '  if(id < 1.5){',
    '    alb = vec3(0.62,0.76,1.00);',
    '    rough = clamp(uRough, 0.015, 0.75);',
    '    metal = 0.92;',
    '    emis = vec3(0.20,0.48,1.00)*uGlow*0.30*(0.6 + 0.4*sin(uTime*1.5));',
    '  } else if(id < 2.5){',
    '    vec2 g = abs(fract(p.xz*0.5) - 0.5);',
    '    float line = 1.0 - smoothstep(0.0, 0.028, min(g.x, g.y));',
    '    float fade = exp(-length(p.xz)*0.085);',
    '    alb = vec3(0.016,0.020,0.032);',
    '    rough = clamp(uRough*0.6 + 0.06, 0.03, 0.55);',
    '    metal = 0.15;',
    '    emis = mix(vec3(0.10,0.42,1.00), vec3(1.00,0.42,0.16), 0.5+0.5*sin(length(p.xz)*0.5 - uTime*1.1))',
    '           * line * fade * (0.35 + uGlow*1.5);',
    '  } else if(id < 3.5){',
    '    alb = vec3(1.00,0.55,0.22);',
    '    rough = 0.35; metal = 0.0;',
    '    emis = vec3(1.00,0.48,0.14)*(1.4 + uGlow*2.6);',
    '  } else {',
    '    alb = vec3(0.94,0.96,1.00);',
    '    rough = 0.045; metal = 1.0;',
    '    emis = vec3(0.35,0.62,1.00)*uGlow*0.55;',
    '  }',
    '}',

    /* ---------- BRDF ---------- */
    'float dGGX(float NoH, float a){',
    '  float a2 = a*a;',
    '  float d = NoH*NoH*(a2-1.0)+1.0;',
    '  return a2/(PI*d*d + 1e-6);',
    '}',
    'float gSmith(float NoV, float NoL, float a){',
    '  float k = a*0.5;',
    '  return (NoV/(NoV*(1.0-k)+k)) * (NoL/(NoL*(1.0-k)+k));',
    '}',

    /* ---------- render ---------- */
    'vec3 render(vec3 ro, vec3 rd, out float steps){',
    '  vec3 tr = trace(ro, rd);',
    '  steps = tr.z;',
    '  if(tr.y < 0.0) return sky(rd);',

    '  vec3 p = ro + rd*tr.x;',
    '  vec3 n = calcNormal(p);',

    '  vec3 alb, emis; float rough, metal;',
    '  material(tr.y, p, alb, rough, metal, emis);',

    '  vec3 v = -rd;',
    '  vec3 hv = normalize(v + SUN);',
    '  float NoL = max(dot(n, SUN), 0.0);',
    '  float NoV = max(dot(n, v), 1e-4);',
    '  float NoH = max(dot(n, hv), 0.0);',
    '  float VoH = max(dot(v, hv), 0.0);',
    '  float a = max(rough*rough, 0.0025);',

    /* ramas por uniform: apagar sombras o reflejos ahorra trabajo de verdad */
    '  float sh = 1.0;',
    '  if(uShadow > 0.5) sh = softShadow(p + n*0.03, SUN);',
    '  float ao = calcAO(p, n);',

    '  vec3 f0 = mix(vec3(0.045), alb, metal);',
    '  vec3 F  = f0 + (1.0-f0)*pow(1.0-VoH, 5.0);',
    '  float sp = dGGX(NoH,a)*gSmith(NoV,NoL,a)/(4.0*NoV*NoL + 1e-4);',

    '  vec3 lc = lightCol()*4.4;',
    '  vec3 col = (alb*(1.0-metal)/PI + F*sp) * lc * NoL * sh;',
    '  col += alb*(1.0-metal)*sky(n)*ao*1.05;',
    '  col += emis;',

    /* segundo rebote: reflejo especular */
    '  if(uReflect > 0.5){',
    '    vec3 fres = f0 + (1.0-f0)*pow(1.0 - NoV, 5.0);',
    '    vec3 rdir = reflect(rd, n);',
    '    vec3 ro2  = p + n*0.035;',
    '    vec3 rt   = traceRef(ro2, rdir);',
    '    vec3 refl;',
    '    if(rt.y < 0.0){',
    '      refl = sky(rdir);',
    '    } else {',
    '      vec3 rp = ro2 + rdir*rt.x;',
    '      vec3 rn = calcNormal(rp);',
    '      vec3 ra, re; float rr, rm;',
    '      material(rt.y, rp, ra, rr, rm, re);',
    '      refl = ra*lightCol()*max(dot(rn,SUN),0.0)*1.7 + ra*sky(rn)*0.55 + re;',
    '    }',
    '    col += fres * refl * mix(0.22, 1.0, 1.0-rough) * ao;',
    '  }',

    /* niebla atmosférica */
    '  col = mix(col, sky(rd), 1.0 - exp(-0.0016*tr.x*tr.x));',
    '  return col;',
    '}',

    'vec3 aces(vec3 x){',
    '  return clamp((x*(2.51*x + 0.03))/(x*(2.43*x + 0.59) + 0.14), 0.0, 1.0);',
    '}',

    'void main(){',
    '  vec2 uv = (gl_FragCoord.xy - 0.5*uRes)/uRes.y;',

    '  float asp = uRes.x/max(uRes.y, 1.0);',
    /* en vertical la cámara retrocede para que la escultura entre completa */
    '  float pull = mix(1.62, 1.0, smoothstep(0.60, 1.15, asp));',

    '  float sc = uScroll;',
    '  float ang = uMouse.x*0.55 + sin(uTime*0.05)*0.10 + sc*1.70;',
    '  float R   = (8.4 + sc*2.6)*pull;',
    '  vec3 ro = vec3(sin(ang)*R, 0.70 + uMouse.y*0.95 + sc*3.6, cos(ang)*R);',
    '  vec3 ta = vec3(0.0, -0.05 + sc*0.60, 0.0);',

    '  vec3 ww = normalize(ta - ro);',
    '  vec3 uu = normalize(cross(ww, vec3(0.0,1.0,0.0)));',
    '  vec3 vv = cross(uu, ww);',

    /* en pantallas anchas el sujeto se corre a la derecha:
       la columna izquierda queda libre para el titular */
    '  float off = 0.30*smoothstep(1.05, 1.55, asp)*(1.0 - sc*0.75);',
    '  vec2  uvc = vec2(uv.x - off, uv.y + 0.03);',
    '  vec3 rd = normalize(uvc.x*uu + uvc.y*vv + 1.95*ww);',

    '  float steps = 0.0;',
    '  vec3 col = render(ro, rd, steps);',

    /* modo "rayos": mapa de calor de pasos por rayo */
    '  vec3 heat = vec3(steps/84.0)*vec3(0.22,0.72,1.45);',
    '  col = mix(col, heat, clamp(uWire,0.0,1.0)*0.88);',

    '  col = aces(col*1.06);',
    '  col = pow(col, vec3(1.0/2.2));',
    '  col *= 1.0 - 0.30*dot(uv,uv);',
    '  col += (fract(sin(dot(gl_FragCoord.xy + fract(uTime), vec2(12.9898,78.233)))*43758.5453) - 0.5)*0.014;',
    '  col *= uFade * mix(1.0, 0.55, clamp(sc*1.6, 0.0, 1.0));',

    '  gl_FragColor = vec4(max(col, 0.0), 1.0);',
    '}'
  ].join('\n');

  /* ---------------------------------------------------------
     Compilación
     --------------------------------------------------------- */
  function compile(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error('[websmaster] shader:', gl.getShaderInfoLog(s));
      gl.deleteShader(s);
      return null;
    }
    return s;
  }

  var vs = compile(gl.VERTEX_SHADER, VERT);
  var fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) { fail(); return; }

  var prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.bindAttribLocation(prog, 0, 'aPos');
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.error('[websmaster] link:', gl.getProgramInfoLog(prog));
    fail();
    return;
  }
  gl.useProgram(prog);

  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  var U = {};
  ['uRes', 'uTime', 'uMouse', 'uScroll', 'uPulse', 'uRough',
    'uGlow', 'uHue', 'uReflect', 'uShadow', 'uWire', 'uFade'
  ].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });

  /* ---------------------------------------------------------
     Estado
     --------------------------------------------------------- */
  var reduced = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var state = {
    rough: 0.14, glow: 0.55, hue: 0.42,
    reflect: 1, shadow: 1, wire: 0
  };

  var mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  var pulse = 0;
  var scroll = 0, scrollTarget = 0;
  var fade = 0;

  var scale = (window.devicePixelRatio > 1.6) ? 0.62 : 0.78;
  if (reduced) scale = 0.5;
  var MINS = 0.40, MAXS = 0.92;
  var W = 0, H = 0;

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(1, Math.round(canvas.clientWidth * dpr * scale));
    var h = Math.max(1, Math.round(canvas.clientHeight * dpr * scale));
    if (w === W && h === H) return;
    W = w; H = h;
    canvas.width = W; canvas.height = H;
    gl.viewport(0, 0, W, H);
  }

  window.addEventListener('resize', function () { W = 0; resize(); }, { passive: true });

  /* ---------- puntero ---------- */
  function pointer(x, y) {
    mouse.tx = (x / window.innerWidth) * 2 - 1;
    mouse.ty = -((y / window.innerHeight) * 2 - 1);
  }
  window.addEventListener('mousemove', function (e) { pointer(e.clientX, e.clientY); }, { passive: true });
  window.addEventListener('touchmove', function (e) {
    if (e.touches[0]) pointer(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });

  function hit() { pulse = 1; }
  window.addEventListener('pointerdown', hit, { passive: true });

  /* ---------- scroll ---------- */
  function onScroll() {
    var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollTarget = Math.min(1, Math.max(0, window.scrollY / max));
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------------------------------------------------------
     Bucle
     --------------------------------------------------------- */
  var start = performance.now();
  var last = start;
  var acc = start, frames = 0, fps = 60;
  var ready = false;

  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }

    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;

    resize();

    /* suavizado */
    var k = 1 - Math.pow(0.001, dt);
    mouse.x += (mouse.tx - mouse.x) * k;
    mouse.y += (mouse.ty - mouse.y) * k;
    scroll += (scrollTarget - scroll) * (1 - Math.pow(0.004, dt));
    pulse += (0 - pulse) * (1 - Math.pow(0.02, dt));
    fade += (1 - fade) * (1 - Math.pow(0.05, dt));

    var t = reduced ? 0 : (now - start) / 1000;

    gl.uniform2f(U.uRes, W, H);
    gl.uniform1f(U.uTime, t);
    gl.uniform2f(U.uMouse, mouse.x, mouse.y);
    gl.uniform1f(U.uScroll, scroll);
    gl.uniform1f(U.uPulse, pulse);
    gl.uniform1f(U.uRough, state.rough);
    gl.uniform1f(U.uGlow, state.glow);
    gl.uniform1f(U.uHue, state.hue);
    gl.uniform1f(U.uReflect, state.reflect);
    gl.uniform1f(U.uShadow, state.shadow);
    gl.uniform1f(U.uWire, state.wire);
    gl.uniform1f(U.uFade, fade);

    gl.drawArrays(gl.TRIANGLES, 0, 3);

    if (!ready) {
      ready = true;
      document.body.classList.add('gl-ready');
      document.body.classList.remove('is-loading');
      if (typeof state.onReady === 'function') state.onReady();
    }

    /* --- escala adaptativa: mantener ~60fps sin quemar la GPU --- */
    frames++;
    if (now - acc >= 700) {
      fps = frames * 1000 / (now - acc);
      acc = now; frames = 0;
      if (fps < 42 && scale > MINS) { scale = Math.max(MINS, scale - 0.08); W = 0; }
      else if (fps > 58 && scale < MAXS) { scale = Math.min(MAXS, scale + 0.04); W = 0; }
      if (typeof state.onStats === 'function') {
        state.onStats({ fps: Math.round(fps), scale: scale, steps: 84 });
      }
    }
  }
  requestAnimationFrame(frame);

  /* ---------------------------------------------------------
     API pública para la interfaz
     --------------------------------------------------------- */
  window.WM_SCENE = {
    set: function (key, value) { if (key in state) state[key] = value; },
    get: function (key) { return state[key]; },
    pulse: hit,
    onStats: function (fn) { state.onStats = fn; },
    onReady: function (fn) { if (ready) fn(); else state.onReady = fn; },
    available: true
  };
})();
