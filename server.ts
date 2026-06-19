import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());

// Initialize Gemini SDK lazily to avoid crashing on start if API key is missing
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY is not defined. Please add it to your SECRETS panel.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// API endpoint to generate itineraries
app.post("/api/generate-itinerary", async (req, res) => {
  try {
    const { startingLocation, destination, budgetType, customBudget, durationDays, interests, travelType } = req.body;

    if (!startingLocation || !destination || !durationDays) {
      res.status(400).json({ error: "Missing required fields: startingLocation, destination, and durationDays are required." });
      return;
    }

    const ai = getGeminiClient();

    const budgetLimitStr = budgetType === 'custom' ? `$${customBudget} USD` : `${budgetType} budget`;
    
    const prompt = `You are an expert student trip planner. Create a highly detailed, extremely cost-effective, and student-friendly day-by-day travel itinerary.
    
    Trip Details:
    - Origin / Starting Location: ${startingLocation}
    - Destination: ${destination}
    - Budget Level: ${budgetLimitStr}
    - Duration: ${durationDays} days
    - Student Interests: ${interests && interests.length > 0 ? interests.join(", ") : "general sightseeing, local food, exploration"}
    - Travel Group Type: ${travelType} (Solo, Friends, Group)

    Constraints:
    1. PRIORITIZE low-budget student friendly options (hostels, walkability, public transit like buses/trains, street food, cheaper restaurant alternatives).
    2. Suggest realistic activities suited for the student group type.
    3. Ensure geographical realism. Provide estimated latitude and longitude coordinates for all attractions/restaurants / hidden gems so they can be accurately mapped on a local map.
    4. Fill 3 slots for each day: Morning, Afternoon, Evening. 
    5. Detail the estimated cost of each activity in USD.
    6. Provide travel time and cheapest transport recommendation from the previous location of that day.
    7. Highlight 2-3 hidden gems in that destination that are highly popular among students but cheap or free.
    8. Suggest budget-saving tips and alternative activities to keep within the cap.
    
    Generate the response strictly as a JSON object adhering to the schema. Make sure the total estimated cost is realistically calculated.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are a professional student budget travel planner and geographer. You specialize in planning realistic, fun, low-cost travel plans including coordinate locations.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            tripTitle: { type: Type.STRING, description: "A catchy, fun title for this budget trip (e.g. Budget Wanderlust in Kyoto)" },
            destination: { type: Type.STRING, description: "The city or country representing the travel destination" },
            currency: { type: Type.STRING, description: "USD (all costs must be computed in USD)" },
            estimatedTotalCost: { type: Type.NUMBER, description: "Sum of all stays, rides, activities, food, and miscellaneous costs" },
            budgetCapExceeded: { type: Type.BOOLEAN, description: "True if the estimated total cost exceeds the student custom limit or low/medium default standard" },
            costBreakdown: {
              type: Type.ARRAY,
              description: "Estimated cost summary",
              items: {
                type: Type.OBJECT,
                properties: {
                  category: { type: Type.STRING, description: "One of: accommodation, food, activities, or transport" },
                  amount: { type: Type.NUMBER, description: "Cost amount in USD" },
                  explanation: { type: Type.STRING, description: "Short explanation, e.g. '3 nights in a hostel dorm', 'street food meals', 'city public transit card'" }
                },
                required: ["category", "amount", "explanation"]
              }
            },
            dayPlans: {
              type: Type.ARRAY,
              description: "Day by day schedule",
              items: {
                type: Type.OBJECT,
                properties: {
                  dayNumber: { type: Type.INTEGER },
                  theme: { type: Type.STRING, description: "Overall theme for this day (e.g. History & Temple Walks)" },
                  activities: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        timeSlot: { type: Type.STRING, description: "Must be exactly one of: Morning, Afternoon, Evening" },
                        placeName: { type: Type.STRING, description: "The name of the specific place, monument, street, restaurant or hostel" },
                        description: { type: Type.STRING, description: "A detailed description mentioning budget options, historical details, or tips for students" },
                        estimatedCost: { type: Type.NUMBER, description: "Cost in USD (0 if free)" },
                        costExplanation: { type: Type.STRING, description: "E.g. '$5 entry fee with student ID', 'Free to walk'" },
                        lat: { type: Type.NUMBER, description: "Realistic approximate latitude of the location" },
                        lng: { type: Type.NUMBER, description: "Realistic approximate longitude of the location" },
                        travelTimeFromPrevious: { type: Type.STRING, description: "e.g. '15 min walk', '20 mins via bus #4 (costs $2.50)' or 'not applicable' if first" },
                        category: { type: Type.STRING, description: "One of: accommodation, food, activity, or transport" }
                      },
                      required: ["timeSlot", "placeName", "description", "estimatedCost", "costExplanation", "lat", "lng", "travelTimeFromPrevious", "category"]
                    }
                  }
                },
                required: ["dayNumber", "theme", "activities"]
              }
            },
            cheapAlternatives: {
              type: Type.ARRAY,
              description: "Cheaper alternatives for expensive activities or options",
              items: {
                type: Type.OBJECT,
                properties: {
                  originalActivity: { type: Type.STRING, description: "Target original activity or option suggested" },
                  alternativeName: { type: Type.STRING, description: "Cheaper hostel, restaurant, or activity alternative" },
                  alternativeDescription: { type: Type.STRING, description: "How to save money with this choice" },
                  potentialSavings: { type: Type.NUMBER, description: "Dollar savings in USD" }
                },
                required: ["originalActivity", "alternativeName", "alternativeDescription", "potentialSavings"]
              }
            },
            studentHiddenGems: {
              type: Type.ARRAY,
              description: "Fabulously cheap or free secret places only locals or savvy students know",
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  description: { type: Type.STRING },
                  lat: { type: Type.NUMBER, description: "Realistic approximate latitude" },
                  lng: { type: Type.NUMBER, description: "Realistic approximate longitude" },
                  whyStudentFriendly: { type: Type.STRING, description: "E.g. 'Student discount on beers', 'No crowds, breathtaking free view'" }
                },
                required: ["name", "description", "lat", "lng", "whyStudentFriendly"]
              }
            }
          },
          required: [
            "tripTitle",
            "destination",
            "currency",
            "estimatedTotalCost",
            "budgetCapExceeded",
            "costBreakdown",
            "dayPlans",
            "cheapAlternatives",
            "studentHiddenGems"
          ]
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("Empty response received from Gemini.");
    }

    const parsedData = JSON.parse(text);
    res.json(parsedData);
  } catch (error: any) {
    console.error("Error generating travel plan:", error);
    res.status(500).json({ error: error.message || "Failed to generate travel plan." });
  }
});

// Serve frontend assets
async function setupServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting in development mode with Vite middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting in production mode...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Express server is running on http://0.0.0.0:${PORT}`);
  });
}

setupServer().catch((err) => {
  console.error("Failed to start server:", err);
});
