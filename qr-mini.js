/**
 * 轻量纯离线标准 QR Code 编码器（Version 1~5, Byte Mode, ECC-L）
 * 用于在局域网无外网环境下直接绘制微信可扫的真实二维码。
 */
(function () {
  // GF(256) 乘法表（多项式 0x11D）
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

  function gfMul(a, b) {
    return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]];
  }

  function rsGenerator(deg) {
    let poly = [1];
    for (let i = 0; i < deg; i++) {
      const next = new Array(poly.length + 1).fill(0);
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], EXP[i]);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecLen) {
    const gen = rsGenerator(ecLen);
    const out = new Uint8Array(data.length + ecLen);
    out.set(data);
    for (let i = 0; i < data.length; i++) {
      const factor = out[i];
      if (factor !== 0) {
        for (let j = 0; j < gen.length; j++) {
          out[i + j] ^= gfMul(gen[j], factor);
        }
      }
    }
    return out.slice(data.length);
  }

  // Version 1~5 ECC-L 参数表: [version, size, totalDataBytes, ecBytes, alignPos[]]
  const VERSIONS = [
    [1, 21, 19, 7, []],
    [2, 25, 34, 10, [6, 18]],
    [3, 29, 55, 15, [6, 22]],
    [4, 33, 80, 20, [6, 26]],
    [5, 37, 108, 26, [6, 30]]
  ];

  function encodeQR(text) {
    const bytes = new TextEncoder().encode(text);
    let spec = VERSIONS[VERSIONS.length - 1];
    for (let i = 0; i < VERSIONS.length; i++) {
      if (bytes.length + 2 <= VERSIONS[i][2]) {
        spec = VERSIONS[i];
        break;
      }
    }
    const [, size, dataCap, ecLen, align] = spec;

    // 1. 构造数据码字（Byte Mode 0100 + 8bit 长度 + payload + terminator + pad）
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    };
    pushBits(0b0100, 4);
    pushBits(bytes.length, 8);
    for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);
    pushBits(0, Math.min(4, dataCap * 8 - bits.length));
    while (bits.length % 8 !== 0) bits.push(0);

    const data = new Uint8Array(dataCap);
    for (let i = 0; i < bits.length / 8; i++) {
      let b = 0;
      for (let k = 0; k < 8; k++) b = (b << 1) | bits[i * 8 + k];
      data[i] = b;
    }
    const pads = [0xec, 0x11];
    for (let i = bits.length / 8, p = 0; i < dataCap; i++, p++) data[i] = pads[p & 1];

    const ec = rsEncode(data, ecLen);
    const codewords = new Uint8Array(data.length + ec.length);
    codewords.set(data);
    codewords.set(ec, data.length);

    // 2. 初始化矩阵与功能区标记
    const mat = Array.from({ length: size }, () => new Uint8Array(size));
    const func = Array.from({ length: size }, () => new Uint8Array(size));

    function setFunc(r, c, v) {
      if (r < 0 || c < 0 || r >= size || c >= size) return;
      mat[r][c] = v ? 1 : 0;
      func[r][c] = 1;
    }

    // 三个定位符 + 白边分隔
    function drawFinder(r0, c0) {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const on =
            dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6 &&
            (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
          setFunc(r0 + dr, c0 + dc, on ? 1 : 0);
        }
      }
    }
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // 对齐图形
    if (align.length) {
      for (const ar of align) {
        for (const ac of align) {
          if (func[ar][ac]) continue;
          for (let dr = -2; dr <= 2; dr++) {
            for (let dc = -2; dc <= 2; dc++) {
              const on = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
              setFunc(ar + dr, ac + dc, on ? 1 : 0);
            }
          }
        }
      }
    }

    // 时序图形
    for (let i = 8; i < size - 8; i++) {
      setFunc(6, i, i % 2 === 0 ? 1 : 0);
      setFunc(i, 6, i % 2 === 0 ? 1 : 0);
    }

    // 暗模块与格式区预留
    setFunc(size - 8, 8, 1);
    for (let i = 0; i < 9; i++) {
      if (!func[8][i]) setFunc(8, i, 0);
      if (!func[i][8]) setFunc(i, 8, 0);
    }
    for (let i = 0; i < 8; i++) {
      if (!func[8][size - 1 - i]) setFunc(8, size - 1 - i, 0);
      if (!func[size - 1 - i][8]) setFunc(size - 1 - i, 8, 0);
    }

    // 3. 蛇形填充数据位 + Mask 0 ((r + c) % 2 === 0)
    let bitIdx = 0;
    const totalBits = codewords.length * 8;
    let upward = true;
    for (let col = size - 1; col >= 1; col -= 2) {
      if (col === 6) col = 5;
      for (let i = 0; i < size; i++) {
        const row = upward ? size - 1 - i : i;
        for (let k = 0; k < 2; k++) {
          const c = col - k;
          if (func[row][c]) continue;
          let bit = 0;
          if (bitIdx < totalBits) {
            bit = (codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
          }
          if ((row + c) % 2 === 0) bit ^= 1; // Mask 0
          mat[row][c] = bit;
        }
      }
      upward = !upward;
    }

    // 4. 写入格式信息（ECC-L = 01, Mask 0 = 000 -> 15位 BCH 编码后 XOR 0x5412 = 0x77C4）
    const fmt = 0x77c4;
    const fmtCoords1 = [
      [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
      [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
    ];
    const fmtCoords2 = [
      [size - 1, 8], [size - 2, 8], [size - 3, 8], [size - 4, 8], [size - 5, 8], [size - 6, 8], [size - 7, 8],
      [8, size - 8], [8, size - 7], [8, size - 6], [8, size - 5], [8, size - 4], [8, size - 3], [8, size - 2], [8, size - 1]
    ];
    for (let i = 0; i < 15; i++) {
      const bit = (fmt >>> (14 - i)) & 1;
      mat[fmtCoords1[i][0]][fmtCoords1[i][1]] = bit;
      mat[fmtCoords2[i][0]][fmtCoords2[i][1]] = bit;
    }

    return { size, mat };
  }

  window.QRMini = {
    encode: encodeQR,
    drawToCanvas(ctx, text, x, y, drawSize) {
      const qr = encodeQR(text);
      const pad = 2;
      const cell = drawSize / (qr.size + pad * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x, y, drawSize, drawSize);
      ctx.fillStyle = "#0c1420";
      for (let r = 0; r < qr.size; r++) {
        for (let c = 0; c < qr.size; c++) {
          if (qr.mat[r][c]) {
            ctx.fillRect(x + (c + pad) * cell, y + (r + pad) * cell, Math.ceil(cell), Math.ceil(cell));
          }
        }
      }
    }
  };
})();
