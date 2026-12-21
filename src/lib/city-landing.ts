import { cities } from "@/data/cities";

export const CITY_LANDING_CATEGORIES = ["meditation", "manifestation", "mindfulness"] as const;
export type CityLandingCategorySlug = (typeof CITY_LANDING_CATEGORIES)[number];

type CityRecord = {
  city: string;
  state: string;
  country: string;
  timeZone?: string;
  localizedContent?: string;
  localizedServiceInformation?: string;
  updatedAt?: Date | string;
};

export type CityLandingLocation = CityRecord & {
  citySlug: string;
  stateSlug: string;
  countrySlug: string;
};

const cityRecords = cities as CityRecord[];

export function slugifyLocation(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const locationBySlug = new Map<string, CityLandingLocation>();
const locationsByState = new Map<string, CityLandingLocation[]>();

for (const record of cityRecords) {
  const citySlug = slugifyLocation(record.city);
  const stateSlug = slugifyLocation(record.state);
  const countrySlug = slugifyLocation(record.country);
  if (!citySlug || !stateSlug || !countrySlug) continue;

  const location: CityLandingLocation = { ...record, citySlug, stateSlug, countrySlug };
  const pathKey = `${countrySlug}/${stateSlug}/${citySlug}`;
  if (!locationBySlug.has(pathKey)) locationBySlug.set(pathKey, location);

  const stateKey = `${countrySlug}/${stateSlug}`;
  const stateLocations = locationsByState.get(stateKey) ?? [];
  stateLocations.push(location);
  locationsByState.set(stateKey, stateLocations);
}

export function findCityLandingLocation(
  countrySlug: string,
  stateSlug: string,
  citySlug: string,
): CityLandingLocation | null {
  if ([countrySlug, stateSlug, citySlug].some((segment) => slugifyLocation(segment) !== segment)) {
    return null;
  }
  return locationBySlug.get(
    `${countrySlug}/${stateSlug}/${citySlug}`,
  ) ?? null;
}

export function cityLandingPath(
  categorySlug: string,
  location: Pick<CityLandingLocation, "countrySlug" | "stateSlug" | "citySlug">,
): string {
  return `/courses/${categorySlug}/${location.countrySlug}/${location.stateSlug}/${location.citySlug}`;
}

export function getNearbyCityLocations(
  location: CityLandingLocation,
  limit = 6,
): CityLandingLocation[] {
  const stateKey = `${location.countrySlug}/${location.stateSlug}`;
  const seen = new Set<string>();
  const nearby: CityLandingLocation[] = [];

  for (const candidate of locationsByState.get(stateKey) ?? []) {
    if (candidate.citySlug === location.citySlug) continue;
    const key = `${candidate.countrySlug}/${candidate.stateSlug}/${candidate.citySlug}`;
    if (seen.has(key)) continue;
    seen.add(key);
    nearby.push(candidate);
    if (nearby.length === limit) break;
  }

  return nearby;
}

const allCityLandingLocations = [...locationBySlug.values()].sort((a, b) =>
  `${a.countrySlug}/${a.stateSlug}/${a.citySlug}`.localeCompare(`${b.countrySlug}/${b.stateSlug}/${b.citySlug}`),
);

export function getCityLandingLocations(): CityLandingLocation[] {
  return allCityLandingLocations;
}

export function getCityLandingLocationsPage(offset: number, limit: number): CityLandingLocation[] {
  return allCityLandingLocations.slice(Math.max(0, offset), Math.max(0, offset) + Math.max(0, limit));
}

export function getCityLandingLocationCount(): number {
  return allCityLandingLocations.length;
}

export function getCityLandingCopy(
  categorySlug: string,
  location: CityLandingLocation,
  categoryLabel?: string,
  categoryDescription?: string,
) {
  const categoryName = categoryLabel || categorySlug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
  const place = `${location.city}, ${location.state}`;
  const descriptions: Record<CityLandingCategorySlug, string> = {
    meditation: `Discover guided online meditation courses available to learners in ${place}. Explore practical ways to build a regular meditation practice and make space for reflection from home.`,
    manifestation: `Explore online manifestation courses accessible from ${place}, with structured opportunities for intentional goal-setting, self-reflection, visualization and personal growth.`,
    mindfulness: `Develop awareness and mindful habits through online mindfulness courses available to learners in ${place}. Learn from home with a structured, guided program.`,
  };
  const definitions: Record<CityLandingCategorySlug, string> = {
    meditation: "Meditation is a practice of directing attention, often toward the breath, a sound or another chosen focus, to support awareness and reflection.",
    manifestation: "Manifestation, as presented in personal-development education, uses reflection, visualization and intentional goal-setting; it does not guarantee particular outcomes.",
    mindfulness: "Mindfulness is the practice of paying attention to present-moment experience with openness and without immediate judgment.",
  };
  const benefits: Record<CityLandingCategorySlug, string[]> = {
    meditation: [
      "Learn from home through online course access.",
      "Follow a structured program at a flexible pace where course format allows.",
      "Explore guided practices and course details before enrolling.",
      "Choose a program with clear duration, session count and level information.",
      "Build a personal practice without traveling to a physical center.",
    ],
    manifestation: [
      "Use guided reflection and intentional goal-setting exercises.",
      "Explore visualization as a personal-development practice, not a promise of results.",
      `Learn online from home in ${location.city}.`,
      "Compare structured programs, course levels and durations.",
      "Review each course's real curriculum and price before enrolling.",
    ],
    mindfulness: [
      "Learn mindful practices online from home.",
      "Compare beginner and advanced course levels where offered.",
      "Follow a structured course with published duration and session details.",
      "Explore practical awareness exercises at your own pace where supported.",
      "Access course information without needing a local studio or center.",
    ],
  };
  const isPredefinedCategory = CITY_LANDING_CATEGORIES.some((slug) => slug === categorySlug);
  const genericBenefits = [
    `Explore published online ${categoryName.toLowerCase()} courses from ${location.city}.`,
    "Compare course format, level, duration and price before enrolling.",
    "Learn remotely without needing a local studio or physical center.",
    "Use the published course requirements to understand what each program includes.",
    "Access enrolled learning through your SamaChitta account and student dashboard.",
  ];

  return {
    categoryName,
    title: `Online ${categoryName} Courses in ${place}`,
    description: isPredefinedCategory
      ? descriptions[categorySlug as CityLandingCategorySlug]
      : `Explore SamaChitta's online ${categoryName.toLowerCase()} courses available to learners in ${place}. ${categoryDescription?.trim() || "Compare the published course details and learn remotely from home."}`,
    definition: isPredefinedCategory
      ? definitions[categorySlug as CityLandingCategorySlug]
      : categoryDescription?.trim() || `${categoryName} courses are delivered online. Review each published course page for its actual format, curriculum and requirements.`,
    benefits: isPredefinedCategory
      ? benefits[categorySlug as CityLandingCategorySlug]
      : genericBenefits,
    finalHeading: `Begin Your ${categoryName} Journey in ${location.city}`,
    localizedContent: location.localizedContent?.trim() || null,
    localizedServiceInformation: location.localizedServiceInformation?.trim() || null,
  };
}

export function getCityLandingMetaDescription(
  categorySlug: string,
  location: CityLandingLocation,
  categoryLabel?: string,
): string {
  const categoryName = categoryLabel || categorySlug;
  const cityState = `${location.city}, ${location.state}`;
  const detail: Record<CityLandingCategorySlug, string> = {
    meditation: "Discover guided sessions, beginner-friendly programs and flexible online learning with SamaChitta.",
    manifestation: "Explore intentional goal-setting, self-reflection and visualization through online learning.",
    mindfulness: "Build awareness and mindful habits through guided online programs from SamaChitta.",
  };
  const description = CITY_LANDING_CATEGORIES.some((slug) => slug === categorySlug)
    ? detail[categorySlug as CityLandingCategorySlug]
    : `Explore SamaChitta's online ${categoryName.toLowerCase()} courses in ${cityState}. Compare course details and learn remotely.`;
  return `Explore online ${categoryName.toLowerCase()} courses in ${cityState}. ${description}`.slice(0, 160);
}

export function getCityLandingFaqs(
  categoryName: string,
  location: CityLandingLocation,
  coursePrices: string[],
) {
  const lowerCategory = categoryName.toLowerCase();
  const priceSummary = coursePrices.length
    ? "Published course prices are shown on each course card in USD. Checkout may offer other supported currencies; the final amount is confirmed during checkout."
    : "Course prices are shown on each course page. No city-specific pricing is available in the source data.";

  return [
    {
      question: `Can I join online ${lowerCategory} courses from ${location.city}?`,
      answer: `Yes. SamaChitta's ${lowerCategory} courses are offered online, so learners in ${location.city} can access them remotely. SamaChitta does not claim to operate a physical center in this city.`,
    },
    {
      question: `How do online ${lowerCategory} courses work?`,
      answer: "Review a course's format, duration, session count and requirements on its course page. Enroll through the website, then use your account and student dashboard to access the program.",
    },
    {
      question: `Are these ${lowerCategory} courses suitable for beginners?`,
      answer: "Course levels are listed on each course card. Check the level and prerequisites on the course page to choose a program that fits your experience.",
    },
    {
      question: `How much do online ${lowerCategory} courses cost?`,
      answer: priceSummary,
    },
    {
      question: "Can I attend online sessions in my local time zone?",
      answer: location.timeZone
        ? `The location data identifies ${location.timeZone} for ${location.city}. Check the course or session details for the applicable schedule and time-zone display before booking.`
        : "The city source does not include a verified time zone or city-specific session schedule. Check the session details for the time zone used when scheduling.",
    },
    {
      question: `What equipment do I need for an online ${lowerCategory} course?`,
      answer: "Check the requirements listed on the course page. For online access, use a supported device and a reliable internet connection; any course-specific materials are listed with the program.",
    },
    {
      question: `Are private ${lowerCategory} sessions available in ${location.city}?`,
      answer: `The available course data does not confirm private-session availability for ${location.city}. Contact SamaChitta to ask about current online session options; no local in-person service is implied.`,
    },
  ];
}