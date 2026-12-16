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

Test Files 1 passed (1)
Tests 5 passed (5)
Start at 10:51:03
Duration 476ms (import 50%, transform 26%, tests 14%, worker 9%)

**Wykryty / symulowany defekt i poprawka:** W celu weryfikacji skuteczności zestawu testów przeprowadzono kontrolowaną symulację defektu dla reguły indywidualnej `MOB-003-BR-01` w pliku `src/store/index.ts` — czasowo zmieniono warunek porównywania terminów w funkcji `addKamien` (z kamien.termin > parentGoal.termin na kamien.termin < parentGoal.termin). Po uruchomieniu `npm test` test nr 3 natychmiast zakończył się statusem `FAIL`, ponieważ aplikacja błędnie zapisała kamień milowy z terminem przekraczającym termin nadrzędnego celu. Następnie przywrócono poprawny warunek walidacji w `src/store/index.ts`, a ponowne uruchomienie `npm test` potwierdziło naprawę (`PASS` dla wszystkich 5 testów).

## T3. Continuous Integration

1. Dodaj workflow GitHub Actions w `.github/workflows/`, uruchamiany dla `push` i `pull_request`.
2. Workflow powinien instalować zależności, wykonywać dostępne kontrole statyczne i uruchamiać testy automatyczne.
3. Pokaż poprawne wykonanie workflow. Zademonstruj również niepowodzenie pipeline po celowo błędnej zmianie, a następnie przywrócenie stanu poprawnego.

Workflow GitHub Actions został zdefiniowany w pliku `.github/workflows/ci.yml` i uruchamia się automatycznie przy każdym zdarzeniu `push` oraz `pull_request`. Potok pobiera kod repozytorium (`actions/checkout@v4`), konfiguruje środowisko Node.js 22 z pamięcią podręczną npm (`actions/setup-node@v4`), instaluje zależności poleceniem `npm ci`, generuje brakujące deklaracje typów Expo (`expo-env.d.ts`), wykonuje kontrolę statyczną typów (`npm run typecheck`) oraz uruchamia zestaw testów automatycznych Vitest (`npm test`).

**Ścieżka workflow:** `.github/workflows/ci.yml`

**Link do poprawnego uruchomienia:** `https://github.com/EllaLavreniuk/MOB-003-GoalPlanner/actions/runs/49771885764`

**Link do nieudanego uruchomienia:** (pierwsze rzeczywiste niepowodzenie diagnostyczne: `https://github.com/EllaLavreniuk/MOB-003-GoalPlanner/actions/runs/49774910910`)

**Opis diagnostyki i naprawy:**

1. **Rzeczywisty błąd wykryty przy pierwszym uruchomieniu CI:** Na czystym runnerze `ubuntu-latest` etap `TypeScript typecheck` (`tsc --noEmit`) zakończył się błędem (`exit code 2`, komunikaty `TS2307` oraz `TS2882` dla importów `./animated-icon.module.css` i `@/global.css`), mimo że lokalnie kontrola typów przechodziła poprawnie. Diagnostyka logów wykazała, że plik `expo-env.d.ts` (zawierający `/// <reference types="expo/types" />`) jest ignorowany przez `.gitignore` i nie istnieje w repozytorium na GitHubie. Naprawa polegała na dodaniu w `.github/workflows/ci.yml` kroku generującego `expo-env.d.ts` przed wywołaniem `npm run typecheck`, co przywróciło poprawne przejście kontroli statycznej.
2. **Demonstracja niepowodzenia po celowo błędnej zmianie:** W celu weryfikacji działania bramki jakościowej celowo zakomentowano sprawdzenie reguły `MOB-003-BR-01` (`kamien.termin > parentGoal.termin`) w funkcji `addKamien` w pliku `src/store/index.ts` i wysłano zmianę na gałąź roboczą. Pipeline zatrzymał się na etapie `Run automated tests` (status `FAIL` dla testu weryfikującego spójność terminów). Po cofnięciu błędnej zmiany (przywróceniu warunku i wypchnięciu poprawki) ponowne uruchomienie workflow zakończyło się statusem `PASS` dla wszystkich kroków i 5 testów Vitest.

**Ograniczenia środowiska / runnera (jeśli występują):**

- Runner `ubuntu-latest` udostępnia środowisko Node.js 22 bez natywnego środowiska uruchomieniowego Android/iOS oraz bez emulatorów, dlatego testy automatyczne weryfikują logikę biznesową (`useGoalStore`, `src/utils/validation.ts`) z zamockowanym `@react-native-async-storage/async-storage`, natomiast interfejs użytkownika i trwałość zapisu po restarcie sprawdzane są manualnie w Expo Go.

## T4. Audyt prywatności, bezpieczeństwa i dostępności

### 1. Przechowywane dane i uzasadnienie ich niezbędności

Aplikacja **GoalPlanner** działa w trybie **offline-first** dla jednego użytkownika, bez backendu, rejestracji, logowania i zewnętrznych usług analitycznych. Jedynym miejscem trwałego zapisu jest pamięć lokalna urządzenia (`AsyncStorage` pod kluczem `goal-planner-storage`), zarządzana przez `useGoalStore` z middleware `persist` oraz opcją `partialize`, która zapisuje wyłącznie dane domenowe:

- **Encja `Cel`** (`id: string`, `nazwa: string`, `termin: string`, `status: "Aktywny" | "Zakończony" | "Anulowany"`) — niezbędna do ewidencji celów użytkownika, jednoznacznej identyfikacji rekordów (lokalny UUID), wyświetlania listy/szczegółów oraz weryfikacji spójności terminów.
- **Encja `KamienMilowy`** (`id: string`, `parentId: string`, `nazwa: string`, `termin: string`, `ukonczony: boolean`) — niezbędna do powiązania etapów z celem nadrzędnym (relacja 1:N), egzekwowania reguł `MOB-003-BR-01` i `MOB-003-BR-04` oraz wyliczania procentu postępu (`MOB-003-BR-02`).

Aplikacja nie zbiera ani nie przetwarza danych osobowych identyfikujących użytkownika (takich jak imię, nazwisko, adres e-mail, numer telefonu czy lokalizacja).

### 2. Kontrola sekretów, danych osobowych, plików tymczasowych i uprawnień

- **Sekrety i dane osobowe:** Przegląd kodu źródłowego (`src/`), konfiguracji (`app.json`, `package.json`) oraz historii roboczej nie wykazał zakodowanych kluczy API, tokenów, haseł ani danych osobowych. Dane używane w testach automatycznych (`src/__tests__/goalPlanner.test.ts`) są w całości fikcyjne.
- **Pliki tymczasowe i środowiskowe:** Plik `.gitignore` wyklucza katalogi i artefakty generowane lokalnie (`node_modules/`, `.expo/`, `dist/`, `web-build/`, `expo-env.d.ts`, `*.tsbuildinfo`, `/ios`, `/android`) oraz pliki kluczy i lokalne zmienne środowiskowe (`*.jks`, `*.p8`, `*.p12`, `*.key`, `*.pem`, `.env*.local`). W celu dodatkowego zabezpieczenia warto dopisać do `.gitignore` także bazowy wzorzec `.env`.
- **Uprawnienia aplikacji:** Plik `app.json` nie deklaruje żadnych wrażliwych uprawnień systemowych Android/iOS (brak dostępu do aparatu, lokalizacji, mikrofonu, kontaktów czy pamięci zewnętrznej), wykorzystując wyłącznie standardowe wtyczki Expo potrzebne do nawigacji i interfejsu (`expo-router`, `expo-splash-screen`, `expo-font`, `expo-image`, `expo-status-bar`, `expo-web-browser`).

### 3. Podsumowanie audytu i wprowadzonych poprawek

### 3. Podsumowanie audytu i wprowadzonych poprawek

| Obszar                                                | Stan przed kontrolą                                                                                                                                                                                                         | Wykryte ryzyko                                                                                                                                                       | Zmiana / uzasadnienie                                                                                                                                                                                            | Dowód                                                                                                                                    |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Dane i prywatność                                     | W `AsyncStorage` (`goal-planner-storage`) zapisywane są wyłącznie tablice `cele` i `kamienie` (odfiltrowane przez `partialize`), bez kont użytkowników i przesyłania danych na serwer.                                      | Ryzyko utraty lub niespójności danych przy błędzie pamięci lokalnej; brak przesyłania danych poza urządzenie minimalizuje ryzyko wycieku.                            | Bez zmian w modelu danych — zakres pól jest minimalny i w pełni uzasadniony wymaganiami `MOB-003`; bezpieczną obsługę błędów I/O zapewnia wrapper `safeAsyncStorage` z komunikatem i przyciskiem „Ponów odczyt”. | `src/store/index.ts`, `src/types/index.ts`, `src/app/index.tsx`                                                                          |
| Sekrety / uprawnienia                                 | Brak kluczy API, tokenów i danych osobowych w repozytorium; brak dodatkowych uprawnień w `app.json`; `.gitignore` blokuje m.in. `.expo/`, `node_modules/`, `*.key`, `.env*.local`, ale nie wymienia wprost pliku `.env`.    | Niskie ryzyko przypadkowego zakomitowania niezanotowanego pliku `.env` w przyszłości.                                                                                | Dopisano wzorzec `.env` w `.gitignore` jako zabezpieczenie prewencyjne; uprawnienia w `app.json` pozostawiono minimalne (bez zbędnych zgód systemowych).                                                         | `.gitignore`, `app.json` (commit [`040f3cd`](https://github.com/EllaLavreniuk/MOB-003-GoalPlanner/commit/040f3cd))                       |
| Dostępność 1 (etykiety pól formularza)                | W `src/app/details/[id].tsx` pola dodawania kamienia milowego miały wyłącznie `placeholder` (dla pola daty ukryty przez domyślną wartość `cel.termin`); pola `TextInput` w obu formularzach nie miały `accessibilityLabel`. | Po wpisaniu lub wstępnym wypełnieniu wartości użytkownik nie widzi przeznaczenia pola, a czytniki ekranu (TalkBack/VoiceOver) nie wiążą pola z jego opisem.          | Dodano widoczne etykiety tekstowe nad polami kamienia milowego w `src/app/details/[id].tsx` oraz atrybuty `accessibilityLabel` dla wszystkich `TextInput` w `src/app/form.tsx` i `src/app/details/[id].tsx`.     | `src/app/form.tsx`, `src/app/details/[id].tsx` (commit [`040f3cd`](https://github.com/EllaLavreniuk/MOB-003-GoalPlanner/commit/040f3cd)) |
| Dostępność 2 (komunikaty błędów i semantyka stanów)   | Komunikaty walidacji (`errorMsg`, `deleteError`, `milestoneError`) były zwykłymi elementami `<Text>`, a wybór statusu celu oraz oznaczanie kamieni milowych (`☐`/`☑`) nie przekazywały roli ani stanu do czytników ekranu.  | Czytnik ekranu może nie ogłosić błędu po kliknięciu „Zapisz” i nie informuje jednoznacznie, czy kamień milowy jest ukończony albo który status celu jest aktywny.    | Dodano `accessibilityRole="alert"` i `accessibilityLiveRegion="polite"` do komunikatów błędów oraz `accessibilityRole` i `accessibilityState` (`selected` / `checked`) do chipów statusu i kamieni milowych.     | `src/app/form.tsx`, `src/app/details/[id].tsx` (commit [`040f3cd`](https://github.com/EllaLavreniuk/MOB-003-GoalPlanner/commit/040f3cd)) |
| Dostępność 3 (potwierdzenie usunięcia i stany ekranu) | Usuwanie celu wymaga dwuetapowego potwierdzenia w panelu `confirmDelete` z komunikatami błędów (`deleteError`), a ekran listy prezentuje stan ładowania, pustą listę oraz błędy odczytu.                                    | Ryzyko przypadkowego usunięcia celu zostało ograniczone potwierdzeniem i polityką `Restrict`; samo poleganie na kolorze przycisku bez opisu byłoby niewystarczające. | Zweryfikowano poprawność etykiet przycisków („Potwierdź usunięcie”, „Anuluj”, „Ponów odczyt”) i czytelności stanów pustych; stan oceniono jako zgodny z wymaganiami `MOB-003-FR-09`.                             | `src/app/details/[id].tsx`, `src/app/index.tsx`                                                                                          |

## T5. Podsumowanie i demonstracja

**Commit / PR:** Gałąź `feature/lab-04-tests-and-ci` — Pull Request: [WKLEJ LINK DO PR, np. `https://github.com/EllaLavreniuk/MOB-003-GoalPlanner/pull/X`] (kluczowe zmiany m.in. w commicie poprawki audytowej [`040f3cd`](https://github.com/EllaLavreniuk/MOB-003-GoalPlanner/commit/040f3cd))

**Wnioski:**

- **Decyzja techniczna do zmiany po audycie:** W obecnej architekturze walidacja długości nazwy celu (`validateGoalName`) i poprawności daty kalendarzowej (`isValidCalendarDate`) jest wywoływana w warstwie formularzy (`src/app/form.tsx`, `src/app/details/[id].tsx`), podczas gdy `addCel` w `src/store/index.ts` zapisuje przekazany obiekt bez ponownego sprawdzania tych reguł. Po audycie przeniosłabym całą walidację domenową bezpośrednio do akcji w `useGoalStore` (ujednolicając sygnaturę `addCel`, aby podobnie jak `updateCel`, `deleteCel` i `addKamien` zwracała `ActionResult`). Dzięki temu magazyn stanu stanowiłby jedno źródło prawdy, chroniąc dane przed zapisem niepoprawnych rekordów.
- **Wartość automatyzacji i audytu:** Wydzielenie czystych funkcji do `src/utils/validation.ts` i pokrycie reguł `MOB-003-BR-01`–`BR-04` testami Vitest wykazało skuteczność podczas kontrolowanej symulacji defektu, a uruchomienie potoku GitHub Actions ujawniło rzeczywistą różnicę między środowiskiem lokalnym a czystym runnerem (`expo-env.d.ts` w `.gitignore`). Audyt dostępności wskazał dodatkowo braki w etykietach pól i komunikatach dla czytników ekranu, które wyeliminowano niewielką, ale istotną poprawką w formularzach.

**Scenariusz demonstracji (`test lokalny → workflow CI → poprawka jakościowa w aplikacji`):**

1. **Test lokalny:** Uruchomienie `npm run typecheck` (brak błędów TypeScript) oraz `npm test` w terminalu — wszystkie 5 testów w `src/__tests__/goalPlanner.test.ts` kończy się statusem `PASS`.
2. **Workflow CI:** Prezentacja zakładki **Actions** na GitHubie (`.github/workflows/ci.yml`) — pokazanie historii przejścia od nieudanego uruchomienia (brak `expo-env.d.ts` oraz celowe złamanie reguły `MOB-003-BR-01`) do zielonego przebiegu po poprawce.
3. **Poprawka jakościowa w aplikacji:** Otwarcie ekranu formularza celu (`src/app/form.tsx`) i ekranu szczegółów (`src/app/details/[id].tsx`) w Expo Go / kodzie — prezentacja widocznych etykiet pól kamienia milowego, atrybutów `accessibilityLabel`, komunikatów błędów z rolą `alert` oraz semantyki wyboru dla statusów i listy kamieni (`040f3cd`).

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

**Narzędzie i zakres wsparcia:** Gemini — wykorzystane pomocniczo jako wsparcie konsultacyjne przy diagnostyce błędów konfiguracji TypeScript w potoku GitHub Actions (rozwiązanie błędów `TS2307`/`TS2882` wynikających z braku `expo-env.d.ts` na czystym runnerze oraz usunięcie błędów typów w nieużywanych plikach szablonowych Expo), przy doborze sposobu mockowania `@react-native-async-storage/async-storage` w Vitest oraz jako punkt odniesienia przy liście kontrolnej dostępności (`accessibilityLabel`, `accessibilityRole`, `accessibilityState`).

**Jak zweryfikowano wynik:** Każde rozwiązanie zweryfikowano praktycznie w projekcie: poprzez lokalne uruchomienie kontroli typów (`npm run typecheck`) i testów (`npm test`), przeprowadzenie kontrolowanej symulacji defektu dla reguły `MOB-003-BR-01` (obserwacja przejścia `FAIL` → `PASS`), analizę logów nieudanego i poprawnego przebiegu w zakładce GitHub Actions oraz ręczne sprawdzenie formularzy i podglądu Markdown w VS Code.

**Elementy wykonane samodzielnie:** Analiza ryzyka i zaplanowanie przypadków testowych dla reguł biznesowych `MOB-003-BR-01`–`BR-04`, refaktoryzacja walidacji i obliczania postępu do `src/utils/validation.ts` wraz z integracją w `src/app/form.tsx` i `src/app/details/[id].tsx`, uruchomienie i weryfikacja 5 testów w `src/__tests__/goalPlanner.test.ts`, konfiguracja i uruchomienie workflow `.github/workflows/ci.yml` na gałęzi `feature/lab-04-tests-and-ci` (wraz z wywołaniem celowego błędu i przywróceniem poprawnego stanu), przeprowadzenie audytu prywatności, uprawnień (`app.json`, `.gitignore`) i dostępności, wdrożenie poprawek audytowych (commit `040f3cd`), a także zebranie dowodów wykonania (logów, linków do Actions, zrzutów ekranu) i zredagowanie sprawozdania.

**Warunki formalne:** sprawozdanie w Markdown, czytelne odnośniki do działającego kodu i diagramów, zrzuty ekranu renderujące się w repozytorium, identyfikacja autora i projektu. Oceniana jest zarówno implementacja, jak i zdolność wyjaśnienia własnych decyzji. Brak dowodów wykonania może ograniczyć liczbę punktów.
