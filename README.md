
# KarigarBill 🎙️🧾

**Voice-first invoicing and instant UPI payment assistant for India's local service technicians (*karigars*).**

Electricians, plumbers, mechanics, carpenters, and tailors spend their day working with dusty, wet, or grease-stained hands. Typing itemized bills on a small phone keyboard or scribbling paper slips slows them down and leads to forgotten spare-part charges, price disputes, and delayed payments.

With **KarigarBill**, a technician finishes a job, taps one button, and simply speaks:
> *"Ramesh garu, 2 fans fixed, 1 wire changed, ₹850"*

Within seconds, the app extracts the itemized bill, reads back a quick voice confirmation, generates a live scannable **UPI QR code**, and prepares a clean **WhatsApp receipt** with an embedded payment link—all with zero typing required.

---

## ✨ Key Features

- **Hands-Free Voice Capture:** Speak naturally in English or code-mixed Indian languages (`en-IN`, `hi-IN`, `te-IN`, `ta-IN`).
- **AI Bill Extraction:** Automatically parses customer name, itemized tasks/parts, and total amount in ₹ into structured data.
- **Voice Readback Confirmation:** Reads the parsed bill aloud via on-device Text-to-Speech so the technician can verify it without squinting at the screen.
- **Instant UPI QR & Payment Link:** Generates a standard `upi://pay` deep link and QR code compatible with GPay, PhonePe, Paytm, and BHIM—zero payment gateway fees.
- **One-Tap WhatsApp Delivery:** Pre-fills an itemized receipt and UPI link using `wa.me` click-to-chat—100% free with no WhatsApp Business API costs.
- **Downloadable Receipt Image:** Exports a clean digital receipt card directly from the browser.
- **Built-in Demo Mode:** Includes one-tap voice presets and a payment simulation button for effortless live demos in noisy environments.

---

## 💸 The ₹0 Tech Stack

KarigarBill is designed to run as a **zero-cost Progressive Web App (PWA)** using free-tier AI APIs and browser-native capabilities:

| Component | Technology | Why It's Free |
| :--- | :--- | :--- |
| **Frontend / PWA** | React + Tailwind CSS + Lucide Icons | Hosted on Vercel / Netlify free tier |
| **Speech-to-Text (STT)** | Web Speech API / Groq (`whisper-large-v3`) / Bhashini | Browser-native or generous free API quotas |
| **AI Bill Parsing** | Google Gemini API / Groq (`llama-3.1-8b-instant`) | Free tiers via Google AI Studio / Groq |
| **Voice Readback (TTS)** | Browser `window.speechSynthesis` | Runs locally on-device with ₹0 API cost |
| **UPI Payments** | Standard `upi://pay` deep link + QR generator | Direct bank-to-bank; no gateway fees |
| **WhatsApp Sharing** | `wa.me` Click-to-Chat URL scheme | Opens technician's own WhatsApp directly |
| **Storage** | Browser `localStorage` (MVP) / Supabase (Scale) | Zero backend cost for local-first MVP |

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+ recommended)
- A modern browser (Google Chrome or Android Chrome recommended for full Web Speech API support)
- *(Optional)* A free API key from [Google AI Studio](https://aistudio.google.com/) or [Groq](https://console.groq.com/) for LLM-powered bill extraction.

### Local Setup

```bash
# 1. Clone the repository
git clone https://github.com/<your-username>/karigarbill.git
cd karigarbill

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

Open `http://localhost:5173` in your browser. For the best experience, test it in mobile viewport mode or directly on an Android phone.

---

## 📲 How It Works (User Flow)

1. **Quick Profile Setup:** Save shop/technician name, trade, UPI ID, and preferred language.
2. **Tap & Speak:** Press the central mic button and speak the customer name, work done, and total amount.
3. **Verify Aloud:** KarigarBill extracts the line items and reads the bill back for a 3-second confirmation.
4. **Collect & Share:** Show the live UPI QR code for instant scanning or tap **Send on WhatsApp** to share the receipt and payment link.
5. **Track Earnings:** View paid and pending bills in your daily summary dashboard.

---

## 📊 Target Impact & Success Metrics

- **Target Audience:** India's 30–40M independent service technicians (*karigars*) and the 100M+ households they serve.
- **Speed:** End-to-end billing in **under 20 seconds**.
- **Accuracy:** Fewer than **10%** of voice bills requiring manual keyboard edits.
- **Retention:** Active technicians generating **5+ voice bills/day**, 4+ days a week.

---

## 🗺️ Roadmap

- [x] Mobile-first voice-to-bill PWA prototype
- [x] Client-side smart parser + optional Gemini/Groq LLM extraction
- [x] Live `upi://pay` QR generation & `wa.me` receipt sharing
- [ ] Improved noise-robust ASR integration (Bhashini / Sarvam AI) for regional dialects
- [ ] Voice-driven inventory/spare-parts reminders
- [ ] Exportable monthly income summary PDF to help technicians access micro-credit

---

## 📄 License

This project is open-source and available under the [MIT License](LICENSE).
