# Sistemas de control — plan de trabajo

Pedido 2026-11-21: «Crear un curso sobre Sistemas de control con el mismo formato que se han hecho cursos anteriores».
Arquitectura de ConCode/fisicoquimica y ConCode/termo (namespace EM, build.js, shot.js, probe.js, MathJax, sims por capítulo).
Acento naranja quemado #C2410C (oscuro #FF9A5C), icono de artefacto «gauge».
Validación: `python tests/referencias.py` (python-control 0.10 + slycot, SciPy, NumPy, SymPy) → `node tests/validar.js`.
Build: `node build.js` → dist/control.html (artefacto) y dist/index.html. Comprobar: `node tools/shot.js check [ids]`,
`node tools/shot.js shot <cap> shots/x.png --sim <sim>`, `node tools/probe.js <cap> <sim> '[{"id":val}]'`.

## Biblioteca (src/core)
- 30-cx.js: EM.cx (complejos), EM.poly (raíces Aberth + centroide de raíces múltiples), EM.la (matrices, expm, SVD de Jacobi, charpoly/eig, lyap, care por función signo + Newton, dare por duplicación).
- 31-ct.js: EM.ct (tf, series/feedback, Bode con fase por factores, márgenes, Routh, rlocus adaptativo, breakaway, kcrit, Nyquist con sangrías, so = segundo orden, stepInfo).
- 32-ss.js: EM.ss (tf2ss/ss2tf, ctrb/obsv, acker, observerGain, lqr/dlqr, lqe/dlqe, gramianos, H2/H∞, c2d zoh/tustin/euler, dsim, stepTF).
- 33-pid.js: EM.pid (tf PID con filtro, ZN, Cohen–Coon, IMC, SIMC, ajuste FOPDT, simulador con saturación/antiwindup/retardo/ruido, relé).
- 34-dg.js: EM.dg (tf en z, c2d, Tustin por polinomios, Jury, aliasing, deadbeat, PID de velocidad).
- 35-nl.js: EM.nl (RK4, plantas: cartpole, maglev, tank, motor, msd, room; función descriptiva; Van der Pol), EM.mpc (QP condensado FISTA + MPC).
- 36-draw.js: EM.cd (Bode 2 paneles, Nyquist, lugar de raíces, respuesta temporal, diagrama de lazo, carro-péndulo, medidor).
- 00-base/10-ui/20-plot/90-app: copiados de fisicoquimica (EM.Plot, Sim, sliders, etc.).

## Capítulos (id · título)
Parte I · Fundamentos
1 intro · ¿Qué es un sistema de control? Lazo abierto y cerrado
2 modelado · Modelado de sistemas dinámicos y linealización
3 laplace · Transformada de Laplace y funciones de transferencia
Parte II · Análisis en el dominio del tiempo
4 segundo-orden · Respuesta transitoria: primer y segundo orden
5 estabilidad · Estabilidad y criterio de Routh–Hurwitz
6 error · Error en estado estacionario y tipo de sistema
Parte III · Lugar de las raíces
7 rlocus · El lugar de las raíces
8 dis-rlocus · Diseño con el lugar de las raíces
Parte IV · Respuesta en frecuencia
9 bode · Respuesta en frecuencia y diagramas de Bode
10 nyquist · Criterio de Nyquist y márgenes de estabilidad
11 dis-frec · Diseño en frecuencia: adelanto, atraso y formación del lazo
Parte V · Control PID
12 pid · El controlador PID
13 sintonia · Sintonía de PID e identificación
14 estructuras · Estructuras de control: cascada, anticipación, tiempo muerto
Parte VI · Espacio de estados
15 estado · Modelos en espacio de estados
16 ctrl-obs · Controlabilidad y observabilidad
17 realim · Realimentación de estados y ubicación de polos
18 obs · Observadores y compensadores dinámicos
19 lqr · Control óptimo cuadrático (LQR)
20 kalman · Filtro de Kalman y LQG
Parte VII · Control digital
21 muestreo · Muestreo, retenedores y transformada z
22 digital · Diseño de controladores digitales
Parte VIII · Robustez y no linealidad
23 robustez · Sensibilidad, robustez y límites fundamentales
24 mimo · Sistemas multivariables
25 nolineal · Sistemas no lineales: plano de fase, Lyapunov y función descriptiva
26 mpc · Control predictivo con restricciones
27 casos · Casos de estudio integradores
Apéndices: A formulario · B validación · C bibliografía
Portada: 00-inicio (hero propio).

## Estado
2026-11-21: esqueleto copiado de fisicoquimica; biblioteca 30–36 escrita y validada (586/586 pruebas).
Flujo por capítulo: js sims → html (herramienta Write; NO heredoc bash con apóstrofes) → build → probe/node números → texto con LaTeX en cadenas r"" si se usa Python → tests (referencias.py + validar.js) → check/shot.
Regla de oro: verificar cada cifra con node antes de escribirla en el texto.

## Avance
2026-11-21: portada + 27 capítulos + apéndices A/B/C escritos; build OK (31 plantillas, 86 sims), check de escritorio y móvil sin errores. 630/630 pruebas (594 de la biblioteca + 36 de los números de los caps. 24–27 contra SciPy/python-control).

## Publicado
https://claude.ai/artifact/BXv46ei5Be6B3j6NFkuHN1 (privado, icono gauge). Actualizar: `node build.js` y republicar dist/control.html con la misma ruta.
