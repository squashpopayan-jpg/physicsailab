/* Capítulo 1 — ¿Qué es un sistema de control? */
(function () {
  'use strict';
  const EM = window.EM, ct = EM.ct, ss = EM.ss, cd = EM.cd;

  /* 1.1 Regulador de velocidad de un automóvil: lazo abierto frente a lazo cerrado */
  EM.defineSim('crucero', function (sim) {
    const cv = sim.canvas({ aspect: 1.6 });
    sim.slider('grade', { label: 'Pendiente de la carretera desde t = 20 s (%)', min: 0, max: 10, step: 0.5, value: 5, fmt: (v) => v.toFixed(1) });
    sim.slider('mass', { label: 'Masa real del vehículo (el controlador supone 1200 kg)', min: 800, max: 2200, step: 10, value: 1200, unit: 'kg', fmt: (v) => v.toFixed(0) });
    sim.slider('Kp', { label: 'Ganancia proporcional K_p del lazo cerrado', min: 50, max: 4000, step: 10, value: 800, log: true, unit: 'N·s/m', fmt: (v) => v.toFixed(0) });
    sim.slider('Ti', { label: 'Tiempo integral T_i (∞ = solo proporcional)', min: 2, max: 61, step: 1, value: 10, unit: 's', fmt: (v) => (v > 60 ? '∞' : v.toFixed(0)) });
    sim.out('ol', 'Lazo abierto: velocidad a los 80 s · caída máxima', { hl: true });
    sim.out('cl', 'Lazo cerrado: velocidad a los 80 s · caída máxima');
    sim.out('F', 'Fuerza de tracción antes y después de la pendiente (cerrado)');
    const b = 50, vref = 25, g = 9.81, mn = 1200, dt = 0.05, T = 80;
    sim.onDraw(() => {
      const p = sim.p, m = p.mass, th = Math.atan(p.grade / 100), Ti = p.Ti > 60 ? Infinity : p.Ti;
      const N = Math.round(T / dt), t = [], vo = [], vc = [], Fc = [], Fo = [];
      let vO = vref, vC = vref, I = 0;
      const Fff = b * vref;
      for (let k = 0; k <= N; k++) {
        const tt = k * dt, slope = tt >= 20 ? m * g * Math.sin(th) : 0;
        const e = vref - vC, Fcl = Fff + p.Kp * e + (isFinite(Ti) ? I : 0);
        t.push(tt); vo.push(vO); vc.push(vC); Fo.push(Fff); Fc.push(Fcl);
        vO += ((Fff - b * vO - slope) / m) * dt;
        vC += ((Fcl - b * vC - slope) / m) * dt;
        if (isFinite(Ti)) I += (p.Kp / Ti) * e * dt;
      }
      EM.draw.clear(cv);
      const h1 = cv.h * 0.62;
      const pl = new EM.Plot(cv.ctx, { x: 0, y: 0, w: cv.w, h: h1, xmin: 0, xmax: T, ymin: 8, ymax: 27, xlabel: '', ylabel: 'velocidad (m/s)', ml: 50, mb: 8, mt: 10 });
      pl.frame(); pl.hline(vref, { color: '--ink-3', dash: [6, 4], width: 1.2 }); pl.vline(20, { color: '--c4', label: 'pendiente', labelY: 14 });
      pl.xy(t, vo, { color: '--c2', width: 2.4 }); pl.xy(t, vc, { color: '--c1', width: 2.6 });
      pl.legend([{ label: 'lazo abierto', color: '--c2' }, { label: 'lazo cerrado (PI)', color: '--c1' }], 'bl');
      const pf = new EM.Plot(cv.ctx, { x: 0, y: h1, w: cv.w, h: cv.h - h1, xmin: 0, xmax: T, ymin: 0, ymax: Math.max(2500, ...Fc) * 1.05, xlabel: 't (s)', ylabel: 'F (N)', ml: 50, mt: 8 });
      pf.frame(); pf.xy(t, Fo, { color: '--c2', width: 2 }); pf.xy(t, Fc, { color: '--c1', width: 2.2 });
      const k0 = Math.round(19.9 / dt), kend = N;
      const mn_ = (a) => Math.min(...a.slice(k0));
      sim.set('ol', EM.fix(vo[kend], 2) + ' m/s · ' + EM.fix(vref - mn_(vo), 2) + ' m/s');
      sim.set('cl', EM.fix(vc[kend], 2) + ' m/s · ' + EM.fix(vref - mn_(vc), 2) + ' m/s');
      sim.set('F', EM.fix(Fc[k0], 0) + ' N → ' + EM.fix(Fc[kend], 0) + ' N');
    });
  });

  /* 1.2 Sensibilidad a la variación de la planta */
  EM.defineSim('sensibilidad', function (sim) {
    const cv = sim.canvas({ aspect: 2.1 });
    sim.slider('Kc', { label: 'Ganancia del controlador K_c (lazo cerrado)', min: 0.5, max: 200, step: 0.1, value: 20, log: true, fmt: (v) => v.toFixed(1) });
    sim.slider('spread', { label: 'Incertidumbre de la ganancia de la planta (± %)', min: 5, max: 80, step: 5, value: 50, fmt: (v) => v.toFixed(0) });
    sim.out('ol', 'Dispersión de la salida final en lazo abierto', { hl: true });
    sim.out('cl', 'Dispersión de la salida final en lazo cerrado');
    sim.out('S', 'Sensibilidad estática S(0) = 1/(1 + K_c K) con K = 1');
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx, s = p.spread / 100, Kc = p.Kc, tau = 2, tmax = 12;
      EM.draw.clear(cv);
      const Ks = [1 - s, 1 - s / 2, 1, 1 + s / 2, 1 + s];
      const pre = (1 + Kc) / Kc;
      const wide = cv.w / 2;
      const yhi = 1 + s + 0.15;
      const mk = (x0, title) => { const pl = new EM.Plot(ctx, { x: x0, y: 0, w: wide, h: cv.h, xmin: 0, xmax: tmax, ymin: 0, ymax: yhi, xlabel: 't (s)', ylabel: x0 ? '' : 'salida', ml: x0 ? 18 : 50, mr: 10, title }); pl.frame(); return pl; };
      const po = mk(0, 'Lazo abierto'), pc = mk(wide, 'Lazo cerrado con prefiltro');
      const fin = { o: [], c: [] };
      Ks.forEach((K, i) => {
        const col = i === 2 ? '--ink' : i < 2 ? '--c2' : '--c1';
        po.fn((t) => K * (1 - Math.exp(-t / tau)), { color: col, width: i === 2 ? 2.6 : 1.8 });
        const Kt = Kc * K, a = (1 + Kt) / tau, yss = (pre * Kt) / (1 + Kt);
        pc.fn((t) => yss * (1 - Math.exp(-a * t)), { color: col, width: i === 2 ? 2.6 : 1.8 });
        fin.o.push(K); fin.c.push(yss);
      });
      po.hline(1, { color: '--ink-3', dash: [5, 4], width: 1 }); pc.hline(1, { color: '--ink-3', dash: [5, 4], width: 1 });
      const sp = (a) => EM.fix(100 * (Math.max(...a) - Math.min(...a)) / 2, 1);
      sim.set('ol', 'de ' + EM.fix(Math.min(...fin.o), 2) + ' a ' + EM.fix(Math.max(...fin.o), 2) + ' (± ' + sp(fin.o) + ' %)');
      sim.set('cl', 'de ' + EM.fix(Math.min(...fin.c), 3) + ' a ' + EM.fix(Math.max(...fin.c), 3) + ' (± ' + sp(fin.c) + ' %)');
      sim.set('S', EM.fix(1 / (1 + Kc), 4));
    });
  });

  /* 1.3 Termostato: control todo-o-nada frente a control continuo */
  EM.defineSim('termostato', function (sim) {
    const cv = sim.canvas({ aspect: 1.9 });
    sim.seg('mode', { label: 'Estrategia', options: [['onoff', 'Todo o nada (histéresis)'], ['pi', 'Proporcional–integral']], value: 'onoff' });
    sim.slider('Tset', { label: 'Temperatura deseada', min: 16, max: 24, step: 0.5, value: 20, unit: '°C', fmt: (v) => v.toFixed(1) });
    sim.slider('hys', { label: 'Banda de histéresis (± K)', min: 0.1, max: 2, step: 0.1, value: 0.5, fmt: (v) => v.toFixed(1) });
    sim.slider('Ta', { label: 'Temperatura exterior desde los 60 min (antes: 5 °C)', min: -5, max: 14, step: 1, value: 2, unit: '°C', fmt: (v) => v.toFixed(0) });
    sim.out('sw', 'Número de conmutaciones del calefactor en 120 min', { hl: true });
    sim.out('rip', 'Oscilación pico a pico de la temperatura (últimos 40 min)');
    sim.out('en', 'Energía entregada');
    const R = 0.005, C = 2e5, Pmax = 4000, dt = 2, T = 7200;
    sim.onDraw(() => {
      const p = sim.p, ctx = cv.ctx;
      const N = T / dt, t = [], Tr = [], Pw = [];
      let Tc = p.Tset, on = false, I = 0, sw = 0, E = 0;
      const Kp = 2500, Ti = 600;
      for (let k = 0; k <= N; k++) {
        const tt = k * dt, Ta = tt < 3600 ? 5 : p.Ta;
        let P;
        if (p.mode === 'onoff') {
          const was = on;
          if (Tc < p.Tset - p.hys) on = true; else if (Tc > p.Tset + p.hys) on = false;
          if (on !== was) sw++;
          P = on ? Pmax : 0;
        } else {
          const e = p.Tset - Tc, v = Kp * e + I, u = Math.max(0, Math.min(Pmax, v));
          I += (Kp / Ti) * e * dt + ((u - v) * dt) / 300;
          P = u;
        }
        t.push(tt / 60); Tr.push(Tc); Pw.push(P); E += P * dt;
        Tc += ((P - (Tc - Ta) / R) / C) * dt;
      }
      EM.draw.clear(cv);
      const h1 = cv.h * 0.66;
      const lo = Math.min(...Tr.slice(10)) - 0.5, hi = Math.max(...Tr) + 0.5;
      const pl = new EM.Plot(ctx, { x: 0, y: 0, w: cv.w, h: h1, xmin: 0, xmax: 120, ymin: Math.floor(Math.min(lo, p.Tset - 1.5)), ymax: Math.ceil(Math.max(hi, p.Tset + 1.5)), ylabel: 'T (°C)', ml: 50, mb: 8, mt: 10 });
      pl.frame(); pl.hline(p.Tset, { color: '--c3', dash: [6, 4], width: 1.3 }); pl.vline(60, { color: '--c4', label: 'cambia el exterior', labelY: 14 });
      pl.xy(t, Tr, { color: '--c1', width: 2.2 });
      const pp = new EM.Plot(ctx, { x: 0, y: h1, w: cv.w, h: cv.h - h1, xmin: 0, xmax: 120, ymin: 0, ymax: Pmax * 1.1, xlabel: 't (min)', ylabel: 'P (W)', ml: 50, mt: 8, yticks: [0, 2000, 4000] });
      pp.frame(); pp.xy(t, Pw, { color: '--c4', width: 1.8, fill: '--c4' });
      const tail = Tr.slice(Math.round((T - 2400) / dt));
      sim.set('sw', p.mode === 'onoff' ? String(sw) : '0 (el calefactor modula su potencia)');
      sim.set('rip', EM.fix(Math.max(...tail) - Math.min(...tail), 2) + ' K');
      sim.set('en', EM.fix(E / 3.6e6, 2) + ' kWh');
    });
  });

  /* 1.4 Anatomía del lazo */
  EM.defineSim('lazo', function (sim) {
    const cv = sim.canvas({ aspect: 3.0 });
    sim.seg('sel', { label: 'Elemento', options: [['r', 'Referencia'], ['e', 'Error'], ['C', 'Controlador'], ['P', 'Planta'], ['d', 'Perturbación'], ['n', 'Ruido']], value: 'C' });
    sim.out('txt', 'Función dentro del lazo', { hl: true });
    sim.out('ex', 'Ejemplo: regulador de velocidad');
    const TXT = {
      r: ['La salida que se desea (consigna). Puede ser constante (regulación) o variable (seguimiento).', 'La velocidad que fija el conductor: 100 km/h.'],
      e: ['Diferencia entre lo deseado y lo medido, e = r − y. El controlador actúa sobre el error.', 'La diferencia entre 100 km/h y la lectura del velocímetro.'],
      C: ['Calcula la acción de control u a partir del error (PID, adelanto, realimentación de estados…). Es lo que se diseña.', 'Un algoritmo en la unidad de control del motor que decide cuánto abrir la mariposa.'],
      P: ['El proceso que se quiere gobernar, con su actuador y su sensor. Se modela como P(s) o en espacio de estados.', 'El vehículo: masa, rozamiento, motor y caja de cambios.'],
      d: ['Todo lo que empuja a la salida sin que se pueda manipular: carga, viento, pendiente.', 'Una cuesta, el viento de frente, un remolque.'],
      n: ['Error de medición del sensor. Entra por la realimentación y el controlador lo amplifica si no se filtra.', 'La imprecisión del velocímetro o de los sensores de rueda.']
    };
    sim.onDraw(() => {
      const sel = sim.p.sel;
      EM.draw.clear(cv);
      cd.loop(cv, { labels: { n: 'n', d: 'd' }, hiC: sel === 'C', hiP: sel === 'P' });
      const ctx = cv.ctx, W = cv.w, H = cv.h, cy = H * 0.42, by = H * 0.82;
      const pos = { r: [W * 0.07, cy - 12], e: [W * 0.32, cy - 10], d: [W * 0.57, cy - 40], n: [W * 0.9, (cy + by) / 2] };
      if (pos[sel]) { ctx.save(); ctx.strokeStyle = EM.col('--c2'); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(pos[sel][0] + 4, pos[sel][1], 18, 0, 7); ctx.stroke(); ctx.restore(); }
      if (sel === 'n') { ctx.save(); ctx.strokeStyle = EM.col('--c5'); ctx.lineWidth = 2; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.arc(W * 0.9, (cy + by) / 2 - 6, 15, 0, 7); ctx.stroke(); ctx.restore(); }
      sim.set('txt', TXT[sel][0]); sim.set('ex', TXT[sel][1]);
    });
  });
})();
