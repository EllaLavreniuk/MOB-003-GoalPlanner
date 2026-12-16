# Laboratorium 3 — sprawozdanie projektowe

**Przedmiot:** Budowa aplikacji mobilnych z użyciem technologii frontendowych  
**Student / identyfikator:** Lavreniuk Ella  
**Projekt biznesowy:** MOB-MOB-MOB-003 – GoalPlanner  
**Framework:** React Native
**Data zajęć:** 2026-11-19
**Repozytorium:** (https://github.com/EllaLavreniuk/MOB-003-GoalPlanner.git)  
**Commit / tag odpowiadający oddaniu:** [hash / tag]

> Wypełnij na podstawie własnych działań. Odpowiedzi powinny zawierać dowody (pliki, commity, PR, wyniki uruchomienia), nie same deklaracje.

## Zasady opracowania

1. Odpowiedz samodzielnie, korzystając z materiałów udostępnionych na Moodle oraz dodatkowych źródeł technicznych (np. oficjalnej dokumentacji).
2. Nie ograniczaj odpowiedzi do definicji. Wyjaśniaj własnymi słowami, uzasadniaj wnioski i podawaj przykłady.
3. W zadaniach odnoszących się do projektu użyj **własnego, przydzielonego tematu aplikacji**.
4. Podaj źródła wykorzystane do opracowania odpowiedzi. Sam link bez wskazania, do czego został wykorzystany, nie wystarcza.

## T1. Analiza zmian w architekturze interfejsu

1. Wybierz jeden problem z własnej aplikacji (np. odświeżenie listy po zapisie, aktualizacja szczegółów, synchronizacja formularza).
2. Opisz, jak ten problem można byłoby rozwiązać przez ręczną manipulację widokiem, a jak jest rozwiązany w wybranym frameworku.
3. Wskaż **konkretny plik i funkcję/komponent** oraz uzasadnij korzyści i koszty przyjętego podejścia.

## T1. Analiza zmian w architekturze interfejsu

**Odpowiedź:**

**1. Wybrany problem:**  
Automatyczne odświeżenie głównej listy celów po dodaniu nowego rekordu w formularzu i powrocie na ekran startowy (wraz z ukryciem komunikatu o pustej liście przy pierwszym dodanym celu).

**2. Porównanie rozwiązań:**

- **Ręczna manipulacja widokiem:** Po zatwierdzeniu formularza należałoby ręcznie dodać obiekt do tablicy w pamięci, przekazać informację z powrotem do ekranu listy (np. przez callback lub globalne zdarzenie), a następnie krok po kroku zmodyfikować widok: wyszukać kontener listy, ręcznie ukryć widok pustego stanu (_empty state_), utworzyć nowy element wizualny karty celu, uzupełnić jego tytuł i datę, podpiąć obsługę kliknięcia (przejście do szczegółów) i wstawić element do kontenera. Pominięcie któregokolwiek kroku prowadziłoby do niespójności między danymi a tym, co widzi użytkownik.
- **Rozwiązanie w React Native (Expo + Zustand):** Zastosowano podejście deklaratywne z jednym źródłem prawdy (_Single Source of Truth_). Formularz nie modyfikuje widoku listy i nie przekazuje jej danych przez parametry nawigacji. Po poprawnej walidacji wywołuje wyłącznie akcję w globalnym store `Zustand`, która dopisuje nowy cel do niemutowalnej tablicy (jednocześnie zapisując stan w `AsyncStorage`), a następnie wykonuje powrót przez `router.replace('/')`. Ekran listy subskrybuje tablicę celów ze store'a i deklaratywnie opisuje jej wygląd w komponencie `FlatList`. React Native sam wykrywa zmianę stanu, ukrywa `ListEmptyComponent` i renderuje nową kartę celu.

**3. Wskazanie miejsca w kodzie oraz korzyści i koszty:**

- **Pliki i komponenty/funkcje:**
  - `src/app/form.tsx` – obsługa zapisu formularza (wywołanie akcji `addCel` ze store'a `useGoalStore` oraz `router.replace('/')`).
  - `src/app/index.tsx` – główny komponent ekranu listy subskrybujący tablicę `cele` z `useGoalStore` i renderujący `FlatList`.
  - `src/store/index.ts` – definicja store'a `useGoalStore` (z middleware `persist` i `AsyncStorage`) oraz akcja `addCel`, która niemutowalnie dopisuje nowy cel do tablicy (`[...state.cele, cel]`).
- **Korzyści:** Gwarancja spójności danych i interfejsu, brak bezpośredniego sprzężenia między ekranem formularza a ekranem listy (łatwo dodać kolejne ekrany korzystające z tych samych danych, np. statystyki), znacznie krótszy i czytelniejszy kod bez ręcznego zarządzania elementami UI.
- **Koszty:** Dodatkowa zależność w projekcie (`Zustand` + integracja z `AsyncStorage`), konieczność pilnowania niemutowalności stanu (zwracanie nowej tablicy zamiast modyfikacji w miejscu) oraz potrzeba świadomego używania selektorów, aby uniknąć zbędnych przerenderowań całego ekranu.

**Dowód w repozytorium:**

- Pliki: `src/app/form.tsx`, `src/app/index.tsx`, `src/store/index.ts`
- Commity: `7c1eee6` (`feat: complete base screens, state management and docs for lab-02`) oraz `0fd6b1f` (`fix: update layout in list and navigation in form screen`)

## T2. Implementacja Create i Read oraz przepływ danych

> Operacje C/R powstały w laboratorium 2, zweryfikuj je i wskaż ich aktualną implementację; nie przepisuj rozwiązania tylko na potrzeby sprawozdania.

## T2. Implementacja Create i Read oraz przepływ danych

- Encja główna: **`Cel`** (powiązana w relacji 1:N z encją podrzędną `KamienMilowy`).
- Model danych i identyfikator rekordu: Interfejs `Cel` zdefiniowany w `src/types/index.ts`. Identyfikatorem rekordu jest unikalne pole `id` (`string`), wykorzystywane jako klucz elementów na liście, parametr dynamicznej trasy szczegółów (`/details/[id]`) oraz powiązanie z encją `KamienMilowy`.
- Ścieżka operacji Create (ekran → walidacja → logika → zapis): `src/app/form.tsx` (wprowadzenie danych w lokalnym stanie `useState` i zatwierdzenie formularza) → walidacja pól wejściowych w formularzu (blokada zapisu przy pustych lub niepoprawnych danych) → wywołanie akcji `addCel` z globalnego store'a `useGoalStore` (`src/store/index.ts`), która niemutowalnie dodaje obiekt do tablicy (`[...state.cele, cel]`) → automatyczna serializacja JSON i trwały zapis w `AsyncStorage` przez middleware `persist` → powrót na ekran listy (`router.replace('/')`).
- Ścieżka operacji Read (źródło → lista → szczegóły): `AsyncStorage` (automatyczny odczyt i odtworzenie stanu przez middleware `persist` w `src/store/index.ts`) → `src/app/index.tsx` (subskrypcja tablicy `cele` z `useGoalStore` i wyświetlenie listy) → przejście do `/details/[id]` po wyborze elementu → `src/app/details/[id].tsx` (odczyt parametru `id` z adresu, wyszukanie obiektu `Cel` oraz powiązanych z nim obiektów `KamienMilowy` ze store'a).
- Jak odróżniasz pustą listę od błędu odczytu?
  - **Pusta lista (poprawny stan):** Gdy odczyt z `AsyncStorage` zakończył się powodzeniem i tablica `cele` ma długość `0`, ekran `src/app/index.tsx` wyświetla widok pustego stanu. Na ekranie szczegółów (`src/app/details/[id].tsx`) brak rekordu dla podanego `id` jest obsługiwany osobnym komunikatem zamiast awarii widoku.
  - **Błąd odczytu (weryfikacja aktualnego kodu):** W bazowej implementacji z Lab 02 konfiguracja `persist` w `src/store/index.ts` nie posiada jeszcze osobnej flagi błędu odczytu — w przypadku uszkodzenia danych w pamięci lub błędu `AsyncStorage` aplikacja wraca do pustej tablicy `[]`, przez co oba stany wyglądają identycznie w UI. Rozróżnienie wymaga dodania w store pól `storageError: string | null` i `hasHydrated: boolean` (obsługiwanych przez callback `onRehydrateStorage`) oraz renderowania osobnego komunikatu błędu w `src/app/index.tsx`, gdy `storageError !== null`.

**Dowody:**

- Pliki: `src/types/index.ts`, `src/store/index.ts`, `src/app/form.tsx`, `src/app/index.tsx`, `src/app/details/[id].tsx`
- Commity: `7c1eee6` (`feat: complete base screens, state management and docs for lab-02`), `0fd6b1f` (`fix: update layout in list and navigation in form screen`)
- Zrzuty ekranu: `[Lista celów](../images/EkranListyCelow.jpg)`, `[Formularz](../images/EkranFormularzCelu.jpg)`

## T3. Implementacja Update i Delete

1. Opisz sposób identyfikacji edytowanego rekordu i zabezpieczenie przed przypadkowym utworzeniem duplikatu.
2. Opisz, co dzieje się po zatwierdzeniu edycji i jak aktualizowane są lista oraz szczegóły.
3. Opisz sposób usuwania rekordu, ewentualne potwierdzenie i wpływ na encję powiązaną.
4. Wyjaśnij, dlaczego wybrana polityka usuwania jest właściwa dla domeny projektu.

## T3. Implementacja Update i Delete

**Odpowiedź:**

1. **Identyfikacja edytowanego rekordu i ochrona przed duplikatami:**  
   Przejście do edycji z ekranu szczegółów (`src/app/details/[id].tsx`) przekazuje unikalny identyfikator UUID celu jako parametr trasy (`/form?id=<UUID>`). Ekran formularza (`src/app/form.tsx`) odczytuje ten parametr przez `useLocalSearchParams` i wyszukuje istniejący obiekt w `useGoalStore`. Jeśli obiekt istnieje, formularz uruchamia się w trybie edycji (`isEditMode = true`), wstępnie wypełnia pola aktualnymi danymi, a przy zapisie zachowuje oryginalne `existingCel.id` (nie generuje nowego `uuid.v4()`) oraz wywołuje akcję `updateCel` zamiast `addCel`. W store (`src/store/index.ts`) funkcja `updateCel` podmienia wyłącznie rekord o pasującym `id` (`state.cele.map(...)`), co całkowicie zabezpiecza przed przypadkowym utworzeniem duplikatu.

2. **Przebieg po zatwierdzeniu edycji i aktualizacja widoków:**  
   Po przejściu walidacji technicznej (długość nazwy 3–100 znaków, poprawna data kalendarzowa `YYYY-MM-DD`) formularz wywołuje `updateCel(updatedCel)`. Store weryfikuje regułę biznesową spójności terminów (czy nowy termin celu nie jest wcześniejszy niż termin któregoś z przypisanych kamieni milowych). Przy sukcesie niemutowalnie aktualizuje tablicę `cele`, middleware `persist` automatycznie zapisuje zmiany w `AsyncStorage`, a aplikacja przekierowuje użytkownika z powrotem na ekran szczegółów (`/details/[id]`). Ponieważ zarówno ekran szczegółów (`src/app/details/[id].tsx`), jak i główna lista (`src/app/index.tsx`) subskrybują ten sam store `useGoalStore`, oba widoki odświeżają się automatycznie i spójnie bez ręcznego przekazywania danych.

3. **Sposób usuwania, potwierdzenie i wpływ na encję powiązaną:**  
   Usunięcie inicjowane jest przyciskiem **„Usuń cel”** na ekranie szczegółów (`src/app/details/[id].tsx`). Kliknięcie nie usuwa rekordu natychmiast — otwiera jawny panel potwierdzenia (_„Czy na pewno chcesz usunąć cel…”_) z przyciskami **„Potwierdź usunięcie”** oraz **„Anuluj”**. Po potwierdzeniu wywoływana jest akcja `deleteCel(cel.id)` z `src/store/index.ts`, która sprawdza obecność powiązanych rekordów `KamienMilowy` (`k.parentId === id`). Jeśli cel ma przypisane kamienie milowe, operacja zostaje zablokowana, a interfejs wyświetla komunikat o konieczności wcześniejszego usunięcia etapów. Dopiero gdy cel nie ma żadnych powiązanych kamieni milowych, rekord jest usuwany ze store'a i `AsyncStorage`, a użytkownik wraca na listę główną (`router.replace('/')`).

4. **Uzasadnienie polityki usuwania dla domeny projektu:**  
   W aplikacji do długoterminowego planowania celów (_GoalPlanner_) pojedynczy cel często gromadzi wiele rozpisanych kamieni milowych reprezentujących wielotygodniową pracę użytkownika. Przyjęcie polityki **blokady usuwania (Restrict)** (zgodnie z wymaganiem MOB-003-BR-04) chroni przed przypadkową, nieodwracalną utratą całego planu działania jednym kliknięciem oraz eliminuje ryzyko powstawania osieroconych rekordów (_orphan records_) w `AsyncStorage`, wymuszając świadome uporządkowanie powiązanych etapów przed skasowaniem celu nadrzędnego.

**Dowody:**

- Pliki: `src/store/index.ts` (`updateCel`, `deleteCel`, `addKamien`, `toggleKamien`, `deleteKamien`), `src/app/form.tsx`, `src/app/details/[id].tsx`
- Commit: `cb6a3fb` (`feat: implement update, delete with restrict policy and milestones management`)

## T4. Walidacja i reguła biznesowa

Wybierz **co najmniej trzy** przypadki walidacji, w tym **minimum jedną regułę biznesową z indywidualnej specyfikacji**.

## T4. Walidacja i reguła biznesowa

| Pole / operacja                                                                        | Warunek poprawności                                                                                                                                                                                    | Zachowanie przy błędzie                                                                                                                                                                                | Lokalizacja implementacji                                                  |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| **Termin realizacji** (Cel i Kamień milowy)                                            | Ciąg znaków musi odpowiadać formatowi `YYYY-MM-DD` oraz stanowić realną datę kalendarzową (np. odrzucenie `2026-02-30`).                                                                               | Odrzucenie zapisu, wyświetlenie komunikatu o błędnej dacie kalendarzowej i pozostawienie użytkownika na formularzu do poprawy.                                                                         | `src/app/form.tsx` oraz `src/app/details/[id].tsx` (`isValidCalendarDate`) |
| **Reguła biznesowa MOB-003-BR-01:** Spójność terminów (dodanie kamienia / edycja celu) | Termin każdego `Kamienia milowego` nie może być późniejszy niż termin nadrzędnego `Celu` (`kamien.termin <= parentGoal.termin`); skrócenie terminu celu nie może kolidować z już istniejącymi etapami. | Store odrzuca operację i zwraca obiekt `{ ok: false, error: "..." }`, stan aplikacji pozostaje niezmieniony, a UI wyświetla szczegółowy komunikat ze wskazaniem konfliktu terminów.                    | `src/store/index.ts` (`addKamien`, `updateCel`)                            |
| **Reguła biznesowa MOB-003-BR-04:** Usuwanie celu (Delete – polityka Restrict)         | `Cel` może zostać usunięty wyłącznie wtedy, gdy nie posiada żadnych powiązanych rekordów `KamienMilowy` (`parentId === id`).                                                                           | Store blokuje usunięcie, zwraca `{ ok: false, error: "..." }`, panel potwierdzenia zostaje zamknięty, a ekran szczegółów wyświetla komunikat o konieczności wcześniejszego usunięcia kamieni milowych. | `src/store/index.ts` (`deleteCel`)                                         |

**Dlaczego sama blokada przycisku w UI nie wystarcza?**  
Zablokowanie przycisku (`disabled`) w warstwie interfejsu jest wyłącznie podpowiedzią wizualną, a nie rzeczywistą ochroną spójności danych. Po pierwsze, akcje zmieniające stan (`addKamien`, `updateCel`, `deleteCel`) mogą zostać wywołane z innego ekranu, z poziomu klawiatury, testów jednostkowych lub podczas przyszłej rozbudowy aplikacji — wówczas blokada przycisku w jednym konkretnym widoku zostanie całkowicie ominięta. Po drugie, umieszczanie reguł domenowych wyłącznie w widoku prowadzi do ich duplikowania i rozbieżności między ekranami; dopiero egzekwowanie ich centralnie w warstwie logiki (`src/store/index.ts`) gwarantuje, że niepoprawny stan nigdy nie trafi do `AsyncStorage`. Po trzecie, zablokowany przycisk bez jawnej walidacji i komunikatu zwrotnego utrudnia użytkownikowi zrozumienie przyczyny problemu (np. dlaczego konkretna data koliduje z jednym z kamieni milowych).

## T5. Stan aplikacji, trwałość i obsługa błędów

## T5. Stan aplikacji, trwałość i obsługa błędów

- **Wskaż przykład stanu tymczasowego i stanu trwałego:**
  - **Stan tymczasowy (lokalny / sesyjny):** wartości wpisywane w polach formularza (`nazwa`, `termin`, `status`) oraz komunikat walidacji (`errorMsg`) w `src/app/form.tsx`, stan panelu potwierdzenia usunięcia (`confirmDelete`, `deleteError`) i pola nowego kamienia milowego w `src/app/details/[id].tsx`.
  - **Stan trwały (domenowy):** tablice `cele` oraz `kamienie` w globalnym store `useGoalStore` (`src/store/index.ts`). Są automatycznie serializowane do formatu JSON i zapisywane w pamięci urządzenia (`AsyncStorage`) pod kluczem `goal-planner-storage`, dzięki czemu zachowują się po zamknięciu i ponownym otwarciu aplikacji.
- **Jak dane są odczytywane po ponownym uruchomieniu aplikacji?**  
  Po uruchomieniu aplikacji middleware `persist` z biblioteki `Zustand` automatycznie i asynchronicznie wywołuje `safeAsyncStorage.getItem("goal-planner-storage")`, odczytuje zapisany ciąg JSON z `AsyncStorage`, deserializuje go przez `createJSONStorage` i odtwarza tablice `cele` oraz `kamienie` w pamięci aplikacji. Po zakończeniu odczytu uruchamiany jest callback `onRehydrateStorage`, który ustawia flagę `hasHydrated: true` (lub zapisuje komunikat błędu w `storageError`, jeśli odczyt się nie powiódł).
- **Jak obsługujesz stany: pusto, ładowanie (jeśli operacja asynchroniczna), błąd, sukces?**
  - **Ładowanie:** Do momentu zakończenia asynchronicznego odczytu (`hasHydrated === false`) ekran główny (`src/app/index.tsx`) wyświetla komponent `ActivityIndicator` z komunikatem „Ładowanie zapisanych celów…”, co zapobiega chwilowemu wyświetleniu pustej listy przed załadowaniem danych.
  - **Błąd:** Gdy wystąpi błąd odczytu lub zapisu w `AsyncStorage` (`storageError !== null`), w `src/app/index.tsx` pojawia się wyróżniony czerwony baner z opisem błędu i przyciskiem „Ponów odczyt” (wywołującym `useGoalStore.persist.rehydrate()`), a `ListEmptyComponent` przyjmuje wartość `undefined`, aby nie mylić awarii pamięci z brakiem danych. Błędy walidacji oraz naruszenia reguł biznesowych wyświetlane są bezpośrednio w formularzu (`src/app/form.tsx`) i na ekranie szczegółów (`src/app/details/[id].tsx`).
  - **Pusto:** Gdy rehydracja zakończyła się powodzeniem (`hasHydrated === true`, `storageError === null`) i tablica `cele` jest pusta, `FlatList` renderuje `ListEmptyComponent` z komunikatem „Brak celów. Dodaj pierwszy!”. Na ekranie szczegółów brak etapów oznaczony jest tekstem „Brak przypisanych kamieni milowych.”, a wejście pod nieistniejące `id` wyświetla bezpieczny widok „Nie znaleziono celu!”.
  - **Sukces:** Poprawnie odczytane rekordy wyświetlane są jako karty celów w `FlatList` (`src/app/index.tsx`), a każda udana operacja utworzenia, edycji lub usunięcia aktualizuje store, zapisuje nowy stan w `AsyncStorage`, czyści ewentualne stare komunikaty błędów i przekierowuje użytkownika na właściwy ekran.
- **Co stanie się, gdy zapis do magazynu danych się nie powiedzie?**  
  Operacja `AsyncStorage.setItem` w wrapperze `safeAsyncStorage` (`src/store/index.ts`) jest zabezpieczona blokiem `try/catch`. W razie wystąpienia wyjątku (np. brak miejsca w pamięci urządzenia) aplikacja nie ulega awarii — błąd zostaje przechwycony, a w store zapisywany jest komunikat w polu `storageError` (_„Błąd zapisu do pamięci urządzenia. Ostatnie zmiany mogą nie zostać zachowane po zamknięciu aplikacji.”_). Użytkownik widzi natychmiastowe ostrzeżenie w interfejsie, a przy kolejnym udanym zapisie komunikat błędu jest automatycznie czyszczony.

**Dowody:**

- Pliki: `src/store/index.ts` (`safeAsyncStorage`, `partialize`, `onRehydrateStorage`), `src/app/index.tsx`, `src/app/form.tsx`, `src/app/details/[id].tsx`, `src/styles/index.ts`
- Commity: `cb6a3fb` (`feat: implement update, delete with restrict policy and milestones management`), `7986f5a` (`feat: add hydration loading, storage error handling and extract styles`)

## T6. Weryfikacja manualna i refleksja

| ID  | Scenariusz i dane testowe                                                                                                                                                                                                 | Oczekiwany rezultat                                                                                                                             | Faktyczny rezultat                                                                                                                     | PASS/FAIL | Dowód                                     |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | --------- | ----------------------------------------- |
| M1  | **Dodanie poprawnego rekordu:** przejście do `/form`, wpisanie nazwy `„Nauka React Native”` i terminu `2026-12-31`, kliknięcie „Zapisz”.                                                                                  | Utworzenie celu z nowym UUID i statusem `Aktywny`, zapis w `AsyncStorage`, powrót na listę `/` i wyświetlenie nowej karty.                      | Cel został zapisany i pojawił się na liście głównej natychmiast po powrocie z formularza.                                              | PASS      | `[zrzut M1](./docs/m1-create.png)`        |
| M2  | **Próba dodania niepoprawnego rekordu:** wpisanie zbyt krótkiej nazwy `„AB”` oraz nieistniejącej daty kalendarzowej `2026-02-30`, kliknięcie „Zapisz”.                                                                    | Walidacja blokuje zapis, rekord nie trafia do store'a, nad formularzem pojawia się czerwony komunikat błędu, a wpisane dane pozostają w polach. | Zapis został zablokowany, wyświetlono komunikat błędu walidacji, lista celów nie uległa zmianie.                                       | PASS      | `[zrzut M2](./docs/m2-validation.png)`    |
| M3  | **Edycja istniejącego rekordu:** wejście w szczegóły celu `„Nauka React Native”`, kliknięcie „Edytuj cel”, zmiana nazwy na `„Nauka React Native i Expo”` i statusu na `Zakończony`, zapis zmian.                          | Aktualizacja istniejącego obiektu pod tym samym `id` (bez duplikatu), powrót do `/details/[id]`, spójne dane na ekranie szczegółów i na liście. | Zaktualizowano istniejący rekord bez tworzenia duplikatu; nowa nazwa i status widoczne są w szczegółach i na liście.                   | PASS      | `[zrzut M3](./docs/m3-update.png)`        |
| M4  | **Usunięcie rekordu (bez kamieni milowych):** na ekranie szczegółów kliknięcie „Usuń cel”, a następnie „Potwierdź usunięcie” w panelu potwierdzenia.                                                                      | Pojawia się jawne potwierdzenie; po zatwierdzeniu cel zostaje usunięty ze store'a i `AsyncStorage`, a użytkownik wraca na listę główną.         | Po potwierdzeniu cel został trwale usunięty, aplikacja przekierowała na `/`, a rekord zniknął z listy.                                 | PASS      | `[zrzut M4](./docs/m4-delete.png)`        |
| M5  | **Restart aplikacji i odczyt danych:** dodanie celu z kamieniem milowym, pełne zamknięcie/odświeżenie aplikacji i ponowne uruchomienie.                                                                                   | Rehydracja danych z `AsyncStorage` (z obsługą stanu ładowania) i odtworzenie zapisanych celów oraz przypisanych kamieni milowych.               | Po ponownym uruchomieniu zapisane cele oraz ich kamienie milowe zostały poprawnie odtworzone z pamięci urządzenia.                     | PASS      | `[zrzut M5](./docs/m5-persistence.png)`   |
| M6  | **Naruszenie reguły biznesowej (`MOB-003-BR-01` i `MOB-003-BR-04`):** (1) próba dodania kamienia milowego z terminem `2027-01-15` dla celu z terminem `2026-12-31`; (2) próba usunięcia celu posiadającego kamień milowy. | Store odrzuca obie operacje (`{ ok: false, error }`), stan pozostaje nienaruszony, a interfejs wyświetla dokładny komunikat przyczyny blokady.  | Zablokowano dodanie kamienia po terminie celu oraz usunięcie celu z przypisanym etapem; w obu przypadkach wyświetlono komunikat błędu. | PASS      | `[zrzut M6](./docs/m6-business-rule.png)` |

**Najtrudniejszy problem i sposób jego rozwiązania (3–6 zdań):**  
Najtrudniejszym problemem było poprawne skonfigurowanie centralnego store'a (`src/store/index.ts`), aby jednocześnie pilnował reguł biznesowych oraz rozróżniał stan ładowania, błąd pamięci i pustą listę. Domyślna konfiguracja `Zustand persist` zapisywała też tymczasowe flagi UI i nie informowała aplikacji o nieudanych operacjach w `AsyncStorage`. Problem rozwiązano przez dodanie nakładki `safeAsyncStorage` z blokami `try/catch`, ograniczenie zapisu przez `partialize` tylko do celów i kamieni milowych oraz obsługę flag `hasHydrated` i `storageError`.

## Podsumowanie i samoocena

- **Zaimplementowane funkcjonalności:**
  - Pełny CRUD dla celów (dodawanie, lista, szczegóły, edycja bez duplikatów, usuwanie z potwierdzeniem) oraz obsługa kamieni milowych (dodawanie, zmiana statusu, usuwanie i obliczanie postępu).
  - Walidacja pól (nazwa 3–100 znaków, poprawna data `YYYY-MM-DD`) i reguły biznesowe w `src/store/index.ts`: spójność terminów (`MOB-003-BR-01`) oraz blokada usunięcia celu z przypisanymi kamieniami (`MOB-003-BR-04`).
  - Trwały zapis w `AsyncStorage` (Zustand `persist`), obsługa stanów ładowania, błędu i pustej listy oraz wydzielenie stylów do `src/styles/index.ts`.
- **Znane ograniczenia / błędy:**
  - Daty są wpisywane ręcznie jako tekst (brak komponentu kalendarza), a kamieni milowych nie można jeszcze edytować.
  - Brak filtrowania i wyszukiwania na liście celów.
  - W wersji webowej dane w `localStorage` zależą od portu (uruchomienie na innym porcie korzysta z osobnej pamięci); brak też testów automatycznych.
- **Co pozostaje do laboratorium 4:**
  - Dodanie filtrowania i sortowania celów, wyboru daty, paska postępu oraz edycji kamieni milowych.
  - Realizacja kolejnych wymagań projektu i dopracowanie UX.

### Kryteria zaliczenia

- Pełny CRUD głównej encji i zapis trwały; aplikacja uruchamia się i działa.
- Co najmniej jedna reguła biznesowa zgodna z przydzieloną specyfikacją.
- Obsługa błędów i czytelne stany interfejsu.
- Uzupełnione odpowiedzi oraz dowody możliwe do zweryfikowania w repozytorium.
- Wyniki testów odzwierciedlają rzeczywiste działanie; wykryte błędy nie są ukrywane.

## Użycie narzędzi AI (jeżeli dotyczy)

- **Narzędzie i zakres wsparcia:** Gemini – pomoc przy konfiguracji obsługi błędów `AsyncStorage` w Zustand, wyjaśnienie błędu typów TypeScript (`ListEmptyComponent`) oraz korekta sformułowań w sprawozdaniu.
- **Jak zweryfikowano wynik:** Uruchomienie aplikacji w Expo, sprawdzenie braku błędów w VS Code oraz ręczne wykonanie wszystkich testów manualnych wraz z testem zapisu po restarcie.
- **Elementy wykonane samodzielnie:** Wdrożenie operacji CRUD, walidacji i reguł biznesowych w projekcie, decyzja i wydzielenie stylów do osobnego pliku (`src/styles/index.ts`), konfiguracja środowiska, przeprowadzenie testów manualnych oraz praca z Git (gałęzie, commity, push).

**Warunki formalne:** sprawozdanie w Markdown, czytelne odnośniki do działającego kodu i diagramów, zrzuty ekranu renderujące się w repozytorium, identyfikacja autora i projektu. Oceniana jest zarówno implementacja, jak i zdolność wyjaśnienia własnych decyzji. Brak dowodów wykonania może ograniczyć liczbę punktów.
