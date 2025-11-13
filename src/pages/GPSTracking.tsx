import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import GPSMap from '@/components/GPSMap';
import { MapPin } from 'lucide-react';

const GPSTracking = () => {
  const { user, userRole } = useAuth();

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  // Only admin and supervisors can access GPS tracking
  if (userRole !== 'admin' && userRole !== 'supervisor') {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      {/* Header */}
      <div className="bg-background border-b px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-green-600 rounded-lg flex items-center justify-center">
            <MapPin className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">GPS Tracking</h1>
            <p className="text-sm text-muted-foreground">
              Real-time location tracking for drivers and representatives
            </p>
          </div>
        </div>
      </div>

      {/* Map */}
      <div className="flex-1 p-6">
        <GPSMap />
      </div>
    </div>
  );
};

export default GPSTracking;
