import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist, StateStorage } from "zustand/middleware";
import { Cel, KamienMilowy } from "../types";

export interface ActionResult {
  ok: boolean;
  error?: string;
}

interface GoalState {
  cele: Cel[];
  kamienie: KamienMilowy[];
  hasHydrated: boolean;
  storageError: string | null;
  setHasHydrated: (value: boolean) => void;
  setStorageError: (error: string | null) => void;
  addCel: (cel: Cel) => void;
  updateCel: (updatedCel: Cel) => ActionResult;
  deleteCel: (id: string) => ActionResult;
  addKamien: (kamien: KamienMilowy) => ActionResult;
  toggleKamien: (id: string) => void;
  deleteKamien: (id: string) => void;
}

// Bezpieczny wrapper na AsyncStorage z obsługą błędów odczytu i zapisu
const safeAsyncStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    try {
      return await AsyncStorage.getItem(name);
    } catch {
      throw new Error("Nie udało się odczytać danych z pamięci urządzenia.");
    }
  },
  setItem: async (name: string, value: string): Promise<void> => {
    try {
      await AsyncStorage.setItem(name, value);
      if (useGoalStore.getState().storageError) {
        useGoalStore.getState().setStorageError(null);
      }
    } catch {
      useGoalStore
        .getState()
        .setStorageError(
          "Błąd zapisu do pamięci urządzenia. Ostatnie zmiany mogą nie zostać zachowane po zamknięciu aplikacji.",
        );
    }
  },
  removeItem: async (name: string): Promise<void> => {
    try {
      await AsyncStorage.removeItem(name);
    } catch {
      useGoalStore
        .getState()
        .setStorageError("Błąd podczas usuwania danych z pamięci urządzenia.");
    }
  },
};

export const useGoalStore = create<GoalState>()(
  persist(
    (set, get) => ({
      cele: [],
      kamienie: [],
      hasHydrated: false,
      storageError: null,

      setHasHydrated: (value) => set({ hasHydrated: value }),
      setStorageError: (error) => set({ storageError: error }),

      addCel: (cel) =>
        set((state) => ({
          cele: [...state.cele, cel],
        })),

      updateCel: (updatedCel) => {
        const { cele, kamienie } = get();
        const exists = cele.some((c) => c.id === updatedCel.id);
        if (!exists) {
          return { ok: false, error: "Nie znaleziono celu do aktualizacji." };
        }

        const conflictingMilestone = kamienie.find(
          (k) => k.parentId === updatedCel.id && k.termin > updatedCel.termin,
        );
        if (conflictingMilestone) {
          return {
            ok: false,
            error: `Błąd reguły biznesowej: Kamień milowy „${conflictingMilestone.nazwa}” ma późniejszy termin (${conflictingMilestone.termin}).`,
          };
        }

        set((state) => ({
          cele: state.cele.map((c) =>
            c.id === updatedCel.id ? updatedCel : c,
          ),
        }));
        return { ok: true };
      },

      deleteCel: (id) => {
        const { kamienie } = get();
        const hasMilestones = kamienie.some((k) => k.parentId === id);
        if (hasMilestones) {
          return {
            ok: false,
            error:
              "Nie można usunąć celu, który posiada przypisane kamienie milowe. Usuń je najpierw.",
          };
        }

        set((state) => ({
          cele: state.cele.filter((c) => c.id !== id),
        }));
        return { ok: true };
      },

      addKamien: (kamien) => {
        const { cele } = get();
        const parentGoal = cele.find((c) => c.id === kamien.parentId);
        if (!parentGoal) {
          return { ok: false, error: "Nie znaleziono nadrzędnego celu." };
        }

        // if (kamien.termin > parentGoal.termin) {
        //   return {
        //     ok: false,
        //     error: `Termin kamienia milowego (${kamien.termin}) nie może być późniejszy niż termin celu (${parentGoal.termin}).`,
        //   };
        // }

        set((state) => ({
          kamienie: [...state.kamienie, kamien],
        }));
        return { ok: true };
      },

      toggleKamien: (id) =>
        set((state) => ({
          kamienie: state.kamienie.map((k) =>
            k.id === id ? { ...k, ukonczony: !k.ukonczony } : k,
          ),
        })),

      deleteKamien: (id) =>
        set((state) => ({
          kamienie: state.kamienie.filter((k) => k.id !== id),
        })),
    }),
    {
      name: "goal-planner-storage",
      storage: createJSONStorage(() => safeAsyncStorage),
      // Zapisujemy wyłącznie dane domenowe, bez tymczasowych flag UI
      partialize: (state) => ({
        cele: state.cele,
        kamienie: state.kamienie,
      }),
      onRehydrateStorage: () => (state, error) => {
        if (error) {
          state?.setStorageError(
            "Nie udało się wczytać zapisanych danych z pamięci urządzenia.",
          );
        }
        state?.setHasHydrated(true);
      },
    },
  ),
);
