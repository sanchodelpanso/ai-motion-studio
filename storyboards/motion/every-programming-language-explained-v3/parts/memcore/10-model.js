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
// Scene 6: w01 8 → 0 → 8 (row 0x01's cells lift out, then are pressed back in one at a time, by hand); bad 0 → 1 (one
// cell of LOAD's row flips red: the row is read, the decoder reads LOAD R1 0x0C, 0x0C rides to the wrong row, ringed
// red, while $likes is ringed green).
// Scene 7: words (the word blocks LOAD, ADD, STORE drop onto a chute), asm (the assembler rises left of the memory:
// a word slot, an upright card of the four words and their opcode cells, a gold stamp), stamp 0 → 1 (ADD hops into the
// slot, its line on the card lights, the stamp presses, the eight cells hop one by one into row 0x01), run 0 → 3 (the
// three rows are read in turn, each one's words appearing beside its cells; 3: the words stay).
// Scene 8: jump (row 0x82, JUMP 0x84, rings; a dot runs the arrow in the gutter to row 0x84, which rings), insert 0 → .5
// (two new rows drop in at 0x83 and every row after them slides two places down past the fixed addresses) .5 → 1 (the
// addresses of the moved rows light one after another), wrong (the dot runs the arrow again, red: 0x84 is now a new
// row, ringed red; the step it meant, now at 0x86, ringed green), knots (more red arrows draw across the gutter).
// Scene 9: fam (another chip family's control unit, a flat drawing turned to the screen, grows in at the upper right),
// xfer (row 0x01 is read and decoded ADD R1 1; its eight cells ride a dashed arrow to the other control unit, where they
// land on other switches, which turn red, and its decoder reads noise).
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
const __mK = { ON: '#2c54c6', OFF: '#060607', OFFP: '#4e4e4e', LT: '#e6e8ec', LTS: '#8a9098', RING: '#efece4', SAGE: '#efe9dc', SAGES: '#d6cdb8', CH: '#3b4046', CHS: '#272b30', CREAM: '#f4ecd8', CREAMS: '#d9ccad', WIN: '#fbf6ea', GOLD: '#c9a24e', GOLDS: '#a2803a', RED: '#d0402c', GRN: '#3f9a5a', LED: '#ff6a3d', PALE: '#f2b9a2', INK: '#26282c', SOFT: '#6b6f74', MEM: '#3b3e44', MEMS: '#2a2d32', SLATE: '#5b6b7a',
  PCB: '#2a2d32', PCBS: '#1d2024', TRACE: '#3c4047', PAD: '#d8b866', HOLE: '#efe6d1', CHIP: '#28292c', CHIPS: '#18191b', SMDR: '#2b2d31', SMDC: '#c4a374', SMDE: '#cfb27a', BUS: '#b9a26a',
  SUB: '#20262a', SUBS: '#14181b', LID: '#1b1d21', LIDS: '#101114', DIE: '#33393c', DIES: '#24292b', SILK: '#eef1f8', BAND: '#45494f', IRW: '#2f3438' };
const __mN = 16, __mNX = 90, __mNXC = 150, __mRP = 34, __mNUM = 30;
const __mBITS = ['10011101', '11010001', '01011101', '10101110', '00000000', '00000000', '00000000', '00000000', '00000000', '00000000', '00000000', '00000000', '00000111', '00101001', '01011000', '00000000'];
const __m41 = '00101001', __m42 = '00101010', __m1 = '00000001', __mLIKES = 13;
const __mOPS = [['LOAD', 'R1', '0x0D'], ['ADD', 'R1', '1'], ['STORE', 'R1', '0x0D']];
const __mOPC = [['10', 'LOAD'], ['11', 'ADD'], ['01', 'STORE'], ['00', 'JUMP']];
const __mHEX = (n, w) => '0x' + n.toString(16).toUpperCase().padStart(w || 2, '0');
// scene 6: LOAD's last address cell flipped, so its address 0x0D (1101) reads 0x0C (1100), the row above $likes
const __mBADJ = 7, __mBADB = '10011100';
// scene 7: the three rows in assembly, as the assembler reads them
const __mWORDS = ['LOAD R1 0x0D', 'ADD R1 1', 'STORE R1 0x0D'];
// scene 8: JUMP 0x84 in row 0x82; two new rows inserted at 0x83; the gutter's arrows end at the cells' left edge
const __mJA = 0x82, __mJB = 0x84, __mJBITS = '00000100', __mNEW = ['01101001', '10010110'];
const __mJW = 20, __mKNOTS = [[0x80, 0x88, 31], [0x87, 0x81, 12], [0x83, 0x8B, 25], [0x89, 0x85, 6]];
const __mGX = -489;
// scene 7: the assembler stands left of the memory, level with the PROGRAM rows; scene 9: the other control unit
const __mAS = { x: -830, z: -240 };
const __mFAM = [820, 60, -360], __mFAMS = 2.4;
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
const __mFIELD = [[0, 2, '#ec6240'], [2, 4, '#c9a24e'], [4, 8, '#2c54c6']];
