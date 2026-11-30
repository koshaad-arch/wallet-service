/// Cuisine choices shown in the app, mapped to the cuisine names used in the recipe book.
class CuisineGroup {
  const CuisineGroup(this.id, this.label, this.emoji, this.cuisines);
  final String id;
  final String label;
  final String emoji;
  final List<String> cuisines; // empty = any cuisine
}

const List<CuisineGroup> kCuisineGroups = [
  CuisineGroup('gujarati', 'Gujarati', '🥘', ['Gujarati', 'Kathiawadi', 'Surti', 'Kutchi', 'Mumbai']),
  CuisineGroup('maharashtrian', 'Maharashtrian / Mumbai', '🌊', [
    'Maharashtrian', 'Malvani', 'Kolhapuri', 'Khandeshi', 'Varhadi (Vidarbha)', 'Mumbai Street Food', 'Mumbai', 'Konkani (GSB)', 'Konkani', 'Konkan',
  ]),
  CuisineGroup('north', 'Punjabi / North Indian', '🫓', [
    'Punjabi', 'North Indian', 'North Indian (Restaurant-style)', 'North Indian (Dhaba-style)', 'North Indian (Tandoori)',
    'Uttar Pradesh (Homestyle)', 'Awadhi', 'Mughlai', 'Kashmiri', 'Kashmiri Pandit', 'Himachali', 'Kumaoni (Pahadi)', 'Delhi Street Food', 'Madhya Pradesh',
  ]),
  CuisineGroup('south', 'South Indian', '🥥', [
    'South Indian', 'South Indian (Restaurant-style)', 'Tamil', 'Tamil Brahmin', 'Chettinad', 'Kongunadu', 'Kerala', 'Kerala (Nadan)', 'Kerala (Sadya)',
    'Karnataka', 'Karnataka (Udupi)', 'Udupi', 'Mangalorean', 'Andhra', 'Telangana', 'Hyderabadi',
  ]),
  CuisineGroup('rajasthani', 'Rajasthani / Sindhi', '🏜️', ['Rajasthani', 'Sindhi']),
  CuisineGroup('east', 'Bengali / East', '🍚', ['Bengali', 'Odia', 'Bihari', 'Assamese', 'Kolkata Street Food']),
  CuisineGroup('indo_chinese', 'Indo-Chinese', '🥡', ['Indo-Chinese']),
  CuisineGroup('any', 'Any cuisine', '🍽️', []),
];

CuisineGroup cuisineById(String? id) =>
    kCuisineGroups.firstWhere((c) => c.id == id, orElse: () => kCuisineGroups.last);
