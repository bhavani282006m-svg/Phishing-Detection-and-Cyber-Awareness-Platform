require('dotenv').config();
const mongoose = require('mongoose');
const { loadEnv } = require('../src/config/env');
const AwarenessArticle = require('../src/models/AwarenessArticle');
const Quiz = require('../src/models/Quiz');

const articles = [
  {
    title: 'What phishing is and how it works',
    slug: 'what-is-phishing',
    category: 'FOUNDATIONS',
    summary: 'Understand how deceptive messages try to earn trust and prompt unsafe actions.',
    content: 'Phishing is a form of social engineering: someone impersonates a trusted person or organization to persuade you to reveal information, send money, or open a link or attachment.\n\nA typical attempt creates a believable story, adds urgency or emotion, and asks for an action. The message may arrive by email, text, phone call, or a fake website.\n\nPause before acting. Verify the request using contact details from a source you already trust, not details supplied in the message.'
  },
  {
    title: 'Safer habits for suspicious emails',
    slug: 'email-phishing',
    category: 'EMAIL SAFETY',
    summary: 'Check the sender, request, and links before you reply or take action.',
    content: 'Read the full sender address rather than relying on a display name. Look for an unexpected request, mismatched organization details, unusual wording, or pressure to act quickly.\n\nDo not use a link or phone number in a message you are unsure about. Open the organization’s official app or type a known address yourself, then check for the request there.\n\nNever send passwords or one-time codes in response to an email. Report suspicious messages using your mail provider or organization’s reporting process.'
  },
  {
    title: 'Recognizing SMS and chat scams',
    slug: 'sms-phishing',
    category: 'MESSAGE SMARTS',
    summary: 'Spot fake delivery, prize, and account alerts in texts and chats.',
    content: 'Text scams often imitate a delivery service, bank, employer, or someone you know. A generic greeting, unexpected fee, prize claim, or short deadline can be a warning sign.\n\nDo not reply, call a number, or open a link just to check the claim. Visit the service through an app you already use or contact the person through a separate trusted channel.\n\nA message that asks for a password, payment, or verification code should be treated with extra caution.'
  },
  {
    title: 'How to inspect a website address safely',
    slug: 'fake-websites',
    category: 'LINK SAFETY',
    summary: 'Learn what a web address can tell you without visiting a suspicious page.',
    content: 'Read the hostname carefully from right to left. The registered domain is usually just before the final suffix; extra words or familiar brand names earlier in the address do not prove a site is official.\n\nHTTPS encrypts a connection but does not prove that the site is legitimate. Look for misspellings, unusual subdomains, unexpected punctuation, and a domain that differs from the one you normally use.\n\nIf you are unsure, do not open the link. Navigate using a bookmark or an address you independently know.'
  },
  {
    title: 'Social engineering: pressure is a signal',
    slug: 'social-engineering',
    category: 'SPOT THE SIGNS',
    summary: 'Recognize urgency, secrecy, authority, and emotional pressure tactics.',
    content: 'Social engineering uses human trust and emotion rather than a technical flaw. A caller or message may claim to be an authority, create a crisis, offer a reward, or ask you to keep a request secret.\n\nPause when a request is unexpected, especially if it asks for money, access, personal information, or a code. Pressure is a reason to verify, not a reason to skip verification.\n\nContact the person or organization through a separate channel you already trust.'
  },
  {
    title: 'Password safety and two-factor authentication',
    slug: 'passwords-and-two-factor',
    category: 'ACCOUNT SECURITY',
    summary: 'Protect accounts with unique passwords and a second verification factor.',
    content: 'Use a long, unique password for each account. A reputable password manager can help create and store different passwords so one breach does not expose other accounts.\n\nTurn on two-factor authentication where available. Prefer a passkey or authenticator app when supported; keep recovery options safe and current.\n\nNever share a sign-in code with someone who contacts you. Support staff should not need your password or one-time code.'
  },
  {
    title: 'Everyday safe browsing habits',
    slug: 'safe-browsing',
    category: 'BROWSE SMART',
    summary: 'Reduce risk by slowing down and checking context before you click.',
    content: 'Keep your browser, device, and apps updated. Use trusted sources for downloads and avoid installing software from unexpected pop-ups or unsolicited messages.\n\nBefore entering information, check that you reached the intended service through a trusted route. Do not treat a familiar logo or HTTPS padlock as proof that a page is genuine.\n\nIf a page unexpectedly asks for sensitive information, stop and verify through the official app or contact channel.'
  },
  {
    title: 'Safer online payments and reporting',
    slug: 'payment-safety-and-reporting',
    category: 'PAYMENT SAFETY',
    summary: 'Verify payment requests independently and report suspicious messages.',
    content: 'Before sending money, changing payment details, or buying gift cards, confirm the request with the recipient using a separate known channel. Be especially careful with urgency, secrecy, and requests to bypass normal procedures.\n\nIf you think you received a scam, do not reply or forward it widely. Use your provider’s report or spam option, or follow your workplace or school reporting process.\n\nIf you already shared account details, contact the affected service through its official channel, change the relevant password, and tell your bank or payment provider if money may be at risk.'
  }
];

const quiz = {
  title: 'Phishing awareness essentials',
  description: 'Practice recognizing common social-engineering warning signs.',
  published: true,
  questions: [
    { prompt: 'A message says your account will close in ten minutes unless you use its link. What is the safest next step?', options: ['Open the link quickly', 'Verify through the service’s official app or a known address', 'Reply asking if it is real'], correctOption: 1, explanation: 'Urgency is a pressure tactic. Verify the request through a separate, trusted route.' },
    { prompt: 'What does HTTPS tell you about a website?', options: ['The organization is verified', 'The page cannot be a scam', 'The connection is encrypted, but the site may still be deceptive'], correctOption: 2, explanation: 'HTTPS protects data in transit; it does not establish that a website is legitimate.' },
    { prompt: 'A caller asks you to read out a one-time sign-in code. What should you do?', options: ['Share it if they know your name', 'Do not share it; contact the service independently', 'Share only the first half'], correctOption: 1, explanation: 'One-time codes are credentials. Do not share them with someone who contacts you.' },
    { prompt: 'A delivery text asks for an unexpected small fee through a short link. What is a safer check?', options: ['Use the carrier’s app or a known official address', 'Open the link but do not pay', 'Reply with your tracking details'], correctOption: 0, explanation: 'Use a trusted route to check a delivery instead of using an unexpected message link.' },
    { prompt: 'Which is a useful password habit?', options: ['Reuse one memorable password', 'Use unique passwords and a password manager', 'Share passwords with a trusted coworker'], correctOption: 1, explanation: 'Unique passwords limit the impact of a breach on one service.' },
    { prompt: 'A colleague urgently asks you to change bank details and keep it secret. What should you do?', options: ['Follow the new details because it is urgent', 'Verify with the colleague through a separate known channel', 'Send a small test payment'], correctOption: 1, explanation: 'Unexpected financial changes and secrecy requests should be independently verified.' },
    { prompt: 'Which detail is the strongest reason to pause before acting?', options: ['The sender uses your first name', 'A request asks for a password or code', 'The message has a company logo'], correctOption: 1, explanation: 'A request for credentials or verification codes is a serious warning sign.' },
    { prompt: 'You receive a suspicious message at work. What should you do?', options: ['Use the organization’s reporting process', 'Forward it to everyone', 'Click its link to collect evidence'], correctOption: 0, explanation: 'Report it through the approved channel and avoid opening links or spreading the message.' }
  ]
};

async function seed() {
  const env = loadEnv();
  await mongoose.connect(env.MONGODB_URI);
  for (const article of articles) {
    await AwarenessArticle.updateOne({ slug: article.slug }, { $setOnInsert: article }, { upsert: true });
  }
  await Quiz.updateOne({ title: quiz.title }, { $setOnInsert: quiz }, { upsert: true });
  console.log(`Seeded ${articles.length} awareness guides and the starter quiz when missing.`);
}

seed()
  .catch((error) => {
    console.error(`Unable to seed awareness content: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
