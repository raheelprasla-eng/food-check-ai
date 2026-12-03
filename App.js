import React, { useState } from "react";
import {
  SafeAreaView, View, Text, StyleSheet, TouchableOpacity, Image,
  ScrollView, ActivityIndicator, Alert, StatusBar
} from "react-native";
import * as ImagePicker from "expo-image-picker";

const API_URL = process.env.EXPO_PUBLIC_API_URL || "http://localhost:4000";

const palette = {
  green: "#176B45", pale: "#EAF5EE", ink: "#17352A",
  muted: "#64756D", line: "#DCE8E0", white: "#FFFFFF"
};

export default function App() {
  const [image, setImage] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  async function chooseImage(camera = false) {
    const permission = camera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert("Permission needed", camera
        ? "Allow camera access to scan a food label."
        : "Allow photo access to choose a food label.");
      return;
    }

    const options = {
      mediaTypes: ["images"], allowsEditing: false, quality: 0.85,
      base64: false
    };
    const picked = camera
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);

    if (!picked.canceled && picked.assets?.[0]) {
      setImage(picked.assets[0]);
      setResult(null);
    }
  }

  async function analyze() {
    if (!image) return;
    setLoading(true);
    setResult(null);
    try {
      const form = new FormData();
      form.append("labelImage", {
        uri: image.uri,
        name: image.fileName || "food-label.jpg",
        type: image.mimeType || "image/jpeg"
      });
      const response = await fetch(`${API_URL}/api/analyze`, {
        method: "POST", body: form
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Analysis failed");
      setResult(data);
    } catch (e) {
      Alert.alert("Could not analyze", `${e.message}\n\nCheck your internet connection and API server address.`);
    } finally {
      setLoading(false);
    }
  }

  const scoreColor = result?.category === "VERY GOOD" ? "#168447"
    : result?.category === "GOOD" ? "#B77913" : "#C43D3D";

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <View style={styles.logo}><Text style={styles.logoIcon}>✓</Text></View>
          <View>
            <Text style={styles.brand}>FoodCheck</Text>
            <Text style={styles.tagline}>Know what's inside your food.</Text>
          </View>
        </View>

        <View style={styles.hero}>
          <Text style={styles.eyebrow}>AI FOOD LABEL SCANNER</Text>
          <Text style={styles.title}>Make informed food choices.</Text>
          <Text style={styles.sub}>Scan the nutrition facts and ingredients panel on a packaged food.</Text>
          <View style={styles.steps}>
            <Text style={styles.step}>1  Photograph label</Text>
            <Text style={styles.step}>2  AI reads details</Text>
            <Text style={styles.step}>3  Get your rating</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Scan a food label</Text>
        <View style={styles.actions}>
          <TouchableOpacity style={styles.primaryButton} onPress={() => chooseImage(true)}>
            <Text style={styles.buttonIcon}>▣</Text>
            <Text style={styles.primaryText}>Take photo</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryButton} onPress={() => chooseImage(false)}>
            <Text style={styles.secondaryText}>Choose from photos</Text>
          </TouchableOpacity>
        </View>

        {image && (
          <View style={styles.previewCard}>
            <Image source={{ uri: image.uri }} style={styles.preview} resizeMode="contain" />
            <Text style={styles.muted}>Check that the text is sharp and fully visible.</Text>
            <TouchableOpacity style={styles.primaryButton} onPress={analyze} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>Analyze food</Text>}
            </TouchableOpacity>
          </View>
        )}

        {result && (
          <View style={styles.resultCard}>
            <Text style={styles.sectionTitle}>Your FoodCheck result</Text>
            <View style={[styles.rating, { borderColor: scoreColor }]}>
              <Text style={[styles.category, { color: scoreColor }]}>{result.category}</Text>
              <Text style={[styles.score, { color: scoreColor }]}>{result.score}/100</Text>
              <Text style={styles.muted}>Estimated nutrition score</Text>
            </View>
            <Text style={styles.product}>{result.product_name || "Food product"}</Text>
            <Text style={styles.body}>{result.summary}</Text>
            <Text style={styles.subhead}>Why this rating?</Text>
            {(result.reasons || []).map((x, i) => <Text key={i} style={styles.bullet}>• {x}</Text>)}
            <Text style={styles.subhead}>Nutrition details</Text>
            {(result.nutrition || []).map((x, i) => (
              <View key={i} style={styles.nutrientRow}>
                <Text style={styles.nutrientName}>{x.name}</Text>
                <Text style={styles.nutrientValue}>{x.value || "Not readable"}</Text>
              </View>
            ))}
            <Text style={styles.subhead}>Ingredients detected</Text>
            <Text style={styles.body}>{result.ingredients_text || "Not clearly readable from this image."}</Text>
            {!!result.watch_out && <Text style={styles.warning}>Please note: {result.watch_out}</Text>}
            <Text style={styles.disclaimer}>{result.confidence_note || "This is an estimate based on the visible label."} FoodCheck cannot verify contamination, authenticity, or whether a product is safe to eat. Always check the actual package and official recalls.</Text>
          </View>
        )}

        <View style={styles.footer}>
          <Text style={styles.footerTitle}>FoodCheck is a guide, not a diagnosis.</Text>
          <Text style={styles.muted}>For a better result, photograph both the nutrition panel and the full ingredients list. If either is missing, the app will tell you what it could not read.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F6FAF7" },
  container: { padding: 20, paddingBottom: 40 },
  header: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 22 },
  logo: { width: 46, height: 46, borderRadius: 15, backgroundColor: palette.green, alignItems: "center", justifyContent: "center" },
  logoIcon: { color: "white", fontSize: 30, fontWeight: "800" },
  brand: { color: palette.ink, fontSize: 23, fontWeight: "800" },
  tagline: { color: palette.muted, fontSize: 12, marginTop: 2 },
  hero: { backgroundColor: palette.green, borderRadius: 24, padding: 22, marginBottom: 24 },
  eyebrow: { color: "#C9E8D5", fontWeight: "800", fontSize: 11, letterSpacing: 1.2 },
  title: { color: "white", fontSize: 29, fontWeight: "800", marginTop: 10, lineHeight: 34 },
  sub: { color: "#E1F1E7", fontSize: 14, lineHeight: 21, marginTop: 9 },
  steps: { borderTopWidth: 1, borderTopColor: "#4A8A69", marginTop: 18, paddingTop: 14, gap: 7 },
  step: { color: "white", fontSize: 12, fontWeight: "600" },
  sectionTitle: { color: palette.ink, fontWeight: "800", fontSize: 19, marginBottom: 12 },
  actions: { gap: 10, marginBottom: 18 },
  primaryButton: { backgroundColor: palette.green, borderRadius: 14, padding: 16, alignItems: "center", justifyContent: "center", minHeight: 52, flexDirection: "row", gap: 9 },
  primaryText: { color: "white", fontWeight: "800", fontSize: 15 },
  buttonIcon: { color: "white", fontSize: 18 },
  secondaryButton: { borderWidth: 1, borderColor: palette.line, borderRadius: 14, padding: 15, alignItems: "center", backgroundColor: "white" },
  secondaryText: { color: palette.green, fontWeight: "700" },
  previewCard: { backgroundColor: "white", borderRadius: 18, padding: 14, borderWidth: 1, borderColor: palette.line, gap: 12, marginBottom: 20 },
  preview: { width: "100%", height: 250, backgroundColor: "#F3F6F4", borderRadius: 12 },
  muted: { color: palette.muted, fontSize: 12, lineHeight: 18 },
  resultCard: { backgroundColor: "white", borderRadius: 20, padding: 18, borderWidth: 1, borderColor: palette.line, marginTop: 6 },
  rating: { borderWidth: 2, borderRadius: 16, padding: 16, alignItems: "center", marginBottom: 16, backgroundColor: "#FCFEFC" },
  category: { fontWeight: "900", fontSize: 20, letterSpacing: 0.5 },
  score: { fontWeight: "900", fontSize: 38, marginTop: 2 },
  product: { color: palette.ink, fontWeight: "800", fontSize: 20, marginBottom: 7 },
  body: { color: "#344A3E", fontSize: 14, lineHeight: 21 },
  subhead: { color: palette.ink, fontWeight: "800", fontSize: 15, marginTop: 17, marginBottom: 8 },
  bullet: { color: "#344A3E", fontSize: 14, lineHeight: 21, marginBottom: 5 },
  nutrientRow: { flexDirection: "row", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: "#EEF2EF", paddingVertical: 8 },
  nutrientName: { color: "#52665B", fontSize: 13 },
  nutrientValue: { color: palette.ink, fontSize: 13, fontWeight: "700", maxWidth: "55%", textAlign: "right" },
  warning: { color: "#8B5610", backgroundColor: "#FFF5DF", borderRadius: 10, padding: 11, marginTop: 14, lineHeight: 19 },
  disclaimer: { color: "#75847B", fontSize: 11, lineHeight: 17, marginTop: 16 },
  footer: { marginTop: 24, padding: 15, backgroundColor: palette.pale, borderRadius: 15, gap: 5 },
  footerTitle: { color: palette.green, fontWeight: "800", fontSize: 13 }
});
