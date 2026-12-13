import type { BagItem, ProductData, ProductImageConfig } from "../types/store";

export class ProductValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProductValidationError";
  }
}

function assertNonEmptyString(
  record: Record<string, unknown>,
  field: string,
  sourceName: string,
): string {
  const value = record[field];
  if (typeof value !== "string" || !value.trim()) {
    throw new ProductValidationError(
      `${sourceName}: missing required non-empty string field "${field}".`,
    );
  }
  return value.trim();
}

function assertNullablePrice(
  value: unknown,
  field: string,
  sourceName: string,
): number | null {
  if (value === null) {
    return null;
  }
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    throw new ProductValidationError(
      `${sourceName}: "${field}" must be a positive number or null.`,
    );
  }
  return value;
}

export function parseProductData(
  raw: unknown,
  sourceName = "product.json",
): ProductData {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new ProductValidationError(
      `${sourceName}: product JSON must be an object.`,
    );
  }

  const obj = raw as Record<string, unknown>;
  const id = assertNonEmptyString(obj, "id", sourceName);
  const slug = assertNonEmptyString(obj, "slug", sourceName);
  const name = assertNonEmptyString(obj, "name", sourceName);
  const subtitle = assertNonEmptyString(obj, "subtitle", sourceName);
  const category = assertNonEmptyString(obj, "category", sourceName);
  const packSize = assertNonEmptyString(obj, "packSize", sourceName);
  const description = assertNonEmptyString(obj, "description", sourceName);
  const caffeineInfo = assertNonEmptyString(obj, "caffeineInfo", sourceName);
  const storageNote = assertNonEmptyString(obj, "storageNote", sourceName);
  const dietaryNotes = assertNonEmptyString(obj, "dietaryNotes", sourceName);
  const reviewsNotice = assertNonEmptyString(obj, "reviewsNotice", sourceName);

  const sortOrder =
    typeof obj.sortOrder === "number" && Number.isFinite(obj.sortOrder)
      ? obj.sortOrder
      : 999;

  const price = assertNullablePrice(obj.price, "price", sourceName);
  const mrp = assertNullablePrice(obj.mrp, "mrp", sourceName);
  if (price !== null && mrp !== null && mrp < price) {
    throw new ProductValidationError(
      `${sourceName}: "mrp" (${mrp}) cannot be less than selling "price" (${price}).`,
    );
  }

  const currency = obj.currency;
  if (currency !== "INR") {
    throw new ProductValidationError(
      `${sourceName}: unsupported currency "${String(currency)}". Expected "INR".`,
    );
  }

  const pricingNote =
    typeof obj.pricingNote === "string" && obj.pricingNote.trim()
      ? obj.pricingNote.trim()
      : undefined;

  const rawImage = obj.image;
  if (!rawImage || typeof rawImage !== "object" || Array.isArray(rawImage)) {
    throw new ProductValidationError(`${sourceName}: missing "image" object.`);
  }
  const imageObj = rawImage as Record<string, unknown>;
  const tone = imageObj.tone;
  if (tone !== "espresso" && tone !== "hazelnut" && tone !== "roast") {
    throw new ProductValidationError(
      `${sourceName}: invalid image.tone "${String(tone)}".`,
    );
  }
  const src =
    typeof imageObj.src === "string" && imageObj.src.trim()
      ? imageObj.src.trim()
      : undefined;
  const image: ProductImageConfig = {
    src,
    alt: assertNonEmptyString(imageObj, "alt", `${sourceName}.image`),
    caption: assertNonEmptyString(imageObj, "caption", `${sourceName}.image`),
    badge: assertNonEmptyString(imageObj, "badge", `${sourceName}.image`),
    tone,
  };

  if (!Array.isArray(obj.benefits) || obj.benefits.length < 3) {
    throw new ProductValidationError(
      `${sourceName}: "benefits" must contain at least 3 items.`,
    );
  }
  const benefits = obj.benefits.map((item, idx) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new ProductValidationError(
        `${sourceName}: benefits[${idx}] must be an object.`,
      );
    }
    const b = item as Record<string, unknown>;
    return {
      title: assertNonEmptyString(b, "title", `${sourceName}.benefits[${idx}]`),
      detail: assertNonEmptyString(b, "detail", `${sourceName}.benefits[${idx}]`),
    };
  });

  if (!Array.isArray(obj.ingredients) || obj.ingredients.length === 0) {
    throw new ProductValidationError(
      `${sourceName}: "ingredients" must be a non-empty array.`,
    );
  }
  const ingredients = obj.ingredients.map((item, idx) => {
    if (typeof item !== "string" || !item.trim()) {
      throw new ProductValidationError(
        `${sourceName}: ingredients[${idx}] must be a non-empty string.`,
      );
    }
    return item.trim();
  });

  if (
    !Array.isArray(obj.servingInstructions) ||
    obj.servingInstructions.length === 0
  ) {
    throw new ProductValidationError(
      `${sourceName}: "servingInstructions" must be a non-empty array.`,
    );
  }
  const servingInstructions = obj.servingInstructions.map((item, idx) => {
    if (typeof item !== "string" || !item.trim()) {
      throw new ProductValidationError(
        `${sourceName}: servingInstructions[${idx}] must be a non-empty string.`,
      );
    }
    return item.trim();
  });

  if (!Array.isArray(obj.faqs) || obj.faqs.length < 4) {
    throw new ProductValidationError(
      `${sourceName}: "faqs" must contain at least 4 items.`,
    );
  }
  const faqs = obj.faqs.map((item, idx) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new ProductValidationError(
        `${sourceName}: faqs[${idx}] must be an object.`,
      );
    }
    const f = item as Record<string, unknown>;
    return {
      question: assertNonEmptyString(f, "question", `${sourceName}.faqs[${idx}]`),
      answer: assertNonEmptyString(f, "answer", `${sourceName}.faqs[${idx}]`),
    };
  });

  if (!Array.isArray(obj.reviews)) {
    throw new ProductValidationError(`${sourceName}: "reviews" must be an array.`);
  }
  const reviews = obj.reviews.map((item, idx) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new ProductValidationError(
        `${sourceName}: reviews[${idx}] must be an object.`,
      );
    }
    const r = item as Record<string, unknown>;
    const rating = r.rating;
    if (
      typeof rating !== "number" ||
      !Number.isFinite(rating) ||
      rating < 1 ||
      rating > 5
    ) {
      throw new ProductValidationError(
        `${sourceName}: reviews[${idx}].rating must be between 1 and 5.`,
      );
    }
    return {
      id: assertNonEmptyString(r, "id", `${sourceName}.reviews[${idx}]`),
      author: assertNonEmptyString(r, "author", `${sourceName}.reviews[${idx}]`),
      title: assertNonEmptyString(r, "title", `${sourceName}.reviews[${idx}]`),
      comment: assertNonEmptyString(r, "comment", `${sourceName}.reviews[${idx}]`),
      rating,
      sampleLabel: assertNonEmptyString(
        r,
        "sampleLabel",
        `${sourceName}.reviews[${idx}]`,
      ),
    };
  });

  return {
    id,
    slug,
    sortOrder,
    name,
    subtitle,
    category,
    packSize,
    description,
    price,
    mrp,
    currency,
    pricingNote,
    caffeineInfo,
    storageNote,
    image,
    benefits,
    ingredients,
    dietaryNotes,
    servingInstructions,
    faqs,
    reviewsNotice,
    reviews,
  };
}

export function loadProductsFromModules(
  modules: Record<string, unknown>,
): { products: ProductData[]; errors: string[] } {
  const products: ProductData[] = [];
  const errors: string[] = [];
  const seenIds = new Set<string>();

  for (const [path, raw] of Object.entries(modules).sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    try {
      const parsed = parseProductData(raw, path);
      if (seenIds.has(parsed.id)) {
        throw new ProductValidationError(
          `${path}: duplicate product id "${parsed.id}".`,
        );
      }
      seenIds.add(parsed.id);
      products.push(parsed);
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }

  products.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
  return { products, errors };
}

const PRODUCT_MODULES = import.meta.glob("../data/products/*.json", {
  eager: true,
  import: "default",
});

export function loadStoreCatalog(): { products: ProductData[]; errors: string[] } {
  return loadProductsFromModules(PRODUCT_MODULES);
}

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function computeSavings(
  price: number | null,
  mrp: number | null,
): { savingsAmount: number; discountPercent: number } | null {
  if (price === null || mrp === null || mrp <= price) {
    return null;
  }
  const savingsAmount = mrp - price;
  const discountPercent = Math.round((savingsAmount / mrp) * 100);
  return { savingsAmount, discountPercent };
}

/** Add a product pack to the bag, capping per-SKU pack quantity at 12. */
export function addBagItem(
  items: BagItem[],
  product: ProductData,
  quantity: number,
): BagItem[] {
  if (quantity <= 0) {
    return items;
  }
  const existing = items.find((item) => item.product.id === product.id);
  if (existing) {
    return items.map((item) =>
      item.product.id === product.id
        ? { ...item, quantity: Math.min(12, item.quantity + quantity) }
        : item,
    );
  }
  return [...items, { product, quantity: Math.min(12, quantity) }];
}

/** Adjust an existing bag line's pack count by `delta`, removing lines <= 0. */
export function updateBagItemQuantity(
  items: BagItem[],
  productId: string,
  delta: number,
): BagItem[] {
  return items
    .map((item) =>
      item.product.id === productId
        ? { ...item, quantity: Math.min(12, item.quantity + delta) }
        : item,
    )
    .filter((item) => item.quantity > 0);
}

/** Remove a product line completely from the bag. */
export function removeBagItem(items: BagItem[], productId: string): BagItem[] {
  return items.filter((item) => item.product.id !== productId);
}
