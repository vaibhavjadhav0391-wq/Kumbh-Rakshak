import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix default markers
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjUiIGhlaWdodD0iNDEiIHZpZXdCb3g9IjAgMCAyNSA0MSIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggZD0iTTEyLjUgMEMxOS40IDAgMjUgNS42IDI1IDEyLjVDMjUgMTkuNCAyMC40IDI1IDE1IDI1QzE0LjMgMjguMSAxMyAzMC44IDExLjIgMzMuMkwxMi41IDQxTDEzLjggMzMuMkMxMiAzMC44IDEwLjcgMjguMSAxMCAyNUM0LjYgMjUgMCAxOS40IDAgMTIuNUMwIDUuNiA1LjYgMCAxMi41IDBaIiBmaWxsPSIjRkY2QjM1Ii8+CjxjaXJjbGUgY3g9IjEyLjUiIGN5PSIxMi41IiByPSI3LjUiIGZpbGw9IndoaXRlIi8+Cjwvc3ZnPgo=',
  iconUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjUiIGhlaWdodD0iNDEiIHZpZXdCb3g9IjAgMCAyNSA0MSIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggZD0iTTEyLjUgMEMxOS40IDAgMjUgNS42IDI1IDEyLjVDMjUgMTkuNCAyMC40IDI1IDE1IDI1QzE0LjMgMjguMSAxMyAzMC44IDExLjIgMzMuMkwxMi41IDQxTDEzLjggMzMuMkMxMiAzMC44IDEwLjcgMjguMSAxMCAyNUM0LjYgMjUgMCAxOS40IDAgMTIuNUMwIDUuNiA1LjYgMCAxMi41IDBaIiBmaWxsPSIjRkY2QjM1Ii8+CjxjaXJjbGUgY3g9IjEyLjUiIGN5PSIxMi41IiByPSI3LjUiIGZpbGw9IndoaXRlIi8+Cjwvc3ZnPgo=',
  shadowUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDEiIGhlaWdodD0iNDEiIHZpZXdCb3g9IjAgMCA0MSA0MSIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGVsbGlwc2UgY3g9IjIwLjUiIGN5PSIyMC41IiByeD0iMjAuNSIgcnk9IjIwLjUiIGZpbGw9ImJsYWNrIiBmaWxsLW9wYWNpdHk9IjAuMyIvPgo8L3N2Zz4K',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

interface MapProps {
  className?: string;
  center?: [number, number];
  zoom?: number;
  onMapReady?: (map: L.Map) => void;
  crowdData?: Array<{
    location: string;
    latitude: string;
    longitude: string;
    crowdCount: number;
    densityLevel: string;
    waitTime?: string;
  }>;
  showHeatmap?: boolean;
  showPaths?: boolean;
  selectedRoute?: string;
  userLocation?: {lat: number, lng: number} | null;
  facilityData?: Array<{
    type: string;
    name: string;
    latitude: string;
    longitude: string;
    status: string;
  }>;
  ghatData?: Array<{
    name: string;
    latitude: string;
    longitude: string;
    type: string;
    capacity: number;
    currentOccupancy: number;
    facilities: string[];
  }>;
  evacuationActive?: boolean;
  onLocationClick?: (location: any) => void;
}

function getDensityStyle(level: string): { color: string; size: number; radius: number } {
  switch ((level || "").toLowerCase()) {
    case "critical":
    case "very-high":
      return { color: "#EF4444", size: 34, radius: 145 };
    case "high":
      return { color: "#F97316", size: 30, radius: 115 };
    case "medium":
      return { color: "#F59E0B", size: 26, radius: 90 };
    default:
      return { color: "#10B981", size: 22, radius: 70 };
  }
}

function formatCrowdBadge(count: number): string {
  if (!Number.isFinite(count)) return "0";
  if (count >= 1000) return `${Math.round(count / 1000)}K`;
  return String(count);
}

export function Map({ 
  className = "h-96", 
  center = [23.1815, 75.7682], // Ujjain Mahakal coordinates
  zoom = 16,
  onMapReady,
  crowdData = [],
  showHeatmap = false,
  showPaths = false,
  selectedRoute = "all",
  userLocation = null,
  facilityData = [],
  ghatData = [],
  evacuationActive = false,
  onLocationClick
}: MapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const overlayLayerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!mapRef.current) return;

    if (!document.getElementById("kr-map-animations")) {
      const style = document.createElement("style");
      style.id = "kr-map-animations";
      style.textContent = `
        @keyframes pulse {
          0% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.1); opacity: 0.8; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes ripple {
          0% { box-shadow: 0 0 0 0 rgba(33, 150, 243, 0.4); }
          70% { box-shadow: 0 0 0 20px rgba(33, 150, 243, 0); }
          100% { box-shadow: 0 0 0 0 rgba(33, 150, 243, 0); }
        }
        @keyframes userPulse {
          0% { transform: scale(1); box-shadow: 0 0 20px rgba(66, 133, 244, 0.6); }
          50% { transform: scale(1.1); box-shadow: 0 0 30px rgba(66, 133, 244, 0.8); }
          100% { transform: scale(1); box-shadow: 0 0 20px rgba(66, 133, 244, 0.6); }
        }
        .crowd-marker { animation: pulse 2s infinite; }
        .ghat-marker { animation: ripple 3s infinite; }
        .custom-div-icon:hover, .facility-marker:hover { z-index: 1000 !important; }
        .leaflet-popup-content-wrapper {
          background: rgba(255, 255, 255, 0.96);
          border-radius: 12px;
          box-shadow: 0 8px 32px rgba(0,0,0,0.25);
        }
      `;
      document.head.appendChild(style);
    }

    const map = L.map(mapRef.current, {
      center,
      zoom,
      zoomControl: true,
      scrollWheelZoom: true,
      doubleClickZoom: true,
      boxZoom: true,
      keyboard: true,
      dragging: true,
      touchZoom: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap contributors",
      maxZoom: 19,
      tileSize: 256,
      zoomOffset: 0,
    }).addTo(map);

    const overlayGroup = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    overlayLayerRef.current = overlayGroup;

    setTimeout(() => {
      map.invalidateSize();
    }, 100);

    map.on("click", (e) => {
      if (onLocationClick) {
        onLocationClick({
          type: "map_click",
          latitude: e.latlng.lat.toString(),
          longitude: e.latlng.lng.toString(),
          name: "Custom Location",
        });
      }
    });

    if (onMapReady) {
      onMapReady(map);
    }

    return () => {
      overlayLayerRef.current = null;
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    map.setView(center, zoom);
  }, [center[0], center[1], zoom]);

  useEffect(() => {
    const map = overlayLayerRef.current;
    if (!map) return;
    map.clearLayers();

    // Add custom markers for Ujjain Mahakal Lok locations
    const importantLocations = [
      { name: "Mahakaleshwar Temple", lat: 23.1815, lng: 75.7682, type: "temple", icon: "🕉️" },
      { name: "Main Entry Gate", lat: 23.1820, lng: 75.7685, type: "gate", icon: "🚪" },
      { name: "VIP Entry", lat: 23.1810, lng: 75.7680, type: "vip", icon: "👑" },
      { name: "Security Check Point", lat: 23.1822, lng: 75.7683, type: "security", icon: "🛡️" },
      { name: "Queue Management Area", lat: 23.1818, lng: 75.7688, type: "queue", icon: "📋" },
      { name: "Sanctum Sanctorum", lat: 23.1815, lng: 75.7678, type: "sanctum", icon: "🔥" },
    ];

    importantLocations.forEach(location => {
      const icon = L.divIcon({
        html: `<div style="background-color: #FF6B35; color: white; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: bold; border: 2px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3);">
          ${location.icon}
        </div>`,
        className: 'custom-div-icon',
        iconSize: [32, 32],
        iconAnchor: [16, 16]
      });

      L.marker([location.lat, location.lng], { icon })
        .addTo(map)
        .bindPopup(`<div style="font-family: sans-serif;"><strong style="color: #FF6B35;">${location.name}</strong><br/>Type: ${location.type}<br/>📍 Location: ${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}</div>`);
    });

    // Enhanced routing system with ghat endpoints
    if (showPaths) {
      // Define ghat locations as common endpoints
      const ghatLocations = {
        mainGhat: [23.1800, 75.7670] as [number, number], // Main bathing ghat
        femaleGhat: [23.1795, 75.7675] as [number, number], // Female-only ghat
        seniorGhat: [23.1805, 75.7665] as [number, number], // Senior citizens ghat
        familyGhat: [23.1798, 75.7672] as [number, number]  // Family ghat
      };

      // Male devotees path to Main Ghat
      const malePath: [number, number][] = [
        [23.1820, 75.7685], // Male Entry
        [23.1822, 75.7683], // Security Check
        [23.1818, 75.7681], // Queue Management
        [23.1816, 75.7679], // Temple Approach
        [23.1815, 75.7678], // Sanctum Sanctorum
        [23.1810, 75.7675], // Ghat Approach
        ghatLocations.mainGhat  // Main Ghat (Bathing Area)
      ];
      
      // Female devotees path to Female Ghat
      const femalePath: [number, number][] = [
        [23.1810, 75.7685], // Female Entry
        [23.1812, 75.7682], // Female Security
        [23.1814, 75.7680], // Female Queue
        [23.1815, 75.7679], // Temple Approach
        [23.1815, 75.7678], // Sanctum Sanctorum
        [23.1808, 75.7673], // Female Ghat Approach
        ghatLocations.femaleGhat  // Female Ghat (Bathing Area)
      ];

      // Senior citizens path to Senior Ghat
      const seniorPath: [number, number][] = [
        [23.1825, 75.7680], // Senior Entry
        [23.1823, 75.7679], // Direct Access
        [23.1820, 75.7678], // Priority Queue
        [23.1817, 75.7678], // Assisted Approach
        [23.1815, 75.7678], // Sanctum Sanctorum
        [23.1812, 75.7670], // Senior Ghat Approach
        ghatLocations.seniorGhat  // Senior Ghat (Bathing Area)
      ];

      // Family path to Family Ghat
      const familyPath: [number, number][] = [
        [23.1815, 75.7690], // Family Entry
        [23.1817, 75.7687], // Family Security
        [23.1816, 75.7684], // Family Queue
        [23.1815, 75.7681], // Temple Approach
        [23.1815, 75.7678], // Sanctum Sanctorum
        [23.1805, 75.7673], // Family Ghat Approach
        ghatLocations.familyGhat  // Family Ghat (Bathing Area)
      ];

      // Show paths based on selected route with enhanced 3D effects
      if (selectedRoute === 'all' || selectedRoute === 'male') {
        const malePolyline = L.polyline(malePath, {
          color: '#FF6B35',
          weight: 10,
          opacity: 0.9,
          dashArray: '15, 8',
          className: 'route-3d-effect male-route'
        }).addTo(map);
        
        // Add 3D shadow effect for the route
        const maleShadow = L.polyline(malePath, {
          color: '#000000',
          weight: 12,
          opacity: 0.3,
          className: 'route-shadow'
        }).addTo(map);
        
        malePolyline.bindPopup('<div style="padding: 15px; font-family: sans-serif;"><strong style="color: #FF6B35;">👨 Male Devotees Path to Main Ghat</strong><br/>⏱️ Total Time: 55 min (Temple: 45 min + Ghat: 10 min)<br/>👥 Current Wait: High<br/>🛁 Ends at: Main Bathing Ghat<br/><br/><a href="https://www.google.com/maps/dir/?api=1&destination=23.1806,75.7672" target="_blank" rel="noopener noreferrer" style="display: inline-block; background: #FF6B35; color: white; text-decoration: none; padding: 8px 15px; border-radius: 5px; font-weight: bold;">🗺️ Get Directions</a></div>');
        
        malePolyline.on('click', () => {
          if (onLocationClick) {
            onLocationClick({
              lat: 23.1820,
              lng: 75.7685,
              name: 'Male Devotees Path Starting Point',
              type: 'route'
            });
          }
        });
      }

      if (selectedRoute === 'all' || selectedRoute === 'female') {
        // Add 3D shadow effect for the route
        const femaleShadow = L.polyline(femalePath, {
          color: '#000000',
          weight: 12,
          opacity: 0.3,
          className: 'route-shadow'
        }).addTo(map);
        
        const femalePolyline = L.polyline(femalePath, {
          color: '#FFB74D',
          weight: 10,
          opacity: 0.9,
          dashArray: '15, 8',
          className: 'route-3d-effect female-route'
        }).addTo(map);
        
        femalePolyline.bindPopup('<div style="padding: 15px; font-family: sans-serif;"><strong style="color: #FFB74D;">👩 Female Devotees Path to Female Ghat</strong><br/>⏱️ Total Time: 45 min (Temple: 35 min + Ghat: 10 min)<br/>👥 Current Wait: Medium<br/>🛁 Ends at: Female-Only Bathing Ghat<br/>👮‍♀️ Female Security Present<br/><br/><a href="https://www.google.com/maps/dir/?api=1&destination=23.1802,75.7670" target="_blank" rel="noopener noreferrer" style="display: inline-block; background: #FFB74D; color: white; text-decoration: none; padding: 8px 15px; border-radius: 5px; font-weight: bold;">🗺️ Get Directions</a></div>');
        
        femalePolyline.on('click', () => {
          if (onLocationClick) {
            onLocationClick({
              lat: 23.1810,
              lng: 75.7685,
              name: 'Female Devotees Path Starting Point',
              type: 'route'
            });
          }
        });
      }

      if (selectedRoute === 'all' || selectedRoute === 'elderly') {
        // Add 3D shadow effect for the route
        const seniorShadow = L.polyline(seniorPath, {
          color: '#000000',
          weight: 10,
          opacity: 0.3,
          className: 'route-shadow'
        }).addTo(map);
        
        const seniorPolyline = L.polyline(seniorPath, {
          color: '#4CAF50',
          weight: 8,
          opacity: 0.9,
          dashArray: '12, 6',
          className: 'route-3d-effect senior-route'
        }).addTo(map);
        
        seniorPolyline.bindPopup('<div style="padding: 15px; font-family: sans-serif;"><strong style="color: #4CAF50;">🧓 Senior Citizens Path to Senior Ghat</strong><br/>⏱️ Total Time: 35 min (Temple: 25 min + Ghat: 10 min)<br/>🚀 Priority Access Available<br/>🛁 Ends at: Senior Citizens Ghat<br/>♿ Wheelchair Accessible<br/>🏥 Medical Support Available<br/><br/><a href="https://www.google.com/maps/dir/?api=1&destination=23.1810,75.7668" target="_blank" rel="noopener noreferrer" style="display: inline-block; background: #4CAF50; color: white; text-decoration: none; padding: 8px 15px; border-radius: 5px; font-weight: bold;">🗺️ Get Directions</a></div>');
        
        seniorPolyline.on('click', () => {
          if (onLocationClick) {
            onLocationClick({
              lat: 23.1825,
              lng: 75.7680,
              name: 'Senior Citizens Path Starting Point',
              type: 'route'
            });
          }
        });
      }

      if (selectedRoute === 'all' || selectedRoute === 'family') {
        // Add 3D shadow effect for the route
        const familyShadow = L.polyline(familyPath, {
          color: '#000000',
          weight: 11,
          opacity: 0.3,
          className: 'route-shadow'
        }).addTo(map);
        
        const familyPolyline = L.polyline(familyPath, {
          color: '#9C27B0',
          weight: 9,
          opacity: 0.9,
          dashArray: '18, 6',
          className: 'route-3d-effect family-route'
        }).addTo(map);
        
        familyPolyline.bindPopup('<div style="padding: 15px; font-family: sans-serif;"><strong style="color: #9C27B0;">👨‍👩‍👧‍👦 Family Path to Family Ghat</strong><br/>⏱️ Total Time: 50 min (Temple: 40 min + Ghat: 10 min)<br/>👥 Current Wait: Medium<br/>🛁 Ends at: Family Bathing Ghat<br/>👶 Child-Friendly Facilities<br/><br/><a href="https://www.google.com/maps/dir/?api=1&destination=23.1798,75.7675" target="_blank" rel="noopener noreferrer" style="display: inline-block; background: #9C27B0; color: white; text-decoration: none; padding: 8px 15px; border-radius: 5px; font-weight: bold;">🗺️ Get Directions</a></div>');
        
        familyPolyline.on('click', () => {
          if (onLocationClick) {
            onLocationClick({
              lat: 23.1815,
              lng: 75.7690,
              name: 'Family Path Starting Point',
              type: 'route'
            });
          }
        });
      }

      const arrivalRoutes: Record<string, { label: string; icon: string; color: string; path: [number, number][]; info: string }> = {
        "custom-railway": {
          label: "Ujjain Junction Railway Station",
          icon: "🚉",
          color: "#2563EB",
          path: [
            [23.1794, 75.7849],
            [23.1803, 75.7795],
            [23.1812, 75.7740],
            [23.1818, 75.7692],
            [23.1815, 75.7682],
          ],
          info: "2.1 km • ~25 min walk or 8 min e-rickshaw via Hari Phatak & Mahakal Lok",
        },
        "custom-bus": {
          label: "Ujjain / Dewas Gate Bus Terminal",
          icon: "🚌",
          color: "#16A34A",
          path: [
            [23.1765, 75.7880],
            [23.1782, 75.7820],
            [23.1798, 75.7755],
            [23.1812, 75.7702],
            [23.1815, 75.7682],
          ],
          info: "2.6 km • ~30 min walk or 10 min e-rickshaw via Dewas Gate & Topkhana Road",
        },
        "custom-car": {
          label: "Designated Parking Zone A",
          icon: "🅿️",
          color: "#9333EA",
          path: [
            [23.1850, 75.7650],
            [23.1838, 75.7662],
            [23.1826, 75.7674],
            [23.1818, 75.7684],
            [23.1815, 75.7682],
          ],
          info: "1.1 km • ~15 min walk or shuttle from Parking Zone A to Temple Gate",
        },
      };

      const selectedArrival = arrivalRoutes[selectedRoute];
      if (selectedArrival) {
        L.polyline(selectedArrival.path, {
          color: "#000000",
          weight: 10,
          opacity: 0.25,
        }).addTo(map);

        L.polyline(selectedArrival.path, {
          color: selectedArrival.color,
          weight: 7,
          opacity: 0.95,
          dashArray: "12, 6",
        })
          .addTo(map)
          .bindPopup(
            `<div style="padding:10px;font-family:sans-serif;"><strong style="color:${selectedArrival.color}">${selectedArrival.icon} ${selectedArrival.label} → Mahakal Temple</strong><br/>${selectedArrival.info}</div>`,
          );

        const startPt = selectedArrival.path[0];
        const arrivalIcon = L.divIcon({
          html: `<div style="background:${selectedArrival.color};color:white;padding:4px 10px;border-radius:9999px;font-size:12px;font-weight:bold;border:2px solid white;box-shadow:0 3px 10px rgba(0,0,0,0.4);white-space:nowrap;">${selectedArrival.icon} Start</div>`,
          className: "arrival-start-marker",
          iconSize: [74, 28],
          iconAnchor: [37, 14],
        });
        L.marker(startPt, { icon: arrivalIcon })
          .addTo(map)
          .bindPopup(`<strong>${selectedArrival.label}</strong><br/>${selectedArrival.info}`);
      }
    }

    // Add ghat areas with enhanced markers
    ghatData.forEach(ghat => {
      const lat = parseFloat(ghat.latitude);
      const lng = parseFloat(ghat.longitude);
      
      let ghatColor = "#2196F3"; // Blue for water
      if (ghat.type === 'female') ghatColor = "#FFB74D";
      if (ghat.type === 'senior') ghatColor = "#4CAF50";
      if (ghat.type === 'family') ghatColor = "#9C27B0";
      
      const occupancyRate = (ghat.currentOccupancy / ghat.capacity) * 100;
      let statusColor = "#4CAF50";
      if (occupancyRate > 80) statusColor = "#F44336";
      else if (occupancyRate > 60) statusColor = "#FF9800";
      
      const ghatIcon = L.divIcon({
        html: `<div style="background: linear-gradient(45deg, ${ghatColor}, #E3F2FD); color: white; width: 45px; height: 45px; border-radius: 50%; border: 3px solid ${statusColor}; box-shadow: 0 4px 12px rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 18px; cursor: pointer; animation: ripple 3s infinite;">
          🛁
        </div>`,
        className: 'ghat-marker',
        iconSize: [45, 45],
        iconAnchor: [22.5, 22.5]
      });

      const marker = L.marker([lat, lng], { icon: ghatIcon })
        .addTo(map)
        .bindPopup(`
          <div style="padding: 15px; font-family: sans-serif;">
            <h3 style="color: ${ghatColor}; margin: 0 0 10px 0;">${ghat.name}</h3>
            <div style="margin-bottom: 8px;"><strong>Type:</strong> ${ghat.type} bathing area</div>
            <div style="margin-bottom: 8px;"><strong>Capacity:</strong> ${ghat.capacity} people</div>
            <div style="margin-bottom: 8px;"><strong>Current Occupancy:</strong> <span style="color: ${statusColor}">${ghat.currentOccupancy} (${occupancyRate.toFixed(0)}%)</span></div>
            <div style="margin-bottom: 10px;"><strong>Facilities:</strong> ${ghat.facilities.join(', ')}</div>
            <button onclick="alert('Starting navigation to ${ghat.name}')" style="background: ${ghatColor}; color: white; border: none; padding: 8px 15px; border-radius: 5px; cursor: pointer;">Navigate to Ghat</button>
          </div>
        `);
        
      if (onLocationClick) {
        marker.on('click', () => onLocationClick(ghat));
      }
    });

    // Add heatmap circles and crowd markers
    crowdData.forEach(crowd => {
      const lat = parseFloat(crowd.latitude);
      const lng = parseFloat(crowd.longitude);
      if (Number.isNaN(lat) || Number.isNaN(lng)) return;

      const { color, size, radius } = getDensityStyle(crowd.densityLevel);

      if (showHeatmap) {
        L.circle([lat, lng], {
          radius,
          color,
          fillColor: color,
          fillOpacity: 0.28,
          weight: 2,
        })
          .addTo(map)
          .bindPopup(`
            <strong>${crowd.location}</strong><br/>
            Crowd Count: ${(crowd.crowdCount || 0).toLocaleString()}<br/>
            Density: <span style="text-transform:capitalize;font-weight:bold;color:${color}">${crowd.densityLevel}</span>
          `);
      }

      const crowdIcon = L.divIcon({
        html: `<div style="background-color: ${color}; color: white; width: ${size}px; height: ${size}px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 18px rgba(0,0,0,0.35); display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 11px; animation: pulse 2s infinite;">
          ${formatCrowdBadge(crowd.crowdCount || 0)}
        </div>`,
        className: 'crowd-marker',
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2]
      });

      L.marker([lat, lng], { icon: crowdIcon })
        .addTo(map)
        .bindPopup(`
          <strong>${crowd.location}</strong><br/>
          Crowd Count: ${(crowd.crowdCount || 0).toLocaleString()}<br/>
          Density: <span style="text-transform:capitalize;font-weight:bold;color:${color}">${crowd.densityLevel}</span><br/>
          ${crowd.waitTime ? `Wait Time: ${crowd.waitTime}` : ''}
        `);
    });

    // Emergency evacuation exit routes & safe assembly points
    if (evacuationActive) {
      const evacuationRoutes: Array<{ name: string; exitLabel: string; coords: [number, number][] }> = [
        {
          name: "Evacuation Route A -> East Safe Assembly (Railway Road)",
          exitLabel: "Safe Exit A (East)",
          coords: [
            [23.1815, 75.7682],
            [23.1821, 75.7695],
            [23.1828, 75.7712],
          ],
        },
        {
          name: "Evacuation Route B -> West Open Ground Exit",
          exitLabel: "Safe Exit B (West)",
          coords: [
            [23.1805, 75.7674],
            [23.1801, 75.7658],
            [23.1795, 75.7640],
          ],
        },
        {
          name: "Evacuation Route C -> North Emergency Corridor",
          exitLabel: "Safe Exit C (North)",
          coords: [
            [23.1822, 75.7686],
            [23.1835, 75.7683],
            [23.1848, 75.7678],
          ],
        },
      ];

      evacuationRoutes.forEach((route) => {
        L.polyline(route.coords, {
          color: "#DC2626",
          weight: 8,
          opacity: 0.9,
          dashArray: "12, 8",
        })
          .addTo(map)
          .bindPopup(`<strong style="color:#DC2626">🚨 ${route.name}</strong><br/>Follow security marshals along this corridor.`);

        const end = route.coords[route.coords.length - 1];
        const exitIcon = L.divIcon({
          html: `<div style="background:#16A34A;color:white;padding:4px 8px;border-radius:9999px;font-size:11px;font-weight:bold;border:2px solid white;box-shadow:0 3px 10px rgba(0,0,0,0.4);white-space:nowrap;">🚨 EXIT</div>`,
          className: "evacuation-exit-marker",
          iconSize: [62, 26],
          iconAnchor: [31, 13],
        });
        L.marker(end, { icon: exitIcon })
          .addTo(map)
          .bindPopup(`<strong style="color:#16A34A">${route.exitLabel}</strong><br/>Emergency evacuation safe assembly zone.`);
      });
    }

    // Enhanced facility markers with more interactivity
    facilityData.forEach(facility => {
      const lat = parseFloat(facility.latitude);
      const lng = parseFloat(facility.longitude);
      
      const facilityIcons: Record<string, string> = {
        toilet: '🚻',
        medical: '🏥',
        shop: '🛒', 
        food: '🍽️',
        security: '👮',
        emergency: '🚨',
        parking: '🅿️',
        information: 'ℹ️',
        water: '💧',
        rest: '🪑'
      };
      
      const facilityColors: Record<string, string> = {
        toilet: '#8B5CF6',
        medical: '#EF4444',
        shop: '#3B82F6',
        food: '#10B981',
        security: '#6366F1',
        emergency: '#F59E0B',
        parking: '#795548',
        information: '#607D8B',
        water: '#00BCD4',
        rest: '#9E9E9E'
      };

      const facilityIcon = L.divIcon({
        html: `<div style="background-color: ${facilityColors[facility.type] || '#6B7280'}; color: white; width: 35px; height: 35px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-weight: bold; border: 2px solid white; box-shadow: 0 3px 10px rgba(0,0,0,0.3); cursor: pointer; transition: transform 0.2s;" 
               onmouseover="this.style.transform='scale(1.15)'" 
               onmouseout="this.style.transform='scale(1)'">
          ${facilityIcons[facility.type] || '📍'}
        </div>`,
        className: 'facility-marker',
        iconSize: [35, 35],
        iconAnchor: [17.5, 17.5]
      });

      const marker = L.marker([lat, lng], { icon: facilityIcon })
        .addTo(map)
        .bindPopup(`
          <div style="padding: 12px; font-family: sans-serif;">
            <h4 style="color: ${facilityColors[facility.type]}; margin: 0 0 8px 0;">${facility.name}</h4>
            <div style="margin-bottom: 5px;"><strong>Type:</strong> ${facility.type}</div>
            <div style="margin-bottom: 8px;"><strong>Status:</strong> <span style="color: ${facility.status === 'open' || facility.status === '24x7' ? 'green' : 'red'}">${facility.status}</span></div>
            <a href="https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background: ${facilityColors[facility.type] || '#3B82F6'}; color: white; text-decoration: none; padding: 6px 12px; border-radius: 4px; margin-top: 5px;">Get Directions</a>
          </div>
        `);
        
      if (onLocationClick) {
        marker.on('click', () => onLocationClick(facility));
      }
    });

    // Add user location marker if available
    if (userLocation) {
      const userIcon = L.divIcon({
        html: `<div style="background: linear-gradient(45deg, #4285F4, #34A853); color: white; width: 40px; height: 40px; border-radius: 50%; border: 4px solid white; box-shadow: 0 0 20px rgba(66, 133, 244, 0.6); display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 16px; animation: userPulse 2s infinite;">
          📍
        </div>`,
        className: 'user-location-marker',
        iconSize: [40, 40],
        iconAnchor: [20, 20]
      });

      L.marker([userLocation.lat, userLocation.lng], { icon: userIcon })
        .addTo(map)
        .bindPopup(`
          <div style="padding: 12px; font-family: sans-serif;">
            <h4 style="color: #4285F4; margin: 0 0 8px 0;">📍 Your Current Location</h4>
            <div style="margin-bottom: 5px;"><strong>Latitude:</strong> ${userLocation.lat.toFixed(6)}</div>
            <div style="margin-bottom: 8px;"><strong>Longitude:</strong> ${userLocation.lng.toFixed(6)}</div>
            <button onclick="alert('This is your current location')" style="background: #4285F4; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer;">Your Location</button>
          </div>
        `);
        
      // Add accuracy circle if available
      const accuracyCircle = L.circle([userLocation.lat, userLocation.lng], {
        radius: 50, // 50 meter accuracy circle
        fillColor: '#4285F4',
        fillOpacity: 0.1,
        color: '#4285F4',
        weight: 2,
        opacity: 0.5
      }).addTo(map);
    }

  }, [showPaths, showHeatmap, selectedRoute, userLocation, evacuationActive, JSON.stringify(crowdData), JSON.stringify(facilityData), JSON.stringify(ghatData)]);

  return <div ref={mapRef} className={className} style={{ minHeight: '400px', width: '100%', zIndex: 1 }} data-testid="interactive-map" />;
}