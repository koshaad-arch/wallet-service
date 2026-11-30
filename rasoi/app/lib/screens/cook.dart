import 'package:flutter/material.dart';
import 'package:speech_to_text/speech_to_text.dart' as stt;

import '../cuisines.dart';
import '../models.dart';
import '../state.dart';
import '../widgets.dart';
import 'pantry.dart';
import 'results.dart';
import 'settings.dart';

/// The main, one-page flow: ingredients → meal → family → suggestions.
class CookScreen extends StatefulWidget {
  const CookScreen({super.key});
  @override
  State<CookScreen> createState() => _CookScreenState();
}

const List<IngredientPick> kQuickAdd = [
  IngredientPick('potato', 'Aloo'),
  IngredientPick('onion', 'Pyaz'),
  IngredientPick('tomato', 'Tamatar'),
  IngredientPick('paneer', 'Paneer'),
  IngredientPick('cauliflower', 'Gobi'),
  IngredientPick('okra', 'Bhindi'),
  IngredientPick('spinach', 'Palak'),
  IngredientPick('peas', 'Matar'),
  IngredientPick('capsicum', 'Shimla mirch'),
  IngredientPick('brinjal', 'Baingan'),
  IngredientPick('bottle_gourd', 'Lauki'),
  IngredientPick('carrot', 'Gajar'),
  IngredientPick('curd', 'Dahi'),
  IngredientPick('besan', 'Besan'),
  IngredientPick('chickpeas', 'Chole'),
  IngredientPick('rajma', 'Rajma'),
  IngredientPick('mushroom', 'Mushroom'),
  IngredientPick('sweet_corn', 'Corn'),
];

class _CookScreenState extends State<CookScreen> {
  final text = TextEditingController();
  final focus = FocusNode();
  final speech = stt.SpeechToText();
  bool listening = false;
  String meal = mealForNow();
  late int adults;
  late int kids;
  bool quick = false;
  bool highProtein = false;

  @override
  void initState() {
    super.initState();
    final s = AppScope.read(context);
    adults = s.adults;
    kids = s.kids;
    text.addListener(() => setState(() {}));
    focus.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    text.dispose();
    focus.dispose();
    speech.stop();
    super.dispose();
  }

  void addTyped(AppState state) {
    final t = text.text.trim();
    if (t.isEmpty) return;
    final parsed = state.parseSpoken(t);
    if (parsed.isEmpty) {
      state.addCurrent(IngredientPick(t.toLowerCase(), t));
    } else {
      parsed.forEach(state.addCurrent);
    }
    text.clear();
  }

  Future<void> toggleVoice(AppState state) async {
    if (listening) {
      await speech.stop();
      setState(() => listening = false);
      return;
    }
    final ok = await speech.initialize(
      onStatus: (s) {
        if (s == 'done' || s == 'notListening') {
          if (mounted) setState(() => listening = false);
        }
      },
      onError: (_) {
        if (mounted) setState(() => listening = false);
      },
    );
    if (!mounted) return;
    if (!ok) {
      showSnack(context, 'Voice input is not available on this device.');
      return;
    }
    setState(() => listening = true);
    await speech.listen(
      localeId: 'en_IN',
      listenFor: const Duration(seconds: 12),
      onResult: (r) {
        if (!r.finalResult) {
          text.text = r.recognizedWords;
          return;
        }
        final picks = state.parseSpoken(r.recognizedWords);
        for (final p in picks) {
          state.addCurrent(p);
        }
        text.clear();
        if (mounted) {
          setState(() => listening = false);
          showSnack(context, picks.isEmpty ? 'Did not catch any ingredients. Try again or type them.' : 'Added ${picks.map((e) => e.label).join(', ')}');
        }
      },
    );
  }

  void suggest(AppState state) {
    if (text.text.trim().isNotEmpty) addTyped(state);
    state.setFamily(adults, kids);
    final filters = <String, String>{
      ...state.prefFilters,
      'home_cuisine': state.homeCuisine,
      if (quick) 'max_time': '30',
      if (highProtein) 'min_protein': '12',
    };
    Navigator.of(context).push(MaterialPageRoute(
      builder: (_) => ResultsScreen(meal: meal, adults: adults, kids: kids, filters: filters),
    ));
  }

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final theme = Theme.of(context);
    final suggestions = state.searchIngredients(text.text, limit: 6);
    final quickLeft = kQuickAdd.where((p) => !state.current.contains(p)).take(12).toList();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Rasoi'),
        actions: [
          IconButton(
            tooltip: 'Settings',
            icon: const Icon(Icons.settings_outlined),
            onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const SettingsScreen())),
          ),
        ],
      ),
      body: GestureDetector(
        onTap: () => focus.unfocus(),
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 4, 16, 120),
          children: [
            Text('What is in your kitchen?', style: theme.textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.bold)),
            const SizedBox(height: 4),
            Text('Type in English or Hindi — aloo, pyaz, bhindi… or tap the mic.', style: theme.textTheme.bodyMedium),
            const SizedBox(height: 12),
            TextField(
              controller: text,
              focusNode: focus,
              textInputAction: TextInputAction.done,
              onSubmitted: (_) => addTyped(state),
              decoration: InputDecoration(
                hintText: listening ? 'Listening… say "aloo, matar, paneer"' : 'Add an ingredient',
                prefixIcon: const Icon(Icons.search),
                filled: true,
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(28), borderSide: BorderSide.none),
                suffixIcon: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    if (text.text.isNotEmpty)
                      IconButton(icon: const Icon(Icons.add_circle), tooltip: 'Add', onPressed: () => addTyped(state)),
                    IconButton(
                      tooltip: 'Speak ingredients',
                      icon: Icon(listening ? Icons.mic : Icons.mic_none, color: listening ? Colors.red : null),
                      onPressed: () => toggleVoice(state),
                    ),
                  ],
                ),
              ),
            ),
            if (suggestions.isNotEmpty && focus.hasFocus)
              Card(
                margin: const EdgeInsets.only(top: 6),
                child: Column(
                  children: suggestions
                      .map((s) => ListTile(
                            dense: true,
                            leading: const Icon(Icons.add),
                            title: Text(state.labelFor(s.ing, s.matched)),
                            subtitle: s.ing.aliases.isEmpty
                                ? null
                                : Text(s.ing.aliases.take(4).join(' · '), maxLines: 1, overflow: TextOverflow.ellipsis),
                            onTap: () {
                              state.addCurrent(IngredientPick(s.ing.key, state.labelFor(s.ing, s.matched)));
                              text.clear();
                            },
                          ))
                      .toList(),
                ),
              ),
            const SizedBox(height: 12),
            if (state.current.isNotEmpty) ...[
              Row(
                children: [
                  Text('You have (${state.current.length})', style: theme.textTheme.titleSmall),
                  const Spacer(),
                  TextButton(onPressed: state.clearCurrent, child: const Text('Clear')),
                ],
              ),
              Wrap(
                spacing: 8,
                runSpacing: 4,
                children: state.current
                    .map((p) => InputChip(
                          label: Text(p.label),
                          onDeleted: () => state.removeCurrent(p),
                          backgroundColor: theme.colorScheme.primaryContainer,
                        ))
                    .toList(),
              ),
              const SizedBox(height: 8),
            ],
            Text('Quick add', style: theme.textTheme.titleSmall),
            const SizedBox(height: 6),
            Wrap(
              spacing: 8,
              runSpacing: 4,
              children: quickLeft
                  .map((p) => ActionChip(avatar: const Icon(Icons.add, size: 16), label: Text(p.label), onPressed: () => state.addCurrent(p)))
                  .toList(),
            ),
            const SizedBox(height: 4),
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              secondary: const Icon(Icons.kitchen_outlined),
              title: const Text('Include my pantry staples'),
              subtitle: Text(state.pantry.isEmpty ? 'None set — tap Edit to add rice, atta, dal…' : state.pantry.map((e) => e.label).join(', '),
                  maxLines: 1, overflow: TextOverflow.ellipsis),
              value: state.usePantry,
              onChanged: state.setUsePantry,
            ),
            Align(
              alignment: Alignment.centerLeft,
              child: TextButton.icon(
                onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const PantryScreen())),
                icon: const Icon(Icons.edit, size: 18),
                label: const Text('Edit pantry'),
              ),
            ),
            const Divider(height: 28),
            Text('Which meal?', style: theme.textTheme.titleLarge?.copyWith(fontWeight: FontWeight.bold)),
            const SizedBox(height: 10),
            GridView.count(
              crossAxisCount: 4,
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              mainAxisSpacing: 8,
              crossAxisSpacing: 8,
              childAspectRatio: 0.95,
              children: ['breakfast', 'lunch', 'snack', 'dinner'].map((m) {
                final sel = meal == m;
                return Material(
                  color: sel ? theme.colorScheme.primary : theme.colorScheme.surfaceContainerHighest,
                  borderRadius: BorderRadius.circular(16),
                  child: InkWell(
                    borderRadius: BorderRadius.circular(16),
                    onTap: () => setState(() => meal = m),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text(kMealEmoji[m]!, style: const TextStyle(fontSize: 30)),
                        const SizedBox(height: 4),
                        Text(kMealLabel[m]!,
                            style: theme.textTheme.labelLarge?.copyWith(color: sel ? theme.colorScheme.onPrimary : null)),
                      ],
                    ),
                  ),
                );
              }).toList(),
            ),
            const Divider(height: 28),
            Text('Which cuisine?', style: theme.textTheme.titleLarge?.copyWith(fontWeight: FontWeight.bold)),
            const SizedBox(height: 4),
            Text('We will suggest home-style meals from this cuisine.', style: theme.textTheme.bodyMedium),
            const SizedBox(height: 10),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: kCuisineGroups
                  .map((c) => ChoiceChip(
                        avatar: Text(c.emoji),
                        label: Text(c.label),
                        selected: state.homeCuisine == c.id,
                        onSelected: (_) => state.setHomeCuisine(c.id),
                      ))
                  .toList(),
            ),
            const Divider(height: 28),
            Text('Cooking for', style: theme.textTheme.titleLarge?.copyWith(fontWeight: FontWeight.bold)),
            CounterRow(label: 'Adults', icon: Icons.person, value: adults, onChanged: (v) => setState(() => adults = v)),
            CounterRow(label: 'Kids', hint: 'Under 12 · smaller portions', icon: Icons.child_care, value: kids, onChanged: (v) => setState(() => kids = v)),
            if (kids > 0)
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                secondary: const Text('🌶️', style: TextStyle(fontSize: 22)),
                title: const Text('Mild spice for kids'),
                value: state.kidFriendly,
                onChanged: state.setKidFriendly,
              ),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              runSpacing: 4,
              children: [
                FilterChip(label: const Text('⏱️ Under 30 min'), selected: quick, onSelected: (v) => setState(() => quick = v)),
                FilterChip(label: const Text('💪 High protein'), selected: highProtein, onSelected: (v) => setState(() => highProtein = v)),
                ...state.diets.map((d) => Chip(label: Text(kDietLabels[d] ?? d), avatar: const Icon(Icons.check, size: 16))),
              ],
            ),
          ],
        ),
      ),
      floatingActionButtonLocation: FloatingActionButtonLocation.centerFloat,
      floatingActionButton: SizedBox(
        width: MediaQuery.of(context).size.width - 32,
        height: 58,
        child: FilledButton.icon(
          onPressed: adults + kids == 0 ? null : () => suggest(state),
          icon: const Icon(Icons.restaurant_menu),
          label: Text(
            state.current.isEmpty && !(state.usePantry && state.pantry.isNotEmpty)
                ? 'Suggest ${kMealLabel[meal]!.toLowerCase()} ideas'
                : 'Suggest ${kMealLabel[meal]!.toLowerCase()} for ${familyLabel(adults, kids)}',
            style: const TextStyle(fontSize: 17),
          ),
        ),
      ),
    );
  }
}
