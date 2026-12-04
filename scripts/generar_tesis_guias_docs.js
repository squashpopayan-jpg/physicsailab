/**
 * Genera los 5 documentos oficiales en Word (.docx) para el espacio privado
 * de estudiantes de trabajo de grado (/tesis-guias/docs/).
 * Reutiliza el motor puro 06-zip.js y 07-docx.js del curso Guías y Montajes.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const libDir = path.join(root, 'material', '1_cursos', 'guias', 'src', 'lib');
const dataFile = path.join(root, 'web', 'tesis-guias', 'tesis-data.js');
const outDir = path.join(root, 'web', 'tesis-guias', 'docs');

const sandbox = { window: {}, TextEncoder, console, Math, Date, JSON };
vm.createContext(sandbox);
for (const f of ['06-zip.js', '07-docx.js']) {
    vm.runInContext(fs.readFileSync(path.join(libDir, f), 'utf8'), sandbox, { filename: f });
}
vm.runInContext(fs.readFileSync(dataFile, 'utf8'), sandbox, { filename: 'tesis-data.js' });

const EM = sandbox.window.EM;
const DATA = sandbox.window.TESIS_GUIAS_DATA;

fs.mkdirSync(outDir, { recursive: true });

const letras = ['A', 'B', 'C', 'D'];

function buildQuizDocx(quiz, modulo, filename, docTitle, docSub) {
    const blocks = [
        { t: 'titulo', text: docTitle, sub: docSub },
        {
            t: 'campos',
            cols: 2,
            pares: [
                ['Programa / Espacio', 'Trabajo de Grado · Guías y Montajes de Física'],
                ['Director / Docente', 'Mg. Manuel Alejandro Obando (Unicauca)'],
                ['Referencia base', modulo.capitulosRef],
                ['Total preguntas', `${quiz.preguntas.length} preguntas de selección múltiple`]
            ]
        },
        {
            t: 'caja',
            titulo: 'Instrucciones para estudiantes de trabajo de grado',
            items: [
                '1. Lea primero la síntesis normativa y técnica de la Sección I.',
                '2. Responda el cuestionario de la Sección II sin consultar la hoja de respuestas.',
                '3. Verifique sus respuestas en la Sección III y prepare su argumentación oral usando la norma o cita exacta.'
            ]
        },
        { t: 'h1', text: 'Sección I · Síntesis de Dominio Obligatorio' },
        { t: 'p', text: modulo.resumen }
    ];

    for (const p of modulo.puntosClave) {
        blocks.push({ t: 'h2', text: p.norma });
        blocks.push({ t: 'p', text: p.detalle });
    }

    blocks.push({ t: 'salto' });
    blocks.push({ t: 'h1', text: 'Sección II · Cuestionario de Evaluación y Sustentación' });
    blocks.push({
        t: 'campos',
        cols: 2,
        pares: [
            ['Nombre del estudiante', ''],
            ['Fecha', ''],
            ['Código / Grupo', ''],
            ['Calificación', `_____ / ${quiz.preguntas.length}`]
        ]
    });

    quiz.preguntas.forEach((q, idx) => {
        blocks.push({ t: 'h3', text: `Pregunta ${idx + 1}. ${q.pregunta}` });
        q.opciones.forEach((op, oi) => {
            blocks.push({ t: 'p', text: `<b>${letras[oi]}.</b> ${op}` });
        });
    });

    blocks.push({ t: 'salto' });
    blocks.push({ t: 'h1', text: 'Sección III · Hoja de Respuestas y Justificación Normativa' });
    blocks.push({
        t: 'tabla',
        head: ['#', 'Resp.', 'Referencia exacta', 'Justificación para defensa de trabajo de grado'],
        widths: [0.5, 0.7, 2.2, 4.6],
        small: true,
        rows: quiz.preguntas.map((q, idx) => [
            String(idx + 1),
            letras[q.correcta],
            q.referencia,
            q.explicacion
        ])
    });

    const bytes = EM.docx(blocks, {
        titulo: docTitle,
        autor: 'Mg. Manuel Alejandro Obando — PhysicsAILab',
        encabezado: `PhysicsAILab · Trabajo de Grado (Privado) · ${docTitle}`,
        pie: 'Uso exclusivo estudiantes de trabajo de grado · www.physicsailab.com'
    });
    fs.writeFileSync(path.join(outDir, filename), bytes);
    console.log(`✅ Generado ${filename} (${(bytes.length / 1024).toFixed(1)} KB)`);
}

function buildDossierDocx() {
    const blocks = [
        {
            t: 'titulo',
            text: 'Dossier Maestro de Sustentación y Bibliografía Obligatoria',
            sub: 'Preparación integral para defensa de Trabajo de Grado — Guías y Montajes de Laboratorio de Física'
        },
        {
            t: 'campos',
            cols: 2,
            pares: [
                ['Director / Autor', 'Mg. Manuel Alejandro Obando (Unicauca)'],
                ['Plataforma base', 'www.physicsailab.com (Guías y Montajes)'],
                ['Preguntas de jurado', `${DATA.preguntasDefensa.length} escenarios críticos resueltos`],
                ['Fuentes clave', `${DATA.bibliografia.length} bloques bibliográficos y normativos`]
            ]
        },
        { t: 'h1', text: '1. Lista de Chequeo Previa a la Sustentación' },
        { t: 'ol', items: DATA.checklistDefensa },
        { t: 'salto' },
        { t: 'h1', text: '2. Preguntas Difíciles de Jurado y Respuestas Modelo' }
    ];

    DATA.preguntasDefensa.forEach((d, idx) => {
        blocks.push({ t: 'h2', text: `${idx + 1}. [${d.categoria}] ${d.pregunta}` });
        blocks.push({ t: 'p', text: `<b>Respuesta modelo fundamentada:</b> ${d.respuestaModelo}` });
        blocks.push({
            t: 'caja',
            titulo: 'Qué NO decir en la defensa',
            text: d.evitar
        });
    });

    blocks.push({ t: 'salto' });
    blocks.push({ t: 'h1', text: '3. Biblioteca Obligatoria ("Sí o Sí") y Recomendada' });
    blocks.push({
        t: 'p',
        text: 'Todo estudiante que realiza su trabajo de grado en elaboración de guías y montajes de laboratorio de física debe conocer, citar y saber defender los siguientes documentos y textos:'
    });
    blocks.push({
        t: 'tabla',
        head: ['Categoría', 'Prioridad', 'Texto / Norma / Autor', 'Por qué es indispensable para su tesis y defensa'],
        widths: [1.5, 1.3, 2.7, 3.5],
        small: true,
        rows: DATA.bibliografia.map((b) => [
            b.categoria,
            b.prioridad,
            `<b>${b.titulo}</b> (${b.autor}, ${b.anio})`,
            b.porQueLeer
        ])
    });

    const filename = '05_Dossier_Sustentacion_y_Bibliografia_Obligatoria.docx';
    const bytes = EM.docx(blocks, {
        titulo: 'Dossier de Sustentación y Bibliografía Obligatoria',
        autor: 'Mg. Manuel Alejandro Obando — PhysicsAILab',
        encabezado: 'PhysicsAILab · Trabajo de Grado (Privado) · Dossier de Sustentación',
        pie: 'Uso exclusivo estudiantes de trabajo de grado · www.physicsailab.com'
    });
    fs.writeFileSync(path.join(outDir, filename), bytes);
    console.log(`✅ Generado ${filename} (${(bytes.length / 1024).toFixed(1)} KB)`);
}

const mapDocs = [
    {
        quizIdx: 0,
        modIdx: 0,
        file: '01_Quiz_Normativa_Educativa_MEN_ICFES.docx',
        title: 'Quiz 1 · Normativa Educativa Colombiana (MEN, DBA, Estándares e ICFES)',
        sub: 'Ley 115 de 1994, Decreto 1075 de 2015, Lineamientos (1998), Estándares Guía 7 (2004), DBA V.1 (2016) y Saber 11.°'
    },
    {
        quizIdx: 1,
        modIdx: 1,
        file: '02_Quiz_NTC4595_GTC45_RETIE_Seguridad.docx',
        title: 'Quiz 2 · Infraestructura, Dotación, Seguridad y Residuos',
        sub: 'NTC 4595:2025, Manual de Dotaciones MEN, GTC 45:2012, Decreto 1072, RETIE, IEC 60825-1, Mercurio, Res. 851/2022 y Ley 1581'
    },
    {
        quizIdx: 2,
        modIdx: 2,
        file: '03_Quiz_Evaluacion_Inclusion_Metrologia_Guias.docx',
        title: 'Quiz 3 · Evaluación, Inclusión, Didáctica, Metrología y Guías',
        sub: 'Decreto 1290 (SIEE), Decreto 1421 (DUA/PIAR), Indagación 0–3, POE/ISLE/V de Gowin, INFLESZ, VIM, GUM y NTC 1486'
    },
    {
        quizIdx: 3,
        modIdx: 3,
        file: '04_Quiz_Montajes_Calibracion_Sensores.docx',
        title: 'Quiz 4 · Elaboración de Montajes, Calibración y Sensores',
        sub: 'Rigidez de soportes, materiales, poleas, OIML, histéresis, ebullición local, Tracker, phyphox y fotopuertas Arduino/ESP32'
    }
];

for (const m of mapDocs) {
    buildQuizDocx(DATA.quizzes[m.quizIdx], DATA.modulosEstudio[m.modIdx], m.file, m.title, m.sub);
}
buildDossierDocx();
console.log('🎉 Todos los documentos .docx generados correctamente.');
