// Configurazione pubblica del database isolato per l'area Studio.
// Entrambi i valori sono publishable: non contengono privilegi amministrativi.
// Vercel assegna endpoint distinti a Preview e Production.
export const STUDY_SUPABASE_URL = process.env.NEXT_PUBLIC_STUDY_SUPABASE_URL ?? "";
export const STUDY_SUPABASE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_STUDY_SUPABASE_PUBLISHABLE_KEY ?? "";

export const STUDY_API_WORKSPACES_URL = `${STUDY_SUPABASE_URL}/functions/v1/study-api/workspaces`;
export const STUDY_API_SOURCES_URL = `${STUDY_SUPABASE_URL}/functions/v1/study-api/sources`;
export const STUDY_API_NOTES_URL = `${STUDY_SUPABASE_URL}/functions/v1/study-api/notes`;

export const STUDY_API_CONVERSATIONS_URL = `${STUDY_SUPABASE_URL}/functions/v1/study-api/conversations`;
export const STUDY_API_MESSAGES_URL = `${STUDY_SUPABASE_URL}/functions/v1/study-api/messages`;
export const STUDY_API_BOOKMARKS_URL = `${STUDY_SUPABASE_URL}/functions/v1/study-api/bookmarks`;

export const STUDY_API_CHAT_URL = `${STUDY_SUPABASE_URL}/functions/v1/study-api/chat`;
