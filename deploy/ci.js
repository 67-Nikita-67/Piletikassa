import { createHash } from 'node:crypto';

export const STEPS = [
    'npm ci',
    'lint',
    'tests (node --test)',
    'audit',
    'build',
    'deploy'
];

export function runPipeline(steps, results) {
    const ran = [];

    for (const step of steps) {
        ran.push(step);

        if (results[step] !== true) {
            return {
                succeeded: false,
                failed: step,
                ran,
                skipped: steps.length - ran.length
            };
        }
    }

    return {
        succeeded: true,
        failed: null,
        ran,
        skipped: 0
    };
}

export function doesDeploy({
    branch,
    testsGreen,
    env = 'production',
    approved = false
}) {
    if (branch !== 'main') {
        return {
            deploys: false,
            reason: 'Vale haru'
        };
    }

    if (!testsGreen) {
        return {
            deploys: false,
            reason: 'testid ei ole rohelised'
        };
    }

    if (env === 'production' && !approved) {
        return {
            deploys: false,
            reason: 'Kinnitus puudub'
        };
    }

    if (!['production', 'staging'].includes(env)) {
        return {
            deploys: false,
            reason: 'Tundmatu keskkond'
        };
    }

    return {
        deploys: true,
        reason: 'Lubatud'
    };
}

export const WORKFLOW_RULES = {
    needs: 'Juurutus ootab ehituse lõppu',
    if: 'Juurutatakse ainult main harust',
    environment: 'Keskkonna kinnitajad ja saladused',
    tests: 'Testid peavad õnnestuma'
};

export function checkWorkflow(yaml) {
    const errors = [];

    const deploy = yaml.match(
        /^ {2}deploy:\s*$([\s\S]*)/m
    )?.[1] ?? '';

    const build = yaml.split(/^ {2}deploy:/m)[0];

    if (!/needs:\s*build\b/.test(deploy)) {
        errors.push('needs puudub');
    }

    if (!/if:.*refs\/heads\/main/.test(deploy)) {
        errors.push('main tingimus puudub');
    }

    if (!/environment:\s*production/.test(deploy)) {
        errors.push('environment puudub');
    }

    if (!/^\s*-\s*run:\s*npm test\s*$/m.test(build)) {
        errors.push('testid puuduvad');
    }

    return {
        ok: errors.length === 0,
        errors
    };
}

export const FLAGS = {
    new_checkout: {
        percent: 10,
        owner: 'checkout team',
        expires: '2026-10-01'
    },
    dark_theme: {
        percent: 100,
        owner: 'frontend team',
        expires: '2026-10-10'
    },
    new_search: {
        percent: 0,
        owner: 'search team',
        expires: '2026-12-01'
    }
};

export function flagDecision({ flag, userId }) {
    if (!Object.hasOwn(FLAGS, flag)) {
        throw new RangeError('Tundmatu lipp');
    }

    const hash = createHash('sha256')
        .update(`${flag}:${userId}`)
        .digest();

    const bucket = hash.readUInt32BE(0) % 100;

    return bucket < FLAGS[flag].percent;
}

export function staleFlags(flags, date) {
    return Object.entries(flags)
        .filter(([, value]) =>
            new Date(value.expires) < date
        )
        .map(([name, value]) =>
            `${name} — omanik: ${value.owner}`
        );
}

export const SECRET_PLACE = {
    inRepo: { estimate: 'VALE' },
    inImage: { estimate: 'VALE' },
    asBuildArg: { estimate: 'VALE' },
    runtime: { estimate: 'Parem, saladus tuleb käivitusel' }
};

export function secretsInDockerfile(source) {
    const result = [];

    source.split(/\r?\n/).forEach((line, index) => {
        const match = line.match(
            /^\s*(ENV|ARG)\s+([A-Z0-9_]*(?:SECRET|TOKEN|PASSWORD|API_KEY)[A-Z0-9_]*)\b/i
        );

        if (match) {
            result.push({
                row: index + 1,
                instruction: match[1],
                name: match[2]
            });
        }
    });

    return result;
}

export const LIFECYCLE = [
    'Loo saladus',
    'Salvesta turvaliselt',
    'Anna rakendusele',
    'Vaheta regulaarselt',
    'Tühista vana'
];

export function leakSteps({ whereLeaked }) {
    return [
        'vaheta saladus',
        'tühista vana saladus',
        whereLeaked === 'repo'
            ? 'Ainult kustutamine EI aita'
            : 'Eemalda lekkinud kujutis',
        'Kontrolli logisid ja ligipääsu'
    ];
}