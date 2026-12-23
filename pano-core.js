/**
 * 64:9 四联屏全景大秀核心调度与共享引擎 v3.0
 * 升级：
 *  1. 电影级“金色星尘雪幕”跨屏魔法转场（从屏 1 横扫至屏 4，4 台主机完全同步）
 *  2. 全员手机扫码发祝福（/api/wish 实时跨屏流星弹幕 & 专属暖光天灯 + 屏 1 可选真实离线二维码）
 *  3. 零配置 photos/ 团队合照拍立得相框自动加载与轮播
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

  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  function rgbStr(c) { return `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`; }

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

  // ===== 预加载 FHC+ 家家健康 Logo =====
  const logoState = { img: null, ready: false };
  function loadLogo(path) {
    if (!path || logoState.img) return;
    const img = new Image();
    img.onload = () => { logoState.img = img; logoState.ready = true; };
    img.src = path;
  }

  function drawLogoFitted(ctx, cx, cy, targetH) {
    if (!logoState.ready || !logoState.img) return false;
    const w = targetH * (744 / 448);
    ctx.drawImage(logoState.img, 140, 288, 744, 448, cx - w / 2, cy - targetH / 2, w, targetH);
    return true;
  }

  // ===== 团队合照自动加载器（扫描 photos/ 文件夹） =====
  const photoStore = { urls: [], imgs: [] };
  function syncPhotos(urls) {
    if (!Array.isArray(urls)) return;
    const key = urls.join("|");
    if (key === photoStore.urls.join("|")) return;
    photoStore.urls = urls.slice();
    photoStore.imgs = urls.map((u) => {
      const im = new Image();
      im.src = u;
      return im;
    });
  }

  function drawPolaroidPhoto(ctx, cx, cy, t, w) {
    const readyImgs = photoStore.imgs.filter((im) => im.complete && im.naturalWidth > 0);
    if (!readyImgs.length) return false;
    const idx = Math.floor(t / 10) % readyImgs.length;
    const im = readyImgs[idx];
    const pw = w || 210;
    const ph = pw * 1.15;
    const imgH = pw * 0.82;
    const swing = Math.sin(t * 0.95) * 0.035;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(swing);
    // 挂绳
    ctx.strokeStyle = "rgba(246, 211, 139, 0.72)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -ph / 2 - 26); ctx.lineTo(-pw * 0.25, -ph / 2);
    ctx.moveTo(0, -ph / 2 - 26); ctx.lineTo(pw * 0.25, -ph / 2);
    ctx.stroke();

    ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "#fffcf5";
    ctx.beginPath(); ctx.roundRect(-pw / 2, -ph / 2, pw, ph, 8); ctx.fill();
    ctx.shadowBlur = 0;

    // 居中裁剪照片铺满相框
    const pad = 10;
    const boxW = pw - pad * 2, boxH = imgH - pad;
    const srcRatio = im.naturalWidth / im.naturalHeight;
    const dstRatio = boxW / boxH;
    let sx = 0, sy = 0, sw = im.naturalWidth, sh = im.naturalHeight;
    if (srcRatio > dstRatio) { sw = sh * dstRatio; sx = (im.naturalWidth - sw) / 2; }
    else { sh = sw / dstRatio; sy = (im.naturalHeight - sh) / 2; }
    ctx.drawImage(im, sx, sy, sw, sh, -pw / 2 + pad, -ph / 2 + pad, boxW, boxH);

    ctx.fillStyle = "#5a4534";
    ctx.font = '500 13px "PingFang SC", serif';
    ctx.textAlign = "center";
    ctx.fillText("❄ 家家健康 · 圣诞记忆 ❄", 0, ph / 2 - 14);
    ctx.restore();
    return true;
  }

  // ===== 顶部贯穿 4 屏的松枝 + 红金挂球 + 暖光彩灯带 =====
  const gRng = mulberry32(88992026);
  const SWAGS = 12;
  const SWAG_W = WORLD_W / SWAGS;
  function garlandY(x) {
    const local = (((x % SWAG_W) + SWAG_W) % SWAG_W) / SWAG_W;
    return 14 + Math.sin(local * Math.PI) * 50;
  }
  const garlandNeedles = [];
  for (let x = 0; x <= WORLD_W; x += 8) {
    const y = garlandY(x);
    for (let k = 0; k < 2; k++) {
      const ang = (gRng() - 0.5) * Math.PI * 1.1 + Math.PI * 0.5;
      const len = 10 + gRng() * 14;
      garlandNeedles.push({ x, y, x2: x + Math.cos(ang) * len, y2: y + Math.sin(ang) * len, col: k === 0 ? "#0c271f" : "#184638" });
    }
  }
  const bulbCols = ["#ffe79e", "#ffd176", "#ffad5c", "#fff5d4", "#f26b5c"];
  const garlandBulbs = Array.from({ length: 144 }, (_, i) => {
    const x = (i + 0.5) * (WORLD_W / 144);
    return { x, y: garlandY(x) + 5 + (i % 2 === 0 ? 3 : -2), col: bulbCols[i % bulbCols.length], ph: i * 0.65, sp: 1.5 + (i % 4) * 0.4 };
  });
  const garlandOrnaments = Array.from({ length: SWAGS }, (_, s) => {
    const cx = (s + 0.5) * SWAG_W;
    return { x: cx, y: garlandY(cx), drop: 24 + (s % 2) * 8, r: 8.5, isRed: s % 2 === 0, ph: s * 1.15 };
  });

  function drawTopGarland(ctx, t, lightIntensity) {
    const li = lightIntensity === undefined ? 1 : lightIntensity;
    ctx.strokeStyle = "rgba(15, 38, 30, 0.92)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = 0; x <= WORLD_W; x += 12) {
      const y = garlandY(x);
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.lineWidth = 1.6;
    for (let i = 0; i < garlandNeedles.length; i++) {
      const n = garlandNeedles[i];
      ctx.strokeStyle = n.col;
      ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(n.x2, n.y2); ctx.stroke();
    }

    // 轻晃红金圣诞挂球（带金盖与高光）+ 顶部红蝴蝶结与冬青浆果
    for (let i = 0; i < garlandOrnaments.length; i++) {
      const o = garlandOrnaments[i];
      const ox = o.x + Math.sin(t * 1.1 + o.ph) * 4, oy = o.y + o.drop;
      ctx.strokeStyle = "rgba(244, 206, 128, 0.65)"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(o.x, o.y + 4); ctx.lineTo(ox, oy - o.r); ctx.stroke();

      // 挂点红丝绒小蝴蝶结 + 冬青红浆果
      ctx.fillStyle = "#c93533";
      ctx.beginPath();
      ctx.ellipse(o.x - 8, o.y + 2, 7.5, 4.2, -0.35, 0, Math.PI * 2);
      ctx.ellipse(o.x + 8, o.y + 2, 7.5, 4.2, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f2c86b";
      ctx.beginPath(); ctx.arc(o.x, o.y + 2, 3.2, 0, Math.PI * 2); ctx.fill();

      // 彩球金盖
      ctx.fillStyle = "#e6b858";
      ctx.fillRect(ox - 3.5, oy - o.r - 3, 7, 4);

      const g = ctx.createRadialGradient(ox - 3, oy - 3.5, 1, ox, oy, o.r + 1.5);
      if (o.isRed) { g.addColorStop(0, "#ffc2b5"); g.addColorStop(0.4, "#d43836"); g.addColorStop(1, "#5c1014"); }
      else { g.addColorStop(0, "#fffbe6"); g.addColorStop(0.42, "#edb956"); g.addColorStop(1, "#785012"); }
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ox, oy, o.r + 1.5, 0, Math.PI * 2); ctx.fill();

      // 玻璃高光点
      ctx.fillStyle = "rgba(255, 255, 255, 0.62)";
      ctx.beginPath(); ctx.ellipse(ox - 3.5, oy - 3.5, 2.8, 1.6, -0.5, 0, Math.PI * 2); ctx.fill();
    }

    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < garlandBulbs.length; i++) {
      const b = garlandBulbs[i];
      const glow = (0.5 + 0.5 * Math.sin(t * b.sp + b.ph)) * (0.65 + 0.35 * li);
      const hr = 15 + glow * 8;
      const g = ctx.createRadialGradient(b.x, b.y, 0.5, b.x, b.y, hr);
      g.addColorStop(0, b.col); g.addColorStop(0.32, `rgba(255, 204, 112, ${0.42 * glow})`); g.addColorStop(1, "rgba(255, 180, 70, 0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, hr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(255, 250, 232, ${0.72 + 0.28 * glow})`;
      ctx.beginPath(); ctx.arc(b.x, b.y, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // ===== 屏 4 统一品牌圣诞祝福卡 =====
  function drawBrandCelebrationCard(ctx, cx, cy, t, cfg, customNotice, opts) {
    const o = Object.assign({ bgAlpha: 0.58, showNotice: true }, opts || {});
    const notice = (customNotice && customNotice.trim()) || (cfg && cfg.eventNotice) || "";
    const cardH = notice && o.showNotice ? 298 : 262;
    const cardW = 740;

    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.42)";
    ctx.shadowBlur = 28;
    ctx.fillStyle = `rgba(8, 16, 30, ${o.bgAlpha})`;
    ctx.strokeStyle = "rgba(246, 211, 139, 0.52)";
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 24); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;

    // 高定贺卡双层细金线内框 + 斜向柔和玻璃反光 + 四角星芒角饰
    ctx.save();
    ctx.beginPath(); ctx.roundRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 24); ctx.clip();
    const sheen = ctx.createLinearGradient(cx - cardW / 2, cy - cardH / 2, cx + cardW / 3, cy + cardH / 2);
    sheen.addColorStop(0, "rgba(255, 250, 235, 0.08)");
    sheen.addColorStop(0.45, "rgba(255, 250, 235, 0.01)");
    sheen.addColorStop(1, "rgba(255, 250, 235, 0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH);
    ctx.restore();

    ctx.strokeStyle = "rgba(255, 232, 170, 0.28)";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(cx - cardW / 2 + 10, cy - cardH / 2 + 10, cardW - 20, cardH - 20, 17); ctx.stroke();
    ctx.fillStyle = "rgba(251, 224, 152, 0.72)";
    ctx.font = '14px serif';
    ctx.textAlign = "center";
    [
      [cx - cardW / 2 + 24, cy - cardH / 2 + 29],
      [cx + cardW / 2 - 24, cy - cardH / 2 + 29],
      [cx - cardW / 2 + 24, cy + cardH / 2 - 19],
      [cx + cardW / 2 - 24, cy + cardH / 2 - 19]
    ].forEach(([sx, sy]) => ctx.fillText("✦", sx, sy));

    if (logoState.ready && logoState.img) {
      const bw = 186, bh = 78, bx = cx - bw / 2, by = cy - cardH / 2 - 36;
      ctx.save();
      ctx.shadowColor = "rgba(246, 206, 126, 0.36)"; ctx.shadowBlur = 18;
      ctx.fillStyle = "rgba(255, 252, 245, 0.96)";
      ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 16); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = "rgba(236, 192, 108, 0.82)"; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 16); ctx.stroke();
      drawLogoFitted(ctx, cx, by + bh / 2, 60);
    }

    const baseTop = cy - cardH / 2 + 66;
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(251, 228, 168, 0.82)";
    ctx.font = '500 14px "PingFang SC", sans-serif';
    ctx.fillText((cfg && cfg.subTitle) || "MERRY CHRISTMAS & HAPPY NEW YEAR", cx, baseTop);

    const sweep = ((t * 150) % 740) - 370;
    const mg = ctx.createLinearGradient(cx + sweep - 170, 0, cx + sweep + 170, 0);
    mg.addColorStop(0, "#dfb058"); mg.addColorStop(0.5, "#fff8e0"); mg.addColorStop(1, "#cf9339");
    ctx.fillStyle = mg;
    ctx.font = 'italic 700 62px Georgia, "Times New Roman", serif';
    ctx.fillText("Merry Christmas", cx, baseTop + 62);

    ctx.fillStyle = "#fff6e2";
    ctx.font = '700 38px "Songti SC", "PingFang SC", serif';
    ctx.fillText((cfg && cfg.companySlogan) || "凝心聚力 · 势必不凡", cx, baseTop + 116);

    const greets = (cfg && cfg.greetings && cfg.greetings.length) ? cfg.greetings : ["家家健康祝大家圣诞快乐，平安喜乐，温暖常伴左右"];
    ctx.fillStyle = "rgba(251, 228, 168, 0.92)";
    ctx.font = '400 18px "PingFang SC", sans-serif';
    ctx.fillText(greets[Math.floor(t / 7) % greets.length], cx, baseTop + 154);

    if (notice && o.showNotice) {
      ctx.font = '500 16px "PingFang SC", sans-serif';
      const nw = Math.min(cardW - 60, ctx.measureText(notice).width + 44);
      const ny = baseTop + 172;
      const pillGrad = ctx.createLinearGradient(cx - nw / 2, ny, cx + nw / 2, ny);
      pillGrad.addColorStop(0, "rgba(196, 56, 54, 0.44)"); pillGrad.addColorStop(1, "rgba(235, 178, 86, 0.30)");
      ctx.fillStyle = pillGrad; ctx.strokeStyle = "rgba(251, 228, 168, 0.45)"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.roundRect(cx - nw / 2, ny, nw, 36, 18); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff4d6"; ctx.fillText(notice, cx, ny + 23.5);
    }
    ctx.restore();
  }

  // ===== 手机扫码实时弹幕 & 专属暖光天灯渲染（横跨 4 块大屏！） =====
  function drawLiveWishes(ctx, syncedMs, wishes) {
    if (!wishes || !wishes.length) return;
    const t = syncedMs * 0.001;

    wishes.forEach((w) => {
      const ageSec = (syncedMs - w.createdMs) * 0.001;
      if (ageSec < -0.5 || ageSec > 32) return;

      if (w.style === "lantern") {
        // 专属祝福暖光天灯：从屏 1~2 缓缓斜向上飞越 4 屏
        const dur = 26;
        if (ageSec > dur) return;
        const p = clamp01(ageSec / dur);
        const x = 420 + (w.lane * 310) + p * 3400 + Math.sin(t * 1.1 + w.id) * 28;
        const y = 650 - p * 540;
        const alpha = Math.min(1, p * 6, (1 - p) * 5);

        ctx.save();
        ctx.translate(x, y);
        ctx.globalAlpha = alpha;

        const lg = ctx.createRadialGradient(0, 0, 4, 0, 0, 62);
        lg.addColorStop(0, "rgba(255, 228, 145, 0.72)");
        lg.addColorStop(1, "rgba(255, 140, 40, 0)");
        ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.fill();

        const bg = ctx.createLinearGradient(0, -24, 0, 18);
        bg.addColorStop(0, "#d94f36"); bg.addColorStop(0.55, "#f5a54a"); bg.addColorStop(1, "#fff4c6");
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.moveTo(-14, 18); ctx.quadraticCurveTo(-22, -8, -13, -23);
        ctx.quadraticCurveTo(0, -28, 13, -23); ctx.quadraticCurveTo(22, -8, 14, 18); ctx.closePath();
        ctx.fill();

        const label = `🏮 ${w.name}：${w.text}`;
        ctx.font = '600 18px "PingFang SC", sans-serif';
        const tw = ctx.measureText(label).width + 32;
        ctx.fillStyle = "rgba(12, 20, 36, 0.82)";
        ctx.strokeStyle = "rgba(255, 224, 146, 0.8)";
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(-tw / 2, 26, tw, 36, 18); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#fff8e2"; ctx.textAlign = "center";
        ctx.fillText(label, 0, 49.5);
        ctx.restore();
      } else {
        // 跨屏金色流星祝福弹幕（18 秒从最左屏 1 飞到最右屏 4）
        const dur = 19;
        if (ageSec > dur) return;
        const p = clamp01(ageSec / dur);
        const x = -280 + (WORLD_W + 760) * p;
        const y = 128 + (w.lane % 5) * 64 + Math.sin(t * 2.2 + w.id) * 8;

        ctx.save();
        // 流星尾迹
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const tg = ctx.createLinearGradient(x, y, x - 240, y);
        tg.addColorStop(0, "rgba(255, 245, 198, 0.85)");
        tg.addColorStop(0.4, "rgba(255, 200, 102, 0.35)");
        tg.addColorStop(1, "rgba(255, 180, 70, 0)");
        ctx.fillStyle = tg;
        ctx.beginPath(); ctx.moveTo(x, y - 16); ctx.lineTo(x - 240, y); ctx.lineTo(x, y + 16); ctx.closePath(); ctx.fill();
        ctx.restore();

        const label = `🌠 ${w.name}：${w.text}`;
        ctx.font = '600 20px "PingFang SC", sans-serif';
        const tw = ctx.measureText(label).width + 44;
        ctx.fillStyle = "rgba(12, 22, 38, 0.84)";
        ctx.strokeStyle = "rgba(255, 226, 150, 0.88)";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(x - tw, y - 22, tw, 44, 22); ctx.fill(); ctx.stroke();

        // 弹幕前端闪亮星核
        ctx.fillStyle = "#fff9dc";
        drawStar(ctx, x, y, 13, 5.5, 4, t * 2.5);
        ctx.fill();

        ctx.fillStyle = "#fff8e6";
        ctx.textAlign = "right";
        ctx.fillText(label, x - 20, y + 7);
        ctx.restore();
      }
    });
  }

  // ===== 屏 1 左下角真实离线可扫二维码卡片 =====
  function drawQrCorner(ctx, lanUrl, showQr) {
    if (!showQr || !lanUrl || !window.QRMini) return;
    const wishUrl = lanUrl.replace(/\/$/, "") + "/wish.html";
    const x = 28, y = 528, w = 132, h = 166;
    ctx.save();
    ctx.fillStyle = "rgba(8, 16, 30, 0.78)";
    ctx.strokeStyle = "rgba(246, 211, 139, 0.55)";
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill(); ctx.stroke();

    window.QRMini.drawToCanvas(ctx, wishUrl, x + 12, y + 12, 108);

    ctx.fillStyle = "#fbe4a8";
    ctx.font = '600 12px "PingFang SC", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("扫码发祝福上大屏", x + w / 2, y + 139);
    ctx.fillStyle = "rgba(240, 246, 255, 0.72)";
    ctx.font = '400 10px "PingFang SC", sans-serif';
    ctx.fillText("流星弹幕 · 祝福天灯", x + w / 2, y + 155);
    ctx.restore();
  }

  // ===== 电影级“金色星尘雪幕”跨屏魔法转场前沿光效 =====
  const wipeRng = mulberry32(332211);
  const wipeSparks = Array.from({ length: 120 }, () => ({
    oy: wipeRng() * WORLD_H,
    ox: (wipeRng() - 0.5) * 210,
    r: 2 + wipeRng() * 5.5,
    ph: wipeRng() * 6.28,
    isStar: wipeRng() > 0.65
  }));

  function drawMagicWipeFront(ctx, wipeX, t) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const band = ctx.createLinearGradient(wipeX - 180, 0, wipeX + 180, 0);
    band.addColorStop(0, "rgba(255, 214, 128, 0)");
    band.addColorStop(0.35, "rgba(255, 224, 148, 0.34)");
    band.addColorStop(0.5, "rgba(255, 252, 232, 0.85)");
    band.addColorStop(0.65, "rgba(130, 240, 210, 0.32)");
    band.addColorStop(1, "rgba(255, 214, 128, 0)");
    ctx.fillStyle = band;
    ctx.fillRect(wipeX - 180, 0, 360, WORLD_H);

    for (let i = 0; i < wipeSparks.length; i++) {
      const s = wipeSparks[i];
      const sx = wipeX + s.ox + Math.sin(t * 6 + s.ph) * 24;
      const sy = (s.oy + Math.cos(t * 4 + s.ph) * 20 + WORLD_H) % WORLD_H;
      if (s.isStar) {
        ctx.fillStyle = "rgba(255, 250, 224, 0.95)";
        drawStar(ctx, sx, sy, s.r * 1.8, s.r * 0.7, 4, t * 3 + s.ph);
        ctx.fill();
      } else {
        const g = ctx.createRadialGradient(sx, sy, 0.5, sx, sy, s.r * 2.4);
        g.addColorStop(0, "rgba(255, 252, 236, 0.95)");
        g.addColorStop(1, "rgba(255, 206, 110, 0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(sx, sy, s.r * 2.4, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  // ===== 遥控一键 / 整点豪华全屏烟花秀 =====
  const grandBursts = [
    { delay: 0.2, x: 640, y: 185, c1: [255, 224, 128], c2: [255, 130, 120], size: 145 },
    { delay: 0.8, x: 1680, y: 160, c1: [96, 245, 198], c2: [255, 242, 188], size: 155 },
    { delay: 1.4, x: 2680, y: 150, c1: [255, 118, 128], c2: [255, 226, 136], size: 165 },
    { delay: 2.0, x: 3720, y: 170, c1: [255, 232, 148], c2: [130, 210, 255], size: 155 },
    { delay: 2.6, x: 4580, y: 180, c1: [255, 196, 108], c2: [255, 116, 124], size: 148 },
    { delay: 3.6, x: 1120, y: 155, c1: [255, 240, 170], c2: [98, 240, 190], size: 158 },
    { delay: 4.3, x: 2220, y: 168, c1: [255, 136, 142], c2: [255, 230, 145], size: 162 },
    { delay: 5.0, x: 3240, y: 145, c1: [255, 224, 128], c2: [200, 150, 255], size: 175 },
    { delay: 5.7, x: 4220, y: 162, c1: [110, 245, 200], c2: [255, 220, 130], size: 155 },
    { delay: 6.5, x: 2560, y: 140, c1: [255, 248, 210], c2: [255, 190, 95], size: 195 }
  ];

  function drawGrandFireworks(ctx, syncedMs, triggerMs) {
    let elapsed = triggerMs > 0 ? (syncedMs - triggerMs) * 0.001 : -1;
    const d = new Date(syncedMs);
    if ((elapsed < 0 || elapsed > 10.5) && d.getMinutes() === 0 && d.getSeconds() < 11) {
      elapsed = d.getSeconds() + d.getMilliseconds() * 0.001;
    }
    if (elapsed < 0 || elapsed > 10.5) return;

    ctx.save(); ctx.globalCompositeOperation = "lighter";
    const t = syncedMs * 0.001;
    grandBursts.forEach((fw, fi) => {
      const dt = elapsed - fw.delay;
      if (dt < -0.55 || dt > 3.2) return;
      if (dt < 0) {
        const up = (dt + 0.55) / 0.55, ry = lerp(560, fw.y, 1 - Math.pow(1 - up, 2));
        const tg = ctx.createLinearGradient(fw.x, ry, fw.x, ry + 64);
        tg.addColorStop(0, "rgba(255, 248, 210, 0.95)"); tg.addColorStop(1, "rgba(255, 200, 100, 0)");
        ctx.strokeStyle = tg; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(fw.x, ry); ctx.lineTo(fw.x, ry + 64); ctx.stroke();
        return;
      }
      const p = clamp01(dt / 3.2), easeOut = 1 - Math.pow(1 - Math.min(1, p * 1.45), 3);
      const fade = (1 - p) * (p < 0.08 ? p / 0.08 : 1);
      for (let i = 0; i < 36; i++) {
        const ang = (i / 36) * Math.PI * 2 + fi * 0.25;
        const dist = fw.size * (i % 2 === 0 ? 1 : 0.62) * easeOut, grav = p * p * 54;
        const px = fw.x + Math.cos(ang) * dist, py = fw.y + Math.sin(ang) * dist + grav;
        const ox = fw.x + Math.cos(ang) * dist * 0.72, oy = fw.y + Math.sin(ang) * dist * 0.72 + grav * 0.72;
        const c = i % 2 === 0 ? fw.c1 : fw.c2, tw = 0.72 + 0.28 * Math.sin(t * 20 + i * 2.1);
        ctx.strokeStyle = `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${0.8 * fade * tw})`;
        ctx.lineWidth = i % 2 === 0 ? 2.6 : 1.7;
        ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(px, py); ctx.stroke();
        ctx.fillStyle = `rgba(255, 252, 240, ${0.98 * fade * tw})`;
        ctx.beginPath(); ctx.arc(px, py, i % 2 === 0 ? 2.6 : 1.9, 0, Math.PI * 2); ctx.fill();
      }
    });
    ctx.restore();
  }

  // ===== 四屏联动「圣诞交换礼物抽名字」巨幕舞台（仅在 lottery.enabled === true 时绘制） =====
  function drawLotteryOverlay(ctx, syncedMs, lottery, cfg) {
    if (!lottery || !lottery.enabled) return;
    const t = syncedMs * 0.001;
    const allNames = (lottery.allNames && lottery.allNames.length)
      ? lottery.allNames
      : ((cfg && cfg.lottery && cfg.lottery.names) || []);
    const drawn = Array.isArray(lottery.drawn) ? lottery.drawn : [];
    const drawnSet = new Set(drawn.map((d) => d.name));
    const remaining = allNames.filter((n) => !lottery.noRepeat || !drawnSet.has(n));
    const status = lottery.status || "idle";

    ctx.save();
    // 柔暗星夜幕布（保留背后动态雪景若隐若现）
    ctx.fillStyle = "rgba(5, 11, 24, 0.56)";
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    // ========== 屏 1（x = 0..1280）：自动滚动待抽名单星河瀑布墙 ==========
    ctx.fillStyle = "rgba(10, 20, 38, 0.78)";
    ctx.strokeStyle = "rgba(246, 211, 139, 0.48)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(72, 108, 1136, 548, 24); ctx.fill(); ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#fbe4a8";
    ctx.font = '700 28px "Songti SC", "PingFang SC", serif';
    ctx.fillText(`🎁 待抽名单星河池（剩余 ${remaining.length} / ${allNames.length} 人）`, 640, 160);

    ctx.strokeStyle = "rgba(246, 211, 139, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(116, 182); ctx.lineTo(1164, 182); ctx.stroke();

    if (remaining.length === 0) {
      ctx.fillStyle = "rgba(251, 228, 168, 0.76)";
      ctx.font = '500 26px "PingFang SC", sans-serif';
      ctx.fillText("🎉 全部同事均已收获圣诞礼物！", 640, 415);
    } else {
      const cols = 5;
      const cellW = 212, cellH = 44, startX = 116, viewTop = 196, viewH = 442;
      const totalRows = Math.ceil(remaining.length / cols);
      const contentH = totalRows * cellH;
      const needScroll = contentH > viewH;
      const scrollSpeed = status === "rolling" ? 150 : 28;
      const loopH = contentH + 44;
      const scrollY = needScroll ? ((t * scrollSpeed) % loopH) : 0;
      const hiGlobal = status === "rolling" ? Math.floor(syncedMs / 55) % remaining.length : -1;

      ctx.save();
      ctx.beginPath(); ctx.rect(96, viewTop, 1088, viewH); ctx.clip();

      const passes = needScroll ? 2 : 1;
      for (let pass = 0; pass < passes; pass++) {
        const baseOffsetY = viewTop - scrollY + pass * loopH;
        for (let r = 0; r < totalRows; r++) {
          const py = baseOffsetY + r * cellH;
          if (py + 36 < viewTop || py > viewTop + viewH) continue;
          for (let c = 0; c < cols; c++) {
            const idx = r * cols + c;
            if (idx >= remaining.length) break;
            const px = startX + c * cellW;
            const isHi = idx === hiGlobal || (status === "rolling" && ((idx + Math.floor(syncedMs / 95)) % 17 === 0));
            ctx.fillStyle = isHi ? "rgba(246, 206, 126, 0.36)" : "rgba(255, 255, 255, 0.06)";
            ctx.strokeStyle = isHi ? "#fff2c2" : "rgba(246, 211, 139, 0.24)";
            ctx.lineWidth = isHi ? 2 : 1;
            ctx.beginPath(); ctx.roundRect(px, py, 198, 34, 17); ctx.fill(); ctx.stroke();

            ctx.fillStyle = isHi ? "#fffaf0" : "rgba(247, 241, 227, 0.9)";
            ctx.font = isHi ? '700 17px "PingFang SC", sans-serif' : '500 16px "PingFang SC", sans-serif';
            ctx.fillText(remaining[idx], px + 99, py + 22.5);
          }
        }
      }
      ctx.restore();
    }

    // ========== 屏 2 + 屏 3（x = 1280..3840，中心 2560）：巨型跨双屏抽奖主舞台 ==========
    const cx = 2560, cy = 382;
    const stageG = ctx.createRadialGradient(cx, cy, 40, cx, cy, 1100);
    stageG.addColorStop(0, status === "revealed" ? "rgba(186, 56, 48, 0.42)" : "rgba(22, 48, 78, 0.84)");
    stageG.addColorStop(0.55, "rgba(10, 20, 38, 0.84)");
    stageG.addColorStop(1, "rgba(8, 15, 28, 0.86)");
    ctx.fillStyle = stageG;
    ctx.strokeStyle = status === "revealed" ? "rgba(255, 224, 142, 0.88)" : "rgba(246, 211, 139, 0.52)";
    ctx.lineWidth = status === "revealed" ? 3 : 2;
    ctx.beginPath(); ctx.roundRect(1352, 102, 2416, 560, 28); ctx.fill(); ctx.stroke();

    // 顶部品牌徽章与主标题
    if (logoState.ready && logoState.img) {
      const bw = 176, bh = 70, bx = cx - bw / 2, by = 68;
      ctx.fillStyle = "rgba(255, 252, 245, 0.96)";
      ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 14); ctx.fill();
      ctx.strokeStyle = "rgba(236, 192, 108, 0.85)"; ctx.lineWidth = 1.8; ctx.stroke();
      drawLogoFitted(ctx, cx, by + bh / 2, 54);
    }

    ctx.textAlign = "center";
    ctx.fillStyle = "#fbe4a8";
    ctx.font = '700 32px "Songti SC", "PingFang SC", serif';
    ctx.fillText("🎄 圣诞暖心礼物交换 · 幸运大抽签 🎄", cx, 186);

    const batchSize = Math.max(1, Number(lottery.batchSize) || 1);
    const curWinners = (Array.isArray(lottery.currentWinners) && lottery.currentWinners.length)
      ? lottery.currentWinners
      : (lottery.currentWinner ? [lottery.currentWinner] : []);

    function drawWinnerGrid(namesList, isRollingMode, popScale) {
      const n = namesList.length;
      if (n <= 1) {
        const txt = namesList[0] || "圣诞惊喜";
        ctx.save();
        ctx.translate(cx, 396);
        ctx.scale(popScale, popScale);
        if (isRollingMode) {
          ctx.fillStyle = "rgba(255, 216, 126, 0.14)";
          ctx.strokeStyle = "rgba(255, 228, 152, 0.82)";
          ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.roundRect(-420, -88, 840, 174, 26); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#fff9e2";
          ctx.font = '700 124px "PingFang SC", "Songti SC", serif';
          ctx.fillText(txt, 0, 42);
        } else {
          const cg = ctx.createLinearGradient(-460, -90, 460, 90);
          cg.addColorStop(0, "rgba(182, 44, 42, 0.72)");
          cg.addColorStop(0.5, "rgba(218, 146, 48, 0.65)");
          cg.addColorStop(1, "rgba(24, 102, 74, 0.72)");
          ctx.fillStyle = cg; ctx.strokeStyle = "#fff2c6"; ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.roundRect(-470, -92, 940, 184, 30); ctx.fill(); ctx.stroke();
          const sweep = ((t * 240) % 940) - 470;
          const ng = ctx.createLinearGradient(sweep - 180, 0, sweep + 180, 0);
          ng.addColorStop(0, "#ffe49e"); ng.addColorStop(0.5, "#ffffff"); ng.addColorStop(1, "#f2bf60");
          ctx.fillStyle = ng;
          ctx.font = '700 132px "Songti SC", "PingFang SC", serif';
          ctx.fillText(txt, 0, 46);
        }
        ctx.restore();
        return;
      }

      // 多人批量开奖网格（3 / 5 / 10 人，跨双屏超宽排版）
      const gCols = n <= 3 ? n : 5;
      const gRows = Math.ceil(n / gCols);
      const cardW = gCols <= 3 ? 520 : 396;
      const cardH = gRows === 1 ? 148 : 106;
      const gapX = 28, gapY = 24;
      const totalW = gCols * cardW + (gCols - 1) * gapX;
      const totalH = gRows * cardH + (gRows - 1) * gapY;
      const sx = cx - totalW / 2;
      const sy = 404 - totalH / 2;

      namesList.forEach((nm, idx) => {
        const r = Math.floor(idx / gCols), c = idx % gCols;
        const bx = sx + c * (cardW + gapX) + cardW / 2;
        const by = sy + r * (cardH + gapY) + cardH / 2;
        ctx.save();
        ctx.translate(bx, by);
        ctx.scale(popScale, popScale);
        if (isRollingMode) {
          ctx.fillStyle = "rgba(255, 216, 126, 0.14)";
          ctx.strokeStyle = "rgba(255, 228, 152, 0.78)";
          ctx.lineWidth = 2.2;
        } else {
          const cg = ctx.createLinearGradient(-cardW / 2, -cardH / 2, cardW / 2, cardH / 2);
          cg.addColorStop(0, "rgba(182, 44, 42, 0.76)");
          cg.addColorStop(0.55, "rgba(218, 146, 48, 0.66)");
          cg.addColorStop(1, "rgba(24, 102, 74, 0.76)");
          ctx.fillStyle = cg; ctx.strokeStyle = "#fff2c6"; ctx.lineWidth = 2.6;
        }
        ctx.beginPath(); ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 20); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#fffaf0";
        ctx.font = `700 ${gRows === 1 ? (gCols <= 3 ? 62 : 48) : 42}px "Songti SC", "PingFang SC", serif`;
        ctx.fillText(nm, 0, gRows === 1 ? 20 : 15);
        ctx.restore();
      });
    }

    if (status === "rolling") {
      ctx.save();
      ctx.translate(cx, 392);
      ctx.rotate(t * 2.4);
      ctx.strokeStyle = "rgba(255, 218, 128, 0.32)";
      ctx.lineWidth = 3;
      ctx.setLineDash([22, 18]);
      ctx.beginPath(); ctx.ellipse(0, 0, 560, 155, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();

      const rollList = remaining.length ? remaining : allNames;
      const showCnt = Math.min(rollList.length, batchSize);
      const baseIdx = Math.floor(syncedMs / 65);
      const rollingNames = Array.from({ length: showCnt }, (_, k) => rollList[(baseIdx + k * 7) % rollList.length]);

      ctx.fillStyle = "rgba(255, 228, 152, 0.86)";
      ctx.font = '500 26px "PingFang SC", sans-serif';
      const giverHint = lottery.giverName
        ? `正在为【${lottery.giverName}】抽取 ${showCnt} 位收礼小伙伴…`
        : `✨ 命运齿轮转动中，正在抽取 ${showCnt} 位幸运收礼人… ✨`;
      ctx.fillText(giverHint, cx, 256);

      drawWinnerGrid(rollingNames, true, 1.0);

      ctx.fillStyle = "rgba(246, 211, 139, 0.72)";
      ctx.font = '400 20px "PingFang SC", sans-serif';
      ctx.fillText("在遥控台点击「停止开奖」揭晓最终幸运儿！", cx, 592);
    } else if (status === "revealed" && curWinners.length) {
      const since = Math.max(0, (syncedMs - (lottery.revealMs || syncedMs)) * 0.001);
      const pop = since < 0.45 ? 0.6 + 0.4 * Math.sin((since / 0.45) * Math.PI * 0.65) / Math.sin(Math.PI * 0.65) : 1.0;

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const glow = ctx.createRadialGradient(cx, 398, 20, cx, 398, 620);
      glow.addColorStop(0, "rgba(255, 226, 140, 0.42)");
      glow.addColorStop(0.5, "rgba(225, 86, 68, 0.18)");
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.ellipse(cx, 398, 620, 230, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      ctx.fillStyle = "#ffe59e";
      ctx.font = '600 30px "PingFang SC", sans-serif';
      ctx.fillText(curWinners.length > 1 ? `🎁 恭喜以下 ${curWinners.length} 位幸运伙伴收获圣诞礼物：` : "🎁 恭喜！请把这份圣诞礼物送给：", cx, 256);

      drawWinnerGrid(curWinners, false, pop);

      ctx.fillStyle = "#fff4d8";
      ctx.font = '500 25px "PingFang SC", sans-serif';
      const drewSelf = lottery.giverName && curWinners.length === 1 && curWinners[0] === lottery.giverName;
      const subLine = drewSelf
        ? `✨ 缘分天注定！抽到自己啦，这份圣诞好礼就自己留着吧！ ✨`
        : lottery.giverName
        ? `✨ 来自【${lottery.giverName}】的圣诞暖心好礼，祝圣诞快乐！ ✨`
        : "✨ 愿这份圣诞惊喜带给你满满温暖与好运！ ✨";
      ctx.fillText(subLine, cx, 596);
    } else {
      // 待机状态
      const bob = Math.sin(t * 2.2) * 8;
      ctx.save();
      ctx.translate(cx, 355 + bob);
      // 居中发光大礼盒图标
      ctx.fillStyle = "#c43533";
      ctx.beginPath(); ctx.roundRect(-64, -46, 128, 96, 12); ctx.fill();
      ctx.fillStyle = "#d9423f";
      ctx.beginPath(); ctx.roundRect(-72, -64, 144, 24, 8); ctx.fill();
      ctx.fillStyle = "#f6cf76";
      ctx.fillRect(-10, -64, 20, 114);
      ctx.fillRect(-64, -8, 128, 18);
      ctx.strokeStyle = "#f6cf76"; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.ellipse(-22, -74, 22, 12, -0.35, 0, Math.PI * 2);
      ctx.ellipse(22, -74, 22, 12, 0.35, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();

      ctx.fillStyle = "#fff4d6";
      ctx.font = '600 40px "Songti SC", "PingFang SC", serif';
      ctx.fillText("准备就绪 · 下一份圣诞礼物将送给谁？", cx, 494);

      ctx.fillStyle = "rgba(251, 228, 168, 0.76)";
      ctx.font = '400 22px "PingFang SC", sans-serif';
      ctx.fillText("在遥控台或预览页点击「开始滚动抽签」即可启动", cx, 552);
    }

    // ========== 屏 4（x = 3840..5120）：已中签暖心滚动榜单 ==========
    ctx.fillStyle = "rgba(10, 20, 38, 0.78)";
    ctx.strokeStyle = "rgba(246, 211, 139, 0.48)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(3912, 108, 1136, 548, 24); ctx.fill(); ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#fbe4a8";
    ctx.font = '700 28px "Songti SC", "PingFang SC", serif';
    ctx.fillText(`🎉 已收获礼物榜单（已送出 ${drawn.length} / ${allNames.length} 份）`, 4480, 160);

    ctx.strokeStyle = "rgba(246, 211, 139, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(3956, 182); ctx.lineTo(5004, 182); ctx.stroke();

    if (drawn.length === 0) {
      ctx.fillStyle = "rgba(247, 241, 227, 0.56)";
      ctx.font = '400 24px "PingFang SC", sans-serif';
      ctx.fillText("尚未开奖，第一位幸运儿即将诞生 ✨", 4480, 415);
    } else {
      const reversed = drawn.slice().reverse();
      const dCols = 3, dCellW = 348, dCellH = 46, dStartX = 3960, dViewTop = 196, dViewH = 442;
      const dRows = Math.ceil(reversed.length / dCols);
      const dContentH = dRows * dCellH;
      const dNeedScroll = dContentH > dViewH;
      const dLoopH = dContentH + 46;
      const dScrollY = dNeedScroll ? ((t * 24) % dLoopH) : 0;

      ctx.save();
      ctx.beginPath(); ctx.rect(3940, dViewTop, 1080, dViewH); ctx.clip();
      const dPasses = dNeedScroll ? 2 : 1;
      for (let pass = 0; pass < dPasses; pass++) {
        const baseY = dViewTop - dScrollY + pass * dLoopH;
        for (let r = 0; r < dRows; r++) {
          const py = baseY + r * dCellH;
          if (py + 38 < dViewTop || py > dViewTop + dViewH) continue;
          for (let c = 0; c < dCols; c++) {
            const idx = r * dCols + c;
            if (idx >= reversed.length) break;
            const item = reversed[idx];
            const roundNo = drawn.length - idx;
            const isLatest = idx < curWinners.length;
            const px = dStartX + c * dCellW;

            ctx.fillStyle = isLatest ? "rgba(218, 146, 48, 0.30)" : "rgba(255, 255, 255, 0.05)";
            ctx.strokeStyle = isLatest ? "#ffe59e" : "rgba(246, 211, 139, 0.22)";
            ctx.lineWidth = isLatest ? 2 : 1;
            ctx.beginPath(); ctx.roundRect(px, py, 334, 38, 11); ctx.fill(); ctx.stroke();

            ctx.textAlign = "left";
            ctx.fillStyle = isLatest ? "#fff6d6" : "#fbe4a8";
            ctx.font = '700 16px "PingFang SC", sans-serif';
            ctx.fillText(`#${roundNo} ${item.name}`, px + 14, py + 24.5);

            if (item.giver) {
              ctx.textAlign = "right";
              ctx.fillStyle = "rgba(240, 246, 255, 0.78)";
              ctx.font = '400 13px "PingFang SC", sans-serif';
              ctx.fillText(`🎁 ${item.giver}`, px + 320, py + 24);
            }
          }
        }
      }
      ctx.restore();
    }

    ctx.restore();
  }

  function drawCalibrationOverlay(ctx, syncedMs, sliceIndex, syncStatus) {
    const beamX = (((syncedMs * 0.001) % 4.0) / 4.0) * WORLD_W;
    ctx.save();
    const bg = ctx.createLinearGradient(beamX - 40, 0, beamX + 40, 0);
    bg.addColorStop(0, "rgba(0, 255, 208, 0)"); bg.addColorStop(0.5, "rgba(0, 255, 208, 0.92)"); bg.addColorStop(1, "rgba(0, 255, 208, 0)");
    ctx.fillStyle = bg; ctx.fillRect(beamX - 40, 0, 80, WORLD_H);
    ctx.fillStyle = "#ffffff"; ctx.fillRect(beamX - 2, 0, 4, WORLD_H);

    const d = new Date(syncedMs);
    const ts = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}.${String(Math.floor(d.getMilliseconds() / 10)).padStart(2, "0")}`;
    const startSlice = sliceIndex === -1 ? 0 : sliceIndex, endSlice = sliceIndex === -1 ? 3 : sliceIndex;
    for (let s = startSlice; s <= endSlice; s++) {
      const cx = s * SLICE_W + SLICE_W / 2;
      ctx.fillStyle = "rgba(4, 12, 24, 0.84)"; ctx.strokeStyle = "#00ffd0"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(cx - 210, 88, 420, 114, 14); ctx.fill(); ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = "#00ffd0"; ctx.font = '700 20px "PingFang SC", sans-serif'; ctx.fillText(`校准模式 · 第 ${s + 1} / 4 屏`, cx, 122);
      ctx.fillStyle = "#ffffff"; ctx.font = '700 34px ui-monospace, SFMono-Regular, monospace'; ctx.fillText(ts, cx, 162);
      ctx.fillStyle = "rgba(210, 245, 240, 0.85)"; ctx.font = '400 13px "PingFang SC", sans-serif'; ctx.fillText(syncStatus, cx, 188);
    }
    ctx.restore();
  }

  const SCENES = ["express", "manor", "cosmos", "workshop", "fireworks"];
  const SCENE_NAMES = {
    auto: "五幕自动轮播",
    express: "第 1 幕 · 极光圣诞特快",
    manor: "第 2 幕 · 暖冬壁炉庄园",
    cosmos: "第 3 幕 · 冰雪星河粒子",
    workshop: "第 4 幕 · 奇幻礼物工坊",
    fireworks: "第 5 幕 · 烟花祈福星海"
  };

  window.XmasPanoScenes = window.XmasPanoScenes || {};
  window.XmasPanoCore = {
    WORLD_W, SLICE_W, WORLD_H, mulberry32, lerp, clamp01, rgbStr,
    drawStar, loadLogo, drawLogoFitted, logoState, drawPolaroidPhoto,
    drawTopGarland, drawBrandCelebrationCard, SCENES, SCENE_NAMES
  };

  window.initPanoramaScreen = function (sliceIndex) {
    const cfg = window.XMAS_CONFIG || {};
    loadLogo(cfg.logoPath || "logo.png");

    const canvas = document.getElementById("pano-canvas");
    const ctx = canvas.getContext("2d");
    const hintEl = document.getElementById("hud-hint");

    if (navigator.wakeLock && navigator.wakeLock.request) {
      navigator.wakeLock.request("screen").catch(() => {});
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") navigator.wakeLock.request("screen").catch(() => {});
      });
    }

    const storageKey = "xmas_pano_offset_ms";
    let manualOffsetMs = Number(localStorage.getItem(storageKey) || 0) || 0;
    let serverClockDeltaMs = 0;
    let lanSynced = false;
    let lastRttMs = 0;
    let lanUrl = "";
    let liveWishes = [];

    const params = new URLSearchParams(window.location.search);
    let runtime = {
      sceneMode: SCENES.includes(params.get("scene")) ? params.get("scene") : "auto",
      dayPhase: params.get("time") || cfg.dayPhase || "auto",
      brightness: cfg.brightnessMode === "bright" ? "bright" : "office",
      rotateSec: 65,
      calibrate: false,
      showQr: false,
      fireworkTriggerMs: 0,
      customNotice: "",
      lottery: Object.assign(
        { enabled: false, noRepeat: true, status: "idle", allNames: [], drawn: [], currentWinner: "", giverName: "", rollStartMs: 0, revealMs: 0 },
        cfg.lottery || {}
      )
    };

    function applyBrightness() {
      document.body.classList.toggle("mode-bright", runtime.brightness === "bright");
      document.body.classList.toggle("mode-office", runtime.brightness !== "bright");
    }
    applyBrightness();

    let cw = 1280, ch = 720, dpr = 1;
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = window.innerWidth;
      ch = window.innerHeight;
      canvas.width = Math.floor(cw * dpr);
      canvas.height = Math.floor(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    // A paired display receives current show state over its data channel.
    window.receiveShowFrame = function (data, offset, rtt) {
      const state = data.state;
      if (!state) return;
      if (Number.isFinite(offset)) {
        serverClockDeltaMs = offset;
        lastRttMs = rtt;
        lanSynced = true;
      }
      lanUrl = data.lanUrl || "";
      liveWishes = Array.isArray(data.wishes) ? data.wishes : [];
      runtime.sceneMode = SCENES.includes(state.sceneMode) ? state.sceneMode : "auto";
      runtime.dayPhase = state.dayPhase || "auto";
      runtime.brightness = state.brightness || "office";
      runtime.rotateSec = Number(state.rotateSec) || 65;
      runtime.calibrate = Boolean(state.calibrate);
      runtime.showQr = Boolean(state.showQr && lanUrl);
      runtime.fireworkTriggerMs = Number(state.fireworkTriggerMs) || 0;
      runtime.customNotice = state.customNotice || "";
      runtime.lottery = state.lottery || { enabled: false };
      applyBrightness();
    };

    window.addEventListener("message", (ev) => {
      if (ev.origin !== location.origin || window.parent === window || ev.source !== window.parent) return;
      const m = ev.data;
      if (!m || typeof m !== "object") return;
      if (m.type === "setDayPhase") runtime.dayPhase = m.phase;
      if (m.type === "setSceneMode") runtime.sceneMode = m.scene;
      if (m.type === "setCalibrate") runtime.calibrate = Boolean(m.calibrate);
      if (m.type === "setShowQr") runtime.showQr = Boolean(m.showQr);
      if (m.type === "setBrightness") { runtime.brightness = m.brightness; applyBrightness(); }
      if (m.type === "triggerFirework") runtime.fireworkTriggerMs = Date.now() + serverClockDeltaMs + manualOffsetMs;
    });

    const phaseOrder = ["auto", "morning", "sunset", "night"];
    const phaseLabels = { auto: "自动昼夜", morning: "冬日晨曦", sunset: "金色黄昏", night: "极光星夜" };
    const sceneOrder = ["auto", "express", "manor", "cosmos", "workshop", "fireworks"];
    const inIframe = window.self !== window.top;
    let hideTimer = null;

    function updateHintText() {
      if (!hintEl) return;
      const syncLabel = lanSynced ? `主控同步(${Math.round(lastRttMs)}ms)` : `本机时钟(${manualOffsetMs}ms)`;
      if (window.showPaired) { hintEl.textContent = "第 " + (sliceIndex + 1) + " / 4 屏　·　已连接 Mac 主控　·　按 F 全屏"; return; }
      hintEl.innerHTML =
        `第 ${sliceIndex + 1}/4 屏 · ${SCENE_NAMES[runtime.sceneMode] || ""}（${phaseLabels[runtime.dayPhase]}）｜ <kbd>S</kbd> 切幕 · <kbd>D</kbd> 昼夜 · <kbd>W</kbd> 烟花 · <kbd>C</kbd> 校准 · <kbd>F</kbd> 全屏 · ${syncLabel}`;
    }

    function showHud() {
      if (inIframe) return;
      updateHintText();
      document.body.classList.remove("hide-cursor");
      if (hintEl) hintEl.classList.remove("hidden");
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        document.body.classList.add("hide-cursor");
        if (hintEl) hintEl.classList.add("hidden");
      }, 3800);
    }

    if (inIframe && hintEl) hintEl.style.display = "none";
    else { showHud(); window.addEventListener("mousemove", showHud); }

    window.addEventListener("dblclick", () => {
      if (inIframe) return;
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
    });

    window.addEventListener("keydown", (e) => {
      if (inIframe) return;
      const k = e.key.toLowerCase();
      if (window.showPaired && !["f","0","[","]"].includes(k)) return;
      if (k === "f") {
        if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
        else document.exitFullscreen?.().catch(() => {});
      } else if (k === "s") {
        runtime.sceneMode = sceneOrder[(sceneOrder.indexOf(runtime.sceneMode) + 1) % sceneOrder.length]; showHud();
      } else if (k === "d") {
        runtime.dayPhase = phaseOrder[(phaseOrder.indexOf(runtime.dayPhase) + 1) % phaseOrder.length]; showHud();
      } else if (k === "w") {
        runtime.fireworkTriggerMs = Date.now() + serverClockDeltaMs + manualOffsetMs; showHud();
      } else if (k === "c") {
        runtime.calibrate = !runtime.calibrate; showHud();
      } else if (k === "b") {
        runtime.brightness = runtime.brightness === "office" ? "bright" : "office"; applyBrightness(); showHud();
      } else if (k === "1" || k === "2" || k === "3" || k === "4") {
        window.location.href = `pano${k}.html`;
      } else if (k === "[") { manualOffsetMs -= 100; localStorage.setItem(storageKey, String(manualOffsetMs)); showHud(); }
      else if (k === "]") { manualOffsetMs += 100; localStorage.setItem(storageKey, String(manualOffsetMs)); showHud(); }
      else if (k === "0") { manualOffsetMs = 0; localStorage.setItem(storageKey, "0"); showHud(); }
    });

    function applyWorldTransform(targetCtx) {
      if (sliceIndex === -1) {
        targetCtx.scale(cw / WORLD_W, ch / WORLD_H);
      } else {
        targetCtx.scale(cw / SLICE_W, ch / WORLD_H);
        targetCtx.translate(-sliceIndex * SLICE_W, 0);
      }
    }

    function drawSceneInWorld(sceneKey, t, syncedMs) {
      const fn = window.XmasPanoScenes[sceneKey] || window.XmasPanoScenes.express;
      if (!fn) return;
      fn(ctx, t, { cfg, dayPhase: runtime.dayPhase, customNotice: runtime.customNotice, syncedMs });
    }

    let activeManualScene = runtime.sceneMode === "auto" ? "express" : runtime.sceneMode;
    let prevManualScene = null;
    let manualWipeStart = 0;

    function frame() {
      const syncedMs = Date.now() + serverClockDeltaMs + manualOffsetMs;
      const t = syncedMs * 0.001;

      ctx.save();
      applyWorldTransform(ctx);

      let wipeActive = false;
      let wipeX = 0;

      if (runtime.sceneMode === "auto") {
        const dur = Math.max(20, runtime.rotateSec || 65);
        const wipeDur = 2.6; // 2.6 秒金色星尘雪幕从屏 1 横扫到屏 4！
        const idx = Math.floor(t / dur) % SCENES.length;
        const nextIdx = (idx + 1) % SCENES.length;
        const inScene = t % dur;

        if (inScene > dur - wipeDur) {
          const p = clamp01((inScene - (dur - wipeDur)) / wipeDur);
          wipeX = -180 + (WORLD_W + 360) * p;
          wipeActive = true;

          // 右侧：旧幕
          ctx.save();
          ctx.beginPath(); ctx.rect(wipeX, 0, WORLD_W - wipeX + 300, WORLD_H); ctx.clip();
          drawSceneInWorld(SCENES[idx], t, syncedMs);
          ctx.restore();

          // 左侧：新幕
          ctx.save();
          ctx.beginPath(); ctx.rect(-300, 0, wipeX + 300, WORLD_H); ctx.clip();
          drawSceneInWorld(SCENES[nextIdx], t, syncedMs);
          ctx.restore();
        } else {
          drawSceneInWorld(SCENES[idx], t, syncedMs);
        }
        activeManualScene = SCENES[idx];
      } else {
        if (runtime.sceneMode !== activeManualScene) {
          prevManualScene = activeManualScene;
          activeManualScene = runtime.sceneMode;
          manualWipeStart = performance.now();
        }
        const p = (performance.now() - manualWipeStart) / 2000;
        if (prevManualScene && p < 1) {
          wipeX = -180 + (WORLD_W + 360) * clamp01(p);
          wipeActive = true;

          ctx.save();
          ctx.beginPath(); ctx.rect(wipeX, 0, WORLD_W - wipeX + 300, WORLD_H); ctx.clip();
          drawSceneInWorld(prevManualScene, t, syncedMs);
          ctx.restore();

          ctx.save();
          ctx.beginPath(); ctx.rect(-300, 0, wipeX + 300, WORLD_H); ctx.clip();
          drawSceneInWorld(activeManualScene, t, syncedMs);
          ctx.restore();
        } else {
          prevManualScene = null;
          drawSceneInWorld(activeManualScene, t, syncedMs);
        }
      }

      // 魔法星尘雪幕前沿
      if (wipeActive) drawMagicWipeFront(ctx, wipeX, t);

      // 圣诞交换礼物四屏联动抽签舞台（仅在开关开启时绘制）
      drawLotteryOverlay(ctx, syncedMs, runtime.lottery, cfg);

      // 全员手机扫码实时弹幕 & 专属天灯
      drawLiveWishes(ctx, syncedMs, liveWishes);

      // 屏 1 左下角真实扫码入口
      drawQrCorner(ctx, lanUrl, runtime.showQr && lanSynced);

      // 遥控一键 / 整点豪华全屏烟花秀
      drawGrandFireworks(ctx, syncedMs, runtime.fireworkTriggerMs);

      // 校准激光束
      if (runtime.calibrate) {
        const statusTxt = lanSynced
          ? `Mac 主控已对时 · 延迟 ${Math.round(lastRttMs)}ms · 时差修正 ${Math.round(serverClockDeltaMs)}ms`
          : `离线本机时钟模式 · 手动微调 ${manualOffsetMs}ms（按 [ / ] 调整）`;
        drawCalibrationOverlay(ctx, syncedMs, sliceIndex, statusTxt);
      }

      ctx.restore();
      window.showFrameAt = Date.now();
      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  };
})();
