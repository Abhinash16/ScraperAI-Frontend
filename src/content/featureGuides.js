// Copy for the feature guide hub (DocumentationPage), the "Things to know"
// cards on each screen (components/ThingsToKnow.vue) and the go-live checklist.
// Keep it in plain language: this is read by clients, not developers.

export const FEATURE_GUIDES = [
  {
    id: "bot-profile",
    name: "Bot profile",
    icon: "$user-cog",
    route: "/dashboard/bot-profile",
    summary:
      "Your bot's name, tone, business facts, and rules, all set by you.",
    steps: [
      "Fill in Identity, Business facts, Rules, Escalation, Conversation and (if you sell) Sales, then save the draft.",
      "Click Test in sandbox and ask the questions your customers ask.",
      "When the answers look right, click Publish.",
    ],
    thingsToKnow: [
      "Changes do nothing for customers until you publish them. Saving only updates your draft.",
      "The sandbox tests your saved draft, so you can try changes before they go live.",
      "Business facts win over your website. If they disagree, the bot uses the facts on this page.",
      "Support hours (Business facts → Contact) are when your team takes calls and calls customers back. The bot tells customers these hours, and outside them says when the team will call (like \"tomorrow between 10 AM and 7 PM\") instead of \"shortly\". Left empty, it uses your phone line's team hours.",
      "Messages with an escalation keyword always go to a person.",
      "Serious complaints (legal action, police, consumer forum, social media) are detected in English, Hinglish, Hindi and Kannada. It's on for every account; change it under Escalation. The bot apologises and says your team will contact the customer personally. It never helps file a case or gives legal advice. The conversation shows as escalated in the Inbox, and your alert addresses get an \"Urgent: a customer mentioned legal action\" email.",
      "Make sure your alert addresses (Escalation settings) reach someone who will call the customer the same day.",
      "When an answer takes more than a few seconds (6 by default), the customer first gets a short holding message. You can turn it off or change the timing under Conversation. The sandbox doesn't send it.",
      "Under Conversation you can also set how many AI replies one chat gets in 24 hours (website, WhatsApp and email separately), when a conversation ends after no messages (email: 3 days by default), and the handoff message sent when the limit is reached.",
      "The holding and handoff messages can be Auto (the bot writes them for each customer, in their language and your tone) or Fixed text. Auto falls back to the fixed text if it fails.",
      "Sales turns on sales mode: the bot helps interested customers book and scores every chat as a lead. It needs \"What the bot does\" set to Support and sales. See the Sales mode and leads guide.",
      "You can restore any of your last 20 published versions from History.",
      "Under Advanced → Reply model you can choose the AI provider, OpenAI (GPT) or Anthropic (Claude), and pick a smarter model. It answers everything the customer sent in one reply, uses their bookings, requests and payments without being asked, and explains photos and location pins. It costs more per reply and can take a few seconds longer. Use it for customers with account data and messages with photos, voice notes or pins (recommended), or for every reply. It's saved straight away, not with the draft; changing it clears saved answers so new replies use it, and only your account changes.",
      "The Reply model only chooses which AI writes the replies. Your OpenAI key and the Automatic AI replies switch are in Data & integrations → OpenAI & replies, and the bot needs both, even with Claude.",
      "If you choose Claude and it can't answer (an outage, no credit or a timeout), the customer is answered by OpenAI GPT-4o mini automatically, so no message goes unanswered. Follow-ups and reminders use the same provider. Search, summaries and reading photos and voice notes always stay on OpenAI.",
      "Under Advanced → Reminders on WhatsApp you can let the bot message customers at the time they named (\"contact me tomorrow\"). It's off by default and saved straight away. See the Reminders on WhatsApp guide.",
    ],
  },
  {
    id: "knowledge",
    name: "Knowledge",
    icon: "$folder-open",
    route: "/dashboard/knowledge",
    summary:
      "Everything the chatbot knows, grouped into sources: your website pages, documents you upload, FAQs, notes you write, and answers learned from chats.",
    steps: [
      "Create a Website source and import pages by URL, sitemap, or a CSV/JSON file.",
      "Add a Notes source for facts that aren't on your website, like policies, timings, or contact details.",
      "Click Upload document to add a PDF, Word or text file.",
      "Open an item to check its text, edit it, and publish it. Only published items are used by the bot.",
    ],
    thingsToKnow: [
      "Website pages are read once, when you import them. Nothing refreshes on its own: when your site changes, re-import the page or edit its text here.",
      "Re-importing a page you edited by hand replaces your edits with the website's current text.",
      "Unpublishing, archiving, or deleting takes effect right away. Pausing a source hides all of it from the bot without deleting anything.",
      "Pages behind a login, or sites that block bots, may come out empty or incomplete. Open the page to check its text.",
      "The chatbot treats everything published as true, so archive old offers and anything you don't want quoted.",
      "If the chatbot gives a wrong answer, find the item it came from, then fix it or unpublish it. \"What the bot searches\" on an item shows the exact text the bot uses.",
      "Upload a PDF, Word or text file (up to 15 MB) and the bot learns from it: each section becomes an item you can review and edit. Scanned PDFs (pictures of pages) aren't supported yet; upload the original document or a PDF saved from Word. To update a document, upload the new version: its sections replace the old ones once it's ready, and the old version keeps working until then. We keep only the text, not the file.",
      "We check your knowledge every day and every week: items past their 'valid until' date are hidden from the bot automatically, offers whose dates have passed and pages that disappeared from your website are flagged, and contradictions are re-checked. Your health score is the share of your published knowledge with no open problems. Every Monday we email your alert contacts a short report with what to fix first.",
    ],
  },
  {
    id: "setup",
    name: "Setup and go live",
    icon: "$rocket",
    route: "/dashboard/setup",
    summary:
      "A guided setup for a new bot, or for rebuilding your knowledge without downtime: import your website, review the Bot Profile and FAQs, test, then switch over.",
    steps: [
      "Start a setup: New client, or Rebuild my knowledge.",
      "Work through the steps: website, Bot Profile, FAQs, issues, and tests.",
      "When the checklist is complete, click Switch over.",
    ],
    thingsToKnow: [
      "Nothing you build in a setup reaches customers until you switch over. They keep getting your current answers.",
      "Test the new knowledge in staging: pick \"New setup (staging)\" in the sandbox and when you run tests.",
      "Switching over deletes the old knowledge sources you're replacing, in the same step that makes the new ones live.",
      "Every required checklist item must be done before you can go live.",
    ],
  },
  {
    id: "quality",
    name: "Quality tests",
    icon: "$circle-check",
    route: "/dashboard/quality",
    summary:
      "Test questions with expected answers. A run asks your bot every question and an AI judge grades each reply.",
    steps: [
      "Click Generate from FAQs to turn your FAQs into test questions, or add your own.",
      "Click Run tests. The first finished run becomes your baseline.",
      "Open a run to see what failed and why, then fix the knowledge or the test question.",
    ],
    thingsToKnow: [
      "Tests use your FAQs as questions, including other ways customers ask them.",
      "Runs happen in the sandbox, so customers never see them.",
      "Every run is compared with your baseline. A drop of more than 5 points is flagged as a regression.",
      "Test your draft Bot Profile with \"Test my draft profile\" before you publish it.",
      "A failing test means the knowledge is wrong or missing, or the test question's expected answer is out of date.",
    ],
  },
  {
    id: "knowledge-checks",
    name: "Knowledge checks",
    icon: "$shield-alert",
    route: "/dashboard/knowledge/issues",
    summary:
      "We check new knowledge before the bot uses it: contradictions, duplicates, secrets and ID numbers, other people's contact details, and text that tries to give the bot instructions.",
    steps: [
      "Open Knowledge > Issues to see what the checks found.",
      "Open an issue to compare the two items side by side, with the conflicting words highlighted.",
      "Edit or archive the wrong item, then resolve the issue. Dismiss it, with a reason, if it isn't a problem.",
    ],
    thingsToKnow: [
      "Every item is checked when it's published. If a blocker is found, the item stays out of the bot's reach and shows \"Needs review\".",
      "When two items disagree, the more trusted one wins: FAQs over notes, and notes over website pages. The other is held (hidden from the bot) until the issue is resolved.",
      "\"Publish anyway\" needs a reason, which is saved with the item.",
      "A dismissed issue only comes back if the item's text changes. Editing, unpublishing, archiving, or deleting an item closes its issues.",
      "Give an item a \"valid until\" date (pages, notes and document sections) and the bot stops using it after that date. Setting a later date or clearing it shows it again right away.",
      "Issues found by the daily and weekly checks close themselves when the problem is gone. Info findings, like items no customer reply used in 60 days, are suggestions and don't lower your health score.",
    ],
  },
  {
    id: "faqs",
    name: "FAQs",
    icon: "$message-circle-question-mark",
    route: "/dashboard/knowledge",
    summary:
      "Questions with exact answers. When a customer's question matches, the bot gives your answer.",
    steps: [
      "In Knowledge, create an FAQs source.",
      "Add FAQs one by one, import a CSV (download the template first), or click Suggest from website.",
      "Review suggested FAQs: approve the good ones and reject the rest.",
    ],
    thingsToKnow: [
      "FAQ answers take priority over text from your website, so use them for anything the bot must get exactly right.",
      "Add other ways customers ask the same question. More phrasings help the bot match.",
      "Suggested FAQs are drafts. Nothing reaches customers until you approve it.",
      "Editing a published FAQ updates the live answer once it has been re-indexed.",
    ],
  },
  {
    id: "knowledge-gap",
    name: "Knowledge gap",
    icon: "$lightbulb",
    route: "/dashboard/knowledge-gap",
    summary:
      "Questions customers asked that the chatbot couldn't answer. Answer them once and the chatbot learns the answer.",
    steps: [
      "Open a pending question to see the conversation it came from.",
      "Write the correct answer and save it.",
      "Defer questions you don't want the chatbot to answer.",
    ],
    thingsToKnow: [
      "Check this list every day in your first weeks live. It's the fastest way to improve answers.",
      "Write answers as you'd want them repeated to any customer. Don't include one person's details.",
      "Your answer is published as an FAQ in the \"Learned from chats\" source in Knowledge. Edit it, add other ways to ask, or unpublish it there.",
    ],
  },
  {
    id: "chats",
    name: "Chats",
    icon: "$message-square-text",
    route: "/dashboard/chat",
    summary:
      "Every conversation from your website, WhatsApp, email and phone calls, live. Read along, take over, and close tickets.",
    steps: [
      "Open a chat to see the full history as it happens.",
      "Turn AI off for that chat to reply yourself, and turn it back on when you're done.",
      "Set the ticket status so your team knows what's handled.",
    ],
    thingsToKnow: [
      "Search by phone number to find a customer's chats on every channel: their WhatsApp or calling number, a website chat's verified number, or the number matched to an email chat. Type at least 3 digits; part of a number works, and spaces, dashes and +91 don't matter. The search works together with the status and channel filters.",
      "For WhatsApp photos, voice notes and location pins, the chat shows what the bot read: the photo's description, the voice note's transcript or the pin's place. It appears shortly after the message arrives, so reopen the chat if it isn't there yet.",
      "With the Customer API set up, the Customer button on WhatsApp chats, phone calls and verified website chats shows what your API says about that customer: their service requests, payments and refunds, what's coming up, bookings, dues and referrals (their code, points balance and the friends they invited, with whether each was rewarded). It's what the bot sees. Notes marked Internal are for your team; the bot never quotes them. Use Refresh to ask your API again.",
      "Email chats show the customer's name and address, and the subject. Attachments are listed by name. Write your reply with formatting (bold, lists, links, quotes) and press Send email or Ctrl+Enter. It's emailed in the customer's thread (marked Sent by email), and the bot pauses in that chat for 24 hours. The Customer button shows their account once they've proved it (mobile + an account detail, or their registered email); before that it says Not matched to an account yet.",
      "Replying needs the chat:reply permission. Reading needs chat:read. Set these in Team.",
      "Your replies are sent as your business, not as the AI.",
      "Turn AI off before you reply, so the bot doesn't answer at the same time as you.",
      "You only ever see your own business's chats.",
      "A bot message with a Follow-up badge was sent by the bot on its own, after a customer who was close to buying went quiet (sales mode). Replying to it yourself stops further follow-ups in that conversation.",
      "A bot message with a Reminder badge went out at the time the customer asked to be contacted (\"message me tomorrow\"). A banner at the top of the chat shows a reminder that's still to come, with a Cancel button. See the Reminders on WhatsApp guide.",
    ],
  },
  {
    id: "sandbox",
    name: "Sandbox",
    icon: "$flask-conical",
    route: "/dashboard/sandbox",
    summary:
      "Test the chatbot as a customer would, with real answers, without anything reaching customers.",
    steps: [
      "Ask the questions your customers ask most.",
      "Switch between the website assistant, the WhatsApp bot and email replies to compare them.",
      "Fix any wrong answer in Knowledge or Knowledge Gap, then ask again.",
    ],
    thingsToKnow: [
      "Nothing in the sandbox is sent to customers, and it doesn't trigger alerts.",
      "The sandbox uses your saved Bot Profile draft, so you can test changes before you publish them.",
      "Before going live, test pricing, refunds, timings, and \"talk to a human\" questions.",
    ],
  },
  {
    id: "widget",
    name: "Website widget",
    icon: "$code",
    route: "/dashboard/integration?section=widget",
    summary:
      "The chat bubble on your website. Paste one script tag and choose which domains can use it.",
    steps: [
      "Copy the embed script from Channels → Website widget.",
      "Paste it before </body> on every page where you want the chat.",
      "Add your domains under Allowed domains, then save.",
      "Optionally set a support WhatsApp number, so escalated website chats also get a WhatsApp link to your team.",
    ],
    thingsToKnow: [
      "Once you add any domain, the chat only works on those sites. Add staging domains too if you test there.",
      "Each visitor gets a private session issued by our server, so no visitor can read another visitor's chat.",
      "The key in the script is public by design. The domain list is what protects it.",
      "Visitors who chatted before the security update still see their history.",
      "Website chat: when a customer asks for a person, the conversation is marked escalated and your alert emails are notified, and the bot keeps answering. With scraperDesk connected and the customer's phone verified, an SR is created too. Add a support WhatsApp number to also give the customer a WhatsApp link.",
      "On the website, if the customer hasn't verified their phone, the bot asks for a number to call back. You get an email with it, and an SR in scraperDesk if connected. A typed number is only used to call back; it never gives access to their account. The Inbox shows it at the top of the chat, marked Verified on WhatsApp or Not verified (typed by the customer).",
    ],
  },
  {
    id: "api-keys",
    name: "API keys",
    icon: "$key-round",
    route: "/dashboard/team?tab=api-keys",
    summary:
      "API keys let your own website or app use ScraperAI chat through our SDKs. Publishable keys go in your site or app, and you choose which domains and app IDs may use them. Secret keys stay on your servers. Test keys let you try everything without sending webhooks or affecting your reports. Revoking a key stops it immediately.",
    steps: [
      "Open your avatar menu → Team & security → API keys and create a key.",
      "For a website or app, create a publishable key and add your domains and app IDs.",
      "For your servers, create a secret key and store it right away: you'll only see it once.",
      "Try things with a test key first, then switch to a live key.",
    ],
    thingsToKnow: [
      "A publishable key with no domains or app IDs works from any website or app. Add yours to stop others from using it.",
      "Never put a secret key in a website or app. If one leaks, revoke it and create a new one.",
      "Chats opened with a test key show a Test chip in the inbox. The bot answers normally, but no webhooks fire, nothing is learned and they don't count in reports.",
      "Revoking a key stops it immediately: apps and websites using it can't chat any more. Revoked keys can't be edited or turned back on.",
      "Your website widget's script tag keeps its own key. Manage its domains in Widget settings.",
    ],
  },
  {
    id: "whatsapp",
    name: "WhatsApp",
    icon: "$whatsapp",
    route: "/dashboard/integration?section=tellephant",
    summary:
      "Let the bot reply on your WhatsApp Business number, through Tellephant or straight through Meta with your own Meta app.",
    steps: [
      "Open Channels → WhatsApp and choose how you connect: Tellephant / KwikEngage, or Meta (WhatsApp Cloud API).",
      "Tellephant: save your Tellephant API key (we check it with Tellephant when you save), paste the webhook URL into your Tellephant account and turn on automatic replies.",
      "Meta: copy the webhook URL and verify token into your Meta app, then enter your Phone number ID, WhatsApp Business Account ID, permanent token and App secret. The steps to find them are on the page.",
      "Send a message to your business number from your phone to check that it arrives.",
      "Add your WhatsApp business number to turn on phone verification for website and app chats.",
    ],
    thingsToKnow: [
      "Treat the webhook URL as a password. If it leaks, regenerate it.",
      "With Meta, you pay Meta directly, on your own card in WhatsApp Manager. The bot works the same way: replies, photos, voice notes and pins, verification, follow-ups, reminders and templates.",
      "With Meta, your team answers from the ScraperAI Inbox: there is no other inbox. Photos and voice notes are fetched from Meta when you open the chat, and Meta keeps them for about 30 days.",
      "With Meta, use a permanent System User token. The token on Meta's API Setup page expires after 24 hours.",
      "Templates the bot sends (payment links, call links, request confirmations) must be approved in your WhatsApp account under the same names.",
      "If Meta can't deliver a message, the WhatsApp page shows Meta's reason.",
      "Switching back to Tellephant keeps your Meta settings, so you can switch again without retyping them.",
      "WhatsApp chats show up in Chats next to website chats. You can reply from the chat: it's sent to the customer on WhatsApp within the 24-hour window, even with the bot's auto-replies off, and the bot stays quiet for a couple of minutes after.",
      "The bot reads photos, voice notes and location pins. It describes a photo, writes out a voice note and reads a pin's place, then replies to that. In Chats, you see what it read under the message. If it can't read one, it sends a standard acknowledgement and the chat says so.",
      "With the Customer API set up, the bot checks what customers send against their data: if they report a problem that already has an open service request, it gives that request's ID and stage instead of starting again. A payment screenshot is matched against their recent payments by amount and date, and is never taken as proof of payment on its own.",
      "If your Customer API sends a rental's battery-swap status, the bot uses it when a customer says swapping isn't working: for an unpaid bill it gives the amount and the pay link and says access comes back about 30 minutes after paying; when your team paused it or the card was cancelled, it offers to raise a service request and never guesses why or promises a time.",
      "Customers chatting on your website or app can prove their phone number by sending a ready-made message to your WhatsApp number, with no code to type. Add your WhatsApp business number here to turn it on. Verified chats show a ✓ with the number, and the verification lasts for that conversation.",
    ],
  },
  {
    id: "email",
    name: "Email",
    icon: "$mail",
    route: "/dashboard/email",
    summary:
      "Forward your support inbox to us and the bot answers customers' emails in the same thread, with the same knowledge, account checks, requests and hand-overs as WhatsApp and your website.",
    steps: [
      "Open Channels → Email and copy your forwarding address.",
      "Gmail: Settings → Forwarding and POP/IMAP → Add a forwarding address → paste it. Gmail sends a confirmation, which shows on the Email page within a minute (press Refresh). Open the link, or enter the code, to confirm.",
      "To test safely: leave Disable forwarding on and create a Gmail filter From: your own address → Forward it to the forwarding address. Only your test emails reach the bot.",
      "When you're happy: choose Forward a copy of incoming mail to the forwarding address, and keep Gmail's copy in the Inbox.",
      "Outlook or Microsoft 365: create a rule Redirect to the forwarding address. Use Redirect, not Forward: a forward makes the email look like it came from you.",
      "Enter your support address and the account details customers know (like booking ID), switch it on and save.",
    ],
    thingsToKnow: [
      "Answer email customers from the ScraperAI Inbox, not from Gmail: the bot doesn't see replies sent from Gmail.",
      "Replies come from our sending address with your company's name (or the name you set), and replies go back to your support address. When customers answer, their email reaches your inbox as usual and comes to the bot through the forward.",
      "Copy replies to: every reply, the bot's and your team's, is also sent there as a hidden copy, so your inbox shows the whole conversation. Usually your support address. Without it, replies only show in the ScraperAI Inbox.",
      "The bot reads the new part of each email (not the quoted history or signature), and the subject when it starts a new topic. Photos are read like WhatsApp photos. Other attachments are listed by name in the Inbox; they can't be downloaded there.",
      "The bot never answers auto-replies, out-of-office replies, mailing lists and bulk mail, no-reply senders, bounces, your own support address, its own replies coming back, or emails that only say thanks or ok. It sends at most 5 emails an hour to one sender.",
      "Emails that aren't from customers (job applications, vendor or partnership pitches, marketing, automated notifications) get no bot reply. The chat says why, for example \"Not answered: this looks like a job application\", so you can reply from the Inbox if it needs an answer.",
      "Sign-in and verification-code emails (like \"Your one-time password\") are never answered or stored.",
      "Never answer these senders: add domains (like your own company's, subdomains included) or whole addresses, up to 20, so staff emails aren't answered. Their emails aren't stored either.",
      "An emergency email (a breakdown, an accident) gets your helpline number first.",
      "An email address alone proves nothing about an account. The bot asks for the customer's registered mobile number. If your Customer API has the sender's email address on that account, that's enough; otherwise the customer also gives one account detail (like a booking ID), which must match what your API returns for that mobile. A detail made only of numbers needs at least 5 digits.",
      "Customers get 5 tries a day per conversation. A match lasts 90 days for that email address. After it, the bot answers with their account, sees their open service requests and can raise requests. Replies only ever go to the customer's own address.",
      "Under Advanced you can choose which fields in your API's answer count as proof (like id), to leave out weak details such as a vehicle number printed on the vehicle.",
      "One conversation per customer address. A new one starts after 3 days without emails, and the bot gives up to 10 AI replies a day per chat before handing over. Change both in Bot Profile → Conversation.",
      "Requests: the bot can raise request actions that have Email ticked in their channels. Payment links are never sent by email.",
      "When a customer asks for a person or complains, the conversation is marked escalated and your alert addresses get an email with the customer's address. With a matched account, a scraperDesk SR is raised too; without one, the bot asks for a number to call back.",
      "A reply you type in the Inbox on an email chat is emailed to the customer in the same thread, and the bot stays out of that conversation for 24 hours. If sending fails, the chat says so and this page shows the error.",
      "Emails reach us even while email is off (the page shows when the last one arrived), but the bot only answers when it's on.",
    ],
  },
  {
    id: "phone-line",
    name: "Phone line",
    icon: "$phone-call",
    route: "/dashboard/phone-line",
    summary:
      "Let the AI talk to people on the phone. Try it now from any phone with a test link; calls to your own phone number are coming soon.",
    steps: [
      "Pick the language, voice and speaking style, and save.",
      "Under Test links, click Create test link. Add who it's for and, if you like, a customer's phone number. Leave Create real bookings and service requests unticked to keep it a sandbox.",
      "Open the link on any phone, press Call and talk. Earphones work best.",
      "Read the call afterwards in the Inbox, where it's marked Test.",
    ],
    thingsToKnow: [
      "Test links are live now. Calls to your own phone number are coming soon: Scraper AI will connect your number when it's ready.",
      "Anyone with a test link can call, so share it only with people you trust. Turn a link off at any time; a call on it ends within 30 seconds.",
      "Each link has a minutes limit (60 by default) and expires after a number of days (7 by default). One call at a time per link, up to 10 minutes a call.",
      "Calls on a test link run in sandbox by default: the AI never sends real payment links or raises real requests. Each link's calls show in the Inbox as one conversation marked Test.",
      "Tick Create real bookings and service requests when creating a link, and its calls do it for real: payment links and bookings, service requests and call backs, and pages sent on WhatsApp, all for the link's phone number (needed for this). Webhooks, escalation emails and knowledge gaps stay off. The list marks each link Real actions or Sandbox.",
      "Add a customer's phone number to a test link and the AI treats the caller as that customer, so it can look up their bookings. Leave it empty for an unknown caller.",
      "Every call opens with \"Thank you for calling <your company>. How may I help you?\" Your chat greeting isn't used on calls.",
      "Turn on Caller speaks first and the AI stays silent until the caller speaks. If they say hello, it greets them; if they ask a question, it answers straight away. If nobody speaks for 5 seconds, it greets them anyway.",
      "Answers on calls are short and direct, and the AI starts speaking while it's still working out the rest of the answer, so callers aren't left waiting in silence.",
      "When the caller says \"no, that's all\" or \"bye\", the AI says \"Thank you for calling <your company>. Have a good day.\" and ends the call.",
      "With the language set to Any (the caller's language), the AI answers in the language the caller speaks. Once it's clear (e.g. Hindi or Hinglish), the call continues fully in that language, like a Hindi call. If the caller clearly switches, the AI says so (\"ज़रूर, अब हिंदी में बात करते हैं।\") and continues in the new language.",
      "Unless you pick one, calls use the voice marked (default). Kannada, Telugu and Bengali are spoken in a matching Sarvam voice.",
      "Voice, speaking style, language, background sound and team hours apply to test links too. \"When the AI answers\" only applies to calls to your phone number: test links ignore those hours.",
      "When a caller asks for a person, the call goes to your team. Outside your team's hours, the caller hears those hours and stays with the AI. Once your number is connected, calls outside the AI's hours, or when it's off, go straight to your team.",
      "Turn on Offer a call back outside agent hours and a caller who asks for a person outside your team's hours is offered a call back. On a yes, the AI raises it with the request action you choose (with the fixed inputs you set, like type = sr-general, plus what the caller said) and sends your WhatsApp template. It's offered once per call, and only when the caller's number is known. Off, the caller only hears your team's hours.",
      "Turn on Send links on WhatsApp during calls and the AI can send the caller one of your pages on WhatsApp with your approved template. It only sends pages listed in Bot Profile → Business facts: your links, your website and each location's map link, never a link it made up. Off, it tells the caller where to find the page.",
      "Both WhatsApp templates must be approved in your WhatsApp account first: the links one with one variable (the link), the call back one with none.",
      "Hours are in your business's time zone (Bot Profile → Business facts) and can run past midnight, like 20:00 to 06:00.",
      "If you set Support hours in Bot Profile → Business facts → Contact, the bot uses those to tell customers when your team will call back. Team hours here are used only when Support hours are empty.",
      "Your numbers are connected by Scraper AI and can't be changed here, so no one else can take your calls.",
      "Changes apply from the next call.",
    ],
  },
  {
    id: "scraperdesk",
    name: "scraperDesk",
    icon: "$clipboard-list",
    route: "/dashboard/scraperdesk",
    summary:
      "Connect scraperDesk, the CRM desk where your team works service requests (SRs). The bot raises SRs there itself, and every hand-over to your team becomes an SR.",
    steps: [
      "In scraperDesk, open API clients → New API client, name it (like \"ScraperAI bot\"), choose the Manage tickets preset and copy the key (srk_…). It's shown only once.",
      "Open Data & integrations → scraperDesk, paste the key and press Check. The address is filled in for you.",
      "Choose the channels, whether the bot raises SRs from chats, and the hand-over funnel.",
      "Switch it on and press Save.",
    ],
    thingsToKnow: [
      "Check tells you in plain words whether the key works (\"Connected to … · 3 funnels\") or what to fix. It saves nothing.",
      "Saving with the connection on checks the key again. A key that can't be used is never switched on.",
      "One system raises the bot's service requests: your own request action if you have one switched on (Actions), otherwise scraperDesk. Hand-overs always go to scraperDesk. If your own action is on, the page says so under Raise SRs from chats; the setting takes effect once that action is off.",
      "The bot knows each customer's service requests: asked about one, it gives the SR number and status. That covers requests it raised in any system, plus live status from scraperDesk when connected.",
      "Raise SRs from chats: when a customer has a problem your team must handle, the bot offers to raise an SR, and on a yes gives the customer its code (like SR000042). It picks the funnel from your scraperDesk funnels by their name and category.",
      "Hand-overs become SRs: when the bot hands a chat to a person (the customer asks for one, or a serious complaint, on any channel), an SR is created in the hand-over funnel with the latest messages. If that number already has an open SR in that funnel, the hand-over is added to it instead, so there are no duplicates.",
      "Funnels come from scraperDesk. Add or rename them there; there's nothing to change here.",
      "On the website chat, an SR needs the customer's phone, so it works only for customers who verified their phone and signed in.",
      "Connecting adds an action called \"scraperDesk service request\" on the Actions page. It's managed by this connection: change it here, not there.",
      "If scraperDesk refuses a hand-over SR (for example a number that isn't a 10-digit Indian mobile), the reason shows as the last problem on this page.",
      "Not yet: the SR doesn't link back to the chat, and changes on the SR (resolved, a comment) don't come back to the bot or the customer.",
      "Disconnect removes the saved key and switches the connection off. SRs already in scraperDesk stay there.",
    ],
  },
  {
    id: "ai-provider",
    name: "OpenAI account & automatic replies",
    icon: "$bot",
    route: "/dashboard/integration?section=ai-provider",
    summary: "Your OpenAI key, and the switch that lets the AI answer customers on its own.",
    steps: [
      "Open Data & integrations → OpenAI & replies and add your OpenAI key.",
      "Turn on Automatic AI replies.",
      "To choose which AI writes the replies (OpenAI GPT or Anthropic Claude, standard or smarter), go to Bot Profile → Advanced → Reply model.",
    ],
    thingsToKnow: [
      "This page doesn't choose the AI model. That's the Reply model card in Bot Profile → Advanced.",
      "The bot only replies on its own when Automatic AI replies is on and an OpenAI key is saved, even if you chose Claude.",
      "Replies written by OpenAI are billed to your OpenAI account. Replies written by Claude run on Scraper AI's Claude account.",
      "Your key is never shown again after you save it. To change it, enter a new one.",
      "Set a monthly spending limit in your OpenAI account.",
    ],
  },
  {
    id: "security",
    name: "Security: how we protect your keys",
    icon: "$shield-check",
    summary:
      "What happens to the API keys, WhatsApp key and headers you give us.",
    steps: [
      "Create a dedicated OpenAI project key just for ScraperAI, with a monthly spending limit (OpenAI dashboard → Projects → API keys / Limits). You can revoke it at any time without affecting your other systems.",
      "To change a key, enter a new one. To stop its use, remove it.",
    ],
    thingsToKnow: [
      "Encrypted before it's stored. Your API keys, WhatsApp key and integration/webhook headers are encrypted with AES-256-GCM (the encryption standard banks use) before they reach our database. Database backups only ever contain the encrypted form.",
      "Never shown again. Once saved, a key is never sent back to any screen or API, not to you, your team or our support staff. You'll only see that it's set and, for headers, masked values (********). To change it, enter a new one.",
      "Used only for its purpose. Your OpenAI key is used only to write your bot's replies to your customers. It's decrypted in memory just for that request, sent only to OpenAI over an encrypted connection (HTTPS), and never written to logs.",
      "You stay in control. Replace or remove a key at any time. Removing it stops its use immediately.",
    ],
  },
  {
    id: "webhooks",
    name: "Webhooks & API config",
    icon: "$webhook",
    route: "/dashboard/integration?section=webhooks",
    summary:
      "Tell your systems when a chat needs a person or becomes a hot lead. Connect product and customer APIs for live answers.",
    steps: [
      "Add a URL for Escalate or Hot lead events.",
      "Connect your product or customer API under Data & integrations so the bot can answer with live data.",
    ],
    thingsToKnow: [
      "Set up Escalate before going live, so \"I want to talk to a person\" reaches your team.",
      "Website chat: a customer asking for a person marks the conversation escalated and notifies your alert emails, on every account. The bot keeps answering. With scraperDesk connected and the customer's phone verified, it also creates an SR. Add a support WhatsApp number (Website widget) to also give the customer a WhatsApp link.",
      "On the website, if the customer hasn't verified their phone, the bot asks for a number to call back. You get an email with it, and an SR in scraperDesk if connected. A typed number is only used to call back; it never gives access to their account. The Inbox shows it at the top of the chat, marked Verified on WhatsApp or Not verified (typed by the customer).",
      "Your endpoint should respond quickly. Slow endpoints can time out.",
      "Only Escalate hands the chat to your team. Hot lead just tells your system; the bot keeps chatting.",
      "When a customer mentions legal action, the police, a consumer forum or social media, your alert addresses get an \"Urgent: a customer mentioned legal action\" email straight away (you can turn this off under Bot Profile → Escalation). Make sure these addresses reach someone who will call the customer the same day.",
      "Hot lead is sent once per conversation, when the lead score reaches the hot-lead score you set under Bot behaviour → Sales. It includes the customer's phone, the stage, the score and what they want (product, location, start date, how long) and the next step.",
      "If we can't send an escalation to your system (the call fails, or the webhook was switched off after 3 failures), we email your alert addresses with the customer's phone, channel and message so someone can contact them. Set them under Escalate; empty means your account email. A webhook you turned off yourself sends no alerts.",
    ],
  },
  {
    id: "alerts",
    name: "Alerts",
    icon: "$bell",
    route: "/dashboard/alerts",
    summary:
      "Choose who hears about what: each kind of alert can go by email, to a Slack channel, or both, so each team gets its own alerts.",
    steps: [
      "Add your default alert addresses. Empty means your account email.",
      "To use Slack: in Slack open Apps → Incoming WebHooks → Add to Slack, choose a channel and copy the URL.",
      "On the Alerts page press Connect a Slack channel (or Add channel), paste the URL, name the channel, press Send test message and, when it shows up in Slack, Add. Repeat for each team's channel.",
      "In What goes where, switch email on or off and pick a Slack channel (or Off) for each kind of alert. Each kind can also go to its own email addresses.",
    ],
    thingsToKnow: [
      "There are six kinds: Serious complaints, Customer wants a person, Hot leads, Integration problems (your product or customer API, webhooks, scraperDesk, WhatsApp, the phone line, email or Slack not delivering), Bot & knowledge (reply errors, knowledge issues, unanswered questions piling up, answer quality, an unpublished Bot Profile) and the Weekly summary.",
      "Split them by team: for example complaints and hand-overs to customer service's channel and email, Integration problems to your tech person, Bot & knowledge to whoever looks after the bot's content.",
      "You can connect up to 5 Slack channels. Each webhook posts into the one channel chosen when it was made: to move a channel, make a new webhook and press Replace.",
      "Removing a channel switches Slack off for the kinds that went to it; they're never moved to another team's channel. Pick another channel for them in What goes where.",
      "Each kind can go to its own email addresses (Send to other addresses). Empty means your default addresses.",
      "Hot leads: until you change it here, email follows the \"Email my team when a lead turns hot\" switch in Bot Profile → Sales. A change here takes over.",
      "If Slack refuses an alert (the webhook was removed or the channel archived), the reason shows in red next to that channel and on Home under Account health. It clears when the next alert gets through.",
      "Removing your Slack channels doesn't change your email alerts.",
      "Reply errors and product API outages also go to Scraper AI's support team, whatever you choose here.",
    ],
  },
  {
    id: "product-api",
    name: "Products and prices",
    icon: "$tag",
    route: "/dashboard/integration?section=api-config&tab=product-api",
    summary:
      "Let the bot answer price and stock questions from your price list: upload a file, connect a Google Sheet, or connect your own product system.",
    steps: [
      "No developer? Choose \"Upload a file\" and add your price list in Excel (.xlsx) or CSV. Any layout works as long as it has a product name and a price.",
      "Check the columns we matched and the rows that need fixing, press \"Try it\" to test the bot with your file, then \"Go live\". Customers see nothing until then.",
      "When prices change, upload the file again and go live. The current one keeps working until you do.",
      "Keep your prices in Google Sheets? Choose \"Connect a Google Sheet\", share the sheet as \"Anyone with the link\" (Viewer) and paste its link. After you go live, your changes reach customers within 15 minutes.",
      "Have your own product system? Choose \"Connect your API\" and follow the next steps.",
      "Build one URL that answers both a search and a full listing. Use our format, or map your own field names under Field mapping.",
      "Open Data & integrations → Products → Connect your API, enter the URL and how we sign in, and use \"Try it\" before saving. It shows what we send, what comes back, and what the AI sees.",
      "Save (saving test-calls your API), then ask \"what's available?\" in the sandbox.",
      "Check Recent calls on the same page if answers stop showing live data.",
    ],
    thingsToKnow: [
      "The bot only states prices and stock from this data, never from your website text.",
      "Prices come from one place at a time: your file, your Google Sheet or your API. You can keep your API set up next to a sheet and switch between them.",
      "Google Sheets: anyone with the link can see the whole sheet, so keep cost prices and suppliers in another one. If a change looks broken (a column renamed, most prices gone, sharing switched off), customers keep the last good version and we alert your team.",
      "In a file: if there's no stock column, the bot won't tell customers whether something is in stock. Write \"On request\" as the price for products you quote individually.",
      "A file can have up to 2,000 products and 5 MB. We don't use columns such as cost price or supplier unless you choose them.",
      "The full listing must include prices and availability. Without availability, the bot can't say which products are in stock.",
      "Broad questions like \"which bikes are available?\" or \"cheapest petrol scooty\" are answered from the full listing, filtered to what's in stock.",
      "Respond within 3 seconds (the timeout setting). The full listing can be up to 10 MB.",
      "Sign-in: headers (as before), a bearer token, a username and password (Basic), or an API key in the URL (e.g. ?api_key=…). Tokens, passwords and keys are encrypted and never shown again.",
      "Extra parameters are sent with every call. Values and the URL can use {{query}} and {{limit}}, e.g. https://api.example.com/products/search/{{query}}.",
      "Reliability: we retry once on connection errors, never wait longer than your timeout, and pause calls for 60 seconds after 5 failures in a minute, so customers aren't kept waiting. Recent calls on the settings page shows every call from the last 7 days.",
    ],
    format: true,
  },
  {
    id: "customer-api",
    name: "Customer API",
    icon: "$user-search",
    route: "/dashboard/integration?section=api-config&tab=customer-api",
    summary:
      "Let the WhatsApp bot look up a customer's bookings and bills by their phone number.",
    steps: [
      "Open Data & integrations → Customers and enter your URL and the phone parameter name.",
      "Choose how we sign in, and add any extra parameters your API needs.",
      "Save with a test phone number (saving test-calls your API), then run a test with a phone number.",
    ],
    thingsToKnow: [
      "Real chats look up customers on WhatsApp only, by the sender's number.",
      "Besides bookings and dues, your API can send the customer's service requests (open ones and those closed in the last 30 days), recent payments and refunds, and what's coming up (renewals, overdue rentals, km bills). Send only the sections you have: a section you leave out is unknown to the bot, not \"none\".",
      "A service request's title and resolution are internal notes: the bot uses them to understand the request but never quotes them. It never promises when a request will be done.",
      "Your team sees the same data in Chats: open a chat and click Customer.",
      "When an upcoming amount isn't known yet, send it as null: the bot says it isn't known yet and never guesses.",
      "Sign-in: headers (as before), a bearer token, a username and password (Basic), or an API key in the URL (e.g. ?api_key=…). Tokens, passwords and keys are encrypted and never shown again.",
      "Extra parameters are sent with every call. Values and the URL can use {{phone}}.",
      "Reliability: we retry once on connection errors, never wait longer than your timeout, and pause calls for 60 seconds after 5 failures in a minute, so customers aren't kept waiting. Recent calls on the settings page shows every call from the last 7 days.",
    ],
  },
  {
    id: "notices",
    name: "Notices",
    icon: "$calendar",
    route: "/dashboard/knowledge/notices",
    summary:
      "Temporary things the bot should know for a while: a hub closed for a festival, special hours, app maintenance, an announcement or an offer.",
    steps: [
      "Open Knowledge → Notices and click Add notice.",
      "Pick the type, write the title and details the way you'd tell a customer, and choose the days and locations.",
      "For closures and maintenance, you can also show a banner on the website chat.",
    ],
    thingsToKnow: [
      "Notices apply immediately, with no publishing step, and end by themselves.",
      "The bot knows every active notice, and notices starting in the next 7 days, on every reply. It also always knows today's date and time.",
      "Put conditions in the details (\"10% off weekly plans, code FEST10, new bookings only\"): the bot repeats them to customers.",
      "Your own system can add and remove notices through our API. Ask support for a service token with the notices:manage permission. Notices from your system are marked \"From your system\", and your system may overwrite edits made here.",
    ],
  },
  {
    id: "conversations",
    name: "Conversations",
    icon: "$history",
    route: "/dashboard/chat",
    summary:
      "Each chat is split into conversations. A conversation ends after a while without messages, and the next message starts a new one.",
    steps: [
      "Set how long a conversation lasts without messages under Bot Profile → Conversation (website in minutes, WhatsApp in hours).",
      "In a chat, click the clock button (Earlier conversations) next to the name to see each conversation with its outcome and summary, and jump to it.",
      "Open Bot Health → Conversations to see how many the bot resolved, and which ones need a look.",
    ],
    thingsToKnow: [
      "The next message after a conversation ends starts a new conversation, and the bot starts fresh (it doesn't carry over the earlier messages).",
      "Outcomes: \"Handled by the bot\" means the bot answered without your team; \"Handled by your team\" means someone from your team replied; \"Handed to your team, no reply\" means the bot handed the chat over but nobody from your team replied.",
      "No reply sent: the customer wrote but neither the bot nor your team answered. Open the chat to follow up.",
      "Marking a chat as resolved also ends its open conversation.",
      "Messages from before conversations existed are shown together as \"Earlier messages\".",
      "A few seconds after a conversation ends, we write a short summary and its topics. You see them in the chat and on Bot Health → Conversations.",
      "When a customer comes back within 30 days, the bot starts the new conversation with the summary of their last one, so it knows the context. It's context only: the bot never uses it for prices or policies. \"Why this answer\" shows exactly what it remembered.",
      "WhatsApp lets businesses send free-form replies for 24 hours after the customer's last message. WhatsApp chats show when that window closes, and the reply box says where your reply goes. After the window closes, WhatsApp only allows approved template messages, so the box is off until the customer writes again.",
      "\"Resolved by the bot\" counts conversations that ended without a person from your team or a handoff.",
    ],
  },
  {
    id: "bot-health",
    name: "Bot health",
    icon: "$activity",
    route: "/dashboard/bot-health",
    summary:
      "How your bot's live replies went: errors, handoffs, answer time, and AI cost.",
    steps: [
      "Open Bot Health and pick 24 hours, 7 days or 30 days.",
      "Check the Problems list. Open the chat for any error, since the customer may not have received a proper answer.",
      "In any chat, click \"Why this answer\" under a bot reply to see what the bot searched and used.",
    ],
    thingsToKnow: [
      "Every live bot reply on your website and WhatsApp is recorded: the customer's message, the reply, timing, tokens, product lookups, and what the bot used to answer.",
      "Records are kept for 30 days. Older replies have no \"Why this answer\".",
      "AI costs are estimates from OpenAI's list prices. Your OpenAI bill is the exact amount.",
      "An error means the customer may not have received a proper answer, so open the chat and follow up.",
      "If many replies fail or your product API stops responding, we email your alert addresses, once when it starts and once when it's fixed. Alerts show up 5–10 minutes after a problem starts. The addresses, and whether it also goes to Slack, are set on the Alerts page (Data & integrations → Alerts).",
    ],
  },
  {
    id: "account-health",
    name: "Account health",
    icon: "$activity",
    route: "/dashboard",
    summary:
      "A daily check of your account that lists what's broken, getting worse or missing, and how to fix each thing.",
    steps: [
      "Open the dashboard home and look at the Account health card.",
      "Fix problems first, then warnings. Click Go there to open the page that fixes each one.",
      "Click Check now after a fix to see it clear straight away.",
    ],
    thingsToKnow: [
      "Your account is checked every morning (09:00 IST): the bot profile, knowledge, integrations and webhooks, WhatsApp, the phone line, quality tests, actions and the website chat.",
      "Problems are broken now, warnings are getting worse or partly broken, and tips are setup that would help.",
      "New problems and warnings are sent once to your alert addresses, and to Slack if you chose it (Data & integrations → Alerts). The Monday digest email lists the ones still open.",
      "Problems and warnings clear by themselves once they're fixed, so there's nothing to tick off.",
      "Tips can be dismissed. A dismissed tip shows again only if it clears and later comes back.",
      "Check now runs the checks straight away, at most once a minute. It sends no email.",
      "You only see the findings your role lets you act on.",
      "If emails to your email channel's reply-copy address or to an alert address are refused by the mail service, you'll see a problem like \"Emails to <address> aren't being delivered\". Go there opens the page to change the address.",
    ],
  },
  {
    id: "assistant",
    name: "AI, your dashboard assistant",
    icon: "$sparkles",
    route: "/dashboard",
    summary:
      "Ask about your account in your own words and get answers from the account itself.",
    steps: [
      "Click Ask AI at the top of any dashboard page.",
      "Type a question, or pick one of the suggestions, like \"Is anything wrong with my account?\"",
      "Under each answer you see what it looked up. When it suggests a change, check it and click Apply. Open past conversations from the clock button.",
    ],
    thingsToKnow: [
      "It can answer questions like: Is anything wrong? What does the bot know about deposits? Why did the bot say this to a customer? What's my phone line set to? How many chats did the bot handle alone this week?",
      "It looks things up in your account health, settings, Bot Profile, knowledge, unanswered questions, the bot's replies from the last 30 days, conversation numbers, actions and notices. It never shows secrets like API keys, only whether they're set.",
      "It only sees what your role allows. For example, settings and the Bot Profile need permission to manage settings.",
      "Ask it to change something and it suggests the change as a card showing what changes (before → after). Nothing changes until you click Apply; Discard drops it. Only you can apply your suggestions, and only if your role allows that change.",
      "It can suggest changes to the Bot Profile draft (and publishing it), new FAQs, notes and notices, answers to unanswered questions, phone line settings, alert contacts and the weekly digest, WhatsApp reminders and the reply model. Bot Profile changes go to the draft: publish it to make them live.",
      "It never changes secrets (API keys, tokens, passwords), webhook URLs or phone numbers: it tells you which page to use instead.",
      "A suggestion is valid for 24 hours. If the setting was changed in the meantime, applying it fails: ask again for a fresh one.",
      "People who manage settings can see everything the AI changed in the account, and who applied it, from the list button in the AI panel.",
      "Each person sees only their own conversations. Other people on your team, admins included, can't open them.",
      "Conversations are deleted 30 days after their last message. You can delete one sooner from the list.",
      "One question at a time per conversation. Answers usually take a few seconds and at most a minute. Your account can ask up to 30 questions in 10 minutes.",
    ],
  },
  {
    id: "analytics",
    name: "Analytics & insights",
    icon: "$chart-line",
    route: "/dashboard/chat-analytics",
    summary:
      "Conversation volume and engagement across your chats.",
    steps: [
      "Check Chat Analytics weekly to see what customers ask most.",
    ],
    thingsToKnow: [
      "Numbers come from your real chats. Expect them to fill in over your first few weeks live.",
    ],
  },
  {
    id: "actions",
    name: "Actions (payment links and requests)",
    icon: "$credit-card",
    route: "/dashboard/actions",
    summary:
      "Let the bot do things for a customer by calling your own API: send a payment link (to pay for a booking or extend a rental), or raise a request in your system (a service request, a callback, a complaint) and give the customer its ID. Works on WhatsApp, the website chat and phone calls, and requests on email too.",
    steps: [
      "Click New action and pick Extend a rental, Pay for a booking, Raise a service request, or start from scratch.",
      "Pick what it does: Payment link or Request.",
      "Describe when the bot should use it, and list what it must collect (like the booking ID, or the problem in the customer's words).",
      "Enter your API's addresses: an optional price check, and the call that creates the link or raises the request.",
      "For payment links, choose for each channel whether the bot sends the link in the chat or your system sends it.",
      "Save, then use Try it to see the bot's reply. Turn the action on when it works.",
    ],
    thingsToKnow: [
      "How it goes: the bot collects what it needs, asks your API for the price, asks the customer \"₹2,400, shall I send the payment link?\", and on a yes sends the link your API creates.",
      "Prices and links always come from your API. The bot never writes an amount or a link itself.",
      "A link is created only after a clear \"yes\" (or haan, ok, हाँ…). Our code checks the yes, not the AI. \"No\", or anything else, sends nothing. You can turn off \"Ask before sending\" if you don't want the question.",
      "The customer never says yes twice: when they've just said yes to the bot's own offer (\"Would you like to book?\", \"Shall I send the payment link?\") or replied BOOK to a follow-up, the bot sends the price, your notes (like the licence notice) and the link together in one message.",
      "\"When the customer says no\" is what the bot replies to a no: for example what happens if they don't (\"a late return costs ₹100 per day\"), or a cheaper option your price check returns. It can use the same {{quote.<name>}} values as the question. Empty means \"Okay, I won't send it.\"",
      "If the customer didn't take a price the bot gave (they didn't answer, or asked something else), the bot follows up once in the next 30 minutes: it explains the price if they ask, and before they leave it reminds them of what happens if they don't and offers again. After a no, it doesn't push again.",
      "Your API needs a price check (optional; it must not change anything) and a call that creates the link. Tell us where the price and the link are in your responses.",
      "We send {{runId}} with every request: use it as the idempotency key. The same key must give back the same link, because a customer can say yes twice.",
      "We send the customer's phone as {{phone}} every time. Your API must check that the booking belongs to that phone and refuse it otherwise.",
      "When your API refuses (no such booking, the price has changed…), the bot replies with your API's own message, even after the customer said yes. Write those messages for customers.",
      "Email is offered for requests only: payment links are never sent by email. On email, only customers who proved their account (registered mobile plus an account detail, or their registered email) can use it.",
      "Who can use it: on WhatsApp, the customer's WhatsApp number; on a phone call, the caller's number; on the website chat, only customers who verified their phone and signed in with your login.",
      "\"Bot sends it in the chat\": your API returns the link and the bot posts it. It must be https and on one of your allowed link domains, like rzp.io.",
      "\"Your system sends it\": we send {{clientSends}} = true and your system sends the link itself (WhatsApp, SMS or email); the bot only says it's on its way. Calls always work this way, because a link can't be read out.",
      "The sandbox never creates links: it shows what the bot would do and marks the run as Sandbox. Try it on this page checks the price for real; \"Create a real link\" makes one real link, and on calls or \"Your system sends it\", really messages the customer.",
      "What the bot did lists every run with the price, the link or the request's reference, and the calls we made to your API, with secrets hidden.",
      "Requests: for things your team handles, like \"the brakes are making a noise\". The bot first checks the customer's data: if a matching request is already open, it gives that ID and its stage instead of raising another. Otherwise it repeats what it will raise and asks \"Shall I go ahead? Please reply yes or no.\"",
      "On a yes, we call your API once, never retried. Your API returns the new request's ID (tell us where it is, as the result named id) and the bot gives it to the customer: \"Done, it's raised. Your reference number is SR000819.\" On calls it says the ID too.",
      "Every result from your API can go into a request's messages as {{result.<name>}}. The \"request raised\" message must contain {{result.id}}. In payment link messages, {{link.<name>}} works as before.",
      "Messages can show a part only when a value is there: {{#quote.penalty}} + late return fine ₹{{quote.penalty}}{{/quote.penalty}} shows the fine only when it's there and not 0, and {{^quote.penalty}}…{{/quote.penalty}} only when it isn't. Every {{#x}} needs its {{/x}}, or saving fails. Try it shows the finished message.",
      "Choices from your API: a text input can get its list of choices from your API, like your current service request types. Your API's list always wins over the choices you typed; it's refreshed every 6 hours (you can set 1 to 48), and if your API is down, the last good list is used. The choices you type are only a fallback until your API has answered once.",
      "Your API's 4xx error messages are shown to the customer as they are. If yours aren't written for customers, untick \"Show the API's 4xx error message to the customer\" under the step's Sign-in, headers and errors: the customer then gets the standard \"couldn't do it right now\" reply.",
      "Text the bot collects is up to 100 characters unless you set a longer limit (up to 1,000), for example 500 for a problem described in the customer's words.",
      "Try it on a request shows the bot's reply without raising anything. \"Raise it for real\" creates a real request in your system, which your team will see. The sandbox never raises requests: it shows SANDBOX-0001.",
      "After payment (requests only): the request can wait until the customer has paid, for example a delivery call raised once the booking is paid. While booking, the bot asks \"Once your booking is paid, shall I ask our team to call you about this?\" After a yes it says the request is queued, and nothing is raised yet.",
      "WhatsApp message after a call (requests only): when the bot raises this on a call, the caller also gets your approved WhatsApp template with the details, from your WhatsApp number. Fill in the template's variables with the same placeholders as the messages, plus {{customer.name}}. You can send it after website chats too. If it fails, the caller hears the same and the error shows in What the bot did.",
      "When your system reports the payment, we raise the request with the paid booking's ID in the input you chose under \"Booking ID goes into\", and tell the customer its ID on WhatsApp. Pick which payments count: a new booking and paying for a booking by default, extensions and other payments if you want.",
      "If no payment comes in within 24 hours, nothing is raised: What the bot did shows the run as \"No payment came in\". Runs waiting for a payment show \"Waiting for payment\", and each run says whether the customer was told on WhatsApp, in the chat, or not (for example when WhatsApp's 24-hour window had closed).",
    ],
  },
  {
    id: "leads",
    name: "Sales mode and leads",
    icon: "$handshake",
    route: "/dashboard/leads",
    summary:
      "With sales mode on, the bot helps interested customers choose and book, and scores every conversation as a lead, so you can see who is ready to buy and what the bot sold.",
    steps: [
      "Under Bot behaviour, set \"What the bot does\" to Support and sales.",
      "Open the Sales tab, switch on sales mode, and list the details a booking needs (like model, pickup hub, start date).",
      "Add the suggestions the bot may make, if any, and choose when a lead counts as hot.",
      "Optional: switch on \"Follow up with quiet customers on WhatsApp\" and pick how many messages and the hours they may go out.",
      "Save, test in the sandbox, then publish.",
      "Optional: turn on a payment link action so the bot can take customers to payment, and add a Hot lead webhook or email alerts so your team hears about hot leads.",
    ],
    thingsToKnow: [
      "The bot asks for one missing detail at a time, and offers the payment link once it has what it needs. It never invents offers or urgency, suggests only what's on your list, and stops selling after a no.",
      "Every lead has a stage: Browsing, Interested, Ready to book, Checkout, Paid (or Lost). A stage only moves forward; it never goes back.",
      "The score (0 to 100) comes from the stage and how many booking details the customer gave. At your hot-lead score (70 by default) the lead is marked hot, once per conversation.",
      "\"Paid\" only comes from a payment your own system reports to us. The bot saying \"done\" doesn't count.",
      "A payment is credited to the bot only when it's made within 30 days of the bot's payment link, or of a chat with the bot. Deals shows every reported payment and whether the bot helped.",
      "Sales the bot started count even when the customer pays later on your website or app (your system tells us which ones). Agent reports shows the total sales by the bot, split into paid through the bot's link, after a sales chat with the bot, and started by the bot, paid on the website/app.",
      "In the sandbox, \"Why this answer\" shows what sales mode recorded for each reply: the stage, score, what the customer wants and the next step.",
      "Leads lists conversations from the last 30 days by last activity, hottest first. Open chat takes you to the conversation in the Inbox, where the lead's stage and score show in the header.",
      "Only chats customers start are counted as leads.",
      "Follow-ups (optional, Sales tab): when a customer who was interested, ready to book or at checkout goes quiet on WhatsApp, the bot gets back to them, up to 3 times per conversation (you choose 1 to 3). Each message is written for that customer, from where they stopped.",
      "When it follows up: at the time the customer said they'd decide; 45 minutes after a payment link that wasn't paid; 1 hour after they stopped just before paying; 2–3 hours after they went quiet; a second one 5 hours later; and a last one before WhatsApp's 24-hour window closes. Only inside that window, and only between the hours you set (6:00 to midnight by default, in your business time zone).",
      "It never follows up after a no, a complaint, a hand-off to your team or a reply from your team. A customer who replies STOP within 7 days of a follow-up gets a short confirmation and is never followed up again. Your team replying, a hand-off or switching the bot off for the chat also ends follow-ups in that conversation. The bot can also decide a follow-up would be wrong for a customer and not send it.",
      "Follow-ups to customers who were ready to book or at checkout end with \"Reply BOOK and I'll send your payment link\". When the customer replies BOOK, the bot starts the booking from what it already knows (vehicle, hub, plan), and sends the price, the licence notice and the link in one message.",
      "True urgency only. The bot creates urgency only from facts it checks for each customer: low stock at their hub (live data), an offer ending (a Promotion notice with an end date), their start date coming up, or their payment link about to expire. When none applies, it creates none. A message can't say \"limited stock\", \"hurry\" or \"reserved for you\" unless the facts back it; this is checked before anything is sent.",
      "False urgency (e.g. \"limited stock!\" sent to everyone, \"reserved for 48 hours\" when nothing is held) is a banned dark pattern under India's Guidelines for Prevention and Regulation of Dark Patterns, 2023, and customers quickly learn to ignore it. Urgency that's true every time converts better and keeps you safe.",
      "Urgency settings (Sales tab, under follow-ups): how few left counts as low stock (2 by default, per hub; needs your product API to send a count per hub, availability.count or availability.byLocation [{ location, count }], or the status \"limited\"), how long a payment link is valid (0 = never mentioned), and what paying secures in your own words. The bot only says a booking is confirmed, reserved or held in those words.",
      "Holdout (Advanced): a share of customers (0 to 50%, 10% is a good start) gets no follow-ups, so the Sales Agent report can show how many extra sales follow-ups bring.",
      "Sales → Follow-ups lists every customer the bot followed up: each message with its time and why it was sent, whether they replied or paid, and why it stopped. In the Inbox, those messages carry a Follow-up badge, and \"Why this answer\" shows how the bot wrote them.",
    ],
  },
  {
    id: "reminders",
    name: "Reminders on WhatsApp",
    icon: "$alarm-clock",
    route: "/dashboard/reminders",
    summary:
      "When a WhatsApp customer says \"contact me tomorrow\", \"I'll pay by evening\" or \"kal subah call karna\", the bot messages them at that time.",
    steps: [
      "Switch on reminders in Bot behaviour → Advanced → Reminders on WhatsApp, and pick the hours they may go out.",
      "Inbox → Reminders lists every reminder: when it's due, what the customer said, and what the bot sent.",
      "In a chat, a banner shows a reminder that's coming up. Click Cancel if it shouldn't go.",
    ],
    thingsToKnow: [
      "It's off until you switch it on. The switch is saved straight away, not with the Bot Profile draft.",
      "The bot doesn't ask the customer for an exact time. It picks one: morning is 10:00, afternoon 14:00, evening 18:00, night 20:00, a day with no time 10:00, and \"later\" is 3 hours later.",
      "Reminders only go out between the hours you set (8:00 to 21:00 by default, in your business time zone).",
      "WhatsApp only lets a business message a customer within 24 hours of their last message. A reminder due after that goes out just before the window closes, worded as an early heads-up. It shows as \"Sent early\".",
      "Just before sending, the bot reads the chat and the customer's account again. If the reminder no longer fits (they already paid, called it off, or are upset), it isn't sent and shows as \"Not sent: no longer needed\" with the reason.",
      "A customer who replies STOP isn't sent reminders. Your team replying, a hand-off or closing the conversation also stops a reminder that hasn't gone yet.",
      "A newer promise in the same chat replaces the earlier reminder.",
      "In the Inbox, messages the bot sent as a reminder carry a Reminder badge. Cancelling needs the chat:reply permission; seeing reminders needs chat:read.",
    ],
  },
  {
    id: "agents",
    name: "Agent reports",
    icon: "$chart-column",
    route: "/dashboard/agents",
    summary:
      "What the bot achieved in each of its jobs: the Sales Agent (leads, payment links, payments) and the SR Agent (service chats, answers, service requests raised).",
    steps: [
      "Pick 7, 30 or 90 days.",
      "Check the Sales Agent's funnel to see where leads stop, and the SR Agent's breakdown to see which requests come up most.",
    ],
    thingsToKnow: [
      "The Sales Agent shows \"Not switched on\" until sales mode is on in Bot behaviour → Sales. The SR Agent needs a request action switched on under Actions.",
      "The funnel counts leads that got at least that far, so a lead that paid is counted in every step.",
      "\"Revenue with the bot\" is payments made within 30 days of the bot's payment link or a chat with the bot. \"Paid\" only comes from payments your system reports.",
      "A conversation is sorted into sales or service when it ends, so the SR Agent's numbers lag chats that are still going on.",
      "Only chats customers start are counted. Follow-ups the bot sends in those chats have their own section on the Sales Agent: customers followed up, how many replied and paid, and the revenue after a follow-up.",
      "With a holdout set, the Sales Agent compares the share who paid with follow-ups against the customers held out without them.",
    ],
  },
  {
    id: "branding",
    name: "Branding",
    icon: "$palette",
    route: "/dashboard/branding",
    summary:
      "Make the dashboard yours: your logo, icon, favicon, colours and fonts, and a sign-in page with your look.",
    steps: [
      "Upload your logo. We pick your colours from it and make the icon, the favicon and a version for dark mode.",
      "Change anything you like. The whole dashboard shows your changes as you go, only to you.",
      "Click Save. Your team sees the new look the next time they open or refresh a page.",
    ],
    thingsToKnow: [
      "An SVG or a PNG with a see-through background works best. A picture with a white background shows a white box in dark mode.",
      "Pick any colour. If text in it would be hard to read, we use a slightly darker shade (or a lighter one in dark mode).",
      "The icon shows in the menu and in the browser tab. Upload a separate favicon only if you want a different one in the tab.",
      "Your sign-in page has its own address you can share with your team. A browser that has opened your dashboard keeps showing your look at sign-in.",
      "Invite emails and the page where new members join also use your logo and colour.",
      "This changes the dashboard, not the chat widget on your website. The widget's colour, name and avatar are set in its script tag (Channels → Website widget).",
      "Reset puts scraperAI's look back. Your sign-in address stays the same.",
    ],
  },
  {
    id: "team",
    name: "Team & roles",
    icon: "$users",
    route: "/dashboard/team",
    summary:
      "Invite people and decide what each person can do with roles and permissions.",
    steps: [
      "Create roles, for example Agent (chat:read and chat:reply) and Admin (everything).",
      "Invite people by email with a role (Invite member). They get a link that works once, for 7 days, and join by setting a password or with Google. If they already have a scraperAI login, they sign in with it to join. You can also copy the link and send it yourself.",
      "Pending invites show under the members list: send one again (the old link stops working) or cancel it.",
    ],
    thingsToKnow: [
      "Team & security opens from your avatar menu (your initials), next to Account.",
      "Give people only the permissions they need. Settings, domains, and API keys need settings:manage.",
      "When someone leaves, remove them from Team right away.",
      "Everyone has one login (email and password, or Google) for every company they're on. After signing in they pick the company, and can switch with the company name at the top of the page, next to Ask AI.",
      "Only the person can set or change their password: on the Account page, or with \"Forgot password?\" on the sign-in page. Admins can't see or reset it, but can change roles, deactivate or remove members.",
    ],
  },
];

// The format a client's Product API must follow. Rendered by
// components/integrations/ProductApiFormat.vue on the Product API page and in
// the Guide.
export const PRODUCT_API_FORMAT = {
  calls: [
    {
      title: "Search",
      when: "When a customer names a model.",
      request: "GET <your url>?q=<words>&limit=5",
      note: "The parameter name is your \"Query parameter name\" setting (q by default). With POST, the same fields go in a JSON body.",
    },
    {
      title: "Full listing",
      when: "Every 6 hours for the product names, and live (cached 5 minutes) for \"what's available?\" questions.",
      request: "GET <your url>?mode=index&limit=2000&q=",
      note: "Must include every product you rent or sell, with prices and availability.",
    },
  ],
  response:
    "Both calls return the same item format: a JSON list of items, or an object holding the list. Set \"Results path\" (e.g. data.items) or leave it empty to auto-detect.",
  example: `{
  "sku": "2",                       // required, unique
  "name": "Honda Navi",             // required
  "category": "scooter",
  "url": "https://…/honda-navi",    // the product page the bot links to
  "aliases": ["navi", "scooty"],    // other names customers use
  "prices": [
    { "label": "Monthly", "amount": 3099, "unit": "month", "currency": "INR" },
    { "label": "Weekly", "amount": null, "note": "Weekly plan not offered for this model" }
  ],
  "conditions": ["Minimum 3 months"],   // optional, quoted with the price
  "attributes": { "fuel": "petrol", "engine": "110cc" },
  "availability": {
    "status": "in_stock",           // in_stock | limited | out_of_stock | on_request
    "locations": ["Koramangala"],
    "next_available_at": null       // ISO date if known
  },
  "updated_at": "2026-10-08T07:22:39+05:30"
}`,
  mapping: {
    intro:
      "Your API doesn't have to match this format. Under Field mapping, tell us where each field is inside one of your products. For example, if your API sends:",
    theirs: `{
  "id": 17,
  "title": "Ather 450X",
  "pricing": { "monthly": 4999 },
  "stock": { "state": "Waitlist" },
  "specs": { "fuel_type": "electric" }
}`,
    map:
      "map Name → title, Amount → pricing.monthly (label Monthly, per month), Stock value → stock.state with \"Waitlist\" meaning out of stock, and an attribute fuel → specs.fuel_type. We then read it as:",
    ours: `{
  "sku": "17",
  "name": "Ather 450X",
  "prices": [{ "label": "Monthly", "amount": 4999, "unit": "month", "currency": "INR" }],
  "attributes": { "fuel": "electric" },
  "availability": { "status": "out_of_stock" }
}`,
    stock:
      "Stock values understood without mapping: in_stock, limited, out_of_stock, on_request, true/false, and numbers (0 = out of stock). A value we don't understand makes no stock claim, so the bot won't say the product is in stock.",
  },
  notes: [
    "A plan with amount null and a note is shown as \"not offered\". The bot never invents a price.",
    "Waitlisted or no units free → out_of_stock. Only a few left → limited.",
    "Attributes are shown as features. \"fuel\" lets customers ask for \"electric\" or \"petrol\".",
    "Aliases help the bot recognise the product when customers use other names.",
    "The bot only states prices and stock from this data, never from website text.",
  ],
};

// Short version shown next to every field that takes a secret
// (components/SecretNotice.vue). Keep it no stronger than the security guide.
export const SECRET_NOTICE =
  "Encrypted with AES-256-GCM before it's stored, and never shown again once saved. Replace or remove it at any time.";

export function featureGuide(id) {
  return FEATURE_GUIDES.find((g) => g.id === id);
}

// `check` names an automatic status DocumentationPage knows how to compute.
// Items without one are manual: we link to them but can't verify them.
export const GO_LIVE_CHECKLIST = [
  {
    id: "content",
    title: "Import and publish your website",
    text: "At least your main pages: services, pricing, FAQs, and contact.",
    route: "/dashboard/knowledge",
    required: true,
    check: "hasPages",
  },
  {
    id: "ai",
    title: "Connect your OpenAI account",
    text: "Add your OpenAI key and turn on automatic AI replies.",
    route: "/dashboard/integration?section=ai-provider",
    required: false,
    check: "aiConfigured",
  },
  {
    id: "bot-profile",
    title: "Set up and publish your bot profile",
    text: "Name, tone, opening hours, contact details, and policies.",
    route: "/dashboard/bot-profile",
    required: false,
  },
  {
    id: "sandbox",
    title: "Test in the sandbox",
    text: "Ask your top 10 customer questions and fix any wrong answers.",
    route: "/dashboard/sandbox",
    required: true,
  },
  {
    id: "widget",
    title: "Install the widget on your website",
    text: "Paste the embed script on every page where you want the chat.",
    route: "/dashboard/integration?section=widget",
    required: true,
  },
  {
    id: "domains",
    title: "Lock the widget to your domains",
    text: "Without this, any website can embed your chatbot.",
    route: "/dashboard/integration?section=widget",
    required: true,
    check: "domainsSet",
  },
  {
    id: "escalate",
    title: "Set up escalation",
    text: "Add an Escalate webhook so requests for a person reach your team.",
    route: "/dashboard/integration?section=webhooks",
    required: false,
    check: "escalateSet",
  },
  {
    id: "team",
    title: "Invite your team with the right roles",
    text: "Agents need chat:read and chat:reply to answer live chats.",
    route: "/dashboard/team",
    required: false,
  },
  {
    id: "gaps",
    title: "Clear pending knowledge gaps",
    text: "Answer or defer the questions the chatbot couldn't answer.",
    route: "/dashboard/knowledge-gap",
    required: false,
    check: "noPendingGaps",
  },
  {
    id: "whatsapp",
    title: "Connect WhatsApp (optional)",
    text: "Only needed if you want the bot on your WhatsApp Business number.",
    route: "/dashboard/integration?section=tellephant",
    required: false,
    check: "whatsappOn",
  },
];

// How to connect WhatsApp straight to Meta (Integrations → WhatsApp → Meta).
// From "Setting up" in documentation/api/whatsapp-meta.md in the backend repo.
export const WHATSAPP_META_SETUP = [
  {
    title: "1. Create the Meta app",
    text: "On developers.facebook.com, logged in as an admin of the business portfolio that owns the WhatsApp number.",
    steps: [
      "My Apps → Create app → use case Other → type Business. Pick your business portfolio.",
      "Add the product WhatsApp. In WhatsApp → API Setup, note the Phone number ID and the WhatsApp Business Account ID. Meta gives you a free test number; add your real number there when you're ready. A number can't be on the WhatsApp phone app at the same time.",
      "App settings → Basic: copy the App secret.",
    ],
  },
  {
    title: "2. Make a permanent token",
    text: "On business.facebook.com → Settings.",
    steps: [
      "Users → System users → Add, with the Admin role.",
      "Assign assets: the app (full control) and the WhatsApp account (full control).",
      "Generate new token for the app, with expiry Never and the permissions whatsapp_business_messaging and whatsapp_business_management. Copy it.",
      "Don't use the token on the API Setup page: it expires after 24 hours.",
    ],
  },
  {
    title: "3. Connect it here",
    steps: [
      "Copy the Webhook URL and Verify token from this page.",
      "In your Meta app: WhatsApp → Configuration → Webhook → Edit. Paste both and click Verify and save. Under Webhook fields, subscribe to messages.",
      "Enter the Phone number ID, WhatsApp Business Account ID, token and App secret here, then Save. We check them with Meta, and the bot answers through Meta from then on.",
      "Templates the bot sends (payment links, call links, request confirmations) must be approved in this WhatsApp account under the same names as before.",
    ],
  },
];

// Client-facing summary of documentation/platform-roadmap/v1 in the backend
// repo. No dates: we only list what is coming, in rough order.
export const COMING_NEXT = [
  {
    icon: "$flame",
    title: "Upsell",
    text: "Suggesting add-ons that fit what the customer is buying, at the right moment.",
  },
  {
    icon: "$shield-user",
    title: "Sign-in from your app",
    text: "Your app tells the bot who the customer is, so they can talk about their own account without verifying their phone first.",
  },
  {
    icon: "$smartphone",
    title: "SDKs for apps",
    text: "Add the chat to React and React Native apps, with native iOS and Android to follow.",
  },
];
