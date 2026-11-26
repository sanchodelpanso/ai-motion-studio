// Chapter 2: memory and the processor, drawn to be read with the sound off (creator, 2026-11-14; comments 202–213).
// One model for the whole chapter (scenes 5–9, "match scene 5"): the world never changes, it only changes state.
// It opens on a blue circuit board after the creator's memory-module picture (comment 202): four matte black memory chips
// in a block, tiny parts with silver ends, gold contact fingers along the near edge, gold-ringed holes, and the processor
// beside them. The memory chips slide off sideways and the memory opens into ONE linear memory, addresses 0x00 … 0x0F in
// hex: PROGRAM at the top (0x00 …), free rows, DATA at the bottom (0x0C …), where 0x0D is the variable $likes = 41. The
// processor opens sideways (its lid slides off, the die rises) and the die grows into a block diagram as the textbooks
// draw it: CONTROL UNIT (PC, INSTRUCTION REGISTER, DECODER with its opcode table), REGISTERS R0–R3, and the ALU
// (chapter 1's gate cascade, its own node `gates`, set into the slot left for it), wired inside on the die. The ADDRESS
// and DATA buses run on the paper into a rail along the memory's edge, where an address finds its own row.
//
// An instruction is 8 cells: 2 opcode, 2 register (R0–R3), 4 address or number. The opcodes are picked so that none is
// the number of the row it sits in (comment 206): LOAD ●○, ADD ●●, STORE ○●, JUMP ○○, drawn as cells, never as digits.
// 0x00 LOAD R1 ← 0x0D, 0x01 ADD R1 + 1, 0x02 STORE R1 → 0x0D.
//
// Everything that moves rides a wire and lights it as it goes (comments 208–212): an address rides the address bus and
// the rail to its row; a row's cells ride as dots up the rail and along the data bus; a value rides the data bus the same
// way. Inside the CPU the ADD lap is bits: 41's cells run from R1 into the ALU's input A, the instruction's 1 runs down
// from the decoder into B, and 42's cells run from RESULT back into R1 (R1 keeps 41 until 42 lands).
//
// Channels, scene 5: memhi, cpuhi (a chip rings), mopen (the memory chips slide off and the memory opens), copen (the
// processor opens into the diagram, the board fades into the paper), step 0 → 18 (three laps of six: 0 PC's address rides
// to its row, 1 the row's cells ride to the IR, 2 the decoder splits the fields, 3 the instruction's address rides to its
// row, or the operands ride into the ALU, 4 the value rides the data bus, or the result rides back to R1, 5 the result
// stays ringed and PC steps on), mc 0 → 1 (the PROGRAM rows ring as one block; 2: settled, no ring, no lap marks),
// many 0 → 1 (PROGRAM runs on: the free rows fill and the list grows out toward the viewer, pushing DATA along, PC racing;
// up to 1.6 runs it on past row 0x8F), phone (unused, comment 213).
// Scene 6 (rebuilt 2026-11-15 from the creator's storyboards): w01 8 → 0 → 8 (row 0x01's cells lift out, then are
// pressed back in one at a time, as the pencil fills the coding sheet's squares: part codesheet); bad 0 → 1 (one cell of
// LOAD's row flips over, a 0 turned to a 1, ringed red: its address 0x0D now reads 0x0F); badrun 0 → 1 (the row is
// read, the decoder reads LOAD R1 0x0F, 0x0F red, and 0x0F rides to the wrong row, ringed red, while $likes is ringed
// green).
// Scene 7: nick 0 → 4 (each PROGRAM row's assembly appears beside its cells, its nickname); hirow 0 … 3 (that row
// outlined, -1 none, the fraction fading it: a line on the sheet and its row, one step each). The assembler is the
// part asmpanel; it writes row 0x01 through w01.
// Scene 8: lw 0 → 1 (every row of the list shows its assembly beside its cells, a long listing); many up to 1.6 runs
// it past row 0x93; jump (row 0x7C, JUMP 0x84, rings; a dot runs the arrow in the gutter down to row 0x84, STORE R1
// 0x0D, which rings), insert 0 → .5 (two new rows slide in at 0x80 and every row after them slides two places down past
// the fixed addresses, STORE R1 0x0D's ring going with it to 0x86) .5 → 1 (the addresses of the moved rows light one
// after another), wrong (the dot runs the arrow again, red: 0x84 now holds ADD R3 7, ringed red; the step it meant, now
// at 0x86, ringed green), knots (the list's other jumps draw red across the gutter, crossing).
// Scene 9: ophi 0 → 1 (the opcode table and its ADD row ringed: the nicknames belong to this chip's table); xfer
// (row 0x01 read and decoded once more, ADD R1 1; the other family's processor is the part cpu2, fed from the rail).
//
// Nothing filled is printed under a raised block (the look's prints are pulled toward the camera and would scratch
// it), and no thin slab lies on another face (they would flicker at this distance): the memory's plate is made of
// blocks side by side, each its own colour all the way down (head, PROGRAM sage, the free rows, DATA charcoal, foot);
// the instruction register's dark pane is a block the cells stand on; the free rows are quiet pale squares in the
// print, not blocks.
// studio finish (creator, 2026-11-14; comment 223): in memory a 1 is a blue cell and a 0 a black one, the plate graphite, no
// blue board under it; the panels cream ceramic; the memory a dark board with raised
// cells and light type (comment 219), PCB edges and gold fingers (comment 220)
// (OFFP: an off bit as printed, the grey the 3D off cells render as, so a printed one and a built one match: 2026-11-15)
const __mK = { ON: P.blue, OFF: '#f0f2f5', OFFP: '#c8ccd2', /* (frosted, the creator's memory picture) a 0 is a white frosted tile, barely there; a printed 0 a soft grey */ LT: P.memoryInk, LTS: '#858b93', RING: P.paperHi, SAGE: P.paper, SAGES: P.paperEdge, CH: P.trace, CHS: P.ink, CREAM: '#eef0f2', CREAMS: '#8a9098', WIN: P.card, GOLD: P.pad, GOLDS: '#a2803a', RED: P.wrong, GRN: P.right, LED: P.signal, PALE: '#f2b9a2', INK: P.ink, SOFT: P.inkSoft, MEM: P.trace, MEMS: P.ink, SLATE: '#5b6b7a',
  PCB: P.ink, PCBS: P.board, TRACE: '#ff9a5c' /* (frosted try) orange traces */, PAD: '#d8b866', HOLE: '#e6e9ee', CHIP: P.ink, CHIPS: P.boardSide, SMDR: P.ink, SMDC: '#c4a374', SMDE: P.legs, BUS: '#b9a26a',
  SUB: P.ink, SUBS: P.boardSide, LID: P.board, LIDS: P.boardSide, DIE: P.trace, DIES: P.ink, SILK: '#5b6169', BAND: '#45494f', IRW: P.caseSide };
// (comments 657, 660) every name on the memory and the processor is one size, the callout tags' (24 print units ≈ 26 px); a
// row that has been executed keeps a faint outline (__mDONE), never a green tick
const __mNAME = 24, __mDONE = .3;
const __mN = 16, __mNX = 90, __mNXC = 150, __mRP = 34, __mNUM = 30;
// a row's words beside its cells (DM Mono, __mWS units: the longest, "STORE R2 0x09", runs from x -262 to about -137),
// and every outline round a row from x __mRX0 to __mRX1: round its address, its cells and its words, clear of the
// plate's edge at -120 (an outline must never cross the words it goes round)
const __mWS = 15, __mRX0 = -590, __mRX1 = -130;
const __mBITS = ['10011101', '11010001', '01011101', '10101110', '00000000', '00000000', '00000000', '00000000', '00000000', '00000000', '00000000', '00000000', '00000111', '00101001', '01011000', '00000000'];
const __m41 = '00101001', __m42 = '00101010', __m1 = '00000001', __mLIKES = 13;
const __mOPS = [['LOAD', 'R1', '0x0D'], ['ADD', 'R1', '1'], ['STORE', 'R1', '0x0D']];
const __mOPC = [['10', 'LOAD'], ['11', 'ADD'], ['01', 'STORE'], ['00', 'JUMP']];
const __mHEX = (n, w) => '0x' + n.toString(16).toUpperCase().padStart(w || 2, '0');
// scene 6: the pencil's slip fills LOAD's seventh cell (a 0), so its address 0x0D (1101) reads 0x0F (1111), the last DATA row
const __mBADJ = 6, __mBADB = '10011111', __mBADROW = 15;
// scene 7: the PROGRAM rows in assembly, their nicknames (the coding sheet writes the same lines)
const __mWORDS = ['LOAD R1 0x0D', 'ADD R1 1', 'STORE R1 0x0D', 'LOAD R2 0x0E'];
// an instruction's eight cells: 2 opcode, 2 register, 4 address or number; a JUMP's six after its opcode are its target's low six
const __mOPB = { LOAD: '10', ADD: '11', STORE: '01', JUMP: '00' };
function __mBitsOf(w) {
  // (comment 283) the one conditional jump (IF 0 JUMP 0x84) keeps JUMP's cells: the opcode table stays as it is
  const [op, a, b] = String(w).replace(/^IF 0 /, '').split(' ');
  if (op === 'JUMP') return '00' + (parseInt(a, 16) & 63).toString(2).padStart(6, '0');
  const n = (String(b).startsWith('0x') ? parseInt(b, 16) : Number(b)) & 15;
  return __mOPB[op] + (Number(String(a).slice(1)) & 3).toString(2).padStart(2, '0') + n.toString(2).padStart(4, '0');
}
// scene 8: the list's rows (row 0x04 on) as a program: a few jumps among loads, adds and stores; IF 0 JUMP 0x84 in row 0x7C (comment 283: an if needs a conditional jump)
// over eight rows to STORE R1 0x0D; two new rows inserted at 0x80 push everything from there two rows down
const __mJA = 0x7C, __mJB = 0x84, __mINS = 0x80, __mNEWW = ['STORE R2 0x09', 'LOAD R1 0x06'];
const __mSPEC = { 0x78: 'JUMP 0x86', 0x7C: 'IF 0 JUMP 0x84', 0x81: 'JUMP 0x7A', 0x82: 'ADD R3 7', 0x84: 'STORE R1 0x0D', 0x85: 'JUMP 0x8B', 0x89: 'JUMP 0x82' };
// (comments 296, 306) every row's word one size, the long IF 0 JUMP 0x84 too: the column is set a hair smaller (15) so the
// longest still ends clear of the row's outline
const __mWsz = (w) => { void w; return __mWS; };
function __mRowWord(r) {
  if (r < 4) return __mWORDS[r];
  if (__mSPEC[r]) return __mSPEC[r];
  const h = Math.imul(r + 17, 2654435761) >>> 0, ops = ['LOAD', 'ADD', 'STORE', 'ADD', 'LOAD', 'STORE', 'LOAD'], op = ops[h % 7], reg = 'R' + ((h >>> 4) & 3), n = (h >>> 8) & 15;
  return op === 'ADD' ? `ADD ${reg} ${(n % 9) + 1}` : `${op} ${reg} 0x${n.toString(16).toUpperCase().padStart(2, '0')}`;
}
// the gutter's arrows (scene 8): the main jump, then the other jumps where they sit once the rows have moved (source,
// the row number its JUMP still names, reach); their heads end at the cells' left edge
const __mJW = 22, __mKNOTS = [[0x78, 0x86, 32], [0x83, 0x7A, 10], [0x87, 0x8B, 27], [0x8B, 0x82, 16]];
const __mGX = -489;
// the list's address labels below row 0x0B, in strips of 30 rows
const __mSTR = [12, 42, 72, 102, 132];
// memory: plate x -640 … -120, rows from z -300; columns: region strip -640…-600, address -600…-500, cells, var -262…-150
const __mMX = (j) => -476 + j * 28, __mMZ = (i) => -300 + i * __mRP;
const __mMEM = { x0: -640, x1: -120, z0: -356, z1: 255 };   // (z1: room below the last row before the fingers, comment 253)
// the plate's blocks along z: head -356 … -317, PROGRAM -317 … -181 (rows 0–3), free -181 … 91 (rows 4–11), DATA 91 … 227 (rows 12–15), foot 227 … 235
const __mZP = -317, __mZF = -181, __mZD = 91, __mBD = 4 * __mRP, __mPH = 4;
// a block of the plate: a box with no face where the next block touches it (far: its -z end shows, near: its +z end shows),
// so two blocks side by side are one flat face with no seam for the look to ink
// CPU: plate x 0 … 600, z -290 … 220; control unit x 20 … 600, z -270 … -70; registers x 20 … 260, z -40 … 200; ALU slot centre (430, 75)
const __mCPU = { x0: 0, x1: 600, z0: -290, z1: 220 };
const __mCU = { x0: 20, z0: -270, w: 580, d: 200 };
const __mIRX = (j) => __mCU.x0 + 165 + j * 32, __mIRZ = __mCU.z0 + 80;
const __mRG = { x0: 20, z0: -40, w: 240, d: 240 }, __mRZ = (i) => __mRG.z0 + 50 + i * 50;
const __mALU = [430, 0, 75];
// the buses: address at z -230, data at z -55, both from the rail along the memory's edge (x -104) to the CPU
const __mBUSA = -230, __mBUSD = -55, __mRX = -104;
const __mFIELD = [[0, 2, P.signal], [2, 4, P.pad], [4, 8, P.blue]];
// chapter 3 (scene 12): a C function's scratchpad, the free rows 0x04–0x0B, holds its working values while it runs (the
// tap's 41, its 1, its 42 among them) and is wiped the instant the step ends
const __mSCR = ['00101001', '00000001', '00101010', '00001101', '01100100', '00010011', '10000000', '00000111'];
// the lockers past DATA (the creator's decision, 2026-11-14: "the lockers run on below DATA, your like's locker at 0x408"):
// rows 0x10, 0x11, a fold (a stretch skipped), rows 0x406 … 0x40C; the like's locker is the four rows 0x408–0x40B (an int)
const __mLKA = [0x10, 0x11, null, 0x406, 0x407, 0x408, 0x409, 0x40A, 0x40B, 0x40C], __mLKF = 26, __mLKD = 338, __mLK0 = 5;
// a lockers row's z from DATA's near edge (k: its place in __mLKA; the fold, k 2, a gap of __mLKF of its own)
const __mLKZ = (k) => k < 2 ? 17 + k * __mRP : k === 2 ? 2 * __mRP + __mLKF / 2 : 2 * __mRP + __mLKF + 17 + (k - 3) * __mRP;
// the like's 42 as an int in its four rows (little-endian, as the phone's chip stores it: 42, 0, 0, 0)
const __mLKB = ['00101010', '00000000', '00000000', '00000000'];
// (scene 14) someone else's data, given the same locker once it was handed back: a pattern of its own in all four rows
const __mLKS = ['11010110', '01101001', '10011100', '00111010'];
// (chapter 5, scenes 20–21) the other lockers, data no note reaches any more: two lockers of two rows each, 0x10–0x11
// (place 0, 1 in __mLKA) and 0x406–0x407 (place 3, 4); swept clean by the collector, then the stranger is given 0x10–0x11
const __mJK = [[0, '01100010'], [1, '00011101'], [3, '10100011'], [4, '01011100']];
