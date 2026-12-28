import crypto from "node:crypto";

import { promisify } from "node:util";

import {
    check,
    signIn as baseSignIn
} from "../materials/password-base.js";

export { check };

const scrypt = promisify(crypto.scrypt);

export const DEFAULTS = {
    N: 2 ** 15,
    r: 8,
    p: 1
};

export const SAME_ERROR =
    "Vale e-post või parool";

export async function hash(
    password,
    options = DEFAULTS
) {
    const settings = {
        ...DEFAULTS,
        ...options
    };

    const salt = crypto.randomBytes(16);

    const key = await scrypt(
        String(password).normalize("NFC"),

        salt,
        32,

        {
            ...settings,
            maxmem: 512 * 1024 * 1024
        }
    );

    return [
        "scrypt",
        settings.N,
        settings.r,
        settings.p,
        salt.toString("base64"),
        key.toString("base64")
    ].join("$");
}

export const FAKE_HASH = await hash(
    crypto.randomBytes(32).toString("base64url")
);

export async function calibrate(targetMs = 250) {
    const attempts = [];

    for (let cost = 12; cost <= 17; cost++) {
        const times = [];

        for (let i = 0; i < 3; i++) {
            const start = performance.now();

            await hash("Kalibreerimise-parool", {
                N: 2 ** cost
            });

            times.push(
                performance.now() - start
            );
        }

        times.sort((a, b) => a - b);

        attempts.push({
            cost,
            ms: Math.round(times[1])
        });
    }

    const suitable = attempts.filter(
        item => item.ms <= targetMs
    );

    const selected = suitable.at(-1) ??
        attempts[0];

    return {
        ...selected,
        attempts
    };
}

export async function signIn(
    credentials,
    { findUser }
) {
    return baseSignIn(credentials, {
        findUser,
        fakeHash: FAKE_HASH,
        sameError: SAME_ERROR
    });
}

// Tahtlikult vale näide ajalekke mõõtmiseks.
// Ei kasutata päris sisselogimisel.
export async function signInNaive(
    { email, password },
    { findUser }
) {
    const user = await findUser(
        String(email).trim().toLowerCase()
    );

    if (!user) {
        return {
            ok: false,
            err: SAME_ERROR
        };
    }

    if (!await check(password, user.passwordHash)) {
        return {
            ok: false,
            err: SAME_ERROR
        };
    }

    return {
        ok: true,
        userId: user.id,
        role: user.role
    };
}

export function checkPassword(
    password,
    { denied = [] } = {}
) {
    const value = String(password)
        .normalize("NFC");

    const length = Array.from(value).length;

    const errors = [];

    if (length < 15) {
        errors.push(
            "Parool peab olema vähemalt 15 märki"
        );
    }

    if (length > 128) {
        errors.push("Parool on liiga pikk");
    }

    if (
        denied.some(item =>
            String(item).normalize("NFC")
                .toLowerCase() ===
            value.toLowerCase()
        )
    ) {
        errors.push("Parool on lekkinud");
    }

    return {
        ok: errors.length === 0,
        errors
    };
}

export function needsRehash(stored) {
    const parts = String(stored).split("$");

    if (
        parts.length !== 6 ||
        parts[0] !== "scrypt"
    ) {
        return true;
    }

    const N = Number(parts[1]);
    const r = Number(parts[2]);
    const p = Number(parts[3]);

    return (
        !Number.isInteger(N) ||
        N < DEFAULTS.N ||
        r !== DEFAULTS.r ||
        p !== DEFAULTS.p
    );
}
