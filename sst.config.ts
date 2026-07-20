/// <reference path="./.sst/platform/config.d.ts" />

export default $config({
  app(input) {
    return {
      name: 'moduops-www',
      removal: input?.stage === 'production' ? 'retain' : 'remove',
      protect: ['production'].includes(input?.stage),
      home: 'aws',
      region: 'us-east-2',
    };
  },
  async run() {
    // ModuOps Xchange API (FastAPI on Lambda)
    const api = new sst.aws.ApiGatewayV2('XchangeApi', {
      domain: {
        name:
          $app.stage === 'production'
            ? 'api.moduops.com'
            : `api-${$app.stage}.moduops.com`,
      },
      cors: {
        allowOrigins:
          $app.stage === 'production'
            ? ['https://moduops.com', 'https://www.moduops.com']
            : ['https://' + $app.stage + '.moduops.com', 'http://localhost:3000'],
        allowMethods: ['GET', 'OPTIONS'],
        allowHeaders: ['Content-Type'],
      },
    });

    // FastAPI Lambda handler - routes all requests through Mangum
    api.route('GET /', {
      handler: 'api/src/api/main.handler',
      runtime: 'python3.12',
      timeout: '30 seconds',
      memory: '512 MB',
    });

    api.route('GET /{proxy+}', {
      handler: 'api/src/api/main.handler',
      runtime: 'python3.12',
      timeout: '30 seconds',
      memory: '512 MB',
    });

    // Static site (Docusaurus)
    new sst.aws.StaticSite('moduops-www', {
      domain: {
        name:
          $app.stage === 'production'
            ? 'moduops.com'
            : $app.stage + '.moduops.com',
        redirects: $app.stage === 'production' ? ['www.moduops.com'] : [],
      },
      path: 'moduops',
      build: {
        command: 'pnpm run build',
        output: 'build',
      },
      // Serve index.html for unknown deep paths so client-side (SPA) routes
      // like /xchange/:shortName resolve instead of returning a 404.
      errorPage: 'index.html',
      environment: {
        XCHANGE_API_URL: api.url,
      },
    });

    return {
      api: api.url,
    };
  },
});
