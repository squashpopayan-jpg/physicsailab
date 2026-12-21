// PhysicsAILab — Endpoint Servidor de Verificación de Accesos y Sesión Admin
// Valida clave de administrador (ADMIN_ACCESS_KEY en Vercel env o hash scrypt),
// licencias individuales y claves de curso desde el servidor sin exponer claves en el frontend.

const crypto = require('crypto');

const FIREBASE_BASE = 'https://squashpopayan-65e33-default-rtdb.firebaseio.com/physicsailab';

// Hash scrypt con sal aleatoria fija para la clave admin única inicial (cero texto plano en el repo).
// Configurable y rotable en cualquier momento mediante la variable de entorno ADMIN_ACCESS_KEY en Vercel.
const ADMIN_SCRYPT_SALT = 'phy_adm_v2_2026_9c8e1a';
const ADMIN_SCRYPT_HASH = '1bb36a256b05fcd03b87d3230ad6fb16b9abeef0c0bb7f92ccf121c07a174f02';
const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function sha256(str) {
    return crypto.createHash('sha256').update(String(str || ''), 'utf8').digest();
}

function timingSafeStrEqual(a, b) {
    const hashA = sha256(a);
    const hashB = sha256(b);
    return crypto.timingSafeEqual(hashA, hashB);
}

function verifyAdminSecret(candidate) {
    const clean = String(candidate || '').trim().toUpperCase();
    if (!clean) return false;

    const envKey = String(process.env.ADMIN_ACCESS_KEY || '').trim().toUpperCase();
    if (envKey) {
        return timingSafeStrEqual(clean, envKey);
    }

    try {
        const derived = crypto.scryptSync(clean, ADMIN_SCRYPT_SALT, 32);
        const expected = Buffer.from(ADMIN_SCRYPT_HASH, 'hex');
        return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
    } catch (e) {
        return false;
    }
}

function getSigningSecret() {
    const raw = process.env.SESSION_SIGNING_SECRET || process.env.ADMIN_ACCESS_KEY || '';
    // Sin valor por defecto: el repo es público y cualquiera podría firmarse una sesión admin
    return raw.trim();
}

function toBase64Url(input) {
    return Buffer.from(input).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str) {
    const pad = (4 - (str.length % 4)) % 4;
    const b64 = str.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(pad);
    return Buffer.from(b64, 'base64').toString('utf8');
}

function issueAdminToken() {
    const now = Date.now();
    const payload = { role: 'admin', iat: now, exp: now + TOKEN_TTL_MS };
    const encoded = toBase64Url(JSON.stringify(payload));
    const sig = toBase64Url(crypto.createHmac('sha256', getSigningSecret()).update(encoded).digest());
    return `v2.${encoded}.${sig}`;
}

function verifyAdminToken(token) {
    if (typeof token !== 'string' || !token.startsWith('v2.')) return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    if (!getSigningSecret()) return null;
    const [, encoded, providedSig] = parts;
    const expectedSig = toBase64Url(crypto.createHmac('sha256', getSigningSecret()).update(encoded).digest());
    if (!timingSafeStrEqual(providedSig, expectedSig)) return null;

    try {
        const payload = JSON.parse(fromBase64Url(encoded));
        if (!payload || payload.role !== 'admin') return null;
        if (typeof payload.exp !== 'number' || payload.exp <= Date.now()) return null;
        return payload;
    } catch (e) {
        return null;
    }
}

function cleanCode(raw) {
    return String(raw || '').trim().toUpperCase().replace(/[\s\-_]/g, '');
}

async function fbJson(path, options = {}, timeoutMs = 6000) {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const resp = await fetch(`${FIREBASE_BASE}${path}`, { ...options, signal: controller.signal });
        clearTimeout(id);
        if (!resp.ok) return null;
        return await resp.json();
    } catch (e) {
        clearTimeout(id);
        return null;
    }
}

function generateRandomCourseKey(courseId) {
    const prefix = String(courseId || 'FIS').replace(/[^a-z0-9]/gi, '').slice(0, 3).toUpperCase().padEnd(3, 'X');
    const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    const bytes = crypto.randomBytes(6);
    let body = '';
    for (let i = 0; i < 6; i++) {
        body += alphabet[bytes[i] % alphabet.length];
    }
    const year = new Date().getFullYear().toString().slice(-2);
    return `${prefix}-${body}-${year}`;
}

async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    if (req.method === 'OPTIONS') return res.status(200).end();

    if (req.method === 'GET') {
        return res.status(200).json({
            ok: true,
            service: 'PhysicsAILab Access Verification',
            timestamp: new Date().toISOString()
        });
    }

    if (req.method !== 'POST') {
        return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
    }

    const body = typeof req.body === 'string' ? (() => { try { return JSON.parse(req.body); } catch { return {}; } })() : (req.body || {});
    const action = String(body.action || 'verify').trim().toLowerCase();
    const authHeader = String((req.headers && req.headers.authorization) || '');
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const token = String(body.token || bearerToken || '').trim();

    if (action === 'verify-session') {
        const payload = verifyAdminToken(token);
        return res.status(200).json({ ok: true, valid: Boolean(payload), role: payload ? 'admin' : null });
    }

    // Sin secreto de firma no se emiten sesiones: falla cerrado
    const adminSessionResponse = () => getSigningSecret()
        ? res.status(200).json({ ok: true, valid: true, role: 'admin', token: issueAdminToken() })
        : res.status(503).json({ ok: false, valid: false, reason: 'not_configured', error: 'Falta SESSION_SIGNING_SECRET en Vercel.' });

    if (action === 'login') {
        const code = String(body.code || '').trim();
        if (verifyAdminSecret(code)) {
            return adminSessionResponse();
        }
        return res.status(200).json({ ok: false, valid: false, error: 'Contraseña de administrador incorrecta.' });
    }

    if (action === 'admin-keys') {
        const payload = verifyAdminToken(token);
        if (!payload) {
            return res.status(401).json({ ok: false, error: 'Sesión administrativa expirada o inválida.' });
        }

        const subAction = String(body.subAction || 'list').trim().toLowerCase();
        if (subAction === 'list') {
            const keys = (await fbJson('/student_keys_config/monthly_keys.json')) || {};
            return res.status(200).json({ ok: true, keys });
        }

        if (subAction === 'set') {
            const courseId = String(body.courseId || '').trim();
            const key = String(body.key || '').trim().toUpperCase();
            if (!courseId || key.length < 2) {
                return res.status(400).json({ ok: false, error: 'Curso o clave inválida.' });
            }
            const saved = await fbJson(`/student_keys_config/monthly_keys/${encodeURIComponent(courseId)}.json`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(key)
            });
            if (saved === null) {
                return res.status(502).json({ ok: false, error: 'Error al guardar en la base de datos.' });
            }
            return res.status(200).json({ ok: true, courseId, key });
        }

        if (subAction === 'set-all') {
            const keys = body.keys && typeof body.keys === 'object' ? body.keys : null;
            if (!keys) return res.status(400).json({ ok: false, error: 'Objeto de claves inválido.' });
            const normalized = {};
            for (const [k, v] of Object.entries(keys)) {
                if (typeof v === 'string' && v.trim()) normalized[k] = v.trim().toUpperCase();
            }
            const saved = await fbJson('/student_keys_config/monthly_keys.json', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(normalized)
            });
            if (saved === null) {
                return res.status(502).json({ ok: false, error: 'Error al sincronizar claves.' });
            }
            return res.status(200).json({ ok: true, keys: normalized });
        }

        if (subAction === 'regenerate-all') {
            const courseIds = Array.isArray(body.courseIds) ? body.courseIds : [];
            if (courseIds.length === 0) return res.status(400).json({ ok: false, error: 'Lista de cursos vacía.' });
            const existing = (await fbJson('/student_keys_config/monthly_keys.json')) || {};
            const nextKeys = Object.assign({}, existing);
            for (const cid of courseIds) {
                if (typeof cid === 'string' && cid.trim()) {
                    nextKeys[cid.trim()] = generateRandomCourseKey(cid.trim());
                }
            }
            const saved = await fbJson('/student_keys_config/monthly_keys.json', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(nextKeys)
            });
            if (saved === null) {
                return res.status(502).json({ ok: false, error: 'Error al guardar las nuevas claves.' });
            }
            return res.status(200).json({ ok: true, keys: nextKeys });
        }

        return res.status(400).json({ ok: false, error: 'Subacción no soportada.' });
    }

    // action === 'verify' (desbloqueo de estudiante, licencia o administrador)
    const rawCode = String(body.code || '').trim().toUpperCase();
    const courseId = String(body.courseId || '').trim();
    const valClean = cleanCode(rawCode);

    if (!rawCode) {
        return res.status(200).json({ ok: false, valid: false, reason: 'empty', error: 'Ingresa una clave.' });
    }

    // 1. Clave única de Administrador
    if (verifyAdminSecret(rawCode)) {
        return adminSessionResponse();
    }

    // 2. Cursos exclusivos del administrador (ej. Oro con Método)
    if (courseId === 'oro') {
        return res.status(200).json({ ok: false, valid: false, reason: 'admin_only', error: 'Acceso exclusivo de administrador.' });
    }

    // 3. Licencias individuales y claves activas en Firebase
    const [rawLicenses, rawMonthlyKeys] = await Promise.all([
        fbJson('/student_licenses.json'),
        fbJson('/student_keys_config/monthly_keys.json')
    ]);

    const licenseList = Array.isArray(rawLicenses)
        ? rawLicenses.filter(Boolean)
        : (rawLicenses && typeof rawLicenses === 'object' ? Object.values(rawLicenses).filter(Boolean) : []);

    const matchedLic = licenseList.find(l => {
        const lCode = String(l.codigo || l.code || '').trim().toUpperCase();
        return lCode && (lCode === rawCode || (valClean && cleanCode(lCode) === valClean));
    });

    if (matchedLic) {
        if (matchedLic.estado === 'revocado') {
            return res.status(200).json({ ok: false, valid: false, reason: 'revoked', error: 'Este código ha sido revocado.', license: matchedLic });
        }
        const expMs = matchedLic.expiraEn || (matchedLic.expiresAt ? new Date(matchedLic.expiresAt).getTime() : 0);
        if (expMs && Date.now() > expMs) {
            return res.status(200).json({ ok: false, valid: false, reason: 'expired', error: 'Esta licencia ha expirado.' });
        }
        const licCourse = matchedLic.cursoId || matchedLic.courseId || '';
        if (courseId && licCourse && licCourse !== courseId && licCourse !== 'todos' && licCourse !== 'all') {
            return res.status(200).json({ ok: false, valid: false, reason: 'wrong_course', otherCourseId: licCourse });
        }
        return res.status(200).json({
            ok: true,
            valid: true,
            role: 'license',
            courseId: licCourse && licCourse !== 'todos' && licCourse !== 'all' ? licCourse : courseId,
            license: matchedLic
        });
    }

    const monthlyKeys = rawMonthlyKeys && typeof rawMonthlyKeys === 'object' ? rawMonthlyKeys : {};

    if (courseId) {
        const expected = String(monthlyKeys[courseId] || '').trim().toUpperCase();
        if (expected && expected !== 'LIBRE (SIN CLAVE)' && (expected === rawCode || (valClean.length >= 3 && cleanCode(expected) === valClean))) {
            return res.status(200).json({ ok: true, valid: true, role: 'course_key', courseId });
        }
        for (const [otherId, otherKey] of Object.entries(monthlyKeys)) {
            if (otherId === courseId) continue;
            const ot = String(otherKey || '').trim().toUpperCase();
            if (ot && ot !== 'LIBRE (SIN CLAVE)' && (ot === rawCode || (valClean.length >= 3 && cleanCode(ot) === valClean))) {
                return res.status(200).json({ ok: false, valid: false, reason: 'wrong_course', otherCourseId: otherId });
            }
        }
    } else if (valClean.length >= 3) {
        for (const [cid, cKey] of Object.entries(monthlyKeys)) {
            const k = String(cKey || '').trim().toUpperCase();
            if (k && k !== 'LIBRE (SIN CLAVE)' && (k === rawCode || cleanCode(k) === valClean)) {
                return res.status(200).json({ ok: true, valid: true, role: 'course_key', courseId: cid });
            }
        }
    }

    return res.status(200).json({ ok: false, valid: false, reason: 'invalid', error: 'Clave no válida o expirada.' });
}

handler._auth = {
    verifyAdminSecret,
    issueAdminToken,
    verifyAdminToken,
    generateRandomCourseKey
};

module.exports = handler;
