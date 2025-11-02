import { GoogleGenAI, Type, Modality } from "@google/genai";
import type { StyleRecommendation } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const responseSchema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      outfitName: {
        type: Type.STRING,
        description: "A catchy name for the outfit style, e.g., 'Smart Casual', 'Weekend Comfort', or 'Elegant Evening Sari'.",
      },
      description: {
        type: Type.STRING,
        description: "A brief one-sentence description of the overall look and why it's a good fit.",
      },
      clothingItems: {
        type: Type.ARRAY,
        description: "A list of individual clothing items that make up the outfit.",
        items: {
          type: Type.OBJECT,
          properties: {
            item: {
              type: Type.STRING,
              description: "The name of the clothing item, e.g., 'Slim-fit Chinos', 'Leather Jacket', or 'Silk Kurta'.",
            },
            colors: {
              type: Type.ARRAY,
              description: "An array of suggested colors for this item that would work well in the outfit.",
              items: {
                type: Type.STRING,
              },
            },
          },
          required: ["item", "colors"],
        },
      },
      accessories: {
        type: Type.ARRAY,
        description: "A list of 1-2 suggested accessories to complement the outfit.",
        items: {
          type: Type.OBJECT,
          properties: {
            item: {
              type: Type.STRING,
              description: "The name of the accessory, e.g., 'Watch', 'Necklace', 'Handbag'."
            },
            options: {
              type: Type.ARRAY,
              description: "An array of suggested styles, materials, or colors for the accessory, e.g., 'Silver', 'Gold', 'Brown Leather'.",
              items: {
                type: Type.STRING
              }
            }
          },
          required: ["item", "options"]
        }
      }
    },
    required: ["outfitName", "description", "clothingItems", "accessories"],
  },
};


export async function getStyleRecommendationsTextOnly(
  imageBase64: string,
  mimeType: string,
  stylePreference: 'Modern' | 'Traditional' | 'Casual' | 'Formal' | 'Athletic',
  traditionalRegion: string,
): Promise<StyleRecommendation[]> {
  const imagePart = {
    inlineData: {
      data: imageBase64,
      mimeType,
    },
  };

  let textPrompt = `Analyze the person in the image. Consider their apparent skin tone, body shape, and any visible style preferences. Provide 2-3 distinct outfit recommendations suitable for them. For each recommendation, suggest specific clothing items and a palette of complementary colors. Also, suggest 1-2 complementary accessories for each outfit, including options for material or color. Be specific and practical in your advice.`;
  
  if (stylePreference === 'Traditional') {
    if (traditionalRegion) {
      textPrompt += ` The recommendations MUST be for traditional ${traditionalRegion} attire.`;
    } else {
      textPrompt += ` The recommendations MUST be for traditional attire. You can infer a relevant culture from the person's appearance or provide a diverse set of options.`;
    }
  } else if (stylePreference === 'Casual') {
    textPrompt += ` The recommendations MUST be for a casual, everyday style. Think comfortable, relaxed, and suitable for informal occasions.`;
  } else if (stylePreference === 'Formal') {
    textPrompt += ` The recommendations MUST be for formal attire. Think elegant, sophisticated, and suitable for events like weddings, galas, or business functions.`;
  } else if (stylePreference === 'Athletic') {
    textPrompt += ` The recommendations MUST be for athletic or sportswear. Think functional, comfortable, and stylish for workouts or a sporty lifestyle (athleisure).`;
  } else if (stylePreference === 'Modern') {
    textPrompt += ` The recommendations MUST be for a modern and trendy style. Think current fashion trends and a chic, contemporary look.`;
  }

  textPrompt += ' Output your response in the specified JSON format.'

  const textPart = { text: textPrompt };
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts: [textPart, imagePart] },
      config: {
        responseMimeType: 'application/json',
        responseSchema: responseSchema,
        temperature: 0.7,
        topP: 0.9,
      }
    });

    const jsonText = response.text.trim();
    return JSON.parse(jsonText) as StyleRecommendation[];

  } catch (error) {
    console.error("Error calling Gemini API for text recommendations:", error);
    throw new Error("Failed to get style advice from the API.");
  }
}

export async function generateImagePreview(
  imageBase64: string,
  mimeType: string,
  recommendation: StyleRecommendation,
  selectedOptions: Record<string, string>,
): Promise<string> {
    const imagePart = {
      inlineData: {
        data: imageBase64,
        mimeType,
      },
    };
    
    try {
      const selectedItemsText = Object.entries(selectedOptions)
        .map(([item, option]) => `${item} in ${option}`)
        .join(', ');

      const imageEditPrompt = `Directly edit the original image to change the person's outfit. The new outfit is: "${recommendation.outfitName}", which includes ${selectedItemsText}. It is critical that you preserve the person's original face, hair, body, and the background perfectly. Only modify the clothes and add the specified accessories.`;

      const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash-image',
          contents: {
            parts: [
              { text: imageEditPrompt },
              imagePart
            ],
          },
          config: {
              responseModalities: [Modality.IMAGE],
          },
      });

      for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            const base64ImageBytes: string = part.inlineData.data;
            return `data:image/png;base64,${base64ImageBytes}`;
          }
      }
      throw new Error("No image data found in API response.");
    } catch (error) {
      console.error(`Error generating image for outfit "${recommendation.outfitName}":`, error);
      throw new Error("Failed to generate image preview.");
    }
}
