// Family Health · display-only client. A screen receives show state only after
// the operator matches a short on-screen number and accepts the connection.
(() => {
  "use strict";
  const el = id => document.getElementById(id);
  const field = el("code"), status = el("status"), note = el("connection-note");
  const buttons = [...document.querySelectorAll("button[data-screen]")];
  let channel, broker, timer, retry, started = false, screen, code, lastSeen = 0;
  let delta, rtt = 0, samples = [], reconnects = 0;
  const device = sessionStorage.getItem("fh4.display") || crypto.randomUUID();
  sessionStorage.setItem("fh4.display", device);

  function message(text, error = false) {
    if (started) { note.textContent = text; return; }
    status.style.color = error ? "#ffb5ad" : "#ffe3a1";
    status.textContent = text;
  }
  function busy(on) {
    field.readOnly = on;
    buttons.forEach(b => b.disabled = on);
  }
  function cleanup() {
    clearTimeout(timer); clearTimeout(retry);
    const b = broker;
    broker = null; channel = null;
    if (b && !b.destroyed) b.destroy();
  }
  function stop(reason, retryable = true) {
    cleanup();
    if (started && retryable && reconnects < 8) {
      message("主控连接中断，正在重新连接…　刷新可重新配对");
      retry = setTimeout(connect, Math.min(7000, 1200 * ++reconnects));
    } else {
      busy(false);
      message(reason + (started ? "　请刷新后重新配对。" : ""), true);
    }
  }
  function resetTimer(ms, msg) {
    clearTimeout(timer);
    timer = setTimeout(() => stop(msg), ms);
  }
  function ping() {
    if (channel?.open) channel.send({kind:"ping", sent:Date.now(),
      active: started && !document.hidden && Date.now() - window.showFrameAt < 3500});
  }
  function receive(data) {
    if (!data || typeof data !== "object") return;
    if (data.kind === "pending") {
      message("第 " + screen + " 屏核对号 " + data.check + "　请在 Mac 上点「允许」。");
      resetTimer(125000, "等待超时，请重新选择屏号。");
      return;
    }
    if (data.kind === "denied") return stop("主控未允许此连接，请核对屏号。", false);
    if (data.kind === "pong") {
      const now = Date.now(), trip = now - data.sent;
      if (trip < 0 || trip > 3000) return;
      samples.push({trip, offset:data.now + trip/2 - now});
      samples = samples.slice(-10);
      const best = samples.reduce((a,b) => a.trip < b.trip ? a : b);
      rtt = trip;
      delta = delta == null || Math.abs(best.offset - delta)>350 ? best.offset : delta*.75 + best.offset*.25;
      return;
    }
    if (data.kind !== "show" || !data.state) return;
    if (!started) {
      started = window.showPaired = true;
      el("pairing").hidden = true;
      el("stage").hidden = false;
      document.title = "家家健康 · 第 " + screen + " / 4 屏";
      window.initPanoramaScreen(screen - 1);
    }
    if (delta == null) delta = data.now - Date.now();
    window.receiveShowFrame(data, delta, rtt);
    message("");
    if (!lastSeen) ping();
    lastSeen = Date.now(); reconnects = 0;
    resetTimer(12500, "未收到最新画面。");
  }
  function connect() {
    cleanup();
    if (typeof Peer !== "function" || !window.RTCPeerConnection)
      return stop("此浏览器不支持实时连接，请使用新版 Edge 或 Chrome，也可选局域网备用连接。",false);
    busy(true);
    message(started ? "正在恢复第 " + screen + " 屏…" : "正在连接 Mac 主控…");
    resetTimer(22000,"连接超时，请核对配对码或使用局域网备用连接。");
    const b = broker = new Peer("fh4-d-" + crypto.randomUUID(), {secure:true, debug:0});
    b.on("connection", c => c.close());
    b.on("error", e => {
      if (broker !== b || channel?.open) return;
      stop(e.type === "peer-unavailable" ? "找不到主控，请确认 Mac 控制台已打开，配对码为最新的 8 位数字。" :
        "联网配对失败，请重试或使用局域网备用连接。");
    });
    b.on("open", () => {
      if (broker !== b || channel) return;
      const c = channel = b.connect("fh4-m-" + code, {reliable:true, serialization:"json"});
      if (!c) return stop("未能连接主控，请重试。");
      c.on("open", () => {
        if (channel !== c) return;
        lastSeen = 0; samples = []; delta = undefined;
        c.send({kind:"hello", screen, device});
      });
      c.on("data", d => { if (channel === c) receive(d); });
      const lost = () => { if (channel === c) stop("连接已关闭。"); };
      c.on("close", lost); c.on("error", lost);
    });
  }
  setInterval(() => { if (started && lastSeen) ping(); }, 1600);
  document.addEventListener("visibilitychange", () => { if (started) ping(); });
  field.oninput = () => {
    field.value = field.value.replace(/[^0-9]/g,"").slice(0,8);
    message("");
  };
  buttons.forEach(button => button.onclick = () => {
    code = field.value.trim();
    if (!/^[0-9]{8}$/.test(code)) {
      message("请先输入联网主控台显示的 8 位配对码。",true);
      field.focus(); return;
    }
    screen = Number(button.dataset.screen);
    connect();
  });
  el("lan-go").onclick = () => {
    const input = el("lan-ip").value.trim().replace(/^http:\/\//i,"").replace(/(:8899)?\/?$/,"");
    const a = input.split(".").map(Number);
    const local = a[0] === 10 || a[0] === 192 && a[1] === 168 || a[0] === 172 && a[1] >= 16 && a[1] <= 31;
    if (!local || a.length !== 4 || !a.every(v => Number.isInteger(v) && v >= 0 && v <= 255) || a.join(".") !== input) {
      message("请输入 Mac 主控台上的内网地址，例如 192.168.1.50。",true);
      el("lan-ip").focus(); return;
    }
    location.href = "http://" + input + ":8899/";
  };
  window.addEventListener("pagehide", cleanup);
  window.addEventListener("pageshow", e => {if(e.persisted) location.reload();});
})();
