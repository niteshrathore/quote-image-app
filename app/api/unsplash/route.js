import { NextResponse } from "next/server";

const UNSPLASH_ACCESS_KEY = process.env.UNSPLASH_ACCESS_KEY;

// Category → search keywords map for beautiful, relevant results
const CATEGORY_KEYWORDS = {
  // English
  Motivation:   "sunrise mountains motivation",
  Life:         "nature path journey life",
  Success:      "achievement peak summit",
  Wisdom:       "ancient library books wisdom",
  Courage:      "storm lightning courage",
  Peace:        "calm lake reflection peace",
  Love:         "golden hour romantic love",
  Happiness:    "flowers sunshine joy happiness",
  Friendship:   "together people friendship",
  Mindfulness:  "meditation zen mindfulness",
  Gratitude:    "autumn harvest gratitude",
  Perseverance: "climbing rock perseverance",
  Humility:     "simple quiet humility",
  Change:       "seasons change transformation",
  Time:         "hourglass clock time",
  // Hindi / Sanskrit / Urdu categories
  प्रेरणा:       "sunrise mountains motivation",
  जीवन:         "nature river life journey",
  ज्ञान:         "wisdom ancient book light",
  शांति:         "lake reflection peace calm",
  प्रेम:         "golden hour love warm",
  धर्म:          "temple spiritual light",
  कर्म:          "hands work karma",
  भक्ति:         "spiritual devotion light",
  श्रृंगार:       "flowers romantic beauty",
  वीर:           "warrior courage mountain",
  करुणा:         "compassion hands together",
  विरह:          "rain melancholy alone",
  Ishq:         "romantic golden hour love",
  Zindagi:      "life journey road path",
  Hikmat:       "wisdom ancient knowledge",
  Sukoon:       "peace calm water reflection",
  Wafa:         "loyalty together friendship",
  Dard:         "rain melancholy introspection",
  Umeed:        "sunrise hope light horizon",
  Mohabbat:     "romantic roses love beautiful",
};

// Fallback keywords by language
const LANGUAGE_FALLBACK = {
  english:   "nature landscape beautiful",
  hindi:     "india landscape colorful",
  sanskrit:  "temple ancient spiritual india",
  urdu:      "garden flowers poetry",
};

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category") || "";
  const language = searchParams.get("language") || "english";

  // Build search query
  const keyword = CATEGORY_KEYWORDS[category] || LANGUAGE_FALLBACK[language] || "nature beautiful";

  // If no API key, return curated fallback images
  if (!UNSPLASH_ACCESS_KEY || UNSPLASH_ACCESS_KEY === "YOUR_UNSPLASH_KEY") {
    return NextResponse.json({ image: getFallbackImage(category, language) });
  }

  try {
    const page = Math.floor(Math.random() * 5) + 1; // randomize results
    const res = await fetch(
      `https://api.unsplash.com/search/photos?query=${encodeURIComponent(keyword)}&per_page=20&page=${page}&orientation=landscape&content_filter=high`,
      { headers: { Authorization: `Client-ID ${UNSPLASH_ACCESS_KEY}` } }
    );

    if (!res.ok) throw new Error("Unsplash API error");

    const data = await res.json();
    const results = data.results || [];

    if (results.length === 0) {
      return NextResponse.json({ image: getFallbackImage(category, language) });
    }

    // Pick a random photo from results
    const photo = results[Math.floor(Math.random() * results.length)];

    return NextResponse.json({
      image: {
        url: photo.urls.regular,
        urlFull: photo.urls.full,
        thumb: photo.urls.small,
        photographer: photo.user.name,
        photographerUrl: photo.user.links.html + "?utm_source=quote_image_app&utm_medium=referral",
        unsplashUrl: photo.links.html + "?utm_source=quote_image_app&utm_medium=referral",
        color: photo.color || "#1a1a2e",
        description: photo.alt_description || keyword,
      },
    });
  } catch (err) {
    console.error("Unsplash error:", err);
    return NextResponse.json({ image: getFallbackImage(category, language) });
  }
}

// Curated fallback images (no API key needed) — beautiful Unsplash photos by ID
function getFallbackImage(category, language) {
  // Map category/language to a curated set of Unsplash photo IDs
  const curated = {
    Motivation:   { id: "XJXWbfSo2f0", color: "#1a1a2e" },
    Life:         { id: "k_T9Zj3SE8k", color: "#0a2a1a" },
    Success:      { id: "Lki74Jj7H-U", color: "#1a1500" },
    Wisdom:       { id: "9AxFJaNySB8", color: "#1a0a2e" },
    Courage:      { id: "oMpAz-DN-9I", color: "#1a0a0a" },
    Peace:        { id: "4e4ZSS4D7xk", color: "#0a1a2e" },
    Love:         { id: "T3nysRRRCUw", color: "#2e0a1a" },
    Happiness:    { id: "LTnKMmMZHzI", color: "#1a1a00" },
    default_english:  { id: "XJXWbfSo2f0", color: "#1a1a2e" },
    default_hindi:    { id: "k_T9Zj3SE8k", color: "#0a2a1a" },
    default_sanskrit: { id: "9AxFJaNySB8", color: "#1a0a2e" },
    default_urdu:     { id: "T3nysRRRCUw", color: "#2e0a1a" },
  };

  const key = curated[category] || curated[`default_${language}`] || curated["default_english"];

  return {
    url: `https://images.unsplash.com/photo-${key.id}?w=1200&auto=format&fit=crop&q=80`,
    urlFull: `https://images.unsplash.com/photo-${key.id}?w=2000&auto=format&fit=crop&q=90`,
    thumb: `https://images.unsplash.com/photo-${key.id}?w=400&auto=format&fit=crop&q=60`,
    photographer: "Unsplash",
    photographerUrl: "https://unsplash.com",
    unsplashUrl: "https://unsplash.com",
    color: key.color,
  };
}
