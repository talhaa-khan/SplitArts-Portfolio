// ============================================================================
// PORTFOLIO VAULT — Vague-Search Semantic + Synonym + Fuzzy Retrieval Engine
// ============================================================================

(function (global) {
  'use strict';

  const STOPWORDS = new Set([
    'a', 'an', 'the', 'and', 'or', 'but', 'for', 'of', 'in', 'on', 'at', 'to', 'from',
    'with', 'by', 'as', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has',
    'had', 'do', 'does', 'did', 'that', 'this', 'these', 'those', 'it', 'its', 'my', 'our',
    'your', 'their', 'some', 'something', 'anything', 'show', 'me', 'find', 'get', 'want',
    'need', 'looking', 'like', 'about', 'around', 'into', 'out', 'up', 'very', 'really',
    'good', 'best', 'nice', 'cool', 'please', 'can', 'you', 'i', 'we', 'they', 'there',
    'one', 'kind', 'type', 'style', 'maybe', 'similar', 'something', 'stuff', 'thing', 'things'
  ]);

  // Rich domain synonym & concept expansion clusters tailored for vague client queries
  const CONCEPT_GROUPS = [
    ['kid', 'kids', 'child', 'children', 'toddler', 'baby', 'preschool', 'nursery', 'rhyme', 'cocomelon', 'phonics', 'alphabet', 'storybook', 'bedtime', 'cartoon', 'kktv', 'julie'],
    ['medical', 'healthcare', 'health', 'doctor', 'hospital', 'clinic', 'pharma', 'medicine', 'biotech', 'blood', 'heart', 'cardiology', 'dental', 'dentist', 'teeth', 'nurse', 'anatomy', 'arm', 'clinical', 'ehr', 'optical', 'surgical', 'eye', 'vision'],
    ['saas', 'software', 'app', 'application', 'mobile', 'startup', 'b2b', 'tech', 'platform', 'dashboard', 'ui', 'ux', 'product', 'launch', 'demo', 'workflow', 'editor', 'slides', 'pitch', 'deck', 'cloud', 'aws', 'crm', 'newsletter'],
    ['ai', 'artificial', 'intelligence', 'chatbot', 'automation', 'neural', 'robot', 'futuristic', 'gpt', 'generative', 'machine'],
    ['crypto', 'web3', 'bitcoin', 'btc', 'nft', 'blockchain', 'defi', 'token', 'mint', 'collectible'],
    ['finance', 'financial', 'money', 'stock', 'stocks', 'investing', 'trading', 'roe', 'inflation', 'economics', 'retirement', 'wealth', 'profit', 'cash', 'insurance', 'exchange', 'fintech'],
    ['house', 'home', 'villa', 'apartment', 'building', 'architecture', 'architectural', 'archviz', 'real', 'estate', 'interior', 'exterior', 'kitchen', 'blueprint', 'floorplan', 'floor', 'plan', 'resort', 'hotel', 'restaurant', 'cafe', 'construction', 'crane', 'warehouse'],
    ['gym', 'fitness', 'workout', 'exercise', 'athletics', 'sport', 'sports', 'soccer', 'football', 'basketball', 'boxing', 'treadmill', 'cold', 'plunge', 'recovery'],
    ['car', 'cars', 'auto', 'automotive', 'vehicle', 'truck', 'toyota', 'prius', 'hybrid', 'ev', 'engine', 'tire', 'tyre', 'driving', 'ride', 'rideshare', 'rental', 'commuter', 'mechanic', 'forklift', 'airplane', 'jet', 'plane', 'aviation'],
    ['food', 'restaurant', 'cooking', 'chef', 'kitchen', 'burger', 'cheeseburger', 'chicken', 'bacon', 'cake', 'bakery', 'cupcake', 'dessert', 'coffee', 'espresso', 'spicy', 'pepper', 'hot', 'sauce', 'strawberry', 'milkshake', 'drink', 'beverage', 'juice', 'orange', 'broccoli', 'superfood', 'nutrition', 'beans', 'heinz', 'delivery', 'swiggy', 'hungry'],
    ['funny', 'comedy', 'humor', 'humorous', 'hilarious', 'silly', 'goofy', 'meme', 'satire', 'satirical', 'parody', 'pope', 'coffin', 'giraffe', 'mole', 'rat', 'playful'],
    ['scary', 'horror', 'spooky', 'halloween', 'creepy', 'ghost', 'haunted', 'zombie', 'thriller', 'mystery', 'dark', 'noir', 'detective', 'suspense'],
    ['game', 'gaming', 'esports', 'rpg', 'slot', 'casino', 'jackpot', 'shooter', 'arcade', 'puzzle', 'valorant', 'dungeon', 'goddess', 'flappy', 'brick', 'spine'],
    ['anime', 'manga', 'ghibli', 'shonen', 'dragonball', 'goku', 'frieza', 'fight', 'battle', 'action', 'sakuga', 'handdrawn', 'hand', 'drawn', 'frame', 'fbf'],
    ['book', 'ebook', 'cover', 'novel', 'author', 'publishing', 'ghostwriting', 'reading', 'romance', 'fantasy', 'dragon', 'crown', 'ya', 'story', 'literature', 'coloring', 'kdp'],
    ['towel', 'towels', 'bedding', 'sheets', 'sheet', 'linen', 'duvet', 'quilt', 'pillow', 'bath', 'bathtub', 'spa', 'cotton', 'bamboo', 'ecommerce', 'sale', 'discount', 'shop', 'store'],
    ['stickman', 'stick', 'figure', 'doodle', 'whiteboard', 'sketch', 'marker', 'lineart', 'minimalist', 'casually', 'onella'],
    ['explain', 'explainer', 'explaining', 'explanation', 'tutorial', 'educational', 'education', 'lesson', 'guide', 'overview', 'breakdown', 'essay'],
    ['product', 'gadget', 'hardware', 'watch', 'smartwatch', 'wearable', 'headphones', 'airpods', 'earbuds', 'battery', 'batteries', 'faucet', 'tap', 'sink', 'vape', 'ecigarette', 'sneaker', 'shoe', 'shoes', 'nike', 'glasses', 'eyewear', 'loupes', 'sleeping', 'pad', 'camping', 'camera', 'jewelry'],
    ['music', 'song', 'songs', 'rapper', 'rap', 'hiphop', 'dj', 'violin', 'disco', 'funk', 'soul', 'train', 'jazz', 'band', 'album', 'audio', 'podcast'],
    ['animal', 'animals', 'dog', 'dogs', 'puppy', 'pug', 'cat', 'cats', 'kitten', 'lion', 'tiger', 'shark', 'fox', 'wolf', 'bear', 'owl', 'penguin', 'monkey', 'monkeys', 'horse', 'elephant', 'spider', 'tarantula', 'raccoon', 'bird', 'robin', 'sparrow', 'bull', 'gorilla', 'duck', 'mallard', 'pig', 'sheep', 'bug', 'ant', 'frog', 'bunny', 'rabbit', 'turtle', 'dolphin', 'pet', 'pets'],
    ['romantic', 'romance', 'love', 'couple', 'wedding', 'engagement', 'proposal', 'valentine', 'anniversary', 'birthday', 'celebration', 'babyshower', 'holiday', 'christmas', 'thanksgiving', 'newyear'],
    ['pixar', 'disney', '3d', 'character', 'mascot', 'chibi', 'kawaii', 'avatar', 'caricature', 'portrait', 'rig', 'tpose', 'turntable', 'model'],
    ['isometric', '2.5d', 'city', 'urban', 'skyline', 'campus', 'map', 'street', 'neighborhood'],
    ['mechanical', 'engineering', 'machinery', 'industrial', 'cad', 'valve', 'aerospace', 'military', 'defense', 'patent', 'invention', 'cutaway'],
    ['mental', 'mindfulness', 'therapy', 'wellness', 'yoga', 'meditation', 'burnout', 'selfworth', 'healing', 'motivation', 'motivational', 'mindset', 'entrepreneur', 'leadership', 'coaching', 'business', 'growth', 'seo', 'ppc', 'marketing'],
    ['vertical', 'portrait', 'reels', 'reel', 'tiktok', 'shorts', 'story', 'stories', 'instagram', '9:16', 'social', 'ad', 'ads'],
    ['kinetic', 'typography', 'text', 'captions', 'subtitles', 'youtube', 'youtuber', 'vlog', 'unboxing', 'sizzle', 'speedramp', 'edit', 'editing', 'liveaction', 'live', 'vfx', 'billboard'],
    ['western', 'cowboy', 'frontier', 'saloon', 'historical', 'history', 'war', 'revolution', 'bible', 'biblical', 'jesus', 'christian', 'faith', 'prayer', 'church'],
    ['loop', 'gif', 'seamless', 'micro', 'short', 'stinger', 'intro', 'logo', 'reveal']
  ];

  // Build inverted map: token -> set of related tokens
  const SYNONYM_MAP = new Map();
  for (const group of CONCEPT_GROUPS) {
    for (const term of group) {
      if (!SYNONYM_MAP.has(term)) SYNONYM_MAP.set(term, new Set());
      const bucket = SYNONYM_MAP.get(term);
      for (const peer of group) {
        if (peer !== term) bucket.add(peer);
      }
    }
  }

  function normalize(str) {
    return (str || '')
      .toLowerCase()
      .replace(/['’`]/g, '')
      .replace(/[^a-z0-9$.]+/g, ' ')
      .trim();
  }

  function stem(word) {
    if (word.length <= 3) return word;
    if (word.endsWith('ies') && word.length > 4) return word.slice(0, -3) + 'y';
    if (word.endsWith('ing') && word.length > 5) return word.slice(0, -3);
    if (word.endsWith('ed') && word.length > 4) return word.slice(0, -2);
    if (word.endsWith('es') && word.length > 4 && !word.endsWith('ses')) return word.slice(0, -2);
    if (word.endsWith('s') && !word.endsWith('ss') && word.length > 3) return word.slice(0, -1);
    return word;
  }

  function tokenize(str) {
    const clean = normalize(str);
    if (!clean) return [];
    return clean.split(/\s+/).filter(Boolean);
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    const al = a.length, bl = b.length;
    if (Math.abs(al - bl) > 2) return 99;
    const dp = Array.from({ length: al + 1 }, (_, i) => i);
    for (let j = 1; j <= bl; j++) {
      let prev = dp[0];
      dp[0] = j;
      for (let i = 1; i <= al; i++) {
        const tmp = dp[i];
        dp[i] = Math.min(
          dp[i] + 1,
          dp[i - 1] + 1,
          prev + (a[i - 1] === b[j - 1] ? 0 : 1)
        );
        prev = tmp;
      }
    }
    return dp[al];
  }

  // Parse natural-language intent hints out of a vague query
  function parseQueryIntent(rawQuery) {
    const q = (rawQuery || '').toLowerCase();
    const intent = {
      maxRate: null,
      minRate: null,
      wantBudget: false,
      wantPremium: false,
      wantOrientation: null, // 'Portrait' | 'Landscape' | 'Square'
      wantMedia: null, // 'video' | 'image' | 'pdf'
      wantDuration: null, // 'short' | 'medium' | 'long'
      want4K: false,
      chips: []
    };

    // Budget expressions: "under $300", "below 200", "< $500", "max $150"
    const underMatch = q.match(/(?:under|below|less than|max|<|<=)\s*\$?\s*(\d[\d,]*)/);
    if (underMatch) {
      intent.maxRate = parseInt(underMatch[1].replace(/,/g, ''), 10);
      intent.chips.push(`Budget ≤ $${intent.maxRate.toLocaleString()}`);
    }
    const overMatch = q.match(/(?:over|above|more than|min|>|>=)\s*\$?\s*(\d[\d,]*)/);
    if (overMatch) {
      intent.minRate = parseInt(overMatch[1].replace(/,/g, ''), 10);
      intent.chips.push(`Rate ≥ $${intent.minRate.toLocaleString()}`);
    }
    if (/\b(cheap|budget|affordable|low cost|inexpensive)\b/.test(q) && intent.maxRate === null) {
      intent.wantBudget = true;
      intent.chips.push('Budget-Friendly');
    }
    if (/\b(premium|high end|high-end|luxury tier|expensive|flagship)\b/.test(q)) {
      intent.wantPremium = true;
      intent.chips.push('Premium Tier');
    }

    // Orientation hints
    if (/\b(vertical|portrait|reels?|tiktok|shorts|9:16|mobile story|ig story)\b/.test(q)) {
      intent.wantOrientation = 'Portrait';
      intent.chips.push('Vertical / 9:16');
    } else if (/\b(square|1:1)\b/.test(q)) {
      intent.wantOrientation = 'Square';
      intent.chips.push('Square 1:1');
    } else if (/\b(widescreen|landscape|horizontal|16:9)\b/.test(q)) {
      intent.wantOrientation = 'Landscape';
      intent.chips.push('Landscape 16:9');
    }

    // Duration hints
    if (/\b(short|quick|snappy|teaser|stinger|loop|under 30s|15 sec|10 sec)\b/.test(q)) {
      intent.wantDuration = 'short';
      intent.chips.push('Short Clip');
    } else if (/\b(long|full length|full-length|episode|documentary|over 3 min|10 min)\b/.test(q)) {
      intent.wantDuration = 'long';
      intent.chips.push('Long-Form');
    }

    // Media type hints
    if (/\b(storyboard|storyboards|pdf)\b/.test(q)) {
      intent.wantMedia = 'pdf';
      intent.chips.push('Storyboard PDF');
    } else if (/\b(book cover|book covers|mascot|mascots|illustration|illustrations|social media post|social post|static|poster|flyer|coloring page)\b/.test(q)) {
      intent.wantMedia = 'image';
      intent.chips.push('Design / Static');
    } else if (/\b(video|videos|clip|reel|animation|trailer|commercial|explainer|walkthrough|music video|edit)\b/.test(q)) {
      intent.wantMedia = 'video';
    }

    if (/\b(4k|uhd|ultra hd)\b/.test(q)) {
      intent.want4K = true;
      intent.chips.push('4K UHD');
    }

    return intent;
  }

  // Pre-index every portfolio item for sub-10ms search across 580+ items
  function buildSearchIndex(items) {
    return items.map((item) => {
      const fields = {
        title: normalize(item.title),
        uniqueCategory: normalize(item.uniqueCategory),
        vagueSearchTerms: normalize(item.vagueSearchTerms),
        visualSummary: normalize(item.visualSummary),
        filename: normalize(item.filename || ''),
        industry: normalize(`${item.industry} ${item.industryGroup || ''}`),
        style: normalize(item.style),
        mood: normalize((item.mood || []).join(' ')),
        colors: normalize((item.colors || []).join(' ')),
        albumName: normalize(`${item.albumName} ${item.discipline}`),
        userNotes: normalize(`${item.userNotes || ''} ${(item.customTags || []).join(' ')}`)
      };

      const fieldTokens = {};
      const allTokenSet = new Set();
      const stemmedTokenMap = new Map(); // stem -> raw token

      for (const [key, val] of Object.entries(fields)) {
        const toks = tokenize(val);
        const set = new Set();
        for (const t of toks) {
          set.add(t);
          const s = stem(t);
          set.add(s);
          allTokenSet.add(t);
          allTokenSet.add(s);
          if (!stemmedTokenMap.has(s)) stemmedTokenMap.set(s, t);
        }
        fieldTokens[key] = set;
      }

      const fullText = Object.values(fields).join(' ');
      return {
        item,
        fields,
        fieldTokens,
        allTokenSet,
        allTokenArr: Array.from(allTokenSet),
        fullText
      };
    });
  }

  const FIELD_WEIGHTS = {
    title: 14,
    uniqueCategory: 13,
    vagueSearchTerms: 11,
    userNotes: 12,
    visualSummary: 8.5,
    filename: 8,
    industry: 7.5,
    style: 7,
    mood: 6.5,
    colors: 5.5,
    albumName: 6
  };

  const FIELD_LABELS = {
    title: 'Title',
    uniqueCategory: 'Unique Category',
    vagueSearchTerms: 'Concept',
    visualSummary: 'Visuals',
    filename: 'Filename',
    industry: 'Industry',
    style: 'Style',
    mood: 'Vibe',
    colors: 'Color',
    albumName: 'Album',
    userNotes: 'Note'
  };

  function searchVault(index, rawQuery) {
    const trimmed = (rawQuery || '').trim();
    if (!trimmed) {
      return {
        intent: { chips: [] },
        results: index.map((e) => ({ item: e.item, score: 1, reasons: [] }))
      };
    }

    const intent = parseQueryIntent(trimmed);
    const normQ = normalize(trimmed);

    // Strip pure constraint syntax like "under $300" from text tokens
    const cleanedForTokens = normQ
      .replace(/(?:under|below|over|above|less than|more than|max|min)\s*\$?\d[\d,]*/g, ' ')
      .replace(/\$\d[\d,]*/g, ' ');

    const rawTokens = tokenize(cleanedForTokens);
    const queryTokens = rawTokens.filter((t) => !STOPWORDS.has(t) && t.length > 1);
    // Keep 2d / 3d / ai / ya / vr / 4k even if 2 chars
    const effectiveTokens = queryTokens.length > 0 ? queryTokens : rawTokens;

    // Build bigrams for exact phrase boosting
    const phrases = [];
    for (let i = 0; i < effectiveTokens.length - 1; i++) {
      phrases.push(`${effectiveTokens[i]} ${effectiveTokens[i + 1]}`);
    }

    // Build expanded synonym list per query token
    const tokenPlans = effectiveTokens.map((tok) => {
      const s = stem(tok);
      const syns = new Set();
      if (SYNONYM_MAP.has(tok)) SYNONYM_MAP.get(tok).forEach((x) => syns.add(x));
      if (SYNONYM_MAP.has(s)) SYNONYM_MAP.get(s).forEach((x) => syns.add(x));
      return { raw: tok, stem: s, synonyms: Array.from(syns) };
    });

    const scored = [];

    for (const entry of index) {
      const item = entry.item;

      // Hard budget cap if explicitly requested ("under $300")
      if (intent.maxRate !== null && item.rateNum > intent.maxRate) continue;
      if (intent.minRate !== null && item.rateNum < intent.minRate) continue;

      let score = 0;
      let directHits = 0;
      let conceptHits = 0;
      const reasonSet = new Set();

      // 1. Exact full query substring bonus
      if (normQ.length >= 4 && entry.fullText.includes(normQ)) {
        score += 36;
        reasonSet.add(`Exact match: "${trimmed}"`);
      }

      // 2. Bigram phrase bonus
      for (const ph of phrases) {
        if (entry.fullText.includes(ph)) {
          score += 18;
          reasonSet.add(`Phrase: ${ph}`);
        }
      }

      // 3. Per-token exact, prefix, fuzzy, and semantic synonym matching
      for (const plan of tokenPlans) {
        let bestTokenScore = 0;
        let bestReason = null;
        let hitType = null;

        for (const [fName, fSet] of Object.entries(entry.fieldTokens)) {
          const w = FIELD_WEIGHTS[fName] || 5;

          if (fSet.has(plan.raw) || fSet.has(plan.stem)) {
            const pts = w * 2.2;
            if (pts > bestTokenScore) {
              bestTokenScore = pts;
              bestReason = `${FIELD_LABELS[fName]}: ${plan.raw}`;
              hitType = 'direct';
            }
          } else if (plan.stem.length >= 4 && entry.fields[fName].includes(plan.stem)) {
            const pts = w * 1.65;
            if (pts > bestTokenScore) {
              bestTokenScore = pts;
              bestReason = `${FIELD_LABELS[fName]}: ${plan.raw}`;
              hitType = 'direct';
            }
          } else if (plan.raw.length >= 3 && entry.fields[fName].includes(plan.raw)) {
            const pts = w * 1.45;
            if (pts > bestTokenScore) {
              bestTokenScore = pts;
              bestReason = `${FIELD_LABELS[fName]}: ${plan.raw}`;
              hitType = 'direct';
            }
          }
        }

        // Typo-tolerant fuzzy match if no direct hit and token >= 4 chars
        if (bestTokenScore === 0 && plan.raw.length >= 4) {
          const maxDist = plan.raw.length >= 7 ? 2 : 1;
          for (const candidate of entry.allTokenArr) {
            if (Math.abs(candidate.length - plan.raw.length) > maxDist) continue;
            if (candidate[0] !== plan.raw[0]) continue;
            const d = levenshtein(plan.raw, candidate);
            if (d <= maxDist) {
              const pts = d === 1 ? 11 : 7;
              if (pts > bestTokenScore) {
                bestTokenScore = pts;
                bestReason = `Fuzzy: ${candidate}`;
                hitType = 'direct';
              }
            }
          }
        }

        // Semantic synonym / concept expansion boost (even when no direct match!)
        let synScore = 0;
        let synMatchedWord = null;
        for (const syn of plan.synonyms) {
          const synStem = stem(syn);
          if (entry.allTokenSet.has(syn) || entry.allTokenSet.has(synStem)) {
            let sPts = 0;
            if (entry.fieldTokens.title.has(syn) || entry.fieldTokens.uniqueCategory.has(syn)) sPts = 11;
            else if (entry.fieldTokens.vagueSearchTerms.has(syn) || entry.fieldTokens.visualSummary.has(syn)) sPts = 9;
            else if (entry.fieldTokens.industry.has(syn) || entry.fieldTokens.style.has(syn) || entry.fieldTokens.mood.has(syn)) sPts = 7.5;
            else sPts = 6;
            if (sPts > synScore) {
              synScore = sPts;
              synMatchedWord = syn;
            }
          }
        }

        if (bestTokenScore > 0) {
          score += bestTokenScore + (synScore * 0.22);
          directHits++;
          if (bestReason) reasonSet.add(bestReason);
        } else if (synScore > 0) {
          score += synScore;
          conceptHits++;
          if (synMatchedWord) reasonSet.add(`Related: ${synMatchedWord}`);
        }
      }

      // Coverage multiplier: strongly reward matching ALL or MOST query concepts
      const totalMatched = directHits + conceptHits;
      if (effectiveTokens.length > 0 && totalMatched === 0 && intent.chips.length === 0) continue;

      if (effectiveTokens.length >= 2) {
        const coverage = (directHits + conceptHits * 0.72) / effectiveTokens.length;
        score *= (0.4 + coverage * 1.25);
        if (directHits === effectiveTokens.length) score += 22;
        else if (totalMatched === effectiveTokens.length) score += 14;
      }

      // 4. Apply structured intent boosts
      if (intent.wantOrientation) {
        if (item.orientation === intent.wantOrientation) {
          score += 18;
          reasonSet.add(`Format: ${item.orientation}`);
        } else if (totalMatched > 0) {
          score *= 0.65;
        }
      }

      if (intent.wantMedia) {
        if (item.mediaType === intent.wantMedia) {
          score += 10;
        } else if (totalMatched > 0) {
          score *= 0.55;
        }
      }

      if (intent.wantDuration === 'short' && item.durationSec !== null) {
        if (item.durationSec <= 45) {
          score += 14;
          reasonSet.add(`Short: ${item.duration}`);
        } else if (item.durationSec > 120) {
          score *= 0.7;
        }
      } else if (intent.wantDuration === 'long' && item.durationSec !== null) {
        if (item.durationSec >= 150) {
          score += 16;
          reasonSet.add(`Long-form: ${item.duration}`);
        } else if (item.durationSec < 60) {
          score *= 0.65;
        }
      }

      if (intent.wantBudget) {
        if (item.rateNum <= 200) {
          score += 14;
          reasonSet.add(`Budget: ${item.rate}`);
        } else {
          score *= 0.65;
        }
      }

      if (intent.wantPremium) {
        if (item.rateNum >= 1000) {
          score += 14;
          reasonSet.add(`Premium: ${item.rate}`);
        }
      }

      if (intent.want4K) {
        if (item.is4K) {
          score += 22;
          reasonSet.add('4K UHD');
        } else {
          score *= 0.5;
        }
      }

      // Only include meaningful matches
      const minThreshold = effectiveTokens.length >= 3 ? 11 : effectiveTokens.length > 0 ? 6.5 : 5;
      if (score >= minThreshold) {
        scored.push({
          item,
          score,
          reasons: Array.from(reasonSet).slice(0, 4)
        });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    return { intent, results: scored };
  }

  function findSimilar(index, targetUid, limit = 6) {
    const target = index.find((e) => e.item.uid === targetUid);
    if (!target) return [];
    const targetTokens = new Set([
      ...target.fieldTokens.uniqueCategory,
      ...target.fieldTokens.industry,
      ...target.fieldTokens.style,
      ...target.fieldTokens.mood,
      ...target.fieldTokens.vagueSearchTerms
    ]);
    const scored = [];
    for (const entry of index) {
      if (entry.item.uid === targetUid) continue;
      let overlap = 0;
      if (entry.item.industryGroup === target.item.industryGroup) overlap += 4;
      if (entry.item.discipline === target.item.discipline) overlap += 3;
      if (entry.item.mediaType === target.item.mediaType) overlap += 2;
      if (entry.item.albumId === target.item.albumId) overlap += 1.5;

      const candTokens = new Set([
        ...entry.fieldTokens.uniqueCategory,
        ...entry.fieldTokens.industry,
        ...entry.fieldTokens.style,
        ...entry.fieldTokens.mood,
        ...entry.fieldTokens.vagueSearchTerms
      ]);
      for (const t of targetTokens) {
        if (!STOPWORDS.has(t) && t.length > 2 && candTokens.has(t)) overlap += 1.2;
      }
      if (overlap > 3) {
        scored.push({ item: entry.item, score: overlap });
      }
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, limit).map((s) => s.item);
  }

  global.VaultSearchEngine = {
    buildSearchIndex,
    searchVault,
    findSimilar,
    parseQueryIntent
  };
})(window);
