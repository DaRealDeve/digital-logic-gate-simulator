/* ==========================================================================
   js/presets.js — 6 Built-In BEEE Circuit Presets, 74xx DIP-14 IC Database,
   Interactive Self-Check Quiz & Viva Q&A Data
   ========================================================================== */

window.LabData = {
  GATE_META: {
    INPUT:  { label: 'INPUT',  ic: 'Toggle 0/1', color: '#8CE62E', inputs: 0, outputs: 1 },
    OUTPUT: { label: 'OUTPUT', ic: 'LED Probe',  color: '#FF6BB5', inputs: 1, outputs: 0 },
    AND:    { label: 'AND',    ic: 'IC 7408',    color: '#4CE6D3', inputs: 2, outputs: 1 },
    OR:     { label: 'OR',     ic: 'IC 7432',    color: '#FFE14D', inputs: 2, outputs: 1 },
    NOT:    { label: 'NOT',    ic: 'IC 7404',    color: '#FF6BB5', inputs: 1, outputs: 1 },
    NAND:   { label: 'NAND',   ic: 'IC 7400',    color: '#8CE62E', inputs: 2, outputs: 1 },
    NOR:    { label: 'NOR',    ic: 'IC 7402',    color: '#B388FF', inputs: 2, outputs: 1 },
    XOR:    { label: 'XOR',    ic: 'IC 7486',    color: '#38BDF8', inputs: 2, outputs: 1 },
    XNOR:   { label: 'XNOR',   ic: 'IC 74266',   color: '#FFB020', inputs: 2, outputs: 1 }
  },

  PRESETS: {
    halfAdder: {
      title: 'PRESET: HALF ADDER · Sum = A ⊕ B, Carry = A · B',
      nodes: [
        { id: 'inA', type: 'INPUT',  name: 'A',     x: 70,  y: 115, value: 1 },
        { id: 'inB', type: 'INPUT',  name: 'B',     x: 70,  y: 300, value: 1 },
        { id: 'g1',  type: 'XOR',    name: 'XOR',   x: 340, y: 105 },
        { id: 'g2',  type: 'AND',    name: 'AND',   x: 340, y: 290 },
        { id: 'o1',  type: 'OUTPUT', name: 'Sum',   x: 630, y: 115 },
        { id: 'o2',  type: 'OUTPUT', name: 'Carry', x: 630, y: 300 }
      ],
      wires: [
        { from: 'inA', to: 'g1', pin: 0 },
        { from: 'inB', to: 'g1', pin: 1 },
        { from: 'inA', to: 'g2', pin: 0 },
        { from: 'inB', to: 'g2', pin: 1 },
        { from: 'g1',  to: 'o1', pin: 0 },
        { from: 'g2',  to: 'o2', pin: 0 }
      ]
    },

    fullAdder: {
      title: 'PRESET: FULL ADDER · Sum = A ⊕ B ⊕ Cin, Cout = AB + Cin(A ⊕ B)',
      nodes: [
        { id: 'inA', type: 'INPUT',  name: 'A',    x: 40,  y: 62,  value: 1 },
        { id: 'inB', type: 'INPUT',  name: 'B',    x: 40,  y: 196, value: 1 },
        { id: 'inC', type: 'INPUT',  name: 'Cin',  x: 40,  y: 330, value: 1 },
        { id: 'x1',  type: 'XOR',    name: 'XOR1', x: 255, y: 95 },
        { id: 'a1',  type: 'AND',    name: 'AND1', x: 255, y: 255 },
        { id: 'x2',  type: 'XOR',    name: 'XOR2', x: 485, y: 105 },
        { id: 'a2',  type: 'AND',    name: 'AND2', x: 485, y: 245 },
        { id: 'or1', type: 'OR',     name: 'OR',   x: 695, y: 285 },
        { id: 'oS',  type: 'OUTPUT', name: 'Sum',  x: 715, y: 105 },
        { id: 'oC',  type: 'OUTPUT', name: 'Cout', x: 895, y: 285 }
      ],
      wires: [
        { from: 'inA', to: 'x1',  pin: 0 },
        { from: 'inB', to: 'x1',  pin: 1 },
        { from: 'inA', to: 'a1',  pin: 0 },
        { from: 'inB', to: 'a1',  pin: 1 },
        { from: 'x1',  to: 'x2',  pin: 0 },
        { from: 'inC', to: 'x2',  pin: 1 },
        { from: 'x1',  to: 'a2',  pin: 0 },
        { from: 'inC', to: 'a2',  pin: 1 },
        { from: 'a2',  to: 'or1', pin: 0 },
        { from: 'a1',  to: 'or1', pin: 1 },
        { from: 'x2',  to: 'oS',  pin: 0 },
        { from: 'or1', to: 'oC',  pin: 0 }
      ]
    },

    deMorgan: {
      title: "PRESET: DE MORGAN'S 1ST LAW · (A · B)' ≡ A' + B'",
      nodes: [
        { id: 'inA', type: 'INPUT',  name: 'A',      x: 55,  y: 120, value: 1 },
        { id: 'inB', type: 'INPUT',  name: 'B',      x: 55,  y: 310, value: 0 },
        { id: 'nd',  type: 'NAND',   name: 'NAND',   x: 340, y: 85 },
        { id: 'n1',  type: 'NOT',    name: 'NOT A',  x: 270, y: 220 },
        { id: 'n2',  type: 'NOT',    name: 'NOT B',  x: 270, y: 340 },
        { id: 'or1', type: 'OR',     name: 'OR',     x: 495, y: 300 },
        { id: 'o1',  type: 'OUTPUT', name: "(A·B)'", x: 710, y: 85 },
        { id: 'o2',  type: 'OUTPUT', name: "A'+B'",  x: 710, y: 300 }
      ],
      wires: [
        { from: 'inA', to: 'nd',  pin: 0 },
        { from: 'inB', to: 'nd',  pin: 1 },
        { from: 'inA', to: 'n1',  pin: 0 },
        { from: 'inB', to: 'n2',  pin: 0 },
        { from: 'n1',  to: 'or1', pin: 0 },
        { from: 'n2',  to: 'or1', pin: 1 },
        { from: 'nd',  to: 'o1',  pin: 0 },
        { from: 'or1', to: 'o2',  pin: 0 }
      ]
    },

    universalNand: {
      title: 'PRESET: UNIVERSAL NAND · Building AND Gate Using Only 2 NAND Gates',
      nodes: [
        { id: 'inA', type: 'INPUT',  name: 'A',        x: 65,  y: 125, value: 1 },
        { id: 'inB', type: 'INPUT',  name: 'B',        x: 65,  y: 295, value: 1 },
        { id: 'nd1', type: 'NAND',   name: 'NAND 1',   x: 295, y: 205 },
        { id: 'nd2', type: 'NAND',   name: 'NAND INV', x: 525, y: 205 },
        { id: 'o1',  type: 'OUTPUT', name: 'A · B',    x: 755, y: 205 }
      ],
      wires: [
        { from: 'inA', to: 'nd1', pin: 0 },
        { from: 'inB', to: 'nd1', pin: 1 },
        { from: 'nd1', to: 'nd2', pin: 0 },
        { from: 'nd1', to: 'nd2', pin: 1 },
        { from: 'nd2', to: 'o1',  pin: 0 }
      ]
    },

    mux2to1: {
      title: "PRESET: 2-TO-1 MULTIPLEXER · Y = (S' · I0) + (S · I1)",
      nodes: [
        { id: 'inS',  type: 'INPUT',  name: 'S (Sel)', x: 45,  y: 65,  value: 1 },
        { id: 'inI0', type: 'INPUT',  name: 'I0',      x: 45,  y: 215, value: 0 },
        { id: 'inI1', type: 'INPUT',  name: 'I1',      x: 45,  y: 355, value: 1 },
        { id: 'notS', type: 'NOT',    name: "S'",      x: 255, y: 75 },
        { id: 'a0',   type: 'AND',    name: "S'·I0",   x: 465, y: 125 },
        { id: 'a1',   type: 'AND',    name: 'S·I1',    x: 465, y: 315 },
        { id: 'orM',  type: 'OR',     name: 'OR',      x: 685, y: 220 },
        { id: 'outY', type: 'OUTPUT', name: 'Out Y',   x: 880, y: 220 }
      ],
      wires: [
        { from: 'inS',  to: 'notS', pin: 0 },
        { from: 'notS', to: 'a0',   pin: 0 },
        { from: 'inI0', to: 'a0',   pin: 1 },
        { from: 'inS',  to: 'a1',   pin: 0 },
        { from: 'inI1', to: 'a1',   pin: 1 },
        { from: 'a0',   to: 'orM',  pin: 0 },
        { from: 'a1',   to: 'orM',  pin: 1 },
        { from: 'orM',  to: 'outY', pin: 0 }
      ]
    },

    smartAlarm: {
      title: 'PRESET: SMART HOME INTRUDER ALARM · Alarm = Armed · (Door + Window)',
      nodes: [
        { id: 'inA', type: 'INPUT',  name: 'Armed',  x: 65,  y: 65,  value: 1 },
        { id: 'inD', type: 'INPUT',  name: 'Door',   x: 65,  y: 200, value: 1 },
        { id: 'inW', type: 'INPUT',  name: 'Window', x: 65,  y: 335, value: 0 },
        { id: 'orS', type: 'OR',     name: 'OR',     x: 325, y: 262 },
        { id: 'andA',type: 'AND',    name: 'AND',    x: 555, y: 175 },
        { id: 'oAl', type: 'OUTPUT', name: 'SIREN',  x: 785, y: 175 }
      ],
      wires: [
        { from: 'inD',  to: 'orS',  pin: 0 },
        { from: 'inW',  to: 'orS',  pin: 1 },
        { from: 'inA',  to: 'andA', pin: 0 },
        { from: 'orS',  to: 'andA', pin: 1 },
        { from: 'andA', to: 'oAl',  pin: 0 }
      ]
    },

    majorityVoter: {
      title: 'PRESET: 3-INPUT MAJORITY VOTER · Y = AB + BC + AC (2-of-3 Fault Tolerance)',
      nodes: [
        { id: 'inA', type: 'INPUT',  name: 'Vote A', x: 45,  y: 55,  value: 1 },
        { id: 'inB', type: 'INPUT',  name: 'Vote B', x: 45,  y: 195, value: 1 },
        { id: 'inC', type: 'INPUT',  name: 'Vote C', x: 45,  y: 335, value: 0 },
        { id: 'ab',  type: 'AND',    name: 'A·B',    x: 280, y: 55 },
        { id: 'bc',  type: 'AND',    name: 'B·C',    x: 280, y: 195 },
        { id: 'ac',  type: 'AND',    name: 'A·C',    x: 280, y: 335 },
        { id: 'or1', type: 'OR',     name: 'OR 1',   x: 505, y: 135 },
        { id: 'or2', type: 'OR',     name: 'OR 2',   x: 695, y: 245 },
        { id: 'outM',type: 'OUTPUT', name: 'PASS',   x: 885, y: 245 }
      ],
      wires: [
        { from: 'inA', to: 'ab',  pin: 0 }, { from: 'inB', to: 'ab',  pin: 1 },
        { from: 'inB', to: 'bc',  pin: 0 }, { from: 'inC', to: 'bc',  pin: 1 },
        { from: 'inA', to: 'ac',  pin: 0 }, { from: 'inC', to: 'ac',  pin: 1 },
        { from: 'ab',  to: 'or1', pin: 0 }, { from: 'bc',  to: 'or1', pin: 1 },
        { from: 'or1', to: 'or2', pin: 0 }, { from: 'ac',  to: 'or2', pin: 1 },
        { from: 'or2', to: 'outM',pin: 0 }
      ]
    }
  },

  CHALLENGES: [
    {
      id: 'ch1',
      title: 'Challenge 1: Build an Equality Detector (XNOR)',
      desc: 'Wire inputs A and B so Output Y is 1 ONLY when A and B are equal (00 or 11).',
      expr: '!(A ^ B)',
      starter: {
        title: 'LAB CHALLENGE 1: Build Equality Detector (Y = 1 when A == B)',
        nodes: [
          { id: 'cA', type: 'INPUT', name: 'A', x: 80, y: 130, value: 0 },
          { id: 'cB', type: 'INPUT', name: 'B', x: 80, y: 290, value: 0 },
          { id: 'cY', type: 'OUTPUT', name: 'Y', x: 640, y: 210 }
        ],
        wires: []
      }
    },
    {
      id: 'ch2',
      title: 'Challenge 2: De Morgan NOR Gate',
      desc: 'Wire inputs A and B so Output Y is 1 ONLY when BOTH A = 0 and B = 0.',
      expr: '!A . !B',
      starter: {
        title: 'LAB CHALLENGE 2: Output Y = 1 ONLY when A = 0 and B = 0',
        nodes: [
          { id: 'cA', type: 'INPUT', name: 'A', x: 80, y: 130, value: 0 },
          { id: 'cB', type: 'INPUT', name: 'B', x: 80, y: 290, value: 0 },
          { id: 'cY', type: 'OUTPUT', name: 'Y', x: 640, y: 210 }
        ],
        wires: []
      }
    },
    {
      id: 'ch3',
      title: 'Challenge 3: 3-Input Safety Interlock',
      desc: 'Wire A, B, C so Output Y is 1 ONLY when ALL three safety sensors are 1.',
      expr: 'A . B . C',
      starter: {
        title: 'LAB CHALLENGE 3: Safety Interlock (Y = A · B · C)',
        nodes: [
          { id: 'cA', type: 'INPUT', name: 'A', x: 70, y: 80, value: 1 },
          { id: 'cB', type: 'INPUT', name: 'B', x: 70, y: 215, value: 1 },
          { id: 'cC', type: 'INPUT', name: 'C', x: 70, y: 350, value: 1 },
          { id: 'cY', type: 'OUTPUT', name: 'Y', x: 680, y: 215 }
        ],
        wires: []
      }
    }
  ],

  ICS: [
    {
      code: '7400', name: 'SN74LS00N — Quad 2-Input NAND Gate',
      eq: "Y = (A · B)'", gates: '4 independent NAND gates', desc: 'Universal TTL gate IC. Can implement NOT, AND, OR, XOR, and SR Latches using a single chip family.',
      pins: {
        1:'1A (Gate 1 In A)', 2:'1B (Gate 1 In B)', 3:'1Y (Gate 1 Out)',
        4:'2A (Gate 2 In A)', 5:'2B (Gate 2 In B)', 6:'2Y (Gate 2 Out)', 7:'GND (0V Ground)',
        8:'3Y (Gate 3 Out)', 9:'3A (Gate 3 In A)', 10:'3B (Gate 3 In B)',
        11:'4Y (Gate 4 Out)', 12:'4A (Gate 4 In A)', 13:'4B (Gate 4 In B)', 14:'VCC (+5V Power)'
      }
    },
    {
      code: '7402', name: 'SN74LS02N — Quad 2-Input NOR Gate',
      eq: "Y = (A + B)'", gates: '4 independent NOR gates', desc: 'Second universal gate IC. Note: pin order is reversed (Pin 1 is output 1Y, Pins 2–3 are inputs 1A/1B).',
      pins: {
        1:'1Y (Gate 1 Out)', 2:'1A (Gate 1 In A)', 3:'1B (Gate 1 In B)',
        4:'2Y (Gate 2 Out)', 5:'2A (Gate 2 In A)', 6:'2B (Gate 2 In B)', 7:'GND (0V Ground)',
        8:'3A (Gate 3 In A)', 9:'3B (Gate 3 In B)', 10:'3Y (Gate 3 Out)',
        11:'4A (Gate 4 In A)', 12:'4B (Gate 4 In B)', 13:'4Y (Gate 4 Out)', 14:'VCC (+5V Power)'
      }
    },
    {
      code: '7404', name: 'SN74LS04N — Hex Inverter (NOT Gate)',
      eq: "Y = A'", gates: '6 independent NOT inverters', desc: 'Six single-input logic inverters in one DIP-14 package. Essential for generating complemented signals.',
      pins: {
        1:'1A (Inv 1 In)', 2:'1Y (Inv 1 Out)', 3:'2A (Inv 2 In)', 4:'2Y (Inv 2 Out)',
        5:'3A (Inv 3 In)', 6:'3Y (Inv 3 Out)', 7:'GND (0V Ground)',
        8:'4Y (Inv 4 Out)', 9:'4A (Inv 4 In)', 10:'5Y (Inv 5 Out)', 11:'5A (Inv 5 In)',
        12:'6Y (Inv 6 Out)', 13:'6A (Inv 6 In)', 14:'VCC (+5V Power)'
      }
    },
    {
      code: '7408', name: 'SN74LS08N — Quad 2-Input AND Gate',
      eq: 'Y = A · B', gates: '4 independent AND gates', desc: 'Standard quad AND chip used for Carry generation in Half Adders and enable/interlock circuits.',
      pins: {
        1:'1A (Gate 1 In A)', 2:'1B (Gate 1 In B)', 3:'1Y (Gate 1 Out)',
        4:'2A (Gate 2 In A)', 5:'2B (Gate 2 In B)', 6:'2Y (Gate 2 Out)', 7:'GND (0V Ground)',
        8:'3Y (Gate 3 Out)', 9:'3A (Gate 3 In A)', 10:'3B (Gate 3 In B)',
        11:'4Y (Gate 4 Out)', 12:'4A (Gate 4 In A)', 13:'4B (Gate 4 In B)', 14:'VCC (+5V Power)'
      }
    },
    {
      code: '7432', name: 'SN74LS32N — Quad 2-Input OR Gate',
      eq: 'Y = A + B', gates: '4 independent OR gates', desc: 'Standard quad OR chip used to combine Carry outputs in Full Adders and multi-sensor alarm triggers.',
      pins: {
        1:'1A (Gate 1 In A)', 2:'1B (Gate 1 In B)', 3:'1Y (Gate 1 Out)',
        4:'2A (Gate 2 In A)', 5:'2B (Gate 2 In B)', 6:'2Y (Gate 2 Out)', 7:'GND (0V Ground)',
        8:'3Y (Gate 3 Out)', 9:'3A (Gate 3 In A)', 10:'3B (Gate 3 In B)',
        11:'4Y (Gate 4 Out)', 12:'4A (Gate 4 In A)', 13:'4B (Gate 4 In B)', 14:'VCC (+5V Power)'
      }
    },
    {
      code: '7486', name: 'SN74LS86N — Quad 2-Input XOR Gate',
      eq: 'Y = A ⊕ B', gates: '4 independent XOR gates', desc: 'Core arithmetic gate for Half/Full Adder Sum bits, binary parity checkers, and controlled inverters.',
      pins: {
        1:'1A (Gate 1 In A)', 2:'1B (Gate 1 In B)', 3:'1Y (Gate 1 Out)',
        4:'2A (Gate 2 In A)', 5:'2B (Gate 2 In B)', 6:'2Y (Gate 2 Out)', 7:'GND (0V Ground)',
        8:'3Y (Gate 3 Out)', 9:'3A (Gate 3 In A)', 10:'3B (Gate 3 In B)',
        11:'4Y (Gate 4 Out)', 12:'4A (Gate 4 In A)', 13:'4B (Gate 4 In B)', 14:'VCC (+5V Power)'
      }
    }
  ],

  QUIZ: [
    { q: 'Which 74xx TTL IC contains four 2-input NAND gates?', opts: ['IC 7408', 'IC 7400'], ans: 1, exp: 'SN74LS00N is the classic Quad 2-Input NAND IC (7408 is AND).' },
    { q: 'What is the output of an XOR gate when both inputs A = 1 and B = 1?', opts: ['0 (LOW)', '1 (HIGH)'], ans: 0, exp: 'XOR outputs HIGH only when inputs differ; equal inputs (1,1) yield 0.' },
    { q: "According to De Morgan's 1st Theorem, (A · B)' equals:", opts: ["A' · B'", "A' + B'"], ans: 1, exp: 'Break the bar and change the operator: (A · B)\' = A\' + B\'.' },
    { q: 'How many rows are in a complete 4-variable truth table?', opts: ['8 rows', '16 rows'], ans: 1, exp: 'A truth table with n variables has 2^n rows; 2^4 = 16 rows.' },
    { q: 'Minimum number of 2-input NAND gates required to build an OR gate:', opts: ['3 NAND gates', '4 NAND gates'], ans: 0, exp: 'Two NANDs invert A and B, and a third NAND combines them via De Morgan.' },
    { q: 'In a Half Adder, the Carry output Boolean equation is:', opts: ['A ⊕ B', 'A · B'], ans: 1, exp: 'Sum = A ⊕ B (XOR) while Carry = A · B (AND).' }
  ],

  VIVA: [
    { q: 'Q1. Why are NAND and NOR called Universal Gates?', a: 'Because any Boolean function (NOT, AND, OR, XOR, XNOR) and any combinational circuit can be built using only NAND or only NOR gates.' },
    { q: 'Q2. Difference between Half Adder and Full Adder?', a: 'A Half Adder adds 2 bits (A, B) producing Sum & Carry. A Full Adder adds 3 bits (A, B, Carry-In) so stages can chain into N-bit CPU adders.' },
    { q: 'Q3. XOR vs. XNOR in one line?', a: 'XOR is an inequality detector (1 when inputs differ); XNOR is an equality detector (1 when both inputs match).' },
    { q: 'Q4. Why do Karnaugh Maps use Gray Code (00, 01, 11, 10)?', a: 'Adjacent cells differ by strictly 1 bit, which lets groups of 2, 4, or 8 cells cancel changing variables cleanly.' },
    { q: 'Q5. What are the 5V TTL voltage thresholds?', a: '0.0V–0.8V = Logic 0 (LOW), 2.0V–5.0V = Logic 1 (HIGH), and 0.8V–2.0V is the undefined forbidden region.' },
    { q: 'Q6. SOP vs. POS Canonical Forms?', a: 'SOP (Sum of Products, Σm) sums minterms where Y = 1; POS (Product of Sums, ΠM) multiplies maxterms where Y = 0.' }
  ]
};
