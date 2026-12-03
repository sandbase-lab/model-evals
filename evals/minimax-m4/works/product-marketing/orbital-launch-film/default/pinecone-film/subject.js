// Pine cone subject module for the Editable Object Films runtime.
// Contract: window.createSubject({THREE, brief, random, loadTexture}) -> {root, update({time, progress})}.
// Reads brief.parameters: scales, seeds, coneLength, openStart, openSpan, wind, spin, caption:[title,line].
// All randomness is consumed during initialization; update() sets complete state from absolute time.
window.createSubject = async ({ THREE: T, brief, random }) => {
  const P = Object.assign({
    scales: 86, seeds: 34, coneLength: 2.4, openStart: 2.0, openSpan: 4.4, wind: 0.3, spin: 0.5,
    caption: ['Pine cone', 'Scales open as the cone dries.', 'Winged seeds lift away on the breeze.']
  }, brief.parameters || {});
  const TAU = Math.PI * 2, X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0);
  const clamp01 = x => Math.min(1, Math.max(0, x));
  const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const R = (a, b) => a + (b - a) * random();
  const root = new T.Group(), cone = new T.Group();
  root.add(cone);
  const yTop = 1.16, H = P.coneLength, N = P.scales;

  // ---------------------------------------------------------------- textures
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const INK = {
    color: {
      outer: [[0, '#21140b'], [0.55, '#4a2f1e'], [1, '#7d583a']],
      inner: [[0, '#35231a'], [0.5, '#7a583b'], [1, '#a8835d']],
      streakD: 'rgba(16,8,3,', streakL: 'rgba(214,176,128,', apo: '#93714c', apoEdge: 'rgba(34,20,12,',
      umbo: '#21120a', umboRim: '#b39069', scar: 'rgba(206,172,130,', rim: '#33200f',
      edge: 'rgba(8,4,2,', speck: 'rgba(12,6,2,'
    },
    bump: {
      outer: [[0, '#4a4a4a'], [0.55, '#7c7c7c'], [1, '#8a8a8a']],
      inner: [[0, '#505050'], [0.5, '#747474'], [1, '#848484']],
      streakD: 'rgba(0,0,0,', streakL: 'rgba(255,255,255,', apo: '#b4b4b4', apoEdge: 'rgba(0,0,0,',
      umbo: '#ffffff', umboRim: '#d8d8d8', scar: 'rgba(255,255,255,', rim: '#666666',
      edge: 'rgba(0,0,0,', speck: 'rgba(0,0,0,'
    },
    rough: {
      outer: [[0, '#f2f2f2'], [0.55, '#e8e8e8'], [1, '#dcdcdc']],
      inner: [[0, '#ececec'], [0.5, '#e2e2e2'], [1, '#d6d6d6']],
      streakD: 'rgba(255,255,255,', streakL: 'rgba(170,170,170,', apo: '#a6a6a6', apoEdge: 'rgba(255,255,255,',
      umbo: '#787878', umboRim: '#909090', scar: 'rgba(190,190,190,', rim: '#e2e2e2',
      edge: 'rgba(255,255,255,', speck: 'rgba(255,255,255,'
    }
  };
  function paintAtlas(mode) {
    const S = 1024, c = mk(S, S), g = c.getContext('2d'), ink = INK[mode];
    const px = x => x * S, py = v => (1 - v) * S;          // v = 0 at the scale base, 1 at the tip
    const outer = x => 0.03 + 0.44 * x, inner = x => 0.53 + 0.44 * x;
    const vgrad = (x0, x1, stops) => {
      const gr = g.createLinearGradient(0, py(0), 0, py(1));
      stops.forEach(([p, col]) => gr.addColorStop(p, col));
      g.fillStyle = gr; g.fillRect(px(x0), 0, px(x1 - x0), S);
    };
    vgrad(0, 0.5, ink.outer); vgrad(0.5, 1, ink.inner);
    g.fillStyle = ink.rim; g.fillRect(px(0.488), 0, px(0.024), S);
    for (let i = 0; i < 1100; i++) {                        // longitudinal fibres
      const x = random() < 0.62 ? outer(random()) : inner(random());
      const v0 = random(), len = R(0.03, 0.24);
      g.strokeStyle = (random() < 0.62 ? ink.streakD : ink.streakL) + R(0.2, 0.85).toFixed(2) + ')';
      g.lineWidth = R(0.6, 2.6);
      g.beginPath(); g.moveTo(px(x), py(v0)); g.lineTo(px(x + R(-0.005, 0.005)), py(Math.min(1, v0 + len))); g.stroke();
    }
    const ax = outer(0.5), av = 0.79;                       // apophysis: the exposed, thickened scale tip
    g.beginPath();
    g.moveTo(px(ax), py(av + 0.2)); g.lineTo(px(outer(0.99)), py(av));
    g.lineTo(px(ax), py(av - 0.25)); g.lineTo(px(outer(0.01)), py(av)); g.closePath();
    g.fillStyle = ink.apo; g.fill();
    g.lineWidth = S * 0.007; g.strokeStyle = ink.apoEdge + '0.6)'; g.stroke();
    g.beginPath(); g.moveTo(px(outer(0.05)), py(av - 0.01)); g.lineTo(px(outer(0.95)), py(av - 0.01));
    g.lineWidth = S * 0.004; g.strokeStyle = ink.apoEdge + '0.35)'; g.stroke();
    g.beginPath(); g.ellipse(px(ax), py(av + 0.035), S * 0.02, S * 0.026, 0, 0, TAU); g.fillStyle = ink.umboRim; g.fill();
    g.beginPath(); g.ellipse(px(ax), py(av + 0.035), S * 0.011, S * 0.015, 0, 0, TAU); g.fillStyle = ink.umbo; g.fill();
    g.beginPath(); g.ellipse(px(inner(0.5)), py(0.36), px(0.15), py(0.2), 0, 0, TAU);   // seed-wing scar
    g.fillStyle = ink.scar + '0.32)'; g.fill();
    for (const [x0, x1] of [[0, 0.07], [0.43, 0.5], [0.5, 0.57], [0.93, 1]]) {      // dark margins
      const gr = g.createLinearGradient(px(x0), 0, px(x1), 0);
      gr.addColorStop(0, ink.edge + '0.42)'); gr.addColorStop(1, ink.edge + '0)');
      g.fillStyle = gr; g.fillRect(px(x0), 0, px(x1 - x0), S);
    }
    for (let i = 0; i < 300; i++) {
      g.fillStyle = ink.speck + R(0.2, 0.7).toFixed(2) + ')';
      g.beginPath(); g.arc(px(random()), py(random()), R(0.6, 2.6), 0, TAU); g.fill();
    }
    const t = new T.CanvasTexture(c);
    if (mode === 'color') t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  function paintWing() {
    const W = 512, Hh = 256, c = mk(W, Hh), g = c.getContext('2d');
    const gr = g.createLinearGradient(0, Hh, 0, 0);
    gr.addColorStop(0, 'rgba(100,68,40,0.96)'); gr.addColorStop(0.4, 'rgba(156,116,76,0.9)'); gr.addColorStop(1, 'rgba(186,148,104,0.76)');
    g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
    for (let i = 0; i < 70; i++) {
      const t1 = R(-0.5, 0.5);
      g.strokeStyle = `rgba(86,56,32,${R(0.14, 0.5).toFixed(2)})`; g.lineWidth = R(0.5, 2);
      g.beginPath(); g.moveTo(W * (0.5 + R(-0.05, 0.05)), Hh);
      g.quadraticCurveTo(W * (0.5 + t1 * 0.45), Hh * 0.5, W * (0.5 + t1), 0); g.stroke();
    }
    const eg = g.createLinearGradient(0, 0, W, 0);
    eg.addColorStop(0, 'rgba(70,44,24,0.55)'); eg.addColorStop(0.18, 'rgba(70,44,24,0)');
    eg.addColorStop(0.85, 'rgba(70,44,24,0)'); eg.addColorStop(1, 'rgba(70,44,24,0.4)');
    g.fillStyle = eg; g.fillRect(0, 0, W, Hh);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  function paintBackdrop() {
    const S = 1024, c = mk(S, S), g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, S);
    gr.addColorStop(0, '#0a1820'); gr.addColorStop(0.42, '#122a33'); gr.addColorStop(0.72, '#1a2a26'); gr.addColorStop(1, '#0b100d');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    const glow = g.createRadialGradient(S * 0.5, S * 0.44, 0, S * 0.5, S * 0.44, S * 0.46);
    glow.addColorStop(0, 'rgba(168,120,74,0.34)'); glow.addColorStop(0.55, 'rgba(110,84,56,0.14)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = glow; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 26; i++) {
      const x = R(-40, S + 40), y = R(60, S - 40), r = R(40, 150), warm = random() < 0.3;
      const rg = g.createRadialGradient(x, y, r * 0.2, x, y, r);
      rg.addColorStop(0, warm ? 'rgba(150,104,58,0.16)' : 'rgba(52,96,84,0.16)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
    const vg = g.createRadialGradient(S / 2, S / 2, S * 0.34, S / 2, S / 2, S * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)');
    g.fillStyle = vg; g.fillRect(0, 0, S, S);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  }
  function paintCaption(lines) {
    const W = 640, Hh = 320, c = mk(W, Hh), g = c.getContext('2d');
    g.textAlign = 'left'; g.textBaseline = 'middle';
    g.shadowColor = 'rgba(0,10,14,0.9)'; g.shadowBlur = 16;
    g.fillStyle = '#f1e6d4';
    g.font = '700 44px "Liberation Sans", "DejaVu Sans", Arial, sans-serif';
    if ('letterSpacing' in g) g.letterSpacing = '8px';
    g.fillText(String(lines[0] || '').toUpperCase(), 16, 62);
    if ('letterSpacing' in g) g.letterSpacing = '0px';
    g.font = '400 31px "Liberation Sans", "DejaVu Sans", Arial, sans-serif';
    g.fillStyle = 'rgba(230,220,204,0.93)';
    g.fillText(String(lines[1] || ''), 18, 138, W - 30);
    g.fillText(String(lines[2] || ''), 18, 186, W - 30);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }

  const atlas = { map: paintAtlas('color'), bump: paintAtlas('bump'), rough: paintAtlas('rough') };
  const scaleMat = new T.MeshStandardMaterial({
    map: atlas.map, bumpMap: atlas.bump, bumpScale: 2.2, roughnessMap: atlas.rough, roughness: 1, metalness: 0,
    vertexColors: true, side: T.DoubleSide
  });
  const wingMat = new T.MeshStandardMaterial({ map: paintWing(), transparent: true, side: T.DoubleSide, roughness: 0.62, metalness: 0 });
  const nutMat = new T.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.55, metalness: 0 });
  const coreMat = new T.MeshStandardMaterial({ color: 0x3a2618, roughness: 0.95, metalness: 0 });
  const barkMat = new T.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.95, metalness: 0 });
  const needleMat = new T.MeshStandardMaterial({ color: 0x2e4c2b, roughness: 0.5, metalness: 0 });

  // ---------------------------------------------------------------- scale geometry
  function buildScale(o) {
    const nu = 16, nw = 10, pos = [], uvs = [], cols = [], idx = [];
    const shape = u => Math.max(0.05, Math.pow(Math.sin(Math.PI * Math.pow(u, o.shapePow)), 0.8));
    const point = (u, w, side) => {
      const hw = 0.5 * o.width * shape(u);
      const x = w * hw + o.asym * u * u * o.width * 0.1;
      const zm = -o.cup * w * w * hw - o.recurve * u * u * o.length;
      const th = o.thick * (0.3 + 0.7 * smooth(0.3, 0.85, u)) * (1 - 0.45 * w * w);
      const umbo = o.umbo * Math.exp(-Math.pow((u - 0.8) / 0.09, 2)) * Math.exp(-Math.pow(w / 0.38, 2));
      const ridge = o.ridge * Math.exp(-Math.pow(w / 0.14, 2)) * smooth(0.5, 0.75, u) * (1 - smooth(0.92, 1, u));
      return [x, -u * o.length, zm + side * th * 0.5 + (side > 0 ? umbo + ridge : 0)];
    };
    const grid = side => {
      const base = pos.length / 3;
      for (let i = 0; i <= nu; i++) for (let j = 0; j <= nw; j++) {
        const u = i / nu, w = -1 + 2 * j / nw, p = point(u, w, side);
        pos.push(p[0], p[1], p[2]);
        uvs.push((side > 0 ? 0.03 : 0.53) + 0.44 * (j / nw), 0.02 + 0.96 * u);
        const ao = side > 0 ? 0.2 + 0.8 * smooth(0.02, 0.72, u) : 0.45 + 0.55 * smooth(0.05, 0.6, u);
        const c = o.tint * ao * (1 - 0.22 * Math.pow(Math.abs(w), 4));
        cols.push(c, c, c);
      }
      for (let i = 0; i < nu; i++) for (let j = 0; j < nw; j++) {
        const a = base + i * (nw + 1) + j, b = a + 1, c2 = a + (nw + 1), d = c2 + 1;
        if (side > 0) idx.push(a, c2, b, b, c2, d); else idx.push(a, b, c2, b, d, c2);
      }
    };
    grid(1); grid(-1);
    const loop = [];
    for (let i = 0; i <= nu; i++) loop.push([i, 0]);
    for (let j = 1; j <= nw; j++) loop.push([nu, j]);
    for (let i = nu - 1; i >= 0; i--) loop.push([i, nw]);
    for (let j = nw - 1; j >= 1; j--) loop.push([0, j]);
    const base = pos.length / 3;
    loop.forEach(([i, j]) => {
      const u = i / nu, w = -1 + 2 * j / nw;
      for (const side of [1, -1]) {
        const p = point(u, w, side);
        pos.push(p[0], p[1], p[2]);
        uvs.push(0.5 + (side > 0 ? 0.008 : -0.008), 0.02 + 0.96 * u);
        const c = o.tint * 0.5; cols.push(c, c, c);
      }
    });
    for (let k = 0; k < loop.length; k++) {
      const k2 = (k + 1) % loop.length, o1 = base + 2 * k, i1 = o1 + 1, o2 = base + 2 * k2, i2 = o2 + 1;
      idx.push(o1, i1, o2, o2, i1, i2);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  // ---------------------------------------------------------------- cone assembly
  const golden = Math.PI * (3 - Math.sqrt(5));
  const scales = [];
  for (let i = 0; i < N; i++) {
    const v = (i + 0.5) / N, theta = i * golden, y = yTop - v * H;
    const rc = 0.05 + 0.13 * (1 - 0.8 * v);
    const len = 1.2 * (0.42 + 0.58 * smooth(0, 0.2, v)) * (1 - 0.68 * Math.pow(v, 1.35)) * R(0.94, 1.06);
    const wid = len * R(0.58, 0.68);
    const geo = buildScale({
      length: len, width: wid, thick: 0.085 * len, cup: R(0.28, 0.4), recurve: R(0.07, 0.13),
      umbo: 0.03 * len, ridge: 0.012 * len, asym: R(-1, 1), shapePow: R(1.75, 2.1), tint: R(0.78, 1.08)
    });
    const mesh = new T.Mesh(geo, scaleMat);
    mesh.position.set(Math.cos(theta) * rc, y, Math.sin(theta) * rc);
    cone.add(mesh);
    scales.push({
      mesh, v, len, wid, thick: 0.085 * len,
      qPivot: new T.Quaternion().setFromAxisAngle(Y, Math.PI / 2 - theta),
      attach: mesh.position.clone(),
      aClosed: 0.46 + R(-0.03, 0.05),
      aOpen: (1.16 - 0.32 * v + R(-0.05, 0.05)) * (0.14 + 0.86 * smooth(0, 0.26, v)),
      t0: P.openStart + v * P.openSpan + R(-0.2, 0.2), dur: R(1.3, 1.9)
    });
  }
  const angleOf = (s, t) => {
    const x = clamp01((t - s.t0) / s.dur);
    return s.aClosed + (s.aOpen - s.aClosed) * (x * x * (3 - 2 * x) + 0.07 * Math.sin(Math.PI * x) * x);
  };

  // central axis, peduncle, twig and needle fascicles
  const corePts = [];
  for (let j = 0; j <= 24; j++) {
    const v = j / 24, r = (0.05 + 0.13 * (1 - 0.8 * v)) * (j === 24 ? 0.25 : 1);
    corePts.push(new T.Vector2(r, yTop - v * H - (j === 24 ? 0.03 : 0)));
  }
  cone.add(new T.Mesh(new T.LatheGeometry(corePts, 20), coreMat));
  const tapered = (curve, segs, radial, r0, r1) => {
    const g = new T.TubeGeometry(curve, segs, 1, radial, false);
    const p = g.attributes.position, c = new T.Vector3(), v = new T.Vector3();
    for (let i = 0; i <= segs; i++) {
      curve.getPointAt(i / segs, c);
      const r = r0 + (r1 - r0) * (i / segs);
      for (let j = 0; j <= radial; j++) {
        const k = i * (radial + 1) + j;
        v.fromBufferAttribute(p, k).sub(c).multiplyScalar(r).add(c);
        p.setXYZ(k, v.x, v.y, v.z);
      }
    }
    g.computeVertexNormals();
    return g;
  };
  const twig = (curve, segs, radial, r0, r1) => cone.add(new T.Mesh(tapered(curve, segs, radial, r0, r1), barkMat));
  twig(new T.QuadraticBezierCurve3(new T.Vector3(0, yTop - 0.03, 0), new T.Vector3(-0.03, yTop + 0.2, 0.02),
    new T.Vector3(0.04, yTop + 0.4, 0.02)), 8, 10, 0.075, 0.06);
  const branch = new T.QuadraticBezierCurve3(new T.Vector3(-2.9, yTop + 0.6, -0.3), new T.Vector3(0.1, yTop + 0.12, 0.05),
    new T.Vector3(2.9, yTop + 0.68, 0.3));
  twig(branch, 40, 12, 0.105, 0.058);
  const sideTwig = new T.QuadraticBezierCurve3(new T.Vector3(-0.95, yTop + 0.4, -0.14), new T.Vector3(-1.35, yTop + 0.85, -0.3),
    new T.Vector3(-1.8, yTop + 1.45, -0.45));
  twig(sideTwig, 16, 8, 0.05, 0.016);
  const needle = (origin, dir, len, bend) => {
    const a = origin.clone(), b = origin.clone().addScaledVector(dir, len * 0.55).add(new T.Vector3(0, bend, 0));
    const c = origin.clone().addScaledVector(dir, len).add(new T.Vector3(0, bend * 2.6, 0));
    cone.add(new T.Mesh(tapered(new T.QuadraticBezierCurve3(a, b, c), 10, 5, 0.014, 0.004), needleMat));
  };
  const fascicle = (o, base, n) => {
    for (let k = 0; k < n; k++) {
      const d = base.clone().add(new T.Vector3(R(-0.3, 0.3), R(-0.2, 0.3), R(-0.3, 0.3))).normalize();
      needle(o.clone().add(new T.Vector3(0, 0.02, 0)), d, R(0.6, 0.98), R(-0.02, 0.05));
    }
  };
  for (let i = 0; i < 18; i++) {
    fascicle(branch.getPointAt(R(0.05, 0.95)), new T.Vector3(R(-0.45, 0.45), R(-0.85, 0.35), R(-0.55, 0.55)).normalize(), 2 + (i % 2));
  }
  for (let i = 0; i < 3; i++) {
    fascicle(sideTwig.getPointAt(R(0.35, 1)), new T.Vector3(R(-0.5, 0.2), R(-0.5, 0.7), R(-0.5, 0.5)).normalize(), 2);
  }

  // ---------------------------------------------------------------- winged seeds
  const wingGeo = (() => {
    const ns = 12, nt = 8, pos = [], uvs = [], idx = [];
    for (let i = 0; i <= ns; i++) for (let j = 0; j <= nt; j++) {
      const s = i / ns, t = j / nt;
      const hw = 0.5 * 0.19 * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.62)), 0.7);
      pos.push((t - 0.5) * 2 * hw + 0.04 * s * s, -s * 0.44, 0.03 * s * (t - 0.5) + 0.012 * Math.sin(Math.PI * s));
      uvs.push(t, s);
    }
    for (let i = 0; i < ns; i++) for (let j = 0; j < nt; j++) {
      const a = i * (nt + 1) + j, b = a + 1, c = a + (nt + 1), d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  })();
  const nutGeo = new T.SphereGeometry(0.03, 12, 10); nutGeo.scale(1, 1.5, 0.7);
  const seeds = [];
  const qT = new T.Quaternion(), qS = new T.Quaternion();
  const usable = scales.filter(s => s.v > 0.1 && s.v < 0.93);
  for (let j = 0; j < P.seeds; j++) {
    const s = usable[Math.floor(random() * usable.length)], side = j % 2 ? 1 : -1;
    const group = new T.Group();
    group.add(new T.Mesh(wingGeo, wingMat), new T.Mesh(nutGeo, nutMat));
    cone.add(group);
    const sd = {
      group, scale: s, side,
      px: side * R(0.13, 0.19) * s.wid, py: -R(0.13, 0.2) * s.len, pz: -(0.15 * s.thick) - 0.032,
      qLocal: new T.Quaternion().setFromAxisAngle(Y, R(-0.3, 0.3)).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), R(-0.18, 0.18))),
      release: s.t0 + s.dur + R(0.15, 1.5),
      phase: R(0, TAU), spinRate: R(17, 24), tilt: R(0.22, 0.42)
    };
    qT.setFromAxisAngle(X, -angleOf(s, sd.release));
    qS.copy(s.qPivot).multiply(qT);
    sd.p0 = new T.Vector3(sd.px, sd.py, sd.pz).applyQuaternion(qS).add(s.attach);
    sd.out = new T.Vector3(sd.p0.x, 0, sd.p0.z).normalize();
    sd.windDir = new T.Vector3(1, 0, R(-0.25, 0.45)).normalize();
    seeds.push(sd);
  }

  // ---------------------------------------------------------------- backdrop, caption, extra lights
  const backdrop = new T.Mesh(new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ map: paintBackdrop(), toneMapped: false, depthWrite: false }));
  backdrop.renderOrder = -10; root.add(backdrop);
  const caption = new T.Mesh(new T.PlaneGeometry(1, 0.5),
    new T.MeshBasicMaterial({ map: paintCaption(P.caption), transparent: true, opacity: 0, toneMapped: false, depthWrite: false }));
  caption.renderOrder = 10; caption.visible = false; root.add(caption);
  const rim = new T.DirectionalLight(0xa8c8e0, 1.0); rim.position.set(-4, 2.5, -5); root.add(rim);
  const under = new T.DirectionalLight(0xffb070, 0.85); under.position.set(4, -3.5, 2.5); root.add(under);

  // ---------------------------------------------------------------- deterministic update
  const camPos = new T.Vector3(), fwd = new T.Vector3(), right = new T.Vector3(), up = new T.Vector3();
  const qF = new T.Quaternion(), qA = new T.Quaternion(), tmp = new T.Vector3();
  const cam = brief.camera || {};
  return {
    root,
    update({ time: t, progress }) {
      cone.rotation.y = -0.4 + P.spin * progress * 1.3;
      for (const s of scales) {
        qT.setFromAxisAngle(X, -angleOf(s, t));
        s.mesh.quaternion.copy(s.qPivot).multiply(qT);
      }
      for (const sd of seeds) {
        const s = sd.scale, a = angleOf(s, t);
        qT.setFromAxisAngle(X, -a);
        qS.copy(s.qPivot).multiply(qT);
        if (t <= sd.release) {
          sd.group.position.set(sd.px, sd.py, sd.pz).applyQuaternion(qS).add(s.attach);
          sd.group.quaternion.copy(qS).multiply(sd.qLocal);
        } else {
          const e = t - sd.release, k = smooth(0, 0.6, e);
          qA.copy(qS).multiply(sd.qLocal);
          qF.setFromAxisAngle(Y, sd.phase + sd.spinRate * e)
            .multiply(qT.setFromAxisAngle(X, -(Math.PI / 2 + sd.tilt + 0.2 * Math.sin(3 * e + sd.phase))));
          sd.group.quaternion.copy(qA).slerp(qF, k);
          const wob = 0.07 * Math.min(1, e);
          sd.group.position.copy(sd.p0)
            .addScaledVector(sd.out, 0.5 * (1 - Math.exp(-2.4 * e)))
            .addScaledVector(sd.windDir, P.wind * Math.pow(e, 1.35))
            .add(tmp.set(Math.cos(sd.phase + 4.2 * e) * wob, -(0.26 * e + 0.045 * e * e), Math.sin(sd.phase + 4.2 * e) * wob));
        }
      }
      // The runtime camera orbits the origin; place the backdrop and caption relative to it.
      const ang = (progress - 0.5) * (cam.orbit ?? 0.35), d = cam.distance ?? 6;
      camPos.set(Math.sin(ang) * d, cam.height ?? 1, Math.cos(ang) * d);
      fwd.copy(camPos).normalize().negate();
      right.crossVectors(fwd, Y).normalize();
      up.crossVectors(right, fwd).normalize();
      const half = Math.tan((cam.fov ?? 40) * Math.PI / 360);
      backdrop.position.copy(camPos).addScaledVector(fwd, 46);
      backdrop.scale.set(2 * 46 * half * 1.2, 2 * 46 * half * 1.2, 1);
      backdrop.lookAt(camPos);
      const capD = 4, capW = 2 * capD * half;
      const capW2 = capW * 0.36;
      caption.position.copy(camPos).addScaledVector(fwd, capD)
        .addScaledVector(up, -capD * half + 0.1 + capW2 * 0.25)
        .addScaledVector(right, -capD * half + 0.1 + capW2 * 0.5);
      caption.scale.set(capW2, capW2, 1);
      caption.lookAt(camPos);
      const o = smooth(9.2, 10.2, t) * (1 - smooth(brief.duration - 0.5, brief.duration, t) * 0.0);
      caption.material.opacity = o; caption.visible = o > 0.002;
    }
  };
};
