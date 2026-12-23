/**
 * 第 1 幕：原版「极光雪夜 · 圣诞特快」全景长卷（直接复用最初经典版 panorama-engine.js）
 */
(function () {
  window.XmasPanoScenes = window.XmasPanoScenes || {};
  window.XmasPanoScenes.express = function (ctx, t, opts) {
    if (window.XmasPanorama && typeof window.XmasPanorama.renderWorld === "function") {
      window.XmasPanorama.renderWorld(ctx, t, opts.cfg || {}, opts.dayPhase || "auto");
    }
  };
})();
