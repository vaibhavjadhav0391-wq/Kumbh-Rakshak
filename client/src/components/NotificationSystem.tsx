import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bell, X, AlertTriangle, Info, CheckCircle, MapPin, Users, Calendar } from "lucide-react";
import { api, subscribeToWebSocket } from "@/lib/api";

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'urgent';
  timestamp: Date;
  isRead: boolean;
  location?: string;
  actionUrl?: string;
}

interface NotificationSystemProps {
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onUnreadCountChange?: (count: number) => void;
}

export function NotificationSystem({ isOpen = false, onOpenChange, onUnreadCountChange }: NotificationSystemProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const getReadIds = (): Set<string> => {
    try {
      return new Set(JSON.parse(localStorage.getItem("kumbh_read_notifications") || "[]"));
    } catch {
      return new Set();
    }
  };

  const mapAlertToNotification = (alert: any, readIds: Set<string>): Notification => {
    const type: Notification["type"] =
      alert.priority === "critical"
        ? "urgent"
        : alert.priority === "high"
          ? "warning"
          : alert.alertType === "route"
            ? "success"
            : "info";

    return {
      id: alert.id,
      title: alert.title,
      message: alert.message,
      type,
      timestamp: new Date(alert.createdAt || Date.now()),
      isRead: readIds.has(alert.id),
      location: alert.location || undefined,
      actionUrl: alert.alertType === "route" || alert.alertType === "crowd" ? "/map" : undefined,
    };
  };

  const loadNotificationsFromServer = async () => {
    try {
      const alerts = await api.getSafetyAlerts();
      if (!Array.isArray(alerts)) return;
      const readIds = getReadIds();
      const mapped = alerts
        .filter((a: any) => a.isActive)
        .map((a: any) => mapAlertToNotification(a, readIds));
      setNotifications(mapped);
    } catch (error) {
      console.error("Failed to load notifications:", error);
    }
  };

  useEffect(() => {
    loadNotificationsFromServer();

    const unsubscribeWs = subscribeToWebSocket((event) => {
      if (event.topic === "safety_alert" || event.topic === "emergency_alert") {
        loadNotificationsFromServer();
      }
    });

    return () => unsubscribeWs();
  }, []);

  useEffect(() => {
    const count = notifications.filter(n => !n.isRead).length;
    setUnreadCount(count);
    onUnreadCountChange?.(count);
  }, [notifications, onUnreadCountChange]);

  const markAsRead = (id: string) => {
    const readIds = getReadIds();
    readIds.add(id);
    localStorage.setItem("kumbh_read_notifications", JSON.stringify(Array.from(readIds)));
    setNotifications(prev =>
      prev.map(n => n.id === id ? { ...n, isRead: true } : n)
    );
  };

  const markAllAsRead = () => {
    const readIds = getReadIds();
    notifications.forEach(n => readIds.add(n.id));
    localStorage.setItem("kumbh_read_notifications", JSON.stringify(Array.from(readIds)));
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
  };

  const removeNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'warning': return <AlertTriangle className="h-4 w-4 text-orange-500" />;
      case 'urgent': return <AlertTriangle className="h-4 w-4 text-red-500" />;
      case 'success': return <CheckCircle className="h-4 w-4 text-green-500" />;
      default: return <Info className="h-4 w-4 text-blue-500" />;
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'warning': return 'bg-orange-50 border-orange-200';
      case 'urgent': return 'bg-red-50 border-red-200';
      case 'success': return 'bg-green-50 border-green-200';
      default: return 'bg-blue-50 border-blue-200';
    }
  };

  const formatTime = (timestamp: Date) => {
    const now = new Date();
    const diff = Math.floor((now.getTime() - timestamp.getTime()) / 1000);
    
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return timestamp.toLocaleDateString();
  };

  return (
    <>
      {/* Notification Panel - Positioned under header */}
      {isOpen && (
        <div className="fixed top-16 right-4 w-80 max-h-96 z-50">
          <Card className="shadow-2xl border-2">
            <div className="flex items-center justify-between p-4 border-b">
              <div className="flex items-center space-x-2">
                <Bell className="h-5 w-5 text-primary" />
                <h3 className="font-semibold">Notifications</h3>
                {unreadCount > 0 && (
                  <Badge variant="destructive" className="text-xs">
                    {unreadCount} new
                  </Badge>
                )}
              </div>
              <div className="flex items-center space-x-2">
                {unreadCount > 0 && (
                  <Button
                    onClick={markAllAsRead}
                    variant="ghost"
                    size="sm"
                    className="text-xs"
                  >
                    Mark all read
                  </Button>
                )}
                <Button
                  onClick={() => onOpenChange?.(false)}
                  variant="ghost"
                  size="sm"
                  className="p-1"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="max-h-80 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="p-6 text-center text-muted-foreground">
                  <Bell className="h-12 w-12 mx-auto mb-3 opacity-30" />
                  <p>No notifications yet</p>
                </div>
              ) : (
                notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`p-4 border-b last:border-b-0 ${getNotificationColor(notification.type)} ${
                      !notification.isRead ? 'border-l-4 border-l-primary' : ''
                    }`}
                  >
                    <div className="flex items-start space-x-3">
                      {getNotificationIcon(notification.type)}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between">
                          <h4 className={`text-sm font-medium ${!notification.isRead ? 'text-gray-900' : 'text-gray-700'}`}>
                            {notification.title}
                          </h4>
                          <Button
                            onClick={() => removeNotification(notification.id)}
                            variant="ghost"
                            size="sm"
                            className="p-1 h-6 w-6 opacity-50 hover:opacity-100"
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                        <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                          {notification.message}
                        </p>
                        <div className="flex items-center justify-between mt-2">
                          <div className="flex items-center space-x-2 text-xs text-gray-500">
                            <span>{formatTime(notification.timestamp)}</span>
                            {notification.location && (
                              <>
                                <span>•</span>
                                <MapPin className="h-3 w-3" />
                                <span>{notification.location}</span>
                              </>
                            )}
                          </div>
                          {!notification.isRead && (
                            <Button
                              onClick={() => markAsRead(notification.id)}
                              variant="ghost"
                              size="sm"
                              className="text-xs px-2 py-1 h-6"
                            >
                              Mark read
                            </Button>
                          )}
                        </div>
                        {notification.actionUrl && (
                          <Button
                            onClick={() => {
                              markAsRead(notification.id);
                              // Navigate to action URL
                            }}
                            variant="outline"
                            size="sm"
                            className="mt-2 text-xs px-3 py-1 h-7"
                          >
                            View Details
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      )}
    </>
  );
}