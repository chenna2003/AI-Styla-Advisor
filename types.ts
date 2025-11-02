export interface ClothingItem {
  item: string;
  colors: string[];
}

export interface AccessoryItem {
  item: string;
  options: string[]; // e.g., 'Silver', 'Gold', 'Brown Leather'
}

export interface StyleRecommendation {
  outfitName: string;
  description: string;
  clothingItems: ClothingItem[];
  accessories: AccessoryItem[];
  imagePreviewUrl?: string;
}
