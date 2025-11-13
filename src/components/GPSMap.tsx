import React, { useEffect, useMemo, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { Card } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Button } from './ui/button';
import { MapPin, Navigation, Battery, Clock, Compass, Search } from 'lucide-react';
import { useRealtimeLocations, type UserLocation } from '@/hooks/useRealtimeLocations';

interface GPSMapProps {
  apiKey?: string;
}

type RoleFilter = 'all' | 'driver' | 'representative';

const getEnvToken = () => {
  const token = import.meta.env?.VITE_MAPBOX_PUBLIC_TOKEN;
  return typeof token === 'string' ? token : '';
};

const formatRelativeTime = (timestamp: string) => {
  const now = Date.now();
  const date = new Date(timestamp).getTime();
  const diffMs = now - date;
  const diffMinutes = Math.round(diffMs / (1000 * 60));

  if (diffMinutes < 1) return 'now';
  if (diffMinutes === 1) return '1 minute ago';
  if (diffMinutes < 60) return `${diffMinutes} minutes ago`;

  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours === 1) return '1 hour ago';
  if (diffHours < 24) return `${diffHours} hours ago`;

  const diffDays = Math.round(diffHours / 24);
  return diffDays === 1 ? '1 day ago' : `${diffDays} days ago`;
};

const getRoleLabel = (role?: string) => {
  if (role === 'driver') return 'Driver';
  if (role === 'representative') return 'Representative';
  return 'Unknown';
};

const GPSMap: React.FC<GPSMapProps> = ({ apiKey: initialApiKey }) => {
  const storedToken = typeof window !== 'undefined' ? localStorage.getItem('mapboxPublicToken') : null;
  const defaultToken = initialApiKey || storedToken || getEnvToken();

  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markers = useRef<Map<string, mapboxgl.Marker>>(new Map());
  const [apiKey, setApiKey] = useState(defaultToken);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [mapReady, setMapReady] = useState(false);
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);

  const { locations, loading } = useRealtimeLocations();

  const filteredLocations = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();
    return locations.filter((location) => {
      const primaryRole = location.user_roles?.[0]?.role;
      if (roleFilter !== 'all' && primaryRole !== roleFilter) return false;

      if (!normalizedSearch) return true;

      const name = location.profiles?.full_name?.toLowerCase() ?? '';
      const phone = location.profiles?.phone?.toLowerCase() ?? '';
      return name.includes(normalizedSearch) || phone.includes(normalizedSearch);
    });
  }, [locations, roleFilter, searchTerm]);

  useEffect(() => {
    if (!mapContainer.current || !apiKey || map.current) return;

    try {
      mapboxgl.accessToken = apiKey;

      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: 'mapbox://styles/mapbox/streets-v12',
        center: [31.2357, 30.0444],
        zoom: 10,
        pitch: 45,
      });

      map.current.addControl(
        new mapboxgl.NavigationControl({
          visualizePitch: true,
        }),
        'top-right',
      );

      map.current.addControl(
        new mapboxgl.GeolocateControl({
          positionOptions: {
            enableHighAccuracy: true,
          },
          trackUserLocation: true,
          showUserHeading: true,
        }),
        'top-right',
      );

      map.current.on('load', () => {
        setMapReady(true);
        setMapError(null);
      });

      map.current.on('error', (event) => {
        console.error('Map error:', event);
        setMapError('تعذر تحميل الخريطة. تأكد من صحة مفتاح Mapbox.');
      });
    } catch (error) {
      console.error('Error initializing map:', error);
      setMapError('حدث خطأ أثناء تهيئة الخريطة.');
    }

    return () => {
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
    };
  }, [apiKey]);

  useEffect(() => {
    if (!map.current || !mapReady || loading) return;

    const allowedUserIds = new Set(filteredLocations.map((loc) => loc.user_id));

    markers.current.forEach((marker, userId) => {
      if (!allowedUserIds.has(userId)) {
        marker.remove();
        markers.current.delete(userId);
      }
    });

    filteredLocations.forEach((location) => {
      const role = location.user_roles?.[0]?.role;
      const isDriver = role === 'driver';
      const isRepresentative = role === 'representative';
      if (!isDriver && !isRepresentative) return;

      const color = isDriver ? '#10b981' : '#3b82f6';
      const icon = isDriver ? '🚗' : '👤';

      const popupContent = `
        <div class="p-2 min-w-[200px]">
          <div class="flex items-center gap-2 mb-2">
            <span class="text-2xl">${icon}</span>
            <div>
              <p class="font-semibold text-sm">${location.profiles?.full_name || 'Unknown'}</p>
              <p class="text-xs text-muted-foreground capitalize">${getRoleLabel(role).toLowerCase()}</p>
            </div>
          </div>
          <div class="space-y-1 text-xs">
            ${
              location.speed
                ? `<p class="flex items-center gap-1"><span>⚡</span> ${Math.round(location.speed)} km/h</p>`
                : ''
            }
            ${
              location.battery_level !== null && location.battery_level !== undefined
                ? `<p class="flex items-center gap-1"><span>🔋</span> ${location.battery_level}%</p>`
                : ''
            }
            ${
              location.accuracy
                ? `<p class="flex items-center gap-1"><span>📍</span> ±${Math.round(location.accuracy)}m</p>`
                : ''
            }
            <p class="text-muted-foreground mt-1">${new Date(location.recorded_at).toLocaleTimeString()}</p>
          </div>
        </div>
      `;

      const popup = new mapboxgl.Popup({ offset: 25 }).setHTML(popupContent);

      let marker = markers.current.get(location.user_id);

      if (marker) {
        marker.setLngLat([location.longitude, location.latitude]);
        marker.setPopup(popup);
      } else {
        const el = document.createElement('div');
        el.className = 'gps-marker';
        el.style.cssText = `
          width: 40px;
          height: 40px;
          border-radius: 50%;
          background-color: ${color};
          border: 3px solid white;
          box-shadow: 0 3px 12px rgba(0,0,0,0.25);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 20px;
          cursor: pointer;
          transition: transform 0.2s, box-shadow 0.2s;
        `;
        el.innerHTML = icon;

        el.addEventListener('click', () => {
          setSelectedUserId(location.user_id);
        });

        marker = new mapboxgl.Marker({ element: el })
          .setLngLat([location.longitude, location.latitude])
          .setPopup(popup)
          .addTo(map.current!);

        markers.current.set(location.user_id, marker);
      }
    });

    if (filteredLocations.length > 0) {
      const bounds = new mapboxgl.LngLatBounds();
      filteredLocations.forEach((loc) => {
        bounds.extend([loc.longitude, loc.latitude]);
      });

      if (!bounds.isEmpty()) {
        map.current?.fitBounds(bounds, {
          padding: 80,
          maxZoom: 15,
          duration: 1000,
        });
      }
    }
  }, [filteredLocations, mapReady, loading]);

  useEffect(() => {
    markers.current.forEach((marker, userId) => {
      const element = marker.getElement();
      if (userId === selectedUserId) {
        element.style.transform = 'scale(1.2)';
        element.style.boxShadow = '0 0 0 4px rgba(16, 185, 129, 0.35)';
      } else {
        element.style.transform = 'scale(1)';
        element.style.boxShadow = '0 3px 12px rgba(0,0,0,0.25)';
      }
    });

    if (!map.current || !selectedUserId) return;
    const selectedLocation =
      filteredLocations.find((loc) => loc.user_id === selectedUserId) ||
      locations.find((loc) => loc.user_id === selectedUserId);

    if (selectedLocation) {
      map.current.flyTo({
        center: [selectedLocation.longitude, selectedLocation.latitude],
        zoom: 14,
        speed: 0.8,
      });

      const marker = markers.current.get(selectedUserId);
      const popup = marker?.getPopup();
      if (popup && map.current && !popup.isOpen()) {
        popup.addTo(map.current);
      }
    }
  }, [selectedUserId, filteredLocations, locations]);

  useEffect(() => {
    if (filteredLocations.length === 0) {
      setSelectedUserId(null);
    } else if (selectedUserId && !filteredLocations.some((loc) => loc.user_id === selectedUserId)) {
      setSelectedUserId(filteredLocations[0].user_id);
    } else if (!selectedUserId && filteredLocations.length > 0) {
      setSelectedUserId(filteredLocations[0].user_id);
    }
  }, [filteredLocations, selectedUserId]);

  const handleSetApiKey = () => {
    if (apiKeyInput.trim()) {
      setApiKey(apiKeyInput.trim());
      localStorage.setItem('mapboxPublicToken', apiKeyInput.trim());
    }
  };

  const handleClearApiKey = () => {
    setApiKey('');
    localStorage.removeItem('mapboxPublicToken');
  };

  const renderLocationList = (location: UserLocation) => {
    const role = location.user_roles?.[0]?.role;
    const speed = location.speed ? `${Math.round(location.speed)} km/h` : null;
    const battery =
      location.battery_level !== null && location.battery_level !== undefined
        ? `${location.battery_level}%`
        : null;

    return (
      <button
        key={location.user_id}
        onClick={() => setSelectedUserId(location.user_id)}
        className={`w-full text-left rounded-lg border px-3 py-2 transition-colors ${
          selectedUserId === location.user_id
            ? 'border-green-400 bg-green-50'
            : 'border-transparent hover:border-gray-200 hover:bg-gray-50'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-semibold text-sm">
              {location.profiles?.full_name || 'مستخدم غير معروف'}
            </p>
            <p className="text-xs text-muted-foreground">
              {getRoleLabel(role)} · {formatRelativeTime(location.recorded_at)}
            </p>
          </div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Compass className="w-3 h-3" />
            {location.heading ? `${Math.round(location.heading)}°` : '—'}
          </div>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          {speed && (
            <span className="inline-flex items-center gap-1">
              <Navigation className="w-3 h-3 text-green-600" />
              {speed}
            </span>
          )}
          {battery && (
            <span className="inline-flex items-center gap-1">
              <Battery className="w-3 h-3 text-yellow-500" />
              {battery}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3 h-3 text-blue-500" />
            {new Date(location.recorded_at).toLocaleTimeString()}
          </span>
        </div>
      </button>
    );
  };

  if (!apiKey) {
    return (
      <Card className="p-6 max-w-md mx-auto mt-8">
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-orange-600">
            <MapPin className="w-5 h-5" />
            <h3 className="font-semibold">Mapbox API Key Required</h3>
          </div>
          <p className="text-sm text-muted-foreground">
            To use GPS tracking, please enter your Mapbox public token. You can get one from{' '}
            <a
              href="https://mapbox.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              mapbox.com
            </a>
          </p>
          <div className="space-y-2">
            <Label htmlFor="mapbox-key">Mapbox Public Token</Label>
            <Input
              id="mapbox-key"
              type="text"
              placeholder="pk.eyJ1..."
              value={apiKeyInput}
              onChange={(event) => setApiKeyInput(event.target.value)}
            />
          </div>
          <Button onClick={handleSetApiKey} className="w-full">
            Start Tracking
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="relative w-full h-full">
      <div ref={mapContainer} className="absolute inset-0 rounded-lg shadow-lg" />

      <div className="absolute top-4 left-4 space-y-2 z-10">
        <Card className="p-3 bg-background/95 backdrop-blur-sm">
          <div className="flex items-center gap-2 text-sm">
            <Navigation className="w-4 h-4 text-green-600" />
            <span className="font-semibold">
              {locations.filter((l) => l.user_roles?.[0]?.role === 'driver').length} Drivers
            </span>
          </div>
        </Card>
        <Card className="p-3 bg-background/95 backdrop-blur-sm">
          <div className="flex items-center gap-2 text-sm">
            <MapPin className="w-4 h-4 text-blue-600" />
            <span className="font-semibold">
              {locations.filter((l) => l.user_roles?.[0]?.role === 'representative').length}{' '}
              Representatives
            </span>
          </div>
        </Card>
      </div>

      <div className="absolute top-4 right-4 z-10 w-72 space-y-3">
        <Card className="p-4 bg-background/95 backdrop-blur">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-muted-foreground" />
              <Input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="ابحث بالاسم أو الهاتف..."
                className="h-9"
              />
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              {(['all', 'driver', 'representative'] as RoleFilter[]).map((role) => (
                <button
                  key={role}
                  onClick={() => setRoleFilter(role)}
                  className={`rounded-md border px-2 py-1 capitalize transition-colors ${
                    roleFilter === role
                      ? 'border-green-500 bg-green-50 text-green-700'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  {role === 'all' ? 'الكل' : getRoleLabel(role)}
                </button>
              ))}
            </div>
            <div className="border-t pt-3 max-h-64 overflow-y-auto space-y-2">
              {filteredLocations.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center">
                  لا توجد نقاط مطابقة لمرشحاتك الحالية.
                </p>
              ) : (
                filteredLocations.map(renderLocationList)
              )}
            </div>
          </div>
        </Card>

        <Card className="p-3 bg-background/95 backdrop-blur-sm">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="font-medium">Live Tracking</span>
            </div>
            <button
              onClick={handleClearApiKey}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              إعادة ضبط المفتاح
            </button>
          </div>
        </Card>
      </div>

      {loading && (
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-10">
          <Card className="p-3 bg-background/95 backdrop-blur-sm">
            <div className="flex items-center gap-2 text-sm">
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-primary border-t-transparent" />
              <span>Loading locations...</span>
            </div>
          </Card>
        </div>
      )}

      {mapError && (
        <div className="absolute bottom-4 left-4 z-10">
          <Card className="p-3 bg-destructive/90 text-destructive-foreground max-w-xs">
            <p className="text-sm font-medium">{mapError}</p>
          </Card>
        </div>
      )}

      <div className="absolute bottom-4 right-4 z-10">
        <Card className="p-3 bg-background/95 backdrop-blur-sm">
          <div className="space-y-2 text-xs">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-green-500 border-2 border-white shadow" />
              <span>Driver</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-blue-500 border-2 border-white shadow" />
              <span>Representative</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default GPSMap;

