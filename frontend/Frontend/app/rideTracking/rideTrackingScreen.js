


// import Ionicons from '@expo/vector-icons/Ionicons';
// import AsyncStorage from '@react-native-async-storage/async-storage';
// import { BlurView } from 'expo-blur';
// import { LinearGradient } from 'expo-linear-gradient';
// import * as SecureStore from 'expo-secure-store';
// import * as Location from 'expo-location';
// import { useLocalSearchParams, useRouter } from 'expo-router';
// import React, { useEffect, useRef, useState } from 'react';
// import { Alert, Animated, FlatList, Image, Linking, Modal, ScrollView, Share, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
// import MapView, { Marker } from 'react-native-maps';
// import MapViewDirections from 'react-native-maps-directions';
// import { SafeAreaView } from 'react-native-safe-area-context';
// import { WS_TRACKING_URL } from '../../constants/apiConfig';
// import { Key } from '../../constants/key';
// import { GOOGLE_MAP_ID, LIVE_TRACKING_DELTA, MAP_THEME, ROUTE_LINE_COLOR } from '../../constants/mapTheme';
// import { Colors } from '../../constants/styles';
// import { useSOSEmergency } from '../../hooks/useSOSEmergency';
// import api from '../../services/api';

// const GOOGLE_MAPS_APIKEY = Key.apiKey;
// const WS_BASE = WS_TRACKING_URL;
// const customMapTheme = MAP_THEME;

// export default function ActiverideScreen() {
//   const router = useRouter();
//   const params = useLocalSearchParams();
//   const { rideId, role, pickupLat, pickupLng, dropoffLat, dropoffLng } = params;

//   const mapRef = useRef(null);
//   const wsRef = useRef(null);
//   const locationSubRef = useRef(null);
//   const [otpArray, setOtpArray] = useState({ 0: '', 1: '', 2: '', 3: '' });
//   const otpRefs = useRef([React.createRef(), React.createRef(), React.createRef(), React.createRef()]);
//   const [userId, setUserId] = useState(null);
//   const [rideData, setRideData] = useState(null);
//   const [waypoints, setWaypoints] = useState([]);
//   const [routeCoords, setRouteCoords] = useState([]);
//   const [driverLocation, setDriverLocation] = useState(null);
//   const [otpInputs, setOtpInputs] = useState({});
//   const [pinErrors, setPinErrors] = useState({});
//   const otpCellRefs = useRef({});
//   const shakeAnims = useRef({});
//   const [rideDetails, setRideDetails] = useState(null);
//   const [verificationCode, setVerificationCode] = useState(null);
//   const [completedFare, setCompletedFare] = useState(null);
//   const [hasUnread, setHasUnread] = useState(false);
//   const [tripDetailsVisible, setTripDetailsVisible] = useState(false);
//   const [sosVisible, setSOSVisible] = useState(false);
//   const sos = useSOSEmergency();

//   const [etaMinutes, setEtaMinutes] = useState(null);
//   const [routeKey, setRouteKey] = useState(0);
//   const initialFitDone = useRef(false);
//   const routeOriginRef = useRef(null);
//   const routeFitDone = useRef(false);
//   const [driverUnread, setDriverUnread] = useState({});
//   const [routeOrigin, setRouteOrigin] = useState(null);
//   const [poolRequestVisible, setPoolRequestVisible] = useState(false);
//   const [poolRequest, setPoolRequest] = useState(null);
//   const uidRef = useRef(null);

//   useEffect(() => {
//     initializeScreen();
//     return () => {
//       wsRef.current?.close();
//       locationSubRef.current?.remove();
//     };
//   }, []);

//   useEffect(() => {
//     loadUnreadStatus();
//   }, []);

//   useEffect(() => {
//     if (!routeOrigin && driverLocation) {
//       setRouteOrigin(driverLocation);
//     }
//   }, [driverLocation]);

//   const loadDriverUnreadStatus = async () => {
//     const keys = await AsyncStorage.getAllKeys();
//     const unreadKeys = keys.filter(key => key.startsWith(`chat_unread_${rideId}_`));
//     const unreadMap = {};
//     unreadKeys.forEach(key => {
//       const userId = key.split("_").pop();
//       unreadMap[userId] = true;
//     });
//     setDriverUnread(unreadMap);
//   };

//   const shareTrip = async () => {
//     const response = await api.post(`/rides/trips/${rideId}/share/`);
//     const url = response.data.share_url;
//     await Share.share({ message: `Track my trip live:\n${url}` });
//   };
   
//   const loadUnreadStatus = async () => {
//     const unread = await AsyncStorage.getItem(`chat_unread_${rideId}`);
//     setHasUnread(unread === "true");
//   };

//   useEffect(() => {
//     connectWebSocket();
//     return () => { wsRef.current?.close(); };
//   }, [rideId]);

//   const initializeScreen = async () => {
//     await loadDriverUnreadStatus();
//     const id = await AsyncStorage.getItem('userId');
//     setUserId(id);
//     uidRef.current = id; 
//     await fetchRideDetails();
//     if (role === 'driver') startDriverLocationBroadcast();
//   };

//   const fetchRideDetails = async () => {
//     try {
//       const res = await api.get(`/rides/trips/${rideId}/`);
//       setRideData(res.data);
//       setVerificationCode(res.data.my_pickup_code);

//       if (res.data?.driver_location?.latitude && res.data?.driver_location?.longitude) {
//         setDriverLocation({
//           latitude: parseFloat(res.data.driver_location.latitude),
//           longitude: parseFloat(res.data.driver_location.longitude)
//         });
//       }

//       const locLat = res.data?.driver_location?.latitude || res.data?.pickup_location?.latitude;
//       const locLng = res.data?.driver_location?.longitude || res.data?.pickup_location?.longitude;
//       if (locLat && locLng) {
//         fetchSmartWaypoints(locLat, locLng);
//       }
//     } catch (e) {
//       console.error("Error fetching ride:", e);
//     }
//   };

//   const connectWebSocket = async () => {
//     if (wsRef.current && (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING)) {
//       return;
//     }
  
//     const uid = await AsyncStorage.getItem("userId");
//     const accessToken = await SecureStore.getItemAsync("userToken");

//     if (!uid || !accessToken) return;
//     uidRef.current = uid;
//     wsRef.current = new WebSocket(`${WS_BASE}?token=${encodeURIComponent(accessToken)}`);

//     wsRef.current.onopen = () => {
//       wsRef.current.send(JSON.stringify({ type: 'join_ride', ride_id: rideId }));
//     };

//     wsRef.current.onmessage = (event) => {
//       try {
//         const parsedMessage = JSON.parse(event.data);
//         if (!parsedMessage || !parsedMessage.type) return;
//         const data = parsedMessage.data || {};
//         switch (parsedMessage.type) {
//           case 'driver_location':
//             setDriverLocation({
//               latitude: Number(parsedMessage.latitude),
//               longitude: Number(parsedMessage.longitude),
//               heading: Number(parsedMessage.heading) || 0,
//             });
//             if (parsedMessage.eta_minutes !== undefined) {
//               setEtaMinutes(parsedMessage.eta_minutes);
//             }
//             break;
//             case "pool_join_request":
//               setPoolRequest({
//                 participant_id: parsedMessage.participant_id,
//                 rider_name: parsedMessage.rider_name,
//                 rider_id: parsedMessage.rider_id,
//                 pickup_address:  parsedMessage.pickup_address  || parsedMessage.pickup_location?.address  || parsedMessage.pickup_location?.formatted_address  || null,
// dropoff_address: parsedMessage.dropoff_address || parsedMessage.dropoff_location?.address || parsedMessage.dropoff_location?.formatted_address || null,
// seats: parsedMessage.seats || parsedMessage.passenger_count || 1,
//                 ride_id: parsedMessage.ride_id,
//               });
//               setPoolRequestVisible(true);
//               break;
//           case "route_updated":
//             setWaypoints(parsedMessage.optimized_route);
//             break;
//             case 'ride_status':
//               // if (data.event === "pool_request_pending") {
//               //   setPoolRequest({
//               //     participant_id: data.participant_id,
//               //     rider_name:     data.rider_name || data.user?.first_name || "Pool Rider",
//               //     rider_id:       data.rider_id   || data.user?.id,
//               //     pickup_address:  data.pickup_address  || data.pickup_location?.address  || data.pickup_location?.formatted_address  || null,
//               //     dropoff_address: data.dropoff_address || data.dropoff_location?.address || data.dropoff_location?.formatted_address || null,
//               //     seats:   data.seats || data.passenger_count || 1,
//               //     ride_id: data.ride_id,
//               //   });
//               //   setPoolRequestVisible(true);
//               //   return;
//               // }
//               if (data.eta_minutes) setEtaMinutes(data.eta_minutes);
//               // setRideDetails(data);
//               fetchRideDetails();
            
//               // individual_dropped_off — only redirect THIS rider, not everyone
//               if (data.event === 'individual_dropped_off' && String(data.user_id) === String(uidRef.current)) {
//                 wsRef.current?.close();
//                 setCompletedFare(data.final_fare);
//                 return;
//               }
            
//               // Pickup verified — only redirect the rider whose code was just scanned
//               const verifiedUserId = data?.verified_user_id;
//               if (
//                 data.status === "in_progress" &&
//                 verifiedUserId &&
//                 String(verifiedUserId) === String(uidRef.current)
//               ) {
//                 router.replace({
//                   pathname: "/rideTracking/riderInTripScreen",
//                   params: {
//                     rideId: data.ride_id || rideId,
//                     role: "rider",
//                     pickupLat:  params.pickupLat,
//                     pickupLng:  params.pickupLng,
//                     dropoffLat: params.dropoffLat,
//                     dropoffLng: params.dropoffLng,
//                   }
//                 });
//                 return;
//               }
            
//               if (data.status === 'completed') {
//                 wsRef.current?.close();
//                 setCompletedFare(data.final_fare || rideData?.estimated_fare);
//               }
//               if (data.event === 'passenger_joined_pool') {
//                 fetchRideDetails();
//               }
//               break;
//           case "chat_received":
//             setHasUnread(true);
//             const senderId = parsedMessage.sender_id;
//             setDriverUnread(prev => ({ ...prev, [senderId]: true }));
//             AsyncStorage.setItem(`chat_unread_${rideId}_${senderId}`, "true");
//             break;
//         }
//       } catch (err) {
//         console.error("WebSocket error:", err);
//       }
//     };
//   };

//   const startDriverLocationBroadcast = async () => {
//     const { status } = await Location.requestForegroundPermissionsAsync();
//     if (status !== 'granted') return;

//     const currentLocation = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
//     setDriverLocation({
//       latitude: currentLocation.coords.latitude,
//       longitude: currentLocation.coords.longitude,
//     });

//     locationSubRef.current = await Location.watchPositionAsync(
//       { accuracy: Location.Accuracy.High, timeInterval: 1000, distanceInterval: 1 },
//       (location) => {
//         setDriverLocation({
//           latitude: location.coords.latitude,
//           longitude: location.coords.longitude
//         });

//         if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
//           wsRef.current.send(JSON.stringify({
//             type: "driver_location_update", ride_id: rideId,
//             latitude: location.coords.latitude, longitude: location.coords.longitude,
//             heading: location.coords.heading || 0, speed: location.coords.speed || 0,
//           }));
//         }
//       }
//     );
//   };

//   const getShakeAnim = (id) => {
//     if (!shakeAnims.current[id]) shakeAnims.current[id] = new Animated.Value(0);
//     return shakeAnims.current[id];
//   };

//   const triggerShake = (id) => {
//     const anim = getShakeAnim(id);
//     Animated.sequence([
//       Animated.timing(anim, { toValue: 8, duration: 50, useNativeDriver: true }),
//       Animated.timing(anim, { toValue: -8, duration: 50, useNativeDriver: true }),
//       Animated.timing(anim, { toValue: 6, duration: 50, useNativeDriver: true }),
//       Animated.timing(anim, { toValue: -6, duration: 50, useNativeDriver: true }),
//       Animated.timing(anim, { toValue: 0, duration: 50, useNativeDriver: true }),
//     ]).start();
//   };

//   const initialsOf = (name) => (name ? name.charAt(0).toUpperCase() : '?');

//   const renderPinCells = (value = '') => {
//     return [0, 1, 2, 3].map((i) => {
//       const ch = value[i] || '';
//       const filled = !!ch;
//       return (
//         <View key={i} style={[styles.pinCell, filled && styles.pinCellFilled]}>
//           <Text style={styles.pinDigitText}>{ch}</Text>
//         </View>
//       );
//     });
//   };

//   const verifyRiderOtp = async (participantId, isPrimary) => {
//     try {
//       const code = otpInputs[participantId];
//       if (!code) return Alert.alert("Notice", "Please enter the PIN.");
//       console.log("CODE ENTERED:", code);
//       console.log("RIDE ID:", rideId);
//       console.log("VERIFYING USER ID:", participantId);
  
//       // Pass user_id explicitly so the backend verifies THIS rider's code
//       // against THIS rider's record, the same way dropOffRider already does.
//       // Relying on code-only matching means the frontend never confirms which
//       // participant it intended to verify.
//       const response = await api.post(`/rides/verify-code/`, {
//         ride_id: rideId,
//         code: code,
//         user_id: participantId,
//       });
  
//       console.log(response.data);
//       setPinErrors((prev) => ({ ...prev, [participantId]: false }));
//       Alert.alert("Success", "Code Verified! Rider is now onboard.");
//       fetchRideDetails();
  
//     } catch (e) {
//       console.error("Verification function crashed with error:", e);
//       setPinErrors((prev) => ({ ...prev, [participantId]: true }));
//       triggerShake(participantId);
//       Alert.alert("Error", "Invalid PIN provided.");
//     }
//   };

//   const dropOffRider = async (targetUserId) => {
//     const code = otpInputs[targetUserId];
//     if (!code) return Alert.alert("Notice", "Please enter the rider's drop-off PIN.");
//     try {
//       const res = await api.post(`/rides/trips/${rideId}/dropoff_user/`, { user_id: targetUserId, code });
//       setPinErrors((prev) => ({ ...prev, [targetUserId]: false }));
//       Alert.alert("Dropped Off", `Fare to collect: R${res.data.fare}`);

//       if (res.data.status === 'ride_fully_completed') {
//         router.replace('/(driverTabs)/home/homeScreen');
//       } else {
//         fetchRideDetails();
//       }
//     } catch (e) {
//       setPinErrors((prev) => ({ ...prev, [targetUserId]: true }));
//       triggerShake(targetUserId);
//       if (e.response?.status === 400) {
//         Alert.alert("Error", e.response?.data?.error || "Invalid drop-off PIN.");
//       } else {
//         Alert.alert("Error", "Could not complete drop off.");
//       }
//     }
//   };

//   useEffect(() => {
//     if (completedFare !== null) {
//       setTimeout(() => {
//         router.replace({
//           pathname: '/fareSummary/fareSummaryScreen',
//           params: { fare: completedFare, rideId, role }
//         });
//       }, 100);
//     }
//   }, [completedFare]);

//   const openChat = async () => {
//     setHasUnread(false);
//     await AsyncStorage.removeItem(`chat_unread_${rideId}`);
//     router.push({
//       pathname: "/Chat/chatScreen",
//       params: { trip_id: rideId, role: role, target_user_id: rideData?.driver?.id }
//     });
//   };

//   const callDriver = () => {
//     if (rideData?.driver?.phone_number) {
//       Linking.openURL(`tel:${rideData.driver.phone_number}`);
//     } else {
//       Alert.alert("Notice", "Driver phone number unavailable.");
//     }
//   };

//   const fetchSmartWaypoints = async (lat, lng) => {
//     try {
//       const res = await api.get(`/rides/trips/${rideId}/smart_waypoints/?lat=${lat}&lng=${lng}`);
//       setWaypoints(res.data.optimized_route);
//     } catch (e) {
//       console.error("Error fetching waypoints:", e);
//     }
//   };

//   useEffect(() => {
//     if (initialFitDone.current || !driverLocation || !pickupLat || !pickupLng || !mapRef.current) return;
//     initialFitDone.current = true;
//     mapRef.current.fitToCoordinates(
//       [{ latitude: Number(driverLocation.latitude), longitude: Number(driverLocation.longitude) }, { latitude: Number(pickupLat), longitude: Number(pickupLng) }],
//       { edgePadding: { top: 150, right: 80, bottom: 350, left: 80 }, animated: true }
//     );
//   }, [driverLocation]);

//   const getFilteredWaypointsForRider = () => {
//     if (role === 'driver') return waypoints;
//     const myDropoffIndex = waypoints.findIndex(w => String(w.user_id) === String(userId) && w.action === 'dropoff');
//     if (myDropoffIndex === -1) return waypoints;
//     return waypoints.slice(0, myDropoffIndex + 1);
//   };

//   const acceptPoolRequest = async () => {
//     await api.post("/rides/pool-request/accept/", { participant_id: poolRequest.participant_id });
//     setPoolRequestVisible(false);
//     fetchRideDetails();
//   };

//   const declinePoolRequest = async () => {
//     await api.post("/rides/pool-request/decline/", { participant_id: poolRequest.participant_id });
//     setPoolRequestVisible(false);
//   };

//   const getRiderNumber = (userId) => {
//     if (!rideData) return null;
//     if (String(rideData.rider?.id) === String(userId)) return 1;
//     const acceptedParticipants = (rideData.participants || []).filter(
//       (p) => p.status === 'accepted' || p.status === 'picked_up'
//     );
//     const index = acceptedParticipants.findIndex((p) => String(p.user.id) === String(userId));
//     return index === -1 ? null : index + 2;
//   };

//   // Mirrors getRiderNumber's matching logic (primary rider vs pool
//   // participant) but resolves the rider's first name instead of their
//   // queue position - used so map pin labels read "Asha Pickup" instead of
//   // "Rider 1 Pickup". Falls back to "Rider N" only if first_name is
//   // genuinely missing from the API response, so the label never goes
//   // fully blank.
//   const getRiderName = (userId) => {
//     if (!rideData) return null;
//     if (String(rideData.rider?.id) === String(userId)) {
//       return rideData.rider?.first_name || `Rider ${getRiderNumber(userId) ?? ''}`;
//     }
//     const participant = (rideData.participants || []).find(
//       (p) => String(p.user?.id) === String(userId)
//     );
//     if (participant) {
//       return participant.user?.first_name || `Rider ${getRiderNumber(userId) ?? ''}`;
//     }
//     return `Rider ${getRiderNumber(userId) ?? ''}`;
//   };

//   // Formats backend distance_meters into "650 m" under 1km, otherwise
//   // "3.2 km" - no existing distance formatter elsewhere in this file, so
//   // every place that shows a stop's distance routes through this one
//   // function for consistent formatting.
//   const formatStopDistance = (distanceMeters) => {
//     if (distanceMeters === null || distanceMeters === undefined) return null;
//     if (distanceMeters < 1000) return `${Math.round(distanceMeters)} m`;
//     return `${(distanceMeters / 1000).toFixed(1)} km`;
//   };

//   const formatStopEta = (etaMinutesValue) => {
//     if (etaMinutesValue === null || etaMinutesValue === undefined) return null;
//     return `${etaMinutesValue} min`;
//   };

//   // Looks up this specific stop's distance/eta from the waypoints array
//   // pushed by the backend (compute_optimized_route -> route_updated /
//   // smart_waypoints). Matched on user_id + action ('pickup' vs 'dropoff')
//   // since the same rider has two separate stops with two separate
//   // distances once they're picked up but not yet dropped off.
//   const getStopData = (userId, action) => {
//     return waypoints.find(
//       (w) => String(w.user_id) === String(userId) && w.action === action
//     ) || null;
//   };

//   const renderMap = () => {
//     if (!rideData) return null;
//     const safePickupLat = pickupLat ? parseFloat(pickupLat) : null;
//     const safePickupLng = pickupLng ? parseFloat(pickupLng) : null;
//     const hasValidPickup = safePickupLat && safePickupLng;
//     const safeDriverLat = driverLocation?.latitude ? parseFloat(driverLocation.latitude) : null;
//     const safeDriverLng = driverLocation?.longitude ? parseFloat(driverLocation.longitude) : null;
//     const hasValidDriver = safeDriverLat && safeDriverLng;

//     if (!routeOriginRef.current && hasValidDriver) {
//       routeOriginRef.current = { latitude: safeDriverLat, longitude: safeDriverLng };
//     }

//     let displayWaypoints = [];
//     if (role === "rider") {
//       displayWaypoints = typeof getFilteredWaypointsForRider === "function" ? getFilteredWaypointsForRider() : (waypoints || []);
//     } else {
//       displayWaypoints = waypoints || [];
//     }

//     const destination = displayWaypoints.length > 0 ? displayWaypoints[displayWaypoints.length - 1] : null;
//     const viaPoints = displayWaypoints.slice(0, -1).map(wp => ({ latitude: parseFloat(wp.latitude), longitude: parseFloat(wp.longitude) }));
//     const initialLat = safeDriverLat || safePickupLat || 12.9550;
//     const initialLng = safeDriverLng || safePickupLng || 77.7129;

//     return (
//       <MapView
//         ref={mapRef}
//         style={styles.webview}
//         mapId={GOOGLE_MAP_ID}
//         customMapStyle={customMapTheme}
//         initialRegion={{
//           latitude: initialLat,
//           longitude: initialLng,
//           latitudeDelta: LIVE_TRACKING_DELTA,
//           longitudeDelta: LIVE_TRACKING_DELTA,
//         }}
//       >
//         {hasValidDriver && (
//           <Marker
//             // coordinate={{ latitude: Number(driverLocation.latitude), longitude: Number(driverLocation.longitude) }}
//             coordinate={{ latitude: safeDriverLat, longitude: safeDriverLng }}
//             flat={true}
//             rotation={driverLocation.heading || 0}
//             anchor={{ x: 0.5, y: 0.5 }}
//           >
//             <Image
//               source={require("../../assets/images/car.png")}
//               style={{ width: 42, height: 42, resizeMode: 'contain' }}
//             />
//           </Marker>
//         )}

//         {role === "rider" && hasValidPickup && (
//           <Marker coordinate={{ latitude: safePickupLat, longitude: safePickupLng }} anchor={{ x: 0.5, y: 1 }}>
//             <View style={styles.simpleMarker}>
//               <Ionicons name="person" size={18} color="white" />
//             </View>
//           </Marker>
//         )}

//         {role === "driver" && displayWaypoints.map((wp, index) => {
//           const isPickup = wp.action === 'pickup';
//           const lat = parseFloat(wp.latitude);
//           const lng = parseFloat(wp.longitude);
//           if (isNaN(lat) || isNaN(lng)) return null;
//           const riderNumber = getRiderNumber(wp.user_id);
//           const riderName = getRiderName(wp.user_id);
//           const pinColor = isPickup ? Colors.successGreen : Colors.secondaryColor;

//           // wp already carries distance_meters/eta_minutes directly from
//           // the backend (compute_optimized_route), so this reads straight
//           // off the waypoint rather than calling getStopData again - kept
//           // as a fallback lookup only in case a given push omitted it.
//           const distanceLabel = formatStopDistance(wp.distance_meters) ?? formatStopDistance(getStopData(wp.user_id, wp.action)?.distance_meters);
//           const etaLabel = formatStopEta(wp.eta_minutes) ?? formatStopEta(getStopData(wp.user_id, wp.action)?.eta_minutes);

//           return (
//             <Marker key={`wp-${index}`} coordinate={{ latitude: lat, longitude: lng }} anchor={{ x: 0.5, y: 1 }}>
//               <View style={styles.teardropMarkerWrap}>
//                 {/* Label tag: rider's name + stop type on line 1, distance ·
//                     eta on line 2 (feature 1/3 - live distance/ETA shown
//                     directly on the map for every pending pickup, not just
//                     the nearest). Name replaces the old "Rider N" text -
//                     the numbered badge stays on the pin itself below for
//                     quick visual scanning against the Passenger Queue list. */}
//                 <View style={styles.teardropLabelTag}>
//                   <Text numberOfLines={1} style={styles.teardropLabelTitle}>
//                     {`${riderName} · ${isPickup ? 'Pickup' : 'Dropoff'}`}
//                   </Text>
//                   {(distanceLabel || etaLabel) && (
//                     <Text numberOfLines={1} style={styles.teardropLabelSub}>
//                       {[distanceLabel, etaLabel].filter(Boolean).join(' · ')}
//                     </Text>
//                   )}
//                 </View>

//                 {/* True teardrop: a square rotated 45°, three corners
//                     rounded, one left sharp to form the downward point - a
//                     single continuous pin shape rather than a circle sitting
//                     on top of a separate triangle needle. */}
//                 <View style={[styles.teardropPin, { backgroundColor: pinColor }]}>
//                   <View style={styles.teardropPinInner}>
//                     <Text style={styles.teardropPinNumber}>{riderNumber ?? '?'}</Text>
//                   </View>
//                 </View>
//                 {/* Small anchor dot exactly at the coordinate the pin
//                     points to, so the precise pickup/dropoff spot is
//                     unambiguous even when zoomed out. */}
//                 <View style={styles.teardropAnchorDot} />
//               </View>
//             </Marker>
//           );
//         })}

//         {role === "rider" ? (
//           hasValidDriver && hasValidPickup && (
//             <MapViewDirections
//               key={routeKey}
//               origin={routeOrigin}
//               destination={{ latitude: safePickupLat, longitude: safePickupLng }}
//               apikey={GOOGLE_MAPS_APIKEY}
//               strokeWidth={5}
//               strokeColor={ROUTE_LINE_COLOR}
//               onReady={(result) => {
//                 if (routeFitDone.current) return;
//                 routeFitDone.current = true;
//                 mapRef.current?.fitToCoordinates(result.coordinates, { edgePadding: { top: 120, right: 80, bottom: 350, left: 80 }, animated: true });
//               }}
//             />
//           )
//         ) : (
//           hasValidDriver && destination && (
//             <MapViewDirections
//               origin={routeOrigin}
//               waypoints={viaPoints}
//               destination={{ latitude: parseFloat(destination.latitude), longitude: parseFloat(destination.longitude) }}
//               apikey={GOOGLE_MAPS_APIKEY}
//               strokeWidth={5}
//               strokeColor={ROUTE_LINE_COLOR}
//               optimizeWaypoints={false}
//               onReady={(result) => {
//                 if (routeFitDone.current) return;
//                 routeFitDone.current = true;
//                 mapRef.current?.fitToCoordinates(result.coordinates, { edgePadding: { top: 120, right: 80, bottom: 350, left: 80 }, animated: true });
//               }}
//             />
//           )
//         )}
//       </MapView>
//     );
//   };

//   if (!rideData) return (
//     <SafeAreaView style={styles.loadingContainer}>
//       <Text style={styles.loadingText}>Loading Trip Data...</Text>
//     </SafeAreaView>
//   );

//   // ==========================================
//   // DRIVER UI
//   // ==========================================
//   if (role === 'driver') {
//     let allRiders = [];
//     if (rideData.status !== 'completed' && rideData.status !== 'cancelled') {
//       allRiders.push({
//         id: rideData.rider.id,
//         name: rideData.rider.first_name || 'Primary Rider',
//         status: rideData.rider_pickup_status || 'accepted',
//         isPrimary: true,
//         // pickup: rideData.pickup_address,
//         // dropoff: rideData.dropoff_address
//         pickup:  rideData.pickup_address  || rideData.pickup_location?.address  || rideData.pickup_location?.formatted_address  || "Pickup unavailable",
// dropoff: rideData.dropoff_address || rideData.dropoff_location?.address || rideData.dropoff_location?.formatted_address || "Dropoff unavailable",
//       });
//     }
    
//     rideData.participants?.forEach(p => {
//       if (p.status === 'accepted' || p.status === 'picked_up') {
        
//         const pPickup  = p.pickup_address  || p.pickup_location?.address  || p.pickup_location?.formatted_address  || "Pickup unavailable";
// const pDropoff = p.dropoff_address || p.dropoff_location?.address || p.dropoff_location?.formatted_address || "Dropoff unavailable";
// allRiders.push({ 
//   id: p.user.id, name: p.user.first_name || 'Pool Rider', status: p.status, 
//   isPrimary: false, pickup: pPickup, dropoff: pDropoff
// });
// // allRiders.push({ 
//         //   id: p.user.id, name: p.user.first_name || 'Pool Rider', status: p.status, 
//         //   isPrimary: false, pickup: p.pickup_address, dropoff: p.dropoff_address
//         // });
//       }
//     });

//     return (
//       <View style={styles.container}>
//         <Modal visible={poolRequestVisible} transparent animationType="slide">
//           <View style={styles.modalOverlay}>
//             <View style={styles.premiumCard}>
//               <View style={styles.headerIndicator} />
//               <View style={styles.cardHeader}>
//                 <View>
//                   <Text style={styles.newRequestText}>POOL RIDE REQUEST</Text>
//                   <Text style={styles.distanceSubtext}>Additional passenger wants to join</Text>
//                 </View>
//                 <View style={styles.fareContainer}>
//                   <Ionicons name="people" size={22} color="#10B981" />
//                 </View>
//               </View>
//               <View style={styles.routeContainer}>
//                 <View style={styles.routeTimeline}>
//                   <View style={[styles.timelineDot, { backgroundColor: "#22C55E" }]} />
//                   <View style={styles.verticalDivider} />
//                   <View style={[styles.timelineDot, { backgroundColor: "#EF4444" }]} />
//                 </View>
//                 <View style={styles.addressWrapper}>
//                   <View style={styles.addressNode}>
//                     <Text style={styles.addressLabel}>RIDER</Text>
//                     <Text style={styles.addressValue}>{poolRequest?.rider_name}</Text>
//                   </View>
//                   <View style={[styles.addressNode, { marginTop: 16 }]}>
//                     <Text style={styles.addressLabel}>PICKUP LOCATION</Text>
//                     {/* <Text style={styles.addressValue}>{poolRequest?.pickup_address || "Pickup unavailable"}</Text> */}
//                     <Text style={styles.addressValue}>{poolRequest?.pickup_address || poolRequest?.pickup_location?.address || "Pickup address unmapped"}</Text>

//                   </View>
//                   <View style={[styles.addressNode, { marginTop: 16 }]}>
//                     <Text style={styles.addressLabel}>DROPOFF LOCATION</Text>
//                     <Text style={styles.addressValue}>{poolRequest?.dropoff_address || "Dropoff unavailable"}</Text>
//                   </View>
//                   <View style={[styles.addressNode, { marginTop: 16 }]}>
//                     <Text style={styles.addressLabel}>SEATS</Text>
//                     <Text style={styles.addressValue}>{poolRequest?.seats}</Text>
//                   </View>
//                 </View>
//               </View>
//               <View style={styles.actionButtonGroup}>
//                 <TouchableOpacity style={styles.declineButton} onPress={declinePoolRequest}>
//                   <Text style={styles.declineButtonText}>Decline</Text>
//                 </TouchableOpacity>
//                 <TouchableOpacity style={styles.acceptButton} onPress={acceptPoolRequest}>
//                   <Text style={styles.acceptButtonText}>Accept Rider</Text>
//                 </TouchableOpacity>
//               </View>
//             </View>
//           </View>
//         </Modal>

//         <View style={styles.mapContainer}>
//           {renderMap()}
//         </View>

//         <View style={styles.driverBottomSheet}>
//           <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
//           <View style={styles.sheetTint} />
//           <View style={{ flex: 1 }}>
//             <View style={styles.dragHandleV2} />
//             <View style={styles.sheetHeaderRowV2}>
//               <View>
//                 <Text style={styles.sheetTitleV2}>Passenger Queue</Text>
//                 <Text style={styles.sheetSubtitleV2}>{allRiders.length} active rider{allRiders.length === 1 ? '' : 's'}</Text>
//               </View>
//               <View style={styles.queueBadgeV2}>
//                 <Ionicons name="people" size={16} color="#8A6D1C" />
//                 <Text style={styles.queueBadgeTextV2}>{allRiders.length}</Text>
//               </View>
//             </View>

//             <FlatList
//               data={allRiders}
//               keyExtractor={(item) => item.id.toString()}
//               showsVerticalScrollIndicator={true}
//               style={{ flex: 1 }}
//               contentContainerStyle={{ paddingBottom: 30, paddingHorizontal: 20 }}
//               renderItem={({ item, index }) => {
//                 const isWaitingForPickup = ['driver_assigned', 'driver_arriving', 'arrived', 'accepted'].includes(item.status);
//                 const isInTransit = ['in_progress', 'picked_up'].includes(item.status);
//                 const riderNumber = getRiderNumber(item.id) ?? index + 1;
//                 const pinValue = otpInputs[item.id] || '';
//                 const hasPinError = !!pinErrors[item.id];

//                 return (
//                   <View style={styles.riderCardV2}>
//                     <View style={styles.riderHeaderRowV2}>
//                       <View style={styles.numberColumnV2}>
//                         <View style={styles.numberPillV2}><Text style={styles.numberPillTextV2}>{riderNumber}</Text></View>
//                         <LinearGradient colors={['#0A2E24', 'rgba(10,46,36,0)']} style={styles.numberLineV2} />
//                       </View>
//                       <LinearGradient colors={['#1B6B4A', '#0A2E24']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.avatarV2}>
//                         <Text style={styles.avatarTextV2}>{initialsOf(item.name)}</Text>
//                       </LinearGradient>
//                       <View style={{ flex: 1 }}>
//                         <Text style={styles.riderNameV2}>{item.name}</Text>
//                         <View style={styles.roleBadgeV2}>
//                           <Text style={styles.roleBadgeTextV2}>{item.isPrimary ? "Primary trip" : "Pool rider"}</Text>
//                         </View>
//                       </View>
//                       <TouchableOpacity style={styles.chatBtnV2} onPress={async () => {
//                           setDriverUnread(prev => ({ ...prev, [item.id]: false }));
//                           await AsyncStorage.removeItem(`chat_unread_${rideId}_${item.id}`);
//                           router.push({ pathname: "/Chat/chatScreen", params: { trip_id: rideId, role: "driver", target_user_id: item.id } });
//                       }}>
//                         <Ionicons name="chatbubble-outline" size={18} color={Colors.primaryColor} />
//                         {driverUnread[item.id] && <View style={styles.chatUnreadDotV2} />}
//                       </TouchableOpacity>
//                     </View>
//                     <View style={styles.dividerV2} />
//                     <View style={styles.tripDetailsV2}>
//                       <View style={styles.detailRowV2}>
//                         <View style={styles.pickupDotV2} />
//                         <View style={{ flex: 1 }}>
//                           <Text style={styles.detailLabelV2}>Pickup</Text>
//                           <Text style={styles.detailAddressV2} numberOfLines={1}>{item.pickup || "Pickup unavailable"}</Text>
//                         </View>
//                       </View>
//                       <View style={[styles.detailRowV2, { marginBottom: 13 }]}>
//                         <View style={styles.dropoffDotV2} />
//                         <View style={{ flex: 1 }}>
//                           <Text style={styles.detailLabelV2}>Drop-off</Text>
//                           <Text style={styles.detailAddressV2} numberOfLines={1}>{item.dropoff || "Destination hidden"}</Text>
//                         </View>
//                       </View>
//                       <View style={[styles.statusRowV2, { backgroundColor: isInTransit ? 'rgba(91,201,160,0.1)' : 'rgba(232,163,61,0.1)' }]}>
//                         <View style={styles.statusRowLeftV2}>
//                           <View style={[styles.statusDotV2, { backgroundColor: isInTransit ? '#5BC9A0' : '#E8A33D' }]} />
//                           <Text style={styles.statusLabelV2}>Live status</Text>
//                         </View>
//                         <Text style={[styles.statusValueV2, { color: isInTransit ? '#1B8C5A' : '#C99A2E' }]}>
//                           {item.status.replace(/_/g, ' ').toUpperCase()}
//                         </Text>
//                       </View>
//                     </View>
//                     {isWaitingForPickup && (
//                       <View style={styles.actionZoneV2}>
//                         {(() => {
//                           const pickupStop = getStopData(item.id, 'pickup');
//                           const pickupDistanceLabel = formatStopDistance(pickupStop?.distance_meters);
//                           const pickupEtaLabel = formatStopEta(pickupStop?.eta_minutes);
//                           if (!pickupDistanceLabel && !pickupEtaLabel) return null;
//                           return (
//                             <View style={styles.transitCardV2}>
//                               <View style={styles.transitLeftV2}>
//                                 <Ionicons name="navigate-outline" size={20} color="#E8A33D" />
//                                 <Text style={styles.transitTextV2}>
//                                   {pickupDistanceLabel ? `${pickupDistanceLabel} to pickup` : 'En route to pickup'}
//                                 </Text>
//                               </View>
//                               {pickupEtaLabel && (
//                                 <View style={styles.transitEtaRowV2}>
//                                   <Text style={styles.transitEtaNumV2}>{pickupStop.eta_minutes}</Text>
//                                   <Text style={styles.transitEtaUnitV2}>min</Text>
//                                 </View>
//                               )}
//                             </View>
//                           );
//                         })()}
//                         <Text style={styles.pinLabelV2}>Enter 4-digit PIN from rider</Text>
//                         <View style={styles.pinCellsWrapV2}>
//                           <Animated.View style={[styles.pinCellsRowV2, { transform: [{ translateX: getShakeAnim(item.id) }] }]}>
//                             {renderPinCells(pinValue)}
//                           </Animated.View>
//                           <TextInput
//                             ref={(ref) => { otpCellRefs.current[item.id] = ref; }}
//                             value={pinValue}
//                             onChangeText={(val) => {
//                               setOtpInputs({ ...otpInputs, [item.id]: val.replace(/\D/g, '').slice(0, 4) });
//                               setPinErrors((prev) => ({ ...prev, [item.id]: false }));
//                             }}
//                             keyboardType="number-pad"
//                             maxLength={4}
//                             style={styles.hiddenPinInputV2}
//                           />
//                         </View>
//                         {hasPinError && <Text style={styles.pinErrorTextV2}>Incorrect PIN — ask rider to check their app</Text>}
//                         <TouchableOpacity onPress={() => verifyRiderOtp(item.id, item.isPrimary)} activeOpacity={0.9}>
//                           <LinearGradient colors={['#EFB155', '#E8A33D']} style={styles.verifyCtaV2}>
//                             <Ionicons name="shield-checkmark" size={19} color="#2A1F06" />
//                             <Text style={styles.verifyCtaTextV2}>Verify PIN &amp; start trip</Text>
//                           </LinearGradient>
//                         </TouchableOpacity>
//                       </View>
//                     )}
//                     {isInTransit && (
//                       <View style={styles.actionZoneV2}>
//                         {(() => {
//                           // Was reading the single global etaMinutes state,
//                           // which the backend always sends as null/None for
//                           // the driver (see consumers.py driver_location
//                           // event) - this rider's own dropoff-leg figure
//                           // lives in waypoints instead, same as the pickup
//                           // card above.
//                           const dropoffStop = getStopData(item.id, 'dropoff');
//                           const dropoffDistanceLabel = formatStopDistance(dropoffStop?.distance_meters);
//                           return (
//                             <View style={styles.transitCardV2}>
//                               <View style={styles.transitLeftV2}>
//                                 <Ionicons name="checkmark-circle-outline" size={20} color="#5BC9A0" />
//                                 <Text style={styles.transitTextV2}>
//                                   {dropoffDistanceLabel ? `On board · ${dropoffDistanceLabel} to drop-off` : 'Rider on board · In transit'}
//                                 </Text>
//                               </View>
//                               <View style={styles.transitEtaRowV2}>
//                                 <Text style={styles.transitEtaNumV2}>{dropoffStop?.eta_minutes ?? '--'}</Text>
//                                 <Text style={styles.transitEtaUnitV2}>min</Text>
//                               </View>
//                             </View>
//                           );
//                         })()}
//                         <Text style={styles.pinLabelV2}>Enter 4-digit drop-off PIN from rider</Text>
//                         <View style={styles.pinCellsWrapV2}>
//                           <Animated.View style={[styles.pinCellsRowV2, { transform: [{ translateX: getShakeAnim(item.id) }] }]}>
//                             {renderPinCells(pinValue)}
//                           </Animated.View>
//                           <TextInput
//                             ref={(ref) => { otpCellRefs.current[item.id] = ref; }}
//                             value={pinValue}
//                             onChangeText={(val) => {
//                               setOtpInputs({ ...otpInputs, [item.id]: val.replace(/\D/g, '').slice(0, 4) });
//                               setPinErrors((prev) => ({ ...prev, [item.id]: false }));
//                             }}
//                             keyboardType="number-pad"
//                             maxLength={4}
//                             style={styles.hiddenPinInputV2}
//                           />
//                         </View>
//                         {hasPinError && <Text style={styles.pinErrorTextV2}>Incorrect PIN — ask rider to check their app</Text>}
//                         <TouchableOpacity onPress={() => dropOffRider(item.id)} activeOpacity={0.9}>
//                           <LinearGradient colors={['#1B6B4A', '#0A2E24']} style={styles.dropoffCtaV2}>
//                             <Ionicons name="arrow-forward-circle-outline" size={20} color="#E8A33D" />
//                             <Text style={styles.dropoffCtaTextV2}>Complete drop-off</Text>
//                           </LinearGradient>
//                         </TouchableOpacity>
//                       </View>
//                     )}
//                   </View>
//                 );
//               }}
//             />
//           </View>
//         </View>
//       </View>
//     );
//   }

//   // ==========================================
//   // RIDER UI
//   // ==========================================
//   const vehicleData = rideData?.vehicle || {};
//   const driverData = rideData?.driver || {};
//  // For pool rides, find this user's own participant record so they see their
// // own pickup/dropoff, not the primary rider's.
// const myParticipant = rideData?.participants?.find(
//   p => String(p.user?.id) === String(userId)
// );
// const pickupAddress = myParticipant
//   ? (myParticipant.pickup_address || myParticipant.pickup_location?.address || myParticipant.pickup_location?.formatted_address || rideData?.pickup_address || "Loading...")
//   : (rideData?.pickup_address || params?.pickupAddress || "Loading...");
// const dropoffAddress = myParticipant
//   ? (myParticipant.dropoff_address || myParticipant.dropoff_location?.address || myParticipant.dropoff_location?.formatted_address || rideData?.dropoff_address || "Loading...")
//   : (rideData?.dropoff_address || params?.dropoffAddress || "Loading...");
//   const fareAmount = rideData?.estimated_fare || 0;
//   const rideServerObject = { ...rideData, ...rideDetails };

//   return (
//     <SafeAreaView style={styles.container}>
//       <View style={styles.mapContainer}>
//         {renderMap()}
//       </View>

//       <TouchableOpacity style={styles.sosButton} onPress={() => setSOSVisible(true)}>
//         <Ionicons name="shield" size={28} color="#FFF" />
//         <Text style={styles.sosText}>SOS</Text>
//       </TouchableOpacity>

//       <View style={styles.bottomSheet}>
//         <ScrollView showsVerticalScrollIndicator={false}>
//           <View style={styles.statusContainer}>
//             {(rideServerObject?.status === "driver_assigned" || rideServerObject?.status === "driver_arriving" || rideServerObject?.status === "arrived") ? (
//               <>
//                 <Text style={styles.etaText}>{etaMinutes !== null && etaMinutes !== undefined ? `${etaMinutes} min` : "-- min"}</Text>
//                 <Text style={styles.arrivingText}>{rideServerObject?.status === "arrived" ? "Driver arrived" : "Driver arriving"}</Text>
//               </>
//             ) : (
//               <Text style={styles.statusText}>{rideServerObject?.status ? rideServerObject.status.replaceAll("_", " ") : "Locating your ride..."}</Text>
//             )}
//           </View>

//           <View style={styles.verificationRow}>
//             <View style={styles.vehicleInfoBlock}>
//               <Text style={styles.vehicleNumberBig}>{vehicleData.license_plate || vehicleData.vehicle_number || "Awaiting..."}</Text>
//               <Text style={styles.vehicleModelSmall}>{vehicleData.color} {vehicleData.model || vehicleData.make || "Vehicle Assigned"}</Text>
//             </View>
//             <View style={styles.codeSection}>
//               <Text style={styles.codeLabel}>Verification Code</Text>
//               <View style={styles.codeContainer}><Text style={styles.codeText}>{verificationCode}</Text></View>
//             </View>
//           </View>

//           <View style={styles.driverCard}>
//             <View style={styles.driverInfoContainer}>
//               <Text style={styles.driverName}>{driverData.first_name || driverData.full_name || "Assigned Driver"}</Text>
//               <Text style={styles.driverPhone}>{driverData.phone || driverData.phone_number || "Retrieving..."}</Text>
//             </View>
//             <View style={styles.actionButtons}>
//               <TouchableOpacity style={styles.chatButton} onPress={openChat}>
//                 <Ionicons name="chatbubble" size={20} color="#fff" />
//                 {hasUnread && <View style={styles.chatUnreadDotV2} />}
//               </TouchableOpacity>
//               <TouchableOpacity style={styles.callButton} onPress={callDriver}>
//                 <Ionicons name="call" size={22} color="#fff" />
//               </TouchableOpacity>
//             </View>
//           </View>

//           <Text style={styles.sectionTitle}>Trip Details</Text>
//           <TouchableOpacity style={styles.detailCard} onPress={() => setTripDetailsVisible(true)}>
//             <View style={styles.tripHeader}>
//               <Text style={styles.tripTitle}>Trip Details</Text>
//               <Ionicons name="chevron-up" size={20} color="#666" />
//             </View>
//             <View style={{ marginTop: 10 }}>
//               <Text numberOfLines={1} style={styles.value}>🟢 {pickupAddress}</Text>
//               <View style={{ width: 1, height: 18, backgroundColor: "#ccc", marginLeft: 7, marginVertical: 4 }} />
//               <Text numberOfLines={1} style={styles.value}>📍 {dropoffAddress}</Text>
//             </View>
//           </TouchableOpacity>
//         </ScrollView>

//         <Modal visible={tripDetailsVisible} transparent animationType="slide" onRequestClose={() => setTripDetailsVisible(false)}>
//           <View style={styles.modalOverlay}>
//             <View style={styles.bottomModal}>
//               <View style={styles.dragHandle} />
//               <View style={styles.modalHeader}>
//                 <Text style={styles.modalTitle}>Trip Details</Text>
//                 <TouchableOpacity onPress={() => setTripDetailsVisible(false)}>
//                   <Ionicons name="close" size={24} color="#000" />
//                 </TouchableOpacity>
//               </View>
//               <ScrollView>
//                 <View style={styles.divider} />
//                 <Text style={styles.modalLabel}>Pickup Location</Text>
//                 <Text style={styles.modalValue}>{pickupAddress}</Text>
//                 <View style={styles.divider} />
//                 <Text style={styles.modalLabel}>Destination</Text>
//                 <Text style={styles.modalValue}>{dropoffAddress}</Text>
//                 <View style={styles.divider} />
//                 <Text style={styles.modalLabel}>Fare Amount</Text>
//                 <Text style={styles.modalFare}>R {parseFloat(fareAmount).toFixed(2)}</Text>
//                 <View style={styles.divider} />
//                 <TouchableOpacity style={{ backgroundColor: "#FF8811", paddingVertical: 14, borderRadius: 12, marginTop: 15, flexDirection: "row", justifyContent: "center", alignItems: "center" }} onPress={shareTrip}>
//                   <Ionicons name="share-social" size={20} color="#fff" style={{ marginRight: 8 }} />
//                   <Text style={{ color: "#fff", fontWeight: "700", fontSize: 16 }}>Share Trip</Text>
//                 </TouchableOpacity>
//               </ScrollView>
//             </View>
//           </View>
//         </Modal>

//         <Modal visible={sosVisible} transparent animationType="slide">
//           <View style={styles.sosOverlay}>
//             <View style={styles.sosContainer}>
//               <View style={styles.sosHandle} />
//               <View style={styles.sosHeader}>
//                 <Ionicons name="warning" size={40} color="#FF3B30" />
//                 <Text style={styles.sosTitle}>Emergency Assistance</Text>
//                 <Text style={styles.sosSubtitle}>Your location and driver information will be shared.</Text>
//               </View>
//               <View style={styles.quickActionRow}>
//                 <TouchableOpacity style={styles.quickAction} onPress={() => Linking.openURL("tel:10111")}>
//                   <Ionicons name="call" size={24} color="#FF3B30" />
//                   <Text>Police</Text>
//                 </TouchableOpacity>
//               </View>
//               <TouchableOpacity activeOpacity={0.9} style={styles.sosActionButton} onPress={() => (sos.isActive ? sos.resolve() : sos.trigger(rideId))}>
//                 <View style={styles.sosIconContainer}>
//                   <Ionicons name="shield" size={26} color="#FF3B30" />
//                 </View>
//                 <View style={{ flex: 1 }}>
//                   <Text style={styles.sosButtonTitle}>{sos.isActive ? "Mark as Resolved" : "Send SOS Alert"}</Text>
//                   <Text style={styles.sosButtonSubtitle}>{sos.isActive ? "Stop sharing location and audio" : "Notify emergency contacts"}</Text>
//                 </View>
//               </TouchableOpacity>
//               {sos.isActive && <View style={styles.successBox}><Ionicons name="checkmark-circle" size={24} color="#22C55E" /><Text style={styles.successText}>SOS Alert Sent Successfully</Text></View>}
//               <TouchableOpacity onPress={() => setSOSVisible(false)}>
//                 <Text style={styles.cancelText}>Cancel</Text>
//               </TouchableOpacity>
//             </View>
//           </View>
//         </Modal>
//       </View>
//     </SafeAreaView>
//   );
// }

// const styles = StyleSheet.create({
//   container: { flex: 1, backgroundColor: "#fff" },
//   webview: { flex: 1 },
//   loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
//   loadingText: { fontSize: 16, color: '#666', fontWeight: '500' },
//   mapContainer: { flex: 0.55 },
//   simpleMarker: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#22C55E', borderWidth: 4, borderColor: '#FF8811', justifyContent: 'center', alignItems: 'center' },
//   markerPinNeedle: { width: 0, height: 0, backgroundColor: 'transparent', borderStyle: 'solid', borderLeftWidth: 5, borderRightWidth: 5, borderTopWidth: 6, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: '#FFFFFF', marginTop: -1 },

//   // --- Teardrop waypoint marker (driver map: pickup/dropoff pins) ---
//   // A true teardrop is one continuous shape: a square rotated 45°, three
//   // corners rounded into the round "head", one corner left sharp to form
//   // the downward point - rather than the old circle-plus-separate-triangle
//   // approach, which read as two stacked pieces rather than one pin.
//   teardropMarkerWrap: { alignItems: 'center', justifyContent: 'center' },
//   teardropPin: {
//     width: 34, height: 34,
//     borderRadius: 17,
//     borderTopRightRadius: 2, // the one sharp corner - this is what makes it a teardrop, not a circle
//     transform: [{ rotate: '-45deg' }],
//     borderWidth: 3, borderColor: '#FFFFFF',
//     shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 6,
//     marginBottom: 2,
//   },
//   teardropPinInner: {
//     flex: 1,
//     alignItems: 'center', justifyContent: 'center',
//     transform: [{ rotate: '45deg' }], // counter-rotate the content so the rider number renders upright
//   },
//   teardropPinNumber: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
//   teardropAnchorDot: {
//     width: 6, height: 6, borderRadius: 3,
//     backgroundColor: 'rgba(0,0,0,0.35)',
//     marginTop: -2,
//   },
//   teardropLabelTag: {
//     backgroundColor: Colors.primaryColor,
//     paddingHorizontal: 10, paddingVertical: 5,
//     borderRadius: 8, borderWidth: 1, borderColor: 'rgba(212,175,55,0.4)',
//     shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 3, elevation: 5,
//     marginBottom: 4, maxWidth: 150, alignItems: 'center',
//   },
//   teardropLabelTitle: { color: '#FFFFFF', fontSize: 11, fontWeight: '700', textAlign: 'center' },
//   teardropLabelSub: { color: 'rgba(255,255,255,0.85)', fontSize: 10, fontWeight: '600', textAlign: 'center', marginTop: 1 },


//   driverBottomSheet: {
//     position: 'absolute', bottom: 0, width: '100%', height: '50%',
//     borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: 'hidden',
//     shadowColor: '#1C1C1E', shadowOffset: { width: 0, height: -16 }, shadowOpacity: 0.16, shadowRadius: 44, elevation: 20, zIndex: 10
//   },

//   bottomSheet: { flex: 0.45, backgroundColor: "#fff", borderTopLeftRadius: 24, borderTopRightRadius: 24, marginTop: -20, paddingHorizontal: 20, paddingTop: 20 },
//   chatButton: { width: 50, height: 50, borderRadius: 25, backgroundColor: "#FF8811", justifyContent: "center", alignItems: "center" },
//   verificationRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
//   driverInfoContainer: { flex: 1, justifyContent: "center" },
//   statusContainer: { backgroundColor: "#E8F5E9", padding: 10, borderRadius: 10, alignItems: "center", marginBottom: 15 },
//   statusText: { color: "#2E7D32", fontWeight: "700" },
//   sectionTitle: { fontSize: 16, fontWeight: "700", marginBottom: 12 },
//   codeContainer: { flexDirection: "row" },
//   codeText: { fontSize: 18, fontWeight: "700", color: "#000" },
//   driverCard: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: "#FFFFFF", paddingVertical: 16, paddingHorizontal: 18, borderRadius: 18, borderWidth: 1, borderColor: "#ECECEC", marginBottom: 20 },
//   driverName: { fontSize: 18, fontWeight: "700" },
//   driverPhone: { color: "#666", marginTop: 2 },
//   callButton: { width: 50, height: 50, borderRadius: 25, backgroundColor: "#FF8811", justifyContent: "center", alignItems: "center" },
//   detailCard: { backgroundColor: "#F8F8F8", padding: 15, borderRadius: 15, marginBottom: 20, borderWidth: 1, borderColor: "#ECECEC" },
//   value: { fontSize: 14, fontWeight: "600" },
//   divider: { height: 1, backgroundColor: "#E5E5E5", marginVertical: 12 },
//   tripHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
//   tripTitle: { fontSize: 16, fontWeight: "700" },
//   modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
//   bottomModal: { backgroundColor: "#FFF", height: "65%", borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 15 },
//   dragHandle: { width: 50, height: 5, backgroundColor: "#DDD", borderRadius: 10, alignSelf: "center", marginBottom: 15 },
//   modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
//   modalTitle: { fontSize: 22, fontWeight: "700" },
//   modalLabel: { fontSize: 12, color: "#777", marginTop: 10 },
//   modalValue: { fontSize: 15, fontWeight: "600", marginTop: 4 },
//   modalFare: { fontSize: 24, fontWeight: "700", color: "#ff9f1c", marginTop: 4 },
//   sosButton: { position: "absolute", right: 20, bottom: "48%", width: 70, height: 70, borderRadius: 35, backgroundColor: "#FF3B30", justifyContent: "center", alignItems: "center", elevation: 12, shadowColor: "#FF3B30", shadowOpacity: 0.4, shadowRadius: 10 },
//   sosText: { color: "#FFF", fontSize: 11, fontWeight: "700" },
//   sosOverlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.5)" },
//   sosContainer: { backgroundColor: "#FFF", borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 24 },
//   sosHandle: { width: 60, height: 5, backgroundColor: "#DDD", borderRadius: 10, alignSelf: "center", marginBottom: 20 },
//   sosHeader: { alignItems: "center" },
//   sosTitle: { fontSize: 22, fontWeight: "700", marginTop: 12 },
//   sosSubtitle: { textAlign: "center", color: "#666", marginTop: 8 },
//   quickActionRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 25 },
//   quickAction: { width: 90, height: 90, borderRadius: 20, backgroundColor: "#F8F8F8", justifyContent: "center", alignItems: "center", gap: 8 },
//   successBox: { flexDirection: "row", alignItems: "center", justifyContent: "center", marginTop: 20 },
//   successText: { marginLeft: 8, color: "#22C55E", fontWeight: "700" },
//   cancelText: { textAlign: "center", marginTop: 20, fontWeight: "600", color: "#777" },
//   sosActionButton: { height: 75, backgroundColor: "#FFE8E6", borderRadius: 20, marginTop: 30, paddingHorizontal: 15, flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "#FFD2CE" },
//   sosIconContainer: { width: 48, height: 48, borderRadius: 24, backgroundColor: "#FFF", justifyContent: "center", alignItems: "center", marginRight: 12 },
//   sosButtonTitle: { fontSize: 17, fontWeight: "700", color: "#FF3B30" },
//   sosButtonSubtitle: { marginTop: 3, fontSize: 12, color: "#666" },
//   vehicleInfoBlock: { flex: 1 },
//   vehicleNumberBig: { fontSize: 22, fontWeight: "800", color: "#111" },
//   vehicleModelSmall: { fontSize: 14, color: "#666", marginTop: 4 },
//   codeSection: { alignItems: "flex-end" },
//   codeLabel: { fontSize: 12, color: "#666", marginBottom: 6 },
//   actionButtons: { flexDirection: "row", alignItems: "center", gap: 12 },
//   etaText: { fontSize: 20, fontWeight: "800", color: "#111827" },
//   arrivingText: { fontSize: 15, color: "#6B7280", marginTop: 4, fontWeight: "600" },

//   premiumCard: { backgroundColor: "#FFFFFF", borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 30, shadowColor: "#000", shadowOffset: { width: 0, height: -3 }, shadowOpacity: 0.15, shadowRadius: 10, elevation: 20 },
//   headerIndicator: { width: 45, height: 5, borderRadius: 3, backgroundColor: "#E2E8F0", alignSelf: "center", marginBottom: 16 },
//   cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderBottomWidth: 1, borderBottomColor: "#EDF2F7", paddingBottom: 16, marginBottom: 16 },
//   newRequestText: { fontSize: 13, fontWeight: "800", color: "#FF8811", letterSpacing: 1 },
//   distanceSubtext: { fontSize: 14, color: "#64748B", marginTop: 4 },
//   fareContainer: { backgroundColor: "#EDFDF5", paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12 },
//   routeContainer: { flexDirection: "row" },
//   routeTimeline: { width: 20, alignItems: "center", marginRight: 12 },
//   timelineDot: { width: 10, height: 10, borderRadius: 5 },
//   verticalDivider: { flex: 1, width: 2, backgroundColor: "#E2E8F0", marginVertical: 6 },
//   addressWrapper: { flex: 1 },
//   addressNode: { justifyContent: "center" },
//   addressLabel: { fontSize: 11, fontWeight: "700", color: "#94A3B8", letterSpacing: 0.5 },
//   addressValue: { fontSize: 15, fontWeight: "600", color: "#1E293B", marginTop: 4 },
//   actionButtonGroup: { flexDirection: "row", marginTop: 24, gap: 12 },
//   declineButton: { flex: 1, height: 54, borderRadius: 14, borderWidth: 1.5, borderColor: "#E2E8F0", backgroundColor: "#F8FAFC", justifyContent: "center", alignItems: "center" },
//   declineButtonText: { fontSize: 16, fontWeight: "700", color: "#64748B" },
//   acceptButton: { flex: 2, height: 54, borderRadius: 14, backgroundColor: "#FF8811", justifyContent: "center", alignItems: "center", shadowColor: "#FF8811", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6, elevation: 8 },
//   acceptButtonText: { fontSize: 16, fontWeight: "700", color: "#FFFFFF" },

//   // Driver V2 Details (from the preferred layout)
//   sheetTint: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(250,247,242,0.94)' },
//   dragHandleV2: { width: 40, height: 5, borderRadius: 3, backgroundColor: 'rgba(28,28,30,0.13)', alignSelf: 'center', marginTop: 10, marginBottom: 4 },
//   sheetHeaderRowV2: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginTop: 8, marginBottom: 16 },
//   sheetTitleV2: { fontSize: 21, fontWeight: '800', color: '#1C1C1E', letterSpacing: -0.3 },
//   sheetSubtitleV2: { fontSize: 12.5, fontWeight: '600', color: '#8A8175', marginTop: 2 },
//   queueBadgeV2: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(212,175,55,0.14)', borderWidth: 1.5, borderColor: 'rgba(212,175,55,0.42)', paddingVertical: 7, paddingHorizontal: 14, borderRadius: 30 },
//   queueBadgeTextV2: { fontSize: 14, fontWeight: '800', color: '#8A6D1C' },
//   riderCardV2: { backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 1.5, borderColor: 'rgba(28,28,30,0.07)', shadowColor: '#1C1C1E', shadowOpacity: 0.08, shadowRadius: 20, shadowOffset: { width: 0, height: 6 }, elevation: 5, marginBottom: 14, overflow: 'hidden' },
//   riderHeaderRowV2: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingHorizontal: 14, paddingTop: 14, paddingBottom: 12 },
//   numberColumnV2: { alignItems: 'center' },
//   numberPillV2: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#0A2E24', justifyContent: 'center', alignItems: 'center' },
//   numberPillTextV2: { fontSize: 11, fontWeight: '800', color: '#E8A33D' },
//   numberLineV2: { width: 2, height: 22 },
//   avatarV2: { width: 46, height: 46, borderRadius: 23, borderWidth: 2, borderColor: '#D4AF37', justifyContent: 'center', alignItems: 'center' },
//   avatarTextV2: { fontSize: 16, fontWeight: '800', color: '#FAF7F2' },
//   riderNameV2: { fontSize: 15.5, fontWeight: '700', color: '#1C1C1E' },
//   roleBadgeV2: { alignSelf: 'flex-start', marginTop: 4, paddingVertical: 3, paddingHorizontal: 9, backgroundColor: 'rgba(10,46,36,0.09)', borderRadius: 6 },
//   roleBadgeTextV2: { fontSize: 10, fontWeight: '700', letterSpacing: 1, color: '#0A2E24', textTransform: 'uppercase' },
//   chatBtnV2: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(10,46,36,0.08)', justifyContent: 'center', alignItems: 'center' },
//   chatUnreadDotV2: { position: 'absolute', top: 2, right: 2, width: 10, height: 10, borderRadius: 5, backgroundColor: '#5BC9A0', borderWidth: 2, borderColor: '#fff' },
//   dividerV2: { height: 1, backgroundColor: 'rgba(28,28,30,0.06)', marginHorizontal: 14 },
//   tripDetailsV2: { paddingHorizontal: 14, paddingVertical: 12 },
//   detailRowV2: { flexDirection: 'row', alignItems: 'flex-start', gap: 11, marginBottom: 9 },
//   pickupDotV2: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#5BC9A0', marginTop: 3 },
//   dropoffDotV2: { width: 10, height: 10, borderRadius: 3, backgroundColor: '#E8A33D', marginTop: 3 },
//   detailLabelV2: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5, color: '#9A9082', textTransform: 'uppercase' },
//   detailAddressV2: { fontSize: 13, fontWeight: '600', color: '#1C1C1E', marginTop: 1 },
//   statusRowV2: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, paddingHorizontal: 13, borderRadius: 12 },
//   statusRowLeftV2: { flexDirection: 'row', alignItems: 'center', gap: 8 },
//   statusDotV2: { width: 8, height: 8, borderRadius: 4 },
//   statusLabelV2: { fontSize: 11.5, fontWeight: '700', color: '#6B6358', letterSpacing: 0.3 },
//   statusValueV2: { fontSize: 12.5, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase' },
//   actionZoneV2: { paddingHorizontal: 2, paddingTop: 2, marginBottom: 4 },
//   pinLabelV2: { fontSize: 10.5, fontWeight: '700', letterSpacing: 1.5, color: '#8A6D1C', textTransform: 'uppercase', marginBottom: 10 },
//   pinCellsWrapV2: { position: 'relative' },
//   pinCellsRowV2: { flexDirection: 'row', gap: 10, marginBottom: 10 },
//   pinCell: { flex: 1, height: 58, borderRadius: 14, backgroundColor: '#FAF7F2', borderWidth: 2, borderColor: 'rgba(28,28,30,0.1)', justifyContent: 'center', alignItems: 'center' },
//   pinCellFilled: { backgroundColor: 'rgba(212,175,55,0.1)', borderColor: '#D4AF37', shadowColor: '#D4AF37', shadowOpacity: 0.22, shadowRadius: 12, elevation: 2 },
//   pinDigitText: { fontSize: 26, fontWeight: '800', color: '#0A2E24' },
//   hiddenPinInputV2: { ...StyleSheet.absoluteFillObject, opacity: 0 },
//   pinErrorTextV2: { fontSize: 12, fontWeight: '600', color: Colors.redColor, marginBottom: 10 },
//   verifyCtaV2: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 16, borderRadius: 16, shadowColor: '#E8A33D', shadowOpacity: 0.38, shadowRadius: 28, shadowOffset: { width: 0, height: 12 }, elevation: 6, marginBottom: 6 },
//   verifyCtaTextV2: { fontSize: 16, fontWeight: '700', color: '#2A1F06', letterSpacing: 0.3 },
//   transitCardV2: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, paddingHorizontal: 14, backgroundColor: 'rgba(91,201,160,0.12)', borderWidth: 1, borderColor: 'rgba(91,201,160,0.35)', borderRadius: 14, marginBottom: 14 },
//   transitLeftV2: { flexDirection: 'row', alignItems: 'center', gap: 10 },
//   transitTextV2: { fontSize: 13.5, fontWeight: '700', color: '#0A2E24' },
//   transitEtaRowV2: { flexDirection: 'row', alignItems: 'baseline', gap: 3 },
//   transitEtaNumV2: { fontSize: 22, fontWeight: '800', color: '#0A2E24', letterSpacing: -0.5 },
//   transitEtaUnitV2: { fontSize: 11, fontWeight: '600', color: '#5C7068' },
//   dropoffCtaV2: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 11, paddingVertical: 17, borderRadius: 16, shadowColor: '#0A2E24', shadowOpacity: 0.32, shadowRadius: 28, shadowOffset: { width: 0, height: 12 }, elevation: 6, marginBottom: 6 },
//   dropoffCtaTextV2: { fontSize: 16, fontWeight: '700', color: '#FAF7F2' },
// });

// // --------------------------------------
// import Ionicons from '@expo/vector-icons/Ionicons';
// import AsyncStorage from '@react-native-async-storage/async-storage';
// import { BlurView } from 'expo-blur';
// import { LinearGradient } from 'expo-linear-gradient';
// import * as SecureStore from 'expo-secure-store';
// import * as Location from 'expo-location';
// import { useLocalSearchParams, useRouter } from 'expo-router';
// import React, { useEffect, useRef, useState } from 'react';
// import { useIsFocused } from '@react-navigation/native';
// import {
//   Alert,
//   Animated,
//   FlatList,
//   Image,
//   Linking,
//   Modal,
//   ScrollView,
//   Share,
//   StyleSheet,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   View,
// } from 'react-native';
// import MapView, { Marker, Polyline } from 'react-native-maps';
// import MapViewDirections from 'react-native-maps-directions';
// import { SafeAreaView } from 'react-native-safe-area-context';
// import { WS_TRACKING_URL } from '../../constants/apiConfig';
// import { Key } from '../../constants/key';
// import {
//   GOOGLE_MAP_ID,
//   LIVE_TRACKING_DELTA,
//   MAP_THEME,
//   ROUTE_LINE_COLOR,
// } from '../../constants/mapTheme';
// import { Colors } from '../../constants/styles';
// import { useSOSEmergency } from '../../hooks/useSOSEmergency';
// import api from '../../services/api';

// const GOOGLE_MAPS_APIKEY = Key.apiKey;
// const WS_BASE = WS_TRACKING_URL;
// const customMapTheme = MAP_THEME;

// // Navigation & Off-Route Constants
// const OFF_ROUTE_THRESHOLD_METERS = 45; // Re-route when driver deviates > 45m from path
// const REROUTE_COOLDOWN_MS = 6000; // Minimum 6s between Google Directions API calls
// const OFF_ROUTE_STRIKES_REQUIRED = 2; // 2 consecutive off-route pings to prevent GPS jitter

// // ============================================================================
// // GEOMETRY HELPERS FOR OFF-ROUTE DETECTION & LIVE POLYLINE TRIMMING
// // ============================================================================
// const toRad = (deg) => (deg * Math.PI) / 180;

// const getPointToSegmentInfo = (p, a, b) => {
//   const latScale = 111320;
//   const lngScale = 111320 * Math.cos(toRad(p.latitude));

//   const px = (p.longitude - a.longitude) * lngScale;
//   const py = (p.latitude - a.latitude) * latScale;
//   const bx = (b.longitude - a.longitude) * lngScale;
//   const by = (b.latitude - a.latitude) * latScale;

//   const segLenSq = bx * bx + by * by;
//   let t = 0;
//   if (segLenSq > 0) {
//     t = Math.max(0, Math.min(1, (px * bx + py * by) / segLenSq));
//   }

//   const projX = t * bx;
//   const projY = t * by;
//   const distMeters = Math.sqrt((px - projX) ** 2 + (py - projY) ** 2);

//   const snappedPoint = {
//     latitude: a.latitude + projY / latScale,
//     longitude: a.longitude + projX / lngScale,
//   };

//   return { distMeters, snappedPoint };
// };

// const analyzeDriverRouteProgress = (driverCoord, polyline) => {
//   if (!driverCoord || !polyline || polyline.length < 2) {
//     return { minDistance: Infinity, nearestSegmentIndex: 0, snappedCoord: driverCoord };
//   }

//   let minDistance = Infinity;
//   let nearestSegmentIndex = 0;
//   let snappedCoord = driverCoord;

//   for (let i = 0; i < polyline.length - 1; i++) {
//     const { distMeters, snappedPoint } = getPointToSegmentInfo(
//       driverCoord,
//       polyline[i],
//       polyline[i + 1]
//     );
//     if (distMeters < minDistance) {
//       minDistance = distMeters;
//       nearestSegmentIndex = i;
//       snappedCoord = snappedPoint;
//     }
//   }

//   return { minDistance, nearestSegmentIndex, snappedCoord };
// };

// export default function ActiverideScreen() {
//   const router = useRouter();
//   const params = useLocalSearchParams();
//   const { rideId, role, pickupLat, pickupLng, dropoffLat, dropoffLng } = params;

//   const mapRef = useRef(null);
//   const wsRef = useRef(null);
//   const locationSubRef = useRef(null);
//   const [otpArray, setOtpArray] = useState({ 0: '', 1: '', 2: '', 3: '' });
//   const otpRefs = useRef([
//     React.createRef(),
//     React.createRef(),
//     React.createRef(),
//     React.createRef(),
//   ]);
//   const [userId, setUserId] = useState(null);
//   const [rideData, setRideData] = useState(null);
//   const rideDataRef = useRef(null); // Keeps latest rideData accessible inside WebSocket closure

//   const [waypoints, setWaypoints] = useState([]);
//   const [routeCoords, setRouteCoords] = useState([]);
//   const fullRouteRef = useRef([]); // Stores active polyline for real-time off-route math
//   const lastRerouteTimeRef = useRef(0);
//   const offRouteStrikesRef = useRef(0);
//   const [isRerouting, setIsRerouting] = useState(false);

//   const [driverLocation, setDriverLocation] = useState(null);
//   const [otpInputs, setOtpInputs] = useState({});
//   const [pinErrors, setPinErrors] = useState({});
//   const otpCellRefs = useRef({});
//   const shakeAnims = useRef({});
//   const [rideDetails, setRideDetails] = useState(null);
//   const [verificationCode, setVerificationCode] = useState(null);
//   const [completedFare, setCompletedFare] = useState(null);
//   const [hasUnread, setHasUnread] = useState(false);
//   const [tripDetailsVisible, setTripDetailsVisible] = useState(false);
//   const [sosVisible, setSOSVisible] = useState(false);
//   const sos = useSOSEmergency();

//   const [etaMinutes, setEtaMinutes] = useState(null);
//   const [routeKey, setRouteKey] = useState(0);
//   const initialFitDone = useRef(false);
//   const routeOriginRef = useRef(null);
//   const routeFitDone = useRef(false);
//   const [driverUnread, setDriverUnread] = useState({});
//   const [routeOrigin, setRouteOrigin] = useState(null);
//   const [poolRequestVisible, setPoolRequestVisible] = useState(false);
//   const [poolRequest, setPoolRequest] = useState(null);
//   const uidRef = useRef(null);

//   // In-App Pop-Up Chat Notification State & Animation
//   const [chatNotification, setChatNotification] = useState(null);
//   const chatBannerAnim = useRef(new Animated.Value(-150)).current;
//   const chatBannerTimeoutRef = useRef(null);

//   useEffect(() => {
//     rideDataRef.current = rideData;
//   }, [rideData]);

//   useEffect(() => {
//     initializeScreen();
//     return () => {
//       wsRef.current?.close();
//       locationSubRef.current?.remove();
//       if (chatBannerTimeoutRef.current) clearTimeout(chatBannerTimeoutRef.current);
//     };
//   }, []);

//   useEffect(() => {
//     loadUnreadStatus();
//   }, []);

//   useEffect(() => {
//     if (!routeOrigin && driverLocation) {
//       setRouteOrigin(driverLocation);
//     }
//   }, [driverLocation]);

//   // ==========================================================================
//   // LIVE ROUTE PROGRESS & MISSED-TURN RE-ROUTING ENGINE
//   // ==========================================================================
//   const evaluateDriverMovementOnRoute = (newDriverCoords) => {
//     if (!newDriverCoords?.latitude || !newDriverCoords?.longitude) return;

//     if (fullRouteRef.current.length >= 2) {
//       const { minDistance, nearestSegmentIndex, snappedCoord } =
//         analyzeDriverRouteProgress(newDriverCoords, fullRouteRef.current);

//       if (minDistance <= OFF_ROUTE_THRESHOLD_METERS) {
//         // ON ROUTE: Reset strikes and trim already-traveled polyline behind the vehicle
//         offRouteStrikesRef.current = 0;
//         const remainingRoute = [
//           snappedCoord,
//           ...fullRouteRef.current.slice(nearestSegmentIndex + 1),
//         ];
//         fullRouteRef.current = remainingRoute;
//         setRouteCoords(remainingRoute);
//       } else {
//         // OFF ROUTE (Missed Turn): Increment strikes to ignore single-ping GPS noise
//         offRouteStrikesRef.current += 1;
//         const now = Date.now();

//         if (
//           offRouteStrikesRef.current >= OFF_ROUTE_STRIKES_REQUIRED &&
//           now - lastRerouteTimeRef.current > REROUTE_COOLDOWN_MS
//         ) {
//           lastRerouteTimeRef.current = now;
//           offRouteStrikesRef.current = 0;
//           setIsRerouting(true);

//           // Update routeOrigin & increment routeKey so MapViewDirections fetches new shortest path
//           routeOriginRef.current = newDriverCoords;
//           setRouteOrigin(newDriverCoords);
//           setRouteKey((prev) => prev + 1);

//           // Refresh backend smart waypoints so stop distances & ETAs update from new street
//           fetchSmartWaypoints(newDriverCoords.latitude, newDriverCoords.longitude);
//         }
//       }
//     } else if (!routeOriginRef.current) {
//       routeOriginRef.current = newDriverCoords;
//       setRouteOrigin(newDriverCoords);
//     }
//   };

//   const isFocused = useIsFocused();
//   const isFocusedRef = useRef(true);

//   useEffect(() => {
//     isFocusedRef.current = isFocused;
//     if (isFocused) {
//       loadUnreadStatus();
//       loadDriverUnreadStatus();
//     }
//   }, [isFocused]);

//   // Persists incoming WebSocket messages into @chat_history_${rideId}
//   // so they are immediately visible when the user opens chatScreen.js
//   const persistIncomingChatMessage = async ({
//     rawSenderId,
//     targetUserId,
//     senderRole,
//     messageText,
//     timestamp,
//   }) => {
//     try {
//       const storageKey = `@chat_history_${rideId}`;
//       const existingRaw = await AsyncStorage.getItem(storageKey);
//       const existingMessages = existingRaw ? JSON.parse(existingRaw) : [];

//       const safeDate = timestamp ? new Date(timestamp) : new Date();
//       const validDate = isNaN(safeDate.getTime()) ? new Date() : safeDate;
//       const nowMs = validDate.getTime();

//       // Deduplicate in case chatScreen is also mounted in the navigation stack
//       const lastMsg = existingMessages[existingMessages.length - 1];
//       if (
//         lastMsg &&
//         lastMsg.text === messageText &&
//         lastMsg.sender === senderRole &&
//         lastMsg.createdAt &&
//         Math.abs(nowMs - lastMsg.createdAt) < 3000
//       ) {
//         return;
//       }

//       const newMsg = {
//         id: `${nowMs}_${Math.random().toString(36).slice(2, 7)}`,
//         sender: senderRole,
//         senderId: rawSenderId ? String(rawSenderId) : null,
//         partnerId: targetUserId ? String(targetUserId) : null,
//         text: messageText,
//         createdAt: nowMs,
//         time: validDate.toLocaleTimeString([], {
//           hour: '2-digit',
//           minute: '2-digit',
//         }),
//       };

//       const updatedMessages = [...existingMessages, newMsg];
//       await AsyncStorage.setItem(storageKey, JSON.stringify(updatedMessages));
//     } catch (err) {
//       console.error('Failed to persist chat message in background:', err);
//     }
//   };

//   // ==========================================================================
//   // IN-APP CHAT POP-UP NOTIFICATION HELPERS
//   // ==========================================================================
//   const resolveSenderDetails = (senderId, payload = {}) => {
//     const currentRide = rideDataRef.current;
//     const explicitName =
//       payload.sender_name ||
//       payload.rider_name ||
//       payload.driver_name ||
//       payload.user_name ||
//       payload.name;

//     if (role === 'rider') {
//       const driverName =
//         explicitName ||
//         currentRide?.driver?.first_name ||
//         currentRide?.driver?.full_name ||
//         'Your Driver';
//       return {
//         name: driverName,
//         roleLabel: 'Driver',
//         targetUserId: currentRide?.driver?.id || senderId,
//       };
//     }

//     // Driver receiving message from a rider
//     if (currentRide) {
//       if (String(currentRide.rider?.id) === String(senderId)) {
//         return {
//           name: explicitName || currentRide.rider?.first_name || 'Primary Rider',
//           roleLabel: 'Primary Rider',
//           targetUserId: currentRide.rider?.id,
//         };
//       }
//       const participant = (currentRide.participants || []).find(
//         (p) => String(p.user?.id) === String(senderId)
//       );
//       if (participant) {
//         return {
//           name: explicitName || participant.user?.first_name || 'Pool Rider',
//           roleLabel: 'Pool Rider',
//           targetUserId: participant.user?.id,
//         };
//       }
//     }

//     return {
//       name: explicitName || 'Passenger',
//       roleLabel: 'Rider',
//       targetUserId: senderId || currentRide?.rider?.id,
//     };
//   };

//   const triggerChatNotificationBanner = ({ senderId, senderName, roleLabel, messageText }) => {
//     if (chatBannerTimeoutRef.current) {
//       clearTimeout(chatBannerTimeoutRef.current);
//     }

//     setChatNotification({
//       senderId,
//       senderName: senderName || 'New Message',
//       roleLabel: roleLabel || (role === 'driver' ? 'Rider' : 'Driver'),
//       messageText: messageText || 'Sent you a message. Tap to reply.',
//     });

//     Animated.spring(chatBannerAnim, {
//       toValue: 0,
//       friction: 8,
//       tension: 50,
//       useNativeDriver: true,
//     }).start();

//     chatBannerTimeoutRef.current = setTimeout(() => {
//       dismissChatNotificationBanner();
//     }, 5500);
//   };

//   const dismissChatNotificationBanner = () => {
//     if (chatBannerTimeoutRef.current) {
//       clearTimeout(chatBannerTimeoutRef.current);
//     }
//     Animated.timing(chatBannerAnim, {
//       toValue: -150,
//       duration: 250,
//       useNativeDriver: true,
//     }).start(() => {
//       setChatNotification(null);
//     });
//   };

//   const handleChatBannerPress = async () => {
//     if (!chatNotification) return;
//     const targetId = chatNotification.senderId;
//     dismissChatNotificationBanner();

//     if (role === 'driver') {
//       setDriverUnread((prev) => ({ ...prev, [targetId]: false }));
//       await AsyncStorage.removeItem(`chat_unread_${rideId}_${targetId}`);
//       router.push({
//         pathname: '/Chat/chatScreen',
//         params: { trip_id: rideId, role: 'driver', target_user_id: targetId },
//       });
//     } else {
//       setHasUnread(false);
//       await AsyncStorage.removeItem(`chat_unread_${rideId}`);
//       router.push({
//         pathname: '/Chat/chatScreen',
//         params: {
//           trip_id: rideId,
//           role: 'rider',
//           target_user_id: rideDataRef.current?.driver?.id || targetId,
//         },
//       });
//     }
//   };

//   const loadDriverUnreadStatus = async () => {
//     const keys = await AsyncStorage.getAllKeys();
//     const unreadKeys = keys.filter((key) => key.startsWith(`chat_unread_${rideId}_`));
//     const unreadMap = {};
//     unreadKeys.forEach((key) => {
//       const uId = key.split('_').pop();
//       unreadMap[uId] = true;
//     });
//     setDriverUnread(unreadMap);
//   };

//   const shareTrip = async () => {
//     const response = await api.post(`/rides/trips/${rideId}/share/`);
//     const url = response.data.share_url;
//     await Share.share({ message: `Track my trip live:\n${url}` });
//   };

//   const loadUnreadStatus = async () => {
//     const unread = await AsyncStorage.getItem(`chat_unread_${rideId}`);
//     setHasUnread(unread === 'true');
//   };

//   useEffect(() => {
//     connectWebSocket();
//     return () => {
//       wsRef.current?.close();
//     };
//   }, [rideId]);

//   const initializeScreen = async () => {
//     await loadDriverUnreadStatus();
//     const id = await AsyncStorage.getItem('userId');
//     setUserId(id);
//     uidRef.current = id;
//     await fetchRideDetails();
//     if (role === 'driver') startDriverLocationBroadcast();
//   };

//   const fetchRideDetails = async () => {
//     try {
//       const res = await api.get(`/rides/trips/${rideId}/`);
//       setRideData(res.data);
//       rideDataRef.current = res.data;
//       setVerificationCode(res.data.my_pickup_code);

//       if (res.data?.driver_location?.latitude && res.data?.driver_location?.longitude) {
//         const initialDriverLoc = {
//           latitude: parseFloat(res.data.driver_location.latitude),
//           longitude: parseFloat(res.data.driver_location.longitude),
//         };
//         setDriverLocation(initialDriverLoc);
//         if (!routeOriginRef.current) {
//           routeOriginRef.current = initialDriverLoc;
//           setRouteOrigin(initialDriverLoc);
//         }
//       }

//       const locLat =
//         res.data?.driver_location?.latitude || res.data?.pickup_location?.latitude;
//       const locLng =
//         res.data?.driver_location?.longitude || res.data?.pickup_location?.longitude;
//       if (locLat && locLng) {
//         fetchSmartWaypoints(locLat, locLng);
//       }
//     } catch (e) {
//       console.error('Error fetching ride:', e);
//     }
//   };

//   const connectWebSocket = async () => {
//     if (
//       wsRef.current &&
//       (wsRef.current.readyState === WebSocket.OPEN ||
//         wsRef.current.readyState === WebSocket.CONNECTING)
//     ) {
//       return;
//     }

//     const uid = await AsyncStorage.getItem('userId');
//     const accessToken = await SecureStore.getItemAsync('userToken');

//     if (!uid || !accessToken) return;
//     uidRef.current = uid;
//     wsRef.current = new WebSocket(`${WS_BASE}?token=${encodeURIComponent(accessToken)}`);

//     wsRef.current.onopen = () => {
//       wsRef.current.send(JSON.stringify({ type: 'join_ride', ride_id: rideId }));
//     };

//     wsRef.current.onmessage = (event) => {
//       try {
//         const parsedMessage = JSON.parse(event.data);
//         if (!parsedMessage || !parsedMessage.type) return;
//         const data = parsedMessage.data || {};

//         switch (parsedMessage.type) {
//           case 'driver_location': {
//             const newDriverCoords = {
//               latitude: Number(parsedMessage.latitude ?? data.latitude),
//               longitude: Number(parsedMessage.longitude ?? data.longitude),
//               heading: Number(parsedMessage.heading ?? data.heading) || 0,
//             };
//             if (!isNaN(newDriverCoords.latitude) && !isNaN(newDriverCoords.longitude)) {
//               setDriverLocation(newDriverCoords);
//               evaluateDriverMovementOnRoute(newDriverCoords);
//             }
//             if (parsedMessage.eta_minutes !== undefined) {
//               setEtaMinutes(parsedMessage.eta_minutes);
//             }
//             break;
//           }

//           case 'pool_join_request':
//             setPoolRequest({
//               participant_id: parsedMessage.participant_id,
//               rider_name: parsedMessage.rider_name,
//               rider_id: parsedMessage.rider_id,
//               pickup_address:
//                 parsedMessage.pickup_address ||
//                 parsedMessage.pickup_location?.address ||
//                 parsedMessage.pickup_location?.formatted_address ||
//                 null,
//               dropoff_address:
//                 parsedMessage.dropoff_address ||
//                 parsedMessage.dropoff_location?.address ||
//                 parsedMessage.dropoff_location?.formatted_address ||
//                 null,
//               seats: parsedMessage.seats || parsedMessage.passenger_count || 1,
//               ride_id: parsedMessage.ride_id,
//             });
//             setPoolRequestVisible(true);
//             break;

//           case 'route_updated':
//             if (parsedMessage.optimized_route) {
//               setWaypoints(parsedMessage.optimized_route);
//               if (driverLocation) {
//                 routeOriginRef.current = driverLocation;
//                 setRouteOrigin(driverLocation);
//                 setRouteKey((prev) => prev + 1);
//               }
//             }
//             break;

//           case 'ride_status': {
//             if (data.eta_minutes) setEtaMinutes(data.eta_minutes);
//             fetchRideDetails();

//             if (
//               data.event === 'individual_dropped_off' &&
//               String(data.user_id) === String(uidRef.current)
//             ) {
//               wsRef.current?.close();
//               setCompletedFare(data.final_fare);
//               return;
//             }

//             const verifiedUserId = data?.verified_user_id;
//             if (
//               data.status === 'in_progress' &&
//               verifiedUserId &&
//               String(verifiedUserId) === String(uidRef.current)
//             ) {
//               router.replace({
//                 pathname: '/rideTracking/riderInTripScreen',
//                 params: {
//                   rideId: data.ride_id || rideId,
//                   role: 'rider',
//                   pickupLat: params.pickupLat,
//                   pickupLng: params.pickupLng,
//                   dropoffLat: params.dropoffLat,
//                   dropoffLng: params.dropoffLng,
//                 },
//               });
//               return;
//             }

//             if (data.status === 'completed') {
//               wsRef.current?.close();
//               setCompletedFare(
//                 data.final_fare || rideDataRef.current?.estimated_fare
//               );
//             }
//             if (data.event === 'passenger_joined_pool') {
//               fetchRideDetails();
//             }
//             break;
//           }

//           case 'chat_received':
//           case 'chat_message':
//           case 'new_message': {
//             const rawSenderId =
//               parsedMessage.sender_id ??
//               data.sender_id ??
//               parsedMessage.user_id ??
//               data.user_id;

//             // Ignore echo if the current user sent this message
//             if (rawSenderId && String(rawSenderId) === String(uidRef.current)) {
//               break;
//             }

//             const messageText =
//               parsedMessage.message ||
//               parsedMessage.text ||
//               parsedMessage.content ||
//               data.message ||
//               data.text ||
//               data.content ||
//               'Sent you a new message';

//             const senderRole =
//               parsedMessage.role ||
//               data.role ||
//               (role === 'driver' ? 'rider' : 'driver');

//             const { name, roleLabel, targetUserId } = resolveSenderDetails(
//               rawSenderId,
//               { ...data, ...parsedMessage }
//             );

//             // 1. Always persist message to @chat_history_${rideId} so chatScreen displays it
//             persistIncomingChatMessage({
//               rawSenderId,
//               targetUserId: targetUserId || rawSenderId,
//               senderRole,
//               messageText,
//               timestamp: parsedMessage.timestamp || data.timestamp,
//             });

//             // 2. Only show unread dot & pop-up notification if user is on the map screen
//             if (isFocusedRef.current) {
//               setHasUnread(true);
//               AsyncStorage.setItem(`chat_unread_${rideId}`, 'true');

//               if (targetUserId) {
//                 setDriverUnread((prev) => ({ ...prev, [targetUserId]: true }));
//                 AsyncStorage.setItem(
//                   `chat_unread_${rideId}_${targetUserId}`,
//                   'true'
//                 );
//               }

//               triggerChatNotificationBanner({
//                 senderId: targetUserId || rawSenderId,
//                 senderName: name,
//                 roleLabel,
//                 messageText,
//               });
//             }
//             break;
//           }
          
//         }
//       } catch (err) {
//         console.error('WebSocket error:', err);
//       }
//     };
//   };

//   const startDriverLocationBroadcast = async () => {
//     const { status } = await Location.requestForegroundPermissionsAsync();
//     if (status !== 'granted') return;

//     const currentLocation = await Location.getCurrentPositionAsync({
//       accuracy: Location.Accuracy.High,
//     });
//     const initialCoords = {
//       latitude: currentLocation.coords.latitude,
//       longitude: currentLocation.coords.longitude,
//       heading: currentLocation.coords.heading || 0,
//     };
//     setDriverLocation(initialCoords);
//     if (!routeOriginRef.current) {
//       routeOriginRef.current = initialCoords;
//       setRouteOrigin(initialCoords);
//     }

//     locationSubRef.current = await Location.watchPositionAsync(
//       { accuracy: Location.Accuracy.High, timeInterval: 1000, distanceInterval: 1 },
//       (location) => {
//         const updatedCoords = {
//           latitude: location.coords.latitude,
//           longitude: location.coords.longitude,
//           heading: location.coords.heading || 0,
//         };
//         setDriverLocation(updatedCoords);
//         evaluateDriverMovementOnRoute(updatedCoords);

//         if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
//           wsRef.current.send(
//             JSON.stringify({
//               type: 'driver_location_update',
//               ride_id: rideId,
//               latitude: location.coords.latitude,
//               longitude: location.coords.longitude,
//               heading: location.coords.heading || 0,
//               speed: location.coords.speed || 0,
//             })
//           );
//         }
//       }
//     );
//   };

//   const getShakeAnim = (id) => {
//     if (!shakeAnims.current[id]) shakeAnims.current[id] = new Animated.Value(0);
//     return shakeAnims.current[id];
//   };

//   const triggerShake = (id) => {
//     const anim = getShakeAnim(id);
//     Animated.sequence([
//       Animated.timing(anim, { toValue: 8, duration: 50, useNativeDriver: true }),
//       Animated.timing(anim, { toValue: -8, duration: 50, useNativeDriver: true }),
//       Animated.timing(anim, { toValue: 6, duration: 50, useNativeDriver: true }),
//       Animated.timing(anim, { toValue: -6, duration: 50, useNativeDriver: true }),
//       Animated.timing(anim, { toValue: 0, duration: 50, useNativeDriver: true }),
//     ]).start();
//   };

//   const initialsOf = (name) => (name ? name.charAt(0).toUpperCase() : '?');

//   const renderPinCells = (value = '') => {
//     return [0, 1, 2, 3].map((i) => {
//       const ch = value[i] || '';
//       const filled = !!ch;
//       return (
//         <View key={i} style={[styles.pinCell, filled && styles.pinCellFilled]}>
//           <Text style={styles.pinDigitText}>{ch}</Text>
//         </View>
//       );
//     });
//   };

//   const verifyRiderOtp = async (participantId, isPrimary) => {
//     try {
//       const code = otpInputs[participantId];
//       if (!code) return Alert.alert('Notice', 'Please enter the PIN.');

//       await api.post(`/rides/verify-code/`, {
//         ride_id: rideId,
//         code: code,
//         user_id: participantId,
//       });

//       setPinErrors((prev) => ({ ...prev, [participantId]: false }));
//       Alert.alert('Success', 'Code Verified! Rider is now onboard.');
//       await fetchRideDetails();
//       if (driverLocation) {
//         routeOriginRef.current = driverLocation;
//         setRouteOrigin(driverLocation);
//         setRouteKey((prev) => prev + 1);
//       }
//     } catch (e) {
//       console.error('Verification function crashed with error:', e);
//       setPinErrors((prev) => ({ ...prev, [participantId]: true }));
//       triggerShake(participantId);
//       Alert.alert('Error', 'Invalid PIN provided.');
//     }
//   };

//   const dropOffRider = async (targetUserId) => {
//     const code = otpInputs[targetUserId];
//     if (!code) return Alert.alert('Notice', "Please enter the rider's drop-off PIN.");
//     try {
//       const res = await api.post(`/rides/trips/${rideId}/dropoff_user/`, {
//         user_id: targetUserId,
//         code,
//       });
//       setPinErrors((prev) => ({ ...prev, [targetUserId]: false }));
//       Alert.alert('Dropped Off', `Fare to collect: R${res.data.fare}`);

//       if (res.data.status === 'ride_fully_completed') {
//         router.replace('/(driverTabs)/home/homeScreen');
//       } else {
//         await fetchRideDetails();
//         if (driverLocation) {
//           routeOriginRef.current = driverLocation;
//           setRouteOrigin(driverLocation);
//           setRouteKey((prev) => prev + 1);
//         }
//       }
//     } catch (e) {
//       setPinErrors((prev) => ({ ...prev, [targetUserId]: true }));
//       triggerShake(targetUserId);
//       if (e.response?.status === 400) {
//         Alert.alert('Error', e.response?.data?.error || 'Invalid drop-off PIN.');
//       } else {
//         Alert.alert('Error', 'Could not complete drop off.');
//       }
//     }
//   };

//   useEffect(() => {
//     if (completedFare !== null) {
//       setTimeout(() => {
//         router.replace({
//           pathname: '/fareSummary/fareSummaryScreen',
//           params: { fare: completedFare, rideId, role },
//         });
//       }, 100);
//     }
//   }, [completedFare]);

//   const openChat = async () => {
//     setHasUnread(false);
//     dismissChatNotificationBanner();
//     await AsyncStorage.removeItem(`chat_unread_${rideId}`);
//     router.push({
//       pathname: '/Chat/chatScreen',
//       params: { trip_id: rideId, role: role, target_user_id: rideData?.driver?.id },
//     });
//   };

//   const callDriver = () => {
//     if (rideData?.driver?.phone_number) {
//       Linking.openURL(`tel:${rideData.driver.phone_number}`);
//     } else {
//       Alert.alert('Notice', 'Driver phone number unavailable.');
//     }
//   };

//   const fetchSmartWaypoints = async (lat, lng) => {
//     try {
//       const res = await api.get(
//         `/rides/trips/${rideId}/smart_waypoints/?lat=${lat}&lng=${lng}`
//       );
//       if (res.data?.optimized_route) {
//         setWaypoints(res.data.optimized_route);
//       }
//     } catch (e) {
//       console.error('Error fetching waypoints:', e);
//     }
//   };

//   useEffect(() => {
//     if (
//       initialFitDone.current ||
//       !driverLocation ||
//       !pickupLat ||
//       !pickupLng ||
//       !mapRef.current
//     )
//       return;
//     initialFitDone.current = true;
//     mapRef.current.fitToCoordinates(
//       [
//         {
//           latitude: Number(driverLocation.latitude),
//           longitude: Number(driverLocation.longitude),
//         },
//         { latitude: Number(pickupLat), longitude: Number(pickupLng) },
//       ],
//       { edgePadding: { top: 150, right: 80, bottom: 350, left: 80 }, animated: true }
//     );
//   }, [driverLocation]);

//   const getFilteredWaypointsForRider = () => {
//     if (role === 'driver') return waypoints;
//     const myDropoffIndex = waypoints.findIndex(
//       (w) => String(w.user_id) === String(userId) && w.action === 'dropoff'
//     );
//     if (myDropoffIndex === -1) return waypoints;
//     return waypoints.slice(0, myDropoffIndex + 1);
//   };

//   const acceptPoolRequest = async () => {
//     await api.post('/rides/pool-request/accept/', {
//       participant_id: poolRequest.participant_id,
//     });
//     setPoolRequestVisible(false);
//     fetchRideDetails();
//   };

//   const declinePoolRequest = async () => {
//     await api.post('/rides/pool-request/decline/', {
//       participant_id: poolRequest.participant_id,
//     });
//     setPoolRequestVisible(false);
//   };

//   const getRiderNumber = (uId) => {
//     if (!rideData) return null;
//     if (String(rideData.rider?.id) === String(uId)) return 1;
//     const acceptedParticipants = (rideData.participants || []).filter(
//       (p) => p.status === 'accepted' || p.status === 'picked_up'
//     );
//     const index = acceptedParticipants.findIndex(
//       (p) => String(p.user.id) === String(uId)
//     );
//     return index === -1 ? null : index + 2;
//   };

//   const getRiderName = (uId) => {
//     if (!rideData) return null;
//     if (String(rideData.rider?.id) === String(uId)) {
//       return rideData.rider?.first_name || `Rider ${getRiderNumber(uId) ?? ''}`;
//     }
//     const participant = (rideData.participants || []).find(
//       (p) => String(p.user?.id) === String(uId)
//     );
//     if (participant) {
//       return participant.user?.first_name || `Rider ${getRiderNumber(uId) ?? ''}`;
//     }
//     return `Rider ${getRiderNumber(uId) ?? ''}`;
//   };

//   const formatStopDistance = (distanceMeters) => {
//     if (distanceMeters === null || distanceMeters === undefined) return null;
//     if (distanceMeters < 1000) return `${Math.round(distanceMeters)} m`;
//     return `${(distanceMeters / 1000).toFixed(1)} km`;
//   };

//   const formatStopEta = (etaMinutesValue) => {
//     if (etaMinutesValue === null || etaMinutesValue === undefined) return null;
//     return `${etaMinutesValue} min`;
//   };

//   const getStopData = (uId, action) => {
//     return (
//       waypoints.find(
//         (w) => String(w.user_id) === String(uId) && w.action === action
//       ) || null
//     );
//   };

//   // ==========================================================================
//   // SHARED FLOATING CHAT POP-UP NOTIFICATION BANNER
//   // ==========================================================================
//   const renderChatNotificationPopup = () => {
//     if (!chatNotification) return null;

//     return (
//       <Animated.View
//         style={[
//           styles.chatPopupBanner,
//           { transform: [{ translateY: chatBannerAnim }] },
//         ]}
//       >
//         <TouchableOpacity
//           activeOpacity={0.92}
//           style={styles.chatPopupInner}
//           onPress={handleChatBannerPress}
//         >
//           <LinearGradient
//             colors={['#1B6B4A', '#0A2E24']}
//             style={styles.chatPopupAvatar}
//           >
//             <Text style={styles.chatPopupAvatarText}>
//               {initialsOf(chatNotification.senderName)}
//             </Text>
//             <View style={styles.chatPopupLiveDot} />
//           </LinearGradient>

//           <View style={styles.chatPopupContent}>
//             <View style={styles.chatPopupTitleRow}>
//               <Text numberOfLines={1} style={styles.chatPopupSenderName}>
//                 {chatNotification.senderName}
//               </Text>
//               <View style={styles.chatPopupRoleBadge}>
//                 <Text style={styles.chatPopupRoleText}>
//                   {chatNotification.roleLabel}
//                 </Text>
//               </View>
//             </View>
//             <Text numberOfLines={2} style={styles.chatPopupMessageText}>
//               {chatNotification.messageText}
//             </Text>
//           </View>

//           <View style={styles.chatPopupActions}>
//             <View style={styles.chatPopupReplyPill}>
//               <Ionicons name="arrow-undo" size={14} color="#0A2E24" />
//               <Text style={styles.chatPopupReplyText}>Reply</Text>
//             </View>
//             <TouchableOpacity
//               hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
//               onPress={dismissChatNotificationBanner}
//               style={styles.chatPopupCloseBtn}
//             >
//               <Ionicons name="close" size={18} color="#94A3B8" />
//             </TouchableOpacity>
//           </View>
//         </TouchableOpacity>
//       </Animated.View>
//     );
//   };

//   const renderMap = () => {
//     if (!rideData) return null;
//     const safePickupLat = pickupLat
//       ? parseFloat(pickupLat)
//       : parseFloat(rideData?.pickup_location?.latitude);
//     const safePickupLng = pickupLng
//       ? parseFloat(pickupLng)
//       : parseFloat(rideData?.pickup_location?.longitude);
//     const hasValidPickup = !isNaN(safePickupLat) && !isNaN(safePickupLng);

//     const safeDriverLat = driverLocation?.latitude
//       ? parseFloat(driverLocation.latitude)
//       : null;
//     const safeDriverLng = driverLocation?.longitude
//       ? parseFloat(driverLocation.longitude)
//       : null;
//     const hasValidDriver = !isNaN(safeDriverLat) && !isNaN(safeDriverLng) && safeDriverLat !== null;

//     if (!routeOriginRef.current && hasValidDriver) {
//       routeOriginRef.current = { latitude: safeDriverLat, longitude: safeDriverLng };
//     }

//     let displayWaypoints = [];
//     if (role === 'rider') {
//       displayWaypoints =
//         typeof getFilteredWaypointsForRider === 'function'
//           ? getFilteredWaypointsForRider()
//           : waypoints || [];
//     } else {
//       displayWaypoints = waypoints || [];
//     }

//     const destination =
//       displayWaypoints.length > 0
//         ? displayWaypoints[displayWaypoints.length - 1]
//         : null;
//     const viaPoints = displayWaypoints.slice(0, -1).map((wp) => ({
//       latitude: parseFloat(wp.latitude),
//       longitude: parseFloat(wp.longitude),
//     }));
//     const initialLat = safeDriverLat || safePickupLat || 12.955;
//     const initialLng = safeDriverLng || safePickupLng || 77.7129;

//     const effectiveOrigin =
//       routeOrigin ||
//       routeOriginRef.current ||
//       (hasValidDriver ? { latitude: safeDriverLat, longitude: safeDriverLng } : null);

//     return (
//       <View style={{ flex: 1 }}>
//         {isRerouting && (
//           <View style={styles.reroutingBannerPill}>
//             <Ionicons name="sync" size={14} color="#FFF" />
//             <Text style={styles.reroutingBannerText}>
//               Re-routing shortest path...
//             </Text>
//           </View>
//         )}

//         <MapView
//           ref={mapRef}
//           style={styles.webview}
//           mapId={GOOGLE_MAP_ID}
//           customMapStyle={customMapTheme}
//           initialRegion={{
//             latitude: initialLat,
//             longitude: initialLng,
//             latitudeDelta: LIVE_TRACKING_DELTA,
//             longitudeDelta: LIVE_TRACKING_DELTA,
//           }}
//         >
//           {hasValidDriver && (
//             <Marker
//               coordinate={{ latitude: safeDriverLat, longitude: safeDriverLng }}
//               flat={true}
//               rotation={driverLocation.heading || 0}
//               anchor={{ x: 0.5, y: 0.5 }}
//               zIndex={999}
//             >
//               <Image
//                 source={require('../../assets/images/car.png')}
//                 style={{ width: 42, height: 42, resizeMode: 'contain' }}
//               />
//             </Marker>
//           )}

//           {role === 'rider' && hasValidPickup && (
//             <Marker
//               coordinate={{ latitude: safePickupLat, longitude: safePickupLng }}
//               anchor={{ x: 0.5, y: 1 }}
//             >
//               <View style={styles.simpleMarker}>
//                 <Ionicons name="person" size={18} color="white" />
//               </View>
//             </Marker>
//           )}

//           {role === 'driver' &&
//             displayWaypoints.map((wp, index) => {
//               const isPickup = wp.action === 'pickup';
//               const lat = parseFloat(wp.latitude);
//               const lng = parseFloat(wp.longitude);
//               if (isNaN(lat) || isNaN(lng)) return null;
//               const riderNumber = getRiderNumber(wp.user_id);
//               const riderName = getRiderName(wp.user_id);
//               const pinColor = isPickup ? Colors.successGreen : Colors.secondaryColor;

//               const distanceLabel =
//                 formatStopDistance(wp.distance_meters) ??
//                 formatStopDistance(
//                   getStopData(wp.user_id, wp.action)?.distance_meters
//                 );
//               const etaLabel =
//                 formatStopEta(wp.eta_minutes) ??
//                 formatStopEta(getStopData(wp.user_id, wp.action)?.eta_minutes);

//               return (
//                 <Marker
//                   key={`wp-${index}`}
//                   coordinate={{ latitude: lat, longitude: lng }}
//                   anchor={{ x: 0.5, y: 1 }}
//                 >
//                   <View style={styles.teardropMarkerWrap}>
//                     <View style={styles.teardropLabelTag}>
//                       <Text numberOfLines={1} style={styles.teardropLabelTitle}>
//                         {`${riderName} · ${isPickup ? 'Pickup' : 'Dropoff'}`}
//                       </Text>
//                       {(distanceLabel || etaLabel) && (
//                         <Text numberOfLines={1} style={styles.teardropLabelSub}>
//                           {[distanceLabel, etaLabel].filter(Boolean).join(' · ')}
//                         </Text>
//                       )}
//                     </View>

//                     <View
//                       style={[styles.teardropPin, { backgroundColor: pinColor }]}
//                     >
//                       <View style={styles.teardropPinInner}>
//                         <Text style={styles.teardropPinNumber}>
//                           {riderNumber ?? '?'}
//                         </Text>
//                       </View>
//                     </View>
//                     <View style={styles.teardropAnchorDot} />
//                   </View>
//                 </Marker>
//               );
//             })}

//           {/* Silent Route Calculator: Fires on initial load or when off-route increments routeKey */}
//           {role === 'rider' ? (
//             effectiveOrigin &&
//             hasValidPickup && (
//               <MapViewDirections
//                 key={`rider-route-${routeKey}`}
//                 origin={effectiveOrigin}
//                 destination={{ latitude: safePickupLat, longitude: safePickupLng }}
//                 apikey={GOOGLE_MAPS_APIKEY}
//                 mode="DRIVING"
//                 precision="high"
//                 strokeWidth={0}
//                 strokeColor="transparent"
//                 resetOnChange={false}
//                 onReady={(result) => {
//                   setIsRerouting(false);
//                   if (result.duration) {
//                     setEtaMinutes(Math.ceil(result.duration));
//                   }
//                   fullRouteRef.current = result.coordinates;
//                   setRouteCoords(result.coordinates);

//                   if (!routeFitDone.current && result.coordinates.length > 0) {
//                     routeFitDone.current = true;
//                     mapRef.current?.fitToCoordinates(result.coordinates, {
//                       edgePadding: { top: 120, right: 80, bottom: 350, left: 80 },
//                       animated: true,
//                     });
//                   }
//                 }}
//                 onError={() => setIsRerouting(false)}
//               />
//             )
//           ) : (
//             effectiveOrigin &&
//             destination && (
//               <MapViewDirections
//                 key={`driver-route-${routeKey}-${displayWaypoints.length}`}
//                 origin={effectiveOrigin}
//                 waypoints={viaPoints}
//                 destination={{
//                   latitude: parseFloat(destination.latitude),
//                   longitude: parseFloat(destination.longitude),
//                 }}
//                 apikey={GOOGLE_MAPS_APIKEY}
//                 mode="DRIVING"
//                 precision="high"
//                 strokeWidth={0}
//                 strokeColor="transparent"
//                 optimizeWaypoints={false}
//                 resetOnChange={false}
//                 onReady={(result) => {
//                   setIsRerouting(false);
//                   if (result.duration) {
//                     setEtaMinutes(Math.ceil(result.duration));
//                   }
//                   fullRouteRef.current = result.coordinates;
//                   setRouteCoords(result.coordinates);

//                   if (!routeFitDone.current && result.coordinates.length > 0) {
//                     routeFitDone.current = true;
//                     mapRef.current?.fitToCoordinates(result.coordinates, {
//                       edgePadding: { top: 120, right: 80, bottom: 350, left: 80 },
//                       animated: true,
//                     });
//                   }
//                 }}
//                 onError={() => setIsRerouting(false)}
//               />
//             )
//           )}

//           {/* Active Trimmed & Re-Routed Polyline */}
//           {routeCoords.length > 1 && (
//             <Polyline
//               coordinates={routeCoords}
//               strokeWidth={5}
//               strokeColor={ROUTE_LINE_COLOR}
//               lineCap="round"
//               lineJoin="round"
//               zIndex={995}
//             />
//           )}
//         </MapView>
//       </View>
//     );
//   };

//   if (!rideData)
//     return (
//       <SafeAreaView style={styles.loadingContainer}>
//         <Text style={styles.loadingText}>Loading Trip Data...</Text>
//       </SafeAreaView>
//     );

//   // ==========================================
//   // DRIVER UI
//   // ==========================================
//   if (role === 'driver') {
//     let allRiders = [];
//     if (rideData.status !== 'completed' && rideData.status !== 'cancelled') {
//       allRiders.push({
//         id: rideData.rider.id,
//         name: rideData.rider.first_name || 'Primary Rider',
//         status: rideData.rider_pickup_status || 'accepted',
//         isPrimary: true,
//         pickup:
//           rideData.pickup_address ||
//           rideData.pickup_location?.address ||
//           rideData.pickup_location?.formatted_address ||
//           'Pickup unavailable',
//         dropoff:
//           rideData.dropoff_address ||
//           rideData.dropoff_location?.address ||
//           rideData.dropoff_location?.formatted_address ||
//           'Dropoff unavailable',
//       });
//     }

//     rideData.participants?.forEach((p) => {
//       if (p.status === 'accepted' || p.status === 'picked_up') {
//         const pPickup =
//           p.pickup_address ||
//           p.pickup_location?.address ||
//           p.pickup_location?.formatted_address ||
//           'Pickup unavailable';
//         const pDropoff =
//           p.dropoff_address ||
//           p.dropoff_location?.address ||
//           p.dropoff_location?.formatted_address ||
//           'Dropoff unavailable';
//         allRiders.push({
//           id: p.user.id,
//           name: p.user.first_name || 'Pool Rider',
//           status: p.status,
//           isPrimary: false,
//           pickup: pPickup,
//           dropoff: pDropoff,
//         });
//       }
//     });

//     return (
//       <View style={styles.container}>
//         {renderChatNotificationPopup()}

//         <Modal visible={poolRequestVisible} transparent animationType="slide">
//           <View style={styles.modalOverlay}>
//             <View style={styles.premiumCard}>
//               <View style={styles.headerIndicator} />
//               <View style={styles.cardHeader}>
//                 <View>
//                   <Text style={styles.newRequestText}>POOL RIDE REQUEST</Text>
//                   <Text style={styles.distanceSubtext}>
//                     Additional passenger wants to join
//                   </Text>
//                 </View>
//                 <View style={styles.fareContainer}>
//                   <Ionicons name="people" size={22} color="#10B981" />
//                 </View>
//               </View>
//               <View style={styles.routeContainer}>
//                 <View style={styles.routeTimeline}>
//                   <View
//                     style={[styles.timelineDot, { backgroundColor: '#22C55E' }]}
//                   />
//                   <View style={styles.verticalDivider} />
//                   <View
//                     style={[styles.timelineDot, { backgroundColor: '#EF4444' }]}
//                   />
//                 </View>
//                 <View style={styles.addressWrapper}>
//                   <View style={styles.addressNode}>
//                     <Text style={styles.addressLabel}>RIDER</Text>
//                     <Text style={styles.addressValue}>
//                       {poolRequest?.rider_name}
//                     </Text>
//                   </View>
//                   <View style={[styles.addressNode, { marginTop: 16 }]}>
//                     <Text style={styles.addressLabel}>PICKUP LOCATION</Text>
//                     <Text style={styles.addressValue}>
//                       {poolRequest?.pickup_address ||
//                         poolRequest?.pickup_location?.address ||
//                         'Pickup address unmapped'}
//                     </Text>
//                   </View>
//                   <View style={[styles.addressNode, { marginTop: 16 }]}>
//                     <Text style={styles.addressLabel}>DROPOFF LOCATION</Text>
//                     <Text style={styles.addressValue}>
//                       {poolRequest?.dropoff_address || 'Dropoff unavailable'}
//                     </Text>
//                   </View>
//                   <View style={[styles.addressNode, { marginTop: 16 }]}>
//                     <Text style={styles.addressLabel}>SEATS</Text>
//                     <Text style={styles.addressValue}>{poolRequest?.seats}</Text>
//                   </View>
//                 </View>
//               </View>
//               <View style={styles.actionButtonGroup}>
//                 <TouchableOpacity
//                   style={styles.declineButton}
//                   onPress={declinePoolRequest}
//                 >
//                   <Text style={styles.declineButtonText}>Decline</Text>
//                 </TouchableOpacity>
//                 <TouchableOpacity
//                   style={styles.acceptButton}
//                   onPress={acceptPoolRequest}
//                 >
//                   <Text style={styles.acceptButtonText}>Accept Rider</Text>
//                 </TouchableOpacity>
//               </View>
//             </View>
//           </View>
//         </Modal>

//         <View style={styles.mapContainer}>{renderMap()}</View>

//         <View style={styles.driverBottomSheet}>
//           <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
//           <View style={styles.sheetTint} />
//           <View style={{ flex: 1 }}>
//             <View style={styles.dragHandleV2} />
//             <View style={styles.sheetHeaderRowV2}>
//               <View>
//                 <Text style={styles.sheetTitleV2}>Passenger Queue</Text>
//                 <Text style={styles.sheetSubtitleV2}>
//                   {allRiders.length} active rider{allRiders.length === 1 ? '' : 's'}
//                 </Text>
//               </View>
//               <View style={styles.queueBadgeV2}>
//                 <Ionicons name="people" size={16} color="#8A6D1C" />
//                 <Text style={styles.queueBadgeTextV2}>{allRiders.length}</Text>
//               </View>
//             </View>

//             <FlatList
//               data={allRiders}
//               keyExtractor={(item) => item.id.toString()}
//               showsVerticalScrollIndicator={true}
//               style={{ flex: 1 }}
//               contentContainerStyle={{ paddingBottom: 30, paddingHorizontal: 20 }}
//               renderItem={({ item, index }) => {
//                 const isWaitingForPickup = [
//                   'driver_assigned',
//                   'driver_arriving',
//                   'arrived',
//                   'accepted',
//                 ].includes(item.status);
//                 const isInTransit = ['in_progress', 'picked_up'].includes(
//                   item.status
//                 );
//                 const riderNumber = getRiderNumber(item.id) ?? index + 1;
//                 const pinValue = otpInputs[item.id] || '';
//                 const hasPinError = !!pinErrors[item.id];

//                 return (
//                   <View style={styles.riderCardV2}>
//                     <View style={styles.riderHeaderRowV2}>
//                       <View style={styles.numberColumnV2}>
//                         <View style={styles.numberPillV2}>
//                           <Text style={styles.numberPillTextV2}>{riderNumber}</Text>
//                         </View>
//                         <LinearGradient
//                           colors={['#0A2E24', 'rgba(10,46,36,0)']}
//                           style={styles.numberLineV2}
//                         />
//                       </View>
//                       <LinearGradient
//                         colors={['#1B6B4A', '#0A2E24']}
//                         start={{ x: 0, y: 0 }}
//                         end={{ x: 1, y: 1 }}
//                         style={styles.avatarV2}
//                       >
//                         <Text style={styles.avatarTextV2}>
//                           {initialsOf(item.name)}
//                         </Text>
//                       </LinearGradient>
//                       <View style={{ flex: 1 }}>
//                         <Text style={styles.riderNameV2}>{item.name}</Text>
//                         <View style={styles.roleBadgeV2}>
//                           <Text style={styles.roleBadgeTextV2}>
//                             {item.isPrimary ? 'Primary trip' : 'Pool rider'}
//                           </Text>
//                         </View>
//                       </View>
//                       <TouchableOpacity
//                         style={styles.chatBtnV2}
//                         onPress={async () => {
//                           dismissChatNotificationBanner();
//                           setDriverUnread((prev) => ({
//                             ...prev,
//                             [item.id]: false,
//                           }));
//                           await AsyncStorage.removeItem(
//                             `chat_unread_${rideId}_${item.id}`
//                           );
//                           router.push({
//                             pathname: '/Chat/chatScreen',
//                             params: {
//                               trip_id: rideId,
//                               role: 'driver',
//                               target_user_id: item.id,
//                             },
//                           });
//                         }}
//                       >
//                         <Ionicons
//                           name="chatbubble-outline"
//                           size={18}
//                           color={Colors.primaryColor}
//                         />
//                         {driverUnread[item.id] && (
//                           <View style={styles.chatUnreadDotV2} />
//                         )}
//                       </TouchableOpacity>
//                     </View>
//                     <View style={styles.dividerV2} />
//                     <View style={styles.tripDetailsV2}>
//                       <View style={styles.detailRowV2}>
//                         <View style={styles.pickupDotV2} />
//                         <View style={{ flex: 1 }}>
//                           <Text style={styles.detailLabelV2}>Pickup</Text>
//                           <Text
//                             style={styles.detailAddressV2}
//                             numberOfLines={1}
//                           >
//                             {item.pickup || 'Pickup unavailable'}
//                           </Text>
//                         </View>
//                       </View>
//                       <View style={[styles.detailRowV2, { marginBottom: 13 }]}>
//                         <View style={styles.dropoffDotV2} />
//                         <View style={{ flex: 1 }}>
//                           <Text style={styles.detailLabelV2}>Drop-off</Text>
//                           <Text
//                             style={styles.detailAddressV2}
//                             numberOfLines={1}
//                           >
//                             {item.dropoff || 'Destination hidden'}
//                           </Text>
//                         </View>
//                       </View>
//                       <View
//                         style={[
//                           styles.statusRowV2,
//                           {
//                             backgroundColor: isInTransit
//                               ? 'rgba(91,201,160,0.1)'
//                               : 'rgba(232,163,61,0.1)',
//                           },
//                         ]}
//                       >
//                         <View style={styles.statusRowLeftV2}>
//                           <View
//                             style={[
//                               styles.statusDotV2,
//                               {
//                                 backgroundColor: isInTransit
//                                   ? '#5BC9A0'
//                                   : '#E8A33D',
//                               },
//                             ]}
//                           />
//                           <Text style={styles.statusLabelV2}>Live status</Text>
//                         </View>
//                         <Text
//                           style={[
//                             styles.statusValueV2,
//                             { color: isInTransit ? '#1B8C5A' : '#C99A2E' },
//                           ]}
//                         >
//                           {item.status.replace(/_/g, ' ').toUpperCase()}
//                         </Text>
//                       </View>
//                     </View>
//                     {isWaitingForPickup && (
//                       <View style={styles.actionZoneV2}>
//                         {(() => {
//                           const pickupStop = getStopData(item.id, 'pickup');
//                           const pickupDistanceLabel = formatStopDistance(
//                             pickupStop?.distance_meters
//                           );
//                           const pickupEtaLabel = formatStopEta(
//                             pickupStop?.eta_minutes
//                           );
//                           if (!pickupDistanceLabel && !pickupEtaLabel) return null;
//                           return (
//                             <View style={styles.transitCardV2}>
//                               <View style={styles.transitLeftV2}>
//                                 <Ionicons
//                                   name="navigate-outline"
//                                   size={20}
//                                   color="#E8A33D"
//                                 />
//                                 <Text style={styles.transitTextV2}>
//                                   {pickupDistanceLabel
//                                     ? `${pickupDistanceLabel} to pickup`
//                                     : 'En route to pickup'}
//                                 </Text>
//                               </View>
//                               {pickupEtaLabel && (
//                                 <View style={styles.transitEtaRowV2}>
//                                   <Text style={styles.transitEtaNumV2}>
//                                     {pickupStop.eta_minutes}
//                                   </Text>
//                                   <Text style={styles.transitEtaUnitV2}>min</Text>
//                                 </View>
//                               )}
//                             </View>
//                           );
//                         })()}
//                         <Text style={styles.pinLabelV2}>
//                           Enter 4-digit PIN from rider
//                         </Text>
//                         <View style={styles.pinCellsWrapV2}>
//                           <Animated.View
//                             style={[
//                               styles.pinCellsRowV2,
//                               {
//                                 transform: [
//                                   { translateX: getShakeAnim(item.id) },
//                                 ],
//                               },
//                             ]}
//                           >
//                             {renderPinCells(pinValue)}
//                           </Animated.View>
//                           <TextInput
//                             ref={(ref) => {
//                               otpCellRefs.current[item.id] = ref;
//                             }}
//                             value={pinValue}
//                             onChangeText={(val) => {
//                               setOtpInputs({
//                                 ...otpInputs,
//                                 [item.id]: val.replace(/\D/g, '').slice(0, 4),
//                               });
//                               setPinErrors((prev) => ({
//                                 ...prev,
//                                 [item.id]: false,
//                               }));
//                             }}
//                             keyboardType="number-pad"
//                             maxLength={4}
//                             style={styles.hiddenPinInputV2}
//                           />
//                         </View>
//                         {hasPinError && (
//                           <Text style={styles.pinErrorTextV2}>
//                             Incorrect PIN — ask rider to check their app
//                           </Text>
//                         )}
//                         <TouchableOpacity
//                           onPress={() => verifyRiderOtp(item.id, item.isPrimary)}
//                           activeOpacity={0.9}
//                         >
//                           <LinearGradient
//                             colors={['#EFB155', '#E8A33D']}
//                             style={styles.verifyCtaV2}
//                           >
//                             <Ionicons
//                               name="shield-checkmark"
//                               size={19}
//                               color="#2A1F06"
//                             />
//                             <Text style={styles.verifyCtaTextV2}>
//                               Verify PIN &amp; start trip
//                             </Text>
//                           </LinearGradient>
//                         </TouchableOpacity>
//                       </View>
//                     )}
//                     {isInTransit && (
//                       <View style={styles.actionZoneV2}>
//                         {(() => {
//                           const dropoffStop = getStopData(item.id, 'dropoff');
//                           const dropoffDistanceLabel = formatStopDistance(
//                             dropoffStop?.distance_meters
//                           );
//                           return (
//                             <View style={styles.transitCardV2}>
//                               <View style={styles.transitLeftV2}>
//                                 <Ionicons
//                                   name="checkmark-circle-outline"
//                                   size={20}
//                                   color="#5BC9A0"
//                                 />
//                                 <Text style={styles.transitTextV2}>
//                                   {dropoffDistanceLabel
//                                     ? `On board · ${dropoffDistanceLabel} to drop-off`
//                                     : 'Rider on board · In transit'}
//                                 </Text>
//                               </View>
//                               <View style={styles.transitEtaRowV2}>
//                                 <Text style={styles.transitEtaNumV2}>
//                                   {dropoffStop?.eta_minutes ?? '--'}
//                                 </Text>
//                                 <Text style={styles.transitEtaUnitV2}>min</Text>
//                               </View>
//                             </View>
//                           );
//                         })()}
//                         <Text style={styles.pinLabelV2}>
//                           Enter 4-digit drop-off PIN from rider
//                         </Text>
//                         <View style={styles.pinCellsWrapV2}>
//                           <Animated.View
//                             style={[
//                               styles.pinCellsRowV2,
//                               {
//                                 transform: [
//                                   { translateX: getShakeAnim(item.id) },
//                                 ],
//                               },
//                             ]}
//                           >
//                             {renderPinCells(pinValue)}
//                           </Animated.View>
//                           <TextInput
//                             ref={(ref) => {
//                               otpCellRefs.current[item.id] = ref;
//                             }}
//                             value={pinValue}
//                             onChangeText={(val) => {
//                               setOtpInputs({
//                                 ...otpInputs,
//                                 [item.id]: val.replace(/\D/g, '').slice(0, 4),
//                               });
//                               setPinErrors((prev) => ({
//                                 ...prev,
//                                 [item.id]: false,
//                               }));
//                             }}
//                             keyboardType="number-pad"
//                             maxLength={4}
//                             style={styles.hiddenPinInputV2}
//                           />
//                         </View>
//                         {hasPinError && (
//                           <Text style={styles.pinErrorTextV2}>
//                             Incorrect PIN — ask rider to check their app
//                           </Text>
//                         )}
//                         <TouchableOpacity
//                           onPress={() => dropOffRider(item.id)}
//                           activeOpacity={0.9}
//                         >
//                           <LinearGradient
//                             colors={['#1B6B4A', '#0A2E24']}
//                             style={styles.dropoffCtaV2}
//                           >
//                             <Ionicons
//                               name="arrow-forward-circle-outline"
//                               size={20}
//                               color="#E8A33D"
//                             />
//                             <Text style={styles.dropoffCtaTextV2}>
//                               Complete drop-off
//                             </Text>
//                           </LinearGradient>
//                         </TouchableOpacity>
//                       </View>
//                     )}
//                   </View>
//                 );
//               }}
//             />
//           </View>
//         </View>
//       </View>
//     );
//   }

//   // ==========================================
//   // RIDER UI
//   // ==========================================
//   const vehicleData = rideData?.vehicle || {};
//   const driverData = rideData?.driver || {};
//   const myParticipant = rideData?.participants?.find(
//     (p) => String(p.user?.id) === String(userId)
//   );
//   const pickupAddress = myParticipant
//     ? myParticipant.pickup_address ||
//       myParticipant.pickup_location?.address ||
//       myParticipant.pickup_location?.formatted_address ||
//       rideData?.pickup_address ||
//       'Loading...'
//     : rideData?.pickup_address || params?.pickupAddress || 'Loading...';
//   const dropoffAddress = myParticipant
//     ? myParticipant.dropoff_address ||
//       myParticipant.dropoff_location?.address ||
//       myParticipant.dropoff_location?.formatted_address ||
//       rideData?.dropoff_address ||
//       'Loading...'
//     : rideData?.dropoff_address || params?.dropoffAddress || 'Loading...';
//   const fareAmount = rideData?.estimated_fare || 0;
//   const rideServerObject = { ...rideData, ...rideDetails };

//   return (
//     <SafeAreaView style={styles.container}>
//       {renderChatNotificationPopup()}

//       <View style={styles.mapContainer}>{renderMap()}</View>

//       <TouchableOpacity
//         style={styles.sosButton}
//         onPress={() => setSOSVisible(true)}
//       >
//         <Ionicons name="shield" size={28} color="#FFF" />
//         <Text style={styles.sosText}>SOS</Text>
//       </TouchableOpacity>

//       <View style={styles.bottomSheet}>
//         <ScrollView showsVerticalScrollIndicator={false}>
//           <View style={styles.statusContainer}>
//             {rideServerObject?.status === 'driver_assigned' ||
//             rideServerObject?.status === 'driver_arriving' ||
//             rideServerObject?.status === 'arrived' ? (
//               <>
//                 <Text style={styles.etaText}>
//                   {etaMinutes !== null && etaMinutes !== undefined
//                     ? `${etaMinutes} min`
//                     : '-- min'}
//                 </Text>
//                 <Text style={styles.arrivingText}>
//                   {rideServerObject?.status === 'arrived'
//                     ? 'Driver arrived'
//                     : 'Driver arriving'}
//                 </Text>
//               </>
//             ) : (
//               <Text style={styles.statusText}>
//                 {rideServerObject?.status
//                   ? rideServerObject.status.replaceAll('_', ' ')
//                   : 'Locating your ride...'}
//               </Text>
//             )}
//           </View>

//           <View style={styles.verificationRow}>
//             <View style={styles.vehicleInfoBlock}>
//               <Text style={styles.vehicleNumberBig}>
//                 {vehicleData.license_plate ||
//                   vehicleData.vehicle_number ||
//                   'Awaiting...'}
//               </Text>
//               <Text style={styles.vehicleModelSmall}>
//                 {vehicleData.color}{' '}
//                 {vehicleData.model || vehicleData.make || 'Vehicle Assigned'}
//               </Text>
//             </View>
//             <View style={styles.codeSection}>
//               <Text style={styles.codeLabel}>Verification Code</Text>
//               <View style={styles.codeContainer}>
//                 <Text style={styles.codeText}>{verificationCode}</Text>
//               </View>
//             </View>
//           </View>

//           <View style={styles.driverCard}>
//             <View style={styles.driverInfoContainer}>
//               <Text style={styles.driverName}>
//                 {driverData.first_name ||
//                   driverData.full_name ||
//                   'Assigned Driver'}
//               </Text>
//               <Text style={styles.driverPhone}>
//                 {driverData.phone || driverData.phone_number || 'Retrieving...'}
//               </Text>
//             </View>
//             <View style={styles.actionButtons}>
//               <TouchableOpacity style={styles.chatButton} onPress={openChat}>
//                 <Ionicons name="chatbubble" size={20} color="#fff" />
//                 {hasUnread && <View style={styles.chatUnreadDotV2} />}
//               </TouchableOpacity>
//               <TouchableOpacity style={styles.callButton} onPress={callDriver}>
//                 <Ionicons name="call" size={22} color="#fff" />
//               </TouchableOpacity>
//             </View>
//           </View>

//           <Text style={styles.sectionTitle}>Trip Details</Text>
//           <TouchableOpacity
//             style={styles.detailCard}
//             onPress={() => setTripDetailsVisible(true)}
//           >
//             <View style={styles.tripHeader}>
//               <Text style={styles.tripTitle}>Trip Details</Text>
//               <Ionicons name="chevron-up" size={20} color="#666" />
//             </View>
//             <View style={{ marginTop: 10 }}>
//               <Text numberOfLines={1} style={styles.value}>
//                 🟢 {pickupAddress}
//               </Text>
//               <View
//                 style={{
//                   width: 1,
//                   height: 18,
//                   backgroundColor: '#ccc',
//                   marginLeft: 7,
//                   marginVertical: 4,
//                 }}
//               />
//               <Text numberOfLines={1} style={styles.value}>
//                 📍 {dropoffAddress}
//               </Text>
//             </View>
//           </TouchableOpacity>
//         </ScrollView>

//         <Modal
//           visible={tripDetailsVisible}
//           transparent
//           animationType="slide"
//           onRequestClose={() => setTripDetailsVisible(false)}
//         >
//           <View style={styles.modalOverlay}>
//             <View style={styles.bottomModal}>
//               <View style={styles.dragHandle} />
//               <View style={styles.modalHeader}>
//                 <Text style={styles.modalTitle}>Trip Details</Text>
//                 <TouchableOpacity onPress={() => setTripDetailsVisible(false)}>
//                   <Ionicons name="close" size={24} color="#000" />
//                 </TouchableOpacity>
//               </View>
//               <ScrollView>
//                 <View style={styles.divider} />
//                 <Text style={styles.modalLabel}>Pickup Location</Text>
//                 <Text style={styles.modalValue}>{pickupAddress}</Text>
//                 <View style={styles.divider} />
//                 <Text style={styles.modalLabel}>Destination</Text>
//                 <Text style={styles.modalValue}>{dropoffAddress}</Text>
//                 <View style={styles.divider} />
//                 <Text style={styles.modalLabel}>Fare Amount</Text>
//                 <Text style={styles.modalFare}>
//                   R {parseFloat(fareAmount).toFixed(2)}
//                 </Text>
//                 <View style={styles.divider} />
//                 <TouchableOpacity
//                   style={{
//                     backgroundColor: '#FF8811',
//                     paddingVertical: 14,
//                     borderRadius: 12,
//                     marginTop: 15,
//                     flexDirection: 'row',
//                     justifyContent: 'center',
//                     alignItems: 'center',
//                   }}
//                   onPress={shareTrip}
//                 >
//                   <Ionicons
//                     name="share-social"
//                     size={20}
//                     color="#fff"
//                     style={{ marginRight: 8 }}
//                   />
//                   <Text
//                     style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}
//                   >
//                     Share Trip
//                   </Text>
//                 </TouchableOpacity>
//               </ScrollView>
//             </View>
//           </View>
//         </Modal>

//         <Modal visible={sosVisible} transparent animationType="slide">
//           <View style={styles.sosOverlay}>
//             <View style={styles.sosContainer}>
//               <View style={styles.sosHandle} />
//               <View style={styles.sosHeader}>
//                 <Ionicons name="warning" size={40} color="#FF3B30" />
//                 <Text style={styles.sosTitle}>Emergency Assistance</Text>
//                 <Text style={styles.sosSubtitle}>
//                   Your location and driver information will be shared.
//                 </Text>
//               </View>
//               <View style={styles.quickActionRow}>
//                 <TouchableOpacity
//                   style={styles.quickAction}
//                   onPress={() => Linking.openURL('tel:10111')}
//                 >
//                   <Ionicons name="call" size={24} color="#FF3B30" />
//                   <Text>Police</Text>
//                 </TouchableOpacity>
//               </View>
//               <TouchableOpacity
//                 activeOpacity={0.9}
//                 style={styles.sosActionButton}
//                 onPress={() =>
//                   sos.isActive ? sos.resolve() : sos.trigger(rideId)
//                 }
//               >
//                 <View style={styles.sosIconContainer}>
//                   <Ionicons name="shield" size={26} color="#FF3B30" />
//                 </View>
//                 <View style={{ flex: 1 }}>
//                   <Text style={styles.sosButtonTitle}>
//                     {sos.isActive ? 'Mark as Resolved' : 'Send SOS Alert'}
//                   </Text>
//                   <Text style={styles.sosButtonSubtitle}>
//                     {sos.isActive
//                       ? 'Stop sharing location and audio'
//                       : 'Notify emergency contacts'}
//                   </Text>
//                 </View>
//               </TouchableOpacity>
//               {sos.isActive && (
//                 <View style={styles.successBox}>
//                   <Ionicons name="checkmark-circle" size={24} color="#22C55E" />
//                   <Text style={styles.successText}>
//                     SOS Alert Sent Successfully
//                   </Text>
//                 </View>
//               )}
//               <TouchableOpacity onPress={() => setSOSVisible(false)}>
//                 <Text style={styles.cancelText}>Cancel</Text>
//               </TouchableOpacity>
//             </View>
//           </View>
//         </Modal>
//       </View>
//     </SafeAreaView>
//   );
// }

// const styles = StyleSheet.create({
//   container: { flex: 1, backgroundColor: '#fff' },
//   webview: { flex: 1 },
//   loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
//   loadingText: { fontSize: 16, color: '#666', fontWeight: '500' },
//   mapContainer: { flex: 0.55 },
//   simpleMarker: {
//     width: 38,
//     height: 38,
//     borderRadius: 19,
//     backgroundColor: '#22C55E',
//     borderWidth: 4,
//     borderColor: '#FF8811',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   markerPinNeedle: {
//     width: 0,
//     height: 0,
//     backgroundColor: 'transparent',
//     borderStyle: 'solid',
//     borderLeftWidth: 5,
//     borderRightWidth: 5,
//     borderTopWidth: 6,
//     borderLeftColor: 'transparent',
//     borderRightColor: 'transparent',
//     borderTopColor: '#FFFFFF',
//     marginTop: -1,
//   },

//   // --- Re-routing Pill Indicator ---
//   reroutingBannerPill: {
//     position: 'absolute',
//     top: 16,
//     alignSelf: 'center',
//     zIndex: 90,
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 6,
//     backgroundColor: '#D97706',
//     paddingHorizontal: 14,
//     paddingVertical: 7,
//     borderRadius: 20,
//     shadowColor: '#000',
//     shadowOpacity: 0.25,
//     shadowRadius: 4,
//     elevation: 6,
//   },
//   reroutingBannerText: {
//     color: '#FFFFFF',
//     fontSize: 12,
//     fontWeight: '700',
//   },

//   // --- In-App Chat Pop-Up Notification Banner ---
//   chatPopupBanner: {
//     position: 'absolute',
//     top: 48,
//     left: 16,
//     right: 16,
//     zIndex: 9999,
//     elevation: 25,
//   },
//   chatPopupInner: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#0F172A',
//     borderRadius: 18,
//     padding: 14,
//     borderWidth: 1.5,
//     borderColor: 'rgba(212,175,55,0.45)',
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 10 },
//     shadowOpacity: 0.35,
//     shadowRadius: 16,
//   },
//   chatPopupAvatar: {
//     width: 44,
//     height: 44,
//     borderRadius: 22,
//     borderWidth: 1.5,
//     borderColor: '#D4AF37',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginRight: 12,
//   },
//   chatPopupAvatarText: {
//     color: '#FAF7F2',
//     fontSize: 17,
//     fontWeight: '800',
//   },
//   chatPopupLiveDot: {
//     position: 'absolute',
//     bottom: 0,
//     right: 0,
//     width: 12,
//     height: 12,
//     borderRadius: 6,
//     backgroundColor: '#22C55E',
//     borderWidth: 2,
//     borderColor: '#0F172A',
//   },
//   chatPopupContent: {
//     flex: 1,
//     marginRight: 10,
//   },
//   chatPopupTitleRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//     marginBottom: 3,
//   },
//   chatPopupSenderName: {
//     color: '#FFFFFF',
//     fontSize: 15,
//     fontWeight: '800',
//     maxWidth: '62%',
//   },
//   chatPopupRoleBadge: {
//     backgroundColor: 'rgba(232,163,61,0.18)',
//     paddingHorizontal: 7,
//     paddingVertical: 2,
//     borderRadius: 6,
//     borderWidth: 1,
//     borderColor: 'rgba(232,163,61,0.4)',
//   },
//   chatPopupRoleText: {
//     color: '#E8A33D',
//     fontSize: 9.5,
//     fontWeight: '800',
//     textTransform: 'uppercase',
//     letterSpacing: 0.5,
//   },
//   chatPopupMessageText: {
//     color: '#E2E8F0',
//     fontSize: 13.5,
//     fontWeight: '500',
//     lineHeight: 18,
//   },
//   chatPopupActions: {
//     alignItems: 'flex-end',
//     justifyContent: 'space-between',
//     gap: 8,
//   },
//   chatPopupReplyPill: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 4,
//     backgroundColor: '#E8A33D',
//     paddingHorizontal: 10,
//     paddingVertical: 6,
//     borderRadius: 12,
//   },
//   chatPopupReplyText: {
//     color: '#0A2E24',
//     fontSize: 11.5,
//     fontWeight: '800',
//   },
//   chatPopupCloseBtn: {
//     padding: 2,
//   },

//   // --- Teardrop waypoint marker ---
//   teardropMarkerWrap: { alignItems: 'center', justifyContent: 'center' },
//   teardropPin: {
//     width: 34,
//     height: 34,
//     borderRadius: 17,
//     borderTopRightRadius: 2,
//     transform: [{ rotate: '-45deg' }],
//     borderWidth: 3,
//     borderColor: '#FFFFFF',
//     shadowColor: '#000',
//     shadowOpacity: 0.3,
//     shadowRadius: 4,
//     shadowOffset: { width: 0, height: 2 },
//     elevation: 6,
//     marginBottom: 2,
//   },
//   teardropPinInner: {
//     flex: 1,
//     alignItems: 'center',
//     justifyContent: 'center',
//     transform: [{ rotate: '45deg' }],
//   },
//   teardropPinNumber: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
//   teardropAnchorDot: {
//     width: 6,
//     height: 6,
//     borderRadius: 3,
//     backgroundColor: 'rgba(0,0,0,0.35)',
//     marginTop: -2,
//   },
//   teardropLabelTag: {
//     backgroundColor: Colors.primaryColor,
//     paddingHorizontal: 10,
//     paddingVertical: 5,
//     borderRadius: 8,
//     borderWidth: 1,
//     borderColor: 'rgba(212,175,55,0.4)',
//     shadowColor: '#000',
//     shadowOpacity: 0.2,
//     shadowRadius: 3,
//     elevation: 5,
//     marginBottom: 4,
//     maxWidth: 150,
//     alignItems: 'center',
//   },
//   teardropLabelTitle: {
//     color: '#FFFFFF',
//     fontSize: 11,
//     fontWeight: '700',
//     textAlign: 'center',
//   },
//   teardropLabelSub: {
//     color: 'rgba(255,255,255,0.85)',
//     fontSize: 10,
//     fontWeight: '600',
//     textAlign: 'center',
//     marginTop: 1,
//   },

//   driverBottomSheet: {
//     position: 'absolute',
//     bottom: 0,
//     width: '100%',
//     height: '50%',
//     borderTopLeftRadius: 28,
//     borderTopRightRadius: 28,
//     overflow: 'hidden',
//     shadowColor: '#1C1C1E',
//     shadowOffset: { width: 0, height: -16 },
//     shadowOpacity: 0.16,
//     shadowRadius: 44,
//     elevation: 20,
//     zIndex: 10,
//   },

//   bottomSheet: {
//     flex: 0.45,
//     backgroundColor: '#fff',
//     borderTopLeftRadius: 24,
//     borderTopRightRadius: 24,
//     marginTop: -20,
//     paddingHorizontal: 20,
//     paddingTop: 20,
//   },
//   chatButton: {
//     width: 50,
//     height: 50,
//     borderRadius: 25,
//     backgroundColor: '#FF8811',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   verificationRow: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     marginBottom: 20,
//   },
//   driverInfoContainer: { flex: 1, justifyContent: 'center' },
//   statusContainer: {
//     backgroundColor: '#E8F5E9',
//     padding: 10,
//     borderRadius: 10,
//     alignItems: 'center',
//     marginBottom: 15,
//   },
//   statusText: { color: '#2E7D32', fontWeight: '700' },
//   sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12 },
//   codeContainer: { flexDirection: 'row' },
//   codeText: { fontSize: 18, fontWeight: '700', color: '#000' },
//   driverCard: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     backgroundColor: '#FFFFFF',
//     paddingVertical: 16,
//     paddingHorizontal: 18,
//     borderRadius: 18,
//     borderWidth: 1,
//     borderColor: '#ECECEC',
//     marginBottom: 20,
//   },
//   driverName: { fontSize: 18, fontWeight: '700' },
//   driverPhone: { color: '#666', marginTop: 2 },
//   callButton: {
//     width: 50,
//     height: 50,
//     borderRadius: 25,
//     backgroundColor: '#FF8811',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   detailCard: {
//     backgroundColor: '#F8F8F8',
//     padding: 15,
//     borderRadius: 15,
//     marginBottom: 20,
//     borderWidth: 1,
//     borderColor: '#ECECEC',
//   },
//   value: { fontSize: 14, fontWeight: '600' },
//   divider: { height: 1, backgroundColor: '#E5E5E5', marginVertical: 12 },
//   tripHeader: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//   },
//   tripTitle: { fontSize: 16, fontWeight: '700' },
//   modalOverlay: {
//     flex: 1,
//     backgroundColor: 'rgba(0,0,0,0.4)',
//     justifyContent: 'flex-end',
//   },
//   bottomModal: {
//     backgroundColor: '#FFF',
//     height: '65%',
//     borderTopLeftRadius: 24,
//     borderTopRightRadius: 24,
//     paddingHorizontal: 20,
//     paddingTop: 15,
//   },
//   dragHandle: {
//     width: 50,
//     height: 5,
//     backgroundColor: '#DDD',
//     borderRadius: 10,
//     alignSelf: 'center',
//     marginBottom: 15,
//   },
//   modalHeader: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     marginBottom: 20,
//   },
//   modalTitle: { fontSize: 22, fontWeight: '700' },
//   modalLabel: { fontSize: 12, color: '#777', marginTop: 10 },
//   modalValue: { fontSize: 15, fontWeight: '600', marginTop: 4 },
//   modalFare: { fontSize: 24, fontWeight: '700', color: '#ff9f1c', marginTop: 4 },
//   sosButton: {
//     position: 'absolute',
//     right: 20,
//     bottom: '48%',
//     width: 70,
//     height: 70,
//     borderRadius: 35,
//     backgroundColor: '#FF3B30',
//     justifyContent: 'center',
//     alignItems: 'center',
//     elevation: 12,
//     shadowColor: '#FF3B30',
//     shadowOpacity: 0.4,
//     shadowRadius: 10,
//   },
//   sosText: { color: '#FFF', fontSize: 11, fontWeight: '700' },
//   sosOverlay: {
//     flex: 1,
//     justifyContent: 'flex-end',
//     backgroundColor: 'rgba(0,0,0,0.5)',
//   },
//   sosContainer: {
//     backgroundColor: '#FFF',
//     borderTopLeftRadius: 30,
//     borderTopRightRadius: 30,
//     padding: 24,
//   },
//   sosHandle: {
//     width: 60,
//     height: 5,
//     backgroundColor: '#DDD',
//     borderRadius: 10,
//     alignSelf: 'center',
//     marginBottom: 20,
//   },
//   sosHeader: { alignItems: 'center' },
//   sosTitle: { fontSize: 22, fontWeight: '700', marginTop: 12 },
//   sosSubtitle: { textAlign: 'center', color: '#666', marginTop: 8 },
//   quickActionRow: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     marginTop: 25,
//   },
//   quickAction: {
//     width: 90,
//     height: 90,
//     borderRadius: 20,
//     backgroundColor: '#F8F8F8',
//     justifyContent: 'center',
//     alignItems: 'center',
//     gap: 8,
//   },
//   successBox: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     marginTop: 20,
//   },
//   successText: { marginLeft: 8, color: '#22C55E', fontWeight: '700' },
//   cancelText: {
//     textAlign: 'center',
//     marginTop: 20,
//     fontWeight: '600',
//     color: '#777',
//   },
//   sosActionButton: {
//     height: 75,
//     backgroundColor: '#FFE8E6',
//     borderRadius: 20,
//     marginTop: 30,
//     paddingHorizontal: 15,
//     flexDirection: 'row',
//     alignItems: 'center',
//     borderWidth: 1,
//     borderColor: '#FFD2CE',
//   },
//   sosIconContainer: {
//     width: 48,
//     height: 48,
//     borderRadius: 24,
//     backgroundColor: '#FFF',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginRight: 12,
//   },
//   sosButtonTitle: { fontSize: 17, fontWeight: '700', color: '#FF3B30' },
//   sosButtonSubtitle: { marginTop: 3, fontSize: 12, color: '#666' },
//   vehicleInfoBlock: { flex: 1 },
//   vehicleNumberBig: { fontSize: 22, fontWeight: '800', color: '#111' },
//   vehicleModelSmall: { fontSize: 14, color: '#666', marginTop: 4 },
//   codeSection: { alignItems: 'flex-end' },
//   codeLabel: { fontSize: 12, color: '#666', marginBottom: 6 },
//   actionButtons: { flexDirection: 'row', alignItems: 'center', gap: 12 },
//   etaText: { fontSize: 20, fontWeight: '800', color: '#111827' },
//   arrivingText: { fontSize: 15, color: '#6B7280', marginTop: 4, fontWeight: '600' },

//   premiumCard: {
//     backgroundColor: '#FFFFFF',
//     borderTopLeftRadius: 28,
//     borderTopRightRadius: 28,
//     paddingHorizontal: 20,
//     paddingTop: 12,
//     paddingBottom: 30,
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: -3 },
//     shadowOpacity: 0.15,
//     shadowRadius: 10,
//     elevation: 20,
//   },
//   headerIndicator: {
//     width: 45,
//     height: 5,
//     borderRadius: 3,
//     backgroundColor: '#E2E8F0',
//     alignSelf: 'center',
//     marginBottom: 16,
//   },
//   cardHeader: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     borderBottomWidth: 1,
//     borderBottomColor: '#EDF2F7',
//     paddingBottom: 16,
//     marginBottom: 16,
//   },
//   newRequestText: {
//     fontSize: 13,
//     fontWeight: '800',
//     color: '#FF8811',
//     letterSpacing: 1,
//   },
//   distanceSubtext: { fontSize: 14, color: '#64748B', marginTop: 4 },
//   fareContainer: {
//     backgroundColor: '#EDFDF5',
//     paddingHorizontal: 16,
//     paddingVertical: 10,
//     borderRadius: 12,
//   },
//   routeContainer: { flexDirection: 'row' },
//   routeTimeline: { width: 20, alignItems: 'center', marginRight: 12 },
//   timelineDot: { width: 10, height: 10, borderRadius: 5 },
//   verticalDivider: {
//     flex: 1,
//     width: 2,
//     backgroundColor: '#E2E8F0',
//     marginVertical: 6,
//   },
//   addressWrapper: { flex: 1 },
//   addressNode: { justifyContent: 'center' },
//   addressLabel: {
//     fontSize: 11,
//     fontWeight: '700',
//     color: '#94A3B8',
//     letterSpacing: 0.5,
//   },
//   addressValue: {
//     fontSize: 15,
//     fontWeight: '600',
//     color: '#1E293B',
//     marginTop: 4,
//   },
//   actionButtonGroup: { flexDirection: 'row', marginTop: 24, gap: 12 },
//   declineButton: {
//     flex: 1,
//     height: 54,
//     borderRadius: 14,
//     borderWidth: 1.5,
//     borderColor: '#E2E8F0',
//     backgroundColor: '#F8FAFC',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   declineButtonText: { fontSize: 16, fontWeight: '700', color: '#64748B' },
//   acceptButton: {
//     flex: 2,
//     height: 54,
//     borderRadius: 14,
//     backgroundColor: '#FF8811',
//     justifyContent: 'center',
//     alignItems: 'center',
//     shadowColor: '#FF8811',
//     shadowOffset: { width: 0, height: 4 },
//     shadowOpacity: 0.3,
//     shadowRadius: 6,
//     elevation: 8,
//   },
//   acceptButtonText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },

//   sheetTint: {
//     ...StyleSheet.absoluteFillObject,
//     backgroundColor: 'rgba(250,247,242,0.94)',
//   },
//   dragHandleV2: {
//     width: 40,
//     height: 5,
//     borderRadius: 3,
//     backgroundColor: 'rgba(28,28,30,0.13)',
//     alignSelf: 'center',
//     marginTop: 10,
//     marginBottom: 4,
//   },
//   sheetHeaderRowV2: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     paddingHorizontal: 20,
//     marginTop: 8,
//     marginBottom: 16,
//   },
//   sheetTitleV2: {
//     fontSize: 21,
//     fontWeight: '800',
//     color: '#1C1C1E',
//     letterSpacing: -0.3,
//   },
//   sheetSubtitleV2: {
//     fontSize: 12.5,
//     fontWeight: '600',
//     color: '#8A8175',
//     marginTop: 2,
//   },
//   queueBadgeV2: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 6,
//     backgroundColor: 'rgba(212,175,55,0.14)',
//     borderWidth: 1.5,
//     borderColor: 'rgba(212,175,55,0.42)',
//     paddingVertical: 7,
//     paddingHorizontal: 14,
//     borderRadius: 30,
//   },
//   queueBadgeTextV2: { fontSize: 14, fontWeight: '800', color: '#8A6D1C' },
//   riderCardV2: {
//     backgroundColor: '#FFFFFF',
//     borderRadius: 18,
//     borderWidth: 1.5,
//     borderColor: 'rgba(28,28,30,0.07)',
//     shadowColor: '#1C1C1E',
//     shadowOpacity: 0.08,
//     shadowRadius: 20,
//     shadowOffset: { width: 0, height: 6 },
//     elevation: 5,
//     marginBottom: 14,
//     overflow: 'hidden',
//   },
//   riderHeaderRowV2: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 13,
//     paddingHorizontal: 14,
//     paddingTop: 14,
//     paddingBottom: 12,
//   },
//   numberColumnV2: { alignItems: 'center' },
//   numberPillV2: {
//     width: 22,
//     height: 22,
//     borderRadius: 11,
//     backgroundColor: '#0A2E24',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   numberPillTextV2: { fontSize: 11, fontWeight: '800', color: '#E8A33D' },
//   numberLineV2: { width: 2, height: 22 },
//   avatarV2: {
//     width: 46,
//     height: 46,
//     borderRadius: 23,
//     borderWidth: 2,
//     borderColor: '#D4AF37',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   avatarTextV2: { fontSize: 16, fontWeight: '800', color: '#FAF7F2' },
//   riderNameV2: { fontSize: 15.5, fontWeight: '700', color: '#1C1C1E' },
//   roleBadgeV2: {
//     alignSelf: 'flex-start',
//     marginTop: 4,
//     paddingVertical: 3,
//     paddingHorizontal: 9,
//     backgroundColor: 'rgba(10,46,36,0.09)',
//     borderRadius: 6,
//   },
//   roleBadgeTextV2: {
//     fontSize: 10,
//     fontWeight: '700',
//     letterSpacing: 1,
//     color: '#0A2E24',
//     textTransform: 'uppercase',
//   },
//   chatBtnV2: {
//     width: 40,
//     height: 40,
//     borderRadius: 20,
//     backgroundColor: 'rgba(10,46,36,0.08)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   chatUnreadDotV2: {
//     position: 'absolute',
//     top: 2,
//     right: 2,
//     width: 10,
//     height: 10,
//     borderRadius: 5,
//     backgroundColor: '#5BC9A0',
//     borderWidth: 2,
//     borderColor: '#fff',
//   },
//   dividerV2: {
//     height: 1,
//     backgroundColor: 'rgba(28,28,30,0.06)',
//     marginHorizontal: 14,
//   },
//   tripDetailsV2: { paddingHorizontal: 14, paddingVertical: 12 },
//   detailRowV2: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//     gap: 11,
//     marginBottom: 9,
//   },
//   pickupDotV2: {
//     width: 10,
//     height: 10,
//     borderRadius: 5,
//     backgroundColor: '#5BC9A0',
//     marginTop: 3,
//   },
//   dropoffDotV2: {
//     width: 10,
//     height: 10,
//     borderRadius: 3,
//     backgroundColor: '#E8A33D',
//     marginTop: 3,
//   },
//   detailLabelV2: {
//     fontSize: 10,
//     fontWeight: '700',
//     letterSpacing: 0.5,
//     color: '#9A9082',
//     textTransform: 'uppercase',
//   },
//   detailAddressV2: {
//     fontSize: 13,
//     fontWeight: '600',
//     color: '#1C1C1E',
//     marginTop: 1,
//   },
//   statusRowV2: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     paddingVertical: 10,
//     paddingHorizontal: 13,
//     borderRadius: 12,
//   },
//   statusRowLeftV2: { flexDirection: 'row', alignItems: 'center', gap: 8 },
//   statusDotV2: { width: 8, height: 8, borderRadius: 4 },
//   statusLabelV2: {
//     fontSize: 11.5,
//     fontWeight: '700',
//     color: '#6B6358',
//     letterSpacing: 0.3,
//   },
//   statusValueV2: {
//     fontSize: 12.5,
//     fontWeight: '800',
//     letterSpacing: 1,
//     textTransform: 'uppercase',
//   },
//   actionZoneV2: { paddingHorizontal: 2, paddingTop: 2, marginBottom: 4 },
//   pinLabelV2: {
//     fontSize: 10.5,
//     fontWeight: '700',
//     letterSpacing: 1.5,
//     color: '#8A6D1C',
//     textTransform: 'uppercase',
//     marginBottom: 10,
//   },
//   pinCellsWrapV2: { position: 'relative' },
//   pinCellsRowV2: { flexDirection: 'row', gap: 10, marginBottom: 10 },
//   pinCell: {
//     flex: 1,
//     height: 58,
//     borderRadius: 14,
//     backgroundColor: '#FAF7F2',
//     borderWidth: 2,
//     borderColor: 'rgba(28,28,30,0.1)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   pinCellFilled: {
//     backgroundColor: 'rgba(212,175,55,0.1)',
//     borderColor: '#D4AF37',
//     shadowColor: '#D4AF37',
//     shadowOpacity: 0.22,
//     shadowRadius: 12,
//     elevation: 2,
//   },
//   pinDigitText: { fontSize: 26, fontWeight: '800', color: '#0A2E24' },
//   hiddenPinInputV2: { ...StyleSheet.absoluteFillObject, opacity: 0 },
//   pinErrorTextV2: {
//     fontSize: 12,
//     fontWeight: '600',
//     color: Colors.redColor,
//     marginBottom: 10,
//   },
//   verifyCtaV2: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 10,
//     paddingVertical: 16,
//     borderRadius: 16,
//     shadowColor: '#E8A33D',
//     shadowOpacity: 0.38,
//     shadowRadius: 28,
//     shadowOffset: { width: 0, height: 12 },
//     elevation: 6,
//     marginBottom: 6,
//   },
//   verifyCtaTextV2: {
//     fontSize: 16,
//     fontWeight: '700',
//     color: '#2A1F06',
//     letterSpacing: 0.3,
//   },
//   transitCardV2: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     padding: 12,
//     paddingHorizontal: 14,
//     backgroundColor: 'rgba(91,201,160,0.12)',
//     borderWidth: 1,
//     borderColor: 'rgba(91,201,160,0.35)',
//     borderRadius: 14,
//     marginBottom: 14,
//   },
//   transitLeftV2: { flexDirection: 'row', alignItems: 'center', gap: 10 },
//   transitTextV2: { fontSize: 13.5, fontWeight: '700', color: '#0A2E24' },
//   transitEtaRowV2: { flexDirection: 'row', alignItems: 'baseline', gap: 3 },
//   transitEtaNumV2: {
//     fontSize: 22,
//     fontWeight: '800',
//     color: '#0A2E24',
//     letterSpacing: -0.5,
//   },
//   transitEtaUnitV2: { fontSize: 11, fontWeight: '600', color: '#5C7068' },
//   dropoffCtaV2: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 11,
//     paddingVertical: 17,
//     borderRadius: 16,
//     shadowColor: '#0A2E24',
//     shadowOpacity: 0.32,
//     shadowRadius: 28,
//     shadowOffset: { width: 0, height: 12 },
//     elevation: 6,
//     marginBottom: 6,
//   },
//   dropoffCtaTextV2: { fontSize: 16, fontWeight: '700', color: '#FAF7F2' },
// });

import Ionicons from '@expo/vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import * as SecureStore from 'expo-secure-store';
import * as Location from 'expo-location';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useIsFocused } from '@react-navigation/native';
import {
  ActivityIndicator,
  Alert,
  Animated,
  FlatList,
  Image,
  Linking,
  Modal,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import MapViewDirections from 'react-native-maps-directions';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WS_TRACKING_URL } from '../../constants/apiConfig';
import { Key } from '../../constants/key';
import {
  GOOGLE_MAP_ID,
  LIVE_TRACKING_DELTA,
  MAP_THEME,
  ROUTE_LINE_COLOR,
} from '../../constants/mapTheme';
import { Colors } from '../../constants/styles';
import { useSOSEmergency } from '../../hooks/useSOSEmergency';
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
const OFF_ROUTE_THRESHOLD_METERS = 35; // Re-route when driver deviates > 35m from active path
const REROUTE_COOLDOWN_MS = 4500; // Minimum 4.5s between re-route fetches
const OFF_ROUTE_STRIKES_REQUIRED = 2; // 2 consecutive off-route pings to filter GPS jitter

// ============================================================================
// GEOMETRY HELPERS FOR OFF-ROUTE DETECTION & LIVE POLYLINE TRIMMING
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

export default function ActiverideScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { rideId, role, pickupLat, pickupLng, dropoffLat, dropoffLng } = params;

  const mapRef = useRef(null);
  const wsRef = useRef(null);
  const locationSubRef = useRef(null);
  const [userId, setUserId] = useState(null);
  const [rideData, setRideData] = useState(null);
  const rideDataRef = useRef(null);

  const [waypoints, setWaypoints] = useState([]);
  const [routeCoords, setRouteCoords] = useState([]);
  const fullRouteRef = useRef([]);
  const lastRerouteTimeRef = useRef(0);
  const offRouteStrikesRef = useRef(0);
  const [isRerouting, setIsRerouting] = useState(false);

  const [driverLocation, setDriverLocation] = useState(null);
  const [otpInputs, setOtpInputs] = useState({});
  const [pinErrors, setPinErrors] = useState({});
  const otpCellRefs = useRef({});
  const shakeAnims = useRef({});
  const [rideDetails, setRideDetails] = useState(null);
  const [verificationCode, setVerificationCode] = useState(
    params.verification_code || null
  );
  const [completedFare, setCompletedFare] = useState(null);
  const [hasUnread, setHasUnread] = useState(false);
  const [tripDetailsVisible, setTripDetailsVisible] = useState(false);
  const [sosVisible, setSOSVisible] = useState(false);
  const sos = useSOSEmergency();

  const [etaMinutes, setEtaMinutes] = useState(null);
  const [routeKey, setRouteKey] = useState(0);
  const initialFitDone = useRef(false);
  const routeOriginRef = useRef(null);
  const routeFitDone = useRef(false);
  const [driverUnread, setDriverUnread] = useState({});
  const [routeOrigin, setRouteOrigin] = useState(null);
  const [poolRequestVisible, setPoolRequestVisible] = useState(false);
  const [poolRequest, setPoolRequest] = useState(null);
  const uidRef = useRef(null);

  // Screen-space coordinates for unclipped floating tag cards over the MapView
  const [floatingTags, setFloatingTags] = useState([]);

  // In-App Pop-Up Chat Notification State & Animation
  const [chatNotification, setChatNotification] = useState(null);
  const chatBannerAnim = useRef(new Animated.Value(-150)).current;
  const chatBannerTimeoutRef = useRef(null);

  useEffect(() => {
    rideDataRef.current = rideData;
  }, [rideData]);

  // Resolve safe Pickup & Dropoff coordinates from params or rideData
  const getSafeCoords = useCallback(() => {
    const currentRide = rideDataRef.current || rideData;
    const myParticipant = currentRide?.participants?.find(
      (p) => String(p.user?.id) === String(uidRef.current || userId)
    );

    const pLat = parseFloat(
      pickupLat ||
        myParticipant?.pickup_location?.latitude ||
        currentRide?.pickup_location?.latitude ||
        currentRide?.pickup_lat
    );
    const pLng = parseFloat(
      pickupLng ||
        myParticipant?.pickup_location?.longitude ||
        currentRide?.pickup_location?.longitude ||
        currentRide?.pickup_lng
    );

    const dLat = parseFloat(
      dropoffLat ||
        myParticipant?.dropoff_location?.latitude ||
        currentRide?.dropoff_location?.latitude ||
        currentRide?.dropoff_lat
    );
    const dLng = parseFloat(
      dropoffLng ||
        myParticipant?.dropoff_location?.longitude ||
        currentRide?.dropoff_location?.longitude ||
        currentRide?.dropoff_lng
    );

    return {
      pickup:
        !isNaN(pLat) && !isNaN(pLng) && pLat !== 0
          ? { latitude: pLat, longitude: pLng }
          : null,
      dropoff:
        !isNaN(dLat) && !isNaN(dLng) && dLat !== 0
          ? { latitude: dLat, longitude: dLng }
          : null,
    };
  }, [pickupLat, pickupLng, dropoffLat, dropoffLng, rideData, userId]);

  // Direct backend route fetcher for Driver -> Pickup (or Driver -> Active Stop)
  const fetchDirectRoutePolyline = async (originCoord, destCoord) => {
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
          fullRouteRef.current = decoded;
          setRouteCoords(decoded);
          setIsRerouting(false);

          if (response.data.duration_minutes) {
            setEtaMinutes(Math.ceil(response.data.duration_minutes));
          }

          if (!routeFitDone.current && mapRef.current) {
            routeFitDone.current = true;
            setTimeout(() => {
              mapRef.current?.fitToCoordinates(
                [originCoord, ...decoded, destCoord],
                {
                  edgePadding: { top: 130, right: 75, bottom: 340, left: 75 },
                  animated: true,
                }
              );
            }, 250);
          }
        }
      }
    } catch (err) {
      console.log('Direct directions fetch notice:', err?.message);
    } finally {
      setIsRerouting(false);
    }
  };

  useEffect(() => {
    initializeScreen();
    return () => {
      wsRef.current?.close();
      locationSubRef.current?.remove();
      if (chatBannerTimeoutRef.current)
        clearTimeout(chatBannerTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    loadUnreadStatus();
  }, []);

  // Rider Side: Fetch Driver -> Rider Pickup route as soon as driverLocation and pickup exist
  useEffect(() => {
    if (role !== 'rider') return;
    const { pickup } = getSafeCoords();
    if (driverLocation && pickup) {
      if (!routeOriginRef.current) {
        routeOriginRef.current = driverLocation;
        setRouteOrigin(driverLocation);
      }
      if (fullRouteRef.current.length === 0) {
        fetchDirectRoutePolyline(driverLocation, pickup);
      }
    }
  }, [
    driverLocation?.latitude,
    driverLocation?.longitude,
    pickupLat,
    pickupLng,
    rideData?.id,
  ]);

  // ==========================================================================
  // LIVE ROUTE PROGRESS & MISSED-TURN RE-ROUTING ENGINE
  // ==========================================================================
  const evaluateDriverMovementOnRoute = (newDriverCoords) => {
    if (!newDriverCoords?.latitude || !newDriverCoords?.longitude) return;

    const { pickup } = getSafeCoords();
    const activeTarget =
      role === 'rider'
        ? pickup
        : waypoints.length > 0
        ? {
            latitude: parseFloat(waypoints[0].latitude),
            longitude: parseFloat(waypoints[0].longitude),
          }
        : pickup;

    if (fullRouteRef.current.length >= 2) {
      const { minDistance, nearestSegmentIndex, snappedCoord } =
        analyzeDriverRouteProgress(newDriverCoords, fullRouteRef.current);

      if (minDistance <= OFF_ROUTE_THRESHOLD_METERS) {
        // ON ROUTE: Reset strikes and trim already-traveled polyline behind the vehicle
        offRouteStrikesRef.current = 0;
        const remainingRoute = [
          snappedCoord,
          ...fullRouteRef.current.slice(nearestSegmentIndex + 1),
        ];
        if (remainingRoute.length >= 2) {
          fullRouteRef.current = remainingRoute;
          setRouteCoords(remainingRoute);
        }
      } else {
        // OFF ROUTE (Missed Turn / Wrong Way): Increment strikes to filter single-ping GPS jitter
        offRouteStrikesRef.current += 1;
        const now = Date.now();

        if (
          offRouteStrikesRef.current >= OFF_ROUTE_STRIKES_REQUIRED &&
          now - lastRerouteTimeRef.current > REROUTE_COOLDOWN_MS
        ) {
          lastRerouteTimeRef.current = now;
          offRouteStrikesRef.current = 0;
          setIsRerouting(true);

          // Update routeOrigin & increment routeKey so both MapViewDirections & Backend fetch new path
          routeOriginRef.current = newDriverCoords;
          setRouteOrigin(newDriverCoords);
          setRouteKey((prev) => prev + 1);

          if (activeTarget) {
            fetchDirectRoutePolyline(newDriverCoords, activeTarget);
          }
          fetchSmartWaypoints(
            newDriverCoords.latitude,
            newDriverCoords.longitude
          );
        }
      }
    } else {
      // First driver GPS coordinate arrived: immediately snap origin and fetch driver->pickup route
      routeOriginRef.current = newDriverCoords;
      setRouteOrigin(newDriverCoords);
      setRouteKey((prev) => prev + 1);
      if (activeTarget) {
        fetchDirectRoutePolyline(newDriverCoords, activeTarget);
      }
    }
  };

  const isFocused = useIsFocused();
  const isFocusedRef = useRef(true);

  useEffect(() => {
    isFocusedRef.current = isFocused;
    if (isFocused) {
      loadUnreadStatus();
      loadDriverUnreadStatus();
    }
  }, [isFocused]);

  const persistIncomingChatMessage = async ({
    rawSenderId,
    targetUserId,
    senderRole,
    messageText,
    timestamp,
  }) => {
    try {
      const storageKey = `@chat_history_${rideId}`;
      const existingRaw = await AsyncStorage.getItem(storageKey);
      const existingMessages = existingRaw ? JSON.parse(existingRaw) : [];

      const safeDate = timestamp ? new Date(timestamp) : new Date();
      const validDate = isNaN(safeDate.getTime()) ? new Date() : safeDate;
      const nowMs = validDate.getTime();

      const lastMsg = existingMessages[existingMessages.length - 1];
      if (
        lastMsg &&
        lastMsg.text === messageText &&
        lastMsg.sender === senderRole &&
        lastMsg.createdAt &&
        Math.abs(nowMs - lastMsg.createdAt) < 3000
      ) {
        return;
      }

      const newMsg = {
        id: `${nowMs}_${Math.random().toString(36).slice(2, 7)}`,
        sender: senderRole,
        senderId: rawSenderId ? String(rawSenderId) : null,
        partnerId: targetUserId ? String(targetUserId) : null,
        text: messageText,
        createdAt: nowMs,
        time: validDate.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      const updatedMessages = [...existingMessages, newMsg];
      await AsyncStorage.setItem(storageKey, JSON.stringify(updatedMessages));
    } catch (err) {
      console.error('Failed to persist chat message in background:', err);
    }
  };

  // ==========================================================================
  // IN-APP CHAT POP-UP NOTIFICATION HELPERS
  // ==========================================================================
  const resolveSenderDetails = (senderId, payload = {}) => {
    const currentRide = rideDataRef.current;
    const explicitName =
      payload.sender_name ||
      payload.rider_name ||
      payload.driver_name ||
      payload.user_name ||
      payload.name;

    if (role === 'rider') {
      const driverName =
        explicitName ||
        currentRide?.driver?.first_name ||
        currentRide?.driver?.full_name ||
        'Your Driver';
      return {
        name: driverName,
        roleLabel: 'Driver',
        targetUserId: currentRide?.driver?.id || senderId,
      };
    }

    if (currentRide) {
      if (String(currentRide.rider?.id) === String(senderId)) {
        return {
          name: explicitName || currentRide.rider?.first_name || 'Primary Rider',
          roleLabel: 'Primary Rider',
          targetUserId: currentRide.rider?.id,
        };
      }
      const participant = (currentRide.participants || []).find(
        (p) => String(p.user?.id) === String(senderId)
      );
      if (participant) {
        return {
          name: explicitName || participant.user?.first_name || 'Pool Rider',
          roleLabel: 'Pool Rider',
          targetUserId: participant.user?.id,
        };
      }
    }

    return {
      name: explicitName || 'Passenger',
      roleLabel: 'Rider',
      targetUserId: senderId || currentRide?.rider?.id,
    };
  };

  const triggerChatNotificationBanner = ({
    senderId,
    senderName,
    roleLabel,
    messageText,
  }) => {
    if (chatBannerTimeoutRef.current) {
      clearTimeout(chatBannerTimeoutRef.current);
    }

    setChatNotification({
      senderId,
      senderName: senderName || 'New Message',
      roleLabel: roleLabel || (role === 'driver' ? 'Rider' : 'Driver'),
      messageText: messageText || 'Sent you a message. Tap to reply.',
    });

    Animated.spring(chatBannerAnim, {
      toValue: 0,
      friction: 8,
      tension: 50,
      useNativeDriver: true,
    }).start();

    chatBannerTimeoutRef.current = setTimeout(() => {
      dismissChatNotificationBanner();
    }, 5500);
  };

  const dismissChatNotificationBanner = () => {
    if (chatBannerTimeoutRef.current) {
      clearTimeout(chatBannerTimeoutRef.current);
    }
    Animated.timing(chatBannerAnim, {
      toValue: -150,
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      setChatNotification(null);
    });
  };

  const handleChatBannerPress = async () => {
    if (!chatNotification) return;
    const targetId = chatNotification.senderId;
    dismissChatNotificationBanner();

    if (role === 'driver') {
      setDriverUnread((prev) => ({ ...prev, [targetId]: false }));
      await AsyncStorage.removeItem(`chat_unread_${rideId}_${targetId}`);
      router.push({
        pathname: '/Chat/chatScreen',
        params: { trip_id: rideId, role: 'driver', target_user_id: targetId },
      });
    } else {
      setHasUnread(false);
      await AsyncStorage.removeItem(`chat_unread_${rideId}`);
      router.push({
        pathname: '/Chat/chatScreen',
        params: {
          trip_id: rideId,
          role: 'rider',
          target_user_id: rideDataRef.current?.driver?.id || targetId,
        },
      });
    }
  };

  const loadDriverUnreadStatus = async () => {
    const keys = await AsyncStorage.getAllKeys();
    const unreadKeys = keys.filter((key) =>
      key.startsWith(`chat_unread_${rideId}_`)
    );
    const unreadMap = {};
    unreadKeys.forEach((key) => {
      const uId = key.split('_').pop();
      unreadMap[uId] = true;
    });
    setDriverUnread(unreadMap);
  };

  const shareTrip = async () => {
    const response = await api.post(`/rides/trips/${rideId}/share/`);
    const url = response.data.share_url;
    await Share.share({ message: `Track my trip live:\n${url}` });
  };

  const loadUnreadStatus = async () => {
    const unread = await AsyncStorage.getItem(`chat_unread_${rideId}`);
    setHasUnread(unread === 'true');
  };

  useEffect(() => {
    connectWebSocket();
    return () => {
      wsRef.current?.close();
    };
  }, [rideId]);

  const initializeScreen = async () => {
    await loadDriverUnreadStatus();
    const id = await AsyncStorage.getItem('userId');
    setUserId(id);
    uidRef.current = id;
    await fetchRideDetails();
    if (role === 'driver') startDriverLocationBroadcast();
  };

  const fetchRideDetails = async () => {
    try {
      const res = await api.get(`/rides/trips/${rideId}/`);
      const data = res.data;
      setRideData(data);
      rideDataRef.current = data;
      if (data.my_pickup_code) {
        setVerificationCode(data.my_pickup_code);
      }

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

          const pLat = parseFloat(pickupLat || data?.pickup_location?.latitude);
          const pLng = parseFloat(pickupLng || data?.pickup_location?.longitude);
          if (role === 'rider' && !isNaN(pLat) && !isNaN(pLng)) {
            fetchDirectRoutePolyline(initialDriverLoc, {
              latitude: pLat,
              longitude: pLng,
            });
          }
        }
      }

      const locLat =
        rawDriverLat || data?.pickup_location?.latitude || pickupLat;
      const locLng =
        rawDriverLng || data?.pickup_location?.longitude || pickupLng;
      if (locLat && locLng) {
        fetchSmartWaypoints(locLat, locLng);
      }
    } catch (e) {
      console.error('Error fetching ride:', e);
    }
  };

  const connectWebSocket = async () => {
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    const uid = await AsyncStorage.getItem('userId');
    const accessToken = await SecureStore.getItemAsync('userToken');

    if (!uid || !accessToken) return;
    uidRef.current = uid;
    wsRef.current = new WebSocket(
      `${WS_BASE}?token=${encodeURIComponent(accessToken)}`
    );

    wsRef.current.onopen = () => {
      wsRef.current.send(
        JSON.stringify({ type: 'join_ride', ride_id: rideId })
      );
    };

    wsRef.current.onmessage = (event) => {
      try {
        const parsedMessage = JSON.parse(event.data);
        if (!parsedMessage || !parsedMessage.type) return;
        const data = parsedMessage.data || {};

        switch (parsedMessage.type) {
          case 'driver_location': {
            const newDriverCoords = {
              latitude: Number(parsedMessage.latitude ?? data.latitude),
              longitude: Number(parsedMessage.longitude ?? data.longitude),
              heading: Number(parsedMessage.heading ?? data.heading) || 0,
            };
            if (
              !isNaN(newDriverCoords.latitude) &&
              !isNaN(newDriverCoords.longitude)
            ) {
              setDriverLocation(newDriverCoords);
              evaluateDriverMovementOnRoute(newDriverCoords);
            }
            if (parsedMessage.eta_minutes !== undefined) {
              setEtaMinutes(parsedMessage.eta_minutes);
            }
            break;
          }

          case 'pool_join_request':
            setPoolRequest({
              participant_id: parsedMessage.participant_id,
              rider_name: parsedMessage.rider_name,
              rider_id: parsedMessage.rider_id,
              pickup_address:
                parsedMessage.pickup_address ||
                parsedMessage.pickup_location?.address ||
                parsedMessage.pickup_location?.formatted_address ||
                null,
              dropoff_address:
                parsedMessage.dropoff_address ||
                parsedMessage.dropoff_location?.address ||
                parsedMessage.dropoff_location?.formatted_address ||
                null,
              seats: parsedMessage.seats || parsedMessage.passenger_count || 1,
              ride_id: parsedMessage.ride_id,
            });
            setPoolRequestVisible(true);
            break;

          case 'route_updated':
            if (parsedMessage.optimized_route) {
              setWaypoints(parsedMessage.optimized_route);
              if (driverLocation) {
                routeOriginRef.current = driverLocation;
                setRouteOrigin(driverLocation);
                setRouteKey((prev) => prev + 1);
              }
            }
            break;

          case 'ride_status': {
            if (data.eta_minutes) setEtaMinutes(data.eta_minutes);
            fetchRideDetails();

            if (
              data.event === 'individual_dropped_off' &&
              String(data.user_id) === String(uidRef.current)
            ) {
              wsRef.current?.close();
              setCompletedFare(data.final_fare);
              return;
            }

            const verifiedUserId = data?.verified_user_id;
            if (
              data.status === 'in_progress' &&
              verifiedUserId &&
              String(verifiedUserId) === String(uidRef.current)
            ) {
              router.replace({
                pathname: '/rideTracking/riderInTripScreen',
                params: {
                  rideId: data.ride_id || rideId,
                  role: 'rider',
                  pickupLat: params.pickupLat,
                  pickupLng: params.pickupLng,
                  dropoffLat: params.dropoffLat,
                  dropoffLng: params.dropoffLng,
                },
              });
              return;
            }

            if (data.status === 'completed') {
              wsRef.current?.close();
              setCompletedFare(
                data.final_fare || rideDataRef.current?.estimated_fare
              );
            }
            if (data.event === 'passenger_joined_pool') {
              fetchRideDetails();
            }
            break;
          }

          case 'chat_received':
          case 'chat_message':
          case 'new_message': {
            const rawSenderId =
              parsedMessage.sender_id ??
              data.sender_id ??
              parsedMessage.user_id ??
              data.user_id;

            if (rawSenderId && String(rawSenderId) === String(uidRef.current)) {
              break;
            }

            const messageText =
              parsedMessage.message ||
              parsedMessage.text ||
              parsedMessage.content ||
              data.message ||
              data.text ||
              data.content ||
              'Sent you a new message';

            const senderRole =
              parsedMessage.role ||
              data.role ||
              (role === 'driver' ? 'rider' : 'driver');

            const { name, roleLabel, targetUserId } = resolveSenderDetails(
              rawSenderId,
              { ...data, ...parsedMessage }
            );

            persistIncomingChatMessage({
              rawSenderId,
              targetUserId: targetUserId || rawSenderId,
              senderRole,
              messageText,
              timestamp: parsedMessage.timestamp || data.timestamp,
            });

            if (isFocusedRef.current) {
              setHasUnread(true);
              AsyncStorage.setItem(`chat_unread_${rideId}`, 'true');

              if (targetUserId) {
                setDriverUnread((prev) => ({ ...prev, [targetUserId]: true }));
                AsyncStorage.setItem(
                  `chat_unread_${rideId}_${targetUserId}`,
                  'true'
                );
              }

              triggerChatNotificationBanner({
                senderId: targetUserId || rawSenderId,
                senderName: name,
                roleLabel,
                messageText,
              });
            }
            break;
          }
        }
      } catch (err) {
        console.error('WebSocket error:', err);
      }
    };
  };

  const startDriverLocationBroadcast = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return;

    const currentLocation = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });
    const initialCoords = {
      latitude: currentLocation.coords.latitude,
      longitude: currentLocation.coords.longitude,
      heading: currentLocation.coords.heading || 0,
    };
    setDriverLocation(initialCoords);
    if (!routeOriginRef.current) {
      routeOriginRef.current = initialCoords;
      setRouteOrigin(initialCoords);
    }

    locationSubRef.current = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.High, timeInterval: 1000, distanceInterval: 1 },
      (location) => {
        const updatedCoords = {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          heading: location.coords.heading || 0,
        };
        setDriverLocation(updatedCoords);
        evaluateDriverMovementOnRoute(updatedCoords);

        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(
            JSON.stringify({
              type: 'driver_location_update',
              ride_id: rideId,
              latitude: location.coords.latitude,
              longitude: location.coords.longitude,
              heading: location.coords.heading || 0,
              speed: location.coords.speed || 0,
            })
          );
        }
      }
    );
  };

  const getShakeAnim = (id) => {
    if (!shakeAnims.current[id]) shakeAnims.current[id] = new Animated.Value(0);
    return shakeAnims.current[id];
  };

  const triggerShake = (id) => {
    const anim = getShakeAnim(id);
    Animated.sequence([
      Animated.timing(anim, { toValue: 8, duration: 50, useNativeDriver: true }),
      Animated.timing(anim, { toValue: -8, duration: 50, useNativeDriver: true }),
      Animated.timing(anim, { toValue: 6, duration: 50, useNativeDriver: true }),
      Animated.timing(anim, { toValue: -6, duration: 50, useNativeDriver: true }),
      Animated.timing(anim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  const initialsOf = (name) => (name ? name.charAt(0).toUpperCase() : '?');

  const renderPinCells = (value = '') => {
    return [0, 1, 2, 3].map((i) => {
      const ch = value[i] || '';
      const filled = !!ch;
      return (
        <View key={i} style={[styles.pinCell, filled && styles.pinCellFilled]}>
          <Text style={styles.pinDigitText}>{ch}</Text>
        </View>
      );
    });
  };

  const verifyRiderOtp = async (participantId, isPrimary) => {
    try {
      const code = otpInputs[participantId];
      if (!code) return Alert.alert('Notice', 'Please enter the PIN.');

      await api.post(`/rides/verify-code/`, {
        ride_id: rideId,
        code: code,
        user_id: participantId,
      });

      setPinErrors((prev) => ({ ...prev, [participantId]: false }));
      Alert.alert('Success', 'Code Verified! Rider is now onboard.');
      await fetchRideDetails();
      if (driverLocation) {
        routeOriginRef.current = driverLocation;
        setRouteOrigin(driverLocation);
        setRouteKey((prev) => prev + 1);
      }
    } catch (e) {
      console.error('Verification function crashed with error:', e);
      setPinErrors((prev) => ({ ...prev, [participantId]: true }));
      triggerShake(participantId);
      Alert.alert('Error', 'Invalid PIN provided.');
    }
  };

  const dropOffRider = async (targetUserId) => {
    const code = otpInputs[targetUserId];
    if (!code)
      return Alert.alert('Notice', "Please enter the rider's drop-off PIN.");
    try {
      const res = await api.post(`/rides/trips/${rideId}/dropoff_user/`, {
        user_id: targetUserId,
        code,
      });
      setPinErrors((prev) => ({ ...prev, [targetUserId]: false }));
      Alert.alert('Dropped Off', `Fare to collect: R${res.data.fare}`);

      if (res.data.status === 'ride_fully_completed') {
        router.replace('/(driverTabs)/home/homeScreen');
      } else {
        await fetchRideDetails();
        if (driverLocation) {
          routeOriginRef.current = driverLocation;
          setRouteOrigin(driverLocation);
          setRouteKey((prev) => prev + 1);
        }
      }
    } catch (e) {
      setPinErrors((prev) => ({ ...prev, [targetUserId]: true }));
      triggerShake(targetUserId);
      if (e.response?.status === 400) {
        Alert.alert('Error', e.response?.data?.error || 'Invalid drop-off PIN.');
      } else {
        Alert.alert('Error', 'Could not complete drop off.');
      }
    }
  };

  useEffect(() => {
    if (completedFare !== null) {
      setTimeout(() => {
        router.replace({
          pathname: '/fareSummary/fareSummaryScreen',
          params: { fare: completedFare, rideId, role },
        });
      }, 100);
    }
  }, [completedFare]);

  const openChat = async () => {
    setHasUnread(false);
    dismissChatNotificationBanner();
    await AsyncStorage.removeItem(`chat_unread_${rideId}`);
    router.push({
      pathname: '/Chat/chatScreen',
      params: {
        trip_id: rideId,
        role: role,
        target_user_id: rideData?.driver?.id,
      },
    });
  };

  const callDriver = () => {
    if (rideData?.driver?.phone_number) {
      Linking.openURL(`tel:${rideData.driver.phone_number}`);
    } else {
      Alert.alert('Notice', 'Driver phone number unavailable.');
    }
  };

  const fetchSmartWaypoints = async (lat, lng) => {
    try {
      const res = await api.get(
        `/rides/trips/${rideId}/smart_waypoints/?lat=${lat}&lng=${lng}`
      );
      if (res.data?.optimized_route) {
        setWaypoints(res.data.optimized_route);
      }
    } catch (e) {
      console.error('Error fetching waypoints:', e);
    }
  };

  useEffect(() => {
    const { pickup } = getSafeCoords();
    if (
      initialFitDone.current ||
      !driverLocation ||
      !pickup ||
      !mapRef.current
    )
      return;
    initialFitDone.current = true;
    mapRef.current.fitToCoordinates(
      [
        {
          latitude: Number(driverLocation.latitude),
          longitude: Number(driverLocation.longitude),
        },
        pickup,
      ],
      {
        edgePadding: { top: 140, right: 75, bottom: 340, left: 75 },
        animated: true,
      }
    );
  }, [driverLocation]);

  const getFilteredWaypointsForRider = useCallback(() => {
    if (role === 'driver') return waypoints;
    const myDropoffIndex = waypoints.findIndex(
      (w) => String(w.user_id) === String(userId) && w.action === 'dropoff'
    );
    if (myDropoffIndex === -1) return waypoints;
    return waypoints.slice(0, myDropoffIndex + 1);
  }, [role, waypoints, userId]);

  const acceptPoolRequest = async () => {
    await api.post('/rides/pool-request/accept/', {
      participant_id: poolRequest.participant_id,
    });
    setPoolRequestVisible(false);
    fetchRideDetails();
  };

  const declinePoolRequest = async () => {
    await api.post('/rides/pool-request/decline/', {
      participant_id: poolRequest.participant_id,
    });
    setPoolRequestVisible(false);
  };

  const getRiderNumber = useCallback(
    (uId) => {
      if (!rideData) return 1;
      if (String(rideData.rider?.id) === String(uId)) return 1;
      const acceptedParticipants = (rideData.participants || []).filter(
        (p) => p.status === 'accepted' || p.status === 'picked_up'
      );
      const index = acceptedParticipants.findIndex(
        (p) => String(p.user?.id) === String(uId)
      );
      return index === -1 ? 2 : index + 2;
    },
    [rideData]
  );

  const getRiderName = useCallback(
    (uId) => {
      if (!rideData) return `Rider`;
      if (String(rideData.rider?.id) === String(uId)) {
        const fullName =
          rideData.rider?.full_name ||
          [rideData.rider?.first_name, rideData.rider?.last_name]
            .filter(Boolean)
            .join(' ');
        return fullName || `Rider ${getRiderNumber(uId)}`;
      }
      const participant = (rideData.participants || []).find(
        (p) => String(p.user?.id) === String(uId)
      );
      if (participant) {
        const fullName =
          participant.user?.full_name ||
          [participant.user?.first_name, participant.user?.last_name]
            .filter(Boolean)
            .join(' ') ||
          participant.rider_name;
        return fullName || `Rider ${getRiderNumber(uId)}`;
      }
      return `Rider ${getRiderNumber(uId)}`;
    },
    [rideData, getRiderNumber]
  );

  const formatStopDistance = (distanceMeters) => {
    if (distanceMeters === null || distanceMeters === undefined) return null;
    if (distanceMeters < 1000) return `${Math.round(distanceMeters)} m`;
    return `${(distanceMeters / 1000).toFixed(1)} km`;
  };

  const formatStopEta = (etaMinutesValue) => {
    if (etaMinutesValue === null || etaMinutesValue === undefined) return null;
    return `${etaMinutesValue} min`;
  };

  const getStopData = useCallback(
    (uId, action) => {
      return (
        waypoints.find(
          (w) => String(w.user_id) === String(uId) && w.action === action
        ) || null
      );
    },
    [waypoints]
  );

  // ==========================================================================
  // PROJECT WAYPOINT & PICKUP COORDINATES TO SCREEN OVERLAY (ZERO CLIPPING)
  // ==========================================================================
  const syncFloatingTagPositions = useCallback(async () => {
    if (!mapRef.current) return;

    try {
      if (role === 'driver') {
        const displayWps = waypoints || [];
        const projected = await Promise.all(
          displayWps.map(async (wp, idx) => {
            const lat = parseFloat(wp.latitude);
            const lng = parseFloat(wp.longitude);
            if (isNaN(lat) || isNaN(lng)) return null;

            const pt = await mapRef.current.pointForCoordinate({
              latitude: lat,
              longitude: lng,
            });
            if (!pt || typeof pt.x !== 'number' || typeof pt.y !== 'number') {
              return null;
            }

            const isPickup = wp.action === 'pickup';
            const riderNumber = getRiderNumber(wp.user_id);
            const riderName = getRiderName(wp.user_id);
            const distanceLabel =
              formatStopDistance(wp.distance_meters) ??
              formatStopDistance(
                getStopData(wp.user_id, wp.action)?.distance_meters
              );
            const etaLabel =
              formatStopEta(wp.eta_minutes) ??
              formatStopEta(getStopData(wp.user_id, wp.action)?.eta_minutes);

            return {
              key: `tag-${wp.user_id}-${wp.action}-${idx}`,
              x: pt.x,
              y: pt.y,
              isPickup,
              badgeText: `R${riderNumber}`,
              title: `${riderName} · ${isPickup ? 'Pickup' : 'Drop-off'}`,
              subtitle: [distanceLabel, etaLabel].filter(Boolean).join(' · '),
            };
          })
        );
        setFloatingTags(projected.filter(Boolean));
      } else {
        const { pickup: safePickup } = getSafeCoords();
        if (!safePickup) return;

        const hasValidDriver =
          driverLocation?.latitude != null && driverLocation?.longitude != null;
        const roadCarPickup =
          hasValidDriver && routeCoords.length > 1
            ? routeCoords[routeCoords.length - 1]
            : safePickup;

        const pt = await mapRef.current.pointForCoordinate(roadCarPickup);
        if (pt && typeof pt.x === 'number' && typeof pt.y === 'number') {
          setFloatingTags([
            {
              key: 'rider-pickup-tag',
              x: pt.x,
              y: pt.y,
              isPickup: true,
              badgeText: '🟢',
              title:
                etaMinutes !== null && etaMinutes !== undefined
                  ? `Pickup · ${etaMinutes} min`
                  : 'Pickup Point',
              subtitle: null,
            },
          ]);
        }
      }
    } catch (e) {
      // Ignore transient projection calls before map layout completes
    }
  }, [
    role,
    waypoints,
    getRiderNumber,
    getRiderName,
    getStopData,
    getSafeCoords,
    driverLocation,
    routeCoords,
    etaMinutes,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      syncFloatingTagPositions();
    }, 180);
    return () => clearTimeout(timer);
  }, [syncFloatingTagPositions]);

  // ==========================================================================
  // SHARED FLOATING CHAT POP-UP NOTIFICATION BANNER
  // ==========================================================================
  const renderChatNotificationPopup = () => {
    if (!chatNotification) return null;

    return (
      <Animated.View
        style={[
          styles.chatPopupBanner,
          { transform: [{ translateY: chatBannerAnim }] },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.92}
          style={styles.chatPopupInner}
          onPress={handleChatBannerPress}
        >
          <LinearGradient
            colors={['#1B6B4A', '#0A2E24']}
            style={styles.chatPopupAvatar}
          >
            <Text style={styles.chatPopupAvatarText}>
              {initialsOf(chatNotification.senderName)}
            </Text>
            <View style={styles.chatPopupLiveDot} />
          </LinearGradient>

          <View style={styles.chatPopupContent}>
            <View style={styles.chatPopupTitleRow}>
              <Text numberOfLines={1} style={styles.chatPopupSenderName}>
                {chatNotification.senderName}
              </Text>
              <View style={styles.chatPopupRoleBadge}>
                <Text style={styles.chatPopupRoleText}>
                  {chatNotification.roleLabel}
                </Text>
              </View>
            </View>
            <Text numberOfLines={2} style={styles.chatPopupMessageText}>
              {chatNotification.messageText}
            </Text>
          </View>

          <View style={styles.chatPopupActions}>
            <View style={styles.chatPopupReplyPill}>
              <Ionicons name="arrow-undo" size={14} color="#0A2E24" />
              <Text style={styles.chatPopupReplyText}>Reply</Text>
            </View>
            <TouchableOpacity
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              onPress={dismissChatNotificationBanner}
              style={styles.chatPopupCloseBtn}
            >
              <Ionicons name="close" size={18} color="#94A3B8" />
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const renderMap = () => {
    const { pickup: safePickup } = getSafeCoords();
    const hasValidPickup = !!safePickup;

    const safeDriverLat = driverLocation?.latitude
      ? parseFloat(driverLocation.latitude)
      : null;
    const safeDriverLng = driverLocation?.longitude
      ? parseFloat(driverLocation.longitude)
      : null;
    const hasValidDriver =
      !isNaN(safeDriverLat) &&
      !isNaN(safeDriverLng) &&
      safeDriverLat !== null;

    if (!routeOriginRef.current && hasValidDriver) {
      routeOriginRef.current = {
        latitude: safeDriverLat,
        longitude: safeDriverLng,
      };
    }

    const displayWaypoints =
      role === 'driver' ? waypoints || [] : getFilteredWaypointsForRider();

    const destination =
      displayWaypoints.length > 0
        ? displayWaypoints[displayWaypoints.length - 1]
        : null;
    const viaPoints = displayWaypoints.slice(0, -1).map((wp) => ({
      latitude: parseFloat(wp.latitude),
      longitude: parseFloat(wp.longitude),
    }));

    const initialLat = safeDriverLat || safePickup?.latitude || 12.955;
    const initialLng = safeDriverLng || safePickup?.longitude || 77.7129;

    const effectiveOrigin =
      routeOrigin ||
      routeOriginRef.current ||
      (hasValidDriver
        ? { latitude: safeDriverLat, longitude: safeDriverLng }
        : null);

    // Road pickup point where the car will stop for the rider
    const roadCarPickup =
      hasValidDriver && routeCoords.length > 1
        ? routeCoords[routeCoords.length - 1]
        : safePickup;

    const vehicleMarkerSource = getServiceVehicleImage(rideData, params);

    return (
      <View style={{ flex: 1 }}>
        {isRerouting && (
          <View style={styles.reroutingBannerPill}>
            <Ionicons name="sync" size={14} color="#FFF" />
            <Text style={styles.reroutingBannerText}>
              Re-routing shortest path...
            </Text>
          </View>
        )}

        <MapView
          ref={mapRef}
          style={styles.webview}
          mapId={GOOGLE_MAP_ID}
          customMapStyle={customMapTheme}
          onMapReady={syncFloatingTagPositions}
          onRegionChange={syncFloatingTagPositions}
          onRegionChangeComplete={syncFloatingTagPositions}
          initialRegion={{
            latitude: initialLat,
            longitude: initialLng,
            latitudeDelta: LIVE_TRACKING_DELTA,
            longitudeDelta: LIVE_TRACKING_DELTA,
          }}
        >
          {/* 1. UNCLIPPED 32x32dp SERVICE VEHICLE MARKER (Fits 100% inside 100x100px Android Bitmap) */}
          {hasValidDriver && (
            <Marker
              coordinate={{ latitude: safeDriverLat, longitude: safeDriverLng }}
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

          {/* 2. RIDER SIDE: ONLY RIDER PICKUP MARKERS (NO DESTINATION MARKER BEFORE PICKUP) */}
          {role === 'rider' && hasValidPickup && (
            <>
              {/* Exact Rider Location (28x28dp Pulsing GPS Dot) */}
              <Marker
                coordinate={safePickup}
                anchor={{ x: 0.5, y: 0.5 }}
                tracksViewChanges={true}
                zIndex={997}
              >
                <View
                  collapsable={false}
                  style={styles.currentLocationDotOuter}
                >
                  <View style={styles.currentLocationDotInner} />
                </View>
              </Marker>

              {/* Dashed Walking Line from Rider -> Road Car Pickup Point */}
              {roadCarPickup && (
                <Polyline
                  coordinates={[safePickup, roadCarPickup]}
                  strokeWidth={3}
                  strokeColor="#22C55E"
                  lineDashPattern={[5, 5]}
                  zIndex={996}
                />
              )}

              {/* Compact 30x30dp Car Pickup Pin (Floating ETA Tag is rendered in the unclipped overlay) */}
              {roadCarPickup && (
                <Marker
                  coordinate={roadCarPickup}
                  anchor={{ x: 0.5, y: 1 }}
                  tracksViewChanges={true}
                  zIndex={998}
                >
                  <View collapsable={false} style={styles.compactPinWrap}>
                    <View style={styles.pickupSquare}>
                      <View style={styles.destinationInnerSquare} />
                    </View>
                    <View style={styles.destinationStem} />
                  </View>
                </Marker>
              )}
            </>
          )}

          {/* 3. DRIVER SIDE: COMPACT 30x30dp NUMBERED PINS (Full Name Tags rendered in unclipped overlay) */}
          {role === 'driver' &&
            displayWaypoints.map((wp, index) => {
              const isPickup = wp.action === 'pickup';
              const lat = parseFloat(wp.latitude);
              const lng = parseFloat(wp.longitude);
              if (isNaN(lat) || isNaN(lng)) return null;

              const riderNumber = getRiderNumber(wp.user_id);
              const pinColor = isPickup ? '#16A34A' : '#EA580C';

              return (
                <Marker
                  key={`wp-${wp.user_id}-${wp.action}-${index}`}
                  coordinate={{ latitude: lat, longitude: lng }}
                  anchor={{ x: 0.5, y: 0.5 }}
                  tracksViewChanges={true}
                  zIndex={isPickup ? 998 : 997}
                >
                  <View collapsable={false} style={styles.compactDriverPinWrap}>
                    <View
                      style={[
                        styles.compactDriverPinCircle,
                        { backgroundColor: pinColor },
                      ]}
                    >
                      <Text style={styles.compactDriverPinNumber}>
                        {riderNumber ?? '?'}
                      </Text>
                    </View>
                  </View>
                </Marker>
              );
            })}

          {/* 4. ROUTE CALCULATOR: STRICTLY DRIVER -> PICKUP FOR RIDER; DRIVER -> WAYPOINTS FOR DRIVER */}
          {role === 'rider' ? (
            effectiveOrigin &&
            hasValidPickup && (
              <MapViewDirections
                key={`rider-route-${routeKey}`}
                origin={effectiveOrigin}
                destination={safePickup}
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
                    fullRouteRef.current = result.coordinates;
                    setRouteCoords(result.coordinates);

                    if (!routeFitDone.current) {
                      routeFitDone.current = true;
                      mapRef.current?.fitToCoordinates(result.coordinates, {
                        edgePadding: {
                          top: 130,
                          right: 75,
                          bottom: 340,
                          left: 75,
                        },
                        animated: true,
                      });
                    }
                    setTimeout(syncFloatingTagPositions, 300);
                  }
                }}
                onError={() => {
                  fetchDirectRoutePolyline(effectiveOrigin, safePickup);
                }}
              />
            )
          ) : (
            effectiveOrigin &&
            destination && (
              <MapViewDirections
                key={`driver-route-${routeKey}-${displayWaypoints.length}`}
                origin={effectiveOrigin}
                waypoints={viaPoints}
                destination={{
                  latitude: parseFloat(destination.latitude),
                  longitude: parseFloat(destination.longitude),
                }}
                apikey={GOOGLE_MAPS_APIKEY}
                mode="DRIVING"
                precision="high"
                strokeWidth={0}
                strokeColor="transparent"
                optimizeWaypoints={false}
                resetOnChange={false}
                onReady={(result) => {
                  setIsRerouting(false);
                  if (result.duration) {
                    setEtaMinutes(Math.ceil(result.duration));
                  }
                  if (result.coordinates && result.coordinates.length > 1) {
                    fullRouteRef.current = result.coordinates;
                    setRouteCoords(result.coordinates);

                    if (!routeFitDone.current) {
                      routeFitDone.current = true;
                      mapRef.current?.fitToCoordinates(result.coordinates, {
                        edgePadding: {
                          top: 130,
                          right: 75,
                          bottom: 340,
                          left: 75,
                        },
                        animated: true,
                      });
                    }
                    setTimeout(syncFloatingTagPositions, 300);
                  }
                }}
                onError={() => {
                  fetchDirectRoutePolyline(effectiveOrigin, {
                    latitude: parseFloat(destination.latitude),
                    longitude: parseFloat(destination.longitude),
                  });
                }}
              />
            )
          )}

          {/* 5. DUAL-LAYER UBER-STYLE ACTIVE ROUTE POLYLINE */}
          {routeCoords.length > 1 && (
            <>
              <Polyline
                coordinates={routeCoords}
                strokeWidth={4}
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

        {/* 6. UNCLIPPED NATIVE OVERLAY FOR FULL RIDER NAME + STOP TYPE + DISTANCE/ETA TAGS */}
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {floatingTags.map((tag) => (
            <View
              key={tag.key}
              style={[
                styles.floatingTagAnchorWrap,
                {
                  left: tag.x - 120,
                  top: tag.y - 68,
                },
              ]}
            >
              <View
                style={[
                  styles.floatingTagCard,
                  {
                    borderColor: tag.isPickup ? '#22C55E' : '#EA580C',
                  },
                ]}
              >
                <View style={styles.floatingTagTopRow}>
                  <View
                    style={[
                      styles.floatingTagBadge,
                      {
                        backgroundColor: tag.isPickup ? '#16A34A' : '#EA580C',
                      },
                    ]}
                  >
                    <Text style={styles.floatingTagBadgeText}>
                      {tag.badgeText}
                    </Text>
                  </View>
                  <Text numberOfLines={1} style={styles.floatingTagTitle}>
                    {tag.title}
                  </Text>
                </View>
                {!!tag.subtitle && (
                  <Text numberOfLines={1} style={styles.floatingTagSubtitle}>
                    {tag.subtitle}
                  </Text>
                )}
              </View>
              <View
                style={[
                  styles.floatingTagPointer,
                  {
                    borderTopColor: tag.isPickup ? '#22C55E' : '#EA580C',
                  },
                ]}
              />
            </View>
          ))}
        </View>
      </View>
    );
  };

  if (role === 'driver' && !rideData) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FF8811" />
        <Text style={[styles.loadingText, { marginTop: 10 }]}>
          Loading Trip Data...
        </Text>
      </SafeAreaView>
    );
  }

  // ==========================================
  // DRIVER UI
  // ==========================================
  if (role === 'driver') {
    let allRiders = [];
    if (rideData.status !== 'completed' && rideData.status !== 'cancelled') {
      allRiders.push({
        id: rideData.rider.id,
        name: rideData.rider.first_name || 'Primary Rider',
        status: rideData.rider_pickup_status || 'accepted',
        isPrimary: true,
        pickup:
          rideData.pickup_address ||
          rideData.pickup_location?.address ||
          rideData.pickup_location?.formatted_address ||
          'Pickup unavailable',
        dropoff:
          rideData.dropoff_address ||
          rideData.dropoff_location?.address ||
          rideData.dropoff_location?.formatted_address ||
          'Dropoff unavailable',
      });
    }

    rideData.participants?.forEach((p) => {
      if (p.status === 'accepted' || p.status === 'picked_up') {
        const pPickup =
          p.pickup_address ||
          p.pickup_location?.address ||
          p.pickup_location?.formatted_address ||
          'Pickup unavailable';
        const pDropoff =
          p.dropoff_address ||
          p.dropoff_location?.address ||
          p.dropoff_location?.formatted_address ||
          'Dropoff unavailable';
        allRiders.push({
          id: p.user.id,
          name: p.user.first_name || 'Pool Rider',
          status: p.status,
          isPrimary: false,
          pickup: pPickup,
          dropoff: pDropoff,
        });
      }
    });

    return (
      <View style={styles.container}>
        {renderChatNotificationPopup()}

        <Modal visible={poolRequestVisible} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.premiumCard}>
              <View style={styles.headerIndicator} />
              <View style={styles.cardHeader}>
                <View>
                  <Text style={styles.newRequestText}>POOL RIDE REQUEST</Text>
                  <Text style={styles.distanceSubtext}>
                    Additional passenger wants to join
                  </Text>
                </View>
                <View style={styles.fareContainer}>
                  <Ionicons name="people" size={22} color="#10B981" />
                </View>
              </View>
              <View style={styles.routeContainer}>
                <View style={styles.routeTimeline}>
                  <View
                    style={[styles.timelineDot, { backgroundColor: '#22C55E' }]}
                  />
                  <View style={styles.verticalDivider} />
                  <View
                    style={[styles.timelineDot, { backgroundColor: '#EF4444' }]}
                  />
                </View>
                <View style={styles.addressWrapper}>
                  <View style={styles.addressNode}>
                    <Text style={styles.addressLabel}>RIDER</Text>
                    <Text style={styles.addressValue}>
                      {poolRequest?.rider_name}
                    </Text>
                  </View>
                  <View style={[styles.addressNode, { marginTop: 16 }]}>
                    <Text style={styles.addressLabel}>PICKUP LOCATION</Text>
                    <Text style={styles.addressValue}>
                      {poolRequest?.pickup_address ||
                        poolRequest?.pickup_location?.address ||
                        'Pickup address unmapped'}
                    </Text>
                  </View>
                  <View style={[styles.addressNode, { marginTop: 16 }]}>
                    <Text style={styles.addressLabel}>DROPOFF LOCATION</Text>
                    <Text style={styles.addressValue}>
                      {poolRequest?.dropoff_address || 'Dropoff unavailable'}
                    </Text>
                  </View>
                  <View style={[styles.addressNode, { marginTop: 16 }]}>
                    <Text style={styles.addressLabel}>SEATS</Text>
                    <Text style={styles.addressValue}>{poolRequest?.seats}</Text>
                  </View>
                </View>
              </View>
              <View style={styles.actionButtonGroup}>
                <TouchableOpacity
                  style={styles.declineButton}
                  onPress={declinePoolRequest}
                >
                  <Text style={styles.declineButtonText}>Decline</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.acceptButton}
                  onPress={acceptPoolRequest}
                >
                  <Text style={styles.acceptButtonText}>Accept Rider</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        <View style={styles.mapContainer}>{renderMap()}</View>

        <View style={styles.driverBottomSheet}>
          <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
          <View style={styles.sheetTint} />
          <View style={{ flex: 1 }}>
            <View style={styles.dragHandleV2} />
            <View style={styles.sheetHeaderRowV2}>
              <View>
                <Text style={styles.sheetTitleV2}>Passenger Queue</Text>
                <Text style={styles.sheetSubtitleV2}>
                  {allRiders.length} active rider{allRiders.length === 1 ? '' : 's'}
                </Text>
              </View>
              <View style={styles.queueBadgeV2}>
                <Ionicons name="people" size={16} color="#8A6D1C" />
                <Text style={styles.queueBadgeTextV2}>{allRiders.length}</Text>
              </View>
            </View>

            <FlatList
              data={allRiders}
              keyExtractor={(item) => item.id.toString()}
              showsVerticalScrollIndicator={true}
              style={{ flex: 1 }}
              contentContainerStyle={{ paddingBottom: 30, paddingHorizontal: 20 }}
              renderItem={({ item, index }) => {
                const isWaitingForPickup = [
                  'driver_assigned',
                  'driver_arriving',
                  'arrived',
                  'accepted',
                ].includes(item.status);
                const isInTransit = ['in_progress', 'picked_up'].includes(
                  item.status
                );
                const riderNumber = getRiderNumber(item.id) ?? index + 1;
                const pinValue = otpInputs[item.id] || '';
                const hasPinError = !!pinErrors[item.id];

                return (
                  <View style={styles.riderCardV2}>
                    <View style={styles.riderHeaderRowV2}>
                      <View style={styles.numberColumnV2}>
                        <View style={styles.numberPillV2}>
                          <Text style={styles.numberPillTextV2}>{riderNumber}</Text>
                        </View>
                        <LinearGradient
                          colors={['#0A2E24', 'rgba(10,46,36,0)']}
                          style={styles.numberLineV2}
                        />
                      </View>
                      <LinearGradient
                        colors={['#1B6B4A', '#0A2E24']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.avatarV2}
                      >
                        <Text style={styles.avatarTextV2}>
                          {initialsOf(item.name)}
                        </Text>
                      </LinearGradient>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.riderNameV2}>{item.name}</Text>
                        <View style={styles.roleBadgeV2}>
                          <Text style={styles.roleBadgeTextV2}>
                            {item.isPrimary ? 'Primary trip' : 'Pool rider'}
                          </Text>
                        </View>
                      </View>
                      <TouchableOpacity
                        style={styles.chatBtnV2}
                        onPress={async () => {
                          dismissChatNotificationBanner();
                          setDriverUnread((prev) => ({
                            ...prev,
                            [item.id]: false,
                          }));
                          await AsyncStorage.removeItem(
                            `chat_unread_${rideId}_${item.id}`
                          );
                          router.push({
                            pathname: '/Chat/chatScreen',
                            params: {
                              trip_id: rideId,
                              role: 'driver',
                              target_user_id: item.id,
                            },
                          });
                        }}
                      >
                        <Ionicons
                          name="chatbubble-outline"
                          size={18}
                          color={Colors.primaryColor}
                        />
                        {driverUnread[item.id] && (
                          <View style={styles.chatUnreadDotV2} />
                        )}
                      </TouchableOpacity>
                    </View>
                    <View style={styles.dividerV2} />
                    <View style={styles.tripDetailsV2}>
                      <View style={styles.detailRowV2}>
                        <View style={styles.pickupDotV2} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.detailLabelV2}>Pickup</Text>
                          <Text
                            style={styles.detailAddressV2}
                            numberOfLines={1}
                          >
                            {item.pickup || 'Pickup unavailable'}
                          </Text>
                        </View>
                      </View>
                      <View style={[styles.detailRowV2, { marginBottom: 13 }]}>
                        <View style={styles.dropoffDotV2} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.detailLabelV2}>Drop-off</Text>
                          <Text
                            style={styles.detailAddressV2}
                            numberOfLines={1}
                          >
                            {item.dropoff || 'Destination hidden'}
                          </Text>
                        </View>
                      </View>
                      <View
                        style={[
                          styles.statusRowV2,
                          {
                            backgroundColor: isInTransit
                              ? 'rgba(91,201,160,0.1)'
                              : 'rgba(232,163,61,0.1)',
                          },
                        ]}
                      >
                        <View style={styles.statusRowLeftV2}>
                          <View
                            style={[
                              styles.statusDotV2,
                              {
                                backgroundColor: isInTransit
                                  ? '#5BC9A0'
                                  : '#E8A33D',
                              },
                            ]}
                          />
                          <Text style={styles.statusLabelV2}>Live status</Text>
                        </View>
                        <Text
                          style={[
                            styles.statusValueV2,
                            { color: isInTransit ? '#1B8C5A' : '#C99A2E' },
                          ]}
                        >
                          {item.status.replace(/_/g, ' ').toUpperCase()}
                        </Text>
                      </View>
                    </View>
                    {isWaitingForPickup && (
                      <View style={styles.actionZoneV2}>
                        {(() => {
                          const pickupStop = getStopData(item.id, 'pickup');
                          const pickupDistanceLabel = formatStopDistance(
                            pickupStop?.distance_meters
                          );
                          const pickupEtaLabel = formatStopEta(
                            pickupStop?.eta_minutes
                          );
                          if (!pickupDistanceLabel && !pickupEtaLabel) return null;
                          return (
                            <View style={styles.transitCardV2}>
                              <View style={styles.transitLeftV2}>
                                <Ionicons
                                  name="navigate-outline"
                                  size={20}
                                  color="#E8A33D"
                                />
                                <Text style={styles.transitTextV2}>
                                  {pickupDistanceLabel
                                    ? `${pickupDistanceLabel} to pickup`
                                    : 'En route to pickup'}
                                </Text>
                              </View>
                              {pickupEtaLabel && (
                                <View style={styles.transitEtaRowV2}>
                                  <Text style={styles.transitEtaNumV2}>
                                    {pickupStop.eta_minutes}
                                  </Text>
                                  <Text style={styles.transitEtaUnitV2}>min</Text>
                                </View>
                              )}
                            </View>
                          );
                        })()}
                        <Text style={styles.pinLabelV2}>
                          Enter 4-digit PIN from rider
                        </Text>
                        <View style={styles.pinCellsWrapV2}>
                          <Animated.View
                            style={[
                              styles.pinCellsRowV2,
                              {
                                transform: [
                                  { translateX: getShakeAnim(item.id) },
                                ],
                              },
                            ]}
                          >
                            {renderPinCells(pinValue)}
                          </Animated.View>
                          <TextInput
                            ref={(ref) => {
                              otpCellRefs.current[item.id] = ref;
                            }}
                            value={pinValue}
                            onChangeText={(val) => {
                              setOtpInputs({
                                ...otpInputs,
                                [item.id]: val.replace(/\D/g, '').slice(0, 4),
                              });
                              setPinErrors((prev) => ({
                                ...prev,
                                [item.id]: false,
                              }));
                            }}
                            keyboardType="number-pad"
                            maxLength={4}
                            style={styles.hiddenPinInputV2}
                          />
                        </View>
                        {hasPinError && (
                          <Text style={styles.pinErrorTextV2}>
                            Incorrect PIN — ask rider to check their app
                          </Text>
                        )}
                        <TouchableOpacity
                          onPress={() => verifyRiderOtp(item.id, item.isPrimary)}
                          activeOpacity={0.9}
                        >
                          <LinearGradient
                            colors={['#EFB155', '#E8A33D']}
                            style={styles.verifyCtaV2}
                          >
                            <Ionicons
                              name="shield-checkmark"
                              size={19}
                              color="#2A1F06"
                            />
                            <Text style={styles.verifyCtaTextV2}>
                              Verify PIN &amp; start trip
                            </Text>
                          </LinearGradient>
                        </TouchableOpacity>
                      </View>
                    )}
                    {isInTransit && (
                      <View style={styles.actionZoneV2}>
                        {(() => {
                          const dropoffStop = getStopData(item.id, 'dropoff');
                          const dropoffDistanceLabel = formatStopDistance(
                            dropoffStop?.distance_meters
                          );
                          return (
                            <View style={styles.transitCardV2}>
                              <View style={styles.transitLeftV2}>
                                <Ionicons
                                  name="checkmark-circle-outline"
                                  size={20}
                                  color="#5BC9A0"
                                />
                                <Text style={styles.transitTextV2}>
                                  {dropoffDistanceLabel
                                    ? `On board · ${dropoffDistanceLabel} to drop-off`
                                    : 'Rider on board · In transit'}
                                </Text>
                              </View>
                              <View style={styles.transitEtaRowV2}>
                                <Text style={styles.transitEtaNumV2}>
                                  {dropoffStop?.eta_minutes ?? '--'}
                                </Text>
                                <Text style={styles.transitEtaUnitV2}>min</Text>
                              </View>
                            </View>
                          );
                        })()}
                        <Text style={styles.pinLabelV2}>
                          Enter 4-digit drop-off PIN from rider
                        </Text>
                        <View style={styles.pinCellsWrapV2}>
                          <Animated.View
                            style={[
                              styles.pinCellsRowV2,
                              {
                                transform: [
                                  { translateX: getShakeAnim(item.id) },
                                ],
                              },
                            ]}
                          >
                            {renderPinCells(pinValue)}
                          </Animated.View>
                          <TextInput
                            ref={(ref) => {
                              otpCellRefs.current[item.id] = ref;
                            }}
                            value={pinValue}
                            onChangeText={(val) => {
                              setOtpInputs({
                                ...otpInputs,
                                [item.id]: val.replace(/\D/g, '').slice(0, 4),
                              });
                              setPinErrors((prev) => ({
                                ...prev,
                                [item.id]: false,
                              }));
                            }}
                            keyboardType="number-pad"
                            maxLength={4}
                            style={styles.hiddenPinInputV2}
                          />
                        </View>
                        {hasPinError && (
                          <Text style={styles.pinErrorTextV2}>
                            Incorrect PIN — ask rider to check their app
                          </Text>
                        )}
                        <TouchableOpacity
                          onPress={() => dropOffRider(item.id)}
                          activeOpacity={0.9}
                        >
                          <LinearGradient
                            colors={['#1B6B4A', '#0A2E24']}
                            style={styles.dropoffCtaV2}
                          >
                            <Ionicons
                              name="arrow-forward-circle-outline"
                              size={20}
                              color="#E8A33D"
                            />
                            <Text style={styles.dropoffCtaTextV2}>
                              Complete drop-off
                            </Text>
                          </LinearGradient>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                );
              }}
            />
          </View>
        </View>
      </View>
    );
  }

  // ==========================================
  // RIDER UI
  // ==========================================
  const vehicleData = rideData?.vehicle || {};
  const driverData = rideData?.driver || {};
  const myParticipant = rideData?.participants?.find(
    (p) => String(p.user?.id) === String(userId)
  );
  const pickupAddress = myParticipant
    ? myParticipant.pickup_address ||
      myParticipant.pickup_location?.address ||
      myParticipant.pickup_location?.formatted_address ||
      rideData?.pickup_address ||
      params?.pickupAddress ||
      'Pickup location set'
    : rideData?.pickup_address || params?.pickupAddress || 'Pickup location set';
  const dropoffAddress = myParticipant
    ? myParticipant.dropoff_address ||
      myParticipant.dropoff_location?.address ||
      myParticipant.dropoff_location?.formatted_address ||
      rideData?.dropoff_address ||
      params?.dropoffAddress ||
      'Destination set'
    : rideData?.dropoff_address ||
      params?.dropoffAddress ||
      'Destination set';
  const fareAmount = rideData?.estimated_fare || 0;
  const rideServerObject = { ...rideData, ...rideDetails };

  return (
    <SafeAreaView style={styles.container}>
      {renderChatNotificationPopup()}

      <View style={styles.mapContainer}>{renderMap()}</View>

      <TouchableOpacity
        style={styles.sosButton}
        onPress={() => setSOSVisible(true)}
      >
        <Ionicons name="shield" size={28} color="#FFF" />
        <Text style={styles.sosText}>SOS</Text>
      </TouchableOpacity>

      <View style={styles.bottomSheet}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={styles.statusContainer}>
            {rideServerObject?.status === 'driver_assigned' ||
            rideServerObject?.status === 'driver_arriving' ||
            rideServerObject?.status === 'arrived' ||
            !rideServerObject?.status ? (
              <>
                <Text style={styles.etaText}>
                  {etaMinutes !== null && etaMinutes !== undefined
                    ? `${etaMinutes} min`
                    : 'Calculating ETA...'}
                </Text>
                <Text style={styles.arrivingText}>
                  {rideServerObject?.status === 'arrived'
                    ? 'Driver arrived at pickup'
                    : 'Driver is on the way'}
                </Text>
              </>
            ) : (
              <Text style={styles.statusText}>
                {rideServerObject?.status
                  ? rideServerObject.status.replaceAll('_', ' ')
                  : 'Driver connected'}
              </Text>
            )}
          </View>

          <View style={styles.verificationRow}>
            <View style={styles.vehicleInfoBlock}>
              <Text style={styles.vehicleNumberBig}>
                {vehicleData.license_plate ||
                  vehicleData.vehicle_number ||
                  'Assigned Vehicle'}
              </Text>
              <Text style={styles.vehicleModelSmall}>
                {vehicleData.color || ''}{' '}
                {vehicleData.model ||
                  vehicleData.make ||
                  rideData?.vehicle_type?.toUpperCase() ||
                  'Fika Ride'}
              </Text>
            </View>
            <View style={styles.codeSection}>
              <Text style={styles.codeLabel}>Verification Code</Text>
              <View style={styles.codeContainer}>
                <Text style={styles.codeText}>
                  {verificationCode || '----'}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.driverCard}>
            <View style={styles.driverInfoContainer}>
              <Text style={styles.driverName}>
                {driverData.first_name ||
                  driverData.full_name ||
                  'Assigned Driver'}
              </Text>
              <Text style={styles.driverPhone}>
                {driverData.phone ||
                  driverData.phone_number ||
                  'Connected via Fika'}
              </Text>
            </View>
            <View style={styles.actionButtons}>
              <TouchableOpacity style={styles.chatButton} onPress={openChat}>
                <Ionicons name="chatbubble" size={20} color="#fff" />
                {hasUnread && <View style={styles.chatUnreadDotV2} />}
              </TouchableOpacity>
              <TouchableOpacity style={styles.callButton} onPress={callDriver}>
                <Ionicons name="call" size={22} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>

          <Text style={styles.sectionTitle}>Trip Details</Text>
          <TouchableOpacity
            style={styles.detailCard}
            onPress={() => setTripDetailsVisible(true)}
          >
            <View style={styles.tripHeader}>
              <Text style={styles.tripTitle}>Trip Details</Text>
              <Ionicons name="chevron-up" size={20} color="#666" />
            </View>
            <View style={{ marginTop: 10 }}>
              <Text numberOfLines={1} style={styles.value}>
                🟢 {pickupAddress}
              </Text>
              <View
                style={{
                  width: 1,
                  height: 18,
                  backgroundColor: '#ccc',
                  marginLeft: 7,
                  marginVertical: 4,
                }}
              />
              <Text numberOfLines={1} style={styles.value}>
                📍 {dropoffAddress}
              </Text>
            </View>
          </TouchableOpacity>
        </ScrollView>

        <Modal
          visible={tripDetailsVisible}
          transparent
          animationType="slide"
          onRequestClose={() => setTripDetailsVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.bottomModal}>
              <View style={styles.dragHandle} />
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Trip Details</Text>
                <TouchableOpacity onPress={() => setTripDetailsVisible(false)}>
                  <Ionicons name="close" size={24} color="#000" />
                </TouchableOpacity>
              </View>
              <ScrollView>
                <View style={styles.divider} />
                <Text style={styles.modalLabel}>Pickup Location</Text>
                <Text style={styles.modalValue}>{pickupAddress}</Text>
                <View style={styles.divider} />
                <Text style={styles.modalLabel}>Destination</Text>
                <Text style={styles.modalValue}>{dropoffAddress}</Text>
                <View style={styles.divider} />
                <Text style={styles.modalLabel}>Fare Amount</Text>
                <Text style={styles.modalFare}>
                  R {parseFloat(fareAmount).toFixed(2)}
                </Text>
                <View style={styles.divider} />
                <TouchableOpacity
                  style={{
                    backgroundColor: '#FF8811',
                    paddingVertical: 14,
                    borderRadius: 12,
                    marginTop: 15,
                    flexDirection: 'row',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                  onPress={shareTrip}
                >
                  <Ionicons
                    name="share-social"
                    size={20}
                    color="#fff"
                    style={{ marginRight: 8 }}
                  />
                  <Text
                    style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}
                  >
                    Share Trip
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </Modal>

        <Modal visible={sosVisible} transparent animationType="slide">
          <View style={styles.sosOverlay}>
            <View style={styles.sosContainer}>
              <View style={styles.sosHandle} />
              <View style={styles.sosHeader}>
                <Ionicons name="warning" size={40} color="#FF3B30" />
                <Text style={styles.sosTitle}>Emergency Assistance</Text>
                <Text style={styles.sosSubtitle}>
                  Your location and driver information will be shared.
                </Text>
              </View>
              <View style={styles.quickActionRow}>
                <TouchableOpacity
                  style={styles.quickAction}
                  onPress={() => Linking.openURL('tel:10111')}
                >
                  <Ionicons name="call" size={24} color="#FF3B30" />
                  <Text>Police</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity
                activeOpacity={0.9}
                style={styles.sosActionButton}
                onPress={() =>
                  sos.isActive ? sos.resolve() : sos.trigger(rideId)
                }
              >
                <View style={styles.sosIconContainer}>
                  <Ionicons name="shield" size={26} color="#FF3B30" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sosButtonTitle}>
                    {sos.isActive ? 'Mark as Resolved' : 'Send SOS Alert'}
                  </Text>
                  <Text style={styles.sosButtonSubtitle}>
                    {sos.isActive
                      ? 'Stop sharing location and audio'
                      : 'Notify emergency contacts'}
                  </Text>
                </View>
              </TouchableOpacity>
              {sos.isActive && (
                <View style={styles.successBox}>
                  <Ionicons name="checkmark-circle" size={24} color="#22C55E" />
                  <Text style={styles.successText}>
                    SOS Alert Sent Successfully
                  </Text>
                </View>
              )}
              <TouchableOpacity onPress={() => setSOSVisible(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  webview: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { fontSize: 16, color: '#666', fontWeight: '500' },
  mapContainer: { flex: 0.55, position: 'relative' },

  // --- 32x32dp Vehicle Marker (Guaranteed <= 96px on 3x DPI so MapMarker.java never clips) ---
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

  // --- 28x28dp & 30x30dp Compact Map Pins (Guaranteed <= 90px on 3x DPI) ---
  currentLocationDotOuter: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(34, 197, 94, 0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  currentLocationDotInner: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#22C55E',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
  },
  compactPinWrap: {
    width: 28,
    height: 32,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  pickupSquare: {
    width: 20,
    height: 20,
    backgroundColor: '#22C55E',
    justifyContent: 'center',
    alignItems: 'center',
  },
  destinationInnerSquare: {
    width: 7,
    height: 7,
    backgroundColor: '#FFFFFF',
  },
  destinationStem: {
    width: 3,
    height: 10,
    backgroundColor: '#0F172A',
  },
  compactDriverPinWrap: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactDriverPinCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
  },
  compactDriverPinNumber: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },

  // --- Unclipped Floating Overlay Tags (Rendered above MapView via pointForCoordinate) ---
  floatingTagAnchorWrap: {
    position: 'absolute',
    width: 240,
    alignItems: 'center',
    justifyContent: 'flex-end',
    zIndex: 50,
  },
  floatingTagCard: {
    backgroundColor: '#0A2E24',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1.5,
    maxWidth: 236,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.28,
    shadowRadius: 5,
    elevation: 8,
  },
  floatingTagTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  floatingTagBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  floatingTagBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
  },
  floatingTagTitle: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    flexShrink: 1,
  },
  floatingTagSubtitle: {
    color: '#E8A33D',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  floatingTagPointer: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 7,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    marginTop: -1,
  },

  // --- Re-routing Pill Indicator ---
  reroutingBannerPill: {
    position: 'absolute',
    top: 16,
    alignSelf: 'center',
    zIndex: 90,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#D97706',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 6,
  },
  reroutingBannerText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },

  // --- In-App Chat Pop-Up Notification Banner ---
  chatPopupBanner: {
    position: 'absolute',
    top: 48,
    left: 16,
    right: 16,
    zIndex: 9999,
    elevation: 25,
  },
  chatPopupInner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1.5,
    borderColor: 'rgba(212,175,55,0.45)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
  },
  chatPopupAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#D4AF37',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  chatPopupAvatarText: {
    color: '#FAF7F2',
    fontSize: 17,
    fontWeight: '800',
  },
  chatPopupLiveDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#22C55E',
    borderWidth: 2,
    borderColor: '#0F172A',
  },
  chatPopupContent: {
    flex: 1,
    marginRight: 10,
  },
  chatPopupTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 3,
  },
  chatPopupSenderName: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    maxWidth: '62%',
  },
  chatPopupRoleBadge: {
    backgroundColor: 'rgba(232,163,61,0.18)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(232,163,61,0.4)',
  },
  chatPopupRoleText: {
    color: '#E8A33D',
    fontSize: 9.5,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  chatPopupMessageText: {
    color: '#E2E8F0',
    fontSize: 13.5,
    fontWeight: '500',
    lineHeight: 18,
  },
  chatPopupActions: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
  },
  chatPopupReplyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E8A33D',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  chatPopupReplyText: {
    color: '#0A2E24',
    fontSize: 11.5,
    fontWeight: '800',
  },
  chatPopupCloseBtn: {
    padding: 2,
  },

  driverBottomSheet: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    height: '50%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
    shadowColor: '#1C1C1E',
    shadowOffset: { width: 0, height: -16 },
    shadowOpacity: 0.16,
    shadowRadius: 44,
    elevation: 20,
    zIndex: 10,
  },

  bottomSheet: {
    flex: 0.45,
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -20,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  chatButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#FF8811',
    justifyContent: 'center',
    alignItems: 'center',
  },
  verificationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  driverInfoContainer: { flex: 1, justifyContent: 'center' },
  statusContainer: {
    backgroundColor: '#E8F5E9',
    padding: 10,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 15,
  },
  statusText: { color: '#2E7D32', fontWeight: '700' },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12 },
  codeContainer: { flexDirection: 'row' },
  codeText: { fontSize: 18, fontWeight: '700', color: '#000' },
  driverCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    paddingVertical: 16,
    paddingHorizontal: 18,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#ECECEC',
    marginBottom: 20,
  },
  driverName: { fontSize: 18, fontWeight: '700' },
  driverPhone: { color: '#666', marginTop: 2 },
  callButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#FF8811',
    justifyContent: 'center',
    alignItems: 'center',
  },
  detailCard: {
    backgroundColor: '#F8F8F8',
    padding: 15,
    borderRadius: 15,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#ECECEC',
  },
  value: { fontSize: 14, fontWeight: '600' },
  divider: { height: 1, backgroundColor: '#E5E5E5', marginVertical: 12 },
  tripHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tripTitle: { fontSize: 16, fontWeight: '700' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  bottomModal: {
    backgroundColor: '#FFF',
    height: '65%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 15,
  },
  dragHandle: {
    width: 50,
    height: 5,
    backgroundColor: '#DDD',
    borderRadius: 10,
    alignSelf: 'center',
    marginBottom: 15,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: { fontSize: 22, fontWeight: '700' },
  modalLabel: { fontSize: 12, color: '#777', marginTop: 10 },
  modalValue: { fontSize: 15, fontWeight: '600', marginTop: 4 },
  modalFare: { fontSize: 24, fontWeight: '700', color: '#ff9f1c', marginTop: 4 },
  sosButton: {
    position: 'absolute',
    right: 20,
    bottom: '48%',
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#FF3B30',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 12,
    shadowColor: '#FF3B30',
    shadowOpacity: 0.4,
    shadowRadius: 10,
  },
  sosText: { color: '#FFF', fontSize: 11, fontWeight: '700' },
  sosOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sosContainer: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 24,
  },
  sosHandle: {
    width: 60,
    height: 5,
    backgroundColor: '#DDD',
    borderRadius: 10,
    alignSelf: 'center',
    marginBottom: 20,
  },
  sosHeader: { alignItems: 'center' },
  sosTitle: { fontSize: 22, fontWeight: '700', marginTop: 12 },
  sosSubtitle: { textAlign: 'center', color: '#666', marginTop: 8 },
  quickActionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 25,
  },
  quickAction: {
    width: 90,
    height: 90,
    borderRadius: 20,
    backgroundColor: '#F8F8F8',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  successText: { marginLeft: 8, color: '#22C55E', fontWeight: '700' },
  cancelText: {
    textAlign: 'center',
    marginTop: 20,
    fontWeight: '600',
    color: '#777',
  },
  sosActionButton: {
    height: 75,
    backgroundColor: '#FFE8E6',
    borderRadius: 20,
    marginTop: 30,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FFD2CE',
  },
  sosIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  sosButtonTitle: { fontSize: 17, fontWeight: '700', color: '#FF3B30' },
  sosButtonSubtitle: { marginTop: 3, fontSize: 12, color: '#666' },
  vehicleInfoBlock: { flex: 1 },
  vehicleNumberBig: { fontSize: 22, fontWeight: '800', color: '#111' },
  vehicleModelSmall: { fontSize: 14, color: '#666', marginTop: 4 },
  codeSection: { alignItems: 'flex-end' },
  codeLabel: { fontSize: 12, color: '#666', marginBottom: 6 },
  actionButtons: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  etaText: { fontSize: 20, fontWeight: '800', color: '#111827' },
  arrivingText: {
    fontSize: 15,
    color: '#6B7280',
    marginTop: 4,
    fontWeight: '600',
  },

  premiumCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 20,
  },
  headerIndicator: {
    width: 45,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#E2E8F0',
    alignSelf: 'center',
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#EDF2F7',
    paddingBottom: 16,
    marginBottom: 16,
  },
  newRequestText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FF8811',
    letterSpacing: 1,
  },
  distanceSubtext: { fontSize: 14, color: '#64748B', marginTop: 4 },
  fareContainer: {
    backgroundColor: '#EDFDF5',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  routeContainer: { flexDirection: 'row' },
  routeTimeline: { width: 20, alignItems: 'center', marginRight: 12 },
  timelineDot: { width: 10, height: 10, borderRadius: 5 },
  verticalDivider: {
    flex: 1,
    width: 2,
    backgroundColor: '#E2E8F0',
    marginVertical: 6,
  },
  addressWrapper: { flex: 1 },
  addressNode: { justifyContent: 'center' },
  addressLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.5,
  },
  addressValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1E293B',
    marginTop: 4,
  },
  actionButtonGroup: { flexDirection: 'row', marginTop: 24, gap: 12 },
  declineButton: {
    flex: 1,
    height: 54,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
  },
  declineButtonText: { fontSize: 16, fontWeight: '700', color: '#64748B' },
  acceptButton: {
    flex: 2,
    height: 54,
    borderRadius: 14,
    backgroundColor: '#FF8811',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#FF8811',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  acceptButtonText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },

  sheetTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(250,247,242,0.94)',
  },
  dragHandleV2: {
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(28,28,30,0.13)',
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 4,
  },
  sheetHeaderRowV2: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginTop: 8,
    marginBottom: 16,
  },
  sheetTitleV2: {
    fontSize: 21,
    fontWeight: '800',
    color: '#1C1C1E',
    letterSpacing: -0.3,
  },
  sheetSubtitleV2: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#8A8175',
    marginTop: 2,
  },
  queueBadgeV2: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(212,175,55,0.14)',
    borderWidth: 1.5,
    borderColor: 'rgba(212,175,55,0.42)',
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 30,
  },
  queueBadgeTextV2: { fontSize: 14, fontWeight: '800', color: '#8A6D1C' },
  riderCardV2: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: 'rgba(28,28,30,0.07)',
    shadowColor: '#1C1C1E',
    shadowOpacity: 0.08,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
    marginBottom: 14,
    overflow: 'hidden',
  },
  riderHeaderRowV2: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 12,
  },
  numberColumnV2: { alignItems: 'center' },
  numberPillV2: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#0A2E24',
    justifyContent: 'center',
    alignItems: 'center',
  },
  numberPillTextV2: { fontSize: 11, fontWeight: '800', color: '#E8A33D' },
  numberLineV2: { width: 2, height: 22 },
  avatarV2: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 2,
    borderColor: '#D4AF37',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarTextV2: { fontSize: 16, fontWeight: '800', color: '#FAF7F2' },
  riderNameV2: { fontSize: 15.5, fontWeight: '700', color: '#1C1C1E' },
  roleBadgeV2: {
    alignSelf: 'flex-start',
    marginTop: 4,
    paddingVertical: 3,
    paddingHorizontal: 9,
    backgroundColor: 'rgba(10,46,36,0.09)',
    borderRadius: 6,
  },
  roleBadgeTextV2: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    color: '#0A2E24',
    textTransform: 'uppercase',
  },
  chatBtnV2: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(10,46,36,0.08)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chatUnreadDotV2: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#5BC9A0',
    borderWidth: 2,
    borderColor: '#fff',
  },
  dividerV2: {
    height: 1,
    backgroundColor: 'rgba(28,28,30,0.06)',
    marginHorizontal: 14,
  },
  tripDetailsV2: { paddingHorizontal: 14, paddingVertical: 12 },
  detailRowV2: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    marginBottom: 9,
  },
  pickupDotV2: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#5BC9A0',
    marginTop: 3,
  },
  dropoffDotV2: {
    width: 10,
    height: 10,
    borderRadius: 3,
    backgroundColor: '#E8A33D',
    marginTop: 3,
  },
  detailLabelV2: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: '#9A9082',
    textTransform: 'uppercase',
  },
  detailAddressV2: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1C1C1E',
    marginTop: 1,
  },
  statusRowV2: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 13,
    borderRadius: 12,
  },
  statusRowLeftV2: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusDotV2: { width: 8, height: 8, borderRadius: 4 },
  statusLabelV2: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#6B6358',
    letterSpacing: 0.3,
  },
  statusValueV2: {
    fontSize: 12.5,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  actionZoneV2: { paddingHorizontal: 2, paddingTop: 2, marginBottom: 4 },
  pinLabelV2: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: '#8A6D1C',
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  pinCellsWrapV2: { position: 'relative' },
  pinCellsRowV2: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  pinCell: {
    flex: 1,
    height: 58,
    borderRadius: 14,
    backgroundColor: '#FAF7F2',
    borderWidth: 2,
    borderColor: 'rgba(28,28,30,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pinCellFilled: {
    backgroundColor: 'rgba(212,175,55,0.1)',
    borderColor: '#D4AF37',
    shadowColor: '#D4AF37',
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 2,
  },
  pinDigitText: { fontSize: 26, fontWeight: '800', color: '#0A2E24' },
  hiddenPinInputV2: { ...StyleSheet.absoluteFillObject, opacity: 0 },
  pinErrorTextV2: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.redColor,
    marginBottom: 10,
  },
  verifyCtaV2: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 16,
    borderRadius: 16,
    shadowColor: '#E8A33D',
    shadowOpacity: 0.38,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 12 },
    elevation: 6,
    marginBottom: 6,
  },
  verifyCtaTextV2: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2A1F06',
    letterSpacing: 0.3,
  },
  transitCardV2: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(91,201,160,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(91,201,160,0.35)',
    borderRadius: 14,
    marginBottom: 14,
  },
  transitLeftV2: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  transitTextV2: { fontSize: 13.5, fontWeight: '700', color: '#0A2E24' },
  transitEtaRowV2: { flexDirection: 'row', alignItems: 'baseline', gap: 3 },
  transitEtaNumV2: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0A2E24',
    letterSpacing: -0.5,
  },
  transitEtaUnitV2: { fontSize: 11, fontWeight: '600', color: '#5C7068' },
  dropoffCtaV2: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 11,
    paddingVertical: 17,
    borderRadius: 16,
    shadowColor: '#0A2E24',
    shadowOpacity: 0.32,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 12 },
    elevation: 6,
    marginBottom: 6,
  },
  dropoffCtaTextV2: { fontSize: 16, fontWeight: '700', color: '#FAF7F2' },
});