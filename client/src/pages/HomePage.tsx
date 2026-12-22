import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Map } from "@/components/ui/map";
import { Layout } from "@/components/Layout";
import { api, subscribeToWebSocket } from "@/lib/api";
import { Navigation, Shield, Leaf, Microchip, Phone, Search, AlertTriangle, Calendar, MapPin, QrCode, MessageSquare, Bell } from "lucide-react";
import { Link, useLocation } from "wouter";
import QRGenerator from "@/components/QRGenerator";
import { useAuth } from "@/contexts/AuthContext";
import kumbhHeroBg from "@assets/image.png";

interface Stats {
  liveVisitors: number;
  safetyAlerts: number;
  activeRoutes: number;
  languages: number;
}

interface SpiritualEvent {
  id: string;
  name: string;
  location: string;
  dateTime: any;
  isLive: boolean;
}

export default function HomePage() {
  const { user, userProfile } = useAuth();
  const [, setLocation] = useLocation();
  const [stats, setStats] = useState<Stats>({
    liveVisitors: 245786,
    safetyAlerts: 12,
    activeRoutes: 847,
    languages: 12,
  });
  const [spiritualEvents, setSpiritualEvents] = useState<SpiritualEvent[]>([]);
  const [crowdData, setCrowdData] = useState<any[]>([]);
  const [showQRModal, setShowQRModal] = useState(false);

  useEffect(() => {
    loadSpiritualEvents();
    loadCrowdData();
    loadRealTimeStats();

    const unsubscribeWs = subscribeToWebSocket((event) => {
      if (event.topic === "safety_alert" || event.topic === "emergency_alert") {
        loadRealTimeStats();
      } else if (event.topic === "spiritual_event_update") {
        loadSpiritualEvents();
      } else if (event.topic === "crowd_update") {
        loadCrowdData();
      }
    });

    return () => {
      unsubscribeWs();
    };
  }, []);

  const loadRealTimeStats = async () => {
    try {
      const [safetyData, dashboardStats] = await Promise.all([
        api.getSafetyAlerts(),
        api.getDashboardStats(),
      ]);
      const activeAlerts = Array.isArray(safetyData)
        ? safetyData.filter((alert: any) => alert.isActive).length
        : 0;

      setStats(prev => ({
        ...prev,
        liveVisitors: dashboardStats?.activePilgrims
          ? 245000 + dashboardStats.activePilgrims
          : prev.liveVisitors,
        safetyAlerts: activeAlerts,
      }));
    } catch (error) {
      console.error("Failed to load real-time stats:", error);
    }
  };

  const loadSpiritualEvents = async () => {
    try {
      const data = await api.getSpiritualEvents();
      if (Array.isArray(data) && data.length > 0) {
        setSpiritualEvents(
          data.slice(0, 3).map((event: any) => ({
            id: event.id,
            name: event.name,
            location: event.location,
            dateTime: { toDate: () => new Date(event.dateTime) },
            isLive: Boolean(event.isLive),
          })),
        );
      }
    } catch (error) {
      console.error("Failed to load spiritual events:", error);
    }
  };

  const loadCrowdData = async () => {
    try {
      const data = await api.getCrowdData();
      if (Array.isArray(data) && data.length > 0) {
        setCrowdData(data);
      }
    } catch (error) {
      console.error("Failed to load crowd data:", error);
    }
  };

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <Layout>
      {/* Hero Banner - Clean Design According to Specifications */}
      <section id="home" className="min-h-screen relative overflow-hidden bg-gradient-to-br from-orange-600 via-amber-500 to-red-600">
        {/* Thematic Kumbh Mela Background Image */}
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-40"
          style={{
            backgroundImage: `url(${kumbhHeroBg})`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-orange-900/40 via-transparent to-orange-900/60" />
        
        {/* Elderly Mode Toggle - Top Right Corner */}
        {/* <div className="absolute top-8 right-8 z-20 bg-white/20 backdrop-blur-sm rounded-full p-3 border border-white/30">
          <div className="flex items-center space-x-2 text-white">
            <span className="text-sm font-medium">Elderly Mode</span>
            <div className="w-12 h-6 bg-white/30 rounded-full relative cursor-pointer hover:bg-white/40 transition-colors">
              <div className="w-5 h-5 bg-white rounded-full absolute top-0.5 left-0.5 transition-transform shadow-md"></div>
            </div>
          </div>
        </div> */}

        {/* Center Content */}
        <div className="relative z-10 container mx-auto px-4 py-12 md:py-16 flex items-center justify-center min-h-[calc(100vh-5rem)] md:min-h-screen">
          <div className="text-center max-w-5xl">
            {/* Center Text (H1) */}
            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold text-white mb-6 md:mb-8 leading-tight drop-shadow-2xl">
              <span className="bg-gradient-to-r from-yellow-300 via-orange-200 to-yellow-100 bg-clip-text text-transparent">
                Kumbh Rakshak
              </span>
              <br />
              <span className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-medium text-white/95 mt-2 block">
                AI Powered Pilgrim Navigation & Safety
              </span>
            </h1>
            
            <p className="text-base sm:text-xl md:text-2xl text-white/90 mb-8 md:mb-12 max-w-4xl mx-auto leading-relaxed font-light">
              Experience the divine journey with intelligent navigation, real-time safety alerts, 
              and spiritual guidance at the world's largest religious gathering.
            </p>

            {/* CTA Button */}
            <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 justify-center items-center">
              {/* Explore Features */}
              <Button
                onClick={() => scrollToSection('features')}
                size="lg"
                className="bg-white text-orange-600 hover:bg-orange-50 hover:scale-105 px-7 py-4 sm:px-10 sm:py-5 text-base sm:text-xl font-semibold shadow-2xl border-0 transition-all duration-300"
              >
                <Navigation className="mr-2 sm:mr-3 h-5 w-5 sm:h-6 sm:w-6" />
                Explore Features
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Stats Section */}
      <section className="py-16 md:py-24 bg-gray-50">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="text-center mb-10 md:mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-3 md:mb-4">Live Statistics</h2>
            <p className="text-base sm:text-xl text-gray-600 max-w-3xl mx-auto">Real-time data from the Kumbh Rakshak ecosystem across the sacred grounds</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6 md:gap-8">
            <Card className="text-center p-4 sm:p-6 md:p-10 hover:shadow-2xl transition-all duration-300 hover:scale-105 bg-white border-0 rounded-2xl sm:rounded-3xl">
              <CardContent className="p-0">
                <div className="text-2xl sm:text-3xl md:text-4xl font-bold text-orange-600 mb-2 md:mb-4 break-words">{stats.liveVisitors.toLocaleString()}</div>
                <div className="text-xs sm:text-base md:text-lg text-gray-700 font-semibold leading-tight">Live Visitors</div>
              </CardContent>
            </Card>
            <Card className="text-center p-4 sm:p-6 md:p-10 hover:shadow-2xl transition-all duration-300 hover:scale-105 bg-white border-0 rounded-2xl sm:rounded-3xl">
              <CardContent className="p-0">
                <div className="text-2xl sm:text-3xl md:text-4xl font-bold text-red-600 mb-2 md:mb-4">{stats.safetyAlerts}</div>
                <div className="text-xs sm:text-base md:text-lg text-gray-700 font-semibold leading-tight">Safety Alerts</div>
              </CardContent>
            </Card>
            <Card className="text-center p-4 sm:p-6 md:p-10 hover:shadow-2xl transition-all duration-300 hover:scale-105 bg-white border-0 rounded-2xl sm:rounded-3xl">
              <CardContent className="p-0">
                <div className="text-2xl sm:text-3xl md:text-4xl font-bold text-green-600 mb-2 md:mb-4">{stats.activeRoutes}</div>
                <div className="text-xs sm:text-base md:text-lg text-gray-700 font-semibold leading-tight">Active Routes</div>
              </CardContent>
            </Card>
            <Card className="text-center p-4 sm:p-6 md:p-10 hover:shadow-2xl transition-all duration-300 hover:scale-105 bg-white border-0 rounded-2xl sm:rounded-3xl">
              <CardContent className="p-0">
                <div className="text-2xl sm:text-3xl md:text-4xl font-bold text-blue-600 mb-2 md:mb-4">{stats.languages}</div>
                <div className="text-xs sm:text-base md:text-lg text-gray-700 font-semibold leading-tight">Supported Languages</div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Interactive Map Section */}
      <section id="map" className="py-16 md:py-24 bg-white">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="text-center mb-10 md:mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-3 md:mb-4">Interactive Navigation</h2>
            <p className="text-base sm:text-xl text-gray-600 max-w-3xl mx-auto">Experience real-time crowd monitoring and AI-powered route optimization for the perfect pilgrimage journey</p>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 md:gap-12">
            <div className="lg:col-span-2">
              <Card className="bg-white rounded-3xl shadow-2xl overflow-hidden border-0 hover:shadow-3xl transition-all duration-300">
                <div className="bg-gradient-to-br from-blue-50 to-indigo-100 p-5 sm:p-8 md:p-12 min-h-[420px] md:h-[500px] flex items-center justify-center">
                  <div className="text-center w-full">
                    <MapPin className="h-14 w-14 sm:h-20 sm:w-20 text-blue-600 mx-auto mb-4 sm:mb-6" />
                    <h3 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-3 sm:mb-4">Ujjain Mahakal Lok Interactive Map</h3>
                    <p className="text-base sm:text-lg text-gray-600 mb-6 sm:mb-8 leading-relaxed">3D path visualization with real-time crowd density monitoring</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 md:gap-6">
                      <div className="bg-white p-4 md:p-6 rounded-2xl shadow-lg hover:shadow-xl transition-shadow">
                        <div className="font-bold text-blue-800 text-base sm:text-lg">Male Path</div>
                        <div className="text-blue-600 text-sm mt-1">45 min wait</div>
                      </div>
                      <div className="bg-white p-4 md:p-6 rounded-2xl shadow-lg hover:shadow-xl transition-shadow">
                        <div className="font-bold text-pink-800 text-base sm:text-lg">Female Path</div>
                        <div className="text-pink-600 text-sm mt-1">35 min wait</div>
                      </div>
                      <div className="bg-white p-4 md:p-6 rounded-2xl shadow-lg hover:shadow-xl transition-shadow">
                        <div className="font-bold text-green-800 text-base sm:text-lg">Senior Path</div>
                        <div className="text-green-600 text-sm mt-1">25 min wait</div>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
            <div className="space-y-8">
              <Card className="p-10 bg-white rounded-3xl shadow-2xl border-0 hover:shadow-3xl transition-all duration-300 group">
                <div className="text-center">
                  <div className="bg-orange-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:bg-orange-200 transition-colors">
                    <QrCode className="h-10 w-10 text-orange-600" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-800 mb-4">Generate My QR ID</h3>
                  <p className="text-gray-600 mb-6 text-lg leading-relaxed">Get your unique pilgrim identification for easy access and enhanced safety</p>
                  <Button 
                    onClick={() => user ? setShowQRModal(true) : setLocation('/login')}
                    className="w-full bg-orange-600 hover:bg-orange-700 text-white py-4 text-lg font-semibold rounded-2xl shadow-lg"
                  >
                    {user ? 'Generate QR Code' : 'Login to Generate QR'}
                  </Button>
                </div>
              </Card>
              
              <Card className="p-10 bg-white rounded-3xl shadow-2xl border-0 hover:shadow-3xl transition-all duration-300 group">
                <div className="text-center">
                  <div className="bg-blue-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:bg-blue-200 transition-colors">
                    <Navigation className="h-10 w-10 text-blue-600" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-800 mb-4">Route Planner</h3>
                  <p className="text-gray-600 mb-6 text-lg leading-relaxed">AI-powered personalized navigation system with real-time optimization</p>
                  <Link href="/map">
                    <Button variant="outline" className="w-full border-2 border-blue-600 text-white hover:bg-blue-50 py-4 text-lg font-semibold rounded-2xl shadow-lg">
                      Plan My Route
                    </Button>
                  </Link>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Lost & Found Section */}
      <section id="lost-found" className="py-24 bg-gray-50">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Lost & Found Service</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">Digital registry for missing persons and items with real-time updates and AI-powered matching system</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 max-w-5xl mx-auto">
            <Card className="p-12 text-center hover:shadow-2xl transition-all duration-300 hover:scale-105 bg-white border-0 rounded-3xl group">
              <div className="bg-red-100 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-8 group-hover:bg-red-200 transition-colors">
                <Search className="h-12 w-12 text-red-600" />
              </div>
              <h3 className="text-3xl font-bold text-gray-800 mb-6">Search Found Items</h3>
              <p className="text-lg text-gray-600 mb-8 leading-relaxed">Search our comprehensive database of found items and persons with advanced filters and real-time updates</p>
              <Link href="/lost-found">
                <Button className="w-full bg-red-600 hover:bg-red-700 text-white py-4 text-lg font-semibold rounded-2xl shadow-lg">
                  Search Database
                </Button>
              </Link>
            </Card>
            <Card className="p-12 text-center hover:shadow-2xl transition-all duration-300 hover:scale-105 bg-white border-0 rounded-3xl group">
              <div className="bg-orange-100 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-8 group-hover:bg-orange-200 transition-colors">
                <AlertTriangle className="h-12 w-12 text-orange-600" />
              </div>
              <h3 className="text-3xl font-bold text-gray-800 mb-6">Report Missing</h3>
              <p className="text-lg text-gray-600 mb-8 leading-relaxed">Report missing persons or items immediately with detailed information, photos, and GPS location</p>
              <Link href="/lost-found">
                <Button className="w-full bg-orange-600 hover:bg-orange-700 text-white py-4 text-lg font-semibold rounded-2xl shadow-lg">
                  Report Missing
                </Button>
              </Link>
            </Card>
          </div>
        </div>
      </section>

      {/* Spiritual Engagement Section */}
      <section id="spiritual" className="py-24 bg-white">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Spiritual Engagement</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">Live streaming of sacred ceremonies and comprehensive spiritual event management for your divine journey</p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <Card className="bg-white rounded-3xl shadow-2xl overflow-hidden border-0 hover:shadow-3xl transition-all duration-300 group">
              <div className="bg-gradient-to-br from-purple-100 to-indigo-100 p-12">
                <div className="text-center mb-8">
                  <div className="w-full h-80 bg-white rounded-2xl flex items-center justify-center mb-8 shadow-lg group-hover:shadow-xl transition-shadow">
                    <div className="text-center">
                      <div className="text-8xl mb-6">📺</div>
                      <div className="text-purple-800 font-bold text-2xl">Live Stream</div>
                      <div className="text-purple-600 text-lg mt-2">Mahakal Bhasma Aarti</div>
                      <div className="bg-red-500 text-white text-sm px-4 py-2 rounded-full mt-4 inline-block animate-pulse">• LIVE NOW</div>
                    </div>
                  </div>
                  <Link href="/spiritual">
                    <Button className="w-full bg-purple-600 hover:bg-purple-700 text-white py-4 text-lg font-semibold rounded-2xl shadow-lg">
                      Watch Live Stream
                    </Button>
                  </Link>
                </div>
              </div>
            </Card>
            <div className="space-y-6">
              <Card className="bg-white p-10 rounded-3xl shadow-2xl border-0">
                <h3 className="text-3xl font-bold text-gray-800 mb-8">Upcoming Rituals & Events</h3>
                <div className="space-y-6">
                  {spiritualEvents.map((event, index) => (
                    <Card key={event.id} className="p-4 sm:p-6 border-l-4 border-l-orange-500 hover:shadow-lg transition-all duration-300 bg-orange-50 border-0 rounded-2xl">
                      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-2">
                            <h4 className="font-bold text-gray-800 text-base sm:text-lg">{event.name}</h4>
                            {event.isLive && (
                              <span className="bg-red-500 text-white text-xs px-3 py-1 rounded-full animate-pulse font-semibold">LIVE</span>
                            )}
                          </div>
                          <p className="text-gray-700 text-sm sm:text-base font-medium">{event.location}</p>
                          <p className="text-gray-600 text-xs sm:text-sm mt-1">
                            {event.dateTime.toDate().toLocaleDateString()} at {event.dateTime.toDate().toLocaleTimeString()}
                          </p>
                        </div>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="border-2 border-orange-500 bg-white text-orange-600 hover:bg-orange-500 hover:text-white transition-colors px-4 py-2 rounded-2xl font-medium self-start sm:self-center flex-shrink-0"
                          onClick={() => {
                            window.location.href = '/spiritual';
                          }}
                        >
                          <Bell className="h-4 w-4 mr-2" />
                          Set Reminder
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Four Pillars Section */}
      <section id="features" className="py-24 bg-gray-50">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Four Pillars of Kumbh Rakshak</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">Comprehensive AI-powered solutions designed for the ultimate pilgrimage experience with cutting-edge technology</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <Card className="p-10 text-center hover:shadow-2xl transition-all duration-300 hover:scale-105 bg-white border-0 rounded-3xl group">
              <div className="bg-blue-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:bg-blue-200 transition-colors">
                <Navigation className="h-10 w-10 text-blue-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-800 mb-4">Navigation</h3>
              <p className="text-gray-600 text-base leading-relaxed">AI-powered route optimization with real-time crowd analysis and personalized path recommendations for safe navigation</p>
            </Card>
            <Card className="p-10 text-center hover:shadow-2xl transition-all duration-300 hover:scale-105 bg-white border-0 rounded-3xl group">
              <div className="bg-green-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:bg-green-200 transition-colors">
                <Shield className="h-10 w-10 text-green-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-800 mb-4">Safety</h3>
              <p className="text-gray-600 text-base leading-relaxed">24/7 emergency response system, real-time safety alerts, and comprehensive monitoring for pilgrim protection</p>
            </Card>
            <Card className="p-10 text-center hover:shadow-2xl transition-all duration-300 hover:scale-105 bg-white border-0 rounded-3xl group">
              <div className="bg-emerald-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:bg-emerald-200 transition-colors">
                <Leaf className="h-10 w-10 text-emerald-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-800 mb-4">Sanitation</h3>
              <p className="text-gray-600 text-base leading-relaxed">Smart cleanliness monitoring, facility tracking, and hygiene maintenance across all pilgrimage areas</p>
            </Card>
            <Card className="p-10 text-center hover:shadow-2xl transition-all duration-300 hover:scale-105 bg-white border-0 rounded-3xl group">
              <div className="bg-purple-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:bg-purple-200 transition-colors">
                <Microchip className="h-10 w-10 text-purple-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-800 mb-4">Digital Ecosystem</h3>
              <p className="text-gray-600 text-base leading-relaxed">Integrated digital services, smart connectivity, and seamless technology integration for modern pilgrimage</p>
            </Card>
          </div>
        </div>
      </section>

      {/* QR Code Generation Modal */}
      <Dialog open={showQRModal} onOpenChange={setShowQRModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Generate Your Kumbh Rakshak QR Code</DialogTitle>
          </DialogHeader>
          {user && userProfile && (
            <QRGenerator
              userProfile={{
                uid: userProfile.uid,
                name: userProfile.name,
                email: userProfile.email,
                phone: userProfile.phone || undefined,
                qrId: userProfile.qrId || "",
                emergencyContact: userProfile.emergencyContact || undefined,
                age: userProfile.age ?? undefined,
                bloodGroup: userProfile.bloodGroup || undefined,
                guardianContact: userProfile.guardianContact || undefined,
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </Layout>
  );
}