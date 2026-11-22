// Small pixel sprites keep the snow and the tree in the same visual style.
(() => {
  const canvas = document.querySelector('.holiday-sky');
  const tree = document.querySelector('.christmas-tree');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const crystal = [
    '...#.#...', '#..#.#..#', '.#..#..#.', '..#.#.#..', '#########',
    '..#.#.#..', '.#..#..#.', '#..#.#..#', '...#.#...'
  ];
  const flurry = ['..#..', '.###.', '#####', '.###.', '..#..'];
  const glint = ['...#...', '...#...', '..###..', '#######', '..###..', '...#...', '...#...'];

  function sprite(pattern, edge, center) {
    const tile = document.createElement('canvas');
    const size = pattern.length;
    tile.width = tile.height = size;
    const pen = tile.getContext('2d');
    pattern.forEach((row, y) => [...row].forEach((pixel, x) => {
      if (pixel !== '#') return;
      pen.fillStyle = Math.abs(x - size / 2 + .5) + Math.abs(y - size / 2 + .5) < 2 ? center : edge;
      pen.fillRect(x, y, 1, 1);
    }));
    return tile;
  }

  function palette(ice, frost, gold, pink, light) {
    return {
      dust: ice,
      flurry: sprite(flurry, ice, frost),
      crystal: sprite(crystal, ice, frost),
      glints: [sprite(glint, gold, light), sprite(glint, pink, light)]
    };
  }

  const lightSky = palette('#8aacc5', '#ccdfeb', '#d6a34e', '#bb98c3', '#f1c77d');
  const darkSky = palette('#b9d9ee', '#f8feff', '#f8ce81', '#e9bdeb', '#fff5d5');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let flakes = [];
  let width = 0;
  let height = 0;
  let frame = 0;
  let previous = null;
  let elapsed = 0;

  // Loose paths overlap the branches, then carry on past the pot into the page.
  const treeFlakes = Array.from({length: 24}, (_, i) => ({
    lane: (i * .618034) % 1,
    start: (i + Math.random()) / 24,
    depth: .3 + Math.random() * .7,
    phase: Math.random() * Math.PI * 2,
    kind: ['flurry', 'dust', 'glint', 'dust', 'crystal', 'dust'][i % 6],
    tint: Math.floor(i / 6) % 2
  }));

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.imageSmoothingEnabled = false;
    const count = Math.min(240, Math.ceil(width * height / 4400));
    flakes = Array.from({length: count}, (_, i) => ({
      // Stagger columns so the whole viewport has snow from the first frame.
      x: (i + Math.random()) / count,
      y: Math.random(),
      depth: .18 + Math.random() * .82,
      phase: Math.random() * Math.PI * 2,
      kind: i % 9 === 0 ? 'glint' : i % 5 === 0 ? 'crystal' : i % 3 === 0 ? 'flurry' : 'dust',
      tint: i % 2
    }));
  }

  function drawFlake(flake, x, y, colors, opacity = 1) {
    ctx.globalAlpha = opacity * (.32 + .28 * flake.depth);
    if (flake.kind === 'glint') {
      const pulse = (1 + Math.cos(elapsed * 1.7 + flake.phase)) / 2;
      ctx.globalAlpha = opacity * (.20 + pulse * .44);
      const size = Math.round(4 + 9 * pulse);
      ctx.drawImage(colors.glints[flake.tint], x - (size >> 1), y - (size >> 1), size, size);
    } else if (flake.kind === 'dust') {
      ctx.fillStyle = colors.dust;
      const size = 1 + Math.round(flake.depth * 2);
      ctx.fillRect(x, y, size, size);
    } else {
      const size = Math.round((flake.kind === 'crystal' ? 7 : 3) + 5 * flake.depth);
      ctx.drawImage(colors[flake.kind], x, y, size, size);
    }
  }

  function paint(time) {
    if (previous !== null) elapsed += Math.min((time - previous) / 1000, .1);
    previous = time;
    const colors = document.documentElement.dataset.theme === 'dark' ? darkSky : lightSky;
    ctx.clearRect(0, 0, width, height);
    for (const flake of flakes) {
      const speed = 15 + 46 * flake.depth;
      const shimmer = flake.kind === 'glint';
      const drift = elapsed * speed * .16 + Math.sin(elapsed * .55 + flake.phase) * (6 + 12 * flake.depth);
      const x = Math.round((flake.x * width + drift + width + 24) % (width + 24)) - 12;
      const y = Math.round((flake.y * (height + 24) + elapsed * speed * (shimmer ? .38 : 1)) % (height + 24)) - 12;
      drawFlake(flake, x, y, colors);
    }

    const bounds = tree.getBoundingClientRect();
    const top = bounds.top - bounds.height * .8;
    const pathHeight = bounds.height * 3;
    if (top < height && top + pathHeight > 0) {
      for (const flake of treeFlakes) {
        const speed = 24 + 35 * flake.depth;
        const progress = (flake.start + elapsed * speed / pathHeight) % 1;
        const sway = Math.sin(elapsed * .55 + flake.phase) * (6 + 12 * flake.depth);
        const x = bounds.left + bounds.width * (.5 + (flake.lane - .5) * 1.85)
          + (progress - .5) * pathHeight * .16 + sway;
        const y = top + progress * pathHeight;
        const opacity = Math.min(1, progress * 7, (1 - progress) * 5);
        drawFlake(flake, Math.round(x), Math.round(y), colors, opacity);
      }
    }
    frame = requestAnimationFrame(paint);
  }

  function syncMotion() {
    cancelAnimationFrame(frame);
    previous = null;
    if (motion.matches || document.hidden) return;
    if (width !== canvas.clientWidth || height !== canvas.clientHeight) resize();
    frame = requestAnimationFrame(paint);
  }

  window.addEventListener('resize', syncMotion);
  document.addEventListener('visibilitychange', syncMotion);
  motion.addEventListener('change', syncMotion);
  syncMotion();
})();
