// passwordRules.ts (#13)
// The password rules in ONE place, used by Sign up AND Forgot password.
// Same rules as the backend, so the customer sees mistakes straight away.

export const PASSWORD_RULE_MESSAGE =
  "8+ characters with upper case, lower case, a number and a special character";

export function isStrongPassword(password: string): boolean {
  return (
    password.length >= 8 &&
    /[A-Z]/.test(password) && // an upper case letter
    /[a-z]/.test(password) && // a lower case letter
    /[0-9]/.test(password) && // a number
    /[^A-Za-z0-9]/.test(password) // a special character
  );
}
