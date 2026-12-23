import { bucket, defineRailway, github, mongo, preserve, project, service } from 'railway/iac';

/**
 * Everything agentrelay needs on Railway: one service built from the Dockerfile, MongoDB on a
 * volume with backups, and a bucket for files.
 * Apply it to a new project of its own: resources missing from this file are planned for deletion.
 */
/** All three are in the same place, so that calls between them stay short. */
const REGION = 'us-east4-eqdc4a';
const BUCKET_REGION = 'iad';

export default defineRailway(() => {
  const database = mongo('MongoDB', {
    region: REGION,
    // Backup schedules need Railway's Pro plan. Leave this line out on the Hobby plan.
    volume: { backupSchedules: ['DAILY', 'WEEKLY', 'MONTHLY'] },
  });
  const files = bucket('files', { region: BUCKET_REGION });

  const relay = service('agentrelay', {
    source: github('optiqlabs/agent-relay', { branch: 'main' }),
    build: { builder: 'DOCKERFILE', dockerfilePath: 'Dockerfile' },
    healthcheck: '/healthz',
    healthcheckTimeout: 60,
    // One replica only: the service runs its own timers.
    replicas: { [REGION]: 1 },
    deploy: {
      restartPolicyType: 'ALWAYS',
      // On an update, the old version gets this long to finish its open requests.
      drainingSeconds: 30,
    },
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
      PUBLIC_URL: preserve(),
    },
  });

  return project('agentrelay', { resources: [relay, database, files] });
});
