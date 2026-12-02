import { useRouter } from "expo-router";
import { ActivityIndicator, Button, FlatList, Text, View } from "react-native";
import { useGoalStore } from "../store";
import { listStyles as styles } from "../styles";

export default function GoalListScreen() {
  const router = useRouter();
  const cele = useGoalStore((state) => state.cele);
  const hasHydrated = useGoalStore((state) => state.hasHydrated);
  const storageError = useGoalStore((state) => state.storageError);
  const setStorageError = useGoalStore((state) => state.setStorageError);

  if (!hasHydrated) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#2e7d32" />
        <Text style={styles.loadingText}>Ładowanie zapisanych celów...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Button title="Dodaj nowy cel" onPress={() => router.push("/form")} />

      {storageError ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{storageError}</Text>
          <View style={styles.errorButton}>
            <Button
              title="Ponów odczyt"
              color="#b71c1c"
              onPress={() => {
                setStorageError(null);
                useGoalStore.persist.rehydrate();
              }}
            />
          </View>
        </View>
      ) : null}

      <FlatList
        style={styles.list}
        data={cele}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.goalName}>{item.nazwa}</Text>
            <Text style={styles.goalInfo}>Status: {item.status}</Text>
            <View style={styles.buttonContainer}>
              <Button
                title="Szczegóły"
                onPress={() => router.push(`/details/${item.id}`)}
              />
            </View>
          </View>
        )}
        ListEmptyComponent={
          storageError ? undefined : (
            <Text style={styles.emptyText}>Brak celów. Dodaj pierwszy!</Text>
          )
        }
      />
    </View>
  );
}
