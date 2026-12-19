export interface ConflictingProductInfo {
  id?: number;
  productId?: string;
  name?: string;
  category?: string;
}

const KNOWN_PREFIXES: Record<string, string> = {
  'BREAK FAST': 'BF',
  'BREAKFAST': 'BF',
  'LUNCH': 'L',
  'SNACKS': 'SN',
  'SNACK': 'SN',
  'SNACKS QUICK BITES': 'SN',
  'FRUIT JUICES': 'FJ',
  'FRUIT JUICE': 'FJ',
  'JUICES': 'FJ',
  'JUICE': 'FJ',
  'BEVERAGES': 'BV',
  'BEVERAGES DRINKS': 'BV',
  'DRINKS': 'BV',
  'FAST FOOD': 'FF',
  'FASTFOOD': 'FF',
  'INDIAN MAIN COURSE': 'IMC',
  'MAIN COURSE': 'IMC',
  'CHINESE': 'CH',
  'HEALTHY SALADS': 'HS',
  'SALADS': 'HS',
  'SALAD': 'HS',
  'BAKERY SWEETS': 'BS',
  'BAKERY': 'BS',
  'SWEETS': 'BS',
  'SWEET': 'BS',
  'DESSERTS': 'DS',
  'DESSERT': 'DS',
  'DINNER': 'DN',
  'HOT BEVERAGES': 'TC',
  'TEA COFFEE': 'TC',
  'ICE CREAM': 'IC',
  'ICE CREAMS': 'IC',
  'CHAAT': 'CT',
  'CHATS': 'CT',
  'SOUTH INDIAN': 'SI',
  'NORTH INDIAN': 'NI'
};

const STOP_WORDS = new Set(['AND', 'WITH', 'FOR', 'OF', 'THE', 'IN', 'A', 'AN', '&']);

function escapeRegex(string: string): string {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Extracts a standardized prefix based on category name.
 * e.g. "BREAK FAST" -> "BF", "LUNCH" -> "L", "SNACKS" -> "SN", "FRUIT JUICES" -> "FJ"
 */
export function getCategoryPrefix(category?: string | null): string {
  if (!category || !category.trim()) {
    return 'PRD';
  }

  const cleaned = category
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) {
    return 'PRD';
  }

  if (KNOWN_PREFIXES[cleaned]) {
    return KNOWN_PREFIXES[cleaned];
  }

  if (cleaned.startsWith('BREAK FAST') || cleaned.startsWith('BREAKFAST')) return 'BF';
  if (cleaned.startsWith('LUNCH')) return 'L';
  if (cleaned.startsWith('SNACK')) return 'SN';
  if (cleaned.startsWith('FRUIT JUICE') || cleaned.startsWith('JUICE')) return 'FJ';

  const words = cleaned.split(' ').filter(w => w.length > 0 && !STOP_WORDS.has(w));
  if (words.length >= 2) {
    return words.slice(0, 4).map(w => w[0]).join('');
  } else if (words.length === 1) {
    const word = words[0];
    if (word.length === 1) return word;
    return word.slice(0, Math.min(2, word.length));
  }

  return 'PRD';
}

/**
 * Generates the next sequential product ID formatted as <PREFIX><3-digit number>
 * e.g., BF001, BF027, L001, L018, SN001, FJ001
 */
export function generateNextProductId(
  category?: string | null,
  existingProductIds?: (string | undefined | null)[]
): string {
  const prefix = getCategoryPrefix(category);
  const regex = new RegExp(`^${escapeRegex(prefix)}(\\d+)$`, 'i');

  let maxNum = 0;
  const usedNums = new Set<number>();
  const usedIdsNormalized = new Set<string>();

  if (existingProductIds) {
    for (const id of existingProductIds) {
      if (!id) continue;
      const trimmed = id.trim();
      usedIdsNormalized.add(trimmed.toUpperCase());

      const match = trimmed.match(regex);
      if (match) {
        const num = parseInt(match[1], 10);
        if (!isNaN(num)) {
          usedNums.add(num);
          if (num > maxNum) {
            maxNum = num;
          }
        }
      }
    }
  }

  let candidate = maxNum + 1;
  if (candidate < 1) candidate = 1;

  while (usedNums.has(candidate)) {
    candidate++;
  }

  let formatted = `${prefix}${candidate.toString().padStart(3, '0')}`;
  while (usedIdsNormalized.has(formatted.toUpperCase())) {
    candidate++;
    formatted = `${prefix}${candidate.toString().padStart(3, '0')}`;
  }

  return formatted;
}

/**
 * Checks if a given product ID conflicts with any existing product
 */
export function checkProductIdConflict(
  productId: string,
  existingProducts: { id?: number; productId?: string; name?: string; category?: string }[],
  excludeProductId?: number | null
): { hasConflict: boolean; conflictingProduct?: ConflictingProductInfo } {
  if (!productId || !productId.trim()) {
    return { hasConflict: false };
  }

  const normalized = productId.trim().toUpperCase();
  const conflict = existingProducts.find(p => {
    if (excludeProductId && p.id === excludeProductId) {
      return false;
    }
    return p.productId && p.productId.trim().toUpperCase() === normalized;
  });

  if (conflict) {
    return {
      hasConflict: true,
      conflictingProduct: {
        id: conflict.id,
        productId: conflict.productId,
        name: conflict.name,
        category: conflict.category
      }
    };
  }

  return { hasConflict: false };
}
