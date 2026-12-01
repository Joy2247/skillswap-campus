export const categoryGroups = [
  { label: 'Technology & academics', items: [
    { name: 'Tech', icon: '</>', tone: 'green' },
    { name: 'Data & AI', icon: '▥', tone: 'blue' },
    { name: 'Math & Statistics', icon: '∑', tone: 'violet' },
    { name: 'Science & Research', icon: '⚗︎', tone: 'green' },
    { name: 'Environment', icon: '❋', tone: 'green' },
  ] },
  { label: 'Creative & performing', items: [
    { name: 'Design', icon: '✺', tone: 'violet' },
    { name: 'Media', icon: '▶︎', tone: 'peach' },
    { name: 'Writing & Literature', icon: '✎', tone: 'blue' },
    { name: 'Music & Performance', icon: '♫', tone: 'pink' },
    { name: 'Crafts & DIY', icon: '◇', tone: 'peach' },
  ] },
  { label: 'Communication & careers', items: [
    { name: 'Languages', icon: 'Aa', tone: 'blue' },
    { name: 'Communication', icon: '“ ”', tone: 'violet' },
    { name: 'Career', icon: '✦', tone: 'gold' },
    { name: 'Business & Finance', icon: '₹', tone: 'gold' },
  ] },
  { label: 'Life & wellbeing', items: [
    { name: 'Lifestyle', icon: '◉', tone: 'pink' },
    { name: 'Sports & Fitness', icon: '↗', tone: 'green' },
  ] },
];

export const categories = categoryGroups.flatMap(group => group.items);

export const CARD_THEMES_BY_TONE = {
  peach: 'chrome-rose',
  green: 'mint-glow',
  blue: 'cobalt-ice',
  violet: 'bone-sand',
  gold: 'peach-linen',
  pink: 'velvet-fade',
};

export const CARD_THEME_BY_CATEGORY = {
  Tech: 'mint-glow',
  'Data & AI': 'cobalt-ice',
  'Math & Statistics': 'slate-indigo',
  'Science & Research': 'mint-glow',
  Environment: 'forest-slate',
  Design: 'bone-sand',
  Media: 'chrome-rose',
  'Writing & Literature': 'butter-cream',
  'Music & Performance': 'mauve-dusk',
  'Crafts & DIY': 'warm-blush',
  Languages: 'sky-mist',
  Communication: 'butter-cream',
  Career: 'peach-linen',
  'Business & Finance': 'peach-linen',
  Lifestyle: 'velvet-fade',
  'Sports & Fitness': 'sky-mist',
};

const themeByCategory = new Map(
  categories.map(({ name, tone }) => [name, CARD_THEME_BY_CATEGORY[name] || CARD_THEMES_BY_TONE[tone] || 'chrome-rose'])
);

export function cardThemeForCategory(categoryName) {
  return themeByCategory.get(categoryName) || 'chrome-rose';
}
