export function makeApplier({
    request,
    log = () => {}
}) {
    return {
        async prepare() {
            await request(`
                CREATE TABLE IF NOT EXISTS schema_version (
                    number INT UNSIGNED PRIMARY KEY,
                    name VARCHAR(190) NOT NULL,
                    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            `);
        },

        async done() {
            const rows = await request(
                'SELECT number FROM schema_version ORDER BY number'
            );

            return rows.map(row =>
                Number(row.number)
            );
        },

        async apply(migrations) {
            await this.prepare();

            const completed = new Set(
                await this.done()
            );

            const applied = [];

            const sorted = [...migrations].sort(
                (a, b) => a.number - b.number
            );

            for (const migration of sorted) {
                if (completed.has(migration.number)) {
                    continue;
                }

                for (const sql of migration.up) {
                    await request(sql);
                }

                await request(
                    'INSERT INTO schema_version (number, name) VALUES (?, ?)',
                    [
                        migration.number,
                        migration.name
                    ]
                );

                completed.add(migration.number);
                applied.push(migration.number);

                log(`Rakendatud ${migration.number}`);
            }

            return {
                applied,
                skippedOnes:
                    migrations.length - applied.length
            };
        },

        async rollback(migration) {
            if (!migration.down?.length) {
                throw new Error(
                    'Migratsioonil ei ole tagasiteed'
                );
            }

            await this.prepare();

            const completed = await this.done();

            if (
                completed.at(-1) !== migration.number
            ) {
                throw new Error(
                    'Tagasi saab pöörata viimase migratsiooni'
                );
            }

            for (const sql of migration.down) {
                await request(sql);
            }

            await request(
                'DELETE FROM schema_version WHERE number = ?',
                [migration.number]
            );

            log(`Tagasi pööratud ${migration.number}`);
        }
    };
}

export const EXPAND_CONTRACT = [
    'Lisa uus nullable veerg',
    'Juuruta mõlemat skeemi toetav kood',
    'Täida uus veerg ja võta kasutusele',
    'Eemalda vana veerg pärast vana koodi kadumist'
];

export function isSafeDuringDeploy(sql) {
    const text = sql.toUpperCase();

    const reasons = [];

    if (/\bRENAME\b/.test(text)) {
        reasons.push(
            'Vana kood ei leia enam vana nime'
        );
    }

    if (/\bDROP TABLE\b/.test(text)) {
        reasons.push(
            'Vana kood kasutab tabelit, mida ei ole'
        );
    }

    if (/\bDROP COLUMN\b/.test(text)) {
        reasons.push('Vana veerg kaob');
    }

    if (
        /\bADD COLUMN\b/.test(text) &&
        /\bNOT NULL\b/.test(text) &&
        !/\bDEFAULT\b/.test(text)
    ) {
        reasons.push(
            'Vana kood ei anna uue veeru väärtust'
        );
    }

    if (/\b(MODIFY|CHANGE)\s+(COLUMN\s+)?/.test(text)) {
        reasons.push(
            'Veeru muutmine võib katkestada vana koodi'
        );
    }

    return {
        safe: reasons.length === 0,
        reasons
    };
}

export function rollbackKind(migration) {
    if (!migration.down?.length) {
        return 'NONE — the only way is forward';
    }

    const up = migration.up.join(' ').toUpperCase();

    if (/\b(DROP TABLE|DROP COLUMN|DELETE|TRUNCATE)\b/.test(up)) {
        return 'PARTIAL — structure comes back, data does not';
    }

    return 'FULL';
}

export const CODE_ROLLBACK_LIMIT =
    'Koodi rollback ei tühista migratsiooni';

export function deployOrder({
    migrationHasExpand = false,
    migrationHasContract = false
}) {
    if (migrationHasExpand && migrationHasContract) {
        return [
            'expand migration',
            'new code',
            'remove old code',
            'contract migration'
        ];
    }

    if (migrationHasExpand) {
        return ['migration', 'new code'];
    }

    if (migrationHasContract) {
        return [
            'new code',
            'remove old code',
            'migration'
        ];
    }

    return ['new code'];
}