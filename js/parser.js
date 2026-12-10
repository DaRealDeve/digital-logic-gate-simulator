/* ==========================================================================
   js/parser.js — Multi-Notation Boolean Lexer, Shunting-Yard RPN Parser,
   Intermediate Sub-Expression Extractor, SOP/POS, Gray-Code K-Map & Equiv
   (Zero eval() — 100% safe deterministic evaluator)
   ========================================================================== */

window.BoolEngine = (function () {
  const PREC = { NOT: 4, AND: 3, NAND: 3, XOR: 2, XNOR: 2, OR: 1, NOR: 1 };
  const BINARY_OPS = new Set(['AND', 'OR', 'XOR', 'XNOR', 'NAND', 'NOR']);

  function tokenize(raw) {
    if (!raw || !raw.trim()) throw new Error('Expression is empty. Try (A . B) + (!A . C)');
    const s = raw.trim()
      .replace(/⊕/g, '^')
      .replace(/·/g, '.')
      .replace(/¬/g, '!')
      .replace(/&&/g, '&')
      .replace(/\|\|/g, '|');

    const tokens = [];
    let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }

      if (ch === '(') { tokens.push({ type: 'LP', val: '(' }); i++; continue; }
      if (ch === ')') { tokens.push({ type: 'RP', val: ')' }); i++; continue; }
      if (ch === '!' || ch === '~') { tokens.push({ type: 'OP', val: 'NOT', prefix: true }); i++; continue; }
      if (ch === "'") { tokens.push({ type: 'POST_NOT', val: 'NOT' }); i++; continue; }
      if (ch === '.' || ch === '*' || ch === '&') { tokens.push({ type: 'OP', val: 'AND' }); i++; continue; }
      if (ch === '+' || ch === '|') { tokens.push({ type: 'OP', val: 'OR' }); i++; continue; }
      if (ch === '^') { tokens.push({ type: 'OP', val: 'XOR' }); i++; continue; }
      if (ch === '0' || ch === '1') { tokens.push({ type: 'CONST', val: Number(ch) }); i++; continue; }

      if (/[A-Za-z]/.test(ch)) {
        let word = '';
        while (i < s.length && /[A-Za-z]/.test(s[i])) { word += s[i++]; }
        const up = word.toUpperCase();
        if (['AND', 'OR', 'NOT', 'XOR', 'XNOR', 'NAND', 'NOR'].includes(up)) {
          tokens.push({ type: 'OP', val: up, prefix: up === 'NOT' });
        } else {
          // Support implicit multiplication like AB or ABC
          for (const letter of up) {
            if (!['A', 'B', 'C', 'D'].includes(letter)) {
              throw new Error(`Unsupported variable "${letter}". Use variables A, B, C, or D (up to 4 variables).`);
            }
            tokens.push({ type: 'VAR', val: letter });
          }
        }
        continue;
      }
      throw new Error(`Unexpected symbol "${ch}" at position ${i + 1}.`);
    }

    // Insert implicit AND between adjacent operands, e.g. A B, A(B+C), (A)(B), A'B, A !B
    const expanded = [];
    for (let k = 0; k < tokens.length; k++) {
      const cur = tokens[k];
      if (expanded.length > 0) {
        const prev = expanded[expanded.length - 1];
        const prevEndsExpr = prev.type === 'VAR' || prev.type === 'CONST' || prev.type === 'RP' || prev.type === 'POST_NOT';
        const curStartsExpr = cur.type === 'VAR' || cur.type === 'CONST' || cur.type === 'LP' || (cur.type === 'OP' && cur.val === 'NOT');
        if (prevEndsExpr && curStartsExpr) {
          expanded.push({ type: 'OP', val: 'AND' });
        }
      }
      expanded.push(cur);
    }

    // Validate syntax (no consecutive binary ops, balanced parens)
    let depth = 0;
    for (let k = 0; k < expanded.length; k++) {
      const t = expanded[k];
      const prev = k > 0 ? expanded[k - 1] : null;
      if (t.type === 'LP') depth++;
      if (t.type === 'RP') {
        depth--;
        if (depth < 0) throw new Error('Unmatched closing parenthesis ")".');
        if (prev && (prev.type === 'LP' || (prev.type === 'OP' && BINARY_OPS.has(prev.val)))) {
          throw new Error('Empty or incomplete expression before ")".');
        }
      }
      if (t.type === 'OP' && BINARY_OPS.has(t.val)) {
        if (!prev || prev.type === 'LP' || prev.type === 'OP') {
          throw new Error(`Invalid operator placement near "${t.val}".`);
        }
        if (k === expanded.length - 1) {
          throw new Error(`Expression cannot end with operator "${t.val}".`);
        }
      }
      if (t.type === 'POST_NOT') {
        if (!prev || !(prev.type === 'VAR' || prev.type === 'CONST' || prev.type === 'RP' || prev.type === 'POST_NOT')) {
          throw new Error('Postfix NOT (\') must follow a variable or closing parenthesis.');
        }
      }
    }
    if (depth !== 0) throw new Error('Unmatched opening parenthesis "(".');
    return expanded;
  }

  function toAST(tokens) {
    // Shunting-Yard -> RPN -> AST
    const output = [];
    const stack = [];
    for (const t of tokens) {
      if (t.type === 'VAR' || t.type === 'CONST') {
        output.push(t);
      } else if (t.type === 'POST_NOT') {
        output.push({ type: 'OP', val: 'NOT' });
      } else if (t.type === 'OP') {
        if (t.val === 'NOT') {
          // Right-associative prefix NOT
          while (stack.length && stack[stack.length - 1].type === 'OP' && PREC[stack[stack.length - 1].val] > PREC.NOT) {
            output.push(stack.pop());
          }
          stack.push(t);
        } else {
          while (stack.length && stack[stack.length - 1].type === 'OP' && PREC[stack[stack.length - 1].val] >= PREC[t.val]) {
            output.push(stack.pop());
          }
          stack.push(t);
        }
      } else if (t.type === 'LP') {
        stack.push(t);
      } else if (t.type === 'RP') {
        while (stack.length && stack[stack.length - 1].type !== 'LP') {
          output.push(stack.pop());
        }
        if (!stack.length) throw new Error('Mismatched parentheses.');
        stack.pop();
      }
    }
    while (stack.length) {
      const top = stack.pop();
      if (top.type === 'LP') throw new Error('Unmatched opening parenthesis "(".');
      output.push(top);
    }

    // Build AST from RPN
    const astStack = [];
    for (const tok of output) {
      if (tok.type === 'VAR' || tok.type === 'CONST') {
        astStack.push({ kind: tok.type, val: tok.val, label: String(tok.val) });
      } else if (tok.val === 'NOT') {
        if (astStack.length < 1) throw new Error('NOT operator missing operand.');
        const child = astStack.pop();
        const lbl = (child.kind === 'VAR' || child.kind === 'CONST') ? `${child.label}'` : `(${child.label})'`;
        astStack.push({ kind: 'UNARY', op: 'NOT', child, label: lbl });
      } else {
        if (astStack.length < 2) throw new Error(`Operator "${tok.val}" missing operand.`);
        const right = astStack.pop();
        const left = astStack.pop();
        const symMap = { AND: '·', OR: '+', XOR: '⊕', XNOR: '⊙', NAND: '⊼', NOR: '⊽' };
        const sym = symMap[tok.val] || tok.val;
        const lStr = left.kind === 'BINARY' ? `(${left.label})` : left.label;
        const rStr = right.kind === 'BINARY' ? `(${right.label})` : right.label;
        astStack.push({ kind: 'BINARY', op: tok.val, left, right, label: `${lStr} ${sym} ${rStr}` });
      }
    }
    if (astStack.length !== 1) throw new Error('Invalid Boolean expression syntax.');
    return astStack[0];
  }

  function evalAST(node, env) {
    if (node.kind === 'CONST') return node.val;
    if (node.kind === 'VAR') return env[node.val] ?? 0;
    if (node.kind === 'UNARY') return evalAST(node.child, env) ? 0 : 1;
    const a = evalAST(node.left, env);
    const b = evalAST(node.right, env);
    switch (node.op) {
      case 'AND':  return (a & b);
      case 'OR':   return (a | b);
      case 'XOR':  return (a ^ b);
      case 'XNOR': return (a ^ b) ? 0 : 1;
      case 'NAND': return (a & b) ? 0 : 1;
      case 'NOR':  return (a | b) ? 0 : 1;
      default: return 0;
    }
  }

  function collectSubExprs(node, list, seen) {
    if (!node || node.kind === 'VAR' || node.kind === 'CONST') return;
    if (node.kind === 'UNARY') collectSubExprs(node.child, list, seen);
    if (node.kind === 'BINARY') {
      collectSubExprs(node.left, list, seen);
      collectSubExprs(node.right, list, seen);
    }
    if (!seen.has(node.label)) {
      seen.add(node.label);
      list.push(node);
    }
  }

  function analyze(exprStr) {
    const tokens = tokenize(exprStr);
    const ast = toAST(tokens);
    const varSet = new Set();
    tokens.forEach(t => { if (t.type === 'VAR') varSet.add(t.val); });
    const vars = Array.from(varSet).sort();
    if (vars.length === 0) vars.push('A');

    // Collect intermediate sub-expressions (cap to last 4 before final output to keep table crisp)
    const allSubs = [];
    collectSubExprs(ast, allSubs, new Set());
    const intermediates = allSubs.slice(0, Math.max(0, allSubs.length - 1)).slice(-3);

    const totalRows = 1 << vars.length;
    const rows = [];
    const minterms = [];
    const maxterms = [];

    for (let m = 0; m < totalRows; m++) {
      const env = {};
      vars.forEach((v, idx) => {
        env[v] = (m >> (vars.length - 1 - idx)) & 1;
      });
      const subVals = intermediates.map(n => evalAST(n, env));
      const out = evalAST(ast, env);
      if (out === 1) minterms.push(m); else maxterms.push(m);
      rows.push({ m, env, subVals, out });
    }

    // Algebraic SOP & POS
    const sopTerms = minterms.map(m => vars.map((v, i) => ((m >> (vars.length - 1 - i)) & 1) ? v : `${v}'`).join(''));
    const posTerms = maxterms.map(m => '(' + vars.map((v, i) => ((m >> (vars.length - 1 - i)) & 1) ? `${v}'` : v).join('+') + ')');

    return {
      vars,
      ast,
      intermediates: intermediates.map(n => n.label),
      rows,
      minterms,
      maxterms,
      sopNumeric: minterms.length ? `Σm(${minterms.join(', ')})` : '0 (Contradiction)',
      posNumeric: maxterms.length ? `ΠM(${maxterms.join(', ')})` : '1 (Tautology)',
      sopAlgebraic: sopTerms.length ? sopTerms.join(' + ') : '0',
      posAlgebraic: posTerms.length ? posTerms.join(' · ') : '1'
    };
  }

  function checkEquivalence(e1, e2) {
    const t1 = tokenize(e1);
    const t2 = tokenize(e2);
    const a1 = toAST(t1);
    const a2 = toAST(t2);
    const varSet = new Set();
    t1.forEach(t => { if (t.type === 'VAR') varSet.add(t.val); });
    t2.forEach(t => { if (t.type === 'VAR') varSet.add(t.val); });
    const vars = Array.from(varSet).sort();
    if (!vars.length) vars.push('A');

    const total = 1 << vars.length;
    let matches = 0;
    let firstDiff = null;
    for (let m = 0; m < total; m++) {
      const env = {};
      vars.forEach((v, idx) => { env[v] = (m >> (vars.length - 1 - idx)) & 1; });
      const r1 = evalAST(a1, env);
      const r2 = evalAST(a2, env);
      if (r1 === r2) matches++;
      else if (!firstDiff) firstDiff = { env, r1, r2 };
    }
    return { equivalent: matches === total, matches, total, vars, firstDiff };
  }

  function compileToCircuit(exprStr) {
    const tokens = tokenize(exprStr);
    const ast = toAST(tokens);
    const varSet = new Set();
    tokens.forEach(t => { if (t.type === 'VAR') varSet.add(t.val); });
    const vars = Array.from(varSet).sort();
    if (!vars.length) vars.push('A');

    const nodes = [];
    const wires = [];
    const varIds = {};
    let gid = 1;

    vars.forEach((v, idx) => {
      const id = `syn_in_${v}`;
      varIds[v] = id;
      nodes.push({ id, type: 'INPUT', name: v, x: 46, y: 64 + idx * 108, value: idx % 2 });
    });

    const colBuckets = new Map();
    function build(node) {
      if (node.kind === 'VAR') return { id: varIds[node.val], depth: 0 };
      if (node.kind === 'CONST') {
        const id = `syn_c_${gid++}`;
        nodes.push({ id, type: 'INPUT', name: String(node.val), x: 46, y: 390, value: node.val });
        return { id, depth: 0 };
      }
      if (node.kind === 'UNARY') {
        const ch = build(node.child);
        const depth = ch.depth + 1;
        const id = `syn_g_${gid++}`;
        const n = { id, type: 'NOT', name: 'NOT', x: 0, y: 0, depth };
        nodes.push(n);
        wires.push({ from: ch.id, to: id, pin: 0 });
        if (!colBuckets.has(depth)) colBuckets.set(depth, []);
        colBuckets.get(depth).push(n);
        return { id, depth };
      }
      const L = build(node.left);
      const R = build(node.right);
      const depth = Math.max(L.depth, R.depth) + 1;
      const id = `syn_g_${gid++}`;
      const n = { id, type: node.op, name: node.op, x: 0, y: 0, depth };
      nodes.push(n);
      wires.push({ from: L.id, to: id, pin: 0 });
      wires.push({ from: R.id, to: id, pin: 1 });
      if (!colBuckets.has(depth)) colBuckets.set(depth, []);
      colBuckets.get(depth).push(n);
      return { id, depth };
    }

    const root = build(ast);
    const maxDepth = Math.max(1, root.depth);
    const colGap = Math.min(205, Math.max(150, Math.floor(680 / (maxDepth + 1))));

    for (const [d, list] of colBuckets.entries()) {
      const spacing = Math.min(116, Math.max(88, Math.floor(420 / Math.max(1, list.length))));
      const startY = Math.max(52, Math.floor((470 - list.length * spacing) / 2));
      list.forEach((n, i) => {
        n.x = 56 + d * colGap;
        n.y = startY + i * spacing;
      });
    }

    const outId = 'syn_out_Y';
    nodes.push({ id: outId, type: 'OUTPUT', name: 'Y (Out)', x: 56 + (maxDepth + 1) * colGap, y: 205 });
    wires.push({ from: root.id, to: outId, pin: 0 });

    return {
      title: `AUTO-SYNTHESIZED CIRCUIT · Y = ${exprStr.trim()}`,
      nodes,
      wires
    };
  }

  // Compile ANY Boolean expression into a 100% Universal IC 7400 NAND-only circuit!
  function compileToAllNand(exprStr) {
    const tokens = tokenize(exprStr);
    const ast = toAST(tokens);
    const varSet = new Set();
    tokens.forEach(t => { if (t.type === 'VAR') varSet.add(t.val); });
    const vars = Array.from(varSet).sort();
    if (!vars.length) vars.push('A');

    const nodes = [];
    const wires = [];
    const varIds = {};
    const colBuckets = new Map();
    let gid = 1;

    vars.forEach((v, idx) => {
      const id = `nand_in_${v}`;
      varIds[v] = id;
      nodes.push({ id, type: 'INPUT', name: v, x: 42, y: 60 + idx * 105, value: idx % 2 });
    });

    function addNand(in1, in2, d) {
      const id = `nand_g_${gid++}`;
      const n = { id, type: 'NAND', name: `NAND ${gid - 1}`, x: 0, y: 0, depth: d };
      nodes.push(n);
      wires.push({ from: in1, to: id, pin: 0 });
      wires.push({ from: in2, to: id, pin: 1 });
      if (!colBuckets.has(d)) colBuckets.set(d, []);
      colBuckets.get(d).push(n);
      return { id, depth: d };
    }

    function buildNand(node) {
      if (node.kind === 'VAR') return { id: varIds[node.val], depth: 0 };
      if (node.kind === 'CONST') {
        const id = `nand_c_${gid++}`;
        nodes.push({ id, type: 'INPUT', name: String(node.val), x: 42, y: 390, value: node.val });
        return { id, depth: 0 };
      }
      if (node.kind === 'UNARY') {
        const ch = buildNand(node.child);
        return addNand(ch.id, ch.id, ch.depth + 1);
      }
      const L = buildNand(node.left);
      const R = buildNand(node.right);
      const d = Math.max(L.depth, R.depth);
      switch (node.op) {
        case 'NAND':
          return addNand(L.id, R.id, d + 1);
        case 'AND': {
          const t = addNand(L.id, R.id, d + 1);
          return addNand(t.id, t.id, t.depth + 1);
        }
        case 'OR': {
          const nL = addNand(L.id, L.id, L.depth + 1);
          const nR = addNand(R.id, R.id, R.depth + 1);
          return addNand(nL.id, nR.id, Math.max(nL.depth, nR.depth) + 1);
        }
        case 'NOR': {
          const nL = addNand(L.id, L.id, L.depth + 1);
          const nR = addNand(R.id, R.id, R.depth + 1);
          const orN = addNand(nL.id, nR.id, Math.max(nL.depth, nR.depth) + 1);
          return addNand(orN.id, orN.id, orN.depth + 1);
        }
        case 'XOR': {
          const t1 = addNand(L.id, R.id, d + 1);
          const t2 = addNand(L.id, t1.id, t1.depth + 1);
          const t3 = addNand(R.id, t1.id, t1.depth + 1);
          return addNand(t2.id, t3.id, Math.max(t2.depth, t3.depth) + 1);
        }
        case 'XNOR': {
          const t1 = addNand(L.id, R.id, d + 1);
          const t2 = addNand(L.id, t1.id, t1.depth + 1);
          const t3 = addNand(R.id, t1.id, t1.depth + 1);
          const xr = addNand(t2.id, t3.id, Math.max(t2.depth, t3.depth) + 1);
          return addNand(xr.id, xr.id, xr.depth + 1);
        }
        default:
          return addNand(L.id, R.id, d + 1);
      }
    }

    const root = buildNand(ast);
    const maxDepth = Math.max(1, root.depth);
    const colGap = Math.min(185, Math.max(132, Math.floor(720 / (maxDepth + 1))));

    for (const [d, list] of colBuckets.entries()) {
      const spacing = Math.min(112, Math.max(82, Math.floor(425 / Math.max(1, list.length))));
      const startY = Math.max(46, Math.floor((475 - list.length * spacing) / 2));
      list.forEach((n, i) => {
        n.x = 46 + d * colGap;
        n.y = startY + i * spacing;
      });
    }

    const outId = 'nand_out_Y';
    nodes.push({ id: outId, type: 'OUTPUT', name: 'Y (NAND)', x: Math.min(920, 46 + (maxDepth + 1) * colGap), y: 205 });
    wires.push({ from: root.id, to: outId, pin: 0 });

    return {
      title: `UNIVERSAL IC 7400 (ALL-NAND) SYNTHESIS · Y = ${exprStr.trim()} (${gid - 1} NAND gates)`,
      nodes,
      wires
    };
  }

  return { analyze, checkEquivalence, compileToCircuit, compileToAllNand };
})();
