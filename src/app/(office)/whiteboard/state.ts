export type GenerateState = {
  error?: string;
  notice?: string;
  /** What was submitted, so a failed run doesn't lose the choices. */
  values?: { idea: string; count: string; instruction: string };
  /** A fresh key per form render: a double submit can't start two runs. */
  nextKey: string;
};
