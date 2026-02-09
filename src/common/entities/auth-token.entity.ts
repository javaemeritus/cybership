export class AuthToken {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  scope?: string;
  issuedAt: Date;
  refreshToken?: string;

  constructor(
    accessToken: string,
    tokenType: string,
    expiresIn: number,
    scope?: string,
    refreshToken?: string
  ) {
    this.accessToken = accessToken;
    this.tokenType = tokenType;
    this.expiresIn = expiresIn;
    this.scope = scope;
    this.refreshToken = refreshToken;
    this.issuedAt = new Date();
  }

  isExpired(): boolean {
    const now = new Date();
    const expirationTime = new Date(this.issuedAt.getTime() + (this.expiresIn * 1000));
    const bufferTime = 300000; // 5 minutes buffer
    return now.getTime() >= (expirationTime.getTime() - bufferTime);
  }

  getExpirationDate(): Date {
    return new Date(this.issuedAt.getTime() + (this.expiresIn * 1000));
  }

  getRemainingTimeInSeconds(): number {
    const now = new Date();
    const expirationTime = new Date(this.issuedAt.getTime() + (this.expiresIn * 1000));
    return Math.max(0, Math.floor((expirationTime.getTime() - now.getTime()) / 1000));
  }
}