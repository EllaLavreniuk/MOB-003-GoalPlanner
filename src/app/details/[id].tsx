import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  Button,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import uuid from "react-native-uuid";
import { useGoalStore } from "../../store";
import { detailsStyles as styles } from "../../styles";
import { calculateProgress, isValidCalendarDate } from "../../utils/validation";

export default function GoalDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const goalId = Array.isArray(id) ? id[0] : id;
  const router = useRouter();

  const cel = useGoalStore((state) => state.cele.find((c) => c.id === goalId));
  const allKamienie = useGoalStore((state) => state.kamienie);
  const deleteCel = useGoalStore((state) => state.deleteCel);
  const addKamien = useGoalStore((state) => state.addKamien);
  const toggleKamien = useGoalStore((state) => state.toggleKamien);
  const deleteKamien = useGoalStore((state) => state.deleteKamien);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const [milestoneName, setMilestoneName] = useState("");
  const [milestoneDate, setMilestoneDate] = useState(
    cel?.termin ?? new Date().toISOString().split("T")[0],
  );
  const [milestoneError, setMilestoneError] = useState("");

  if (!cel) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Nie znaleziono celu!</Text>
        <Button title="Wróć do listy" onPress={() => router.replace("/")} />
      </View>
    );
  }

  const powiazaneKamienie = allKamienie.filter((k) => k.parentId === cel.id);
  const ukonczoneCount = powiazaneKamienie.filter((k) => k.ukonczony).length;
  const postep = calculateProgress(powiazaneKamienie);

  const handleConfirmDelete = () => {
    setDeleteError("");
    const result = deleteCel(cel.id);
    if (!result.ok) {
      setDeleteError(result.error ?? "Nie udało się usunąć celu.");
      setConfirmDelete(false);
      return;
    }
    router.replace("/");
  };

  const handleAddMilestone = () => {
    setMilestoneError("");
    if (!milestoneName.trim()) {
      setMilestoneError("Nazwa kamienia milowego nie może być pusta.");
      return;
    }
    if (!isValidCalendarDate(milestoneDate)) {
      setMilestoneError("Podaj poprawną datę w formacie YYYY-MM-DD.");
      return;
    }

    const result = addKamien({
      id: uuid.v4() as string,
      parentId: cel.id,
      nazwa: milestoneName.trim(),
      termin: milestoneDate,
      ukonczony: false,
    });

    if (!result.ok) {
      setMilestoneError(result.error ?? "Nie udało się dodać kamienia.");
      return;
    }

    setMilestoneName("");
    setDeleteError("");
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Szczegóły: {cel.nazwa}</Text>
      <Text style={styles.info}>Termin: {cel.termin}</Text>
      <Text style={styles.info}>Status: {cel.status}</Text>
      <Text style={styles.info}>
        Postęp: {postep}% ({ukonczoneCount}/{powiazaneKamienie.length})
      </Text>

      {deleteError ? (
        <Text
          style={styles.errorText}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          {deleteError}
        </Text>
      ) : null}

      <View style={styles.actionsRow}>
        <View style={styles.actionBtn}>
          <Button
            title="Edytuj cel"
            onPress={() => router.push(`/form?id=${cel.id}`)}
          />
        </View>
        <View style={styles.actionBtn}>
          <Button
            title="Usuń cel"
            color="red"
            onPress={() => {
              setDeleteError("");
              setConfirmDelete(true);
            }}
          />
        </View>
      </View>

      {confirmDelete ? (
        <View style={styles.confirmBox}>
          <Text style={styles.confirmText}>
            Czy na pewno chcesz usunąć cel „{cel.nazwa}”?
          </Text>
          <View style={styles.actionsRow}>
            <View style={styles.actionBtn}>
              <Button
                title="Potwierdź usunięcie"
                color="red"
                onPress={handleConfirmDelete}
              />
            </View>
            <View style={styles.actionBtn}>
              <Button
                title="Anuluj"
                color="gray"
                onPress={() => setConfirmDelete(false)}
              />
            </View>
          </View>
        </View>
      ) : null}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Kamienie milowe</Text>

        {milestoneError ? (
          <Text
            style={styles.errorText}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
          >
            {milestoneError}
          </Text>
        ) : null}

        <Text style={{ fontWeight: "600", marginBottom: 4 }}>
          Nazwa kamienia milowego:
        </Text>
        <TextInput
          placeholder="Nazwa kamienia milowego..."
          accessibilityLabel="Nazwa kamienia milowego"
          value={milestoneName}
          onChangeText={setMilestoneName}
          style={styles.input}
        />

        <Text style={{ fontWeight: "600", marginBottom: 4 }}>
          Termin kamienia (YYYY-MM-DD):
        </Text>
        <TextInput
          placeholder="Termin (YYYY-MM-DD)"
          accessibilityLabel="Termin kamienia milowego w formacie RRRR-MM-DD"
          value={milestoneDate}
          onChangeText={setMilestoneDate}
          style={styles.input}
        />

        <Button
          title="Dodaj kamień milowy"
          color="green"
          onPress={handleAddMilestone}
        />

        {powiazaneKamienie.length === 0 ? (
          <Text style={styles.emptyText}>
            Brak przypisanych kamieni milowych.
          </Text>
        ) : (
          powiazaneKamienie.map((item) => (
            <View key={item.id} style={styles.milestoneCard}>
              <TouchableOpacity
                style={styles.milestoneInfo}
                onPress={() => toggleKamien(item.id)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: item.ukonczony }}
                accessibilityLabel={`${item.nazwa}, termin ${item.termin}`}
              >
                <Text
                  style={[
                    styles.milestoneName,
                    item.ukonczony && styles.milestoneDone,
                  ]}
                >
                  {item.ukonczony ? "☑ " : "☐ "}
                  {item.nazwa}
                </Text>
                <Text style={styles.milestoneDate}>Termin: {item.termin}</Text>
              </TouchableOpacity>
              <Button
                title="Usuń"
                color="red"
                onPress={() => {
                  deleteKamien(item.id);
                  setDeleteError("");
                }}
              />
            </View>
          ))
        )}
      </View>

      <View style={{ marginTop: 20, marginBottom: 40 }}>
        <Button title="Wróć do listy" onPress={() => router.replace("/")} />
      </View>
    </ScrollView>
  );
}
