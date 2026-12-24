// Her profilin kimliğinden üretilen piksel kıyı manzarası.
(() => {
  const DAY = {
    sky: ['#8fcbe8', '#a9d9ee', '#c4e6f2', '#dcf0f4'], sun: '#fff6cf', far: '#7fa9c4', mid: '#5f8f9f',
    sea: ['#3f9fc4', '#2b84b8', '#1f6cab', '#1a5a9b'], glint: '#c9eef3', rock: ['#c9b48a', '#b09a72', '#94805e'],
    grass: ['#8fa257', '#7a8f48'], tree: '#4c6a38', wall: '#ffffff', shade: '#d3e0ea', dome: '#2166c4', door: '#1c55a6', flower: '#d6337c', window: '#7ea6c4',
  };
  const DUSK = {
    ...DAY, sky: ['#5a4a86', '#a85a86', '#e0817c', '#f6b98a'], sun: '#ffe9b0', far: '#7a5a88', mid: '#5c4a78',
    sea: ['#c0708a', '#8a5a90', '#5a4a8a', '#3f3f7c'], glint: '#ffd3a8', rock: ['#a8765e', '#8c5f52', '#6e4a48'],
    grass: ['#7a7a48', '#66683f'], tree: '#3c4a38', wall: '#ffe9dc', shade: '#d6aaa8', window: '#ffd27a',
  };
  const NIGHT = {
    ...DAY, sky: ['#071425', '#0a1c33', '#0f2744', '#163455'], sun: '#e8eef2', far: '#12304c', mid: '#10283f',
    sea: ['#12395e', '#0e2f51', '#0b2645', '#091e39'], glint: '#5f8fb4', rock: ['#54575c', '#44474e', '#33373f'],
    grass: ['#33472f', '#2b3c2a'], tree: '#1c2c20', wall: '#a9bccb', shade: '#7489a0', dome: '#1d4c93', door: '#173c74', flower: '#8c2a5c', window: '#ffd97a', stars: true,
  };

  function random(seed) {
    let h = 2166136261;
    for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return () => {
      h = (h + 0x6d2b79f5) | 0;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Basamaklı tepe çizgisi: gerçek ada silueti gibi yükselip alçalır.
  function ridge(r, width, peaks, height, step) {
    const hills = Array.from({ length: peaks }, () => ({ x: r() * width, w: width * (0.12 + r() * 0.2), h: height * (0.45 + r() * 0.55) }));
    return Array.from({ length: width }, (_, x) => {
      const cell = Math.floor(x / 4) * 4;
      const y = Math.max(...hills.map((p) => p.h * Math.max(0, 1 - ((cell - p.x) / p.w) ** 2)));
      return Math.round(y / step) * step;
    });
  }

  window.drawIsland = (canvas, seed, { rust = false, small = false, time = 'auto', motion = false, weather = 'clear' } = {}) => {
    const night = time === 'night' || (time === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    const dusk = time === 'dusk' || (time === 'auto' && rust && !night);
    const c = night ? NIGHT : dusk ? DUSK : DAY;
    const r = random(seed);
    const W = (canvas.width = small ? 44 : 300);
    const H = (canvas.height = small ? 44 : 84);
    // Gök ile deniz ve ada ayrı katmandır; parıltı ile yelkenli aralarında hareket eder.
    const layer = () => Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d');
    const [back, front] = [layer(), layer()];
    let g = back;
    const px = (color, x, y, w = 1, h = 1) => { g.fillStyle = color; g.fillRect(Math.round(x), Math.round(y), w, h); };
    const sea = Math.round(H * 0.66);

    c.sky.forEach((color, i) => px(color, 0, (sea / 4) * i, W, sea / 4 + 1));
    if (c.stars) for (let i = 0; i < W / 4; i++) px('#cfe0ee', r() * W, r() * sea * 0.7);
    const size = small ? 6 : 9;
    const sunX = W * (0.12 + r() * 0.2);
    const sunY = sea * (dusk ? 0.62 : 0.2);
    px(c.sun, sunX + 1, sunY, size - 2, size);
    px(c.sun, sunX, sunY + 1, size, size - 2);
    for (const [color, h] of [[c.far, 0.3], [c.mid, 0.17]]) ridge(r, W, small ? 2 : 6, H * h, 2).forEach((y, x) => y && px(color, x, sea - y, 1, y));

    c.sea.forEach((color, i) => px(color, 0, sea + ((H - sea) / 4) * i, W, (H - sea) / 4 + 1));
    const glints = Array.from({ length: Math.ceil(W / 5) }, () => [r() * W, sea + 1 + r() * (H - sea - 2), 2 + r() * 4]);
    g = front;

    // Öndeki ada
    const iw = Math.round(W * (small ? 0.86 : 0.5));
    const ix = small ? Math.round(W * 0.07) : Math.round(W * (0.4 + r() * 0.08));
    const base = sea + Math.round((H - sea) * 0.45);
    const land = ridge(r, iw, small ? 2 : 4, H * 0.36, 3).map((h, x) => Math.max(h, x > 3 && x < iw - 4 ? 4 : 2));
    land.forEach((h, x) => {
      for (let y = 0; y < h; y++) px(c.rock[(y >> 1) % 3], ix + x, base - y - 1);
      px(c.grass[(x >> 2) % 2], ix + x, base - h - 1, 1, 2);
      px(c.glint, ix + x, base, 1, 1);
    });

    const house = (x, w, h, dome) => {
      const y = base - Math.min(land[x], land[Math.min(iw - 1, x + w)]) - h;
      px(c.wall, ix + x, y, w, h + 2);
      px(c.shade, ix + x + w - 2, y, 2, h + 2);
      if (dome) { px(c.dome, ix + x + 1, y - 2, w - 2, 2); px(c.dome, ix + x + 2, y - 3, w - 4, 1); }
      px(c.window, ix + x + 1, y + 2, 1, 2);
      px(c.door, ix + x + 3, y + h - 2, 2, 4);
      if (r() < 0.6) px(c.flower, ix + x, y + h - 3, 1, 3);
    };
    const step = small ? 11 : 10;
    for (let x = 4; x < iw - 12; x += step + Math.floor(r() * 4)) {
      const roll = r();
      if (roll < 0.62) house(x, 7 + Math.floor(r() * 3), 5 + Math.floor(r() * 4), r() < 0.35);
      else {
        const y = base - land[x + 2];
        px(c.tree, ix + x + 1, y - 9, 3, 9);
        px(c.tree, ix + x + 2, y - 11, 1, 2);
      }
    }
    const boat = small ? null : { x: W * (0.1 + r() * 0.2), y: sea + (H - sea) * 0.55 };

    const flakes = small ? [] : falling(weather, c);
    const out = canvas.getContext('2d');
    const frame = (t) => {
      g = out;
      g.drawImage(back.canvas, 0, 0);
      glints.forEach(([x, y, w], i) => (t + i * 7) % 40 < 32 && px(c.glint, x + Math.round(Math.sin((t + i * 9) / 12)), y, w));
      g.drawImage(front.canvas, 0, 0);
      if (boat) {
        const bx = ((boat.x + t * 0.06 + 14) % (W + 28)) - 14;
        const by = boat.y + (Math.floor(t / 14) % 2);
        px(c.wall, bx + 4, by - 8, 1, 8);
        for (let i = 0; i < 6; i++) px(c.wall, bx + 5, by - 7 + i, 1 + i);
        px(c.door, bx, by, 13, 2);
        px(c.door, bx + 1, by + 2, 11, 1);
      }
      for (const f of flakes) px(f.color, (((f.x + t * f.dx + Math.sin((t + f.x) / 9) * f.sway) % W) + W) % W, (f.y + t * f.dy) % H, f.w, f.h);
    };
    frame(0);
    if (small || !motion || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let t = 0;
    const timer = setInterval(() => {
      if (!canvas.isConnected) return clearInterval(timer);
      if (!document.hidden) frame(++t);
    }, 110);
  };

  // Yağış ayrı üreteç kullanır, böylece hava değişince ada aynı kalır.
  function falling(weather, c) {
    const month = new Date().getMonth();
    const kind = weather !== 'season' ? weather : [11, 0, 1].includes(month) ? 'snow' : month < 5 ? 'petals' : month < 8 ? 'clear' : 'rain';
    const look = {
      snow: { n: 110, color: ['#ffffff', '#e4eef6'], dx: 0.1, dy: 0.45, sway: 2, w: 1, h: 1 },
      rain: { n: 120, color: [c.glint, '#9fc3dc'], dx: -0.5, dy: 4, sway: 0, w: 1, h: 3 },
      petals: { n: 45, color: [c.flower, '#f08ab4'], dx: 0.5, dy: 0.35, sway: 4, w: 2, h: 1 },
    }[kind];
    const r = random('hava');
    return look ? Array.from({ length: look.n }, (_, i) => ({ ...look, color: look.color[i % 2], x: r() * 300, y: r() * 84, dy: look.dy * (0.7 + r() * 0.6) })) : [];
  }
})();
