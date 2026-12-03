const { mkdirSync } = require('node:fs');
const newman = require('newman');

require('dotenv').config({ quiet: true });
if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
  throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in .env before running Postman tests.');
}
mkdirSync('.local', { recursive: true });
newman.run({
  collection: require('../submission/Property-API.postman_collection.json'),
  envVar: [
    { key: 'baseUrl', value: process.env.TEST_BASE_URL || 'http://127.0.0.1:' + (process.env.PORT || 3001) },
    { key: 'adminEmail', value: process.env.ADMIN_EMAIL },
    { key: 'adminPassword', value: process.env.ADMIN_PASSWORD },
    { key: 'runAgentDeletionDemo', value: 'true' },
  ],
  reporters: ['cli', 'json'],
  reporter: { json: { export: '.local/newman-run.json' } },
}, (error, summary) => {
  if (error) console.error(error.message);
  if (error || summary.run.failures.length) process.exitCode = 1;
});
