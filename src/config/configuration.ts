import { z } from 'zod';
import { ConfigurationException } from '@/common/exceptions/carrier.exception';

const ConfigSchema = z.object({
  app: z.object({
    port: z.number().default(3000),
    nodeEnv: z.enum(['development', 'production', 'test']).default('development'),
    logLevel: z.enum(['error', 'warn', 'info', 'debug']).default('info'),
    demoMode: z.boolean().default(true),
  }),
  ups: z.object({
    clientId: z.string().min(1),
    clientSecret: z.string().min(1),
    baseUrl: z.string().url(),
    oauthUrl: z.string().url(),
    apiVersion: z.string().default('v1'),
  }),
  fedex: z.object({
    clientId: z.string().min(1),
    clientSecret: z.string().min(1),
    baseUrl: z.string().url(),
    oauthUrl: z.string().url(),
    apiVersion: z.string().default('v1'),
  }),
  cache: z.object({
    ttl: z.number().default(3600),
  }),
});

export type AppConfig = z.infer<typeof ConfigSchema>;

export default (): AppConfig => {
  const config = {
    app: {
      port: parseInt(process.env.PORT || '3000', 10),
      nodeEnv: process.env.NODE_ENV || 'development',
      logLevel: process.env.LOG_LEVEL || 'info',
      demoMode: process.env.DEMO_MODE !== 'false',
    },
    ups: {
      clientId: process.env.UPS_CLIENT_ID || '',
      clientSecret: process.env.UPS_CLIENT_SECRET || '',
      baseUrl: process.env.UPS_BASE_URL || 'https://onlinetools.ups.com',
      oauthUrl: process.env.UPS_OAUTH_URL || 'https://onlinetools.ups.com/security/v1/oauth/token',
      apiVersion: process.env.UPS_API_VERSION || 'v1',
    },
    fedex: {
      clientId: process.env.FEDEX_CLIENT_ID || '',
      clientSecret: process.env.FEDEX_CLIENT_SECRET || '',
      baseUrl: process.env.FEDEX_BASE_URL || 'https://apis.fedex.com',
      oauthUrl: process.env.FEDEX_OAUTH_URL || 'https://apis.fedex.com/auth/oauth/v2/token',
      apiVersion: process.env.FEDEX_API_VERSION || 'v1',
    },
    cache: {
      ttl: parseInt(process.env.CACHE_TTL || '3600', 10),
    },
  };

  try {
    return ConfigSchema.parse(config);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const issues = error.issues.map(issue => `${issue.path.join('.')}: ${issue.message}`);
      throw new ConfigurationException(
        `Configuration validation failed: ${issues.join(', ')}`,
        { issues }
      );
    }
    throw new ConfigurationException('Unknown configuration error', { error });
  }
};