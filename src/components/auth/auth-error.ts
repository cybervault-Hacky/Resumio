/** Turns an auth library error into something a person can act on. */
export function authErrorMessage(error: { code?: string; status?: number; message?: string }): string {
  switch (error.code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "That email and password do not match an account.";
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "An account with this email already exists. Log in instead.";
    case "INVALID_EMAIL":
      return "Enter a valid email address.";
    case "INVALID_PASSWORD":
      return "The current password is not correct.";
    case "PASSWORD_TOO_SHORT":
      return "Use at least 8 characters.";
    case "INVALID_TOKEN":
      return "This reset link has expired or was already used. Request a new one.";
  }
  if (error.status === 429) return "Too many attempts. Wait a few minutes and try again.";
  if (!error.status) return "Could not reach Resumio. Check your connection and try again.";
  if (error.status < 500 && error.message) return error.message;
  return "Something went wrong on our side. Please try again.";
}
