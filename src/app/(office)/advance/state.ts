export type CaptureState = {
  text: string;
  url: string;
  errors?: Partial<Record<"text" | "url" | "form", string>>;
  notice?: string;
};
export const initialCaptureState: CaptureState = { text: "", url: "" };

export type EditState = {
  errors?: Partial<Record<"text" | "url" | "projectTitle" | "form", string>>;
  /** Set on success, so the editor can close and re-key. */
  saved?: number;
};
export const initialEditState: EditState = {};
