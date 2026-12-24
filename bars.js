'use strict';
/* The snow leopard, the helper of the student. One drawn picture (assets/bars/*.svg) is bent by a small WebGL shader: it breathes, blinks,
   flicks an ear, sways the tail, waves and walks on two legs. Without WebGL, on a slow device or with the animation off it is a still picture.
   new SANA_BARS(box, pose, label); .pose(name); .wave(); .walking = true; .stop(). Poses: hi, sit, walk (small, for the road), happy, think, sleep. */
(() => {
  const FRAG = `precision highp float; varying vec2 uv; uniform sampler2D a,b,c; uniform float t,blink,ear,wave,arm,walk;
  float ss(float x,float y,float v){float k=clamp((v-x)/(y-x),0.,1.);return k*k*(3.-2.*k);}
  vec4 at(sampler2D s,vec2 p){vec2 q=(p-vec2(138.,55.))/vec2(740.,1080.);return q.x<0.||q.y<0.||q.x>1.||q.y>1.?vec4(0.):texture2D(s,q);}
  void main(){vec2 o=vec2(138.,55.)+uv*vec2(740.,1080.),p=o;float br=sin(t*2.6),st=sin(t*11.);
    p.x+=st*13.*walk*ss(1090.,300.,o.y);p.y+=walk*max(0.,(o.x>450.?1.:-1.)*st)*52.*ss(912.,1030.,o.y)*ss(690.,650.,o.x);
    p.y+=br*4.5*ss(880.,600.,o.y);p.x=450.+(p.x-450.)*(1.-.01*br*exp(-pow((o.y-740.)/120.,2.)));
    float w=ss(620.,545.,o.y)*ss(750.,715.,o.x),g=(.03*sin(t*.9+.6)+.014*sin(t*1.7))*w;vec2 d=p-vec2(450.,560.);p=vec2(450.,560.)+vec2(cos(g)*d.x-sin(g)*d.y,sin(g)*d.x+cos(g)*d.y);
    float e=exp(-pow((o.x-645.)/50.,2.)-pow((o.y-165.)/50.,2.))*ear;p-=vec2(13.,7.)*e;
    p.x+=15.*sin(t*2.1-(1050.-o.y)/260.)*ss(690.,755.,o.x)*ss(960.,560.,o.y);
    p.x+=5.*sin(t*2.6+o.y/60.)*ss(625.,750.,o.y)*ss(330.,352.,o.x)*ss(440.,412.,o.x)*(1.-ss(768.,800.,o.y));
    vec4 m=mix(at(a,p),at(b,p),blink);
    if(arm>.5){vec2 h=o-vec2(562.,690.-br*2.);float r=wave+.02*sin(t*1.8);vec2 q=vec2(562.,690.)+vec2(cos(r)*h.x-sin(r)*h.y,sin(r)*h.x+cos(r)*h.y);
      vec4 z=at(c,q);m=z+m*(1.-z.a);}
    gl_FragColor=m;}`;
  const VERT = 'attribute vec2 p; varying vec2 uv; void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const pics = {}, live = new Set();
  /* each pose is drawn from its vector picture at the very size it is shown in, so the lines stay sharp on every screen */
  const pic = (n, w) => pics[n + w] ||= new Promise((ok, no) => { const i = new Image(), h = Math.round(w * 1080 / 740); i.onload = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(i, 0, 0, w, h); ok(c); }; i.onerror = no; i.src = `assets/bars/${n}.svg`; });
  const SET = {hi: ['hi', 'hi-shut'], sit: ['sit', 'sit-shut'], walk: ['walk', 'walk-shut'], happy: ['happy', 'happy'], think: ['think', 'think'], sleep: ['sleep', 'sleep']};
  const saved = () => { try { return localStorage.getItem('living-picture') || ''; } catch { return ''; } };
  /* the same switch as for the living picture (living.js) */
  let raf = 0, moving = saved() ? saved() === 'on' : !matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* a leopard whose page is gone lets its picture memory go */
  const loop = now => { raf = 0; for (const b of live) if (b.cv.isConnected) b.draw(now / 1000); else b.stop(); if (moving && live.size) raf = requestAnimationFrame(loop); };
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };

  class Bars {
    constructor(box, pose = 'sit', label = '') {
      this.cv = document.createElement('canvas'); label ? (this.cv.setAttribute('role', 'img'), this.cv.setAttribute('aria-label', label)) : this.cv.setAttribute('aria-hidden', 'true');
      box.classList.add('bars'); box.append(this.cv); this.box = box; this.next = 0; this.waveAt = -9;
      const gl = this.gl = this.cv.getContext('webgl', {premultipliedAlpha: true, antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: !saved()});
      if (gl) {
        /* the phone took the picture memory back: a still leopard instead of an empty place */
        this.cv.addEventListener('webglcontextlost', () => { if (this.dead) return; live.delete(this); this.gl = null; this.ready = false; const c = this.cv.cloneNode(); this.cv.replaceWith(c); this.cv = c; this.pose(this.name); });
        const pr = this.pr = gl.createProgram();
        for (const [k, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(pr, x); }
        gl.linkProgram(pr); gl.useProgram(pr);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(gl.getAttribLocation(pr, 'p')); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        this.u = {}; for (const n of ['t', 'blink', 'ear', 'wave', 'arm', 'walk', 'a', 'b', 'c']) this.u[n] = gl.getUniformLocation(pr, n);
        this.tex = [0, 1, 2].map(i => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.uniform1i(this.u['abc'[i]], i); return x; });
      }
      this.pose(pose);
    }
    async pose(name) {
      this.name = name;
      const r = Math.min(4, Math.max(2, devicePixelRatio || 1)), w = Math.round((this.box.clientWidth || 160) * r);
      let im; try { im = await Promise.all([...SET[name], 'arm'].map(n => pic(n, Math.min(1110, w * 2)))); } catch { return; }
      if (this.name !== name || this.dead) return;
      this.cv.width = w; this.cv.height = Math.round(w * 1080 / 740);
      if (!this.gl) { const c = this.cv.getContext('2d'); for (const x of name === 'hi' ? [im[0], im[2]] : [im[0]]) c.drawImage(x, 0, 0, this.cv.width, this.cv.height); return; }
      const gl = this.gl; im.forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, this.tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, x); });
      this.ready = true; live.add(this); this.blinkAt = performance.now() / 1000 + 1.6; this.earAt = this.blinkAt + 1.5; if (name === 'hi') this.waveAt = performance.now() / 1000 + .5; kick();
    }
    wave() { this.waveAt = performance.now() / 1000; this.earAt = this.waveAt + .4; kick(); }
    draw(s) {
      if (!this.ready) return;
      const {gl, u} = this, hill = (x, l) => x > 0 && x < l ? Math.sin(x / l * Math.PI) : 0; let k = moving ? s : .5;
      gl.viewport(0, 0, this.cv.width, this.cv.height);
      if (s > this.blinkAt + .3) this.blinkAt = s + 2 + Math.random() * 3.5;
      if (s > this.earAt + .4) this.earAt = s + 2.5 + Math.random() * 5;
      const w = s - this.waveAt;
      gl.uniform1f(u.t, k); gl.uniform1f(u.blink, moving ? Math.min(1, hill(s - this.blinkAt, .24) * 1.6) : 0); gl.uniform1f(u.ear, moving ? hill(s - this.earAt, .3) : 0);
      gl.uniform1f(u.wave, moving && w > 0 && w < 1.8 ? .17 * Math.sin(w * 10.5) * Math.sin(w / 1.8 * Math.PI) : 0); gl.uniform1f(u.walk, moving && this.walking ? 1 : 0); gl.uniform1f(u.arm, this.name === 'hi' ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    stop() { this.dead = true; live.delete(this); this.gl?.getExtension('WEBGL_lose_context')?.loseContext(); this.cv.remove(); }
  }
  Bars.moving = on => { moving = on; kick(); };
  Object.defineProperty(Bars, 'isMoving', {get: () => moving});
  Object.defineProperty(Bars, 'count', {get: () => live.size});
  window.SANA_BARS = Bars;
})();
