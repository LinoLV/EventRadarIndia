export interface Category {
  name: string;
  slug: string;
  emoji: string;
  blurb: string;
}

export const CATEGORIES: Category[] = [
  { name: 'Music & Concerts', slug: 'music-concerts', emoji: '🎵', blurb: 'Live gigs, classical shows and festivals.' },
  { name: 'Festivals', slug: 'festivals', emoji: '🪔', blurb: 'Cultural, religious and seasonal celebrations.' },
  { name: 'Technology & Startups', slug: 'technology-startups', emoji: '🚀', blurb: 'Tech meetups, hackathons and startup summits.' },
  { name: 'Conferences', slug: 'conferences', emoji: '🎤', blurb: 'Industry conferences and large gatherings.' },
  { name: 'Workshops', slug: 'workshops', emoji: '🛠️', blurb: 'Hands-on learning sessions.' },
  { name: 'Art & Culture', slug: 'art-culture', emoji: '🎨', blurb: 'Exhibitions, theatre, dance and heritage.' },
  { name: 'Food & Drink', slug: 'food-drink', emoji: '🍛', blurb: 'Food festivals, tastings and pop-ups.' },
  { name: 'Sports', slug: 'sports', emoji: '🏏', blurb: 'Matches, marathons and fitness events.' },
  { name: 'Education', slug: 'education', emoji: '📚', blurb: 'Seminars, open days and learning fairs.' },
  { name: 'Business & Networking', slug: 'business-networking', emoji: '🤝', blurb: 'Mixers, expos and professional meetups.' },
  { name: 'Entertainment', slug: 'entertainment', emoji: '🎭', blurb: 'Comedy, cinema and live shows.' },
  { name: 'Community Events', slug: 'community-events', emoji: '🏘️', blurb: 'Local drives, meetups and volunteer events.' },
];

export const CATEGORY_NAMES = CATEGORIES.map((c) => c.name);

export function categoryBySlug(slug: string): Category | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}

export function categorySlug(name: string): string {
  return name.toLowerCase().replace(/&/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export interface CityInfo {
  name: string;
  slug: string;
  state: string;
  popular?: boolean;
}

export const POPULAR_CITIES: CityInfo[] = [
  { name: 'Mumbai', slug: 'mumbai', state: 'Maharashtra', popular: true },
  { name: 'Delhi', slug: 'delhi', state: 'Delhi', popular: true },
  { name: 'Bengaluru', slug: 'bengaluru', state: 'Karnataka', popular: true },
  { name: 'Chennai', slug: 'chennai', state: 'Tamil Nadu', popular: true },
  { name: 'Hyderabad', slug: 'hyderabad', state: 'Telangana', popular: true },
  { name: 'Kochi', slug: 'kochi', state: 'Kerala', popular: true },
  { name: 'Thiruvananthapuram', slug: 'thiruvananthapuram', state: 'Kerala', popular: true },
  { name: 'Kolkata', slug: 'kolkata', state: 'West Bengal', popular: true },
  { name: 'Pune', slug: 'pune', state: 'Maharashtra', popular: true },
  { name: 'Jaipur', slug: 'jaipur', state: 'Rajasthan', popular: true },
  { name: 'Ahmedabad', slug: 'ahmedabad', state: 'Gujarat', popular: true },
  { name: 'Goa', slug: 'goa', state: 'Goa', popular: true },
];

export const CITY_SUGGESTIONS: string[] = [
  ...POPULAR_CITIES.map((c) => c.name),
  'Agra', 'Ajmer', 'Amritsar', 'Aurangabad', 'Bhopal', 'Bhubaneswar', 'Chandigarh', 'Coimbatore',
  'Cuttack', 'Dehradun', 'Dharamshala', 'Faridabad', 'Ghaziabad', 'Gurugram', 'Guwahati', 'Gwalior',
  'Indore', 'Jabalpur', 'Jaisalmer', 'Jammu', 'Jodhpur', 'Kanpur', 'Lucknow', 'Ludhiana', 'Madurai',
  'Mangaluru', 'Mysuru', 'Nagpur', 'Nashik', 'Noida', 'Patna', 'Pondicherry', 'Prayagraj', 'Raipur',
  'Rajkot', 'Ranchi', 'Shillong', 'Shimla', 'Siliguri', 'Srinagar', 'Surat', 'Thrissur', 'Tiruchirappalli',
  'Udaipur', 'Vadodara', 'Varanasi', 'Vijayawada', 'Visakhapatnam', 'Online',
];

export function citySlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function titleCaseSlug(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ') || 'India';
}

export const INDIAN_STATES: string[] = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat',
  'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra',
  'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Jammu and Kashmir',
  'Ladakh', 'Lakshadweep', 'Puducherry',
];

export function stateForCity(city: string): string | undefined {
  return POPULAR_CITIES.find((c) => c.name.toLowerCase() === city.trim().toLowerCase())?.state;
}
