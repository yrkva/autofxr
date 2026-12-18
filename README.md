# Autofixer – ekran główny

Zadanie rekrutacyjne: ekran główny aplikacji dla kierowcy. Odpowiada na jedno pytanie: czego moje auto potrzebuje w następnej kolejności i ile to będzie kosztować.

Expo SDK 58, React Native 0.88, TypeScript. Bez backendu i logowania; dane przykładowe są w `src/data/garage.json`.

## Jak uruchomić w emulatorze

### Wymagania

- Node.js 22.13 lub nowszy (z linii 22), albo 24.3 lub nowszy
- iOS: macOS z Xcode i Symulatorem iOS
- Android: Android Studio z utworzonym urządzeniem wirtualnym (AVD)

Nie trzeba budować aplikacji natywnie. Projekt działa w Expo Go, które Expo samo instaluje w emulatorze przy pierwszym uruchomieniu.

### Kroki

```bash
npm install
npx expo start
```

Gdy serwer wystartuje, w tym samym terminalu naciśnij:

- `i`, żeby otworzyć aplikację w Symulatorze iOS
- `a`, żeby otworzyć ją w emulatorze Androida

Można też uruchomić od razu wybraną platformę:

```bash
npm run ios
npm run android
```

Jeśli po zmianie zależności coś wygląda nie tak, wyczyść pamięć podręczną bundlera:

```bash
npx expo start --clear
```

### Na telefonie

Haptyki nie da się poczuć w emulatorze. Żeby ją sprawdzić, zainstaluj Expo Go na telefonie, podłącz go do tej samej sieci Wi-Fi co komputer i zeskanuj kod QR z terminala.

## Warto wiedzieć przy testowaniu

- **Drawer.** Otwiera go przycisk „Skąd ta kwota?”. Zamyka się przeciągnięciem w dół, dotknięciem tła albo przyciskiem zamknięcia. Tekst doradcy jest przy każdym otwarciu inny.
- **Kup części.** Przycisk rozwija się w kartę z listą części. Dotknięcie poza kartą ją zamyka.

## Sprawdzenie kodu

```bash
npm run typecheck
npm run lint
```

## Zdjęcia

- Tarcza hamulcowa: „Disc brakes”, autor Envy fstop, Wikimedia Commons, licencja CC BY-SA 4.0. Zdjęcie zostało przycięte.
- Mazda 3: autor OSX, Wikimedia Commons, domena publiczna.

## Co dalej

- Suwak na osi czasu: ile auto będzie kosztować w ciągu miesiąca, pół roku albo roku, czyli suma prac, które wypadają w tym okresie.
- Ilustracja części w drawerze: co dokładnie jest wymieniane i po co.
- Prawdziwy koszyk i zakup w sklepie Autofixer zamiast lokalnego stanu.
- Dane auta z konta (przebieg, historia serwisowa) zamiast danych przykładowych.
- Sprawdzenie na Androidzie: testowałem tylko iOS.
