// Small UI dictionary for shared chrome (menus, drawers, bottom navigation). Page bodies stay English.
const BN = {
  'Overview': 'ওভারভিউ', 'Tables': 'টেবিল', 'Verify': 'ভেরিফাই', 'Profile': 'প্রোফাইল', 'Leave': 'ছুটি', 'Kitchen': 'কিচেন', 'Completed': 'সম্পন্ন', 'Inventory': 'ইনভেন্টরি', 'More': 'আরও',
  'Waiter Profile': 'ওয়েটার প্রোফাইল', 'Chef Profile': 'শেফ প্রোফাইল', 'Home — public restaurant website': 'হোম — রেস্টুরেন্ট ওয়েবসাইট', 'Preferences': 'পছন্দসমূহ', 'Language': 'ভাষা',
  'Light': 'লাইট', 'Dark': 'ডার্ক', 'Log out': 'লগ আউট',
}
export const tr = (lang, s) => (lang === 'bn' && BN[s]) || s
