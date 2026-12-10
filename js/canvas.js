/* ==========================================================================
   js/canvas.js — Minimal White Schematic Studio:
   Drag-and-Drop SVG Gates, Animated Green Signal Wires, 50-Step Undo,
   Validated JSON Import/Export, 2x Schematic PNG Snapshot,
   Live Circuit->Boolean Reverse Compiler, 74xx BOM, Auto-Clock & Audio Probe
   ========================================================================== */

window.CircuitStudio = (function () {
  const { GATE_META, PRESETS } = window.LabData;

  let nodes = [];
  let wires = [];
  let nodeCounter = 1;
  let values = new Map();
  let pendingWire = null;
  let dragState = null;
  let scopeHistory = [];
  let lastSweepData = null;

  // 50-Step Undo History
  let undoStack = [];

  // Pro Hardware Features State
  let clockTimer = null;
  let clockStep = 0;
  let audioEnabled = false;
  let audioCtx = null;

  const shell = () => document.getElementById('canvasShell');
  const wireLayer = () => document.getElementById('wireLayer');
  const nodeLayer = () => document.getElementById('nodeLayer');

  function pushUndo() {
    const snap = {
      title: document.getElementById('presetBadge')?.textContent || 'CUSTOM CIRCUIT',
      nodes: nodes.map(n => ({ ...n })),
      wires: wires.map(w => ({ ...w }))
    };
    undoStack.push(snap);
    if (undoStack.length > 50) undoStack.shift();
    updateUndoBtn();
  }

  function updateUndoBtn() {
    const btn = document.getElementById('btnUndo');
    if (btn) {
      btn.disabled = undoStack.length === 0;
      btn.style.opacity = undoStack.length === 0 ? '0.45' : '1';
      btn.title = undoStack.length ? `Undo (${undoStack.length} step${undoStack.length > 1 ? 's' : ''} saved · Cmd/Ctrl+Z)` : 'Nothing to undo';
    }
  }

  function undo() {
    if (!undoStack.length) return;
    stopClock();
    const prev = undoStack.pop();
    nodes = prev.nodes.map(n => ({ ...n }));
    wires = prev.wires.map(w => ({ ...w }));
    document.getElementById('presetBadge').textContent = prev.title;
    pendingWire = null;
    updateUndoBtn();
    renderNodes();
  }

  function playProbeTone(isHigh) {
    if (!audioEnabled) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = isHigh ? 'sine' : 'triangle';
      osc.frequency.value = isHigh ? 880 : 260;
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.09);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.095);
    } catch (_) {}
  }

  function gateSvg(type) {
    const s = 'currentColor';
    const fill = 'var(--surface-2)';
    const lead = '#94A3B8';
    switch (type) {
      case 'AND':
        return `<svg width="68" height="36" viewBox="0 0 80 42"><path d="M16,5 H40 A16,16 0 0 1 40,37 H16 Z" fill="${fill}" stroke="${s}" stroke-width="2.2"/><line x1="4" y1="13" x2="16" y2="13" stroke="${lead}" stroke-width="2"/><line x1="4" y1="29" x2="16" y2="29" stroke="${lead}" stroke-width="2"/><line x1="56" y1="21" x2="74" y2="21" stroke="${lead}" stroke-width="2"/></svg>`;
      case 'OR':
        return `<svg width="68" height="36" viewBox="0 0 80 42"><path d="M14,5 Q24,21 14,37 H36 Q52,37 60,21 Q52,5 36,5 Z" fill="${fill}" stroke="${s}" stroke-width="2.2"/><line x1="4" y1="13" x2="18" y2="13" stroke="${lead}" stroke-width="2"/><line x1="4" y1="29" x2="18" y2="29" stroke="${lead}" stroke-width="2"/><line x1="60" y1="21" x2="74" y2="21" stroke="${lead}" stroke-width="2"/></svg>`;
      case 'NOT':
        return `<svg width="68" height="36" viewBox="0 0 80 42"><polygon points="18,6 54,21 18,36" fill="${fill}" stroke="${s}" stroke-width="2.2"/><circle cx="59" cy="21" r="4.2" fill="${fill}" stroke="${s}" stroke-width="2.2"/><line x1="4" y1="21" x2="18" y2="21" stroke="${lead}" stroke-width="2"/><line x1="64" y1="21" x2="76" y2="21" stroke="${lead}" stroke-width="2"/></svg>`;
      case 'NAND':
        return `<svg width="68" height="36" viewBox="0 0 80 42"><path d="M14,5 H36 A16,16 0 0 1 36,37 H14 Z" fill="${fill}" stroke="${s}" stroke-width="2.2"/><circle cx="57" cy="21" r="4.2" fill="${fill}" stroke="${s}" stroke-width="2.2"/><line x1="4" y1="13" x2="14" y2="13" stroke="${lead}" stroke-width="2"/><line x1="4" y1="29" x2="14" y2="29" stroke="${lead}" stroke-width="2"/><line x1="62" y1="21" x2="75" y2="21" stroke="${lead}" stroke-width="2"/></svg>`;
      case 'NOR':
        return `<svg width="68" height="36" viewBox="0 0 80 42"><path d="M12,5 Q22,21 12,37 H32 Q48,37 55,21 Q48,5 32,5 Z" fill="${fill}" stroke="${s}" stroke-width="2.2"/><circle cx="60" cy="21" r="4.2" fill="${fill}" stroke="${s}" stroke-width="2.2"/><line x1="4" y1="13" x2="16" y2="13" stroke="${lead}" stroke-width="2"/><line x1="4" y1="29" x2="16" y2="29" stroke="${lead}" stroke-width="2"/><line x1="65" y1="21" x2="76" y2="21" stroke="${lead}" stroke-width="2"/></svg>`;
      case 'XOR':
        return `<svg width="68" height="36" viewBox="0 0 80 42"><path d="M10,5 Q20,21 10,37" fill="none" stroke="${s}" stroke-width="2.2"/><path d="M17,5 Q27,21 17,37 H37 Q53,37 61,21 Q53,5 37,5 Z" fill="${fill}" stroke="${s}" stroke-width="2.2"/><line x1="4" y1="13" x2="14" y2="13" stroke="${lead}" stroke-width="2"/><line x1="4" y1="29" x2="14" y2="29" stroke="${lead}" stroke-width="2"/><line x1="61" y1="21" x2="75" y2="21" stroke="${lead}" stroke-width="2"/></svg>`;
      default:
        return `<svg width="68" height="36" viewBox="0 0 80 42"><path d="M9,5 Q19,21 9,37" fill="none" stroke="${s}" stroke-width="2.2"/><path d="M16,5 Q26,21 16,37 H34 Q48,37 55,21 Q48,5 34,5 Z" fill="${fill}" stroke="${s}" stroke-width="2.2"/><circle cx="60" cy="21" r="4.2" fill="${fill}" stroke="${s}" stroke-width="2.2"/><line x1="4" y1="13" x2="13" y2="13" stroke="${lead}" stroke-width="2"/><line x1="4" y1="29" x2="13" y2="29" stroke="${lead}" stroke-width="2"/><line x1="65" y1="21" x2="76" y2="21" stroke="${lead}" stroke-width="2"/></svg>`;
    }
  }

  function evalGateOp(type, a, b) {
    switch (type) {
      case 'NOT':    return a ? 0 : 1;
      case 'AND':    return (a & b);
      case 'OR':     return (a | b);
      case 'NAND':   return (a & b) ? 0 : 1;
      case 'NOR':    return (a | b) ? 0 : 1;
      case 'XOR':    return (a ^ b);
      case 'XNOR':   return (a ^ b) ? 0 : 1;
      case 'OUTPUT': return a;
      default:       return 0;
    }
  }

  // UNIQUE FEATURE: Live Reverse-Compiler (Wired Circuit -> Boolean Equations!)
  function updateDerivedEquations() {
    const eqEl = document.getElementById('eqBar');
    if (!eqEl) return;
    const nodeMap = new Map(nodes.map(n => [n.id, n]));
    const outputs = nodes.filter(n => n.type === 'OUTPUT');

    function traceExpr(id, visiting) {
      if (visiting.has(id)) return 'LOOP';
      const n = nodeMap.get(id);
      if (!n) return '0';
      if (n.type === 'INPUT') return n.name;
      visiting.add(id);
      const w0 = wires.find(w => w.to === id && w.pin === 0);
      const w1 = wires.find(w => w.to === id && w.pin === 1);
      const a = w0 ? traceExpr(w0.from, new Set(visiting)) : '0';
      const b = w1 ? traceExpr(w1.from, new Set(visiting)) : '0';
      switch (n.type) {
        case 'OUTPUT': return w0 ? a : 'unwired';
        case 'NOT':    return a.length <= 2 ? `${a}'` : `(${a})'`;
        case 'AND':    return `(${a} · ${b})`;
        case 'OR':     return `(${a} + ${b})`;
        case 'XOR':    return `(${a} ⊕ ${b})`;
        case 'XNOR':   return `(${a} ⊕ ${b})'`;
        case 'NAND':   return (a === b) ? (a.length <= 2 ? `${a}'` : `(${a})'`) : `(${a} · ${b})'`;
        case 'NOR':    return `(${a} + ${b})'`;
        default:       return '?';
      }
    }

    const eqs = outputs.map(o => {
      const expr = traceExpr(o.id, new Set());
      const val = values.get(o.id) ?? 0;
      return `<span class="bom-chip" style="border-color:${val ? 'var(--signal)' : 'var(--border)'}; color:${val ? 'var(--signal)' : 'var(--text)'};">${o.name} = ${expr}</span>`;
    });

    eqEl.innerHTML = `
      <div class="bom-chips">
        <span style="color:var(--text-muted); font-weight:800;">LIVE DERIVED EQUATIONS:</span>
        ${eqs.length ? eqs.join('') : '<span class="bom-chip">Add an Output LED probe to derive equations live</span>'}
      </div>
    `;
  }

  function updateBOM(maxDepth) {
    const bomEl = document.getElementById('bomBar');
    if (!bomEl) return;
    const gateCounts = {};
    let totalGates = 0;
    nodes.forEach(n => {
      if (n.type !== 'INPUT' && n.type !== 'OUTPUT') {
        gateCounts[n.type] = (gateCounts[n.type] || 0) + 1;
        totalGates++;
      }
    });

    const icSpec = {
      AND: { ic: '7408', cap: 4 }, OR: { ic: '7432', cap: 4 }, NOT: { ic: '7404', cap: 6 },
      NAND: { ic: '7400', cap: 4 }, NOR: { ic: '7402', cap: 4 }, XOR: { ic: '7486', cap: 4 }, XNOR: { ic: '74266', cap: 4 }
    };

    let totalChips = 0;
    const chips = Object.entries(gateCounts).map(([type, cnt]) => {
      const sp = icSpec[type] || { ic: '74xx', cap: 4 };
      const needed = Math.ceil(cnt / sp.cap);
      totalChips += needed;
      return `<span class="bom-chip">${needed}&times; IC ${sp.ic} (${type} ${cnt}/${needed * sp.cap})</span>`;
    });

    const delayNs = maxDepth * 10;
    const powerMw = totalGates * 10;

    bomEl.innerHTML = `
      <div class="bom-chips">
        <span style="color:var(--text-muted); font-weight:800;">74xx LAB BOM:</span>
        ${chips.length ? chips.join('') : '<span class="bom-chip">0 ICs placed</span>'}
      </div>
      <div class="bom-metrics">
        <span>CHIPS: ${totalChips} DIP-14</span>
        <span>DELAY: ~${delayNs} ns</span>
        <span>POWER: ~${powerMw} mW @ 5V</span>
      </div>
    `;
  }

  function evaluateCircuit(recordScope = true) {
    const t0 = performance.now();
    const memo = new Map();
    const depthMemo = new Map();
    const nodeMap = new Map(nodes.map(n => [n.id, n]));
    let cycleError = null;

    function compute(id, visiting) {
      if (visiting.has(id)) {
        cycleError = 'Combinational feedback loop detected! Click the cyclic wire or press Cmd/Ctrl+Z to undo.';
        return 0;
      }
      if (memo.has(id)) return memo.get(id);
      const n = nodeMap.get(id);
      if (!n) return 0;
      if (n.type === 'INPUT') {
        const v = n.value ? 1 : 0;
        memo.set(id, v);
        depthMemo.set(id, 0);
        return v;
      }
      visiting.add(id);
      const meta = GATE_META[n.type];
      const inVals = [];
      let maxInDepth = 0;
      for (let p = 0; p < meta.inputs; p++) {
        const w = wires.find(wire => wire.to === id && wire.pin === p);
        if (w) {
          inVals.push(compute(w.from, visiting));
          maxInDepth = Math.max(maxInDepth, depthMemo.get(w.from) || 0);
        } else {
          inVals.push(0);
        }
      }
      visiting.delete(id);
      const out = evalGateOp(n.type, inVals[0] ?? 0, inVals[1] ?? 0);
      memo.set(id, out);
      depthMemo.set(id, n.type === 'OUTPUT' ? maxInDepth : maxInDepth + 1);
      return out;
    }

    let maxDepth = 0;
    nodes.forEach(n => {
      compute(n.id, new Set());
      maxDepth = Math.max(maxDepth, depthMemo.get(n.id) || 0);
    });
    values = memo;

    const dt = (performance.now() - t0).toFixed(2);
    const banner = document.getElementById('cycleBanner');
    if (cycleError) {
      banner.textContent = '⚠ ' + cycleError;
      banner.classList.remove('hidden');
    } else {
      banner.classList.add('hidden');
    }

    const telem = document.getElementById('telemetryBar');
    if (telem) {
      telem.textContent = `NODES: ${nodes.length} · WIRES: ${wires.length} · PROPAGATION: ${dt} ms · STATUS: ${cycleError ? 'LOOP GUARD' : 'CLEAN'}`;
    }

    updateNodeVisuals();
    renderWires();
    updateDerivedEquations();
    updateBOM(maxDepth);

    if (recordScope) {
      const snap = {};
      nodes.filter(n => n.type === 'INPUT' || n.type === 'OUTPUT').forEach(n => {
        snap[n.name] = values.get(n.id) ?? 0;
      });
      scopeHistory.push(snap);
      if (scopeHistory.length > 20) scopeHistory.shift();
      drawScope();
    }
  }

  function renderNodes() {
    const layer = nodeLayer();
    layer.innerHTML = '';

    nodes.forEach(n => {
      const meta = GATE_META[n.type];
      const el = document.createElement('div');
      el.className = 'circuit-node';
      el.dataset.id = n.id;
      el.style.left = `${n.x}px`;
      el.style.top = `${n.y}px`;

      let bodyHtml = '';
      if (n.type === 'INPUT') {
        bodyHtml = `<button class="io-toggle" data-toggle="${n.id}">${n.value ? '1' : '0'}</button><span class="node-ic-sub">Click to toggle</span>`;
      } else if (n.type === 'OUTPUT') {
        bodyHtml = `<div class="led-bulb" data-led="${n.id}"></div><span class="led-val" data-ledval="${n.id}">0 (LOW)</span>`;
      } else {
        bodyHtml = `${gateSvg(n.type)}<span class="node-ic-sub">${meta.ic}</span>`;
      }

      let pinsHtml = '';
      for (let p = 0; p < meta.inputs; p++) {
        const topPct = meta.inputs === 1 ? 56 : (p === 0 ? 42 : 74);
        pinsHtml += `<div class="pin pin-in" style="top:${topPct}%" data-node="${n.id}" data-dir="in" data-pin="${p}" title="Input Pin ${p + 1}"></div>`;
      }
      if (meta.outputs > 0) {
        pinsHtml += `<div class="pin pin-out" style="top:58%" data-node="${n.id}" data-dir="out" data-pin="0" title="Output Pin"></div>`;
      }

      el.innerHTML = `
        <div class="node-hdr">
          <span>${n.name}</span>
          <button class="node-del" data-del="${n.id}" title="Delete module">&times;</button>
        </div>
        <div class="node-body">${bodyHtml}</div>
        ${pinsHtml}
      `;
      layer.appendChild(el);
    });

    evaluateCircuit(true);
  }

  function updateNodeVisuals() {
    nodes.forEach(n => {
      const el = nodeLayer().querySelector(`.circuit-node[data-id="${n.id}"]`);
      if (!el) return;
      const val = values.get(n.id) ?? 0;
      el.classList.toggle('node-high', val === 1);

      const toggle = el.querySelector(`[data-toggle="${n.id}"]`);
      if (toggle) {
        toggle.textContent = val ? '1 (HI)' : '0 (LO)';
        toggle.classList.toggle('on', val === 1);
      }
      const bulb = el.querySelector(`[data-led="${n.id}"]`);
      const lval = el.querySelector(`[data-ledval="${n.id}"]`);
      if (bulb && lval) {
        bulb.classList.toggle('on', val === 1);
        lval.classList.toggle('on', val === 1);
        lval.textContent = val ? '1 (HIGH)' : '0 (LOW)';
      }

      const outPin = el.querySelector('.pin-out');
      if (outPin) outPin.classList.toggle('high', val === 1);

      el.querySelectorAll('.pin-in').forEach(pEl => {
        const idx = Number(pEl.dataset.pin);
        const w = wires.find(wr => wr.to === n.id && wr.pin === idx);
        const wVal = w ? (values.get(w.from) ?? 0) : 0;
        pEl.classList.toggle('high', wVal === 1);
      });
    });
  }

  function getPinCenter(nodeId, dir, pinIdx) {
    const el = nodeLayer().querySelector(`.pin[data-node="${nodeId}"][data-dir="${dir}"][data-pin="${pinIdx}"]`);
    if (!el) return null;
    const sRect = shell().getBoundingClientRect();
    const pRect = el.getBoundingClientRect();
    return {
      x: pRect.left - sRect.left + pRect.width / 2,
      y: pRect.top - sRect.top + pRect.height / 2
    };
  }

  function bezierPath(p1, p2) {
    const dx = Math.max(46, Math.abs(p2.x - p1.x) * 0.52);
    return `M ${p1.x} ${p1.y} C ${p1.x + dx} ${p1.y}, ${p2.x - dx} ${p2.y}, ${p2.x} ${p2.y}`;
  }

  function renderWires(tempEnd = null) {
    const svg = wireLayer();
    let html = '';
    wires.forEach((w, idx) => {
      const p1 = getPinCenter(w.from, 'out', 0);
      const p2 = getPinCenter(w.to, 'in', w.pin);
      if (!p1 || !p2) return;
      const isHigh = (values.get(w.from) ?? 0) === 1;
      html += `<path class="wire-path ${isHigh ? 'high' : ''}" d="${bezierPath(p1, p2)}" data-wire="${idx}"><title>Click wire to remove</title></path>`;
    });
    if (pendingWire && tempEnd) {
      const start = getPinCenter(pendingWire.nodeId, pendingWire.dir, pendingWire.pinIdx);
      if (start) {
        const d = pendingWire.dir === 'out' ? bezierPath(start, tempEnd) : bezierPath(tempEnd, start);
        html += `<path class="wire-temp" d="${d}"/>`;
      }
    }
    svg.innerHTML = html;
  }

  function drawScope() {
    const canvas = document.getElementById('scopeCanvas');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0) return;
    canvas.width = Math.floor(rect.width * window.devicePixelRatio);
    canvas.height = Math.floor(86 * window.devicePixelRatio);
    const ctx = canvas.getContext('2d');
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    const W = rect.width, H = 86;

    const isDark = document.documentElement.dataset.theme === 'dark';
    ctx.fillStyle = isDark ? '#0E1420' : '#FFFFFF';
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = isDark ? '#1E293B' : '#E2E8F0';
    ctx.lineWidth = 1;
    for (let x = 80; x < W; x += 44) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }

    const signals = nodes.filter(n => n.type === 'INPUT' || n.type === 'OUTPUT').slice(0, 4);
    if (!signals.length || !scopeHistory.length) return;

    const colors = isDark ? ['#38BDF8', '#FBBF24', '#22C55E', '#A78BFA'] : ['#2563EB', '#0F172A', '#16A34A', '#7C3AED'];
    const laneH = H / signals.length;
    const stepW = (W - 92) / 19;

    signals.forEach((sig, sIdx) => {
      const yBase = sIdx * laneH;
      const yHi = yBase + 5;
      const yLo = yBase + laneH - 5;

      ctx.fillStyle = colors[sIdx % colors.length];
      ctx.font = 'bold 10px Menlo, monospace';
      ctx.fillText(sig.name.slice(0, 8), 8, yBase + laneH / 2 + 3.5);

      ctx.strokeStyle = colors[sIdx % colors.length];
      ctx.lineWidth = 2;
      ctx.beginPath();
      scopeHistory.forEach((snap, tIdx) => {
        const v = snap[sig.name] ?? 0;
        const x0 = 84 + tIdx * stepW;
        const x1 = x0 + stepW;
        const y = v ? yHi : yLo;
        if (tIdx === 0) ctx.moveTo(x0, y);
        else ctx.lineTo(x0, y);
        ctx.lineTo(x1, y);
      });
      ctx.stroke();
    });
  }

  // UNIQUE FEATURE: 2x Crisp White Schematic PNG Exporter (Zero Dependencies!)
  function exportPNG() {
    const sRect = shell().getBoundingClientRect();
    const W = Math.max(960, Math.round(sRect.width));
    const H = Math.max(520, Math.round(sRect.height));
    const scale = 2;
    const c = document.createElement('canvas');
    c.width = W * scale;
    c.height = H * scale;
    const ctx = c.getContext('2d');
    ctx.scale(scale, scale);

    // Crisp white engineering background + dots
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#CBD5E1';
    for (let x = 22; x < W; x += 22) {
      for (let y = 22; y < H; y += 22) {
        ctx.beginPath(); ctx.arc(x, y, 1.1, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Header badge
    const title = document.getElementById('presetBadge')?.textContent || 'LogicLab Schematic';
    ctx.fillStyle = '#64748B';
    ctx.font = 'bold 11px Menlo, monospace';
    ctx.fillText(`LOGICLAB · GALGOTIAS UNIVERSITY BEEE (TEAM G-01) · ${title}`, 16, 24);

    // Draw Bezier Wires
    wires.forEach(w => {
      const p1 = getPinCenter(w.from, 'out', 0);
      const p2 = getPinCenter(w.to, 'in', w.pin);
      if (!p1 || !p2) return;
      const isHigh = (values.get(w.from) ?? 0) === 1;
      const dx = Math.max(46, Math.abs(p2.x - p1.x) * 0.52);
      ctx.save();
      ctx.strokeStyle = isHigh ? '#16A34A' : '#94A3B8';
      ctx.lineWidth = isHigh ? 3.5 : 2.5;
      if (isHigh) ctx.setLineDash([10, 5]);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.bezierCurveTo(p1.x + dx, p1.y, p2.x - dx, p2.y, p2.x, p2.y);
      ctx.stroke();
      ctx.restore();
    });

    // Draw Nodes
    nodes.forEach(n => {
      const el = nodeLayer().querySelector(`.circuit-node[data-id="${n.id}"]`);
      const nw = el ? el.offsetWidth : 126;
      const nh = el ? el.offsetHeight : 88;
      const val = values.get(n.id) ?? 0;
      const meta = GATE_META[n.type];

      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = val ? '#16A34A' : '#CBD5E1';
      ctx.lineWidth = val ? 2.2 : 1.5;
      ctx.beginPath();
      ctx.roundRect(n.x, n.y, nw, nh, 10);
      ctx.fill();
      ctx.stroke();

      // Header strip
      ctx.fillStyle = '#F1F5F9';
      ctx.beginPath();
      ctx.roundRect(n.x + 1, n.y + 1, nw - 2, 24, [9, 9, 0, 0]);
      ctx.fill();

      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 11px Menlo, monospace';
      ctx.fillText(n.name, n.x + 10, n.y + 16);

      ctx.textAlign = 'center';
      if (n.type === 'INPUT') {
        ctx.fillStyle = val ? '#16A34A' : '#64748B';
        ctx.font = 'bold 15px Menlo, monospace';
        ctx.fillText(val ? '1 (HIGH)' : '0 (LOW)', n.x + nw / 2, n.y + 58);
      } else if (n.type === 'OUTPUT') {
        ctx.beginPath();
        ctx.arc(n.x + nw / 2, n.y + 48, 12, 0, Math.PI * 2);
        ctx.fillStyle = val ? '#22C55E' : '#E2E8F0';
        ctx.fill();
        ctx.strokeStyle = val ? '#16A34A' : '#94A3B8';
        ctx.stroke();
        ctx.fillStyle = val ? '#16A34A' : '#64748B';
        ctx.font = 'bold 11px Menlo, monospace';
        ctx.fillText(val ? '1 (HIGH)' : '0 (LOW)', n.x + nw / 2, n.y + 76);
      } else {
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 16px Menlo, monospace';
        ctx.fillText(n.type, n.x + nw / 2, n.y + 54);
        ctx.fillStyle = '#64748B';
        ctx.font = '10px Menlo, monospace';
        ctx.fillText(meta.ic, n.x + nw / 2, n.y + 72);
      }
      ctx.restore();
    });

    c.toBlob(blob => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'logiclab_schematic.png';
      a.click();
      URL.revokeObjectURL(url);
    }, 'image/png');
  }

  function stopClock() {
    if (clockTimer) {
      clearInterval(clockTimer);
      clockTimer = null;
      const btn = document.getElementById('btnAutoClock');
      if (btn) { btn.classList.remove('clock-on'); btn.innerHTML = '&#9201; Auto-Clock'; }
    }
  }

  function toggleClock() {
    const btn = document.getElementById('btnAutoClock');
    if (clockTimer) { stopClock(); return; }
    clockStep = 0;
    btn.classList.add('clock-on');
    btn.innerHTML = '&#9209; Stop Clock';
    clockTimer = setInterval(() => {
      const inputs = nodes.filter(n => n.type === 'INPUT');
      if (!inputs.length) { stopClock(); return; }
      const cnt = Math.min(inputs.length, 4);
      const total = 1 << cnt;
      const val = clockStep % total;
      inputs.slice(0, cnt).forEach((inp, idx) => {
        inp.value = (val >> (cnt - 1 - idx)) & 1;
      });
      clockStep++;
      evaluateCircuit(true);
      const firstOut = nodes.find(n => n.type === 'OUTPUT');
      if (firstOut) playProbeTone((values.get(firstOut.id) ?? 0) === 1);
    }, 820);
  }

  function toggleAudio() {
    audioEnabled = !audioEnabled;
    const btn = document.getElementById('btnAudioProbe');
    btn.classList.toggle('audio-on', audioEnabled);
    btn.innerHTML = audioEnabled ? '&#128266; Audio: ON' : '&#128266; Audio: OFF';
    if (audioEnabled) playProbeTone(true);
  }

  function loadCustomCircuit(circ, saveUndo = true) {
    if (saveUndo && nodes.length > 0) pushUndo();
    stopClock();
    nodes = circ.nodes.map(n => ({ ...n }));
    wires = circ.wires.map(w => ({ ...w }));
    nodeCounter = nodes.length + 20;
    scopeHistory = [];
    pendingWire = null;
    document.getElementById('presetBadge').textContent = circ.title;
    document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
    document.getElementById('canvasTruthDrawer').classList.add('hidden');
    renderNodes();
  }

  function loadPreset(key, saveUndo = true) {
    const p = PRESETS[key];
    if (!p) return;
    loadCustomCircuit(p, saveUndo);
    document.querySelectorAll('.preset-btn').forEach(b => b.classList.toggle('active', b.dataset.preset === key));
  }

  function addNode(type) {
    pushUndo();
    const meta = GATE_META[type];
    const id = `n_${nodeCounter++}`;
    let name = meta.label;
    if (type === 'INPUT') {
      const used = new Set(nodes.filter(n => n.type === 'INPUT').map(n => n.name));
      name = ['A', 'B', 'C', 'D', 'E', 'F'].find(l => !used.has(l)) || `IN${nodeCounter}`;
    } else if (type === 'OUTPUT') {
      const count = nodes.filter(n => n.type === 'OUTPUT').length + 1;
      name = count === 1 ? 'Out Y' : `Out ${count}`;
    }
    const offset = (nodes.length % 5) * 28;
    nodes.push({ id, type, name, x: 160 + offset, y: 110 + offset, value: 0 });
    renderNodes();
  }

  // Validated JSON Circuit Loader (100% offline FileReader)
  function importJSON(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (!data || !Array.isArray(data.nodes) || !Array.isArray(data.wires)) {
          throw new Error('JSON must contain "nodes" and "wires" arrays.');
        }
        const idSet = new Set();
        for (const n of data.nodes) {
          if (!n.id || !GATE_META[n.type]) throw new Error(`Invalid node type "${n.type}".`);
          if (idSet.has(n.id)) throw new Error(`Duplicate node ID "${n.id}".`);
          idSet.add(n.id);
        }
        for (const w of data.wires) {
          if (!idSet.has(w.from) || !idSet.has(w.to)) throw new Error('Wire references missing node ID.');
        }
        loadCustomCircuit({
          title: `IMPORTED CIRCUIT · ${file.name}`,
          nodes: data.nodes,
          wires: data.wires
        }, true);
      } catch (err) {
        const banner = document.getElementById('cycleBanner');
        banner.textContent = '⚠ Import JSON Failed: ' + err.message;
        banner.classList.remove('hidden');
      }
    };
    reader.readAsText(file);
  }

  function gradeAgainstExpr(targetExpr) {
    stopClock();
    const expected = window.BoolEngine.analyze(targetExpr);
    const inputs = nodes.filter(n => n.type === 'INPUT');
    const outputs = nodes.filter(n => n.type === 'OUTPUT');
    if (inputs.length !== expected.vars.length || outputs.length < 1) {
      return { pass: false, msg: `Expected ${expected.vars.length} inputs and at least 1 Output LED.` };
    }
    const saved = inputs.map(n => n.value);
    let passed = 0;
    for (const row of expected.rows) {
      inputs.forEach((inp, idx) => { inp.value = row.env[expected.vars[idx]]; });
      evaluateCircuit(false);
      const actual = values.get(outputs[0].id) ?? 0;
      if (actual === row.out) passed++;
    }
    inputs.forEach((inp, idx) => { inp.value = saved[idx]; });
    evaluateCircuit(false);
    const ok = passed === expected.rows.length;
    playProbeTone(ok);
    return {
      pass: ok,
      msg: ok ? `✓ 100% PASS (${passed}/${expected.rows.length} rows verified!)` : `✕ ${passed}/${expected.rows.length} rows matched — check your gate wiring!`
    };
  }

  function sweepTruthTable() {
    stopClock();
    const inputs = nodes.filter(n => n.type === 'INPUT');
    const outputs = nodes.filter(n => n.type === 'OUTPUT');
    const drawer = document.getElementById('canvasTruthDrawer');
    const container = document.getElementById('canvasTruthContent');

    if (!inputs.length || !outputs.length) {
      drawer.classList.remove('hidden');
      container.innerHTML = `<div style="padding:14px; font-family:Menlo; color:var(--danger);">Add at least 1 Input Switch and 1 Output LED on the canvas to generate a truth table.</div>`;
      return;
    }
    if (inputs.length > 4) {
      drawer.classList.remove('hidden');
      container.innerHTML = `<div style="padding:14px; font-family:Menlo; color:var(--danger);">Canvas Truth Table Sweeper supports up to 4 inputs (16 rows). Currently ${inputs.length} inputs found.</div>`;
      return;
    }

    const savedVals = inputs.map(n => n.value);
    const rows = [];
    const total = 1 << inputs.length;

    for (let m = 0; m < total; m++) {
      const inBits = [];
      inputs.forEach((inp, idx) => {
        const bit = (m >> (inputs.length - 1 - idx)) & 1;
        inp.value = bit;
        inBits.push(bit);
      });
      evaluateCircuit(false);
      const outBits = outputs.map(o => values.get(o.id) ?? 0);
      rows.push({ inBits, outBits });
    }

    inputs.forEach((inp, idx) => { inp.value = savedVals[idx]; });
    evaluateCircuit(false);

    const headers = [...inputs.map(i => i.name), ...outputs.map(o => o.name)];
    lastSweepData = { headers, rows };

    let html = `<table class="data-table"><thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>`;
    rows.forEach(r => {
      html += `<tr>${r.inBits.map(b => `<td>${b}</td>`).join('')}${r.outBits.map(b => `<td><span class="bit-badge ${b ? 'b1' : 'b0'}">${b}</span></td>`).join('')}</tr>`;
    });
    html += `</tbody></table>`;
    container.innerHTML = html;
    drawer.classList.remove('hidden');
  }

  function exportJSON() {
    const payload = JSON.stringify({
      schemaVersion: 1,
      project: 'LogicLab — Galgotias University BEEE Group 1',
      title: document.getElementById('presetBadge')?.textContent || 'Custom Circuit',
      nodes,
      wires
    }, null, 2);
    downloadFile('logiclab_circuit.json', payload, 'application/json');
  }

  function exportCanvasCsv() {
    if (!lastSweepData) return;
    const lines = [lastSweepData.headers.join(',')];
    lastSweepData.rows.forEach(r => lines.push([...r.inBits, ...r.outBits].join(',')));
    downloadFile('canvas_truth_table.csv', lines.join('\n'), 'text/csv');
  }

  function downloadFile(name, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; a.click();
    URL.revokeObjectURL(url);
  }

  function initEvents() {
    const s = shell();
    const nl = nodeLayer();
    const wl = wireLayer();

    wl.addEventListener('click', e => {
      const idx = e.target.dataset?.wire;
      if (idx !== undefined) {
        pushUndo();
        wires.splice(Number(idx), 1);
        evaluateCircuit(true);
      }
    });

    nl.addEventListener('pointerdown', e => {
      if (e.target.dataset?.del) {
        pushUndo();
        const id = e.target.dataset.del;
        nodes = nodes.filter(n => n.id !== id);
        wires = wires.filter(w => w.from !== id && w.to !== id);
        renderNodes();
        return;
      }
      if (e.target.dataset?.toggle) {
        const n = nodes.find(x => x.id === e.target.dataset.toggle);
        if (n) {
          n.value = n.value ? 0 : 1;
          evaluateCircuit(true);
          playProbeTone(n.value === 1);
        }
        return;
      }
      if (e.target.classList.contains('pin')) {
        e.stopPropagation();
        const nodeId = e.target.dataset.node;
        const dir = e.target.dataset.dir;
        const pinIdx = Number(e.target.dataset.pin);

        if (!pendingWire) {
          pendingWire = { nodeId, dir, pinIdx };
          e.target.classList.add('active-pin');
        } else {
          if (pendingWire.nodeId !== nodeId && pendingWire.dir !== dir) {
            pushUndo();
            const from = pendingWire.dir === 'out' ? pendingWire.nodeId : nodeId;
            const to = pendingWire.dir === 'in' ? pendingWire.nodeId : nodeId;
            const pin = pendingWire.dir === 'in' ? pendingWire.pinIdx : pinIdx;
            wires = wires.filter(w => !(w.to === to && w.pin === pin));
            wires.push({ from, to, pin });
          }
          nl.querySelectorAll('.active-pin').forEach(p => p.classList.remove('active-pin'));
          pendingWire = null;
          evaluateCircuit(true);
        }
        return;
      }

      const card = e.target.closest('.circuit-node');
      if (card) {
        const n = nodes.find(x => x.id === card.dataset.id);
        if (!n) return;
        const sRect = s.getBoundingClientRect();
        dragState = {
          node: n, el: card,
          moved: false,
          startX: n.x, startY: n.y,
          offX: e.clientX - sRect.left - n.x,
          offY: e.clientY - sRect.top - n.y
        };
        card.setPointerCapture(e.pointerId);
      }
    });

    s.addEventListener('pointermove', e => {
      const sRect = s.getBoundingClientRect();
      if (dragState) {
        if (!dragState.moved) {
          pushUndo();
          dragState.moved = true;
        }
        const nx = Math.max(8, Math.min(sRect.width - dragState.el.offsetWidth - 8, e.clientX - sRect.left - dragState.offX));
        const ny = Math.max(8, Math.min(sRect.height - dragState.el.offsetHeight - 8, e.clientY - sRect.top - dragState.offY));
        dragState.node.x = nx;
        dragState.node.y = ny;
        dragState.el.style.left = `${nx}px`;
        dragState.el.style.top = `${ny}px`;
        renderWires();
      } else if (pendingWire) {
        renderWires({ x: e.clientX - sRect.left, y: e.clientY - sRect.top });
      }
    });

    window.addEventListener('pointerup', () => { dragState = null; });
    s.addEventListener('click', e => {
      if (e.target === s || e.target === nl) {
        if (pendingWire) {
          nl.querySelectorAll('.active-pin').forEach(p => p.classList.remove('active-pin'));
          pendingWire = null;
          renderWires();
        }
      }
    });

    window.addEventListener('resize', () => { renderWires(); drawScope(); });
  }

  function init() {
    initEvents();
    loadPreset('halfAdder', false);
    updateUndoBtn();
  }

  return {
    init,
    undo,
    loadPreset,
    loadCustomCircuit,
    addNode,
    toggleClock,
    toggleAudio,
    gradeAgainstExpr,
    sweepTruthTable,
    importJSON,
    exportJSON,
    exportPNG,
    exportCanvasCsv,
    refreshTheme: () => { drawScope(); renderWires(); },
    clear: () => {
      if (nodes.length > 0) pushUndo();
      stopClock();
      nodes = []; wires = []; scopeHistory = []; pendingWire = null;
      document.getElementById('presetBadge').textContent = 'BLANK CANVAS · Add gates from the left dock';
      document.getElementById('canvasTruthDrawer').classList.add('hidden');
      renderNodes();
    }
  };
})();
