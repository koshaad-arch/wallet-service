import 'package:flutter/material.dart';

import 'screens/home_shell.dart';
import 'screens/onboarding.dart';
import 'state.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const BootApp());
}

/// Shows a short splash while the bundled recipe database is prepared (first launch only takes a few seconds).
class BootApp extends StatefulWidget {
  const BootApp({super.key});
  @override
  State<BootApp> createState() => _BootAppState();
}

class _BootAppState extends State<BootApp> {
  late final Future<AppState> _boot = _init();

  Future<AppState> _init() async {
    final s = AppState();
    await s.load();
    return s;
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<AppState>(
      future: _boot,
      builder: (context, snap) {
        if (snap.hasData) return RasoiApp(state: snap.data!);
        return MaterialApp(
          debugShowCheckedModeBanner: false,
          theme: _light,
          darkTheme: _dark,
          home: Scaffold(
            body: Center(
              child: Padding(
                padding: const EdgeInsets.all(32),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Text('🍛', style: TextStyle(fontSize: 72)),
                    const SizedBox(height: 16),
                    Text('Rasoi', style: _light.textTheme.headlineMedium),
                    const SizedBox(height: 24),
                    if (snap.hasError)
                      Text('Could not open the recipe book: ${snap.error}', textAlign: TextAlign.center)
                    else ...[
                      const CircularProgressIndicator(),
                      const SizedBox(height: 16),
                      const Text('Getting 100,000 recipes ready…', textAlign: TextAlign.center),
                    ],
                  ],
                ),
              ),
            ),
          ),
        );
      },
    );
  }
}

ThemeData buildTheme(Brightness b) {
  final scheme = ColorScheme.fromSeed(seedColor: const Color(0xFFE8710A), brightness: b);
  return ThemeData(colorScheme: scheme, useMaterial3: true, visualDensity: VisualDensity.standard);
}

final ThemeData _light = buildTheme(Brightness.light);
final ThemeData _dark = buildTheme(Brightness.dark);

class RasoiApp extends StatelessWidget {
  const RasoiApp({super.key, required this.state});
  final AppState state;

  @override
  Widget build(BuildContext context) {
    return AppScope(
      state: state,
      child: ListenableBuilder(
        listenable: state,
        builder: (context, _) => MaterialApp(
          title: 'Rasoi',
          debugShowCheckedModeBanner: false,
          themeMode: state.themeMode,
          theme: _light,
          darkTheme: _dark,
          home: state.onboarded ? const HomeShell() : const OnboardingScreen(),
        ),
      ),
    );
  }
}
