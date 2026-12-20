# 🥐 Smart Chatbot: Order-Taking Website Assistant

A professional, animated chatbot for small business websites, built with pure HTML, CSS and JavaScript. It needs **no API, no backend and no internet connection** to think. It understands typos, answers several questions in one message, takes full orders and gives the owner a dashboard to manage them.

The demo is for a bakery, but every business detail lives in one file (`config.js`), so it can be reused for a restaurant, salon, clinic or shop in minutes.

## ✨ Features

**Chat experience**
- Glass-style chat window with an animated, colour-shifting background and floating particles
- Typing indicator, message animations and a send-button animation
- Swipeable product cards with an "Add to order" button
- Quick-reply buttons that change with the conversation
- Voice input using the browser's speech recognition (Chrome and Edge)
- Chat history and unfinished orders survive a page refresh
- Responsive on desktop and mobile, and respects `prefers-reduced-motion`

**Smart understanding (no AI API needed)**
- **Typo tolerance:** "dicount" and "delivry" still work (fuzzy matching)
- **Scoring engine:** picks the best-matching topic instead of the first match
- **Multi-question:** "menu and timing?" gets both answers
- **Context rules:** "cancel my order" gets the refund policy, "I want a croissant" starts an order with a croissant
- Remembers the customer's name

**Order flow**
- Natural ordering: "2 croissants and a sourdough"
- Step-by-step: items, name, phone, pickup or delivery, address, summary, confirmation
- Input validation for phone numbers and addresses
- Delivery fee logic with free delivery over a set amount
- Questions can be asked in the middle of an order, then the bot continues where it left off

**Owner dashboard (`admin.html`)**
- Live stats: total orders, new orders, revenue, average order value
- Order status tracking: New, Preparing, Ready, Completed, Cancelled
- Tap-to-call customer phone numbers
- CSV export (opens in Excel)
- "Missed questions" log showing what the bot did not understand, so the owner knows what to add

## 📁 Project Structure

```
smart-chatbot/
├── index.html    # Page and chat widget structure
├── style.css     # Design, animations, colours
├── config.js     # Business data: menu, FAQs, contact info
├── engine.js     # Language understanding: fuzzy matching and scoring
├── script.js     # Chat UI, order flow, history, voice
├── admin.html    # Owner dashboard
└── README.md
```

## 🚀 Getting Started

1. Clone the repository:
   ```bash
   git clone https://github.com/YOUR-USERNAME/YOUR-REPO-NAME.git
   ```
2. Open the folder in an editor such as IntelliJ or VS Code.
3. Run `index.html` through a local server, for example the browser icon in IntelliJ or the *Live Server* extension in VS Code.
4. Open `admin.html` in the **same browser and at the same address** to see orders.

> Running through a local server (`localhost`) is recommended so that saved chat history and orders work reliably.

**Try these messages:**
- `menu and timing?`
- `dicount` (typo on purpose)
- `I want 2 croissants and a sourdough`
- `does delivery cost extra?`

## 🛠️ Customise for Another Business

Everything business-specific is in `config.js`.

**1. Business details**
```javascript
business: {
  name: "Your Business",
  tagline: "Your tagline",
  hours: "Mon–Fri: 9 AM – 6 PM",
  address: "Your address",
  phone: "+1 555 000 0000",
  email: "info@yourbusiness.com",
  currency: "$"
}
```

**2. Menu items**
```javascript
{ id: "latte", name: "Latte", price: 3.5, emoji: "☕", desc: "Freshly brewed" }
```

**3. Questions and answers**
```javascript
{
  id: "parking",
  keywords: ["parking", "park", "car"],
  answer: "Free parking is available behind {name}."
}
```
Placeholders `{name}`, `{phone}`, `{email}`, `{hours}` and `{address}` are filled in automatically.

**4. Colours** are CSS variables at the top of `style.css`.

**5. Delivery fee** is set at the top of `script.js` (`DELIVERY_FEE` and `FREE_DELIVERY_OVER`).

## 🧠 How It Works

1. The message is split into clauses at "and", "?", commas and similar separators.
2. Each clause is compared with every FAQ, menu item and built-in topic using fuzzy word matching.
3. Each topic gets a score. Only strong matches are kept, and the best ones are answered.
4. If the customer is placing an order, a step-by-step flow collects and validates their details.
5. Confirmed orders are saved and appear in the dashboard. Unrecognised messages go to the "missed questions" list.

## ⚠️ Limitations

- **Data is stored in the browser (`localStorage`)**, so the dashboard only shows orders made in the same browser. A production version needs a backend and database.
- The bot understands the topics and keywords it has been given. Very unusual phrasing may not be recognised, and the missed-questions log helps close those gaps.
- Voice input depends on browser support.
- There is no payment processing. Payment is taken on pickup or delivery.

## 🗺️ Roadmap

- [ ] Backend (Node.js and a database) so orders sync across devices
- [ ] Email or WhatsApp notification to the owner on a new order
- [ ] Login-protected admin dashboard
- [ ] Multi-language support
- [ ] AI-powered replies through an LLM API for open-ended questions
- [ ] Online payment integration

## 🧰 Built With

- HTML5
- CSS3 (animations, `backdrop-filter`, CSS variables)
- Vanilla JavaScript (ES6)
- Web Speech API
- No frameworks, no dependencies

<img width="1366" height="605" alt="p1 ai1" src="https://github.com/user-attachments/assets/82cc82a7-397a-4a88-9f06-cff4194fd167" />
<img width="1365" height="609" alt="p1 ai2" src="https://github.com/user-attachments/assets/05810a6e-e53f-4ba2-a956-1b715efe0435" />
<img width="1352" height="603" alt="p1 ai3" src="https://github.com/user-attachments/assets/630624a7-837f-43e4-8e09-9c3a25df2fbd" />
