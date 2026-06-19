import React, { useState } from 'react';
import { TripFormInput, BudgetType, TravelType } from '../types';
import { 
  Building, 
  Coffee, 
  Compass, 
  Library, 
  Moon, 
  Palette, 
  ShoppingBag, 
  Sunset, 
  TreePine, 
  Zap,
  MapPin,
  Calendar,
  DollarSign,
  Users,
  Sparkles,
  Loader2
} from 'lucide-react';

interface TravelFormProps {
  onSubmit: (input: TripFormInput) => void;
  isLoading: boolean;
}

const INTERESTS_OPTIONS = [
  { id: 'Nature', label: 'Nature & Parks', icon: TreePine },
  { id: 'Adventure', label: 'Adventure Sports', icon: Zap },
  { id: 'Food', label: 'Local Food & Cafes', icon: Coffee },
  { id: 'Culture', label: 'Culture & Temples', icon: Library },
  { id: 'Architecture', label: 'Architecture & Streets', icon: Building },
  { id: 'Nightlife', label: 'Nightlife & Bars', icon: Moon },
  { id: 'Art', label: 'Art Galleries & Museums', icon: Palette },
  { id: 'Shopping', label: 'Budget Markets', icon: ShoppingBag },
  { id: 'Chill', label: 'Beaches & Parks', icon: Sunset },
  { id: 'Sightseeing', label: 'Iconic Landmarks', icon: Compass }
];

export default function TravelForm({ onSubmit, isLoading }: TravelFormProps) {
  const [startingLocation, setStartingLocation] = useState('New York, NY');
  const [destination, setDestination] = useState('Kyoto, Japan');
  const [budgetType, setBudgetType] = useState<BudgetType>('low');
  const [customBudget, setCustomBudget] = useState(300);
  const [durationDays, setDurationDays] = useState(3);
  const [selectedInterests, setSelectedInterests] = useState<string[]>(['Food', 'Culture', 'Chill']);
  const [travelType, setTravelType] = useState<TravelType>('solo');

  const handleInterestToggle = (interestId: string) => {
    setSelectedInterests(prev => 
      prev.includes(interestId)
        ? prev.filter(i => i !== interestId)
        : [...prev, interestId]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!startingLocation.trim() || !destination.trim()) return;

    onSubmit({
      startingLocation: startingLocation.trim(),
      destination: destination.trim(),
      budgetType,
      customBudget: budgetType === 'custom' ? customBudget : undefined,
      durationDays,
      interests: selectedInterests,
      travelType
    });
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-slate-100 rounded-xl p-5 shadow-sm space-y-5">
      <div className="border-b border-slate-50 pb-3">
        <h3 className="font-bold text-slate-800 text-base flex items-center gap-1.5 font-display">
          <Sparkles className="w-5 h-5 text-indigo-500" />
          Plan Student Trip
        </h3>
        <p className="text-xs text-slate-500">Configure your affordable travel preferences</p>
      </div>

      {/* Starting point and destination */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-[11.5px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5" /> Starting From
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Chicago, IL"
            value={startingLocation}
            onChange={(e) => setStartingLocation(e.target.value)}
            className="w-full text-slate-700 placeholder:text-slate-400 bg-slate-50 border border-slate-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white transition-all"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-[11.5px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-indigo-500" /> Destination
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Kyoto, Japan or Boston"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            className="w-full text-slate-700 placeholder:text-slate-400 bg-slate-50 border border-slate-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white transition-all"
          />
        </div>
      </div>

      {/* Budget Selector */}
      <div className="space-y-2">
        <label className="text-[11.5px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
          <DollarSign className="w-3.5 h-3.5" /> Student Budget Tier
        </label>
        <div className="grid grid-cols-3 gap-2">
          {(['low', 'medium', 'custom'] as BudgetType[]).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setBudgetType(type)}
              className={`py-2 px-3 rounded-lg text-xs font-semibold border capitalize transition-all duration-200 ${
                budgetType === type
                  ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                  : 'bg-slate-50 border-slate-100 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {type === 'low' ? 'Hostel Low' : type === 'medium' ? 'Mid Budget' : 'Custom Cup'}
            </button>
          ))}
        </div>

        {budgetType === 'custom' && (
          <div className="mt-2.5 p-3 rounded-lg bg-indigo-50/50 border border-indigo-100 animate-slide-down space-y-1.5">
            <div className="flex justify-between text-xs font-sans text-indigo-700 font-semibold">
              <span>Budget Cap Limit:</span>
              <span className="font-mono">${customBudget} USD</span>
            </div>
            <input
              type="range"
              min="50"
              max="2000"
              step="50"
              value={customBudget}
              onChange={(e) => setCustomBudget(Number(e.target.value))}
              className="w-full accent-indigo-600 h-1.5 bg-indigo-100 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-indigo-400 font-mono">
              <span>$50</span>
              <span>$1,000</span>
              <span>$2,000</span>
            </div>
          </div>
        )}
      </div>

      {/* Duration and Trip type split */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Day Slider */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-[11.5px] font-bold text-slate-400 uppercase tracking-wider">
            <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> Duration</span>
            <span className="font-mono text-indigo-600 text-xs font-semibold">{durationDays} Days</span>
          </div>
          <input
            type="range"
            min="1"
            max="10"
            value={durationDays}
            onChange={(e) => setDurationDays(Number(e.target.value))}
            className="w-full accent-indigo-600 h-1.5 bg-slate-100 rounded-lg cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-slate-400 font-mono">
            <span>1 Day</span>
            <span>5 Days</span>
            <span>10 Days</span>
          </div>
        </div>

        {/* Travel Style */}
        <div className="space-y-1.5">
          <label className="text-[11.5px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <Users className="w-3.5 h-3.5" /> Travel Group Size
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {(['solo', 'friends', 'group'] as TravelType[]).map((style) => (
              <button
                key={style}
                type="button"
                onClick={() => setTravelType(style)}
                className={`py-2 px-1 rounded-lg text-xs font-semibold border capitalize transition-all ${
                  travelType === style
                    ? 'bg-slate-800 border-slate-800 text-white shadow-xs'
                    : 'bg-slate-50 border-slate-100 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {style}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Student interests (multi-select grid) */}
      <div className="space-y-2">
        <label className="text-[11.5px] font-bold text-slate-400 uppercase tracking-wider block">
          Interests & Preferences
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {INTERESTS_OPTIONS.map((opt) => {
            const IconComp = opt.icon;
            const isSelected = selectedInterests.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleInterestToggle(opt.id)}
                className={`flex items-center gap-1.5 px-3 py-2 text-left rounded-lg text-xs font-medium border transition-all ${
                  isSelected
                    ? 'bg-indigo-50 border-indigo-200 text-indigo-700 ring-1 ring-indigo-200'
                    : 'bg-slate-50/50 border-slate-100 text-slate-500 hover:bg-slate-50 hover:text-slate-700'
                }`}
              >
                <IconComp className={`w-3.5 h-3.5 ${isSelected ? 'text-indigo-600' : 'text-slate-400'}`} />
                <span className="truncate">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Submit Action */}
      <button
        type="submit"
        disabled={isLoading}
        className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold uppercase tracking-wider rounded-lg shadow-md hover:shadow-lg disabled:opacity-50 transition-all font-sans"
      >
        {isLoading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin text-white" />
            <span>Consulting AI Assistant...</span>
          </>
        ) : (
          <>
            <Sparkles className="w-4 h-4 fill-indigo-200 text-white" />
            <span>Create Affordable Itinerary</span>
          </>
        )}
      </button>

      {/* Fun student motto */}
      <p className="text-[10px] text-slate-400 text-center italic">
        "Travel cheap, study deep: Day-by-day plans built with local context."
      </p>
    </form>
  );
}
