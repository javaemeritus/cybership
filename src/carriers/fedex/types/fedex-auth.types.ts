export interface FedexOAuthRequest {
  grant_type: 'client_credentials';
  client_id: string;
  client_secret: string;
}

export interface FedexOAuthResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  scope: string;
}