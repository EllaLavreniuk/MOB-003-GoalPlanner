import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: vi.fn().mockResolvedValue(null),
    setItem: vi.fn().mockResolvedValue(undefined),
    removeItem: vi.fn().mockResolvedValue(undefined),
  },
}));

import { useGoalStore } from "../store";
import { Cel, KamienMilowy } from "../types";
import {
    calculateProgress,
    isValidCalendarDate,
    validateGoalName,
} from "../utils/validation";

const sampleGoal: Cel = {
  id: "goal-1",
  nazwa: "Ukończyć aplikację GoalPlanner",
  termin: "2026-06-30",
  status: "Aktywny",
};

describe("GoalPlanner — walidacja i logika biznesowa", () => {
  beforeEach(() => {
    useGoalStore.setState({
      cele: [],
      kamienie: [],
      hasHydrated: true,
      storageError: null,
    });
  });

  // TEST-01: MOB-003-BR-03 (walidacja daty kalendarzowej i długości nazwy)
  it("odrzuca niepoprawne daty kalendarzowe i zbyt krótkie nazwy, a akceptuje poprawne dane", () => {
    expect(isValidCalendarDate("2026-02-30")).toBe(false);
    expect(isValidCalendarDate("2026-13-01")).toBe(false);
    expect(isValidCalendarDate("30-06-2026")).toBe(false);
    expect(isValidCalendarDate("")).toBe(false);
    expect(isValidCalendarDate("2026-06-15")).toBe(true);

    expect(validateGoalName("")).toBe(false);
    expect(validateGoalName("Ab")).toBe(false);
    expect(validateGoalName("   ")).toBe(false);
    expect(validateGoalName("A".repeat(101))).toBe(false);
    expect(validateGoalName("Nauka TypeScript")).toBe(true);
  });

  // TEST-02: CRUD (Create & Update) + ochrona terminu przy updateCel
  it("dodaje cel przez addCel, aktualizuje go przez updateCel i blokuje skrócenie terminu poniżej kamienia", () => {
    const store = useGoalStore.getState();
    store.addCel(sampleGoal);

    expect(useGoalStore.getState().cele).toHaveLength(1);
    expect(useGoalStore.getState().cele[0].nazwa).toBe(sampleGoal.nazwa);

    const okUpdate = useGoalStore.getState().updateCel({
      ...sampleGoal,
      nazwa: "Ukończyć projekt semestralny",
      status: "Zakończony",
    });
    expect(okUpdate.ok).toBe(true);
    expect(useGoalStore.getState().cele[0].id).toBe(sampleGoal.id);
    expect(useGoalStore.getState().cele[0].nazwa).toBe(
      "Ukończyć projekt semestralny",
    );

    // Dodajemy kamień z datą 2026-06-20 i próbujemy skrócić cel do 2026-06-10
    useGoalStore.getState().addKamien({
      id: "m-1",
      parentId: sampleGoal.id,
      nazwa: "Napisać testy",
      termin: "2026-06-20",
      ukonczony: false,
    });

    const invalidUpdate = useGoalStore.getState().updateCel({
      ...sampleGoal,
      termin: "2026-06-10",
    });
    expect(invalidUpdate.ok).toBe(false);
    expect(invalidUpdate.error).toContain("Błąd reguły biznesowej");
  });

  // TEST-03: Reguła indywidualna MOB-003-BR-01 (test negatywny i pozytywny)
  it("egzekwuje spójność terminów celu i kamienia milowego (MOB-003-BR-01)", () => {
    useGoalStore.getState().addCel(sampleGoal);

    // Przypadek negatywny: termin kamienia > termin celu
    const lateMilestone: KamienMilowy = {
      id: "m-late",
      parentId: sampleGoal.id,
      nazwa: "Spóźniony etap",
      termin: "2026-07-15",
      ukonczony: false,
    };
    const rejected = useGoalStore.getState().addKamien(lateMilestone);
    expect(rejected.ok).toBe(false);
    expect(rejected.error).toContain("nie może być późniejszy");
    expect(useGoalStore.getState().kamienie).toHaveLength(0);

    // Przypadek pozytywny: termin kamienia <= termin celu
    const validMilestone: KamienMilowy = {
      id: "m-ok",
      parentId: sampleGoal.id,
      nazwa: "Konfiguracja CI",
      termin: "2026-06-25",
      ukonczony: false,
    };
    const accepted = useGoalStore.getState().addKamien(validMilestone);
    expect(accepted.ok).toBe(true);
    expect(useGoalStore.getState().kamienie).toHaveLength(1);
  });

  // TEST-04: Reguła MOB-003-BR-04 + CRUD (Delete) — polityka Restrict i relacja parentId
  it("blokuje osierocony kamień i usunięcie celu z kamieniami, a pozwala usunąć cel bez powiązań (MOB-003-BR-04)", () => {
    // Próba dodania kamienia do nieistniejącego celu
    const orphanResult = useGoalStore.getState().addKamien({
      id: "m-orphan",
      parentId: "nieistniejacy-cel",
      nazwa: "Sierota",
      termin: "2026-06-01",
      ukonczony: false,
    });
    expect(orphanResult.ok).toBe(false);

    // Cel z kamieniem — usunięcie zablokowane (Restrict)
    useGoalStore.getState().addCel(sampleGoal);
    useGoalStore.getState().addKamien({
      id: "m-linked",
      parentId: sampleGoal.id,
      nazwa: "Wdrożenie testów",
      termin: "2026-06-20",
      ukonczony: false,
    });

    const blockedDelete = useGoalStore.getState().deleteCel(sampleGoal.id);
    expect(blockedDelete.ok).toBe(false);
    expect(blockedDelete.error).toContain("Nie można usunąć celu");
    expect(useGoalStore.getState().cele).toHaveLength(1);

    // Po usunięciu kamienia usunięcie celu przechodzi
    useGoalStore.getState().deleteKamien("m-linked");
    const allowedDelete = useGoalStore.getState().deleteCel(sampleGoal.id);
    expect(allowedDelete.ok).toBe(true);
    expect(useGoalStore.getState().cele).toHaveLength(0);
  });

  // TEST-05: CRUD kamienia milowego (toggleKamien, deleteKamien) + MOB-003-BR-02 (procent ukończenia)
  it("przełącza status kamienia milowego, usuwa go i poprawnie wylicza procent postępu (MOB-003-BR-02)", () => {
    useGoalStore.getState().addCel(sampleGoal);
    useGoalStore.getState().addKamien({
      id: "m-1",
      parentId: sampleGoal.id,
      nazwa: "Etap 1",
      termin: "2026-06-10",
      ukonczony: false,
    });
    useGoalStore.getState().addKamien({
      id: "m-2",
      parentId: sampleGoal.id,
      nazwa: "Etap 2",
      termin: "2026-06-20",
      ukonczony: false,
    });

    expect(calculateProgress(useGoalStore.getState().kamienie)).toBe(0);

    useGoalStore.getState().toggleKamien("m-1");
    expect(useGoalStore.getState().kamienie[0].ukonczony).toBe(true);
    expect(calculateProgress(useGoalStore.getState().kamienie)).toBe(50);

    useGoalStore.getState().toggleKamien("m-2");
    expect(calculateProgress(useGoalStore.getState().kamienie)).toBe(100);

    useGoalStore.getState().deleteKamien("m-2");
    expect(useGoalStore.getState().kamienie).toHaveLength(1);
    expect(calculateProgress([])).toBe(0);
  });
});
