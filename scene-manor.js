/**
 * 第 2 幕（高精细插画精修版）：暖冬圣诞庄园 · 全景室内长厅（5120 x 720）
 * 全面提升近景物件精细度：
 *   - 逐块错缝明暗石砖 + 放射状拱心石圆拱 + 锻铁柴火架 + 铁艺火钳架
 *   - 雕塑感贝塞尔尖角跃动火舌 + 炙红龟裂炭床 + 真实伪随机飘升火星（无排线感）
 *   - 64 片多层松叶立体花环（红金彩球、松果、暖光串灯、红丝绒大蝴蝶结飘带）
 *   - 精致糖霜姜饼屋（波浪雪檐、拐杖糖柱、彩豆装饰、拱门、迷你松树）
 *   - 铺满松枝红果串灯的壁炉台 + 黄铜滴蜡烛台 + 棉花糖热可可 + 北欧针织花纹圣诞袜
 */
(function () {
  const C = window.XmasPanoCore;
  const WORLD_W = C.WORLD_W;
  const WORLD_H = C.WORLD_H;
  const drawStar = C.drawStar;
  const rng = C.mulberry32(99881225);

  const winSnow = Array.from({ length: 120 }, () => ({
    x0: rng() * 980, y0: rng() * 520, r: 1 + rng() * 2.6, vy: 28 + rng() * 44, vx: 10 + rng() * 16, ph: rng() * 6.28
  }));

  const dust = Array.from({ length: 75 }, () => ({
    x0: rng() * WORLD_W, y0: rng() * WORLD_H, r: 12 + rng() * 38,
    vx: (rng() - 0.5) * 14, vy: -(4 + rng() * 10), ph: rng() * 6.28, a: 0.025 + rng() * 0.045
  }));

  // 预生成壁炉逐块石砖微色差（避免纯色死板）
  const brickTones = Array.from({ length: 120 }, () => ({
    l: Math.floor((rng() - 0.5) * 18),
    r: Math.floor((rng() - 0.5) * 10)
  }));

  // 预生成非均匀伪随机火星参数（彻底避免排成直线！）
  const sparkSeeds = Array.from({ length: 42 }, () => ({
    xNorm: (rng() - 0.5) * 0.85,
    dur: 1.3 + rng() * 2.1,
    ph: rng() * 20,
    drift: (rng() - 0.5) * 90,
    wobbleSp: 3 + rng() * 4.5,
    wobbleAmp: 8 + rng() * 18,
    r: 1.2 + rng() * 2.4
  }));

  // 预生成壁炉台垂坠松枝针叶
  const mantelNeedles = Array.from({ length: 180 }, () => ({
    u: rng(),
    ang: (rng() - 0.5) * 1.9 + Math.PI * 0.45,
    len: 12 + rng() * 18,
    col: rng() > 0.6 ? "#1d5c44" : rng() > 0.3 ? "#134231" : "#277355"
  }));

  const manorTreeOrns = Array.from({ length: 120 }, (_, i) => ({
    u: Math.pow(rng(), 0.72), off: rng() * 2 - 1,
    ball: i % 3 === 0,
    col: ["#ffe392", "#e8b34c", "#cf3735", "#fff5db", "#f07a5a"][i % 5],
    ph: rng() * 6.28, sp: 1.5 + rng() * 2.5
  }));

  const books = [];
  const bookCols = ["#6b2226", "#1f473a", "#785322", "#263654", "#4f263c", "#8f322c"];
  for (let row = 0; row < 4; row++) {
    let bx = 3920;
    while (bx < 5040) {
      const bw = 14 + Math.floor(rng() * 16);
      const bh = 58 + Math.floor(rng() * 24);
      books.push({ row, x: bx, w: bw, h: bh, col: bookCols[Math.floor(rng() * bookCols.length)] });
      bx += bw + 2 + Math.floor(rng() * 4);
    }
  }

  // ===== 精致雕花黄铜烛台 + 滴蜡蜡烛 =====
  function drawOrnateCandle(ctx, x, y, w, h, t, ph) {
    // 黄铜底座与托盘
    const brass = ctx.createLinearGradient(x - 18, y, x + 18, y);
    brass.addColorStop(0, "#7a541c"); brass.addColorStop(0.5, "#f0c872"); brass.addColorStop(1, "#6b4715");
    ctx.fillStyle = brass;
    ctx.beginPath(); ctx.roundRect(x - 16, y - 6, 32, 6, 3); ctx.fill();
    ctx.fillRect(x - 4, y - 16, 8, 10);
    ctx.beginPath(); ctx.ellipse(x, y - 16, 13, 4, 0, 0, Math.PI * 2); ctx.fill();

    // 柱形蜡烛 + 滴蜡造型
    const cy = y - 16;
    const g = ctx.createLinearGradient(x - w / 2, cy, x + w / 2, cy);
    g.addColorStop(0, "#cbb694"); g.addColorStop(0.42, "#fcf3e3"); g.addColorStop(1, "#9a8160");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.roundRect(x - w / 2, cy - h, w, h, 3); ctx.fill();

    // 融化的滴蜡泪痕
    ctx.fillStyle = "#fff9ed";
    ctx.beginPath();
    ctx.ellipse(x, cy - h + 1, w * 0.48, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.roundRect(x - w * 0.36, cy - h, 3.5, 14, 2);
    ctx.roundRect(x + w * 0.14, cy - h, 3, 9, 2);
    ctx.fill();

    // 烛芯与摇曳火苗
    ctx.strokeStyle = "#26160c"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x, cy - h); ctx.lineTo(x, cy - h - 7); ctx.stroke();

    const flick = Math.sin(t * 7.5 + ph) * 1.4 + Math.cos(t * 13 + ph) * 0.7;
    const fy = cy - h - 14;
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    const halo = ctx.createRadialGradient(x + flick * 0.4, fy, 1, x + flick * 0.4, fy, 48);
    halo.addColorStop(0, "rgba(255, 232, 158, 0.78)");
    halo.addColorStop(0.35, "rgba(255, 152, 58, 0.28)");
    halo.addColorStop(1, "rgba(255, 120, 40, 0)");
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(x + flick * 0.4, fy, 48, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.fillStyle = "#ffbc4d";
    ctx.beginPath(); ctx.moveTo(x, fy + 8); ctx.quadraticCurveTo(x - 6, fy + 1, x + flick * 0.5, fy - 11);
    ctx.quadraticCurveTo(x + 6, fy + 1, x, fy + 8); ctx.fill();
    ctx.fillStyle = "#fffbe4"; ctx.beginPath(); ctx.ellipse(x, fy + 2, 2.2, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  }

  // ===== 精致北欧 Fair Isle 针织圣诞袜 =====
  function drawKnitStocking(ctx, x, y, mainCol, patchCol, swing) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(swing);
    // 金色挂环
    ctx.strokeStyle = "#e6b858"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, -5, 6, 0, Math.PI * 2); ctx.stroke();

    // 袜身阴影 + 主体
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.45)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
    ctx.fillStyle = mainCol;
    ctx.beginPath();
    ctx.moveTo(-18, 4); ctx.lineTo(18, 4); ctx.lineTo(18, 56);
    ctx.quadraticCurveTo(18, 76, -2, 82); ctx.lineTo(-26, 86);
    ctx.quadraticCurveTo(-44, 86, -42, 68); ctx.quadraticCurveTo(-40, 54, -18, 54);
    ctx.closePath(); ctx.fill();
    ctx.restore();

    // 内部裁剪画针织锯齿纹、撞色脚后跟与脚尖
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-18, 4); ctx.lineTo(18, 4); ctx.lineTo(18, 56);
    ctx.quadraticCurveTo(18, 76, -2, 82); ctx.lineTo(-26, 86);
    ctx.quadraticCurveTo(-44, 86, -42, 68); ctx.quadraticCurveTo(-40, 54, -18, 54);
    ctx.closePath(); ctx.clip();

    // 脚跟与脚尖撞色补丁
    ctx.fillStyle = patchCol;
    ctx.beginPath(); ctx.arc(16, 62, 16, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-40, 72, 16, 0, Math.PI * 2); ctx.fill();

    // Fair Isle 针织暖白锯齿纹与雪花点
    ctx.strokeStyle = "rgba(255, 244, 218, 0.72)"; ctx.lineWidth = 2.2;
    [26, 44].forEach((zy) => {
      ctx.beginPath();
      for (let zx = -20; zx <= 20; zx += 8) {
        ctx.lineTo(zx, zy + ((zx / 8) % 2 === 0 ? -4 : 4));
      }
      ctx.stroke();
    });
    ctx.fillStyle = "rgba(255, 240, 200, 0.75)";
    for (let dx = -12; dx <= 12; dx += 8) {
      ctx.beginPath(); ctx.arc(dx, 35, 1.8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // 蓬松毛绒袜口（带立体明暗渐变）
    const cuffG = ctx.createLinearGradient(0, -4, 0, 18);
    cuffG.addColorStop(0, "#fffdf5"); cuffG.addColorStop(0.65, "#efe3cc"); cuffG.addColorStop(1, "#c9b595");
    ctx.fillStyle = cuffG;
    ctx.beginPath(); ctx.roundRect(-23, -3, 46, 19, 8); ctx.fill();

    // 袜口金色小铃铛与红浆果点缀
    ctx.fillStyle = "#f2c668"; ctx.beginPath(); ctx.arc(18, 16, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#cf3634"; ctx.beginPath(); ctx.arc(11, 14, 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // ===== 64 片多层立体圣诞花环（带彩球、松果、串灯、红丝绒大蝴蝶结） =====
  function drawRichWreath(ctx, cx, cy, R, t) {
    ctx.save();
    // 柔和底层投影
    ctx.strokeStyle = "rgba(0, 0, 0, 0.45)"; ctx.lineWidth = 34;
    ctx.beginPath(); ctx.arc(cx, cy + 4, R, 0, Math.PI * 2); ctx.stroke();

    // 暗绿基底环
    ctx.strokeStyle = "#0b281d"; ctx.lineWidth = 28;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();

    // 64 片错落松叶与冬青叶
    for (let i = 0; i < 64; i++) {
      const ang = (i / 64) * Math.PI * 2;
      const rad = R + (i % 2 === 0 ? -5 : 5);
      const lx = cx + Math.cos(ang) * rad, ly = cy + Math.sin(ang) * rad;
      ctx.save(); ctx.translate(lx, ly); ctx.rotate(ang + Math.PI / 2 + (i % 2 === 0 ? 0.38 : -0.38));
      ctx.fillStyle = i % 3 === 0 ? "#124231" : i % 3 === 1 ? "#1d5d46" : "#297859";
      ctx.beginPath(); ctx.ellipse(0, 0, 14, 4.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 6 颗松果 + 12 颗红金高光彩球 + 暖光小串灯
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + 0.15;
      const bx = cx + Math.cos(a) * R, by = cy + Math.sin(a) * R;
      if (i % 4 === 0) {
        // 松果
        ctx.fillStyle = "#6e4226";
        ctx.beginPath(); ctx.ellipse(bx, by, 7, 5, a, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#9c6842"; ctx.lineWidth = 1; ctx.stroke();
      } else if (i % 2 === 0) {
        // 红/金高光玻璃球
        const g = ctx.createRadialGradient(bx - 2, by - 2, 0.8, bx, by, 7.5);
        if (i % 4 === 2) { g.addColorStop(0, "#ffb8aa"); g.addColorStop(0.45, "#cf3533"); g.addColorStop(1, "#5c1114"); }
        else { g.addColorStop(0, "#fff8db"); g.addColorStop(0.45, "#ebb856"); g.addColorStop(1, "#785012"); }
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, 7, 0, Math.PI * 2); ctx.fill();
      } else {
        // 闪烁暖黄串灯
        const p = 0.5 + 0.5 * Math.sin(t * 2.8 + i);
        ctx.save(); ctx.globalCompositeOperation = "lighter";
        const lg = ctx.createRadialGradient(bx, by, 0.5, bx, by, 14);
        lg.addColorStop(0, `rgba(255, 248, 212, ${0.9 * p + 0.1})`); lg.addColorStop(1, "rgba(255, 190, 75, 0)");
        ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(bx, by, 14, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    // 顶部红丝绒大蝴蝶结 + 金边垂带
    const by = cy - R + 2;
    ctx.fillStyle = "#b82828";
    ctx.beginPath();
    ctx.moveTo(cx, by + 6); ctx.lineTo(cx - 26, by + 40); ctx.lineTo(cx - 12, by + 44); ctx.lineTo(cx, by + 16);
    ctx.lineTo(cx + 12, by + 44); ctx.lineTo(cx + 26, by + 40); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#d43533";
    ctx.beginPath();
    ctx.ellipse(cx - 20, by, 21, 11, -0.25, 0, Math.PI * 2);
    ctx.ellipse(cx + 20, by, 21, 11, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(246, 211, 139, 0.55)"; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = "#e64642"; ctx.beginPath(); ctx.arc(cx, by + 1, 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // ===== 精致糖霜姜饼屋（波浪雪檐、拐杖糖柱、彩豆、拱门与迷你松树） =====
  function drawGingerbreadHouse(ctx, cx, baseY, t) {
    ctx.save();
    ctx.translate(cx, baseY);

    // 两侧迷你糖霜圣诞树
    [-58, 58].forEach((tx) => {
      for (let i = 2; i >= 0; i--) {
        const y1 = -44 + i * 12, y2 = y1 + 20, hw = 8 + i * 5;
        ctx.fillStyle = i % 2 === 0 ? "#1b6147" : "#134734";
        ctx.beginPath(); ctx.moveTo(tx, y1); ctx.lineTo(tx - hw, y2); ctx.lineTo(tx + hw, y2); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = "#ffe59e"; ctx.beginPath(); ctx.arc(tx, -46, 3, 0, Math.PI * 2); ctx.fill();
    });

    // 小烟囱
    ctx.fillStyle = "#7a4420"; ctx.fillRect(22, -74, 12, 26);
    ctx.fillStyle = "#fff8ec"; ctx.beginPath(); ctx.roundRect(20, -76, 16, 6, 3); ctx.fill();

    // 饼干墙体（带烤焦渐变质感）
    const wg = ctx.createLinearGradient(-44, -48, 44, 0);
    wg.addColorStop(0, "#a36332"); wg.addColorStop(0.5, "#8a4e24"); wg.addColorStop(1, "#6e3b18");
    ctx.fillStyle = wg; ctx.beginPath(); ctx.roundRect(-44, -48, 88, 48, 3); ctx.fill();

    // 两侧红白条纹拐杖糖门柱
    [-42, 36].forEach((px) => {
      ctx.fillStyle = "#fff8ec"; ctx.fillRect(px, -46, 6, 46);
      ctx.fillStyle = "#d13634";
      for (let sy = -44; sy < -2; sy += 10) ctx.fillRect(px, sy, 6, 4);
    });

    // 温暖圆拱门 + 两扇糖霜框发光小窗
    const fl = 0.88 + 0.12 * Math.sin(t * 3.2);
    ctx.fillStyle = `rgba(255, 218, 130, ${fl})`;
    ctx.beginPath(); ctx.roundRect(-10, -28, 20, 28, [10, 10, 0, 0]); ctx.fill();
    ctx.strokeStyle = "#fff8ec"; ctx.lineWidth = 2.5; ctx.stroke();

    [-28, 16].forEach((wx) => {
      ctx.fillStyle = `rgba(255, 224, 142, ${fl})`;
      ctx.fillRect(wx, -34, 12, 12);
      ctx.strokeStyle = "#fff8ec"; ctx.lineWidth = 1.8; ctx.strokeRect(wx, -34, 12, 12);
    });

    // 屋顶 + 波浪糖霜雪檐 + 彩色糖豆装饰
    ctx.fillStyle = "#703c1b";
    ctx.beginPath(); ctx.moveTo(-54, -44); ctx.lineTo(0, -86); ctx.lineTo(54, -44); ctx.closePath(); ctx.fill();

    ctx.strokeStyle = "#fff9ef"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-52, -45); ctx.lineTo(0, -86); ctx.lineTo(52, -45); ctx.stroke();

    // 屋檐波浪白糖霜珠
    ctx.fillStyle = "#fff9ef";
    for (let dx = -46; dx <= 46; dx += 11.5) {
      ctx.beginPath(); ctx.arc(dx, -44, 4.5, 0, Math.PI * 2); ctx.fill();
    }
    // 屋顶彩色糖豆
    const candies = [[-22, -56, "#e04440"], [-8, -68, "#44c288"], [8, -68, "#ffd466"], [22, -56, "#e04440"], [0, -56, "#ffd466"]];
    candies.forEach(([cx2, cy2, col]) => {
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx2, cy2, 3.6, 0, Math.PI * 2); ctx.fill();
    });

    ctx.restore();
  }

  function drawGift(ctx, x, y, gw, gh, body, rib, hasLogo) {
    ctx.fillStyle = "rgba(0,0,0,0.28)"; ctx.beginPath(); ctx.ellipse(x, y + 2, gw * 0.56, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = body; ctx.fillRect(x - gw / 2, y - gh, gw, gh);
    ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.fillRect(x, y - gh, gw / 2, gh);
    ctx.fillStyle = body; ctx.fillRect(x - gw / 2 - 3, y - gh - 7, gw + 6, 9);
    ctx.fillStyle = rib; ctx.fillRect(x - 4, y - gh - 7, 8, gh + 7); ctx.fillRect(x - gw / 2, y - gh * 0.52, gw, 6);
    ctx.strokeStyle = rib; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.ellipse(x - 9, y - gh - 12, 9, 5, -0.35, 0, Math.PI * 2); ctx.ellipse(x + 9, y - gh - 12, 9, 5, 0.35, 0, Math.PI * 2); ctx.stroke();
    if (hasLogo) {
      ctx.fillStyle = "rgba(255,252,245,0.95)"; ctx.beginPath(); ctx.roundRect(x - 24, y - gh * 0.68, 48, 24, 4); ctx.fill();
      C.drawLogoFitted(ctx, x, y - gh * 0.68 + 12, 18);
    }
  }

  window.XmasPanoScenes.manor = function (ctx, t, opts) {
    const cfg = opts.cfg || {};
    const firePulse = 0.86 + 0.14 * Math.sin(t * 4.8) * Math.cos(t * 2.9);

    // 1. 温暖胡桃木庄园长厅墙面
    const wall = ctx.createRadialGradient(1920, 510, 60, 1920, 420, 2600);
    wall.addColorStop(0, `rgba(104, 48, 24, ${0.98 * firePulse})`);
    wall.addColorStop(0.32, "#2f1b18");
    wall.addColorStop(0.68, "#1e161a");
    wall.addColorStop(1, "#141118");
    ctx.fillStyle = wall; ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    // 精致欧式护墙板双层线框
    ctx.strokeStyle = "rgba(255, 206, 148, 0.065)"; ctx.lineWidth = 2;
    for (let x = 40; x < WORLD_W; x += 180) {
      ctx.strokeRect(x, 120, 148, 450);
      ctx.strokeRect(x + 10, 130, 128, 430);
    }

    // 暖木地板与踢脚线
    const floorGrad = ctx.createLinearGradient(0, 605, 0, WORLD_H);
    floorGrad.addColorStop(0, "#2b1912"); floorGrad.addColorStop(0.5, "#1d110d"); floorGrad.addColorStop(1, "#0f0908");
    ctx.fillStyle = floorGrad; ctx.fillRect(0, 605, WORLD_W, WORLD_H - 605);
    ctx.fillStyle = "#3a2218"; ctx.fillRect(0, 594, WORLD_W, 14);
    ctx.fillStyle = "rgba(255, 214, 152, 0.18)"; ctx.fillRect(0, 594, WORLD_W, 2);

    // 暖红波斯提花圣诞绒地毯（双层金线滚边 + 暗纹菱形图腾）
    const rugGrad = ctx.createLinearGradient(1520, 632, 3540, 632);
    rugGrad.addColorStop(0, "#59181d"); rugGrad.addColorStop(0.5, "#7d2226"); rugGrad.addColorStop(1, "#59181d");
    ctx.fillStyle = rugGrad;
    ctx.beginPath(); ctx.moveTo(1560, 634); ctx.lineTo(3500, 634); ctx.lineTo(3640, 720); ctx.lineTo(1420, 720); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(242, 198, 114, 0.52)"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(1572, 642); ctx.lineTo(3488, 642); ctx.stroke();
    ctx.strokeStyle = "rgba(242, 198, 114, 0.28)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(1560, 650); ctx.lineTo(3500, 650); ctx.stroke();
    // 细腻金色菱形提花暗纹
    ctx.strokeStyle = "rgba(246, 206, 126, 0.16)"; ctx.lineWidth = 1.4;
    for (let rx = 1640; rx <= 3420; rx += 95) {
      ctx.beginPath();
      ctx.moveTo(rx, 662); ctx.lineTo(rx + 26, 682); ctx.lineTo(rx, 702); ctx.lineTo(rx - 26, 682);
      ctx.closePath(); ctx.stroke();
    }

    // ================= 屏 1：巨型雪夜落地拱窗 + 红丝绒窗帘 =================
    const wx = 175, wy = 115, ww = 930, wh = 445;
    ctx.save();
    ctx.beginPath(); ctx.roundRect(wx, wy, ww, wh, [180, 180, 8, 8]); ctx.clip();
    const outSky = ctx.createLinearGradient(0, wy, 0, wy + wh);
    outSky.addColorStop(0, "#050d1e"); outSky.addColorStop(0.65, "#11284a"); outSky.addColorStop(1, "#1b385c");
    ctx.fillStyle = outSky; ctx.fillRect(wx, wy, ww, wh);
    const mh = ctx.createRadialGradient(wx + 720, wy + 110, 10, wx + 720, wy + 110, 140);
    mh.addColorStop(0, "rgba(255, 245, 214, 0.42)"); mh.addColorStop(1, "rgba(200, 224, 255, 0)");
    ctx.fillStyle = mh; ctx.beginPath(); ctx.arc(wx + 720, wy + 110, 140, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff8df"; ctx.beginPath(); ctx.arc(wx + 720, wy + 110, 32, 0, Math.PI * 2); ctx.fill();

    const slLocal = ((t % 15) + 15) % 15;
    if (slLocal < 6.5) {
      const sp = slLocal / 6.5, sx = wx - 50 + (ww + 110) * sp, sy = wy + 145 - Math.sin(sp * Math.PI) * 58;
      for (let i = 1; i <= 14; i++) {
        ctx.fillStyle = `rgba(255, 232, 156, ${(1 - i / 15) * 0.75})`;
        ctx.beginPath(); ctx.arc(sx - i * 8, sy + Math.sin(t * 7 + i) * 3, 2.2 * (1 - i / 16), 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "#0e1726"; ctx.fillRect(sx - 18, sy - 6, 22, 8);
      ctx.beginPath(); ctx.arc(sx + 16, sy - 2, 4, 0, Math.PI * 2); ctx.arc(sx + 30, sy - 3, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ff5a5a"; ctx.beginPath(); ctx.arc(sx + 35, sy - 3, 2.2, 0, Math.PI * 2); ctx.fill();
    }

    ctx.fillStyle = "#0a1c2e";
    for (let i = 0; i < 14; i++) {
      const px = wx + 40 + i * 68, ph = 110 + (i % 3) * 38;
      ctx.beginPath(); ctx.moveTo(px, wy + wh - ph); ctx.lineTo(px - 34, wy + wh); ctx.lineTo(px + 34, wy + wh); ctx.fill();
    }
    winSnow.forEach((s) => {
      const sx = wx + (((s.x0 + t * s.vx + Math.sin(t + s.ph) * 14) % ww) + ww) % ww;
      const sy = wy + (((s.y0 + t * s.vy) % wh) + wh) % wh;
      ctx.fillStyle = "rgba(240, 248, 255, 0.78)";
      ctx.beginPath(); ctx.arc(sx, sy, s.r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();

    ctx.strokeStyle = "#3a2319"; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.roundRect(wx, wy, ww, wh, [180, 180, 8, 8]); ctx.stroke();
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(wx + ww / 3, wy + 16); ctx.lineTo(wx + ww / 3, wy + wh);
    ctx.moveTo(wx + (ww * 2) / 3, wy + 16); ctx.lineTo(wx + (ww * 2) / 3, wy + wh);
    ctx.moveTo(wx, wy + wh * 0.48); ctx.lineTo(wx + ww, wy + wh * 0.48);
    ctx.stroke();

    [{ sx: wx - 35, dir: 1 }, { sx: wx + ww + 35, dir: -1 }].forEach((c) => {
      const cg = ctx.createLinearGradient(c.sx, wy, c.sx + c.dir * 130, wy);
      cg.addColorStop(0, "#691418"); cg.addColorStop(0.5, "#9c2227"); cg.addColorStop(1, "#4f0f13");
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(c.sx, wy - 10); ctx.lineTo(c.sx + c.dir * 135, wy - 10);
      ctx.quadraticCurveTo(c.sx + c.dir * 75, wy + wh * 0.55, c.sx + c.dir * 115, wy + wh + 46);
      ctx.lineTo(c.sx, wy + wh + 46); ctx.closePath(); ctx.fill();
    });

    ctx.fillStyle = "#482a1d"; ctx.fillRect(wx - 24, wy + wh, ww + 48, 22);
    drawOrnateCandle(ctx, wx + 220, wy + wh, 18, 52, t, 0.5);
    drawOrnateCandle(ctx, wx + 262, wy + wh, 16, 38, t, 1.9);
    drawOrnateCandle(ctx, wx + ww - 220, wy + wh, 18, 50, t, 3.2);
    drawRichWreath(ctx, wx + ww / 2, wy + wh * 0.42, 54, t);

    // ================= 屏 2：高精细立体石砌大壁炉 =================
    const fcx = 1920, mantelY = 262, hearthW = 730, hearthH = 344;
    const hLeft = fcx - hearthW / 2, hTop = mantelY + 28;

    // 壁炉左右两侧复古黄铜壁灯（置于护墙板中轴，与壁炉台烛台错落呼应）
    [fcx - 495, fcx + 495].forEach((lx) => {
      const lg = ctx.createRadialGradient(lx, 206, 8, lx, 206, 155);
      lg.addColorStop(0, "rgba(255, 224, 148, 0.42)"); lg.addColorStop(1, "rgba(255, 170, 70, 0)");
      ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(lx, 206, 155, 0, Math.PI * 2); ctx.fill();
      // 黄铜底座背板与支架
      ctx.fillStyle = "#9c6d2c"; ctx.beginPath(); ctx.ellipse(lx, 240, 8, 15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#c99748"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(lx, 234); ctx.lineTo(lx, 212); ctx.stroke();
      // 暖米白百褶灯罩
      const sg = ctx.createLinearGradient(lx, 184, lx, 216);
      sg.addColorStop(0, "#fff8df"); sg.addColorStop(1, "#e8c47a");
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.moveTo(lx - 11, 184); ctx.lineTo(lx + 11, 184); ctx.lineTo(lx + 17, 214); ctx.lineTo(lx - 17, 214); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#b58235"; ctx.lineWidth = 1.4; ctx.stroke();
    });

    // 烟囱石砌壁面（带细腻砖石分缝）+ 高精细立体花环
    const chimGrad = ctx.createLinearGradient(fcx - 250, 0, fcx + 250, 0);
    chimGrad.addColorStop(0, "#241917"); chimGrad.addColorStop(0.5, "#332420"); chimGrad.addColorStop(1, "#211716");
    ctx.fillStyle = chimGrad; ctx.fillRect(fcx - 250, 0, 500, mantelY);
    ctx.strokeStyle = "rgba(12, 8, 8, 0.48)"; ctx.lineWidth = 2;
    for (let y = 38; y < mantelY; y += 38) {
      ctx.beginPath(); ctx.moveTo(fcx - 250, y); ctx.lineTo(fcx + 250, y); ctx.stroke();
    }
    ctx.strokeStyle = "rgba(246, 206, 132, 0.14)"; ctx.lineWidth = 2;
    ctx.strokeRect(fcx - 250, 0, 500, mantelY);

    drawRichWreath(ctx, fcx, 148, 62, t);

    // 逐块明暗立体石砖壁炉底座（8 行 × 9 列错缝砌筑！）
    ctx.fillStyle = "#181110";
    ctx.beginPath(); ctx.roundRect(hLeft, hTop, hearthW, hearthH, 8); ctx.fill();

    const bRows = 8, bCols = 9, bH = hearthH / bRows, bW = hearthW / bCols;
    let bIdx = 0;
    for (let r = 0; r < bRows; r++) {
      const offset = (r % 2) * (bW * 0.5);
      for (let c = -1; c <= bCols; c++) {
        const bx = hLeft + c * bW + offset;
        const by = hTop + r * bH;
        const x1 = Math.max(hLeft + 2, bx + 2);
        const x2 = Math.min(hLeft + hearthW - 2, bx + bW - 2);
        if (x2 - x1 < 8) continue;
        const tone = brickTones[bIdx++ % brickTones.length];
        const cr = 54 + tone.l + tone.r, cg = 38 + tone.l, cb = 33 + tone.l;
        ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
        ctx.beginPath(); ctx.roundRect(x1, by + 2, x2 - x1, bH - 4, 3); ctx.fill();
        // 石砖顶部受火光微亮棱边
        ctx.fillStyle = "rgba(255, 208, 152, 0.12)";
        ctx.fillRect(x1 + 2, by + 2.5, x2 - x1 - 4, 2);
      }
    }

    // 炉膛圆拱 + 放射状拱心石描边 + 真实雕塑感火焰
    const boxW = hearthW * 0.63, boxH = hearthH * 0.79, boxLeft = fcx - boxW / 2, boxBot = hTop + hearthH - 8, boxTop = boxBot - boxH;
    // 外圈拱心石边框
    ctx.strokeStyle = "#4d3830"; ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(boxLeft - 4, boxBot); ctx.lineTo(boxLeft - 4, boxTop + 82);
    ctx.quadraticCurveTo(fcx, boxTop - 26, boxLeft + boxW + 4, boxTop + 82);
    ctx.lineTo(boxLeft + boxW + 4, boxBot); ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(boxLeft, boxBot); ctx.lineTo(boxLeft, boxTop + 80);
    ctx.quadraticCurveTo(fcx, boxTop - 22, boxLeft + boxW, boxTop + 80);
    ctx.lineTo(boxLeft + boxW, boxBot); ctx.closePath();
    const innerG = ctx.createRadialGradient(fcx, boxBot - 55, 14, fcx, boxBot - 78, boxW * 0.72);
    innerG.addColorStop(0, `rgba(210, 74, 18, ${0.88 * firePulse})`);
    innerG.addColorStop(0.55, "rgba(48, 18, 12, 0.96)"); innerG.addColorStop(1, "#0d0808");
    ctx.fillStyle = innerG; ctx.fill(); ctx.clip();

    // 炙红龟裂炭火底床
    const coalG = ctx.createRadialGradient(fcx, boxBot - 10, 10, fcx, boxBot - 10, boxW * 0.48);
    coalG.addColorStop(0, `rgba(255, 162, 42, ${0.95 * firePulse})`);
    coalG.addColorStop(0.55, `rgba(205, 52, 12, ${0.75 * firePulse})`);
    coalG.addColorStop(1, "rgba(30, 8, 4, 0)");
    ctx.fillStyle = coalG; ctx.fillRect(boxLeft, boxBot - 48, boxW, 50);

    // 交叉燃烧原木（带炙热红裂纹）
    [
      { x: fcx - 44, y: boxBot - 24, a: 0.16, len: 210 },
      { x: fcx + 44, y: boxBot - 26, a: -0.19, len: 204 },
      { x: fcx, y: boxBot - 15, a: 0.02, len: 235 }
    ].forEach((lg) => {
      ctx.save(); ctx.translate(lg.x, lg.y); ctx.rotate(lg.a);
      ctx.fillStyle = "#26130c"; ctx.beginPath(); ctx.roundRect(-lg.len / 2, -13, lg.len, 26, 8); ctx.fill();
      ctx.strokeStyle = `rgba(255, 132, 32, ${0.55 + 0.35 * Math.sin(t * 3 + lg.x)})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-lg.len * 0.25, 2); ctx.lineTo(lg.len * 0.2, -2); ctx.stroke();
      ctx.restore();
    });

    // 雕塑感多层贝塞尔尖角火舌（告别模糊圆球！）
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    const tongues = [
      { dx: -78, w: 46, h: 125, sp: 5.2, ph: 0.2 },
      { dx: -36, w: 54, h: 165, sp: 4.5, ph: 1.4 },
      { dx: 0,   w: 62, h: 192, sp: 4.1, ph: 2.3 },
      { dx: 40,  w: 52, h: 158, sp: 4.9, ph: 3.6 },
      { dx: 80,  w: 44, h: 118, sp: 5.6, ph: 4.8 }
    ];
    tongues.forEach((tg) => {
      const sway = Math.sin(t * tg.sp + tg.ph) * 18 + Math.cos(t * tg.sp * 1.7 + tg.ph) * 8;
      const fh = tg.h * (0.86 + 0.16 * Math.sin(t * tg.sp * 0.9 + tg.ph));
      const bx = fcx + tg.dx, by = boxBot - 22;

      // 外焰橘红
      const fg1 = ctx.createLinearGradient(bx, by, bx + sway, by - fh);
      fg1.addColorStop(0, "rgba(255, 118, 22, 0.85)");
      fg1.addColorStop(0.55, "rgba(245, 76, 16, 0.55)");
      fg1.addColorStop(1, "rgba(180, 28, 6, 0)");
      ctx.fillStyle = fg1;
      ctx.beginPath();
      ctx.moveTo(bx - tg.w, by);
      ctx.bezierCurveTo(bx - tg.w * 0.9, by - fh * 0.45, bx + sway * 0.4 - tg.w * 0.25, by - fh * 0.78, bx + sway, by - fh);
      ctx.bezierCurveTo(bx + sway * 0.4 + tg.w * 0.25, by - fh * 0.78, bx + tg.w * 0.9, by - fh * 0.45, bx + tg.w, by);
      ctx.closePath(); ctx.fill();

      // 内焰明黄 + 白芯
      const fg2 = ctx.createLinearGradient(bx, by, bx + sway * 0.6, by - fh * 0.68);
      fg2.addColorStop(0, "rgba(255, 252, 212, 0.92)");
      fg2.addColorStop(0.55, "rgba(255, 204, 68, 0.65)");
      fg2.addColorStop(1, "rgba(255, 130, 24, 0)");
      ctx.fillStyle = fg2;
      ctx.beginPath();
      ctx.moveTo(bx - tg.w * 0.56, by);
      ctx.bezierCurveTo(bx - tg.w * 0.45, by - fh * 0.35, bx + sway * 0.3, by - fh * 0.52, bx + sway * 0.65, by - fh * 0.68);
      ctx.bezierCurveTo(bx + sway * 0.3 + tg.w * 0.12, by - fh * 0.52, bx + tg.w * 0.45, by - fh * 0.35, bx + tg.w * 0.56, by);
      ctx.closePath(); ctx.fill();
    });

    // 真实伪随机飘升火星（无任何斜排线！）
    sparkSeeds.forEach((sp) => {
      const p = (((t / sp.dur) + sp.ph) % 1 + 1) % 1;
      const sx = fcx + sp.xNorm * (boxW * 0.38) + sp.drift * p + Math.sin(t * sp.wobbleSp + sp.ph) * sp.wobbleAmp;
      const sy = boxBot - 24 - p * (boxH * 0.94);
      const a = (1 - p) * (p < 0.1 ? p / 0.1 : 1) * 0.92;
      ctx.fillStyle = `rgba(255, 228, 136, ${a})`;
      ctx.beginPath(); ctx.arc(sx, sy, sp.r * (1 - p * 0.4), 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();

    // 锻铁护火柴火架（Andirons）
    ctx.strokeStyle = "#161111"; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(boxLeft + 26, boxBot - 10); ctx.lineTo(boxLeft + boxW - 26, boxBot - 10);
    for (let gx = boxLeft + 56; gx < boxLeft + boxW - 40; gx += 48) {
      ctx.moveTo(gx, boxBot - 10); ctx.lineTo(gx, boxBot - 32);
    }
    ctx.stroke();
    ctx.restore(); // 结束炉膛裁剪

    // 胡桃木壁炉台 + 整条铺满松枝、红果、暖光串灯！
    const mw = hearthW * 1.15, mLeft = fcx - mw / 2;
    const woodG = ctx.createLinearGradient(0, mantelY, 0, mantelY + 32);
    woodG.addColorStop(0, "#5c3928"); woodG.addColorStop(0.55, "#382016"); woodG.addColorStop(1, "#1e0f0a");
    ctx.fillStyle = woodG; ctx.beginPath(); ctx.roundRect(mLeft, mantelY, mw, 32, 6); ctx.fill();
    ctx.fillStyle = "rgba(255, 218, 158, 0.24)"; ctx.fillRect(mLeft + 8, mantelY + 1, mw - 16, 2);

    // 铺满整条壁炉台的浓密松枝
    mantelNeedles.forEach((n) => {
      const nx = mLeft + 18 + n.u * (mw - 36);
      const ny = mantelY + 2 + Math.sin(n.u * Math.PI * 4) * 4;
      ctx.strokeStyle = n.col; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(nx, ny); ctx.lineTo(nx + Math.cos(n.ang) * n.len, ny + Math.sin(n.ang) * n.len); ctx.stroke();
    });
    // 壁炉台松枝上的红浆果与暖光串灯
    for (let i = 0; i < 24; i++) {
      const lx = mLeft + 26 + (i / 23) * (mw - 52);
      const ly = mantelY + 6 + (i % 2) * 7;
      if (i % 3 === 0) {
        ctx.fillStyle = "#d13634"; ctx.beginPath(); ctx.arc(lx, ly, 3.2, 0, Math.PI * 2); ctx.fill();
      } else {
        const gl = 0.5 + 0.5 * Math.sin(t * 2.6 + i);
        ctx.save(); ctx.globalCompositeOperation = "lighter";
        const lg = ctx.createRadialGradient(lx, ly, 0.5, lx, ly, 14);
        lg.addColorStop(0, `rgba(255, 248, 210, ${0.9 * gl + 0.1})`); lg.addColorStop(1, "rgba(255, 190, 75, 0)");
        ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(lx, ly, 14, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    // 雕花黄铜滴蜡烛台 + 精致糖霜姜饼屋 + 冒热气热可可杯
    drawOrnateCandle(ctx, mLeft + 82, mantelY, 20, 62, t, 0.3);
    drawOrnateCandle(ctx, mLeft + 126, mantelY, 17, 44, t, 1.7);
    drawOrnateCandle(ctx, mLeft + mw - 126, mantelY, 17, 48, t, 2.8);
    drawOrnateCandle(ctx, mLeft + mw - 82, mantelY, 20, 60, t, 4.1);
    drawGingerbreadHouse(ctx, fcx, mantelY, t);

    // 热可可杯（带白棉花糖与热气）
    const mugX = fcx + 158, mugY = mantelY;
    ctx.fillStyle = "#b83230"; ctx.beginPath(); ctx.roundRect(mugX - 15, mugY - 26, 30, 26, 5); ctx.fill();
    ctx.strokeStyle = "#d94f4a"; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(mugX + 15, mugY - 13, 7, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
    ctx.fillStyle = "#fff8ee"; ctx.beginPath(); ctx.arc(mugX - 5, mugY - 26, 4, 0, Math.PI * 2); ctx.arc(mugX + 4, mugY - 27, 4.2, 0, Math.PI * 2); ctx.fill();
    for (let k = 0; k < 3; k++) {
      const a = ((t * 0.7 + k * 0.33) % 1);
      ctx.strokeStyle = `rgba(255, 246, 232, ${(1 - a) * 0.35})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(mugX + Math.sin(t * 3 + k) * 5, mugY - 34 - a * 34, 4 + a * 6, 0, Math.PI); ctx.stroke();
    }

    // 精致北欧针织圣诞袜（带花纹与铃铛）
    drawKnitStocking(ctx, mLeft + 92, mantelY + 32, "#b8302e", "#f0e2c6", Math.sin(t * 1.2) * 0.04);
    drawKnitStocking(ctx, mLeft + 172, mantelY + 32, "#1a5943", "#c93836", Math.sin(t * 1.2 + 1.3) * 0.045);
    drawKnitStocking(ctx, mLeft + mw - 98, mantelY + 32, "#b8302e", "#1a5943", Math.sin(t * 1.2 + 2.5) * 0.04);

    // 壁炉暖火在地板的漫射倒影
    ctx.save(); ctx.globalCompositeOperation = "screen";
    const floorGlow = ctx.createRadialGradient(fcx, 622, 16, fcx, 632, 440);
    floorGlow.addColorStop(0, `rgba(255, 145, 52, ${0.40 * firePulse})`); floorGlow.addColorStop(1, "rgba(255, 90, 20, 0)");
    ctx.fillStyle = floorGlow; ctx.fillRect(1400, 580, 1040, 140);
    ctx.restore();

    // 左下角精致藤编柴火篮（带交错编织纹与木纹年轮原木）
    ctx.save(); ctx.translate(1482, 624);
    ctx.fillStyle = "#5c3921";
    ctx.beginPath(); ctx.moveTo(-48, -46); ctx.lineTo(48, -46); ctx.lineTo(36, 0); ctx.lineTo(-36, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#8a5a36"; ctx.lineWidth = 2; ctx.stroke();
    // 编织纹横竖线条
    ctx.strokeStyle = "rgba(38, 20, 10, 0.55)"; ctx.lineWidth = 1.6;
    for (let wy = -38; wy <= -8; wy += 9) { ctx.beginPath(); ctx.moveTo(-42, wy); ctx.lineTo(42, wy); ctx.stroke(); }
    for (let wx2 = -28; wx2 <= 28; wx2 += 14) { ctx.beginPath(); ctx.moveTo(wx2, -45); ctx.lineTo(wx2 * 0.8, 0); ctx.stroke(); }
    // 年轮原木堆
    [[-22, -52], [0, -58], [22, -52], [-10, -48], [12, -48]].forEach(([lx, ly]) => {
      ctx.fillStyle = "#3b2114"; ctx.beginPath(); ctx.arc(lx, ly, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ad7c52"; ctx.beginPath(); ctx.arc(lx, ly, 8.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#6e4626"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(lx, ly, 4.5, 0, Math.PI * 2); ctx.stroke();
    });
    ctx.restore();

    // 壁炉右侧铁艺火钳火铲架（x = 2328, y = 622）
    ctx.save(); ctx.translate(2328, 622);
    ctx.fillStyle = "#1c1818"; ctx.beginPath(); ctx.ellipse(0, 0, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#2b2424"; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -112); ctx.stroke();
    ctx.strokeStyle = "#c99b49"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, -118, 7, 0, Math.PI * 2); ctx.stroke();
    [-9, 9].forEach((tx2) => {
      ctx.strokeStyle = "#262020"; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(tx2, -106); ctx.lineTo(tx2, -14); ctx.stroke();
    });
    ctx.restore();

    C.drawPolaroidPhoto(ctx, 2465, 285, t, 195);

    // ================= 屏 3：顶天立地金红奢华圣诞树 + 礼盒山 + 摇摆木马 + 打盹小橘猫 =================
    const tx = 3180, tTop = 104, tBase = 576, tH = tBase - tTop, tHW = 195;
    const tHalo = ctx.createRadialGradient(tx, 340, 20, tx, 340, 320);
    tHalo.addColorStop(0, "rgba(255, 206, 114, 0.25)"); tHalo.addColorStop(1, "rgba(255, 160, 70, 0)");
    ctx.fillStyle = tHalo; ctx.beginPath(); ctx.arc(tx, 340, 320, 0, Math.PI * 2); ctx.fill();

    for (let i = 6; i >= 0; i--) {
      const y1 = tTop + tH * (i / 7) * 0.78, y2 = tTop + tH * (0.22 + ((i + 1) / 7) * 0.78);
      const hw = tHW * (0.22 + ((i + 1) / 7) * 0.8);
      const tg = ctx.createLinearGradient(tx - hw, y1, tx + hw, y2);
      tg.addColorStop(0, "#0e3126"); tg.addColorStop(0.5, "#19503d"); tg.addColorStop(1, "#092019");
      ctx.fillStyle = tg;
      ctx.beginPath(); ctx.moveTo(tx, y1);
      ctx.quadraticCurveTo(tx - hw * 0.55, (y1 + y2) * 0.55, tx - hw, y2);
      for (let s = 1; s <= 6; s++) {
        const sx = tx - hw + (s / 6) * (hw * 2);
        ctx.quadraticCurveTo(sx - hw / 6, y2 + 10, sx, y2);
      }
      ctx.quadraticCurveTo(tx + hw * 0.55, (y1 + y2) * 0.55, tx, y1); ctx.closePath(); ctx.fill();
    }

    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i <= 125; i++) {
      const u = i / 125, ang = u * 5.8 * Math.PI * 2 + t * 0.45;
      if (Math.cos(ang) < -0.1) continue;
      const px = tx + Math.sin(ang) * tHW * (0.05 + u * 0.94), py = tTop + u * tH;
      const sh = 0.5 + 0.5 * Math.sin(t * 3 + i * 0.22);
      const g = ctx.createRadialGradient(px, py, 0.3, px, py, 10 + sh * 6);
      g.addColorStop(0, `rgba(255, 244, 206, ${0.88 * sh})`); g.addColorStop(1, "rgba(255, 190, 80, 0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, 10 + sh * 6, 0, Math.PI * 2); ctx.fill();
    }
    manorTreeOrns.forEach((o) => {
      const ox = tx + o.off * tHW * (0.08 + o.u * 0.84), oy = tTop + o.u * tH;
      const p = 0.45 + 0.55 * Math.sin(t * o.sp + o.ph);
      const r = o.ball ? 8 : 9 + p * 5;
      const g = ctx.createRadialGradient(ox, oy, 0.5, ox, oy, r);
      g.addColorStop(0, o.col); g.addColorStop(1, "rgba(255, 190, 80, 0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ox, oy, r, 0, Math.PI * 2); ctx.fill();
    });
    const sp = 0.88 + 0.12 * Math.sin(t * 2.5);
    const sg = ctx.createRadialGradient(tx, tTop - 6, 2, tx, tTop - 6, 62 * sp);
    sg.addColorStop(0, "rgba(255, 252, 224, 1)"); sg.addColorStop(0.35, "rgba(255, 210, 110, 0.55)"); sg.addColorStop(1, "rgba(255, 180, 70, 0)");
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(tx, tTop - 6, 62 * sp, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff6cf"; drawStar(ctx, tx, tTop - 6, 22, 9, 5, Math.sin(t * 0.7) * 0.08); ctx.fill();
    ctx.restore();

    drawGift(ctx, tx - 140, 626, 78, 62, "#b5302e", "#f4ca72", false);
    drawGift(ctx, tx - 56, 634, 86, 56, "#165742", "#f6d88c", true);
    drawGift(ctx, tx + 42, 630, 76, 68, "#c78b32", "#9c2524", false);
    drawGift(ctx, tx + 132, 624, 68, 54, "#8f2728", "#f7e0a8", false);

    ctx.save(); ctx.translate(2790, 636); ctx.rotate(Math.sin(t * 1.9) * 0.11);
    ctx.strokeStyle = "#8a5632"; ctx.lineWidth = 7; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(0, -48, 68, Math.PI * 0.28, Math.PI * 0.72); ctx.stroke();
    ctx.fillStyle = "#a3683f";
    ctx.beginPath(); ctx.ellipse(0, -34, 34, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-24, -26, 9, 32); ctx.fillRect(15, -26, 9, 32);
    ctx.beginPath(); ctx.moveTo(22, -36); ctx.lineTo(42, -62); ctx.lineTo(54, -52); ctx.lineTo(36, -28); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#c83836"; ctx.fillRect(-14, -46, 28, 12);
    ctx.restore();

    // 壁炉旁地毯上安睡的虎斑小橘猫（带微笑闭眼、虎斑背纹、红项圈小金铃）
    ctx.save(); ctx.translate(2395, 672);
    const breath = 1 + Math.sin(t * 1.8) * 0.035, tailWag = Math.sin(t * 1.5) * 7;
    // 投影
    ctx.fillStyle = "rgba(0, 0, 0, 0.30)"; ctx.beginPath(); ctx.ellipse(4, 2, 42, 8, 0, 0, Math.PI * 2); ctx.fill();
    // 蜷曲毛绒尾巴
    ctx.strokeStyle = "#d98038"; ctx.lineWidth = 8.5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-26, -6); ctx.quadraticCurveTo(-50, -14 + tailWag * 0.5, -40, -30 + tailWag * 0.4); ctx.stroke();
    // 温暖虎斑圆身子
    ctx.fillStyle = "#e69448";
    ctx.beginPath(); ctx.ellipse(0, -13, 33, 18 * breath, 0, 0, Math.PI * 2); ctx.fill();
    // 虎斑深橘背纹
    ctx.strokeStyle = "#b86220"; ctx.lineWidth = 3; ctx.lineCap = "round";
    [-12, -2, 8].forEach((sx) => {
      ctx.beginPath(); ctx.moveTo(sx, -28 * breath); ctx.quadraticCurveTo(sx - 3, -18, sx + 1, -11); ctx.stroke();
    });
    // 小脑袋与粉内耳
    ctx.fillStyle = "#eb9b50"; ctx.beginPath(); ctx.arc(25, -14, 14.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(15, -24); ctx.lineTo(17, -36); ctx.lineTo(25, -26);
    ctx.moveTo(25, -26); ctx.lineTo(33, -36); ctx.lineTo(35, -23);
    ctx.fill();
    ctx.fillStyle = "#f4b4a8";
    ctx.beginPath();
    ctx.moveTo(17.5, -25); ctx.lineTo(18.5, -32); ctx.lineTo(22.5, -26);
    ctx.moveTo(27.5, -26); ctx.lineTo(32, -32); ctx.lineTo(33, -25);
    ctx.fill();
    // 微笑弯弯闭眼（独立路径不连线）+ 粉嫩小鼻头
    ctx.strokeStyle = "#4a2510"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(21, -15, 3, 0.15, Math.PI - 0.15); ctx.stroke();
    ctx.beginPath(); ctx.arc(31, -15, 3, 0.15, Math.PI - 0.15); ctx.stroke();
    ctx.fillStyle = "#f28e8a"; ctx.beginPath(); ctx.arc(26, -11, 2, 0, Math.PI * 2); ctx.fill();
    // 圣诞红项圈与金色小铃铛
    ctx.strokeStyle = "#c93230"; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(19, -8, 10, 0.25, Math.PI * 0.72); ctx.stroke();
    ctx.fillStyle = "#f7cf68"; ctx.beginPath(); ctx.arc(17, -2, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // ================= 屏 4：胡桃木书架壁灯墙 + 品牌祝福卡 =================
    ctx.fillStyle = "#18100f"; ctx.fillRect(3900, 118, 1160, 476);
    ctx.strokeStyle = "#482b1e"; ctx.lineWidth = 10; ctx.strokeRect(3900, 118, 1160, 476);
    for (let r = 0; r < 4; r++) { ctx.fillStyle = "#3a2218"; ctx.fillRect(3900, 228 + r * 114, 1160, 12); }
    books.forEach((b) => {
      const sy = 228 + b.row * 114;
      ctx.fillStyle = b.col; ctx.fillRect(b.x, sy - b.h, b.w, b.h);
      ctx.fillStyle = "rgba(246, 211, 139, 0.35)"; ctx.fillRect(b.x + 2, sy - b.h + 10, b.w - 4, 2);
    });
    [3960, 4480, 5000].forEach((lx) => {
      const lg = ctx.createRadialGradient(lx, 138, 8, lx, 220, 260);
      lg.addColorStop(0, "rgba(255, 222, 146, 0.34)"); lg.addColorStop(1, "rgba(255, 175, 80, 0)");
      ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(lx, 215, 260, 0, Math.PI * 2); ctx.fill();
    });
    [3960, 5000].forEach((lx) => { ctx.fillStyle = "#f7d486"; ctx.beginPath(); ctx.arc(lx, 215, 10, 0, Math.PI * 2); ctx.fill(); });

    C.drawBrandCelebrationCard(ctx, 4480, 355, t, cfg, opts.customNotice, { bgAlpha: 0.78 });

    ctx.save(); ctx.globalCompositeOperation = "screen";
    dust.forEach((d) => {
      const dx = (((d.x0 + t * d.vx) % WORLD_W) + WORLD_W) % WORLD_W;
      const dy = (((d.y0 + t * d.vy) % WORLD_H) + WORLD_H) % WORLD_H;
      const a = d.a * (0.55 + 0.45 * Math.sin(t + d.ph));
      const g = ctx.createRadialGradient(dx, dy, 1, dx, dy, d.r);
      g.addColorStop(0, `rgba(255, 214, 138, ${a})`); g.addColorStop(1, "rgba(255, 190, 90, 0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(dx, dy, d.r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();

    C.drawTopGarland(ctx, t, 1.0);
  };
})();
