/* ==========================================================================
   EDIT EVERYTHING HERE!
   --------------------------------------------------------------------------
   1. SITE_CONFIG: PIN ("4.2"), pinned note, and signature ("yours").
   2. ENVELOPES: each envelope is a MOOD with a stack of notes inside.
      Every time she clicks an envelope (or taps "Read another"), she gets
      a fresh note from that mood!
   3. To add a new note to any mood, just add another { text: "..." } item
      inside that envelope's `notes: [ ... ]` list.
   ========================================================================== */

const SITE_CONFIG = {
  // Subtle browser tab title (keeps things discreet)
  tabTitle: "Daily Notes",

  // Secret passcode (exact "4.2", the keypad has a "." button!)
  // Leave as "" (empty) if you ever want to disable the lock screen.
  pin: "4.2",
  pinHint: "Enter our code to open",

  // Header text
  eyebrow: "A quiet place, just for you",
  title: "Open When You Need Me",
  subtitle:
    "Even when we can't text as much as we want, I'm still right here for you. Click any envelope, and click again whenever you want another note.",

  // Pinned note at the top, update this anytime you want to leave a fresh thought!
  pinnedNote: {
    date: "Updated just for you",
    text: "Izna, even on the quiet days when we can't talk much, you are still my favorite thought, and always will be. Come back here whenever you need a reminder of how much you mean to me.",
  },

  // How every note is signed
  signature: "yours",
  footerSignoff: "Always in your corner, even in the quiet. yours",

  // Sweet messages that cycle while she holds the "Need a hug?" button
  hugMessages: [
    "Closing my eyes and holding you tight right now.",
    "You don't have to carry everything by yourself.",
    "Even when we're quiet, I'm still right here with you.",
    "Take all the time you need. I'm not going anywhere.",
    "You are so loved, more than you know.",
  ],
};

/* ==========================================================================
   YOUR MOOD ENVELOPES (each holds multiple notes!)
   --------------------------------------------------------------------------
   Categories:
     "Missing Me" | "Hard Days" | "Late Nights" | "Need a Smile" | "Just Because"

   Seal colors:
     "burgundy" | "gold" | "sage" | "slate" | "rose"

   Each note inside `notes: [...]` can have:
     text: "Your message here (use \\n\\n for a new paragraph)"
     ps:   "Optional P.S. note"
     song: { title: "Optional Song, Artist", url: "https://..." }
   ========================================================================== */

const ENVELOPES = [
  {
    id: "want-to-text",
    title: "Open when you want to text me, but can't",
    category: "Missing Me",
    seal: "burgundy",
    icon: "✉",
    notes: [
      {
        text: "I know how frustrating it is when something pops into your head and your first instinct is to text me, and you can't.\n\nIf you're holding your phone wishing we could talk right now, I promise I'm wishing the exact same thing. Save whatever you wanted to tell me, because I still want to hear every tiny detail when we do get to talk.",
        ps: "Even if we didn't text today, you still crossed my mind more times than I can count.",
      },
      {
        text: "Also, thank you for coming up with our little sticker language. Talking in stickers so only the two of us know what we're saying is honestly the cutest and smartest thing ever.\n\nEvery single time one pops up from you, it makes my whole day. Nobody else gets it, and that somehow makes it even better.",
        ps: "You're a genius, 4 eyes. Never stop sending them.",
      },
      {
        text: "Nothing about how much I care about you changes just because our chat is quiet.\n\nYou don't have to worry about losing our closeness. We're still us, even on the days we barely send a word.",
        ps: "I'm always glad to hear from you whenever you can. No pressure, ever.",
      },
      {
        text: "Izna, if you had a random thought, a rant, or something funny you wanted to send me just now, pretend I just replied with way too many messages back.\n\nKeep it tucked away for me, okay? I'll always want to hear it.",
      },
    ],
  },
  {
    id: "miss-me",
    title: "Open when you miss me",
    category: "Missing Me",
    seal: "rose",
    icon: "♥",
    notes: [
      {
        text: "Izna, I miss you too, probably way more than I'm good at showing.\n\nI miss the random little updates, your laugh, and just knowing you're right there. Quiet days are temporary, okay? What we have isn't.",
        ps: "Close your eyes for five seconds and take the longest hug from me.",
      },
      {
        text: "Whenever you miss me, just remember your pretty bf is probably thinking about you at the exact same time.\n\nRandom little things during my day keep reminding me of you, and I catch myself smiling like an idiot.",
      },
      {
        text: "I hate that we have to hold back right now, and I'm so grateful for how patient you've been with all of this.\n\nOne day we'll look back at this phase and laugh at all the little ways we stayed close. Until then, I'm right here.",
        ps: "You are 100% worth waiting for.",
      },
    ],
  },
  {
    id: "space-and-food",
    title: "Open when you need space (and maybe good food)",
    category: "Hard Days",
    seal: "sage",
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16a8 8 0 0 1-16 0z"></path><path d="M8 20h8"></path><path d="M9 8c0-1.2 1-1.8 1-3"></path><path d="M14 8c0-1.2 1-1.8 1-3"></path></svg>',
    notes: [
      {
        text: "Hey. No pressure to talk, explain anything, or be 'on' right now.\n\nGo grab something really good to eat, curl up in your own little bubble, and just be. You don't owe anyone your energy today. I'll still be right here whenever you feel like coming back out.",
        ps: "Seriously, eat something you actually crave today. You deserve it.",
      },
      {
        text: "Friendly reminder that needing quiet time doesn't make you distant or difficult. It just makes you human.\n\nPut your phone on silent if you need to, get your favorite snack or meal, and let the world wait for a bit.",
      },
      {
        text: "If I could drop off your favorite food at your door right now and let you eat in total peace without asking a single question, I would.\n\nTake all the space you need. I'm not going anywhere.",
      },
    ],
  },
  {
    id: "rough-day",
    title: "Open when you're having a rough day",
    category: "Hard Days",
    seal: "burgundy",
    icon: "✿",
    notes: [
      {
        text: "Take a slow breath and drop your shoulders. You don't have to be strong or put-together right now.\n\nI'm really sorry today was heavy. You've gotten through every hard day before this one, and you're going to get through this one too, and I'm quietly cheering for you the whole way.",
        ps: "Drink some water, eat something warm, and be extra gentle with yourself tonight.",
      },
      {
        text: "Ugh, whatever made today suck, I'm already on your side.\n\nYou don't have to fix anything right this second. Just get through tonight, rest, and let tomorrow be lighter.",
      },
      {
        text: "Even on the days you feel completely drained, I'm still so proud of you for showing up and trying your best.\n\nLet yourself switch off for a while. You've done enough for today.",
      },
    ],
  },
  {
    id: "cant-sleep",
    title: "Open when you can't sleep",
    category: "Late Nights",
    seal: "slate",
    icon: "☾",
    notes: [
      {
        text: "Hey 4 eyes. Your brain is probably running a million miles an hour right now, huh?\n\nWhatever you're replaying or worrying about can wait until morning. Nothing good ever gets solved late at night. Try the 'Breathe with me' button above, pull the blanket up, and let yourself rest.",
        ps: "Goodnight, 4 eyes. Sleep peacefully.",
      },
      {
        text: "If everything feels a little too quiet in the dark right now, just remember you're never actually alone.\n\nSomewhere under the same sky, I'm wishing you the softest, deepest sleep.",
      },
      {
        text: "Close your eyes, unclench your jaw, and let your mind go blank for a minute.\n\nTomorrow is a fresh start. You're safe, you're cared for, and it's okay to rest now.",
      },
    ],
  },
  {
    id: "overthinking",
    title: "Open when you're overthinking",
    category: "Hard Days",
    seal: "slate",
    icon: "☁",
    notes: [
      {
        text: "Pause right there. Don't believe every worst-case scenario your mind is trying to write.\n\nIf you're overthinking about us: I'm not mad at you, I'm not losing interest, and the quiet hasn't changed how I feel about you one bit.",
        ps: "Come back to the facts: you are cared for, you are safe, and you are enough.",
      },
      {
        text: "You are doing way better than that loud little voice in your head is telling you.\n\nTake one tiny step at a time, and let the rest go for now. You don't have to figure out the whole future tonight.",
      },
      {
        text: "I really wish you could see yourself the way I see you. Kinder, stronger, and way more wonderful than you give yourself credit for.\n\nBreathe out. You're okay.",
      },
    ],
  },
  {
    id: "good-news",
    title: "Open when something good happens & you wish you could tell me",
    category: "Just Because",
    seal: "gold",
    icon: "★",
    notes: [
      {
        text: "WAIT. Whatever just happened, I'm ALREADY so happy and proud of you!!\n\nI hate that I'm not there to react in real time, so pretend I'm hyping you up right now. Remember every detail so you can tell me later. I want the full story, zero parts skipped.",
        ps: "Take a second to celebrate yourself.",
      },
      {
        text: "You deserve every single good thing that comes your way.\n\nHold onto this feeling for as long as you can. I'm smiling just imagining how happy you look right now.",
      },
    ],
  },
  {
    id: "need-a-smile",
    title: "Open when you need a smile",
    category: "Need a Smile",
    seal: "gold",
    icon: "☀",
    notes: [
      {
        text: "Quick reminder, 4 eyes:\n\n1. You have the best smile (yes, even the tiny one you're trying to hide right now).\n2. You're my favorite person.\n3. Even on your most chaotic, messy-hair, tired days, I still think you're adorable.\n\nOkay, now you're officially required to smile for at least 3 seconds.",
        ps: "Caught you smiling. Mission accomplished. - your pretty bf",
      },
      {
        text: "Izna! If you're clicking this, it's your official sign to go treat yourself to something tasty and take a break from whatever is boring you.",
      },
      {
        text: "Spoiler alert: yes, your pretty bf is thinking about you right now.\n\nYou can click this envelope 100 times and the answer will still be yes every single time.",
      },
    ],
  },
  {
    id: "how-much-you-mean",
    title: "Open when you need a reminder of how much you mean to me",
    category: "Just Because",
    seal: "rose",
    icon: "♥",
    notes: [
      {
        text: "In case I haven't had the chance to say it lately: you mean the world to me.\n\nYou make my ordinary days brighter just by existing in them. Choosing you is the easiest thing I do every single day.",
        ps: "No amount of quiet time could ever shrink how much I appreciate you.",
      },
      {
        text: "I appreciate your heart, your patience with all of this, and every little moment we share, even the quiet ones.\n\nI'm so lucky it's you.",
      },
      {
        text: "If you ever wonder whether you matter to me on days we don't talk much: you matter more than words can fit in a little envelope.\n\nAlways.",
      },
    ],
  },
];
