import React, { useState, useEffect } from 'react';
import { 
  TripFormInput, 
  ItineraryResponse, 
  SavedTrip, 
  Activity 
} from './types';
import TravelForm from './components/TravelForm';
import BudgetBreakdown from './components/BudgetBreakdown';
import MapContainer from './components/MapContainer';
import { 
  Sparkles, 
  History, 
  Share2, 
  Trash2, 
  Download, 
  Compass, 
  MapPin, 
  Calendar, 
  ArrowLeft, 
  HelpCircle,
  Gem,
  BookmarkPlus,
  BookmarkCheck,
  Briefcase
} from 'lucide-react';

export default function App() {
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [itinerary, setItinerary] = useState<ItineraryResponse | null>(null);
  const [latestInput, setLatestInput] = useState<TripFormInput | null>(null);
  const [savedTrips, setSavedTrips] = useState<SavedTrip[]>([]);
  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(0);
  const [copied, setCopied] = useState<boolean>(false);
  const [isSaved, setIsSaved] = useState<boolean>(false);

  // Load saved trips on mount
  useEffect(() => {
    const local = localStorage.getItem('student_saved_trips');
    if (local) {
      try {
        setSavedTrips(JSON.parse(local));
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  // Sync state to check if current itinerary is saved
  useEffect(() => {
    if (!itinerary) {
      setIsSaved(false);
      return;
    }
    const alreadySaved = savedTrips.some(
      (trip) => trip.itinerary.tripTitle.toLowerCase() === itinerary.tripTitle.toLowerCase() &&
                 trip.itinerary.destination.toLowerCase() === itinerary.destination.toLowerCase()
    );
    setIsSaved(alreadySaved);
  }, [itinerary, savedTrips]);

  const handleGeneratePlan = async (input: TripFormInput) => {
    setLoading(true);
    setError(null);
    setItinerary(null);
    setLatestInput(input);
    setSelectedDayIndex(0);

    try {
      const response = await fetch('/api/generate-itinerary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input)
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || `Server responded with status ${response.status}`);
      }

      const data = await response.json();
      setItinerary(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An unexpected error occurred while planning your trip.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveTrip = () => {
    if (!itinerary || !latestInput) return;

    // Check duplicate
    const isDuplicate = savedTrips.some(
      (t) => t.itinerary.tripTitle.toLowerCase() === itinerary.tripTitle.toLowerCase()
    );
    if (isDuplicate) return;

    const newTrip: SavedTrip = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      input: latestInput,
      itinerary
    };

    const updated = [newTrip, ...savedTrips];
    setSavedTrips(updated);
    localStorage.setItem('student_saved_trips', JSON.stringify(updated));
    setIsSaved(true);
  };

  const handleDeleteTrip = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = savedTrips.filter((t) => t.id !== id);
    setSavedTrips(updated);
    localStorage.setItem('student_saved_trips', JSON.stringify(updated));
    
    // Reset screen check
    if (itinerary) {
      setIsSaved(false);
    }
  };

  const handleSelectSavedPlan = (trip: SavedTrip) => {
    setItinerary(trip.itinerary);
    setLatestInput(trip.input);
    setSelectedDayIndex(0);
    setError(null);
  };

  const handleCopyShareLink = () => {
    if (!itinerary) return;
    const shareText = `🎒 Student Travel AI Itinerary: ${itinerary.tripTitle} in ${itinerary.destination}! Approx budget: $${itinerary.estimatedTotalCost} USD. Built via StudentGo AI travel app.`;
    navigator.clipboard.writeText(shareText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleDownloadTxtReport = () => {
    if (!itinerary) return;

    let text = `=================================================\n`;
    text += `   STUDENT TRAVEL AI PLANNER - ITINERARY REPORT   \n`;
    text += `=================================================\n\n`;
    text += `Trip Title: ${itinerary.tripTitle}\n`;
    text += `Destination: ${itinerary.destination}\n`;
    text += `Estimated Cost: $${itinerary.estimatedTotalCost} USD\n`;
    text += `Budget Limit Exceeded: ${itinerary.budgetCapExceeded ? 'Yes (Consider cheaper alternatives)' : 'No'}\n\n`;
    
    text += `--- BUDGET BREAKDOWN ---\n`;
    itinerary.costBreakdown.forEach(item => {
      text += `• ${item.category.toUpperCase()}: $${item.amount} USD (${item.explanation})\n`;
    });
    
    text += `\n--- DAY-BY-DAY ITINERARY ---\n`;
    itinerary.dayPlans.forEach(day => {
      text += `\nDay ${day.dayNumber}: ${day.theme}\n`;
      text += `-----------------------------------------------\n`;
      day.activities.forEach(act => {
        text += `[${act.timeSlot}] ${act.placeName}\n`;
        text += `  Description: ${act.description}\n`;
        text += `  Cost: $${act.estimatedCost} USD (${act.costExplanation})\n`;
        if (act.travelTimeFromPrevious !== 'not applicable') {
          text += `  Transit info: ${act.travelTimeFromPrevious}\n`;
        }
        text += `\n`;
      });
    });

    text += `--- LOCAL STUDENT HIDDEN GEMS (` + itinerary.destination + `) ---\n`;
    itinerary.studentHiddenGems.forEach(gem => {
      text += `💎 ${gem.name}\n`;
      text += `   What: ${gem.description}\n`;
      text += `   Why Student Friendly: ${gem.whyStudentFriendly}\n\n`;
    });

    text += `--- CHEAP ALTERNATIVES / MONEY SAVING TIPS ---\n`;
    itinerary.cheapAlternatives.forEach(alt => {
      text += `💡 For ${alt.originalActivity}:\n`;
      text += `   Switch to: ${alt.alternativeName} (${alt.alternativeDescription})\n`;
      text += `   Potential savings: $${alt.potentialSavings} USD\n\n`;
    });

    text += `=================================================\n`;
    text += `Generated with love for students on ${new Date().toLocaleDateString()}\n`;

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${itinerary.destination.toLowerCase().replace(/\s+/g, '_')}_budget_itinerary.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const currentDay = itinerary?.dayPlans[selectedDayIndex];

  return (
    <div className="min-h-screen bg-[#FDF7F2] font-sans text-slate-800 pb-16 transition-colors duration-300">
      
      {/* Upper header segment aligned with vibrant theme design */}
      <header className="max-w-7xl mx-auto px-4 pt-6 pb-2">
        <div className="flex justify-between items-center bg-white px-6 py-4 rounded-3xl shadow-sm border border-orange-100">
          <div className="flex items-center gap-3">
            <div className="bg-orange-500 p-2.5 rounded-xl text-white shadow-md shadow-orange-100 flex items-center justify-center">
              <Compass className="w-6 h-6 animate-spin-slow text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight text-orange-600 leading-none">
                STUDENT<span className="text-slate-900">GO</span>
              </h1>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">AI Travel Advisor</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400 font-medium hidden md:inline-block">Logged in as sarankumar2931</span>
            <div className="w-10 h-10 bg-indigo-500 rounded-full border-4 border-slate-50 shadow-sm flex items-center justify-center text-white font-bold text-sm">
              SK
            </div>
          </div>
        </div>
      </header>

      {/* Hero promo message in case of fresh layout */}
      {!itinerary && !loading && (
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="bg-gradient-to-r from-orange-400 to-amber-500 rounded-3xl p-6 md:p-10 text-white shadow-xl relative overflow-hidden">
            <div className="absolute right-0 bottom-0 opacity-10 translate-x-12 translate-y-12 select-none">
              <Compass className="w-[300px] h-[300px]" />
            </div>
            <div className="relative z-10 max-w-2xl space-y-4">
              <span className="bg-white/20 text-white text-[11px] font-black px-3 py-1 rounded-full uppercase tracking-wider backdrop-blur-xs">
                🎒 Student Edition v1.4
              </span>
              <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight leading-tight">
                Instantly plane budget trips crafted for students.
              </h2>
              <p className="text-sm md:text-base text-orange-50/90 font-medium">
                Our AI considers hostel stays, public transportation options, student-friendly deals, and secret local spots to map out the perfect itinerary without breaking the bank.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main Workspace Frame */}
      <main className="max-w-7xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-12 gap-6 mt-2">
        
        {/* Left Side: Form Controls and Saved itineraries logs */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          
          {/* Main User Controls Box */}
          <div className="bg-white p-5 rounded-3xl shadow-xs border border-orange-100">
            <h2 className="text-lg font-black text-slate-800 mb-4 flex items-center gap-2">
              <span className="w-2.5 h-6 bg-orange-500 rounded-full inline-block"></span>
              Preference Engine
            </h2>
            <TravelForm onSubmit={handleGeneratePlan} isLoading={loading} />
          </div>

          {/* Saved Trips history log sidebar */}
          <div className="bg-white p-5 rounded-3xl shadow-xs border border-orange-50 flex-grow">
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider mb-3 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-slate-700">
                <History className="w-4 h-4 text-orange-500" /> Saved Travel Logs
              </span>
              <span className="text-[10px] bg-slate-100 text-slate-500 font-mono px-2 py-0.5 rounded-full">
                {savedTrips.length} Saved
              </span>
            </h3>

            {savedTrips.length === 0 ? (
              <div className="border border-dashed border-slate-200 rounded-2xl p-6 text-center text-slate-400 space-y-1.5">
                <p className="text-xs font-medium">No saved plans yet.</p>
                <p className="text-[10px]">Create an itinerary above, then tap "Save to Bookmarks" to preserve it.</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
                {savedTrips.map((item) => {
                  const isCurrent = itinerary?.tripTitle === item.itinerary.tripTitle;
                  return (
                    <div
                      key={item.id}
                      onClick={() => handleSelectSavedPlan(item)}
                      className={`group p-3 border rounded-2xl cursor-pointer transition-all flex items-center justify-between gap-2 text-left ${
                        isCurrent 
                          ? 'border-indigo-200 bg-indigo-50/50 hover:bg-indigo-50' 
                          : 'border-slate-100 bg-slate-50 hover:bg-slate-100/70'
                      }`}
                    >
                      <div className="truncate flex-grow">
                        <h4 className="text-xs font-black text-slate-800 leading-snug truncate group-hover:text-orange-600 transition-colors">
                          {item.itinerary.tripTitle}
                        </h4>
                        <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-400 font-medium">
                          <span className="flex items-center gap-0.5"><MapPin className="w-2.5 h-2.5" />{item.itinerary.destination}</span>
                          <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                          <span className="font-mono text-emerald-600 font-bold">${item.itinerary.estimatedTotalCost}</span>
                        </div>
                      </div>
                      <button
                        onClick={(e) => handleDeleteTrip(item.id, e)}
                        className="text-slate-400 hover:text-rose-500 p-1.5 rounded-lg hover:bg-white transition-all shadow-xs shrink-0"
                        title="Delete log"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          
          {/* Quick FAQ / Low budget tips card */}
          <div className="bg-slate-900 text-slate-300 p-5 rounded-3xl shadow-lg relative overflow-hidden">
            <h4 className="text-xs font-bold text-orange-400 uppercase tracking-widest mb-2">💡 Quick Transit Tip</h4>
            <p className="text-xs text-slate-200 leading-relaxed font-sans font-light">
              Students traveling in groups of 3+ should consistently search for group regional train tickets or regional busses, which offer up to 45% discount over individual fares. Always bring a physical or digital International Student Card (ISIC) to save up to 50% on municipal museums!
            </p>
            <div className="absolute right-2 top-2 text-slate-800 pointer-events-none select-none">
              <HelpCircle className="w-12 h-12" />
            </div>
          </div>
        </div>

        {/* Right Side: Map, Itinerary results, & Cost Diagnostics */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          
          {/* Main Error Indicator */}
          {error && (
            <div className="bg-red-50 border border-red-100 rounded-3xl p-5 text-red-800 flex flex-col gap-2 shadow-sm animate-bounce">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping"></span>
                Unable to Plan Trip
              </h3>
              <p className="text-xs font-sans leading-relaxed">{error}</p>
              <div className="mt-2 text-[10px] text-red-500 font-mono">
                Troubleshooting tip: Check that your GEMINI_API_KEY is configured in the SECRETS panel on the left/top of AI Studio interface.
              </div>
            </div>
          )}

          {/* App Loading Stage */}
          {loading && (
            <div className="bg-white border border-orange-50 rounded-[32px] p-12 text-center flex flex-col items-center justify-center min-h-[460px] shadow-sm">
              <div className="relative mb-6">
                <div className="w-20 h-20 rounded-full border-4 border-orange-100 border-t-orange-500 animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Compass className="w-8 h-8 text-orange-500 animate-pulse" />
                </div>
              </div>
              <h3 className="text-xl font-black text-slate-800">Plotting Cost-Efficient Routes</h3>
              <p className="text-xs text-slate-500 font-sans max-w-sm mt-2 leading-relaxed">
                Consulting our StudentAI advisor to discover optimal public transport connections, hostel allocations, and free entry days...
              </p>
              
              <div className="mt-8 grid grid-cols-3 gap-4 w-full max-w-md bg-slate-50 p-4 rounded-2xl text-[10px] text-slate-400 font-mono">
                <div className="text-center font-bold">1. Mapping Coordinates</div>
                <div className="text-center font-bold">2. Local Hostels</div>
                <div className="text-center font-bold">3. Street Food Gems</div>
              </div>
            </div>
          )}

          {/* Results dashboard is parsed here */}
          {itinerary && !loading && (
            <div className="space-y-6">
              
              {/* Top Banner Info and Actions panel */}
              <div className="bg-white p-6 rounded-[32px] border border-orange-100 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                  <div>
                    <span className="inline-block bg-orange-100 text-orange-700 text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider mb-2">
                      🎒 Student Itinerary Active
                    </span>
                    <h2 className="text-2xl md:text-3xl font-black text-slate-800 leading-tight">
                      {itinerary.tripTitle}
                    </h2>
                    <p className="text-xs text-slate-500 font-medium flex items-center gap-1.5 mt-1">
                      <MapPin className="w-3.5 h-3.5 text-orange-500" />
                      Trip through <span className="font-bold text-slate-700">{itinerary.destination}</span>
                    </p>
                  </div>

                  {/* Actions buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Save itinerary toggle */}
                    <button
                      onClick={handleSaveTrip}
                      disabled={isSaved}
                      className={`px-4 py-2.5 rounded-full text-xs font-bold font-sans flex items-center gap-2 transition-all ${
                        isSaved 
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                          : 'bg-orange-100 text-orange-600 hover:bg-orange-200 border border-orange-100 shadow-xs'
                      }`}
                    >
                      {isSaved ? (
                        <>
                          <BookmarkCheck className="w-4 h-4 text-emerald-600" />
                          <span>Saved Note</span>
                        </>
                      ) : (
                        <>
                          <BookmarkPlus className="w-4 h-4 text-orange-600" />
                          <span>Save to Bookmarks</span>
                        </>
                      )}
                    </button>

                    {/* Download text report */}
                    <button
                      onClick={handleDownloadTxtReport}
                      className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-slate-50 font-bold rounded-full text-xs flex items-center gap-2 transition-all shadow-sm"
                      title="Download report detailing coordinates, options and alternatives"
                    >
                      <Download className="w-4 h-4" />
                      <span>Export TXT</span>
                    </button>

                    {/* Copy Share Details */}
                    <button
                      onClick={handleCopyShareLink}
                      className="px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-100 font-bold rounded-full text-xs flex items-center gap-2 transition-all shadow-xs"
                    >
                      <Share2 className="w-4 h-4 text-indigo-500" />
                      <span>{copied ? 'Copied Details!' : 'Share'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Map embed element showing places, routes & student gems */}
              <div className="bg-white p-4 rounded-[32px] border border-orange-50 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-6 bg-emerald-500 rounded-full inline-block"></span>
                    <h3 className="font-black text-slate-800 text-sm">Geographical Transit Map</h3>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">
                    Showing {currentDay?.activities.length || 0} activities + local hidden gems
                  </span>
                </div>

                <div className="h-72 w-full">
                  <MapContainer 
                    activities={currentDay?.activities || []} 
                    hiddenGems={itinerary.studentHiddenGems} 
                    selectedDay={selectedDayIndex + 1}
                  />
                </div>
                <p className="text-[10px] text-slate-400 italic text-center">
                  📍 Click markers on the map to see activity descriptions, entrance budgets, and public transit directions.
                </p>
              </div>

              {/* Day-by-Day Day Navigation Tab Selector */}
              <div className="bg-white p-6 rounded-[32px] border border-orange-100 shadow-sm flex flex-col gap-6">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-orange-50 pb-4">
                  <div>
                    <h2 className="text-xl font-black text-slate-800">Itinerary Schedule</h2>
                    <p className="text-xs text-slate-400 font-medium">Custom curated student activities per day slot</p>
                  </div>

                  {/* Days tab select container */}
                  <div className="flex bg-slate-100 p-1 rounded-2xl flex-wrap gap-1">
                    {itinerary.dayPlans.map((day, idx) => (
                      <button
                        key={day.dayNumber}
                        onClick={() => setSelectedDayIndex(idx)}
                        className={`px-5 py-2.5 rounded-xl text-xs font-black transition-all ${
                          selectedDayIndex === idx 
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        DAY {day.dayNumber}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Day Theme info block */}
                {currentDay && (
                  <div className="bg-orange-50/50 rounded-2xl p-4 border border-orange-100 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center font-bold text-orange-600 font-mono border border-orange-100 shrink-0">
                        D0{currentDay.dayNumber}
                      </div>
                      <div>
                        <span className="text-[9px] font-bold text-orange-500 uppercase tracking-wider block">Today's Focus Theme</span>
                        <h4 className="text-xs font-extrabold text-slate-800 leading-tight">
                          {currentDay.theme}
                        </h4>
                      </div>
                    </div>
                    <span className="text-[10px] bg-white px-2.5 py-1 rounded-full text-slate-500 font-mono border border-slate-100 shrink-0">
                      {currentDay.activities.length} slots
                    </span>
                  </div>
                )}

                {/* Slots Activities cards sequence layout */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {currentDay?.activities.map((act, index) => {
                    const isMorning = act.timeSlot === 'Morning';
                    const isAfternoon = act.timeSlot === 'Afternoon';
                    
                    const slotBg = isMorning ? 'bg-[#F9F9FF] border-slate-100' : isAfternoon ? 'bg-[#FFFBF5] border-slate-100' : 'bg-[#F5FFF9] border-slate-100';
                    const tagBg = isMorning ? 'bg-indigo-600' : isAfternoon ? 'bg-orange-400' : 'bg-emerald-500';

                    return (
                      <div key={index} className={`p-5 rounded-3xl border relative transition-all hover:scale-[1.01] ${slotBg}`}>
                        <span className={`absolute -top-3 left-4 text-white text-[9px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider ${tagBg}`}>
                          {act.timeSlot}
                        </span>

                        <div className="mt-2.5 flex flex-col justify-between h-full">
                          <div>
                            <span className="text-[10px] text-slate-400 font-bold tracking-tight block truncate uppercase mb-1">
                              📍 {act.category}
                            </span>
                            <h4 className="font-extrabold text-slate-800 leading-tight mb-2 min-h-[36px]">
                              {act.placeName}
                            </h4>
                            <p className="text-xs text-slate-500 mb-5 leading-relaxed">
                              {act.description}
                            </p>
                          </div>

                          <div className="border-t border-slate-100/70 pt-3 flex flex-col gap-2">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-black text-slate-700 bg-white border border-slate-200 px-2.5 py-1 rounded-lg">
                                {act.estimatedCost > 0 ? `$${act.estimatedCost} USD` : 'FREE Entry'}
                              </span>
                              <span className="text-[9.5px] font-medium text-slate-400">
                                {act.costExplanation}
                              </span>
                            </div>

                            {act.travelTimeFromPrevious !== 'not applicable' && (
                              <div className="text-[10px] text-slate-400 mt-1.5 flex items-center gap-1">
                                <span className="font-bold text-slate-500">↩ transit:</span>
                                <span className="truncate max-w-[140px] italic font-medium">{act.travelTimeFromPrevious}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Budget planning and category statistics section */}
              <BudgetBreakdown
                costBreakdown={itinerary.costBreakdown}
                estimatedTotalCost={itinerary.estimatedTotalCost}
                budgetType={latestInput?.budgetType || 'low'}
                customBudget={latestInput?.customBudget}
                currency={itinerary.currency}
              />

              {/* Hidden Gems curated for students block */}
              <div className="bg-white p-6 rounded-[32px] border border-orange-100 shadow-sm">
                <div className="flex items-center gap-2 mb-4">
                  <div className="bg-rose-100 text-rose-600 p-1.5 rounded-xl">
                    <Gem className="w-5 h-5 text-rose-500" />
                  </div>
                  <div>
                    <h3 className="font-black text-slate-800 text-base">Student Hidden Gems</h3>
                    <p className="text-xs text-slate-500 font-sans mt-0.5">Under-the-radar budget discoveries in {itinerary.destination}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {itinerary.studentHiddenGems.map((gem, index) => (
                    <div key={index} className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex flex-col justify-between">
                      <div>
                        <h4 className="font-bold text-sm text-slate-800 mb-1">{gem.name}</h4>
                        <p className="text-xs text-slate-500 leading-relaxed mb-4">{gem.description}</p>
                      </div>
                      <div className="bg-white border border-rose-100 rounded-xl p-2.5">
                        <span className="text-[10px] font-sans font-extrabold text-rose-500 tracking-wide uppercase block">Why Friendly</span>
                        <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">{gem.whyStudentFriendly}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Cheaper Alternatives for extreme budget-control */}
              <div className="bg-white p-6 rounded-[32px] border border-orange-100 shadow-sm">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-2.5 h-6 bg-slate-900 rounded-full inline-block" />
                  <div>
                    <h3 className="font-black text-slate-800 text-base">Budget Optimizations & Alternatives</h3>
                    <p className="text-xs text-slate-500 font-sans mt-0.5">Swap expensive activities to save custom student allowances</p>
                  </div>
                </div>

                <div className="divide-y divide-slate-100">
                  {itinerary.cheapAlternatives.map((alt, index) => (
                    <div key={index} className="py-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                      <div>
                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Target: {alt.originalActivity}</span>
                        <h5 className="font-bold text-xs text-slate-800">
                          Option alternative: <span className="text-orange-600">{alt.alternativeName}</span>
                        </h5>
                        <p className="text-xs text-slate-500 mt-1">{alt.alternativeDescription}</p>
                      </div>
                      <div className="bg-emerald-50 text-emerald-800 font-mono font-bold text-xs px-3 py-1.5 rounded-full border border-emerald-100 shrink-0">
                        Save +${alt.potentialSavings} USD
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}

        </div>

      </main>

      {/* Aesthetic pairing branding footnote */}
      <footer className="max-w-7xl mx-auto px-4 mt-12 pt-6 border-t border-orange-100 text-center text-xs text-slate-400 font-sans space-y-1.5">
        <p>Built with love and georeferenced coords by <strong>StudentGo AI Traveler Co</strong>. All routes optimized dynamically using Gemini-3.5-flash.</p>
        <p>© 2026 Student Travel AI Planner. All rights reserved.</p>
      </footer>
    </div>
  );
}
