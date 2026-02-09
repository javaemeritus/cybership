export interface UpsOAuthRequest {
  grant_type: 'client_credentials';
}

export interface UpsOAuthResponse {
  token_type: string;
  issued_at: string;
  client_id: string;
  access_token: string;
  expires_in: string;
  status: string;
}

export interface UpsAuthHeaders extends Record<string, string> {
  'Content-Type': 'application/x-www-form-urlencoded';
  'Authorization': string;
  'x-merchant-id': string;
}