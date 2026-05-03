// lib/category-mapper.js
import { EXPENSE_CATEGORIES } from "./expense-categories";

/**
 * Maps Gemini AI extracted categories to our app's category IDs
 * Enhanced with merchant name analysis and fuzzy matching
 * @param {string} geminiCategory - Category from Gemini (e.g., "Grocery", "Food")
 * @param {string} merchantName - Merchant name for additional context
 * @returns {string} - Mapped category ID (e.g., "groceries", "foodDrink")
 */
export function mapGeminiCategoryToAppCategory(geminiCategory, merchantName = "") {
  if (!geminiCategory) return "other";

  const categoryLower = geminiCategory.toLowerCase().trim();
  const merchantLower = merchantName?.toLowerCase().trim() || "";

  // STEP 1: Direct ID match (if Gemini happens to return correct ID)
  if (EXPENSE_CATEGORIES[geminiCategory]) {
    console.log(" Direct category match:", geminiCategory);
    return geminiCategory;
  }

  //  STEP 2: Comprehensive keyword mapping
  const categoryMap = {
    // Groceries & Supermarkets
    grocery: "groceries",
    groceries: "groceries",
    supermarket: "groceries",
    "grocery store": "groceries",
    "super market": "groceries",
    provisions: "groceries",
    vegetables: "groceries",
    fruits: "groceries",
    kirana: "groceries",

    // Food & Dining
    food: "foodDrink",
    "food & drink": "foodDrink",
    "food and drink": "foodDrink",
    restaurant: "foodDrink",
    dining: "foodDrink",
    "fast food": "foodDrink",
    meal: "foodDrink",
    lunch: "foodDrink",
    dinner: "foodDrink",
    breakfast: "foodDrink",
    snacks: "foodDrink",

    // Coffee & Cafes
    cafe: "coffee",
    coffee: "coffee",
    "coffee shop": "coffee",
    tea: "coffee",
    beverages: "coffee",

    // Shopping & Retail
    shopping: "shopping",
    retail: "shopping",
    clothing: "shopping",
    fashion: "shopping",
    apparel: "shopping",
    accessories: "shopping",
    garments: "shopping",
    clothes: "shopping",

    // Electronics & Technology
    electronics: "technology",
    technology: "technology",
    tech: "technology",
    gadgets: "technology",
    smartphone: "technology",
    computer: "technology",
    laptop: "technology",
    mobile: "technology",
    "mobile phone": "technology",
    appliances: "technology",

    // Transportation & Fuel
    fuel: "transportation",
    gas: "transportation",
    petrol: "transportation",
    diesel: "transportation",
    transport: "transportation",
    transportation: "transportation",
    taxi: "transportation",
    uber: "transportation",
    ola: "transportation",
    auto: "transportation",
    "auto rickshaw": "transportation",
    cab: "transportation",

    // Travel & Tourism
    travel: "travel",
    flight: "travel",
    hotel: "travel",
    accommodation: "travel",
    "train ticket": "travel",
    "bus ticket": "travel",
    tourism: "travel",
    vacation: "travel",

    // Health & Medical
    pharmacy: "health",
    medical: "health",
    health: "health",
    healthcare: "health",
    hospital: "health",
    doctor: "health",
    medicine: "health",
    clinic: "health",
    medicines: "health",

    // Personal Care & Beauty
    personal: "personal",
    beauty: "personal",
    cosmetics: "personal",
    "personal care": "personal",
    salon: "personal",
    spa: "personal",
    grooming: "personal",

    // Entertainment & Movies
    entertainment: "entertainment",
    movie: "entertainment",
    cinema: "entertainment",
    theater: "entertainment",
    theatre: "entertainment",
    games: "entertainment",
    gaming: "entertainment",

    // Tickets & Events
    tickets: "tickets",
    events: "tickets",
    concert: "tickets",
    show: "tickets",
    "event tickets": "tickets",

    // Music
    music: "music",
    songs: "music",
    instruments: "music",

    // Utilities & Bills
    utilities: "utilities",
    utility: "utilities",
    internet: "utilities",
    wifi: "utilities",
    electricity: "utilities",
    broadband: "utilities",

    // Water
    water: "water",
    "water supply": "water",
    "water bill": "water",

    // Housing & Home
    housing: "housing",
    rent: "housing",
    home: "housing",
    "home maintenance": "housing",
    furniture: "housing",

    // Education & Learning
    education: "education",
    "education expense": "education",
    tuition: "education",
    "tuition fee": "education",
    "tuition fees": "education",
    "college fee": "education",
    "college fees": "education",
    "school fee": "education",
    "school fees": "education",
    "exam fee": "education",
    "exam fees": "education",
    "admission fee": "education",
    "university fee": "education",
    coaching: "education",
    course: "education",
    "course fee": "education",

    // Books & Literature
    books: "books",
    book: "books",
    "book store": "books",
    magazine: "books",
    magazines: "books",

    // Bills & Fees
    bills: "bills",
    "bills & fees": "bills",
    fees: "bills",
    "service fee": "bills",
    "processing fee": "bills",
    "bank fee": "bills",
    "bank charge": "bills",
    "transaction fee": "bills",

    // Gifts
    gifts: "gifts",
    gift: "gifts",
    "gift shop": "gifts",

    // Baby & Kids
    baby: "baby",
    "baby & kids": "baby",
    kids: "baby",
    children: "baby",
    toys: "baby",

    // General & Miscellaneous
    general: "general",
    "general expense": "general",
    miscellaneous: "other",
    other: "other",
    misc: "other",
  };

  // Try direct keyword mapping
  if (categoryMap[categoryLower]) {
    console.log(`✅ Mapped "${geminiCategory}" → "${categoryMap[categoryLower]}"`);
    return categoryMap[categoryLower];
  }

  //  STEP 3: Fuzzy matching for partial matches
  for (const [keyword, categoryId] of Object.entries(categoryMap)) {
    if (categoryLower.includes(keyword) || keyword.includes(categoryLower)) {
      console.log(`🔍 Fuzzy match: "${geminiCategory}" → "${categoryId}"`);
      return categoryId;
    }
  }

  //  STEP 4: Merchant-based intelligent mapping (CRITICAL for Indian stores)
  if (merchantLower) {
    // Grocery stores (most common in India)
    if (/(bigbazaar|big bazaar|dmart|d-mart|reliance|fresh|supermarket|grocery|store|kirana|more|vishal|spencer|ratnadeep|metro|hypercity|spar|food bazaar)/i.test(merchantLower)) {
      console.log(`🛒 Merchant analysis → groceries`);
      return "groceries";
    }
    
    // Restaurants & Food delivery
    if (/(restaurant|cafe|hotel|dhaba|food|kitchen|pizza|burger|biryani|swiggy|zomato|domino|kfc|mcdonald|subway|haldiram|bikanervala|saravana|idli|dosa|curry)/i.test(merchantLower)) {
      console.log(`🍽️ Merchant analysis → foodDrink`);
      return "foodDrink";
    }
    
    // Coffee shops
    if (/(starbucks|ccd|cafe coffee day|barista|costa|blue tokai|third wave|coffee|chai)/i.test(merchantLower)) {
      console.log(`☕ Merchant analysis → coffee`);
      return "coffee";
    }
    
    // Petrol pumps
    if (/(petrol|diesel|fuel|hp|indian oil|bharat petroleum|bpcl|iocl|shell|essar|reliance petrol|nayara)/i.test(merchantLower)) {
      console.log(`⛽ Merchant analysis → transportation`);
      return "transportation";
    }
    
    // Electronics stores
    if (/(croma|reliance digital|vijay sales|samsung|apple|mi store|electronics|mobile|oneplus|realme|vivo|oppo)/i.test(merchantLower)) {
      console.log(`📱 Merchant analysis → technology`);
      return "technology";
    }
    
    // Education institutions
    if (/(school|college|university|institute|academy|coaching|tuition|byju|unacademy|vedantu|allen|fiitjee)/i.test(merchantLower)) {
      console.log(`🎓 Merchant analysis → education`);
      return "education";
    }
    
    // Pharmacy & Medical
    if (/(pharmacy|medical|apollo|netmeds|1mg|medplus|chemist|clinic|hospital|diagnostics)/i.test(merchantLower)) {
      console.log(`💊 Merchant analysis → health`);
      return "health";
    }

    // Clothing & Fashion
    if (/(pantaloons|lifestyle|westside|max|trends|fashion|clothing|zara|h&m|uniqlo)/i.test(merchantLower)) {
      console.log(`👔 Merchant analysis → shopping`);
      return "shopping";
    }

    // Movies & Entertainment
    if (/(pvr|inox|cinepolis|movie|cinema|bookmyshow)/i.test(merchantLower)) {
      console.log(`🎬 Merchant analysis → entertainment`);
      return "entertainment";
    }
  }

  //  STEP 5: Final fallback
  console.log(`⚠️ No match found for "${geminiCategory}" (merchant: "${merchantName}"), using "other"`);
  return "other";
}
