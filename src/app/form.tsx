import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  Button,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import uuid from "react-native-uuid";
import { useGoalStore } from "../store";
import { Cel, StatusCelu } from "../types";

const STATUSY: StatusCelu[] = ["Aktywny", "Zakończony", "Anulowany"];

const isValidCalendarDate = (dateStr: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
};

export default function GoalFormScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editId = Array.isArray(id) ? id[0] : id;

  const cele = useGoalStore((state) => state.cele);
  const addCel = useGoalStore((state) => state.addCel);
  const updateCel = useGoalStore((state) => state.updateCel);

  const existingCel = editId ? cele.find((c) => c.id === editId) : undefined;
  const isEditMode = Boolean(existingCel);

  const [nazwa, setNazwa] = useState(existingCel?.nazwa ?? "");
  const [termin, setTermin] = useState(
    existingCel?.termin ?? new Date().toISOString().split("T")[0],
  );
  const [status, setStatus] = useState<StatusCelu>(
    existingCel?.status ?? "Aktywny",
  );
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (existingCel) {
      setNazwa(existingCel.nazwa);
      setTermin(existingCel.termin);
      setStatus(existingCel.status);
    }
  }, [existingCel?.id]);

  const handleSave = () => {
    setErrorMsg("");

    const trimmedName = nazwa.trim();
    if (trimmedName.length < 3 || trimmedName.length > 100) {
      setErrorMsg("Błąd: Nazwa celu musi mieć od 3 do 100 znaków.");
      return;
    }

    if (!isValidCalendarDate(termin)) {
      setErrorMsg(
        "Błąd: Podaj poprawną datę kalendarzową w formacie YYYY-MM-DD.",
      );
      return;
    }

    if (isEditMode && existingCel) {
      const updatedCel: Cel = {
        id: existingCel.id, // Zachowanie oryginalnego ID zapobiega duplikatom
        nazwa: trimmedName,
        termin,
        status,
      };

      const result = updateCel(updatedCel);
      if (!result.ok) {
        setErrorMsg(result.error ?? "Nie udało się zaktualizować celu.");
        return;
      }

      router.replace(`/details/${existingCel.id}`);
      return;
    }

    const nowyCel: Cel = {
      id: uuid.v4() as string,
      nazwa: trimmedName,
      termin,
      status: "Aktywny",
    };

    addCel(nowyCel);
    router.replace("/");
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        {isEditMode ? "Edycja Celu" : "Nowy Cel"}
      </Text>

      {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

      <Text style={styles.label}>Nazwa celu:</Text>
      <TextInput
        placeholder="Wpisz nazwę celu..."
        value={nazwa}
        onChangeText={setNazwa}
        style={styles.input}
      />

      <Text style={styles.label}>Termin (YYYY-MM-DD):</Text>
      <TextInput
        placeholder="np. 2026-12-31"
        value={termin}
        onChangeText={setTermin}
        style={styles.input}
      />

      {isEditMode ? (
        <View style={styles.statusSection}>
          <Text style={styles.label}>Status celu:</Text>
          <View style={styles.statusRow}>
            {STATUSY.map((item) => (
              <TouchableOpacity
                key={item}
                onPress={() => setStatus(item)}
                style={[
                  styles.statusChip,
                  status === item && styles.statusChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.statusChipText,
                    status === item && styles.statusChipTextActive,
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ) : null}

      <Button
        title={isEditMode ? "Zapisz zmiany" : "Zapisz"}
        onPress={handleSave}
        color="green"
      />
      <View style={{ marginTop: 10 }}>
        <Button
          title="Anuluj"
          color="red"
          onPress={() =>
            isEditMode && existingCel
              ? router.replace(`/details/${existingCel.id}`)
              : router.replace("/")
          }
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: "#fff" },
  title: { fontSize: 24, fontWeight: "bold", marginBottom: 10 },
  errorText: {
    color: "red",
    marginBottom: 15,
    fontSize: 15,
    fontWeight: "bold",
  },
  label: { fontSize: 16, marginBottom: 5, fontWeight: "600" },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 10,
    borderRadius: 5,
    marginBottom: 15,
  },
  statusSection: { marginBottom: 20 },
  statusRow: { flexDirection: "row", gap: 8, marginTop: 4 },
  statusChip: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: "#f9f9f9",
  },
  statusChipActive: {
    borderColor: "#2e7d32",
    backgroundColor: "#2e7d32",
  },
  statusChipText: { color: "#333", fontWeight: "500" },
  statusChipTextActive: { color: "#fff", fontWeight: "bold" },
});
