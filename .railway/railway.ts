import { defineRailway, github, mongo, preserve, project, service } from 'railway/iac';

/**
 * Everything agentrelay needs on Railway: one service built from the Dockerfile, and MongoDB.
 * Apply it to a new project of its own: resources missing from this file are planned for deletion.
 */
export default defineRailway(() => {
  const database = mongo('mongodb');

  const relay = service('agentrelay', {
    source: github('optiqlabs/agent-relay', { branch: 'main' }),
    build: { builder: 'DOCKERFILE', dockerfilePath: 'Dockerfile' },
    healthcheck: '/healthz',
    healthcheckTimeout: 60,
    replicas: 1,
    env: {
      PORT: '3000',
      MONGODB_URI: database.env.MONGO_URL,
      MASTER_KEY: { generator: '${{secret(64, "abcdef0123456789")}}', isSealed: true },
      // Set by hand in Railway. Without preserve(), applying this file would remove them.
      PRIMEREACT_KEY: preserve(),
      GITHUB_CLIENT_ID: preserve(),
      GITHUB_CLIENT_SECRET: preserve(),
      OWNER_GITHUB_LOGIN: preserve(),
    },
  });

  return project('agentrelay', { resources: [relay, database] });
});
