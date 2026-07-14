import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation, useRouter } from "expo-router";
import * as SecureStore from 'expo-secure-store';
import React, { useEffect } from "react";
import { Image, StyleSheet, View } from "react-native";
import MyStatusBar from "../components/myStatusBar";
import { Colors, Sizes } from "../constants/styles";

const SplashScreen = () => {

  const navigation = useNavigation();
  const router = useRouter();

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const token = await SecureStore.getItemAsync('userToken');
        if (token) {
          const userDataRaw = await AsyncStorage.getItem('userData');
          if (userDataRaw) {
            const userData = JSON.parse(userDataRaw);
            if (active) {
              router.replace(
                userData?.is_driver === true
                  ? "/(driverTabs)/home/homeScreen"
                  : "/(tabs)/home/homeScreen"
              );
              return;
            }
          }
        }
      } catch (e) {
        console.log("Auto-login check failed:", e);
      }
      if (active) {
        navigation.push("onboarding/onboardingScreen");
      }
    }, 2000);
    return () => {
      active = false;
      clearTimeout(timer);
    }
  }, [])

  return (
    <View style={{ flex: 1, backgroundColor: Colors.primaryColor }}>
      <MyStatusBar />
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        {appIcon()}
      </View>
    </View>
  );

  function appIcon() {
    return (
      <View style={{ margin: Sizes.fixPadding * 2.0, alignItems: "center" }}>
        <Image
          source={require("../assets/images/FIKA_ppLogo.jpeg")}
          style={styles.appIcon}
        />
        {/* <Text style={{ ...Fonts.whiteColor28SemiBold }}>Fika</Text> */}
      </View>
    );
  }
};

export default SplashScreen;

const styles = StyleSheet.create({
  appIcon: {
    // height: 100.0,
    // width: screenWidth / 2.0,
    resizeMode: "contain",
    marginVertical: -Sizes.fixPadding,
    tintColor: Colors.whiteColor,
  },
});
