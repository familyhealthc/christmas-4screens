/**
 * 第 3 幕：冰雪星河 · 3D 流光粒子光影秀（5120 x 720）
 * 科技艺术大厂风格（呼应健康生命科学与极简奢华美学）：
 *   贯穿全墙：金绿双色 3D 立体流光星河绸带 + 宇宙景深繁星
 *   屏 1：旋转几何水晶雪花曼陀罗 + 全息发光圣诞倒计时
 *   屏 2 → 3：纯光粒子构成的极光水晶麋鹿跨屏奔跃 + 拖尾星尘
 *   屏 3：真 3D 透视旋转双螺旋粒子巨型圣诞树 + 环绕光环
 *   屏 4：星尘光环汇聚的 FHC+ 家家健康品牌祝福主视觉
 */
(function () {
  const C = window.XmasPanoCore;
  const WORLD_W = C.WORLD_W;
  const WORLD_H = C.WORLD_H;
  const drawStar = C.drawStar;
  const rng = C.mulberry32(77332026);

  // 深空星尘
  const deepStars = Array.from({ length: 420 }, () => ({
    x0: rng() * WORLD_W, y0: rng() * WORLD_H,
    r: 0.6 + rng() * 2.1, vx: 6 + rng() * 18,
    sp: 1.0 + rng() * 2.5, ph: rng() * 6.28,
    col: rng() > 0.35 ? "230, 245, 255" : rng() > 0.5 ? "255, 224, 148" : "98, 242, 198"
  }));

  // 3D 旋转粒子圣诞树（680 颗双螺旋 + 内部星尘粒子）
  const treeParticles = [];
  for (let i = 0; i < 620; i++) {
    const u = i / 620; // 0 树顶 -> 1 树底
    const strand = i % 3; // 0 金色主螺旋, 1 翡翠绿副螺旋（双螺旋生命之树）, 2 树内星尘
    const baseAngle = strand < 2 ? u * 7.5 * Math.PI * 2 + strand * Math.PI : rng() * Math.PI * 2;
    const radRatio = strand < 2 ? (0.04 + u * 0.96) : (0.04 + u * 0.88) * (0.4 + rng() * 0.6);
    treeParticles.push({
      u,
      baseAngle,
      radRatio,
      size: strand < 2 ? 2.4 + (1 - u * 0.3) * 2.2 : 1.4 + rng() * 2.0,
      col: strand === 0 ? [255, 224, 138] : strand === 1 ? [86, 238, 192] : [255, 246, 220],
      ph: rng() * 6.28
    });
  }

  // 奔跃粒子水晶麋鹿轮廓关键点（归一化坐标）
  const stagDots = [
    // 躯干与胸腹
    [-38, -8], [-24, -12], [-10, -14], [6, -15], [22, -13], [36, -10],
    [-32, 4], [-14, 6], [6, 5], [24, 4], [38, -2],
    // 颈部与昂首头部
    [38, -18], [46, -28], [52, -38], [62, -40], [70, -36], [58, -32],
    // 璀璨鹿角枝桠
    [52, -46], [46, -58], [38, -66], [48, -68], [56, -56], [62, -66], [68, -60],
    // 前后奔跃四蹄
    [32, 8], [46, 20], [58, 28], [24, 10], [34, 24],
    [-34, 8], [-48, 20], [-62, 28], [-24, 10], [-36, 24]
  ];

  function drawCrystalSnowflake(ctx, cx, cy, R, rot, alpha) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = `rgba(176, 236, 255, ${alpha})`;
    ctx.fillStyle = `rgba(255, 244, 205, ${alpha})`;

    for (let k = 0; k < 6; k++) {
      ctx.rotate(Math.PI / 3);
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -R); ctx.stroke();

      // 三层对称晶枝
      [0.36, 0.62, 0.82].forEach((f, idx) => {
        const len = R * (0.28 - idx * 0.06);
        const y = -R * f;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, y); ctx.lineTo(-len, y - len * 0.65);
        ctx.moveTo(0, y); ctx.lineTo(len, y - len * 0.65);
        ctx.stroke();
      });

      // 端点菱形星光
      ctx.beginPath(); ctx.arc(0, -R, 3.5, 0, Math.PI * 2); ctx.fill();
    }

    // 中心六边形晶核
    ctx.strokeStyle = `rgba(255, 228, 152, ${alpha * 0.9})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let k = 0; k <= 6; k++) {
      const a = (k * Math.PI) / 3;
      const x = Math.cos(a) * R * 0.24, y = Math.sin(a) * R * 0.24;
      if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  window.XmasPanoScenes.cosmos = function (ctx, t, opts) {
    const cfg = opts.cfg || {};

    // 1. 深邃星际蓝绿渐变宇宙底色
    const bg = ctx.createRadialGradient(2560, 360, 120, 2560, 360, 2800);
    bg.addColorStop(0, "#0b2236");
    bg.addColorStop(0.45, "#061224");
    bg.addColorStop(1, "#02060f");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    // 柔和星云光雾（翡翠绿 + 香槟金）
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    [
      { x: 960, y: 340, r: 580, col: "rgba(62, 188, 224, 0.12)" },
      { x: 2150, y: 380, r: 640, col: "rgba(58, 226, 178, 0.14)" },
      { x: 3200, y: 360, r: 620, col: "rgba(246, 198, 108, 0.14)" },
      { x: 4480, y: 340, r: 580, col: "rgba(96, 212, 190, 0.12)" }
    ].forEach((nb) => {
      const g = ctx.createRadialGradient(nb.x, nb.y, 20, nb.x, nb.y, nb.r);
      g.addColorStop(0, nb.col); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(nb.x, nb.y, nb.r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();

    // 2. 景深流光星海
    for (let i = 0; i < deepStars.length; i++) {
      const s = deepStars[i];
      const sx = (((s.x0 + t * s.vx) % WORLD_W) + WORLD_W) % WORLD_W;
      const a = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph));
      ctx.fillStyle = `rgba(${s.col}, ${a})`;
      ctx.beginPath(); ctx.arc(sx, s.y0, s.r, 0, Math.PI * 2); ctx.fill();
    }

    // 3. 贯穿 4 屏的 3D 流光星河绸带（由双波浪 240 颗发光粒子编织而成）
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let strand = 0; strand < 2; strand++) {
      const isGold = strand === 0;
      ctx.strokeStyle = isGold ? "rgba(255, 218, 128, 0.18)" : "rgba(86, 240, 194, 0.16)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let x = 0; x <= WORLD_W; x += 28) {
        const y =
          410 +
          Math.sin(x * 0.0022 - t * 0.85 + strand * 1.9) * 115 +
          Math.cos(x * 0.0052 + t * 0.55) * 42;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      for (let i = 0; i < 150; i++) {
        const x = (((i * 34.4 + t * (isGold ? 58 : 42)) % WORLD_W) + WORLD_W) % WORLD_W;
        const spread = Math.sin(i * 1.7 + t * 2) * 26;
        const y =
          410 +
          Math.sin(x * 0.0022 - t * 0.85 + strand * 1.9) * 115 +
          Math.cos(x * 0.0052 + t * 0.55) * 42 + spread;
        const r = 2.2 + (i % 4) * 1.1;
        const g = ctx.createRadialGradient(x, y, 0.2, x, y, r * 3.8);
        g.addColorStop(0, isGold ? "rgba(255, 248, 212, 0.9)" : "rgba(180, 255, 232, 0.88)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, r * 3.8, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();

    // ================= 屏 1：巨型旋转水晶雪花曼陀罗 + 全息倒计时 =================
    drawCrystalSnowflake(ctx, 320, 365, 165, t * 0.18, 0.42);
    drawCrystalSnowflake(ctx, 980, 260, 105, -t * 0.26, 0.34);
    drawCrystalSnowflake(ctx, 880, 540, 74, t * 0.34, 0.28);

    const targetMs = new Date(cfg.targetDate || "2026-12-25T00:00:00").getTime();
    const diff = Math.max(0, targetMs - opts.syncedMs);
    const sec = Math.floor(diff / 1000);
    const dd = String(Math.floor(sec / 86400)).padStart(2, "0"), hh = String(Math.floor((sec % 86400) / 3600)).padStart(2, "0");
    const mm = String(Math.floor((sec % 3600) / 60)).padStart(2, "0"), ss = String(sec % 60).padStart(2, "0");

    ctx.save();
    ctx.fillStyle = "rgba(5, 16, 32, 0.55)";
    ctx.strokeStyle = "rgba(116, 238, 206, 0.45)";
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(350, 268, 560, 174, 22); ctx.fill(); ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "#8bf2d4"; ctx.font = '600 20px "PingFang SC", sans-serif';
    ctx.fillText(diff > 0 ? "✦  CHRISTMAS COUNTDOWN · 距圣诞节  ✦" : "✦  MERRY CHRISTMAS · 圣诞快乐  ✦", 630, 318);
    ctx.fillStyle = "#fff6dc"; ctx.font = '700 58px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(diff > 0 ? `${dd} : ${hh} : ${mm} : ${ss}` : "平安喜乐 · 万事顺遂", 630, 386);
    ctx.fillStyle = "rgba(215, 240, 255, 0.72)"; ctx.font = '400 14px "PingFang SC", sans-serif';
    ctx.fillText("STARLIGHT GALAXY SHOW · 冰雪星河光影大秀", 630, 420);
    ctx.restore();

    // ================= 屏 2 → 3：极光粒子水晶麋鹿跨屏奔跃 =================
    const stagCycle = 18;
    const sp = (((t % stagCycle) + stagCycle) % stagCycle) / stagCycle;
    const stagX = 1120 + sp * 2280; // 从屏 1 右缘跨屏 2 奔跃向屏 3 大圣诞树！
    const stagY = 395 - Math.abs(Math.sin(sp * Math.PI * 3)) * 125;
    const stagFade = Math.min(1, sp * 6, (1 - sp) * 5);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = stagFade;

    // 奔跃流光拖尾
    for (let i = 1; i <= 36; i++) {
      const tx = stagX - i * 16;
      const ty = stagY + Math.sin(t * 7 + i * 0.5) * 14 + i * 0.8;
      const a = (1 - i / 37) * 0.65;
      const g = ctx.createRadialGradient(tx, ty, 0.5, tx, ty, 12 * (1 - i / 40));
      g.addColorStop(0, i % 2 === 0 ? `rgba(116, 250, 212, ${a})` : `rgba(255, 224, 138, ${a})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(tx, ty, 12 * (1 - i / 40), 0, Math.PI * 2); ctx.fill();
    }

    // 水晶麋鹿下方星尘落地涟漪
    const rippleP = (sp * 3) % 1;
    ctx.strokeStyle = `rgba(116, 245, 208, ${(1 - rippleP) * 0.45})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(stagX, 465, 28 + rippleP * 95, 8 + rippleP * 24, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 水晶粒子麋鹿本体（点阵 + 光丝连线）
    ctx.translate(stagX, stagY);
    ctx.scale(2.15, 2.15);
    const gallop = Math.sin(t * 9) * 0.08;
    ctx.rotate(gallop);

    ctx.strokeStyle = "rgba(130, 248, 218, 0.35)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (let i = 0; i < stagDots.length - 1; i++) {
      const a = stagDots[i], b = stagDots[i + 1];
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 26) {
        ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
      }
    }
    ctx.stroke();

    stagDots.forEach((pt, idx) => {
      const pulse = 0.65 + 0.35 * Math.sin(t * 6 + idx);
      const r = idx > 16 && idx < 24 ? 4.2 : 3.4; // 鹿角更璀璨
      const g = ctx.createRadialGradient(pt[0], pt[1], 0.2, pt[0], pt[1], r * 2.2);
      g.addColorStop(0, `rgba(255, 252, 232, ${pulse})`);
      g.addColorStop(0.45, idx % 2 === 0 ? `rgba(98, 245, 200, ${0.75 * pulse})` : `rgba(255, 218, 132, ${0.75 * pulse})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(pt[0], pt[1], r * 2.2, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();

    // ================= 屏 3：巨型 3D 双螺旋旋转粒子圣诞树 =================
    const tcx = 3200, tTop = 108, tBase = 620, tH = tBase - tTop, maxR = 220;

    // 底部星轨反射光环
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    [1.0, 0.72, 0.44].forEach((f, idx) => {
      ctx.strokeStyle = idx === 1 ? "rgba(96, 242, 198, 0.34)" : "rgba(255, 214, 126, 0.32)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(tcx, tBase + 16, maxR * 1.25 * f, 36 * f, 0, 0, Math.PI * 2);
      ctx.stroke();
    });

    // 3D 透视投影粒子树 + 丝滑旋转金绿双螺旋流光丝带轨迹
    const rotY = t * 0.55;
    for (let s = 0; s < 2; s++) {
      ctx.strokeStyle = s === 0 ? "rgba(255, 224, 138, 0.34)" : "rgba(86, 238, 192, 0.32)";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      for (let i = 0; i <= 140; i++) {
        const u = i / 140;
        const ang = u * 7.5 * Math.PI * 2 + s * Math.PI + rotY;
        const r = maxR * (0.04 + u * 0.96);
        const x3d = Math.sin(ang) * r, z3d = Math.cos(ang) * r;
        const persp = 920 / (920 - z3d * 0.85);
        const sx = tcx + x3d * persp, sy = tTop + u * tH + z3d * 0.14;
        if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }

    for (let i = 0; i < treeParticles.length; i++) {
      const p = treeParticles[i];
      const ang = p.baseAngle + rotY;
      const r = maxR * p.radRatio;
      const x3d = Math.sin(ang) * r;
      const z3d = Math.cos(ang) * r; // -maxR .. +maxR
      const persp = 920 / (920 - z3d * 0.85);
      const sx = tcx + x3d * persp;
      const sy = tTop + p.u * tH + z3d * 0.14;
      const depthAlpha = 0.28 + ((z3d + maxR) / (2 * maxR)) * 0.72;
      const twinkle = 0.65 + 0.35 * Math.sin(t * 4.2 + p.ph);
      const pr = p.size * persp;

      const g = ctx.createRadialGradient(sx, sy, 0.2, sx, sy, pr * 3.0);
      g.addColorStop(0, `rgba(255, 252, 236, ${depthAlpha * twinkle})`);
      g.addColorStop(0.4, `rgba(${p.col[0]}, ${p.col[1]}, ${p.col[2]}, ${0.65 * depthAlpha * twinkle})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(sx, sy, pr * 3.0, 0, Math.PI * 2); ctx.fill();
    }

    // 树底镜面冰湖倒影（把整棵 3D 粒子圣诞树柔和倒映在脚下冰面！）
    const mirrorY = tBase + 16;
    ctx.save();
    ctx.globalAlpha = 0.28;
    for (let i = 0; i < treeParticles.length; i += 3) {
      const p = treeParticles[i];
      const ang = p.baseAngle + rotY;
      const r = maxR * p.radRatio;
      const x3d = Math.sin(ang) * r, z3d = Math.cos(ang) * r;
      const persp = 920 / (920 - z3d * 0.85);
      const sx = tcx + x3d * persp + Math.sin(t * 2 + i) * 4;
      const sy = mirrorY + (1 - p.u) * 86;
      ctx.fillStyle = `rgba(${p.col[0]}, ${p.col[1]}, ${p.col[2]}, 0.55)`;
      ctx.beginPath(); ctx.ellipse(sx, sy, 5, 2, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // 树顶耀眼几何伯利恒之星
    const stP = 0.88 + 0.14 * Math.sin(t * 3.2);
    const sh = ctx.createRadialGradient(tcx, tTop - 6, 2, tcx, tTop - 6, 78 * stP);
    sh.addColorStop(0, "rgba(255, 255, 240, 1)");
    sh.addColorStop(0.3, "rgba(255, 218, 122, 0.62)");
    sh.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(tcx, tTop - 6, 78 * stP, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff9dc";
    drawStar(ctx, tcx, tTop - 6, 24, 9, 4, t * 0.35);
    ctx.fill();
    ctx.restore();

    // ================= 屏 4：星轨光环 + FHC+ 家家健康品牌星云主视觉 =================
    ctx.save();
    ctx.translate(4480, 360);
    ctx.rotate(t * 0.08);
    ctx.strokeStyle = "rgba(110, 240, 200, 0.2)"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, 285, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "rgba(255, 214, 128, 0.24)";
    ctx.setLineDash([12, 16]);
    ctx.beginPath(); ctx.arc(0, 0, 325, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    C.drawBrandCelebrationCard(ctx, 4480, 365, t, cfg, opts.customNotice, { bgAlpha: 0.64 });

    // 若 photos/ 有团队合照，在屏 2 上空柔和漂浮展示拍立得相框
    C.drawPolaroidPhoto(ctx, 1920, 225 + Math.sin(t * 0.9) * 10, t, 200);
  };
})();
