import 'package:flutter/material.dart';

import 'screens/home_shell.dart';
import 'screens/onboarding.dart';
import 'state.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final state = AppState();
  await state.load();
  runApp(RasoiApp(state: state));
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
