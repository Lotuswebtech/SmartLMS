/** F1.3: at least 8 characters, with at least one letter and one number. */
export function passwordError(password: string): string | null {
  if (password.length < 8) {
    return "Use at least 8 characters.";
  }
  if (!/[A-Za-z]/.test(password)) {
    return "Include at least one letter.";
  }
  if (!/[0-9]/.test(password)) {
    return "Include at least one number.";
  }
  return null;
}

export function passwordIsValid(password: string): boolean {
  return passwordError(password) === null;
}
