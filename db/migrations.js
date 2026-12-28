export const MIGRATIONS = [
    {
        v: 1,
        name: 'Piletikassa andmeskeem',

        async up(conn) {
            const statements = [
                `CREATE TABLE IF NOT EXISTS user (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    email VARCHAR(150) NOT NULL,
                    name VARCHAR(100) NOT NULL,
                    password_hash VARCHAR(255) NOT NULL,
                    role VARCHAR(30) NOT NULL DEFAULT 'buyer',
                    CONSTRAINT uq_user_email UNIQUE (email)
                ) ENGINE=InnoDB`,

                `CREATE TABLE IF NOT EXISTS venue (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    name VARCHAR(120) NOT NULL,
                    city VARCHAR(100) NOT NULL,
                    UNIQUE KEY uq_venue (name, city)
                ) ENGINE=InnoDB`,

                `CREATE TABLE IF NOT EXISTS event (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    venue_id INT NOT NULL,
                    organizer_id INT NOT NULL,
                    name VARCHAR(150) NOT NULL,
                    starts_at DATETIME NOT NULL,
                    seat_count INT NOT NULL,
                    price DECIMAL(10,2) NOT NULL,
                    CONSTRAINT ck_event_seats CHECK (seat_count > 0),
                    CONSTRAINT ck_event_price CHECK (price >= 0),
                    CONSTRAINT fk_event_venue
                        FOREIGN KEY (venue_id)
                        REFERENCES venue(id) ON DELETE RESTRICT,
                    CONSTRAINT fk_event_organizer
                        FOREIGN KEY (organizer_id)
                        REFERENCES user(id) ON DELETE RESTRICT,
                    UNIQUE KEY uq_event (venue_id, name, starts_at),
                    KEY ix_event_starts_at (starts_at)
                ) ENGINE=InnoDB`,

                `CREATE TABLE IF NOT EXISTS seat (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    event_id INT NOT NULL,
                    row_no INT NOT NULL,
                    seat_no INT NOT NULL,
                    CONSTRAINT fk_seat_event
                        FOREIGN KEY (event_id)
                        REFERENCES event(id) ON DELETE CASCADE,
                    UNIQUE KEY uq_seat (event_id, row_no, seat_no)
                ) ENGINE=InnoDB`,

                `CREATE TABLE IF NOT EXISTS orders (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    user_id INT NOT NULL,
                    state VARCHAR(30) NOT NULL DEFAULT 'pending',
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    CONSTRAINT fk_orders_user
                        FOREIGN KEY (user_id)
                        REFERENCES user(id) ON DELETE RESTRICT
                ) ENGINE=InnoDB`,

                `CREATE TABLE IF NOT EXISTS ticket (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    order_id INT NOT NULL,
                    seat_id INT NOT NULL,
                    UNIQUE KEY uq_ticket_seat (seat_id),
                    CONSTRAINT fk_ticket_order
                        FOREIGN KEY (order_id)
                        REFERENCES orders(id) ON DELETE CASCADE,
                    CONSTRAINT fk_ticket_seat
                        FOREIGN KEY (seat_id)
                        REFERENCES seat(id) ON DELETE RESTRICT
                ) ENGINE=InnoDB`
            ];

            for (const sql of statements) {
                await conn.query(sql);
            }
        }
    },

    {
        v: 2,
        name: 'Kohtade ajutine broneerimine',

        async up(conn) {
            await conn.query(`
                CREATE TABLE IF NOT EXISTS hold (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    seat_id INT NOT NULL,
                    user_id INT NOT NULL,
                    expires_at DATETIME NOT NULL,
                    UNIQUE KEY uq_hold_seat (seat_id),
                    CONSTRAINT fk_hold_seat
                        FOREIGN KEY (seat_id)
                        REFERENCES seat(id) ON DELETE CASCADE,
                    CONSTRAINT fk_hold_user
                        FOREIGN KEY (user_id)
                        REFERENCES user(id) ON DELETE RESTRICT
                ) ENGINE=InnoDB
            `);
        }
    }
];

export async function migrate(conn) {
    await conn.query(`
        CREATE TABLE IF NOT EXISTS schema_version (
            v INT PRIMARY KEY,
            name VARCHAR(150) NOT NULL,
            applied_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    const [versions] = await conn.query(
        'SELECT v FROM schema_version'
    );

    const applied = new Set(versions.map(row => row.v));

    const before = Math.max(0, ...applied);
    const ran = [];

    for (const migration of [...MIGRATIONS].sort((a, b) => a.v - b.v)) {
        if (applied.has(migration.v)) continue;

        await migration.up(conn);

        await conn.execute(
            'INSERT INTO schema_version (v, name) VALUES (?, ?)',
            [migration.v, migration.name]
        );

        ran.push(migration.v);
        applied.add(migration.v);
    }

    return {
        before,
        after: Math.max(0, ...applied),
        ran
    };
}

export async function seed(conn) {
    const [user] = await conn.execute(`
        INSERT INTO user (email, name, password_hash, role)
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)
    `, [
        'organizer@piletikassa.ee',
        'Korraldaja',
        'demo-hash',
        'organizer'
    ]);

    const [venue] = await conn.execute(`
        INSERT INTO venue (name, city)
        VALUES (?, ?)
        ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)
    `, ['Vanemuine', 'Tartu']);

    const [event] = await conn.execute(`
        INSERT INTO event (
            venue_id, organizer_id, name,
            starts_at, seat_count, price
        )
        VALUES (?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)
    `, [
        venue.insertId,
        user.insertId,
        'Sügiskontsert',
        '2026-10-04 19:00:00',
        12,
        24
    ]);

    for (let row = 1; row <= 3; row++) {
        for (let seat = 1; seat <= 4; seat++) {
            await conn.execute(`
                INSERT INTO seat (event_id, row_no, seat_no)
                VALUES (?, ?, ?)
                ON DUPLICATE KEY UPDATE id = id
            `, [event.insertId, row, seat]);
        }
    }
}