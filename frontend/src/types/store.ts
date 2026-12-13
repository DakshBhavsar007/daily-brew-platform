export type ProductVisualTone = "espresso" | "hazelnut" | "roast";

export interface ProductBenefit {
  title: string;
  detail: string;
}

export interface ProductFaq {
  question: string;
  answer: string;
}

export interface ProductReview {
  id: string;
  author: string;
  title: string;
  comment: string;
  rating: number;
  sampleLabel: string;
}

export interface ProductImageConfig {
  src?: string;
  alt: string;
  caption: string;
  badge: string;
  tone: ProductVisualTone;
}

export interface ProductData {
  id: string;
  slug: string;
  sortOrder: number;
  name: string;
  subtitle: string;
  category: string;
  packSize: string;
  description: string;
  price: number | null;
  mrp: number | null;
  currency: "INR";
  pricingNote?: string;
  caffeineInfo: string;
  storageNote: string;
  image: ProductImageConfig;
  benefits: ProductBenefit[];
  ingredients: string[];
  dietaryNotes: string;
  servingInstructions: string[];
  faqs: ProductFaq[];
  reviewsNotice: string;
  reviews: ProductReview[];
}

export interface BagItem {
  product: ProductData;
  quantity: number;
}

export interface PromoOfferConfig {
  enabled: boolean;
  title: string;
  description: string;
  couponCode?: string;
  startDate: string;
  endDate: string;
}

export type PromoEvaluationStatus =
  | "active"
  | "disabled"
  | "upcoming"
  | "expired"
  | "invalid";

export interface PromoEvaluationResult {
  status: PromoEvaluationStatus;
  isActive: boolean;
  offer: PromoOfferConfig | null;
  error: string | null;
}
