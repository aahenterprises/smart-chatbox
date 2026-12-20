// ====== SMART ENGINE: understands messages (no API, no internet) ======
const Engine = (function () {
    const B = CONFIG.business;
    const THRESHOLD = 0.75; // minimum score to count as a match

    // ---------- 1. Text helpers ----------
    function normalize(s) {
        return s
            .toLowerCase()
            .replace(/[’‘]/g, "'")
            .replace(/'s\b/g, "")
            .replace(/'/g, "")
            .replace(/[^a-z0-9\s]/g, " ")
            .replace(/\s+/g, " ")
            .trim();
    }

    // Edit distance: how many letter changes between two words
    function distance(a, b) {
        const dp = [];
        for (let i = 0; i <= a.length; i++) dp[i] = [i];
        for (let j = 0; j <= b.length; j++) dp[0][j] = j;
        for (let i = 1; i <= a.length; i++) {
            for (let j = 1; j <= b.length; j++) {
                const cost = a[i - 1] === b[j - 1] ? 0 : 1;
                dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
            }
        }
        return dp[a.length][b.length];
    }

    // ---------- 2. Fuzzy word matching ----------
    // Returns 0 to 1. Handles typos ("delivry") and plurals ("offers").
    function wordScore(word, key) {
        if (word === key) return 1;
        if (word.length < 4 || key.length < 4) return 0;   // short words must match exactly
        if (word[0] !== key[0]) return 0;                   // typos rarely change the first letter

        if ((word.startsWith(key) || key.startsWith(word)) && Math.abs(word.length - key.length) <= 3) {
            return 0.9;                                       // plural / suffix
        }
        const d = distance(word, key);
        const longest = Math.max(word.length, key.length);
        if (longest <= 5) return d <= 1 && word[word.length - 1] === key[key.length - 1] ? 0.85 : 0;
        if (d <= 1) return 0.85;
        if (longest >= 8 && d <= 2) return 0.78;
        return 0;
    }

    // Score one keyword or phrase against the message words
    function keyScore(tokens, key) {
        const parts = key.split(" ");
        let total = 0;
        for (const part of parts) {
            let best = 0;
            for (const t of tokens) best = Math.max(best, wordScore(t, part));
            if (best === 0) return 0;          // every word of a phrase must be found
            total += best;
        }
        return total / parts.length + (parts.length > 1 ? 0.1 : 0);
    }

    // Score a topic: best keyword + small bonus for extra keyword hits
    function entryScore(tokens, keywords) {
        const scores = keywords.map(k => keyScore(tokens, k));
        const best = Math.max(0, ...scores);
        const extra = scores.filter(s => s >= 0.8).length - 1;
        return best + 0.1 * Math.max(0, Math.min(extra, 3));
    }

    // ---------- 3. Built-in topics ----------
    const BUILTIN = [
        { type: "greeting", keywords: ["hi", "hello", "hey", "hii", "hiii", "salam", "assalamualaikum", "howdy", "good morning", "good afternoon", "good evening"] },
        { type: "thanks",   keywords: ["thanks", "thank you", "thankyou", "thx", "appreciate"] },
        { type: "bye",      keywords: ["bye", "goodbye", "see you", "take care"] },
        { type: "how",      keywords: ["how are you", "how r u", "whats up", "how do you do"] },
        { type: "bot",      keywords: ["who are you", "your name", "are you a bot", "are you human", "are you real", "robot"] },
        { type: "help",     keywords: ["help", "options", "what can you do", "support"] },
        { type: "menu",     keywords: ["menu", "price", "prices", "cost", "how much", "what do you sell", "what do you have", "items", "products", "food"] },
        { type: "order",    keywords: ["order", "buy", "purchase", "book", "reserve", "i want", "i would like", "get me", "place order"] }
    ];

    // Menu items become topics too (so "croissant" finds the croissant)
    const IGNORE_IN_NAMES = new Set(["of", "box", "custom", "lb", "the", "a"]);
    function itemKeywords(item) {
        const words = normalize(item.name).split(" ").filter(w => w && !/^\d+$/.test(w) && !IGNORE_IN_NAMES.has(w));
        return words.concat(item.id);
    }

    function smallTalk(type, ctx) {
        const name = ctx && ctx.name ? " " + ctx.name : "";
        switch (type) {
            case "greeting": return "Hello" + name + "! 👋 Welcome to " + B.name + ". How can I help you today?";
            case "thanks":   return "You’re welcome" + name + "! Have a sweet day 🥐";
            case "bye":      return "Goodbye" + name + "! Come back soon 👋";
            case "how":      return "I’m doing great, thanks for asking! 😊 What can I do for you?";
            case "bot":      return "I’m the virtual assistant for " + B.name + ". I can answer questions and take your order. For anything else, call " + B.phone + ".";
            case "help":     return "I can help with:\n🍞 Menu & prices\n🛒 Placing an order\n🎉 Discounts\n💳 Payment\n🚚 Delivery\n🎂 Custom cakes\n🕐 Opening hours\n\nJust ask in your own words!";
        }
        return "";
    }

    function fill(str) {
        return str.replace(/\{(\w+)\}/g, (m, k) => (B[k] !== undefined ? B[k] : m));
    }

    // ---------- 4. Analyse one clause ----------
    function analyzeClause(clause, ctx) {
        const tokens = clause.split(" ").filter(Boolean);
        if (!tokens.length) return [];

        const scored = [];
        CONFIG.faqs.forEach(f => scored.push({ type: "faq", id: f.id, faq: f, score: entryScore(tokens, f.keywords) }));
        BUILTIN.forEach(b => scored.push({ type: b.type, score: entryScore(tokens, b.keywords) }));
        CONFIG.menu.forEach(m => scored.push({ type: "item", item: m, score: entryScore(tokens, itemKeywords(m)) * 0.95 }));

        scored.sort((a, b) => b.score - a.score);
        const best = scored[0].score;
        if (best < THRESHOLD) return [];

        let hits = scored.filter(s => s.score >= THRESHOLD && s.score >= best - 0.15).slice(0, 3);

        const has = t => hits.some(h => h.type === t);
        if (has("faq") && has("order")) hits = hits.filter(h => h.type !== "order");   // "cancel my order" is not a new order
        if (has("order") && has("item")) {                                              // "I want a croissant"
            const item = hits.find(h => h.type === "item").item;
            hits = hits.filter(h => h.type !== "item" && h.type !== "menu");
            hits.find(h => h.type === "order").itemId = item.id;
        }
        if (has("menu") && has("item")) hits = hits.filter(h => h.type !== "menu");     // "how much is croissant"

        return hits.map(h => {
            if (h.type === "faq") return { type: "faq", id: h.id, text: fill(h.faq.answer) };
            if (h.type === "item") return { type: "item", item: h.item };
            if (h.type === "order") return { type: "order", itemId: h.itemId || null };
            if (h.type === "menu") return { type: "menu" };
            return { type: h.type, text: smallTalk(h.type, ctx) };
        });
    }

    // ---------- 5. Main function ----------
    // Returns a list of results. Several questions in one message = several results.
    function analyze(text, ctx) {
        // "my name is Ali"
        const nm = text.match(/(?:my name is|call me|name's|this is)\s+([a-z][a-z'-]{1,20})/i);
        if (nm) {
            const name = nm[1].charAt(0).toUpperCase() + nm[1].slice(1).toLowerCase();
            return [{ type: "name", name: name }];
        }

        const clauses = text.toLowerCase()
            .split(/[?.!;,\n]+|\band\b|\balso\b|\bplus\b|&/)
            .map(normalize)
            .filter(Boolean);

        let results = [];
        clauses.forEach(c => results.push(...analyzeClause(c, ctx)));

        // Nothing found? Try the whole message as one sentence.
        if (!results.length) results = analyzeClause(normalize(text), ctx);

        // Remove duplicates
        const seen = new Set();
        return results.filter(r => {
            const key = r.type + (r.id || (r.item && r.item.id) || r.itemId || "");
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });
    }

    // ---------- 6. Order helpers ----------
    const NUMBER_WORDS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, dozen: 12 };

    // "2 croissants and 1 sourdough" -> [{item, qty}, {item, qty}]
    function parseOrder(text) {
        const parts = text.toLowerCase().split(/,|\band\b|&|\bplus\b|\n/);
        const found = [];
        parts.forEach(part => {
            const words = normalize(part).split(" ").filter(Boolean);
            if (!words.length) return;

            let bestItem = null, bestScore = 0;
            CONFIG.menu.forEach(m => {
                const s = entryScore(words, itemKeywords(m));
                if (s > bestScore) { bestScore = s; bestItem = m; }
            });
            if (!bestItem || bestScore < THRESHOLD) return;

            let qty = 1;
            for (const w of words) {
                if (/^\d{1,3}$/.test(w)) { qty = parseInt(w, 10); break; }
                if (NUMBER_WORDS[w] && w !== "a" && w !== "an") { qty = NUMBER_WORDS[w]; break; }
            }
            qty = Math.min(Math.max(qty, 1), 99);

            const existing = found.find(f => f.item.id === bestItem.id);
            if (existing) existing.qty += qty; else found.push({ item: bestItem, qty: qty });
        });
        return found;
    }

    function money(n) {
        return B.currency + (n % 1 ? n.toFixed(2) : n);
    }

    // ---------- 7. Yes / no / cancel / validation ----------
    function isYes(t) { return /^(y|yes|yeah|yep|yup|ok|okay|sure|confirm|correct|right|haan|han|ji)\b/i.test(t.trim()); }
    function isNo(t) { return /^(n|no|nope|nah|nahi|nahin)\b/i.test(t.trim()); }
    function isCancel(t) { return /\b(cancel|stop|nevermind|never mind|exit|quit|forget it)\b/i.test(t); }
    function validPhone(t) { const d = t.replace(/\D/g, ""); return d.length >= 7 && d.length <= 15; }

    return { analyze, parseOrder, money, fill, isYes, isNo, isCancel, validPhone };
})();