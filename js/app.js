/* ==========================================================================
   js/app.js — Main UI Controller: Tabs, Theme, Undo (Cmd/Ctrl+Z),
   JSON Import/Export, PNG Snapshot, Boolean & All-NAND Synthesizers,
   K-Map View, 74xx DIP-14 Inspector, Lab Challenge Auto-Grader & Quiz
   ========================================================================== */

(function () {
  const { ICS, QUIZ, VIVA, CHALLENGES } = window.LabData;
  let lastBoolResult = null;
  let quizAnswers = new Map();
  let activeChallenge = null;

  // ---------------- TAB NAVIGATION ----------------
  function switchTab(tabId) {
    document.querySelectorAll('.tab-btn').forEach(b => {
      const active = b.dataset.tab === tabId;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    document.querySelectorAll('.tab-panel').forEach(p => {
      p.classList.toggle('active', p.id === `tab-${tabId}`);
    });
  }

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      if (document.getElementById('tab-canvas').classList.contains('active')) {
        e.preventDefault();
        window.CircuitStudio.undo();
      }
      return;
    }
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    const map = { '1': 'canvas', '2': 'boolean', '3': 'iclab', '4': 'quiz' };
    if (map[e.key]) switchTab(map[e.key]);
  });

  // ---------------- THEME TOGGLE ----------------
  document.getElementById('themeToggle').addEventListener('click', () => {
    const html = document.documentElement;
    const next = html.dataset.theme === 'dark' ? 'light' : 'dark';
    html.dataset.theme = next;
    document.getElementById('themeIcon').innerHTML = next === 'dark' ? '&#9728;' : '&#9790;';
    window.CircuitStudio.refreshTheme();
  });

  // ---------------- TEAM MODAL ----------------
  const modal = document.getElementById('teamModal');
  document.getElementById('teamInfoBtn').addEventListener('click', () => modal.classList.remove('hidden'));
  document.getElementById('closeTeamModal').addEventListener('click', () => modal.classList.add('hidden'));
  modal.addEventListener('click', e => { if (e.target === modal) modal.classList.add('hidden'); });

  // ---------------- CIRCUIT STUDIO BINDINGS ----------------
  document.querySelectorAll('.preset-btn').forEach(b => {
    b.addEventListener('click', () => {
      activeChallenge = null;
      document.getElementById('challengeBar').classList.add('hidden');
      window.CircuitStudio.loadPreset(b.dataset.preset);
    });
  });
  document.querySelectorAll('.gate-add-btn').forEach(b => {
    b.addEventListener('click', () => window.CircuitStudio.addNode(b.dataset.add));
  });
  document.getElementById('btnUndo').addEventListener('click', () => window.CircuitStudio.undo());
  document.getElementById('btnAutoClock').addEventListener('click', () => window.CircuitStudio.toggleClock());
  document.getElementById('btnAudioProbe').addEventListener('click', () => window.CircuitStudio.toggleAudio());
  document.getElementById('btnSweepTable').addEventListener('click', () => window.CircuitStudio.sweepTruthTable());
  document.getElementById('btnExportPng').addEventListener('click', () => window.CircuitStudio.exportPNG());
  document.getElementById('btnImportJson').addEventListener('click', () => document.getElementById('fileImportJson').click());
  document.getElementById('fileImportJson').addEventListener('change', e => {
    if (e.target.files?.[0]) { window.CircuitStudio.importJSON(e.target.files[0]); e.target.value = ''; }
  });
  document.getElementById('btnExportJson').addEventListener('click', () => window.CircuitStudio.exportJSON());
  document.getElementById('btnClearCanvas').addEventListener('click', () => window.CircuitStudio.clear());
  document.getElementById('btnExportCanvasCsv').addEventListener('click', () => window.CircuitStudio.exportCanvasCsv());
  document.getElementById('btnCloseDrawer').addEventListener('click', () => {
    document.getElementById('canvasTruthDrawer').classList.add('hidden');
  });

  // Challenge Bar Controls
  document.getElementById('btnGradeChallenge').addEventListener('click', () => {
    if (!activeChallenge) return;
    const res = window.CircuitStudio.gradeAgainstExpr(activeChallenge.expr);
    const el = document.getElementById('challengeGrade');
    el.textContent = res.msg;
    el.style.color = res.pass ? 'var(--signal)' : 'var(--danger)';
  });
  document.getElementById('btnExitChallenge').addEventListener('click', () => {
    activeChallenge = null;
    document.getElementById('challengeBar').classList.add('hidden');
    window.CircuitStudio.loadPreset('halfAdder');
  });

  // ---------------- BOOLEAN PARSER, K-MAP & SYNTHESIZERS ----------------
  function renderKMap(res) {
    const { vars, rows } = res;
    const valByM = new Map(rows.map(r => [r.m, r.out]));
    const badge = document.getElementById('kmapVarBadge');
    const box = document.getElementById('kmapContainer');

    if (vars.length === 1) {
      badge.textContent = '1-VAR MAP';
      box.innerHTML = `<table class="kmap-table"><tr><th>${vars[0]} = 0</th><th>${vars[0]} = 1</th></tr><tr>
        <td class="${valByM.get(0) ? 'kmap-cell-1' : ''}"><span class="kmap-min">m0</span>${valByM.get(0)}</td>
        <td class="${valByM.get(1) ? 'kmap-cell-1' : ''}"><span class="kmap-min">m1</span>${valByM.get(1)}</td>
      </tr></table>`;
      return;
    }

    if (vars.length === 2) {
      badge.textContent = '2-VAR K-MAP';
      const cells = [[0, 1], [2, 3]];
      let h = `<table class="kmap-table"><tr><th>${vars[0]} \\ ${vars[1]}</th><th>0</th><th>1</th></tr>`;
      ['0', '1'].forEach((rl, r) => {
        h += `<tr><th>${rl}</th>` + cells[r].map(m => `<td class="${valByM.get(m) ? 'kmap-cell-1' : ''}"><span class="kmap-min">m${m}</span>${valByM.get(m)}</td>`).join('') + `</tr>`;
      });
      box.innerHTML = h + '</table>';
      return;
    }

    if (vars.length === 3) {
      badge.textContent = '3-VAR K-MAP (GRAY CODE)';
      const cells = [[0, 1, 3, 2], [4, 5, 7, 6]];
      let h = `<table class="kmap-table"><tr><th>${vars[0]} \\ ${vars[1]}${vars[2]}</th><th>00</th><th>01</th><th>11</th><th>10</th></tr>`;
      ['0', '1'].forEach((rl, r) => {
        h += `<tr><th>${rl}</th>` + cells[r].map(m => `<td class="${valByM.get(m) ? 'kmap-cell-1' : ''}"><span class="kmap-min">m${m}</span>${valByM.get(m)}</td>`).join('') + `</tr>`;
      });
      box.innerHTML = h + '</table>';
      return;
    }

    badge.textContent = '4-VAR K-MAP (GRAY CODE)';
    const gray = ['00', '01', '11', '10'];
    const rowIdx = [0, 1, 3, 2];
    const colIdx = [0, 1, 3, 2];
    let h = `<table class="kmap-table"><tr><th>${vars[0]}${vars[1]} \\ ${vars[2]}${vars[3]}</th>${gray.map(g => `<th>${g}</th>`).join('')}</tr>`;
    rowIdx.forEach((rv, r) => {
      h += `<tr><th>${gray[r]}</th>` + colIdx.map(cv => {
        const m = (rv << 2) | cv;
        const v = valByM.get(m);
        return `<td class="${v ? 'kmap-cell-1' : ''}"><span class="kmap-min">m${m}</span>${v}</td>`;
      }).join('') + `</tr>`;
    });
    box.innerHTML = h + '</table>';
  }

  function runBooleanAnalysis() {
    const raw = document.getElementById('boolInput').value;
    const errEl = document.getElementById('boolError');
    try {
      const res = window.BoolEngine.analyze(raw);
      lastBoolResult = res;
      errEl.classList.add('hidden');
      document.getElementById('rowCountBadge').textContent = `${res.rows.length} ROWS (${res.vars.length} VARS)`;

      const headers = ['m', ...res.vars, ...res.intermediates, 'Y (OUT)'];
      let html = `<table class="data-table"><thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>`;
      res.rows.forEach(r => {
        html += `<tr><td><strong>${r.m}</strong></td>`;
        res.vars.forEach(v => { html += `<td>${r.env[v]}</td>`; });
        r.subVals.forEach(sv => { html += `<td>${sv}</td>`; });
        html += `<td><span class="bit-badge ${r.out ? 'b1' : 'b0'}">${r.out}</span></td></tr>`;
      });
      html += `</tbody></table>`;
      document.getElementById('boolTruthTable').innerHTML = html;

      renderKMap(res);

      document.getElementById('canonicalBox').innerHTML = `
        <div class="canon-row"><span class="canon-lbl">SOP Minterms:</span> ${res.sopNumeric}<br/><span style="color:var(--text-muted); font-size:12px;">${res.sopAlgebraic}</span></div>
        <div class="canon-row"><span class="canon-lbl">POS Maxterms:</span> ${res.posNumeric}<br/><span style="color:var(--text-muted); font-size:12px;">${res.posAlgebraic}</span></div>
      `;
    } catch (err) {
      errEl.textContent = '⚠ Syntax Guard: ' + err.message;
      errEl.classList.remove('hidden');
    }
  }

  // Synthesize Boolean Formula -> Live Wired Circuit
  document.getElementById('btnSynthesize').addEventListener('click', () => {
    const raw = document.getElementById('boolInput').value;
    const errEl = document.getElementById('boolError');
    try {
      const circ = window.BoolEngine.compileToCircuit(raw);
      errEl.classList.add('hidden');
      activeChallenge = null;
      document.getElementById('challengeBar').classList.add('hidden');
      switchTab('canvas');
      window.CircuitStudio.loadCustomCircuit(circ, true);
    } catch (err) {
      errEl.textContent = '⚠ Cannot synthesize: ' + err.message;
      errEl.classList.remove('hidden');
    }
  });

  // Universal IC 7400 All-NAND Circuit Synthesizer
  document.getElementById('btnSynthesizeNand').addEventListener('click', () => {
    const raw = document.getElementById('boolInput').value;
    const errEl = document.getElementById('boolError');
    try {
      const circ = window.BoolEngine.compileToAllNand(raw);
      errEl.classList.add('hidden');
      activeChallenge = null;
      document.getElementById('challengeBar').classList.add('hidden');
      switchTab('canvas');
      window.CircuitStudio.loadCustomCircuit(circ, true);
    } catch (err) {
      errEl.textContent = '⚠ Cannot synthesize All-NAND: ' + err.message;
      errEl.classList.remove('hidden');
    }
  });

  function runEquivalence() {
    const e1 = document.getElementById('equivE1').value;
    const e2 = document.getElementById('equivE2').value;
    const out = document.getElementById('equivResult');
    try {
      const r = window.BoolEngine.checkEquivalence(e1, e2);
      if (r.equivalent) {
        out.className = 'equiv-result equiv-ok';
        out.textContent = `✓ 100% LOGICALLY EQUIVALENT (${r.matches}/${r.total} rows match)`;
      } else {
        const diffStr = r.vars.map(v => `${v}=${r.firstDiff.env[v]}`).join(', ');
        out.className = 'equiv-result equiv-no';
        out.textContent = `✕ NOT EQUIVALENT (${r.matches}/${r.total} match) — Differs at [${diffStr}]: E1=${r.firstDiff.r1}, E2=${r.firstDiff.r2}`;
      }
    } catch (err) {
      out.className = 'equiv-result equiv-no';
      out.textContent = '⚠ ' + err.message;
    }
  }

  document.getElementById('btnEvalBool').addEventListener('click', runBooleanAnalysis);
  document.getElementById('boolInput').addEventListener('keydown', e => { if (e.key === 'Enter') runBooleanAnalysis(); });
  document.querySelectorAll('.chip-btn').forEach(b => {
    b.addEventListener('click', () => {
      document.getElementById('boolInput').value = b.dataset.expr;
      runBooleanAnalysis();
    });
  });
  document.getElementById('btnCheckEquiv').addEventListener('click', runEquivalence);

  document.getElementById('btnExportBoolCsv').addEventListener('click', () => {
    if (!lastBoolResult) return;
    const r = lastBoolResult;
    const hdr = ['m', ...r.vars, ...r.intermediates, 'Y'].join(',');
    const lines = [hdr, ...r.rows.map(row => [row.m, ...r.vars.map(v => row.env[v]), ...row.subVals, row.out].join(','))];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'boolean_truth_table.csv'; a.click();
    URL.revokeObjectURL(url);
  });

  // ---------------- 74xx IC LAB INSPECTOR ----------------
  function renderIC(code) {
    const ic = ICS.find(x => x.code === code) || ICS[0];
    document.querySelectorAll('.ic-sel-btn').forEach(b => b.classList.toggle('active', b.dataset.ic === ic.code));

    let pinsTop = '', pinsBot = '';
    for (let i = 0; i < 7; i++) {
      const topPin = 14 - i;
      const botPin = 1 + i;
      const x = 110 + i * 74;
      const tCol = topPin === 14 ? '#DC2626' : '#64748B';
      const bCol = botPin === 7 ? '#2563EB' : '#64748B';
      pinsTop += `<g class="ic-pin-hit" data-pin="${topPin}" style="cursor:pointer;">
        <rect x="${x}" y="38" width="28" height="36" rx="4" fill="#CBD5E1" stroke="#0F172A" stroke-width="2"/>
        <text x="${x + 14}" y="28" text-anchor="middle" font-family="Menlo" font-size="13" font-weight="800" fill="${tCol}">${topPin}</text>
      </g>`;
      pinsBot += `<g class="ic-pin-hit" data-pin="${botPin}" style="cursor:pointer;">
        <rect x="${x}" y="216" width="28" height="36" rx="4" fill="#CBD5E1" stroke="#0F172A" stroke-width="2"/>
        <text x="${x + 14}" y="274" text-anchor="middle" font-family="Menlo" font-size="13" font-weight="800" fill="${bCol}">${botPin}</text>
      </g>`;
    }

    document.getElementById('icChipSvgWrap').innerHTML = `
      <svg width="100%" viewBox="0 0 680 290">
        ${pinsTop}${pinsBot}
        <rect x="68" y="72" width="544" height="146" rx="14" fill="#0F172A" stroke="#334155" stroke-width="2.5"/>
        <path d="M68,120 A24,24 0 0 1 68,170 Z" fill="#F8FAFC" stroke="#334155" stroke-width="2"/>
        <text x="340" y="138" text-anchor="middle" font-family="Menlo" font-size="28" font-weight="900" fill="#FFFFFF">SN74LS${ic.code}N</text>
        <text x="340" y="168" text-anchor="middle" font-family="Menlo" font-size="13.5" font-weight="700" fill="#4ADE80">${ic.eq}  &middot;  DIP-14 PACKAGE</text>
      </svg>
    `;

    document.getElementById('icMetaCard').innerHTML = `
      <div class="eyebrow">SELECTED TTL CHIP</div>
      <h2 style="margin-bottom:8px;">${ic.name}</h2>
      <div class="canon-row"><span class="canon-lbl">Boolean Law:</span> ${ic.eq} &nbsp;|&nbsp; <span class="canon-lbl">Package:</span> ${ic.gates}</div>
      <p class="muted-note" style="margin-top:8px;">${ic.desc}</p>
    `;

    const infoBar = document.getElementById('icPinInfo');
    infoBar.textContent = `IC ${ic.code} Loaded — Hover or click any pin (1–14) to inspect its function.`;
    document.querySelectorAll('.ic-pin-hit').forEach(g => {
      const show = () => { infoBar.textContent = `PIN ${g.dataset.pin}:  ${ic.pins[g.dataset.pin]}`; };
      g.addEventListener('mouseenter', show);
      g.addEventListener('click', show);
    });
  }

  function initICLab() {
    const sel = document.getElementById('icSelector');
    sel.innerHTML = ICS.map(ic => `<button class="preset-btn ic-sel-btn" data-ic="${ic.code}">IC ${ic.code}</button>`).join('');
    sel.querySelectorAll('.ic-sel-btn').forEach(b => b.addEventListener('click', () => renderIC(b.dataset.ic)));
    renderIC('7400');
  }

  // ---------------- QUIZ, CHALLENGES & VIVA ----------------
  function renderQuizAndChallenges() {
    const list = document.getElementById('quizList');
    list.innerHTML = QUIZ.map((item, idx) => `
      <div class="q-item" data-q="${idx}">
        <div class="q-text">Q${idx + 1}. ${item.q}</div>
        <div class="q-opts">
          ${item.opts.map((opt, oIdx) => `<button class="q-opt" data-qi="${idx}" data-oi="${oIdx}">${opt}</button>`).join('')}
        </div>
        <div class="q-exp hidden" id="qexp-${idx}">${item.exp}</div>
      </div>
    `).join('');

    list.querySelectorAll('.q-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        const qi = Number(btn.dataset.qi);
        const oi = Number(btn.dataset.oi);
        if (quizAnswers.has(qi)) return;
        const correct = QUIZ[qi].ans === oi;
        quizAnswers.set(qi, correct);
        btn.classList.add(correct ? 'correct' : 'wrong');
        if (!correct) {
          list.querySelector(`.q-opt[data-qi="${qi}"][data-oi="${QUIZ[qi].ans}"]`).classList.add('correct');
        }
        document.getElementById(`qexp-${qi}`).classList.remove('hidden');
        const score = Array.from(quizAnswers.values()).filter(Boolean).length;
        document.getElementById('quizScoreBadge').textContent = `Score: ${score} / ${QUIZ.length}`;
      });
    });

    document.getElementById('challengeList').innerHTML = CHALLENGES.map(ch => `
      <div class="viva-card" style="border-left-color:var(--signal); display:flex; justify-content:space-between; align-items:center; gap:12px;">
        <div>
          <div class="viva-q">${ch.title}</div>
          <div class="viva-a">${ch.desc}</div>
        </div>
        <button class="action-btn lime launch-ch-btn" data-ch="${ch.id}">Launch &rarr;</button>
      </div>
    `).join('');

    document.querySelectorAll('.launch-ch-btn').forEach(b => {
      b.addEventListener('click', () => {
        const ch = CHALLENGES.find(x => x.id === b.dataset.ch);
        if (!ch) return;
        activeChallenge = ch;
        document.getElementById('challengeText').textContent = `${ch.title} — ${ch.desc}`;
        document.getElementById('challengeGrade').textContent = '';
        document.getElementById('challengeBar').classList.remove('hidden');
        switchTab('canvas');
        window.CircuitStudio.loadCustomCircuit(ch.starter, true);
      });
    });

    document.getElementById('vivaCards').innerHTML = VIVA.map(v => `
      <div class="viva-card"><div class="viva-q">${v.q}</div><div class="viva-a">${v.a}</div></div>
    `).join('');
  }

  document.getElementById('btnResetQuiz').addEventListener('click', () => {
    quizAnswers.clear();
    document.getElementById('quizScoreBadge').textContent = `Score: 0 / ${QUIZ.length}`;
    renderQuizAndChallenges();
  });

  // ---------------- BOOT ----------------
  window.CircuitStudio.init();
  runBooleanAnalysis();
  runEquivalence();
  initICLab();
  renderQuizAndChallenges();
})();
