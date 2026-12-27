import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useIsFocused } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { WS_BASE_URL } from "../../constants/apiConfig";

const WS_BASE = `${WS_BASE_URL}/ws/tracking/`;

export default function RideChatScreen() {
  const params = useLocalSearchParams();
  const isFocused = useIsFocused();
  const flatListRef = useRef(null);
  const chatSocketRef = useRef(null);

  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [currentUserId, setCurrentUserId] = useState(null);
  const currentUserIdRef = useRef(null);

  const myRole = params.role || "rider";
  const tripId = params.trip_id || params.ride_id;
  const targetUserId = params.target_user_id;
  const CHAT_STORAGE_KEY = `@chat_history_${tripId}`;

  // Load persisted messages from AsyncStorage (including those saved while on rideTrackingScreen)
  const loadChatHistory = useCallback(async () => {
    if (!tripId) return;
    try {
      const storedMessages = await AsyncStorage.getItem(CHAT_STORAGE_KEY);
      if (storedMessages) {
        const parsed = JSON.parse(storedMessages);
        // If driver is chatting with a specific rider in a pool, filter to that rider's thread if tagged
        const filtered =
          myRole === "driver" && targetUserId
            ? parsed.filter(
                (m) =>
                  !m.partnerId || String(m.partnerId) === String(targetUserId)
              )
            : parsed;

        setMessages(filtered);
        setTimeout(
          () => flatListRef.current?.scrollToEnd({ animated: false }),
          200
        );
      }
    } catch (error) {
      console.log("Could not load chat history", error);
    }
  }, [CHAT_STORAGE_KEY, tripId, myRole, targetUserId]);

  useEffect(() => {
    if (isFocused) {
      loadChatHistory();
    }
  }, [isFocused, loadChatHistory]);

  useEffect(() => {
    let isActive = true;

    const initializeChatSocket = async () => {
      try {
        const uid = await AsyncStorage.getItem("userId");
        const accessToken = await SecureStore.getItemAsync("userToken");
        setCurrentUserId(uid);
        currentUserIdRef.current = uid;

        if (!uid || !tripId || !accessToken) {
          console.error("Missing User ID, Trip ID or auth token for Chat");
          return;
        }

        const socketUrl = `${WS_BASE}?token=${encodeURIComponent(accessToken)}`;
        chatSocketRef.current = new WebSocket(socketUrl);

        chatSocketRef.current.onopen = () => {
          if (!isActive) return;
          setIsConnected(true);
          chatSocketRef.current.send(
            JSON.stringify({
              type: "join_ride",
              ride_id: tripId,
            })
          );
        };

        chatSocketRef.current.onmessage = async (event) => {
          if (!isActive) return;
          try {
            const parsedMessage = JSON.parse(event.data);
            if (!parsedMessage) return;
            const data = parsedMessage.data || {};
            const msgType = parsedMessage.type;

            if (msgType === "joined_ride") {
              return;
            }

            if (
              msgType === "chat_received" ||
              msgType === "chat_message" ||
              msgType === "new_message"
            ) {
              const senderId =
                parsedMessage.sender_id ??
                data.sender_id ??
                parsedMessage.user_id ??
                data.user_id;

              // Ignore server broadcast echo if we sent this message
              if (
                senderId &&
                String(senderId) === String(currentUserIdRef.current)
              ) {
                return;
              }

              const msgText =
                parsedMessage.message ||
                parsedMessage.text ||
                parsedMessage.content ||
                data.message ||
                data.text ||
                data.content;

              if (!msgText) return;

              const senderRole =
                parsedMessage.role ||
                data.role ||
                (myRole === "driver" ? "rider" : "driver");

              const rawTimestamp =
                parsedMessage.timestamp || data.timestamp || Date.now();
              const parsedDate = new Date(rawTimestamp);
              const validDate = isNaN(parsedDate.getTime())
                ? new Date()
                : parsedDate;
              const nowMs = validDate.getTime();

              const incomingMsg = {
                id: `${nowMs}_${Math.random().toString(36).slice(2, 7)}`,
                sender: senderRole,
                senderId: senderId ? String(senderId) : null,
                partnerId: senderId
                  ? String(senderId)
                  : targetUserId
                  ? String(targetUserId)
                  : null,
                text: msgText,
                createdAt: nowMs,
                time: validDate.toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                }),
              };

              // Read latest AsyncStorage to avoid overwriting or duplicating messages saved by rideTrackingScreen
              const storedRaw = await AsyncStorage.getItem(CHAT_STORAGE_KEY);
              const storedList = storedRaw ? JSON.parse(storedRaw) : [];
              const lastStored = storedList[storedList.length - 1];

              const isDuplicateInStorage =
                lastStored &&
                lastStored.text === incomingMsg.text &&
                lastStored.sender === incomingMsg.sender &&
                lastStored.createdAt &&
                Math.abs(nowMs - lastStored.createdAt) < 3000;

              const updatedStorageList = isDuplicateInStorage
                ? storedList
                : [...storedList, incomingMsg];

              if (!isDuplicateInStorage) {
                await AsyncStorage.setItem(
                  CHAT_STORAGE_KEY,
                  JSON.stringify(updatedStorageList)
                );
              }

              setMessages((prev) => {
                const lastUiMsg = prev[prev.length - 1];
                if (
                  lastUiMsg &&
                  lastUiMsg.text === incomingMsg.text &&
                  lastUiMsg.sender === incomingMsg.sender &&
                  lastUiMsg.createdAt &&
                  Math.abs(nowMs - lastUiMsg.createdAt) < 3000
                ) {
                  return prev;
                }
                return [...prev, incomingMsg];
              });

              setTimeout(() => {
                flatListRef.current?.scrollToEnd({ animated: true });
              }, 150);
            }
          } catch (err) {
            console.error("Chat Socket Parse Error:", err);
          }
        };

        chatSocketRef.current.onclose = () => {
          if (isActive) setIsConnected(false);
        };
      } catch (error) {
        console.error("Socket Initialization Failed", error);
      }
    };

    initializeChatSocket();

    return () => {
      isActive = false;
      if (chatSocketRef.current) {
        chatSocketRef.current.close();
      }
    };
  }, [tripId, CHAT_STORAGE_KEY, myRole, targetUserId]);

  const sendMessage = async () => {
    if (!message.trim() || !isConnected) return;

    const messageText = message.trim();
    const now = new Date();
    const nowMs = now.getTime();

    // 1. Send payload to backend WebSocket
    chatSocketRef.current.send(
      JSON.stringify({
        type: "chat_message",
        ride_id: tripId,
        target_user_id: targetUserId,
        message: messageText,
        role: myRole,
      })
    );

    // 2. Construct local message and persist to AsyncStorage
    const localMsg = {
      id: `${nowMs}_${Math.random().toString(36).slice(2, 7)}`,
      sender: myRole,
      senderId: currentUserIdRef.current
        ? String(currentUserIdRef.current)
        : null,
      partnerId: targetUserId ? String(targetUserId) : null,
      text: messageText,
      createdAt: nowMs,
      time: now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessage("");

    setMessages((prev) => [...prev, localMsg]);

    try {
      const storedRaw = await AsyncStorage.getItem(CHAT_STORAGE_KEY);
      const storedList = storedRaw ? JSON.parse(storedRaw) : [];
      await AsyncStorage.setItem(
        CHAT_STORAGE_KEY,
        JSON.stringify([...storedList, localMsg])
      );
    } catch (e) {
      console.log("Failed saving sent message", e);
    }

    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  const renderItem = ({ item }) => {
    const isMine =
      item.sender === myRole ||
      (item.senderId &&
        currentUserId &&
        String(item.senderId) === String(currentUserId));

    return (
      <View
        style={[
          styles.messageWrapper,
          isMine ? styles.myWrapper : styles.otherWrapper,
        ]}
      >
        <View
          style={[
            styles.messageBubble,
            isMine ? styles.myBubble : styles.otherBubble,
          ]}
        >
          <Text style={[styles.messageText, isMine && { color: "#fff" }]}>
            {item.text}
          </Text>
          <Text
            style={[
              styles.timeText,
              isMine && { color: "rgba(255,255,255,0.7)" },
            ]}
          >
            {item.time}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#111" />
        </TouchableOpacity>

        <View style={styles.headerTitleContainer}>
          <Text style={styles.driverName}>
            {params.driver_name || (myRole === "rider" ? "Driver" : "Rider")}
          </Text>
          <View style={styles.statusRow}>
            <View
              style={[
                styles.statusDot,
                { backgroundColor: isConnected ? "#22C55E" : "#EF4444" },
              ]}
            />
            <Text style={styles.onlineText}>
              {isConnected ? "Connected" : "Connecting..."}
            </Text>
          </View>
        </View>
      </View>

      {/* CHAT LIST */}
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.flatListContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            {isConnected ? (
              <Text style={styles.emptyText}>
                Send a message to start chatting.
              </Text>
            ) : (
              <ActivityIndicator size="small" color="#FF8811" />
            )}
          </View>
        }
      />

      {/* INPUT */}
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.inputContainer}>
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder="Type a message..."
            placeholderTextColor="#999"
            style={styles.input}
            multiline
            maxLength={250}
          />
          <TouchableOpacity
            style={[
              styles.sendButton,
              (!message.trim() || !isConnected) && styles.sendButtonDisabled,
            ]}
            onPress={sendMessage}
            disabled={!message.trim() || !isConnected}
          >
            <Ionicons
              name="send"
              size={18}
              color="#fff"
              style={{ marginLeft: 3 }}
            />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAFAFA" },
  header: {
    height: 70,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    backgroundColor: "#FFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F2F2F2",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
  },
  backBtn: { padding: 8, marginLeft: -8 },
  headerTitleContainer: { marginLeft: 10, flex: 1 },
  driverName: { fontSize: 18, fontWeight: "700", color: "#111" },
  statusRow: { flexDirection: "row", alignItems: "center", marginTop: 2 },
  statusDot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
  onlineText: { color: "#666", fontSize: 13, fontWeight: "500" },
  flatListContent: { padding: 15, paddingBottom: 30 },
  emptyContainer: { alignItems: "center", marginTop: 50 },
  emptyText: { color: "#999", fontSize: 14 },
  messageWrapper: { marginBottom: 16, flexDirection: "row" },
  myWrapper: { justifyContent: "flex-end" },
  otherWrapper: { justifyContent: "flex-start" },
  messageBubble: {
    maxWidth: "75%",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    elevation: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  myBubble: { backgroundColor: "#FF8811", borderBottomRightRadius: 4 },
  otherBubble: {
    backgroundColor: "#FFFFFF",
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: "#F0F0F0",
  },
  messageText: { fontSize: 15, color: "#111", lineHeight: 20 },
  timeText: {
    marginTop: 6,
    fontSize: 10,
    color: "#888",
    alignSelf: "flex-end",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: "#F1F1F1",
    backgroundColor: "#FFF",
  },
  input: {
    flex: 1,
    minHeight: 45,
    maxHeight: 100,
    backgroundColor: "#F8F8F8",
    borderRadius: 22,
    paddingHorizontal: 18,
    paddingVertical: 12,
    marginRight: 12,
    fontSize: 15,
    color: "#333",
    borderWidth: 1,
    borderColor: "#EFEFEF",
  },
  sendButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#FF8811",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 1,
  },
  sendButtonDisabled: { backgroundColor: "#FFD1A3" },
});