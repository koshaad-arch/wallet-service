import 'package:flutter/material.dart';

import '../cuisines.dart';
import '../state.dart';
import '../widgets.dart';

/// Three quick screens: family size, food preferences, pantry staples.
class OnboardingScreen extends StatefulWidget {
  const OnboardingScreen({super.key});
  @override
  State<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends State<OnboardingScreen> {
  final controller = PageController();
  int page = 0;

  @override
  void dispose() {
    controller.dispose();
    super.dispose();
  }

  void next() {
    if (page < 3) {
      controller.nextPage(duration: const Duration(milliseconds: 300), curve: Curves.easeOut);
    } else {
      AppScope.read(context).completeOnboarding();
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final theme = Theme.of(context);
    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            Align(
              alignment: Alignment.centerRight,
              child: TextButton(onPressed: () => state.completeOnboarding(), child: const Text('Skip')),
            ),
            Expanded(
              child: PageView(
                controller: controller,
                onPageChanged: (p) => setState(() => page = p),
                children: [
                  _Page(
                    emoji: '🍛',
                    title: 'Welcome to Rasoi',
                    subtitle: 'Tell us what is in your kitchen and we will suggest Indian vegetarian meals for your family, with nutrition.',
                    child: Column(
                      children: const [
                        _Bullet(Icons.kitchen, 'Type, tap or speak your ingredients'),
                        _Bullet(Icons.lunch_dining, 'Pick lunch or dinner'),
                        _Bullet(Icons.groups, 'Tell us how many adults and kids'),
                        _Bullet(Icons.restaurant_menu, 'Get complete meals, ready to cook'),
                      ],
                    ),
                  ),
                  _Page(
                    emoji: '👨‍👩‍👧',
                    title: 'Who do you usually cook for?',
                    subtitle: 'You can change this every time you cook.',
                    child: Column(
                      children: [
                        CounterRow(
                          label: 'Adults',
                          icon: Icons.person,
                          value: state.adults,
                          onChanged: (v) => state.setFamily(v, state.kids),
                        ),
                        CounterRow(
                          label: 'Kids',
                          hint: 'Under 12',
                          icon: Icons.child_care,
                          value: state.kids,
                          onChanged: (v) => state.setFamily(state.adults, v),
                        ),
                        if (state.kids > 0)
                          SwitchListTile(
                            contentPadding: EdgeInsets.zero,
                            title: const Text('Keep it mild for kids'),
                            value: state.kidFriendly,
                            onChanged: state.setKidFriendly,
                          ),
                      ],
                    ),
                  ),
                  _Page(
                    emoji: '🥗',
                    title: 'Any food preferences?',
                    subtitle: 'We will only show recipes that match. Leave empty if none.',
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('Home cuisine', style: theme.textTheme.titleMedium),
                        const SizedBox(height: 8),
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
                        const SizedBox(height: 20),
                        Text('Diet', style: theme.textTheme.titleMedium),
                        const SizedBox(height: 8),
                        Wrap(
                          spacing: 8,
                          runSpacing: 8,
                          children: kDietLabels.entries
                              .map((e) => FilterChip(
                                    label: Text(e.value),
                                    selected: state.diets.contains(e.key),
                                    onSelected: (_) => state.toggleDiet(e.key),
                                  ))
                              .toList(),
                        ),
                        const SizedBox(height: 20),
                        Text('Allergies — avoid', style: theme.textTheme.titleMedium),
                        const SizedBox(height: 8),
                        Wrap(
                          spacing: 8,
                          runSpacing: 8,
                          children: kAllergyLabels.entries
                              .map((e) => FilterChip(
                                    label: Text(e.value),
                                    selected: state.allergies.contains(e.key),
                                    onSelected: (_) => state.toggleAllergy(e.key),
                                  ))
                              .toList(),
                        ),
                      ],
                    ),
                  ),
                  _Page(
                    emoji: '🫙',
                    title: 'What do you always have?',
                    subtitle: 'Tap your everyday staples. We will count them as available, so you only type the fresh stuff.',
                    child: Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: kStaples
                          .map((p) => FilterChip(
                                label: Text(p.label),
                                selected: state.pantry.contains(p),
                                onSelected: (_) => state.togglePantry(p),
                              ))
                          .toList(),
                    ),
                  ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(24, 8, 24, 24),
              child: Row(
                children: [
                  Row(
                    children: List.generate(
                      4,
                      (i) => AnimatedContainer(
                        duration: const Duration(milliseconds: 200),
                        margin: const EdgeInsets.only(right: 6),
                        width: i == page ? 22 : 8,
                        height: 8,
                        decoration: BoxDecoration(
                          color: i == page ? theme.colorScheme.primary : theme.colorScheme.outlineVariant,
                          borderRadius: BorderRadius.circular(4),
                        ),
                      ),
                    ),
                  ),
                  const Spacer(),
                  FilledButton(
                    onPressed: next,
                    style: FilledButton.styleFrom(minimumSize: const Size(140, 52)),
                    child: Text(page < 3 ? 'Next' : 'Start cooking'),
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

class _Page extends StatelessWidget {
  const _Page({required this.emoji, required this.title, required this.subtitle, required this.child});
  final String emoji;
  final String title;
  final String subtitle;
  final Widget child;
  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return SingleChildScrollView(
      padding: const EdgeInsets.symmetric(horizontal: 24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(emoji, style: const TextStyle(fontSize: 64)),
          const SizedBox(height: 12),
          Text(title, style: theme.textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.bold)),
          const SizedBox(height: 8),
          Text(subtitle, style: theme.textTheme.bodyLarge),
          const SizedBox(height: 24),
          child,
        ],
      ),
    );
  }
}

class _Bullet extends StatelessWidget {
  const _Bullet(this.icon, this.text);
  final IconData icon;
  final String text;
  @override
  Widget build(BuildContext context) => ListTile(
        contentPadding: EdgeInsets.zero,
        leading: CircleAvatar(child: Icon(icon)),
        title: Text(text),
      );
}
