import { supabase } from "./supabase";
import type { Personality, Response, Insight } from "./schemas";
import type { Database } from "./database.types";
import { DEFAULT_PERSONALITIES } from "./defaultPersonalities";

type PersonalityRow = Database["public"]["Tables"]["personalities"]["Row"];
type ResponseRow = Database["public"]["Tables"]["responses"]["Row"];
type InsightRow = Database["public"]["Tables"]["insights"]["Row"];
// Simple UUID generator for client-side (not cryptographically secure, but fine for this use case)
function generateUUID(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const STORAGE_MODE = process.env.STORAGE_MODE || "local";

// Local storage fallback (for dev/testing)
const LOCAL_STORAGE_KEY = "ai-persona-visualizer-data";

interface LocalStorageData {
  personalities: Personality[];
  responses: Response[];
  insights: Insight[];
}

const getLocalStorage = (): LocalStorageData => {
  if (typeof window === "undefined") {
    return { personalities: [], responses: [], insights: [] };
  }
  const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
  return stored
    ? JSON.parse(stored)
    : { personalities: [], responses: [], insights: [] };
};

const saveLocalStorage = (data: LocalStorageData) => {
  if (typeof window === "undefined") return;
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
};

// Personality operations
export const getPersonalities = async (
  userId: string,
): Promise<Personality[]> => {
  let userPersonalities: Personality[] = [];

  if (STORAGE_MODE === "local" || !supabase) {
    const data = getLocalStorage();
    userPersonalities = data.personalities.filter((p) => p.createdBy === userId);
  } else {
    // Supabase mode - TypeScript errors here are expected if Supabase isn't fully configured
    // They won't affect local storage mode functionality
    // @ts-ignore - Supabase types may not be fully configured in local dev
    const { data, error } = await supabase
      .from("personalities")
      .select("*")
      .eq("created_by", userId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    if (data) {
      userPersonalities = (data as PersonalityRow[]).map((p) => ({
        id: p.id,
        name: p.name,
        systemPrompt: p.system_prompt,
        description: p.description || undefined,
        createdBy: p.created_by,
        createdAt: p.created_at,
      }));
    }
  }

  // Always merge with default personalities, avoiding duplicates
  // Default personalities are always included regardless of userId
  const defaultIds = new Set(DEFAULT_PERSONALITIES.map(p => p.id));
  const mergedPersonalities = [
    ...DEFAULT_PERSONALITIES,
    ...userPersonalities.filter(p => !defaultIds.has(p.id))
  ];
  
  return mergedPersonalities;
};

export const createPersonality = async (
  userId: string,
  personality: Omit<Personality, "id" | "createdBy" | "createdAt">,
): Promise<Personality> => {
  const newPersonality: Personality = {
    ...personality,
    id: generateUUID(),
    createdBy: userId,
    createdAt: new Date().toISOString(),
  };

  if (STORAGE_MODE === "local" || !supabase) {
    const data = getLocalStorage();
    data.personalities.push(newPersonality);
    saveLocalStorage(data);
    return newPersonality;
  }

  // @ts-ignore - Supabase types may not be fully configured in local dev
  const { data, error } = await supabase
    .from("personalities")
    // @ts-ignore
    .insert({
      id: newPersonality.id,
      name: newPersonality.name,
      system_prompt: newPersonality.systemPrompt,
      description: newPersonality.description || null,
      created_by: userId,
      created_at: newPersonality.createdAt,
    })
    .select()
    .single();

  if (error) throw error;

  return newPersonality;
};

export const updatePersonality = async (
  userId: string,
  id: string,
  updates: Partial<Omit<Personality, "id" | "createdBy" | "createdAt">>,
): Promise<Personality> => {
  if (STORAGE_MODE === "local" || !supabase) {
    const data = getLocalStorage();
    const index = data.personalities.findIndex(
      (p) => p.id === id && p.createdBy === userId,
    );
    if (index === -1) throw new Error("Personality not found");
    data.personalities[index] = { ...data.personalities[index], ...updates };
    saveLocalStorage(data);
    return data.personalities[index];
  }

  // @ts-ignore - Supabase types may not be fully configured in local dev
  const { data, error } = await supabase
    .from("personalities")
    // @ts-ignore
    .update({
      name: updates.name,
      system_prompt: updates.systemPrompt,
      description: updates.description || null,
    })
    .eq("id", id)
    .eq("created_by", userId)
    .select()
    .single();

  if (error) throw error;
  if (!data) throw new Error("Personality not found");

  const personalityData = data as PersonalityRow;
  return {
    id: personalityData.id,
    name: personalityData.name,
    systemPrompt: personalityData.system_prompt,
    description: personalityData.description || undefined,
    createdBy: personalityData.created_by,
    createdAt: personalityData.created_at,
  };
};

export const deletePersonality = async (
  userId: string,
  id: string,
): Promise<void> => {
  // Prevent deletion of default personalities
  const defaultIds = DEFAULT_PERSONALITIES.map(p => p.id);
  if (defaultIds.includes(id)) {
    throw new Error("Cannot delete default personalities");
  }
  if (STORAGE_MODE === "local" || !supabase) {
    const data = getLocalStorage();
    data.personalities = data.personalities.filter(
      (p) => p.id !== id || p.createdBy !== userId,
    );
    saveLocalStorage(data);
    return;
  }

  const { error } = await supabase
    .from("personalities")
    .delete()
    .eq("id", id)
    .eq("created_by", userId);

  if (error) throw error;
};

// Response operations
export const createResponse = async (
  response: Omit<Response, "id" | "createdAt">,
): Promise<Response> => {
  const newResponse: Response = {
    ...response,
    id: generateUUID(),
    createdAt: new Date().toISOString(),
  };

  if (STORAGE_MODE === "local" || !supabase) {
    const data = getLocalStorage();
    data.responses.push(newResponse);
    saveLocalStorage(data);
    return newResponse;
  }

  // @ts-ignore - Supabase types may not be fully configured in local dev
  const { data, error } = await supabase
    .from("responses")
    // @ts-ignore
    .insert({
      id: newResponse.id,
      personality_id: newResponse.personalityId,
      input_text: newResponse.inputText,
      output_text: newResponse.outputText,
      metadata: newResponse.metadata,
      created_at: newResponse.createdAt,
    })
    .select()
    .single();

  if (error) throw error;

  return newResponse;
};

export const getResponses = async (
  personalityId?: string,
): Promise<Response[]> => {
  if (STORAGE_MODE === "local" || !supabase) {
    const data = getLocalStorage();
    return personalityId
      ? data.responses.filter((r) => r.personalityId === personalityId)
      : data.responses;
  }

  // @ts-ignore - Supabase types may not be fully configured in local dev
  let query = supabase
    .from("responses")
    .select("*")
    .order("created_at", { ascending: false });

  if (personalityId) {
    query = query.eq("personality_id", personalityId);
  }

  const { data, error } = await query;

  if (error) throw error;
  if (!data) return [];

  return (data as ResponseRow[]).map((r) => ({
    id: r.id,
    personalityId: r.personality_id,
    inputText: r.input_text,
    outputText: r.output_text,
    metadata: r.metadata as Response["metadata"],
    createdAt: r.created_at,
  }));
};

// Insight operations
export const createInsight = async (
  insight: Omit<Insight, "id" | "createdAt">,
): Promise<Insight> => {
  const newInsight: Insight = {
    ...insight,
    id: generateUUID(),
    createdAt: new Date().toISOString(),
  };

  if (STORAGE_MODE === "local" || !supabase) {
    const data = getLocalStorage();
    data.insights.push(newInsight);
    saveLocalStorage(data);
    return newInsight;
  }

  // @ts-ignore - Supabase types may not be fully configured in local dev
  const { data, error } = await supabase
    .from("insights")
    // @ts-ignore
    .insert({
      id: newInsight.id,
      response_id: newInsight.responseId,
      type: newInsight.type,
      content: newInsight.content,
      comparison_target_id: newInsight.comparisonTargetId || null,
      created_at: newInsight.createdAt,
    })
    .select()
    .single();

  if (error) throw error;

  return newInsight;
};

export const getInsights = async (responseId: string): Promise<Insight[]> => {
  if (STORAGE_MODE === "local" || !supabase) {
    const data = getLocalStorage();
    return data.insights.filter((i) => i.responseId === responseId);
  }

  // @ts-ignore - Supabase types may not be fully configured in local dev
  const { data, error } = await supabase
    .from("insights")
    .select("*")
    .eq("response_id", responseId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  if (!data) return [];

  return (data as InsightRow[]).map((i) => ({
    id: i.id,
    responseId: i.response_id,
    type: i.type,
    content: i.content,
    comparisonTargetId: i.comparison_target_id || undefined,
    createdAt: i.created_at,
  }));
};
