/* Manual de Arbitraje según World Squash Singles Rules 2025, V1.2.2 (Reglas 1 a 14) */
MS.Rules = [
  {
    num: 1,
    titulo: 'El Juego',
    puntos: 'Se juega en una cancha entre dos jugadores, cada uno con una raqueta; cancha, bola y raqueta deben cumplir las especificaciones de la WSF (Apéndice 5). Cada peloteo empieza con un saque y los jugadores devuelven la bola por turnos hasta que el peloteo termina. El juego debe ser continuo en lo posible (1.3).',
    criterios: 'Principios de la introducción: la seguridad primero y el juego limpio.',
    llamados: ['"Play"']
  },
  {
    num: 2,
    titulo: 'La Puntuación',
    puntos: 'Quien gana el peloteo suma 1 punto y saca el siguiente (2.1). Cada juego es a 11 puntos; si se llega a 10 iguales, se sigue hasta que un jugador saque 2 de ventaja (2.2). El partido es normalmente al mejor de 5 juegos, o al mejor de 3 (2.3).',
    criterios: 'El Marcador canta primero el puntaje del servidor, precedido de "hand out" cuando cambia el servidor (3.5.4). En el primer 10 iguales de cada juego canta "10-all: a player must win by 2 points" (3.5.8).',
    llamados: ['"10-all: a player must win by 2 points"', '"Game ball"', '"Match ball"']
  },
  {
    num: 3,
    titulo: 'Oficiales de Partido',
    puntos: 'Un Árbitro, o un Árbitro y un Marcador (3.1). Con un solo oficial, este hace de ambos y se le puede apelar como Árbitro lo que cantó como Marcador (3.2). El Marcador anuncia, canta "fault", "down", "out", "not up" o "stop", y el tanteador (3.5). El Árbitro decide lets y apelaciones, controla los tiempos y aplica la conducta; su decisión es final (3.6).',
    criterios: 'Los oficiales se sientan al centro de la pared trasera, lo más cerca posible de ella y justo por encima de la línea de fuera (3.3). Se dirigen a los jugadores por su apellido (3.4).',
    llamados: ['"Stop"', '"Let"', '"No let"', '"Stroke to [jugador]"']
  },
  {
    num: 4,
    titulo: 'El Calentamiento',
    puntos: 'Los jugadores calientan la bola juntos un máximo de 4 minutos; a los 2 minutos deben cambiar de lado, si no lo han hecho (4.1). Ambos deben tener las mismas oportunidades de golpear la bola (4.2).',
    criterios: 'Quien retiene la bola un tiempo excesivo calienta de forma injusta: el Árbitro aplica la Regla 14 (Conducta).',
    llamados: ['"Half-time"', '"Time"']
  },
  {
    num: 5,
    titulo: 'El Saque',
    puntos: 'Saca primero quien gana el sorteo de raqueta (5.1). Al empezar cada juego y en cada cambio de servidor, el servidor elige cuadro; mientras conserve el saque, alterna cuadros (5.2); tras un let, repite desde el mismo cuadro (5.3). Saque bueno (5.7): bola soltada o lanzada desde la mano o la raqueta y golpeada correctamente, en el primer intento o en uno posterior, antes de que toque otra cosa; un pie en el piso dentro del cuadro sin tocar sus líneas; directo al frontis entre la línea de saque y la de fuera, sin tocar a la vez frontis y lateral; primer bote en el cuarto opuesto sin tocar líneas (salvo volea del restador); y no sale fuera.',
    criterios: 'Un saque que no cumple 5.7 es falta y el restador gana el peloteo (5.8). Tocar la línea de saque, la línea corta, la de media cancha o cualquier línea superior es falta.',
    llamados: ['"Fault"', '"Out"']
  },
  {
    num: 6,
    titulo: 'El Juego y el Buen Retorno',
    puntos: 'Un retorno es bueno si la bola (6.2): se golpea correctamente antes del segundo bote; sin tocar a ningún jugador, su ropa ni su raqueta, llega al frontis, directa o tras otras paredes, por encima del tin y por debajo de la línea de fuera, sin botar antes en el piso; rebota del frontis sin tocar el tin; y no sale fuera.',
    criterios: 'Las líneas de fuera son parte de lo que está fuera: una bola que toca la línea de fuera, o pasa por encima, es "out" (Apéndice 1).',
    llamados: ['"Down"', '"Out"', '"Not up"']
  },
  {
    num: 7,
    titulo: 'Intervalos',
    puntos: 'Máximo 1 minuto entre el final del calentamiento y el inicio del juego, y 2 minutos entre juegos (7.1). Los jugadores deben estar listos al final de cada intervalo; pueden reanudar antes si ambos aceptan (7.2). Hasta 2 minutos para cambiar equipo dañado, incluidas gafas o un lente de contacto (7.3). Los tiempos por lesión están en la Regla 13 (7.4). Durante un intervalo cualquier jugador puede golpear la bola (7.5).',
    criterios: 'El Árbitro anuncia "15 seconds" cuando quedan 15 segundos de un intervalo y "Time" al terminar (3.6.7 y Apéndice 2).',
    llamados: ['"15 seconds"', '"Time"']
  },
  {
    num: 8,
    titulo: 'Interferencia',
    puntos: 'Tras una terminación razonable, el jugador debe hacer todo lo posible por despejar para que el rival tenga: vista de la bola, acceso a ella, espacio para un swing razonable y libertad para jugar a cualquier parte del frontis (8.1). 8.6.1 sin interferencia: no let. 8.6.2 no habría hecho buen retorno: no let. 8.6.3 siguió jugando tras la interferencia: no let. 8.6.4 interferencia mínima: no let. 8.6.5 el rival no hizo todo lo posible por evitarla: stroke. 8.6.6 el rival hizo todo lo posible: let. 8.6.7 tiro ganador: stroke. Casos especiales: vista (8.7), acceso (8.8), swing (8.9), swing excesivo (8.10), frontis (8.11), intento posterior (8.12) y giro (8.13).',
    criterios: 'El jugador pide "Let, please" sin demora (8.2); el pedido de let incluye el de stroke. Si el golpeador tomó un camino hacia la bola que causó la interferencia, no let (8.8.2). Si el swing fue impedido por la posición del rival, stroke aunque el rival se esforzara (8.9.2).',
    llamados: ['"No let"', '"Yes, let"', '"Stroke to [jugador]"']
  },
  {
    num: 9,
    titulo: 'Bola que Golpea a un Jugador',
    puntos: 'Si la bola, camino del frontis, golpea al no-golpeador, se detiene el juego (9.1): 9.1.1 si el retorno no habría sido bueno, gana el no-golpeador; 9.1.2 si iba directa al frontis y era el primer intento sin giro: stroke al golpeador; 9.1.3 si habría tocado otra pared antes del frontis y no hubo giro: let, salvo tiro ganador (stroke); 9.1.4 en un intento posterior sin giro: let; 9.1.5 si el golpeador había girado: stroke al no-golpeador, salvo que este se moviera deliberadamente a interceptar la bola. Si la bola, de vuelta del frontis, golpea a un jugador antes del segundo bote, se aplica 9.2.',
    criterios: 'Si el golpeador pega al rival con la bola, el Árbitro debe valorar si fue deliberado o peligroso (9.3).',
    llamados: ['"Stroke to [jugador]"', '"Yes, let"']
  },
  {
    num: 10,
    titulo: 'Apelaciones',
    puntos: 'Cualquier jugador puede detener el juego y apelar la falta de un canto del Marcador diciendo "Appeal, please" (10.1); quien pierde el peloteo puede apelar cualquier canto o falta de canto (10.2). Tras un saque no se apela nada anterior a él, salvo bola rota (10.4). Respuesta del Árbitro (10.6): canto correcto, el resultado se mantiene; canto incorrecto, let, salvo que interrumpiera un tiro ganador; sin canto ante un saque o retorno malo, punto al otro jugador; si duda del saque o del retorno, let.',
    criterios: 'Al final de un juego, la apelación sobre el último peloteo debe ser inmediata (10.5). La decisión del Árbitro es final (10.7).',
    llamados: ['"Appeal, please"', '"Yes, let"']
  },
  {
    num: 11,
    titulo: 'La Bola',
    puntos: 'Si la bola se rompe durante un peloteo, let para ese peloteo (11.1). Quien detiene el juego por bola rota y no lo está, pierde el peloteo (11.2). Si el restador, antes de intentar devolver el saque, apela bola rota y lo está, y el Árbitro no sabe cuándo se rompió, let para el peloteo anterior (11.3). Al final de un juego, la apelación por bola rota debe ser inmediata y antes de salir de la cancha (11.4).',
    criterios: 'Tras cambiar la bola los jugadores pueden calentarla (11.6). Bola encajada: let (11.8). No hay let por un bote raro (11.10).',
    llamados: ['"Let"']
  },
  {
    num: 12,
    titulo: 'Condiciones de Juego',
    puntos: 'Distracción (12.1): se pide let de inmediato; si la causó un jugador sin querer, let, salvo tiro ganador interrumpido; si fue deliberada, Regla 14; si no la causó un jugador, let, salvo tiro ganador interrumpido. Objeto caído (12.2): quien suelta la raqueta puede recogerla y seguir; si cae otro objeto, se detiene el juego: si cayó de un jugador sin contacto con el rival, gana el rival; si cayó por contacto con el rival, let (salvo tiro ganador o pedido de let por interferencia); si vino de otra fuente, let. Condiciones de la cancha (12.3): si cambian sin culpa de nadie, let; la cancha mojada por sudor se seca al final del peloteo.',
    criterios: 'El Árbitro decide si la cancha es segura y puede dar let sin que se pida, por seguridad (12.3.8).',
    llamados: ['"Let"', '"Stop"']
  },
  {
    num: 13,
    titulo: 'Enfermedad, Lesión y Lesión con Sangrado',
    puntos: 'Enfermedad (calambre, náusea, ampolla, falta de aire, asma): seguir de inmediato o conceder el juego y usar el intervalo (13.1). Lesión (13.2.4): autoinfligida, hasta 3 minutos; contribuida (ambos jugadores), hasta 15 minutos; causada por el rival sin querer, hasta 15 minutos y, si no puede seguir, partido para el lesionado; causada por juego deliberado o peligroso del rival, partido para el lesionado. Sangrado (13.3): herida previa sin cubrir, concede el juego; autoinfligido, hasta 5 minutos; contribuido o causado por el rival, tiempo razonable que fija el Árbitro.',
    criterios: 'El tiempo de recuperación empieza cuando el Árbitro confirma que la lesión es real y decide su categoría. La decisión de volver a jugar es siempre del lesionado (13.5).',
    llamados: ['"Recovery time: 3 minutes"', '"Recovery time: 15 minutes"']
  },
  {
    num: 14,
    titulo: 'Conducta',
    puntos: 'Conducta inaceptable (14.6): obscenidad, abuso, contacto físico innecesario (incluido empujarse del rival), juego deliberado o peligroso (swing excesivo y giro), protestar a un oficial, intentar influir en el Árbitro, maltratar equipo o cancha, calentamiento injusto, demorar el juego, distracción deliberada y recibir coaching durante el juego. Sanciones (14.7): Conduct Warning, Conduct Stroke, Conduct Game o Conduct Match, según la gravedad.',
    criterios: 'Ante una falta similar posterior la sanción no puede ser menor que la anterior (14.8). Puede sancionarse en el calentamiento y después del partido (14.9). Si se detiene el juego para un Warning, let; si es para un Conduct Stroke, ese stroke es el resultado del peloteo (14.10).',
    llamados: ['"Conduct Warning [jugador] for [falta]"', '"Conduct Stroke [jugador] for [falta], point to [rival]"']
  }
];

MS.RulesApp = (function () {
  const { U, Rules } = MS;

  function init() {
    renderRuleTOC();
    renderRuleAccordion();
    bindSearch();
  }

  function renderRuleTOC() {
    const tocEl = U.$('#ruleTOC');
    if (!tocEl) return;
    tocEl.innerHTML = '';

    Rules.forEach((r) => {
      const btn = document.createElement('button');
      btn.className = 'rule-toc-btn';
      btn.textContent = `R.${r.num}`;
      btn.title = r.titulo;
      btn.addEventListener('click', () => {
        const item = U.$(`#ruleItem-${r.num}`);
        if (item) {
          item.open = true;
          item.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
      tocEl.appendChild(btn);
    });
  }

  function renderRuleAccordion(filtered = Rules) {
    const accEl = U.$('#ruleAccordion');
    if (!accEl) return;
    accEl.innerHTML = '';

    filtered.forEach((r) => {
      const details = document.createElement('details');
      details.className = 'rule-item';
      details.id = `ruleItem-${r.num}`;

      details.innerHTML = `
        <summary>
          <span><b>Regla ${r.num}</b> · ${r.titulo}</span>
          <span style="font-size: .85rem; color: var(--brand);">Ver detalles ▾</span>
        </summary>
        <div class="rule-content">
          <p><b>Puntos Clave Reglamentarios:</b> ${r.puntos}</p>
          <p style="margin-top: 10px;"><b>Criterios de Aplicación del Árbitro:</b> ${r.criterios}</p>
          <div class="rule-calls-box">
            <div style="font-family: var(--f-mono); font-size: .78rem; font-weight: 700; color: var(--ink-3); text-transform: uppercase; margin-bottom: 6px;">
              Llamados Oficiales WSF (Inglés / Español):
            </div>
            ${r.llamados.map((c) => `<span class="call-badge">${c}</span>`).join('')}
          </div>
        </div>
      `;
      accEl.appendChild(details);
    });
  }

  function bindSearch() {
    const inpSearch = U.$('#ruleSearchInput');
    if (!inpSearch) return;

    inpSearch.addEventListener('input', (e) => {
      const term = e.target.value.toLowerCase().trim();
      if (!term) {
        renderRuleAccordion(Rules);
        return;
      }
      const match = Rules.filter((r) =>
        r.titulo.toLowerCase().includes(term) ||
        r.puntos.toLowerCase().includes(term) ||
        r.criterios.toLowerCase().includes(term) ||
        `regla ${r.num}`.includes(term)
      );
      renderRuleAccordion(match);
    });
  }

  return {
    init
  };
})();
