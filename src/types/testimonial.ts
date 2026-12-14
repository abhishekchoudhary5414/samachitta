export interface TestimonialSectionConfig {
  eyebrow: string;
  title: string;
  description: string;
  autoplay: boolean;
  autoplayInterval: number;
  showRatingSummary: boolean;
}

export interface TestimonialEntry {
  id: string;
  name: string;
  location?: string;
  avatar?: string;
  course?: string;
  rating: number;
  title: string;
  review: string;
  isVerified: boolean;
  isPlaceholder: boolean;
  isPublished: boolean;
  displayOrder: number;
}

export interface TestimonialsData {
  section: TestimonialSectionConfig;
  testimonials: TestimonialEntry[];
}
