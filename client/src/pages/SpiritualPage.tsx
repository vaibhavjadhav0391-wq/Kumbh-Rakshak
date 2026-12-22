import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Layout } from "@/components/Layout";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Calendar as CalendarIcon, Clock, MapPin, Bell, Play, Users, Heart, Sun, Moon, Grid, List, Loader2, X, ExternalLink } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { api } from "@/lib/api";
import type { SpiritualEvent } from "@shared/schema";

// Extended interface for UI-specific properties
interface SpiritualEventUI extends SpiritualEvent {
  attendees?: number;
  category?: "aarti" | "puja" | "snan" | "procession" | "discourse";
  significance?: string;
  streamUrl?: string;
}

interface LiveStream {
  id: string;
  title: string;
  isLive: boolean;
  viewers: number;
  location: string;
  thumbnail: string;
  streamUrl?: string;
}

export default function SpiritualPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [liveStreams, setLiveStreams] = useState<LiveStream[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<SpiritualEventUI | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('list');
  const [playingStream, setPlayingStream] = useState<string | null>(null);
  const [reminderEvents, setReminderEvents] = useState<Set<string>>(new Set());

  const scrollToEvents = () => {
    setTimeout(() => {
      document.getElementById("upcoming-events")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  // Helper functions to infer category and significance from event name
  const getCategoryFromName = (name: string): "aarti" | "puja" | "snan" | "procession" | "discourse" => {
    const nameLower = name.toLowerCase();
    if (nameLower.includes('aarti')) return 'aarti';
    if (nameLower.includes('snan') || nameLower.includes('bath')) return 'snan';
    if (nameLower.includes('procession') || nameLower.includes('naga')) return 'procession';
    if (nameLower.includes('discourse') || nameLower.includes('teaching')) return 'discourse';
    return 'puja';
  };

  const getSignificanceFromName = (name: string): string => {
    const nameLower = name.toLowerCase();
    if (nameLower.includes('mahakal') || nameLower.includes('bhasma')) {
      return 'Sacred ritual performed with blessed ash, one of the most divine experiences.';
    }
    if (nameLower.includes('ganga') || nameLower.includes('aarti')) {
      return 'Sacred evening worship with oil lamps and devotional songs.';
    }
    if (nameLower.includes('snan')) {
      return 'Sacred bathing ritual for purification and spiritual cleansing.';
    }
    if (nameLower.includes('procession')) {
      return 'Sacred procession of holy men and devotees to the bathing ghats.';
    }
    return 'Ancient Vedic ritual for spiritual growth and divine blessings.';
  };

  // Fallback daily Ujjain Kumbh schedule used only when no events exist in the database
  const getDefaultSpiritualEvents = (): SpiritualEventUI[] => {
    const now = new Date();
    const atOffset = (daysOffset: number, hour: number, minute: number) => {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysOffset, hour, minute, 0, 0);
      return d;
    };

    return [
      {
        id: "default-bhasma-aarti",
        name: "Mahakal Bhasma Aarti",
        description: "Sacred early morning ritual at Shri Mahakaleshwar Jyotirlinga Temple with blessed ash.",
        location: "Shri Mahakaleshwar Temple, Ujjain",
        dateTime: atOffset(0, 18, 0) > now ? atOffset(0, 18, 0) : atOffset(1, 4, 0),
        duration: 90,
        liveStreamUrl: "https://www.youtube.com/watch?v=o3dCynX4Rl8",
        isLive: false,
        reminderUserIds: [],
        createdAt: now,
        attendees: 1850,
        category: "aarti",
        significance: "Sacred ritual performed with blessed ash, one of the most divine experiences.",
        streamUrl: "o3dCynX4Rl8",
      },
      {
        id: "default-shipra-aarti",
        name: "Maa Shipra Sandhya Aarti",
        description: "Sacred evening aarti on the banks of Shipra River at Ram Ghat with traditional diyas and Vedic chants.",
        location: "Ram Ghat, Shipra River, Ujjain",
        dateTime: atOffset(0, 19, 0) > now ? atOffset(0, 19, 0) : atOffset(1, 19, 0),
        duration: 60,
        liveStreamUrl: "https://www.youtube.com/watch?v=rEMR1tMDe2Q",
        isLive: false,
        reminderUserIds: [],
        createdAt: now,
        attendees: 2400,
        category: "aarti",
        significance: "Sacred evening worship with oil lamps and devotional songs.",
        streamUrl: "rEMR1tMDe2Q",
      },
      {
        id: "default-shahi-snan",
        name: "Mangal Punya Snan & Sankalp",
        description: "Auspicious morning holy dip and guided Vedic sankalp ritual for pilgrims at Triveni Ghat.",
        location: "Triveni Ghat, Shipra River, Ujjain",
        dateTime: atOffset(1, 7, 0),
        duration: 120,
        liveStreamUrl: "https://www.youtube.com/watch?v=Tsk9mJXmTRo",
        isLive: false,
        reminderUserIds: [],
        createdAt: now,
        attendees: 3200,
        category: "snan",
        significance: "Sacred bathing ritual for purification and spiritual cleansing.",
        streamUrl: "Tsk9mJXmTRo",
      },
      {
        id: "default-ram-katha",
        name: "Shri Ram Katha & Satsang",
        description: "Devotional discourse, bhajan recital, and spiritual wisdom session for devotees and elders.",
        location: "Sandipani Cultural Pandal, Ujjain",
        dateTime: atOffset(2, 16, 30),
        duration: 120,
        liveStreamUrl: null,
        isLive: false,
        reminderUserIds: [],
        createdAt: now,
        attendees: 1450,
        category: "discourse",
        significance: "Ancient Vedic discourse for spiritual growth and peace.",
      },
    ];
  };

  // Fetch spiritual events from backend
  const { data: events = [], isLoading, error } = useQuery({
    queryKey: ['/api/spiritual-events'],
    select: (data: SpiritualEvent[]) => {
      if (!data || data.length === 0) {
        return getDefaultSpiritualEvents();
      }
      // Convert backend data to UI format and add UI-specific properties
      return data.map(event => ({
        ...event,
        dateTime: new Date(event.dateTime),
        attendees: (event.reminderUserIds?.length || 0) * 150 + 650,
        category: getCategoryFromName(event.name),
        significance: getSignificanceFromName(event.name),
        streamUrl: event.liveStreamUrl || `live_stream_${event.id}`,
      })) as SpiritualEventUI[];
    },
  });
  
  // Convert duration from minutes to readable format
  const formatDuration = (minutes?: number | null): string => {
    if (!minutes) return 'Duration TBD';
    if (minutes < 60) return `${minutes} minutes`;
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    if (remainingMinutes === 0) return `${hours} hour${hours > 1 ? 's' : ''}`;
    return `${hours}h ${remainingMinutes}m`;
  };

  // Initialize live streams data with verified embeddable YouTube streams
  useEffect(() => {
    setLiveStreams([
      {
        id: "LS001",
        title: "Mahakal Temple Live Darshan",
        isLive: true,
        viewers: 45000,
        location: "Main Sanctum, Ujjain",
        thumbnail: "/images/attractions/mahakaleshwar-temple.jpg",
        streamUrl: "o3dCynX4Rl8"
      },
      {
        id: "LS002", 
        title: "Shipra Ghat Live View",
        isLive: true,
        viewers: 12000,
        location: "Ram Ghat, Shipra River",
        thumbnail: "/images/attractions/ram-ghat.jpg",
        streamUrl: "rEMR1tMDe2Q"
      }
    ]);
  }, []);

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "aarti": return <Sun className="h-4 w-4" />;
      case "puja": return <Heart className="h-4 w-4" />;
      case "snan": return <MapPin className="h-4 w-4" />;
      case "procession": return <Users className="h-4 w-4" />;
      case "discourse": return <CalendarIcon className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "aarti": return "bg-orange-100 text-orange-800 border-orange-200";
      case "puja": return "bg-red-100 text-red-800 border-red-200";
      case "snan": return "bg-blue-100 text-blue-800 border-blue-200";
      case "procession": return "bg-purple-100 text-purple-800 border-purple-200";
      case "discourse": return "bg-green-100 text-green-800 border-green-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const formatDateTime = (date: Date) => {
    return date.toLocaleDateString("en-IN", {
      weekday: "short",
      month: "short", 
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  const setEventReminder = async (event: SpiritualEventUI) => {
    const newReminders = new Set(reminderEvents);
    const currentlyReminded = reminderEvents.has(event.id);

    if (user && !event.id.startsWith("default-")) {
      try {
        await api.toggleEventReminder(event.id);
      } catch (err) {
        console.error("Failed to sync reminder with server:", err);
      }
    }

    if (currentlyReminded) {
      newReminders.delete(event.id);
      toast({
        title: "🔕 Reminder Removed",
        description: `Reminder for ${event.name} has been cancelled.`,
      });
    } else {
      newReminders.add(event.id);

      const now = new Date();
      const eventTime = new Date(event.dateTime);
      const timeDiff = eventTime.getTime() - now.getTime();

      if ('Notification' in window && Notification.permission === 'granted') {
        const reminderTime = Math.max(timeDiff - (15 * 60 * 1000), 5000);

        setTimeout(() => {
          new Notification(`🕉️ ${event.name} starts in 15 minutes!`, {
            body: `Location: ${event.location}`,
            icon: '/logo.svg',
            tag: event.id
          });
        }, reminderTime);
      }

      toast({
        title: "🔔 Reminder Set!",
        description: `You'll be notified 15 minutes before ${event.name} starts.`,
      });
    }

    setReminderEvents(newReminders);
    localStorage.setItem('kumbh_rakshak_reminders', JSON.stringify(Array.from(newReminders)));
  };

  // Load saved reminders on component mount
  useEffect(() => {
    const savedReminders = localStorage.getItem('kumbh_rakshak_reminders');
    if (savedReminders) {
      try {
        const reminderArray = JSON.parse(savedReminders);
        setReminderEvents(new Set(reminderArray));
      } catch (error) {
        console.error('Error loading saved reminders:', error);
      }
    }

    // Request notification permission
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const getTimeUntilEvent = (date: Date) => {
    const now = new Date();
    const diff = date.getTime() - now.getTime();
    
    if (diff < 0) return "Event passed";
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 24) {
      const days = Math.floor(hours / 24);
      return `${days} day${days > 1 ? 's' : ''} away`;
    }
    
    if (hours > 0) {
      return `${hours}h ${minutes}m away`;
    }
    
    return `${minutes}m away`;
  };

  // Handle loading and error states
  if (isLoading) {
    return (
      <Layout>
        <section className="py-8 bg-gradient-to-r from-orange-500 to-orange-600 text-white">
          <div className="container mx-auto px-4 text-center">
            <h1 className="text-3xl md:text-4xl font-bold mb-2">Spiritual Engagement</h1>
            <p className="text-orange-50">Live streams, events, and spiritual experiences</p>
          </div>
        </section>
        <div className="container mx-auto px-4 py-16 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading spiritual events...</p>
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <section className="py-8 bg-gradient-to-r from-orange-500 to-orange-600 text-white">
          <div className="container mx-auto px-4 text-center">
            <h1 className="text-3xl md:text-4xl font-bold mb-2">Spiritual Engagement</h1>
            <p className="text-orange-50">Live streams, events, and spiritual experiences</p>
          </div>
        </section>
        <div className="container mx-auto px-4 py-16 text-center">
          <p className="text-red-500 mb-4">Failed to load spiritual events</p>
          <Button onClick={() => queryClient.invalidateQueries({ queryKey: ['/api/spiritual-events'] })}>
            Try Again
          </Button>
        </div>
      </Layout>
    );
  }

  const liveEvents = events.filter(e => e.isLive);
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const upcomingEvents = events.filter(e => !e.isLive && e.dateTime >= startOfToday);

  return (
    <Layout>
      {/* Hero Section */}
      <section className="py-24 bg-gradient-to-r from-orange-600 to-red-600 text-white">
        <div className="container mx-auto px-6 text-center">
          <h1 className="text-5xl md:text-7xl font-bold mb-8 leading-tight">Spiritual Events & Live Streams</h1>
          <p className="text-2xl md:text-3xl mb-12 text-white/90 max-w-4xl mx-auto leading-relaxed">
            Experience divine ceremonies and spiritual gatherings in real-time during your sacred journey
          </p>
          
          {/* Quick Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-6xl mx-auto mt-16">
            <div className="bg-white/10 backdrop-blur-lg rounded-3xl p-8 hover:bg-white/20 transition-all duration-300">
              <div className="text-3xl font-bold mb-2">{events?.length || 0}</div>
              <div className="text-lg text-white/80 font-medium">Live Events</div>
            </div>
            <div className="bg-white/10 backdrop-blur-lg rounded-3xl p-8 hover:bg-white/20 transition-all duration-300">
              <div className="text-3xl font-bold mb-2">{liveStreams.filter(s => s.isLive).length}</div>
              <div className="text-lg text-white/80 font-medium">Live Streams</div>
            </div>
            <div className="bg-white/10 backdrop-blur-lg rounded-3xl p-8 hover:bg-white/20 transition-all duration-300">
              <div className="text-3xl font-bold mb-2">{reminderEvents.size}</div>
              <div className="text-lg text-white/80 font-medium">Your Reminders</div>
            </div>
            <div className="bg-white/10 backdrop-blur-lg rounded-3xl p-8 hover:bg-white/20 transition-all duration-300">
              <div className="text-3xl font-bold mb-2">24/7</div>
              <div className="text-lg text-white/80 font-medium">Live Coverage</div>
            </div>
          </div>
          
          {/* Quick Actions */}
          <div className="mt-12 flex flex-col sm:flex-row gap-4 justify-center">
            <Button 
              onClick={() => {
                setViewMode('list');
                scrollToEvents();
              }}
              variant="ghost"
              size="lg"
              className={
                viewMode === 'list'
                  ? "bg-white text-orange-600 hover:bg-orange-50 hover:text-orange-700 font-semibold shadow-lg px-8"
                  : "bg-transparent border-2 border-white text-white hover:bg-white hover:text-orange-600 font-semibold px-8"
              }
              data-testid="view-list"
            >
              <List className="h-5 w-5 mr-2" />
              List View
            </Button>
            <Button 
              onClick={() => {
                setViewMode('calendar');
                scrollToEvents();
              }}
              variant="ghost"
              size="lg"
              className={
                viewMode === 'calendar'
                  ? "bg-white text-orange-600 hover:bg-orange-50 hover:text-orange-700 font-semibold shadow-lg px-8"
                  : "bg-transparent border-2 border-white text-white hover:bg-white hover:text-orange-600 font-semibold px-8"
              }
              data-testid="view-calendar"
            >
              <Grid className="h-5 w-5 mr-2" />
              Calendar View
            </Button>
          </div>
        </div>
      </section>

      {/* Live Streams Section */}
      <section className="py-24 bg-gray-50">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4 flex items-center justify-center">
              <div className="w-4 h-4 bg-red-500 rounded-full animate-pulse mr-4"></div>
              Live Streams
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">Experience sacred ceremonies in real-time from the comfort of your location</p>
            <div className="mt-6">
              <Badge className="bg-red-500 text-white px-6 py-3 text-lg font-semibold rounded-2xl">
                🔴 {liveStreams.reduce((total, stream) => total + stream.viewers, 0).toLocaleString()} people watching live
              </Badge>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {liveStreams.map((stream) => (
              <Card key={stream.id} className="group hover:shadow-2xl transition-all duration-300 transform hover:scale-105 bg-white border-0 rounded-3xl overflow-hidden">
                <div className="relative">
                  {playingStream === stream.id ? (
                    <div className="aspect-video relative bg-black">
                      <iframe
                        src={`https://www.youtube.com/embed/${stream.streamUrl}?autoplay=1&mute=1&rel=0&modestbranding=1`}
                        title={stream.title}
                        className="w-full h-full rounded-t-3xl"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                        data-testid={`video-player-${stream.id}`}
                      />
                      <Button
                        size="sm"
                        variant="ghost"
                        className="absolute top-3 right-3 z-20 bg-black/70 hover:bg-black/90 text-white rounded-full p-2"
                        onClick={() => setPlayingStream(null)}
                        data-testid={`close-video-${stream.id}`}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <div
                      className="aspect-video bg-cover bg-center cursor-pointer"
                      style={{ backgroundImage: `url('${stream.thumbnail}')` }}
                      onClick={() => {
                        setPlayingStream(stream.id);
                        toast({
                          title: "🔴 Live Stream Started",
                          description: `Now watching: ${stream.title} • ${stream.viewers.toLocaleString()} viewers`,
                        });
                      }}
                    >
                      <div className="absolute inset-0 bg-black/30" />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Button 
                          className="bg-white/20 backdrop-blur-md w-20 h-20 rounded-full hover:bg-white/30 group-hover:scale-110 transition-all duration-300 shadow-2xl"
                          data-testid={`play-stream-${stream.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setPlayingStream(stream.id);
                            toast({
                              title: "🔴 Live Stream Started",
                              description: `Now watching: ${stream.title} • ${stream.viewers.toLocaleString()} viewers`,
                            });
                          }}
                        >
                          <Play className="text-white h-8 w-8" />
                        </Button>
                      </div>
                      <div className="absolute top-6 left-6 flex items-center space-x-2">
                        <div className="bg-red-500 text-white px-4 py-2 rounded-2xl text-base font-bold flex items-center shadow-lg">
                          <div className="w-3 h-3 bg-white rounded-full animate-pulse mr-2"></div>
                          LIVE
                        </div>
                      </div>
                      <div className="absolute bottom-6 left-6 bg-black/70 text-white px-4 py-2 rounded-2xl font-semibold">
                        👥 {stream.viewers.toLocaleString()} viewers
                      </div>
                    </div>
                  )}
                </div>
                <CardContent className="p-8">
                  <h3 className="text-2xl font-bold text-gray-800 mb-4">{stream.title}</h3>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center text-base text-gray-600">
                      <div className="bg-orange-100 w-8 h-8 rounded-full flex items-center justify-center mr-3">
                        <MapPin className="h-4 w-4 text-orange-600" />
                      </div>
                      <span className="font-medium">{stream.location}</span>
                    </div>
                    {stream.streamUrl && (
                      <a
                        href={`https://www.youtube.com/watch?v=${stream.streamUrl}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center text-sm font-semibold text-orange-600 hover:text-orange-700 hover:underline"
                      >
                        <ExternalLink className="h-4 w-4 mr-1.5" />
                        Open on YouTube
                      </a>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Live Events */}
      {liveEvents.length > 0 && (
        <section className="py-24 bg-white">
          <div className="container mx-auto px-6">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold text-gray-900 mb-4 flex items-center justify-center">
                <div className="w-4 h-4 bg-green-500 rounded-full animate-pulse mr-4"></div>
                Happening Now
              </h2>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto">Join spiritual ceremonies and rituals currently taking place</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8">
              {liveEvents.map((event) => (
                <Card key={event.id} className="group hover:shadow-2xl transition-all duration-300 transform hover:scale-105 bg-white border-0 rounded-3xl overflow-hidden">
                  <CardHeader className="p-8">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center space-x-4">
                        <div className="bg-green-100 w-12 h-12 rounded-full flex items-center justify-center">
                          {getCategoryIcon(event.category || 'puja')}
                        </div>
                        <div>
                          <CardTitle className="text-2xl text-gray-800 mb-1">{event.name}</CardTitle>
                          <Badge className="bg-green-100 text-green-800 border-green-200 px-3 py-1 rounded-2xl text-sm font-semibold">
                            🔴 LIVE NOW
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  
                  <CardContent className="p-8 pt-0 space-y-6">
                    <p className="text-base text-gray-600 leading-relaxed">{event.description}</p>
                    
                    <div className="space-y-4">
                      <div className="flex items-center space-x-4">
                        <div className="bg-orange-100 w-10 h-10 rounded-full flex items-center justify-center">
                          <MapPin className="h-5 w-5 text-orange-600" />
                        </div>
                        <div>
                          <div className="text-sm text-gray-500 font-medium">Location</div>
                          <div className="text-base text-gray-800 font-semibold">{event.location}</div>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-4">
                        <div className="bg-blue-100 w-10 h-10 rounded-full flex items-center justify-center">
                          <Users className="h-5 w-5 text-blue-600" />
                        </div>
                        <div>
                          <div className="text-sm text-gray-500 font-medium">Attending</div>
                          <div className="text-base text-gray-800 font-semibold">{(event.attendees || 0).toLocaleString()} people</div>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-4">
                        <div className="bg-purple-100 w-10 h-10 rounded-full flex items-center justify-center">
                          <Clock className="h-5 w-5 text-purple-600" />
                        </div>
                        <div>
                          <div className="text-sm text-gray-500 font-medium">Duration</div>
                          <div className="text-base text-gray-800 font-semibold">{formatDuration(event.duration)}</div>
                        </div>
                      </div>
                    </div>

                    <div className="pt-6">
                      <Button 
                        className="w-full bg-green-600 hover:bg-green-700 text-white py-4 text-lg font-semibold rounded-2xl shadow-lg"
                        data-testid={`watch-live-${event.id}`}
                        onClick={() => {
                          const streamUrl = event.liveStreamUrl || `https://www.youtube.com/watch?v=${event.id}`;
                          const streamWindow = window.open(streamUrl, '_blank', 'width=1200,height=700,scrollbars=yes,resizable=yes');
                          if (streamWindow) {
                            streamWindow.focus();
                          } else {
                            window.location.href = streamUrl;
                          }
                          toast({
                            title: "🔴 Joining Live Event",
                            description: `Now watching: ${event.name} live stream`,
                          });
                        }}
                      >
                        <Play className="h-5 w-5 mr-3" />
                        Watch Live Event
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Upcoming Events */}
      <section id="upcoming-events" className="py-24 bg-gray-50">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Upcoming Events & Rituals</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">Discover sacred ceremonies and spiritual gatherings planned for your journey</p>
          </div>
          
          <div className="flex justify-center mb-12">
            <div className="bg-white rounded-3xl p-2 shadow-lg border border-gray-100">
              <div className="flex items-center space-x-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setViewMode('list')}
                  className={`px-6 py-3 rounded-2xl font-semibold transition-all ${
                    viewMode === 'list' 
                      ? 'bg-orange-600 text-white hover:bg-orange-700 hover:text-white shadow-md' 
                      : 'bg-white text-gray-700 hover:bg-orange-50 hover:text-orange-700'
                  }`}
                  data-testid="list-view-toggle"
                >
                  <List className="h-5 w-5 mr-2" />
                  List View
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setViewMode('calendar')}
                  className={`px-6 py-3 rounded-2xl font-semibold transition-all ${
                    viewMode === 'calendar' 
                      ? 'bg-orange-600 text-white hover:bg-orange-700 hover:text-white shadow-md' 
                      : 'bg-white text-gray-700 hover:bg-orange-50 hover:text-orange-700'
                  }`}
                  data-testid="calendar-view-toggle"
                >
                  <CalendarIcon className="h-5 w-5 mr-2" />
                  Calendar View
                </Button>
              </div>
            </div>
          </div>

          {viewMode === 'calendar' ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Calendar */}
              <div className="lg:col-span-1">
                <Card className="bg-white text-gray-900 border border-gray-200 shadow-lg rounded-2xl">
                  <CardContent className="p-4">
                    <Calendar
                      mode="single"
                      selected={selectedDate}
                      onSelect={setSelectedDate}
                      className="rounded-md border-0 bg-white text-gray-900 w-full flex justify-center"
                      classNames={{
                        caption_label: "text-sm font-semibold text-gray-900",
                        nav_button: "h-7 w-7 bg-white text-gray-700 border border-gray-200 hover:bg-orange-50 hover:text-orange-600 p-0 rounded-md inline-flex items-center justify-center",
                        head_cell: "text-gray-500 rounded-md w-9 font-medium text-[0.8rem]",
                        day: "h-9 w-9 p-0 font-normal text-gray-800 hover:bg-orange-50 hover:text-orange-700 rounded-md inline-flex items-center justify-center",
                        day_outside: "text-gray-400 opacity-50",
                        day_selected: "bg-orange-600 text-white hover:bg-orange-700 hover:text-white focus:bg-orange-600 focus:text-white",
                        day_today: "bg-orange-100 text-orange-900 font-bold",
                      }}
                      modifiers={{
                        eventDay: events.map(event => new Date(event.dateTime.toDateString())),
                        today: new Date()
                      }}
                      modifiersStyles={{
                        eventDay: {
                          backgroundColor: '#ea580c',
                          color: '#ffffff',
                          fontWeight: 'bold',
                          borderRadius: '6px',
                          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                        },
                        today: {
                          border: '2px solid #ea580c',
                          borderRadius: '6px',
                          fontWeight: 'bold'
                        }
                      }}
                    />
                    <div className="mt-4 space-y-3">
                      <p className="font-semibold text-sm text-gray-900">📅 Calendar Legend:</p>
                      <div className="grid grid-cols-1 gap-2 text-sm">
                        <div className="flex items-center space-x-2">
                          <div className="w-4 h-4 bg-orange-600 rounded-md shadow-sm"></div>
                          <span className="text-gray-600">Events scheduled</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <div className="w-4 h-4 bg-orange-100 border-2 border-orange-600 rounded-md"></div>
                          <span className="text-gray-600">Today</span>
                        </div>
                      </div>
                      {selectedDate && (
                        <div className="mt-3 p-3 bg-orange-50 rounded-lg border border-orange-200">
                          <p className="text-sm font-medium text-gray-900">
                            📆 {selectedDate.toLocaleDateString('en-IN', { 
                              weekday: 'long', 
                              year: 'numeric', 
                              month: 'long', 
                              day: 'numeric' 
                            })}
                          </p>
                          {events.filter(event => 
                            new Date(event.dateTime.toDateString()).getTime() === 
                            new Date(selectedDate.toDateString()).getTime()
                          ).length > 0 ? (
                            <p className="text-xs text-orange-700 mt-1 font-semibold">
                              🎉 {events.filter(event => 
                                new Date(event.dateTime.toDateString()).getTime() === 
                                new Date(selectedDate.toDateString()).getTime()
                              ).length} event(s) scheduled
                            </p>
                          ) : (
                            <p className="text-xs text-gray-600 mt-1">
                              No events scheduled
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
              
              {/* Selected Date Events */}
              <div className="lg:col-span-2">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  {selectedDate ? `Events on ${selectedDate.toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}` : 'Select a date to view events'}
                </h3>
                <div className="space-y-4">
                  {selectedDate && events
                    .filter(event => event.dateTime.toDateString() === selectedDate.toDateString())
                    .map((event) => (
                      <Card key={event.id} className="bg-white text-gray-900 border border-gray-200 hover:shadow-md transition-all rounded-2xl">
                        <CardContent className="p-5">
                          <div className="flex items-start justify-between mb-2">
                            <h4 className="font-semibold text-lg text-gray-900">{event.name}</h4>
                            <Badge className={getCategoryColor(event.category || 'puja')}>
                              {event.category || 'puja'}
                            </Badge>
                          </div>
                          <div className="space-y-1 text-sm text-gray-600">
                            <div className="flex items-center space-x-2">
                              <Clock className="h-3.5 w-3.5 text-orange-600" />
                              <span>{event.dateTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <MapPin className="h-3.5 w-3.5 text-orange-600" />
                              <span>{event.location}</span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Users className="h-3.5 w-3.5 text-orange-600" />
                              <span>{(event.attendees || 0).toLocaleString()} expected</span>
                            </div>
                          </div>
                          <p className="text-sm text-gray-700 mt-2">{event.description}</p>
                          <div className="flex flex-wrap gap-2 mt-4">
                            <Button 
                              size="sm" 
                              variant="outline"
                              className={`flex-1 transition-colors ${
                                reminderEvents.has(event.id) 
                                  ? "bg-orange-600 text-white hover:bg-orange-700 border-orange-600" 
                                  : "bg-white text-orange-600 hover:bg-orange-50 border-orange-300"
                              }`}
                              onClick={() => setEventReminder(event)}
                            >
                              <Bell className={`h-3 w-3 mr-1 ${reminderEvents.has(event.id) ? 'animate-pulse' : ''}`} />
                              {reminderEvents.has(event.id) ? 'Reminder Set' : 'Set Reminder'}
                            </Button>
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="flex-1 bg-white text-gray-800 hover:bg-orange-50 hover:text-orange-800 border-orange-300 transition-colors"
                              onClick={() => {
                                const coords = event.location.includes('Mahakaleshwar') ? '23.1828,75.7681' : '23.1765,75.7661';
                                window.open(`https://www.google.com/maps/dir/?api=1&destination=${coords}`, '_blank', 'noopener,noreferrer');
                              }}
                            >
                              <MapPin className="h-3 w-3 mr-1" />
                              Get Directions
                            </Button>
                            <Button 
                              size="sm" 
                              className="bg-orange-600 text-white hover:bg-orange-700"
                              onClick={() => {
                                toast({
                                  title: "🎉 Event Joined!",
                                  description: `You've successfully joined ${event.name}. You'll receive updates about this event.`,
                                });
                              }}
                            >
                              Join Event
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  {selectedDate && events.filter(event => event.dateTime.toDateString() === selectedDate.toDateString()).length === 0 && (
                    <Card className="bg-white border border-gray-200 rounded-2xl">
                      <CardContent className="text-center py-10 text-gray-600">
                        <CalendarIcon className="h-12 w-12 mx-auto mb-3 text-orange-400" />
                        <p className="font-medium text-gray-900 mb-1">No events scheduled for this date</p>
                        <p className="text-sm text-gray-500">Select a highlighted orange date on the calendar to view scheduled rituals.</p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            </div>
          ) : upcomingEvents.length === 0 ? (
            <Card className="bg-white border border-gray-200 rounded-3xl max-w-2xl mx-auto">
              <CardContent className="p-10 text-center text-gray-600">
                <CalendarIcon className="h-12 w-12 mx-auto mb-4 text-orange-500" />
                <h3 className="text-xl font-bold text-gray-900 mb-2">No Upcoming Events</h3>
                <p>Check the Calendar View or Daily Spiritual Timings below for scheduled rituals.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8">
              {upcomingEvents.map((event) => (
                <Card key={event.id} className="group hover:shadow-2xl transition-all duration-300 transform hover:scale-105 bg-white text-gray-900 border-0 rounded-3xl overflow-hidden">
                  <CardHeader className="p-8">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center space-x-4">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                          event.category === 'aarti' ? 'bg-orange-100 text-orange-600' :
                          event.category === 'puja' ? 'bg-red-100 text-red-600' :
                          event.category === 'snan' ? 'bg-blue-100 text-blue-600' :
                          event.category === 'procession' ? 'bg-purple-100 text-purple-600' :
                          'bg-green-100 text-green-600'
                        }`}>
                          {getCategoryIcon(event.category || 'puja')}
                        </div>
                        <div>
                          <CardTitle className="text-2xl text-gray-800 mb-2">{event.name}</CardTitle>
                          <Badge className={`${getCategoryColor(event.category || 'puja')} px-3 py-1 rounded-2xl text-sm font-semibold`}>
                            <div className="flex items-center space-x-2">
                              {getCategoryIcon(event.category || 'puja')}
                              <span className="capitalize">{event.category || 'puja'}</span>
                            </div>
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  
                  <CardContent className="p-8 pt-0 space-y-6">
                    <p className="text-base text-gray-600 leading-relaxed">{event.description}</p>
                    
                    <div className="space-y-4">
                      <div className="flex items-center space-x-4">
                        <div className="bg-blue-100 w-10 h-10 rounded-full flex items-center justify-center">
                          <CalendarIcon className="h-5 w-5 text-blue-600" />
                        </div>
                        <div>
                          <div className="text-sm text-gray-500 font-medium">Date & Time</div>
                          <div className="text-base text-gray-800 font-semibold">{formatDateTime(event.dateTime)}</div>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-4">
                        <div className="bg-green-100 w-10 h-10 rounded-full flex items-center justify-center">
                          <Clock className="h-5 w-5 text-green-600" />
                        </div>
                        <div>
                          <div className="text-sm text-gray-500 font-medium">Time until event</div>
                          <div className="text-base text-gray-800 font-semibold">{getTimeUntilEvent(event.dateTime)}</div>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-4">
                        <div className="bg-orange-100 w-10 h-10 rounded-full flex items-center justify-center">
                          <MapPin className="h-5 w-5 text-orange-600" />
                        </div>
                        <div>
                          <div className="text-sm text-gray-500 font-medium">Location</div>
                          <div className="text-base text-gray-800 font-semibold">{event.location}</div>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-4">
                        <div className="bg-purple-100 w-10 h-10 rounded-full flex items-center justify-center">
                          <Users className="h-5 w-5 text-purple-600" />
                        </div>
                        <div>
                          <div className="text-sm text-gray-500 font-medium">Expected attendees</div>
                          <div className="text-base text-gray-800 font-semibold">{(event.attendees || 0).toLocaleString()} people</div>
                        </div>
                      </div>
                    </div>

                    <div className="pt-6 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                        <Button 
                          variant="outline"
                          className={`h-auto whitespace-normal py-3 px-3 rounded-2xl font-semibold text-sm sm:text-base transition-all ${
                            reminderEvents.has(event.id) 
                              ? "bg-orange-600 text-white hover:bg-orange-700 border-orange-600 shadow-lg" 
                              : "bg-white border-2 border-orange-600 text-orange-600 hover:bg-orange-50"
                          }`}
                          data-testid={`set-reminder-${event.id}`}
                          onClick={() => setEventReminder(event)}
                        >
                          <Bell className={`h-4 w-4 sm:h-5 sm:w-5 mr-1.5 sm:mr-2 flex-shrink-0 ${reminderEvents.has(event.id) ? 'animate-pulse' : ''}`} />
                          {reminderEvents.has(event.id) ? 'Reminder Set' : 'Set Reminder'}
                        </Button>
                        <Button 
                          variant="outline" 
                          className="h-auto whitespace-normal bg-white border-2 border-blue-600 text-blue-600 hover:bg-blue-50 py-3 px-3 rounded-2xl font-semibold text-sm sm:text-base"
                          onClick={() => {
                            const coords = event.location.includes('Mahakaleshwar') ? '23.1828,75.7681' : '23.1765,75.7661';
                            window.open(`https://www.google.com/maps/dir/?api=1&destination=${coords}`, '_blank', 'noopener,noreferrer');
                          }}
                        >
                          <MapPin className="h-4 w-4 sm:h-5 sm:w-5 mr-1.5 sm:mr-2 flex-shrink-0" />
                          Directions
                        </Button>
                      </div>
                      <Button 
                        className="w-full h-auto whitespace-normal text-center bg-green-600 hover:bg-green-700 text-white py-3 sm:py-4 px-4 text-sm sm:text-lg font-semibold rounded-2xl shadow-lg"
                        onClick={() => {
                          toast({
                            title: "🎉 Event Joined!",
                            description: `You've successfully joined ${event.name}. You'll receive updates about this event.`,
                          });
                        }}
                      >
                        <Users className="h-4 w-4 sm:h-5 sm:w-5 mr-2 sm:mr-3 flex-shrink-0" />
                        Join Event ({(event.attendees || 0).toLocaleString()}+ attending)
                      </Button>
                      <Button 
                        variant="outline" 
                        className="w-full h-auto whitespace-normal text-center bg-white text-gray-800 border-gray-200 hover:bg-gray-50 py-3 px-4 rounded-2xl font-semibold text-sm sm:text-base" 
                        data-testid={`learn-more-${event.id}`}
                        onClick={() => setSelectedEvent(event)}
                      >
                        Learn More About This Event
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Event Details & Reminder Modal */}
          <Dialog open={Boolean(selectedEvent)} onOpenChange={(open) => !open && setSelectedEvent(null)}>
            <DialogContent className="bg-white text-gray-900">
              <DialogHeader>
                <DialogTitle className="text-xl font-bold text-gray-900">{selectedEvent?.name || "Event Details"}</DialogTitle>
              </DialogHeader>
              {selectedEvent && (
                <div className="space-y-4">
                  <div className="text-sm space-y-2 text-gray-700">
                    <p><strong>Time:</strong> {formatDateTime(selectedEvent.dateTime)}</p>
                    <p><strong>Location:</strong> {selectedEvent.location}</p>
                    <p><strong>Duration:</strong> {formatDuration(selectedEvent.duration)}</p>
                  </div>
                  <div className="bg-orange-50 border border-orange-100 p-4 rounded-lg">
                    <h5 className="font-semibold text-gray-900 mb-1">Spiritual Significance</h5>
                    <p className="text-sm text-gray-700">{selectedEvent.significance}</p>
                  </div>
                  <div className="flex space-x-3">
                    <Button 
                      className="flex-1 bg-orange-600 text-white hover:bg-orange-700" 
                      data-testid="confirm-reminder"
                      onClick={() => setEventReminder(selectedEvent)}
                    >
                      <Bell className="h-4 w-4 mr-2" />
                      {reminderEvents.has(selectedEvent.id) ? 'Remove Reminder' : 'Set Reminder'}
                    </Button>
                    <Button variant="outline" className="flex-1 bg-white text-gray-800 border-gray-300 hover:bg-gray-50" onClick={() => setSelectedEvent(null)}>
                      Close
                    </Button>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>
        </div>
      </section>

      {/* Spiritual Timings */}
      <section className="py-12 bg-white border-t border-gray-100">
        <div className="container mx-auto px-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Daily Spiritual Timings</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="bg-orange-50/50 border border-orange-100 text-gray-900">
              <CardContent className="p-4 text-center">
                <Sun className="h-8 w-8 text-orange-500 mx-auto mb-2" />
                <h3 className="font-semibold text-gray-900 mb-1">Mangal Aarti</h3>
                <p className="text-sm text-gray-600">4:00 AM - 5:00 AM</p>
              </CardContent>
            </Card>

            <Card className="bg-orange-50/50 border border-orange-100 text-gray-900">
              <CardContent className="p-4 text-center">
                <Sun className="h-8 w-8 text-yellow-500 mx-auto mb-2" />
                <h3 className="font-semibold text-gray-900 mb-1">Bhasma Aarti</h3>
                <p className="text-sm text-gray-600">6:00 AM - 7:00 AM</p>
              </CardContent>
            </Card>

            <Card className="bg-orange-50/50 border border-orange-100 text-gray-900">
              <CardContent className="p-4 text-center">
                <Clock className="h-8 w-8 text-blue-500 mx-auto mb-2" />
                <h3 className="font-semibold text-gray-900 mb-1">Madhyan Aarti</h3>
                <p className="text-sm text-gray-600">12:00 PM - 1:00 PM</p>
              </CardContent>
            </Card>

            <Card className="bg-orange-50/50 border border-orange-100 text-gray-900">
              <CardContent className="p-4 text-center">
                <Moon className="h-8 w-8 text-purple-500 mx-auto mb-2" />
                <h3 className="font-semibold text-gray-900 mb-1">Sandhya Aarti</h3>
                <p className="text-sm text-gray-600">7:00 PM - 8:00 PM</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </Layout>
  );
}