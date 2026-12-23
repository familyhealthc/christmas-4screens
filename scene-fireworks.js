/**
 * 第 4 幕（纯代码高定光影版）：璀璨圣诞烟花与祈福天灯星海（5120 x 720）
 * 放弃卡通简笔画，采用：深邃皇家午夜绒蓝夜空 + 持续交替绽放的物理拖尾烟花雨 + 镜面湖泊烟花倒影 + 45 盏缓缓升空的暖光祝福天灯星海
 */
(function () {
  const C = window.XmasPanoCore;
  const WORLD_W = C.WORLD_W;
  const WORLD_H = C.WORLD_H;
  const clamp01 = C.clamp01;
  const lerp = C.lerp;
  const rng = C.mulberry32(20261224);

  const stars = Array.from({ length: 380 }, () => ({
    x: rng() * WORLD_W, y: rng() * 520,
    r: 0.6 + Math.pow(rng(), 2) * 2.0,
    sp: 1.0 + rng() * 2.4, ph: rng() * 6.28
  }));

  // 42 盏景深祈福天灯（远中近三层，全宽缓缓升腾）
  const lanterns = Array.from({ length: 42 }, (_, i) => {
    const depth = i < 10 ? 1.0 : i < 24 ? 0.68 : 0.42;
    return {
      x0: rng() * WORLD_W,
      dur: 24 + (1 - depth) * 24 + rng() * 10,
      ph: rng(),
      drift: 160 + depth * 220,
      scale: depth,
      wobble: rng() * 6.28,
      hasTag: i < 10
    };
  });

  // 持续循环的 9 组物理拖尾圣诞烟花
  const fwSpecs = [
    { offset: 0.0, period: 7.2, x: 680,  y: 210, c1: [255, 226, 134], c2: [255, 132, 124], size: 138 },
    { offset: 1.2, period: 7.8, x: 1580, y: 175, c1: [96, 245, 198],  c2: [255, 242, 190], size: 148 },
    { offset: 2.3, period: 6.9, x: 2480, y: 165, c1: [255, 126, 136], c2: [255, 224, 136], size: 158 },
    { offset: 3.4, period: 8.1, x: 3340, y: 185, c1: [255, 232, 148], c2: [132, 212, 255], size: 145 },
    { offset: 4.5, period: 7.4, x: 4220, y: 195, c1: [255, 198, 110], c2: [255, 116, 128], size: 132 },
    { offset: 5.6, period: 8.5, x: 1120, y: 190, c1: [255, 240, 175], c2: [104, 242, 196], size: 142 },
    { offset: 6.4, period: 7.6, x: 2040, y: 170, c1: [255, 142, 146], c2: [255, 228, 144], size: 152 },
    { offset: 7.2, period: 8.2, x: 2920, y: 160, c1: [255, 224, 130], c2: [198, 152, 255], size: 162 },
    { offset: 8.0, period: 7.9, x: 3780, y: 180, c1: [112, 245, 202], c2: [255, 222, 132], size: 144 }
  ];

  function drawFireworkGroup(ctx, t, waterY, reflectOnly) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    fwSpecs.forEach((fw, fi) => {
      const local = (((t + fw.offset) % fw.period) + fw.period) % fw.period;
      if (local > 3.6) return;

      // 上升尾迹
      if (local < 0.65) {
        if (reflectOnly) return;
        const up = local / 0.65;
        const ry = lerp(waterY, fw.y, 1 - Math.pow(1 - up, 2));
        const tg = ctx.createLinearGradient(fw.x, ry, fw.x, ry + 58);
        tg.addColorStop(0, "rgba(255, 248, 214, 0.9)");
        tg.addColorStop(1, "rgba(255, 198, 98, 0)");
        ctx.strokeStyle = tg; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(fw.x, ry); ctx.lineTo(fw.x, ry + 58); ctx.stroke();
        return;
      }

      const p = clamp01((local - 0.65) / 2.95);
      const easeOut = 1 - Math.pow(1 - Math.min(1, p * 1.45), 3);
      const fade = (1 - p) * (p < 0.08 ? p / 0.08 : 1);

      if (reflectOnly) {
        const ry = waterY + 28 + (waterY - fw.y) * 0.22;
        const rg = ctx.createRadialGradient(fw.x, ry, 4, fw.x, ry, fw.size * 1.4 * easeOut);
        rg.addColorStop(0, `rgba(${fw.c1[0]}, ${fw.c1[1]}, ${fw.c1[2]}, ${0.34 * fade})`);
        rg.addColorStop(0.5, `rgba(${fw.c2[0]}, ${fw.c2[1]}, ${fw.c2[2]}, ${0.14 * fade})`);
        rg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.ellipse(fw.x, ry, fw.size * 1.45 * easeOut, 34 * easeOut, 0, 0, Math.PI * 2); ctx.fill();
        return;
      }

      if (p < 0.3) {
        const fa = (1 - p / 0.3) * 0.68;
        const cg = ctx.createRadialGradient(fw.x, fw.y, 2, fw.x, fw.y, fw.size * 0.8);
        cg.addColorStop(0, `rgba(255, 252, 236, ${fa})`);
        cg.addColorStop(0.45, `rgba(${fw.c1[0]}, ${fw.c1[1]}, ${fw.c1[2]}, ${fa * 0.5})`);
        cg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(fw.x, fw.y, fw.size * 0.8, 0, Math.PI * 2); ctx.fill();
      }

      const rays = 38;
      for (let i = 0; i < rays; i++) {
        const ang = (i / rays) * Math.PI * 2 + fi * 0.3;
        const dist = fw.size * (i % 2 === 0 ? 1.0 : 0.62) * easeOut;
        const grav = p * p * 68;
        const px = fw.x + Math.cos(ang) * dist, py = fw.y + Math.sin(ang) * dist + grav;
        const mx = fw.x + Math.cos(ang) * dist * 0.78, my = fw.y + Math.sin(ang) * dist * 0.78 + grav * 0.65;
        const ox = fw.x + Math.cos(ang) * dist * 0.55, oy = fw.y + Math.sin(ang) * dist * 0.55 + grav * 0.35;
        const c = i % 2 === 0 ? fw.c1 : fw.c2;
        const tw = 0.65 + 0.35 * Math.sin(t * 22 + i * 2.3);

        // 真实垂柳弧形拖尾（二次贝塞尔柔弯，不再是生硬直线）
        ctx.strokeStyle = `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${0.72 * fade * tw})`;
        ctx.lineWidth = i % 2 === 0 ? 2.1 : 1.3;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.quadraticCurveTo(mx, my, px, py);
        ctx.stroke();

        // 末端二次闪烁星尘
        ctx.fillStyle = `rgba(255, 252, 240, ${0.96 * fade * tw})`;
        ctx.beginPath(); ctx.arc(px, py, i % 2 === 0 ? 2.4 : 1.6, 0, Math.PI * 2); ctx.fill();
      }
    });
    ctx.restore();
  }

  window.XmasPanoScenes.fireworks = function (ctx, t, opts) {
    const cfg = opts.cfg || {};
    const tags = (cfg.wishTags && cfg.wishTags.length) ? cfg.wishTags : ["家家健康", "平安喜乐", "圣诞快乐", "凝心聚力", "势必不凡", "健康顺遂"];
    const waterY = 556;

    // 1. 皇家深蓝金韵夜空
    const sky = ctx.createLinearGradient(0, 0, 0, waterY);
    sky.addColorStop(0, "#050918");
    sky.addColorStop(0.5, "#0d1730");
    sky.addColorStop(0.88, "#1b2442");
    sky.addColorStop(1, "#26253c");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WORLD_W, waterY);

    // 繁星
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const a = 0.22 + 0.78 * Math.pow(0.5 + 0.5 * Math.sin(t * s.sp + s.ph), 2);
      ctx.fillStyle = `rgba(244, 248, 255, ${a})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }

    // 2. 持续绽放的跨屏圣诞烟花
    drawFireworkGroup(ctx, t, waterY, false);

    // 2.5 贯穿 4 屏的精致欧式圣诞古城天际线（教堂尖顶、玫瑰花窗、覆雪木屋与松林灯火）
    ctx.save();
    // 远景绵延雪镇与松林轮廓
    ctx.fillStyle = "#0b1426";
    for (let x = 30; x < WORLD_W; x += 95) {
      const idx = Math.floor(x / 95);
      const isCathedral = idx === 11 || idx === 28 || idx === 41;
      const bw = isCathedral ? 76 : 56 + (idx * 17) % 34;
      const bh = isCathedral ? 132 : 44 + (idx * 29) % 52;
      const roofH = isCathedral ? 78 : 26 + (idx % 3) * 10;

      ctx.fillStyle = "#0d172b";
      ctx.fillRect(x, waterY - bh, bw, bh);
      // 屋顶与教堂尖塔
      ctx.beginPath();
      ctx.moveTo(x - 6, waterY - bh + 2);
      ctx.lineTo(x + bw / 2, waterY - bh - roofH);
      ctx.lineTo(x + bw + 6, waterY - bh + 2);
      ctx.closePath();
      ctx.fill();

      // 屋顶白雪描边
      ctx.strokeStyle = "rgba(220, 236, 255, 0.45)";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(x - 5, waterY - bh + 1);
      ctx.lineTo(x + bw / 2, waterY - bh - roofH);
      ctx.lineTo(x + bw + 5, waterY - bh + 1);
      ctx.stroke();

      // 暖黄亮灯拱窗 / 教堂彩绘圆花窗
      const fl = 0.85 + 0.15 * Math.sin(t * 2.2 + idx);
      if (isCathedral) {
        // 尖顶金十字与发光玫瑰花窗
        ctx.strokeStyle = "#f2c86b"; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + bw / 2, waterY - bh - roofH - 18); ctx.lineTo(x + bw / 2, waterY - bh - roofH + 2);
        ctx.moveTo(x + bw / 2 - 7, waterY - bh - roofH - 12); ctx.lineTo(x + bw / 2 + 7, waterY - bh - roofH - 12);
        ctx.stroke();

        const rg = ctx.createRadialGradient(x + bw / 2, waterY - bh + 34, 2, x + bw / 2, waterY - bh + 34, 15);
        rg.addColorStop(0, "#fff2c2"); rg.addColorStop(0.55, "#e89c4a"); rg.addColorStop(1, "#9c2e2e");
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.arc(x + bw / 2, waterY - bh + 34, 14, 0, Math.PI * 2); ctx.fill();

        // 底部三扇哥特拱窗
        ctx.fillStyle = `rgba(255, 214, 128, ${0.9 * fl})`;
        [-20, 0, 20].forEach((dx) => {
          ctx.beginPath(); ctx.roundRect(x + bw / 2 + dx - 6, waterY - 46, 12, 28, [6, 6, 0, 0]); ctx.fill();
        });
      } else {
        ctx.fillStyle = `rgba(255, 212, 126, ${0.88 * fl})`;
        const cols = bw > 70 ? 3 : 2;
        for (let c = 0; c < cols; c++) {
          const wx = x + 10 + c * ((bw - 20) / cols);
          ctx.fillRect(wx, waterY - bh + 14, 9, 13);
        }
      }
    }
    ctx.restore();

    // 3. 镜面庆典星河湖面 + 实时彩色烟花倒影
    const lake = ctx.createLinearGradient(0, waterY, 0, WORLD_H);
    lake.addColorStop(0, "#141d34");
    lake.addColorStop(0.5, "#0a1122");
    lake.addColorStop(1, "#040710");
    ctx.fillStyle = lake;
    ctx.fillRect(0, waterY, WORLD_W, WORLD_H - waterY);

    drawFireworkGroup(ctx, t, waterY, true);

    // 水面金色涟漪
    for (let i = 0; i < 90; i++) {
      const rx = (i * 58) % WORLD_W;
      const ry = waterY + 12 + (i % 9) * 16;
      const a = 0.08 + 0.1 * (0.5 + 0.5 * Math.sin(t * 2.2 + i));
      ctx.fillStyle = `rgba(255, 218, 138, ${a})`;
      ctx.fillRect(rx + Math.sin(t + i) * 12, ry, 36 + (i % 4) * 24, 2.2);
    }

    // 4. 42 盏缓缓升空的暖光祈福天灯星海
    lanterns.forEach((l, idx) => {
      const p = (((t / l.dur) + l.ph) % 1 + 1) % 1;
      const x = (((l.x0 + p * l.drift + Math.sin(t * 0.7 + l.wobble) * 22) % WORLD_W) + WORLD_W) % WORLD_W;
      const y = waterY - 10 - p * (waterY + 40);
      const a = Math.min(1, p * 6, (1 - p) * 5) * (0.45 + 0.55 * l.scale);
      if (a <= 0.02) return;

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(l.scale, l.scale);
      ctx.globalAlpha = a;

      const lg = ctx.createRadialGradient(0, 0, 2, 0, 0, 48);
      lg.addColorStop(0, "rgba(255, 224, 140, 0.55)");
      lg.addColorStop(0.5, "rgba(255, 158, 66, 0.18)");
      lg.addColorStop(1, "rgba(255, 130, 30, 0)");
      ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(0, 0, 48, 0, Math.PI * 2); ctx.fill();

      const bg = ctx.createLinearGradient(0, -18, 0, 14);
      bg.addColorStop(0, "#d95b3c"); bg.addColorStop(0.55, "#f5a54a"); bg.addColorStop(1, "#fff3c2");
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(-10, 14); ctx.quadraticCurveTo(-16, -6, -9, -17);
      ctx.quadraticCurveTo(0, -21, 9, -17); ctx.quadraticCurveTo(16, -6, 10, 14); ctx.closePath();
      ctx.fill();

      if (l.hasTag) {
        const txt = tags[idx % tags.length];
        ctx.font = '500 13px "PingFang SC", serif';
        const tw = ctx.measureText(txt).width + 18;
        ctx.fillStyle = "rgba(10, 18, 34, 0.66)";
        ctx.strokeStyle = "rgba(251, 224, 152, 0.55)";
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.roundRect(-tw / 2, 20, tw, 22, 11); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#fff5d8"; ctx.textAlign = "center";
        ctx.fillText(txt, 0, 35.5);
      }
      ctx.restore();
    });

    // 5. 屏 4 品牌祝福主视觉卡 + 精致顶部圣诞松枝彩灯带
    C.drawBrandCelebrationCard(ctx, 4480, 345, t, cfg, opts.customNotice, { bgAlpha: 0.58 });
    C.drawTopGarland(ctx, t, 1.0);
  };
})();
