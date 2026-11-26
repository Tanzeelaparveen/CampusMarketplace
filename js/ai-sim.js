/* ==========================================================================
   Campus Marketplace — Frontend AI Simulation (Suggestions & Verification)
   Note: Clearly labeled frontend simulation for academic demonstration.
   ========================================================================== */

(function (window) {
  'use strict';

  const CMAISim = {};

  const CATEGORY_KEYWORDS = [
    { category: 'Books', words: ['book', 'textbook', 'notes', 'manual', 'guide', 'edition', 'novel', 'clrs', 'kreyszig', 'semester'], baseMin: 250, baseMax: 950 },
    { category: 'Electronics', words: ['headphone', 'earphone', 'keyboard', 'mouse', 'laptop', 'monitor', 'speaker', 'charger', 'powerbank', 'tablet', 'usb', 'wireless', 'bluetooth', 'sony', 'keychron'], baseMin: 900, baseMax: 5500 },
    { category: 'Stationery', words: ['calculator', 'casio', 'drafter', 'compass', 'pen', 'notebook', 'marker', 'ruler', 'geometry', 'stationery'], baseMin: 150, baseMax: 1200 },
    { category: 'Clothing', words: ['coat', 'apron', 'hoodie', 'shirt', 'tshirt', 'jacket', 'uniform', 'goggles', 'jersey', 'wear'], baseMin: 250, baseMax: 900 },
    { category: 'Accessories', words: ['bag', 'backpack', 'sleeve', 'stand', 'case', 'cover', 'watch', 'bottle', 'wallet', 'strap'], baseMin: 350, baseMax: 1600 },
    { category: 'Furniture', words: ['table', 'chair', 'desk', 'lamp', 'shelf', 'rack', 'mattress', 'stool', 'bed'], baseMin: 600, baseMax: 2800 },
    { category: 'Sports Equipment', words: ['badminton', 'racquet', 'racket', 'cricket', 'bat', 'football', 'basketball', 'yoga', 'dumbbell', 'gym', 'shuttle'], baseMin: 400, baseMax: 2200 },
    { category: 'Others', words: ['arduino', 'sensor', 'kit', 'breadboard', 'raspberry', 'tool', 'cycle', 'helmet'], baseMin: 350, baseMax: 1800 }
  ];

  const CONDITION_FACTOR = {
    'Brand New': 1.15,
    'Like New': 1.0,
    'Good': 0.82,
    'Fair': 0.65
  };

  const PROHIBITED_TERMS = [
    'weapon', 'knife', 'gun', 'alcohol', 'beer', 'liquor', 'cigarette',
    'vape', 'drug', 'illegal', 'stolen', 'scam', 'fake', 'counterfeit', 'exam paper leak'
  ];

  /**
   * FR6: Simulated AI Suggestions (Category, Enhanced Description, Recommended INR Range)
   */
  CMAISim.generateSuggestions = function ({ title, category, condition, description }) {
    const text = `${title || ''} ${description || ''}`.toLowerCase();

    // Match category by keyword
    let matched = CATEGORY_KEYWORDS.find(item => item.words.some(w => text.includes(w)));
    if (!matched) {
      matched = CATEGORY_KEYWORDS.find(item => item.category === category) || CATEGORY_KEYWORDS[7];
    }

    const factor = CONDITION_FACTOR[condition] || 1.0;
    const minPrice = Math.round((matched.baseMin * factor) / 10) * 10;
    const maxPrice = Math.round((matched.baseMax * factor) / 10) * 10;

    const cleanTitle = (title || 'this item').trim();
    const condText = condition || 'Good';
    const improvedDesc = `${cleanTitle} in ${condText.toLowerCase()} condition, well-maintained and ready for immediate campus handover. ` +
      `Ideal for students looking for reliable quality at an affordable student price. ` +
      `Available for inspection at Central Library Porch or Campus Canteen Hub before UPI payment.`;

    return {
      suggestedCategory: matched.category,
      recommendedMin: minPrice,
      recommendedMax: maxPrice,
      priceRangeText: `${CMUtils.formatINR(minPrice)} – ${CMUtils.formatINR(maxPrice)}`,
      improvedDescription: improvedDesc,
      note: 'Simulated AI Recommendation based on campus category & condition benchmarks (Frontend Simulation).'
    };
  };

  /**
   * FR7: Simulated AI Verification & Price Check
   */
  CMAISim.verifyProductListing = function ({ title, category, description, price, condition, images }) {
    const cleanTitle = String(title || '').trim();
    const cleanDesc = String(description || '').trim();
    const numPrice = Number(price);
    const imgArr = Array.isArray(images) ? images : [];
    const combinedText = `${cleanTitle} ${cleanDesc}`.toLowerCase();

    const suggestion = CMAISim.generateSuggestions({ title: cleanTitle, category, condition, description: cleanDesc });

    const checks = [];
    let score = 100;
    let status = 'Verified';
    const flags = [];

    // 1. Completeness checks
    if (cleanTitle.length >= 5) {
      checks.push({ label: 'Product title completeness', passed: true, detail: 'Clear, descriptive title provided.' });
    } else {
      checks.push({ label: 'Product title completeness', passed: false, detail: 'Title is too short (minimum 5 characters).' });
      score -= 30;
      flags.push('Incomplete title');
    }

    if (cleanDesc.length >= 20) {
      checks.push({ label: 'Description quality check', passed: true, detail: 'Sufficient product details for student buyers.' });
    } else {
      checks.push({ label: 'Description quality check', passed: false, detail: 'Description needs at least 20 characters explaining condition.' });
      score -= 25;
      flags.push('Brief/incomplete description');
    }

    // 2. Image verification simulation (at least 3 images required)
    if (imgArr.length >= 3) {
      const validImages = imgArr.every(src => typeof src === 'string' && (src.startsWith('data:image/') || src.startsWith('assets/')));
      checks.push({
        label: 'Multi-image verification (≥3 images)',
        passed: validImages,
        detail: validImages
          ? `Simulated Image Check Passed: ${imgArr.length} valid images verified for clarity & format.`
          : 'One or more uploaded images appear invalid.'
      });
      if (!validImages) {
        score -= 35;
        flags.push('Invalid image format');
      }
    } else {
      checks.push({
        label: 'Multi-image verification (≥3 images)',
        passed: false,
        detail: `Only ${imgArr.length} image(s) provided. At least 3 images are required.`
      });
      score -= 40;
      flags.push('Fewer than 3 images');
    }

    // 3. Policy & prohibited keyword scan
    const hitBadWord = PROHIBITED_TERMS.find(term => combinedText.includes(term));
    if (hitBadWord) {
      checks.push({
        label: 'Campus safety & policy scan',
        passed: false,
        detail: `Flagged restricted keyword ("${hitBadWord}"). Violates campus marketplace safety policy.`
      });
      score -= 60;
      status = 'Rejected';
      flags.push(`Prohibited content: ${hitBadWord}`);
    } else {
      checks.push({
        label: 'Campus safety & policy scan',
        passed: true,
        detail: 'No prohibited or suspicious terms detected.'
      });
    }

    // 4. Price fairness check in INR
    if (Number.isNaN(numPrice) || numPrice <= 0) {
      checks.push({ label: 'Price verification (₹)', passed: false, detail: 'Invalid price amount.' });
      score -= 35;
      status = 'Rejected';
      flags.push('Invalid price');
    } else if (numPrice < 20 || numPrice > 150000) {
      checks.push({
        label: 'Price verification (₹)',
        passed: false,
        detail: `Price ${CMUtils.formatINR(numPrice)} is outside normal campus range (${suggestion.priceRangeText}). Flagged for manual admin review.`
      });
      score -= 22;
      if (status !== 'Rejected') status = 'Pending Verification';
      flags.push('Unusual price anomaly');
    } else if (numPrice > suggestion.recommendedMax * 2.5) {
      checks.push({
        label: 'Price verification (₹)',
        passed: false,
        detail: `Price ${CMUtils.formatINR(numPrice)} is noticeably above campus benchmark (${suggestion.priceRangeText}). Pending admin check.`
      });
      score -= 18;
      if (status !== 'Rejected') status = 'Pending Verification';
      flags.push('Above benchmark price');
    } else {
      checks.push({
        label: 'Price verification (₹)',
        passed: true,
        detail: `Price ${CMUtils.formatINR(numPrice)} fits expected campus range (${suggestion.priceRangeText}).`
      });
    }

    if (status !== 'Rejected' && flags.some(f => f === 'Incomplete title' || f === 'Brief/incomplete description' || f === 'Fewer than 3 images' || f === 'Invalid image format')) {
      status = 'Rejected';
    }

    score = Math.max(10, Math.min(99, score));

    let summary = '';
    if (status === 'Verified') {
      summary = `All checks passed (${score}% confidence). Approved for instant marketplace publishing.`;
    } else if (status === 'Pending Verification') {
      summary = `Listing requires administrator review (${flags.join(', ')}). Saved as Pending Verification.`;
    } else {
      summary = `Listing rejected by simulated AI verification: ${flags.join(', ')}.`;
    }

    return {
      status,
      score,
      checks,
      priceRange: suggestion.priceRangeText,
      summary,
      checkedAt: new Date().toISOString(),
      disclaimer: 'Frontend AI Verification Simulation (no external AI API connected).'
    };
  };

  window.CMAISim = CMAISim;
})(window);
