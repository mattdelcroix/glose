/**
 * utils/AppError.js
 * ----------------------------------------------------------------------------
 * Erreur « métier » portant un code HTTP et un message destiné à l'utilisateur.
 *
 * Les services lèvent des AppError quand ils connaissent la cause du problème
 * (fichier invalide, document introuvable…). Le middleware errorHandler les
 * transforme en réponse JSON propre. Toute autre erreur est considérée comme
 * inattendue et renvoie un 500 générique (sans fuite de détails internes).
 */
export class AppError extends Error {
  /**
   * @param {string} message  Message lisible, renvoyé au client
   * @param {number} status   Code HTTP (400, 404, 502…)
   * @param {string} [code]   Code machine optionnel (ex. "PDF_EMPTY")
   */
  constructor(message, status = 400, code = undefined) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
  }
}
