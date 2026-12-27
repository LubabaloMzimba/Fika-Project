import Ionicons from '@expo/vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Contacts from 'expo-contacts';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import * as SMS from 'expo-sms';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import MapViewDirections from 'react-native-maps-directions';
import { SafeAreaView } from 'react-native-safe-area-context';
import SOSButton from '../../components/SOSbutton';
import { WS_TRACKING_URL } from '../../constants/apiConfig';
import { Key } from '../../constants/key';
import {
  GOOGLE_MAP_ID,
  LIVE_TRACKING_DELTA,
  MAP_THEME,
  ROUTE_LINE_COLOR,
} from '../../constants/mapTheme';
import api from '../../services/api';
import { decodePolyline } from '../../utils/decodePolyline';

const GOOGLE_MAPS_APIKEY = Key.apiKey;
const WS_BASE = WS_TRACKING_URL;
const customMapTheme = MAP_THEME;

// Service-Specific Vehicle Assets (Fika Go, Fika Comfort, Fika Luxury)
const RIDE_ASSETS = {
  economy: require('../../assets/images/fika_go.png'),
  comfort: require('../../assets/images/fika_comfort.png'),
  premium: require('../../assets/images/fika_luxury.png'),
  default: require('../../assets/images/car.png'),
};

const getServiceVehicleImage = (rideData, params) => {
  const rawType = (
    rideData?.vehicle_type ||
    rideData?.vehicle?.vehicle_type ||
    rideData?.service_type ||
    params?.vehicle_type ||
    params?.ride_type ||
    ''
  )
    .toString()
    .toLowerCase();

  if (rawType.includes('economy') || rawType.includes('go')) {
    return RIDE_ASSETS.economy;
  }
  if (rawType.includes('comfort')) {
    return RIDE_ASSETS.comfort;
  }
  if (rawType.includes('premium') || rawType.includes('luxury')) {
    return RIDE_ASSETS.premium;
  }
  return RIDE_ASSETS.default;
};

// Navigation & Off-Route Constants
const OFF_ROUTE_THRESHOLD_METERS = 35; // Trigger re-route when driver deviates > 35m from active path
const REROUTE_COOLDOWN_MS = 4500; // Minimum 4.5s cooldown between Directions calls
const OFF_ROUTE_STRIKES_REQUIRED = 2; // 2 consecutive off-route pings to ignore single-ping GPS jitter

// ============================================================================
// GEOMETRY HELPERS FOR LIVE POLYLINE TRIMMING & OFF-ROUTE DETECTION
// ============================================================================
const toRad = (deg) => (deg * Math.PI) / 180;

const getPointToSegmentInfo = (p, a, b) => {
  const latScale = 111320;
  const lngScale = 111320 * Math.cos(toRad(p.latitude));

  const px = (p.longitude - a.longitude) * lngScale;
  const py = (p.latitude - a.latitude) * latScale;
  const bx = (b.longitude - a.longitude) * lngScale;
  const by = (b.latitude - a.latitude) * latScale;

  const segLenSq = bx * bx + by * by;
  let t = 0;
  if (segLenSq > 0) {
    t = Math.max(0, Math.min(1, (px * bx + py * by) / segLenSq));
  }

  const projX = t * bx;
  const projY = t * by;
  const distMeters = Math.sqrt((px - projX) ** 2 + (py - projY) ** 2);

  const snappedPoint = {
    latitude: a.latitude + projY / latScale,
    longitude: a.longitude + projX / lngScale,
  };

  return { distMeters, snappedPoint };
};

const analyzeDriverRouteProgress = (driverCoord, polyline) => {
  if (!driverCoord || !polyline || polyline.length < 2) {
    return {
      minDistance: Infinity,
      nearestSegmentIndex: 0,
      snappedCoord: driverCoord,
    };
  }

  let minDistance = Infinity;
  let nearestSegmentIndex = 0;
  let snappedCoord = driverCoord;

  for (let i = 0; i < polyline.length - 1; i++) {
    const { distMeters, snappedPoint } = getPointToSegmentInfo(
      driverCoord,
      polyline[i],
      polyline[i + 1]
    );
    if (distMeters < minDistance) {
      minDistance = distMeters;
      nearestSegmentIndex = i;
      snappedCoord = snappedPoint;
    }
  }

  return { minDistance, nearestSegmentIndex, snappedCoord };
};

export default function RiderInTripScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { rideId, pickupLat, pickupLng, dropoffLat, dropoffLng } = params;

  const mapRef = useRef(null);
  const wsRef = useRef(null);
  const hasFitInitially = useRef(false);

  // Refs for real-time route trimming & off-route detection inside WebSocket closures
  const masterRouteRef = useRef([]); // Uncut polyline from last Directions fetch
  const lastPassedIndexRef = useRef(0); // Prevents route from growing backwards on GPS jitter
  const lastRerouteTimeRef = useRef(0);
  const offRouteStrikesRef = useRef(0);
  const routeOriginRef = useRef(null);
  const rideDataRef = useRef(null);
  const uidRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState(null);
  const [rideData, setRideData] = useState(null);
  const [driverLocation, setDriverLocation] = useState(null);
  const [routeOrigin, setRouteOrigin] = useState(null);
  const [routeKey, setRouteKey] = useState(0);
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const [isRerouting, setIsRerouting] = useState(false);

  const [routeCoords, setRouteCoords] = useState([]);
  const [etaMinutes, setEtaMinutes] = useState(null);

  const [shareModalVisible, setShareModalVisible] = useState(false);
  const [shareUrl, setShareUrl] = useState(null);
  const [sharingToContact, setSharingToContact] = useState(false);

  useEffect(() => {
    rideDataRef.current = rideData;
  }, [rideData]);

  // Resolve active Pickup & Dropoff coordinates from params or rideData
  const getTargetCoords = useCallback(() => {
    const currentRide = rideDataRef.current || rideData;
    const myParticipant = currentRide?.participants?.find(
      (p) => String(p.user?.id) === String(uidRef.current || userId)
    );

    const pLat = Number(
      pickupLat ||
        myParticipant?.pickup_location?.latitude ||
        currentRide?.pickup_location?.latitude ||
        0
    );
    const pLng = Number(
      pickupLng ||
        myParticipant?.pickup_location?.longitude ||
        currentRide?.pickup_location?.longitude ||
        0
    );

    const dLat = Number(
      dropoffLat ||
        myParticipant?.dropoff_location?.latitude ||
        currentRide?.dropoff_location?.latitude ||
        0
    );
    const dLng = Number(
      dropoffLng ||
        myParticipant?.dropoff_location?.longitude ||
        currentRide?.dropoff_location?.longitude ||
        0
    );

    return {
      targetPickup: { latitude: pLat, longitude: pLng },
      targetDropoff: { latitude: dLat, longitude: dLng },
    };
  }, [pickupLat, pickupLng, dropoffLat, dropoffLng, rideData, userId]);

  // Direct backend route fetcher so polyline renders immediately on screen load or off-route
  const fetchDirectRoutePolyline = useCallback(
    async (originCoord, destCoord) => {
      if (
        !originCoord?.latitude ||
        !originCoord?.longitude ||
        !destCoord?.latitude ||
        !destCoord?.longitude
      ) {
        return;
      }

      try {
        const response = await api.get('/rides/directions/', {
          params: {
            origin_lat: originCoord.latitude,
            origin_lng: originCoord.longitude,
            destination_lat: destCoord.latitude,
            destination_lng: destCoord.longitude,
          },
        });

        if (response.data?.polyline) {
          const decoded = decodePolyline(response.data.polyline);
          if (decoded && decoded.length > 1) {
            masterRouteRef.current = decoded;
            lastPassedIndexRef.current = 0;
            setRouteCoords([originCoord, ...decoded]);
            setIsRerouting(false);

            if (response.data.duration_minutes) {
              setEtaMinutes(Math.ceil(response.data.duration_minutes));
            }

            if (!hasFitInitially.current && mapRef.current) {
              hasFitInitially.current = true;
              setTimeout(() => {
                mapRef.current?.fitToCoordinates(
                  [originCoord, ...decoded, destCoord],
                  {
                    edgePadding: { top: 80, right: 65, bottom: 290, left: 65 },
                    animated: true,
                  }
                );
              }, 250);
            }
          }
        }
      } catch (err) {
        console.log('Direct directions fallback notice:', err?.message);
      } finally {
        setIsRerouting(false);
      }
    },
    []
  );

  // ==========================================================================
  // LIVE ROUTE TRIMMING ALONG DRIVER MARKER & MISSED-TURN RE-ROUTING ENGINE
  // ==========================================================================
  const evaluateDriverMovementOnRoute = useCallback(
    (newDriverCoords) => {
      if (!newDriverCoords?.latitude || !newDriverCoords?.longitude) return;

      const { targetDropoff } = getTargetCoords();
      if (!targetDropoff.latitude || !targetDropoff.longitude) return;

      if (masterRouteRef.current.length >= 2) {
        const { minDistance, nearestSegmentIndex, snappedCoord } =
          analyzeDriverRouteProgress(newDriverCoords, masterRouteRef.current);

        if (minDistance <= OFF_ROUTE_THRESHOLD_METERS) {
          // ON ROUTE: Reset strikes, advance index monotonically, and lock route start to driverLocation
          offRouteStrikesRef.current = 0;
          const activeIndex = Math.max(
            lastPassedIndexRef.current,
            nearestSegmentIndex
          );
          lastPassedIndexRef.current = activeIndex;

          const trimmedPolyline = [
            newDriverCoords,
            snappedCoord,
            ...masterRouteRef.current.slice(activeIndex + 1),
          ];
          setRouteCoords(trimmedPolyline);
        } else {
          // OFF ROUTE (Missed Turn): Increment strikes to ignore single-ping GPS jitter
          offRouteStrikesRef.current += 1;
          const now = Date.now();

          if (
            offRouteStrikesRef.current >= OFF_ROUTE_STRIKES_REQUIRED &&
            now - lastRerouteTimeRef.current > REROUTE_COOLDOWN_MS
          ) {
            lastRerouteTimeRef.current = now;
            offRouteStrikesRef.current = 0;
            lastPassedIndexRef.current = 0;
            setIsRerouting(true);

            routeOriginRef.current = newDriverCoords;
            setRouteOrigin(newDriverCoords);
            setRouteKey((prev) => prev + 1);
            fetchDirectRoutePolyline(newDriverCoords, targetDropoff);
          } else {
            // While waiting for strike 2, keep the line connected to the car
            setRouteCoords((prev) =>
              prev.length > 1 ? [newDriverCoords, ...prev.slice(1)] : prev
            );
          }
        }
      } else {
        // First GPS lock: initialize routeOrigin and fetch route immediately
        routeOriginRef.current = newDriverCoords;
        setRouteOrigin(newDriverCoords);
        setRouteKey((prev) => prev + 1);
        fetchDirectRoutePolyline(newDriverCoords, targetDropoff);
      }
    },
    [getTargetCoords, fetchDirectRoutePolyline]
  );

  useEffect(() => {
    initializeScreen();
    return () => {
      if (wsRef.current) wsRef.current.close();
    };
  }, [rideId]);

  // Draw initial route immediately from params while waiting for live driver ping
  useEffect(() => {
    const { targetPickup, targetDropoff } = getTargetCoords();
    const startPoint = driverLocation || targetPickup;
    if (
      startPoint.latitude !== 0 &&
      targetDropoff.latitude !== 0 &&
      masterRouteRef.current.length === 0
    ) {
      if (!routeOriginRef.current) {
        routeOriginRef.current = startPoint;
        setRouteOrigin(startPoint);
      }
      fetchDirectRoutePolyline(startPoint, targetDropoff);
    }
  }, [
    driverLocation?.latitude,
    pickupLat,
    pickupLng,
    dropoffLat,
    dropoffLng,
    rideData?.id,
  ]);

  const openShareModal = async () => {
    try {
      const response = await api.post(`/rides/trips/${rideId}/share/`);
      setShareUrl(response.data.share_url);
      setShareModalVisible(true);
    } catch (err) {
      Alert.alert('Error', 'Could not create a tracking link right now.');
    }
  };

  const shareToContact = async () => {
    if (!shareUrl) return;
    setSharingToContact(true);
    try {
      const { status } = await Contacts.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission needed',
          'Allow contacts access to pick who to share your trip with.'
        );
        return;
      }
      const contact = await Contacts.presentContactPickerAsync();
      if (!contact) return;

      const number = contact.phoneNumbers?.[0]?.number;
      if (!number) {
        Alert.alert(
          'No phone number',
          `${contact.name || 'That contact'} doesn't have a phone number saved.`
        );
        return;
      }

      const smsAvailable = await SMS.isAvailableAsync();
      if (!smsAvailable) {
        Alert.alert('SMS unavailable', "This device can't send SMS messages.");
        return;
      }

      await SMS.sendSMSAsync([number], `Track my trip live: ${shareUrl}`);
      setShareModalVisible(false);
    } catch (err) {
      Alert.alert('Error', 'Could not share the trip to that contact.');
    } finally {
      setSharingToContact(false);
    }
  };

  const initializeScreen = async () => {
    try {
      const id = await AsyncStorage.getItem('userId');
      setUserId(id);
      uidRef.current = id;
      await fetchRideDetails();
      connectWebSocket(id);
    } catch (err) {
      console.error('Initialization failed', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRideDetails = async () => {
    try {
      const res = await api.get(`/rides/trips/${rideId}/`);
      const data = res.data;
      setRideData(data);
      rideDataRef.current = data;

      // Extract initial driver coordinates immediately so map & route don't wait for next WS tick
      const rawDriverLat =
        data?.driver_location?.latitude ??
        data?.driver?.current_location?.latitude ??
        data?.driver?.location?.latitude ??
        data?.driver_lat;
      const rawDriverLng =
        data?.driver_location?.longitude ??
        data?.driver?.current_location?.longitude ??
        data?.driver?.location?.longitude ??
        data?.driver_lng;

      if (rawDriverLat != null && rawDriverLng != null) {
        const initialDriverLoc = {
          latitude: parseFloat(rawDriverLat),
          longitude: parseFloat(rawDriverLng),
          heading: parseFloat(data?.driver_location?.heading) || 0,
        };
        if (
          !isNaN(initialDriverLoc.latitude) &&
          !isNaN(initialDriverLoc.longitude)
        ) {
          setDriverLocation(initialDriverLoc);
          routeOriginRef.current = initialDriverLoc;
          setRouteOrigin(initialDriverLoc);
        }
      }
    } catch (e) {
      console.error('Error fetching trip info details:', e);
    }
  };

  const connectWebSocket = async (uid) => {
    if (!uid || !rideId) return;
    try {
      const accessToken = await SecureStore.getItemAsync('userToken');
      if (!accessToken) return;

      wsRef.current = new WebSocket(
        `${WS_BASE}?token=${encodeURIComponent(accessToken)}`
      );
      wsRef.current.onopen = () => {
        setConnectionStatus('connected');
        wsRef.current.send(
          JSON.stringify({ type: 'join_ride', ride_id: rideId })
        );
      };

      wsRef.current.onmessage = (event) => {
        try {
          const parsedMessage = JSON.parse(event.data);
          if (!parsedMessage) return;
          const data = parsedMessage.data || {};
          const msgType = parsedMessage.type;

          // 1. Live Driver Location Update -> Move Car + Move Route Line + Check Off-Route
          if (msgType === 'driver_location' || parsedMessage.latitude) {
            const lat = parsedMessage.latitude ?? data.latitude;
            const lng = parsedMessage.longitude ?? data.longitude;
            if (lat && lng) {
              const newLocation = {
                latitude: Number(lat),
                longitude: Number(lng),
                heading:
                  Number(parsedMessage.heading ?? data.heading) || 0,
              };
              setDriverLocation(newLocation);
              evaluateDriverMovementOnRoute(newLocation);

              if (parsedMessage.eta_minutes !== undefined) {
                setEtaMinutes(parsedMessage.eta_minutes);
              }

              if (mapRef.current && hasFitInitially.current) {
                mapRef.current.animateCamera(
                  { center: newLocation },
                  { duration: 900 }
                );
              }
            }
          }

          // 2. Live Route Updated Broadcast (Pool Waypoint Changes)
          if (msgType === 'route_updated' && driverLocation) {
            routeOriginRef.current = driverLocation;
            setRouteOrigin(driverLocation);
            setRouteKey((prev) => prev + 1);
          }

          // 3. Ride Status Transitions
          if (msgType === 'ride_status' || data.status) {
            const status = parsedMessage.status || data.status;
            if (status) {
              setRideData((prev) => (prev ? { ...prev, status } : prev));
            }

            if (
              data.event === 'individual_dropped_off' &&
              String(data.user_id) === String(uid)
            ) {
              wsRef.current?.close();
              router.replace({
                pathname: '/fareSummary/fareSummaryScreen',
                params: {
                  rideId,
                  fare:
                    data.final_fare || rideDataRef.current?.estimated_fare,
                  role: 'rider',
                },
              });
              return;
            }
            if (status === 'completed') {
              wsRef.current?.close();
              router.replace({
                pathname: '/fareSummary/fareSummaryScreen',
                params: {
                  rideId,
                  fare:
                    data.final_fare || rideDataRef.current?.estimated_fare,
                  role: 'rider',
                },
              });
            }
            if (status === 'cancelled') {
              Alert.alert(
                'Cancelled',
                'This trip was cancelled by the driver.'
              );
              router.back();
            }
          }
        } catch (err) {
          console.error('Inbound channel stream error parsing:', err);
        }
      };

      wsRef.current.onclose = () => setConnectionStatus('disconnected');
      wsRef.current.onerror = () => setConnectionStatus('error');
    } catch (err) {
      console.error('WebSocket setup failed:', err);
    }
  };

  const { targetPickup, targetDropoff } = getTargetCoords();

  if (loading && !rideData && !targetDropoff.latitude) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FF8811" />
      </View>
    );
  }

  const vehicleData = rideData?.vehicle || {};
  const driverData = rideData?.driver || {};
  const effectiveOrigin =
    routeOrigin ||
    routeOriginRef.current ||
    driverLocation ||
    targetPickup;

  const myParticipant = rideData?.participants?.find(
    (p) => String(p.user?.id) === String(userId)
  );
  const myPickupAddress = myParticipant
    ? myParticipant.pickup_address ||
      myParticipant.pickup_location?.address ||
      myParticipant.pickup_location?.formatted_address ||
      rideData?.pickup_address ||
      'Pickup location set'
    : rideData?.pickup_address || 'Pickup location set';

  const myDropoffAddress = myParticipant
    ? myParticipant.dropoff_address ||
      myParticipant.dropoff_location?.address ||
      myParticipant.dropoff_location?.formatted_address ||
      rideData?.dropoff_address ||
      'Dropoff location set'
    : rideData?.dropoff_address || 'Dropoff location set';

  const vehicleMarkerSource = getServiceVehicleImage(rideData, params);

  return (
    <SafeAreaView style={styles.container}>
      <View
        style={[
          styles.statusIndicatorTag,
          {
            backgroundColor: isRerouting
              ? '#D97706'
              : connectionStatus === 'connected'
              ? '#16A34A'
              : '#EF4444',
          },
        ]}
      >
        <Text style={styles.statusIndicatorText}>
          {isRerouting
            ? 'Re-routing shortest path...'
            : connectionStatus === 'connected'
            ? 'Live Tracking'
            : 'Connecting...'}
        </Text>
      </View>

      <View style={styles.mapContainer}>
        <MapView
          ref={mapRef}
          style={styles.webview}
          mapId={GOOGLE_MAP_ID}
          customMapStyle={customMapTheme}
          initialRegion={{
            latitude:
              driverLocation?.latitude ||
              targetPickup.latitude ||
              targetDropoff.latitude ||
              12.955,
            longitude:
              driverLocation?.longitude ||
              targetPickup.longitude ||
              targetDropoff.longitude ||
              77.7129,
            latitudeDelta: LIVE_TRACKING_DELTA,
            longitudeDelta: LIVE_TRACKING_DELTA,
          }}
        >
          {/* 1. UNCLIPPED 32x32dp DYNAMIC SERVICE VEHICLE MARKER */}
          {driverLocation && (
            <Marker
              coordinate={driverLocation}
              flat={true}
              rotation={driverLocation.heading || 0}
              anchor={{ x: 0.5, y: 0.5 }}
              tracksViewChanges={true}
              zIndex={999}
            >
              <View
                collapsable={false}
                style={styles.driverCarMarkerContainer}
              >
                <Image
                  source={vehicleMarkerSource}
                  style={styles.driverCarMarkerImage}
                  resizeMode="contain"
                />
              </View>
            </Marker>
          )}

          {/* 2. SIMPLE CLEAN PICKUP MARKER (No Tag Overlay) */}
          {targetPickup.latitude !== 0 && targetPickup.longitude !== 0 && (
            <Marker
              coordinate={targetPickup}
              anchor={{ x: 0.5, y: 0.5 }}
              tracksViewChanges={true}
              zIndex={997}
            >
              <View collapsable={false} style={styles.compactPinWrap}>
                <View
                  style={[
                    styles.compactPinCircle,
                    { backgroundColor: '#16A34A' },
                  ]}
                >
                  <Ionicons name="person" size={13} color="#FFFFFF" />
                </View>
              </View>
            </Marker>
          )}

          {/* 3. SIMPLE CLEAN DESTINATION MARKER (No Tag Overlay) */}
          {targetDropoff.latitude !== 0 && targetDropoff.longitude !== 0 && (
            <Marker
              coordinate={targetDropoff}
              anchor={{ x: 0.5, y: 0.5 }}
              tracksViewChanges={true}
              zIndex={998}
            >
              <View collapsable={false} style={styles.compactPinWrap}>
                <View
                  style={[
                    styles.compactPinCircle,
                    { backgroundColor: '#EA580C' },
                  ]}
                >
                  <Ionicons name="flag" size={13} color="#FFFFFF" />
                </View>
              </View>
            </Marker>
          )}

          {/* 4. SILENT ROUTE CALCULATOR (Updates Master Polyline on Load or Off-Route) */}
          {effectiveOrigin &&
            effectiveOrigin.latitude !== 0 &&
            targetDropoff.latitude !== 0 && (
              <MapViewDirections
                key={`intrip-route-${routeKey}`}
                origin={effectiveOrigin}
                destination={targetDropoff}
                apikey={GOOGLE_MAPS_APIKEY}
                mode="DRIVING"
                precision="high"
                strokeWidth={0}
                strokeColor="transparent"
                resetOnChange={false}
                onReady={(result) => {
                  setIsRerouting(false);
                  if (result.duration) {
                    setEtaMinutes(Math.ceil(result.duration));
                  }
                  if (result.coordinates && result.coordinates.length > 1) {
                    masterRouteRef.current = result.coordinates;
                    lastPassedIndexRef.current = 0;
                    const startPt = driverLocation || effectiveOrigin;
                    setRouteCoords([startPt, ...result.coordinates]);

                    if (!hasFitInitially.current && mapRef.current) {
                      hasFitInitially.current = true;
                      mapRef.current.fitToCoordinates(result.coordinates, {
                        edgePadding: {
                          top: 80,
                          right: 65,
                          bottom: 290,
                          left: 65,
                        },
                        animated: true,
                      });
                    }
                  }
                }}
                onError={() => {
                  fetchDirectRoutePolyline(effectiveOrigin, targetDropoff);
                }}
              />
            )}

          {/* 5. DUAL-LAYER MOVING ROUTE POLYLINE (Locked to Driver Marker on Every Tick) */}
          {routeCoords.length > 1 && (
            <>
              <Polyline
                coordinates={routeCoords}
                strokeWidth={8}
                strokeColor="#0F172A"
                lineCap="round"
                lineJoin="round"
                zIndex={994}
              />
              <Polyline
                coordinates={routeCoords}
                strokeWidth={5}
                strokeColor={ROUTE_LINE_COLOR || '#10B981'}
                lineCap="round"
                lineJoin="round"
                zIndex={995}
              />
            </>
          )}
        </MapView>

        <SOSButton rideId={rideId} />

        <TouchableOpacity style={styles.shareTripButton} onPress={openShareModal}>
          <Ionicons name="share-social" size={20} color="#0F172A" />
        </TouchableOpacity>
      </View>

      <View style={styles.bottomSheet}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={styles.statusContainer}>
            <Text style={styles.statusText}>
              {rideData?.status
                ? `TRIP STATUS: ${rideData.status.toUpperCase().replace('_', ' ')}`
                : 'HEADING TO DESTINATION'}
            </Text>
            {etaMinutes !== null && (
              <Text style={styles.etaText}>
                {etaMinutes} min to destination
              </Text>
            )}
          </View>

          <View style={styles.verificationRow}>
            <View style={styles.vehicleInfoBlock}>
              <Text style={styles.vehicleNumberBig}>
                {vehicleData.license_plate || 'Awaiting Info...'}
              </Text>
              <Text style={styles.vehicleModelSmall}>
                {vehicleData.color}{' '}
                {vehicleData.model || vehicleData.make || 'Vehicle Option'}
              </Text>
            </View>

            <View style={styles.codeSection}>
              <Text style={styles.codeLabel}>Trip Fare</Text>
              <View style={styles.codeContainer}>
                <Text style={styles.codeText}>
                  R {parseFloat(rideData?.estimated_fare || 0).toFixed(2)}
                </Text>
              </View>
            </View>
          </View>

          {rideData?.my_dropoff_code && (
            <View style={styles.dropoffCodeBanner}>
              <Text style={styles.dropoffCodeLabel}>
                GIVE THIS CODE TO YOUR DRIVER AT DROP-OFF
              </Text>
              <Text style={styles.dropoffCodeValue}>
                {rideData.my_dropoff_code}
              </Text>
            </View>
          )}

          <View style={styles.driverCard}>
            <View style={styles.driverInfoContainer}>
              <Text style={styles.driverLabel}>Assigned Operator</Text>
              <Text style={styles.driverName}>
                {driverData.first_name || 'Your Assigned Driver'}
              </Text>
            </View>
            <View style={styles.driverContactBlock}>
              <Text style={styles.driverContactLabel}>Mobile Line</Text>
              <Text style={styles.driverPhoneText}>
                {driverData.phone_number || driverData.phone || 'Hidden Number'}
              </Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>Route Guidelines</Text>
          <View style={styles.detailCard}>
            <View style={styles.addressBlockRow}>
              <Text style={styles.addressNodeIndicator}>🟢</Text>
              <View style={styles.addressTextFrame}>
                <Text style={styles.addressTitleLabel}>Pickup Point</Text>
                <Text style={styles.addressLineText}>{myPickupAddress}</Text>
              </View>
            </View>

            <View style={styles.addressConnectorBar} />

            <View style={styles.addressBlockRow}>
              <Text style={styles.addressNodeIndicator}>📍</Text>
              <View style={styles.addressTextFrame}>
                <Text style={styles.addressTitleLabel}>Dropoff Point</Text>
                <Text style={styles.addressLineText}>{myDropoffAddress}</Text>
              </View>
            </View>
          </View>
        </ScrollView>
      </View>

      <Modal
        visible={shareModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setShareModalVisible(false)}
      >
        <View style={styles.shareModalOverlay}>
          <View style={styles.shareModalCard}>
            <Text style={styles.shareModalTitle}>Share Live Trip</Text>
            <Text style={styles.shareModalSubtitle}>
              Anyone with this link can see your trip&apos;s location in real time.
            </Text>

            <View style={styles.shareLinkBox}>
              <Text style={styles.shareLinkText} numberOfLines={1}>
                {shareUrl}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.shareToContactButton}
              onPress={shareToContact}
              disabled={sharingToContact}
            >
              {sharingToContact ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Ionicons
                    name="people"
                    size={18}
                    color="#fff"
                    style={{ marginRight: 8 }}
                  />
                  <Text style={styles.shareToContactText}>Share to Contact</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.shareModalCloseButton}
              onPress={() => setShareModalVisible(false)}
            >
              <Text style={styles.shareModalCloseText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  shareTripButton: {
    position: 'absolute',
    top: 60,
    right: 20,
    zIndex: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 5,
  },
  shareModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  shareModalCard: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
  },
  shareModalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 6,
  },
  shareModalSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 18,
  },
  shareLinkBox: {
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 18,
  },
  shareLinkText: { fontSize: 13, color: '#334155', fontWeight: '600' },
  shareToContactButton: {
    flexDirection: 'row',
    backgroundColor: '#0F172A',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  shareToContactText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  shareModalCloseButton: { alignItems: 'center', paddingVertical: 10 },
  shareModalCloseText: { color: '#64748B', fontWeight: '600', fontSize: 14 },
  webview: { flex: 1 },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  mapContainer: { flex: 0.55, position: 'relative' },
  bottomSheet: {
    flex: 0.45,
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -20,
    paddingHorizontal: 20,
    paddingTop: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  statusIndicatorTag: {
    position: 'absolute',
    top: 50,
    alignSelf: 'center',
    zIndex: 9999,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  statusIndicatorText: { color: '#FFF', fontWeight: '700', fontSize: 13 },

  // --- 32x32dp Vehicle Marker (Guaranteed <= 96px on 3x DPI so Android never clips) ---
  driverCarMarkerContainer: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  driverCarMarkerImage: {
    width: 32,
    height: 32,
  },

  // --- Compact 30x30dp Map Pin Circles ---
  compactPinWrap: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactPinCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
  },

  statusContainer: {
    backgroundColor: '#EEF2FF',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 15,
  },
  statusText: {
    color: '#4338CA',
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 0.5,
  },
  etaText: { color: '#4338CA', fontWeight: '700', fontSize: 12, marginTop: 4 },
  verificationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
    paddingHorizontal: 4,
  },
  vehicleInfoBlock: { flex: 1 },
  vehicleNumberBig: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1E293B',
    letterSpacing: 0.5,
  },
  vehicleModelSmall: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
  },
  codeSection: { alignItems: 'flex-end' },
  codeLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  codeContainer: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  codeText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#C2410C',
    letterSpacing: 0.5,
  },
  dropoffCodeBanner: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 20,
  },
  dropoffCodeLabel: {
    fontSize: 11,
    color: '#9A3412',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  dropoffCodeValue: {
    fontSize: 28,
    fontWeight: '900',
    color: '#C2410C',
    letterSpacing: 8,
  },

  driverCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 20,
  },
  driverInfoContainer: { flex: 1 },
  driverLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  driverName: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  driverContactBlock: { alignItems: 'flex-end' },
  driverContactLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  driverPhoneText: { fontSize: 14, color: '#0F172A', fontWeight: '700' },

  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  detailCard: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 16,
  },
  addressBlockRow: { flexDirection: 'row', alignItems: 'flex-start' },
  addressNodeIndicator: { fontSize: 14, marginTop: 2, marginRight: 8 },
  addressTextFrame: { flex: 1 },
  addressTitleLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  addressLineText: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '500',
    lineHeight: 18,
  },
  addressConnectorBar: {
    width: 2,
    height: 16,
    backgroundColor: '#E2E8F0',
    marginLeft: 6,
    marginVertical: 4,
  },
});