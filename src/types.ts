export type BudgetType = 'low' | 'medium' | 'custom';
export type TravelType = 'solo' | 'friends' | 'group';

export interface TripFormInput {
  startingLocation: string;
  destination: string;
  budgetType: BudgetType;
  customBudget?: number;
  durationDays: number;
  interests: string[];
  travelType: TravelType;
}

export interface Activity {
  timeSlot: 'Morning' | 'Afternoon' | 'Evening';
  placeName: string;
  description: string;
  estimatedCost: number;
  costExplanation: string;
  lat: number;
  lng: number;
  travelTimeFromPrevious: string;
  category: 'accommodation' | 'food' | 'activity' | 'transport';
}

export interface DayPlan {
  dayNumber: number;
  theme: string;
  activities: Activity[];
}

export interface CostBreakdown {
  category: 'accommodation' | 'food' | 'activities' | 'transport';
  amount: number;
  explanation: string;
}

export interface CheapAlternative {
  originalActivity: string;
  alternativeName: string;
  alternativeDescription: string;
  potentialSavings: number;
}

export interface HiddenGem {
  name: string;
  description: string;
  lat: number;
  lng: number;
  whyStudentFriendly: string;
}

export interface ItineraryResponse {
  tripTitle: string;
  destination: string;
  currency: string;
  estimatedTotalCost: number;
  budgetCapExceeded: boolean;
  costBreakdown: CostBreakdown[];
  dayPlans: DayPlan[];
  cheapAlternatives: CheapAlternative[];
  studentHiddenGems: HiddenGem[];
}

export interface SavedTrip {
  id: string;
  createdAt: string;
  input: TripFormInput;
  itinerary: ItineraryResponse;
}
