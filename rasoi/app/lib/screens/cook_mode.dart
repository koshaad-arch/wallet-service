import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:wakelock_plus/wakelock_plus.dart';

import '../models.dart';
import '../state.dart';
import '../widgets.dart';

/// Hands-free friendly, one step at a time, screen stays on, built-in timers.
class CookModeScreen extends StatefulWidget {
  const CookModeScreen({super.key, required this.recipe});
  final RecipeDetail recipe;
  @override
  State<CookModeScreen> createState() => _CookModeScreenState();
}

class _CookModeScreenState extends State<CookModeScreen> {
  final pages = PageController();
  int index = 0;
  Timer? timer;
  int remaining = 0; // seconds
  int timerTotal = 0;

  @override
  void initState() {
    super.initState();
    WakelockPlus.enable();
  }

  @override
  void dispose() {
    timer?.cancel();
    pages.dispose();
    WakelockPlus.disable();
    super.dispose();
  }

  /// Finds "10 minutes", "8–10 minutes", "2 whistles", "30 seconds" in a step.
  int? minutesIn(String step) {
    final m = RegExp(r'(\d+)(?:\s*[–-]\s*(\d+))?\s*(minutes?|mins?|hours?)', caseSensitive: false).firstMatch(step);
    if (m == null) return null;
    final a = int.parse(m.group(1)!);
    final b = m.group(2) == null ? a : int.parse(m.group(2)!);
    final v = b > a ? b : a;
    final unit = m.group(3)!.toLowerCase();
    final mins = unit.startsWith('hour') ? v * 60 : v;
    return mins > 0 && mins <= 600 ? mins : null;
  }

  void startTimer(int minutes) {
    timer?.cancel();
    setState(() {
      timerTotal = minutes * 60;
      remaining = timerTotal;
    });
    timer = Timer.periodic(const Duration(seconds: 1), (t) {
      if (!mounted) return;
      if (remaining <= 1) {
        t.cancel();
        setState(() => remaining = 0);
        HapticFeedback.heavyImpact();
        SystemSound.play(SystemSoundType.alert);
        showDialog<void>(
          context: context,
          builder: (_) => AlertDialog(
            title: const Text('⏰ Time is up!'),
            content: const Text('Check your dish and move to the next step.'),
            actions: [TextButton(onPressed: () => Navigator.pop(context), child: const Text('OK'))],
          ),
        );
      } else {
        setState(() => remaining--);
      }
    });
  }

  String fmt(int s) => '${(s ~/ 60).toString().padLeft(2, '0')}:${(s % 60).toString().padLeft(2, '0')}';

  void showIngredients() {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      isScrollControlled: true,
      builder: (_) => DraggableScrollableSheet(
        expand: false,
        initialChildSize: 0.6,
        builder: (context, controller) => ListView(
          controller: controller,
          padding: const EdgeInsets.all(16),
          children: [
            Text('Ingredients (${widget.recipe.servings} servings)', style: Theme.of(context).textTheme.titleLarge),
            const SizedBox(height: 8),
            ...widget.recipe.ingredients.map((i) => Padding(
                  padding: const EdgeInsets.symmetric(vertical: 4),
                  child: Text('• ${i.display}', style: Theme.of(context).textTheme.bodyLarge),
                )),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final steps = widget.recipe.steps;
    final theme = Theme.of(context);
    final last = index == steps.length - 1;
    return Scaffold(
      appBar: AppBar(
        title: Text(widget.recipe.name, maxLines: 1, overflow: TextOverflow.ellipsis),
        actions: [IconButton(tooltip: 'Ingredients', icon: const Icon(Icons.list_alt), onPressed: showIngredients)],
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(6),
          child: LinearProgressIndicator(value: steps.isEmpty ? 0 : (index + 1) / steps.length),
        ),
      ),
      body: SafeArea(
        child: Column(
          children: [
            Expanded(
              child: PageView.builder(
                controller: pages,
                itemCount: steps.length,
                onPageChanged: (i) => setState(() => index = i),
                itemBuilder: (context, i) {
                  final mins = minutesIn(steps[i]);
                  return SingleChildScrollView(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('Step ${i + 1} of ${steps.length}', style: theme.textTheme.titleMedium?.copyWith(color: theme.colorScheme.primary)),
                        const SizedBox(height: 16),
                        Text(steps[i], style: theme.textTheme.headlineSmall?.copyWith(height: 1.4)),
                        const SizedBox(height: 24),
                        if (mins != null)
                          FilledButton.tonalIcon(
                            onPressed: () => startTimer(mins),
                            icon: const Icon(Icons.timer),
                            label: Text('Start ${minutesLabel(mins)} timer'),
                          ),
                      ],
                    ),
                  );
                },
              ),
            ),
            if (remaining > 0)
              Card(
                margin: const EdgeInsets.symmetric(horizontal: 16),
                color: theme.colorScheme.primaryContainer,
                child: ListTile(
                  leading: SizedBox(
                    width: 36,
                    height: 36,
                    child: CircularProgressIndicator(value: timerTotal == 0 ? 0 : remaining / timerTotal),
                  ),
                  title: Text(fmt(remaining), style: theme.textTheme.headlineMedium),
                  subtitle: const Text('Timer running'),
                  trailing: IconButton(
                    icon: const Icon(Icons.stop_circle),
                    onPressed: () {
                      timer?.cancel();
                      setState(() => remaining = 0);
                    },
                  ),
                ),
              ),
            Padding(
              padding: const EdgeInsets.all(16),
              child: Row(
                children: [
                  Expanded(
                    child: OutlinedButton.icon(
                      style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(56)),
                      onPressed: index == 0 ? null : () => pages.previousPage(duration: const Duration(milliseconds: 250), curve: Curves.easeOut),
                      icon: const Icon(Icons.arrow_back),
                      label: const Text('Back'),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: FilledButton.icon(
                      style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(56)),
                      onPressed: () {
                        if (!last) {
                          pages.nextPage(duration: const Duration(milliseconds: 250), curve: Curves.easeOut);
                          return;
                        }
                        final messenger = ScaffoldMessenger.of(context);
                        AppScope.read(context).markCooked(widget.recipe);
                        Navigator.of(context).pop();
                        messenger.showSnackBar(SnackBar(content: Text('🎉 Enjoy your ${widget.recipe.name}!')));
                      },
                      icon: Icon(last ? Icons.check : Icons.arrow_forward),
                      label: Text(last ? 'Done!' : 'Next'),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
