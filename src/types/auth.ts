/** Credenciais usadas em POST /api/auth. */
export interface LoginCredentials {
  client_id: string;
  client_secret: string;
}

/** Resposta de POST /api/auth. O token expira em ~1 dia (86400s). */
export interface LoginResponse {
  /** JWT a ser enviado como "Authorization: Bearer <token>" nas demais chamadas. */
  token: string;
  /** Tempo de expiração do token em segundos (ex: 86400). */
  expireIn: number;
  /** Data/hora ISO de expiração do token. */
  expireOn: string;
  /** Sempre "Bearer". */
  type: "Bearer";
}
