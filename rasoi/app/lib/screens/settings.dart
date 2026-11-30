import 'package:flutter/material.dart';

import '../api.dart';
import '../cuisines.dart';
import '../state.dart';
import '../widgets.dart';
import 'pantry.dart';

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});
  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  late final TextEditingController url;
  late final TextEditingController key;
  String? status;
  bool testing = false;

  @override
  void initState() {
    super.initState();
    final s = AppScope.read(context);
    url = TextEditingController(text: s.apiBase);
    key = TextEditingController(text: s.apiKey);
  }

  @override
  void dispose() {
    url.dispose();
    key.dispose();
    super.dispose();
  }

  Future<void> test() async {
    setState(() {
      testing = true;
      status = null;
    });
    try {
      final ok = await ApiClient(url.text.trim(), apiKey: key.text.trim()).ping();
      status = ok ? '✅ Connected' : '⚠️ Unexpected response';
      if (ok && mounted) await AppScope.read(context).setServer(url.text, key.text);
    } catch (e) {
      status = '❌ $e';
    }
    if (mounted) setState(() => testing = false);
  }

  @override
  Widget build(BuildContext context) {
    final s = AppScope.of(context);
    final theme = Theme.of(context);
    Widget header(String t) => Padding(
          padding: const EdgeInsets.fromLTRB(16, 20, 16, 6),
          child: Text(t, style: theme.textTheme.titleMedium?.copyWith(color: theme.colorScheme.primary)),
        );
    return Scaffold(
      appBar: AppBar(title: const Text('Settings')),
      body: ListView(
        padding: const EdgeInsets.only(bottom: 32),
        children: [
          header('Family'),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Column(
              children: [
                CounterRow(label: 'Adults', icon: Icons.person, value: s.adults, onChanged: (v) => s.setFamily(v, s.kids)),
                CounterRow(label: 'Kids', icon: Icons.child_care, value: s.kids, onChanged: (v) => s.setFamily(s.adults, v)),
              ],
            ),
          ),
          SwitchListTile(title: const Text('Mild spice when cooking for kids'), value: s.kidFriendly, onChanged: s.setKidFriendly),
          header('Home cuisine'),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Wrap(
              spacing: 8,
              runSpacing: 8,
              children: kCuisineGroups
                  .map((c) => ChoiceChip(
                        avatar: Text(c.emoji),
                        label: Text(c.label),
                        selected: s.homeCuisine == c.id,
                        onSelected: (_) => s.setHomeCuisine(c.id),
                      ))
                  .toList(),
            ),
          ),
          header('Diet'),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Wrap(
              spacing: 8,
              runSpacing: 8,
              children: kDietLabels.entries
                  .map((e) => FilterChip(label: Text(e.value), selected: s.diets.contains(e.key), onSelected: (_) => s.toggleDiet(e.key)))
                  .toList(),
            ),
          ),
          header('Allergies — avoid'),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Wrap(
              spacing: 8,
              runSpacing: 8,
              children: kAllergyLabels.entries
                  .map((e) => FilterChip(label: Text(e.value), selected: s.allergies.contains(e.key), onSelected: (_) => s.toggleAllergy(e.key)))
                  .toList(),
            ),
          ),
          header('Kitchen'),
          ListTile(
            leading: const Icon(Icons.kitchen),
            title: const Text('My pantry staples'),
            subtitle: Text(s.pantry.isEmpty ? 'None' : s.pantry.map((e) => e.label).join(', '), maxLines: 2, overflow: TextOverflow.ellipsis),
            trailing: const Icon(Icons.chevron_right),
            onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const PantryScreen())),
          ),
          header('Appearance'),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: SegmentedButton<ThemeMode>(
              segments: const [
                ButtonSegment(value: ThemeMode.system, label: Text('Auto'), icon: Icon(Icons.brightness_auto)),
                ButtonSegment(value: ThemeMode.light, label: Text('Light'), icon: Icon(Icons.light_mode)),
                ButtonSegment(value: ThemeMode.dark, label: Text('Dark'), icon: Icon(Icons.dark_mode)),
              ],
              selected: {s.themeMode},
              onSelectionChanged: (v) => s.setTheme(v.first),
            ),
          ),
          header('Recipes'),
          SwitchListTile(
            secondary: const Icon(Icons.cloud_outlined),
            title: const Text('Use an online recipe server'),
            subtitle: Text(s.useServer
                ? 'Getting recipes from ${s.apiBase}'
                : 'Off — all 100,000 recipes are built into the app and work offline'),
            value: s.useServer,
            onChanged: (v) => s.setUseServer(v),
          ),
          if (s.useServer) Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                TextField(
                  controller: url,
                  keyboardType: TextInputType.url,
                  decoration: const InputDecoration(labelText: 'API address', hintText: 'http://192.168.1.20:3000/api/v1', border: OutlineInputBorder()),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: key,
                  decoration: const InputDecoration(labelText: 'API key (if your server needs one)', border: OutlineInputBorder()),
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    FilledButton.icon(
                      onPressed: testing ? null : test,
                      icon: testing ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2)) : const Icon(Icons.wifi_tethering),
                      label: const Text('Test & save'),
                    ),
                    const SizedBox(width: 12),
                    Expanded(child: Text(status ?? '', maxLines: 3)),
                  ],
                ),
                const SizedBox(height: 6),
                Text('Emulator: http://10.0.2.2:3000/api/v1 · Phone on the same Wi-Fi: use your computer\'s IP address.',
                    style: theme.textTheme.bodySmall),
              ],
            ),
          ),
          header('About'),
          const ListTile(
            leading: Icon(Icons.info_outline),
            title: Text('Rasoi 1.0'),
            subtitle: Text('Nutrition values are estimates for guidance only. Check allergens before cooking for others.'),
          ),
          ListTile(
            leading: const Icon(Icons.restart_alt),
            title: const Text('Show the welcome tour again'),
            onTap: () {
              Navigator.of(context).popUntil((r) => r.isFirst);
              s.resetOnboarding();
            },
          ),
        ],
      ),
    );
  }
}
