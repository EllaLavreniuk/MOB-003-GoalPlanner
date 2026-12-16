# Laboratorium 4 – Sprawozdanie projektowe

**Przedmiot:** Budowa aplikacji mobilnych z użyciem technologii frontendowych  
**Student / identyfikator:** Lavreniuk Ella  
**Projekt biznesowy:** OB-MOB-MOB-003 – GoalPlanner  
**Framework:** React Native
**Data zajęć:** 2026-12-03  
**Repozytorium:** (https://github.com/EllaLavreniuk/MOB-003-GoalPlanner.git)  
**Commit / tag odpowiadający oddaniu:** [hash / tag]

> Wypełnij na podstawie własnych działań. Odpowiedzi powinny zawierać dowody (pliki, commity, PR, wyniki uruchomienia), nie same deklaracje.

## Zasady opracowania

1. Odpowiedz samodzielnie, korzystając z materiałów udostępnionych na Moodle oraz dodatkowych źródeł technicznych (np. oficjalnej dokumentacji).
2. Nie ograniczaj odpowiedzi do definicji. Wyjaśniaj własnymi słowami, uzasadniaj wnioski i podawaj przykłady.
3. W zadaniach odnoszących się do projektu użyj **własnego, przydzielonego tematu aplikacji**.
4. Podaj źródła wykorzystane do opracowania odpowiedzi. Sam link bez wskazania, do czego został wykorzystany, nie wystarcza

## T1. Audyt jakości i plan testów

### 1. Krytyczne funkcje i reguły biznesowe projektu (`GoalPlanner`)

1. **Walidacja danych wejściowych (`MOB-003-BR-03`):** nazwa celu musi mieć od 3 do 100 znaków (`validateGoalName`), nazwa kamienia milowego nie może być pusta, a termin musi być poprawną datą kalendarzową `YYYY-MM-DD` (`isValidCalendarDate` odrzuca m.in. `2026-02-30`).
2. **Spójność terminów między celem a kamieniami milowymi (`MOB-003-BR-01`):** termin kamienia milowego nie może być późniejszy niż termin celu — weryfikowane w `useGoalStore` zarówno przy dodawaniu kamienia (`addKamien`), jak i przy skracaniu terminu celu (`updateCel`).
3. **Integralność referencyjna i polityka `Restrict` (`MOB-003-BR-04`):** `addKamien` blokuje zapis kamienia bez istniejącego `parentId`, a `deleteCel` blokuje usunięcie celu posiadającego przypisane kamienie milowe.
4. **Obliczanie postępu i trwałość danych (`MOB-003-BR-02`, `MOB-003-FR-11`):** poprawne wyliczanie procentu ukończonych kamieni milowych (`calculateProgress`) oraz bezpieczny zapis/odczyt stanu w `AsyncStorage` poprzez `safeAsyncStorage` i middleware `persist`.

### 2. Zidentyfikowane potencjalne defekty i ich skutki

1. **Akceptacja niepoprawnych dat lub zbyt krótkich/pustych nazw:** zapis fikcyjnej daty (np. `2026-02-30`) lub pustego tytułu psuje czytelność listy, porównywanie terminów i raportowanie postępu.
2. **Naruszenie spójności terminów (`MOB-003-BR-01`):** błąd w porównaniu `kamien.termin > parentGoal.termin` (w `addKamien` lub `updateCel`) dopuszcza sprzeczny harmonogram, w którym kamień kończy się po terminie celu.
3. **Obejście polityki `Restrict` (`MOB-003-BR-04`):** usunięcie celu z powiązanymi kamieniami pozostawia w `AsyncStorage` osierocone rekordy, które zaśmiecają pamięć lokalną i zaburzają spójność relacji 1:N.
4. **Błąd odczytu/zapisu pamięci lokalnej (`AsyncStorage`):** nieobsłużony wyjątek przy serializacji lub odczycie grozi utratą danych użytkownika po restarcie aplikacji — wymaga przechwytywania w `safeAsyncStorage` i prezentacji komunikatu w UI.

### 3. Plan testów

| ID      | Funkcja / ryzyko                                                                       | Rodzaj testu                           | Warunki / dane                                                                                                            | Oczekiwany rezultat                                                                                                   | Priorytet |
| ------- | -------------------------------------------------------------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | --------- |
| TEST-01 | Walidacja daty i nazwy (`isValidCalendarDate`, `validateGoalName`) / `MOB-003-BR-03`   | Jednostkowy (Vitest)                   | Daty: `2026-02-30`, `2026-13-01`, `30-06-2026`, `""`, `2026-06-15`; nazwy: `""`, `"Ab"`, 101 znaków, `"Nauka TypeScript"` | Funkcje zwracają `false` dla danych błędnych i `true` wyłącznie dla poprawnych.                                       | Wysoki    |
| TEST-02 | CRUD celu (`addCel`, `updateCel`) oraz blokada skrócenia terminu celu poniżej kamienia | Integracyjny (Vitest + `useGoalStore`) | Dodanie celu, edycja nazwy/statusu, a następnie próba skrócenia terminu celu poniżej istniejącego kamienia                | Cel zapisuje się i aktualizuje z zachowaniem `id`; skrócenie terminu poniżej kamienia zwraca `ok: false`.             | Wysoki    |
| TEST-03 | Reguła indywidualna `MOB-003-BR-01` w `addKamien` (negatywny i pozytywny)              | Integracyjny (Vitest + `useGoalStore`) | Cel z terminem `2026-06-30`; kamień z `2026-07-15` oraz kamień z `2026-06-25`                                             | Kamień z `2026-07-15` zostaje odrzucony (`ok: false`), a kamień z `2026-06-25` zapisany (`ok: true`).                 | Krytyczny |
| TEST-04 | Reguła `MOB-003-BR-04` + CRUD Delete (`addKamien`, `deleteKamien`, `deleteCel`)        | Integracyjny (Vitest + `useGoalStore`) | 1) Kamień z nieistniejącym `parentId`; 2) `deleteCel` na celu z kamieniem; 3) usunięcie kamienia i ponowne `deleteCel`    | 1) Odrzucenie sieroty; 2) Blokada `Restrict` (`ok: false`); 3) Usunięcie celu bez powiązań (`ok: true`).              | Krytyczny |
| TEST-05 | CRUD kamienia (`toggleKamien`, `deleteKamien`) + `MOB-003-BR-02` (`calculateProgress`) | Integracyjny (Vitest + `useGoalStore`) | Dwa kamienie milowe: 0/2, 1/2, 2/2 ukończone, usunięcie kamienia i pusta lista                                            | Postęp wynosi kolejno `0%`, `50%`, `100%` oraz `0%` dla pustej listy; stan `ukonczony` i usuwanie działają poprawnie. | Średni    |

**Uzasadnienie wyboru testów:** Testy dobrano zgodnie z analizą ryzyka i piramidą testów — skupiają się na warstwie walidacji (`src/utils/validation.ts`) oraz centralnej logice biznesowej w `useGoalStore` (`src/store/index.ts`), gdzie błędy bezpośrednio naruszają spójność danych użytkownika. Zestaw pokrywa wszystkie cztery reguły biznesowe specyfikacji (`MOB-003-BR-01`–`BR-04`) oraz pełny cykl CRUD dla encji `Cel` i `KamienMilowy`. Automatyczne uruchamianie w **Vitest** oraz w potoku CI (**GitHub Actions**) chroni gałąź `main` przed regresją, a zachowanie interfejsu i persystencję po restarcie weryfikuje się dodatkowo manualnie w **Expo Go**.

## T2. Testy automatyczne

**Polecenie uruchomienia testów:** `npm test` (wywołuje `vitest run`)

| Test | Ścieżka do pliku / nazwa                                                                                                                           | Sprawdzana reguła                                                                                  | Wynik |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ----- |
| 1    | `src/__tests__/goalPlanner.test.ts` — `odrzuca niepoprawne daty kalendarzowe i zbyt krótkie nazwy, a akceptuje poprawne dane`                      | `MOB-003-BR-03`: walidacja `isValidCalendarDate` i `validateGoalName`                              | PASS  |
| 2    | `src/__tests__/goalPlanner.test.ts` — `dodaje cel przez addCel, aktualizuje go przez updateCel i blokuje skrócenie terminu poniżej kamienia`       | CRUD (Create, Update) + `MOB-003-BR-01` w `updateCel`                                              | PASS  |
| 3    | `src/__tests__/goalPlanner.test.ts` — `egzekwuje spójność terminów celu i kamienia milowego (MOB-003-BR-01)`                                       | `MOB-003-BR-01` (reguła indywidualna): przypadek negatywny i pozytywny w `addKamien`               | PASS  |
| 4    | `src/__tests__/goalPlanner.test.ts` — `blokuje osierocony kamień i usunięcie celu z kamieniami, a pozwala usunąć cel bez powiązań (MOB-003-BR-04)` | `MOB-003-BR-04` + CRUD (Delete): blokada osieroconego kamienia i polityka `Restrict` w `deleteCel` | PASS  |
| 5    | `src/__tests__/goalPlanner.test.ts` — `przełącza status kamienia milowego, usuwa go i poprawnie wylicza procent postępu (MOB-003-BR-02)`           | `MOB-003-BR-02` + CRUD kamienia (`toggleKamien`, `deleteKamien`, `calculateProgress`)              | PASS  |

**Dowód wykonania (log lub zrzut w repozytorium):** Zrzut ekranu z lokalnego uruchomienia `npm test` zapisany w ![Wynik testów Vitest](../images/testy-vitest-pass.jpg) oraz log z terminala

```text
 Test Files  1 passed (1)
      Tests  5 passed (5)
   Start at  10:51:03
   Duration  476ms (import 50%, transform 26%, tests 14%, worker 9%)

**Wykryty / symulowany defekt i poprawka:** W celu weryfikacji skuteczności zestawu testów przeprowadzono kontrolowaną symulację defektu dla reguły indywidualnej `MOB-003-BR-01` w pliku `src/store/index.ts` — czasowo zmieniono warunek porównywania terminów w funkcji `addKamien` (z kamien.termin > parentGoal.termin na kamien.termin < parentGoal.termin). Po uruchomieniu `npm test` test nr 3 natychmiast zakończył się statusem `FAIL`, ponieważ aplikacja błędnie zapisała kamień milowy z terminem przekraczającym termin nadrzędnego celu. Następnie przywrócono poprawny warunek walidacji w `src/store/index.ts`, a ponowne uruchomienie `npm test` potwierdziło naprawę (`PASS` dla wszystkich 5 testów).

## T3. Continuous Integration

1. Dodaj workflow GitHub Actions w `.github/workflows/`, uruchamiany dla `push` i `pull_request`.
2. Workflow powinien instalować zależności, wykonywać dostępne kontrole statyczne i uruchamiać testy automatyczne.
3. Pokaż poprawne wykonanie workflow. Zademonstruj również niepowodzenie pipeline po celowo błędnej zmianie, a następnie przywrócenie stanu poprawnego.

**Ścieżka workflow:** [UZUPEŁNIJ]

**Link do poprawnego uruchomienia:** [UZUPEŁNIJ]

**Link do nieudanego uruchomienia:** [UZUPEŁNIJ]

**Opis diagnostyki i naprawy:** [UZUPEŁNIJ]

**Ograniczenia środowiska / runnera (jeśli występują):** [UZUPEŁNIJ]

## T4. Bezpieczeństwo, prywatność i dostępność

1. Zidentyfikuj dane przechowywane przez aplikację i uzasadnij ich niezbędność.
2. Sprawdź, czy repozytorium nie zawiera sekretów, danych osobowych, plików tymczasowych ani niepotrzebnych uprawnień.
3. Przeprowadź minimum trzy kontrole dostępności (np. etykiety, rozmiar tekstu, kontrast, komunikaty błędów, potwierdzenie usunięcia).
4. Wprowadź co najmniej jedną konkretną poprawkę wynikającą z audytu.

| Obszar                | Stan przed kontrolą | Wykryte ryzyko | Zmiana / uzasadnienie | Dowód |
| --------------------- | ------------------- | -------------- | --------------------- | ----- |
| Dane i prywatność     | [UZUPEŁNIJ]         |                |                       |       |
| Sekrety / uprawnienia | [UZUPEŁNIJ]         |                |                       |       |
| Dostępność 1          | [UZUPEŁNIJ]         |                |                       |       |
| Dostępność 2          | [UZUPEŁNIJ]         |                |                       |       |
| Dostępność 3          | [UZUPEŁNIJ]         |                |                       |       |

## T5. Podsumowanie i demonstracja

1. Podaj commit lub Pull Request zawierający zmiany z laboratorium.
2. Wskaż jedną decyzję techniczną, którą zmieniłbyś po przeprowadzonym audycie, i uzasadnij ją.
3. Przygotuj demonstrację: test lokalny → workflow CI → poprawka jakościowa w aplikacji.

**Commit / PR:** [UZUPEŁNIJ]

**Wnioski:** [UZUPEŁNIJ]

## Lista kontrolna przed oddaniem

- [ ] Minimum 5 sensownych testów automatycznych, z asercjami.
- [ ] Testy obejmują walidację, CRUD i indywidualną regułę biznesową.
- [ ] Testy uruchamiają się lokalnie.
- [ ] CI uruchamia się dla `push` i `pull_request`.
- [ ] Udokumentowano poprawny i niepoprawny przebieg CI.
- [ ] Wykonano audyt prywatności, bezpieczeństwa i dostępności.
- [ ] Wprowadzono przynajmniej jedną poprawkę jakościową.
- [ ] W repozytorium są dowody wykonania i odnośniki do zmian.
- [ ] Sprawozdanie zapisano jako `reports/lab-04.md`.

## Użycie narzędzi AI (jeżeli dotyczy)

**Narzędzie i zakres wsparcia:** [np. wyjaśnienie błędu konfiguracji / propozycja porównania]
**Jak zweryfikowano wynik:** [dokumentacja, uruchomienie, test]
**Elementy wykonane samodzielnie:** [opis]

**Warunki formalne:** sprawozdanie w Markdown, czytelne odnośniki do działającego kodu i diagramów, zrzuty ekranu renderujące się w repozytorium, identyfikacja autora i projektu. Oceniana jest zarówno implementacja, jak i zdolność wyjaśnienia własnych decyzji. Brak dowodów wykonania może ograniczyć liczbę punktów.
```
