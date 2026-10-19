import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Alert, Animated, Text, StyleSheet, AccessibilityInfo } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SymbolView } from "expo-symbols";
import { c } from "@/lib/theme";

/* ------------------------------------------------------------------ toast */

type Tone = "success" | "error";
interface ToastMsg { id: number; text: string; tone: Tone }

const ToastCtx = createContext<(text: string, tone?: Tone) => void>(() => {});

/** Brief confirmation near the bottom of the screen ("Job booked"). */
export function useToast() {
  return useContext(ToastCtx);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [msg, setMsg] = useState<ToastMsg | null>(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();

  const show = useCallback((text: string, tone: Tone = "success") => {
    if (timer.current) clearTimeout(timer.current);
    setMsg({ id: Date.now(), text, tone });
    AccessibilityInfo.announceForAccessibility(text);
  }, []);

  useEffect(() => {
    if (!msg) return;
    opacity.setValue(0);
    Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    timer.current = setTimeout(() => {
      Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => setMsg(null));
    }, 2400);
  }, [msg, opacity]);

  return (
    <ToastCtx.Provider value={show}>
      {children}
      {msg ? (
        <Animated.View
          pointerEvents="none"
          accessibilityLiveRegion="polite"
          style={[st.toast, { bottom: insets.bottom + 72, opacity }]}
        >
          <SymbolView
            name={msg.tone === "success"
              ? { ios: "checkmark.circle.fill", android: "check_circle", web: "check_circle" }
              : { ios: "exclamationmark.triangle.fill", android: "error", web: "error" }}
            tintColor={msg.tone === "success" ? "#6EE7B7" : "#FCA5A5"}
            size={18}
          />
          <Text style={st.toastText} numberOfLines={2}>{msg.text}</Text>
        </Animated.View>
      ) : null}
    </ToastCtx.Provider>
  );
}

/* ---------------------------------------------------------------- confirm */

/**
 * Ask before something that can't be undone or that changes money/state.
 * Resolves true when the user confirms.
 */
export function confirm(opts: {
  title: string;
  message?: string;
  confirmLabel: string;
  destructive?: boolean;
}): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      opts.title,
      opts.message,
      [
        { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
        { text: opts.confirmLabel, style: opts.destructive ? "destructive" : "default", onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

/** Show a failure the user needs to know about (save failed, upload failed). */
export function showError(title: string, message: string) {
  Alert.alert(title, message);
}

const st = StyleSheet.create({
  toast: {
    position: "absolute", left: 16, right: 16, flexDirection: "row", alignItems: "center", gap: 10,
    backgroundColor: c.ink, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14,
    shadowColor: "#000", shadowOpacity: 0.18, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 6,
  },
  toastText: { flex: 1, color: c.white, fontSize: 15, fontWeight: "600" },
});
