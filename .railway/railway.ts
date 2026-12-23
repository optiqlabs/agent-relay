import { bucket, defineRailway, github, mongo, preserve, project, service } from 'railway/iac';

/**
 * Everything agentrelay needs on Railway: one service built from the Dockerfile, MongoDB,
 * and a bucket for files.
 * Apply it to a new project of its own: resources missing from this file are planned for deletion.
 */
export default defineRailway(() => {
  const database = mongo('mongodb');
  const files = bucket('files');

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
      S3_ENDPOINT: '${{files.ENDPOINT}}',
      S3_BUCKET: '${{files.BUCKET}}',
      S3_REGION: '${{files.REGION}}',
      S3_ACCESS_KEY_ID: '${{files.ACCESS_KEY_ID}}',
      S3_SECRET_ACCESS_KEY: '${{files.SECRET_ACCESS_KEY}}',
      // Set by hand in Railway. Without preserve(), applying this file would remove them.
      PRIMEREACT_KEY: preserve(),
      GITHUB_CLIENT_ID: preserve(),
      GITHUB_CLIENT_SECRET: preserve(),
      OWNER_GITHUB_LOGIN: preserve(),
      ARCHIVE_GITHUB_REPOSITORY: preserve(),
      ARCHIVE_GITHUB_TOKEN: preserve(),
    },
  });

  return project('agentrelay', { resources: [relay, database, files] });
});
