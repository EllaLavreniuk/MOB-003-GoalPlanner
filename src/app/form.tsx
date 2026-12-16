import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Button, Text, TextInput, TouchableOpacity, View } from "react-native";
import uuid from "react-native-uuid";
import { useGoalStore } from "../store";
import { formStyles as styles } from "../styles";
import { Cel, StatusCelu } from "../types";
import { isValidCalendarDate, validateGoalName } from "../utils/validation";

const STATUSY: StatusCelu[] = ["Aktywny", "Zakończony", "Anulowany"];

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
    if (!validateGoalName(nazwa)) {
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

      {errorMsg ? (
        <Text
          style={styles.errorText}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          {errorMsg}
        </Text>
      ) : null}

      <Text style={styles.label}>Nazwa celu:</Text>
      <TextInput
        placeholder="Wpisz nazwę celu..."
        accessibilityLabel="Nazwa celu"
        value={nazwa}
        onChangeText={setNazwa}
        style={styles.input}
      />

      <Text style={styles.label}>Termin (YYYY-MM-DD):</Text>
      <TextInput
        placeholder="np. 2026-12-31"
        accessibilityLabel="Termin celu w formacie RRRR-MM-DD"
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
                accessibilityRole="button"
                accessibilityState={{ selected: status === item }}
                accessibilityLabel={`Status celu: ${item}`}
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
