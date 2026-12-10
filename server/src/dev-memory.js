// Zero-install development: runs the API against an in-memory MongoDB and seeds demo data.
import { MongoMemoryServer } from 'mongodb-memory-server';
import { seed } from './seed/seed.js';
import { start } from './server.js';

const mongo = await MongoMemoryServer.create();
const uri = mongo.getUri('testdeck');
console.log(`In-memory MongoDB started at ${uri}`);
await start(uri);
await seed({ reset: true });
process.on('exit', () => mongo.stop());
