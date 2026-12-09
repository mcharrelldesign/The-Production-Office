export type SignInState = {
  step: "email" | "code";
  email: string;
  next: string;
  error?: string;
  notice?: string;
};

export const initialSignInState = (next: string): SignInState => ({ step: "email", email: "", next });
