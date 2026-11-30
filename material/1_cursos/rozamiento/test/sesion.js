/* sesión de prueba en la página: ángulo crítico y deslizamiento, usando los botones reales */
(async () => {
  const $ = (s) => document.querySelector(s), R = window.__roz, S = R.S;
  localStorage.clear(); $('#b-cero').click();
  $('#b-soltar').click(); $('#b-subir').click();
  let n = 0; while (S.estado === 'quieto' && n++ < 4000) R.avanzar(0.05);
  R.avanzar(0.2); $('#b-parar').click(); $('#b-ang').click();
  for (const th of [27, 30, 34, 38]) {
    $('#b-colocar').click(); S.th = R.E.rad(th - S.b.offset + S.zero); $('#b-soltar').click(); R.avanzar(6); $('#b-tim').click();
    const q = R.E.cronometro(S), a = R.E.aceleracionPuertas(q.dt1, q.dt2, S.gates[1] - S.gates[0]);
    const inp = [...document.querySelectorAll('#tb input')].pop(); inp.value = a.toFixed(3); inp.dispatchEvent(new Event('change', { bubbles: true }));
  }
  $('#i-mus').value = '0,43'; $('#i-muk').value = '0,30'; $('#b-revisar').click();
  $('#b-colocar').click(); S.th = R.E.rad(18); $('#b-soltar').click(); $('#tg-f').click(); R.avanzar(0.5);
  return { filas: document.querySelectorAll('#tb tr').length, revision: $('#revision').textContent, estado: $('#estado').textContent, graf: $('#graf').width };
})()
