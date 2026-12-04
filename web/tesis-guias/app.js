(function () {
    'use strict';

    // Hashes SHA-256 de la contraseña estudiantil por defecto y la clave maestra del docente
    const HASH_ESTUDIANTE = '5843538d8da40268075117fec122081f058955fa56042098fd34fa313d74d14e';
    const HASH_ADMIN = '10f12ca4e6b8dc2bab6431b349d1b35ae0a8e0e2037ce8289b1c52c8e85ad0fe';
    const FIREBASE_BASE = 'https://squashpopayan-65e33-default-rtdb.firebaseio.com/physicsailab';

    const STORAGE_AUTH = 'physicsailab_tesis_guias_auth';
    const STORAGE_SCORES = 'physicsailab_tesis_guias_scores';
    const STORAGE_CHECKS = 'physicsailab_tesis_guias_checks';

    let cloudKeyOverride = null;

    // Sincronizar posible rotación de contraseña desde Firebase
    fetch(`${FIREBASE_BASE}/student_keys_config/monthly_keys/tesis_guias.json`)
        .then(r => r.json())
        .then(val => {
            if (typeof val === 'string' && val.trim().length >= 3) {
                cloudKeyOverride = val.trim().toUpperCase();
            }
        })
        .catch(() => {});

    async function sha256Hex(str) {
        if (window.crypto && window.crypto.subtle) {
            const buf = new TextEncoder().encode(str);
            const hash = await window.crypto.subtle.digest('SHA-256', buf);
            return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
        }
        return null;
    }

    async function validatePassword(raw) {
        const clean = String(raw || '').trim().toUpperCase();
        if (!clean) return false;
        if (cloudKeyOverride && clean === cloudKeyOverride) return true;

        const h = await sha256Hex(clean);
        if (h) {
            return h === HASH_ESTUDIANTE || h === HASH_ADMIN;
        }
        // Fallback por si el navegador corre en contexto HTTP no seguro sin crypto.subtle
        return clean === 'TESIS-GUIAS-2026' || clean === 'OBANDO-ADMIN-2026';
    }

    function isAlreadyAuthorized() {
        if (localStorage.getItem('physicsailab_admin') === 'true') return true;
        return sessionStorage.getItem(STORAGE_AUTH) === 'granted' || localStorage.getItem(STORAGE_AUTH) === 'granted';
    }

    function loadDataAndBoot() {
        document.getElementById('lock-screen').hidden = true;
        document.getElementById('portal-app').hidden = false;
        if (window.TESIS_GUIAS_DATA) {
            initPortal(window.TESIS_GUIAS_DATA);
            return;
        }
        const s = document.createElement('script');
        s.src = '/tesis-guias/tesis-data.js';
        s.onload = () => initPortal(window.TESIS_GUIAS_DATA);
        document.body.appendChild(s);
    }

    // Gestión del formulario de acceso
    const lockForm = document.getElementById('lock-form');
    const pwInput = document.getElementById('access-password');
    const toggleBtn = document.getElementById('toggle-pw-btn');
    const lockErr = document.getElementById('lock-error');

    toggleBtn.addEventListener('click', () => {
        pwInput.type = pwInput.type === 'password' ? 'text' : 'password';
    });

    lockForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        lockErr.hidden = true;
        const ok = await validatePassword(pwInput.value);
        if (ok) {
            sessionStorage.setItem(STORAGE_AUTH, 'granted');
            localStorage.setItem(STORAGE_AUTH, 'granted');
            loadDataAndBoot();
        } else {
            lockErr.hidden = false;
            pwInput.select();
        }
    });

    if (isAlreadyAuthorized()) {
        loadDataAndBoot();
    }

    /* ================= PORTAL PRIVADO ================= */
    function getScores() {
        try { return JSON.parse(localStorage.getItem(STORAGE_SCORES) || '{}'); } catch { return {}; }
    }
    function saveScore(quizId, correct, total) {
        const scores = getScores();
        const prev = scores[quizId];
        if (!prev || correct >= prev.correct) {
            scores[quizId] = { correct, total, date: new Date().toLocaleDateString('es-CO') };
        }
        localStorage.setItem(STORAGE_SCORES, JSON.stringify(scores));
    }

    function getChecks() {
        try { return JSON.parse(localStorage.getItem(STORAGE_CHECKS) || '{}'); } catch { return {}; }
    }
    function toggleCheck(key, val) {
        const c = getChecks();
        c[key] = !!val;
        localStorage.setItem(STORAGE_CHECKS, JSON.stringify(c));
    }

    function initPortal(DATA) {
        // Pestañas
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
                btn.classList.add('active');
                document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
            });
        });

        document.getElementById('btn-print').addEventListener('click', () => window.print());
        document.getElementById('btn-logout').addEventListener('click', () => {
            sessionStorage.removeItem(STORAGE_AUTH);
            localStorage.removeItem(STORAGE_AUTH);
            location.reload();
        });

        updateGlobalProgress(DATA);
        renderEstudio(DATA);
        renderQuizzesHome(DATA);
        renderDocumentos(DATA);
        renderDefensa(DATA);
        renderBibliografia(DATA);
    }

    function updateGlobalProgress(DATA) {
        const scores = getScores();
        let totalQ = 0;
        let masterQ = 0;
        DATA.quizzes.forEach(q => {
            totalQ += q.preguntas.length;
            if (scores[q.id]) masterQ += scores[q.id].correct;
        });
        document.getElementById('global-progress-pill').textContent = `🎯 ${masterQ} / ${totalQ} dominadas`;
    }

    function renderEstudio(DATA) {
        const root = document.getElementById('tab-estudio');
        root.innerHTML = `
            <div class="section-intro">
                <h2>📜 Ruta Normativa, Didáctica y Técnica para Trabajo de Grado</h2>
                <p>Síntesis organizada de los capítulos 1 al 13 del cuaderno base. Usa el buscador para consultar al instante leyes, decretos, normas ICONTEC/IEC o ecuaciones.</p>
            </div>
            <input type="search" id="estudio-search" class="search-bar" placeholder="🔍 Filtrar por norma o tema (ej: NTC 4595, GTC 45, RETIE, 1421, GUM, fotopuerta, INFLESZ)...">
            <div id="estudio-list"></div>
        `;

        const renderList = (query = '') => {
            const q = query.trim().toLowerCase();
            const listEl = document.getElementById('estudio-list');
            const html = DATA.modulosEstudio.map(mod => {
                const items = mod.puntosClave.filter(p =>
                    !q || p.norma.toLowerCase().includes(q) || p.detalle.toLowerCase().includes(q) || mod.titulo.toLowerCase().includes(q)
                );
                if (items.length === 0) return '';
                return `
                    <article class="module-card">
                        <div class="module-head">
                            <div>
                                <span class="module-num">MÓDULO ${mod.numero}</span>
                                <h3 class="module-title">${mod.titulo}</h3>
                                <div class="module-ref">📖 ${mod.capitulosRef}</div>
                            </div>
                        </div>
                        <p style="color:var(--muted); margin:0 0 0.75rem; font-size:0.9rem;">${mod.resumen}</p>
                        ${items.map(it => `
                            <div class="norm-item">
                                <h4>${it.norma}</h4>
                                <p>${it.detalle}</p>
                            </div>
                        `).join('')}
                    </article>
                `;
            }).join('');
            listEl.innerHTML = html || '<p style="color:var(--muted);">No se encontraron coincidencias para esa búsqueda.</p>';
        };

        renderList();
        document.getElementById('estudio-search').addEventListener('input', (e) => renderList(e.target.value));
    }

    function renderQuizzesHome(DATA) {
        const root = document.getElementById('tab-quizzes');
        const scores = getScores();

        root.innerHTML = `
            <div class="section-intro">
                <h2>🎯 Banco Interactivo de Quizzes &amp; Simulacro de Sustentación</h2>
                <p>Practica por bloques normativos o presenta el simulacro integral aleatorio (20 preguntas). Cada respuesta muestra su justificación y referencia legal/técnica exacta.</p>
            </div>
            <div class="quiz-grid">
                ${DATA.quizzes.map(q => {
                    const sc = scores[q.id];
                    return `
                        <div class="quiz-card">
                            <div>
                                <span class="tag-pill">${q.preguntas.length} preguntas · ${q.duracionSugerida}</span>
                                <h3 style="margin-top:0.55rem;">${q.titulo}</h3>
                                <div class="quiz-meta">${q.nivel}</div>
                            </div>
                            ${sc ? `<div class="quiz-score-badge">✓ Mejor nota: ${sc.correct}/${sc.total} (${Math.round(sc.correct * 100 / sc.total)}%) · ${sc.date}</div>` : '<div class="quiz-meta">Aún sin intentar</div>'}
                            <button class="btn-start-quiz" data-qid="${q.id}">Iniciar Quiz ➔</button>
                        </div>
                    `;
                }).join('')}
                <div class="quiz-card simulacro">
                    <div>
                        <span class="tag-pill must">MODO SIMULACRO INTEGRAL</span>
                        <h3 style="margin-top:0.55rem;">Simulacro Mixto de Trabajo de Grado (20 Preguntas)</h3>
                        <div class="quiz-meta">Combina aleatoriamente normativa educativa, NTC 4595, GTC 45, RETIE, didáctica, metrología y montajes.</div>
                    </div>
                    ${scores['simulacro'] ? `<div class="quiz-score-badge">✓ Mejor simulacro: ${scores['simulacro'].correct}/${scores['simulacro'].total}</div>` : '<div class="quiz-meta">Recomendado antes de sustentar</div>'}
                    <button class="btn-start-quiz" data-qid="simulacro">Iniciar Simulacro 20 Preguntas ⚡</button>
                </div>
            </div>
            <div id="quiz-runner-container"></div>
        `;

        root.querySelectorAll('.btn-start-quiz').forEach(btn => {
            btn.addEventListener('click', () => startQuiz(DATA, btn.dataset.qid));
        });
    }

    function startQuiz(DATA, quizId) {
        let quizObj;
        if (quizId === 'simulacro') {
            const pool = DATA.quizzes.flatMap(q => q.preguntas.map(p => ({ ...p, _origen: q.titulo })));
            for (let i = pool.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [pool[i], pool[j]] = [pool[j], pool[i]];
            }
            quizObj = {
                id: 'simulacro',
                titulo: 'Simulacro Integral de Trabajo de Grado (20 preguntas aleatorias)',
                preguntas: pool.slice(0, 20)
            };
        } else {
            quizObj = DATA.quizzes.find(q => q.id === quizId);
        }

        const container = document.getElementById('quiz-runner-container');
        const letras = ['A', 'B', 'C', 'D'];
        let answered = 0;
        let correctCount = 0;

        container.innerHTML = `
            <div class="quiz-runner">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem; margin-bottom:1.2rem;">
                    <div>
                        <h3 style="margin:0;">${quizObj.titulo}</h3>
                        <div id="quiz-live-score" style="font-size:0.86rem; color:var(--primary); font-weight:700; margin-top:0.25rem;">
                            Respondidas: 0 / ${quizObj.preguntas.length} · Aciertos: 0
                        </div>
                    </div>
                    <button id="close-runner" class="btn-outline">Cerrar vista</button>
                </div>
                <div id="questions-wrap">
                    ${quizObj.preguntas.map((q, idx) => `
                        <div class="question-card" id="qcard-${idx}">
                            <p class="question-title">${idx + 1}. ${q.pregunta}</p>
                            <div class="options-list">
                                ${q.opciones.map((op, oi) => `
                                    <button class="option-btn" data-qidx="${idx}" data-oidx="${oi}">
                                        <strong>${letras[oi]}.</strong> ${op}
                                    </button>
                                `).join('')}
                            </div>
                            <div class="feedback-box" id="fb-${idx}" hidden></div>
                        </div>
                    `).join('')}
                </div>
                <div id="quiz-final-banner" hidden style="margin-top:1.25rem; padding:1.1rem; border-radius:12px; background:rgba(16,185,129,0.14); border:1px solid rgba(16,185,129,0.45);"></div>
            </div>
        `;

        container.scrollIntoView({ behavior: 'smooth', block: 'start' });

        document.getElementById('close-runner').addEventListener('click', () => {
            container.innerHTML = '';
        });

        container.querySelectorAll('.option-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const qIdx = parseInt(btn.dataset.qidx, 10);
                const oIdx = parseInt(btn.dataset.oidx, 10);
                const q = quizObj.preguntas[qIdx];
                const card = document.getElementById(`qcard-${qIdx}`);
                const buttons = card.querySelectorAll('.option-btn');
                if (buttons[0].disabled) return;

                buttons.forEach((b, i) => {
                    b.disabled = true;
                    if (i === q.correcta) b.classList.add('correct');
                    else if (i === oIdx) b.classList.add('wrong');
                });

                const isOk = oIdx === q.correcta;
                answered++;
                if (isOk) correctCount++;

                const fb = document.getElementById(`fb-${qIdx}`);
                fb.hidden = false;
                fb.classList.add(isOk ? 'ok' : 'bad');
                fb.innerHTML = `
                    <strong>${isOk ? '✓ ¡Correcto!' : '✗ Incorrecto — Respuesta correcta: ' + letras[q.correcta]}</strong><br>
                    ${q.explicacion}
                    <span class="feedback-ref">📌 Fuente: ${q.referencia}</span>
                `;

                document.getElementById('quiz-live-score').textContent =
                    `Respondidas: ${answered} / ${quizObj.preguntas.length} · Aciertos: ${correctCount}`;

                if (answered === quizObj.preguntas.length) {
                    saveScore(quizObj.id, correctCount, quizObj.preguntas.length);
                    updateGlobalProgress(DATA);
                    const pct = Math.round((correctCount * 100) / quizObj.preguntas.length);
                    const finalEl = document.getElementById('quiz-final-banner');
                    finalEl.hidden = false;
                    finalEl.innerHTML = `
                        <strong>🏁 Quiz finalizado: ${correctCount} / ${quizObj.preguntas.length} (${pct}%)</strong><br>
                        ${pct >= 80
                            ? 'Excelente dominio normativo y técnico. Estás bien preparado para defender este bloque ante el jurado.'
                            : 'Repasa las justificaciones marcadas en rojo y vuelve a intentarlo hasta superar el 80 %.'}
                    `;
                }
            });
        });
    }

    function renderDocumentos(DATA) {
        const root = document.getElementById('tab-documentos');
        root.innerHTML = `
            <div class="section-intro">
                <h2>📥 Documentos Descargables en Word (.docx)</h2>
                <p>Cada archivo Word incluye el compendio de estudio, el cuestionario completo listo para resolver o imprimir, y la hoja de respuestas con justificación normativa exacta.</p>
            </div>
            <div class="docs-grid">
                ${DATA.documentos.map(doc => `
                    <article class="doc-card">
                        <span class="tag-pill">${doc.etiqueta} · ${doc.preguntasCount} ítems</span>
                        <h3 style="margin:0.2rem 0 0; font-size:1.05rem;">${doc.titulo}</h3>
                        <p style="margin:0; color:var(--muted); font-size:0.87rem;">${doc.descripcion}</p>
                        <a href="${doc.archivo}" download class="btn-download">⬇️ Descargar Word (.docx)</a>
                    </article>
                `).join('')}
            </div>
        `;
    }

    function renderDefensa(DATA) {
        const root = document.getElementById('tab-defensa');
        const checks = getChecks();
        const cats = ['Todas', ...new Set(DATA.preguntasDefensa.map(d => d.categoria))];

        root.innerHTML = `
            <div class="section-intro">
                <h2>🎓 Preparación para Sustentación de Trabajo de Grado</h2>
                <p>Verifica la lista de chequeo previa a tu defensa y entrena con las 14 preguntas difíciles más frecuentes que formulan los jurados en física experimental y didáctica.</p>
            </div>

            <div class="checklist-box">
                <h3 style="margin:0 0 0.75rem;">✅ Lista de Chequeo Antes de Sustentar</h3>
                ${DATA.checklistDefensa.map((txt, idx) => {
                    const key = 'chk-' + idx;
                    const checked = !!checks[key];
                    return `
                        <label class="check-item ${checked ? 'done' : ''}">
                            <input type="checkbox" data-chk="${key}" ${checked ? 'checked' : ''}>
                            <span>${txt}</span>
                        </label>
                    `;
                }).join('')}
            </div>

            <h3 style="margin:1.5rem 0 0.75rem;">⚖️ Preguntas de Jurado y Respuestas Modelo</h3>
            <div class="filter-row" id="def-filters">
                ${cats.map((c, i) => `<button class="filter-chip ${i === 0 ? 'active' : ''}" data-cat="${c}">${c}</button>`).join('')}
            </div>
            <div id="def-list"></div>
        `;

        root.querySelectorAll('input[data-chk]').forEach(inp => {
            inp.addEventListener('change', () => {
                toggleCheck(inp.dataset.chk, inp.checked);
                inp.closest('.check-item').classList.toggle('done', inp.checked);
            });
        });

        const drawDef = (cat) => {
            const items = DATA.preguntasDefensa.filter(d => cat === 'Todas' || d.categoria === cat);
            document.getElementById('def-list').innerHTML = items.map((d, i) => `
                <article class="defense-card">
                    <span class="tag-pill">${d.categoria}</span>
                    <h3>${i + 1}. ${d.pregunta}</h3>
                    <button class="btn-outline toggle-def-btn" data-id="${d.id}">👁️ Ver respuesta modelo y qué evitar</button>
                    <div id="def-ans-${d.id}" hidden>
                        <div class="defense-answer"><strong>Respuesta modelo:</strong> ${d.respuestaModelo}</div>
                        <div class="defense-avoid"><strong>⚠️ Qué NO decir:</strong> ${d.evitar}</div>
                    </div>
                </article>
            `).join('');

            document.querySelectorAll('.toggle-def-btn').forEach(b => {
                b.addEventListener('click', () => {
                    const box = document.getElementById('def-ans-' + b.dataset.id);
                    box.hidden = !box.hidden;
                    b.textContent = box.hidden ? '👁️ Ver respuesta modelo y qué evitar' : '🔼 Ocultar respuesta modelo';
                });
            });
        };

        drawDef('Todas');
        root.querySelectorAll('#def-filters .filter-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                root.querySelectorAll('#def-filters .filter-chip').forEach(c => c.classList.remove('active'));
                chip.classList.add('active');
                drawDef(chip.dataset.cat);
            });
        });
    }

    function renderBibliografia(DATA) {
        const root = document.getElementById('tab-bibliografia');
        const cats = ['Todas', ...new Set(DATA.bibliografia.map(b => b.categoria))];

        root.innerHTML = `
            <div class="section-intro">
                <h2>📚 Libros, Normas y Artículos que Deben Conocer "Sí o Sí"</h2>
                <p>Bibliografía esencial para redactar el marco teórico/normativo del trabajo de grado y responder con solvencia cualquier pregunta del jurado.</p>
            </div>
            <div class="filter-row" id="bib-filters">
                ${cats.map((c, i) => `<button class="filter-chip ${i === 0 ? 'active' : ''}" data-cat="${c}">${c}</button>`).join('')}
            </div>
            <div class="bib-grid" id="bib-list"></div>
        `;

        const drawBib = (cat) => {
            const items = DATA.bibliografia.filter(b => cat === 'Todas' || b.categoria === cat);
            document.getElementById('bib-list').innerHTML = items.map(b => `
                <article class="bib-card">
                    <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
                        <span class="tag-pill ${b.prioridad.includes('OBLIGATORIO') ? 'must' : ''}">${b.prioridad}</span>
                        <span class="tag-pill">${b.categoria}</span>
                    </div>
                    <h3 style="margin:0.25rem 0 0; font-size:1.02rem;">${b.titulo}</h3>
                    <div style="font-size:0.82rem; color:var(--primary); font-weight:600;">${b.autor} (${b.anio})</div>
                    <p style="margin:0; font-size:0.87rem; color:#cbd5e1;"><strong>Por qué leerlo:</strong> ${b.porQueLeer}</p>
                </article>
            `).join('');
        };

        drawBib('Todas');
        root.querySelectorAll('#bib-filters .filter-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                root.querySelectorAll('#bib-filters .filter-chip').forEach(c => c.classList.remove('active'));
                chip.classList.add('active');
                drawBib(chip.dataset.cat);
            });
        });
    }
})();
