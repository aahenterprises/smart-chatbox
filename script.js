// ====== CHAT UI + ORDER FLOW ======
(function () {
    "use strict";

    const B = CONFIG.business;
    const DELIVERY_FEE = 4;          // delivery charge
    const FREE_DELIVERY_OVER = 50;   // free delivery above this subtotal

    // Storage keys (admin.html uses the same keys)
    const KEY = {
        history: "sc_history_v1",
        state: "sc_state_v1",
        orders: "sc_orders_v1",
        missed: "sc_missed_v1"
    };

    const $ = id => document.getElementById(id);
    const box = $("messages");
    const chipsBox = $("chips");
    const input = $("input");
    const chat = $("chat");
    const sendBtn = $("sendBtn");
    const mic = $("micBtn");

    // ---------- Storage helpers ----------
    function load(key, fallback) {
        try {
            const v = localStorage.getItem(key);
            return v ? JSON.parse(v) : fallback;
        } catch (e) { return fallback; }
    }
    function save(key, val) {
        try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* storage blocked */ }
    }

    // ---------- Small helpers ----------
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const menuById = id => CONFIG.menu.find(m => m.id === id);
    const money = Engine.money;

    function el(tag, cls, text) {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text !== undefined) e.textContent = text;
        return e;
    }
    function now() {
        return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    }
    function scrollDown() { box.scrollTop = box.scrollHeight; }
    function titleCase(s) {
        return s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase());
    }

    // ---------- State ----------
    let history = load(KEY.history, []);
    let state = load(KEY.state, null) || { name: null, flow: null, step: null, order: null };
    if (state.order) state.order.items = state.order.items.filter(i => menuById(i.id));

    // ---------- Cart maths ----------
    function calc(o) {
        const sub = o.items.reduce((s, i) => s + menuById(i.id).price * i.qty, 0);
        const fee = o.type === "delivery" && sub < FREE_DELIVERY_OVER ? DELIVERY_FEE : 0;
        return { sub: sub, fee: fee, total: sub + fee };
    }
    function addFound(found) {
        found.forEach(f => {
            const ex = state.order.items.find(i => i.id === f.item.id);
            if (ex) ex.qty = Math.min(ex.qty + f.qty, 99);
            else state.order.items.push({ id: f.item.id, qty: f.qty });
        });
    }
    function cartText() {
        const o = state.order;
        const lines = o.items.map(i => {
            const m = menuById(i.id);
            return m.emoji + " " + i.qty + " × " + m.name + " – " + money(m.price * i.qty);
        });
        return lines.join("\n") + "\nSubtotal: " + money(calc(o).sub);
    }

    // ---------- Rendering ----------
    function renderText(e) {
        const div = el("div", "msg " + e.who, e.text);
        div.appendChild(el("span", "time", e.time));
        box.appendChild(div);
    }

    function renderCards(e) {
        const wrap = el("div", "cards");
        e.ids.forEach(id => {
            const m = menuById(id);
            if (!m) return;
            const card = el("div", "card");
            card.appendChild(el("div", "emoji", m.emoji));
            card.appendChild(el("div", "cname", m.name));
            card.appendChild(el("div", "cdesc", m.desc));
            card.appendChild(el("div", "cprice", money(m.price)));
            const btn = el("button", "add", "Add to order");
            btn.type = "button";
            btn.onclick = function () { enqueue(() => cardAdd(id)); };
            card.appendChild(btn);
            wrap.appendChild(card);
        });
        box.appendChild(wrap);
    }

    function renderSummary(e) {
        const o = e.order;
        const c = calc(o);
        const wrap = el("div", "summary");
        wrap.appendChild(el("h4", null, "🧾 Order summary"));

        o.items.forEach(i => {
            const m = menuById(i.id);
            if (!m) return;
            const row = el("div", "row");
            row.appendChild(el("span", null, m.emoji + " " + i.qty + " × " + m.name));
            row.appendChild(el("span", null, money(m.price * i.qty)));
            wrap.appendChild(row);
        });
        if (o.type === "delivery") {
            const row = el("div", "row");
            row.appendChild(el("span", null, "Delivery"));
            row.appendChild(el("span", null, c.fee ? money(c.fee) : "Free"));
            wrap.appendChild(row);
        }
        const total = el("div", "row total");
        total.appendChild(el("span", null, "Total"));
        total.appendChild(el("span", null, money(c.total)));
        wrap.appendChild(total);

        const meta = o.name + " · " + o.phone + "\n" +
            (o.type === "delivery" ? "🚚 Delivery to " + o.address : "🛍️ Pickup at " + B.address);
        const m = el("div", "meta", meta);
        m.style.whiteSpace = "pre-line";
        wrap.appendChild(m);
        box.appendChild(wrap);
    }

    function renderEntry(e) {
        if (e.t === "text") renderText(e);
        else if (e.t === "cards") renderCards(e);
        else if (e.t === "summary") renderSummary(e);
    }

    function push(entry) {
        history.push(entry);
        if (history.length > 200) history.shift();
        save(KEY.history, history);
        renderEntry(entry);
        scrollDown();
    }

    function addText(who, text) { push({ t: "text", who: who, text: text, time: now() }); }
    function addCards(ids) { push({ t: "cards", ids: ids }); }
    function addSummary(order) { push({ t: "summary", order: JSON.parse(JSON.stringify(order)) }); }

    // ---------- Bot speaking (with typing dots) ----------
    function showTyping() {
        const t = el("div", "typing");
        t.innerHTML = "<i></i><i></i><i></i>";
        box.appendChild(t);
        scrollDown();
        return t;
    }
    async function say(text) {
        const t = showTyping();
        await sleep(450 + Math.min(text.length * 6, 700));
        t.remove();
        addText("bot", text);
    }
    async function sayCards(ids) {
        const t = showTyping();
        await sleep(500);
        t.remove();
        addCards(ids);
    }
    async function saySummary(order) {
        const t = showTyping();
        await sleep(600);
        t.remove();
        addSummary(order);
    }

    // ---------- Quick-reply chips ----------
    function chipsFor() {
        if (state.flow === "order") {
            switch (state.step) {
                case "items":   return ["Show menu", "Done", "Cancel order"];
                case "type":    return ["Pickup", "Delivery", "Cancel order"];
                case "confirm": return ["Yes, confirm", "Cancel order"];
                default:        return ["Cancel order"];
            }
        }
        return CONFIG.quickReplies;
    }
    function renderChips() {
        chipsBox.innerHTML = "";
        chipsFor().forEach(label => {
            const b = el("button", "chip", label);
            b.type = "button";
            b.onclick = function () { onSend(label); };
            chipsBox.appendChild(b);
        });
    }

    // ---------- Order flow ----------
    const ALL_IDS = () => CONFIG.menu.map(m => m.id);

    async function startOrder(found) {
        state.flow = "order";
        state.step = "items";
        state.order = { items: [], name: state.name || "", phone: "", type: "", address: "" };

        if (found && found.length) {
            addFound(found);
            await say("Great choice! 🛒 Your order so far:\n" + cartText());
            await say("Anything else? Add more items, or tap “Done”.");
        } else {
            await say("Let’s get your order started! 🛒\nTap “Add to order” on any item, or type it, like “2 croissants and 1 sourdough”.");
            await sayCards(ALL_IDS());
        }
    }

    async function cardAdd(id) {
        const m = menuById(id);
        if (!m) return;
        addText("user", "Add " + m.emoji + " " + m.name);

        if (state.flow !== "order") {
            await startOrder([{ item: m, qty: 1 }]);
        } else if (state.step === "items") {
            addFound([{ item: m, qty: 1 }]);
            await say("Added " + m.emoji + " " + m.name + " 🛒\n\nYour order so far:\n" + cartText() + "\n\nAnything else, or tap “Done”?");
        } else {
            await say("Your order is already being finalised. Say “Cancel order” if you want to start again.");
        }
        save(KEY.state, state);
        renderChips();
    }

    async function nextAfterItems() {
        const o = state.order;
        if (o.name) {
            state.step = "phone";
        } else {
            state.step = "name";
        }
        await promptStep();
    }

    async function promptStep() {
        const o = state.order;
        switch (state.step) {
            case "items":
                await say("Add more items, or tap “Done” when you’re finished.");
                break;
            case "name":
                await say("Lovely! What name should I put the order under?");
                break;
            case "phone":
                await say((o.name ? "Thanks, " + o.name + "! " : "") + "What’s the best phone number to reach you?");
                break;
            case "type":
                await say("Would you like pickup or delivery?");
                break;
            case "address":
                await say("Please type your delivery address.");
                break;
            case "confirm":
                await saySummary(o);
                await say("Shall I place this order? Reply “Yes” to confirm, or “Cancel order”.");
                break;
        }
    }

    async function cancelOrder() {
        state.flow = null;
        state.step = null;
        state.order = null;
        await say("No problem, your order has been cancelled. Just say “order” whenever you’re ready. 🙂");
    }

    async function placeOrder() {
        const o = state.order;
        const c = calc(o);
        const orders = load(KEY.orders, []);
        const id = "#" + (1001 + orders.length);

        orders.push({
            id: id,
            time: Date.now(),
            name: o.name,
            phone: o.phone,
            type: o.type,
            address: o.address,
            items: o.items.map(i => {
                const m = menuById(i.id);
                return { name: m.name, emoji: m.emoji, qty: i.qty, price: m.price };
            }),
            subtotal: c.sub,
            fee: c.fee,
            total: c.total,
            status: "New"
        });
        save(KEY.orders, orders);

        const hasCake = o.items.some(i => i.id === "cake");
        const when = o.type === "pickup"
            ? "Ready for pickup in about 30 minutes at " + B.address + "."
            : "Delivery in about 30–45 minutes.";

        state.flow = null;
        state.step = null;
        state.order = null;

        await say("🎉 Order " + id + " confirmed, " + o.name + "!\n" + when + "\nPayment is taken on " + (o.type === "pickup" ? "pickup" : "delivery") + ".\nWe’ll call " + o.phone + " if we need anything.");
        if (hasCake) {
            await say("🎂 Custom cakes need 48 hours’ notice, so our team will call you to confirm the date.");
        }
        await say("Thank you for choosing " + B.name + "! 🥐");
    }

    // Answer general questions (used both in and out of the order flow)
    async function answerGeneral(text, inFlow) {
        let results = Engine.analyze(text, state);
        if (inFlow) results = results.filter(r => r.type !== "order" && r.type !== "name");
        if (!results.length) return false;
        for (const r of results) await respond(r, text);
        return true;
    }

    async function handleFlow(text) {
        const step = state.step;
        const o = state.order;

        if (Engine.isCancel(text)) { await cancelOrder(); return; }

        // A question in the middle of the flow: answer it, then continue
        if (step !== "items" && text.indexOf("?") !== -1) {
            if (await answerGeneral(text, true)) { await promptStep(); return; }
        }

        if (step === "items") {
            if (/^(done|finish|finished|that'?s all|thats all|that is all|nothing|nothing else|no|nope|no thanks|checkout|check out|nahi)\b/i.test(text.trim())) {
                if (!o.items.length) {
                    await say("Your order is empty. What would you like to add?");
                    await sayCards(ALL_IDS());
                    return;
                }
                await nextAfterItems();
                return;
            }
            if (Engine.isYes(text)) {
                await say("Great! What would you like to add?");
                await sayCards(ALL_IDS());
                return;
            }
            const found = Engine.parseOrder(text);
            if (found.length) {
                addFound(found);
                await say("Added! 🛒 Your order so far:\n" + cartText() + "\n\nAnything else, or tap “Done”?");
                return;
            }
            if (await answerGeneral(text, true)) { await promptStep(); return; }
            await say("I couldn’t find that on our menu. Here’s what we have:");
            await sayCards(ALL_IDS());
            return;
        }

        if (step === "name") {
            const nm = text.replace(/^(my name is|it'?s|i am|i'm|this is)\s+/i, "").trim();
            if (nm.length < 2 || nm.length > 40) { await say("Could you tell me your name? (2–40 letters)"); return; }
            o.name = titleCase(nm);
            state.name = o.name;
            state.step = "phone";
            await promptStep();
            return;
        }

        if (step === "phone") {
            if (!Engine.validPhone(text)) {
                await say("That doesn’t look like a phone number. Please include the digits, e.g. " + B.phone + ".");
                return;
            }
            o.phone = text.trim();
            state.step = "type";
            await promptStep();
            return;
        }

        if (step === "type") {
            if (/pick|collect|takeaway|take away|shop|store/i.test(text)) {
                o.type = "pickup";
                state.step = "confirm";
            } else if (/deliver|home|courier/i.test(text)) {
                o.type = "delivery";
                state.step = "address";
            } else {
                await say("Please choose “Pickup” or “Delivery”.");
                return;
            }
            await promptStep();
            return;
        }

        if (step === "address") {
            if (text.trim().length < 6) { await say("Please type your full address so the driver can find you."); return; }
            o.address = text.trim();
            state.step = "confirm";
            await promptStep();
            return;
        }

        if (step === "confirm") {
            if (Engine.isYes(text)) { await placeOrder(); return; }
            if (Engine.isNo(text)) { await cancelOrder(); return; }
            await say("Please reply “Yes” to confirm, or “Cancel order”.");
            return;
        }
    }

    // ---------- Normal conversation ----------
    async function respond(r, text) {
        switch (r.type) {
            case "menu":
                await say("Here’s our menu 👇");
                await sayCards(ALL_IDS());
                await say("Tap “Add to order” on anything you like, or ask me a question.");
                break;
            case "item":
                await say("Here’s our " + r.item.name + " 👇");
                await sayCards([r.item.id]);
                break;
            case "order":
                await startOrder(Engine.parseOrder(text));
                break;
            case "name":
                state.name = r.name;
                await say("Nice to meet you, " + r.name + "! 😊 How can I help?");
                break;
            default:
                await say(r.text);
        }
    }

    async function handleNormal(text) {
        const results = Engine.analyze(text, state);

        if (!results.length) {
            const missed = load(KEY.missed, []);
            missed.push({ text: text, time: Date.now() });
            save(KEY.missed, missed.slice(-100));
            await say(Engine.fill("Hmm, I’m not sure I understood that. 🤔\nI can help with our menu, orders, discounts, payment, delivery and opening hours.\nFor anything else, call us on {phone}."));
            return;
        }

        // Answer questions first, start the order last
        results.sort((a, b) => (a.type === "order") - (b.type === "order"));
        for (const r of results) await respond(r, text);
    }

    // ---------- Message queue (keeps replies in order) ----------
    let queue = Promise.resolve();
    function enqueue(fn) {
        queue = queue.then(async function () {
            try {
                await fn();
            } catch (err) {
                console.error(err);
                await say("Sorry, something went wrong. Please try again.");
            }
            save(KEY.state, state);
            renderChips();
        });
        return queue;
    }

    function onSend(raw) {
        const shown = raw.trim();
        if (!shown) return;
        const text = shown.replace(/[’‘]/g, "'");

        sendBtn.classList.remove("fly");
        void sendBtn.offsetWidth;
        sendBtn.classList.add("fly");

        addText("user", shown);
        enqueue(function () {
            return state.flow === "order" ? handleFlow(text) : handleNormal(text);
        });
    }

    // ---------- Form, buttons ----------
    $("form").addEventListener("submit", function (e) {
        e.preventDefault();
        const v = input.value;
        input.value = "";
        onSend(v);
        input.focus();
    });

    $("launcher").onclick = function () {
        chat.classList.toggle("open");
        if (chat.classList.contains("open")) scrollDown();
    };
    $("closeBtn").onclick = function () { chat.classList.remove("open"); };

    $("clearBtn").onclick = function () {
        history = [];
        state.flow = null;
        state.step = null;
        state.order = null;
        save(KEY.history, history);
        save(KEY.state, state);
        box.innerHTML = "";
        enqueue(welcome);
    };

    // ---------- Voice input ----------
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
        mic.classList.add("hidden");
    } else {
        const rec = new SR();
        rec.lang = "en-US";
        rec.interimResults = false;
        rec.maxAlternatives = 1;

        mic.onclick = function () {
            if (mic.classList.contains("listening")) { rec.stop(); return; }
            try {
                rec.start();
                mic.classList.add("listening");
                input.placeholder = "Listening…";
            } catch (e) { /* already running */ }
        };
        rec.onresult = function (e) { onSend(e.results[0][0].transcript); };
        rec.onend = rec.onerror = function () {
            mic.classList.remove("listening");
            input.placeholder = "Type your message…";
        };
    }

    // ---------- Start ----------
    async function welcome() {
        await say("Hi there! 👋 Welcome to " + B.name + ".\nI can answer questions and take your order. Ask me anything or pick an option below.");
    }

    document.title = B.name;
    $("siteTitle").textContent = B.tagline;
    $("siteText").textContent = "Ask our assistant about the menu, opening hours, or place an order right in the chat.";
    $("botName").textContent = B.name;

    history.forEach(renderEntry);
    scrollDown();
    renderChips();
    if (!history.length) enqueue(welcome);
})();