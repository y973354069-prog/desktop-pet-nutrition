import type { UserProfile } from '@shared/profile';
import type { DailyThresholds } from '@shared/nutrients';
import type {
  FoodItem,
  FoodLogEntry,
  AiFoodAnalysisResponse,
  MealType,
  NutrientProfile,
  ExternalFoodSearchRequest,
  ExternalFoodSearchResponse,
  ExternalFoodImportRequest,
} from '@shared/food';
import type { InstalledPet, PetState } from '@shared/pet';

export interface DailySummary {
  logDate: string;
  totals: NutrientProfile;
  entries: FoodLogEntry[];
}

export interface AddLogPayload {
  foodId?: string;
  foodName: string;
  mealType: MealType;
  grams: number;
  nutrientsOverride?: NutrientProfile;
  fromAi?: boolean;
  note?: string;
}

export type PetImportResult =
  | { ok: true; folderId: string; folderPath: string }
  | { ok: false; error: string };

export interface PetApi {
  getProfile: () => Promise<UserProfile | null>;
  saveProfile: (input: Omit<UserProfile, 'id' | 'createdAt' | 'updatedAt'>) => Promise<UserProfile>;
  computeThresholds: (input: Omit<UserProfile, 'id' | 'createdAt' | 'updatedAt'>) => Promise<DailyThresholds>;

  searchFoods: (query: string) => Promise<FoodItem[]>;
  getAllFoods: () => Promise<FoodItem[]>;
  createCustomFood: (input: Partial<FoodItem>) => Promise<FoodItem>;
  aiAnalyzeFood: (text: string) => Promise<AiFoodAnalysisResponse>;
  searchFoodsOnline: (input: ExternalFoodSearchRequest) => Promise<ExternalFoodSearchResponse>;
  importFoodOnline: (input: ExternalFoodImportRequest) => Promise<FoodItem>;

  addLog: (input: AddLogPayload) => Promise<FoodLogEntry>;
  removeLog: (id: string) => Promise<void>;
  getLogsByDate: (logDate: string) => Promise<FoodLogEntry[]>;
  getDailySummary: (logDate?: string) => Promise<DailySummary>;

  listInstalledPets: () => Promise<InstalledPet[]>;
  importPetFromFolder: () => Promise<PetImportResult | null>;
  importPetFromZip: () => Promise<PetImportResult | null>;
  getActivePetState: () => Promise<PetState | null>;
  setActivePet: (folderId: string) => Promise<PetState | null>;
  updatePetNickname: (folderId: string, nickname: string) => Promise<void>;
  deletePet: (folderId: string) => Promise<void>;
  refreshPetStateFromNutrition: () => Promise<PetState | null>;

  toggleQuickPanel: () => Promise<void>;
  closeQuickPanel: () => Promise<void>;
  dragPetWindow: (dx: number, dy: number) => Promise<void>;

  onNutritionUpdated: (callback: (payload: DailySummary) => void) => () => void;
  onPetStateUpdated: (callback: (payload: PetState) => void) => () => void;
}

declare global {
  interface Window {
    petApi: PetApi;
  }
}
