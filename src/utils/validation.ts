import { KamienMilowy } from "../types";

export const isValidCalendarDate = (dateStr: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
};

export const validateGoalName = (name: string): boolean => {
  const trimmed = name.trim();
  return trimmed.length >= 3 && trimmed.length <= 100;
};

export const calculateProgress = (kamienie: KamienMilowy[]): number => {
  if (kamienie.length === 0) return 0;
  const completedCount = kamienie.filter((k) => k.ukonczony).length;
  return Math.round((completedCount / kamienie.length) * 100);
};
