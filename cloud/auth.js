export { CLAIM_LIMITS } from '../materials/claim-limits.js';
export { ANON_PATH } from '../materials/anon-path.js';

export function makeAuth({
    adminAuth,
    checkRevoked = false
}) {
    return async function (req, res, next) {
        req.user = null;
        req.authError = null;

        const authorization = req.headers?.authorization;

        if (!authorization) {
            return next();
        }

        const match = /^Bearer\s+(\S+)$/i.exec(authorization);

        if (!match) {
            req.authError = 'Vale Authorization päis';
            return next();
        }

        try {
            const decoded = await adminAuth.verifyIdToken(
                match[1],
                checkRevoked
            );

            req.user = {
                id: decoded.uid,
                email: decoded.email ?? null,
                role: decoded.role ?? 'user',
                provider: decoded.firebase?.sign_in_provider,
                emailVerified: decoded.email_verified === true
            };

        } catch {
            req.authError = 'märk ei kehti';
        }

        next();
    };
}

export async function setRole(adminAuth, uid, role) {
    if (!['user', 'admin'].includes(role)) {
        throw new RangeError('Tundmatu roll');
    }

    const user = await adminAuth.getUser(uid);

    const claims = {
        ...(user.customClaims ?? {}),
        role
    };

    await adminAuth.setCustomUserClaims(uid, claims);

    return claims;
}

export function isStrongEnough(
    user,
    { requireEmailVerified = false } = {}
) {
    if (!user) {
        return {
            ok: false,
            reason: 'sisse logimata'
        };
    }

    const provider =
        user.firebase?.sign_in_provider ?? user.provider;

    const verified =
        user.email_verified ?? user.emailVerified;

    if (provider === 'anonymous') {
        return {
            ok: false,
            reason: 'anonüümne kasutaja'
        };
    }

    if (requireEmailVerified && verified !== true) {
        return {
            ok: false,
            reason: 'e-post kinnitamata'
        };
    }

    return { ok: true };
}

export const PROVIDERS = {
    password: {
        binds: 'e-post',
        risk: 'Nõrk või korduv parool'
    },

    google: {
        binds: 'Google konto',
        risk: 'Sõltuvus välisest pakkujast'
    },

    phone: {
        binds: 'Telefoninumber',
        risk: 'SIM-kaardi ülevõtmine'
    },

    anonymous: {
        binds: 'SEADMEGA',
        risk: 'Seadme kaotamisel võib konto kaduda'
    },

    custom: {
        binds: 'Oma autentimissüsteem',
        risk: 'Server peab identiteeti õigesti kontrollima'
    }
};

export function requireAccess(
    req,
    { role, requireEmailVerified = false } = {}
) {
    if (!req.user) {
        return {
            ok: false,
            code: 401,
            err: req.authError
                ? 'märk ei kehti'
                : 'sisse logimata'
        };
    }

    const strong = isStrongEnough(req.user, {
        requireEmailVerified
    });

    if (!strong.ok) {
        return {
            ok: false,
            code: 403,
            err: strong.reason
        };
    }

    if (role && req.user.role !== role) {
        return {
            ok: false,
            code: 403,
            err: 'õigus puudub'
        };
    }

    return {
        ok: true,
        code: 200
    };
}