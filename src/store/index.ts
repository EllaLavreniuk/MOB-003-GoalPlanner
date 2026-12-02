import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { Cel, KamienMilowy } from "../types";

export interface ActionResult {
  ok: boolean;
  error?: string;
}

interface GoalState {
  cele: Cel[];
  kamienie: KamienMilowy[];
  addCel: (cel: Cel) => void;
  updateCel: (updatedCel: Cel) => ActionResult;
  deleteCel: (id: string) => ActionResult;
  addKamien: (kamien: KamienMilowy) => ActionResult;
  toggleKamien: (id: string) => void;
  deleteKamien: (id: string) => void;
}

export const useGoalStore = create<GoalState>()(
  persist(
    (set, get) => ({
      cele: [],
      kamienie: [],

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

        // sprawdzenie, czy termin celu nie jest wcześniejszy niż termin jego kamieni milowych
        const conflictingMilestone = kamienie.find(
          (k) => k.parentId === updatedCel.id && k.termin > updatedCel.termin,
        );
        if (conflictingMilestone) {
          return {
            ok: false,
            error: `Termin kamienia milowego (${conflictingMilestone.termin}) nie może być późniejszy niż termin celu (${updatedCel.termin}).`,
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
        // blokada usunięcia celu z powiązanymi kamieniami milowymi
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

        // termin kamienia milowego <= termin celu
        if (kamien.termin > parentGoal.termin) {
          return {
            ok: false,
            error: `Termin kamienia milowego (${kamien.termin}) nie może być późniejszy niż termin celu (${parentGoal.termin}).`,
          };
        }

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
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
