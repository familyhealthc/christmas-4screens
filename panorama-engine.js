/**
 * 64:9 四联屏无缝全景圣诞长卷引擎 v2.0
 * 虚拟整屏画布尺寸：5120 x 720（4 块 1280x720 视口无缝拼接）
 * 特性：
 * 1. 全天昼夜自然演变（冬日晨曦 / 金色黄昏 / 极光星夜，按 D 键可手动切换）
 * 2. 电影级光影质感（列车过桥冰面实时倒影、铁轨雪雾、小屋炊烟、冰面滑冰者与发光麋鹿、前景虚化松枝与光斑）
 * 3. 跨屏高潮彩蛋（同步烟花盛典与冰面倒影、驯鹿雪橇许愿星雨、跨屏祝福暖光天灯、双屏璀璨流星）
 * 4. FHC+ 家家健康 Logo 融入（屏 4 定制品牌徽章 + 圣诞特快专列车厢徽标）
 * 5. 全部动画由系统时间 Date.now() 确定性驱动，4 台独立电脑零配置自动穿屏同步（[ / ] 微调 ±100ms）
 */
(function () {
  const WORLD_W = 5120;
  const SLICE_W = 1280;
  const WORLD_H = 720;

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpColor(c1, c2, t) {
    const r = Math.round(lerp(c1[0], c2[0], t));
    const g = Math.round(lerp(c1[1], c2[1], t));
    const b = Math.round(lerp(c1[2], c2[2], t));
    return `rgb(${r},${g},${b})`;
  }

  function clamp01(v) {
    return Math.max(0, Math.min(1, v));
  }

  // ===== 昼夜三态配色定义 =====
  const THEMES = {
    morning: {
      label: "冬日晨曦",
      skyTop: [24, 52, 92],
      skyMid: [66, 108, 152],
      skyLow: [184, 156, 160],
      skyBot: [232, 198, 168],
      farMtn: [58, 86, 122],
      midHillTop: [122, 146, 176],
      midHillBot: [56, 78, 108],
      fgTop: [148, 170, 196],
      fgBot: [42, 60, 86],
      riverTop: [62, 106, 148],
      riverMid: [118, 156, 188],
      riverBot: [42, 72, 106],
      starAlpha: 0.14,
      auroraAlpha: 0.12,
      lightIntensity: 0.58,
      sunGlow: 0.92,
      moonAlpha: 0.15,
      fireworkBoost: 0.45
    },
    sunset: {
      label: "金色黄昏",
      skyTop: [18, 28, 62],
      skyMid: [64, 50, 92],
      skyLow: [176, 92, 82],
      skyBot: [236, 162, 102],
      farMtn: [44, 42, 74],
      midHillTop: [78, 62, 90],
      midHillBot: [30, 34, 56],
      fgTop: [74, 62, 86],
      fgBot: [20, 24, 40],
      riverTop: [46, 52, 86],
      riverMid: [142, 94, 88],
      riverBot: [28, 34, 58],
      starAlpha: 0.55,
      auroraAlpha: 0.35,
      lightIntensity: 0.88,
      sunGlow: 0.85,
      moonAlpha: 0.55,
      fireworkBoost: 0.85
    },
    night: {
      label: "极光星夜",
      skyTop: [4, 9, 21],
      skyMid: [11, 26, 52],
      skyLow: [20, 42, 72],
      skyBot: [11, 21, 38],
      farMtn: [16, 34, 60],
      midHillTop: [28, 51, 80],
      midHillBot: [10, 19, 34],
      fgTop: [30, 52, 80],
      fgBot: [8, 16, 28],
      riverTop: [16, 50, 82],
      riverMid: [25, 72, 107],
      riverBot: [8, 23, 41],
      starAlpha: 1.0,
      auroraAlpha: 1.0,
      lightIntensity: 1.0,
      sunGlow: 0.0,
      moonAlpha: 1.0,
      fireworkBoost: 1.0
    }
  };

  function blendTheme(a, b, f) {
    return {
      skyTop: [lerp(a.skyTop[0], b.skyTop[0], f), lerp(a.skyTop[1], b.skyTop[1], f), lerp(a.skyTop[2], b.skyTop[2], f)],
      skyMid: [lerp(a.skyMid[0], b.skyMid[0], f), lerp(a.skyMid[1], b.skyMid[1], f), lerp(a.skyMid[2], b.skyMid[2], f)],
      skyLow: [lerp(a.skyLow[0], b.skyLow[0], f), lerp(a.skyLow[1], b.skyLow[1], f), lerp(a.skyLow[2], b.skyLow[2], f)],
      skyBot: [lerp(a.skyBot[0], b.skyBot[0], f), lerp(a.skyBot[1], b.skyBot[1], f), lerp(a.skyBot[2], b.skyBot[2], f)],
      farMtn: [lerp(a.farMtn[0], b.farMtn[0], f), lerp(a.farMtn[1], b.farMtn[1], f), lerp(a.farMtn[2], b.farMtn[2], f)],
      midHillTop: [lerp(a.midHillTop[0], b.midHillTop[0], f), lerp(a.midHillTop[1], b.midHillTop[1], f), lerp(a.midHillTop[2], b.midHillTop[2], f)],
      midHillBot: [lerp(a.midHillBot[0], b.midHillBot[0], f), lerp(a.midHillBot[1], b.midHillBot[1], f), lerp(a.midHillBot[2], b.midHillBot[2], f)],
      fgTop: [lerp(a.fgTop[0], b.fgTop[0], f), lerp(a.fgTop[1], b.fgTop[1], f), lerp(a.fgTop[2], b.fgTop[2], f)],
      fgBot: [lerp(a.fgBot[0], b.fgBot[0], f), lerp(a.fgBot[1], b.fgBot[1], f), lerp(a.fgBot[2], b.fgBot[2], f)],
      riverTop: [lerp(a.riverTop[0], b.riverTop[0], f), lerp(a.riverTop[1], b.riverTop[1], f), lerp(a.riverTop[2], b.riverTop[2], f)],
      riverMid: [lerp(a.riverMid[0], b.riverMid[0], f), lerp(a.riverMid[1], b.riverMid[1], f), lerp(a.riverMid[2], b.riverMid[2], f)],
      riverBot: [lerp(a.riverBot[0], b.riverBot[0], f), lerp(a.riverBot[1], b.riverBot[1], f), lerp(a.riverBot[2], b.riverBot[2], f)],
      starAlpha: lerp(a.starAlpha, b.starAlpha, f),
      auroraAlpha: lerp(a.auroraAlpha, b.auroraAlpha, f),
      lightIntensity: lerp(a.lightIntensity, b.lightIntensity, f),
      sunGlow: lerp(a.sunGlow, b.sunGlow, f),
      moonAlpha: lerp(a.moonAlpha, b.moonAlpha, f),
      fireworkBoost: lerp(a.fireworkBoost, b.fireworkBoost, f)
    };
  }

  function resolveTheme(phaseMode) {
    if (phaseMode === "morning") return THEMES.morning;
    if (phaseMode === "sunset") return THEMES.sunset;
    if (phaseMode === "night") return THEMES.night;

    // auto 模式：按当前系统小时自然过渡
    const now = new Date();
    const h = now.getHours() + now.getMinutes() / 60;
    if (h >= 7.5 && h < 12.0) return THEMES.morning;
    if (h >= 12.0 && h < 14.0) return blendTheme(THEMES.morning, THEMES.sunset, (h - 12.0) / 2.0);
    if (h >= 14.0 && h < 16.5) return THEMES.sunset;
    if (h >= 16.5 && h < 18.0) return blendTheme(THEMES.sunset, THEMES.night, (h - 16.5) / 1.5);
    if (h >= 6.0 && h < 7.5) return blendTheme(THEMES.night, THEMES.morning, (h - 6.0) / 1.5);
    return THEMES.night;
  }

  // ===== 预加载 FHC+ 家家健康 Logo（精确裁剪透明空白边距） =====
  const logoState = { img: null, ready: false };
  function loadLogo(path) {
    if (!path) return;
    const img = new Image();
    img.onload = () => {
      logoState.img = img;
      logoState.ready = true;
    };
    img.src = path;
  }

  // ===== 确定性世界静态要素 =====
  const rng = mulberry32(20261225);

  const stars = Array.from({ length: 360 }, () => ({
    x: rng() * WORLD_W,
    y: rng() * (WORLD_H * 0.62),
    r: 0.7 + rng() * 1.9,
    sp: 0.9 + rng() * 2.2,
    ph: rng() * Math.PI * 2
  }));

  const farMountains = [];
  for (let x = 0; x <= WORLD_W; x += 64) {
    const y =
      395 +
      Math.sin(x * 0.0021) * 78 +
      Math.cos(x * 0.0053 + 1.2) * 44 +
      Math.sin(x * 0.011 + 0.4) * 18;
    farMountains.push({ x, y });
  }

  const midHills = [];
  for (let x = 0; x <= WORLD_W; x += 48) {
    const riverDip = Math.exp(-Math.pow((x - 1920) / 345, 2)) * 128;
    const y =
      482 +
      Math.sin(x * 0.0028 + 0.7) * 32 +
      Math.cos(x * 0.0067) * 16 +
      riverDip;
    midHills.push({ x, y });
  }

  const pines = [];
  for (let i = 0; i < 140; i++) {
    const x = rng() * WORLD_W;
    if (x > 1420 && x < 2420) continue;
    if (x > 3040 && x < 3360) continue;
    const layer = i % 2;
    const baseY = layer === 0 ? 525 + rng() * 30 : 560 + rng() * 30;
    pines.push({
      x,
      y: baseY,
      h: (layer === 0 ? 78 : 112) * (0.72 + rng() * 0.55),
      w: (layer === 0 ? 34 : 50) * (0.75 + rng() * 0.45),
      layer
    });
  }
  pines.sort((a, b) => a.layer - b.layer);

  const bigTreeLights = [];
  const palette = ["#ffe291", "#f4b952", "#dc4340", "#fff4da", "#6de0b6"];
  for (let i = 0; i < 102; i++) {
    const u = Math.pow(rng(), 0.72);
    bigTreeLights.push({
      u,
      off: rng() * 2 - 1,
      ball: i % 4 === 0,
      col: palette[i % palette.length],
      ph: rng() * Math.PI * 2,
      sp: 1.6 + rng() * 2.4
    });
  }

  const snowFlakes = Array.from({ length: 440 }, () => {
    const depth = rng();
    return {
      x0: rng() * WORLD_W,
      y0: rng() * WORLD_H,
      r: 0.9 + depth * 2.9,
      vx: 14 + depth * 28,
      vy: 26 + depth * 52,
      amp: 12 + depth * 22,
      sp: 0.5 + rng() * 1.1,
      ph: rng() * Math.PI * 2,
      a: 0.24 + depth * 0.62
    };
  });

  // 前景柔和虚化暖金光斑（电影感 Bokeh）
  const bokehs = Array.from({ length: 44 }, () => ({
    x0: rng() * WORLD_W,
    y0: rng() * WORLD_H,
    r: 22 + rng() * 54,
    vx: 6 + rng() * 10,
    vy: -(5 + rng() * 12),
    ph: rng() * Math.PI * 2,
    sp: 0.4 + rng() * 0.7,
    col: rng() > 0.3 ? "255, 214, 132" : "120, 232, 192",
    maxA: 0.03 + rng() * 0.045
  }));

  // 跨屏烟花编排（绑定 28s 列车周期：当列车越过石拱桥驶向圣诞小镇时依次在屏 2 -> 3 -> 4 绽放！）
  const fireworkShows = [
    { startSec: 12.2, x: 1840, y: 175, col1: [255, 224, 128], col2: [255, 168, 86], rays: 30, size: 112 },
    { startSec: 13.6, x: 2320, y: 152, col1: [98, 245, 198], col2: [255, 242, 190], rays: 28, size: 104 },
    { startSec: 15.1, x: 3040, y: 148, col1: [255, 118, 122], col2: [255, 226, 138], rays: 34, size: 124 },
    { startSec: 16.7, x: 3560, y: 168, col1: [255, 234, 152], col2: [148, 214, 255], rays: 30, size: 110 },
    { startSec: 18.3, x: 4060, y: 156, col1: [255, 196, 108], col2: [255, 120, 128], rays: 32, size: 116 }
  ];

  // 顶部贯穿 4 屏的松枝彩灯带（12 段优雅弧线）
  const garlandNeedles = [];
  const garlandBulbs = [];
  const SWAGS_TOTAL = 12;
  const SWAG_W = WORLD_W / SWAGS_TOTAL;
  function garlandY(x) {
    const local = (((x % SWAG_W) + SWAG_W) % SWAG_W) / SWAG_W;
    return 14 + Math.sin(local * Math.PI) * 52;
  }
  for (let x = 0; x <= WORLD_W; x += 8) {
    const y = garlandY(x);
    for (let k = 0; k < 2; k++) {
      const ang = (rng() - 0.5) * Math.PI * 1.1 + Math.PI * 0.5;
      const len = 10 + rng() * 14;
      garlandNeedles.push({
        x,
        y,
        x2: x + Math.cos(ang) * len,
        y2: y + Math.sin(ang) * len,
        col: k === 0 ? "#0c271f" : "#184638"
      });
    }
  }
  const bulbCols = ["#ffe79e", "#ffd176", "#ffad5c", "#fff5d4", "#f26b5c"];
  for (let i = 0; i < 144; i++) {
    const x = (i + 0.5) * (WORLD_W / 144);
    garlandBulbs.push({
      x,
      y: garlandY(x) + 5 + (i % 2 === 0 ? 3 : -2),
      col: bulbCols[i % bulbCols.length],
      ph: i * 0.65,
      sp: 1.5 + (i % 4) * 0.4
    });
  }

  // ===== 辅助绘制函数 =====
  function drawPine(ctx, x, y, w, h, col, snowCap) {
    // 树干
    ctx.fillStyle = "#161110";
    ctx.fillRect(x - w * 0.08, y - h * 0.14, w * 0.16, h * 0.16);
    for (let i = 0; i < 4; i++) {
      const t0 = i / 4;
      const t1 = (i + 1) / 4;
      const topY = y - h * (1 - t0 * 0.72);
      const botY = y - h * (1 - t1) + (i === 3 ? 0 : h * 0.12);
      const hw = w * 0.5 * (0.34 + t1 * 0.66);
      // 柔和扇形垂枝轮廓（告别生硬直线三角形）
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(x, topY);
      ctx.quadraticCurveTo(x - hw * 0.45, topY + (botY - topY) * 0.58, x - hw, botY);
      ctx.quadraticCurveTo(x - hw * 0.45, botY - 4, x, botY + 3);
      ctx.quadraticCurveTo(x + hw * 0.45, botY - 4, x + hw, botY);
      ctx.quadraticCurveTo(x + hw * 0.45, topY + (botY - topY) * 0.58, x, topY);
      ctx.closePath();
      ctx.fill();
      if (snowCap) {
        ctx.fillStyle = "rgba(226, 240, 255, 0.34)";
        ctx.beginPath();
        ctx.moveTo(x, topY);
        ctx.quadraticCurveTo(x - hw * 0.35, topY + (botY - topY) * 0.36, x - hw * 0.62, topY + (botY - topY) * 0.50);
        ctx.quadraticCurveTo(x - hw * 0.2, topY + (botY - topY) * 0.32, x, topY + (botY - topY) * 0.36);
        ctx.quadraticCurveTo(x + hw * 0.22, topY + (botY - topY) * 0.30, x + hw * 0.55, topY + (botY - topY) * 0.46);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  function drawChimneySmoke(ctx, sx, sy, t, seed) {
    for (let i = 0; i < 7; i++) {
      const age = ((t * 0.52 + seed + i * 0.24) % 1.68) / 1.68;
      const px = sx + age * 40 + Math.sin(age * 6 + seed) * 8;
      const py = sy - age * 64;
      const pr = 4.5 + age * 15;
      const pa = (1 - age) * (age < 0.15 ? age / 0.15 : 1) * 0.24;
      ctx.fillStyle = `rgba(235, 244, 255, ${pa})`;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 精致欧式木构雪乡小屋（含砖烟囱、厚雪屋檐、冰凌、檐下彩灯串、圆拱花环门、钟楼时钟）
  function drawCottage(ctx, cx, baseY, cw, ch, roofH, t, phase, hasTower, lightIntensity) {
    ctx.save();
    // 1. 红砖烟囱 + 积雪领口 + 袅袅炊烟
    const chX = cx + cw * 0.24;
    const chY = baseY - ch - roofH * 0.78;
    drawChimneySmoke(ctx, chX + 6, chY - 4, t, phase);
    ctx.fillStyle = "#4d2724";
    ctx.fillRect(chX, chY, 12, 28);
    ctx.strokeStyle = "rgba(20, 12, 14, 0.45)";
    ctx.lineWidth = 1;
    for (let by = chY + 6; by < chY + 24; by += 6) {
      ctx.beginPath(); ctx.moveTo(chX, by); ctx.lineTo(chX + 12, by); ctx.stroke();
    }
    ctx.fillStyle = "#eaf4ff";
    ctx.beginPath(); ctx.roundRect(chX - 2, chY - 3, 16, 5.5, 3); ctx.fill();

    // 2. 暖木与石基墙体（含立面明暗与都铎木梁框架）
    const wallGrad = ctx.createLinearGradient(cx - cw / 2, baseY - ch, cx + cw / 2, baseY - ch);
    wallGrad.addColorStop(0, "#2d2838");
    wallGrad.addColorStop(0.55, "#3a3242");
    wallGrad.addColorStop(1, "#211d2c");
    ctx.fillStyle = wallGrad;
    ctx.fillRect(cx - cw / 2, baseY - ch, cw, ch);

    // 底部石砌墙基
    ctx.fillStyle = "#1c2230";
    ctx.fillRect(cx - cw / 2 - 1, baseY - 11, cw + 2, 11);

    // 都铎风深胡桃木纵横梁架
    ctx.strokeStyle = "#171420";
    ctx.lineWidth = 2.4;
    ctx.strokeRect(cx - cw / 2 + 1, baseY - ch + 1, cw - 2, ch - 11);
    ctx.beginPath();
    ctx.moveTo(cx - cw / 2, baseY - ch * 0.52); ctx.lineTo(cx + cw / 2, baseY - ch * 0.52);
    ctx.moveTo(cx - cw * 0.18, baseY - ch); ctx.lineTo(cx - cw * 0.18, baseY - 11);
    ctx.moveTo(cx + cw * 0.18, baseY - ch); ctx.lineTo(cx + cw * 0.18, baseY - 11);
    ctx.stroke();

    // 3. 教堂/车站钟楼（带罗马钟面、尖塔积雪与金色星顶）
    if (hasTower) {
      const tw = 28, th2 = 44;
      const tTopY = baseY - ch - roofH - th2;
      ctx.fillStyle = "#2b2738";
      ctx.fillRect(cx - tw / 2, tTopY, tw, th2 + 8);
      ctx.strokeStyle = "#171420"; ctx.lineWidth = 1.8;
      ctx.strokeRect(cx - tw / 2, tTopY, tw, th2 + 8);

      // 尖顶 + 积雪边
      ctx.fillStyle = "#172034";
      ctx.beginPath();
      ctx.moveTo(cx - tw * 0.66, tTopY + 2);
      ctx.lineTo(cx, tTopY - 40);
      ctx.lineTo(cx + tw * 0.66, tTopY + 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#eaf4ff"; ctx.lineWidth = 3; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx - tw * 0.62, tTopY + 1);
      ctx.lineTo(cx, tTopY - 40);
      ctx.lineTo(cx + tw * 0.62, tTopY + 1);
      ctx.stroke();

      // 塔顶金色十字星
      ctx.fillStyle = "#ffe69e";
      drawStar(ctx, cx, tTopY - 44, 6, 2.4, 4, 0);
      ctx.fill();

      // 发光金色大钟面 + 时针分针
      const clockY = tTopY + 18;
      const cg = ctx.createRadialGradient(cx, clockY, 1, cx, clockY, 16);
      cg.addColorStop(0, `rgba(255, 236, 174, ${0.65 * lightIntensity})`);
      cg.addColorStop(1, "rgba(255, 200, 100, 0)");
      ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(cx, clockY, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff5d6"; ctx.beginPath(); ctx.arc(cx, clockY, 8.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#b88938"; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.strokeStyle = "#2b1d12"; ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(cx, clockY); ctx.lineTo(cx, clockY - 5.5);
      ctx.moveTo(cx, clockY); ctx.lineTo(cx + 4.2, clockY + 1.2);
      ctx.stroke();
    }

    // 4. 坡屋顶 + 瓦片斜纹 + 厚实波浪积雪檐 + 晶莹冰凌
    const rLeft = cx - cw * 0.63, rRight = cx + cw * 0.63;
    const rBase = baseY - ch + 3, rPeak = baseY - ch - roofH;
    const roofG = ctx.createLinearGradient(cx, rPeak, cx, rBase);
    roofG.addColorStop(0, "#232a3e");
    roofG.addColorStop(1, "#141a2b");
    ctx.fillStyle = roofG;
    ctx.beginPath();
    ctx.moveTo(rLeft, rBase); ctx.lineTo(cx, rPeak); ctx.lineTo(rRight, rBase);
    ctx.closePath(); ctx.fill();

    // 厚实蓬松屋顶雪帽
    ctx.fillStyle = "#e8f3ff";
    ctx.beginPath();
    ctx.moveTo(rLeft - 2, rBase + 1);
    ctx.lineTo(cx, rPeak - 3);
    ctx.lineTo(rRight + 2, rBase + 1);
    ctx.lineTo(rRight - 4, rBase + 5);
    ctx.lineTo(cx, rPeak + 6);
    ctx.lineTo(rLeft + 4, rBase + 5);
    ctx.closePath();
    ctx.fill();

    // 屋檐下迷你暖光彩灯串
    const bulbN = Math.max(5, Math.floor(cw / 16));
    for (let i = 0; i <= bulbN; i++) {
      const u = i / bulbN;
      const bx = rLeft + 6 + u * (rRight - rLeft - 12);
      const by = rBase + 4 + Math.sin(u * Math.PI) * 2.5;
      const p = 0.55 + 0.45 * Math.sin(t * 3.2 + phase + i * 0.9);
      ctx.fillStyle = i % 2 === 0 ? `rgba(255, 224, 128, ${p})` : `rgba(255, 130, 110, ${p})`;
      ctx.beginPath(); ctx.arc(bx, by, 2.2, 0, Math.PI * 2); ctx.fill();
    }

    // 5. 暖黄发光窗格（带木框、百叶边、积雪窗台）+ 圆拱木门与迷你圣诞花环
    const glow = (0.86 + 0.14 * Math.sin(t * 2.4 + phase)) * (0.65 + 0.35 * lightIntensity);
    const halo = ctx.createRadialGradient(cx, baseY - ch * 0.48, 4, cx, baseY - ch * 0.48, cw * 0.98);
    halo.addColorStop(0, `rgba(255, 198, 104, ${0.30 * glow})`);
    halo.addColorStop(1, "rgba(255, 170, 70, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(cx, baseY - ch * 0.48, cw * 0.98, 0, Math.PI * 2); ctx.fill();

    // 中央圆拱木门 + 绿松小花环 + 门廊灯
    const dw = 15, dh = 23;
    ctx.fillStyle = "#5c2e1c";
    ctx.beginPath(); ctx.roundRect(cx - dw / 2, baseY - dh, dw, dh, [7, 7, 0, 0]); ctx.fill();
    ctx.strokeStyle = "#d9a959"; ctx.lineWidth = 1.1; ctx.stroke();
    // 门上迷你圣诞花环
    ctx.strokeStyle = "#1f6b4b"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(cx, baseY - dh + 10, 4, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#d93c38"; ctx.beginPath(); ctx.arc(cx, baseY - dh + 6, 1.8, 0, Math.PI * 2); ctx.fill();

    // 窗户（避开底层正门位置）
    const cols = cw > 92 ? 3 : 2;
    const rows = ch > 64 ? 2 : 1;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const wx = cx - cw * 0.38 + (c + 0.5) * ((cw * 0.76) / cols) - 7;
        const wy = baseY - ch + 11 + r * 24;
        if (r === rows - 1 && Math.abs(wx + 7 - cx) < 13 && rows === 2) continue;
        // 暖光窗内
        const wg = ctx.createLinearGradient(wx, wy, wx, wy + 16);
        wg.addColorStop(0, `rgba(255, 232, 152, ${0.96 * glow})`);
        wg.addColorStop(1, `rgba(255, 178, 86, ${0.92 * glow})`);
        ctx.fillStyle = wg;
        ctx.fillRect(wx, wy, 14, 16);
        // 窗格十字棂条
        ctx.strokeStyle = "#2b1c12"; ctx.lineWidth = 1.3;
        ctx.strokeRect(wx, wy, 14, 16);
        ctx.beginPath();
        ctx.moveTo(wx + 7, wy); ctx.lineTo(wx + 7, wy + 16);
        ctx.moveTo(wx, wy + 8); ctx.lineTo(wx + 14, wy + 8);
        ctx.stroke();
        // 积雪窗台
        ctx.fillStyle = "#e6f2ff";
        ctx.fillRect(wx - 1.5, wy + 15.5, 17, 2.5);
      }
    }
    ctx.restore();
  }

  function drawStar(ctx, cx, cy, outerR, innerR, spikes, rot) {
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = rot + (i * Math.PI) / spikes - Math.PI / 2;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  // ===== 彩蛋 1：横跨双屏的璀璨流星 =====
  function drawShootingStars(ctx, t, starAlpha) {
    if (starAlpha < 0.25) return;
    const cycle = 9.5;
    const local = ((t % cycle) + cycle) % cycle;
    if (local > 2.0) return;

    const p = local / 2.0;
    const idx = Math.floor(t / cycle);
    const startX = 320 + ((idx * 1387) % 3400);
    const startY = 58 + ((idx * 97) % 110);
    const dx = 680;
    const dy = 155;

    const hx = startX + dx * p;
    const hy = startY + dy * p;
    const tailLen = 190 * Math.sin(p * Math.PI);
    const alpha = Math.sin(p * Math.PI) * starAlpha;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const grad = ctx.createLinearGradient(hx, hy, hx - tailLen, hy - (tailLen * dy) / dx);
    grad.addColorStop(0, `rgba(255, 252, 232, ${0.95 * alpha})`);
    grad.addColorStop(0.35, `rgba(255, 224, 150, ${0.48 * alpha})`);
    grad.addColorStop(1, "rgba(255, 210, 120, 0)");
    ctx.strokeStyle = grad;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx - tailLen, hy - (tailLen * dy) / dx);
    ctx.stroke();

    ctx.fillStyle = `rgba(255, 255, 240, ${alpha})`;
    ctx.beginPath();
    ctx.arc(hx, hy, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ===== 彩蛋 2：跨屏圣诞烟花盛典（同步映射冰河倒影） =====
  function drawFireworks(ctx, t, boost, reflectOnly) {
    const cycle = 28;
    const local = ((t % cycle) + cycle) % cycle;
    if (boost < 0.2) return;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    fireworkShows.forEach((fw, fi) => {
      const dt = local - fw.startSec;
      if (dt < -0.7 || dt > 3.1) return;

      // 发射上升光束（仅天空中绘制）
      if (dt < 0 && !reflectOnly) {
        const up = (dt + 0.7) / 0.7;
        const rx = fw.x;
        const ry = lerp(520, fw.y, 1 - Math.pow(1 - up, 2));
        const tg = ctx.createLinearGradient(rx, ry, rx, ry + 55);
        tg.addColorStop(0, `rgba(255, 245, 200, ${0.9 * boost})`);
        tg.addColorStop(1, "rgba(255, 200, 100, 0)");
        ctx.strokeStyle = tg;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx, ry + 55);
        ctx.stroke();
        return;
      }

      if (dt < 0) return;
      const p = clamp01(dt / 3.1);
      const easeOut = 1 - Math.pow(1 - Math.min(1, p * 1.45), 3);
      const fade = (1 - p) * (p < 0.08 ? p / 0.08 : 1) * boost;

      // 如果是冰面倒影模式，将烟花柔和投射到屏 2 冰河水面（y = 610..700）
      if (reflectOnly) {
        if (fw.x < 1300 || fw.x > 2650) return;
        const rx = fw.x;
        const ry = 638 + (fw.y - 140) * 0.35;
        const rg = ctx.createRadialGradient(rx, ry, 4, rx, ry, fw.size * 1.35 * easeOut);
        rg.addColorStop(0, `rgba(${fw.col1[0]}, ${fw.col1[1]}, ${fw.col1[2]}, ${0.38 * fade})`);
        rg.addColorStop(0.5, `rgba(${fw.col2[0]}, ${fw.col2[1]}, ${fw.col2[2]}, ${0.16 * fade})`);
        rg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.ellipse(rx, ry, fw.size * 1.45 * easeOut, 32 * easeOut, 0, 0, Math.PI * 2);
        ctx.fill();
        return;
      }

      // 中心爆发闪光
      if (p < 0.32) {
        const flashA = (1 - p / 0.32) * 0.72 * boost;
        const cg = ctx.createRadialGradient(fw.x, fw.y, 2, fw.x, fw.y, fw.size * 0.75);
        cg.addColorStop(0, `rgba(255, 252, 232, ${flashA})`);
        cg.addColorStop(0.45, `rgba(${fw.col1[0]}, ${fw.col1[1]}, ${fw.col1[2]}, ${flashA * 0.55})`);
        cg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(fw.x, fw.y, fw.size * 0.75, 0, Math.PI * 2);
        ctx.fill();
      }

      // 双层璀璨礼花射线
      for (let i = 0; i < fw.rays; i++) {
        const ang = (i / fw.rays) * Math.PI * 2 + fi * 0.3;
        const ringScale = i % 2 === 0 ? 1.0 : 0.62;
        const dist = fw.size * ringScale * easeOut;
        const gravity = p * p * 46;
        const px = fw.x + Math.cos(ang) * dist;
        const py = fw.y + Math.sin(ang) * dist + gravity;
        const prevDist = dist * 0.76;
        const ox = fw.x + Math.cos(ang) * prevDist;
        const oy = fw.y + Math.sin(ang) * prevDist + gravity * 0.72;

        const c = i % 2 === 0 ? fw.col1 : fw.col2;
        const twinkle = 0.7 + 0.3 * Math.sin(t * 18 + i * 2.1);

        ctx.strokeStyle = `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${0.72 * fade * twinkle})`;
        ctx.lineWidth = i % 2 === 0 ? 2.2 : 1.5;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(px, py);
        ctx.stroke();

        ctx.fillStyle = `rgba(255, 252, 236, ${0.95 * fade * twinkle})`;
        ctx.beginPath();
        ctx.arc(px, py, i % 2 === 0 ? 2.3 : 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    ctx.restore();
  }

  // ===== 彩蛋 3：跨屏放飞的暖光祝福天灯（从屏 2 河谷飘向屏 3、屏 4） =====
  function drawSkyLanterns(ctx, t, cfg, lightIntensity) {
    const tags = (cfg && cfg.wishTags && cfg.wishTags.length)
      ? cfg.wishTags
      : ["家家健康", "平安喜乐", "圣诞快乐", "凝心聚力", "势必不凡", "健康顺遂"];
    const count = Math.min(8, tags.length);
    const travelDur = 36;

    for (let i = 0; i < count; i++) {
      const prog = (((t / travelDur) + i / count) % 1 + 1) % 1;
      // 起点分布在屏 2 河谷（1580..2260），随风优雅右飘至屏 3/4 上空
      const baseX = 1620 + ((i * 217) % 680);
      const x = baseX + prog * 1550 + Math.sin(t * 0.7 + i * 1.9) * 28;
      const y = 515 - prog * 435;
      const alpha = Math.min(1, prog * 5, (1 - prog) * 4.5) * (0.62 + 0.38 * lightIntensity);
      if (alpha <= 0.02) continue;

      const scale = 0.78 + (1 - prog * 0.28) * 0.34;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.globalAlpha = alpha;

      // 暖光晕
      const lg = ctx.createRadialGradient(0, 0, 2, 0, 0, 42);
      lg.addColorStop(0, "rgba(255, 224, 140, 0.52)");
      lg.addColorStop(0.5, "rgba(255, 165, 72, 0.18)");
      lg.addColorStop(1, "rgba(255, 140, 40, 0)");
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(0, 0, 42, 0, Math.PI * 2);
      ctx.fill();

      // 孔明灯罩
      const bodyGrad = ctx.createLinearGradient(0, -18, 0, 14);
      bodyGrad.addColorStop(0, "#d95b3c");
      bodyGrad.addColorStop(0.55, "#f5a54a");
      bodyGrad.addColorStop(1, "#fff2be");
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(-11, 14);
      ctx.quadraticCurveTo(-17, -6, -10, -17);
      ctx.quadraticCurveTo(0, -21, 10, -17);
      ctx.quadraticCurveTo(17, -6, 11, 14);
      ctx.closePath();
      ctx.fill();

      // 底部火芯
      ctx.fillStyle = "#fffbe6";
      ctx.beginPath();
      ctx.arc(0, 12, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // 灯下精致暖金祝福小签
      const txt = tags[i % tags.length];
      ctx.font = '500 13px "PingFang SC", "Songti SC", serif';
      const tw = ctx.measureText(txt).width + 16;
      ctx.fillStyle = "rgba(12, 22, 38, 0.62)";
      ctx.strokeStyle = "rgba(251, 224, 152, 0.55)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-tw / 2, 20, tw, 22, 11);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#fff5d8";
      ctx.textAlign = "center";
      ctx.fillText(txt, 0, 35.5);

      ctx.restore();
    }
  }

  // ===== 屏 2 冰面细节：发光圣诞麋鹿剪影 + 溜冰小人 =====
  function drawIceRiverLife(ctx, t, lightIntensity) {
    // 1. 冰面岸边三只灵动发光麋鹿（x = 1495, 1545, 2365）
    const deers = [
      { x: 1472, y: 632, dir: 1, s: 0.92, bow: true },
      { x: 1526, y: 644, dir: 1, s: 0.72, bow: false },
      { x: 2358, y: 636, dir: -1, s: 0.88, bow: false }
    ];
    deers.forEach((d, idx) => {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.scale(d.dir * d.s, d.s);

      // 冰面微光倒影光圈
      const aura = ctx.createRadialGradient(0, -14, 4, 0, -14, 44);
      aura.addColorStop(0, `rgba(255, 228, 156, ${0.28 * (0.6 + 0.4 * lightIntensity)})`);
      aura.addColorStop(1, "rgba(255, 200, 110, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -14, 44, 0, Math.PI * 2);
      ctx.fill();

      // 麋鹿身体剪影 + 金色发光轮廓
      const headNod = d.bow ? Math.sin(t * 0.9 + idx) * 6 : Math.sin(t * 1.4 + idx) * 1.5;
      ctx.fillStyle = "#121f32";
      ctx.strokeStyle = "rgba(255, 228, 158, 0.78)";
      ctx.lineWidth = 1.6;

      // 四腿
      ctx.beginPath();
      ctx.moveTo(-10, -12); ctx.lineTo(-13, 0);
      ctx.moveTo(-6, -12); ctx.lineTo(-7, 0);
      ctx.moveTo(8, -12); ctx.lineTo(10, 0);
      ctx.moveTo(12, -12); ctx.lineTo(15, 0);
      ctx.stroke();

      // 躯干
      ctx.beginPath();
      ctx.ellipse(0, -16, 15, 7, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 颈部与头部
      const hx = 17;
      const hy = -30 + headNod;
      ctx.beginPath();
      ctx.moveTo(10, -18);
      ctx.lineTo(hx, hy);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(hx + 3, hy, 5.5, 3.6, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 鹿角
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(hx, hy - 3);
      ctx.lineTo(hx - 4, hy - 14);
      ctx.moveTo(hx - 2, hy - 9);
      ctx.lineTo(hx + 3, hy - 14);
      ctx.stroke();

      ctx.restore();
    });

    // 2. 冰河中央优雅滑冰者（8 字形绕圈滑行，冬日大衣、绒球帽、飘动红金围巾与优雅冰刀弧痕）
    [0, 1].forEach((k) => {
      const ang = t * 0.45 + k * Math.PI;
      const sx = 1920 + Math.sin(ang) * 185;
      const sy = 656 + Math.sin(ang * 2) * 18;
      const dir = Math.cos(ang) >= 0 ? 1 : -1;
      const stride = Math.sin(t * 4.5 + k * 2) * 3.5;

      ctx.save();
      ctx.translate(sx, sy);
      // 冰面倒影投影 + 弧形冰刀划痕
      ctx.fillStyle = "rgba(8, 16, 28, 0.32)";
      ctx.beginPath(); ctx.ellipse(0, 3, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(218, 244, 255, 0.48)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-dir * 26, 4); ctx.quadraticCurveTo(-dir * 12, 1, 0, 3);
      ctx.stroke();

      // 滑行双腿与冰鞋
      ctx.strokeStyle = "#121d30"; ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-2, -6); ctx.lineTo(-3 - stride * dir, 2);
      ctx.moveTo(2, -6); ctx.lineTo(3 + stride * dir, 2);
      ctx.stroke();
      ctx.strokeStyle = "#d8eeff"; ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-6 - stride * dir, 2.5); ctx.lineTo(0 - stride * dir, 2.5);
      ctx.moveTo(0 + stride * dir, 2.5); ctx.lineTo(6 + stride * dir, 2.5);
      ctx.stroke();

      // 优雅冬日大衣
      ctx.fillStyle = k === 0 ? "#8c2329" : "#1c4a3e";
      ctx.beginPath();
      ctx.moveTo(-4, -16); ctx.lineTo(4, -16); ctx.lineTo(7, -5); ctx.lineTo(-6, -5);
      ctx.closePath(); ctx.fill();

      // 头部 + 圣诞绒球针织帽
      ctx.fillStyle = "#f2d6be";
      ctx.beginPath(); ctx.arc(0, -20, 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = k === 0 ? "#c93836" : "#d9a246";
      ctx.beginPath(); ctx.arc(0, -21.5, 3.8, Math.PI, 0); ctx.fill();
      ctx.fillStyle = "#fff8ee";
      ctx.beginPath(); ctx.arc(-dir * 2, -25.5, 1.8, 0, Math.PI * 2); ctx.fill();

      // 飘动红/金围巾
      ctx.strokeStyle = k === 0 ? "#f2c668" : "#e04844";
      ctx.lineWidth = 2.4; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.quadraticCurveTo(-dir * 9, -15 + Math.sin(t * 7 + k) * 2.5, -dir * 16, -11);
      ctx.stroke();
      ctx.restore();
    });
  }

  // ===== 贯穿四屏的主角 1：精雕圣诞老人驯鹿雪橇 + 满载礼袋 + 沿途许愿星雨 =====
  function drawSantaSleigh(ctx, t) {
    const cycle = 22;
    const local = ((t % cycle) + cycle) % cycle;
    const p = local / cycle;
    const x = -220 + (WORLD_W + 480) * p;
    const y = 146 - Math.sin(p * Math.PI * 2) * 30 - Math.sin(p * Math.PI) * 40;

    ctx.save();
    ctx.translate(x, y);

    // 璀璨金色星尘拖尾 + 向下飘洒的许愿星雨
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 1; i <= 42; i++) {
      const tx = -i * 12;
      const drop = Math.pow(i / 42, 1.55) * 95;
      const ty = Math.sin(t * 6.5 + i * 0.55) * 7 + drop;
      const a = (1 - i / 43) * 0.88;
      const r = 3.8 * (1 - i / 46);
      const sg = ctx.createRadialGradient(tx, ty, 0.2, tx, ty, r * 3.8);
      sg.addColorStop(0, `rgba(255, 248, 212, ${a})`);
      sg.addColorStop(0.4, `rgba(255, 208, 114, ${a * 0.55})`);
      sg.addColorStop(1, "rgba(255, 180, 70, 0)");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(tx, ty, r * 3.8, 0, Math.PI * 2);
      ctx.fill();

      if (i % 5 === 0) {
        ctx.fillStyle = `rgba(255, 245, 200, ${a * 0.9})`;
        drawStar(ctx, tx, ty + 14 + (i % 3) * 12, 4.5, 1.8, 4, t * 2 + i);
        ctx.fill();
      }
    }
    ctx.restore();

    // 1. 华丽卷草纹鎏金雪橇滑板与支柱
    ctx.strokeStyle = "#f7d486";
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-54, 14);
    ctx.quadraticCurveTo(-18, 19, 14, 14);
    ctx.quadraticCurveTo(26, 11, 29, 2);
    ctx.quadraticCurveTo(30, -3, 25, -3);
    ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-36, 9); ctx.lineTo(-38, 16);
    ctx.moveTo(2, 9); ctx.lineTo(4, 15);
    ctx.stroke();

    // 2. 满载缤纷礼盒与大麻袋
    ctx.fillStyle = "#8a5a32";
    ctx.beginPath(); ctx.ellipse(-34, -10, 12, 10, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#1f6b4e"; ctx.fillRect(-43, -21, 9, 9);
    ctx.fillStyle = "#f2c668"; ctx.fillRect(-39.5, -21, 2, 9);
    ctx.fillStyle = "#d99b38"; ctx.fillRect(-32, -23, 8, 8);
    ctx.fillStyle = "#c93836"; ctx.fillRect(-29, -23, 2, 8);

    // 3. 圣诞老人（红袍、白毛领、蓬松白胡子、挥手与红白尖帽）
    ctx.fillStyle = "#cc2e2e";
    ctx.beginPath(); ctx.ellipse(-10, -10, 9, 10, 0.1, 0, Math.PI * 2); ctx.fill();
    // 白胡子与红脸庞
    ctx.fillStyle = "#f7d4bc"; ctx.beginPath(); ctx.arc(-6, -21, 4.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.ellipse(-4, -17.5, 5.2, 4.2, 0.2, 0, Math.PI * 2); ctx.fill();
    // 圣诞尖帽与白绒球
    ctx.fillStyle = "#cc2e2e";
    ctx.beginPath(); ctx.moveTo(-11, -23); ctx.lineTo(-1, -24); ctx.lineTo(-14, -31); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-11, -24.5, 10, 2.5);
    ctx.beginPath(); ctx.arc(-15, -31, 2.2, 0, Math.PI * 2); ctx.fill();

    // 4. 鎏金深红雕花雪橇车身
    const slG = ctx.createLinearGradient(-50, -12, 16, 12);
    slG.addColorStop(0, "#a82428"); slG.addColorStop(0.6, "#851b20"); slG.addColorStop(1, "#5c1116");
    ctx.fillStyle = slG;
    ctx.beginPath();
    ctx.moveTo(-50, 10);
    ctx.quadraticCurveTo(-56, -4, -46, -12);
    ctx.lineTo(-24, -8);
    ctx.quadraticCurveTo(-10, -4, 4, -12);
    ctx.quadraticCurveTo(18, -14, 16, 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#f5cf7a"; ctx.lineWidth = 1.8; ctx.stroke();

    // 5. 四只跃动奔跑的驯鹿（带动态四蹄、金色铃铛缰绳与鲁道夫发光红鼻）
    [46, 84, 122, 160].forEach((rx, idx) => {
      const ph = t * 8.5 + idx * 1.2;
      const bob = Math.sin(ph) * 4;
      const leg = Math.sin(ph) * 6;
      ctx.save();
      ctx.translate(rx, -2 + bob);

      // 动态奔跑四腿
      ctx.strokeStyle = "#3a241b"; ctx.lineWidth = 2; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-8, 3); ctx.lineTo(-13 - leg, 13);
      ctx.moveTo(-4, 3); ctx.lineTo(-7 + leg * 0.7, 13);
      ctx.moveTo(6, 3); ctx.lineTo(11 + leg, 12);
      ctx.moveTo(9, 3); ctx.lineTo(15 - leg * 0.7, 11);
      ctx.stroke();

      // 驯鹿身躯与颈部（深棕暖调）
      ctx.fillStyle = "#523224";
      ctx.beginPath(); ctx.ellipse(0, 0, 12.5, 5.8, -0.08, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(8, -2); ctx.lineTo(13, -10); ctx.lineTo(16, -8); ctx.lineTo(11, 2); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.ellipse(15, -10, 5.2, 3.2, 0.15, 0, Math.PI * 2); ctx.fill();

      // 红底金铃挽具项圈
      ctx.strokeStyle = "#d93c38"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(7, -4); ctx.lineTo(11, 3); ctx.stroke();
      ctx.fillStyle = "#ffe296"; ctx.beginPath(); ctx.arc(10, 1, 1.8, 0, Math.PI * 2); ctx.fill();

      // 分叉金色鹿角
      ctx.strokeStyle = "rgba(246, 211, 139, 0.85)"; ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(13, -13); ctx.lineTo(10, -22);
      ctx.moveTo(11, -18); ctx.lineTo(15, -22);
      ctx.moveTo(15, -13); ctx.lineTo(18, -20);
      ctx.stroke();

      // 领头鹿鲁道夫发光红鼻
      if (idx === 3) {
        const ng = ctx.createRadialGradient(20, -10, 0.5, 20, -10, 16);
        ng.addColorStop(0, "rgba(255, 96, 96, 1)");
        ng.addColorStop(0.4, "rgba(255, 70, 70, 0.55)");
        ng.addColorStop(1, "rgba(255, 60, 60, 0)");
        ctx.fillStyle = ng;
        ctx.beginPath(); ctx.arc(20, -10, 16, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    });

    // 金色缰绳连接雪橇与四鹿
    ctx.strokeStyle = "rgba(250, 218, 140, 0.72)";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-2, -10);
    ctx.quadraticCurveTo(75, 4, 168, -6);
    ctx.stroke();

    ctx.restore();
  }

  // ===== 列车过桥冰面实时暖光倒影（屏 2 冰河专属电影感！） =====
  function drawTrainRiverReflection(ctx, headX, t, lightIntensity) {
    const trainTail = headX - 880;
    const trainNose = headX + 320;
    if (trainNose < 1360 || trainTail > 2480) return;

    ctx.save();
    ctx.beginPath();
    ctx.rect(1380, 594, 1080, WORLD_H - 594);
    ctx.clip();
    ctx.globalCompositeOperation = "lighter";

    // 车厢暖光在冰面拉出的波光倒影
    for (let i = 0; i < 14; i++) {
      const rx = headX - 40 - i * 56;
      if (rx < 1360 || rx > 2490) continue;
      for (let row = 0; row < 5; row++) {
        const ry = 606 + row * 19;
        const jitter = Math.sin(t * 5.2 + i * 1.1 + row * 1.7) * (6 + row * 3);
        const rw = 36 - row * 3;
        const a = (0.34 - row * 0.055) * (0.6 + 0.4 * lightIntensity);
        ctx.fillStyle = `rgba(255, 208, 114, ${a})`;
        ctx.fillRect(rx - rw / 2 + jitter, ry, rw, 4.5);
      }
    }

    // 车头强前照灯水面光斑
    if (headX + 120 > 1360 && headX < 2480) {
      const bx = headX + 140;
      const bg = ctx.createRadialGradient(bx, 636, 8, bx, 636, 150);
      bg.addColorStop(0, `rgba(255, 236, 175, ${0.32 * (0.65 + 0.35 * lightIntensity)})`);
      bg.addColorStop(1, "rgba(255, 195, 95, 0)");
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(bx, 636, 150, 38, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // ===== 贯穿四屏的主角 2：家家健康圣诞特快蒸汽列车 =====
  function getTrainHeadX(t) {
    const cycle = 28;
    const local = ((t % cycle) + cycle) % cycle;
    return -420 + (WORLD_W + 1200) * (local / cycle);
  }

  function drawChristmasExpress(ctx, t, trackY, lightIntensity) {
    const headX = getTrainHeadX(t);
    const y = trackY;

    ctx.save();

    // 1. 火车头暖光前照灯光锥
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const beam = ctx.createLinearGradient(headX + 10, y - 34, headX + 360, y - 10);
    beam.addColorStop(0, `rgba(255, 240, 185, ${0.56 * (0.65 + 0.35 * lightIntensity)})`);
    beam.addColorStop(0.5, `rgba(255, 206, 110, ${0.2 * (0.65 + 0.35 * lightIntensity)})`);
    beam.addColorStop(1, "rgba(255, 190, 80, 0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(headX + 6, y - 36);
    ctx.lineTo(headX + 360, y - 86);
    ctx.lineTo(headX + 360, y + 20);
    ctx.lineTo(headX + 6, y - 24);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 2. 车轮后扬起的细碎雪雾光尘
    for (let i = 0; i < 24; i++) {
      const age = ((t * 3.2 + i * 0.19) % 1.2) / 1.2;
      const sx = headX - 20 - (i % 6) * 125 - age * 70;
      const sy = y - 2 - Math.sin(age * Math.PI) * 14 - (i % 3) * 3;
      const sa = (1 - age) * 0.42;
      ctx.fillStyle = `rgba(232, 244, 255, ${sa})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.2 + age * 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. 蒸汽云团
    const chimneyX = headX - 24;
    const chimneyY = y - 74;
    for (let i = 0; i < 18; i++) {
      const age = ((t * 2.2 + i * 0.4) % 3.2) / 3.2;
      const sx = chimneyX - age * 225 - Math.sin(age * 5 + i) * 14;
      const sy = chimneyY - age * 122 - Math.sin(age * 3) * 12;
      const sr = 9 + age * 38;
      const sa = (1 - age) * (age < 0.12 ? age / 0.12 : 1) * 0.3;
      ctx.fillStyle = `rgba(238, 245, 255, ${sa})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 辅助：带旋转辐条的复古鎏金火车轮
    function drawSpokedWheel(wx, wy, r, rimCol, fillCol, spokeCount) {
      ctx.save();
      ctx.translate(wx, wy);
      ctx.fillStyle = fillCol;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = rimCol; ctx.lineWidth = r > 10 ? 2.6 : 2;
      ctx.stroke();
      // 旋转辐条
      const rot = t * 6.5;
      ctx.strokeStyle = "rgba(240, 198, 112, 0.72)"; ctx.lineWidth = 1.2;
      for (let s = 0; s < spokeCount; s++) {
        const a = rot + (s * Math.PI) / spokeCount;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * -(r - 2), Math.sin(a) * -(r - 2));
        ctx.lineTo(Math.cos(a) * (r - 2), Math.sin(a) * (r - 2));
        ctx.stroke();
      }
      ctx.fillStyle = rimCol; ctx.beginPath(); ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 4. 5 节精雕主题车厢（含一节带 FHC+ 家家健康暖心专列徽标的皇家松绿车厢！）
    const cars = [
      { type: "coach", len: 142 },
      { type: "brand", len: 152 },
      { type: "gift", len: 128 },
      { type: "coach", len: 142 },
      { type: "tender", len: 92 }
    ];

    let curX = headX - 138;
    for (let i = cars.length - 1; i >= 0; i--) {
      const car = cars[i];
      const cx = curX - car.len;

      // 车钩连接器
      ctx.fillStyle = "#161820";
      ctx.fillRect(curX - 2, y - 18, 14, 5);
      ctx.fillStyle = "#c99a45";
      ctx.fillRect(curX + 2, y - 19, 4, 7);

      if (car.type === "coach") {
        // 绯红烤漆车厢（带上下立体渐变与金色腰线）
        const cg = ctx.createLinearGradient(cx, y - 58, cx, y - 14);
        cg.addColorStop(0, "#9e242a"); cg.addColorStop(0.55, "#78191f"); cg.addColorStop(1, "#4a0f14");
        ctx.fillStyle = cg;
        ctx.beginPath(); ctx.roundRect(cx, y - 58, car.len, 44, [3, 3, 2, 2]); ctx.fill();
        // 车厢底梁与金色双装饰线
        ctx.fillStyle = "#181d28"; ctx.fillRect(cx - 2, y - 18, car.len + 4, 5);
        ctx.fillStyle = "#f0c670"; ctx.fillRect(cx + 2, y - 24, car.len - 4, 2.2);
        ctx.fillStyle = "rgba(246, 211, 139, 0.55)"; ctx.fillRect(cx + 2, y - 55, car.len - 4, 1.4);

        // 阶梯拱形车顶 + 蓬松积雪帽
        ctx.fillStyle = "#222938";
        ctx.beginPath(); ctx.roundRect(cx - 4, y - 64, car.len + 8, 8, [4, 4, 0, 0]); ctx.fill();
        ctx.fillStyle = "#1a202e";
        ctx.fillRect(cx + 12, y - 68, car.len - 24, 5);
        ctx.fillStyle = "#e8f3ff";
        ctx.beginPath(); ctx.roundRect(cx - 3, y - 66, car.len + 6, 3.2, 2); ctx.fill();
        ctx.beginPath(); ctx.roundRect(cx + 12, y - 70, car.len - 24, 2.8, 2); ctx.fill();

        // 车厢暖光晕
        const winGlow = ctx.createRadialGradient(cx + car.len / 2, y - 38, 10, cx + car.len / 2, y - 38, 96);
        winGlow.addColorStop(0, `rgba(255, 206, 108, ${0.30 * lightIntensity})`);
        winGlow.addColorStop(1, "rgba(255, 180, 70, 0)");
        ctx.fillStyle = winGlow;
        ctx.beginPath(); ctx.arc(cx + car.len / 2, y - 38, 96, 0, Math.PI * 2); ctx.fill();

        // 5 扇拱形发光车窗（带窗格与深红天鹅绒窗帘角）
        for (let w = 0; w < 5; w++) {
          const wx = cx + 11 + w * 24.5, wy = y - 50;
          const wg = ctx.createLinearGradient(wx, wy, wx, wy + 20);
          wg.addColorStop(0, "#fff5cc"); wg.addColorStop(1, "#ffca70");
          ctx.fillStyle = wg;
          ctx.beginPath(); ctx.roundRect(wx, wy, 17, 20, [5, 5, 1, 1]); ctx.fill();
          // 窗框与红窗帘小角
          ctx.fillStyle = "rgba(130, 22, 28, 0.72)";
          ctx.beginPath(); ctx.moveTo(wx, wy + 4); ctx.lineTo(wx + 5, wy + 4); ctx.lineTo(wx, wy + 13); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(wx + 17, wy + 4); ctx.lineTo(wx + 12, wy + 4); ctx.lineTo(wx + 17, wy + 13); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = "#d9a952"; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.roundRect(wx, wy, 17, 20, [5, 5, 1, 1]); ctx.stroke();
        }

        // 车檐暖光圣诞小彩灯串
        for (let b = 0; b < 8; b++) {
          const bx = cx + 8 + b * ((car.len - 16) / 7);
          const bp = 0.55 + 0.45 * Math.sin(t * 4.5 + i * 2 + b);
          ctx.fillStyle = b % 2 === 0 ? `rgba(255, 232, 148, ${bp})` : `rgba(255, 130, 110, ${bp})`;
          ctx.beginPath(); ctx.arc(bx, y - 57, 2, 0, Math.PI * 2); ctx.fill();
        }
      } else if (car.type === "brand") {
        // 家家健康暖心专列皇家松绿车厢（带立体涂装、金边彩灯与发光品牌徽章）
        const bg = ctx.createLinearGradient(cx, y - 60, cx, y - 14);
        bg.addColorStop(0, "#1c634b"); bg.addColorStop(0.55, "#114232"); bg.addColorStop(1, "#0a281e");
        ctx.fillStyle = bg;
        ctx.beginPath(); ctx.roundRect(cx, y - 60, car.len, 46, [3, 3, 2, 2]); ctx.fill();
        ctx.fillStyle = "#181d28"; ctx.fillRect(cx - 2, y - 18, car.len + 4, 5);
        ctx.fillStyle = "#f2c66d"; ctx.fillRect(cx + 2, y - 22, car.len - 4, 2.5);

        // 阶梯积雪车顶
        ctx.fillStyle = "#1e2736";
        ctx.beginPath(); ctx.roundRect(cx - 4, y - 66, car.len + 8, 8, [4, 4, 0, 0]); ctx.fill();
        ctx.fillStyle = "#edf6ff";
        ctx.beginPath(); ctx.roundRect(cx - 3, y - 68, car.len + 6, 3.4, 2); ctx.fill();

        // 车檐闪烁彩灯
        for (let b = 0; b < 9; b++) {
          const bx = cx + 8 + b * ((car.len - 16) / 8);
          const bp = 0.6 + 0.4 * Math.sin(t * 4.2 + b * 0.9);
          ctx.fillStyle = `rgba(255, 234, 152, ${bp})`;
          ctx.beginPath(); ctx.arc(bx, y - 59, 2.1, 0, Math.PI * 2); ctx.fill();
        }

        // 中央暖白发光金框徽章（展示 FHC+ 家家健康 Logo）+ 两侧冬青红果装饰
        const padX = cx + 22, padY = y - 54, padW = car.len - 44, padH = 29;
        ctx.fillStyle = "rgba(255, 252, 244, 0.97)";
        ctx.beginPath(); ctx.roundRect(padX, padY, padW, padH, 6); ctx.fill();
        ctx.strokeStyle = "#f2c66d"; ctx.lineWidth = 1.6; ctx.stroke();

        // 两侧迷你小花环点缀
        [cx + 11, cx + car.len - 11].forEach((wx) => {
          ctx.strokeStyle = "#297a5b"; ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.arc(wx, y - 39, 5, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = "#d93b38"; ctx.beginPath(); ctx.arc(wx, y - 44, 2, 0, Math.PI * 2); ctx.fill();
        });

        if (logoState.ready && logoState.img) {
          ctx.drawImage(logoState.img, 140, 288, 744, 448, padX + (padW - 40) / 2, padY + 2.5, 40, 24);
        } else {
          ctx.fillStyle = "#0e6b3a";
          ctx.font = '700 13px "PingFang SC", sans-serif';
          ctx.textAlign = "center";
          ctx.fillText("FHC+ 家家健康", cx + car.len / 2, padY + 19);
        }
      } else if (car.type === "gift") {
        // 圣诞礼盒敞篷花车（带木质栏杆、立体蝴蝶结礼盒与迷你发光圣诞树）
        ctx.fillStyle = "#1b3a30";
        ctx.fillRect(cx, y - 26, car.len, 12);
        ctx.fillStyle = "#e8ba62"; ctx.fillRect(cx, y - 21, car.len, 2.5);
        // 精致礼盒堆（带盒盖、立体明暗与蝴蝶结）
        const gifts = [
          { dx: 10, gw: 26, gh: 25, c: "#c93836", r: "#ffd97d" },
          { dx: 39, gw: 28, gh: 32, c: "#d4983a", r: "#8f2226" },
          { dx: 70, gw: 22, gh: 22, c: "#1d5b47", r: "#ffe49e" }
        ];
        gifts.forEach((g) => {
          const gx = cx + g.dx, gy = y - 26 - g.gh;
          ctx.fillStyle = g.c; ctx.fillRect(gx, gy, g.gw, g.gh);
          ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.fillRect(gx + g.gw * 0.52, gy, g.gw * 0.48, g.gh);
          ctx.fillStyle = g.c; ctx.fillRect(gx - 1.5, gy - 4, g.gw + 3, 5);
          ctx.fillStyle = g.r;
          ctx.fillRect(gx + g.gw / 2 - 2, gy - 4, 4, g.gh + 4);
          ctx.fillRect(gx, gy + g.gh * 0.48, g.gw, 3.2);
          ctx.strokeStyle = g.r; ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(gx + g.gw / 2 - 4, gy - 6, 4, 2.5, -0.35, 0, Math.PI * 2);
          ctx.ellipse(gx + g.gw / 2 + 4, gy - 6, 4, 2.5, 0.35, 0, Math.PI * 2);
          ctx.stroke();
        });
        // 车尾绑载一棵迷你发光圣诞树
        const mtx = cx + car.len - 18, mty = y - 26;
        for (let k = 2; k >= 0; k--) {
          const hw = 7 + k * 4.5, y1 = mty - 42 + k * 10, y2 = y1 + 16;
          ctx.fillStyle = k % 2 === 0 ? "#1b6147" : "#124231";
          ctx.beginPath(); ctx.moveTo(mtx, y1); ctx.lineTo(mtx - hw, y2); ctx.lineTo(mtx + hw, y2); ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = "#ffe89e";
        drawStar(ctx, mtx, mty - 44, 5, 2, 5, 0); ctx.fill();
        // 木质围栏护杆
        ctx.strokeStyle = "#8a5a34"; ctx.lineWidth = 1.8;
        ctx.strokeRect(cx + 2, y - 34, car.len - 4, 9);
      } else {
        // 煤水车（顶部堆满反光黑煤块与鎏金饰条）
        ctx.fillStyle = "#161a24";
        ctx.beginPath();
        ctx.moveTo(cx + 8, y - 46);
        ctx.quadraticCurveTo(cx + car.len * 0.35, y - 62, cx + car.len * 0.55, y - 58);
        ctx.quadraticCurveTo(cx + car.len * 0.8, y - 54, cx + car.len - 6, y - 46);
        ctx.closePath(); ctx.fill();
        const tg = ctx.createLinearGradient(cx, y - 48, cx, y - 14);
        tg.addColorStop(0, "#2b3242"); tg.addColorStop(1, "#151924");
        ctx.fillStyle = tg; ctx.fillRect(cx, y - 48, car.len, 34);
        ctx.fillStyle = "#e6b860"; ctx.fillRect(cx, y - 25, car.len, 2.8);
        ctx.fillStyle = "#8a2228"; ctx.fillRect(cx + 4, y - 44, car.len - 8, 14);
      }

      // 旋转辐条车轮
      [cx + 22, cx + car.len - 22].forEach((wx) => {
        drawSpokedWheel(wx, y - 9, 8.8, "#d8a852", "#14161e", 4);
      });

      curX = cx - 10;
    }

    // 5. 精雕复古蒸汽火车头（圆柱光泽锅炉、黄铜蒸汽穹顶与铜铃、喇叭烟囱、雪帽驾驶室、排障器与动态连杆）
    const lx = headX - 136;

    // 驾驶室（绯红涂装 + 拱形暖光窗 + 积雪翘檐顶）
    const cabG = ctx.createLinearGradient(lx, y - 68, lx + 48, y - 14);
    cabG.addColorStop(0, "#9c2228"); cabG.addColorStop(1, "#5c1216");
    ctx.fillStyle = cabG; ctx.fillRect(lx, y - 68, 48, 54);
    ctx.strokeStyle = "#e8ba62"; ctx.lineWidth = 1.4; ctx.strokeRect(lx + 1, y - 67, 46, 52);
    // 发光拱形驾驶窗
    const cwG = ctx.createLinearGradient(lx + 10, y - 58, lx + 10, y - 36);
    cwG.addColorStop(0, "#fff6cc"); cwG.addColorStop(1, "#ffc868");
    ctx.fillStyle = cwG; ctx.beginPath(); ctx.roundRect(lx + 10, y - 58, 28, 22, [6, 6, 1, 1]); ctx.fill();
    ctx.strokeStyle = "#3a1614"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(lx + 24, y - 58); ctx.lineTo(lx + 24, y - 36); ctx.stroke();
    // 驾驶室顶盖与积雪
    ctx.fillStyle = "#202736"; ctx.beginPath(); ctx.roundRect(lx - 6, y - 74, 60, 8, [4, 4, 0, 0]); ctx.fill();
    ctx.fillStyle = "#e8f3ff"; ctx.beginPath(); ctx.roundRect(lx - 5, y - 76, 58, 3.2, 2); ctx.fill();

    // 圆柱光泽黑钢锅炉（带高光渐变、三道黄铜箍环、蒸汽穹顶与黄铜警钟）
    const boilG = ctx.createLinearGradient(lx + 48, y - 56, lx + 48, y - 16);
    boilG.addColorStop(0, "#3a455c"); boilG.addColorStop(0.28, "#222938"); boilG.addColorStop(1, "#0f131c");
    ctx.fillStyle = boilG; ctx.beginPath(); ctx.roundRect(lx + 48, y - 56, 80, 40, [0, 8, 4, 0]); ctx.fill();
    // 黄铜蒸汽穹顶 + 小铜铃
    const domeG = ctx.createRadialGradient(lx + 68, y - 62, 1, lx + 70, y - 58, 12);
    domeG.addColorStop(0, "#fff0b8"); domeG.addColorStop(0.55, "#dfa848"); domeG.addColorStop(1, "#7d5518");
    ctx.fillStyle = domeG; ctx.beginPath(); ctx.arc(lx + 70, y - 56, 10, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#f2c66d"; ctx.beginPath(); ctx.arc(lx + 88, y - 59, 4.5, Math.PI, 0); ctx.fill();
    // 三道黄铜锅炉箍环
    ctx.fillStyle = "#e8ba62";
    ctx.fillRect(lx + 62, y - 56, 3.5, 40);
    ctx.fillRect(lx + 86, y - 56, 3.5, 40);
    ctx.fillRect(lx + 112, y - 56, 3.5, 40);

    // 复古喇叭口大烟囱（带黄铜镶边）
    ctx.fillStyle = "#171c28";
    ctx.beginPath();
    ctx.moveTo(lx + 101, y - 56); ctx.lineTo(lx + 97, y - 79);
    ctx.lineTo(lx + 119, y - 79); ctx.lineTo(lx + 115, y - 56);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f0c670"; ctx.beginPath(); ctx.roundRect(lx + 95, y - 82, 26, 4.5, 2); ctx.fill();

    // 车头栅格排障器（Cowcatcher）与车头暖光大灯罩
    ctx.fillStyle = "#8a1e24";
    ctx.beginPath();
    ctx.moveTo(lx + 126, y - 30); ctx.lineTo(lx + 148, y - 7); ctx.lineTo(lx + 126, y - 7);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#f0c670"; ctx.lineWidth = 1.4;
    for (let k = 0; k < 4; k++) {
      ctx.beginPath(); ctx.moveTo(lx + 126, y - 26 + k * 5); ctx.lineTo(lx + 132 + k * 4.5, y - 7); ctx.stroke();
    }
    // 车头大灯罩 + 强光灯芯
    ctx.fillStyle = "#222938"; ctx.fillRect(lx + 124, y - 44, 8, 12);
    ctx.fillStyle = "#fffbe0"; ctx.beginPath(); ctx.arc(lx + 132, y - 38, 5, 0, Math.PI * 2); ctx.fill();

    // 三只大号绯红鎏金旋转辐条驱动轮 + 前导小轮
    [lx + 24, lx + 64, lx + 98].forEach((wx) => {
      drawSpokedWheel(wx, y - 12, 12, "#f0c670", "#7a1a20", 6);
    });
    drawSpokedWheel(lx + 122, y - 8, 7.5, "#e0b25c", "#1b2130", 4);

    // 汽缸箱与动态黄铜曲柄连杆
    ctx.fillStyle = "#252d3e"; ctx.fillRect(lx + 106, y - 24, 18, 13);
    const rodX = Math.cos(t * 14) * 5;
    const rodY = Math.sin(t * 14) * 4;
    ctx.strokeStyle = "#f4d38c"; ctx.lineWidth = 3.2; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(lx + 24 + rodX, y - 12 + rodY);
    ctx.lineTo(lx + 114, y - 17);
    ctx.stroke();

    ctx.restore();
  }

  // ===== 前景虚化松枝与电影感 Bokeh 光斑 =====
  function drawForegroundDepth(ctx, t, lightIntensity) {
    // 1. 柔和暖金 Bokeh 漂浮光斑
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (let i = 0; i < bokehs.length; i++) {
      const b = bokehs[i];
      const bx = (((b.x0 + t * b.vx) % WORLD_W) + WORLD_W) % WORLD_W;
      const by = (((b.y0 + t * b.vy) % WORLD_H) + WORLD_H) % WORLD_H;
      const a = b.maxA * (0.5 + 0.5 * Math.sin(t * b.sp + b.ph)) * (0.5 + 0.5 * lightIntensity);
      const g = ctx.createRadialGradient(bx, by, 1, bx, by, b.r);
      g.addColorStop(0, `rgba(${b.col}, ${a})`);
      g.addColorStop(0.6, `rgba(${b.col}, ${a * 0.35})`);
      g.addColorStop(1, `rgba(${b.col}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx, by, b.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 2. 四屏底角微摆前景暗松枝（拉出三层电影景深）
    const corners = [
      { x: 0, dir: 1 },
      { x: 1280, dir: 1 },
      { x: 2560, dir: -1 },
      { x: 3840, dir: 1 },
      { x: 5120, dir: -1 }
    ];
    corners.forEach((c, idx) => {
      const sway = Math.sin(t * 0.9 + idx * 1.4) * 5;
      ctx.save();
      ctx.translate(c.x, WORLD_H + 8);
      ctx.fillStyle = "rgba(6, 15, 24, 0.78)";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(c.dir * 58, -42 + sway, c.dir * 124, -18 + sway);
      ctx.quadraticCurveTo(c.dir * 72, -10, c.dir * 16, 12);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(220, 238, 255, 0.16)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.quadraticCurveTo(c.dir * 58, -42 + sway, c.dir * 120, -18 + sway);
      ctx.stroke();
      ctx.restore();
    });
  }

  // ===== 渲染整幅 5120x720 全景世界 =====
  function renderWorld(ctx, t, cfg, phaseMode) {
    const th = resolveTheme(phaseMode || (cfg && cfg.dayPhase) || "auto");

    // 1. 随昼夜演变的 4 段渐变天空
    const sky = ctx.createLinearGradient(0, 0, 0, WORLD_H);
    sky.addColorStop(0, lerpColor(th.skyTop, th.skyTop, 0));
    sky.addColorStop(0.42, lerpColor(th.skyMid, th.skyMid, 0));
    sky.addColorStop(0.76, lerpColor(th.skyLow, th.skyLow, 0));
    sky.addColorStop(1, lerpColor(th.skyBot, th.skyBot, 0));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    // 晨曦 / 黄昏地平线暖日霞光
    if (th.sunGlow > 0.05) {
      const sunX = 1920;
      const sunY = 435;
      const sg = ctx.createRadialGradient(sunX, sunY, 24, sunX, sunY, 1150);
      sg.addColorStop(0, `rgba(255, 224, 158, ${0.42 * th.sunGlow})`);
      sg.addColorStop(0.35, `rgba(248, 166, 118, ${0.22 * th.sunGlow})`);
      sg.addColorStop(1, "rgba(248, 150, 100, 0)");
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    }

    // 2. 闪烁繁星
    if (th.starAlpha > 0.04) {
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const a = (0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph))) * th.starAlpha;
        ctx.fillStyle = `rgba(236, 245, 255, ${a})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. 贯穿四屏的巨幅极光幕（Aurora）
    if (th.auroraAlpha > 0.05) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const bands = [
        { yBase: 195, amp: 56, c1: `rgba(56, 236, 186, ${0.32 * th.auroraAlpha})`, c2: `rgba(80, 165, 255, ${0.15 * th.auroraAlpha})`, sp: 0.42 },
        { yBase: 245, amp: 44, c1: `rgba(130, 246, 212, ${0.24 * th.auroraAlpha})`, c2: `rgba(186, 128, 255, ${0.13 * th.auroraAlpha})`, sp: -0.31 },
        { yBase: 155, amp: 35, c1: `rgba(250, 206, 124, ${0.16 * th.auroraAlpha})`, c2: `rgba(62, 224, 178, ${0.13 * th.auroraAlpha})`, sp: 0.25 }
      ];
      bands.forEach((b, bi) => {
        ctx.beginPath();
        ctx.moveTo(0, b.yBase);
        for (let x = 0; x <= WORLD_W; x += 36) {
          const y =
            b.yBase +
            Math.sin(x * 0.0019 + t * b.sp + bi * 2) * b.amp +
            Math.cos(x * 0.0044 - t * 0.26) * (b.amp * 0.45);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(WORLD_W, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        const g = ctx.createLinearGradient(0, b.yBase - 180, 0, b.yBase + 60);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(0.5, b.c2);
        g.addColorStop(0.86, b.c1);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fill();
      });
      ctx.restore();
    }

    // 双屏璀璨流星
    drawShootingStars(ctx, t, th.starAlpha);

    // 4. 屏 1 上空皎洁冬月
    if (th.moonAlpha > 0.08) {
      const mx = 920, my = 152, mr = 42;
      ctx.save();
      ctx.globalAlpha = th.moonAlpha;
      const mh = ctx.createRadialGradient(mx, my, 12, mx, my, mr * 4.8);
      mh.addColorStop(0, "rgba(255, 245, 214, 0.38)");
      mh.addColorStop(0.42, "rgba(198, 222, 255, 0.12)");
      mh.addColorStop(1, "rgba(198, 222, 255, 0)");
      ctx.fillStyle = mh;
      ctx.beginPath();
      ctx.arc(mx, my, mr * 4.8, 0, Math.PI * 2);
      ctx.fill();

      const mg = ctx.createRadialGradient(mx - 10, my - 10, 2, mx, my, mr);
      mg.addColorStop(0, "#fffdf5");
      mg.addColorStop(0.75, "#f5e7c6");
      mg.addColorStop(1, "#d8c7a4");
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
      // 柔和月海环形山纹理
      ctx.fillStyle = "rgba(182, 162, 126, 0.24)";
      ctx.beginPath(); ctx.arc(mx - 11, my - 6, 9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(mx + 12, my + 8, 7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(mx + 4, my - 14, 5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 跨屏圣诞烟花（天空本体）
    drawFireworks(ctx, t, th.fireworkBoost, false);

    // 5. 圣诞老人驯鹿雪橇 + 沿途许愿星雨
    drawSantaSleigh(ctx, t);

    // 6. 远山雪岭（带立体月光雪脊高光）
    const mtnG = ctx.createLinearGradient(0, 290, 0, 620);
    mtnG.addColorStop(0, lerpColor(th.farMtn, [160, 194, 228], 0.28));
    mtnG.addColorStop(0.45, lerpColor(th.farMtn, th.farMtn, 0));
    mtnG.addColorStop(1, lerpColor(th.farMtn, [8, 16, 30], 0.5));
    ctx.fillStyle = mtnG;
    ctx.beginPath();
    ctx.moveTo(0, WORLD_H);
    farMountains.forEach((pt) => ctx.lineTo(pt.x, pt.y));
    ctx.lineTo(WORLD_W, WORLD_H);
    ctx.closePath();
    ctx.fill();
    // 远山顶部冰蓝雪线高光描边
    ctx.strokeStyle = "rgba(218, 238, 255, 0.22)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    farMountains.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.stroke();

    // 跨屏祝福暖光天灯（置于远山雪岭之前，避免上升时祝福签被山脊遮挡）
    drawSkyLanterns(ctx, t, cfg, th.lightIntensity);

    // 7. 屏 2 星光冰河水面（含极光/霞光倒影、烟花倒影与列车实时倒影！）
    const riverGrad = ctx.createLinearGradient(0, 560, 0, WORLD_H);
    riverGrad.addColorStop(0, lerpColor(th.riverTop, th.riverTop, 0));
    riverGrad.addColorStop(0.45, lerpColor(th.riverMid, th.riverMid, 0));
    riverGrad.addColorStop(1, lerpColor(th.riverBot, th.riverBot, 0));
    ctx.fillStyle = riverGrad;
    ctx.fillRect(1360, 560, 1120, WORLD_H - 560);

    // 冰河上的天空倒影光带
    const refGlow = ctx.createRadialGradient(1920, 645, 40, 1920, 645, 520);
    if (th.sunGlow > 0.4) {
      refGlow.addColorStop(0, `rgba(255, 198, 132, ${0.32 * th.sunGlow})`);
      refGlow.addColorStop(0.55, `rgba(242, 138, 102, ${0.15 * th.sunGlow})`);
    } else {
      refGlow.addColorStop(0, `rgba(76, 224, 185, ${0.24 * th.auroraAlpha})`);
      refGlow.addColorStop(0.55, `rgba(110, 178, 255, ${0.12 * th.auroraAlpha})`);
    }
    refGlow.addColorStop(1, "rgba(10, 28, 48, 0)");
    ctx.fillStyle = refGlow;
    ctx.fillRect(1360, 575, 1120, WORLD_H - 575);

    // 烟花冰面倒影 + 列车过桥实时冰面暖光倒影
    drawFireworks(ctx, t, th.fireworkBoost, true);
    drawTrainRiverReflection(ctx, getTrainHeadX(t), t, th.lightIntensity);

    // 冰河微光波纹
    for (let i = 0; i < 42; i++) {
      const rx = 1440 + ((i * 67) % 940);
      const ry = 594 + (i % 8) * 15;
      const rw = 42 + (i % 4) * 24;
      const ra = 0.14 + 0.18 * (0.5 + 0.5 * Math.sin(t * 2.4 + i));
      ctx.fillStyle = i % 3 === 0 ? `rgba(100, 240, 198, ${ra * th.auroraAlpha + 0.06})` : `rgba(255, 220, 138, ${ra})`;
      ctx.fillRect(rx + Math.sin(t * 1.2 + i) * 10, ry, rw, 2.8);
    }

    // 8. 中景雪坡
    const hillGrad = ctx.createLinearGradient(0, 460, 0, WORLD_H);
    hillGrad.addColorStop(0, lerpColor(th.midHillTop, th.midHillTop, 0));
    hillGrad.addColorStop(1, lerpColor(th.midHillBot, th.midHillBot, 0));
    ctx.fillStyle = hillGrad;
    ctx.beginPath();
    ctx.moveTo(0, WORLD_H);
    midHills.forEach((pt) => ctx.lineTo(pt.x, pt.y));
    ctx.lineTo(WORLD_W, WORLD_H);
    ctx.closePath();
    ctx.fill();

    // 9. 松树林
    for (let i = 0; i < pines.length; i++) {
      const tr = pines[i];
      drawPine(ctx, tr.x, tr.y, tr.w, tr.h, tr.layer === 0 ? "#0f2436" : "#091824", tr.layer === 1);
    }

    // 【屏 1 地标】林间暖光木屋
    drawCottage(ctx, 340, 568, 92, 54, 34, t, 0.3, false, th.lightIntensity);
    drawCottage(ctx, 760, 565, 78, 48, 30, t, 1.7, false, th.lightIntensity);
    drawCottage(ctx, 1110, 566, 86, 52, 32, t, 3.1, false, th.lightIntensity);

    // 【屏 3 地标】精雕星光摩天轮 + 圣诞小镇 + 巨型奢华星光圣诞树
    const fwX = 2780, fwY = 416, fwR = 116;
    ctx.save();
    // 双层 A 字铁艺支架 + 横撑
    ctx.strokeStyle = `rgba(246, 211, 139, ${0.42 + 0.16 * th.lightIntensity})`;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(fwX - 58, 568); ctx.lineTo(fwX, fwY); ctx.lineTo(fwX + 58, 568);
    ctx.moveTo(fwX - 38, 515); ctx.lineTo(fwX + 38, 515);
    ctx.stroke();
    // 三重同心轮圈
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(fwX, fwY, fwR, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(fwX, fwY, fwR * 0.88, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(fwX, fwY, fwR * 0.52, 0, Math.PI * 2); ctx.stroke();

    // 14 座精致暖光玻璃座舱 + 轮圈闪烁小彩灯
    for (let k = 0; k < 14; k++) {
      const a = t * 0.18 + (k * Math.PI * 2) / 14;
      const gx = fwX + Math.cos(a) * fwR;
      const gy = fwY + Math.sin(a) * fwR;
      ctx.strokeStyle = "rgba(246, 211, 139, 0.25)";
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(fwX, fwY); ctx.lineTo(gx, gy); ctx.stroke();

      // 轮缘小彩灯
      const lp = 0.5 + 0.5 * Math.sin(t * 3.5 + k);
      ctx.fillStyle = `rgba(255, 240, 185, ${0.5 + 0.5 * lp})`;
      ctx.beginPath(); ctx.arc(fwX + Math.cos(a) * (fwR * 0.88), fwY + Math.sin(a) * (fwR * 0.88), 2.2, 0, Math.PI * 2); ctx.fill();

      // 吊臂 + 圆润发光座舱（带弧形顶盖与玻璃窗）
      ctx.strokeStyle = "#d9a959"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx, gy + 5); ctx.stroke();
      ctx.fillStyle = k % 2 === 0 ? "#c83836" : "#1d664c";
      ctx.beginPath(); ctx.roundRect(gx - 7, gy + 5, 14, 12, [4, 4, 3, 3]); ctx.fill();
      ctx.fillStyle = "#fff1ba";
      ctx.fillRect(gx - 5, gy + 7, 10, 5.5);
    }
    // 中心发光星轮轴
    ctx.fillStyle = "#ffe59e";
    drawStar(ctx, fwX, fwY, 12, 5, 6, t * 0.4);
    ctx.fill();
    ctx.restore();

    drawCottage(ctx, 2610, 568, 96, 62, 36, t, 0.8, false, th.lightIntensity);
    drawCottage(ctx, 2940, 568, 102, 74, 42, t, 2.2, true, th.lightIntensity);
    drawCottage(ctx, 3510, 568, 108, 66, 38, t, 4.1, false, th.lightIntensity);
    drawCottage(ctx, 3720, 568, 94, 58, 34, t, 5.2, false, th.lightIntensity);

    // 巨型奢华星光圣诞树（x = 3200，扇形垂枝、雪边、垂坠金丝带、3D 玻璃彩球与树底礼盒堆）
    const tx = 3200, tTop = 192, tBase = 556, tH = tBase - tTop, tHalfW = 152;
    const tGlow = ctx.createRadialGradient(tx, tTop + tH * 0.5, 10, tx, tTop + tH * 0.5, 250);
    tGlow.addColorStop(0, `rgba(255, 206, 112, ${0.28 * th.lightIntensity})`);
    tGlow.addColorStop(0.55, `rgba(38, 135, 102, ${0.15 * th.lightIntensity})`);
    tGlow.addColorStop(1, "rgba(10, 20, 35, 0)");
    ctx.fillStyle = tGlow;
    ctx.beginPath();
    ctx.arc(tx, tTop + tH * 0.5, 250, 0, Math.PI * 2);
    ctx.fill();

    // 7 层蓬松垂枝树冠 + 枝尖淡雪高光
    for (let i = 6; i >= 0; i--) {
      const y1 = tTop + tH * (i / 7) * 0.78;
      const y2 = tTop + tH * (0.20 + ((i + 1) / 7) * 0.80);
      const hw = tHalfW * (0.22 + ((i + 1) / 7) * 0.80);
      const tg = ctx.createLinearGradient(tx - hw, y1, tx + hw, y2);
      tg.addColorStop(0, "#103b2e");
      tg.addColorStop(0.45, "#1f664e");
      tg.addColorStop(1, "#0a221c");
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.moveTo(tx, y1);
      ctx.quadraticCurveTo(tx - hw * 0.52, y1 + (y2 - y1) * 0.55, tx - hw, y2);
      ctx.quadraticCurveTo(tx - hw * 0.5, y2 - 6, tx, y2 + 5);
      ctx.quadraticCurveTo(tx + hw * 0.5, y2 - 6, tx + hw, y2);
      ctx.quadraticCurveTo(tx + hw * 0.52, y1 + (y2 - y1) * 0.55, tx, y1);
      ctx.closePath();
      ctx.fill();

      // 垂坠金色丝带彩链（每层一道优雅弧线）
      if (i > 0) {
        ctx.strokeStyle = "rgba(246, 208, 126, 0.58)";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(tx - hw * 0.78, y2 - 14);
        ctx.quadraticCurveTo(tx, y2 + 8, tx + hw * 0.78, y2 - 14);
        ctx.stroke();
      }
    }

    // 3D 高光玻璃圣诞彩球（红/金/翡翠绿，带左上角白色镜面高光）
    for (let i = 0; i < bigTreeLights.length; i++) {
      const l = bigTreeLights[i];
      if (!l.ball) continue;
      const lx = tx + l.off * tHalfW * (0.08 + l.u * 0.82);
      const ly = tTop + l.u * tH;
      const r = 5.5 + (i % 3) * 1.1;
      const bg = ctx.createRadialGradient(lx - r * 0.3, ly - r * 0.3, 0.6, lx, ly, r);
      bg.addColorStop(0, "#ffffff");
      bg.addColorStop(0.38, l.col);
      bg.addColorStop(1, "#2a1214");
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(lx, ly, r, 0, Math.PI * 2); ctx.fill();
    }

    // 树底缤纷礼盒堆（5 只立体蝴蝶结礼盒）
    const treeGifts = [
      { dx: -76, gw: 34, gh: 26, c: "#b82e2e", r: "#ffd97d" },
      { dx: -36, gw: 42, gh: 32, c: "#1a5c44", r: "#f5cf7a" },
      { dx: 12, gw: 36, gh: 28, c: "#c98b32", r: "#9c2524" },
      { dx: 54, gw: 32, gh: 24, c: "#9c2428", r: "#fff0c2" }
    ];
    treeGifts.forEach((g) => {
      const gx = tx + g.dx, gy = tBase + 14 - g.gh;
      ctx.fillStyle = g.c; ctx.fillRect(gx, gy, g.gw, g.gh);
      ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.fillRect(gx + g.gw * 0.55, gy, g.gw * 0.45, g.gh);
      ctx.fillStyle = g.c; ctx.fillRect(gx - 2, gy - 4, g.gw + 4, 5);
      ctx.fillStyle = g.r;
      ctx.fillRect(gx + g.gw / 2 - 2.2, gy - 4, 4.4, g.gh + 4);
      ctx.fillRect(gx, gy + g.gh * 0.48, g.gw, 3.5);
    });

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i <= 115; i++) {
      const u = i / 115;
      const ang = u * 5.2 * Math.PI * 2 + t * 0.6;
      if (Math.cos(ang) < -0.1) continue;
      const px = tx + Math.sin(ang) * tHalfW * (0.05 + u * 0.95);
      const py = tTop + u * tH;
      const sh = (0.5 + 0.5 * Math.sin(t * 3.5 - i * 0.22)) * (0.65 + 0.35 * th.lightIntensity);
      const g = ctx.createRadialGradient(px, py, 0.3, px, py, 9 + sh * 6);
      g.addColorStop(0, `rgba(255, 248, 212, ${0.88 * sh})`);
      g.addColorStop(1, "rgba(255, 190, 80, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, 9 + sh * 6, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < bigTreeLights.length; i++) {
      const l = bigTreeLights[i];
      if (l.ball) continue;
      const lx = tx + l.off * tHalfW * (0.08 + l.u * 0.85);
      const ly = tTop + l.u * tH;
      const pulse = 0.45 + 0.55 * Math.sin(t * l.sp + l.ph);
      const lr = 8 + pulse * 5;
      const g = ctx.createRadialGradient(lx, ly, 0.5, lx, ly, lr);
      g.addColorStop(0, l.col);
      g.addColorStop(1, "rgba(255, 200, 100, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, ly, lr, 0, Math.PI * 2);
      ctx.fill();
    }
    const starPulse = 0.86 + 0.14 * Math.sin(t * 2.8);
    const shalo = ctx.createRadialGradient(tx, tTop - 4, 2, tx, tTop - 4, 62 * starPulse);
    shalo.addColorStop(0, "rgba(255, 252, 224, 1)");
    shalo.addColorStop(0.32, "rgba(255, 208, 108, 0.54)");
    shalo.addColorStop(1, "rgba(255, 180, 70, 0)");
    ctx.fillStyle = shalo;
    ctx.beginPath();
    ctx.arc(tx, tTop - 4, 62 * starPulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff6cf";
    drawStar(ctx, tx, tTop - 4, 20, 8, 5, Math.sin(t * 0.8) * 0.08);
    ctx.fill();
    ctx.restore();

    // 【屏 4 地标】温暖圣诞中心车站与雪镇
    drawCottage(ctx, 4120, 568, 128, 72, 38, t, 1.4, true, th.lightIntensity);
    drawCottage(ctx, 4440, 568, 175, 68, 34, t, 2.9, false, th.lightIntensity);
    drawCottage(ctx, 4760, 568, 104, 62, 36, t, 4.3, false, th.lightIntensity);
    drawCottage(ctx, 4960, 568, 86, 52, 30, t, 5.7, false, th.lightIntensity);

    // ===== 贯穿四屏的枕木铁轨与屏 2 精雕石砌高架拱桥 =====
    const trackY = 582;
    const bridgeStart = 1380;
    const bridgeEnd = 2460;
    const arches = 6;
    const archSpan = (bridgeEnd - bridgeStart) / arches;

    // 桥面厚石护墙 + 积雪顶线
    ctx.fillStyle = "#222d42";
    ctx.fillRect(bridgeStart, trackY - 7, bridgeEnd - bridgeStart, 24);
    ctx.fillStyle = "rgba(228, 242, 255, 0.55)";
    ctx.fillRect(bridgeStart, trackY - 8, bridgeEnd - bridgeStart, 3);
    // 桥面横向砖缝
    ctx.strokeStyle = "rgba(10, 15, 24, 0.45)"; ctx.lineWidth = 1.2;
    for (let bx = bridgeStart; bx < bridgeEnd; bx += 28) {
      ctx.beginPath(); ctx.moveTo(bx, trackY - 5); ctx.lineTo(bx, trackY + 15); ctx.stroke();
    }

    for (let i = 0; i < arches; i++) {
      const ax = bridgeStart + i * archSpan;
      // 桥墩（带石块分缝与冰面基座）
      ctx.fillStyle = "#192336";
      ctx.fillRect(ax, trackY + 12, 24, WORLD_H - trackY);
      ctx.strokeStyle = "rgba(205, 224, 246, 0.14)"; ctx.lineWidth = 1;
      for (let py = trackY + 24; py < WORLD_H; py += 18) {
        ctx.beginPath(); ctx.moveTo(ax, py); ctx.lineTo(ax + 24, py); ctx.stroke();
      }
      // 拱腹石砌
      ctx.fillStyle = "#182235";
      ctx.beginPath();
      ctx.moveTo(ax, trackY + 14);
      ctx.lineTo(ax + archSpan, trackY + 14);
      ctx.lineTo(ax + archSpan, trackY + 86);
      ctx.arc(ax + archSpan / 2, trackY + 86, archSpan / 2 - 12, 0, Math.PI, true);
      ctx.closePath();
      ctx.fill();

      // 放射状拱心石描边
      const acx = ax + archSpan / 2, acy = trackY + 86, ar = archSpan / 2 - 12;
      ctx.strokeStyle = "rgba(218, 234, 252, 0.34)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(acx, acy, ar, Math.PI, 0, false); ctx.stroke();
      ctx.strokeStyle = "rgba(12, 18, 30, 0.55)"; ctx.lineWidth = 1.2;
      for (let k = 1; k < 10; k++) {
        const ang = Math.PI + (k / 10) * Math.PI;
        ctx.beginPath();
        ctx.moveTo(acx + Math.cos(ang) * ar, acy + Math.sin(ang) * ar);
        ctx.lineTo(acx + Math.cos(ang) * (ar + 11), acy + Math.sin(ang) * (ar + 11));
        ctx.stroke();
      }

      // 维多利亚复古桥柱暖光路灯（带松枝小红结与冰面竖向倒影）
      const lx = ax + 12;
      const ly = trackY - 30;
      ctx.strokeStyle = "#2b364d"; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(lx, trackY - 6); ctx.lineTo(lx, ly + 6); ctx.stroke();
      // 灯柱圣诞红结小装饰
      ctx.fillStyle = "#1e6147"; ctx.beginPath(); ctx.arc(lx, trackY - 16, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#d93b38"; ctx.beginPath(); ctx.arc(lx, trackY - 18, 2, 0, Math.PI * 2); ctx.fill();
      // 复古六角灯笼罩
      ctx.fillStyle = "#263046";
      ctx.beginPath(); ctx.moveTo(lx - 6, ly + 1); ctx.lineTo(lx, ly - 5); ctx.lineTo(lx + 6, ly + 1); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#fff4cc";
      ctx.fillRect(lx - 4, ly + 1, 8, 7);

      const lg = ctx.createRadialGradient(lx, ly + 4, 1, lx, ly + 4, 34);
      lg.addColorStop(0, `rgba(255, 242, 188, ${0.95 * (0.7 + 0.3 * th.lightIntensity)})`);
      lg.addColorStop(0.35, `rgba(255, 196, 98, ${0.40 * th.lightIntensity})`);
      lg.addColorStop(1, "rgba(255, 180, 70, 0)");
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(lx, ly + 4, 34, 0, Math.PI * 2); ctx.fill();

      // 桥柱路灯在下方冰河水面的暖金竖向波光倒影
      for (let rr = 0; rr < 4; rr++) {
        const ry = 635 + rr * 18;
        const rw = 26 - rr * 4;
        const jx = Math.sin(t * 3.8 + i * 1.4 + rr) * 4;
        ctx.fillStyle = `rgba(255, 214, 126, ${(0.22 - rr * 0.04) * th.lightIntensity})`;
        ctx.fillRect(lx - rw / 2 + jx, ry, rw, 3);
      }
    }
    ctx.fillStyle = "#192336";
    ctx.fillRect(bridgeEnd - 20, trackY + 12, 24, WORLD_H - trackY);

    // 路基与贯穿 4 屏的木质枕木 + 双层钢轨高光
    ctx.fillStyle = "#122136";
    ctx.fillRect(0, trackY - 2, bridgeStart, 18);
    ctx.fillRect(bridgeEnd, trackY - 2, WORLD_W - bridgeEnd, 18);
    ctx.fillStyle = "#2b201b";
    for (let sx = 6; sx < WORLD_W; sx += 18) {
      ctx.fillRect(sx, trackY + 1, 7, 5);
    }

    ctx.strokeStyle = "rgba(222, 238, 255, 0.72)";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(0, trackY); ctx.lineTo(WORLD_W, trackY);
    ctx.stroke();

    // ===== 贯穿四屏的发光圣诞特快列车 =====
    drawChristmasExpress(ctx, t, trackY, th.lightIntensity);

    // 屏 1 最左端石砌拱形隧道口 + 积雪山坡 + 铁路绿灯信号灯
    ctx.fillStyle = "#121d2e";
    ctx.beginPath();
    ctx.moveTo(0, 435);
    ctx.quadraticCurveTo(122, 448, 152, 598);
    ctx.lineTo(0, 598);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(226, 240, 255, 0.55)"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(82, 560, 52, -Math.PI * 0.72, 0.08); ctx.stroke();
    ctx.strokeStyle = "#313e54"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(82, 560, 56, -Math.PI * 0.72, 0.08); ctx.stroke();
    // 隧道口铁路信号灯（微闪翡翠绿通行信号）
    const sigG = ctx.createRadialGradient(132, 514, 1, 132, 514, 16);
    sigG.addColorStop(0, "rgba(110, 255, 195, 0.95)"); sigG.addColorStop(1, "rgba(56, 220, 150, 0)");
    ctx.fillStyle = sigG; ctx.beginPath(); ctx.arc(132, 514, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#c8ffe8"; ctx.beginPath(); ctx.arc(132, 514, 3, 0, Math.PI * 2); ctx.fill();

    // 10. 前景雪地堤岸
    const fgGrad = ctx.createLinearGradient(0, 600, 0, WORLD_H);
    fgGrad.addColorStop(0, lerpColor(th.fgTop, th.fgTop, 0));
    fgGrad.addColorStop(1, lerpColor(th.fgBot, th.fgBot, 0));
    ctx.fillStyle = fgGrad;
    ctx.beginPath();
    ctx.moveTo(0, WORLD_H);
    ctx.lineTo(0, 612);
    ctx.quadraticCurveTo(720, 588, 1420, 652);
    ctx.lineTo(1420, WORLD_H);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(2420, WORLD_H);
    ctx.lineTo(2420, 650);
    ctx.quadraticCurveTo(3600, 588, WORLD_W, 616);
    ctx.lineTo(WORLD_W, WORLD_H);
    ctx.closePath();
    ctx.fill();

    // 屏 2 冰面发光麋鹿与滑冰小人
    drawIceRiverLife(ctx, t, th.lightIntensity);

    // 屏 1 倒计时 & 屏 4 FHC+ 家家健康主视觉祝福卡
    drawOverlayTexts(ctx, t, cfg);

    // 全景确定性飘雪
    const density = Math.max(0.5, Math.min(1.4, (cfg && cfg.snowDensity) || 1.0));
    const flakeLim = Math.min(snowFlakes.length, Math.floor(snowFlakes.length * density * 0.88));
    for (let i = 0; i < flakeLim; i++) {
      const f = snowFlakes[i];
      const fx = (((f.x0 + t * f.vx + Math.sin(t * f.sp + f.ph) * f.amp) % WORLD_W) + WORLD_W) % WORLD_W;
      const fy = (((f.y0 + t * f.vy) % WORLD_H) + WORLD_H) % WORLD_H;
      ctx.fillStyle = `rgba(242, 248, 255, ${f.a})`;
      ctx.beginPath();
      ctx.arc(fx, fy, f.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 前景虚化松枝与暖金 Bokeh
    drawForegroundDepth(ctx, t, th.lightIntensity);

    // 顶部无缝贯穿 4 屏的松枝暖光彩灯带
    ctx.strokeStyle = "rgba(16, 40, 32, 0.92)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = 0; x <= WORLD_W; x += 12) {
      const y = garlandY(x);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.lineWidth = 1.6;
    for (let i = 0; i < garlandNeedles.length; i++) {
      const n = garlandNeedles[i];
      ctx.strokeStyle = n.col;
      ctx.beginPath();
      ctx.moveTo(n.x, n.y);
      ctx.lineTo(n.x2, n.y2);
      ctx.stroke();
    }

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < garlandBulbs.length; i++) {
      const b = garlandBulbs[i];
      const glow = (0.5 + 0.5 * Math.sin(t * b.sp + b.ph)) * (0.65 + 0.35 * th.lightIntensity);
      const hr = 15 + glow * 8;
      const g = ctx.createRadialGradient(b.x, b.y, 0.5, b.x, b.y, hr);
      g.addColorStop(0, b.col);
      g.addColorStop(0.32, `rgba(255, 204, 112, ${0.42 * glow})`);
      g.addColorStop(1, "rgba(255, 180, 70, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b.x, b.y, hr, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(255, 250, 232, ${0.72 + 0.28 * glow})`;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 顶部弧谷垂挂 3D 红金圣诞彩球与小红蝴蝶结
    for (let s = 0; s < SWAGS_TOTAL; s++) {
      const ox = (s + 0.5) * SWAG_W;
      const oy = garlandY(ox);
      const isRed = s % 2 === 0;
      ctx.strokeStyle = "rgba(246, 211, 139, 0.72)"; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(ox, oy + 2); ctx.lineTo(ox, oy + 22); ctx.stroke();
      const bg = ctx.createRadialGradient(ox - 3, oy + 26, 1, ox, oy + 30, 10);
      if (isRed) { bg.addColorStop(0, "#ffb8aa"); bg.addColorStop(0.45, "#cf3533"); bg.addColorStop(1, "#5c1114"); }
      else { bg.addColorStop(0, "#fff8db"); bg.addColorStop(0.45, "#ebb856"); bg.addColorStop(1, "#785012"); }
      ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(ox, oy + 30, 9.5, 0, Math.PI * 2); ctx.fill();
      // 小红结
      ctx.fillStyle = "#d13634";
      ctx.beginPath();
      ctx.ellipse(ox - 6, oy + 14, 6, 3, -0.3, 0, Math.PI * 2);
      ctx.ellipse(ox + 6, oy + 14, 6, 3, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawOverlayTexts(ctx, t, cfg) {
    // 1. 屏 1 上空：轻透明圣诞倒计时（x = 440, y = 235）
    const targetMs = new Date((cfg && cfg.targetDate) || "2026-12-25T00:00:00").getTime();
    const diff = Math.max(0, targetMs - Date.now());
    const totalSec = Math.floor(diff / 1000);
    const dd = String(Math.floor(totalSec / 86400)).padStart(2, "0");
    const hh = String(Math.floor((totalSec % 86400) / 3600)).padStart(2, "0");
    const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
    const ss = String(totalSec % 60).padStart(2, "0");

    ctx.save();
    const cx1 = 440, cy1 = 235;
    ctx.fillStyle = "rgba(8, 16, 30, 0.52)";
    ctx.strokeStyle = "rgba(246, 211, 139, 0.36)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(cx1 - 245, cy1 - 78, 490, 156, 20);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#fbe4a8";
    ctx.font = '600 22px "Songti SC", "PingFang SC", serif';
    ctx.fillText(diff > 0 ? "❄  距 圣 诞 节 还 有  ❄" : "❄  MERRY CHRISTMAS  ❄", cx1, cy1 - 30);

    ctx.fillStyle = "#fff4d4";
    ctx.font = '700 54px ui-monospace, SFMono-Regular, "PingFang SC", monospace';
    ctx.fillText(diff > 0 ? `${dd} : ${hh} : ${mm} : ${ss}` : "圣诞快乐 · 平安喜乐", cx1, cy1 + 32);

    ctx.fillStyle = "rgba(235, 242, 255, 0.72)";
    ctx.font = '400 14px "PingFang SC", sans-serif';
    ctx.fillText("FHC+ 家家健康 · 圣诞极光特快全景长卷", cx1, cy1 + 62);
    ctx.restore();

    // 2. 屏 4 上空：FHC+ 家家健康定制圣诞祝福主视觉卡（x = 4480, y = 262）
    ctx.save();
    const cx4 = 4480, cy4 = 262;
    ctx.fillStyle = "rgba(8, 16, 30, 0.56)";
    ctx.strokeStyle = "rgba(246, 211, 139, 0.42)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(cx4 - 370, cy4 - 134, 740, 268, 24);
    ctx.fill();
    ctx.stroke();

    // 顶部暖象牙白磨砂金边 Logo 徽章（完美衬托 FHC+ 绿红品牌色）
    if (logoState.ready && logoState.img) {
      const bw = 186, bh = 78;
      const bx = cx4 - bw / 2, by = cy4 - 156;
      ctx.save();
      ctx.shadowColor = "rgba(246, 206, 126, 0.35)";
      ctx.shadowBlur = 18;
      ctx.fillStyle = "rgba(255, 252, 245, 0.96)";
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 16);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = "rgba(236, 192, 108, 0.78)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 16);
      ctx.stroke();

      // 裁去原图透明外边距（140, 288, 744, 448），严格按 1.66:1 原比例居中高清绘制
      ctx.drawImage(logoState.img, 140, 288, 744, 448, bx + (bw - 103) / 2, by + 8, 103, 62);
    }

    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(251, 228, 168, 0.8)";
    ctx.font = '500 14px "PingFang SC", sans-serif';
    ctx.fillText((cfg && cfg.subTitle) || "MERRY CHRISTMAS & HAPPY NEW YEAR", cx4, cy4 - 52);

    // 流光金字 Merry Christmas
    const sweep = ((t * 150) % 740) - 370;
    const mg = ctx.createLinearGradient(cx4 + sweep - 170, 0, cx4 + sweep + 170, 0);
    mg.addColorStop(0, "#dfb058");
    mg.addColorStop(0.5, "#fff8e0");
    mg.addColorStop(1, "#cf9339");
    ctx.fillStyle = mg;
    ctx.font = 'italic 700 64px Georgia, "Times New Roman", serif';
    ctx.fillText("Merry Christmas", cx4, cy4 + 12);

    ctx.fillStyle = "#fff6e2";
    ctx.font = '700 38px "Songti SC", "PingFang SC", serif';
    ctx.fillText((cfg && cfg.companySlogan) || "凝心聚力 · 势必不凡", cx4, cy4 + 68);

    const greets = (cfg && cfg.greetings && cfg.greetings.length)
      ? cfg.greetings
      : ["家家健康祝大家圣诞快乐，平安喜乐，温暖常伴左右"];
    const gIdx = Math.floor(t / 7) % greets.length;
    ctx.fillStyle = "rgba(251, 228, 168, 0.9)";
    ctx.font = '400 18px "PingFang SC", sans-serif';
    ctx.fillText(greets[gIdx], cx4, cy4 + 108);
    ctx.restore();
  }

  // ===== 对外初始化接口 =====
  window.initPanoramaScreen = function (sliceIndex) {
    const cfg = window.XMAS_CONFIG || {};
    loadLogo(cfg.logoPath || "logo.png");

    const canvas = document.getElementById("pano-canvas");
    const ctx = canvas.getContext("2d");
    const hintEl = document.getElementById("hud-hint");

    const storageKey = "xmas_pano_offset_ms";
    let offsetMs = Number(localStorage.getItem(storageKey) || 0) || 0;
    let brightMode = cfg.brightnessMode === "bright";
    document.body.classList.toggle("mode-bright", brightMode);
    document.body.classList.toggle("mode-office", !brightMode);

    // 支持 URL 参数 ?time=morning|sunset|night|auto，便于预览页一键切换昼夜
    const params = new URLSearchParams(window.location.search);
    const phaseOrder = ["auto", "morning", "sunset", "night"];
    const phaseLabels = { auto: "自动昼夜", morning: "冬日晨曦", sunset: "金色黄昏", night: "极光星夜" };
    let dayPhase = params.get("time") || cfg.dayPhase || "auto";
    if (!phaseOrder.includes(dayPhase)) dayPhase = "auto";

    let cw = 1280, ch = 720;
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = window.innerWidth;
      ch = window.innerHeight;
      canvas.width = Math.floor(cw * dpr);
      canvas.height = Math.floor(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    function updateHintText() {
      if (!hintEl) return;
      const syncTag = offsetMs === 0 ? "0ms" : `${offsetMs > 0 ? "+" : ""}${offsetMs}ms`;
      hintEl.innerHTML =
        `全景长卷 · 第 ${sliceIndex + 1}/4 屏（${phaseLabels[dayPhase]}）｜ <kbd>F</kbd> 全屏 · <kbd>D</kbd> 切换昼夜 · <kbd>1-4</kbd> 切屏 · <kbd>[</kbd><kbd>]</kbd> 同步(${syncTag}) · <kbd>B</kbd> 亮度`;
    }

    const inIframe = window.self !== window.top;
    let hideTimer = null;
    function showHud() {
      if (inIframe) return;
      updateHintText();
      document.body.classList.remove("hide-cursor");
      if (hintEl) hintEl.classList.remove("hidden");
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        document.body.classList.add("hide-cursor");
        if (hintEl) hintEl.classList.add("hidden");
      }, 3600);
    }

    if (inIframe && hintEl) {
      hintEl.style.display = "none";
    } else {
      showHud();
      window.addEventListener("mousemove", showHud);
    }

    // 接收来自 preview-panorama.html 的昼夜同步广播
    window.addEventListener("message", (ev) => {
      if (ev.data && ev.data.type === "setDayPhase" && phaseOrder.includes(ev.data.phase)) {
        dayPhase = ev.data.phase;
      }
    });

    window.addEventListener("dblclick", () => {
      if (inIframe) return;
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
    });

    window.addEventListener("keydown", (e) => {
      if (inIframe) return;
      const k = e.key.toLowerCase();
      if (k === "f") {
        if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
        else document.exitFullscreen?.().catch(() => {});
      } else if (k === "d") {
        const nextIdx = (phaseOrder.indexOf(dayPhase) + 1) % phaseOrder.length;
        dayPhase = phaseOrder[nextIdx];
        showHud();
      } else if (k === "1" || k === "2" || k === "3" || k === "4") {
        window.location.href = `pano${k}.html`;
      } else if (k === "b") {
        brightMode = !brightMode;
        document.body.classList.toggle("mode-bright", brightMode);
        document.body.classList.toggle("mode-office", !brightMode);
        showHud();
      } else if (k === "[") {
        offsetMs -= 100;
        localStorage.setItem(storageKey, String(offsetMs));
        showHud();
      } else if (k === "]") {
        offsetMs += 100;
        localStorage.setItem(storageKey, String(offsetMs));
        showHud();
      } else if (k === "0") {
        offsetMs = 0;
        localStorage.setItem(storageKey, "0");
        showHud();
      }
    });

    function frame() {
      const t = (Date.now() + offsetMs) * 0.001;
      ctx.save();
      if (sliceIndex === -1) {
        ctx.scale(cw / WORLD_W, ch / WORLD_H);
      } else {
        ctx.scale(cw / SLICE_W, ch / WORLD_H);
        ctx.translate(-sliceIndex * SLICE_W, 0);
      }
      renderWorld(ctx, t, cfg, dayPhase);
      ctx.restore();

      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  };

  loadLogo((window.XMAS_CONFIG && window.XMAS_CONFIG.logoPath) || "logo.png");

  window.XmasPanorama = {
    WORLD_W,
    SLICE_W,
    WORLD_H,
    renderWorld
  };
})();
