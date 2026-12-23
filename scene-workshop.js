/**
 * 第 4 幕（原版）：圣诞奇幻工坊 · 礼物传送带大巡游（5120 x 720）
 *   贯穿全墙：暖金复古旋转钟表齿轮、雪夜高窗、滑轨吊钩、超长立体礼物传送带
 *   运送：红金奢华礼盒、发光平安果红丝带礼篮、微笑姜饼人、经典泰迪熊、FHC+ 家家健康暖心礼盒
 */
(function () {
  const C = window.XmasPanoCore;
  const WORLD_W = C.WORLD_W;
  const WORLD_H = C.WORLD_H;
  const rng = C.mulberry32(55441225);

  const goldenConfetti = Array.from({ length: 160 }, () => ({
    x0: rng() * WORLD_W, y0: rng() * WORLD_H,
    r: 1.5 + rng() * 3.0, vy: 18 + rng() * 36, vx: 8 + rng() * 14, ph: rng() * 6.28,
    col: rng() > 0.4 ? "255, 224, 138" : rng() > 0.5 ? "245, 110, 102" : "116, 232, 186"
  }));

  function drawGear(ctx, cx, cy, outerR, teeth, rot, fillCol, strokeCol) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
    ctx.fillStyle = fillCol; ctx.strokeStyle = strokeCol; ctx.lineWidth = 3;
    ctx.beginPath();
    const innerR = outerR * 0.84;
    for (let i = 0; i < teeth * 2; i++) {
      const a = (i * Math.PI) / teeth, r = i % 2 === 0 ? outerR : innerR;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#191214"; ctx.beginPath(); ctx.arc(0, 0, outerR * 0.58, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = fillCol; ctx.lineWidth = 10;
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 4;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * outerR * 0.6, Math.sin(a) * outerR * 0.6);
      ctx.lineTo(-Math.cos(a) * outerR * 0.6, -Math.sin(a) * outerR * 0.6); ctx.stroke();
    }
    ctx.fillStyle = strokeCol; ctx.beginPath(); ctx.arc(0, 0, outerR * 0.18, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawConveyorItem(ctx, x, y, type, idx, t, wishTxt) {
    ctx.save(); ctx.translate(x, y);
    if (type === "brandBox") {
      const gw = 104, gh = 78;
      ctx.fillStyle = "#135c43"; ctx.beginPath(); ctx.roundRect(-gw / 2, -gh, gw, gh, 8); ctx.fill();
      ctx.fillStyle = "#1a7556"; ctx.beginPath(); ctx.roundRect(-gw / 2 - 5, -gh - 12, gw + 10, 16, 5); ctx.fill();
      ctx.fillStyle = "#f4cb72"; ctx.fillRect(-6, -gh - 12, 12, gh + 12);
      ctx.strokeStyle = "#f4cb72"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(-16, -gh - 18, 15, 8, -0.35, 0, Math.PI * 2); ctx.ellipse(16, -gh - 18, 15, 8, 0.35, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "rgba(255, 252, 245, 0.96)"; ctx.beginPath(); ctx.roundRect(-38, -gh + 18, 76, 42, 7); ctx.fill();
      ctx.strokeStyle = "#f0c670"; ctx.lineWidth = 1.5; ctx.stroke();
      if (!C.drawLogoFitted(ctx, 0, -gh + 39, 32)) {
        ctx.fillStyle = "#0e6b3a"; ctx.font = '700 13px "PingFang SC", sans-serif'; ctx.textAlign = "center"; ctx.fillText("家家健康", 0, -gh + 43);
      }
      const bob = Math.sin(t * 2.6 + idx) * 6;
      ctx.font = '600 15px "PingFang SC", serif';
      const tw = ctx.measureText("✦ " + wishTxt).width + 24;
      ctx.fillStyle = "rgba(18, 34, 46, 0.78)"; ctx.strokeStyle = "rgba(251, 224, 152, 0.65)"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.roundRect(-tw / 2, -gh - 66 + bob, tw, 30, 15); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff5d8"; ctx.textAlign = "center"; ctx.fillText("✦ " + wishTxt, 0, -gh - 46 + bob);
    } else if (type === "apple") {
      ctx.fillStyle = "#8a562d";
      ctx.beginPath(); ctx.moveTo(-42, -26); ctx.lineTo(42, -26); ctx.lineTo(32, 0); ctx.lineTo(-32, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#f2c66d"; ctx.lineWidth = 2; ctx.stroke();
      [[-18, -32], [18, -32], [0, -44]].forEach(([ax, ay]) => {
        const ag = ctx.createRadialGradient(ax - 5, ay - 6, 2, ax, ay, 22);
        ag.addColorStop(0, "#ff998a"); ag.addColorStop(0.45, "#d62e2e"); ag.addColorStop(1, "#701012");
        ctx.fillStyle = ag; ctx.beginPath(); ctx.arc(ax, ay, 19, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#2ea85d"; ctx.beginPath(); ctx.ellipse(ax + 6, ay - 20, 7, 3.5, -0.4, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = "#ffe59e"; ctx.font = '600 13px "PingFang SC", sans-serif'; ctx.textAlign = "center"; ctx.fillText("平安果", 0, -9);
    } else if (type === "ginger") {
      ctx.fillStyle = "#b87338";
      ctx.beginPath(); ctx.arc(0, -76, 22, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.roundRect(-22, -56, 44, 42, 16); ctx.fill();
      ctx.beginPath(); ctx.roundRect(-42, -52, 84, 14, 7); ctx.fill();
      ctx.beginPath(); ctx.roundRect(-20, -24, 14, 24, 7); ctx.roundRect(6, -24, 14, 24, 7); ctx.fill();
      ctx.fillStyle = "#fff8ec"; ctx.beginPath(); ctx.arc(-7, -80, 3, 0, Math.PI * 2); ctx.arc(7, -80, 3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#fff8ec"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, -73, 9, 0.2, Math.PI - 0.2); ctx.stroke();
      ctx.fillStyle = "#d93b38"; ctx.beginPath(); ctx.arc(0, -42, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#2ca35b"; ctx.beginPath(); ctx.arc(0, -28, 4.5, 0, Math.PI * 2); ctx.fill();
    } else if (type === "teddy") {
      ctx.fillStyle = "#8f5b34";
      ctx.beginPath(); ctx.arc(-18, -88, 10, 0, Math.PI * 2); ctx.arc(18, -88, 10, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -72, 24, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, -32, 28, 30, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#c99262";
      ctx.beginPath(); ctx.ellipse(0, -66, 11, 8, 0, 0, Math.PI * 2); ctx.ellipse(0, -32, 15, 17, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#1c120d";
      ctx.beginPath(); ctx.arc(-8, -76, 3, 0, Math.PI * 2); ctx.arc(8, -76, 3, 0, Math.PI * 2); ctx.arc(0, -68, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#d13634"; ctx.beginPath(); ctx.roundRect(-22, -52, 44, 10, 5); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-16, -90); ctx.lineTo(2, -118); ctx.lineTo(18, -90); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#fff7e8"; ctx.beginPath(); ctx.roundRect(-18, -93, 36, 7, 3); ctx.fill();
      ctx.beginPath(); ctx.arc(2, -118, 5.5, 0, Math.PI * 2); ctx.fill();
    } else {
      const isRed = idx % 2 === 0, gw = 84, gh = 72;
      ctx.fillStyle = isRed ? "#b8302e" : "#c78b32"; ctx.beginPath(); ctx.roundRect(-gw / 2, -gh, gw, gh, 6); ctx.fill();
      ctx.fillStyle = isRed ? "#d43d3a" : "#dfa243"; ctx.beginPath(); ctx.roundRect(-gw / 2 - 4, -gh - 10, gw + 8, 14, 4); ctx.fill();
      ctx.fillStyle = isRed ? "#f5cf78" : "#8f2224"; ctx.fillRect(-6, -gh - 10, 12, gh + 10); ctx.fillRect(-gw / 2, -gh * 0.52, gw, 10);
    }
    ctx.restore();
  }

  window.XmasPanoScenes.workshop = function (ctx, t, opts) {
    const cfg = opts.cfg || {};
    const tags = (cfg.wishTags && cfg.wishTags.length) ? cfg.wishTags : ["家家健康", "平安喜乐", "圣诞快乐", "凝心聚力", "势必不凡", "健康顺遂"];

    const bg = ctx.createLinearGradient(0, 0, 0, WORLD_H);
    bg.addColorStop(0, "#241417"); bg.addColorStop(0.5, "#331c1b"); bg.addColorStop(1, "#180f12");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    ctx.strokeStyle = "rgba(255, 206, 148, 0.04)"; ctx.lineWidth = 2;
    for (let y = 120; y < 560; y += 44) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WORLD_W, y); ctx.stroke(); }

    for (let x = 200; x < WORLD_W - 200; x += 640) {
      ctx.fillStyle = "#0e2240"; ctx.beginPath(); ctx.roundRect(x, 88, 220, 130, [90, 90, 6, 6]); ctx.fill();
      ctx.strokeStyle = "#4d2f22"; ctx.lineWidth = 8; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 110, 88); ctx.lineTo(x + 110, 218); ctx.moveTo(x, 158); ctx.lineTo(x + 220, 158); ctx.stroke();
    }

    drawGear(ctx, 560, 395, 132, 16, t * 0.25, "rgba(186, 132, 54, 0.32)", "rgba(246, 208, 128, 0.45)");
    drawGear(ctx, 748, 302, 82, 12, -t * 0.4, "rgba(165, 108, 44, 0.28)", "rgba(240, 196, 114, 0.4)");
    drawGear(ctx, 1880, 365, 156, 18, -t * 0.2, "rgba(186, 132, 54, 0.3)", "rgba(246, 208, 128, 0.44)");
    drawGear(ctx, 2100, 448, 92, 12, t * 0.34, "rgba(165, 108, 44, 0.28)", "rgba(240, 196, 114, 0.4)");
    drawGear(ctx, 3260, 380, 146, 16, t * 0.22, "rgba(186, 132, 54, 0.3)", "rgba(246, 208, 128, 0.44)");

    const railY = 232;
    ctx.fillStyle = "#5c3f22"; ctx.fillRect(0, railY, WORLD_W, 10);
    ctx.fillStyle = "#f2ca74"; ctx.fillRect(0, railY + 2, WORLD_W, 3);
    [0, 1, 2].forEach((k) => {
      const cycle = 9 + k * 2.5, phase = ((t % cycle) / cycle) * Math.PI * 2;
      const cx = 640 + k * 1450 + Math.sin(phase) * 420;
      const drop = 56 + Math.max(0, Math.sin(phase * 2)) * 115;
      ctx.fillStyle = "#d9a952"; ctx.fillRect(cx - 22, railY - 6, 44, 20);
      ctx.strokeStyle = "#f5d48a"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx, railY + 14); ctx.lineTo(cx, railY + 14 + drop); ctx.stroke();
      const gy = railY + 22 + drop;
      ctx.strokeStyle = "#f2c66d"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx, gy - 8); ctx.lineTo(cx - 16, gy + 8); ctx.moveTo(cx, gy - 8); ctx.lineTo(cx + 16, gy + 8); ctx.stroke();
      ctx.fillStyle = k % 2 === 0 ? "#c83533" : "#1b6b4d"; ctx.beginPath(); ctx.roundRect(cx - 16, gy + 4, 32, 26, 4); ctx.fill();
      ctx.fillStyle = "#f5cf78"; ctx.fillRect(cx - 3, gy + 4, 6, 26); ctx.fillRect(cx - 16, gy + 14, 32, 5);
    });

    const beltY = 556;
    for (let x = 140; x < WORLD_W; x += 320) {
      ctx.fillStyle = "#2b1c18"; ctx.fillRect(x, beltY + 34, 22, WORLD_H - beltY);
      ctx.fillStyle = "#8a6234"; ctx.fillRect(x + 4, beltY + 34, 4, WORLD_H - beltY);
    }

    const speed = 96, spacing = 228, itemCount = Math.ceil(WORLD_W / spacing) + 3;
    const itemTypes = ["brandBox", "apple", "gift", "ginger", "teddy", "gift", "apple", "brandBox"];
    const scroll = t * speed, firstIdx = Math.floor((-scroll - spacing) / spacing);
    for (let i = 0; i < itemCount; i++) {
      const id = firstIdx + i, itemX = id * spacing + scroll;
      if (itemX < -spacing || itemX > WORLD_W + spacing) continue;
      drawConveyorItem(ctx, itemX, beltY - 2, itemTypes[((id % itemTypes.length) + itemTypes.length) % itemTypes.length], id, t, tags[((id % tags.length) + tags.length) % tags.length]);
    }

    const beltGrad = ctx.createLinearGradient(0, beltY, 0, beltY + 42);
    beltGrad.addColorStop(0, "#472c22"); beltGrad.addColorStop(0.5, "#2b1a16"); beltGrad.addColorStop(1, "#1a100e");
    ctx.fillStyle = beltGrad; ctx.fillRect(0, beltY, WORLD_W, 42);
    ctx.fillStyle = "#e8ba62"; ctx.fillRect(0, beltY, WORLD_W, 4); ctx.fillRect(0, beltY + 38, WORLD_W, 4);

    const rollerOffset = (t * speed) % 64;
    for (let x = -64; x < WORLD_W + 64; x += 64) {
      const rx = x + rollerOffset;
      ctx.fillStyle = "#d4a44e"; ctx.beginPath(); ctx.arc(rx, beltY + 21, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#3a2216"; ctx.beginPath(); ctx.arc(rx, beltY + 21, 3.5, 0, Math.PI * 2); ctx.fill();
    }

    ctx.save();
    ctx.fillStyle = "rgba(18, 12, 16, 0.72)"; ctx.strokeStyle = "rgba(246, 211, 139, 0.55)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(140, 278, 520, 152, 20); ctx.fill(); ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "#fbe4a8"; ctx.font = '600 22px "Songti SC", "PingFang SC", serif'; ctx.fillText("🎁  圣 诞 奇 幻 礼 物 工 坊  🎁", 400, 326);
    ctx.fillStyle = "#fff5d8"; ctx.font = '700 34px "PingFang SC", sans-serif'; ctx.fillText("FHC+ 家家健康 · 暖心派送中", 400, 376);
    ctx.fillStyle = "rgba(246, 211, 139, 0.78)"; ctx.font = '400 15px "PingFang SC", sans-serif'; ctx.fillText("SANTA'S GIFT EXPRESS · 平安果与好礼正在传送", 400, 410);
    ctx.restore();

    C.drawBrandCelebrationCard(ctx, 4480, 290, t, cfg, opts.customNotice, { bgAlpha: 0.74 });

    const gateX = 4060;
    ctx.save();
    ctx.strokeStyle = "#e8ba62"; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(gateX - 58, beltY + 2); ctx.lineTo(gateX - 58, beltY - 125);
    ctx.quadraticCurveTo(gateX, beltY - 165, gateX + 58, beltY - 125); ctx.lineTo(gateX + 58, beltY + 2); ctx.stroke();
    ctx.fillStyle = "#144d39"; ctx.beginPath(); ctx.roundRect(gateX - 72, beltY - 160, 144, 30, 15); ctx.fill();
    ctx.strokeStyle = "#f5d17d"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#fff6db"; ctx.font = '600 13px "PingFang SC", sans-serif'; ctx.textAlign = "center"; ctx.fillText("✦ 暖心派送 ✓ ✦", gateX, beltY - 140);
    const phaseAtGate = (((gateX - scroll) % spacing) + spacing) % spacing;
    const burst = Math.max(0, 1 - Math.min(phaseAtGate, spacing - phaseAtGate) / 52);
    if (burst > 0.05) {
      ctx.globalCompositeOperation = "lighter";
      const bg = ctx.createRadialGradient(gateX, beltY - 75, 4, gateX, beltY - 75, 95 * burst);
      bg.addColorStop(0, `rgba(255, 248, 206, ${0.75 * burst})`); bg.addColorStop(1, "rgba(255, 190, 80, 0)");
      ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(gateX, beltY - 75, 95 * burst, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    goldenConfetti.forEach((p) => {
      const x = (((p.x0 + t * p.vx + Math.sin(t * 1.4 + p.ph) * 18) % WORLD_W) + WORLD_W) % WORLD_W;
      const y = (((p.y0 + t * p.vy) % WORLD_H) + WORLD_H) % WORLD_H;
      ctx.fillStyle = `rgba(${p.col}, 0.55)`; ctx.beginPath(); ctx.arc(x, y, p.r, 0, Math.PI * 2); ctx.fill();
    });

    C.drawTopGarland(ctx, t, 1.0);
  };
})();
