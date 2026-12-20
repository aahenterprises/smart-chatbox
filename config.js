// ====== BUSINESS CONFIG: change this file for every new client ======
const CONFIG = {
    business: {
        name: "Rye & Rise Bakery",
        tagline: "Fresh bread, baked before sunrise.",
        hours: "Mon–Sat: 7:00 AM – 7:00 PM\nSunday: 8:00 AM – 2:00 PM",
        address: "24 Baker Street, Springfield",
        phone: "+1 555 010 2030",
        email: "hello@ryeandrise.com",
        currency: "$"
    },

    menu: [
        { id: "sourdough", name: "Sourdough loaf", price: 6, emoji: "🍞", desc: "Slow-fermented, crisp crust" },
        { id: "croissant", name: "Butter croissant", price: 3.5, emoji: "🥐", desc: "Flaky, made with real butter" },
        { id: "cupcakes", name: "Cupcakes (box of 6)", price: 15, emoji: "🧁", desc: "Vanilla, chocolate, red velvet" },
        { id: "cake", name: "Custom cake (1 lb)", price: 40, emoji: "🍰", desc: "Order 48 hours ahead" },
        { id: "coffee", name: "Latte", price: 3.5, emoji: "☕", desc: "Freshly brewed, any milk" }
    ],

    // Each FAQ: keywords the customer might use + the bot's answer.
    // {phone}, {email}, {hours}, {address}, {name} are filled in automatically.
    faqs: [
        { id: "discount",
            keywords: ["discount", "offer", "deal", "coupon", "promo", "cheaper", "sale", "student"],
            answer: "Yes, we have offers! 🎉\n• 10% off orders over $50\n• Buy 2 sourdough loaves, get 1 croissant free\n• 5% off for students with a valid ID\nOffers can’t be combined." },

        { id: "payment",
            keywords: ["payment", "pay", "card", "cash", "visa", "mastercard", "installment", "advance", "deposit"],
            answer: "We accept:\n💵 Cash\n💳 Credit/debit cards\n📱 Apple Pay & Google Pay\n\nCustom cakes need a 50% advance. The rest is paid on pickup or delivery." },

        { id: "delivery",
            keywords: ["delivery", "deliver", "shipping", "courier", "home delivery"],
            answer: "Yes, we deliver within 5 km. 🚚\nDelivery is $4, and free for orders over $50. It usually takes 30–45 minutes." },

        { id: "hours",
            keywords: ["hours", "open", "close", "closing", "timing", "timings", "time", "sunday", "weekend", "holiday"],
            answer: "We’re open:\n{hours}\n\nClosed on public holidays." },

        { id: "location",
            keywords: ["address", "location", "where", "directions", "map", "parking", "near", "find"],
            answer: "You can find us at:\n📍 {address}\nFree parking is available right outside." },

        { id: "allergy",
            keywords: ["allergy", "allergic", "nuts", "peanut", "gluten", "dairy", "lactose", "vegan", "eggless", "sugar free", "halal", "vegetarian"],
            answer: "We can help with special diets 🌱\n• Eggless and vegetarian: yes\n• Vegan and sugar-free cakes: 48 hours’ notice\n• Gluten-free: limited items\n\nOur kitchen handles nuts, wheat, milk and eggs, so please tell us about any allergy when ordering." },

        { id: "cakes",
            keywords: ["birthday", "wedding", "anniversary", "custom cake", "cake design", "flavour", "flavor", "tier"],
            answer: "We bake custom cakes for any occasion! 🎂\n• 1 lb (6–8 people): from $40\n• 2 lb (12–16 people): from $70\n• 3 lb (20–25 people): from $100\nFlavours: chocolate, vanilla, red velvet, strawberry, butterscotch.\nPlease order at least 48 hours ahead." },

        { id: "bulk",
            keywords: ["bulk", "catering", "party", "event", "corporate", "office", "wholesale", "large order"],
            answer: "We do catering and bulk orders for parties and offices. 🎉\nOrders over 30 items need 3 days’ notice and get special pricing. Email {email} with the date, guest count and budget for a quote." },

        { id: "refund",
            keywords: ["refund", "cancel", "return", "money back", "damaged", "wrong order", "exchange"],
            answer: "Cancellations are free up to 24 hours before pickup or delivery. Custom cakes can’t be refunded once baking starts.\nIf something is wrong with your order, call {phone} and we’ll make it right." },

        { id: "contact",
            keywords: ["contact", "phone", "call", "email", "whatsapp", "human", "agent", "owner", "manager", "talk to someone"],
            answer: "You can reach a real person here:\n📞 {phone}\n✉️ {email}" },

        { id: "jobs",
            keywords: ["job", "jobs", "hiring", "career", "vacancy", "internship", "work for"],
            answer: "We’re always happy to meet good people! 🧑‍🍳 Send your CV to {email} with the role you’re interested in." },

        { id: "complaint",
            keywords: ["complaint", "feedback", "disappointed", "not happy", "bad experience", "problem", "issue"],
            answer: "We’re sorry to hear that, and we want to fix it. Please call {phone} or email {email} with your order details and we’ll reply within a day." }
    ],

    quickReplies: ["Show menu", "Place an order", "Any discounts?", "Opening hours"]
};