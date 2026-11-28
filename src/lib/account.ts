export type Lang = "en" | "es";

// The word a user must type to confirm permanent account deletion.
export const deleteConfirmWord = (lang: Lang) => (lang === "es" ? "ELIMINAR" : "DELETE");

export const isDeleteConfirmed = (input: string, lang: Lang) => input.trim() === deleteConfirmWord(lang);
