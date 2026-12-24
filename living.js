/* The living picture of the home page: the painted sky slowly flows along its own strokes, the stars and the yurt door glow,
   a tap sends a wave through the paint. The switch in the header (home.js) turns it on and off.
   The still picture stays under the canvas: without WebGL, on a slow device or with the switch off nothing is lost. */
(() => {
  const TAPS = 3, FRAME = 32, PIXELS = 9e5;

  /* What moves where, read from the picture itself (RGBA, w × h). Returns RGBA bytes: direction of the paint (r, g; 128 = still), glow (b), wind in the grass (a). */
  function map(px, w, h) {
    const n = w * h, light = new Float32Array(n), out = new Uint8ClampedArray(n * 4);
    for (let i = 0; i < n; i++) light[i] = .3 * px[i * 4] + .59 * px[i * 4 + 1] + .11 * px[i * 4 + 2];
    const blur = (from, r) => {
      const a = new Float32Array(n), b = new Float32Array(n);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, c = 0; for (let k = -r; k <= r; k++) { const q = x + k; if (q >= 0 && q < w) { s += from[y * w + q]; c++; } } a[y * w + x] = s / c; }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, c = 0; for (let k = -r; k <= r; k++) { const q = y + k; if (q >= 0 && q < h) { s += a[q * w + x]; c++; } } b[y * w + x] = s / c; }
      return b;
    };
    let xx = new Float32Array(n), yy = new Float32Array(n), xy = new Float32Array(n);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x, gx = light[i + 1] - light[i - 1], gy = light[i + w] - light[i - w];
      xx[i] = gx * gx; yy[i] = gy * gy; xy[i] = gx * gy;
    }
    xx = blur(xx, 3); yy = blur(yy, 3); xy = blur(xy, 3);
    /* a stroke lies across the steepest change of light */
    let vx = new Float32Array(n), vy = new Float32Array(n);
    for (let i = 0; i < n; i++) { const a = .5 * Math.atan2(2 * xy[i], xx[i] - yy[i]) + Math.PI / 2, s = Math.cos(a) < 0 ? -1 : 1; vx[i] = Math.cos(a) * s; vy[i] = Math.sin(a) * s; }
    /* neighbours have to flow the same way, or the picture would tear; where they cannot agree the paint stands still */
    for (let round = 0; round < 14; round++) {
      const mx = blur(vx, 3), my = blur(vy, 3);
      for (let i = 0; i < n; i++) if (vx[i] * mx[i] + vy[i] * my[i] < 0) { vx[i] = -vx[i]; vy[i] = -vy[i]; }
    }
    vx = blur(vx, 2); vy = blur(vy, 2);
    const warm = new Float32Array(n), sky = new Float32Array(n), grass = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2], y = Math.floor(i / w) / h;
      warm[i] = Math.min(1, Math.max(0, (Math.min(r, g) - b - 45) / 70)) * (r + g > 330 ? 1 : 0);
      sky[i] = Math.min(1, Math.max(0, (.42 - y) / .06));
      grass[i] = Math.min(1, Math.max(0, (y - .58) / .1)) * (g >= r - 6 && g > b && r < 150 ? 1 : 0);
    }
    /* no paint flows within five dots of a star, or it would be smeared over the sky */
    const calm = new Float32Array(n);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (warm[y * w + x] > .25 && y < h * .42)
      for (let b = Math.max(0, y - 5); b <= Math.min(h - 1, y + 5); b++) for (let a = Math.max(0, x - 5); a <= Math.min(w - 1, x + 5); a++) if ((a - x) ** 2 + (b - y) ** 2 <= 26) calm[b * w + a] = 1;
    const near = blur(calm, 2), glow = blur(warm, 1), wind = blur(grass, 3);
    for (let i = 0; i < n; i++) {
      const go = sky[i] * (1 - Math.min(1, near[i] * 1.4));
      out[i * 4] = 128 + 127 * vx[i] * go; out[i * 4 + 1] = 128 + 127 * vy[i] * go;
      out[i * 4 + 2] = 255 * glow[i]; out[i * 4 + 3] = 255 * wind[i];
    }
    return out;
  }

  const VERTEX = 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
  const PAINT = `precision highp float;varying vec2 v;
uniform sampler2D img,map;uniform vec4 crop;uniform float t,tall;uniform vec3 tap[${TAPS}];
float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
void main(){
  vec2 p=crop.xy+v*crop.zw,size=vec2(1.,tall);float shine=0.;
  for(int i=0;i<${TAPS};i++){
    float age=tap[i].z;if(age<0.||age>4.)continue;
    vec2 d=(p-tap[i].xy)*size;float r=length(d)+1e-4,front=r-age*.24;
    float ring=exp(-front*front*420.)*exp(-age*.8)*min(1.,age*6.);
    p-=d/r*sin(front*48.)*ring*.03/size;shine+=ring;
  }
  vec4 m=texture2D(map,p);
  p.x+=(sin(p.x*34.+p.y*22.-t*1.5)*.6+sin(p.x*71.-t*2.3)*.4)*m.a*.0042;
  vec2 go=(m.rg-.50196)*2./size*.062;
  float turn=fract(t*.17+soft(p*size*42.)*.7),other=fract(turn+.5);
  vec3 c=mix(texture2D(img,p-go*(turn-.5)).rgb,texture2D(img,p-go*(other-.5)).rgb,smoothstep(.25,.75,abs(turn*2.-1.)));
  c+=m.b*vec3(.34,.25,.08)*(sin(t*1.6+p.x*37.+p.y*17.)*.7+sin(t*3.1+p.x*61.)*.3);
  c+=shine*vec3(.10,.12,.14);
  gl_FragColor=vec4(c,1.);
}`;

  let now = null; // the running picture
  const saved = () => { try { return localStorage.getItem('living-picture') || ''; } catch { return ''; } };
  let tired = false, broken = false; // too slow without being asked; cannot draw at all
  /* the choice of the person wins; without one: calm for those who asked their device for less motion or less traffic, and for weak devices */
  const wanted = () => broken ? false : saved() ? saved() === 'on' : !(tired || matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData || navigator.deviceMemory <= 2);

  function stop() { now?.end(); now = null; }

  async function start(hero) {
    if (now?.hero === hero) return;
    stop();
    if (!hero?.isConnected || !wanted()) return sync();
    const canvas = document.createElement('canvas'), me = now = {hero, end: () => { me.over = true; canvas.remove(); }};
    canvas.className = 'hm-living'; canvas.setAttribute('aria-hidden', 'true');
    const gl = canvas.getContext('webgl', {alpha: false, antialias: false, depth: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: !saved()});
    const quit = () => { if (now === me) stop(); tired = true; sync(); }, fail = () => { broken = Boolean(saved()); quit(); };
    if (!gl) return fail();
    const img = new Image();
    img.src = getComputedStyle(hero).backgroundImage.match(/url\("?([^")]+)/)?.[1] || '';
    try { await img.decode(); } catch { return me.over ? undefined : quit(); }
    if (me.over) return;

    const w = 176, h = Math.round(w * img.naturalHeight / img.naturalWidth), small = Object.assign(document.createElement('canvas'), {width: w, height: h}), pen = small.getContext('2d');
    pen.drawImage(img, 0, 0, w, h);
    const field = map(pen.getImageData(0, 0, w, h).data, w, h), program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, PAINT]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return fail();
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, 'a'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    const texture = (unit, put) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); put();
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
    texture(0, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img));
    texture(1, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(field.buffer)));
    const u = name => gl.getUniformLocation(program, name), where = u('crop'), time = u('t'), hits = u('tap');
    gl.uniform1i(u('img'), 0); gl.uniform1i(u('map'), 1); gl.uniform1f(u('tall'), img.naturalHeight / img.naturalWidth);

    let box, crop, detail = 1, seen = true, frame = 0, last = 0, clock = 0, slow = 0, count = 0;
    const taps = Array.from({length: TAPS}, () => [0, 0, -1]);
    /* the same cut of the picture as the background of .hm-hero (home.css): the variables are shared */
    const fit = () => {
      const css = getComputedStyle(hero), num = k => parseFloat(css.getPropertyValue(k)), W = hero.clientWidth, H = hero.clientHeight, tall = num('--pic-h');
      const scale = tall ? tall / img.naturalHeight : Math.max(W / img.naturalWidth, H / img.naturalHeight), pw = img.naturalWidth * scale, ph = img.naturalHeight * scale;
      const x = tall ? W - pw - num('--pic-x') : W - pw, y = tall ? num('--pic-y') : (H - ph) * .62;
      box = {x: Math.max(0, x), y: Math.max(0, y)}; box.w = Math.min(W, x + pw) - box.x; box.h = Math.min(H, y + ph) - box.y;
      crop = [(box.x - x) / pw, (box.y - y) / ph, box.w / pw, box.h / ph];
      canvas.style.cssText = `left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.h}px`;
      const dots = Math.min(devicePixelRatio || 1, 2, Math.sqrt(PIXELS / (box.w * box.h))) * detail;
      canvas.width = Math.max(1, Math.round(box.w * dots)); canvas.height = Math.max(1, Math.round(box.h * dots));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    const paint = () => { gl.uniform4f(where, ...crop); gl.uniform1f(time, clock); gl.uniform3fv(hits, taps.flat()); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const draw = ms => {
      frame = 0;
      if (me.over) return;
      if (!hero.isConnected) return stop();
      if (!seen || document.hidden) { last = 0; return; }
      frame = requestAnimationFrame(draw);
      if (last && ms - last < FRAME - 4) return;
      const gap = last ? ms - last : FRAME; last = ms; clock += Math.min(gap, 80) / 1000;
      for (const p of taps) if (p[2] >= 0) p[2] += Math.min(gap, 80) / 1000;
      paint();
      canvas.classList.add('is-on');
      /* too slow for this device: fewer dots first, then the still picture */
      if (gap > 60) slow++;
      if (++count === 45) { if (slow > 22) { if (detail === 1) { detail = .6; fit(); paint(); } else if (!saved()) return quit(); } slow = count = 0; }
    };
    const go = () => { if (!frame && !me.over) frame = requestAnimationFrame(draw); };
    const tap = e => {
      if (e.target.closest('a,button,input,label,.hm-paper,.hm-blue')) return;
      const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      if (x < 0 || y < 0 || x > 1 || y > 1) return;
      taps.pop(); taps.unshift([crop[0] + x * crop[2], crop[1] + y * crop[3], 0]);
    };
    const size = new ResizeObserver(() => { fit(); paint(); }), view = new IntersectionObserver(list => { if (!hero.isConnected) return stop(); seen = list.at(-1).isIntersecting; if (seen) go(); }), lost = e => { e.preventDefault(); quit(); };
    fit(); hero.prepend(canvas); size.observe(hero); view.observe(hero);
    hero.addEventListener('click', tap); document.addEventListener('visibilitychange', go); canvas.addEventListener('webglcontextlost', lost);
    me.end = () => { me.over = true; cancelAnimationFrame(frame); size.disconnect(); view.disconnect(); hero.removeEventListener('click', tap); document.removeEventListener('visibilitychange', go);
      canvas.removeEventListener('webglcontextlost', lost); gl.getExtension('WEBGL_lose_context')?.loseContext(); canvas.remove(); };
    go(); sync();
  }

  /* the switch in the header and html.is-still, which also calms the star on the path */
  function sync() {
    const on = wanted();
    document.documentElement.classList.toggle('is-still', !on);
    window.SANA_BARS?.moving(on);
    document.querySelectorAll('.hm-motion,[data-me-motion]').forEach(b => b.setAttribute('aria-checked', String(on)));
  }
  function set(on) {
    try { localStorage.setItem('living-picture', on ? 'on' : 'off'); } catch {}
    if (on) start(document.querySelector('.hm-hero')); else stop();
    sync();
  }
  window.SANA_LIVING = {map, start, stop, set, wanted, get running() { return Boolean(now); }};
  start(document.querySelector('.hm-hero'));
})();
