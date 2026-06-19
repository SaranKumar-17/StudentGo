import { useEffect, useRef } from 'react';
import { Activity, HiddenGem } from '../types';

declare global {
  interface Window {
    L: any;
  }
}

interface MapContainerProps {
  activities: Activity[];
  hiddenGems: HiddenGem[];
  selectedDay: number;
}

export default function MapContainer({ activities, hiddenGems, selectedDay }: MapContainerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const polylineRef = useRef<any>(null);

  useEffect(() => {
    if (!containerRef.current || !window.L) return;

    // Initialize map if not already done
    if (!mapInstanceRef.current) {
      mapInstanceRef.current = window.L.map(containerRef.current, {
        center: [20, 0],
        zoom: 2,
        zoomControl: true,
      });

      // Use a beautiful, clean, student-friendly light tileset from CartoDB Voyager or Osm
      window.L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 20,
      }).addTo(mapInstanceRef.current);
    }

    const map = mapInstanceRef.current;

    // Clear previous markers
    markersRef.current.forEach(m => map.removeLayer(m));
    markersRef.current = [];

    // Clear previous polyline
    if (polylineRef.current) {
      map.removeLayer(polylineRef.current);
      polylineRef.current = null;
    }

    const latLngs: [number, number][] = [];

    // 1. Plot current day's activities in sequence
    activities.forEach((activity, idx) => {
      if (typeof activity.lat === 'number' && typeof activity.lng === 'number' && !isNaN(activity.lat) && !isNaN(activity.lng)) {
        const pos: [number, number] = [activity.lat, activity.lng];
        latLngs.push(pos);

        // Custom stylized numbered circular marker
        const getSlotColor = (slot: string) => {
          if (slot === 'Morning') return 'bg-emerald-500 border-emerald-100 text-white';
          if (slot === 'Afternoon') return 'bg-amber-500 border-amber-100 text-white';
          return 'bg-indigo-600 border-indigo-100 text-white';
        };

        const bgClass = getSlotColor(activity.timeSlot);

        const numberIcon = window.L.divIcon({
          html: `
            <div class="flex items-center justify-center w-8 h-8 rounded-full border-2 border-white shadow-md font-sans font-bold text-xs ${bgClass}">
              ${idx + 1}
            </div>
          `,
          className: '',
          iconSize: [32, 32],
          iconAnchor: [16, 16],
          popupAnchor: [0, -10]
        });

        const popupContent = `
          <div class="p-1 font-sans">
            <div class="flex items-center gap-1.5 mb-1">
              <span class="text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${
                activity.timeSlot === 'Morning' ? 'bg-emerald-100 text-emerald-800' :
                activity.timeSlot === 'Afternoon' ? 'bg-amber-100 text-amber-800' :
                'bg-indigo-100 text-indigo-800'
              }">${activity.timeSlot}</span>
              <span class="text-xs text-slate-500 font-mono">${activity.estimatedCost > 0 ? `$${activity.estimatedCost}` : 'Free'}</span>
            </div>
            <h4 class="font-bold text-sm text-slate-800">${activity.placeName}</h4>
            <p class="text-xs text-slate-600 mt-1 leading-relaxed">${activity.description}</p>
            ${activity.travelTimeFromPrevious !== 'not applicable' ? `
              <div class="mt-2 text-[10px] text-slate-500 font-medium border-t pt-1.5 flex items-center gap-1">
                <span>↩ From prev: </span>
                <span class="text-slate-700 font-semibold">${activity.travelTimeFromPrevious}</span>
              </div>
            ` : ''}
          </div>
        `;

        const marker = window.L.marker(pos, { icon: numberIcon })
          .bindPopup(popupContent, { maxWidth: 220 })
          .addTo(map);

        markersRef.current.push(marker);
      }
    });

    // 2. Map student hidden gems
    hiddenGems.forEach((gem) => {
      if (typeof gem.lat === 'number' && typeof gem.lng === 'number' && !isNaN(gem.lat) && !isNaN(gem.lng)) {
        const pos: [number, number] = [gem.lat, gem.lng];

        // Star styled marker for hidden gems
        const gemIcon = window.L.divIcon({
          html: `
            <div class="flex items-center justify-center w-8 h-8 rounded-full border-2 border-white shadow-md bg-rose-500 text-white animate-pulse">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-star"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
            </div>
          `,
          className: '',
          iconSize: [32, 32],
          iconAnchor: [16, 16],
          popupAnchor: [0, -10]
        });

        const popupContent = `
          <div class="p-1 font-sans">
            <div class="flex items-center gap-1.5 mb-1">
              <span class="text-[10px] font-bold px-1.5 py-0.5 rounded uppercase bg-rose-100 text-rose-800">💎 Hidden Gem</span>
            </div>
            <h4 class="font-bold text-sm text-slate-800">${gem.name}</h4>
            <p class="text-xs text-slate-600 mt-1 leading-relaxed">${gem.description}</p>
            <div class="mt-2 text-[10px] text-slate-500 font-medium border-t pt-1.5">
              <span class="font-bold text-rose-600">Why Students Love It: </span>
              <span class="text-slate-700 leading-relaxed">${gem.whyStudentFriendly}</span>
            </div>
          </div>
        `;

        const marker = window.L.marker(pos, { icon: gemIcon })
          .bindPopup(popupContent, { maxWidth: 220 })
          .addTo(map);

        markersRef.current.push(marker);
      }
    });

    // 3. Connect sequential Day activities with a beautiful path line
    if (latLngs.length > 1) {
      const polyline = window.L.polyline(latLngs, {
        color: '#6366f1', // indigo-500 equivalent
        weight: 3,
        opacity: 0.8,
        dashArray: '6, 6', // dash pattern for nice vector-trail feel
      }).addTo(map);

      polylineRef.current = polyline;
    }

    // 4. Fit map to view all current points
    const activePoints = [
      ...latLngs,
      ...hiddenGems.filter(g => typeof g.lat === 'number' && typeof g.lng === 'number').map(g => [g.lat, g.lng] as [number, number])
    ];

    if (activePoints.length > 0) {
      const bounds = window.L.latLngBounds(activePoints);
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
    }

    // Handle container resize cleanly
    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    return () => {
      resizeObserver.disconnect();
    };
  }, [activities, hiddenGems, selectedDay]);

  return (
    <div className="relative w-full h-full min-h-[300px] bg-slate-50 border border-slate-100 rounded-xl overflow-hidden shadow-sm flex flex-col">
      <div id="leaflet-map-element" ref={containerRef} className="w-full h-full flex-grow rounded-xl z-10" />
      
      {/* Legend overlays */}
      <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-sm px-2.5 py-2 rounded-lg border border-slate-100 text-[10px] text-slate-600 font-sans shadow-sm z-[20] flex gap-3">
        <div className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
          <span>Morning</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"></span>
          <span>Afternoon</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 inline-block"></span>
          <span>Evening</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block"></span>
          <span>Hidden Gem</span>
        </div>
      </div>
    </div>
  );
}
