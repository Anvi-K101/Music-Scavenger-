
import { GoogleGenAI, Type } from "@google/genai";
import { Track, DiscoveryParams } from "../types";
import { searchSpotify, getSpotifyRecommendations } from "./musicServices";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const cleanJsonString = (str: string): string => {
  const jsonMatch = str.match(/\{[\s\S]*\}/);
  if (jsonMatch) return jsonMatch[0];
  return str.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim();
};

export const getDiscoveryRecommendations = async (params: DiscoveryParams): Promise<Track[]> => {
  const prompt = `Act as an expert musicologist and Spotify curator. 
    Analyze the musical DNA of the following request and return a discovery strategy.
    
    ${params.seedTrack ? `SEED TRACK: "${params.seedTrack.title}" by ${params.seedTrack.artist}. (Genre: ${params.seedTrack.genre || 'Unknown'})` : ''}
    USER MOOD/VIBE: ${params.mood || 'Latest trending discovery'}
    NICHE LEVEL: ${params.nicheLevel}/100 (0=Mainstream hits, 100=Obscure underground)

    Your task is to provide 3-4 specific Spotify search queries that will yield high-quality SIMILAR music.
    Use advanced search operators like 'genre:', 'year:', and 'label:'.
    
    Return ONLY a JSON object:
    {
      "searchQueries": ["genre:lofi year:2023", "artist:\"Similar Artist Name\"", ...],
      "seedGenres": ["genre1", "genre2"],
      "reasoning": "Poetic 1-sentence explanation of the sonic connection."
    }`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            searchQueries: { type: Type.ARRAY, items: { type: Type.STRING } },
            seedGenres: { type: Type.ARRAY, items: { type: Type.STRING } },
            reasoning: { type: Type.STRING }
          },
          required: ["searchQueries"]
        }
      }
    });

    const strategy = JSON.parse(cleanJsonString(response.text || "{}"));
    
    // Parallelized fetching for speed
    const queries = strategy.searchQueries || [];
    const [recResults, ...searchResults] = await Promise.all([
      params.seedTrack ? getSpotifyRecommendations([params.seedTrack.id], strategy.seedGenres || []) : Promise.resolve([]),
      ...queries.slice(0, 3).map(q => searchSpotify(q, 10))
    ]);

    const combined = [...recResults, ...searchResults.flat()];
    const unique = Array.from(new Map(combined.map(t => [t.id, t])).values());
    
    // FILTERING LOGIC:
    // 1. Remove seeds
    // 2. Prioritize tracks that ACTUALLY HAVE previews (user's main complaint)
    // 3. Sort by popularity matching the niche level
    const processed = unique
      .filter(t => t.id !== params.seedTrack?.id && t.coverUrl)
      .sort((a, b) => {
        // Strict priority: Previews must come first
        if (a.previewUrl && !b.previewUrl) return -1;
        if (!a.previewUrl && b.previewUrl) return 1;
        
        // Secondary: Niche sorting
        const popA = a.popularity || 0;
        const popB = b.popularity || 0;
        if (params.nicheLevel > 70) return popA - popB; // Lower popularity first
        if (params.nicheLevel < 30) return popB - popA; // Higher popularity first
        return 0;
      });

    // If we have very few results with previews, try a broad fallback search
    if (processed.filter(t => t.previewUrl).length < 4) {
      const fallback = await searchSpotify(params.mood || "trending", 15);
      const withPreviews = fallback.filter(f => f.previewUrl);
      return [...processed, ...withPreviews].slice(0, 20);
    }

    return processed.slice(0, 24);
  } catch (error) {
    console.error("Discovery error:", error);
    return await searchSpotify(params.mood || "top hits", 12);
  }
};

export const analyzeCurrentTaste = async (history: Track[]): Promise<string> => {
  if (!history.length) return "Your sonic journey begins here...";
  const historyStr = history.slice(0, 5).map(t => `${t.artist} - ${t.title}`).join(', ');
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Describe this music taste personality in exactly 8 words: ${historyStr}`,
    });
    return response.text?.trim() || "A vibrant mosaic of diverse musical influences.";
  } catch {
    return "Exploring the endless frequencies of digital sound.";
  }
};
