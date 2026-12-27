



import FontAwesome from '@expo/vector-icons/FontAwesome';
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import * as Location from "expo-location";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  FlatList,
  Image,
  Modal,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import MapView, { Marker, Polyline,PROVIDER_GOOGLE } from 'react-native-maps';
import MapViewDirections from 'react-native-maps-directions';
import Ionicons from "react-native-vector-icons/Ionicons";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { API_BASE_URL, WS_BASE_URL } from "../../constants/apiConfig";
import { Key } from "../../constants/key";
import { LIVE_TRACKING_DELTA, MAP_THEME } from "../../constants/mapTheme";
import { Colors, Fonts, Sizes } from "../../constants/styles";
import { VEHICLE_TYPES } from "../../constants/vehicleTypes";
import api from "../../services/api";
import { decodePolyline } from "../../utils/decodePolyline";
const API_BASE = `${API_BASE_URL}/rides/trips/`;
const WS_BASE = `${WS_BASE_URL}/ws/tracking/`;
const GOOGLE_MAPS_API_KEY = Key.apiKey;
const CANCELLATION_REASONS = [
  { id: '1', label: 'Change of plans', icon: 'event-busy' },
  { id: '2', label: 'Driver taking too long', icon: 'timer-off' },
  { id: '3', label: 'Found another ride', icon: 'car-repair' },
  { id: '4', label: 'Accidental booking', icon: 'error-outline' },
  { id: '5', label: 'Price too high', icon: 'attach-money' },
  { id: '6', label: 'Safety concerns', icon: 'security' },
  { id: '7', label: 'Other', icon: 'more-horiz' },
];

const RIDE_ASSETS = {
  'economy': require('../../assets/images/fika_go.png'),
  'comfort': require('../../assets/images/fika_comfort.png'),
  'premium': require('../../assets/images/fika_luxury.png')// Fallback
};

const paymentMethods = [
  { id: "1", name: "Cash", icon: "attach-money", type: "cash" },
  { id: "2", name: "Fika Account", icon: "account-balance-wallet", type: "fika"},
  { id: "3", name: "Credit/Debit Card", icon: "credit-card", type: "card",  },
];

const calculateBearing = (startLat, startLng, endLat, endLng) => {
  const fromLat = (startLat * Math.PI) / 180;
  const fromLng = (startLng * Math.PI) / 180;
  const toLat = (endLat * Math.PI) / 180;
  const toLng = (endLng * Math.PI) / 180;

  const dLng = toLng - fromLng;

  const y = Math.sin(dLng) * Math.cos(toLat);
  const x = Math.cos(fromLat) * Math.sin(toLat) -
            Math.sin(fromLat) * Math.cos(toLat) * Math.cos(dLng);

  let bearing = Math.atan2(y, x);
  bearing = (bearing * 180) / Math.PI;
  return (bearing + 360) % 360;
};
const getSnappedRoadCoordinate = (coords, offset = 0.0005) => {
  if (!coords) return null;
  return {
    latitude: coords.latitude + offset,
    longitude: coords.longitude + offset,
  };
};
const customMapTheme = MAP_THEME;

const MapSection = ({ currentLocation, destinationCoords, showMap, mapRef, routeCoordinates = [] }) => {
  if (!showMap || !currentLocation || !currentLocation.latitude) return null;

  const hasRoute = destinationCoords && routeCoordinates.length > 0;
  const carPickup = hasRoute ? routeCoordinates[0] : (currentLocation ? getSnappedRoadCoordinate(currentLocation, 0.0003) : null);
  const carDropoff = hasRoute ? routeCoordinates[routeCoordinates.length - 1] : (destinationCoords ? getSnappedRoadCoordinate(destinationCoords, -0.0003) : null);
useEffect(() => {
    if (showMap && hasRoute && mapRef.current) {
      const allPoints = [
        ...(currentLocation ? [currentLocation] : []),
        ...routeCoordinates,
        ...(destinationCoords ? [destinationCoords] : [])
      ];

      setTimeout(() => {
        mapRef.current.fitToCoordinates(allPoints, {
          // Bottom padding must be very large to account for the Ride Selection cards overlapping the map
          edgePadding: { top: 100, right: 50, bottom: 100, left: 50 },
          animated: true,
        });
      }, 300);
    }
  }, [routeCoordinates, showMap, hasRoute]);

  if (!showMap || !currentLocation || !currentLocation.latitude) return null;
  return (
    <View style={{ flex: 1 }}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.webview}
        customMapStyle={customMapTheme}
        initialRegion={{
          latitude: currentLocation.latitude,
          longitude: currentLocation.longitude,
          latitudeDelta: LIVE_TRACKING_DELTA,
          longitudeDelta: LIVE_TRACKING_DELTA,
        }}
        onMapReady={() => {
          if (mapRef.current && hasRoute) {
            const allPoints = [currentLocation, ...routeCoordinates, destinationCoords];
            setTimeout(() => {
              mapRef.current.fitToCoordinates(allPoints, {
                edgePadding: { top: 60, right: 60, bottom: 80, left: 60 },
                animated: true,
              });
            }, 500);
          }
        }}
      >
        {/* --- 1. USER PICKUP (Gray Dot) --- */}
        <Marker coordinate={currentLocation} anchor={{ x: 0.5, y: 0.5 }} zIndex={999}>
          <View style={styles.currentLocationDotOuter}>
                      <View style={styles.currentLocationDotInner} />
                    </View>
        </Marker>

        {/* --- 2. WALK TO PICKUP (Green Dashes) --- */}
        {carPickup && (
          <Polyline
            coordinates={[currentLocation, carPickup]}
            strokeWidth={3}
            strokeColor="#22C55E"
            lineDashPattern={[5, 5]}
            zIndex={996}
          />
        )}

        {/* --- 3. CAR PICKUP PIN (Green Square) --- */}
        {carPickup && (
          <Marker coordinate={carPickup} anchor={{ x: 0.5, y: 1 }} zIndex={998}>
            <View style={styles.destinationPinContainer}>
              <View style={styles.pickupSquare}>
                <View style={styles.destinationInnerSquare} />
              </View>
              <View style={styles.destinationStem} />
              <View style={styles.pickupBaseDot} />
            </View>
          </Marker>
        )}

        {/* --- 4. USER DESTINATION (Gray Dot) --- */}
        {destinationCoords && destinationCoords.latitude !== 0 && (
          <Marker coordinate={destinationCoords} anchor={{ x: 0.5, y: 0.5 }} zIndex={997}>
            <View style={styles.exactDestinationDotDotOuter}>
                          <View style={styles.exactDestinationDotDotInner} />
                      </View>
          </Marker>
        )}

        {/* --- 5. WALK TO DESTINATION (Red Dashes) --- */}
        {destinationCoords && carDropoff && (
          <Polyline
            coordinates={[carDropoff, destinationCoords]}
            strokeWidth={3}
            strokeColor="#EF4444"
            lineDashPattern={[5, 5]}
            zIndex={996}
          />
        )}

        {/* --- 6. CAR DROPOFF PIN (Red Square) --- */}
        {destinationCoords && carDropoff && destinationCoords.latitude !== 0 && (
          <Marker coordinate={carDropoff} anchor={{ x: 0.5, y: 1 }} zIndex={998}>
            <View style={styles.destinationPinContainer}>
              <View style={styles.destinationSquare}>
                <View style={styles.destinationInnerSquare} />
              </View>
              <View style={styles.destinationStem} />
              <View style={styles.destinationBaseDot} />
            </View>
          </Marker>
        )}

        {/* --- 7. MAIN ROUTE (Solid Black) --- */}
        {hasRoute && (
          <Polyline
            coordinates={routeCoordinates}
            strokeWidth={5}
            strokeColor={Colors.blackColor}
            zIndex={995}
          />
        )}
      </MapView>
    </View>
  );
};

const AnimatedDot = ({ delay }) => {
  const opacity = useRef(new Animated.Value(0.3)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 500, delay: delay, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.3, duration: 500, useNativeDriver: true }),
      ])
    ).start();
  }, []);
  return <Animated.View style={[styles.searchDot, { opacity, backgroundColor: Colors.primaryColor }]} />;
};

const AvailableRidesScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const mapRef = useRef(null);
  const wsRef = useRef(null);
  const pickupAddress = params.pickupAddress || "Current Location";
  const destinationAddress = params.destinationAddress || "Destination";
  const rideType = params.ride_type || 'standard';
  
  const numberOfChairs = parseInt(params.numberOfChairs) || 1;
  const [passengerCount, setPassengerCount] = useState(1);

  const [riderLocation, setRiderLocation] = useState(null);
  const [driverLocation, setDriverLocation] = useState(null);
  const [currentLocation] = useState({
    latitude: parseFloat(params.lat) || 0,
    longitude: parseFloat(params.lng) || 0,
  });


const [routeCoordinates, setRouteCoordinates] = useState([]);

  useEffect(() => {
    if (!currentLocation || !destinationCoord) return;

    let cancelled = false;
    const fetchRoute = async () => {
      try {
        const response = await api.get('/rides/directions/', {
          params: {
            origin_lat: currentLocation.latitude,
            origin_lng: currentLocation.longitude,
            destination_lat: destinationCoord.latitude,
            destination_lng: destinationCoord.longitude,
          },
        });
        if (!cancelled && response.data?.polyline) {
          // You must import decodePolyline at the top of your file for this to work
          // import { decodePolyline } from "../../utils/decodePolyline";
          setRouteCoordinates(decodePolyline(response.data.polyline));
        }
      } catch (error) {
        console.log("Directions fetch error:", error);
      }
    };

    fetchRoute();
    return () => { cancelled = true; };
  }, [currentLocation, destinationCoord]);
  const [destinationCoord] = useState({
    latitude: parseFloat(params.destLat) || 0,
    longitude: parseFloat(params.destLng) || 0,
  });

  const [selectedRide, setSelectedRide] = useState(null);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [availableRides, setAvailableRides] = useState([]);
  
  const [isBooking, setIsBooking] = useState(false);
  const [bookingStatus, setBookingStatus] = useState(null);
  const [currentTripId, setCurrentTripId] = useState(null);

  const [showCancelModal, setShowCancelModal] = useState(false);
  const [selectedCancelReason, setSelectedCancelReason] = useState(null);
  const [customCancelReason, setCustomCancelReason] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);
  const [assignedRide, setAssignedRide] = useState(null);
  const [rideId,setRideId] =useState("");
  const riderSocketRef = useRef(null);
  const [pendingNavigation, setPendingNavigation] = useState(null);

  useEffect(() => {
    if (params.fareEstimates) {
      try {
        const parsedEstimates = JSON.parse(params.fareEstimates);
        
        // Backend mapping replacement
        const vehicleTypes = VEHICLE_TYPES.map((v, i) => ({
          id: String(i + 1),
          backendType: v.key,
          name: v.name,
          type: v.description,
          availableSheet: v.seats,
          premium: v.premium,
        }));

        const mappedRides = vehicleTypes.map(v => {
          const estimate = parsedEstimates[v.backendType];
          if (estimate) {
            const multiplier = rideType === "shared" ? numberOfChairs : 1;
            const finalCalculatedFare = (estimate.estimated_fare * multiplier).toFixed(2);
            return {
              ...v,
              amount: `R ${finalCalculatedFare}`,
              eta: estimate.duration_minutes ? `${Math.round(estimate.duration_minutes)} mins` : '5 mins',
              surgeFactor: estimate.surge_multiplier || 1.0,
            };
          }
          return v;
        }).filter(ride => ride.amount);

        setAvailableRides(mappedRides);
      } catch (error) {
        console.error("Failed parsing live estimates:", error);
      }
    }
  }, [params.fareEstimates, rideType, numberOfChairs]);

  useEffect(() => {
    return () => {
      if (wsRef.current) wsRef.current.close();
    };
  }, []);

  const bookTrip = async () => {
    try {
      setIsBooking(true);
      setBookingStatus("waiting");
  
      const selectedRideData = availableRides.find(r => r.id === selectedRide);

      const tripData = {
        pickup: { latitude: currentLocation.latitude, longitude: currentLocation.longitude },
        dropoff: { latitude: destinationCoord.latitude, longitude: destinationCoord.longitude },
        vehicle_type: selectedRideData.backendType,
        passenger_count: rideType === "shared" ? numberOfChairs : 1,
        ride_type: rideType,
        scheduled_time: null 
      };

      const response = await api.post('/rides/trips/', tripData);

      if (response.data?.joined_existing_pool) {
        // setIsBooking(false);
        setBookingStatus("waiting_pool_approval");
        const poolRideId = response.data.id;
        setCurrentTripId(poolRideId);
        connectRiderWebSocket(poolRideId, currentLocation, destinationCoord);
        return;
      }

      if (response.status === 201 || response.data) {
        const rideId = response.data.ride_id || response.data.id;
        setRideId(rideId);
        
        if (rideId) {
          setCurrentTripId(rideId); 
          await AsyncStorage.setItem('currentTripId', String(rideId));
          connectRiderWebSocket(rideId, currentLocation, destinationCoord);
        } else {
          setIsBooking(false);
          Alert.alert("System Error", "Backend did not return a valid ride ID.");
        }
      }
    } catch (error) {
      setIsBooking(false);
      Alert.alert(
        "Booking Failed", 
        error.response?.data?.message || error.response?.data?.error || "Unable to confirm booking over network."
      );
    }
  };

  const connectRiderWebSocket = (rideId, currentLocation, destinationCoord) => {
    SecureStore.getItemAsync("userToken").then((accessToken) => {
      if (!accessToken) return;

      const socketUrl = `${WS_BASE}?token=${encodeURIComponent(accessToken)}`;
      const socket = new WebSocket(socketUrl);
      
      socket.onopen = () => {
        socket.send(JSON.stringify({
          type: "join_ride",
          ride_id: rideId
        }));
      };
    
      socket.onclose = (event) => console.log("SOCKET CLOSED", event.code, event.reason);
      socket.onerror = (error) => console.log("SOCKET ERROR", JSON.stringify(error));

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          if (data.type === "driver_location") {
            setDriverLocation({
              latitude: data.latitude,
              longitude: data.longitude,
            });
          }
          
          if (data.type === "ride_started") {
            return;
          }

          if (data.type === "ride_status" && data.ride_id === rideId) {
            if (data.data?.event === "passenger_joined_pool") {
              router.replace({
                pathname: "/rideTracking/rideTrackingScreen",
                params: {
                  rideId: data.ride_id || rideId,
                  role: "rider",
                  ride_type: "shared",
                  pickupLat: currentLocation.latitude,
                  pickupLng: currentLocation.longitude,
                  dropoffLat: destinationCoord.latitude,
                  dropoffLng: destinationCoord.longitude,
                }
              });
              return;
            }
            
            if (data.status === "driver_assigned" || data.status === "driver_arriving") {
              router.replace({
                pathname: "/rideTracking/rideTrackingScreen",
                params: {
                  rideId,
                  role: "rider",
                  ride_type: rideType,
                  verification_code: data.verification_code || "",
                  pickupLat: currentLocation.latitude,
                  pickupLng: currentLocation.longitude,
                  dropoffLat: destinationCoord.latitude,
                  dropoffLng: destinationCoord.longitude,
                },
              });
              return;
            }
          }
        } catch (err) {
          console.error("Failed to decode incoming WebSocket frame:", err);
        }
      };

      riderSocketRef.current = socket;
    });
  };

  useEffect(() => {
    if (pendingNavigation) {
        router.replace(pendingNavigation); 
        setPendingNavigation(null); 
    }
  }, [pendingNavigation]);

  useEffect(() => {
    let subscription;
    const startTracking = async () => {
       const { status } = await Location.requestForegroundPermissionsAsync();
       if (status !== "granted") return;

       subscription = await Location.watchPositionAsync(
             {
                accuracy: Location.Accuracy.High,
                timeInterval: 5000,
                distanceInterval: 5,
             },
             (location) => {
                sendRiderLocation({
                   latitude: location.coords.latitude,
                   longitude: location.coords.longitude,
                });
             }
          );
    };

    if (currentTripId) {
       startTracking();
    }
    return () => { subscription?.remove(); };
  }, [currentTripId]);

  const sendRiderLocation = (location) => {
    if (riderSocketRef.current && riderSocketRef.current.readyState === WebSocket.OPEN) {
      riderSocketRef.current.send(
        JSON.stringify({
          type: "rider_location_update",
          ride_id: currentTripId,
          latitude: location.latitude,
          longitude: location.longitude,
        })
      );
    }
  };

  useEffect(() => {
    return () => {
      if (riderSocketRef.current) riderSocketRef.current.close();
    };
  }, []);

  const handleReasonSelect = (reason) => {
    setSelectedCancelReason(reason);
    if (reason.label !== 'Other') {
      setCustomCancelReason('');
    }
  };

  const submitCancellation = () => {
    if (!selectedCancelReason) {
      Alert.alert('Error', 'Please select a reason for cancellation');
      return;
    }
    
    let finalReason = selectedCancelReason.label;
    let note = '';
    
    if (selectedCancelReason.label === 'Other') {
      if (!customCancelReason.trim()) {
        Alert.alert('Error', 'Please provide a reason for cancellation');
        return;
      }
      note = customCancelReason.trim();
    }
    
    cancelRide(finalReason, note);
  };

  const cancelRide = async (reason, note) => {
    if (!currentTripId) {
      Alert.alert('Please wait', "Still sending your request - try cancelling again in a moment.");
      setShowCancelModal(false);
      return;
    }
    setIsCancelling(true);
    try {
      await api.post(`/rides/trips/${currentTripId}/cancel/`, {
        reason: reason, 
        note: note 
      });
      
      setShowCancelModal(false);
      setIsBooking(false);
      setBookingStatus(null);
      setCurrentTripId(null);
      Alert.alert("Ride Cancelled", "Your ride request has been cancelled.");
      router.back();
    } catch (err) {
      Alert.alert('Error', 'Failed to cancel the ride on the server.');
    } finally {
      setIsCancelling(false);
    }
  };

  const renderWaitingState = () => (
    <View style={styles.waitingContainer}>
      <View style={styles.waitingOverlay}>
        <View style={styles.waitingCard}>
          <ActivityIndicator size="large" color={Colors.primaryColor} style={styles.waitingSpinner} />
          
          {/* <Text style={styles.waitingTitle}>
            {bookingStatus === "waiting" ? "Finding your driver..." : "Ride Requested"}
          </Text> */}
          
          <Text style={styles.waitingTitle}>
            {bookingStatus === "waiting" ? "Finding your driver..." : 
             bookingStatus === "waiting_pool_approval" ? "Joining Shared Pool..." : 
             "Ride Requested"}
          </Text>

          {(bookingStatus === 'waiting' || bookingStatus === 'waiting_pool_approval') && (
            <View style={styles.waitingTimeContainer}>
              <MaterialIcons name="schedule" size={18} color={Colors.grayColor} />
              <Text style={styles.waitingTimeText}>
                Estimated wait time: 2-5 minutes
              </Text>
            </View>
          )}

          <View style={styles.statusContainer}>
            <View style={[styles.statusDot, { backgroundColor: bookingStatus === 'waiting' ? Colors.primaryColor : Colors.greenColor }]} />
            <Text style={styles.statusText}>
              {bookingStatus === 'waiting' ? 'Searching for drivers...' : 'Driver assignment pending'}
            </Text>
          </View>

          {bookingStatus === 'waiting' && (
            <View style={styles.searchAnimationContainer}>
              <AnimatedDot delay={0} />
              <AnimatedDot delay={300} />
              <AnimatedDot delay={600} />
            </View>
          )}

          {bookingStatus === 'waiting' && (
            <TouchableOpacity 
              style={[styles.cancelWaitingButton, !currentTripId && { opacity: 0.5 }]}
              onPress={() => currentTripId && setShowCancelModal(true)}
            >
              <Text style={styles.cancelWaitingText}>Cancel Request</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );

  const renderCancelReasonModal = () => (
    <Modal
      visible={showCancelModal}
      transparent={true}
      animationType="slide"
      onRequestClose={() => setShowCancelModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.cancelModalContainer}>
          <View style={styles.cancelModalHeader}>
            <Text style={styles.cancelModalTitle}>Cancel Ride</Text>
            <TouchableOpacity onPress={() => setShowCancelModal(false)}>
              <Ionicons name="close" size={24} color={Colors.blackColor} />
            </TouchableOpacity>
          </View>
          
          <Text style={styles.cancelModalSubtitle}>
            Please tell us why you're cancelling
          </Text>
          
          <FlatList
            data={CANCELLATION_REASONS}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.reasonItem,
                  selectedCancelReason?.id === item.id && styles.selectedReasonItem
                ]}
                onPress={() => handleReasonSelect(item)}
              >
                <MaterialIcons 
                  name={item.icon} 
                  size={24} 
                  color={selectedCancelReason?.id === item.id ? Colors.primaryColor : Colors.grayColor} 
                />
                <Text style={[
                  styles.reasonText,
                  selectedCancelReason?.id === item.id && styles.selectedReasonText
                ]}>
                  {item.label}
                </Text>
                {selectedCancelReason?.id === item.id && (
                  <MaterialIcons name="check-circle" size={20} color={Colors.primaryColor} />
                )}
              </TouchableOpacity>
            )}
          />
          
          {selectedCancelReason?.label === 'Other' && (
            <View style={styles.customReasonContainer}>
              <TextInput
                style={styles.customReasonInput}
                placeholder="Please specify your reason..."
                placeholderTextColor={Colors.grayColor}
                value={customCancelReason}
                onChangeText={setCustomCancelReason}
                multiline={true}
                numberOfLines={3}
              />
            </View>
          )}
          
          <View style={styles.cancelModalButtons}>
            <TouchableOpacity
              style={styles.cancelModalKeepButton}
              onPress={() => setShowCancelModal(false)}
            >
              <Text style={styles.cancelModalKeepText}>Keep Ride</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[
                styles.cancelModalConfirmButton,
                (!selectedCancelReason || (selectedCancelReason.label === 'Other' && !customCancelReason.trim())) && 
                styles.disabledCancelButton
              ]}
              onPress={submitCancellation}
              disabled={!selectedCancelReason || (selectedCancelReason.label === 'Other' && !customCancelReason.trim()) || isCancelling}
            >
              {isCancelling ? (
                <ActivityIndicator size="small" color={Colors.whiteColor} />
              ) : (
                <Text style={styles.cancelModalConfirmText}>Confirm Cancellation</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  const renderItem = ({ item }) => (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => setSelectedRide(item.id)}
      style={[styles.rideCard, selectedRide === item.id && styles.selectedRideCard]}
    >
      <View style={styles.rideLeft}>
        <View style={styles.vehicleIconContainer}>
          <Image 
            source={RIDE_ASSETS[item.backendType] || RIDE_ASSETS['default']} 
            style={styles.vehicleImage}
            resizeMode="contain" 
          />
        </View>
        <View style={styles.rideInfo}>
          <Text style={styles.rideName}>{item.name}</Text>
          <Text style={styles.rideType}>{item.type}</Text>
          <View style={styles.etaContainer}>
            <Ionicons name="time-outline" size={14} color={Colors.grayColor} />
            <Text style={styles.etaText}>{item.eta}</Text>
          </View>
        </View>
      </View>
      <View style={styles.rideRight}>
        <View>
          <Text style={styles.amount}>{item.amount}</Text>
          {item.surgeFactor > 1 && <Text style={styles.surgeText}>{item.surgeFactor}x surge</Text>}
        </View>
        <View style={styles.seatsContainer}>
          <Text style={styles.seatCount}>{item.availableSheet} seats max</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={Colors.whiteColor} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Choose Your Ride</Text>
        <TouchableOpacity style={styles.paymentHeaderButton} onPress={() => setShowPaymentModal(true)}>
          <MaterialIcons name="payment" size={24} color={Colors.whiteColor} />
        </TouchableOpacity>
      </View>

      <View style={styles.mapContainer}>
        <MapSection 
          currentLocation={currentLocation} 
          destinationCoords={destinationCoord} 
          showMap={true} 
          mapRef={mapRef} 
          routeCoordinates={routeCoordinates} 
        />
        
        <View style={styles.routeHeaderOverlay}>
          <View style={styles.routePill}>
            <Text style={styles.routeAddress} numberOfLines={1}>{pickupAddress}</Text>
          </View>
          <FontAwesome name="long-arrow-right" color="#000" size={24} />
          <View style={[styles.routePill, { borderColor: '#e71d36', marginLeft: 8 }]}>
            <Text style={styles.routeAddress} numberOfLines={1}>{destinationAddress}</Text>
          </View>
        </View>
      </View>

      <View style={styles.ridesContainer}>
        <Text style={styles.sectionTitle}>Available Rides</Text>
        {availableRides.length === 0 ? (
           <ActivityIndicator size="small" color={Colors.primaryColor} style={{ marginTop: 20 }} />
        ) : (
          <FlatList 
            data={availableRides} 
            keyExtractor={(item) => item.id} 
            renderItem={renderItem} 
            showsVerticalScrollIndicator={false} 
            contentContainerStyle={styles.ridesList} 
          />
        )}
        
        <TouchableOpacity style={styles.paymentMethodDisplay} onPress={() => setShowPaymentModal(true)}>
          <View style={styles.paymentMethodDisplayLeft}>
            <MaterialIcons name={selectedPaymentMethod?.icon || "payment"} size={20} color={selectedPaymentMethod ? Colors.primaryColor : Colors.grayColor} />
            <Text style={styles.paymentMethodDisplayText}>
              {selectedPaymentMethod ? selectedPaymentMethod.name : "Choose Payment Method"}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.confirmButton, (!selectedRide || !selectedPaymentMethod) && styles.disabledButton]}
          disabled={!selectedRide || !selectedPaymentMethod}
          onPress={bookTrip}
        >
          <Text style={styles.confirmButtonText}>
            {selectedRide && selectedPaymentMethod ? `Confirm ${availableRides.find(r => r.id === selectedRide)?.name}` : 'Select Ride & Payment'}
          </Text>
        </TouchableOpacity>
      </View>

      <Modal visible={showPaymentModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Choose Payment Method</Text>
            <TouchableOpacity onPress={() => setShowPaymentModal(false)} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={Colors.blackColor} />
            </TouchableOpacity>
          </View>
          <FlatList
            data={paymentMethods}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.paymentMethodsList}
            renderItem={({ item }) => {
              const isSelected = selectedPaymentMethod?.id === item.id;
              return (
                <TouchableOpacity 
                  style={[
                    styles.paymentMethodCard, 
                    isSelected && { borderColor: Colors.primaryColor, backgroundColor: Colors.primaryColor + '10' }
                  ]} 
                  onPress={() => { 
                    setSelectedPaymentMethod(item); 
                    setShowPaymentModal(false); 
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                    <MaterialIcons 
                      name={item.icon} 
                      size={24} 
                      color={Colors.primaryColor} 
                      style={{ marginRight: Sizes.fixPadding }} 
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.paymentMethodName}>{item.name}</Text>
                      {item.balance && <Text style={{ ...Fonts.primaryColor14Medium, marginTop: 2 }}>{item.balance}</Text>}
                      {item.lastFour && <Text style={{ ...Fonts.grayColor12Medium, marginTop: 2 }}>•••• {item.lastFour}</Text>}
                    </View>
                  </View>
                  {isSelected && <MaterialIcons name="check-circle" size={24} color={Colors.primaryColor} />}
                </TouchableOpacity>
              );
            }}
          />
        </SafeAreaView>
      </Modal>

      {isBooking && renderWaitingState()}
      {showCancelModal && renderCancelReasonModal()}

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  markerImage: {
    width: 40,  // Fixed width for standard ride-sharing UI scale
    height: 40, // Fixed height
  },
  exactDestinationDotDotOuter: {
      width: 26,
      height: 26,
      borderRadius: 13,
      backgroundColor: "rgba(255, 0, 0, 0.2)",
      alignItems: "center",
      justifyContent: "center",
    },
    exactDestinationDotDotInner: {
      width: 16,
      height: 16,
      borderRadius: 8,
      backgroundColor: Colors.redColor,
      borderWidth: 2,
      borderColor: Colors.whiteColor,
    },
  container: { flex: 1, backgroundColor: Colors.whiteColor },
  simpleMarker: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#22C55E', borderWidth: 4, borderColor: '#FF8811', justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: Sizes.fixPadding * 2, paddingVertical: Sizes.fixPadding + 5, backgroundColor: Colors.primaryColor },
  backButton: { padding: Sizes.fixPadding - 5 },
  headerTitle: { ...Fonts.whiteColor18Bold, textAlign: "center" },
  paymentHeaderButton: { padding: Sizes.fixPadding - 5 },
  mapContainer: { flex: 1, position: "relative" },
  webview: { flex: 1 },
  routeHeaderOverlay: { top: Sizes.fixPadding * 2, paddingLeft: 6, flexDirection: "row", alignItems: 'center', position: "absolute", zIndex: 5 },
  routePill: { width: 170, borderColor: '#368f8b', backgroundColor: Colors.whiteColor, borderWidth: 2, borderRadius: 20, marginRight: 8, paddingHorizontal: 10 },
  routeAddress: { ...Fonts.blackColor14SemiBold, fontSize: 14, paddingVertical: 8 },
  ridesContainer: { flex: 1, backgroundColor: Colors.bodyBackColor, borderTopLeftRadius: Sizes.fixPadding * 2, borderTopRightRadius: Sizes.fixPadding * 2, padding: Sizes.fixPadding * 2 },
  sectionTitle: { ...Fonts.blackColor16Bold, marginBottom: Sizes.fixPadding * 1.5 },
  ridesList: { paddingBottom: Sizes.fixPadding },
  rideCard: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: Colors.whiteColor, borderRadius: Sizes.fixPadding, padding: Sizes.fixPadding * 1.5, marginBottom: Sizes.fixPadding, borderWidth: 2, borderColor: "transparent" },
  selectedRideCard: { borderColor: Colors.primaryColor },
  rideLeft: { flexDirection: "row", alignItems: "center", flex: 1 },
  vehicleIconContainer: { width: 80, height: 55, marginRight: Sizes.fixPadding, justifyContent: 'center', alignItems: 'center' },
  vehicleImage: {
    width: '100%',
    height: '100%',
  },
  rideInfo: { flex: 1 },
  rideName: { ...Fonts.blackColor16SemiBold, marginBottom: 2 },
  rideType: { ...Fonts.grayColor13Medium, marginBottom: 4 },
  etaContainer: { flexDirection: "row", alignItems: "center" },
  etaText: { ...Fonts.grayColor12Medium, marginLeft: 4 },
  rideRight: { alignItems: "flex-end" },
  amount: { ...Fonts.blackColor18Bold, marginBottom: Sizes.fixPadding - 5 },
  surgeText: { ...Fonts.redColor10Medium },
  seatsContainer: { flexDirection: "row", alignItems: "center" },
  seatCount: { ...Fonts.grayColor10Medium, marginLeft: 4 },
  paymentMethodDisplay: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: Colors.whiteColor, borderRadius: Sizes.fixPadding, padding: Sizes.fixPadding * 1.5, marginTop: Sizes.fixPadding, borderWidth: 1, borderColor: Colors.lightGrayColor },
  paymentMethodDisplayLeft: { flexDirection: "row", alignItems: "center" },
  paymentMethodDisplayText: { ...Fonts.blackColor14SemiBold, marginLeft: Sizes.fixPadding },
  confirmButton: { backgroundColor: Colors.secondaryColor, borderRadius: Sizes.fixPadding, padding: Sizes.fixPadding + 5, alignItems: "center", marginTop: Sizes.fixPadding },
  disabledButton: { backgroundColor: Colors.lightGrayColor },
  confirmButtonText: { ...Fonts.whiteColor16Bold },
  modalContainer: { flex: 1, backgroundColor: Colors.whiteColor },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: Sizes.fixPadding * 2, paddingVertical: Sizes.fixPadding + 5, borderBottomWidth: 1, borderBottomColor: Colors.lightGrayColor },
  modalTitle: { ...Fonts.blackColor18Bold },
  closeButton: { padding: Sizes.fixPadding - 5 },
  paymentMethodsList: { padding: Sizes.fixPadding * 2 },
  paymentMethodCard: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: Colors.whiteColor, borderRadius: Sizes.fixPadding, padding: Sizes.fixPadding * 1.5, borderWidth: 1, borderColor: Colors.lightGrayColor, flex: 1, marginBottom: 10 },
  paymentMethodName: { ...Fonts.blackColor16SemiBold },
  
  waitingContainer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.7)', zIndex: 1000, justifyContent: 'center', alignItems: 'center' },
  waitingOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Sizes.fixPadding * 2 },
  waitingCard: { backgroundColor: Colors.whiteColor, borderRadius: Sizes.fixPadding * 2, padding: Sizes.fixPadding * 3, width: '100%', alignItems: 'center' },
  waitingSpinner: { marginBottom: Sizes.fixPadding * 2 },
  waitingTitle: { ...Fonts.blackColor20Bold, marginBottom: Sizes.fixPadding },
  waitingMessage: { ...Fonts.grayColor14Medium, textAlign: 'center', marginBottom: Sizes.fixPadding * 1.5 },
  waitingTimeContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.lightGrayColor + '30', paddingHorizontal: Sizes.fixPadding, paddingVertical: Sizes.fixPadding - 2, borderRadius: Sizes.fixPadding, marginBottom: Sizes.fixPadding * 2 },
  waitingTimeText: { ...Fonts.grayColor12Medium, marginLeft: Sizes.fixPadding - 5 },
  statusContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.lightGrayColor + '20', paddingHorizontal: Sizes.fixPadding, paddingVertical: Sizes.fixPadding - 2, borderRadius: Sizes.fixPadding, marginBottom: Sizes.fixPadding * 2 },
  statusDot: { width: 8, height: 8, borderRadius: 4, marginRight: Sizes.fixPadding - 5 },
  statusText: { ...Fonts.grayColor12Medium },
  searchAnimationContainer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginBottom: Sizes.fixPadding * 2 },
  searchDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primaryColor, marginHorizontal: 4 },
  cancelWaitingButton: { backgroundColor: 'transparent', borderWidth: 1, borderColor: Colors.redColor, borderRadius: Sizes.fixPadding, paddingVertical: Sizes.fixPadding, paddingHorizontal: Sizes.fixPadding * 2 },
  cancelWaitingText: { ...Fonts.redColor14Bold },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'flex-end' },
  cancelModalContainer: { backgroundColor: Colors.whiteColor, borderTopLeftRadius: Sizes.fixPadding * 2, borderTopRightRadius: Sizes.fixPadding * 2, padding: Sizes.fixPadding * 2, maxHeight: '80%' },
  cancelModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Sizes.fixPadding },
  cancelModalTitle: { ...Fonts.blackColor20Bold },
  cancelModalSubtitle: { ...Fonts.grayColor14Medium, marginBottom: Sizes.fixPadding * 2 },
  reasonItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: Sizes.fixPadding, paddingHorizontal: Sizes.fixPadding, borderRadius: Sizes.fixPadding, marginBottom: Sizes.fixPadding - 5 },
  selectedReasonItem: { backgroundColor: Colors.primaryColor + '10' },
  reasonText: { ...Fonts.blackColor16Medium, marginLeft: Sizes.fixPadding, flex: 1 },
  selectedReasonText: { ...Fonts.primaryColor16Medium },
  customReasonContainer: { marginTop: Sizes.fixPadding, marginBottom: Sizes.fixPadding },
  customReasonInput: { borderWidth: 1, borderColor: Colors.lightGrayColor, borderRadius: Sizes.fixPadding, padding: Sizes.fixPadding, ...Fonts.blackColor14Medium, minHeight: 80, textAlignVertical: 'top' },
  cancelModalButtons: { flexDirection: 'row', justifyContent: 'space-between', marginTop: Sizes.fixPadding * 2, gap: Sizes.fixPadding },
  cancelModalKeepButton: { flex: 1, paddingVertical: Sizes.fixPadding + 2, borderRadius: Sizes.fixPadding, borderWidth: 1, borderColor: Colors.primaryColor, alignItems: 'center' },
  cancelModalKeepText: { ...Fonts.primaryColor16Bold },
  cancelModalConfirmButton: { flex: 1, paddingVertical: Sizes.fixPadding + 2, borderRadius: Sizes.fixPadding, backgroundColor: Colors.redColor, alignItems: 'center' },
  cancelModalConfirmText: { ...Fonts.whiteColor16Bold },
  disabledCancelButton: { backgroundColor: Colors.lightGrayColor, opacity: 0.7 },
  exactDestinationDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: Colors.grayColor,
    borderWidth: 2,
    borderColor: Colors.whiteColor,
    shadowColor: "#f71c1c",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 4,
  },
  pickupSquare: {
    width: 22,
    height: 22,
    backgroundColor: '#22C55E', // Green
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 5,
  },
  pickupBaseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#22C55E', // Green
    marginTop: -2,
  },currentLocationDotOuter: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "rgba(255, 140, 0, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  currentLocationDotInner: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.secondaryColor,
    borderWidth: 2,
    borderColor: Colors.whiteColor,
  },
  destinationPinContainer: {
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  destinationSquare: {
    width: 22,
    height: 22,
    backgroundColor: Colors.redColor, // Matches your app's secondary color for brand consistency
    // backgroundColor: '#1A202C', // Deep premium dark gray/black (contrasts your green/secondary pickup)
    justifyContent: 'center',
    alignItems: 'center',
    // Drop shadow for a floating, premium effect
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 5,
  },
  destinationInnerSquare: {
    width: 8,
    height: 8,
    backgroundColor: '#FFFFFF',
  },
  destinationStem: {
    width: 3,
    height: 16,
    backgroundColor: '#1A202C',
  },
  destinationBaseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    // backgroundColor: '#1A202C',
    backgroundColor: Colors.secondaryColor, // White dot for a clean, modern look
    marginTop: -2, // Pulls the dot slightly over the stem for a seamless connection
  },
});

export default AvailableRidesScreen;