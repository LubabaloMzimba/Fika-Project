
// import AsyncStorage from "@react-native-async-storage/async-storage";
// import { useIsFocused } from "@react-navigation/native";
// import * as Location from "expo-location";
// import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
// import React, { useEffect, useRef, useState } from "react";
// import {
//   ActivityIndicator,
//   Alert,
//   Image,
//   Modal,
//   ScrollView,
//   StyleSheet,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   TouchableWithoutFeedback,
//   View,
// } from "react-native";
// import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from "react-native-maps";
// import Ionicons from "react-native-vector-icons/Ionicons";
// import { API_HOST } from "../../../constants/apiConfig";
// import { LIVE_TRACKING_DELTA, MAP_THEME } from "../../../constants/mapTheme";
// import {
//   Colors,
//   CommonStyles,
//   Fonts,
//   Sizes,
// } from "../../../constants/styles";
// import { VEHICLE_TYPE_KEYS } from "../../../constants/vehicleTypes";
// import api from "../../../services/api";
// import socket from "../../../services/socketService";
// import { decodePolyline } from "../../../utils/decodePolyline";
// import { useProfile } from "../../context/ProfileContext";

// const customMapTheme = MAP_THEME;
// const MAP_ZOOM_DELTA = 0.007;

// const MapSection = ({
//   pickupCoords, // Single source of truth for Pickup (GPS initially, or manual typed address)
//   destinationCoords, // Exact destination typed by user
//   showMap,
//   mapRef,
//   routeCoordinates = [],
// }) => {
//   // True drivable road points extracted directly from the Directions API polyline
//   const hasRoute = destinationCoords && routeCoordinates.length > 0;
//   const carPickup = hasRoute ? routeCoordinates[0] : null;
//   const carDropoff = hasRoute ? routeCoordinates[routeCoordinates.length - 1] : null;

//   // 1. Navigate camera to pickup location when set/changed (before destination is chosen)
//   useEffect(() => {
//     if (showMap && pickupCoords && !destinationCoords && mapRef.current) {
//       mapRef.current.animateToRegion(
//         {
//           latitude: pickupCoords.latitude,
//           longitude: pickupCoords.longitude,
//           latitudeDelta: MAP_ZOOM_DELTA,
//           longitudeDelta: MAP_ZOOM_DELTA,
//         },
//         1000
//       );
//     }
//   }, [pickupCoords, destinationCoords, showMap]);

//   // 2. Fit camera to show Pickup, Car Pickup, Route, Car Dropoff, and Destination
//   useEffect(() => {
//     if (showMap && routeCoordinates.length > 0 && mapRef.current) {
//       const allPoints = [
//         ...(pickupCoords ? [pickupCoords] : []),
//         ...routeCoordinates,
//         ...(destinationCoords ? [destinationCoords] : []),
//       ];

//       setTimeout(() => {
//         mapRef.current?.fitToCoordinates(allPoints, {
//           edgePadding: { top: 100, right: 50, bottom: 320, left: 50 },
//           animated: true,
//         });
//       }, 200);
//     }
//   }, [routeCoordinates, showMap]);

//   if (!showMap || !pickupCoords?.latitude || !pickupCoords?.longitude) {
//     return null;
//   }

//   return (
//     <View style={{ flex: 1 }}>
//       <MapView
//         ref={mapRef}
//         provider={PROVIDER_GOOGLE}
//         style={styles.Map}
//         customMapStyle={customMapTheme}
//         initialRegion={{
//           latitude: pickupCoords.latitude,
//           longitude: pickupCoords.longitude,
//           latitudeDelta: LIVE_TRACKING_DELTA,
//           longitudeDelta: LIVE_TRACKING_DELTA,
//         }}
//       >
//         {/* ========================================================= */}
//         {/* PICKUP CATEGORY                                           */}
//         {/* ========================================================= */}

//         {/* 1. User Pickup Marker (Initial GPS or Manually Typed Pickup) */}
//         <Marker
//           coordinate={pickupCoords}
//           anchor={{ x: 0.5, y: 0.5 }}
//           zIndex={999}
//         >
//           <View style={styles.currentLocationDotOuter}>
//             <View style={styles.currentLocationDotInner} />
//           </View>
//         </Marker>

//         {/* 2. Dashed Walking Line from User Pickup -> Car Pickup Point */}
//         {hasRoute && carPickup && (
//           <Polyline
//             coordinates={[pickupCoords, carPickup]}
//             strokeWidth={3}
//             strokeColor="#22C55E"
//             lineDashPattern={[5, 5]}
//             zIndex={996}
//           />
//         )}

//         {/* 3. Car Pickup Marker (Green Square Pin where ride picks up user) */}
//         {hasRoute && carPickup && (
//           <Marker coordinate={carPickup} anchor={{ x: 0.5, y: 1 }} zIndex={998}>
//             <View style={styles.destinationPinContainer}>
//               <View style={styles.pickupSquare}>
//                 <View style={styles.destinationInnerSquare} />
//               </View>
//               <View style={styles.destinationStem} />
//               <View style={styles.pickupBaseDot} />
//             </View>
//           </Marker>
//         )}

//         {/* ========================================================= */}
//         {/* DESTINATION CATEGORY                                      */}
//         {/* ========================================================= */}

//         {/* 4. Exact Destination Address Marker (Chosen by user) */}
//         {destinationCoords && (
//           <Marker
//             coordinate={destinationCoords}
//             anchor={{ x: 0.5, y: 0.5 }}
//             zIndex={997}
//           >
//             <View style={styles.exactDestinationDotDotOuter}>
//               <View style={styles.exactDestinationDotDotInner} />
//           </View>
//           </Marker>
//         )}

//         {/* 5. Dashed Walking Line from Car Dropoff -> Exact Destination */}
//         {hasRoute && carDropoff && (
//           <Polyline
//             coordinates={[carDropoff, destinationCoords]}
//             strokeWidth={3}
//             strokeColor="#EF4444"
//             lineDashPattern={[5, 5]}
//             zIndex={996}
//           />
//         )}

//         {/* 6. Car Dropoff Marker (Red Square Pin where ride drops user) */}
//         {hasRoute && carDropoff && (
//           <Marker coordinate={carDropoff} anchor={{ x: 0.5, y: 1 }} zIndex={998}>
//             <View style={styles.destinationPinContainer}>
//               <View style={styles.destinationSquare}>
//                 <View style={styles.destinationInnerSquare} />
//               </View>
//               <View style={styles.destinationStem} />
//               <View style={styles.destinationBaseDot} />
//             </View>
//           </Marker>
//         )}

//         {/* ========================================================= */}
//         {/* MAIN DRIVING ROUTE POLYLINE                               */}
//         {/* ========================================================= */}
//         {hasRoute && (
//           <Polyline
//             coordinates={routeCoordinates}
//             strokeWidth={5}
//             strokeColor={Colors.blackColor}
//             zIndex={995}
//           />
//         )}
//       </MapView>
//     </View>
//   );
// };

// const HomeScreen = () => {
//   const navigation = useNavigation();
//   const isFocused = useIsFocused();
//   const { addressFor, address } = useLocalSearchParams();
//   const { profileData, fetchProfileDetails } = useProfile();
//   const router = useRouter();

//   const [pickupAddress, setPickupAddress] = useState("Getting your location...");
//   const [destinationAddress, setDestinationAddress] = useState("");
//   const [pickAlert, setpickAlert] = useState(false);
//   const [showMap, setShowMap] = useState(false);
//   const [selectedTabIndex, setselectedTabIndex] = useState(1);
//   const [selectedRideType, setSelectedRideType] = useState("standard");
//   const [numberOfChairs, setNumberOfChairs] = useState(1);

//   // Unified Pickup & Destination Coordinates
//   const [pickupCoords, setPickupCoords] = useState(null);
//   const [destinationCoords, setDestinationCoords] = useState(null);
//   const [routeCoordinates, setRouteCoordinates] = useState([]);

//   // Ref to permanently lock out live GPS updates once user selects pickup manually
//   const isManualPickupRef = useRef(false);
//   const mapRef = useRef(null);
//   const locationSubscription = useRef(null);
//   const searchTimeoutRef = useRef(null);

//   const [isProcessing, setIsProcessing] = useState(false);
//   const [locationModalVisible, setLocationModalVisible] = useState(false);
//   const [destinationModalVisible, setDestinationModalVisible] = useState(false);
//   const [searchText, setSearchText] = useState("");
//   const [destinationSearchText, setDestinationSearchText] = useState("");
//   const [searchResults, setSearchResults] = useState([]);
//   const [destinationSearchResults, setDestinationSearchResults] = useState([]);
//   const [serviceUnavailableVisible, setServiceUnavailableVisible] = useState(false);
//   const [serviceUnavailableMessage, setServiceUnavailableMessage] = useState("");

//   const avatarUrl = profileData?.profile_photo
//     ? profileData.profile_photo.startsWith("http")
//       ? profileData.profile_photo
//       : `http://${API_HOST}${profileData.profile_photo}`
//     : null;
//   const firstName = profileData?.full_name?.split(" ")[0] || "John Doe";

//   useEffect(() => {
//     if (isFocused) {
//       fetchProfileDetails();
//     }
//   }, [isFocused]);

//   useEffect(() => {
//     getCurrentLocation();
//   }, []);

//   // Track live GPS ONLY until user manually sets a pickup address
//   useEffect(() => {
//     const startLocationTracking = async () => {
//       try {
//         const { status } = await Location.requestForegroundPermissionsAsync();
//         if (status !== "granted") return;

//         locationSubscription.current = await Location.watchPositionAsync(
//           {
//             accuracy: Location.Accuracy.High,
//             timeInterval: 5000,
//             distanceInterval: 5,
//           },
//           (location) => {
//             if (!isManualPickupRef.current) {
//               setPickupCoords({
//                 latitude: location.coords.latitude,
//                 longitude: location.coords.longitude,
//               });
//             }
//           }
//         );
//       } catch (err) {
//         console.log("Rider location tracking setup failure:", err);
//       }
//     };

//     startLocationTracking();

//     return () => {
//       if (locationSubscription.current) {
//         locationSubscription.current.remove();
//         locationSubscription.current = null;
//       }
//     };
//   }, []);

//   useEffect(() => {
//     if (address && isFocused) {
//       if (addressFor === "pickup") {
//         setPickupAddress(address);
//         showAddressAlert("Pickup", address);
//       } else {
//         setDestinationAddress(address);
//       }
//     }
//   }, [address, addressFor, isFocused]);

//   // Fetch route whenever pickupCoords OR destinationCoords changes
//   useEffect(() => {
//     if (!pickupCoords || !destinationCoords) {
//       setRouteCoordinates([]);
//       return;
//     }

//     let cancelled = false;
//     const fetchRoute = async () => {
//       try {
//         const response = await api.get("/rides/directions/", {
//           params: {
//             origin_lat: pickupCoords.latitude,
//             origin_lng: pickupCoords.longitude,
//             destination_lat: destinationCoords.latitude,
//             destination_lng: destinationCoords.longitude,
//           },
//         });
//         if (!cancelled && response.data?.polyline) {
//           setRouteCoordinates(decodePolyline(response.data.polyline));
//         }
//       } catch (error) {
//         console.log("Directions fetch error:", error);
//         if (!cancelled) setRouteCoordinates([]);
//       }
//     };

//     fetchRoute();
//     return () => {
//       cancelled = true;
//     };
//   }, [pickupCoords, destinationCoords]);

//   useEffect(() => {
//     const timer = setTimeout(() => {
//       setShowMap(true);
//     }, 1000);
//     return () => clearTimeout(timer);
//   }, []);

//   useEffect(() => {
//     const registerRider = async () => {
//       try {
//         const riderId = await AsyncStorage.getItem("riderId");
//         if (riderId) {
//           socket.emit("register-rider", { riderId: parseInt(riderId) });
//         }
//       } catch (err) {
//         console.log("Error reading riderId from storage:", err);
//       }
//     };

//     socket.on("connect", registerRider);
//     return () => {
//       socket.off("connect");
//     };
//   }, []);

//   useEffect(() => {
//     const riderId = Date.now().toString();
//     socket.emit("register-rider", { riderId });
//   }, []);

//   const showAddressAlert = (type, address) => {
//     Alert.alert(
//       `${type} Address Updated`,
//       `Your ${type.toLowerCase()} address has been set to:\n${address}`,
//       [{ text: "OK" }]
//     );
//   };

//   const handleChairSelection = (chairCount) => {
//     setNumberOfChairs(chairCount);
//   };

//   const getCurrentLocation = async () => {
//     try {
//       let { status } = await Location.requestForegroundPermissionsAsync();
//       if (status !== "granted") {
//         setPickupAddress("Location permission denied");
//         return;
//       }

//       let location = await Location.getCurrentPositionAsync({});
//       const { latitude, longitude } = location.coords;

//       // Only set initial GPS coordinates if user hasn't manually overridden pickup
//       if (!isManualPickupRef.current) {
//         setPickupCoords({ latitude, longitude });

//         let addressResponse = await Location.reverseGeocodeAsync({
//           latitude,
//           longitude,
//         });
//         if (addressResponse.length > 0 && !isManualPickupRef.current) {
//           const addr = addressResponse[0];
//           const addressString = [
//             addr.name,
//             addr.street,
//             addr.city,
//             addr.region,
//             addr.country,
//           ]
//             .filter(Boolean)
//             .join(", ");
//           setPickupAddress(addressString || "Location found");
//         }
//       }
//     } catch (error) {
//       console.log("Location error:", error);
//       if (!isManualPickupRef.current) {
//         setPickupAddress("Unable to get location");
//       }
//     }
//   };

//   const searchLocation = (text, isDestination = false) => {
//     if (isDestination) {
//       setDestinationSearchText(text);
//     } else {
//       setSearchText(text);
//     }

//     if (searchTimeoutRef.current) {
//       clearTimeout(searchTimeoutRef.current);
//     }

//     if (text.length < 2) {
//       if (isDestination) {
//         setDestinationSearchResults([]);
//       } else {
//         setSearchResults([]);
//       }
//       return;
//     }

//     searchTimeoutRef.current = setTimeout(async () => {
//       try {
//         const response = await api.get("/rides/places/autocomplete/", {
//           params: {
//             input: text,
//             latitude: pickupCoords?.latitude,
//             longitude: pickupCoords?.longitude,
//           },
//         });

//         const data = response.data;
//         let results = [];
//         if (Array.isArray(data)) {
//           results = data;
//         } else if (data.predictions && Array.isArray(data.predictions)) {
//           results = data.predictions;
//         } else if (data.results && Array.isArray(data.results)) {
//           results = data.results;
//         } else if (data.data && Array.isArray(data.data)) {
//           results = data.data;
//         } else {
//           const firstArray = Object.values(data).find((val) =>
//             Array.isArray(val)
//           );
//           if (firstArray) results = firstArray;
//         }

//         if (isDestination) {
//           setDestinationSearchResults(results);
//         } else {
//           setSearchResults(results);
//         }
//       } catch (error) {
//         console.log("Search error:", error);
//       }
//     }, 500);
//   };

//   const selectLocation = async (placeId, description, isDestination = false) => {
//     try {
//       const response = await api.get("/rides/places/details/", {
//         params: { place_id: placeId },
//       });
//       const place = response.data;
//       if (place && place.latitude != null && place.longitude != null) {
//         const location = {
//           latitude: parseFloat(place.latitude),
//           longitude: parseFloat(place.longitude),
//         };

//         if (isDestination) {
//           setDestinationAddress(description);
//           setDestinationCoords(location);
//           setDestinationModalVisible(false);
//           setDestinationSearchText("");
//           setDestinationSearchResults([]);
//         } else {
//           // Lock manual pickup and stop live GPS watcher completely
//           isManualPickupRef.current = true;
//           if (locationSubscription.current) {
//             locationSubscription.current.remove();
//             locationSubscription.current = null;
//           }

//           setPickupAddress(description);
//           setPickupCoords(location);
//           setLocationModalVisible(false);
//           setSearchText("");
//           setSearchResults([]);
//         }
//       }
//     } catch (error) {
//       console.log("Select location error:", error);
//     }
//   };

//   const pickupLocationModal = () => (
//     <Modal visible={locationModalVisible} animationType="slide" transparent>
//       <TouchableWithoutFeedback onPress={() => setLocationModalVisible(false)}>
//         <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.3)" }}>
//           <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
//             <View style={styles.modalContent}>
//               <View style={styles.modalHeader}>
//                 <Text style={styles.modalTitle}>Search Pickup Location</Text>
//                 <TouchableOpacity onPress={() => setLocationModalVisible(false)}>
//                   <Ionicons name="close" size={24} color={Colors.grayColor} />
//                 </TouchableOpacity>
//               </View>
//               <TextInput
//                 placeholder="Search pickup location..."
//                 value={searchText}
//                 onChangeText={(text) => searchLocation(text, false)}
//                 style={styles.modalSearchInput}
//                 autoFocus
//               />
//               <ScrollView style={{ maxHeight: 250 }}>
//                 {searchResults.map((item) => (
//                   <TouchableOpacity
//                     key={item.place_id}
//                     onPress={() =>
//                       selectLocation(item.place_id, item.description, false)
//                     }
//                     style={styles.searchResultItem}
//                   >
//                     <Ionicons
//                       name="location-outline"
//                       size={20}
//                       color={Colors.primaryColor}
//                     />
//                     <Text style={styles.searchResultText}>
//                       {item.description}
//                     </Text>
//                   </TouchableOpacity>
//                 ))}
//               </ScrollView>
//             </View>
//           </TouchableWithoutFeedback>
//         </View>
//       </TouchableWithoutFeedback>
//     </Modal>
//   );

//   const destinationLocationModal = () => (
//     <Modal visible={destinationModalVisible} animationType="slide" transparent>
//       <TouchableWithoutFeedback
//         onPress={() => setDestinationModalVisible(false)}
//       >
//         <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.3)" }}>
//           <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
//             <View style={styles.modalContent}>
//               <View style={styles.modalHeader}>
//                 <Text style={styles.modalTitle}>Search Destination</Text>
//                 <TouchableOpacity
//                   onPress={() => setDestinationModalVisible(false)}
//                 >
//                   <Ionicons name="close" size={24} color={Colors.grayColor} />
//                 </TouchableOpacity>
//               </View>
//               <TextInput
//                 placeholder="Search destination location..."
//                 value={destinationSearchText}
//                 onChangeText={(text) => searchLocation(text, true)}
//                 style={styles.modalSearchInput}
//                 autoFocus
//               />
//               <ScrollView style={{ maxHeight: 250 }}>
//                 {destinationSearchResults.map((item) => (
//                   <TouchableOpacity
//                     key={item.place_id}
//                     onPress={() =>
//                       selectLocation(item.place_id, item.description, true)
//                     }
//                     style={styles.searchResultItem}
//                   >
//                     <Ionicons
//                       name="location-outline"
//                       size={20}
//                       color={Colors.redColor}
//                     />
//                     <Text style={styles.searchResultText}>
//                       {item.description}
//                     </Text>
//                   </TouchableOpacity>
//                 ))}
//               </ScrollView>
//             </View>
//           </TouchableWithoutFeedback>
//         </View>
//       </TouchableWithoutFeedback>
//     </Modal>
//   );

//   const pickAddressMessage = () =>
//     pickAlert ? (
//       <View style={styles.alertContainer}>
//         <Text style={styles.alertTextStyle}>
//           Please pick the correct locations
//         </Text>
//       </View>
//     ) : null;

//   const rideSelectionCard = () => (
//     <View style={styles.rideCard}>
//       <View style={styles.rideTypeContainer}>
//         <TouchableOpacity
//           style={[
//             styles.rideTypeButton,
//             selectedTabIndex === 1 && styles.selectedRideType,
//           ]}
//           onPress={() => {
//             setselectedTabIndex(1);
//             setSelectedRideType("standard");
//           }}
//         >
//           <Ionicons
//             name="car-sport"
//             size={24}
//             color={selectedTabIndex === 1 ? Colors.whiteColor : Colors.grayColor}
//           />
//           <Text
//             style={[
//               styles.rideTypeText,
//               selectedTabIndex === 1 && styles.selectedRideTypeText,
//             ]}
//           >
//             Solo
//           </Text>
//         </TouchableOpacity>

//         <TouchableOpacity
//           style={[
//             styles.rideTypeButton,
//             selectedTabIndex === 2 && styles.selectedRideType,
//           ]}
//           onPress={() => {
//             setselectedTabIndex(2);
//             setSelectedRideType("shared");
//           }}
//         >
//           <Ionicons
//             name="people"
//             size={24}
//             color={selectedTabIndex === 2 ? Colors.whiteColor : Colors.grayColor}
//           />
//           <Text
//             style={[
//               styles.rideTypeText,
//               selectedTabIndex === 2 && styles.selectedRideTypeText,
//             ]}
//           >
//             Sharing
//           </Text>
//         </TouchableOpacity>
//       </View>

//       <View style={styles.locationRow}>
//         <View style={styles.locationDotContainer}>
//           <View style={[styles.locationDot, styles.greenDot]} />
//           <View style={styles.verticalLine} />
//           <View style={[styles.locationDot, styles.redDot]} />
//         </View>

//         <View style={styles.locationInputsContainer}>
//           <TouchableOpacity
//             style={styles.locationInput}
//             onPress={() => setLocationModalVisible(true)}
//           >
//             <Text style={styles.locationLabel}>Pickup location</Text>
//             <Text style={styles.locationAddress} numberOfLines={1}>
//               {pickupAddress}
//             </Text>
//           </TouchableOpacity>

//           <View style={styles.separator} />

//           <TouchableOpacity
//             style={styles.locationInput}
//             onPress={() => setDestinationModalVisible(true)}
//           >
//             <Text style={styles.locationLabel}>Where to?</Text>
//             <Text
//               style={[
//                 styles.locationAddress,
//                 !destinationAddress && styles.destinationPlaceholder,
//               ]}
//               numberOfLines={1}
//             >
//               {destinationAddress || "Enter destination"}
//             </Text>
//           </TouchableOpacity>
//         </View>
//       </View>

//       {selectedTabIndex === 2 && (
//         <View style={styles.chairsContainer}>
//           <Text style={styles.chairsLabel}>Number of chairs needed:</Text>
//           <View style={styles.chairsSelection}>
//             {[1, 2, 3].map((chairCount) => (
//               <TouchableOpacity
//                 key={chairCount}
//                 style={[
//                   styles.chairButton,
//                   numberOfChairs === chairCount && styles.selectedChairButton,
//                 ]}
//                 onPress={() => handleChairSelection(chairCount)}
//               >
//                 <Ionicons
//                   name="person"
//                   size={20}
//                   color={
//                     numberOfChairs === chairCount
//                       ? Colors.whiteColor
//                       : Colors.grayColor
//                   }
//                 />
//                 <Text
//                   style={[
//                     styles.chairButtonText,
//                     numberOfChairs === chairCount &&
//                       styles.selectedChairButtonText,
//                   ]}
//                 >
//                   {chairCount}
//                 </Text>
//               </TouchableOpacity>
//             ))}
//           </View>
//         </View>
//       )}

//       <TouchableOpacity
//         style={[
//           styles.confirmButton,
//           (isProcessing ||
//             !destinationAddress ||
//             !pickupAddress ||
//             pickupAddress === "Getting your location..." ||
//             pickupAddress === "Unable to get location" ||
//             !pickupCoords ||
//             !destinationCoords) &&
//             styles.disabledButton,
//         ]}
//         disabled={
//           isProcessing ||
//           !destinationAddress ||
//           !pickupAddress ||
//           pickupAddress === "Getting your location..." ||
//           pickupAddress === "Unable to get location" ||
//           !pickupCoords ||
//           !destinationCoords
//         }
//         onPress={async () => {
//           if (!pickupCoords) {
//             Alert.alert("Error", "Pickup location is still loading. Please wait.");
//             return;
//           }

//           if (
//             pickupAddress &&
//             destinationAddress &&
//             pickupAddress !== "Getting your location..." &&
//             pickupAddress !== "Unable to get location" &&
//             destinationCoords
//           ) {
//             setIsProcessing(true);

//             try {
//               const serviceResponse = await api.get("/serviceability/check/", {
//                 params: {
//                   pickup_lat: pickupCoords.latitude,
//                   pickup_lng: pickupCoords.longitude,
//                   dest_lat: destinationCoords.latitude,
//                   dest_lng: destinationCoords.longitude,
//                 },
//               });

//               if (
//                 serviceResponse.data &&
//                 serviceResponse.data.serviceable === false
//               ) {
//                 setServiceUnavailableMessage(
//                   serviceResponse.data.message ||
//                     "No rides are available on this route right now."
//                 );
//                 setServiceUnavailableVisible(true);
//                 setIsProcessing(false);
//                 return;
//               }

//               const vehicleTypes = VEHICLE_TYPE_KEYS;
//               const estimatePromises = vehicleTypes.map(async (vType) => {
//                 const cleanPayload = {
//                   pickup: {
//                     latitude: parseFloat(pickupCoords.latitude),
//                     longitude: parseFloat(pickupCoords.longitude),
//                   },
//                   dropoff: {
//                     latitude: parseFloat(destinationCoords.latitude),
//                     longitude: parseFloat(destinationCoords.longitude),
//                   },
//                   vehicle_type: vType,
//                 };
//                 const response = await api.post("/rides/estimate/", cleanPayload);
//                 return { type: vType, data: response.data };
//               });

//               const estimatesResults = await Promise.all(estimatePromises);
//               const fareEstimatesBreakdown = {};
//               estimatesResults.forEach((res) => {
//                 fareEstimatesBreakdown[res.type] = res.data;
//               });

//               const navigationParams = {
//                 numberOfChairs: selectedTabIndex === 2 ? numberOfChairs : 1,
//                 pickupAddress: pickupAddress,
//                 destinationAddress: destinationAddress,
//                 lat: pickupCoords.latitude.toString(),
//                 lng: pickupCoords.longitude.toString(),
//                 destLat: destinationCoords.latitude.toString(),
//                 destLng: destinationCoords.longitude.toString(),
//                 locationData: JSON.stringify(pickupCoords),
//                 fareEstimates: JSON.stringify(fareEstimatesBreakdown),
//                 ride_type: selectedRideType,
//               };

//               router.push({
//                 pathname: "availableRides/availableRidesScreen",
//                 params: navigationParams,
//               });
//             } catch (error) {
//               Alert.alert(
//                 "Error",
//                 "Could not fetch ride estimates. Please try again."
//               );
//               console.error("CRITICAL ERROR:", error);
//             } finally {
//               setIsProcessing(false);
//             }
//           } else {
//             setpickAlert(true);
//             setTimeout(() => setpickAlert(false), 2000);
//           }
//         }}
//       >
//         {isProcessing ? (
//           <ActivityIndicator color="white" />
//         ) : (
//           <Text style={styles.confirmButtonText}>
//             Confirm {selectedTabIndex === 1 ? "Solo" : "Sharing"}
//           </Text>
//         )}
//       </TouchableOpacity>
//     </View>
//   );

//   const header = () => (
//     <View style={styles.header}>
//       <View style={styles.profileContainer}>
//         <Image
//           source={
//             avatarUrl
//               ? { uri: avatarUrl }
//               : require("../../../assets/images/user/user1.jpeg")
//           }
//           style={styles.profileImage}
//         />
//         <View style={styles.welcomeContainer}>
//           <Text style={styles.welcomeText}>Welcome back,</Text>
//           <Text style={styles.userName}>{firstName}</Text>
//         </View>
//       </View>

//       <View style={styles.headerRight}>
//         <TouchableOpacity style={styles.menuButton}>
//           <Ionicons name="menu-outline" size={24} color={Colors.whiteColor} />
//         </TouchableOpacity>
//       </View>
//     </View>
//   );

//   const serviceUnavailableModal = () => (
//     <Modal
//       visible={serviceUnavailableVisible}
//       transparent
//       animationType="fade"
//       onRequestClose={() => setServiceUnavailableVisible(false)}
//     >
//       <View style={styles.unavailableOverlay}>
//         <View style={styles.unavailableCard}>
//           <View style={styles.unavailablePinWrap}>
//             <Ionicons name="location" size={44} color={Colors.whiteColor} />
//           </View>
//           <Text style={styles.unavailableTitle}>Oops, service unavailable</Text>
//           <Text style={styles.unavailableMessage}>
//             {serviceUnavailableMessage}
//           </Text>

//           <TouchableOpacity
//             style={styles.unavailablePrimaryButton}
//             activeOpacity={0.8}
//             onPress={() => setServiceUnavailableVisible(false)}
//           >
//             <Text style={styles.unavailablePrimaryButtonText}>Notify me</Text>
//           </TouchableOpacity>

//           <TouchableOpacity
//             style={styles.unavailableSecondaryButton}
//             activeOpacity={0.8}
//             onPress={() => {
//               setServiceUnavailableVisible(false);
//               setDestinationCoords(null);
//               setDestinationAddress("");
//               setDestinationModalVisible(true);
//             }}
//           >
//             <Text style={styles.unavailableSecondaryButtonText}>
//               Change location
//             </Text>
//           </TouchableOpacity>
//         </View>
//       </View>
//     </Modal>
//   );

//   return (
//     <View style={{ flex: 1, backgroundColor: Colors.bodyBackColor }}>
//       <View style={{ flex: 1 }}>
//         {header()}
//         <MapSection
//           pickupCoords={pickupCoords}
//           destinationCoords={destinationCoords}
//           showMap={showMap}
//           mapRef={mapRef}
//           routeCoordinates={routeCoordinates}
//         />
//         {rideSelectionCard()}
//       </View>
//       {pickAddressMessage()}
//       {pickupLocationModal()}
//       {destinationLocationModal()}
//       {serviceUnavailableModal()}
//     </View>
//   );
// };

// export default HomeScreen;

// const styles = StyleSheet.create({
//   alertContainer: {
//     position: "absolute",
//     bottom: 0,
//     alignSelf: "center",
//     zIndex: 100,
//   },
//   Map: {
//     width: "100%",
//     height: "100%",
//   },
//   currentLocationDotOuter: {
//     width: 26,
//     height: 26,
//     borderRadius: 13,
//     backgroundColor: "rgba(255, 140, 0, 0.2)",
//     alignItems: "center",
//     justifyContent: "center",
//   },
//   currentLocationDotInner: {
//     width: 16,
//     height: 16,
//     borderRadius: 8,
//     backgroundColor: Colors.secondaryColor,
//     borderWidth: 2,
//     borderColor: Colors.whiteColor,
//   },
//   alertTextStyle: {
//     ...Fonts.whiteColor14Medium,
//     backgroundColor: Colors.blackColor,
//     paddingHorizontal: Sizes.fixPadding + 5.0,
//     paddingVertical: Sizes.fixPadding - 5.0,
//     borderRadius: Sizes.fixPadding - 5.0,
//     overflow: "hidden",
//   },
//   header: {
//     backgroundColor: Colors.primaryColor,
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "space-between",
//     paddingHorizontal: Sizes.fixPadding * 2.0,
//     paddingVertical: Sizes.fixPadding + 5.0,
//     paddingTop: Sizes.fixPadding * 3.0,
//     zIndex: 10,
//   },
//   profileContainer: {
//     flexDirection: "row",
//     alignItems: "center",
//   },
//   profileImage: {
//     width: 45.0,
//     height: 45.0,
//     borderRadius: 22.5,
//     borderWidth: 2,
//     borderColor: "rgba(255,255,255,0.3)",
//   },
//   welcomeContainer: {
//     marginLeft: Sizes.fixPadding,
//   },
//   welcomeText: {
//     ...Fonts.whiteColor12Medium,
//     opacity: 0.8,
//   },
//   userName: {
//     ...Fonts.whiteColor18Bold,
//     marginTop: 2,
//   },
//   headerRight: {
//     flexDirection: "row",
//     alignItems: "center",
//   },
//   menuButton: {
//     width: 40,
//     height: 40,
//     borderRadius: 20,
//     backgroundColor: "rgba(255,255,255,0.15)",
//     alignItems: "center",
//     justifyContent: "center",
//   },
//   rideCard: {
//     position: "absolute",
//     left: Sizes.fixPadding,
//     right: Sizes.fixPadding,
//     bottom: Sizes.fixPadding * 2,
//     backgroundColor: Colors.whiteColor,
//     borderRadius: Sizes.fixPadding * 2,
//     ...CommonStyles.shadow,
//     padding: Sizes.fixPadding * 1.5,
//     zIndex: 10,
//   },
//   rideTypeContainer: {
//     flexDirection: "row",
//     backgroundColor: Colors.bodyBackColor,
//     borderRadius: Sizes.fixPadding,
//     padding: Sizes.fixPadding - 5,
//     marginBottom: Sizes.fixPadding * 1.5,
//   },
//   rideTypeButton: {
//     flex: 1,
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "center",
//     padding: Sizes.fixPadding,
//     borderRadius: Sizes.fixPadding - 2,
//   },
//   selectedRideType: {
//     backgroundColor: Colors.secondaryColor,
//   },
//   rideTypeText: {
//     ...Fonts.grayColor15SemiBold,
//     marginLeft: Sizes.fixPadding - 5,
//   },
//   selectedRideTypeText: {
//     ...Fonts.whiteColor15SemiBold,
//   },
//   locationRow: {
//     flexDirection: "row",
//     marginBottom: Sizes.fixPadding * 1.5,
//   },
//   locationDotContainer: {
//     alignItems: "center",
//     marginRight: Sizes.fixPadding,
//     width: 24,
//   },
//   locationDot: {
//     width: 12,
//     height: 12,
//     borderRadius: 6,
//   },
//   greenDot: {
//     backgroundColor: Colors.greenColor,
//   },
//   redDot: {
//     backgroundColor: Colors.redColor,
//   },
//   verticalLine: {
//     width: 2,
//     height: 20,
//     backgroundColor: Colors.lightGrayColor,
//     marginVertical: 2,
//   },
//   locationInputsContainer: {
//     flex: 1,
//   },
//   locationInput: {
//     paddingVertical: Sizes.fixPadding,
//   },
//   locationLabel: {
//     ...Fonts.grayColor12Medium,
//     marginBottom: 2,
//   },
//   locationAddress: {
//     ...Fonts.blackColor16SemiBold,
//   },
//   destinationPlaceholder: {
//     color: Colors.grayColor,
//   },
//   separator: {
//     height: 1,
//     backgroundColor: Colors.lightGrayColor,
//     marginVertical: Sizes.fixPadding - 5,
//   },
//   confirmButton: {
//     backgroundColor: Colors.secondaryColor,
//     borderRadius: Sizes.fixPadding,
//     padding: Sizes.fixPadding + 5,
//     alignItems: "center",
//   },
//   disabledButton: {
//     backgroundColor: Colors.lightGrayColor,
//     opacity: 0.5,
//   },
//   confirmButtonText: {
//     ...Fonts.whiteColor18Bold,
//   },
//   chairsContainer: {
//     marginBottom: Sizes.fixPadding * 1.5,
//   },
//   chairsLabel: {
//     ...Fonts.grayColor14Medium,
//     marginBottom: Sizes.fixPadding,
//     textAlign: "center",
//   },
//   chairsSelection: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     backgroundColor: Colors.bodyBackColor,
//     borderRadius: Sizes.fixPadding,
//     padding: Sizes.fixPadding - 5,
//   },
//   chairButton: {
//     flex: 1,
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "center",
//     padding: Sizes.fixPadding,
//     borderRadius: Sizes.fixPadding - 2,
//     marginHorizontal: 2,
//   },
//   selectedChairButton: {
//     backgroundColor: Colors.secondaryColor,
//   },
//   chairButtonText: {
//     ...Fonts.grayColor14SemiBold,
//     marginLeft: Sizes.fixPadding - 5,
//   },
//   selectedChairButtonText: {
//     ...Fonts.whiteColor14SemiBold,
//   },
//   modalContent: {
//     backgroundColor: "white",
//     marginTop: 120,
//     marginHorizontal: 20,
//     borderRadius: 10,
//     padding: 15,
//   },
//   modalHeader: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//     marginBottom: 15,
//   },
//   modalTitle: {
//     ...Fonts.blackColor18SemiBold,
//   },
//   modalSearchInput: {
//     borderWidth: 1,
//     borderColor: "#ccc",
//     borderRadius: 8,
//     padding: 10,
//     marginBottom: 10,
//     ...Fonts.blackColor14Medium,
//   },
//   searchResultItem: {
//     flexDirection: "row",
//     alignItems: "center",
//     paddingVertical: 10,
//     borderBottomWidth: 1,
//     borderBottomColor: "#f0f0f0",
//   },
//   searchResultText: {
//     ...Fonts.blackColor14Medium,
//     marginLeft: 10,
//     flex: 1,
//   },
//   unavailableOverlay: {
//     flex: 1,
//     backgroundColor: "rgba(0,0,0,0.45)",
//     alignItems: "center",
//     justifyContent: "center",
//     paddingHorizontal: 30,
//   },
//   unavailableCard: {
//     width: "100%",
//     backgroundColor: Colors.whiteColor,
//     borderRadius: 18,
//     paddingVertical: 30,
//     paddingHorizontal: 22,
//     alignItems: "center",
//     ...CommonStyles.shadow,
//   },
//   unavailablePinWrap: {
//     width: 76,
//     height: 76,
//     borderRadius: 38,
//     backgroundColor: Colors.primaryColor,
//     alignItems: "center",
//     justifyContent: "center",
//     marginBottom: 16,
//   },
//   unavailableTitle: {
//     ...Fonts.blackColor18SemiBold,
//     marginBottom: 6,
//     textAlign: "center",
//   },
//   unavailableMessage: {
//     ...Fonts.grayColor14Medium,
//     textAlign: "center",
//     lineHeight: 20,
//     marginBottom: 18,
//   },
//   unavailablePrimaryButton: {
//     width: "100%",
//     height: 46,
//     borderRadius: 23,
//     backgroundColor: Colors.secondaryColor,
//     alignItems: "center",
//     justifyContent: "center",
//     marginBottom: 10,
//   },
//   unavailablePrimaryButtonText: {
//     ...Fonts.whiteColor15SemiBold,
//   },
//   unavailableSecondaryButton: {
//     width: "100%",
//     height: 42,
//     borderRadius: 23,
//     borderWidth: 1.5,
//     borderColor: Colors.primaryColor,
//     alignItems: "center",
//     justifyContent: "center",
//   },
//   unavailableSecondaryButtonText: {
//     ...Fonts.blackColor16SemiBold,
//     color: Colors.primaryColor,
//   },
//   destinationPinContainer: {
//     alignItems: "center",
//     justifyContent: "flex-end",
//   },
//   destinationSquare: {
//     width: 22,
//     height: 22,
//     backgroundColor: "#EF4444",
//     justifyContent: "center",
//     alignItems: "center",
//     shadowColor: "#000",
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.3,
//     shadowRadius: 3,
//     elevation: 5,
//   },
//   destinationInnerSquare: {
//     width: 8,
//     height: 8,
//     backgroundColor: "#FFFFFF",
//   },
//   destinationStem: {
//     width: 3,
//     height: 16,
//     backgroundColor: "#1A202C",
//   },
//   destinationBaseDot: {
//     width: 6,
//     height: 6,
//     borderRadius: 3,
//     backgroundColor: "#EF4444",
//     marginTop: -2,
//   },
//   exactDestinationDot: {
//     width: 14,
//     height: 14,
//     borderRadius: 7,
//     backgroundColor: Colors.redColor,
//     borderWidth: 2,
//     borderColor: Colors.whiteColor,
//     shadowColor: "#000",
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.3,
//     shadowRadius: 3,
//     elevation: 4,
//   },
//   pickupSquare: {
//     width: 22,
//     height: 22,
//     backgroundColor: "#22C55E",
//     justifyContent: "center",
//     alignItems: "center",
//     shadowColor: "#000",
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.3,
//     shadowRadius: 3,
//     elevation: 5,
//   },
//   pickupBaseDot: {
//     width: 6,
//     height: 6,
//     borderRadius: 3,
//     backgroundColor: "#22C55E",
//     marginTop: -2,
//   },
// exactDestinationDotDotOuter: {
//     width: 26,
//     height: 26,
//     borderRadius: 13,
//     backgroundColor: "rgba(255, 0, 0, 0.2)",
//     alignItems: "center",
//     justifyContent: "center",
//   },
//   exactDestinationDotDotInner: {
//     width: 16,
//     height: 16,
//     borderRadius: 8,
//     backgroundColor: Colors.redColor,
//     borderWidth: 2,
//     borderColor: Colors.whiteColor,
//   },
  
// });

import AsyncStorage from "@react-native-async-storage/async-storage";
import { useIsFocused } from "@react-navigation/native";
import * as Location from "expo-location";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from "react-native-maps";
import Ionicons from "react-native-vector-icons/Ionicons";
import { API_HOST } from "../../../constants/apiConfig";
import { LIVE_TRACKING_DELTA, MAP_THEME } from "../../../constants/mapTheme";
import {
  Colors,
  CommonStyles,
  Fonts,
  Sizes,
} from "../../../constants/styles";
import { VEHICLE_TYPE_KEYS } from "../../../constants/vehicleTypes";
import api from "../../../services/api";
import socket from "../../../services/socketService";
import { decodePolyline } from "../../../utils/decodePolyline";
import { useProfile } from "../../context/ProfileContext";

const customMapTheme = MAP_THEME;
const MAP_ZOOM_DELTA = 0.007;

// =========================================================================
// MAP-PIN PICKUP CONFIGURATION & HELPERS
// =========================================================================
const PIN_PICKER_DELTA = 0.0045; // Street/curb-level zoom for accurate pin drops
const GEOCODE_DEBOUNCE_MS = 350;
const MIN_PIN_MOVE_DEG = 0.00003; // ~3 meters threshold to ignore pure zoom gestures
const MAX_SESSION_CACHE_ENTRIES = 50;

// Flip to true once your Django backend exposes GET /rides/places/reverse-geocode/
// Automatically falls back to native expo-location if the endpoint fails or is disabled.
const USE_BACKEND_REVERSE_GEOCODE = false;
const BACKEND_REVERSE_GEOCODE_ENDPOINT = "/rides/places/reverse-geocode/";

const PLUS_CODE_REGEX = /^[A-Z0-9]{4,8}\+[A-Z0-9]{2,3}/i;

const getCoordCacheKey = (latitude, longitude) =>
  `${Number(latitude).toFixed(4)},${Number(longitude).toFixed(4)}`;

const hasCoordinateMoved = (prev, next, threshold = MIN_PIN_MOVE_DEG) => {
  if (!prev || !next) return true;
  return (
    Math.abs(prev.latitude - next.latitude) > threshold ||
    Math.abs(prev.longitude - next.longitude) > threshold
  );
};

const formatCoordinateFallback = (latitude, longitude) => ({
  formattedAddress: `Pinned Location (${Number(latitude).toFixed(5)}, ${Number(
    longitude
  ).toFixed(5)})`,
  primaryText: "Pinned Location",
  secondaryText: `${Number(latitude).toFixed(5)}, ${Number(longitude).toFixed(
    5
  )}`,
  placeId: null,
  accuracy: "FALLBACK",
});

const dedupeParts = (parts) => {
  const seen = new Set();
  const output = [];
  parts.forEach((raw) => {
    const cleaned = typeof raw === "string" ? raw.trim() : "";
    if (!cleaned) return;
    const normalized = cleaned.toLowerCase();
    if (!seen.has(normalized)) {
      seen.add(normalized);
      output.push(cleaned);
    }
  });
  return output;
};

const formatNativeGeocodeResult = (addr, latitude, longitude) => {
  if (!addr) return formatCoordinateFallback(latitude, longitude);

  const streetNumber = addr.streetNumber?.trim() || "";
  const street = addr.street?.trim() || "";
  const name = addr.name?.trim() || "";
  const district = addr.district?.trim() || "";
  const city = addr.city?.trim() || addr.subregion?.trim() || "";
  const region = addr.region?.trim() || "";
  const country = addr.country?.trim() || "";

  let streetLine = "";
  if (streetNumber && street) {
    streetLine = street.toLowerCase().startsWith(streetNumber.toLowerCase())
      ? street
      : `${streetNumber} ${street}`;
  } else {
    streetLine = street;
  }

  const isNameUseful =
    Boolean(name) &&
    !PLUS_CODE_REGEX.test(name) &&
    name.toLowerCase() !== streetNumber.toLowerCase() &&
    name.toLowerCase() !== street.toLowerCase() &&
    name.toLowerCase() !== streetLine.toLowerCase() &&
    name.toLowerCase() !== city.toLowerCase();

  const primaryParts = dedupeParts([
    isNameUseful ? name : "",
    streetLine,
    !isNameUseful && !streetLine ? district : "",
  ]);

  const secondaryParts = dedupeParts([
    primaryParts.length > 0 ? district : "",
    city,
    region,
    !city && !region ? country : "",
  ]).filter(
    (part) =>
      !primaryParts.some((p) => p.toLowerCase() === part.toLowerCase())
  );

  const allParts = dedupeParts([...primaryParts, ...secondaryParts]);

  if (allParts.length === 0) {
    if (name) {
      return {
        formattedAddress: name,
        primaryText: name,
        secondaryText: `${Number(latitude).toFixed(5)}, ${Number(
          longitude
        ).toFixed(5)}`,
        placeId: null,
        accuracy: "APPROXIMATE",
      };
    }
    return formatCoordinateFallback(latitude, longitude);
  }

  let accuracy = "APPROXIMATE";
  if (streetLine || (isNameUseful && (district || city))) {
    accuracy = streetNumber || isNameUseful ? "ROOFTOP" : "RANGE_INTERPOLATED";
  } else if (district) {
    accuracy = "RANGE_INTERPOLATED";
  }

  return {
    formattedAddress: allParts.join(", "),
    primaryText: primaryParts.join(", ") || allParts[0],
    secondaryText:
      secondaryParts.join(", ") ||
      allParts.slice(1).join(", ") ||
      `${Number(latitude).toFixed(5)}, ${Number(longitude).toFixed(5)}`,
    placeId: null,
    accuracy,
  };
};

const formatBackendGeocodeResult = (data, latitude, longitude) => {
  if (!data) return null;

  const formattedAddress =
    data.formatted_address || data.formattedAddress || data.address || "";
  const components = data.address_components || data.addressComponents || [];

  const pickComponent = (types) => {
    const match = components.find(
      (c) =>
        Array.isArray(c.types) &&
        types.some((t) => c.types.includes(t))
    );
    return match?.long_name || match?.longText || match?.short_name || "";
  };

  let primaryText = data.primary_text || "";
  let secondaryText = data.secondary_text || "";

  if (!primaryText && components.length > 0) {
    const streetNum = pickComponent(["street_number"]);
    const route = pickComponent(["route"]);
    const premise = pickComponent(["premise", "point_of_interest", "subpremise"]);
    const sublocality = pickComponent([
      "sublocality_level_1",
      "sublocality",
      "neighborhood",
    ]);
    const locality = pickComponent(["locality"]);
    const adminArea = pickComponent(["administrative_area_level_1"]);

    const streetLine = [streetNum, route].filter(Boolean).join(" ");
    primaryText =
      dedupeParts([premise, streetLine, !premise && !streetLine ? sublocality : ""]).join(
        ", "
      ) || locality;
    secondaryText = dedupeParts([
      premise || streetLine ? sublocality : "",
      locality,
      adminArea,
    ])
      .filter((p) => p.toLowerCase() !== primaryText.toLowerCase())
      .join(", ");
  }

  const finalFormatted =
    formattedAddress ||
    dedupeParts([primaryText, secondaryText]).join(", ") ||
    data.plus_code?.compound_code ||
    data.plusCode?.compoundCode ||
    "";

  if (!finalFormatted) return null;

  const accuracy =
    data.location_type ||
    data.granularity ||
    (primaryText ? "ROOFTOP" : "APPROXIMATE");

  return {
    formattedAddress: finalFormatted,
    primaryText: primaryText || finalFormatted,
    secondaryText: secondaryText || finalFormatted,
    placeId: data.place_id || data.placeId || null,
    accuracy,
  };
};

const MapSection = ({
  pickupCoords, // Single source of truth for Pickup (GPS initially, manual typed address, or confirmed map pin)
  destinationCoords, // Exact destination typed by user
  showMap,
  mapRef,
  routeCoordinates = [],
  isPinPickerMode = false,
  isDraggingPin = false,
  onPinPanStart,
  onPinRegionChange,
  onPinRegionChangeComplete,
  onRecenterGps,
  isRecenteringGps = false,
}) => {
  // True drivable road points extracted directly from the Directions API polyline
  const hasRoute = destinationCoords && routeCoordinates.length > 0;
  const carPickup = hasRoute ? routeCoordinates[0] : null;
  const carDropoff = hasRoute ? routeCoordinates[routeCoordinates.length - 1] : null;

  // Smooth Uber-style pin lift & shadow animation during map pan
  const pinLiftAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(pinLiftAnim, {
      toValue: isDraggingPin ? 1 : 0,
      useNativeDriver: true,
      friction: 7,
      tension: 120,
    }).start();
  }, [isDraggingPin, pinLiftAnim]);

  const pinTranslateY = pinLiftAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -14],
  });

  const shadowScale = pinLiftAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.65],
  });

  const shadowOpacity = pinLiftAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.95, 0.45],
  });

  // 1. Navigate camera to pickup location when set/changed (before destination is chosen & not in pin mode)
  useEffect(() => {
    if (
      showMap &&
      pickupCoords &&
      !destinationCoords &&
      !isPinPickerMode &&
      mapRef.current
    ) {
      mapRef.current.animateToRegion(
        {
          latitude: pickupCoords.latitude,
          longitude: pickupCoords.longitude,
          latitudeDelta: MAP_ZOOM_DELTA,
          longitudeDelta: MAP_ZOOM_DELTA,
        },
        1000
      );
    }
  }, [pickupCoords, destinationCoords, showMap, isPinPickerMode]);

  // 2. Fit camera to show Pickup, Car Pickup, Route, Car Dropoff, and Destination (paused in pin mode)
  useEffect(() => {
    if (showMap && !isPinPickerMode && routeCoordinates.length > 0 && mapRef.current) {
      const allPoints = [
        ...(pickupCoords ? [pickupCoords] : []),
        ...routeCoordinates,
        ...(destinationCoords ? [destinationCoords] : []),
      ];

      const timer = setTimeout(() => {
        mapRef.current?.fitToCoordinates(allPoints, {
          edgePadding: { top: 100, right: 50, bottom: 320, left: 50 },
          animated: true,
        });
      }, 200);

      return () => clearTimeout(timer);
    }
  }, [routeCoordinates, showMap, isPinPickerMode]);

  if (!showMap || !pickupCoords?.latitude || !pickupCoords?.longitude) {
    return null;
  }

  return (
    <View style={{ flex: 1 }}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.Map}
        customMapStyle={customMapTheme}
        showsUserLocation={isPinPickerMode}
        showsMyLocationButton={false}
        initialRegion={{
          latitude: pickupCoords.latitude,
          longitude: pickupCoords.longitude,
          latitudeDelta: LIVE_TRACKING_DELTA,
          longitudeDelta: LIVE_TRACKING_DELTA,
        }}
        onPanDrag={isPinPickerMode ? onPinPanStart : undefined}
        onRegionChange={isPinPickerMode ? onPinRegionChange : undefined}
        onRegionChangeComplete={
          isPinPickerMode ? onPinRegionChangeComplete : undefined
        }
      >
        {/* ========================================================= */}
        {/* PICKUP CATEGORY (hidden while center pin is active)       */}
        {/* ========================================================= */}

        {/* 1. User Pickup Marker (Initial GPS, Manually Typed, or Confirmed Pin) */}
        {!isPinPickerMode && (
          <Marker
            coordinate={pickupCoords}
            anchor={{ x: 0.5, y: 0.5 }}
            zIndex={999}
          >
            <View style={styles.currentLocationDotOuter}>
              <View style={styles.currentLocationDotInner} />
            </View>
          </Marker>
        )}

        {/* 2. Dashed Walking Line from User Pickup -> Car Pickup Point */}
        {!isPinPickerMode && hasRoute && carPickup && (
          <Polyline
            coordinates={[pickupCoords, carPickup]}
            strokeWidth={3}
            strokeColor="#22C55E"
            lineDashPattern={[5, 5]}
            zIndex={996}
          />
        )}

        {/* 3. Car Pickup Marker (Green Square Pin where ride picks up user) */}
        {!isPinPickerMode && hasRoute && carPickup && (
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

        {/* ========================================================= */}
        {/* DESTINATION CATEGORY                                      */}
        {/* ========================================================= */}

        {/* 4. Exact Destination Address Marker (Chosen by user) */}
        {!isPinPickerMode && destinationCoords && (
          <Marker
            coordinate={destinationCoords}
            anchor={{ x: 0.5, y: 0.5 }}
            zIndex={997}
          >
            <View style={styles.exactDestinationDotDotOuter}>
              <View style={styles.exactDestinationDotDotInner} />
            </View>
          </Marker>
        )}

        {/* 5. Dashed Walking Line from Car Dropoff -> Exact Destination */}
        {!isPinPickerMode && hasRoute && carDropoff && (
          <Polyline
            coordinates={[carDropoff, destinationCoords]}
            strokeWidth={3}
            strokeColor="#EF4444"
            lineDashPattern={[5, 5]}
            zIndex={996}
          />
        )}

        {/* 6. Car Dropoff Marker (Red Square Pin where ride drops user) */}
        {!isPinPickerMode && hasRoute && carDropoff && (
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

        {/* ========================================================= */}
        {/* MAIN DRIVING ROUTE POLYLINE                               */}
        {/* ========================================================= */}
        {!isPinPickerMode && hasRoute && (
          <Polyline
            coordinates={routeCoordinates}
            strokeWidth={5}
            strokeColor={Colors.blackColor}
            zIndex={995}
          />
        )}
      </MapView>

      {/* ========================================================= */}
      {/* FIXED CENTER PIN OVERLAY (Exact tip anchored to 50%, 50%) */}
      {/* ========================================================= */}
      {isPinPickerMode && (
        <>
          <View style={styles.centerPinOverlay} pointerEvents="none">
            {/* Exact ground anchor point matching region.latitude / region.longitude */}
            <Animated.View
              style={[
                styles.centerPinAnchorDot,
                {
                  opacity: shadowOpacity,
                  transform: [{ scale: shadowScale }],
                },
              ]}
            />

            {/* Pin head + stem seated directly above exact 50% vertical center */}
            <Animated.View
              style={[
                styles.centerPinBody,
                {
                  transform: [{ translateY: pinTranslateY }],
                },
              ]}
            >
              <View style={styles.centerPinTooltip}>
                <Text style={styles.centerPinTooltipText}>
                  {isDraggingPin ? "Release to set" : "Pickup here"}
                </Text>
              </View>
              <View style={styles.centerPinHead}>
                <View style={styles.centerPinInnerDot} />
              </View>
              <View style={styles.centerPinStem} />
            </Animated.View>
          </View>

          {/* Floating Recenter-to-GPS Button */}
          <TouchableOpacity
            style={styles.recenterGpsButton}
            activeOpacity={0.85}
            onPress={onRecenterGps}
            disabled={isRecenteringGps}
          >
            {isRecenteringGps ? (
              <ActivityIndicator size="small" color={Colors.primaryColor} />
            ) : (
              <Ionicons name="locate" size={22} color={Colors.primaryColor} />
            )}
          </TouchableOpacity>
        </>
      )}
    </View>
  );
};

const HomeScreen = () => {
  const navigation = useNavigation();
  const isFocused = useIsFocused();
  const { addressFor, address } = useLocalSearchParams();
  const { profileData, fetchProfileDetails } = useProfile();
  const router = useRouter();

  const [pickupAddress, setPickupAddress] = useState("Getting your location...");
  const [destinationAddress, setDestinationAddress] = useState("");
  const [pickAlert, setpickAlert] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [selectedTabIndex, setselectedTabIndex] = useState(1);
  const [selectedRideType, setSelectedRideType] = useState("standard");
  const [numberOfChairs, setNumberOfChairs] = useState(1);

  // Unified Pickup & Destination Coordinates
  const [pickupCoords, setPickupCoords] = useState(null);
  const [destinationCoords, setDestinationCoords] = useState(null);
  const [routeCoordinates, setRouteCoordinates] = useState([]);

  // Bidirectional pickup provenance & accuracy metadata
  const [pickupMeta, setPickupMeta] = useState({
    selectionSource: "GPS", // "GPS" | "AUTOCOMPLETE" | "MAP_PIN"
    accuracy: "ROOFTOP",
    placeId: null,
  });

  // Map-Pin Picker Mode states (isolated draft until confirmed)
  const [isPinPickerMode, setIsPinPickerMode] = useState(false);
  const [isDraggingPin, setIsDraggingPin] = useState(false);
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);
  const [isRecenteringGps, setIsRecenteringGps] = useState(false);
  const [draftPinCoords, setDraftPinCoords] = useState(null);
  const [draftPinAddress, setDraftPinAddress] = useState("");
  const [draftPinPrimary, setDraftPinPrimary] = useState("");
  const [draftPinSecondary, setDraftPinSecondary] = useState("");
  const [draftPinMeta, setDraftPinMeta] = useState({
    accuracy: "ROOFTOP",
    placeId: null,
  });

  // Ref to permanently lock out live GPS updates once user selects pickup manually
  const isManualPickupRef = useRef(false);
  const mapRef = useRef(null);
  const locationSubscription = useRef(null);
  const searchTimeoutRef = useRef(null);

  // Loop-prevention, debounce, stale-request, and session-cache refs
  const isPinPickerModeRef = useRef(false);
  const isProgrammaticMoveRef = useRef(false);
  const isGestureMoveRef = useRef(false);
  const lastGeocodedCoordsRef = useRef(null);
  const geocodeDebounceRef = useRef(null);
  const programmaticMoveTimerRef = useRef(null);
  const geocodeSeqRef = useRef(0);
  const reverseGeocodeCacheRef = useRef(new Map());

  const [isProcessing, setIsProcessing] = useState(false);
  const [locationModalVisible, setLocationModalVisible] = useState(false);
  const [destinationModalVisible, setDestinationModalVisible] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [destinationSearchText, setDestinationSearchText] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [destinationSearchResults, setDestinationSearchResults] = useState([]);
  const [serviceUnavailableVisible, setServiceUnavailableVisible] = useState(false);
  const [serviceUnavailableMessage, setServiceUnavailableMessage] = useState("");

  const avatarUrl = profileData?.profile_photo
    ? profileData.profile_photo.startsWith("http")
      ? profileData.profile_photo
      : `http://${API_HOST}${profileData.profile_photo}`
    : null;
  const firstName = profileData?.full_name?.split(" ")[0] || "John Doe";

  useEffect(() => {
    isPinPickerModeRef.current = isPinPickerMode;
  }, [isPinPickerMode]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
      if (geocodeDebounceRef.current) clearTimeout(geocodeDebounceRef.current);
      if (programmaticMoveTimerRef.current) {
        clearTimeout(programmaticMoveTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isFocused) {
      fetchProfileDetails();
    }
  }, [isFocused]);

  useEffect(() => {
    getCurrentLocation();
  }, []);

  // Track live GPS ONLY until user manually sets a pickup address (and paused in pin mode)
  useEffect(() => {
    const startLocationTracking = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") return;

        locationSubscription.current = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            timeInterval: 5000,
            distanceInterval: 5,
          },
          (location) => {
            if (!isManualPickupRef.current && !isPinPickerModeRef.current) {
              setPickupCoords({
                latitude: location.coords.latitude,
                longitude: location.coords.longitude,
              });
            }
          }
        );
      } catch (err) {
        console.log("Rider location tracking setup failure:", err);
      }
    };

    startLocationTracking();

    return () => {
      if (locationSubscription.current) {
        locationSubscription.current.remove();
        locationSubscription.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (address && isFocused) {
      if (addressFor === "pickup") {
        setPickupAddress(address);
        showAddressAlert("Pickup", address);
      } else {
        setDestinationAddress(address);
      }
    }
  }, [address, addressFor, isFocused]);

  // Fetch route whenever pickupCoords OR destinationCoords changes
  useEffect(() => {
    if (!pickupCoords || !destinationCoords) {
      setRouteCoordinates([]);
      return;
    }

    let cancelled = false;
    const fetchRoute = async () => {
      try {
        const response = await api.get("/rides/directions/", {
          params: {
            origin_lat: pickupCoords.latitude,
            origin_lng: pickupCoords.longitude,
            destination_lat: destinationCoords.latitude,
            destination_lng: destinationCoords.longitude,
          },
        });
        if (!cancelled && response.data?.polyline) {
          setRouteCoordinates(decodePolyline(response.data.polyline));
        }
      } catch (error) {
        console.log("Directions fetch error:", error);
        if (!cancelled) setRouteCoordinates([]);
      }
    };

    fetchRoute();
    return () => {
      cancelled = true;
    };
  }, [pickupCoords, destinationCoords]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowMap(true);
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const registerRider = async () => {
      try {
        const riderId = await AsyncStorage.getItem("riderId");
        if (riderId) {
          socket.emit("register-rider", { riderId: parseInt(riderId) });
        }
      } catch (err) {
        console.log("Error reading riderId from storage:", err);
      }
    };

    socket.on("connect", registerRider);
    return () => {
      socket.off("connect");
    };
  }, []);

  useEffect(() => {
    const riderId = Date.now().toString();
    socket.emit("register-rider", { riderId });
  }, []);

  const showAddressAlert = (type, address) => {
    Alert.alert(
      `${type} Address Updated`,
      `Your ${type.toLowerCase()} address has been set to:\n${address}`,
      [{ text: "OK" }]
    );
  };

  const handleChairSelection = (chairCount) => {
    setNumberOfChairs(chairCount);
  };

  // =========================================================================
  // LAYERED REVERSE GEOCODER (Session Cache -> Optional Backend Proxy -> Native)
  // =========================================================================
  const reverseGeocodeCoordinates = useCallback(async (latitude, longitude) => {
    const cacheKey = getCoordCacheKey(latitude, longitude);
    const cache = reverseGeocodeCacheRef.current;

    if (cache.has(cacheKey)) {
      return cache.get(cacheKey);
    }

    let resolved = null;

    // 1. Optional backend proxy (Google Geocoding v3/v4 via Django)
    if (USE_BACKEND_REVERSE_GEOCODE) {
      try {
        const response = await api.get(BACKEND_REVERSE_GEOCODE_ENDPOINT, {
          params: { lat: latitude, lng: longitude },
        });
        resolved = formatBackendGeocodeResult(response.data, latitude, longitude);
      } catch (backendErr) {
        console.log(
          "Backend reverse geocode unavailable, falling back to native:",
          backendErr?.message || backendErr
        );
      }
    }

    // 2. Native Expo reverse geocoder fallback
    if (!resolved) {
      try {
        const addressResponse = await Location.reverseGeocodeAsync({
          latitude,
          longitude,
        });
        if (addressResponse && addressResponse.length > 0) {
          resolved = formatNativeGeocodeResult(
            addressResponse[0],
            latitude,
            longitude
          );
        }
      } catch (nativeErr) {
        console.log("Native reverse geocode error:", nativeErr);
      }
    }

    // 3. Non-blocking coordinate fallback so pickup selection never fails
    if (!resolved) {
      resolved = formatCoordinateFallback(latitude, longitude);
    }

    // Maintain bounded single-user in-memory session cache
    if (cache.size >= MAX_SESSION_CACHE_ENTRIES) {
      const oldestKey = cache.keys().next().value;
      cache.delete(oldestKey);
    }
    cache.set(cacheKey, resolved);

    return resolved;
  }, []);

  const markProgrammaticCameraMove = useCallback((durationMs = 500) => {
    isProgrammaticMoveRef.current = true;
    isGestureMoveRef.current = false;
    if (programmaticMoveTimerRef.current) {
      clearTimeout(programmaticMoveTimerRef.current);
    }
    programmaticMoveTimerRef.current = setTimeout(() => {
      isProgrammaticMoveRef.current = false;
    }, durationMs + 350);
  }, []);

  const triggerDraftReverseGeocode = useCallback(
    (coords, immediate = false) => {
      if (geocodeDebounceRef.current) {
        clearTimeout(geocodeDebounceRef.current);
        geocodeDebounceRef.current = null;
      }

      const runLookup = async () => {
        const reqId = ++geocodeSeqRef.current;
        setIsReverseGeocoding(true);

        const result = await reverseGeocodeCoordinates(
          coords.latitude,
          coords.longitude
        );

        // Discard stale responses or responses arriving after mode exit
        if (reqId !== geocodeSeqRef.current || !isPinPickerModeRef.current) {
          return;
        }

        lastGeocodedCoordsRef.current = coords;
        setDraftPinAddress(result.formattedAddress);
        setDraftPinPrimary(result.primaryText);
        setDraftPinSecondary(result.secondaryText);
        setDraftPinMeta({
          accuracy: result.accuracy,
          placeId: result.placeId,
        });
        setIsReverseGeocoding(false);
      };

      if (immediate) {
        runLookup();
      } else {
        setIsReverseGeocoding(true);
        geocodeDebounceRef.current = setTimeout(runLookup, GEOCODE_DEBOUNCE_MS);
      }
    },
    [reverseGeocodeCoordinates]
  );

  // Enter Uber-style Pin-Picker Mode (callable from Pickup row or Search Modal)
  const enterPinPickerMode = useCallback(() => {
    if (!pickupCoords || !showMap) {
      Alert.alert("Map Loading", "Please wait until your map location loads.");
      return;
    }

    setLocationModalVisible(false);

    const initialCoords = {
      latitude: pickupCoords.latitude,
      longitude: pickupCoords.longitude,
    };

    const hasValidExistingAddress =
      pickupAddress &&
      pickupAddress !== "Getting your location..." &&
      pickupAddress !== "Unable to get location" &&
      pickupAddress !== "Location permission denied";

    const addressSegments = hasValidExistingAddress
      ? pickupAddress.split(",").map((s) => s.trim())
      : [];

    setDraftPinCoords(initialCoords);
    setDraftPinAddress(hasValidExistingAddress ? pickupAddress : "");
    setDraftPinPrimary(addressSegments[0] || "Selected Pickup");
    setDraftPinSecondary(
      addressSegments.slice(1).join(", ") ||
        `${initialCoords.latitude.toFixed(5)}, ${initialCoords.longitude.toFixed(5)}`
    );
    setDraftPinMeta({
      accuracy: pickupMeta.accuracy || "ROOFTOP",
      placeId: pickupMeta.placeId || null,
    });
    setIsDraggingPin(false);
    setIsReverseGeocoding(false);
    lastGeocodedCoordsRef.current = initialCoords;

    isPinPickerModeRef.current = true;
    setIsPinPickerMode(true);

    // Smoothly zoom to curb level around current pickup without triggering geocode loop
    markProgrammaticCameraMove(550);
    setTimeout(() => {
      mapRef.current?.animateToRegion(
        {
          latitude: initialCoords.latitude,
          longitude: initialCoords.longitude,
          latitudeDelta: PIN_PICKER_DELTA,
          longitudeDelta: PIN_PICKER_DELTA,
        },
        550
      );
    }, 50);

    // Resolve address immediately only if we don't have a valid label yet
    if (!hasValidExistingAddress) {
      triggerDraftReverseGeocode(initialCoords, true);
    }
  }, [
    pickupCoords,
    showMap,
    pickupAddress,
    pickupMeta,
    markProgrammaticCameraMove,
    triggerDraftReverseGeocode,
  ]);

  const cancelPinPickerMode = useCallback(() => {
    if (geocodeDebounceRef.current) {
      clearTimeout(geocodeDebounceRef.current);
      geocodeDebounceRef.current = null;
    }
    if (programmaticMoveTimerRef.current) {
      clearTimeout(programmaticMoveTimerRef.current);
      programmaticMoveTimerRef.current = null;
    }
    geocodeSeqRef.current += 1; // Invalidate any in-flight geocode
    isProgrammaticMoveRef.current = false;
    isGestureMoveRef.current = false;
    isPinPickerModeRef.current = false;
    setIsDraggingPin(false);
    setIsReverseGeocoding(false);
    setIsPinPickerMode(false);
  }, []);

  const confirmPinPickerMode = useCallback(() => {
    if (!draftPinCoords || isDraggingPin || isReverseGeocoding) return;

    if (geocodeDebounceRef.current) {
      clearTimeout(geocodeDebounceRef.current);
      geocodeDebounceRef.current = null;
    }

    // Lock manual pickup and stop live GPS watcher completely (matches typed selection)
    isManualPickupRef.current = true;
    if (locationSubscription.current) {
      locationSubscription.current.remove();
      locationSubscription.current = null;
    }

    const finalCoords = {
      latitude: parseFloat(draftPinCoords.latitude),
      longitude: parseFloat(draftPinCoords.longitude),
    };
    const finalAddress =
      draftPinAddress ||
      formatCoordinateFallback(finalCoords.latitude, finalCoords.longitude)
        .formattedAddress;

    setPickupCoords(finalCoords);
    setPickupAddress(finalAddress);
    setPickupMeta({
      selectionSource: "MAP_PIN",
      accuracy: draftPinMeta.accuracy || "ROOFTOP",
      placeId: draftPinMeta.placeId || null,
    });

    isPinPickerModeRef.current = false;
    setIsDraggingPin(false);
    setIsPinPickerMode(false);
  }, [
    draftPinCoords,
    draftPinAddress,
    draftPinMeta,
    isDraggingPin,
    isReverseGeocoding,
  ]);

  // Camera gesture lifecycle handlers for Pin-Picker Mode
  const handlePinPanStart = useCallback(() => {
    if (!isPinPickerModeRef.current) return;
    isProgrammaticMoveRef.current = false;
    isGestureMoveRef.current = true;
    if (geocodeDebounceRef.current) {
      clearTimeout(geocodeDebounceRef.current);
      geocodeDebounceRef.current = null;
    }
    setIsDraggingPin(true);
  }, []);

  const handlePinRegionChange = useCallback((_region, details) => {
    if (!isPinPickerModeRef.current) return;
    if (details?.isGesture === false || isProgrammaticMoveRef.current) return;

    isGestureMoveRef.current = true;
    if (geocodeDebounceRef.current) {
      clearTimeout(geocodeDebounceRef.current);
      geocodeDebounceRef.current = null;
    }
    setIsDraggingPin(true);
  }, []);

  const handlePinRegionChangeComplete = useCallback(
    (region, details) => {
      if (!isPinPickerModeRef.current) return;

      setIsDraggingPin(false);

      // Ignore programmatic camera animations (e.g., entering mode or GPS recenter)
      if (details?.isGesture === false) {
        isProgrammaticMoveRef.current = false;
        isGestureMoveRef.current = false;
        return;
      }

      if (isProgrammaticMoveRef.current && !isGestureMoveRef.current) {
        isProgrammaticMoveRef.current = false;
        return;
      }

      isProgrammaticMoveRef.current = false;
      isGestureMoveRef.current = false;

      if (!region?.latitude || !region?.longitude) return;

      const exactPinCoords = {
        latitude: region.latitude,
        longitude: region.longitude,
      };

      // Always preserve exact pin coordinates for routing
      setDraftPinCoords(exactPinCoords);

      // Skip redundant reverse geocode on pure pinch-to-zoom without center shift
      if (!hasCoordinateMoved(lastGeocodedCoordsRef.current, exactPinCoords)) {
        return;
      }

      triggerDraftReverseGeocode(exactPinCoords, false);
    },
    [triggerDraftReverseGeocode]
  );

  // Recenter pin back to user's live GPS while inside Pin-Picker Mode
  const recenterPinToGps = useCallback(async () => {
    try {
      setIsRecenteringGps(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Location Permission",
          "Enable location access to center the pin on your current position."
        );
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const gpsCoords = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };

      if (!isPinPickerModeRef.current) return;

      setDraftPinCoords(gpsCoords);
      markProgrammaticCameraMove(600);
      mapRef.current?.animateToRegion(
        {
          latitude: gpsCoords.latitude,
          longitude: gpsCoords.longitude,
          latitudeDelta: PIN_PICKER_DELTA,
          longitudeDelta: PIN_PICKER_DELTA,
        },
        600
      );

      triggerDraftReverseGeocode(gpsCoords, true);
    } catch (error) {
      console.log("GPS recenter error:", error);
      Alert.alert("Location Error", "Unable to fetch your current GPS location.");
    } finally {
      setIsRecenteringGps(false);
    }
  }, [markProgrammaticCameraMove, triggerDraftReverseGeocode]);

  const getCurrentLocation = async () => {
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setPickupAddress("Location permission denied");
        return;
      }

      let location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;

      // Only set initial GPS coordinates if user hasn't manually overridden pickup
      if (!isManualPickupRef.current) {
        setPickupCoords({ latitude, longitude });

        let addressResponse = await Location.reverseGeocodeAsync({
          latitude,
          longitude,
        });
        if (addressResponse.length > 0 && !isManualPickupRef.current) {
          const addr = addressResponse[0];
          const addressString = [
            addr.name,
            addr.street,
            addr.city,
            addr.region,
            addr.country,
          ]
            .filter(Boolean)
            .join(", ");
          setPickupAddress(addressString || "Location found");
        }
      }
    } catch (error) {
      console.log("Location error:", error);
      if (!isManualPickupRef.current) {
        setPickupAddress("Unable to get location");
      }
    }
  };

  const searchLocation = (text, isDestination = false) => {
    if (isDestination) {
      setDestinationSearchText(text);
    } else {
      setSearchText(text);
    }

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (text.length < 2) {
      if (isDestination) {
        setDestinationSearchResults([]);
      } else {
        setSearchResults([]);
      }
      return;
    }

    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const response = await api.get("/rides/places/autocomplete/", {
          params: {
            input: text,
            latitude: pickupCoords?.latitude,
            longitude: pickupCoords?.longitude,
          },
        });

        const data = response.data;
        let results = [];
        if (Array.isArray(data)) {
          results = data;
        } else if (data.predictions && Array.isArray(data.predictions)) {
          results = data.predictions;
        } else if (data.results && Array.isArray(data.results)) {
          results = data.results;
        } else if (data.data && Array.isArray(data.data)) {
          results = data.data;
        } else {
          const firstArray = Object.values(data).find((val) =>
            Array.isArray(val)
          );
          if (firstArray) results = firstArray;
        }

        if (isDestination) {
          setDestinationSearchResults(results);
        } else {
          setSearchResults(results);
        }
      } catch (error) {
        console.log("Search error:", error);
      }
    }, 500);
  };

  const selectLocation = async (placeId, description, isDestination = false) => {
    try {
      const response = await api.get("/rides/places/details/", {
        params: { place_id: placeId },
      });
      const place = response.data;
      if (place && place.latitude != null && place.longitude != null) {
        const location = {
          latitude: parseFloat(place.latitude),
          longitude: parseFloat(place.longitude),
        };

        if (isDestination) {
          setDestinationAddress(description);
          setDestinationCoords(location);
          setDestinationModalVisible(false);
          setDestinationSearchText("");
          setDestinationSearchResults([]);
        } else {
          // Lock manual pickup and stop live GPS watcher completely
          isManualPickupRef.current = true;
          if (locationSubscription.current) {
            locationSubscription.current.remove();
            locationSubscription.current = null;
          }

          setPickupAddress(description);
          setPickupCoords(location);
          setPickupMeta({
            selectionSource: "AUTOCOMPLETE",
            accuracy: "ROOFTOP",
            placeId,
          });
          setLocationModalVisible(false);
          setSearchText("");
          setSearchResults([]);
        }
      }
    } catch (error) {
      console.log("Select location error:", error);
    }
  };

  const pickupLocationModal = () => (
    <Modal visible={locationModalVisible} animationType="slide" transparent>
      <TouchableWithoutFeedback onPress={() => setLocationModalVisible(false)}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.3)" }}>
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Search Pickup Location</Text>
                <TouchableOpacity onPress={() => setLocationModalVisible(false)}>
                  <Ionicons name="close" size={24} color={Colors.grayColor} />
                </TouchableOpacity>
              </View>
              <TextInput
                placeholder="Search pickup location..."
                value={searchText}
                onChangeText={(text) => searchLocation(text, false)}
                style={styles.modalSearchInput}
                autoFocus
              />

              {/* Uber-style "Choose on map" entry point inside search modal */}
              <TouchableOpacity
                style={styles.chooseOnMapRow}
                activeOpacity={0.75}
                onPress={enterPinPickerMode}
              >
                <View style={styles.chooseOnMapIconWrap}>
                  <Ionicons
                    name="location"
                    size={18}
                    color={Colors.whiteColor}
                  />
                </View>
                <Text style={styles.chooseOnMapText}>
                  Set pickup location on map
                </Text>
                <Ionicons
                  name="map-outline"
                  size={18}
                  color={Colors.primaryColor}
                />
              </TouchableOpacity>

              <ScrollView style={{ maxHeight: 250 }}>
                {searchResults.map((item) => (
                  <TouchableOpacity
                    key={item.place_id}
                    onPress={() =>
                      selectLocation(item.place_id, item.description, false)
                    }
                    style={styles.searchResultItem}
                  >
                    <Ionicons
                      name="location-outline"
                      size={20}
                      color={Colors.primaryColor}
                    />
                    <Text style={styles.searchResultText}>
                      {item.description}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );

  const destinationLocationModal = () => (
    <Modal visible={destinationModalVisible} animationType="slide" transparent>
      <TouchableWithoutFeedback
        onPress={() => setDestinationModalVisible(false)}
      >
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.3)" }}>
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Search Destination</Text>
                <TouchableOpacity
                  onPress={() => setDestinationModalVisible(false)}
                >
                  <Ionicons name="close" size={24} color={Colors.grayColor} />
                </TouchableOpacity>
              </View>
              <TextInput
                placeholder="Search destination location..."
                value={destinationSearchText}
                onChangeText={(text) => searchLocation(text, true)}
                style={styles.modalSearchInput}
                autoFocus
              />
              <ScrollView style={{ maxHeight: 250 }}>
                {destinationSearchResults.map((item) => (
                  <TouchableOpacity
                    key={item.place_id}
                    onPress={() =>
                      selectLocation(item.place_id, item.description, true)
                    }
                    style={styles.searchResultItem}
                  >
                    <Ionicons
                      name="location-outline"
                      size={20}
                      color={Colors.redColor}
                    />
                    <Text style={styles.searchResultText}>
                      {item.description}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );

  const pickAddressMessage = () =>
    pickAlert ? (
      <View style={styles.alertContainer}>
        <Text style={styles.alertTextStyle}>
          Please pick the correct locations
        </Text>
      </View>
    ) : null;

  // =========================================================================
  // PIN-PICKER TOP BAR & BOTTOM CONFIRMATION CARD
  // =========================================================================
  const pinPickerTopBar = () => (
    <View style={styles.pinPickerTopBar} pointerEvents="box-none">
      <TouchableOpacity
        style={styles.pinPickerBackButton}
        activeOpacity={0.85}
        onPress={cancelPinPickerMode}
      >
        <Ionicons name="arrow-back" size={22} color={Colors.blackColor} />
      </TouchableOpacity>
      <View style={styles.pinPickerTopTitlePill}>
        <Text style={styles.pinPickerTopTitleText}>
          Drag map to adjust pickup
        </Text>
      </View>
    </View>
  );

  const pinPickerBottomCard = () => {
    const isBusy = isDraggingPin || isReverseGeocoding;
    const isCoarseLocation =
      !isBusy &&
      (draftPinMeta.accuracy === "APPROXIMATE" ||
        draftPinMeta.accuracy === "FALLBACK");

    return (
      <View style={styles.pinPickerCard}>
        <View style={styles.pinPickerAddressRow}>
          <View style={styles.pinPickerAddressIcon}>
            <Ionicons name="location" size={20} color={Colors.whiteColor} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.locationLabel}>Pickup spot</Text>
            {isBusy ? (
              <View style={styles.pinLoadingRow}>
                <ActivityIndicator size="small" color={Colors.secondaryColor} />
                <Text style={styles.pinLoadingText}>
                  {isDraggingPin ? "Moving pin..." : "Updating address..."}
                </Text>
              </View>
            ) : (
              <>
                <Text style={styles.pinPrimaryAddress} numberOfLines={1}>
                  {draftPinPrimary || draftPinAddress || "Pinned Location"}
                </Text>
                {!!draftPinSecondary && (
                  <Text style={styles.pinSecondaryAddress} numberOfLines={1}>
                    {draftPinSecondary}
                  </Text>
                )}
              </>
            )}
          </View>
        </View>

        {isCoarseLocation && (
          <View style={styles.pinAccuracyNotice}>
            <Ionicons
              name="information-circle-outline"
              size={16}
              color={Colors.secondaryColor}
            />
            <Text style={styles.pinAccuracyNoticeText}>
              Approximate street label — driver will navigate to your exact pin.
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={[
            styles.confirmButton,
            (isBusy || !draftPinCoords) && styles.disabledButton,
          ]}
          disabled={isBusy || !draftPinCoords}
          activeOpacity={0.85}
          onPress={confirmPinPickerMode}
        >
          <Text style={styles.confirmButtonText}>Confirm Pickup Location</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const rideSelectionCard = () => (
    <View style={styles.rideCard}>
      <View style={styles.rideTypeContainer}>
        <TouchableOpacity
          style={[
            styles.rideTypeButton,
            selectedTabIndex === 1 && styles.selectedRideType,
          ]}
          onPress={() => {
            setselectedTabIndex(1);
            setSelectedRideType("standard");
          }}
        >
          <Ionicons
            name="car-sport"
            size={24}
            color={selectedTabIndex === 1 ? Colors.whiteColor : Colors.grayColor}
          />
          <Text
            style={[
              styles.rideTypeText,
              selectedTabIndex === 1 && styles.selectedRideTypeText,
            ]}
          >
            Solo
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.rideTypeButton,
            selectedTabIndex === 2 && styles.selectedRideType,
          ]}
          onPress={() => {
            setselectedTabIndex(2);
            setSelectedRideType("shared");
          }}
        >
          <Ionicons
            name="people"
            size={24}
            color={selectedTabIndex === 2 ? Colors.whiteColor : Colors.grayColor}
          />
          <Text
            style={[
              styles.rideTypeText,
              selectedTabIndex === 2 && styles.selectedRideTypeText,
            ]}
          >
            Sharing
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.locationRow}>
        <View style={styles.locationDotContainer}>
          <View style={[styles.locationDot, styles.greenDot]} />
          <View style={styles.verticalLine} />
          <View style={[styles.locationDot, styles.redDot]} />
        </View>

        <View style={styles.locationInputsContainer}>
          <View style={styles.pickupInputRow}>
            <TouchableOpacity
              style={[styles.locationInput, { flex: 1 }]}
              onPress={() => setLocationModalVisible(true)}
            >
              <Text style={styles.locationLabel}>Pickup location</Text>
              <Text style={styles.locationAddress} numberOfLines={1}>
                {pickupAddress}
              </Text>
            </TouchableOpacity>

            {/* One-tap entry into Uber-style map-pin picker */}
            <TouchableOpacity
              style={[
                styles.mapPinTriggerButton,
                (!pickupCoords || !showMap) && styles.mapPinTriggerDisabled,
              ]}
              activeOpacity={0.8}
              onPress={enterPinPickerMode}
              disabled={!pickupCoords || !showMap}
            >
              <Ionicons
                name="map-outline"
                size={16}
                color={Colors.primaryColor}
              />
              <Text style={styles.mapPinTriggerText}>Pin</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.separator} />

          <TouchableOpacity
            style={styles.locationInput}
            onPress={() => setDestinationModalVisible(true)}
          >
            <Text style={styles.locationLabel}>Where to?</Text>
            <Text
              style={[
                styles.locationAddress,
                !destinationAddress && styles.destinationPlaceholder,
              ]}
              numberOfLines={1}
            >
              {destinationAddress || "Enter destination"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {selectedTabIndex === 2 && (
        <View style={styles.chairsContainer}>
          <Text style={styles.chairsLabel}>Number of chairs needed:</Text>
          <View style={styles.chairsSelection}>
            {[1, 2, 3].map((chairCount) => (
              <TouchableOpacity
                key={chairCount}
                style={[
                  styles.chairButton,
                  numberOfChairs === chairCount && styles.selectedChairButton,
                ]}
                onPress={() => handleChairSelection(chairCount)}
              >
                <Ionicons
                  name="person"
                  size={20}
                  color={
                    numberOfChairs === chairCount
                      ? Colors.whiteColor
                      : Colors.grayColor
                  }
                />
                <Text
                  style={[
                    styles.chairButtonText,
                    numberOfChairs === chairCount &&
                      styles.selectedChairButtonText,
                  ]}
                >
                  {chairCount}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      <TouchableOpacity
        style={[
          styles.confirmButton,
          (isProcessing ||
            !destinationAddress ||
            !pickupAddress ||
            pickupAddress === "Getting your location..." ||
            pickupAddress === "Unable to get location" ||
            !pickupCoords ||
            !destinationCoords) &&
            styles.disabledButton,
        ]}
        disabled={
          isProcessing ||
          !destinationAddress ||
          !pickupAddress ||
          pickupAddress === "Getting your location..." ||
          pickupAddress === "Unable to get location" ||
          !pickupCoords ||
          !destinationCoords
        }
        onPress={async () => {
          if (!pickupCoords) {
            Alert.alert("Error", "Pickup location is still loading. Please wait.");
            return;
          }

          if (
            pickupAddress &&
            destinationAddress &&
            pickupAddress !== "Getting your location..." &&
            pickupAddress !== "Unable to get location" &&
            destinationCoords
          ) {
            setIsProcessing(true);

            try {
              const serviceResponse = await api.get("/serviceability/check/", {
                params: {
                  pickup_lat: pickupCoords.latitude,
                  pickup_lng: pickupCoords.longitude,
                  dest_lat: destinationCoords.latitude,
                  dest_lng: destinationCoords.longitude,
                },
              });

              if (
                serviceResponse.data &&
                serviceResponse.data.serviceable === false
              ) {
                setServiceUnavailableMessage(
                  serviceResponse.data.message ||
                    "No rides are available on this route right now."
                );
                setServiceUnavailableVisible(true);
                setIsProcessing(false);
                return;
              }

              const vehicleTypes = VEHICLE_TYPE_KEYS;
              const estimatePromises = vehicleTypes.map(async (vType) => {
                const cleanPayload = {
                  pickup: {
                    latitude: parseFloat(pickupCoords.latitude),
                    longitude: parseFloat(pickupCoords.longitude),
                  },
                  dropoff: {
                    latitude: parseFloat(destinationCoords.latitude),
                    longitude: parseFloat(destinationCoords.longitude),
                  },
                  vehicle_type: vType,
                };
                const response = await api.post("/rides/estimate/", cleanPayload);
                return { type: vType, data: response.data };
              });

              const estimatesResults = await Promise.all(estimatePromises);
              const fareEstimatesBreakdown = {};
              estimatesResults.forEach((res) => {
                fareEstimatesBreakdown[res.type] = res.data;
              });

              const navigationParams = {
                numberOfChairs: selectedTabIndex === 2 ? numberOfChairs : 1,
                pickupAddress: pickupAddress,
                destinationAddress: destinationAddress,
                lat: pickupCoords.latitude.toString(),
                lng: pickupCoords.longitude.toString(),
                destLat: destinationCoords.latitude.toString(),
                destLng: destinationCoords.longitude.toString(),
                locationData: JSON.stringify(pickupCoords),
                fareEstimates: JSON.stringify(fareEstimatesBreakdown),
                ride_type: selectedRideType,
              };

              router.push({
                pathname: "availableRides/availableRidesScreen",
                params: navigationParams,
              });
            } catch (error) {
              Alert.alert(
                "Error",
                "Could not fetch ride estimates. Please try again."
              );
              console.error("CRITICAL ERROR:", error);
            } finally {
              setIsProcessing(false);
            }
          } else {
            setpickAlert(true);
            setTimeout(() => setpickAlert(false), 2000);
          }
        }}
      >
        {isProcessing ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text style={styles.confirmButtonText}>
            Confirm {selectedTabIndex === 1 ? "Solo" : "Sharing"}
          </Text>
        )}
      </TouchableOpacity>
    </View>
  );

  const header = () => (
    <View style={styles.header}>
      <View style={styles.profileContainer}>
        <Image
          source={
            avatarUrl
              ? { uri: avatarUrl }
              : require("../../../assets/images/user/user1.jpeg")
          }
          style={styles.profileImage}
        />
        <View style={styles.welcomeContainer}>
          <Text style={styles.welcomeText}>Welcome back,</Text>
          <Text style={styles.userName}>{firstName}</Text>
        </View>
      </View>

      <View style={styles.headerRight}>
        <TouchableOpacity style={styles.menuButton}>
          <Ionicons name="menu-outline" size={24} color={Colors.whiteColor} />
        </TouchableOpacity>
      </View>
    </View>
  );

  const serviceUnavailableModal = () => (
    <Modal
      visible={serviceUnavailableVisible}
      transparent
      animationType="fade"
      onRequestClose={() => setServiceUnavailableVisible(false)}
    >
      <View style={styles.unavailableOverlay}>
        <View style={styles.unavailableCard}>
          <View style={styles.unavailablePinWrap}>
            <Ionicons name="location" size={44} color={Colors.whiteColor} />
          </View>
          <Text style={styles.unavailableTitle}>Oops, service unavailable</Text>
          <Text style={styles.unavailableMessage}>
            {serviceUnavailableMessage}
          </Text>

          <TouchableOpacity
            style={styles.unavailablePrimaryButton}
            activeOpacity={0.8}
            onPress={() => setServiceUnavailableVisible(false)}
          >
            <Text style={styles.unavailablePrimaryButtonText}>Notify me</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.unavailableSecondaryButton}
            activeOpacity={0.8}
            onPress={() => {
              setServiceUnavailableVisible(false);
              setDestinationCoords(null);
              setDestinationAddress("");
              setDestinationModalVisible(true);
            }}
          >
            <Text style={styles.unavailableSecondaryButtonText}>
              Change location
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bodyBackColor }}>
      <View style={{ flex: 1 }}>
        {header()}
        <View style={{ flex: 1 }}>
          <MapSection
            pickupCoords={pickupCoords}
            destinationCoords={destinationCoords}
            showMap={showMap}
            mapRef={mapRef}
            routeCoordinates={routeCoordinates}
            isPinPickerMode={isPinPickerMode}
            isDraggingPin={isDraggingPin}
            onPinPanStart={handlePinPanStart}
            onPinRegionChange={handlePinRegionChange}
            onPinRegionChangeComplete={handlePinRegionChangeComplete}
            onRecenterGps={recenterPinToGps}
            isRecenteringGps={isRecenteringGps}
          />
          {isPinPickerMode && pinPickerTopBar()}
          {isPinPickerMode ? pinPickerBottomCard() : rideSelectionCard()}
        </View>
      </View>
      {pickAddressMessage()}
      {pickupLocationModal()}
      {destinationLocationModal()}
      {serviceUnavailableModal()}
    </View>
  );
};

export default HomeScreen;

const styles = StyleSheet.create({
  alertContainer: {
    position: "absolute",
    bottom: 0,
    alignSelf: "center",
    zIndex: 100,
  },
  Map: {
    width: "100%",
    height: "100%",
  },
  currentLocationDotOuter: {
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
  alertTextStyle: {
    ...Fonts.whiteColor14Medium,
    backgroundColor: Colors.blackColor,
    paddingHorizontal: Sizes.fixPadding + 5.0,
    paddingVertical: Sizes.fixPadding - 5.0,
    borderRadius: Sizes.fixPadding - 5.0,
    overflow: "hidden",
  },
  header: {
    backgroundColor: Colors.primaryColor,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Sizes.fixPadding * 2.0,
    paddingVertical: Sizes.fixPadding + 5.0,
    paddingTop: Sizes.fixPadding * 3.0,
    zIndex: 10,
  },
  profileContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  profileImage: {
    width: 45.0,
    height: 45.0,
    borderRadius: 22.5,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.3)",
  },
  welcomeContainer: {
    marginLeft: Sizes.fixPadding,
  },
  welcomeText: {
    ...Fonts.whiteColor12Medium,
    opacity: 0.8,
  },
  userName: {
    ...Fonts.whiteColor18Bold,
    marginTop: 2,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
  },
  menuButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  rideCard: {
    position: "absolute",
    left: Sizes.fixPadding,
    right: Sizes.fixPadding,
    bottom: Sizes.fixPadding * 2,
    backgroundColor: Colors.whiteColor,
    borderRadius: Sizes.fixPadding * 2,
    ...CommonStyles.shadow,
    padding: Sizes.fixPadding * 1.5,
    zIndex: 10,
  },
  rideTypeContainer: {
    flexDirection: "row",
    backgroundColor: Colors.bodyBackColor,
    borderRadius: Sizes.fixPadding,
    padding: Sizes.fixPadding - 5,
    marginBottom: Sizes.fixPadding * 1.5,
  },
  rideTypeButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: Sizes.fixPadding,
    borderRadius: Sizes.fixPadding - 2,
  },
  selectedRideType: {
    backgroundColor: Colors.secondaryColor,
  },
  rideTypeText: {
    ...Fonts.grayColor15SemiBold,
    marginLeft: Sizes.fixPadding - 5,
  },
  selectedRideTypeText: {
    ...Fonts.whiteColor15SemiBold,
  },
  locationRow: {
    flexDirection: "row",
    marginBottom: Sizes.fixPadding * 1.5,
  },
  locationDotContainer: {
    alignItems: "center",
    marginRight: Sizes.fixPadding,
    width: 24,
  },
  locationDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  greenDot: {
    backgroundColor: Colors.greenColor,
  },
  redDot: {
    backgroundColor: Colors.redColor,
  },
  verticalLine: {
    width: 2,
    height: 20,
    backgroundColor: Colors.lightGrayColor,
    marginVertical: 2,
  },
  locationInputsContainer: {
    flex: 1,
  },
  locationInput: {
    paddingVertical: Sizes.fixPadding,
  },
  locationLabel: {
    ...Fonts.grayColor12Medium,
    marginBottom: 2,
  },
  locationAddress: {
    ...Fonts.blackColor16SemiBold,
  },
  destinationPlaceholder: {
    color: Colors.grayColor,
  },
  separator: {
    height: 1,
    backgroundColor: Colors.lightGrayColor,
    marginVertical: Sizes.fixPadding - 5,
  },
  confirmButton: {
    backgroundColor: Colors.secondaryColor,
    borderRadius: Sizes.fixPadding,
    padding: Sizes.fixPadding + 5,
    alignItems: "center",
  },
  disabledButton: {
    backgroundColor: Colors.lightGrayColor,
    opacity: 0.5,
  },
  confirmButtonText: {
    ...Fonts.whiteColor18Bold,
  },
  chairsContainer: {
    marginBottom: Sizes.fixPadding * 1.5,
  },
  chairsLabel: {
    ...Fonts.grayColor14Medium,
    marginBottom: Sizes.fixPadding,
    textAlign: "center",
  },
  chairsSelection: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: Colors.bodyBackColor,
    borderRadius: Sizes.fixPadding,
    padding: Sizes.fixPadding - 5,
  },
  chairButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: Sizes.fixPadding,
    borderRadius: Sizes.fixPadding - 2,
    marginHorizontal: 2,
  },
  selectedChairButton: {
    backgroundColor: Colors.secondaryColor,
  },
  chairButtonText: {
    ...Fonts.grayColor14SemiBold,
    marginLeft: Sizes.fixPadding - 5,
  },
  selectedChairButtonText: {
    ...Fonts.whiteColor14SemiBold,
  },
  modalContent: {
    backgroundColor: "white",
    marginTop: 120,
    marginHorizontal: 20,
    borderRadius: 10,
    padding: 15,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  modalTitle: {
    ...Fonts.blackColor18SemiBold,
  },
  modalSearchInput: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
    ...Fonts.blackColor14Medium,
  },
  searchResultItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  searchResultText: {
    ...Fonts.blackColor14Medium,
    marginLeft: 10,
    flex: 1,
  },
  unavailableOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 30,
  },
  unavailableCard: {
    width: "100%",
    backgroundColor: Colors.whiteColor,
    borderRadius: 18,
    paddingVertical: 30,
    paddingHorizontal: 22,
    alignItems: "center",
    ...CommonStyles.shadow,
  },
  unavailablePinWrap: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: Colors.primaryColor,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  unavailableTitle: {
    ...Fonts.blackColor18SemiBold,
    marginBottom: 6,
    textAlign: "center",
  },
  unavailableMessage: {
    ...Fonts.grayColor14Medium,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 18,
  },
  unavailablePrimaryButton: {
    width: "100%",
    height: 46,
    borderRadius: 23,
    backgroundColor: Colors.secondaryColor,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  unavailablePrimaryButtonText: {
    ...Fonts.whiteColor15SemiBold,
  },
  unavailableSecondaryButton: {
    width: "100%",
    height: 42,
    borderRadius: 23,
    borderWidth: 1.5,
    borderColor: Colors.primaryColor,
    alignItems: "center",
    justifyContent: "center",
  },
  unavailableSecondaryButtonText: {
    ...Fonts.blackColor16SemiBold,
    color: Colors.primaryColor,
  },
  destinationPinContainer: {
    alignItems: "center",
    justifyContent: "flex-end",
  },
  destinationSquare: {
    width: 22,
    height: 22,
    backgroundColor: "#EF4444",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 5,
  },
  destinationInnerSquare: {
    width: 8,
    height: 8,
    backgroundColor: "#FFFFFF",
  },
  destinationStem: {
    width: 3,
    height: 16,
    backgroundColor: "#1A202C",
  },
  destinationBaseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#EF4444",
    marginTop: -2,
  },
  exactDestinationDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: Colors.redColor,
    borderWidth: 2,
    borderColor: Colors.whiteColor,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 4,
  },
  pickupSquare: {
    width: 22,
    height: 22,
    backgroundColor: "#22C55E",
    justifyContent: "center",
    alignItems: "center",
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
    backgroundColor: "#22C55E",
    marginTop: -2,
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

  // =========================================================================
  // MAP-PIN PICKER STYLES
  // =========================================================================
  pickupInputRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  mapPinTriggerButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.bodyBackColor,
    borderWidth: 1,
    borderColor: Colors.lightGrayColor,
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginLeft: 8,
  },
  mapPinTriggerDisabled: {
    opacity: 0.45,
  },
  mapPinTriggerText: {
    ...Fonts.blackColor14Medium,
    color: Colors.primaryColor,
    marginLeft: 4,
  },
  chooseOnMapRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 10,
    marginBottom: 8,
    borderRadius: 8,
    backgroundColor: Colors.bodyBackColor,
  },
  chooseOnMapIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.secondaryColor,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  chooseOnMapText: {
    ...Fonts.blackColor14Medium,
    flex: 1,
  },
  centerPinOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    zIndex: 15,
  },
  centerPinAnchorDot: {
    position: "absolute",
    top: "50%",
    marginTop: -5,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "rgba(26, 32, 44, 0.45)",
    borderWidth: 1.5,
    borderColor: Colors.whiteColor,
  },
  centerPinBody: {
    position: "absolute",
    bottom: "50%",
    alignItems: "center",
  },
  centerPinTooltip: {
    backgroundColor: Colors.blackColor,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 5,
  },
  centerPinTooltipText: {
    ...Fonts.whiteColor12Medium,
  },
  centerPinHead: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.secondaryColor,
    borderWidth: 3,
    borderColor: Colors.whiteColor,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 6,
  },
  centerPinInnerDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.whiteColor,
  },
  centerPinStem: {
    width: 3,
    height: 18,
    backgroundColor: "#1A202C",
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  recenterGpsButton: {
    position: "absolute",
    right: Sizes.fixPadding * 1.5,
    bottom: 205,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.whiteColor,
    alignItems: "center",
    justifyContent: "center",
    ...CommonStyles.shadow,
    zIndex: 20,
  },
  pinPickerTopBar: {
    position: "absolute",
    top: Sizes.fixPadding * 1.5,
    left: Sizes.fixPadding * 1.5,
    right: Sizes.fixPadding * 1.5,
    flexDirection: "row",
    alignItems: "center",
    zIndex: 20,
  },
  pinPickerBackButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.whiteColor,
    alignItems: "center",
    justifyContent: "center",
    ...CommonStyles.shadow,
  },
  pinPickerTopTitlePill: {
    marginLeft: 10,
    backgroundColor: Colors.whiteColor,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 21,
    ...CommonStyles.shadow,
  },
  pinPickerTopTitleText: {
    ...Fonts.blackColor14Medium,
  },
  pinPickerCard: {
    position: "absolute",
    left: Sizes.fixPadding,
    right: Sizes.fixPadding,
    bottom: Sizes.fixPadding * 2,
    backgroundColor: Colors.whiteColor,
    borderRadius: Sizes.fixPadding * 2,
    ...CommonStyles.shadow,
    padding: Sizes.fixPadding * 1.5,
    zIndex: 20,
  },
  pinPickerAddressRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Sizes.fixPadding * 1.2,
  },
  pinPickerAddressIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.greenColor,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Sizes.fixPadding,
  },
  pinPrimaryAddress: {
    ...Fonts.blackColor16SemiBold,
  },
  pinSecondaryAddress: {
    ...Fonts.grayColor12Medium,
    marginTop: 2,
  },
  pinLoadingRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },
  pinLoadingText: {
    ...Fonts.grayColor14Medium,
    marginLeft: 8,
  },
  pinAccuracyNotice: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.bodyBackColor,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginBottom: Sizes.fixPadding,
  },
  pinAccuracyNoticeText: {
    ...Fonts.grayColor12Medium,
    marginLeft: 6,
    flex: 1,
  },
});