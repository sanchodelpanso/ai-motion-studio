// the wires inside the CPU, on its plate (memcore coordinates): the internal data bus with its branch into the registers,
// R1 → the ALU's input A, the decoder's number → input B, RESULT → back into R1; none crosses another
const __mY = 12.6;
const __mWD = [[0, __mY, __mBUSD], [__mIRX(7) + 2, __mY, __mBUSD]], __mWD2 = [[150, __mY, __mBUSD], [150, __mY, __mRG.z0]];
const __mWA = [[260, __mY, 52], [288, __mY, 52], [288, __mY, 152], [374, __mY, 152], [374, __mY, 140]];
const __mWB = [[430, __mY, -70], [430, __mY, 10]];
const __mWR = [[562, __mY, 75], [588, __mY, 75], [588, __mY, 186], [268, __mY, 186], [268, __mY, 70], [260, __mY, 70]];
// the rides: each a path for what travels (T) and the wire it lights (R), corner for corner
const __mPCT = (row) => [[92, 28, -191], [30, 28, __mBUSA], [-24, 22, __mBUSA], [__mRX, 22, __mBUSA], [__mRX, 22, __mMZ(row)]];
const __mPCR = (row) => [[16, 1.6, __mBUSA], [16, 1.6, __mBUSA], [-24, 1.6, __mBUSA], [__mRX, 1.6, __mBUSA], [__mRX, 1.6, __mMZ(row)]];
const __mADT = (row) => [[__mIRX(5.5), 30, __mCU.z0 + 161], [30, 28, __mBUSA], [-24, 22, __mBUSA], [__mRX, 22, __mBUSA], [__mRX, 22, __mMZ(row)]];
const __mVALT = [[-168, 22, __mMZ(13)], [__mRX, 22, __mMZ(13)], [__mRX, 22, __mBUSD], [-4, 22, __mBUSD], [16, 28, __mBUSD], [150, 28, __mBUSD], [163, 28, __mRZ(1) - 2]];
const __mVALR = [[__mRX, 1.6, __mMZ(13)], [__mRX, 1.6, __mMZ(13)], [__mRX, 1.6, __mBUSD], [-4, 1.6, __mBUSD], [16, 13, __mBUSD], [150, 13, __mBUSD], [150, 13, __mRG.z0]];
const __mDOTT = (j, row) => [[__mMX(j), 18, __mMZ(row)], [__mRX, 12, __mMZ(row)], [__mRX, 12, __mBUSD], [-4, 12, __mBUSD], [16, 20, __mBUSD], [__mIRX(j), 20, __mBUSD], [__mIRX(j), 38, -76], [__mIRX(j), 38, __mIRZ]];
const __mDOTR = (row) => [[__mRX, 1.6, __mMZ(row)], [__mRX, 1.6, __mMZ(row)], [__mRX, 1.6, __mBUSD], [-4, 1.6, __mBUSD], [16, 13, __mBUSD], [__mIRX(7) + 2, 13, __mBUSD], [__mIRX(7) + 2, 13, __mBUSD], [__mIRX(7) + 2, 13, __mBUSD]];
const __mAT = [[226, 30, 52], [262, 30, 52], [270, 16, 52], [288, 16, 52], [288, 16, 152], [374, 16, 152], [374, 16, 141]];
const __mAR = [[260, 13, 52], [260, 13, 52], [260, 13, 52], [288, 13, 52], [288, 13, 152], [374, 13, 152], [374, 13, 140]];
const __mBT = [[410, 30, -109], [430, 30, -100], [430, 30, -74], [430, 16, -64], [430, 16, 9]];
const __mBR = [[430, 13, -70], [430, 13, -70], [430, 13, -70], [430, 13, -70], [430, 13, 10]];
const __mRT = [[566, 20, 75], [588, 16, 75], [588, 16, 186], [268, 16, 186], [268, 16, 70], [262, 30, 68], [226, 30, 64]];
const __mRR = [[562, 13, 75], [588, 13, 75], [588, 13, 186], [268, 13, 186], [268, 13, 70], [260, 13, 70], [260, 13, 70]];

// (comment 659) the opcode lines: from the instruction register's first two cells up over the panel's top margin, down the
// gutter beside the opcode table and into the row they select (row L at z -204 + 34 L, its left edge at x 456)
const __mOPZ = (L) => __mCU.z0 + 66 + L * 34;
const __mOPT = (L) => [[__mIRX(.5), 31.6, __mIRZ], [__mIRX(.5), 31.6, -218], [__mIRX(.5), 27.6, -228], [446, 27.6, -228], [446, 27.6, __mOPZ(L)], [460, 27.6, __mOPZ(L)]];
