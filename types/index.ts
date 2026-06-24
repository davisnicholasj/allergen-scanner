export interface Allergen {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
}

export interface ScanResult {
  safe: boolean;
  recommendation: 'Buy' | 'Do Not Buy';
  flagged_allergens: string[];
  hidden_sources: string[];
  ingredients_found: string[];
  reason: string;
}
