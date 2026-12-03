// PhysicsAILab - API de Control de Licencias y Suscripciones SaaS (Préstamos, Oro & Celulares)
// GET  /api/oro-license?empresa=<slug> -> valida vigencia contra reloj real del servidor
// POST /api/oro-license -> operaciones Súper-Admin (crear, renovar +30d, suspender, eliminar, config pagos)

const crypto = require('crypto');

const FIREBASE_SAAS_BASE = 'https://squashpopayan-65e33-default-rtdb.firebaseio.com/prestamos_articulos_oro_saas';
const DEFAULT_MASTER_KEY = process.env.ORO_SUPERADMIN_KEY || 'SUPER-ADMIN-2026';

function cleanSlug(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
}

function timingSafeMatch(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getColombiaTodayStr(nowMs = Date.now()) {
  const colombiaMs = nowMs - 5 * 60 * 60 * 1000;
  return new Date(colombiaMs).toISOString().split('T')[0];
}

function addDaysToDateStr(dateStr, days) {
  const [y, m, d] = String(dateStr).split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + Number(days));
  return dt.toISOString().split('T')[0];
}

function diffDaysFromToday(expiresAtStr, todayStr) {
  if (!expiresAtStr) return -999;
  const [ey, em, ed] = String(expiresAtStr).slice(0, 10).split('-').map(Number);
  const [ty, tm, td] = String(todayStr).slice(0, 10).split('-').map(Number);
  if (!ey || !em || !ed || !ty || !tm || !td) return -999;
  const expMs = Date.UTC(ey, em - 1, ed);
  const todayMs = Date.UTC(ty, tm - 1, td);
  return Math.round((expMs - todayMs) / (1000 * 60 * 60 * 24));
}

async function fbFetch(path, options = {}, timeoutMs = 6000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(`${FIREBASE_SAAS_BASE}${path}`, {
      ...options,
      signal: controller.signal,
    });
    clearTimeout(id);
    if (!resp.ok) return null;
    return await resp.json();
  } catch (e) {
    clearTimeout(id);
    return null;
  }
}

function computeLicenseState(tenant, settings, todayStr) {
  if (!tenant) {
    return {
      exists: false,
      allowed: false,
      status: 'not_found',
      daysRemaining: 0,
    };
  }

  const graceDays = Number(tenant.graceDays ?? settings?.graceDaysDefault ?? 0);
  const daysRemaining = diffDaysFromToday(tenant.expiresAt, todayStr);

  if (tenant.manualStatus === 'suspended') {
    return {
      exists: true,
      allowed: false,
      status: 'suspended',
      daysRemaining,
      graceDays,
    };
  }

  if (tenant.manualStatus === 'lifetime' || tenant.planType === 'lifetime') {
    return {
      exists: true,
      allowed: true,
      status: 'active',
      daysRemaining: 9999,
      graceDays,
    };
  }

  if (daysRemaining < -graceDays) {
    return {
      exists: true,
      allowed: false,
      status: 'expired',
      daysRemaining,
      graceDays,
    };
  }

  if (daysRemaining <= 3) {
    return {
      exists: true,
      allowed: true,
      status: 'expiring_soon',
      daysRemaining,
      graceDays,
    };
  }

  return {
    exists: true,
    allowed: true,
    status: 'active',
    daysRemaining,
    graceDays,
  };
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0, s-maxage=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const nowMs = Date.now();
  const todayStr = getColombiaTodayStr(nowMs);

  // GET: Validar licencia de una empresa específica
  if (req.method === 'GET') {
    const rawEmpresa = (req.query && (req.query.empresa || req.query.tenant)) || 'principal';
    const slug = cleanSlug(rawEmpresa) || 'principal';

    const settings = (await fbFetch('/settings.json')) || {};
    const paymentInfo = {
      nequi: settings.nequi || '',
      bancolombia: settings.bancolombia || '',
      whatsapp: settings.whatsapp || '',
      titular: settings.titular || 'Administración',
      instrucciones:
        settings.instrucciones ||
        'Realiza el pago de tu mensualidad y envía el comprobante por WhatsApp para reactivar tu servicio al instante.',
    };

    if (slug === 'principal') {
      return res.status(200).json({
        ok: true,
        exists: true,
        allowed: true,
        isOwner: true,
        empresa: 'principal',
        companyName: 'Cuenta Principal (Propietario)',
        status: 'active',
        planName: 'Plan Propietario',
        daysRemaining: 9999,
        expiresAt: '2099-12-31',
        serverDate: todayStr,
        serverTime: new Date(nowMs).toISOString(),
        paymentInfo,
      });
    }

    const tenant = await fbFetch(`/tenants/${encodeURIComponent(slug)}.json`);
    const computed = computeLicenseState(tenant, settings, todayStr);

    return res.status(200).json({
      ok: true,
      exists: computed.exists,
      allowed: computed.allowed,
      isOwner: false,
      empresa: slug,
      companyName: tenant?.companyName || slug,
      status: computed.status,
      planName: tenant?.planName || 'Plan Mensual Pro',
      monthlyPrice: Number(tenant?.monthlyPrice ?? settings.monthlyPriceDefault ?? 50000),
      daysRemaining: computed.daysRemaining,
      graceDays: computed.graceDays || 0,
      expiresAt: tenant?.expiresAt || null,
      notes: tenant?.notes || '',
      serverDate: todayStr,
      serverTime: new Date(nowMs).toISOString(),
      paymentInfo,
    });
  }

  // POST: Operaciones Súper-Admin
  if (req.method === 'POST') {
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch (e) {
        return res.status(400).json({ ok: false, error: 'JSON inválido.' });
      }
    }
    body = body || {};

    const settings = (await fbFetch('/settings.json')) || {};
    const expectedKey = settings.masterKey || DEFAULT_MASTER_KEY;

    const authHeader = String(req.headers.authorization || req.headers.Authorization || '');
    const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
    const providedKey = (bearerMatch ? bearerMatch[1] : body.masterKey || '').trim();

    // Permitir además el token de dueño si aún no se ha configurado otra clave maestra personalizada
    const isAuthorized =
      timingSafeMatch(providedKey, expectedKey) ||
      (!settings.masterKey && timingSafeMatch(providedKey, 'ADMIN-2026'));

    if (!isAuthorized) {
      return res.status(401).json({
        ok: false,
        error: 'Clave Súper-Admin inválida. Verifica tu clave maestra de licencias.',
      });
    }

    const action = body.action || 'list';

    if (action === 'list') {
      const tenantsObj = (await fbFetch('/tenants.json')) || {};
      const list = Object.values(tenantsObj)
        .filter((t) => t && t.slug)
        .map((t) => {
          const computed = computeLicenseState(t, settings, todayStr);
          return {
            ...t,
            computedStatus: computed.status,
            allowed: computed.allowed,
            daysRemaining: computed.daysRemaining,
          };
        })
        .sort((a, b) => String(a.companyName || '').localeCompare(String(b.companyName || '')));

      return res.status(200).json({
        ok: true,
        serverDate: todayStr,
        tenants: list,
        settings: {
          nequi: settings.nequi || '',
          bancolombia: settings.bancolombia || '',
          whatsapp: settings.whatsapp || '',
          titular: settings.titular || '',
          instrucciones: settings.instrucciones || '',
          monthlyPriceDefault: Number(settings.monthlyPriceDefault ?? 50000),
          graceDaysDefault: Number(settings.graceDaysDefault ?? 0),
          hasCustomMasterKey: Boolean(settings.masterKey),
        },
      });
    }

    if (action === 'upsert') {
      const slug = cleanSlug(body.slug || body.empresa || body.companyName);
      if (!slug || slug === 'principal' || slug === 'all') {
        return res.status(400).json({ ok: false, error: 'Código de empresa inválido o reservado.' });
      }
      const existing = (await fbFetch(`/tenants/${encodeURIComponent(slug)}.json`)) || {};
      const initialDays = Number(body.initialDays ?? 30);
      const defaultExpires = addDaysToDateStr(todayStr, initialDays);

      const tenantPayload = {
        ...existing,
        slug,
        companyName: String(body.companyName || existing.companyName || slug).trim(),
        ownerName: String(body.ownerName ?? existing.ownerName ?? '').trim(),
        phone: String(body.phone ?? existing.phone ?? '').trim(),
        planName: String(body.planName || existing.planName || 'Plan Mensual Pro').trim(),
        monthlyPrice: Number(body.monthlyPrice ?? existing.monthlyPrice ?? 50000),
        graceDays: Number(body.graceDays ?? existing.graceDays ?? settings.graceDaysDefault ?? 0),
        expiresAt: body.expiresAt || existing.expiresAt || defaultExpires,
        manualStatus: body.manualStatus || existing.manualStatus || 'active',
        adminKeyHint: body.adminKeyHint || existing.adminKeyHint || 'ADMIN-2026',
        notes: String(body.notes ?? existing.notes ?? '').trim(),
        createdAt: existing.createdAt || new Date(nowMs).toISOString(),
        updatedAt: new Date(nowMs).toISOString(),
      };

      await fbFetch(`/tenants/${encodeURIComponent(slug)}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tenantPayload),
      });

      return res.status(200).json({ ok: true, tenant: tenantPayload });
    }

    if (action === 'renew') {
      const slug = cleanSlug(body.slug || body.empresa);
      const existing = await fbFetch(`/tenants/${encodeURIComponent(slug)}.json`);
      if (!existing) {
        return res.status(404).json({ ok: false, error: 'Empresa no encontrada.' });
      }
      const days = Number(body.days ?? 30);
      const currentDaysLeft = diffDaysFromToday(existing.expiresAt, todayStr);
      // Si aún tiene días vigentes y no es pasado, sumar desde su fecha de vencimiento; si ya venció, sumar desde hoy
      const baseDate = currentDaysLeft > 0 ? existing.expiresAt : todayStr;
      const newExpiresAt = addDaysToDateStr(baseDate, days);

      const updated = {
        ...existing,
        expiresAt: newExpiresAt,
        manualStatus: 'active',
        lastPaymentDate: todayStr,
        lastPaymentAmount: Number(body.amount ?? existing.monthlyPrice ?? 50000),
        updatedAt: new Date(nowMs).toISOString(),
      };

      await fbFetch(`/tenants/${encodeURIComponent(slug)}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });

      return res.status(200).json({ ok: true, tenant: updated });
    }

    if (action === 'setStatus') {
      const slug = cleanSlug(body.slug || body.empresa);
      const existing = await fbFetch(`/tenants/${encodeURIComponent(slug)}.json`);
      if (!existing) {
        return res.status(404).json({ ok: false, error: 'Empresa no encontrada.' });
      }
      const updated = {
        ...existing,
        manualStatus: body.manualStatus === 'suspended' ? 'suspended' : 'active',
        updatedAt: new Date(nowMs).toISOString(),
      };
      await fbFetch(`/tenants/${encodeURIComponent(slug)}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });
      return res.status(200).json({ ok: true, tenant: updated });
    }

    if (action === 'delete') {
      const slug = cleanSlug(body.slug || body.empresa);
      if (!slug || slug === 'principal') {
        return res.status(400).json({ ok: false, error: 'No permitido.' });
      }
      await fbFetch(`/tenants/${encodeURIComponent(slug)}.json`, { method: 'DELETE' });
      return res.status(200).json({ ok: true });
    }

    if (action === 'updateSettings') {
      const nextSettings = {
        ...settings,
        nequi: String(body.nequi ?? settings.nequi ?? '').trim(),
        bancolombia: String(body.bancolombia ?? settings.bancolombia ?? '').trim(),
        whatsapp: String(body.whatsapp ?? settings.whatsapp ?? '').trim(),
        titular: String(body.titular ?? settings.titular ?? '').trim(),
        instrucciones: String(body.instrucciones ?? settings.instrucciones ?? '').trim(),
        monthlyPriceDefault: Number(body.monthlyPriceDefault ?? settings.monthlyPriceDefault ?? 50000),
        graceDaysDefault: Number(body.graceDaysDefault ?? settings.graceDaysDefault ?? 0),
        updatedAt: new Date(nowMs).toISOString(),
      };
      if (body.newMasterKey && String(body.newMasterKey).trim().length >= 6) {
        nextSettings.masterKey = String(body.newMasterKey).trim();
      }
      await fbFetch('/settings.json', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextSettings),
      });
      return res.status(200).json({ ok: true });
    }

    return res.status(400).json({ ok: false, error: 'Acción no reconocida.' });
  }

  return res.status(405).json({ ok: false, error: 'Método no permitido.' });
};
