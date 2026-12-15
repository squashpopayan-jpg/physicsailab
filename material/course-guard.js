/**
 * PhysicsAILab — Universal Course Access Guard & Paywall
 * Control de acceso freemium: Vista previa de módulos/capítulos iniciales liberada
 * y bloqueo con candados (🔒) para todo el contenido restante.
 * Desbloqueo mediante clave de clase estudiantil, código de licencia personal o administrador.
 * Autor: Mg. Manuel Alejandro Obando — Universidad del Cauca
 */
(function() {
    'use strict';

    const ADMIN_MASTER_KEY = "OBANDO-ADMIN-2026";
    // Sincronización proactiva de claves en la nube (Firebase)
    try {
        fetch('https://squashpopayan-65e33-default-rtdb.firebaseio.com/physicsailab/student_keys_config/monthly_keys.json')
            .then(r => r.json())
            .then(data => {
                if (data && typeof data === 'object') {
                    localStorage.setItem('physicsailab_cloud_keys', JSON.stringify(data));
                }
            }).catch(() => {});
    } catch(e) {}

    const LAB_COURSE_IDS = [
        "pendulo",
        "venturi",
        "recorrido",
        "historia",
        "kids",
        "riel",
        "esp32_display",
        "calibre",
        "mavanzada",
        "labfluidos",
        "fabrica"
    ];
    const DEFAULT_COURSE_KEYS = {
        "mecanica": ["MECANICA-2026", "OBANDO-MEC-26", "MEC-QXN7-26"],
        "materiales": ["MATERIALES-2026", "SOLIDOS-UFOP-26", "MAT-DVCF-26"],
        "transformadores": ["TRANSFO-2026", "LAB-TRANS-26", "TRA-FXOL-26"],
        "ondas": ["ONDAS-2026", "VIBRACIONES-26", "OND-LVAR-26"],
        "neuro": ["RECABLEAR-2026", "NEURO-26", "NEU-FZ10-26"],
        "electromagnetismo": ["ELECTRO-2026", "FIET-EM-26", "ELE-1TAQ-26"],
        "ml": ["DATOS-IA-2026", "MACHINE-LEARNING-26", "ML-XZJD-26"],
        "cuantica": ["CUANTICA-2026", "MODERNA-26", "CUA-GE1J-26"],
        "retie": ["RETIE-2026", "NORMA-RETIE-26", "RET-LLP4-26"],
        "squash_sim": ["SQUASH-PRO-2026", "MANU-SQUASH-26", "SQU-PLLW-26"],
        "finanzas": ["FINANZAS-2026", "CUENTAS-CLARAS-26", "FIN-SEA8-26"],
        "termo": ["TERMO-2026", "CALOR-TERMO-26", "OBANDO-TERMO-26", "TER-E9WM-26"],
        "torneos": ["TORNEOS-2026", "SQUASH-POPAYAN-26", "SQUASH-TORNEOS-26", "TOR-KX9Q-26"],
        "laboratorio": ["LAB-PROYECTO-2026", "PROYECTO-LAB-26", "OBANDO-LAB-26", "LAB-7RAG-26"],
        "fluidos": ["FLUIDOS-2026", "BERNOULLI-26", "OBANDO-FLUIDOS-26", "FLU-CJTO-26"],
        "riel": ["RIEL-2026", "OBANDO-RIEL-26", "RIEL-AIRE-26", "MECANICA-RIEL-26", "RIE-9XKL-26"],
        "venturi": ["VENTURI-2026", "BERNOULLI-VENTURI-26", "OBANDO-VENTURI-26", "BERNOULLI-2026", "VEN-BQS2-26"],
        "pendulo": ["PENDULO-2026", "GRAVEDAD-26", "OBANDO-PENDULO-26", "FISICA-10-26", "PEN-A66O-26"],
        "guias": ["GUIAS-2026", "MONTAJES-26", "LAB-MONTAJES-26", "GUI-8MEI-26"],
        "ingles": ["INGLES-2026", "QUANTUM-ENGLISH-26", "LEAP-2026", "ING-WWUP-26"],
        "recorrido": ["RECORRIDO-2026", "DEPTO-FISICA-26", "OBANDO-RECORRIDO-26", "UNICAUCA-26", "REC-WERL-26"],
        "optica": ["OPTICA-2026", "FOTON-26", "OBANDO-OPTICA-26", "LUZ-RAYO-26", "MAXWELL-OPTICA-26", "OPT-ACB4-26"],
        "solido": ["SOLIDO-2026", "ESTADO-SOLIDO-26", "SOLIDOS-UFOP-26", "OBANDO-SOLIDO-26", "SOL-I5CX-26"],
        "faro": ["FARO-2026", "PODS-REACCION-26", "LUZ-FARO-26", "OBANDO-FARO-26", "FAR-PCK1-26"],
        "diagnosticas": ["DIAGNOSTICAS-2026", "PRUEBAS-26", "OBANDO-DIAG-26", "DIA-GHNR-26"],
        "squash_arbitraje": ["ARBITRAJE-2026", "SQUASH-REF-26", "MANU-REF-26", "WSF-REGLAS-26"],
        "fisicoquimica": ["FISICOQUIMICA-2026", "FQ-UNICAUCA-26", "OBANDO-FQ-26", "FQ-5XKP-26"],
        "mcuantica": ["MCUANTICA-2026", "DIRAC-QM-26", "OBANDO-QM-26", "MCQ-7821-26"],
        "moderna": ["MODERNA-2026", "RELATIVIDAD-26", "OBANDO-MOD-26", "MOD-9341-26"],
        "arduino": ["ARDUINO-2026", "CIRCUITOS-VIVOS-26", "OBANDO-ARD-26", "ARD-7291-26"],
        "protoboard": ["PROTOBOARD-2026", "PROTO-CIRCUITOS-26", "OBANDO-PROTO-26", "PRO-8412-26"],
        "dispositivos": ["DISPOSITIVOS-2026", "CIRCUITOS-SPICE-26", "OBANDO-DISP-26"],
        "kids": ["KIDS-2026", "FISICA-KIDS-26", "EXPLORADORES-26", "OBANDO-KIDS-26"],
        "historia": ["HISTORIA-2026", "CIENCIA-HIST-26", "OBANDO-HISTORIA-26", "SABER-2026", "BIENVENIDA-2026"],
        "resultados": ["INGFISICA2026", "RESULTADOS-2026", "RA-INGFISICA-26", "RES-IF-26"],
        "pec": ["LIBRE", "PEC-NOVIRAO", "NOVIRAO-2026"],
        "deducciones": ["DEDUCCIONES-2026", "FORMULA-26", "OBANDO-DED-26", "DED-F42M-26"],
        "pln": ["PLN-2026", "MAQUINAS-LEEN-26", "NLP-IA-26", "PLN-L37N-26"],
        "instalacion": ["OBRA-ELECTRICA-2026", "INSTALACION-2026", "OBANDO-OBRA-26", "INST-8492-26"],
        "esp32_display": ["ESP32-DISPLAY-2026", "OBANDO-ESP32-26", "ESP-DISP-26"],
        "oro": ["OBANDO-ADMIN-2026", "ORO-2026", "XAUUSD-2026", "OBANDO-ORO-26"],
        "calibre": ["CALIBRE-2026", "VERNIER-2026", "MICROMETRO-2026", "OBANDO-CAL-26"],
        "estatica": ["ESTATICA-2026", "OBANDO-ESTATICA-26", "EST-7K9A-26"],
        "transductores": ["TRANSDUCTORES-2026", "OBANDO-TRANS-26", "TRA-9M4Z-26"],
        "control": ["CONTROL-2026", "SISTEMAS-CONTROL-26", "CTR-3L8P-26"],
        "rozamiento": ["ROZAMIENTO-2026", "OBANDO-FRICCION-26", "ROZ-5V2D-26"],
        "lanzapelotas": ["LANZADORA-2026", "SQUASH-LANZADORA-26", "LAN-8X1C-26"],
        "mavanzada": ["MAVANZADA-2026", "MECANICA-AVANZADA-26", "OBANDO-MAV-26"],
        "labfluidos": ["LABFLUIDOS-2026", "FLUIDOS-LAB-26", "OBANDO-LFL-26"],
        "fabrica": ["FABRICA-2026", "SQUASH-FABRICA-26", "OBANDO-FAB-26"]
    };

    function getCurrentCourseId() {
        const p = decodeURIComponent(location.pathname.toLowerCase());
        const m = p.match(/1_cursos\/([^\/]+)/);
        if (m && m[1]) {
            const raw = m[1];
            if (raw === 'manu_squash_arbitraje' || raw === 'squash_arbitraje' || raw === 'arbitraje') return 'squash_arbitraje';
            if (raw === 'squash' || raw === 'squash-sim') return 'squash_sim';
            if (raw === 'hbn-mc' || raw === 'hbn_mc') return 'hbn_mc';
            if (raw === 'moderna') return 'moderna';
            if (raw === 'arduino') return 'arduino';
            if (raw === 'protoboard' || raw === 'protoboard-laboratorio') return 'protoboard';
            if (raw === 'fisicoquimica') return 'fisicoquimica';
            if (raw === 'mcuantica') return 'mcuantica';
            if (raw === 'kids') return 'kids';
            if (raw === 'resultados' || raw === 'resultado') return 'resultados';
            if (raw === 'pec' || raw === 'novirao') return 'pec';
            if (raw === 'deducciones' || raw === 'formula-por-dentro') return 'deducciones';
            if (raw === 'pln' || raw === 'maquinas-que-leen') return 'pln';
            if (raw === 'instalacion' || raw === 'obra-electrica') return 'instalacion';
            if (raw === 'esp32_display' || raw === 'esp32-display') return 'esp32_display';
            if (raw === 'oro' || raw === 'oro-con-metodo') return 'oro';
            if (raw === 'calibre' || raw === 'calibrador' || raw === 'vernier' || raw === 'metrologia') return 'calibre';
            if (raw === 'estatica') return 'estatica';
            if (raw === 'transductores') return 'transductores';
            if (raw === 'control') return 'control';
            if (raw === 'rozamiento') return 'rozamiento';
            if (raw === 'lanzapelotas' || raw === 'lanzadora') return 'lanzapelotas';
            if (raw === 'mavanzada' || raw === 'mecanica_avanzada') return 'mavanzada';
            if (raw === 'labfluidos' || raw === 'lab_fluidos') return 'labfluidos';
            if (raw === 'fabrica' || raw === 'fabrica-squash' || raw === 'fabrica_squash') return 'fabrica';
            return raw;
        }

        if (p.includes('/1_cursos/fabrica') || p.includes('fabrica-squash') || p.includes('fabrica_squash')) return 'fabrica';
        if (p.includes('/1_cursos/mavanzada') || p.includes('mecanica_avanzada') || p.includes('mavanzada')) return 'mavanzada';
        if (p.includes('/1_cursos/labfluidos') || p.includes('laboratorio_fluidos') || p.includes('labfluidos')) return 'labfluidos';
        if (p.includes('/1_cursos/estatica') || p.includes('estatica')) return 'estatica';
        if (p.includes('/1_cursos/transductores') || p.includes('transductores')) return 'transductores';
        if (p.includes('/1_cursos/control') || p.includes('sistemas-control')) return 'control';
        if (p.includes('/1_cursos/rozamiento') || p.includes('rozamiento') || p.includes('friccion')) return 'rozamiento';
        if (p.includes('/1_cursos/lanzapelotas') || p.includes('lanzapelotas') || p.includes('lanzadora')) return 'lanzapelotas';
        if (p.includes('/1_cursos/calibre') || p.includes('calibrador') || p.includes('vernier') || p.includes('micrometro') || p.includes('metrologia')) return 'calibre';
        if (p.includes('/1_cursos/oro') || p.includes('oro-con-metodo') || p.includes('/oro/')) return 'oro';
        if (p.includes('esp32_display') || p.includes('esp32-display') || p.includes('guia-esp32-display') || p.includes('ojo-de-murcielago')) return 'esp32_display';
        if (p.includes('/instalacion/') || p.includes('obra-electrica') || p.includes('obra_electrica')) return 'instalacion';
        if (p.includes('deducciones') || p.includes('formula-por-dentro')) return 'deducciones';
        if (/(?:^|\/)pln(?:\/|\.|$)/.test(p) || p.includes('maquinas-que-leen')) return 'pln';
        if (p.includes('historia') || p.includes('saber')) return 'historia';
        if (p.includes('solido') || p.includes('estado-solido')) return 'solido';
        if (p.includes('arbitraje') || p.includes('manu_squash_arbitraje')) return 'squash_arbitraje';
        if (p.includes('faro')) return 'faro';
        if (p.includes('diagnostica')) return 'diagnosticas';
        if (p.includes('optica')) return 'optica';
        if (p.includes('mecanica')) return 'mecanica';
        if (p.includes('riel')) return 'riel';
        if (p.includes('pendulo')) return 'pendulo';
        if (p.includes('venturi')) return 'venturi';
        if (p.includes('transformador')) return 'transformadores';
        if (p.includes('onda') || p.includes('vibraci')) return 'ondas';
        if (p.includes('material')) return 'materiales';
        if (p.includes('electro')) return 'electromagnetismo';
        if (p.includes('cuantica')) return 'cuantica';
        if (p.includes('retie') || p.includes('cableado')) return 'retie';
        if (p.includes('squash')) return 'squash_sim';
        if (p.includes('finanzas') || p.includes('cuentas-claras')) return 'finanzas';
        if (p.includes('termo')) return 'termo';
        if (p.includes('torneo')) return 'torneos';
        if (p.includes('bolsillo') || p.includes('laboratorio-bolsillo') || p.includes('/laboratorio/')) return 'laboratorio';
        if (p.includes('fluido')) return 'fluidos';
        if (p.includes('guia') || p.includes('montaje')) return 'guias';
        if (p.includes('ingles') || p.includes('english')) return 'ingles';
        if (p.includes('recorrido')) return 'recorrido';
        if (p.includes('/ml/')) return 'ml';
        if (p.includes('/neuro/')) return 'neuro';
        if (p.includes('moderna')) return 'moderna';
        if (p.includes('arduino') || p.includes('circuitos-vivos')) return 'arduino';
        if (p.includes('protoboard')) return 'protoboard';
        if (p.includes('fisicoquimica')) return 'fisicoquimica';
        if (p.includes('mcuantica')) return 'mcuantica';
        if (p.includes('kids')) return 'kids';
        if (p.includes('resultados') || p.includes('resultado')) return 'resultados';
        if (p.includes('/pec/') || p.includes('tejiendo-pec') || p.includes('pec')) return 'pec';

        const t = (document.title || '').toLowerCase();
        if (t.includes('ojo de murciélago') || t.includes('ojo de murcielago') || (t.includes('esp32') && (t.includes('display') || t.includes('pantalla') || t.includes('hc-sr04')))) return 'esp32_display';
        if (t.includes('la fórmula por dentro') || t.includes('la formula por dentro')) return 'deducciones';
        if (t.includes('máquinas que leen') || t.includes('maquinas que leen')) return 'pln';
        if (t.includes('historia') || t.includes('llegamos a saber') || t.includes('saber')) return 'historia';
        if ((t.includes('resultado') && t.includes('aprendizaje')) || t.includes('resultados de aprendizaje')) return 'resultados';
        if (t.includes('tejiendo el pec') || (t.includes('pec') && t.includes('novirao')) || t.includes('proceso educativo comunitario')) return 'pec';
        if (t.includes('sólido') || t.includes('solido')) return 'solido';
        if (t.includes('arbitraje')) return 'squash_arbitraje';
        if (t.includes('faro')) return 'faro';
        if (t.includes('diagnostica')) return 'diagnosticas';
        if (t.includes('óptica') || t.includes('optica')) return 'optica';
        if (t.includes('mecánica avanzada') || t.includes('mecanica avanzada')) return 'mavanzada';
        if (t.includes('laboratorio de fluidos')) return 'labfluidos';
        if (t.includes('mecánica') || t.includes('mecanica')) return 'mecanica';
        if (t.includes('riel')) return 'riel';
        if (t.includes('péndulo') || t.includes('pendulo')) return 'pendulo';
        if (t.includes('venturi')) return 'venturi';
        if (t.includes('transformador')) return 'transformadores';
        if (t.includes('onda') || t.includes('vibraci')) return 'ondas';
        if (t.includes('material')) return 'materiales';
        if (t.includes('electro')) return 'electromagnetismo';
        if (t.includes('cuántica') || t.includes('cuantica')) return 'cuantica';
        if (t.includes('obra eléctrica') || t.includes('obra electrica') || t.includes('instalación residencial') || t.includes('instalacion residencial')) return 'instalacion';
        if (t.includes('retie') || t.includes('cableado')) return 'retie';
        if (t.includes('fábrica de squash') || t.includes('fabrica de squash')) return 'fabrica';
        if (t.includes('squash')) return 'squash_sim';
        if (t.includes('finanzas') || t.includes('cuentas claras')) return 'finanzas';
        if (t.includes('termodin') || t.includes('termo')) return 'termo';
        if (t.includes('torneo')) return 'torneos';
        if (t.includes('bolsillo')) return 'laboratorio';
        if (t.includes('fluido')) return 'fluidos';
        if (t.includes('guía') || t.includes('guia')) return 'guias';
        if (t.includes('english') || t.includes('inglés')) return 'ingles';
        if (t.includes('recorrido')) return 'recorrido';
        if (t.includes('moderna') || t.includes('relatividad')) return 'moderna';
        if (t.includes('arduino') || t.includes('circuitos vivos')) return 'arduino';
        if (t.includes('protoboard')) return 'protoboard';
        if (t.includes('fisicoquímica') || t.includes('fisicoquimica')) return 'fisicoquimica';
        if (t.includes('oro con método') || t.includes('oro con metodo') || t.includes('xauusd')) return 'oro';
        if (t.includes('vernier') || t.includes('micrómetro') || t.includes('micrometro') || t.includes('calibrador') || t.includes('metrología') || t.includes('metrologia')) return 'calibre';
        if (t.includes('estática') || t.includes('estatica')) return 'estatica';
        if (t.includes('transductor') || t.includes('sensores y acondicionamiento')) return 'transductores';
        if (t.includes('sistemas de control') || t.includes('teoría de control') || t.includes('teoria de control')) return 'control';
        if (t.includes('rozamiento') || t.includes('plano inclinado')) return 'rozamiento';
        if (t.includes('lanzapelotas') || t.includes('lanzadora de pelotas') || t.includes('máquina lanzapelotas') || t.includes('maquina lanzapelotas')) return 'lanzapelotas';

        return 'general';
    }

    function isUnlocked() {
        const cId = getCurrentCourseId();
        // Proyecto privado del profesor: solo accesible si se ha iniciado sesión como Administrador
        if (cId === 'oro') {
            return localStorage.getItem('physicsailab_admin') === 'true';
        }
        // Cursos 100% liberados y cortesías de bienvenida:
        if (cId === 'venturi' || cId === 'pendulo' || cId === 'recorrido' || cId === 'historia' || cId === 'kids' || cId === 'riel' || cId === 'pec' || cId === 'calibre' || cId === 'mavanzada' || cId === 'labfluidos' || cId === 'fabrica') return true;
        if (LAB_COURSE_IDS.includes(cId)) return true;

        try {
            // 1. Modo Administrador General (Profesor Obando): todo liberado
            const isPreviewTesting = location.search.includes('preview=1') || location.search.includes('demo=1') || localStorage.getItem('physicsailab_force_preview') === 'true';
            if (isPreviewTesting) return false;
            if (localStorage.getItem('physicsailab_admin') === 'true') return true;
            if (localStorage.getItem('physicsailab_unlocked_all') === 'true') return true;

            // 2. Revisar licencias propias activadas en ESTE navegador (Subscriptores y compras)
            const licenses = JSON.parse(localStorage.getItem('physicsailab_my_licenses') || '[]');
            if (Array.isArray(licenses)) {
                const hasActive = licenses.some(lic => {
                    const matchCourse = lic.cursoId === cId || lic.cursoId === 'todos' || lic.curso === cId;
                    const isActive = !lic.estado || lic.estado === 'activo' || lic.estado === 'aprobado';
                    if (!matchCourse || !isActive) return false;
                    // Los suscriptores no se bloquean con la rotación mensual
                    if (lic.tipo === 'suscripcion' || lic.esSuscripcion) {
                        if (lic.expiraEn && Date.now() > lic.expiraEn) return false;
                        return true;
                    }
                    return true;
                });
                if (hasActive) return true;
            }

            // 3. Revisar caducidad mensual (1 mes = 30 días) de clave de alumno
            const unlockInfo = JSON.parse(localStorage.getItem('unlocked_info_' + cId) || 'null');
            if (unlockInfo) {
                // Si el docente forzó rotación mensual de claves:
                const rotationTs = parseInt(localStorage.getItem('physicsailab_key_rotation_ts') || '0', 10);
                if (rotationTs > 0 && unlockInfo.unlockedAt && unlockInfo.unlockedAt < rotationTs) {
                    setCourseUnlocked(cId, false);
                    return false;
                }
                // Si pasaron los 30 días del ciclo mensual:
                if (unlockInfo.expiresAt && Date.now() > unlockInfo.expiresAt) {
                    setCourseUnlocked(cId, false);
                    return false;
                }
                return true;
            }

            // 4. Desbloqueo específico anterior
            const unlockedList = JSON.parse(localStorage.getItem('physicsailab_unlocked_courses') || '[]');
            if (unlockedList.includes(cId) || localStorage.getItem('unlocked_course_' + cId) === 'true') {
                return true;
            }

            return false;
        } catch(e) {
            return false;
        }
    }

    function setCourseUnlocked(cId, val, isSub = false) {
        try {
            let list = JSON.parse(localStorage.getItem('physicsailab_unlocked_courses') || '[]');
            if (val) {
                if (!list.includes(cId)) list.push(cId);
                localStorage.setItem('unlocked_course_' + cId, 'true');
                const now = Date.now();
                // Si hubo una rotación previa, asegurar que unlockedAt sea posterior para no rebloquear falsamente:
                const rotTs = parseInt(localStorage.getItem('physicsailab_key_rotation_ts') || '0', 10);
                const safeUnlockAt = (rotTs >= now) ? (rotTs + 2000) : now;
                const unlockInfo = {
                    cId: cId,
                    unlockedAt: safeUnlockAt,
                    expiresAt: safeUnlockAt + (isSub ? (365 * 24 * 60 * 60 * 1000) : (60 * 24 * 60 * 60 * 1000)),
                    isSubscription: !!isSub,
                    month: new Date().toISOString().slice(0, 7)
                };
                localStorage.setItem('unlocked_info_' + cId, JSON.stringify(unlockInfo));
            } else {
                list = list.filter(id => id !== cId);
                localStorage.removeItem('unlocked_course_' + cId);
                localStorage.removeItem('unlocked_info_' + cId);
                // IMPORTANTE: NO borrar physicsailab_admin ni physicsailab_unlocked_all al relockear un curso individual
            }
            localStorage.setItem('physicsailab_unlocked_courses', JSON.stringify(list));
        } catch(e) {}
    }

    function setUnlocked(val) {
        const cId = getCurrentCourseId();
        setCourseUnlocked(cId, val);
    }

    // Identificar tipo de curso
    const courseId = getCurrentCourseId();
    const isTransformadores = courseId === 'transformadores' || !!document.querySelector('#benchSvg');
    const isSquash = courseId === 'squash_sim' || !!document.querySelector('#courtTop');
    const isVenturi = courseId === 'venturi';
    const isPendulo = courseId === 'pendulo' || !!document.querySelector('nav a[data-tab="matematico"]');
    const isIngles = courseId === 'ingles' || !!document.querySelector('.stepper');
    const isTorneos = courseId === 'torneos' || location.pathname.includes('/torneos/') || document.title.toLowerCase().includes('torneo') || !!document.querySelector('.sapp, .shdr, .sc-panel');
    const isResultados = courseId === 'resultados' || location.pathname.includes('/resultados/') || document.title.toLowerCase().includes('resultados de aprendizaje');
    const isArbitraje = courseId === 'squash_arbitraje';
    const isFaro = courseId === 'faro' || !!document.querySelector('.indice');
    const isRecorrido = courseId === 'recorrido';
    const isPec = courseId === 'pec' || location.pathname.includes('/pec/') || document.title.toLowerCase().includes('tejiendo el pec');
    const isInstalacion = courseId === 'instalacion' || location.pathname.includes('/instalacion/') || !!document.querySelector('.pasos, #pasos');
    const isOro = courseId === 'oro' || location.pathname.includes('/1_cursos/oro') || document.title.toLowerCase().includes('oro con método') || document.title.toLowerCase().includes('oro con metodo');

    // Inyectar estilos CSS del modal, candados y barras
    const css = `
        
        /* Estilos de bloqueo estricto para Manual de Taller Faro */
        .pg-faro-locked {
            filter: blur(12px) grayscale(75%) !important;
            opacity: 0.22 !important;
            pointer-events: none !important;
            user-select: none !important;
            max-height: 220px !important;
            overflow: hidden !important;
            margin-bottom: 2rem !important;
            position: relative !important;
        }
        .pg-faro-barrier-card {
            background: linear-gradient(135deg, rgba(15, 23, 42, 0.95), rgba(30, 41, 59, 0.98)) !important;
            border: 2px solid rgba(245, 158, 11, 0.6) !important;
            border-radius: 16px !important;
            padding: 2.2rem 1.75rem !important;
            margin: 2.5rem auto !important;
            max-width: 820px !important;
            text-align: center !important;
            box-shadow: 0 15px 40px rgba(0,0,0,0.6), 0 0 30px rgba(245, 158, 11, 0.15) !important;
            position: relative !important;
            z-index: 100 !important;
        }
        .pg-faro-barrier-card h3 {
            color: #ffffff !important;
            font-size: 1.35rem !important;
            margin: 0.5rem 0 0.5rem !important;
        }
        .pg-faro-barrier-card p {
            color: #cbd5e1 !important;
            font-size: 0.92rem !important;
            line-height: 1.55 !important;
            max-width: 650px !important;
            margin: 0 auto 1.35rem !important;
        }

        /* Candados y tags en navegación */
        .pg-lock-pill {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            font-size: 0.82rem;
            line-height: 1;
            margin-left: auto;
            opacity: 0.9;
            filter: drop-shadow(0 1px 3px rgba(0,0,0,0.4));
            transition: transform 0.2s;
            pointer-events: none;
        }
        .toc a.pg-locked, #toc a.pg-locked {
            position: relative;
            opacity: 0.85;
            padding-right: 28px !important;
        }
        .toc a.pg-locked .pg-lock-pill, #toc a.pg-locked .pg-lock-pill {
            position: absolute;
            right: 8px;
            top: 50%;
            transform: translateY(-50%);
        }
        .toc a.pg-locked:hover, #toc a.pg-locked:hover {
            opacity: 1;
            background: rgba(245, 158, 11, 0.08) !important;
        }
        .toc a.pg-locked:hover .pg-lock-pill, #toc a.pg-locked:hover .pg-lock-pill {
            transform: translateY(-50%) scale(1.25);
        }

        /* Home cards bloqueadas */
        .home-card.pg-locked {
            position: relative;
            border-color: rgba(245, 158, 11, 0.25) !important;
            opacity: 0.9;
        }
        .home-card.pg-locked:hover {
            border-color: #F59E0B !important;
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(245, 158, 11, 0.12);
        }
        .home-card-lock-badge {
            position: absolute;
            top: 10px;
            right: 10px;
            background: rgba(245, 158, 11, 0.18);
            border: 1px solid rgba(245, 158, 11, 0.45);
            color: #F59E0B;
            font-size: 11px;
            font-weight: 700;
            padding: 2px 7px;
            border-radius: 9999px;
            display: inline-flex;
            align-items: center;
            gap: 4px;
            pointer-events: none;
            line-height: 1.2;
            letter-spacing: 0.3px;
        }

        /* Botón siguiente bloqueado */
        .ch-nav a.pg-locked, nav.ch-nav a.pg-locked {
            opacity: 0.85;
            border-color: rgba(245, 158, 11, 0.3) !important;
        }
        .ch-nav a.pg-locked .pg-lock-pill {
            margin-left: 6px;
        }

        /* Pestañas de laboratorio bloqueadas */
        .nav a.pg-locked-tab, nav a.pg-locked-tab {
            opacity: 0.85;
            position: relative;
        }
        .nav a.pg-locked-tab .pg-lock-pill, nav a.pg-locked-tab .pg-lock-pill {
            margin-left: 5px;
            font-size: 0.78rem;
        }
        .nav a.pg-locked-tab:hover, nav a.pg-locked-tab:hover {
            color: #F59E0B;
        }

        /* Squash y controles especiales */
        .pg-squash-demo-banner {
            background: linear-gradient(135deg, rgba(245, 158, 11, 0.15), rgba(15, 23, 42, 0.9));
            border: 1px solid rgba(245, 158, 11, 0.4);
            border-radius: 12px;
            padding: 0.75rem 1rem;
            margin-bottom: 1rem;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 1rem;
            font-size: 0.85rem;
            color: #F1F5F9;
            box-shadow: 0 4px 15px rgba(0,0,0,0.3);
        }
        .pg-squash-demo-banner strong { color: #F59E0B; }
        .pg-squash-demo-banner button {
            background: linear-gradient(135deg, #F59E0B, #D97706);
            color: #0A0E17;
            font-weight: 700;
            font-size: 0.8rem;
            border: none;
            padding: 0.35rem 0.85rem;
            border-radius: 9999px;
            cursor: pointer;
            white-space: nowrap;
            transition: opacity 0.2s;
        }
        .pg-squash-demo-banner button:hover { opacity: 0.85; }
        .pg-locked-control {
            position: relative;
            cursor: not-allowed !important;
            opacity: 0.55 !important;
        }

        /* Bloqueo activo de fondo mientras el Paywall está visible */
        body.pg-barrier-active .mainwrap,
        body.pg-barrier-active main,
        body.pg-barrier-active .content,
        body.pg-barrier-active .page-section,
        body.pg-barrier-active .chapter,
        body.pg-barrier-active section {
            filter: blur(14px) grayscale(75%) !important;
            pointer-events: none !important;
            user-select: none !important;
        }

        /* Floating Top Bar */
        .pg-top-bar {
            position: fixed;
            top: 10px;
            right: 14px;
            z-index: 999999;
            display: flex;
            align-items: center;
            gap: 0.55rem;
            padding: 0.32rem 0.8rem;
            background: rgba(15, 23, 42, 0.92);
            backdrop-filter: blur(10px);
            -webkit-backdrop-filter: blur(10px);
            border: 1px solid rgba(245, 158, 11, 0.45);
            border-radius: 9999px;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            font-size: 0.78rem;
            color: #F8FAFC;
            box-shadow: 0 4px 20px rgba(0,0,0,0.35);
            transition: transform 0.28s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.28s ease, background 0.2s, padding 0.2s;
            max-width: calc(100vw - 24px);
        }
        .pg-top-bar.unlocked {
            border-color: rgba(16, 185, 129, 0.45);
            background: rgba(6, 78, 59, 0.92);
        }
        .pg-top-bar.pg-hidden-scroll {
            transform: translateY(-160%) !important;
            opacity: 0 !important;
            pointer-events: none !important;
        }
        .pg-top-bar.minimized {
            padding: 0.25rem 0.55rem !important;
            gap: 0.35rem !important;
            cursor: pointer;
            box-shadow: 0 2px 12px rgba(0,0,0,0.4) !important;
            background: rgba(15, 23, 42, 0.88) !important;
            border-color: rgba(255, 255, 255, 0.2) !important;
            user-select: none;
        }
        .pg-top-bar.unlocked.minimized {
            background: rgba(6, 78, 59, 0.88) !important;
            border-color: rgba(16, 185, 129, 0.5) !important;
        }
        .pg-top-bar strong {
            color: #F59E0B;
        }
        .pg-top-bar.unlocked strong {
            color: #34D399;
        }
        .pg-top-bar button {
            background: linear-gradient(135deg, #F59E0B, #D97706);
            color: #0A0E17;
            font-weight: 700;
            font-size: 0.74rem;
            border: none;
            padding: 0.25rem 0.65rem;
            border-radius: 9999px;
            cursor: pointer;
            transition: opacity 0.2s, transform 0.15s;
            white-space: nowrap;
        }
        .pg-top-bar button:hover { opacity: 0.9; }
        .pg-top-bar.unlocked button {
            background: rgba(255, 255, 255, 0.16);
            color: #fff;
            border: 1px solid rgba(255, 255, 255, 0.25);
        }
        .pg-top-bar .pg-btn-minimize {
            background: transparent !important;
            border: none !important;
            color: rgba(255, 255, 255, 0.65) !important;
            font-size: 0.85rem !important;
            padding: 0 3px !important;
            line-height: 1 !important;
            cursor: pointer !important;
            margin-left: 2px !important;
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            border-radius: 50% !important;
            width: 18px !important;
            height: 18px !important;
            transition: color 0.15s, background 0.15s !important;
        }
        .pg-top-bar .pg-btn-minimize:hover {
            color: #fff !important;
            background: rgba(255, 255, 255, 0.15) !important;
        }
        @media (max-width: 768px) {
            .pg-top-bar {
                top: 8px;
                right: 8px;
                font-size: 0.72rem;
                padding: 0.22rem 0.6rem;
                gap: 0.4rem;
            }
            .pg-top-bar button {
                padding: 0.2rem 0.5rem;
                font-size: 0.7rem;
            }
            .pg-top-bar.minimized {
                padding: 0.2rem 0.45rem !important;
            }
        }

        /* Barra flotante no invasiva para Torneos Squash Popayán (arriba a la derecha para no tapar navegación ni controles) */
        .pg-top-bar.pg-torneos-bar {
            top: 10px !important;
            bottom: auto !important;
            right: 10px !important;
            left: auto !important;
            z-index: 100 !important;
            gap: 0.45rem !important;
            padding: 0.25rem 0.65rem !important;
            font-size: 0.74rem !important;
            border-radius: 9999px !important;
            background: rgba(10, 18, 30, 0.94) !important;
            border: 1px solid rgba(0, 207, 255, 0.35) !important;
            box-shadow: 0 4px 16px rgba(0, 0, 0, 0.6) !important;
            backdrop-filter: blur(8px) !important;
            max-width: calc(100vw - 24px) !important;
        }
        .pg-top-bar.pg-torneos-bar.minimized {
            padding: 0.2rem 0.45rem !important;
            background: rgba(10, 18, 30, 0.88) !important;
            gap: 0.25rem !important;
        }
        .pg-top-bar.pg-torneos-bar .pg-course-return {
            color: #6b8bab;
            text-decoration: none;
            font-weight: 600;
            font-size: 0.72rem;
            margin-right: 4px;
            display: inline-flex;
            align-items: center;
            gap: 3px;
        }
        .pg-top-bar.pg-torneos-bar .pg-course-return:hover {
            color: #00cfff;
        }
        .pg-top-bar.pg-torneos-bar .pg-toggle-min {
            background: transparent !important;
            border: none !important;
            color: #6b8bab !important;
            cursor: pointer !important;
            font-size: 0.75rem !important;
            padding: 0 3px !important;
            line-height: 1 !important;
        }
        .pg-top-bar.pg-torneos-bar .pg-toggle-min:hover {
            color: #fff !important;
        }
        body:has(.sapp) .pg-top-bar.pg-torneos-bar,
        body:has(.ovl) .pg-top-bar.pg-torneos-bar,
        .sapp ~ .pg-top-bar,
        .sapp-open .pg-top-bar {
            display: none !important;
        }

        /* Modal Paywall Overlay */
        .pg-overlay {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            z-index: 1000000;
            background: rgba(10, 14, 23, 0.85);
            backdrop-filter: blur(10px);
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 1rem;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            animation: pgFadeIn 0.22s ease forwards;
        }
        @keyframes pgFadeIn {
            from { opacity: 0; transform: scale(0.98); }
            to { opacity: 1; transform: scale(1); }
        }
        .pg-modal {
            background: linear-gradient(160deg, #111827 0%, #0F172A 100%);
            border: 1px solid rgba(56, 189, 248, 0.35);
            border-radius: 20px;
            max-width: 550px;
            width: 100%;
            padding: 2rem;
            color: #F3F4F6;
            box-shadow: 0 25px 60px rgba(0,0,0,0.7), 0 0 40px rgba(56, 189, 248, 0.15);
            position: relative;
            max-height: 90vh;
            overflow-y: auto;
        }
        .pg-close {
            position: absolute;
            top: 1rem;
            right: 1.25rem;
            background: none;
            border: none;
            color: #94A3B8;
            font-size: 1.5rem;
            cursor: pointer;
            line-height: 1;
            padding: 0.25rem;
        }
        .pg-close:hover { color: #fff; }

        .pg-badge {
            display: inline-flex;
            align-items: center;
            gap: 0.4rem;
            padding: 0.3rem 0.75rem;
            border-radius: 9999px;
            font-size: 0.75rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            background: rgba(245, 158, 11, 0.15);
            color: #F59E0B;
            border: 1px solid rgba(245, 158, 11, 0.3);
            margin-bottom: 0.75rem;
        }
        .pg-title {
            font-size: 1.45rem;
            font-weight: 800;
            color: #fff;
            margin-bottom: 0.5rem;
            line-height: 1.25;
        }
        .pg-desc {
            color: #94A3B8;
            font-size: 0.9rem;
            line-height: 1.5;
            margin-bottom: 1.35rem;
        }

        /* Sección Estudiante */
        .pg-card-student {
            background: rgba(16, 185, 129, 0.08);
            border: 1px solid rgba(16, 185, 129, 0.3);
            border-radius: 14px;
            padding: 1.15rem;
            margin-bottom: 1.15rem;
        }
        .pg-card-student h4 {
            font-size: 0.95rem;
            color: #34D399;
            margin-bottom: 0.35rem;
            display: flex;
            align-items: center;
            gap: 0.4rem;
        }
        .pg-card-student p {
            font-size: 0.82rem;
            color: #94A3B8;
            margin-bottom: 0.75rem;
            line-height: 1.4;
        }
        .pg-input-group {
            display: flex;
            gap: 0.5rem;
        }
        .pg-input {
            flex: 1;
            background: rgba(0, 0, 0, 0.4);
            border: 1px solid rgba(255, 255, 255, 0.15);
            border-radius: 8px;
            padding: 0.55rem 0.85rem;
            color: #fff;
            font-size: 0.88rem;
            outline: none;
            transition: border-color 0.2s;
        }
        .pg-input:focus {
            border-color: #34D399;
        }
        .pg-btn-unlock {
            background: linear-gradient(135deg, #10B981, #059669);
            color: #fff;
            font-weight: 700;
            font-size: 0.88rem;
            border: none;
            border-radius: 8px;
            padding: 0.55rem 1rem;
            cursor: pointer;
            white-space: nowrap;
            transition: opacity 0.2s;
        }
        .pg-btn-unlock:hover { opacity: 0.9; }

        /* Sección Compra / Cupones */
        .pg-card-buy {
            background: rgba(255, 255, 255, 0.03);
            border: 1px solid rgba(255, 255, 255, 0.08);
            border-radius: 14px;
            padding: 1.15rem;
            margin-bottom: 1.15rem;
        }
        .pg-card-buy h4 {
            font-size: 0.95rem;
            color: #F1F5F9;
            margin-bottom: 0.35rem;
            display: flex;
            align-items: center;
            gap: 0.4rem;
        }
        .pg-card-buy p {
            font-size: 0.82rem;
            color: #94A3B8;
            margin-bottom: 0.75rem;
            line-height: 1.4;
        }
        .pg-coupon-pill {
            display: inline-flex;
            align-items: center;
            gap: 0.35rem;
            background: rgba(245, 158, 11, 0.12);
            border: 1px dashed rgba(245, 158, 11, 0.4);
            color: #FBBF24;
            font-size: 0.78rem;
            font-weight: 600;
            padding: 0.35rem 0.75rem;
            border-radius: 8px;
            margin-bottom: 0.85rem;
        }
        .pg-buy-actions {
            display: flex;
            flex-direction: column;
            gap: 0.5rem;
        }
        .pg-btn-buy {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 0.5rem;
            background: linear-gradient(135deg, #38BDF8, #818CF8);
            color: #0A0E17;
            font-weight: 700;
            font-size: 0.9rem;
            padding: 0.65rem 1rem;
            border-radius: 8px;
            text-decoration: none;
            cursor: pointer;
            transition: transform 0.2s, opacity 0.2s;
        }
        .pg-btn-buy:hover {
            transform: translateY(-1px);
            opacity: 0.95;
        }
        .pg-btn-whatsapp {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 0.5rem;
            background: rgba(255, 255, 255, 0.06);
            border: 1px solid rgba(52, 211, 153, 0.3);
            color: #34D399;
            font-size: 0.85rem;
            padding: 0.5rem 1rem;
            border-radius: 8px;
            text-decoration: none;
        }
        .pg-btn-whatsapp:hover {
            background: rgba(52, 211, 153, 0.1);
        }

        
        @media (max-width: 768px) {
            .pg-modal {
                padding: 1.35rem 1rem !important;
                width: 94% !important;
                max-width: 94% !important;
                max-height: 85vh !important;
                max-height: 85dvh !important;
                border-radius: 16px !important;
            }
            .pg-input {
                font-size: 16px !important; /* Previene auto-zoom en iOS Safari */
                min-height: 44px;
            }
            .pg-input-group {
                flex-direction: column !important;
                gap: 0.5rem !important;
            }
            .pg-btn-unlock {
                width: 100% !important;
                padding: 0.75rem !important;
                min-height: 44px !important;
                justify-content: center;
            }
            .pg-buy-actions {
                flex-direction: column !important;
            }
            .pg-btn-buy, .pg-btn-whatsapp {
                width: 100% !important;
                box-sizing: border-box !important;
                text-align: center !important;
                min-height: 44px !important;
                justify-content: center;
            }
        }

        /* Toast feedback */
        .pg-toast {
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            z-index: 2000000;
            background: #111827;
            color: #fff;
            padding: 0.75rem 1.5rem;
            border-radius: 12px;
            border: 1px solid #38BDF8;
            font-size: 0.9rem;
            box-shadow: 0 10px 30px rgba(0,0,0,0.6);
            animation: pgFadeIn 0.2s ease;
        }
        .pg-toast.success { border-color: #10B981; color: #A7F3D0; }
        .pg-toast.error { border-color: #EF4444; color: #FCA5A5; }
        .pg-toast.info { border-color: #38BDF8; color: #BAE6FD; }
    `;

    const styleEl = document.createElement('style');
    styleEl.textContent = css;
    document.head.appendChild(styleEl);

    // Toast helper
    function showToast(msg, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `pg-toast ${type}`;
        toast.innerHTML = msg;
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 4000);
    }

    // ========================================================
    // EXPULSIÓN Y RETORNO SEGURO A VISTA PREVIA GRATUITA
    // ========================================================
    function enforceFreePreviewState() {
        if (isUnlocked()) return;

        const cId = getCurrentCourseId();

        // A. Arbitraje
        if (cId === 'squash_arbitraje') {
            const secInt = document.getElementById('section-interferencia');
            const secMarc = document.getElementById('section-marcador');
            if (secInt) secInt.classList.remove('active');
            if (secMarc) secMarc.classList.remove('active');

            const homeSec = document.getElementById('section-inicio') || document.getElementById('section-simulador');
            if (homeSec) homeSec.classList.add('active');

            document.querySelectorAll('.nav button[data-go]').forEach(b => {
                b.classList.toggle('active', b.dataset.go === 'inicio');
            });

            try {
                if (window.location.hash === '#interferencia' || window.location.hash === '#marcador') {
                    history.replaceState(null, '', window.location.pathname + '#inicio');
                }
            } catch(e) {
                window.location.hash = '#inicio';
            }
            window.scrollTo({ top: 0, behavior: 'instant' });
            return;
        }

        // A2. Instalación / Obra Eléctrica
        if (cId === 'instalacion' || isInstalacion) {
            try {
                if (window.OB && typeof window.OB.ir === 'function') {
                    window.OB.ir('inicio');
                }
            } catch(e) {}
            try {
                history.replaceState(null, '', window.location.pathname + '#inicio');
            } catch(e) {}
            try {
                location.hash = '#inicio';
            } catch(e) {}
            window.scrollTo({ top: 0, behavior: 'instant' });
            return;
        }

        // B. Péndulo
        if (isPendulo) {
            const b = document.querySelector('.nav a[href="#banco"], .nav a[data-tab="banco"]');
            if (b) b.click();
            try {
                history.replaceState(null, '', window.location.pathname + '#banco');
            } catch(e) {}
            window.scrollTo({ top: 0, behavior: 'instant' });
            return;
        }

        // C. Venturi
        if (isVenturi) {
            const b = document.querySelector('.nav a[href="#banco"], .nav a[data-tab="banco"]');
            if (b) b.click();
            try {
                history.replaceState(null, '', window.location.pathname + '#banco');
            } catch(e) {}
            window.scrollTo({ top: 0, behavior: 'instant' });
            return;
        }

        // D. Transformadores
        if (isTransformadores) {
            const b = document.querySelector('.nav a[href="#banco"]');
            if (b) b.click();
            try {
                history.replaceState(null, '', window.location.pathname + '#banco');
            } catch(e) {}
            window.scrollTo({ top: 0, behavior: 'instant' });
            return;
        }

        // E. Squash Simulator
        if (isSquash) {
            const b = document.querySelector('.nav button[data-go="simulador"]');
            if (b) b.click();
            try {
                history.replaceState(null, '', window.location.pathname + '#simulador');
            } catch(e) {}
            window.scrollTo({ top: 0, behavior: 'instant' });
            return;
        }

        // F. Faro
        if (isFaro) {
            window.scrollTo({ top: 0, behavior: 'instant' });
            return;
        }

        // G. Cuadernos Interactivos (Notebooks)
        const firstThematic = getFirstThematicId();
        const fallbackId = firstThematic || 'inicio';
        const fallbackTarget = '#' + fallbackId;

        try {
            history.replaceState(null, '', window.location.pathname + '#inicio');
        } catch(e) {}
        try {
            location.hash = 'inicio';
        } catch(e) {}
        try {
            window.dispatchEvent(new HashChangeEvent('hashchange'));
            window.dispatchEvent(new Event('hashchange'));
        } catch(e) {}

        const homeLink = document.querySelector(`#toc a[href="#inicio"], #toc a[data-id="inicio"], .toc a[href="#inicio"], .toc a[data-id="inicio"]`);
        if (homeLink) {
            try { homeLink.click(); } catch(e) {}
        }

        // Ocultar forzosamente cualquier capítulo bloqueado en el DOM
        try {
            const isStrictPrivate = isResultados || isOro;
            document.querySelectorAll('.chapter, article[id^="cap-"]').forEach(art => {
                const id = art.dataset.id || (art.id || '').replace(/^cap-/, '');
                if (id && id !== 'inicio' && (isStrictPrivate || (!firstThematic || id !== firstThematic))) {
                    art.hidden = true;
                    art.style.display = 'none';
                } else if (id === 'inicio') {
                    art.hidden = false;
                    art.style.display = '';
                }
            });
        } catch(e) {}

        window.scrollTo({ top: 0, behavior: 'instant' });
    }

    // Modal Paywall
    let activeModal = null;
    function openPaywall(attemptedTarget = '') {
        if (activeModal) activeModal.remove();

        const curCourse = getCurrentCourseId();
        const courseTitle = document.title.split('·')[0].split('—')[0].trim() || 'Curso Interactivo';
        const targetLabel = attemptedTarget ? ` el acceso a «${attemptedTarget}»` : ' este módulo completo';

        let modalTitle = 'Contenido Premium Bloqueado';
        let modalDesc = `Has llegado al límite de la vista previa gratuita. Para desbloquear${targetLabel}, los motores de simulación numérica, los ejercicios interactivos y la totalidad de los capítulos, ingresa tu clave de estudiante o adquiere la licencia completa.`;
        let buyEntityName = 'Curso';

        if (isTransformadores || isVenturi || isPendulo) {
            modalTitle = 'Laboratorio Completo Bloqueado';
            buyEntityName = 'Laboratorio';
            modalDesc = `Has llegado al límite de la demostración gratuita. Para registrar datos experimentales en el cuaderno virtual, realizar regresiones lineales, tratamiento riguroso de errores y acceder a las prácticas avanzadas, ingresa tu clave de estudiante o adquiere tu licencia.`;
        } else if (isSquash) {
            modalTitle = 'Controles & Suite de Squash Bloqueados';
            modalDesc = `Has llegado al límite de la vista previa de rutinas pre-generadas. Para manipular los controles en tiempo real, personalizar velocidades y trayectorias, crear rutinas propias en el editor, exportar datos y acceder a la suite completa de biomecánica y análisis muscular, ingresa tu clave de estudiante o adquiere la licencia completa.`;
            buyEntityName = 'Simulador de Squash';
        } else if (curCourse === 'resultados' || isResultados) {
            modalTitle = 'Curso Privado & Restringido';
            modalDesc = `Este curso y las herramientas de análisis curricular de Resultados de Aprendizaje (Ingeniería Física) son de carácter personal y reservado. Para acceder al contenido completo y a las 22 herramientas interactivas, ingresa la clave de autorización asignada.`;
            buyEntityName = 'Módulo Privado';
        } else if (curCourse === 'oro' || isOro) {
            modalTitle = 'Proyecto Exclusivo del Profesor';
            modalDesc = `Este curso y suite analítica cuantitativa de trading intradía (XAUUSD & Backtest Validado) es un proyecto de investigación y desarrollo personal del Mg. Manuel Alejandro Obando. El acceso está restringido exclusivamente al docente o administrador. Para ingresar, autentíquese con su clave de administrador.`;
            buyEntityName = 'Proyecto Docente';
        } else if (curCourse === 'instalacion' || isInstalacion) {
            modalTitle = 'Laboratorio de Obra Eléctrica Bloqueado';
            modalDesc = `Has llegado al límite de la vista previa gratuita (Plano y puntos). Para acceder a las etapas de cálculo de demanda y acometida, puesta a tierra con telurómetro, conductores y protecciones termomagnéticas, canalizaciones y cajas, armado de tablero, simulador de cableado a color con 5 montajes, energización con megger y dictamen técnico final bajo RETIE y NTC 2050, ingresa tu clave de estudiante o adquiere tu licencia.`;
            buyEntityName = 'Laboratorio de Obra Eléctrica';
        }

        const isRes = curCourse === 'resultados' || isResultados;
        const isStrictPriv = isRes || curCourse === 'oro' || isOro;
        const overlay = document.createElement('div');
        overlay.className = 'pg-overlay';
        overlay.innerHTML = `
            <div class="pg-modal">
                <button class="pg-close" aria-label="Cerrar">✕</button>
                <div style="text-align:center; margin-bottom:0.75rem;">
                    <img src="/assets/brand/logo-horizontal.png" alt="PhysicsAILab" style="max-height:44px; width:auto; filter:drop-shadow(0 4px 12px rgba(0,0,0,0.5));" />
                </div>
                <span class="pg-badge">${(curCourse === 'oro' || isOro) ? '👑 Exclusivo Profesor / Administrador' : (isRes ? '🔒 Acceso Privado · Grupo Autorizado' : '🔒 Vista Previa Gratuita')}</span>
                <h3 class="pg-title">${modalTitle}</h3>
                <p class="pg-desc">
                    ${modalDesc}
                </p>

                <!-- Opción 1: Clave Estudiante Aula o Licencia -->
                <div class="pg-card-student">
                    <h4>${(curCourse === 'oro' || isOro) ? '👑 Autenticación Docente / Administrador' : (isRes ? '🔐 Acceso con Clave Autorizada' : '🎓 ¿Eres estudiante o ya compraste tu licencia?')}</h4>
                    <p>${(curCourse === 'oro' || isOro) ? 'Ingrese la clave de administrador para desbloquear el proyecto completo de trading cuantitativo.' : (isRes ? 'Ingresa la clave de acceso autorizada proporcionada por el docente (Mg. Manuel Alejandro Obando) para desbloquear el contenido completo.' : 'Ingresa la clave de clase proporcionada por el docente en el aula o el código de tu licencia personal para desbloquear el acceso completo permanente.')}</p>
                    <div class="pg-input-group">
                        <input type="${(curCourse === 'oro' || isOro) ? 'password' : 'text'}" class="pg-input" id="pg-student-code-input" placeholder="${(curCourse === 'oro' || isOro) ? 'Clave de administrador docente...' : (isRes ? 'Ingresa clave de acceso (ej. INGFISICA2026)...' : 'Ingresa clave o código de licencia...')}" />
                        <button class="pg-btn-unlock" id="pg-btn-do-unlock">Desbloquear 🔓</button>
                    </div>
                </div>

                ${isStrictPriv ? '' : `
                <!-- Opción 2: Adquisición / Compra con Cupones -->
                <div class="pg-card-buy">
                    <h4>🛒 Adquirir Licencia del ${buyEntityName}</h4>
                    <div class="pg-coupon-pill">
                        🏷️ Cupón de Descuento: <strong>Solicita tu código de 30% o 40% al Profesor</strong>
                    </div>
                    <p>Acceso permanente de por vida · Sin mensualidades · Certificación y soporte directo de autor (Mg. Manuel Alejandro Obando — Universidad del Cauca).</p>
                    <div class="pg-buy-actions">
                        <a href="/plataforma.html?buy=${curCourse}#cursos" target="_blank" class="pg-btn-buy">
                            ⚡ Comprar con Descuento en PhysicsAILab (Wompi / PSE / Nequi)
                        </a>
                        <a href="https://wa.me/573137115473?text=${encodeURIComponent('Hola profesor Manuel Alejandro Obando, deseo adquirir la licencia completa para el ' + buyEntityName + ' «' + courseTitle + '» con cupón de descuento en PhysicsAILab.com')}" target="_blank" class="pg-btn-whatsapp">
                            💬 Consultar al Docente por WhatsApp (Nequi / Bancolombia)
                        </a>
                    </div>
                </div>
                `}

                <div style="text-align:center; margin-top:0.5rem;">
                    <button class="pg-close-btn" style="background:none; border:none; color:#94A3B8; font-size:0.84rem; cursor:pointer; text-decoration:underline;">
                        ${isStrictPriv ? '← Volver a la portada' : '← Continuar explorando la vista previa gratuita'}
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);
        activeModal = overlay;

        // Listeners
        const closeBtn = overlay.querySelector('.pg-close');
        const closeBtnBottom = overlay.querySelector('.pg-close-btn');
        const doUnlockBtn = overlay.querySelector('#pg-btn-do-unlock');
        const codeInput = overlay.querySelector('#pg-student-code-input');

        document.body.classList.add('pg-barrier-active');

        const closeModal = () => {
            if (!isUnlocked()) {
                enforceFreePreviewState();
            }
            document.body.classList.remove('pg-barrier-active');
            if (activeModal) {
                activeModal.remove();
                activeModal = null;
            }
            if (!isUnlocked()) {
                // Re-verificar tras 60ms por si el enrutador intentó retener el capítulo bloqueado
                setTimeout(() => {
                    if (!isUnlocked()) {
                        const curH = decodeURIComponent(location.hash.replace(/^#/, '')).split('.')[0].toLowerCase();
                        const firstThem = (getFirstThematicId() || '').toLowerCase();
                        if (curH && curH !== 'inicio' && (!firstThem || curH !== firstThem)) {
                            enforceFreePreviewState();
                            openPaywall(curH);
                        }
                    }
                }, 60);
            }
        };

        closeBtn.addEventListener('click', closeModal);
        closeBtnBottom.addEventListener('click', closeModal);
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) closeModal();
        });

        const onEscKey = (e) => {
            if (e.key === 'Escape' && activeModal) {
                document.removeEventListener('keydown', onEscKey);
                closeModal();
            }
        };
        document.addEventListener('keydown', onEscKey);

        const tryUnlock = () => {
            const rawVal = (codeInput.value || '').trim();
            const val = rawVal.toUpperCase();
            const valClean = val.replace(/[\s\-_]/g, '');
            const currentCourse = getCurrentCourseId();

            if (!val) {
                showToast('⚠️ Por favor ingresa una clave o código.', 'error');
                return;
            }

            // 0. Protección estricta para Oro con Método: proyecto reservado exclusivamente al profesor o administrador
            if (currentCourse === 'oro' || isOro) {
                const isOroAdmin = val === ADMIN_MASTER_KEY || val === 'OBANDO-MASTER-ADMIN' || valClean === 'OBANDOADMIN2026' || valClean === 'OBANDO2026' || valClean === 'ADMIN2026' || val === 'OBANDO-ORO-26' || val === 'ORO-2026' || val === 'XAUUSD-2026';
                if (isOroAdmin) {
                    localStorage.setItem('physicsailab_admin', 'true');
                    setCourseUnlocked(currentCourse, true);
                    document.body.classList.remove('pg-barrier-active');
                    if (activeModal) { activeModal.remove(); activeModal = null; }
                    showToast('👑 ¡Sesión Docente Autorizada! Acceso concedido al Mg. Manuel Alejandro Obando.', 'success');
                    updateGuardState();
                    return;
                } else {
                    showToast('🔒 Acceso denegado: Este proyecto es exclusivo del profesor o administrador.', 'error');
                    return;
                }
            }

            // 1. Clave Maestra de Administrador (Profesor Manuel Alejandro Obando)
            if (val === ADMIN_MASTER_KEY || val === 'OBANDO-MASTER-ADMIN' || valClean === 'OBANDOADMIN2026' || valClean === 'OBANDO2026' || valClean === 'ADMIN2026') {
                localStorage.setItem('physicsailab_admin', 'true');
                document.body.classList.remove('pg-barrier-active');
                if (activeModal) { activeModal.remove(); activeModal = null; }
                showToast('👑 ¡Sesión de Administrador Activada! Acceso total liberado a toda la plataforma.', 'success');
                updateGuardState();
                return;
            }

            // 1.5. Clave oficial por defecto de la materia (incluye INGFISICA2026 para resultados)
            const defKeys = DEFAULT_COURSE_KEYS[currentCourse] || [];
            const isMatchDef = defKeys.some(k => {
                const kU = (k || '').trim().toUpperCase();
                return kU === val || (valClean && kU.replace(/[\s\-_]/g, '') === valClean);
            });
            if (isMatchDef) {
                setCourseUnlocked(currentCourse, true);
                document.body.classList.remove('pg-barrier-active');
                if (activeModal) { activeModal.remove(); activeModal = null; }
                showToast('🎉 ¡Clave válida autorizada! Curso desbloqueado exitosamente.', 'success');
                updateGuardState();
                return;
            }

            // 2. Verificar licencias individuales de alumnos (si el docente emitió una)
            try {
                const licenses = JSON.parse(localStorage.getItem('physicsailab_student_licenses') || '[]');
                if (Array.isArray(licenses)) {
                    const licMatch = licenses.find(l => 
                        (l.courseId === currentCourse || l.courseId === 'all' || l.cursoId === currentCourse || l.cursoId === 'todos') && 
                        ((l.code || l.codigo || '').trim().toUpperCase() === val || (l.code || l.codigo || '').trim().toUpperCase().replace(/[\s\-_]/g, '') === valClean) && 
                        (!l.expiresAt || new Date(l.expiresAt).getTime() > Date.now())
                    );
                    if (licMatch) {
                        setCourseUnlocked(currentCourse, true, { 
                            licenseId: licMatch.id, 
                            isSubscription: licMatch.type === 'anual' || licMatch.type === 'semestral' || licMatch.type === 'vitalicio',
                            expiresAt: licMatch.expiresAt ? new Date(licMatch.expiresAt).getTime() : null,
                            studentName: licMatch.studentName || licMatch.estudianteNombre
                        });
                        closeModal();
                        showToast(`🎓 ¡Licencia personal de ${licMatch.studentName || licMatch.estudianteNombre || 'estudiante'} verificada! Acceso completo liberado.`, 'success');
                        updateGuardState();
                        return;
                    }
                }
            } catch(e) {}

            // 3. Verificar ÚNICAMENTE la clave activa asignada por el Administrador (en caché local)
            let adminActiveKey = '';
            try {
                const cloudMap = JSON.parse(localStorage.getItem('physicsailab_cloud_keys') || '{}');
                if (cloudMap && cloudMap[currentCourse]) {
                    adminActiveKey = (cloudMap[currentCourse] || '').trim().toUpperCase();
                }
                if (!adminActiveKey) {
                    const customMap = JSON.parse(localStorage.getItem('physicsailab_custom_keys') || '{}');
                    if (customMap && customMap[currentCourse]) {
                        adminActiveKey = (customMap[currentCourse] || '').trim().toUpperCase();
                    }
                }
            } catch(e) {}

            const adminActiveClean = adminActiveKey.replace(/[\s\-_]/g, '');
            if (adminActiveKey && (val === adminActiveKey || (valClean && valClean === adminActiveClean))) {
                setCourseUnlocked(currentCourse, true);
                closeModal();
                showToast(`🎉 ¡Clave válida! Curso desbloqueado exitosamente.`, 'success');
                updateGuardState();
                return;
            }

            // 4. Verificación en tiempo real con Firebase en la nube (clave vigente asignada por el admin)
            if (doUnlockBtn) {
                doUnlockBtn.disabled = true;
                doUnlockBtn.textContent = 'Verificando con la nube... ⏳';
            }

            fetch('https://squashpopayan-65e33-default-rtdb.firebaseio.com/physicsailab/student_keys_config/monthly_keys.json')
                .then(r => r.json())
                .then(cloudKeys => {
                    if (doUnlockBtn) {
                        doUnlockBtn.disabled = false;
                        doUnlockBtn.textContent = 'Desbloquear Materia 🔓';
                    }
                    if (cloudKeys && typeof cloudKeys === 'object') {
                        localStorage.setItem('physicsailab_cloud_keys', JSON.stringify(cloudKeys));
                        const targetCloudKey = (cloudKeys[currentCourse] || '').trim().toUpperCase();
                        const targetCloudClean = targetCloudKey.replace(/[\s\-_]/g, '');

                        if (targetCloudKey && (val === targetCloudKey || (valClean && valClean === targetCloudClean))) {
                            setCourseUnlocked(currentCourse, true);
                            closeModal();
                            showToast(`🎉 ¡Clave activa sincronizada y verificada con el servidor! Curso desbloqueado.`, 'success');
                            updateGuardState();
                            return;
                        }

                        // ¿Pertenece a otra materia en la nube?
                        for (const [otherId, otherKey] of Object.entries(cloudKeys)) {
                            const otKey = (otherKey || '').trim().toUpperCase();
                            if (otherId !== currentCourse && (otKey === val || (otKey.replace(/[\s\-_]/g, '') === valClean && valClean.length >= 3))) {
                                showToast(`⚠️ Esta clave corresponde a «${otherId.toUpperCase()}», no a esta materia.`, 'error');
                                return;
                            }
                        }
                    }

                    showToast('❌ Clave no válida para este curso. Consulta con tu profesor en clase.', 'error');
                })
                .catch(() => {
                    if (doUnlockBtn) {
                        doUnlockBtn.disabled = false;
                        doUnlockBtn.textContent = 'Desbloquear Materia 🔓';
                    }
                    showToast('❌ Clave no válida para este curso. Consulta con tu profesor en clase.', 'error');
                });
        };

        doUnlockBtn.addEventListener('click', tryUnlock);
        codeInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') tryUnlock();
        });

        setTimeout(() => codeInput.focus(), 100);
    }

    // Floating bar state, auto-hide & minimize
    let topBar = null;
    let topBarIsMin = false;
    let topBarAutoHideTimer = null;

    function scheduleTopBarAutoHide(delayMs = 4000) {
        if (topBarAutoHideTimer) clearTimeout(topBarAutoHideTimer);
        topBarAutoHideTimer = setTimeout(() => {
            topBarIsMin = true;
            renderTopBar();
        }, delayMs);
    }

    // Scroll listener for smart hide on scroll down (libera 100% de la pantalla para lectura en celular)
    if (typeof window !== 'undefined' && !window._pgScrollListenerAdded) {
        window._pgScrollListenerAdded = true;
        let lastScrollY = window.scrollY || 0;
        window.addEventListener('scroll', () => {
            if (!topBar) return;
            const currentScrollY = window.scrollY || 0;
            if (currentScrollY > lastScrollY && currentScrollY > 40) {
                // Scrolleando hacia abajo: ocultar para no tapar navegación ni lectura
                topBar.classList.add('pg-hidden-scroll');
            } else if (currentScrollY < lastScrollY || currentScrollY <= 15) {
                // Scrolleando hacia arriba o cerca del inicio: mostrar
                topBar.classList.remove('pg-hidden-scroll');
            }
            lastScrollY = currentScrollY;
        }, { passive: true });
    }

    function renderTopBar() {
        if (isRecorrido) return; // Tour 3D liberado
        if (!topBar) {
            topBar = document.createElement('div');
            document.body.appendChild(topBar);
        }

        const curCourse = getCurrentCourseId();
        const unlocked = isUnlocked();
        const isAdmin = localStorage.getItem('physicsailab_admin') === 'true';

        // Determinar icono, texto y titulo para modo minimizado
        let badgeIcon = '👁️';
        let badgeShort = 'Vista';
        let badgeTitle = 'Vista Previa';
        let isFreeSpecial = false;

        if (curCourse === 'historia') {
            badgeIcon = '🎁'; badgeShort = 'Libre'; badgeTitle = '«Cómo llegamos a saber» · Acceso 100% Libre'; isFreeSpecial = true;
        } else if (curCourse === 'fabrica') {
            badgeIcon = '🎾'; badgeShort = 'Libre'; badgeTitle = '«Fábrica de Squash» · Acceso 100% Libre'; isFreeSpecial = true;
        } else if (curCourse === 'pec' || isPec) {
            badgeIcon = '🌱'; badgeShort = 'PEC'; badgeTitle = 'Tejiendo el PEC · Curso Comunitario'; isFreeSpecial = true;
        } else if (LAB_COURSE_IDS.includes(curCourse)) {
            badgeIcon = '🔬'; badgeShort = 'Lab'; badgeTitle = 'Laboratorio Virtual Abierto'; isFreeSpecial = true;
        } else if (isOro || curCourse === 'oro') {
            badgeIcon = '🪙'; badgeShort = isAdmin ? 'Oro' : 'Privado'; badgeTitle = isAdmin ? '👑 Modo Administrador (Profesor Obando · Oro con Método)' : '🔒 Proyecto Privado del Profesor';
        } else if (isAdmin) {
            badgeIcon = '👑'; badgeShort = 'Admin'; badgeTitle = 'Modo Administrador (Profesor Obando)';
        } else if (unlocked) {
            badgeIcon = '🎓'; badgeShort = 'Activo'; badgeTitle = 'Modo Estudiante Activo';
        } else if (isResultados || curCourse === 'resultados') {
            badgeIcon = '🔒'; badgeShort = 'Privado'; badgeTitle = 'Curso Privado';
        }

        // Si esta minimizado: chip discreto y elegante en la esquina que no tapa titulos ni navegacion
        if (topBarIsMin) {
            topBar.className = 'pg-top-bar minimized' + (unlocked || isFreeSpecial ? ' unlocked' : '');
            topBar.innerHTML = `
                <span style="font-size:0.95rem; cursor:pointer;" title="${badgeTitle}">${badgeIcon}</span>
                <span style="font-size:0.7rem; opacity:0.85; font-weight:700; cursor:pointer;">${badgeShort}</span>
                <span style="font-size:0.62rem; opacity:0.65; margin-left:1px;">▲</span>
            `;
            topBar.onclick = () => {
                topBarIsMin = false;
                renderTopBar();
                scheduleTopBarAutoHide(6000); // 6s expandido y luego vuelve a minimizarse
            };
            topBar.onmouseenter = null;
            topBar.onmouseleave = null;
            return;
        }

        // Si esta expandido: activar temporizador para auto-minimizar despues de 4 segundos
        topBar.onclick = null;
        scheduleTopBarAutoHide(4000);

        topBar.onmouseenter = () => {
            if (topBarAutoHideTimer) clearTimeout(topBarAutoHideTimer);
        };
        topBar.onmouseleave = () => {
            if (!topBarIsMin) scheduleTopBarAutoHide(3000);
        };

        if (curCourse === 'historia') {
            topBar.className = 'pg-top-bar unlocked';
            topBar.innerHTML = `
                <span>🎁 <strong>«Cómo llegamos a saber»</strong> · Acceso 100% Libre</span>
                <button type="button" class="pg-btn-minimize" title="Minimizar">✕</button>
            `;
            attachMinBtn();
            return;
        }
        if (curCourse === 'fabrica') {
            topBar.className = 'pg-top-bar unlocked';
            topBar.innerHTML = `
                <span>🎾 <strong>Fábrica de Squash 3D</strong> · Acceso 100% Libre</span>
                <button type="button" class="pg-btn-minimize" title="Minimizar">✕</button>
            `;
            attachMinBtn();
            return;
        }
        if (curCourse === 'pec' || isPec) {
            topBar.className = 'pg-top-bar unlocked';
            topBar.innerHTML = `
                <a href="/" class="pg-course-return" title="Volver a PhysicsAILab" style="color:#6b8bab;text-decoration:none;font-weight:600;font-size:0.75rem;margin-right:6px;display:inline-flex;align-items:center;gap:4px;"><img src="/assets/brand/logo-icon.png" alt="PAI" style="width:14px;height:14px;border-radius:50%;vertical-align:middle;display:inline-block;"> ← PAI</a>
                <span>🌱 <strong>PEC Novirao</strong> · Acceso Libre</span>
                <button type="button" class="pg-btn-minimize" title="Minimizar">✕</button>
            `;
            attachMinBtn();
            return;
        }
        if (LAB_COURSE_IDS.includes(curCourse)) {
            topBar.className = 'pg-top-bar unlocked';
            topBar.innerHTML = `
                <span>🔬 <strong>Laboratorio Abierto</strong> · Acceso Libre</span>
                <button type="button" class="pg-btn-minimize" title="Minimizar">✕</button>
            `;
            attachMinBtn();
            return;
        }

        if (isTorneos || curCourse === 'torneos') {
            topBar.className = 'pg-top-bar pg-torneos-bar' + (unlocked ? ' unlocked' : '');
            topBar.innerHTML = `
                <a href="/" class="pg-course-return" title="Volver a PhysicsAILab" style="color:#6b8bab;text-decoration:none;font-weight:600;font-size:0.72rem;display:inline-flex;align-items:center;gap:3px;margin-right:2px;"><img src="/assets/brand/logo-icon.png" alt="PAI" style="width:14px;height:14px;border-radius:50%;vertical-align:middle;display:inline-block;"> ← PhysicsAILab</a>
                <span style="font-size:0.75rem;">${isAdmin ? '👑 <strong>Admin</strong>' : (unlocked ? '🎓 <strong>Activo</strong>' : '👁️ <strong>Vista</strong>')}</span>
                ${unlocked 
                    ? `<button type="button" id="pg-lock-again-btn" title="Cerrar sesión" style="padding:2px 7px;font-size:0.72rem;">🔒</button>` 
                    : `<button type="button" id="pg-unlock-modal-btn" title="Desbloquear" style="padding:2px 7px;font-size:0.72rem;">🔑</button>`
                }
                <button type="button" class="pg-btn-minimize" title="Minimizar para que no estorbe">✕</button>
            `;
            attachMinBtn();
            attachAuthButtons();
            return;
        }

        if (unlocked) {
            topBar.className = 'pg-top-bar unlocked';
            topBar.innerHTML = (isAdmin && (isOro || curCourse === 'oro'))
                ? `<span>🪙 <strong>Profesor Obando</strong> · Oro con Método (Privado)</span>
                   <button type="button" id="pg-lock-again-btn" title="Cerrar sesión de administrador">Bloquear 🔒</button>
                   <button type="button" class="pg-btn-minimize" title="Minimizar anuncio">✕</button>`
                : isAdmin
                ? `<span>👑 <strong>Modo Administrador</strong> (Profesor Obando)</span>
                   <button type="button" id="pg-lock-again-btn" title="Cerrar sesión de administrador">Bloquear 🔒</button>
                   <button type="button" class="pg-btn-minimize" title="Minimizar anuncio">✕</button>`
                : (isResultados || curCourse === 'resultados')
                ? `<span>🎯 <strong>Resultados de Aprendizaje</strong> · Autorizado</span>
                   <button type="button" id="pg-lock-again-btn" title="Bloquear curso">Bloquear 🔒</button>
                   <button type="button" class="pg-btn-minimize" title="Minimizar anuncio">✕</button>`
                : `<span>🎓 <strong>Modo Estudiante Activo</strong></span>
                   <button type="button" id="pg-lock-again-btn" title="Cerrar sesión de estudiante en esta materia">Bloquear 🔒</button>
                   <button type="button" class="pg-btn-minimize" title="Minimizar anuncio">✕</button>`;
            attachMinBtn();
            attachAuthButtons();
        } else {
            topBar.className = 'pg-top-bar';
            topBar.innerHTML = `
                <span>${(isOro || curCourse === 'oro') ? '🪙 <strong>Proyecto Privado Docente</strong>' : (isResultados || curCourse === 'resultados') ? '🔒 <strong>Curso Privado</strong>' : '👁️ <strong>Vista Previa Gratuita</strong>'}</span>
                <button type="button" id="pg-unlock-modal-btn">Desbloquear 🔑</button>
                <button type="button" class="pg-btn-minimize" title="Minimizar anuncio">✕</button>
            `;
            attachMinBtn();
            attachAuthButtons();
        }

        function attachMinBtn() {
            const minBtn = topBar.querySelector('.pg-btn-minimize');
            if (minBtn) {
                minBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (topBarAutoHideTimer) clearTimeout(topBarAutoHideTimer);
                    topBarIsMin = true;
                    renderTopBar();
                });
            }
        }

        function attachAuthButtons() {
            const lockBtn = topBar.querySelector('#pg-lock-again-btn');
            if (lockBtn) {
                lockBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const curId = getCurrentCourseId();
                    localStorage.removeItem('physicsailab_admin');
                    localStorage.removeItem('physicsailab_admin_token');
                    localStorage.removeItem('physicsailab_unlocked_all');
                    setCourseUnlocked(curId, false);
                    try {
                        ['physicsailab_my_licenses', 'physicsailab_student_licenses'].forEach(k => {
                            const arr = JSON.parse(localStorage.getItem(k) || '[]');
                            if (Array.isArray(arr) && arr.length) {
                                localStorage.setItem(k, JSON.stringify(arr.filter(l => l && l.cursoId !== curId && l.cursoId !== 'todos')));
                            }
                        });
                    } catch(err) {}
                    showToast('🔒 Sesión cerrada. Curso en vista previa.', 'info');
                    topBarIsMin = false;
                    updateGuardState();
                });
            }
            const unlockBtn = topBar.querySelector('#pg-unlock-modal-btn');
            if (unlockBtn) {
                unlockBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    openPaywall();
                });
            }
        }
    }

    // ----------------------------------------------------
    // Intercepción en Cuadernos Interactivos (Notebooks)
    // ----------------------------------------------------
    let cachedFirstThematicId = null;

    function getFirstThematicId() {
        if (cachedFirstThematicId) return cachedFirstThematicId;

        // 1. Buscar en templates
        const tmpls = Array.from(document.querySelectorAll('template.chapter-src'));
        for (const t of tmpls) {
            const dId = t.dataset.id;
            const dHome = t.dataset.home === 'true' || t.dataset.home === '';
            if (dId && dId !== 'inicio' && !dHome) {
                cachedFirstThematicId = dId;
                return cachedFirstThematicId;
            }
        }

        // 2. Buscar en #toc > a
        const tocLinks = Array.from(document.querySelectorAll('#toc > a, .toc > a'));
        for (const a of tocLinks) {
            const href = a.getAttribute('href') || '';
            const id = a.dataset.id || href.replace(/^#/, '').split('.')[0];
            if (id && id !== 'inicio') {
                cachedFirstThematicId = id;
                return cachedFirstThematicId;
            }
        }

        return cachedFirstThematicId;
    }

    function applyNotebookGuard() {
        const unlocked = isUnlocked();
        const firstThematic = getFirstThematicId();

        // 1. Sidebar TOC links (#toc a)
        const isStrictPrivate = isResultados || isOro;
        const tocLinks = document.querySelectorAll('#toc a, .toc a');
        tocLinks.forEach((a) => {
            const href = a.getAttribute('href') || '';
            const id = a.dataset.id || href.replace(/^#/, '').split('.')[0];
            if (!id || id === 'inicio' || (!isStrictPrivate && firstThematic && id === firstThematic)) {
                // Portada y primer capítulo temático (solo si no es curso estrictamente privado) son libres
                a.classList.remove('pg-locked');
                const p = a.querySelector('.pg-lock-pill');
                if (p) p.remove();
                return;
            }

            // Capítulos 2..N están bloqueados con candado
            const existingPill = a.querySelector('.pg-lock-pill');
            if (!unlocked) {
                a.classList.add('pg-locked');
                if (!existingPill) {
                    const pill = document.createElement('span');
                    pill.className = 'pg-lock-pill';
                    pill.textContent = '🔒';
                    a.appendChild(pill);
                }
            } else {
                a.classList.remove('pg-locked');
                if (existingPill) existingPill.remove();
            }
        });

        // 2. Welcome cards (.home-card)
        const homeCards = document.querySelectorAll('.home-card');
        homeCards.forEach((card) => {
            const href = card.getAttribute('href') || '';
            const id = card.dataset.id || href.replace(/^#/, '').split('.')[0];
            if (!id || id === 'inicio' || (firstThematic && id === firstThematic)) {
                card.classList.remove('pg-locked');
                const b = card.querySelector('.home-card-lock-badge');
                if (b) b.remove();
                return;
            }

            const existingBadge = card.querySelector('.home-card-lock-badge');
            if (!unlocked) {
                card.classList.add('pg-locked');
                if (!existingBadge) {
                    const badge = document.createElement('span');
                    badge.className = 'home-card-lock-badge';
                    badge.textContent = '🔒 Premium';
                    card.appendChild(badge);
                }
            } else {
                card.classList.remove('pg-locked');
                if (existingBadge) existingBadge.remove();
            }
        });

        // 3. Bottom next chapter button (.ch-nav a.next)
        const nextButtons = document.querySelectorAll('.ch-nav a.next, nav.ch-nav a.next');
        nextButtons.forEach((btn) => {
            const href = btn.getAttribute('href') || '';
            const id = href.replace(/^#/, '').split('.')[0];
            if (!id || id === 'inicio' || (firstThematic && id === firstThematic)) {
                btn.classList.remove('pg-locked');
                const p = btn.querySelector('.pg-lock-pill');
                if (p) p.remove();
                return;
            }

            const existingPill = btn.querySelector('.pg-lock-pill');
            if (!unlocked) {
                btn.classList.add('pg-locked');
                if (!existingPill) {
                    const pill = document.createElement('span');
                    pill.className = 'pg-lock-pill';
                    pill.textContent = '🔒';
                    btn.appendChild(pill);
                }
            } else {
                btn.classList.remove('pg-locked');
                if (existingPill) existingPill.remove();
            }
        });

        // Intercepción global de clics en enlaces
        document.removeEventListener('click', handleNotebookClick, true);
        document.addEventListener('click', handleNotebookClick, true);

        // Validar hash actual
        checkCurrentNotebookHash(firstThematic);
    }

    function handleNotebookClick(e) {
        if (isUnlocked()) return;
        const targetA = e.target.closest('a');
        if (!targetA) return;

        const href = targetA.getAttribute('href') || '';
        if (!href.startsWith('#')) return;

        const id = (targetA.dataset && targetA.dataset.id) || href.replace(/^#/, '').split('.')[0];
        if (!id || id === 'inicio') return;

        const firstThematic = getFirstThematicId();
        const isStrictPrivate = isResultados || isOro;
        if (!isStrictPrivate && firstThematic && id === firstThematic) return;

        // Cualquier otro capítulo está bloqueado en preview
        e.preventDefault();
        e.stopImmediatePropagation();
        enforceFreePreviewState();
        const title = targetA.textContent.replace('🔒', '').replace('Premium', '').trim() || id;
        openPaywall(title);
    }

    function checkCurrentNotebookHash(firstThematic) {
        if (isUnlocked()) return;
        const h = decodeURIComponent(location.hash.replace(/^#/, '')).split('.')[0];
        if (!h || h === 'inicio') return;
        const isStrictPrivate = isResultados || isOro;
        if (!isStrictPrivate && firstThematic && h === firstThematic) return;

        // Intentó entrar por hash directamente a un capítulo bloqueado
        enforceFreePreviewState();
        setTimeout(() => {
            openPaywall(h);
        }, 60);
    }

    // ----------------------------------------------------
    // Intercepción en Laboratorio de Péndulo Simple
    // ----------------------------------------------------
    function applyPenduloGuard() {
        // Laboratorio de Péndulo Simple 100% liberado y de acceso abierto para todos
        return;

        lockedTabs.forEach((tabId) => {
            const navLink = document.querySelector(`.nav a[href="#${tabId}"], .nav a[data-tab="${tabId}"]`);
            if (navLink) {
                const existingPill = navLink.querySelector('.pg-lock-pill');
                if (!unlocked) {
                    navLink.classList.add('pg-locked-tab');
                    if (!existingPill) {
                        const pill = document.createElement('span');
                        pill.className = 'pg-lock-pill';
                        pill.textContent = '🔒';
                        navLink.appendChild(pill);
                    }
                } else {
                    navLink.classList.remove('pg-locked-tab');
                    if (existingPill) existingPill.remove();
                }
            }
        });

        document.removeEventListener('click', handlePenduloClick, true);
        document.addEventListener('click', handlePenduloClick, true);

        const currentHash = location.hash.replace(/^#/, '');
        if (!unlocked && lockedTabs.includes(currentHash)) {
            setTimeout(() => {
                const bLink = document.querySelector('.nav a[href="#banco"], .nav a[data-tab="banco"]');
                if (bLink) bLink.click();
                else location.hash = '#banco';
                openPaywall(currentHash);
            }, 200);
        }
    }

    function handlePenduloClick(e) {
        if (isUnlocked()) return;
        const targetA = e.target.closest('.nav a');
        if (!targetA) return;

        const href = targetA.getAttribute('href') || '';
        const tabId = (targetA.dataset && targetA.dataset.tab) || href.replace(/^#/, '');
        const lockedTabs = ['real', 'cuaderno', 'matematico', 'guia'];

        if (lockedTabs.includes(tabId)) {
            e.preventDefault();
            e.stopPropagation();
            const tabName = targetA.textContent.replace('🔒', '').trim();
            openPaywall(tabName);
        }
    }

    // ----------------------------------------------------
    // Intercepción en Laboratorio de Venturi
    // ----------------------------------------------------
    function applyVenturiGuard() {
        // Laboratorio de Tubo de Venturi 100% liberado y de acceso abierto para todos
        return;

        lockedTabs.forEach((tabId) => {
            const navLink = document.querySelector(`.nav a[href="#${tabId}"], .nav a[data-tab="${tabId}"]`);
            if (navLink) {
                const existingPill = navLink.querySelector('.pg-lock-pill');
                if (!unlocked) {
                    navLink.classList.add('pg-locked-tab');
                    if (!existingPill) {
                        const pill = document.createElement('span');
                        pill.className = 'pg-lock-pill';
                        pill.textContent = '🔒';
                        navLink.appendChild(pill);
                    }
                } else {
                    navLink.classList.remove('pg-locked-tab');
                    if (existingPill) existingPill.remove();
                }
            }
        });

        document.removeEventListener('click', handleVenturiClick, true);
        document.addEventListener('click', handleVenturiClick, true);

        const currentHash = location.hash.replace(/^#/, '');
        if (!unlocked && lockedTabs.includes(currentHash)) {
            setTimeout(() => {
                const bLink = document.querySelector('.nav a[href="#banco"], .nav a[data-tab="banco"]');
                if (bLink) bLink.click();
                else location.hash = '#banco';
                openPaywall(currentHash);
            }, 200);
        }
    }

    function handleVenturiClick(e) {
        if (isUnlocked()) return;
        const targetA = e.target.closest('.nav a');
        if (!targetA) return;

        const href = targetA.getAttribute('href') || '';
        const tabId = (targetA.dataset && targetA.dataset.tab) || href.replace(/^#/, '');
        const lockedTabs = ['cuaderno', 'guia'];

        if (lockedTabs.includes(tabId)) {
            e.preventDefault();
            e.stopPropagation();
            const tabName = targetA.textContent.replace('🔒', '').trim();
            openPaywall(tabName);
        }
    }

    // ----------------------------------------------------
    // Intercepción en Laboratorio de Transformadores
    // ----------------------------------------------------
    function applyTransformadoresGuard() {
        const unlocked = isUnlocked();
        // Tabs libres: 'banco' (mesa de pruebas) y 'teoria' (fundamento)
        // Tabs bloqueadas: 'cuaderno' (registro de datos y notas), 'exposicion' (diapositivas calificada), 'guia' (guía completa)
        const lockedTabs = ['cuaderno', 'exposicion', 'guia'];

        lockedTabs.forEach((tabId) => {
            const navLink = document.querySelector(`.nav a[href="#${tabId}"]`);
            if (navLink) {
                const existingPill = navLink.querySelector('.pg-lock-pill');
                if (!unlocked) {
                    navLink.classList.add('pg-locked-tab');
                    if (!existingPill) {
                        const pill = document.createElement('span');
                        pill.className = 'pg-lock-pill';
                        pill.textContent = '🔒';
                        navLink.appendChild(pill);
                    }
                } else {
                    navLink.classList.remove('pg-locked-tab');
                    if (existingPill) existingPill.remove();
                }
            }
        });

        document.removeEventListener('click', handleTransformadoresClick, true);
        document.addEventListener('click', handleTransformadoresClick, true);

        const currentHash = location.hash.replace(/^#/, '');
        if (!unlocked && lockedTabs.includes(currentHash)) {
            setTimeout(() => {
                location.hash = '#banco';
                openPaywall(currentHash);
            }, 200);
        }
    }

    function handleTransformadoresClick(e) {
        if (isUnlocked()) return;
        const targetA = e.target.closest('.nav a');
        if (!targetA) return;

        const href = targetA.getAttribute('href') || '';
        const tabId = href.replace(/^#/, '');
        const lockedTabs = ['cuaderno', 'exposicion', 'guia'];

        if (lockedTabs.includes(tabId)) {
            e.preventDefault();
            e.stopPropagation();
            const tabName = targetA.textContent.replace('🔒', '').trim();
            openPaywall(tabName);
        }
    }

    // ----------------------------------------------------
    // Intercepción en Simulador de Squash & Biomecánica
    // ----------------------------------------------------
    function applySquashGuard() {
        const unlocked = isUnlocked();
        const lockedNavs = ['editor', 'anatomia', 'fisiologia', 'biomecanica', 'lesiones', 'fundamentos'];

        lockedNavs.forEach((tabId) => {
            const btn = document.querySelector(`.nav button[data-go="${tabId}"]`);
            if (btn) {
                const existingPill = btn.querySelector('.pg-lock-pill');
                if (!unlocked) {
                    btn.classList.add('pg-locked-tab');
                    if (!existingPill) {
                        const pill = document.createElement('span');
                        pill.className = 'pg-lock-pill';
                        pill.textContent = '🔒';
                        btn.appendChild(pill);
                    }
                } else {
                    btn.classList.remove('pg-locked-tab');
                    if (existingPill) existingPill.remove();
                }
            }
        });

        let demoBanner = document.getElementById('pg-squash-demo-banner');
        const simPanel = document.querySelector('#p-simulador .panel') || document.querySelector('#p-simulador');
        if (!unlocked) {
            if (!demoBanner && simPanel) {
                demoBanner = document.createElement('div');
                demoBanner.id = 'pg-squash-demo-banner';
                demoBanner.className = 'pg-squash-demo-banner';
                demoBanner.innerHTML = `
                    <div>
                        <span>🔒 <strong>Modo Demostración</strong>: Reproduciendo rutina táctica pre-generada. Controles de edición y personalización bloqueados.</span>
                    </div>
                    <button type="button" id="pg-squash-banner-btn">Desbloquear Suite 🔑</button>
                `;
                simPanel.insertBefore(demoBanner, simPanel.firstChild);
                const bBtn = demoBanner.querySelector('#pg-squash-banner-btn');
                if (bBtn) bBtn.addEventListener('click', () => openPaywall('Controles del Simulador'));
            }
        } else {
            if (demoBanner) demoBanner.remove();
        }

        const restrictedSelectors = [
            '#btnEditThis', '#btnExport', '[data-exp]',
            '#btnPrev', '#btnNext', '#rtSel',
            '[data-sp="0.25"]', '[data-sp="0.5"]', '[data-sp="1.5"]', '[data-sp="2"]'
        ];
        restrictedSelectors.forEach(sel => {
            document.querySelectorAll(sel).forEach(el => {
                if (!unlocked) {
                    el.classList.add('pg-locked-control');
                    el.setAttribute('title', '🔒 Bloqueado en Modo Demostración');
                } else {
                    el.classList.remove('pg-locked-control');
                    el.removeAttribute('title');
                }
            });
        });

        document.removeEventListener('click', handleSquashClick, true);
        document.addEventListener('click', handleSquashClick, true);

        const currentHash = location.hash.replace(/^#/, '');
        if (!unlocked && lockedNavs.includes(currentHash)) {
            setTimeout(() => {
                const simBtn = document.querySelector('.nav button[data-go="simulador"]');
                if (simBtn) simBtn.click();
                openPaywall(currentHash);
            }, 200);
        }
    }

    function handleSquashClick(e) {
        if (isUnlocked()) return;

        const navBtn = e.target.closest('[data-go]');
        if (navBtn) {
            const goTarget = navBtn.getAttribute('data-go');
            const lockedNavs = ['editor', 'anatomia', 'fisiologia', 'biomecanica', 'lesiones', 'fundamentos'];
            if (lockedNavs.includes(goTarget)) {
                e.preventDefault();
                e.stopPropagation();
                const heading = navBtn.querySelector('h3');
                const name = (heading ? heading.textContent : navBtn.textContent).replace('🔒', '').trim();
                openPaywall(name);
                return;
            }
        }

        const lockedCtrl = e.target.closest('#btnEditThis, #btnExport, [data-exp], #rtSel, .pg-locked-control');
        if (lockedCtrl) {
            e.preventDefault();
            e.stopPropagation();
            openPaywall('Edición y Parámetros del Simulador');
            return;
        }
    }

    // ----------------------------------------------------
    // Intercepción en Curso de Inglés (Quantum Leap English)
    // ----------------------------------------------------
    function applyInglesGuard() {
        const unlocked = isUnlocked();
        // Libre: primera unidad (#u-a1-1 o primer paso) y la ruta
        // Bloqueado: repaso, frases, recursos, metodo y unidades 2 en adelante
        const lockedNavs = ['repaso', 'frases', 'recursos', 'metodo'];

        lockedNavs.forEach((tabId) => {
            const navLink = document.querySelector(`.nav a[href="#${tabId}"], .nav a[data-nav="${tabId}"]`);
            if (navLink) {
                const existingPill = navLink.querySelector('.pg-lock-pill');
                if (!unlocked) {
                    navLink.classList.add('pg-locked-tab');
                    if (!existingPill) {
                        const pill = document.createElement('span');
                        pill.className = 'pg-lock-pill';
                        pill.textContent = '🔒';
                        navLink.appendChild(pill);
                    }
                } else {
                    navLink.classList.remove('pg-locked-tab');
                    if (existingPill) existingPill.remove();
                }
            }
        });

        // Unidades bloqueadas en la ruta
        const unitCards = document.querySelectorAll('.unit-card, .unit, [data-unit]');
        unitCards.forEach((card, idx) => {
            if (idx === 0) return; // Unidad 1 es libre
            const existingPill = card.querySelector('.pg-lock-pill');
            if (!unlocked) {
                card.classList.add('pg-locked-tab');
                if (!existingPill) {
                    const pill = document.createElement('span');
                    pill.className = 'pg-lock-pill';
                    pill.textContent = '🔒';
                    card.appendChild(pill);
                }
            } else {
                card.classList.remove('pg-locked-tab');
                if (existingPill) existingPill.remove();
            }
        });

        document.removeEventListener('click', handleInglesClick, true);
        document.addEventListener('click', handleInglesClick, true);
    }

    function handleInglesClick(e) {
        if (isUnlocked()) return;
        const targetA = e.target.closest('a');
        if (!targetA) return;

        const href = targetA.getAttribute('href') || '';
        const navId = (targetA.dataset && targetA.dataset.nav) || href.replace(/^#/, '');
        const lockedNavs = ['repaso', 'frases', 'recursos', 'metodo'];

        if (lockedNavs.includes(navId)) {
            e.preventDefault();
            e.stopPropagation();
            openPaywall(targetA.textContent.replace('🔒', '').trim());
            return;
        }

        // Si intentó ir a unidad >= 2 (por ejemplo #u-a1-2, etc.)
        const unitMatch = href.match(/^#u-[a-z0-9]+-(\d+)/i);
        if (unitMatch && parseInt(unitMatch[1], 10) > 1) {
            e.preventDefault();
            e.stopPropagation();
            openPaywall('Unidad ' + unitMatch[1]);
        }
    }

    // ----------------------------------------------------
    // Intercepción en Torneos Squash Popayán
    // ----------------------------------------------------
    
    function applyFaroGuard() {
        const unlocked = isUnlocked();
        const freeHrefs = ['#que-es', '#sistema'];
        const lockedSectionIds = ['sensores', 'materiales', 'electronica', 'carcasa', 'montaje', 'firmware', 'puesta', 'entrenar', 'problemas', 'seguridad', 'siguiente', 'archivos'];

        // 1. Bloqueo en índice lateral
        const links = document.querySelectorAll('nav.indice a, .indice a');
        links.forEach((a) => {
            const href = a.getAttribute('href') || '';
            if (freeHrefs.includes(href)) {
                a.classList.remove('pg-locked');
                const p = a.querySelector('.pg-lock-pill');
                if (p) p.remove();
                return;
            }
            const existingPill = a.querySelector('.pg-lock-pill');
            if (!unlocked) {
                a.classList.add('pg-locked');
                if (!existingPill) {
                    const pill = document.createElement('span');
                    pill.className = 'pg-lock-pill';
                    pill.textContent = '🔒';
                    a.appendChild(pill);
                }
            } else {
                a.classList.remove('pg-locked');
                if (existingPill) existingPill.remove();
            }
        });

        // 2. Bloqueo físico y visual de las secciones técnicas (electrónica, STL 3D, firmware)
        lockedSectionIds.forEach(id => {
            const sec = document.getElementById(id);
            if (!sec) return;
            if (!unlocked) {
                sec.style.display = 'none';
                sec.classList.add('pg-faro-locked');
            } else {
                sec.style.display = '';
                sec.classList.remove('pg-faro-locked');
            }
        });

        // 3. Tarjeta de barrera de paywall tras la sección gratuita #sistema
        const sistemaSec = document.getElementById('sistema');
        let barrier = document.getElementById('pg-faro-paywall-barrier');
        if (!unlocked) {
            if (!barrier && sistemaSec && sistemaSec.parentNode) {
                barrier = document.createElement('div');
                barrier.id = 'pg-faro-paywall-barrier';
                barrier.className = 'pg-faro-barrier-card';
                barrier.innerHTML = `
                    <div style="font-size:2.4rem; margin-bottom:0.5rem;">🔒</div>
                    <h3>Contenido Exclusivo · Kit y Manual de Taller Faro</h3>
                    <p>
                        Has completado la <strong>vista previa gratuita</strong> (Introducción y Sistema). Los módulos técnicos de esquemas eléctricos interactivos, firmware ESP32-S3 (2.700 líneas), despiece 3D y planos 1:1 requieren clave de alumno o adquisición del kit.
                    </p>
                    <div style="display:flex; justify-content:center; gap:0.75rem; flex-wrap:wrap;">
                        <button type="button" id="pg-faro-barrier-unlock-btn" style="background:linear-gradient(135deg, #0284c7, #06b6d4); color:#fff; font-weight:700; border:none; padding:0.65rem 1.35rem; border-radius:10px; cursor:pointer; font-size:0.92rem; box-shadow:0 4px 15px rgba(2,132,199,0.35);">
                            🔑 Desbloquear con Clave de Alumno
                        </button>
                        <a href="/plataforma.html?buy=faro#cursos" target="_blank" style="background:rgba(255,255,255,0.08); color:#e2e8f0; font-weight:600; border:1px solid rgba(255,255,255,0.2); padding:0.65rem 1.25rem; border-radius:10px; text-decoration:none; font-size:0.92rem;">
                            💳 Adquirir Kit &amp; Manual de Taller
                        </a>
                    </div>
                `;
                sistemaSec.parentNode.insertBefore(barrier, sistemaSec.nextSibling);
                const uBtn = barrier.querySelector('#pg-faro-barrier-unlock-btn');
                if (uBtn) {
                    uBtn.addEventListener('click', () => openPaywall('faro'));
                }
            }
        } else {
            if (barrier) barrier.remove();
        }

        // 4. Interceptores de interacción y scroll
        if (!window.__faroGuardBound) {
            window.__faroGuardBound = true;
            document.addEventListener('click', (e) => {
                if (isUnlocked()) return;
                const a = e.target.closest('nav.indice a, .indice a');
                if (!a) return;
                const href = a.getAttribute('href') || '';
                if (!freeHrefs.includes(href)) {
                    e.preventDefault();
                    e.stopPropagation();
                    openPaywall('faro');
                }
            }, true);

            window.addEventListener('scroll', () => {
                if (isUnlocked()) return;
                const barrierEl = document.getElementById('pg-faro-paywall-barrier');
                if (barrierEl) {
                    const rect = barrierEl.getBoundingClientRect();
                    if (rect.bottom < -280) {
                        barrierEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        openPaywall('faro');
                    }
                }
            }, { passive: true });
        }
    }

    
    function applyArbitrajeGuard() {
        const unlocked = isUnlocked();
        // Módulos que requieren clave completa: Árbol de interferencias y Planilla/Marcador
        const lockedTabs = ['interferencia', 'marcador'];

        lockedTabs.forEach((tabId) => {
            const btn = document.querySelector(`.nav button[data-go="${tabId}"]`);
            if (btn) {
                const existingPill = btn.querySelector('.pg-lock-pill');
                if (!unlocked) {
                    btn.classList.add('pg-locked-tab');
                    if (!existingPill) {
                        const pill = document.createElement('span');
                        pill.className = 'pg-lock-pill';
                        pill.textContent = '🔒';
                        btn.appendChild(pill);
                    }
                } else {
                    btn.classList.remove('pg-locked-tab');
                    if (existingPill) existingPill.remove();
                }
            }
        });

        if (!window.__arbitrajeGuardBound) {
            window.__arbitrajeGuardBound = true;
            document.addEventListener('click', (e) => {
                if (isUnlocked()) return;
                const btn = e.target.closest('[data-go]');
                if (btn) {
                    const go = btn.getAttribute('data-go');
                    if (lockedTabs.includes(go)) {
                        e.preventDefault();
                        e.stopImmediatePropagation();
                        enforceFreePreviewState();
                        openPaywall('Árbol de Interferencias');
                    }
                }
            }, true);
        }

        const curHash = (location.hash || '').replace(/^#/, '').toLowerCase();
        if (!unlocked && lockedTabs.includes(curHash)) {
            setTimeout(() => {
                enforceFreePreviewState();
                openPaywall('Árbol de Interferencias');
            }, 80);
        }
    }

    function applyTorneosGuard() {
        const unlocked = isUnlocked();
        // Libre: vista de cuadros / partidos demo
        // Bloqueado: creación de torneos, exportación de reportes, sincronización en vivo
        const restrictedSelectors = ['#btnNewTournament', '#btnSyncFirebase', '#btnExportPdf', '[data-action="admin"]'];
        restrictedSelectors.forEach(sel => {
            document.querySelectorAll(sel).forEach(el => {
                if (!unlocked) {
                    el.classList.add('pg-locked-control');
                    el.setAttribute('title', '🔒 Bloqueado en Vista Previa');
                } else {
                    el.classList.remove('pg-locked-control');
                    el.removeAttribute('title');
                }
            });
        });
    }

    // ----------------------------------------------------
    // Intercepción en Laboratorio de Obra Eléctrica (Instalación Residencial)
    // ----------------------------------------------------
    function applyInstalacionGuard() {
        const unlocked = isUnlocked();
        const lockedStages = ['acometida', 'tierra', 'circuitos', 'canal', 'tablero', 'cableado', 'pruebas', 'dictamen'];

        // 1. Botones de pasos en la cabecera (#pasos button)
        const pasoButtons = document.querySelectorAll('#pasos button');
        pasoButtons.forEach((btn) => {
            const id = btn.dataset.id;
            if (!id || id === 'inicio' || id === 'plano') {
                btn.classList.remove('pg-locked');
                const p = btn.querySelector('.pg-lock-pill');
                if (p) p.remove();
                return;
            }

            const existingPill = btn.querySelector('.pg-lock-pill');
            if (!unlocked) {
                btn.classList.add('pg-locked');
                if (!existingPill) {
                    const pill = document.createElement('span');
                    pill.className = 'pg-lock-pill';
                    pill.textContent = '🔒';
                    btn.appendChild(pill);
                }
            } else {
                btn.classList.remove('pg-locked');
                if (existingPill) existingPill.remove();
            }
        });

        // 2. Intercepción de clics en #pasos y botones de etapas
        if (!window.__instalacionGuardBound) {
            window.__instalacionGuardBound = true;
            document.addEventListener('click', (e) => {
                if (isUnlocked()) return;
                const btn = e.target.closest('#pasos button');
                if (!btn) return;
                const stageId = btn.dataset.id;
                if (lockedStages.includes(stageId)) {
                    e.preventDefault();
                    e.stopImmediatePropagation();
                    enforceFreePreviewState();
                    const stageName = btn.textContent.replace('🔒', '').trim() || stageId;
                    openPaywall(stageName);
                }
            }, true);
        }

        // 3. Validar hash actual si apunta a una etapa bloqueada
        const curHash = (location.hash || '').replace(/^#/, '').toLowerCase();
        if (!unlocked && lockedStages.includes(curHash)) {
            setTimeout(() => {
                enforceFreePreviewState();
                openPaywall(curHash);
            }, 80);
        }
    }

    // ----------------------------------------------------
    // Actualización de estado general
    // ----------------------------------------------------
    function updateGuardState() {
        if (isRecorrido) return; // Tour 3D liberado
        if (isPec || courseId === 'pec') {
            renderTopBar();
            return; // PEC liberado sin clave
        }

        renderTopBar();
        if (isPendulo) {
            applyPenduloGuard();
        } else if (isVenturi) {
            applyVenturiGuard();
        } else if (isTransformadores) {
            applyTransformadoresGuard();
        } else if (isSquash) {
            applySquashGuard();
        } else if (isIngles) {
            applyInglesGuard();
        } else if (isTorneos) {
            applyTorneosGuard();
        } else if (isFaro) {
            applyFaroGuard();
        } else if (isInstalacion || getCurrentCourseId() === 'instalacion') {
            applyInstalacionGuard();
        } else {
            // Notebook interactivo por defecto (Óptica, Mecánica, Materiales, Ondas, Termo, Fluidos, Cuántica, RETIE, etc.)
            applyNotebookGuard();
        }
    }


    // ========================================================
    // MONITOR GLOBAL DE HASH & NAVEGACIÓN
    // ========================================================
    function checkCurrentHashLock() {
        if (isUnlocked()) return;
        const cId = getCurrentCourseId();
        if (cId === 'venturi' || cId === 'pendulo' || cId === 'riel' || cId === 'calibre' || isVenturi || isPendulo) return;
        const rawHash = decodeURIComponent(location.hash.replace(/^#/, '')).split('.')[0].toLowerCase();
        if (!rawHash || rawHash === 'inicio') return;

        if (cId === 'instalacion' || isInstalacion) {
            const lockedStages = ['acometida', 'tierra', 'circuitos', 'canal', 'tablero', 'cableado', 'pruebas', 'dictamen'];
            if (lockedStages.includes(rawHash)) {
                enforceFreePreviewState();
                openPaywall(rawHash);
            }
            return;
        }

        if (cId === 'squash_arbitraje') {
            if (['interferencia', 'marcador'].includes(rawHash)) {
                enforceFreePreviewState();
                openPaywall(rawHash === 'interferencia' ? 'Árbol de Interferencias' : 'Planilla Oficial');
            }
            return;
        }

        if (isPendulo) {
            if (['real', 'cuaderno', 'matematico', 'guia'].includes(rawHash)) {
                enforceFreePreviewState();
                openPaywall(rawHash);
            }
            return;
        }

        if (isVenturi) {
            if (['cuaderno', 'guia'].includes(rawHash)) {
                enforceFreePreviewState();
                openPaywall(rawHash);
            }
            return;
        }

        if (isTransformadores) {
            if (['cuaderno', 'exposicion', 'guia'].includes(rawHash)) {
                enforceFreePreviewState();
                openPaywall(rawHash);
            }
            return;
        }

        if (isSquash) {
            if (['editor', 'anatomia', 'fisiologia', 'biomecanica', 'lesiones', 'fundamentos'].includes(rawHash)) {
                enforceFreePreviewState();
                openPaywall(rawHash);
            }
            return;
        }

        // Notebooks por defecto
        const isStrictPrivate = isResultados || isOro;
        const firstThematic = (getFirstThematicId() || '').toLowerCase();
        if (!isStrictPrivate && firstThematic && rawHash === firstThematic) return;

        enforceFreePreviewState();
        openPaywall(rawHash);
    }

    window.addEventListener('hashchange', checkCurrentHashLock);
    window.addEventListener('popstate', checkCurrentHashLock);

    // Inicialización al cargar el DOM
    
    // Telemetría en vivo de sesiones activas (Anti-compartir cuentas y control de accesos)
    function initActiveSessionTelemetry(cId) {
        try {
            const FIREBASE_BASE = 'https://squashpopayan-65e33-default-rtdb.firebaseio.com';
            let sId = sessionStorage.getItem('physicsailab_session_id');
            if (!sId) {
                sId = 'ses_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now().toString(36);
                sessionStorage.setItem('physicsailab_session_id', sId);
            }

            const profile = JSON.parse(localStorage.getItem('physicsailab_student_profile') || '{}');
            const isAdminUser = localStorage.getItem('physicsailab_admin') === 'true';
            const studentName = isAdminUser ? '👑 Profesor Manuel Obando' : (profile.name || 'Estudiante / Visitante');
            const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
            const dev = isMobile ? 'Móvil' : 'PC / Laptop';

            function beat() {
                const payload = {
                    sessionId: sId,
                    studentName: studentName,
                    courseId: cId,
                    pageTitle: document.title || cId,
                    path: location.pathname,
                    device: dev,
                    lastSeen: Date.now(),
                    isUnlocked: isUnlocked(),
                    isOnline: true
                };

                fetch(`${FIREBASE_BASE}/active_sessions/${sId}.json`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                }).catch(() => {});

                // Verificar si esta sesión fue expulsada por el docente
                fetch(`${FIREBASE_BASE}/revoked_sessions/${sId}.json`)
                    .then(r => r.json())
                    .then(rev => {
                        if (rev === true) {
                            setCourseUnlocked(cId, false);
                            alert('🔒 Tu sesión ha sido cerrada por el docente administrador. Por favor ingresa nuevamente tu clave.');
                            location.reload();
                        }
                    }).catch(() => {});
            }

            beat();
            setInterval(beat, 45000);
        } catch(e) {}
    }

    function init() {
        initActiveSessionTelemetry(getCurrentCourseId());
        updateGuardState();
        setTimeout(updateGuardState, 150);
        setTimeout(updateGuardState, 500);
        setTimeout(updateGuardState, 1200);

        // Observar cambios dinámicos en la tabla de contenidos si se construye asíncronamente
        const tocEl = document.querySelector('#toc, .toc, .nav, nav, #pasos');
        if (tocEl && window.MutationObserver) {
            const obs = new MutationObserver(() => {
                updateGuardState();
            });
            obs.observe(tocEl, { childList: true, subtree: true });
        }

        window.addEventListener('hashchange', () => {
            setTimeout(updateGuardState, 80);
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        setTimeout(init, 30);
    }

    // Exportar a window para control manual si se requiere
    window.PhysicsAILabGuard = {
        isUnlocked,
        setUnlocked,
        openPaywall,
        update: updateGuardState,
        getCurrentCourseId
    };
})();
