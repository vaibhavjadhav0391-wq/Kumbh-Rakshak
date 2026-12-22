import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Layout } from "@/components/Layout";
import { Map } from "@/components/ui/map";
import { MapPin, Navigation, Users, AlertTriangle, Clock, Phone, Shield, Heart, Home, Loader2, CheckCircle, XCircle, Train, Bus, Car, Languages, Target, Route, Compass } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { locationService } from "@/lib/locationService";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { api, subscribeToWebSocket } from "@/lib/api";

export default function MapPage() {
  const [selectedRoute, setSelectedRoute] = useState<string>("all");
  const [arrivalMethod, setArrivalMethod] = useState<string>("");
  const [currentJourneyStep, setCurrentJourneyStep] = useState<number>(0);
  const [selectedLanguage, setSelectedLanguage] = useState<string>("en");
  const [crowdData, setCrowdData] = useState<any[]>([]);
  const [facilityData, setFacilityData] = useState<any[]>([]);
  const [ghatData, setGhatData] = useState<any[]>([]);
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);
  const [evacuationActive, setEvacuationActive] = useState(false);
  const [mapCenter, setMapCenter] = useState<[number, number]>([23.1825, 75.7688]);
  const [mapZoom, setMapZoom] = useState<number>(17);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [isCallingEmergency, setIsCallingEmergency] = useState<string | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  useEffect(() => {
    const syncLiveData = async () => {
      try {
        const [liveCrowd, liveAlerts] = await Promise.all([
          api.getCrowdData().catch(() => []),
          api.getSafetyAlerts().catch(() => []),
        ]);
        if (Array.isArray(liveCrowd) && liveCrowd.length > 0) {
          setCrowdData(liveCrowd);
        }
        if (Array.isArray(liveAlerts)) {
          setEvacuationActive(
            liveAlerts.some((a: any) => a.isActive && (a.title === "EVACUATION ALERT" || a.alertType === "emergency")),
          );
        }
      } catch (err) {
        console.error("Failed to sync live map data:", err);
      }
    };

    syncLiveData();
    const interval = setInterval(syncLiveData, 8000);
    const unsubscribeWs = subscribeToWebSocket((event) => {
      if (event.topic === "crowd_update" || event.topic === "emergency_alert" || event.topic === "safety_alert") {
        syncLiveData();
      }
    });

    return () => {
      clearInterval(interval);
      unsubscribeWs();
    };
  }, []);

  useEffect(() => {
    // Mock Ujjain Mahakal Lok data with 3D path visualization
    setCrowdData([
      { 
        location: "Mahakal Temple Main Gate", 
        latitude: "23.1815", 
        longitude: "75.7682", 
        crowdCount: 15000, 
        densityLevel: "very-high",
        waitTime: "45 min"
      },
      { 
        location: "Male Route - Section 1", 
        latitude: "23.1820", 
        longitude: "75.7685", 
        crowdCount: 8500, 
        densityLevel: "high",
        waitTime: "25 min"
      },
      { 
        location: "Female Route - Section 1", 
        latitude: "23.1810", 
        longitude: "75.7685", 
        crowdCount: 6200, 
        densityLevel: "medium",
        waitTime: "15 min"
      },
      { 
        location: "Senior Citizens Path", 
        latitude: "23.1825", 
        longitude: "75.7680", 
        crowdCount: 2100, 
        densityLevel: "low",
        waitTime: "5 min"
      },
      { 
        location: "Temple Inner Sanctum", 
        latitude: "23.1818", 
        longitude: "75.7678", 
        crowdCount: 3500, 
        densityLevel: "medium",
        waitTime: "20 min"
      }
    ]);

    setFacilityData([
      { 
        type: "toilet", 
        name: "Public Toilet Block A", 
        latitude: "23.1812", 
        longitude: "75.7690", 
        status: "open",
        cleanlinessScore: 85,
        capacity: "50 people"
      },
      { 
        type: "medical", 
        name: "Medical Aid Post", 
        latitude: "23.1822", 
        longitude: "75.7675", 
        status: "24x7",
        staff: "2 doctors, 4 nurses"
      },
      { 
        type: "shop", 
        name: "Prasad & Puja Items", 
        latitude: "23.1808", 
        longitude: "75.7687", 
        status: "open",
        items: "Flowers, Incense, Offerings"
      },
      { 
        type: "food", 
        name: "Community Kitchen", 
        latitude: "23.1830", 
        longitude: "75.7685", 
        status: "open",
        services: "Free meals, Water"
      },
      { 
        type: "security", 
        name: "Police Help Booth", 
        latitude: "23.1815", 
        longitude: "75.7695", 
        status: "24x7",
        contact: "100"
      },
      { 
        type: "emergency", 
        name: "Emergency Exit A", 
        latitude: "23.1805", 
        longitude: "75.7680", 
        status: "always-open",
        capacity: "500 people/min"
      },
      { 
        type: "emergency", 
        name: "Emergency Exit B", 
        latitude: "23.1825", 
        longitude: "75.7695", 
        status: "always-open",
        capacity: "300 people/min"
      }
    ]);

    // Enhanced ghat data for bathing areas
    setGhatData([
      {
        name: "Main Bathing Ghat",
        latitude: "23.1800",
        longitude: "75.7670",
        type: "main",
        capacity: 500,
        currentOccupancy: 320,
        facilities: ["Changing Rooms", "Lockers", "Fresh Water", "Medical Aid", "Security"]
      },
      {
        name: "Female-Only Bathing Ghat",
        latitude: "23.1795",
        longitude: "75.7675",
        type: "female",
        capacity: 300,
        currentOccupancy: 180,
        facilities: ["Private Changing", "Female Security", "Fresh Water", "First Aid", "Children Area"]
      },
      {
        name: "Senior Citizens Ghat",
        latitude: "23.1805",
        longitude: "75.7665",
        type: "senior",
        capacity: 200,
        currentOccupancy: 85,
        facilities: ["Wheelchair Access", "Assisted Bathing", "Medical Support", "Rest Areas", "Priority Entry"]
      },
      {
        name: "Family Bathing Ghat",
        latitude: "23.1798",
        longitude: "75.7672",
        type: "family",
        capacity: 400,
        currentOccupancy: 220,
        facilities: ["Family Rooms", "Child Safety", "Lockers", "Fresh Water", "Food Counter"]
      }
    ]);

    // Initialize arrival points and route data
    initializeArrivalPointsAndJourney();

    // Get user's current location
    getUserLocation();
  }, []);

  // Function to get user's current location
  const getUserLocation = async () => {
    setIsGettingLocation(true);
    try {
      const permission = await locationService.requestPermission();
      if (permission) {
        const location = await locationService.getCurrentPosition();
        if (location) {
          setUserLocation({
            lat: location.latitude,
            lng: location.longitude
          });
          toast({
            title: "📍 Location Found",
            description: "Your current location has been detected for navigation.",
          });
        }
      } else {
        toast({
          title: "📍 Location Access Denied",
          description: "Please allow location access for navigation features.",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error getting location:', error);
      toast({
        title: "📍 Location Error",
        description: "Unable to get your location. Please check your settings.",
        variant: "destructive"
      });
    } finally {
      setIsGettingLocation(false);
    }
  };

  // Function to get directions to a specific location
  const getDirections = (destinationLat: number, destinationLng: number, destinationName: string) => {
    const directionsUrl = userLocation
      ? `https://www.google.com/maps/dir/?api=1&origin=${userLocation.lat},${userLocation.lng}&destination=${destinationLat},${destinationLng}`
      : `https://www.google.com/maps/dir/?api=1&destination=${destinationLat},${destinationLng}`;
    window.open(directionsUrl, '_blank', 'noopener,noreferrer');

    if (!userLocation) {
      getUserLocation();
    }

    toast({
      title: "🗺️ Directions Opened",
      description: `Navigation to ${destinationName} opened in Google Maps.`,
    });
  };

  // Emergency calling functions
  const makeEmergencyCall = async (service: string, number: string) => {
    setIsCallingEmergency(service);

    try {
      // In a real app, this would integrate with phone system
      // For demo, we'll simulate the call and show confirmation
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Create a clickable link for phone call
      const phoneLink = document.createElement('a');
      phoneLink.href = `tel:${number}`;
      phoneLink.click();

      toast({
        title: `📞 Calling ${service}`,
        description: `Dialing ${number}... Tap to call if needed.`,
      });

      // Log the emergency call for admin tracking
      try {
        const response = await fetch('/api/emergency/log-call', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            service,
            number,
            timestamp: new Date().toISOString(),
            userLocation: userLocation || null
          })
        });
        if (!response.ok) throw new Error('Failed to log call');
      } catch (logError) {
        console.log('Call logging failed:', logError);
      }

    } catch (error) {
      toast({
        title: "📞 Call Failed",
        description: `Unable to place call to ${service}. Please dial ${number} manually.`,
        variant: "destructive"
      });
    } finally {
      setIsCallingEmergency(null);
    }
  };

  // Report overcrowding mutation
  const reportCrowdMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await fetch('/api/crowd-reports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error('Failed to submit report');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "📊 Report Submitted",
        description: "Overcrowding report sent to control room. Thank you for helping!",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/crowd-data'] });
    },
    onError: () => {
      toast({
        title: "❌ Report Failed",
        description: "Unable to submit report. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Request assistance mutation
  const requestAssistanceMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await fetch('/api/assistance-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error('Failed to submit request');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "🆘 Assistance Requested",
        description: "Help request sent. Nearest volunteer will assist you shortly.",
      });
    },
    onError: () => {
      toast({
        title: "❌ Request Failed",
        description: "Unable to send assistance request. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Handle quick actions
  const handleReportCrowd = () => {
    console.log('Report crowd button clicked', { userLocation });

    if (!userLocation) {
      toast({
        title: "📍 Location Required",
        description: "Getting your location to report overcrowding...",
        variant: "destructive"
      });
      getUserLocation();
      return;
    }

    const reportData = {
      location: `${userLocation.lat}, ${userLocation.lng}`,
      latitude: userLocation.lat.toString(),
      longitude: userLocation.lng.toString(),
      reportType: 'overcrowding',
      severity: 'high',
      description: 'User reported overcrowding via map interface',
      timestamp: new Date().toISOString(),
      reportedBy: 'mobile_user'
    };

    console.log('Submitting crowd report:', reportData);
    reportCrowdMutation.mutate(reportData);
  };

  const handleRequestAssistance = () => {
    console.log('Request assistance button clicked', { userLocation });

    if (!userLocation) {
      toast({
        title: "📍 Location Required", 
        description: "Getting your location to request assistance...",
        variant: "destructive"
      });
      getUserLocation();
      return;
    }

    const assistanceData = {
      location: `${userLocation.lat}, ${userLocation.lng}`,
      latitude: userLocation.lat.toString(),
      longitude: userLocation.lng.toString(),
      requestType: 'general_assistance',
      priority: 'medium',
      description: 'User requested assistance via map interface',
      timestamp: new Date().toISOString(),
      requestedBy: 'mobile_user'
    };

    console.log('Submitting assistance request:', assistanceData);
    requestAssistanceMutation.mutate(assistanceData);
  };

  // Multi-language content
  const translations = {
    en: {
      heroTitle: "Interactive Smart Map",
      heroSubtitle: "Real-time crowd monitoring, arrival routes, and ghat navigation for your sacred journey",
      jumpToMap: "Open Live Map",
      jumpToArrival: "Choose Arrival Mode",
      selectArrival: "Choose Your Arrival Method",
      arrivalSubtitle: "Select how you're arriving to see your route line on the map and travel time",
      railway: "Railway Station",
      bus: "Bus Terminal",
      car: "Private Vehicle",
      selectRoute: "Select Route",
      selectedBadge: "Selected",
      sacredRouteTitle: "Choose Your Sacred Temple Path",
      sacredRouteSubtitle: "Switch between temple & ghat routes directly on the map below",
      bathingAreas: "Sacred Bathing Ghats",
      getDirections: "Get Directions",
      safetyTitle: "Safety & Emergency Services",
    },
    hi: {
      heroTitle: "इंटरैक्टिव स्मार्ट मैप",
      heroSubtitle: "आपकी पवित्र यात्रा के लिए लाइव भीड़ निगरानी, आगमन मार्ग और घाट नेविगेशन",
      jumpToMap: "लाइव मैप देखें",
      jumpToArrival: "आगमन का तरीका चुनें",
      selectArrival: "अपना आगमन माध्यम चुनें",
      arrivalSubtitle: "मैप पर अपना मार्ग और यात्रा समय देखने के लिए परिवहन चुनें",
      railway: "रेलवे स्टेशन",
      bus: "बस टर्मिनल",
      car: "निजी वाहन",
      selectRoute: "मार्ग चुनें",
      selectedBadge: "चयनित",
      sacredRouteTitle: "अपना मंदिर और घाट मार्ग चुनें",
      sacredRouteSubtitle: "नीचे मैप पर सीधे मंदिर और घाट मार्ग बदलें",
      bathingAreas: "पवित्र स्नान घाट",
      getDirections: "दिशा प्राप्त करें",
      safetyTitle: "सुरक्षा और आपातकालीन सेवाएं",
    }
  };

  const t = translations[selectedLanguage as keyof typeof translations] || translations.en;

  // Arrival points and parking zones
  const arrivalPoints = {
    railway: {
      name: "Ujjain Junction Railway Station",
      coordinates: [23.1794, 75.7849] as [number, number],
      routes: [
        { coords: [[23.1794, 75.7849], [23.1810, 75.7820], [23.1825, 75.7692]], type: "walking", time: "25 min" }
      ]
    },
    bus: {
      name: "Ujjain Bus Stand",
      coordinates: [23.1765, 75.7880] as [number, number],
      routes: [
        { coords: [[23.1765, 75.7880], [23.1785, 75.7790], [23.1825, 75.7692]], type: "walking", time: "30 min" }
      ]
    },
    car: {
      name: "Designated Parking Zones",
      coordinates: [23.1850, 75.7650] as [number, number],
      parkingZones: [
        { name: "Parking Zone A", coords: [23.1850, 75.7650], capacity: 500, available: 120 },
        { name: "Parking Zone B", coords: [23.1860, 75.7660], capacity: 300, available: 85 },
        { name: "VIP Parking", coords: [23.1840, 75.7640], capacity: 100, available: 45 }
      ],
      routes: [
        { coords: [[23.1850, 75.7650], [23.1825, 75.7670], [23.1825, 75.7692]], type: "walking", time: "15 min" }
      ]
    }
  };

  // Spiritual journey sequence
  const spiritualJourneySteps = [
    { 
      id: 1, 
      name: selectedLanguage === "hi" ? "आगमन और शुद्धीकरण" : "Arrival & Purification", 
      location: "Entrance Gates", 
      description: selectedLanguage === "hi" ? "सुरक्षा जाँच, हाथ साफ करना और प्रवेश प्रक्रिया" : "Security check, hand sanitization, and entry procedures",
      coords: [23.1820, 75.7695],
      estimatedTime: "10 min",
      priority: "high"
    },
    {
      id: 2,
      name: selectedLanguage === "hi" ? "कतार प्रबंधन" : "Queue Management",
      location: "Organized Queue Area",
      description: selectedLanguage === "hi" ? "मार्ग चयन के आधार पर निर्धारित कतार में शामिल हों" : "Join designated queue based on route selection",
      coords: [23.1818, 75.7698],
      estimatedTime: "20-45 min",
      priority: "high"
    },
    {
      id: 3,
      name: selectedLanguage === "hi" ? "मंदिर दर्शन" : "Temple Darshan",
      location: "Mahakaleshwar Sanctum",
      description: selectedLanguage === "hi" ? "भगवान महाकालेश्वर के पवित्र दर्शन" : "Sacred darshan of Lord Mahakaleshwar",
      coords: [23.1825, 75.7688],
      estimatedTime: "15 min",
      priority: "critical"
    },
    {
      id: 4,
      name: selectedLanguage === "hi" ? "प्रसाद और भेंट" : "Prasad & Offerings",
      location: "Prasad Counter",
      description: selectedLanguage === "hi" ? "प्रसाद लें और भेंट चढ़ाएं" : "Collect prasad and make offerings",
      coords: [23.1822, 75.7690],
      estimatedTime: "10 min",
      priority: "medium"
    },
    {
      id: 5,
      name: selectedLanguage === "hi" ? "पवित्र स्नान" : "Sacred Bath",
      location: "Shipra Ghat",
      description: selectedLanguage === "hi" ? "निर्धारित घाट पर शिप्रा नदी में पवित्र स्नान" : "Holy dip in river Shipra at designated ghat",
      coords: [23.1810, 75.7680],
      estimatedTime: "30 min",
      priority: "critical"
    },
    {
      id: 6,
      name: selectedLanguage === "hi" ? "आरती में भागीदारी" : "Aarti Participation",
      location: "Ghat Aarti Area",
      description: selectedLanguage === "hi" ? "सायंकालीन आरती समारोह में भाग लें" : "Participate in evening aarti ceremony",
      coords: [23.1805, 75.7685],
      estimatedTime: "20 min",
      priority: "medium"
    }
  ];

  // Enhanced bathing zones at Shipra Ghat
  const shipraBathingZones = [
    {
      id: "male-bathing",
      name: selectedLanguage === "hi" ? "पुरुष स्नान क्षेत्र" : "Men's Bathing Area",
      coords: [23.1810, 75.7680],
      capacity: 500,
      currentOccupancy: 320,
      facilities: ["Changing Rooms", "Lockers", "Fresh Water", "Security", "Medical Aid"],
      specialFeatures: ["Deep Water Section", "Shallow Area for Non-Swimmers", "Steps with Railings"],
      timings: "4:00 AM - 10:00 PM",
      crowdLevel: "high"
    },
    {
      id: "female-bathing", 
      name: selectedLanguage === "hi" ? "महिला स्नान क्षेत्र" : "Women's Bathing Area",
      coords: [23.1805, 75.7685],
      capacity: 300,
      currentOccupancy: 180,
      facilities: ["Private Changing", "Female Security", "Fresh Water", "Child Care", "First Aid"],
      specialFeatures: ["Privacy Screens", "Separate Entry/Exit", "Female Volunteers", "Baby Care Station"],
      timings: "5:00 AM - 9:00 PM",
      crowdLevel: "medium"
    },
    {
      id: "family-bathing",
      name: selectedLanguage === "hi" ? "पारिवारिक स्नान क्षेत्र" : "Family Bathing Area",
      coords: [23.1808, 75.7682],
      capacity: 400,
      currentOccupancy: 220,
      facilities: ["Family Rooms", "Child Safety", "Lockers", "Fresh Water", "Food Counter"],
      specialFeatures: ["Supervised Children's Area", "Life Guards", "Family Counselors"],
      timings: "6:00 AM - 8:00 PM",
      crowdLevel: "medium"
    },
    {
      id: "senior-bathing",
      name: selectedLanguage === "hi" ? "वरिष्ठ नागरिक क्षेत्र" : "Senior Citizens Area",
      coords: [23.1815, 75.7675],
      capacity: 200,
      currentOccupancy: 85,
      facilities: ["Wheelchair Access", "Assisted Bathing", "Medical Support", "Rest Areas"],
      specialFeatures: ["Priority Access", "Volunteer Assistance", "Medical Station", "Comfortable Seating"],
      timings: "6:00 AM - 7:00 PM",
      crowdLevel: "low"
    }
  ];

  // Safety and emergency information
  const emergencyServices = [
    { name: "Police", number: "100", coords: [23.1815, 75.7695] },
    { name: "Medical Emergency", number: "108", coords: [23.1822, 75.7675] },
    { name: "Fire Service", number: "101", coords: [23.1810, 75.7690] },
    { name: "Tourist Helpline", number: "1363", coords: [23.1825, 75.7685] }
  ];

  const safetyPoints = [
    { name: "Lost & Found Center", coords: [23.1820, 75.7690], contact: "+91-734-2550088" },
    { name: "Medical Station 1", coords: [23.1822, 75.7675], services: ["First Aid", "Emergency Care"] },
    { name: "Medical Station 2", coords: [23.1808, 75.7685], services: ["First Aid", "Child Care"] },
    { name: "Police Help Booth", coords: [23.1815, 75.7695], services: ["Security", "Information"] }
  ];

  // Initialize arrival points and journey
  const initializeArrivalPointsAndJourney = () => {
    // Set up enhanced facility data including arrival points
    const enhancedFacilityData = [
      ...facilityData,
      {
        type: "arrival",
        name: "Railway Station",
        latitude: "23.1794",
        longitude: "75.7849",
        status: "open",
        services: "Arrival Point for Train Passengers"
      },
      {
        type: "arrival",
        name: "Bus Stand", 
        latitude: "23.1765",
        longitude: "75.7880",
        status: "open",
        services: "Arrival Point for Bus Passengers"
      },
      {
        type: "parking",
        name: "Parking Zone A",
        latitude: "23.1850",
        longitude: "75.7650",
        status: "available",
        capacity: "500 vehicles"
      }
    ];
    setFacilityData(enhancedFacilityData);
  };

  // Generate customized route based on arrival method
  const generateCustomRoute = (method: string) => {
    setArrivalMethod(method);
    setCurrentJourneyStep(0);

    const customRoute = "custom-" + method;
    setSelectedRoute(customRoute);

    if (method === "railway") {
      setMapCenter([23.1805, 75.7765]);
      setMapZoom(15);
    } else if (method === "bus") {
      setMapCenter([23.1790, 75.7780]);
      setMapZoom(15);
    } else if (method === "car") {
      setMapCenter([23.1835, 75.7668]);
      setMapZoom(16);
    }

    const label =
      method === "railway" ? "Railway Station (Ujjain Junction)" :
      method === "bus" ? "Bus Terminal (Dewas Gate)" :
      "Private Vehicle (Parking Zone A)";

    toast({
      title: `Route Selected: ${label}`,
      description: "Arrival route highlighted below and drawn on the Live Map.",
    });
  };

  const routes = [
    { 
      id: "all", 
      name: "All Routes", 
      color: "#6B7280", 
      description: "View all available routes and choose your path",
      estimatedTime: "Varies",
      crowdLevel: "Mixed"
    },
    { 
      id: "male", 
      name: "Male Devotees Path", 
      color: "#FF6B35", 
      description: "Optimized for male pilgrims ending at Main Bathing Ghat",
      estimatedTime: "55 minutes (Temple: 45 min + Ghat: 10 min)",
      crowdLevel: "High"
    },
    { 
      id: "female", 
      name: "Female Devotees Path", 
      color: "#FFB74D", 
      description: "Safe route for female pilgrims ending at Female-Only Ghat",
      estimatedTime: "45 minutes (Temple: 35 min + Ghat: 10 min)",
      crowdLevel: "Medium"
    },
    { 
      id: "elderly", 
      name: "Senior Citizens Path", 
      color: "#4CAF50", 
      description: "Priority route with assistance ending at Senior Citizens Ghat",
      estimatedTime: "35 minutes (Temple: 25 min + Ghat: 10 min)",
      crowdLevel: "Low"
    },
    { 
      id: "family", 
      name: "Family Path", 
      color: "#9C27B0", 
      description: "Child-friendly route ending at Family Bathing Ghat",
      estimatedTime: "50 minutes (Temple: 40 min + Ghat: 10 min)",
      crowdLevel: "Medium"
    }
  ];

  const getCrowdColor = (level: string) => {
    switch (level) {
      case "very-high": return "bg-red-600";
      case "high": return "bg-red-400";
      case "medium": return "bg-yellow-400";
      case "low": return "bg-green-400";
      default: return "bg-gray-400";
    }
  };

  const getFacilityIcon = (type: string) => {
    switch (type) {
      case "toilet": return "🚻";
      case "medical": return "🏥";
      case "shop": return "🛒";
      case "food": return "🍽️";
      case "security": return "👮";
      case "emergency": return "🚪";
      default: return "📍";
    }
  };

  return (
    <Layout>
      {/* Hero Section */}
      <section className="py-14 md:py-16 bg-gradient-to-r from-orange-600 to-red-600 text-white">
        <div className="container mx-auto px-6 text-center">
          <h1 className="text-4xl md:text-6xl font-bold mb-4 leading-tight">{t.heroTitle}</h1>
          <p className="text-lg md:text-2xl mb-8 text-white/90 max-w-3xl mx-auto leading-relaxed">
            {t.heroSubtitle}
          </p>

          {/* Language Selector + Quick Jump */}
          <div className="flex flex-wrap items-center justify-center gap-3 mb-10">
            <div className="inline-flex items-center space-x-2 bg-white/10 backdrop-blur-sm px-3 py-1.5 rounded-full">
              <Languages className="h-5 w-5" />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedLanguage("en")}
                className={
                  selectedLanguage === "en"
                    ? "bg-white text-orange-600 hover:bg-orange-50 hover:text-orange-700 font-semibold rounded-full px-4"
                    : "bg-transparent border border-white text-white hover:bg-white hover:text-orange-600 font-semibold rounded-full px-4"
                }
                data-testid="lang-en"
              >
                English
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedLanguage("hi")}
                className={
                  selectedLanguage === "hi"
                    ? "bg-white text-orange-600 hover:bg-orange-50 hover:text-orange-700 font-semibold rounded-full px-4"
                    : "bg-transparent border border-white text-white hover:bg-white hover:text-orange-600 font-semibold rounded-full px-4"
                }
                data-testid="lang-hi"
              >
                हिंदी
              </Button>
            </div>

            <Button
              size="lg"
              onClick={() =>
                document.getElementById("interactive-live-map")?.scrollIntoView({ behavior: "smooth", block: "start" })
              }
              className="bg-white text-orange-600 hover:bg-orange-50 font-semibold shadow-lg"
            >
              <MapPin className="h-5 w-5 mr-2" />
              {t.jumpToMap}
            </Button>
            <Button
              variant="ghost"
              size="lg"
              onClick={() =>
                document.getElementById("arrival-method")?.scrollIntoView({ behavior: "smooth", block: "start" })
              }
              className="bg-transparent border-2 border-white text-white hover:bg-white hover:text-orange-600 font-semibold"
            >
              <Navigation className="h-5 w-5 mr-2" />
              {t.jumpToArrival}
            </Button>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 max-w-5xl mx-auto">
            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-5 hover:bg-white/20 transition-all duration-300">
              <div className="text-3xl font-bold mb-1">{crowdData.length}</div>
              <div className="text-sm md:text-base text-white/85 font-medium">Live Areas</div>
            </div>
            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-5 hover:bg-white/20 transition-all duration-300">
              <div className="text-3xl font-bold mb-1">{facilityData.length}</div>
              <div className="text-sm md:text-base text-white/85 font-medium">Facilities</div>
            </div>
            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-5 hover:bg-white/20 transition-all duration-300">
              <div className="text-3xl font-bold mb-1">{ghatData.length}</div>
              <div className="text-sm md:text-base text-white/85 font-medium">Bathing Ghats</div>
            </div>
            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-5 hover:bg-white/20 transition-all duration-300">
              <div className="text-3xl font-bold mb-1">24/7</div>
              <div className="text-sm md:text-base text-white/85 font-medium">Monitoring</div>
            </div>
          </div>
        </div>
      </section>

      {/* Arrival Method Selection */}
      <section id="arrival-method" className="py-12 bg-gray-50">
        <div className="container mx-auto px-6">
          <div className="text-center mb-10">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">{t.selectArrival}</h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto">{t.arrivalSubtitle}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className={`group hover:shadow-xl transition-all duration-300 bg-white rounded-3xl overflow-hidden cursor-pointer ${arrivalMethod === "railway" ? "ring-2 ring-orange-500 border-0" : "border border-gray-100"}`} onClick={() => generateCustomRoute("railway")}>
              <CardContent className="p-8 text-center">
                <div className="mb-4 flex justify-center">
                  <div className="bg-blue-100 w-14 h-14 rounded-full flex items-center justify-center">
                    <Train className="h-7 w-7 text-blue-600" />
                  </div>
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">{t.railway}</h3>
                <p className="text-sm text-gray-600 mb-3">Direct arrival from Ujjain Junction</p>
                <div className="text-base font-semibold text-orange-600">25 min walk</div>
                <Button 
                  className={`w-full mt-5 py-2.5 font-semibold rounded-xl transition-all duration-300 ${
                    arrivalMethod === "railway" 
                      ? "bg-orange-600 hover:bg-orange-700 text-white" 
                      : "bg-gray-100 hover:bg-orange-600 hover:text-white text-gray-800"
                  }`}
                  data-testid="arrival-railway"
                >
                  {arrivalMethod === "railway" ? t.selectedBadge : t.selectRoute}
                </Button>
              </CardContent>
            </Card>

            <Card className={`group hover:shadow-xl transition-all duration-300 bg-white rounded-3xl overflow-hidden cursor-pointer ${arrivalMethod === "bus" ? "ring-2 ring-orange-500 border-0" : "border border-gray-100"}`} onClick={() => generateCustomRoute("bus")}>
              <CardContent className="p-8 text-center">
                <div className="mb-4 flex justify-center">
                  <div className="bg-green-100 w-14 h-14 rounded-full flex items-center justify-center">
                    <Bus className="h-7 w-7 text-green-600" />
                  </div>
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">{t.bus}</h3>
                <p className="text-sm text-gray-600 mb-3">Arrive via state or private bus</p>
                <div className="text-base font-semibold text-orange-600">30 min walk</div>
                <Button 
                  className={`w-full mt-5 py-2.5 font-semibold rounded-xl transition-all duration-300 ${
                    arrivalMethod === "bus" 
                      ? "bg-orange-600 hover:bg-orange-700 text-white" 
                      : "bg-gray-100 hover:bg-orange-600 hover:text-white text-gray-800"
                  }`}
                  data-testid="arrival-bus"
                >
                  {arrivalMethod === "bus" ? t.selectedBadge : t.selectRoute}
                </Button>
              </CardContent>
            </Card>

            <Card className={`group hover:shadow-xl transition-all duration-300 bg-white rounded-3xl overflow-hidden cursor-pointer ${arrivalMethod === "car" ? "ring-2 ring-orange-500 border-0" : "border border-gray-100"}`} onClick={() => generateCustomRoute("car")}>
              <CardContent className="p-8 text-center">
                <div className="mb-4 flex justify-center">
                  <div className="bg-purple-100 w-14 h-14 rounded-full flex items-center justify-center">
                    <Car className="h-7 w-7 text-purple-600" />
                  </div>
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">{t.car}</h3>
                <p className="text-sm text-gray-600 mb-3">Car, taxi, or private transport</p>
                <div className="text-base font-semibold text-orange-600">15 min from parking</div>
                <Button 
                  className={`w-full mt-5 py-2.5 font-semibold rounded-xl transition-all duration-300 ${
                    arrivalMethod === "car" 
                      ? "bg-orange-600 hover:bg-orange-700 text-white" 
                      : "bg-gray-100 hover:bg-orange-600 hover:text-white text-gray-800"
                  }`}
                  data-testid="arrival-car"
                >
                  {arrivalMethod === "car" ? t.selectedBadge : t.selectRoute}
                </Button>
              </CardContent>
            </Card>
          </div>

          {arrivalMethod && (
            <div className="mt-8 bg-white border-2 border-orange-200 rounded-2xl p-6 shadow-lg text-gray-900">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h3 className="text-xl font-bold text-orange-600 flex items-center">
                  <Route className="h-5 w-5 mr-2" />
                  {arrivalMethod === "railway"
                    ? "Railway Station Route Plan (Blue Line on Map)"
                    : arrivalMethod === "bus"
                      ? "Bus Terminal Route Plan (Green Line on Map)"
                      : "Private Vehicle Route Plan (Purple Line on Map)"}
                </h3>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    className="bg-orange-600 hover:bg-orange-700 text-white"
                    onClick={() =>
                      document.getElementById("interactive-live-map")?.scrollIntoView({ behavior: "smooth", block: "start" })
                    }
                  >
                    <MapPin className="h-4 w-4 mr-1.5" />
                    Show Route on Map
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="bg-white text-gray-800 border-gray-300 hover:bg-gray-50"
                    onClick={() => {
                      const pt = arrivalPoints[arrivalMethod as keyof typeof arrivalPoints].coordinates;
                      getDirections(pt[0], pt[1], arrivalPoints[arrivalMethod as keyof typeof arrivalPoints].name);
                    }}
                  >
                    <Navigation className="h-4 w-4 mr-1.5" />
                    Google Maps Directions
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div className="bg-orange-50 border border-orange-100 rounded-xl p-4">
                  <div className="text-gray-500 font-medium mb-1">Starting Point</div>
                  <div className="font-bold text-gray-900">
                    {arrivalPoints[arrivalMethod as keyof typeof arrivalPoints].name}
                  </div>
                </div>
                <div className="bg-orange-50 border border-orange-100 rounded-xl p-4">
                  <div className="text-gray-500 font-medium mb-1">Distance &amp; Travel Time</div>
                  <div className="font-bold text-gray-900">
                    {arrivalMethod === "railway"
                      ? "~2.1 km • 25 min walk (or 8 min e-rickshaw)"
                      : arrivalMethod === "bus"
                        ? "~2.6 km • 30 min walk (or 10 min e-rickshaw)"
                        : "~1.1 km • 15 min walk / shuttle from parking"}
                  </div>
                </div>
                <div className="bg-orange-50 border border-orange-100 rounded-xl p-4">
                  <div className="text-gray-500 font-medium mb-1">Path / Landmark Guide</div>
                  <div className="font-semibold text-gray-800">
                    {arrivalMethod === "railway"
                      ? "Exit Gate 1 → Hari Phatak Overbridge → Mahakal Lok → Main Gate"
                      : arrivalMethod === "bus"
                        ? "Dewas Gate Bus Stand → Chamunda Mata Chowk → Topkhana Rd → Main Gate"
                        : "Park vehicle → Board temple shuttle or walk via Gate A Corridor → Main Gate"}
                  </div>
                </div>

                {arrivalMethod === "car" && (
                  <div className="md:col-span-3 pt-2">
                    <div className="font-semibold text-gray-900 mb-2">Available Parking Zones:</div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {arrivalPoints.car.parkingZones?.map((zone, idx) => (
                        <div key={idx} className="bg-gray-50 border border-gray-200 rounded-xl p-3 flex items-center justify-between">
                          <div>
                            <div className="font-semibold text-gray-900">{zone.name}</div>
                            <div className="text-xs font-medium text-green-700">
                              {zone.available}/{zone.capacity} spots available
                            </div>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            className="bg-white text-purple-700 border-purple-300 hover:bg-purple-50 text-xs"
                            onClick={() => getDirections(zone.coords[0], zone.coords[1], zone.name)}
                          >
                            Navigate
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Spiritual Journey Steps */}
      {arrivalMethod && (
        <section className="py-24 bg-gray-50">
          <div className="container mx-auto px-6">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold text-gray-900 mb-4">Spiritual Journey Path</h2>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">Follow the sacred steps of your spiritual journey with guided navigation</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {spiritualJourneySteps.map((step, index) => (
                <Card key={step.id} className={`bg-white text-gray-900 transition-all duration-200 ${
                  currentJourneyStep === index ? 'ring-2 ring-orange-500' : ''
                } ${
                  step.priority === 'critical' ? 'border-red-200' :
                  step.priority === 'high' ? 'border-orange-200' : 'border-blue-200'
                }`}>
                  <CardContent className="p-4">
                    <div className="flex items-start space-x-3">
                      <div className={`rounded-full w-8 h-8 flex items-center justify-center text-white font-bold ${
                        currentJourneyStep === index ? 'bg-orange-600' :
                        currentJourneyStep > index ? 'bg-green-500' : 'bg-gray-400'
                      }`}>
                        {step.id}
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900">{step.name}</h3>
                        <p className="text-sm text-gray-600 mb-2">{step.location}</p>
                        <p className="text-xs text-gray-700 mb-2">{step.description}</p>
                        <div className="flex items-center justify-between">
                          <Badge variant={step.priority === 'critical' ? 'destructive' : 'secondary'}>
                            {step.estimatedTime}
                          </Badge>
                          <Button
                            size="sm"
                            variant="outline"
                            className="bg-white text-gray-800 border-gray-300 hover:bg-orange-50 hover:text-orange-700"
                            onClick={() => {
                              setCurrentJourneyStep(index);
                              getDirections(step.coords[0], step.coords[1], step.name);
                            }}
                            data-testid={`journey-step-${step.id}`}
                          >
                            <Navigation className="h-3 w-3 mr-1" />
                            Navigate
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Route Selection & Live Interactive Map */}
      <section id="interactive-live-map" className="py-12 bg-white border-t border-gray-100">
        <div className="container mx-auto px-6">
          <div className="text-center mb-8">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">{t.sacredRouteTitle}</h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto">{t.sacredRouteSubtitle}</p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 mb-6">
            {routes.map((route) => (
              <Button
                key={route.id}
                variant="ghost"
                onClick={() => {
                  setSelectedRoute(route.id);
                  setMapCenter([23.1815, 75.7682]);
                  setMapZoom(16);
                }}
                className={`flex items-center space-x-2 rounded-full px-5 font-semibold border transition-all ${
                  selectedRoute === route.id
                    ? "bg-orange-600 text-white border-orange-600 hover:bg-orange-700 hover:text-white shadow-md"
                    : "bg-white text-gray-800 border-gray-300 hover:bg-orange-50 hover:text-orange-700"
                }`}
                data-testid={`route-${route.id}`}
              >
                <div 
                  className="w-3.5 h-3.5 rounded-full border border-white" 
                  style={{ backgroundColor: route.color }}
                />
                <span>{route.name}</span>
              </Button>
            ))}
          </div>
          {routes.find((r) => r.id === selectedRoute) && (
            <Card className="max-w-4xl mx-auto rounded-2xl border border-orange-100 shadow-md bg-orange-50/40 text-gray-900 mb-8">
              <CardContent className="p-5">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm font-medium">
                  <div className="flex items-center space-x-2">
                    <Clock className="h-4 w-4 text-orange-600" />
                    <span>Est. Time: {routes.find((r) => r.id === selectedRoute)?.estimatedTime}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Users className="h-4 w-4 text-orange-600" />
                    <span>Crowd: {routes.find((r) => r.id === selectedRoute)?.crowdLevel}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Navigation className="h-4 w-4 text-green-600" />
                    <span>Optimized Route</span>
                  </div>
                </div>
                <p className="text-base text-gray-700 mt-3 text-center">
                  {routes.find((r) => r.id === selectedRoute)?.description}
                </p>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            <div className="lg:col-span-4">
              {evacuationActive && (
                <div className="mb-4 p-4 rounded-xl bg-red-600 text-white shadow-lg flex items-center gap-3 animate-pulse">
                  <AlertTriangle className="h-6 w-6 flex-shrink-0" />
                  <div>
                    <div className="font-bold text-base">EMERGENCY EVACUATION ROUTE ACTIVE</div>
                    <div className="text-sm text-white/90">
                      Please follow the red dashed emergency exit corridors on the map to the nearest green SAFE EXIT zone.
                    </div>
                  </div>
                </div>
              )}
              <Card className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-lg">
                {/* Map Header Bar (prevents overlap with zoom controls on mobile & desktop) */}
                <div className="px-3 sm:px-4 py-2.5 bg-white border-b border-gray-100 flex flex-wrap items-center justify-between gap-2">
                  <div className={`px-3 py-1.5 rounded-lg shadow-sm flex items-center space-x-2 ${
                    userLocation ? 'bg-green-500 text-white' : 'bg-orange-500 text-white'
                  }`}>
                    {isGettingLocation ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin flex-shrink-0" />
                        <span className="text-xs sm:text-sm font-medium">Getting Location...</span>
                      </>
                    ) : userLocation ? (
                      <>
                        <CheckCircle className="h-4 w-4 flex-shrink-0" />
                        <span className="text-xs sm:text-sm font-medium">Location Found</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4 flex-shrink-0" />
                        <span className="text-xs sm:text-sm font-medium">Location Needed</span>
                      </>
                    )}
                  </div>

                  <Button
                    size="sm"
                    onClick={() => {
                      const routeCoords: Record<string, { lat: number; lng: number; name: string }> = {
                        'male': { lat: 23.1820, lng: 75.7685, name: 'Male Devotees Path' },
                        'female': { lat: 23.1810, lng: 75.7685, name: 'Female Devotees Path' },
                        'elderly': { lat: 23.1825, lng: 75.7680, name: 'Senior Citizens Path' },
                        'family': { lat: 23.1815, lng: 75.7690, name: 'Family Path' },
                        'custom-railway': { lat: 23.1794, lng: 75.7849, name: 'Ujjain Junction Railway Station' },
                        'custom-bus': { lat: 23.1765, lng: 75.7880, name: 'Ujjain Bus Terminal' },
                        'custom-car': { lat: 23.1850, lng: 75.7650, name: 'Designated Parking Zone A' },
                      };
                      const route = routeCoords[selectedRoute];
                      if (route) {
                        getDirections(route.lat, route.lng, route.name);
                      } else {
                        getDirections(23.1815, 75.7682, 'Mahakaleshwar Temple');
                      }
                    }}
                    className="bg-orange-600 hover:bg-orange-700 text-white shadow-sm text-xs sm:text-sm"
                    data-testid="get-directions-btn"
                  >
                    <Navigation className="h-4 w-4 mr-1.5" />
                    {t.getDirections}
                  </Button>
                </div>

                <CardContent className="p-0 relative">
                  <Map
                    className="h-[440px] sm:h-[560px] rounded-b-lg"
                    crowdData={crowdData}
                    facilityData={facilityData}
                    ghatData={ghatData}
                    showHeatmap={true}
                    showPaths={true}
                    evacuationActive={evacuationActive}
                    selectedRoute={selectedRoute}
                    userLocation={userLocation}
                    center={mapCenter}
                    zoom={mapZoom}
                    onLocationClick={(location) => {
                      if (location.lat && location.lng) {
                        getDirections(location.lat, location.lng, location.name || 'Selected Location');
                      }
                    }}
                  />

                  {/* 3D View Toggle */}
                  <div className="absolute bottom-4 right-4 z-10">
                    <Button
                      size="sm"
                      variant="outline"
                      className="bg-white text-gray-900 border-gray-300 hover:bg-gray-50 shadow-lg text-xs sm:text-sm"
                      onClick={() => {
                        toast({
                          title: "🌍 Live Map View",
                          description: "Click any colored route, crowd circle, or marker on the map for details.",
                        });
                      }}
                      data-testid="3d-view-toggle"
                    >
                      <MapPin className="h-4 w-4 mr-1.5" />
                      Map Info
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Shipra Ghat Bathing Areas */}
      <section className="py-16 bg-gray-50">
        <div className="container mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">{t.bathingAreas}</h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto">Real-time crowd monitoring and facility information for all major bathing areas</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {shipraBathingZones.map((zone) => {
              const occupancyRate = (zone.currentOccupancy / zone.capacity) * 100;
              return (
                <Card key={zone.id} className="group hover:shadow-xl transition-all duration-300 bg-white text-gray-900 border border-gray-100 rounded-3xl overflow-hidden">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold text-gray-900">{zone.name}</h3>
                      <Badge variant={occupancyRate > 80 ? 'destructive' : occupancyRate > 60 ? 'secondary' : 'default'}>
                        {zone.crowdLevel}
                      </Badge>
                    </div>
                    <div className="space-y-2 text-sm text-gray-800">
                      <div className="flex justify-between">
                        <span className="text-gray-700">Capacity:</span>
                        <span className="font-medium text-gray-900">{zone.currentOccupancy}/{zone.capacity}</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full ${
                            occupancyRate > 80 ? 'bg-red-500' : 
                            occupancyRate > 60 ? 'bg-orange-500' : 'bg-green-500'
                          }`}
                          style={{ width: `${occupancyRate}%` }}
                        ></div>
                      </div>
                      <div className="text-gray-700"><strong className="text-gray-900">Timings:</strong> {zone.timings}</div>
                      <div className="border-t pt-2">
                        <strong className="text-gray-900">Facilities:</strong>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {zone.facilities.slice(0, 3).map((facility, idx) => (
                            <Badge key={idx} variant="outline" className="text-xs bg-white text-gray-700 border-gray-300">
                              {facility}
                            </Badge>
                          ))}
                          {zone.facilities.length > 3 && (
                            <Badge variant="outline" className="text-xs bg-white text-gray-700 border-gray-300">
                              +{zone.facilities.length - 3} more
                            </Badge>
                          )}
                        </div>
                      </div>
                      <Button
                        size="sm"
                        className="w-full mt-2 bg-orange-600 hover:bg-orange-700 text-white"
                        onClick={() => getDirections(zone.coords[0], zone.coords[1], zone.name)}
                        data-testid={`ghat-navigate-${zone.id}`}
                      >
                        <Navigation className="h-3 w-3 mr-1" />
                        {t.getDirections}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Safety and Emergency Information */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">{t.safetyTitle}</h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto">24/7 emergency assistance and safety support for your pilgrimage</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
            {/* Emergency Services */}
            <Card className="bg-white border border-gray-100 shadow-lg rounded-3xl overflow-hidden">
              <CardHeader className="pb-4">
                <CardTitle className="text-2xl font-bold flex items-center text-gray-900">
                  <Phone className="h-6 w-6 mr-3 text-red-600" />
                  Emergency Contacts
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 sm:px-6 pb-6">
                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  {emergencyServices.map((service, idx) => (
                    <Button
                      key={idx}
                      variant="outline"
                      size="sm"
                      className="h-auto whitespace-normal text-center flex flex-col items-center p-3 sm:p-5 border-orange-200 hover:bg-orange-50 hover:border-orange-300 bg-orange-50 text-gray-900 shadow-sm rounded-2xl"
                      onClick={() => makeEmergencyCall(service.name, service.number)}
                      data-testid={`emergency-${service.name.toLowerCase().replace(' ', '-')}`}
                    >
                      <div className="font-semibold text-orange-600 mb-1 text-xs sm:text-sm leading-tight">{service.name}</div>
                      <div className="text-xl sm:text-2xl font-bold text-gray-900">{service.number}</div>
                      <div className="text-xs text-orange-600 mt-1">Tap to call</div>
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Safety Points */}
            <Card className="bg-white border border-gray-100 shadow-lg rounded-3xl overflow-hidden">
              <CardHeader className="pb-4">
                <CardTitle className="text-2xl font-bold flex items-center text-gray-900">
                  <Heart className="h-6 w-6 mr-3 text-blue-600 flex-shrink-0" />
                  Safety Points
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 sm:px-6 pb-6">
                <div className="space-y-3">
                  {safetyPoints.map((point, idx) => (
                    <div key={idx} className="flex items-start justify-between gap-3 p-3 sm:p-4 border border-gray-200 rounded-2xl hover:bg-gray-50 transition-colors">
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-gray-900 text-sm sm:text-base">{point.name}</div>
                        {point.contact && (
                          <div className="text-xs sm:text-sm text-blue-600 mt-1">{point.contact}</div>
                        )}
                        {point.services && (
                          <div className="text-xs text-gray-600 mt-1">
                            {point.services.join(', ')}
                          </div>
                        )}
                      </div>
                      <Button
                        size="sm"
                        className="bg-orange-600 hover:bg-orange-700 text-white rounded-lg flex-shrink-0"
                        onClick={() => getDirections(point.coords[0], point.coords[1], point.name)}
                        data-testid={`safety-navigate-${idx}`}
                      >
                        <Navigation className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Safety Guidelines */}
          <Card className="rounded-3xl border border-gray-100 shadow-lg bg-gray-50 max-w-4xl mx-auto">
            <CardContent className="p-8">
              <h3 className="text-2xl font-bold text-gray-900 mb-6 flex items-center justify-center">
                <AlertTriangle className="h-6 w-6 mr-3 text-orange-600" />
                Important Safety Guidelines
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-base">
                <div>
                  <strong className="text-lg text-gray-900 block mb-3">During Your Visit:</strong>
                  <ul className="list-disc list-inside space-y-2 text-gray-700">
                    <li>Stay hydrated and carry water</li>
                    <li>Follow crowd management instructions</li>
                    <li>Keep emergency contacts handy</li>
                    <li>Stay with your group</li>
                  </ul>
                </div>
                <div>
                  <strong className="text-lg text-gray-900 block mb-3">In Case of Emergency:</strong>
                  <ul className="list-disc list-inside space-y-2 text-gray-700">
                    <li>Contact nearest security personnel</li>
                    <li>Use emergency exit routes</li>
                    <li>Call emergency services immediately</li>
                    <li>Follow evacuation procedures</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Map Legend & Quick Actions Section */}
      <section className="py-12 bg-gray-50">
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            <div className="lg:col-span-4">

              {/* Map Legend */}
              <Card className="mt-6 rounded-3xl border-0 shadow-xl bg-white">
                <CardHeader className="pb-4">
                  <CardTitle className="text-xl font-bold text-gray-900">Map Legend</CardTitle>
                </CardHeader>
                <CardContent className="px-6 pb-6">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-700">
                    {/* Crowd Density */}
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-red-600 rounded-full"></div>
                      <span>Very High Crowd</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-red-400 rounded-full"></div>
                      <span>High Crowd</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-orange-400 rounded-full"></div>
                      <span>Medium Crowd</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                      <span>Low Crowd</span>
                    </div>

                    {/* Facilities */}
                    <div className="flex items-center space-x-2">
                      <span>🚻</span>
                      <span>Toilets</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span>🏥</span>
                      <span>Medical Aid</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span>🛒</span>
                      <span>Shops</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span>🚪</span>
                      <span>Emergency Exits</span>
                    </div>

                    {/* Bathing Ghats */}
                    <div className="flex items-center space-x-2">
                      <span>🛁</span>
                      <span>Bathing Ghats</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3" style={{backgroundColor: "#FF6B35"}}></div>
                      <span>Male Route</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3" style={{backgroundColor: "#FFB74D"}}></div>
                      <span>Female Route</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3" style={{backgroundColor: "#4CAF50"}}></div>
                      <span>Senior Route</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3" style={{backgroundColor: "#9C27B0"}}></div>
                      <span>Family Route</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Real-time Information Grid Below Map */}
      <section className="py-16 bg-gray-50">
        <div className="container mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Live Information & Services</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">Real-time updates, emergency contacts, and essential facilities at your fingertips</p>
          </div>

          {/* Grid Layout - All Information in Rows and Columns */}
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">

            {/* Live Status */}
            <Card className="rounded-2xl border-0 shadow-lg bg-white">
              <CardHeader className="pb-4 px-6 pt-6">
                <CardTitle className="text-xl font-bold flex items-center text-gray-900">
                  <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse mr-3"></div>
                  Live Status
                </CardTitle>
              </CardHeader>
              <CardContent className="px-6 pb-6 space-y-3">
                {crowdData.slice(0, 3).map((point, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                    <div>
                      <div className="font-medium text-sm text-gray-900">{point.location}</div>
                      <div className="text-gray-600 text-xs">Wait: {point.waitTime}</div>
                    </div>
                    <Badge className={`${getCrowdColor(point.densityLevel)} text-white text-xs`}>
                      {point.crowdCount}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Bathing Ghats Status */}
            <Card className="rounded-2xl border-0 shadow-lg bg-white">
              <CardHeader className="pb-4 px-6 pt-6">
                <CardTitle className="text-xl font-bold flex items-center text-gray-900">
                  🛁 Bathing Ghats Status
                </CardTitle>
              </CardHeader>
              <CardContent className="px-6 pb-6 space-y-3">
                {ghatData.map((ghat, index) => {
                  const occupancyRate = (ghat.currentOccupancy / ghat.capacity) * 100;
                  let statusColor = "text-green-600";
                  if (occupancyRate > 80) statusColor = "text-red-600";
                  else if (occupancyRate > 60) statusColor = "text-orange-600";

                  return (
                    <div key={index} className="p-3 bg-gray-50 rounded-xl">
                      <div className="flex items-center justify-between mb-2">
                        <div className="font-medium text-sm text-gray-900">{ghat.name}</div>
                        <Badge variant="outline" className={`${statusColor} text-xs`}>
                          {occupancyRate.toFixed(0)}%
                        </Badge>
                      </div>
                      <div className="text-xs text-gray-600 mb-2">
                        {ghat.currentOccupancy}/{ghat.capacity} people
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                        <div 
                          className={`h-2 rounded-full ${
                            occupancyRate > 80 ? 'bg-red-500' : 
                            occupancyRate > 60 ? 'bg-orange-500' : 'bg-green-500'
                          }`}
                          style={{ width: `${occupancyRate}%` }}
                        />
                      </div>
                      <div className="text-xs text-gray-600">
                        Type: {ghat.type} • {ghat.facilities.slice(0, 2).join(', ')}
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Emergency Contacts */}
            <Card className="rounded-2xl border-0 shadow-lg bg-white">
              <CardHeader className="pb-4 px-6 pt-6">
                <CardTitle className="text-xl font-bold flex items-center text-gray-900">
                  <Phone className="h-5 w-5 mr-3 text-red-600" />
                  Emergency Contacts
                </CardTitle>
                <p className="text-sm text-gray-600 mt-2">24/7 immediate assistance available</p>
              </CardHeader>
              <CardContent className="px-4 sm:px-6 pb-6">
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  <Button 
                    variant="outline" 
                    className="h-auto whitespace-normal text-center flex flex-col items-center p-3 bg-white text-gray-900 border-blue-200 hover:bg-blue-50 hover:border-blue-300 rounded-xl"
                    onClick={() => makeEmergencyCall("Police", "100")}
                    data-testid="emergency-police"
                    disabled={isCallingEmergency === "Police"}
                  >
                    <div className="font-semibold text-blue-600 mb-1 text-xs sm:text-sm leading-tight">Police</div>
                    <div className="text-lg sm:text-xl font-bold text-gray-900">100</div>
                    <div className="text-xs text-gray-500 mt-1">
                      {isCallingEmergency === "Police" ? "Calling..." : "Tap to call"}
                    </div>
                  </Button>

                  <Button 
                    variant="outline" 
                    className="h-auto whitespace-normal text-center flex flex-col items-center p-3 bg-white text-gray-900 border-green-200 hover:bg-green-50 hover:border-green-300 rounded-xl"
                    onClick={() => makeEmergencyCall("Medical", "108")}
                    data-testid="emergency-medical"
                    disabled={isCallingEmergency === "Medical"}
                  >
                    <div className="font-semibold text-green-600 mb-1 text-xs sm:text-sm leading-tight">Medical Emergency</div>
                    <div className="text-lg sm:text-xl font-bold text-gray-900">108</div>
                    <div className="text-xs text-gray-500 mt-1">
                      {isCallingEmergency === "Medical" ? "Calling..." : "Tap to call"}
                    </div>
                  </Button>

                  <Button 
                    variant="outline" 
                    className="h-auto whitespace-normal text-center flex flex-col items-center p-3 bg-white text-gray-900 border-orange-200 hover:bg-orange-50 hover:border-orange-300 rounded-xl"
                    onClick={() => makeEmergencyCall("Fire Service", "101")}
                    data-testid="emergency-fire"
                    disabled={isCallingEmergency === "Fire Service"}
                  >
                    <div className="font-semibold text-orange-600 mb-1 text-xs sm:text-sm leading-tight">Fire Service</div>
                    <div className="text-lg sm:text-xl font-bold text-gray-900">101</div>
                    <div className="text-xs text-gray-500 mt-1">
                      {isCallingEmergency === "Fire Service" ? "Calling..." : "Tap to call"}
                    </div>
                  </Button>

                  <Button 
                    variant="outline" 
                    className="h-auto whitespace-normal text-center flex flex-col items-center p-3 bg-white text-gray-900 border-purple-200 hover:bg-purple-50 hover:border-purple-300 rounded-xl"
                    onClick={() => makeEmergencyCall("Tourist Helpline", "1363")}
                    data-testid="emergency-tourist"
                    disabled={isCallingEmergency === "Tourist Helpline"}
                  >
                    <div className="font-semibold text-purple-600 mb-1 text-xs sm:text-sm leading-tight">Tourist Helpline</div>
                    <div className="text-lg sm:text-xl font-bold text-gray-900">1363</div>
                    <div className="text-xs text-gray-500 mt-1">
                      {isCallingEmergency === "Tourist Helpline" ? "Calling..." : "Tap to call"}
                    </div>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Nearby Facilities */}
            <Card className="rounded-2xl border-0 shadow-lg bg-white">
              <CardHeader className="pb-4 px-6 pt-6">
                <CardTitle className="text-xl font-bold flex items-center text-gray-900">
                  <MapPin className="h-5 w-5 mr-3 text-blue-600" />
                  Nearby Facilities
                </CardTitle>
                <p className="text-sm text-gray-600 mt-2">Essential services within walking distance</p>
              </CardHeader>
              <CardContent className="px-6 pb-6">
                <div className="space-y-2">
                  {facilityData.slice(0, 5).map((facility, index) => {
                    const facilityColors = {
                      toilet: { icon: 'text-blue-600', button: 'border-blue-200 hover:bg-blue-50' },
                      medical: { icon: 'text-red-600', button: 'border-red-200 hover:bg-red-50' },
                      shop: { icon: 'text-green-600', button: 'border-green-200 hover:bg-green-50' },
                      food: { icon: 'text-orange-600', button: 'border-orange-200 hover:bg-orange-50' },
                      security: { icon: 'text-purple-600', button: 'border-purple-200 hover:bg-purple-50' },
                      emergency: { icon: 'text-red-600', button: 'border-red-200 hover:bg-red-50' },
                      arrival: { icon: 'text-gray-600', button: 'border-gray-200 hover:bg-gray-50' },
                      parking: { icon: 'text-yellow-600', button: 'border-yellow-200 hover:bg-yellow-50' }
                    };
                    const colors = facilityColors[facility.type as keyof typeof facilityColors] || facilityColors.shop;

                    return (
                      <div key={index} className={`flex items-center justify-between p-2 ${colors.button} border rounded-xl transition-colors`}>
                        <div className="flex items-center space-x-3">
                          <div className={`text-lg ${colors.icon}`}>{getFacilityIcon(facility.type)}</div>
                          <div>
                            <div className="font-medium text-sm text-gray-900">{facility.name}</div>
                            <div className="flex items-center space-x-2">
                              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                              <span className="text-xs text-gray-600">{facility.status}</span>
                              {facility.capacity && (
                                <span className="text-xs text-gray-500">• {facility.capacity}</span>
                              )}
                              {facility.services && (
                                <span className="text-xs text-gray-500">• {facility.services}</span>
                              )}
                              {facility.items && (
                                <span className="text-xs text-gray-500">• {facility.items}</span>
                              )}
                            </div>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0"
                          onClick={() => getDirections(
                            parseFloat(facility.latitude), 
                            parseFloat(facility.longitude), 
                            facility.name
                          )}
                          data-testid={`facility-navigate-${index}`}
                        >
                          <Navigation className="h-3 w-3" />
                        </Button>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 pt-4 border-t border-gray-200">
                  <Button 
                    variant="outline" 
                    className="w-full bg-white border border-blue-600 text-blue-600 hover:bg-blue-50 py-2 text-sm font-medium rounded-xl" 
                    onClick={() => {
                      document.getElementById("interactive-live-map")?.scrollIntoView({ behavior: "smooth", block: "start" });
                      toast({
                        title: "🗺️ Showing All Facilities",
                        description: "Check the interactive map above to see all available facilities with real-time status.",
                      });
                    }}
                    data-testid="view-all-facilities"
                  >
                    <MapPin className="h-4 w-4 mr-2" />
                    View All on Map
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card className="rounded-2xl border-0 shadow-lg bg-white">
              <CardHeader className="pb-4 px-6 pt-6">
                <CardTitle className="text-xl font-bold flex items-center text-gray-900">
                  <AlertTriangle className="h-5 w-5 mr-3 text-orange-600" />
                  Quick Actions
                </CardTitle>
                <p className="text-sm text-gray-600 mt-2">Report issues and request assistance</p>
              </CardHeader>
              <CardContent className="px-6 pb-6 space-y-3">
                <Button 
                  className="w-full bg-orange-600 text-white hover:bg-orange-700 py-3 text-sm font-semibold rounded-xl shadow-lg" 
                  data-testid="report-crowd"
                  onClick={handleReportCrowd}
                  disabled={reportCrowdMutation.isPending}
                >
                  {reportCrowdMutation.isPending ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 mr-2" />
                  )}
                  {reportCrowdMutation.isPending ? "Reporting..." : "Report Overcrowding"}
                </Button>
                <Button 
                  variant="outline" 
                  className="w-full bg-white border-2 border-orange-600 text-orange-600 hover:bg-orange-50 py-3 text-sm font-semibold rounded-xl" 
                  data-testid="request-help"
                  onClick={handleRequestAssistance}
                  disabled={requestAssistanceMutation.isPending}
                >
                  {requestAssistanceMutation.isPending ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <MapPin className="h-4 w-4 mr-2" />
                  )}
                  {requestAssistanceMutation.isPending ? "Requesting..." : "Request Assistance"}
                </Button>
              </CardContent>
            </Card>

          </div>
        </div>
      </section>
    </Layout>
  );
}
