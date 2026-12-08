import "react-native-url-polyfill/auto";
import { useEffect, useState } from "react";
import {
  Button,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
} from "react-native";
import { createClient } from "@supabase/supabase-js";
import { plannerClient, type Models } from "@aisle/api-client";
import tokens from "@aisle/design-tokens";

const base = process.env.EXPO_PUBLIC_API_URL || "http://127.0.0.1:8000";
const url = process.env.EXPO_PUBLIC_SUPABASE_URL,
  key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const auth =
  url && key
    ? createClient(url, key, {
        auth: { persistSession: false, detectSessionInUrl: false },
      })
    : null;
export default function App() {
  const [health, setHealth] = useState("Connecting…"),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState("");
  const [message, setMessage] = useState(""),
    [rows, setRows] = useState<Models["Wedding"][]>([]),
    [busy, setBusy] = useState(false);
  async function check() {
    try {
      const r = await plannerClient(base).GET("/health");
      setHealth(r.data ? "Online · " + r.data.provider : "API unavailable");
    } catch {
      setHealth("Connection failed. Check the API URL.");
    }
  }
  useEffect(() => {
    void check();
  }, []);
  async function open() {
    setBusy(true);
    setRows([]);
    setMessage("");
    try {
      if (!auth) throw Error("Configure the public Supabase URL and key.");
      const { data, error } = await auth.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      const r = await plannerClient(base, data.session.access_token).GET(
        "/weddings",
      );
      if (!r.data) throw Error("Could not load weddings.");
      setRows(r.data);
      setPassword("");
      setMessage(
        r.data.length
          ? "Your weddings"
          : "No weddings yet. Create one on the web.",
      );
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Connection failed.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <SafeAreaView style={s.page}>
      <ScrollView
        contentContainerStyle={s.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={s.brand}>AI Wedding Planner</Text>
        <Text style={s.title}>Your planning desk.</Text>
        <Text accessibilityLiveRegion="polite">{health}</Text>
        <Button title="Check connection" onPress={check} />
        <Text>Email address</Text>
        <TextInput
          accessibilityLabel="Email address"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          style={s.input}
        />
        <Text>Password</Text>
        <TextInput
          accessibilityLabel="Password"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          style={s.input}
        />
        <Button
          title={busy ? "Opening…" : "Open my weddings"}
          disabled={busy}
          onPress={open}
        />
        <Text accessibilityLiveRegion="polite">{message}</Text>
        {rows.map((w) => (
          <Text key={w.id} style={s.wedding}>
            {w.name}
          </Text>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: tokens.paper },
  content: { padding: tokens.gutter, gap: 12 },
  brand: { color: tokens.forest, fontSize: 22 },
  title: { fontSize: 36, color: tokens.ink },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: tokens.line,
    borderRadius: 5,
    paddingHorizontal: 10,
  },
  wedding: { fontSize: 21, color: tokens.forest },
});
