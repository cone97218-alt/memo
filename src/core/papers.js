  const { doc } = Memo.env;

  const PAPER_PRESETS = [
    { id: 'auto', name: '跟随模板', bg: null },
    { id: 'none', name: '纯净无纹', bg: null },
    { id: 'xuan', name: '宣纸云纤维', bg: '#f8f4ea' },
    { id: 'cream', name: '暖米细纹', bg: '#faf4e6' },
    { id: 'kraft', name: '牛皮纸', bg: '#e8d7bc' },
    { id: 'linen', name: '亚麻布纹', bg: '#f4efe6' },
    { id: 'watercolor', name: '水彩冷压', bg: '#f7f6f2' },
    { id: 'dark', name: '暗夜砂砾', bg: '#181a1c' }
  ];

  const tileCache = new Map();

  function seededRandom(seed) {
    let s = seed >>> 0;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function generatePaperTile(kind) {
    if (!kind || kind === 'none' || kind === 'auto') return '';
    if (tileCache.has(kind)) return tileCache.get(kind);

    const size = 256;
    const c = doc.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    const rand = seededRandom(
      kind.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17)
    );

    // 1. Subtle grain
    const img = g.createImageData(size, size);
    const data = img.data;
    const isDark = kind === 'dark';
    for (let i = 0; i < data.length; i += 4) {
      const n = (rand() - 0.5) * (kind === 'kraft' ? 46 : kind === 'watercolor' ? 38 : 26);
      const base = isDark ? 255 : 90;
      data[i] = base;
      data[i + 1] = isDark ? 255 : 78;
      data[i + 2] = isDark ? 255 : 64;
      data[i + 3] = Math.max(0, Math.min(48, Math.abs(n)));
    }
    g.putImageData(img, 0, 0);

    // 2. Kind-specific organic fibers or weave
    if (kind === 'xuan' || kind === 'kraft') {
      const fibers = kind === 'xuan' ? 55 : 80;
      for (let i = 0; i < fibers; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const len = 6 + rand() * 20;
        const ang = rand() * Math.PI * 2;
        g.strokeStyle = kind === 'xuan'
          ? `rgba(140, 125, 102, ${(0.06 + rand() * 0.1).toFixed(3)})`
          : `rgba(98, 68, 38, ${(0.08 + rand() * 0.12).toFixed(3)})`;
        g.lineWidth = 0.6 + rand() * 0.8;
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(
          x + Math.cos(ang + 0.3) * len * 0.5,
          y + Math.sin(ang + 0.3) * len * 0.5,
          x + Math.cos(ang) * len,
          y + Math.sin(ang) * len
        );
        g.stroke();
      }
    } else if (kind === 'linen') {
      // Short broken weave strokes (prevents Moire patterns when scaled)
      g.strokeStyle = 'rgba(120, 108, 92, 0.08)';
      g.lineWidth = 1;
      for (let y = 0; y < size; y += 4) {
        for (let x = 0; x < size; x += 14) {
          const ox = (y % 8 === 0) ? 0 : 7;
          g.beginPath();
          g.moveTo(x + ox, y);
          g.lineTo(x + ox + 8, y);
          g.stroke();
        }
      }
      for (let x = 0; x < size; x += 4) {
        for (let y = 0; y < size; y += 14) {
          const oy = (x % 8 === 0) ? 0 : 7;
          g.beginPath();
          g.moveTo(x, y + oy);
          g.lineTo(x, y + oy + 8);
          g.stroke();
        }
      }
    } else if (kind === 'watercolor') {
      // Soft cloud mottling
      for (let i = 0; i < 24; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const r = 18 + rand() * 44;
        const grad = g.createRadialGradient(x, y, 2, x, y, r);
        grad.addColorStop(0, 'rgba(130, 120, 108, 0.07)');
        grad.addColorStop(1, 'rgba(130, 120, 108, 0)');
        g.fillStyle = grad;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }

    const url = c.toDataURL('image/png');
    c.width = c.height = 1;
    tileCache.set(kind, url);
    return url;
  }

  Memo.papers = {
    PAPER_PRESETS,
    generatePaperTile
  };
