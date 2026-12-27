import * as S from '../server/scaling.js';
import { createCheck } from './c08-check.js';

const { on, finish } = createCheck();

on(
    'Kuus probleemi',
    Object.keys(S.IN_MEMORY_STATE).length,
    6
);

on(
    'Session',
    S.IN_MEMORY_STATE.session.symptom,
    'juhuslik väljalogimine'
);

on(
    'Cron',
    S.IN_MEMORY_STATE.scheduled_job.symptom.includes('kaks kirja'),
    true
);

on(
    'Üleslaaditud fail',
    S.IN_MEMORY_STATE.uploaded_file.symptom.includes('404'),
    true
);

const app = {
    session: 'in-memory',
    cache: 'redis',
    websocket: 'in-memory',
    counter: 'database',
    scheduled_job: 'in-memory',
    uploaded_file: 'object_store'
};

const problems = S.findProblems(app);

on(
    'Kolm probleemi',
    problems.map(x => x.name).sort(),
    ['scheduled_job', 'session', 'websocket']
);

on(
    'Lahendused olemas',
    problems.every(x => x.fix.length > 0),
    true
);

on(
    'Puhas rakendus',
    S.findProblems({ session: 'redis' }),
    []
);

on(
    'Objektihoidla eelis',
    S.STORES.object_store.pros.includes('SAMA faili'),
    true
);

on(
    'Objektihoidla puudus',
    S.STORES.object_store.cons.includes('terve objekt'),
    true
);

on(
    'Redis TTL',
    S.STORES.redis.pros.includes('TTL'),
    true
);

on(
    'Andmebaasi koormus',
    S.STORES.database.cons.includes('iga päringuga'),
    true
);

console.log('Mälus oleku probleemid:');
console.table(S.IN_MEMORY_STATE);

console.log('Rakenduses leitud probleemid:');
console.table(problems);

console.log('Hoidlate võrdlus:');
console.table(S.STORES);

finish();