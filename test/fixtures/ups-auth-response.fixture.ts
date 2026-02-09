import { UpsOAuthResponse } from '@/carriers/ups/types/ups-auth.types';

export const UPS_AUTH_SUCCESS_RESPONSE: UpsOAuthResponse = {
  token_type: 'Bearer',
  issued_at: '1640995200000',
  client_id: 'test_client_id',
  access_token: 'test_access_token_1234567890abcdef',
  expires_in: '14400',
  status: 'approved',
};

export const UPS_AUTH_FAILURE_RESPONSE = {
  response: {
    errors: [
      {
        code: 'AUTH_FAILED',
        message: 'Invalid client credentials',
      },
    ],
  },
};