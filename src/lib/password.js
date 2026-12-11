export const PASSWORD_HINT = 'Sandi minimal 8 karakter dan wajib mengandung huruf, angka, serta simbol (misal !@#$%)';

export function validatePassword(pw) {
  if (typeof pw !== 'string' || pw.length < 8) return PASSWORD_HINT;
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw) || !/[^A-Za-z0-9\s]/.test(pw)) return PASSWORD_HINT;
  return null;
}

export function isValidPassword(pw) {
  return validatePassword(pw) === null;
}
