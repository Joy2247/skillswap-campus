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
