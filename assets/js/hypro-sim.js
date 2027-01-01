/* ==========================================================================
   Astha Gupta: Interactive HyPro and smiFISH Cell Simulation
   Stylized cross-section of a fixed mammalian cell illustrating:
     1. Antisense probe hybridization (DIG-labeled probes on target mRNA)
     2. Enzyme recruitment (recombinant DIG-binding peroxidase fusion)
     3. Proximity biotinylation (~20 nm short-lived radical radius tagging RBPs)
     4. smiFISH fluorescence imaging (single-molecule puncta and co-localization)

   Respects ResizeObserver, IntersectionObserver, visibilitychange, and
   prefers-reduced-motion. Zero innerHTML usage.
   ========================================================================== */

(function () {
  'use strict';

  const canvas = document.getElementById('cellField');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const captionEl = document.getElementById('simStageCaption');
  const scaleCaptionEl = document.getElementById('scaleCaption');
  const pauseBtn = document.getElementById('pauseBtn');
  const stageBtns = Array.from(document.querySelectorAll('[data-sim-stage]'));

  const STAGES = {
    hybridize: {
      caption: 'Antisense probes anneal directly along endogenous target mRNA strands in fixed cells without genetic tagging.',
      scale: '2 µm, fixed mammalian cell'
    },
    recruit: {
      caption: 'Recombinant peroxidase fusion constructs bind the hybridized probes, positioning the enzyme beside the transcript.',
      scale: '2 µm, fixed mammalian cell'
    },
    biotin: {
      caption: 'Peroxide and biotin-phenol generate short-lived radicals tagging proteins near the mRNA while bystanders stay unlabeled.',
      scale: '2 µm cell, ~20 nm radical radius (exaggerated)'
    },
    smifish: {
      caption: 'smiFISH resolves individual target mRNA molecules as fluorescent puncta to validate localization and co-localization.',
      scale: '2 µm, darkfield fluorescence view'
    }
  };

  let currentStage = 'biotin';
  let paused = false;
  let visible = true;
  let pageVisible = !document.hidden;
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) paused = true;

  let width = 1280;
  let height = 760;
  let dpr = 1;
  let simTime = 3.2;
  let stageElapsed = 3.2;
  let lastFrame = 0;
  let rafId = 0;

  let cellCenter = { x: 820, y: 375 };
  let cellRx = 310;
  let cellRy = 235;
  let nucOffset = { x: -46, y: -14 };
  let nucRx = 112;
  let nucRy = 86;

  let pointerOffset = { x: 0, y: 0 };
  let pointerTarget = { x: 0, y: 0 };

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const rng = mulberry32(202607);

  // Normalized mRNA transcripts inside the cell coordinate frame (-1..1 of cellRx/cellRy)
  const transcriptDefs = [
    { cx: 0.34, cy: -0.22, angle: -0.45, len: 0.44, amp: 0.055, phase: 0.4 },
    { cx: 0.48, cy: 0.24, angle: 0.62, len: 0.40, amp: 0.048, phase: 1.9 },
    { cx: 0.08, cy: 0.48, angle: -0.18, len: 0.42, amp: 0.052, phase: 3.1 },
    { cx: -0.44, cy: 0.42, angle: -0.82, len: 0.36, amp: 0.045, phase: 4.2 },
    { cx: 0.14, cy: -0.52, angle: 0.25, len: 0.38, amp: 0.046, phase: 5.0 },
    { cx: -0.56, cy: -0.18, angle: 1.25, len: 0.34, amp: 0.042, phase: 2.5 }
  ];

  const transcripts = transcriptDefs.map((def, idx) => {
    const sites = [0.2, 0.38, 0.56, 0.74, 0.88];
    const nearbyRbps = [];
    for (let i = 0; i < 6; i++) {
      const s = 0.14 + rng() * 0.74;
      const side = rng() < 0.5 ? -1 : 1;
      const dist = 0.055 + rng() * 0.075;
      nearbyRbps.push({
        s,
        side,
        dist,
        rx: 0.017 + rng() * 0.011,
        ry: 0.012 + rng() * 0.009,
        rot: rng() * Math.PI,
        delay: 0.25 + rng() * 1.4,
        phase: rng() * Math.PI * 2
      });
    }
    return Object.assign({}, def, {
      id: idx,
      sites,
      nearbyRbps
    });
  });

  // Unbound drifting antisense probes (visible in hybridization stage)
  const freeProbes = [];
  for (let i = 0; i < 18; i++) {
    const theta = rng() * Math.PI * 2;
    const rad = 0.48 + rng() * 0.4;
    freeProbes.push({
      x: Math.cos(theta) * rad,
      y: Math.sin(theta) * rad,
      vx: (rng() - 0.5) * 0.025,
      vy: (rng() - 0.5) * 0.025,
      angle: rng() * Math.PI * 2,
      phase: rng() * Math.PI * 2
    });
  }

  // Bystander non-proximal cytoplasmic proteins
  const bystanders = [];
  for (let i = 0; i < 58; i++) {
    const theta = rng() * Math.PI * 2;
    const rad = 0.42 + rng() * 0.48;
    const bx = Math.cos(theta) * rad;
    const by = Math.sin(theta) * rad;
    bystanders.push({
      x: bx,
      y: by,
      rx: 0.012 + rng() * 0.01,
      ry: 0.009 + rng() * 0.008,
      rot: rng() * Math.PI,
      phase: rng() * Math.PI * 2
    });
  }

  // Chromatin texture speckles (matte DAPI interior)
  const chromatin = [];
  for (let i = 0; i < 42; i++) {
    const theta = rng() * Math.PI * 2;
    const rad = Math.sqrt(rng()) * 0.82;
    chromatin.push({
      x: Math.cos(theta) * rad,
      y: Math.sin(theta) * rad,
      r: 0.03 + rng() * 0.09,
      alpha: 0.035 + rng() * 0.06
    });
  }

  // Subtle cytoskeleton curved tracks spanning nucleus periphery to membrane
  const filaments = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + (rng() - 0.5) * 0.25;
    const r0 = 0.36 + rng() * 0.08;
    const r1 = 0.88 + rng() * 0.07;
    const bend = (rng() - 0.5) * 0.24;
    filaments.push({ a, r0, r1, bend });
  }

  // Subtle nuclear pore angles
  const pores = [];
  for (let i = 0; i < 14; i++) {
    pores.push((i / 14) * Math.PI * 2 + (rng() - 0.5) * 0.14);
  }

  // Background matrix spots (out-of-focus faint extracellular microscopy debris)
  const bgDust = [];
  for (let i = 0; i < 46; i++) {
    bgDust.push({
      x: rng(),
      y: rng(),
      r: 0.9 + rng() * 2.1,
      alpha: 0.04 + rng() * 0.07
    });
  }

  // Smooth stage weights (0..1)
  const weights = {
    hybridize: 0,
    recruit: 0,
    biotin: 1,
    smifish: 0
  };

  function cellRadiusFactor(theta, t) {
    return (
      1.0 +
      0.06 * Math.cos(2 * theta - 0.55) +
      0.045 * Math.sin(3 * theta + 0.8) +
      0.025 * Math.cos(5 * theta - 1.1) +
      0.008 * Math.sin(theta * 2 + t * 0.45)
    );
  }

  function traceCellContour(t, scaleFactor) {
    const steps = 120;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const th = (i / steps) * Math.PI * 2;
      const rf = cellRadiusFactor(th, t) * scaleFactor;
      const px = cellCenter.x + Math.cos(th) * cellRx * rf;
      const py = cellCenter.y + Math.sin(th) * cellRy * rf;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function transcriptPoint(tr, s, t) {
    const centered = (s - 0.5) * tr.len;
    const wave = Math.sin(s * Math.PI * 3.1 + tr.phase + t * 0.55) * tr.amp;
    const cos = Math.cos(tr.angle);
    const sin = Math.sin(tr.angle);
    const nx = tr.cx + centered * cos - wave * sin;
    const ny = tr.cy + centered * sin + wave * cos;
    return {
      x: cellCenter.x + nx * cellRx,
      y: cellCenter.y + ny * cellRy,
      nx,
      ny
    };
  }

  function transcriptNormal(tr, s, t) {
    const p0 = transcriptPoint(tr, Math.max(0, s - 0.02), t);
    const p1 = transcriptPoint(tr, Math.min(1, s + 0.02), t);
    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const len = Math.hypot(dx, dy) || 1;
    return { x: -dy / len, y: dx / len, tx: dx / len, ty: dy / len };
  }

  function updateLayout() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(300, Math.round(rect.width));
    height = Math.max(360, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isCompact = width <= 820;
    if (isCompact) {
      cellCenter.x = width * 0.5;
      cellCenter.y = height * 0.34;
      const base = Math.min(width * 0.39, height * 0.215);
      cellRx = base * 1.05;
      cellRy = base * 0.88;
    } else {
      cellCenter.x = width * 0.625;
      cellCenter.y = height * 0.455;
      const base = Math.min(width * 0.265, height * 0.365);
      cellRx = base * 1.15;
      cellRy = base * 0.86;
    }

    nucOffset.x = -cellRx * 0.14;
    nucOffset.y = -cellRy * 0.05;
    nucRx = cellRx * 0.34;
    nucRy = cellRy * 0.35;
  }

  function setStage(stageName) {
    if (!STAGES[stageName]) return;
    currentStage = stageName;
    stageElapsed = 0;

    stageBtns.forEach((btn) => {
      const active = btn.getAttribute('data-sim-stage') === stageName;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    if (captionEl) captionEl.textContent = STAGES[stageName].caption;
    if (scaleCaptionEl) scaleCaptionEl.textContent = STAGES[stageName].scale;

    if (paused) drawFrame(simTime);
  }

  function drawBackground(smifishBlend) {
    ctx.fillStyle = smifishBlend > 0.5 ? '#070a0e' : '#0c1116';
    ctx.fillRect(0, 0, width, height);

    if (smifishBlend > 0.01) {
      ctx.fillStyle = 'rgba(6, 9, 13, ' + (0.68 * smifishBlend).toFixed(3) + ')';
      ctx.fillRect(0, 0, width, height);
    }

    // Subtle microscopy reticle lines around margins
    const tickAlpha = 0.065 * (1 - 0.5 * smifishBlend);
    ctx.strokeStyle = 'rgba(188, 201, 214, ' + tickAlpha.toFixed(3) + ')';
    ctx.lineWidth = 1;
    const step = 72;
    ctx.beginPath();
    for (let x = step; x < width; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 8);
      ctx.moveTo(x, height - 8);
      ctx.lineTo(x, height);
    }
    for (let y = step; y < height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(8, y);
      ctx.moveTo(width - 8, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();

    // Very faint out-of-focus background particles
    for (let i = 0; i < bgDust.length; i++) {
      const p = bgDust[i];
      ctx.fillStyle = 'rgba(138, 155, 173, ' + (p.alpha * (1 - 0.65 * smifishBlend)).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(p.x * width, p.y * height, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawCellShell(t, smifishBlend) {
    // Soft cytoplasmic depth fill
    traceCellContour(t, 1.0);
    const cytoGrad = ctx.createRadialGradient(
      cellCenter.x + nucOffset.x,
      cellCenter.y + nucOffset.y,
      nucRx * 0.6,
      cellCenter.x,
      cellCenter.y,
      cellRx * 1.15
    );
    const baseCytoAlpha = 0.92 * (1 - 0.78 * smifishBlend);
    cytoGrad.addColorStop(0, 'rgba(22, 31, 41, ' + baseCytoAlpha.toFixed(3) + ')');
    cytoGrad.addColorStop(0.72, 'rgba(15, 22, 29, ' + (baseCytoAlpha * 0.85).toFixed(3) + ')');
    cytoGrad.addColorStop(1, 'rgba(11, 16, 22, ' + (baseCytoAlpha * 0.5).toFixed(3) + ')');
    ctx.fillStyle = cytoGrad;
    ctx.fill();

    // Cytoskeleton tracks clipped inside cell
    ctx.save();
    traceCellContour(t, 0.97);
    ctx.clip();
    const filAlpha = 0.13 * (1 - 0.75 * smifishBlend);
    ctx.strokeStyle = 'rgba(138, 168, 194, ' + filAlpha.toFixed(3) + ')';
    ctx.lineWidth = 1;
    for (let i = 0; i < filaments.length; i++) {
      const f = filaments[i];
      const x0 = cellCenter.x + nucOffset.x + Math.cos(f.a) * nucRx * 0.95;
      const y0 = cellCenter.y + nucOffset.y + Math.sin(f.a) * nucRy * 0.95;
      const mx = cellCenter.x + Math.cos(f.a + f.bend) * cellRx * ((f.r0 + f.r1) * 0.5);
      const my = cellCenter.y + Math.sin(f.a + f.bend) * cellRy * ((f.r0 + f.r1) * 0.5);
      const x1 = cellCenter.x + Math.cos(f.a) * cellRx * f.r1;
      const y1 = cellCenter.y + Math.sin(f.a) * cellRy * f.r1;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(mx, my, x1, y1);
      ctx.stroke();
    }
    ctx.restore();

    // Outer & inner lipid bilayer contour
    const memAlpha = 0.42 * (1 - 0.62 * smifishBlend);
    traceCellContour(t, 1.0);
    ctx.strokeStyle = 'rgba(182, 200, 218, ' + memAlpha.toFixed(3) + ')';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    traceCellContour(t, 0.976);
    ctx.strokeStyle = 'rgba(122, 163, 204, ' + (memAlpha * 0.45).toFixed(3) + ')';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function drawNucleus(smifishBlend) {
    const nx = cellCenter.x + nucOffset.x;
    const ny = cellCenter.y + nucOffset.y;

    // Calm DAPI nuclear fill
    const nGrad = ctx.createRadialGradient(
      nx - nucRx * 0.2,
      ny - nucRy * 0.18,
      nucRx * 0.08,
      nx,
      ny,
      nucRx * 1.08
    );
    const dapiBoost = 1 + 0.42 * smifishBlend;
    nGrad.addColorStop(0, 'rgba(90, 130, 174, ' + Math.min(0.42, 0.22 * dapiBoost).toFixed(3) + ')');
    nGrad.addColorStop(0.65, 'rgba(66, 98, 136, ' + Math.min(0.32, 0.16 * dapiBoost).toFixed(3) + ')');
    nGrad.addColorStop(1, 'rgba(42, 64, 92, ' + Math.min(0.22, 0.11 * dapiBoost).toFixed(3) + ')');

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(nx, ny, nucRx, nucRy, -0.1, 0, Math.PI * 2);
    ctx.fillStyle = nGrad;
    ctx.fill();
    ctx.clip();

    // Subtle chromatin patches
    for (let i = 0; i < chromatin.length; i++) {
      const c = chromatin[i];
      ctx.fillStyle = 'rgba(122, 163, 204, ' + (c.alpha * dapiBoost).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(nx + c.x * nucRx, ny + c.y * nucRy, c.r * nucRx, 0, Math.PI * 2);
      ctx.fill();
    }

    // Nucleolus
    ctx.fillStyle = 'rgba(32, 49, 70, ' + (0.48 - 0.12 * smifishBlend).toFixed(3) + ')';
    ctx.strokeStyle = 'rgba(122, 163, 204, ' + (0.28 * dapiBoost).toFixed(3) + ')';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(nx + nucRx * 0.18, ny - nucRy * 0.12, nucRx * 0.23, nucRy * 0.22, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Nuclear envelope with pore gaps
    const envAlpha = 0.56 * (1 - 0.28 * smifishBlend);
    ctx.strokeStyle = 'rgba(122, 163, 204, ' + envAlpha.toFixed(3) + ')';
    ctx.lineWidth = 1.6;
    const gap = 0.1;
    const sorted = pores.slice().sort((a, b) => a - b);
    ctx.save();
    ctx.translate(nx, ny);
    ctx.rotate(-0.1);
    for (let i = 0; i < sorted.length; i++) {
      const start = sorted[i] + gap * 0.5;
      const end = (i + 1 < sorted.length ? sorted[i + 1] : sorted[0] + Math.PI * 2) - gap * 0.5;
      if (end > start) {
        ctx.beginPath();
        ctx.ellipse(0, 0, nucRx, nucRy, 0, start, end);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawBystanders(t, smifishBlend) {
    const alpha = 0.34 * (1 - 0.8 * smifishBlend);
    if (alpha <= 0.02) return;
    ctx.fillStyle = 'rgba(138, 155, 173, ' + alpha.toFixed(3) + ')';
    for (let i = 0; i < bystanders.length; i++) {
      const p = bystanders[i];
      const wobbleX = Math.sin(t * 0.5 + p.phase) * 2.2;
      const wobbleY = Math.cos(t * 0.43 + p.phase) * 2.2;
      const px = cellCenter.x + p.x * cellRx + wobbleX;
      const py = cellCenter.y + p.y * cellRy + wobbleY;

      // Skip proteins that fall inside nucleus
      const ndx = (px - (cellCenter.x + nucOffset.x)) / (nucRx * 1.12);
      const ndy = (py - (cellCenter.y + nucOffset.y)) / (nucRy * 1.12);
      if (ndx * ndx + ndy * ndy < 1) continue;

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(p.rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rx * cellRx * 0.52, p.ry * cellRx * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawFreeProbes(t, hybWeight, smifishBlend) {
    const alpha = (0.48 * hybWeight + 0.14 * (1 - smifishBlend)) * (1 - 0.9 * smifishBlend);
    if (alpha <= 0.02) return;
    ctx.strokeStyle = 'rgba(207, 132, 148, ' + alpha.toFixed(3) + ')';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < freeProbes.length; i++) {
      const fp = freeProbes[i];
      const fx = fp.x + Math.sin(t * 0.35 + fp.phase) * 0.03;
      const fy = fp.y + Math.cos(t * 0.28 + fp.phase) * 0.03;
      const px = cellCenter.x + fx * cellRx;
      const py = cellCenter.y + fy * cellRy;
      const ndx = (px - (cellCenter.x + nucOffset.x)) / (nucRx * 1.1);
      const ndy = (py - (cellCenter.y + nucOffset.y)) / (nucRy * 1.1);
      if (ndx * ndx + ndy * ndy < 1) continue;

      const ang = fp.angle + t * 0.1;
      const half = Math.max(5, cellRx * 0.022);
      ctx.beginPath();
      ctx.moveTo(px - Math.cos(ang) * half, py - Math.sin(ang) * half);
      ctx.lineTo(px + Math.cos(ang) * half, py + Math.sin(ang) * half);
      ctx.stroke();
    }
  }

  function drawTranscripts(t) {
    const hybLevel = Math.min(1, weights.hybridize + weights.recruit + weights.biotin + weights.smifish);
    const enzymeLevel = Math.min(1, weights.recruit + weights.biotin + 0.45 * weights.smifish);
    const biotinLevel = weights.biotin;
    const smiLevel = weights.smifish;
    const radScale = Math.max(22, cellRx * 0.145);

    for (let idx = 0; idx < transcripts.length; idx++) {
      const tr = transcripts[idx];

      // 1. Proximity biotinylation radical cloud behind RNA/proteins
      if (biotinLevel > 0.02) {
        for (let si = 0; si < tr.sites.length; si++) {
          const s = tr.sites[si];
          const pt = transcriptPoint(tr, s, t);
          const pulse = 0.72 + 0.28 * Math.sin(t * 1.4 - si * 0.7 + idx);
          const g = ctx.createRadialGradient(pt.x, pt.y, 2, pt.x, pt.y, radScale);
          g.addColorStop(0, 'rgba(108, 179, 161, ' + (0.14 * biotinLevel * pulse).toFixed(3) + ')');
          g.addColorStop(0.6, 'rgba(108, 179, 161, ' + (0.045 * biotinLevel).toFixed(3) + ')');
          g.addColorStop(1, 'rgba(108, 179, 161, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, radScale, 0, Math.PI * 2);
          ctx.fill();
        }
        // Subtle dashed labeling radius ring around midpoint
        const mid = transcriptPoint(tr, 0.52, t);
        ctx.save();
        ctx.setLineDash([4, 5]);
        ctx.strokeStyle = 'rgba(108, 179, 161, ' + (0.28 * biotinLevel).toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(mid.x, mid.y, radScale * 0.96, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 2. Target mRNA ribose-phosphate backbone
      const segs = 30;
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const s = i / segs;
        const pt = transcriptPoint(tr, s, t);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = 'rgba(231, 237, 243, ' + (0.78 * (1 - 0.72 * smiLevel)).toFixed(3) + ')';
      ctx.lineWidth = Math.max(1.8, cellRx * 0.0085);
      ctx.lineCap = 'round';
      ctx.stroke();

      // 5' cap dot
      const cap = transcriptPoint(tr, 0, t);
      if (smiLevel < 0.85) {
        ctx.fillStyle = 'rgba(231, 237, 243, ' + (0.85 * (1 - smiLevel)).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(cap.x, cap.y, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Nearby RNA-binding proteins (RBPs)
      for (let ri = 0; ri < tr.nearbyRbps.length; ri++) {
        const rbp = tr.nearbyRbps[ri];
        const pt = transcriptPoint(tr, rbp.s, t);
        const norm = transcriptNormal(tr, rbp.s, t);
        const jitter = Math.sin(t * 0.85 + rbp.phase) * 2.5;
        const px = pt.x + norm.x * rbp.side * (rbp.dist * cellRx + jitter);
        const py = pt.y + norm.y * rbp.side * (rbp.dist * cellRx + jitter);

        const taggedProgress = biotinLevel > 0.05
          ? Math.max(0, Math.min(1, (stageElapsed - rbp.delay * 0.45) * 1.4)) * biotinLevel
          : 0;

        if (smiLevel < 0.88) {
          const baseAlpha = (0.78 - 0.55 * smiLevel);
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(rbp.rot);
          ctx.fillStyle = taggedProgress > 0.25
            ? 'rgba(108, 179, 161, ' + (baseAlpha * (0.55 + 0.45 * taggedProgress)).toFixed(3) + ')'
            : 'rgba(166, 182, 198, ' + (baseAlpha * 0.65).toFixed(3) + ')';
          ctx.strokeStyle = taggedProgress > 0.25
            ? 'rgba(214, 240, 232, ' + (0.7 * taggedProgress).toFixed(3) + ')'
            : 'rgba(212, 224, 236, 0.2)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(0, 0, rbp.rx * cellRx * 0.62, rbp.ry * cellRx * 0.62, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          // Small biotin tag marker dot on labeled RBPs
          if (taggedProgress > 0.15) {
            ctx.fillStyle = 'rgba(231, 237, 243, ' + (0.92 * taggedProgress).toFixed(3) + ')';
            ctx.beginPath();
            ctx.arc(px + norm.x * 6, py + norm.y * 6, 2.3, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 4. Hybridized DIG-labeled probes + recruited peroxidase enzymes
      if (hybLevel > 0.02 && smiLevel < 0.92) {
        const probeAlpha = hybLevel * (1 - 0.82 * smiLevel);
        for (let si = 0; si < tr.sites.length; si++) {
          const s = tr.sites[si];
          const pt = transcriptPoint(tr, s, t);
          const n = transcriptNormal(tr, s, t);
          const stemLen = Math.max(9, cellRx * 0.044);

          // Probe hybridizing bar parallel to RNA backbone
          ctx.strokeStyle = 'rgba(207, 132, 148, ' + (0.92 * probeAlpha).toFixed(3) + ')';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(pt.x - n.tx * 7 + n.x * 4.5, pt.y - n.ty * 7 + n.y * 4.5);
          ctx.lineTo(pt.x + n.tx * 7 + n.x * 4.5, pt.y + n.ty * 7 + n.y * 4.5);
          ctx.stroke();

          // Probe linker & DIG tag square
          const tipX = pt.x + n.x * stemLen;
          const tipY = pt.y + n.y * stemLen;
          ctx.strokeStyle = 'rgba(207, 132, 148, ' + (0.76 * probeAlpha).toFixed(3) + ')';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(pt.x + n.x * 4.5, pt.y + n.y * 4.5);
          ctx.lineTo(tipX, tipY);
          ctx.stroke();

          ctx.fillStyle = 'rgba(207, 132, 148, ' + (0.95 * probeAlpha).toFixed(3) + ')';
          ctx.fillRect(tipX - 2.6, tipY - 2.6, 5.2, 5.2);

          // Recruited peroxidase fusion enzyme (GFP teal)
          if (enzymeLevel > 0.05) {
            const enzAlpha = enzymeLevel * (1 - 0.85 * smiLevel);
            const ex = pt.x + n.x * (stemLen + 8);
            const ey = pt.y + n.y * (stemLen + 8);
            const er = Math.max(4.5, cellRx * 0.022);
            ctx.fillStyle = 'rgba(108, 179, 161, ' + (0.92 * enzAlpha).toFixed(3) + ')';
            ctx.strokeStyle = 'rgba(231, 245, 240, ' + (0.65 * enzAlpha).toFixed(3) + ')';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(ex, ey, er, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        }
      }

      // 5. smiFISH diffraction-limited fluorescent puncta + co-localization ring
      if (smiLevel > 0.02) {
        const spot = transcriptPoint(tr, 0.5, t);
        const breath = 0.92 + 0.08 * Math.sin(t * 1.1 + idx * 1.3);
        const psfR = Math.max(14, cellRx * 0.075) * breath;

        // Rose-coral RNA punctum PSF
        const pg = ctx.createRadialGradient(spot.x, spot.y, 1, spot.x, spot.y, psfR);
        pg.addColorStop(0, 'rgba(248, 214, 222, ' + (0.96 * smiLevel).toFixed(3) + ')');
        pg.addColorStop(0.22, 'rgba(207, 132, 148, ' + (0.72 * smiLevel).toFixed(3) + ')');
        pg.addColorStop(0.55, 'rgba(207, 132, 148, ' + (0.16 * smiLevel).toFixed(3) + ')');
        pg.addColorStop(1, 'rgba(207, 132, 148, 0)');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(spot.x, spot.y, psfR, 0, Math.PI * 2);
        ctx.fill();

        // Co-localized GFP/biotin ring around each smiFISH spot
        const colR = Math.max(9, cellRx * 0.044);
        ctx.strokeStyle = 'rgba(108, 179, 161, ' + (0.68 * smiLevel).toFixed(3) + ')';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(spot.x + 2, spot.y - 1.5, colR, 0, Math.PI * 2);
        ctx.stroke();

        // Crisp core pixel
        ctx.fillStyle = 'rgba(255, 244, 246, ' + (0.95 * smiLevel).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(spot.x, spot.y, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function stepWeights(dt) {
    const rate = reducedMotion ? 1 : Math.min(1, dt * 4.2);
    Object.keys(weights).forEach((k) => {
      const target = k === currentStage ? 1 : 0;
      weights[k] += (target - weights[k]) * rate;
    });
  }

  function drawFrame(t) {
    if (cellRx <= 0 || cellRy <= 0 || nucRx <= 0 || nucRy <= 0) return;
    ctx.save();
    drawBackground(weights.smifish);
    ctx.translate(pointerOffset.x, pointerOffset.y);
    drawCellShell(t, weights.smifish);
    drawNucleus(weights.smifish);
    drawBystanders(t, weights.smifish);
    drawFreeProbes(t, weights.hybridize, weights.smifish);
    drawTranscripts(t);
    ctx.restore();
  }

  function tick(now) {
    rafId = 0;
    if (!visible || !pageVisible || paused) return;
    if (!lastFrame) lastFrame = now;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;

    simTime += dt;
    stageElapsed += dt;
    pointerOffset.x += (pointerTarget.x - pointerOffset.x) * Math.min(1, dt * 4);
    pointerOffset.y += (pointerTarget.y - pointerOffset.y) * Math.min(1, dt * 4);
    stepWeights(dt);
    drawFrame(simTime);

    rafId = window.requestAnimationFrame(tick);
  }

  function ensureLoop() {
    if (!paused && visible && pageVisible && !rafId) {
      lastFrame = 0;
      rafId = window.requestAnimationFrame(tick);
    }
  }

  stageBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-sim-stage');
      if (target) {
        setStage(target);
        if (paused) {
          Object.keys(weights).forEach((k) => {
            weights[k] = k === currentStage ? 1 : 0;
          });
          stageElapsed = 3.2;
          drawFrame(simTime);
        }
      }
    });
  });

  if (pauseBtn) {
    pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
    pauseBtn.textContent = paused ? 'Resume' : 'Pause';
    pauseBtn.addEventListener('click', () => {
      paused = !paused;
      pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
      pauseBtn.textContent = paused ? 'Resume' : 'Pause';
      if (paused) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        drawFrame(simTime);
      } else {
        ensureLoop();
      }
    });
  }

  const hero = canvas.closest('.hero');
  if (hero && !reducedMotion) {
    hero.addEventListener('pointermove', (e) => {
      const rect = hero.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      pointerTarget.x = nx * -10;
      pointerTarget.y = ny * -8;
    }, { passive: true });
    hero.addEventListener('pointerleave', () => {
      pointerTarget.x = 0;
      pointerTarget.y = 0;
    }, { passive: true });
  }

  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(() => {
      updateLayout();
      drawFrame(simTime);
    });
    ro.observe(canvas);
  } else {
    window.addEventListener('resize', () => {
      updateLayout();
      drawFrame(simTime);
    });
  }

  if (typeof IntersectionObserver === 'function') {
    const io = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) ensureLoop();
      else if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }, { threshold: 0.02 });
    io.observe(canvas);
  }

  document.addEventListener('visibilitychange', () => {
    pageVisible = !document.hidden;
    if (pageVisible) ensureLoop();
    else if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  });

  updateLayout();
  setStage('biotin');
  drawFrame(simTime);
  ensureLoop();
})();
