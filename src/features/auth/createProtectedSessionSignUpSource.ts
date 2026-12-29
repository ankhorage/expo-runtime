/*** Reject signup until an active protected account has been safely cleared. */
export function createProtectedSessionSignUpSource(): string {
  return `const signUpWithProtectedSessionAsync: AuthPort['signUp'] = async (input) => {
  if (protectedSessionContext.lifecycle !== undefined) {
    const cleared = await clearProtectedSessionAsync('account_switch');
    if (!cleared) return unavailable();
  }
  return protectedSessionContext.adapter?.signUp(input) ?? unavailable();
};`;
}
