import {
  TRADING_NAME,
  WORKSHOP_ADDRESS_LINE,
} from '@/config/facts'

/**
 * Customer policies. Each sentence must be true of the code as it runs, or a right
 * UK law gives the customer. Promises beyond that need Pete's written yes first.
 * A qualified adviser should check this wording before launch.
 */

export interface PolicySection {
  id: string
  heading: string
  body: string
  bullets?: string[]
  callout?: {
    title: string
    body: string
  }
}

export interface LegalPolicy {
  slug: string
  title: string
  eyebrow: string
  categorySlug: string
  categoryTitle: string
  metaDescription: string
  summary: string
  effectiveDate: string
  version: string
  keyTakeaways: string[]
  sections: PolicySection[]
  relatedSlugs: string[]
}

type PolicyInput = Omit<LegalPolicy, 'slug' | 'eyebrow' | 'categorySlug' | 'categoryTitle' | 'effectiveDate' | 'version'>

const EFFECTIVE_DATE = '23 December 2026'
const VERSION = '3.0'

function group(
  categorySlug: string,
  categoryTitle: string,
  policies: Record<string, PolicyInput>
): Record<string, LegalPolicy> {
  return Object.fromEntries(
    Object.entries(policies).map(([slug, policy]) => [
      slug,
      {
        ...policy,
        slug,
        eyebrow: categoryTitle,
        categorySlug,
        categoryTitle,
        effectiveDate: EFFECTIVE_DATE,
        version: VERSION,
      },
    ])
  )
}

const money = (value: number) => (Number.isInteger(value) ? `£${value}` : `£${value.toFixed(2)}`)

const CONTACT =
  `Use the form on our contact page (/info/contact), or write to ${TRADING_NAME}, ${WORKSHOP_ADDRESS_LINE}.`

const buying = group('ecommerce-orders', 'Buying and Booking', {
  'terms-of-sale': {
    title: 'Terms of Sale',
    metaDescription: 'The terms that apply when you buy from Peak Bikes or book our workshop online.',
    summary: 'What happens when you place an order or book a service, and what you can expect from us.',
    keyTakeaways: [
      'You pay by card through Stripe when you order.',
      'You can cancel most online orders within 14 days of receiving them.',
      'We ask for your approval before we fit parts or do extra work.',
    ],
    sections: [
      {
        id: 'who-we-are',
        heading: '1. Who you are buying from',
        body: `You are buying from ${TRADING_NAME}, ${WORKSHOP_ADDRESS_LINE}. ${CONTACT}`,
      },
      {
        id: 'orders',
        heading: '2. Placing an order',
        body: 'Check your basket, enter your details and pay. We email a confirmation once Stripe tells us that the payment has gone through. If we cannot supply something you have paid for, we will tell you and refund you for it.',
      },
      {
        id: 'payment',
        heading: '3. Payment',
        body: 'Payments are taken by Stripe. Your card number goes straight to Stripe and does not reach our systems.',
      },
      {
        id: 'workshop',
        heading: '4. Workshop bookings',
        body: 'You can book a slot or send a request online. Labour and parts are priced separately. If your bike needs parts or work beyond what you booked, we send you an estimate and wait for your approval.',
        bullets: [
          'You can cancel a booking made online within 14 days of making it.',
          'If you ask us to start work within those 14 days and then cancel, you pay for the work done up to that point.',
          'Once the work is complete, that right to cancel ends.',
        ],
      },
      {
        id: 'your-rights',
        heading: '5. Your legal rights',
        body: 'The Consumer Rights Act 2015 says that goods must be as described, fit for purpose and of satisfactory quality, and that services must be carried out with reasonable care and skill. Nothing in these terms takes those rights away.',
      },
      {
        id: 'law',
        heading: '6. Which law applies',
        body: 'The law of England and Wales applies. If you live in Scotland or Northern Ireland, you keep the protection of the law there and can use your local courts.',
      },
    ],
    relatedSlugs: ['shipping-delivery', 'returns-refunds', 'warranty'],
  },
  'shipping-delivery': {
    title: 'Delivery',
    metaDescription: 'Peak Bikes delivery charges and what happens after you order.',
    summary: 'What delivery costs and what happens after you order.',
    keyTakeaways: [
      'You see the delivery price for your postcode before you pay.',
      'You can collect from our workshop instead.',
      'We email you when your order is sent.',
    ],
    sections: [
      {
        id: 'charges',
        heading: '1. What it costs',
        body: 'The price depends on what you buy and where you live. The basket shows our usual price, and the checkout shows the price for your postcode before you pay. Complete bikes, e-bikes and batteries cost more to send than small parcels. If we cannot deliver something to your area online, the checkout says so, and you can collect it or ask us for a price.',
      },
      {
        id: 'timing',
        heading: '2. When it arrives',
        body: 'We email you when your order leaves us, with tracking details if the carrier gives them. Unless we agree a different date with you, the law says that we must deliver within 30 days of your order. If you need something by a certain day, ask us before you order.',
      },
      {
        id: 'problems',
        heading: '3. If something goes wrong',
        body: 'Goods are our responsibility until they reach you. If a parcel is late, missing or damaged, tell us and we will sort it out. Photos of any damage help.',
      },
    ],
    relatedSlugs: ['returns-refunds', 'terms-of-sale', 'warranty'],
  },
  'returns-refunds': {
    title: 'Returns and Refunds',
    metaDescription: 'How to return something to Peak Bikes and when you will be refunded.',
    summary: 'How to return something you have changed your mind about, or something that is faulty.',
    keyTakeaways: [
      'You have 14 days after delivery to change your mind.',
      'If goods are faulty, you have 30 days to reject them for a full refund.',
      'Refunds go back to the card you paid with.',
    ],
    sections: [
      {
        id: 'change-of-mind',
        heading: '1. If you change your mind',
        body: 'Tell us within 14 days of receiving your order. You then have another 14 days to send it back.',
        bullets: [
          'You can handle the goods as you would in a shop. If you use them more than that, we may take the loss in value off your refund.',
          'You pay to send the goods back.',
          'We refund the price and our standard delivery charge within 14 days of getting the goods back.',
          'You cannot return items made to your order, or hygiene-sealed items once you have opened them.',
        ],
      },
      {
        id: 'faulty',
        heading: '2. If something is faulty or not as described',
        body: 'You do not have to pay to send faulty goods back.',
        bullets: [
          'Within 30 days of getting it, you can reject it for a full refund.',
          'After 30 days, we get one chance to repair or replace it. If that does not work, you can ask for a refund or keep it at a lower price.',
          'If a fault appears within six months, the law treats it as having been there from the start unless we can show otherwise.',
        ],
      },
      {
        id: 'how-to-return',
        heading: '3. How to start a return',
        body: `If you have an account, go to My Account, then Returns. If you checked out as a guest, contact us with your order number. ${CONTACT}`,
      },
    ],
    relatedSlugs: ['warranty', 'shipping-delivery', 'complaints'],
  },
  warranty: {
    title: 'Faulty Goods and Warranty',
    metaDescription: 'Your rights if something you bought from Peak Bikes develops a fault.',
    summary: 'What to do if something breaks, and who is responsible.',
    keyTakeaways: [
      'Your legal rights against us apply whether or not there is a warranty.',
      'Some manufacturers add their own warranty. Its terms vary.',
      'Stop riding if a fault could affect your safety.',
    ],
    sections: [
      {
        id: 'legal-rights',
        heading: '1. Your rights against us',
        body: 'As the shop that sold you the goods, we are responsible if they were faulty. In England and Wales you can bring a claim for up to six years, though how long something should last depends on what it is and how it has been used. In Scotland the limit is five years from when you find the fault.',
      },
      {
        id: 'maker-warranty',
        heading: '2. Manufacturer warranties',
        body: 'A manufacturer may offer its own warranty on top of your legal rights. Check the paperwork that came with your product for its length and conditions. Ask us if you are not sure how to claim.',
      },
      {
        id: 'wear',
        heading: '3. Wear and damage',
        body: 'Parts such as tyres, brake pads, chains and cables wear out in normal use. That is not a fault, and nor is damage from a crash.',
      },
      {
        id: 'claim',
        heading: '4. Telling us about a fault',
        body: `Send us your order number, a description and photos if you can. ${CONTACT}`,
        callout: {
          title: 'Safety first',
          body: 'If a frame, fork, wheel, brake or battery may be damaged, stop riding until someone qualified has checked it.',
        },
      },
    ],
    relatedSlugs: ['returns-refunds', 'terms-of-sale', 'complaints'],
  },
  pricing: {
    title: 'Prices and Offers',
    metaDescription: 'How Peak Bikes shows prices, discounts and workshop charges.',
    summary: 'How our prices, discounts and workshop charges work.',
    keyTakeaways: [
      'The price you see is the full price you pay, before delivery.',
      'Workshop prices cover labour. Parts are extra unless we say otherwise.',
      'We check prices again when you pay.',
    ],
    sections: [
      {
        id: 'prices',
        heading: '1. Product prices',
        body: 'Prices are in pounds sterling and include any tax due. The checkout uses the current price, so a basket you saved earlier may change.',
      },
      {
        id: 'workshop-prices',
        heading: '2. Workshop prices',
        body: 'Workshop prices cover labour. Parts are extra unless the service says otherwise. A price marked "from" is a starting point, and we send an estimate for your approval before starting.',
      },
      {
        id: 'codes',
        heading: '3. Discount codes',
        body: 'Enter a code at checkout. The checkout tells you if it does not apply to your order. We cannot add a code after you have paid.',
      },
      {
        id: 'mistakes',
        heading: '4. Pricing mistakes',
        body: 'If we find an obvious mistake after you order, we will contact you before we send anything, and you can cancel for a full refund.',
      },
    ],
    relatedSlugs: ['terms-of-sale', 'shipping-delivery', 'returns-refunds'],
  },
})

const privacy = group('privacy-data', 'Privacy', {
  privacy: {
    title: 'Privacy Notice',
    metaDescription: 'What personal information Peak Bikes collects, why, and what you can do about it.',
    summary: 'What we collect, why we need it, who handles it and how to ask about it.',
    keyTakeaways: [
      'We use your details to handle orders, bookings and questions.',
      'We send marketing emails only if you sign up and confirm.',
      'You can ask to see, correct or delete your information.',
    ],
    sections: [
      {
        id: 'controller',
        heading: '1. Who is responsible',
        body: `${TRADING_NAME}, ${WORKSHOP_ADDRESS_LINE}, decides how your information is used. ${CONTACT}`,
      },
      {
        id: 'what-we-collect',
        heading: '2. What we collect',
        body: 'It depends on what you do on the site.',
        bullets: [
          'Orders: your name, email, phone number, delivery address and what you bought.',
          'Workshop bookings: your contact details, your bike, the work you need, and your address if we are visiting you.',
          'Accounts: your sign-in details, and any bikes, serial numbers, photos and documents you choose to save.',
          'Questions: your name, email and message.',
          'Newsletter: your email address, and when you agreed and confirmed.',
          'Shopping assistant: a record of the type of question asked, linked to a scrambled code and not to your name. When AI answers are switched on, your messages are sent to Anthropic to write the reply.',
          'Security: a scrambled form of your internet address, used to limit repeated requests.',
        ],
      },
      {
        id: 'why',
        heading: '3. Why we use it',
        body: 'UK data protection law says we need a lawful reason to use your information. These are ours.',
        bullets: [
          'Contract: to take payment, deliver orders, carry out bookings and send updates about them.',
          'Legal duty: to keep the sales and tax records that the law requires.',
          'Legitimate interests: to answer questions, prevent fraud and keep the site working.',
          'Consent: to send marketing emails and to use optional browser storage. You can change your mind at any time.',
        ],
      },
      {
        id: 'sharing',
        heading: '4. Who handles it',
        body: 'We use other companies to run the site, take payments and send email. They are listed on our service providers page (/legal/subprocessors). We also give delivery details to the carrier that brings your order. We do not sell your information.',
      },
      {
        id: 'abroad',
        heading: '5. Outside the UK',
        body: 'Some of these companies are based in, or use systems in, other countries. That means your information may be handled outside the UK. Ask us if you want to know what protects it there.',
      },
      {
        id: 'how-long',
        heading: '6. How long we keep it',
        body: 'We keep order and payment records for as long as tax law requires. We keep other information for as long as we need it for the reason you gave it to us. You can ask us to delete it sooner.',
      },
      {
        id: 'rights',
        heading: '7. Your rights',
        body: 'You can ask to see, correct, delete or move your information, or object to how we use it. See Your Data Rights (/legal/data-rights). If you are unhappy with our answer, you can complain to the Information Commissioner’s Office at ico.org.uk.',
      },
    ],
    relatedSlugs: ['cookies', 'data-rights', 'subprocessors'],
  },
  cookies: {
    title: 'Cookies and Browser Storage',
    metaDescription: 'What the Peak Bikes website stores in your browser and how to control it.',
    summary: 'What the site keeps in your browser, and how to change your choices.',
    keyTakeaways: [
      'Essential items make the basket, sign-in and payment work.',
      'Optional items are used only if you agree.',
      'You can change your choices at any time.',
    ],
    sections: [
      {
        id: 'what',
        heading: '1. What we use',
        body: 'We use cookies and similar browser storage. The table on this page lists every item. The essential ones cannot be turned off because the site needs them to work.',
      },
      {
        id: 'control',
        heading: '2. Changing your choices',
        body: 'Choose Cookie preferences at the bottom of any page. You can also clear stored items in your browser settings. That will empty your basket and sign you out.',
      },
    ],
    relatedSlugs: ['privacy', 'data-rights', 'automated-assistant'],
  },
  'data-rights': {
    title: 'Your Data Rights',
    metaDescription: 'How to see, correct or delete the information Peak Bikes holds about you.',
    summary: 'How to see, correct, move or delete the information we hold about you.',
    keyTakeaways: [
      'It is free to ask.',
      'We normally have one month to reply.',
      'You can complain to the Information Commissioner’s Office.',
    ],
    sections: [
      {
        id: 'rights',
        heading: '1. What you can ask for',
        body: 'You can ask us to:',
        bullets: [
          'give you a copy of your information',
          'correct something that is wrong',
          'delete information that we no longer need',
          'limit how we use it, or stop using it for a certain purpose',
          'give it to you in a form that you can take elsewhere.',
        ],
      },
      {
        id: 'how',
        heading: '2. How to ask',
        body: `Sign in and go to My Account, then Profile, to make a request. ${CONTACT} We may need to check who you are first.`,
      },
      {
        id: 'limits',
        heading: '3. What we may have to keep',
        body: 'We cannot delete sales records that tax law says we must keep. If that applies, we will tell you.',
      },
      {
        id: 'complain',
        heading: '4. If you are not happy',
        body: 'You can complain to the Information Commissioner’s Office at ico.org.uk.',
      },
    ],
    relatedSlugs: ['privacy', 'cookies', 'complaints'],
  },
  subprocessors: {
    title: 'Our Service Providers',
    metaDescription: 'The companies that handle personal information for Peak Bikes.',
    summary: 'The companies that handle personal information for us, and what each one does.',
    keyTakeaways: [
      'Each company gets only what it needs for its job.',
      'Card details go to Stripe, not to us.',
      'We update this page when the list changes.',
    ],
    sections: [
      {
        id: 'list',
        heading: '1. Who they are',
        body: 'The table on this page lists the companies that run parts of this website for us. The carrier for your order also receives your name, address and contact details.',
      },
    ],
    relatedSlugs: ['privacy', 'security', 'data-rights'],
  },
  security: {
    title: 'Keeping Your Information Safe',
    metaDescription: 'How Peak Bikes protects accounts and payments, and how to report a problem.',
    summary: 'How we protect accounts and payments, and how to report a problem.',
    keyTakeaways: [
      'Stripe handles card payments.',
      'Staff with access to orders sign in with a second step.',
      'We will never ask for your password or full card number.',
    ],
    sections: [
      {
        id: 'measures',
        heading: '1. What we do',
        body: 'The site uses an encrypted connection. Card details go straight to Stripe. Customers can open only their own records, and staff need a second sign-in step to manage orders.',
      },
      {
        id: 'you',
        heading: '2. What you can do',
        body: 'Use a password that you do not use anywhere else. If you get a message that claims to be from us and asks for card details or a password, do not reply. Contact us through this website instead.',
      },
      {
        id: 'report',
        heading: '3. Reporting a problem',
        body: `If you think you have found a security problem, tell us before you tell anyone else, and do not open other people’s information. ${CONTACT}`,
      },
    ],
    relatedSlugs: ['privacy', 'subprocessors', 'acceptable-use'],
  },
})

const website = group('using-peak-bikes', 'Using This Website', {
  'terms-of-use': {
    title: 'Website Terms',
    metaDescription: 'The terms for using the Peak Bikes website.',
    summary: 'The rules for using this website.',
    keyTakeaways: [
      'Sizing and fit tools give guidance only.',
      'Product details can change.',
      'Buying something is covered by our Terms of Sale.',
    ],
    sections: [
      {
        id: 'operator',
        heading: '1. Who runs this site',
        body: `This website is run by ${TRADING_NAME}, ${WORKSHOP_ADDRESS_LINE}.`,
      },
      {
        id: 'information',
        heading: '2. Information on the site',
        body: 'We try to keep product details correct, but makers change specifications. Size charts and the bike builder give guidance only. Ask us if fit matters to your decision.',
      },
      {
        id: 'content',
        heading: '3. Words and pictures',
        body: 'The content on this site belongs to us or to the people who let us use it. Brand names and logos belong to their owners. Ask before you reuse anything.',
      },
      {
        id: 'liability',
        heading: '4. Our responsibility',
        body: 'We do not limit our responsibility for anything the law says we cannot limit, including death or injury caused by our negligence, fraud, and your rights as a consumer.',
      },
    ],
    relatedSlugs: ['terms-of-sale', 'acceptable-use', 'privacy'],
  },
  'acceptable-use': {
    title: 'Acceptable Use',
    metaDescription: 'What you must not do on the Peak Bikes website.',
    summary: 'What you must not do on this website.',
    keyTakeaways: [
      'Do not try to break in or overload the site.',
      'Do not use someone else’s details or card.',
      'We may block people who do.',
    ],
    sections: [
      {
        id: 'rules',
        heading: '1. Please do not',
        body: 'You must not:',
        bullets: [
          'try to get into accounts or systems that are not yours',
          'send automated requests that slow the site down',
          'use another person’s identity or payment card without permission',
          'send abusive, unlawful or harmful content.',
        ],
      },
      {
        id: 'action',
        heading: '2. What we may do',
        body: 'We may block access, cancel an order and refund it, or report a crime.',
      },
    ],
    relatedSlugs: ['terms-of-use', 'security', 'privacy'],
  },
  accessibility: {
    title: 'Accessibility',
    metaDescription: 'How accessible the Peak Bikes website is, what we are fixing and how to get help.',
    summary: 'What we are aiming for, what still needs work and how to get help.',
    keyTakeaways: [
      'We are working towards WCAG 2.2 level AA.',
      'The site does not fully meet it yet.',
      'If something is hard to use, tell us and we will help.',
    ],
    sections: [
      {
        id: 'aim',
        heading: '1. What we are aiming for',
        body: 'We want everyone to be able to shop and book here. We are working towards level AA of the Web Content Accessibility Guidelines, version 2.2.',
      },
      {
        id: 'known-problems',
        heading: '2. What still needs work',
        body: 'Some text is too small, and some text does not stand out enough from its background. We are fixing both. The site has not had an independent accessibility test.',
      },
      {
        id: 'help',
        heading: '3. Getting help',
        body: `If you cannot use part of the site, tell us what you were trying to do. ${CONTACT}`,
      },
    ],
    relatedSlugs: ['terms-of-use', 'complaints', 'privacy'],
  },
  'automated-assistant': {
    title: 'Shopping Assistant and Bike Builder',
    metaDescription: 'How the automated Peak Bikes shopping assistant and bike builder work, and their limits.',
    summary: 'How these two tools work, what they cannot do and how to reach a person.',
    keyTakeaways: [
      'Both tools are automated. The assistant may use an AI model to write its answers.',
      'They can be wrong. Check important details with us.',
      'You can ask for a person at any time.',
    ],
    sections: [
      {
        id: 'assistant',
        heading: '1. The shopping assistant',
        body: 'You are not talking to a person. When AI answers are switched on, Claude, an AI model made by Anthropic, writes the replies using our prices, stock, workshop diary and, if you are signed in and ask, your orders, repairs and saved bikes. The chat window says when this is the case. Otherwise the assistant matches your question to set answers. It cannot place or change an order or booking, and it does not decide prices or refunds.',
      },
      {
        id: 'builder',
        heading: '2. The bike builder',
        body: 'The builder compares the specifications recorded for each product. When a detail is missing, it says that the part needs checking. A match on specifications does not replace a check by a mechanic.',
      },
      {
        id: 'your-data',
        heading: '3. Your information',
        body: 'We do not keep a copy of your conversation: it stays in your browser until you close the tab. When AI answers are switched on, what you type, the page you are on and anything looked up to answer you are sent to Anthropic to write the reply. We remove email addresses and long numbers first. If you ask for a person, the details you enter in the form are sent to our team. If you agree to personalisation, the assistant can also use the products you have viewed.',
      },
      {
        id: 'person',
        heading: '4. Talking to a person',
        body: `Choose "Talk to a human" in the chat. ${CONTACT}`,
      },
    ],
    relatedSlugs: ['privacy', 'cookies', 'terms-of-use'],
  },
})

const safety = group('safety-ebike', 'E-Bike Safety and Recycling', {
  'ebike-battery-safety': {
    title: 'E-Bike Battery Safety',
    metaDescription: 'How to charge, store and look after an e-bike battery, and what to do if it is damaged.',
    summary: 'How to charge and store an e-bike battery, and the signs that something is wrong.',
    keyTakeaways: [
      'Use only the charger made for your battery.',
      'Do not charge while you sleep, or where it blocks your way out.',
      'Stop using a battery that is damaged, swollen or unusually hot.',
    ],
    sections: [
      {
        id: 'charging',
        heading: '1. Charging',
        body: 'Lithium-ion batteries can catch fire if they are damaged, altered or charged with the wrong equipment.',
        bullets: [
          'Use the charger supplied or approved by the maker.',
          'Charge on a hard, flat surface, away from anything that burns easily.',
          'Do not charge in a hallway or by your only way out.',
          'Do not charge while you are asleep or out. Unplug it once it is full.',
          'Let a cold battery warm up indoors before you charge it.',
          'Fit a smoke alarm where you charge, and test it.',
        ],
      },
      {
        id: 'storage',
        heading: '2. Storage',
        body: 'Keep the battery dry, out of direct sun and away from heaters. If you will not use it for a while, follow the maker’s advice on how much charge to leave in it.',
      },
      {
        id: 'warning-signs',
        heading: '3. Warning signs',
        body: 'Stop using the battery if it is swollen, leaking, cracked, unusually hot, smells odd or has been in a crash or under water. Do not open it or try to repair it.',
        callout: {
          title: 'If there is smoke or fire',
          body: 'Get everyone out, close the door behind you and call 999. Do not try to put it out or move it.',
        },
      },
      {
        id: 'changes',
        heading: '4. Conversions and replacement parts',
        body: 'Do not change the motor’s speed limit or fit a battery that the maker has not approved. An altered bike may no longer be legal to ride on the road.',
      },
    ],
    relatedSlugs: ['weee-recycling', 'warranty', 'returns-refunds'],
  },
  'weee-recycling': {
    title: 'Recycling Electrical Items and Batteries',
    metaDescription: 'How to recycle old lights, e-bike parts and batteries.',
    summary: 'How to recycle old lights, electrical parts and batteries.',
    keyTakeaways: [
      'Do not put electrical items or batteries in a household bin.',
      'Many council recycling centres take them.',
      'Ask us about your old item when you buy a new one.',
    ],
    sections: [
      {
        id: 'how',
        heading: '1. What to do with old items',
        body: 'Items marked with a crossed-out bin must be recycled separately. Your council can tell you where to take them. You can also search for a site at recycleyourelectricals.org.uk.',
      },
      {
        id: 'buying-new',
        heading: '2. When you buy a replacement',
        body: `If you are buying a new electrical item from us, ask how to recycle the old one it replaces. ${CONTACT}`,
      },
      {
        id: 'batteries',
        heading: '3. E-bike batteries',
        body: 'Never put an e-bike battery in a bin or a shop’s small battery box, and do not post it. Contact us or your council first. If it is damaged, keep it away from buildings and anything that burns easily while you wait for advice.',
      },
    ],
    relatedSlugs: ['ebike-battery-safety', 'terms-of-sale', 'returns-refunds'],
  },
})

const complaints = group('complaints', 'Complaints', {
  complaints: {
    title: 'Complaints',
    metaDescription: 'How to complain to Peak Bikes about an order, a repair or our service.',
    summary: 'How to tell us that something has gone wrong, and what you can do next.',
    keyTakeaways: [
      'Tell us first, so that we can put it right.',
      'Include your order or booking number.',
      'You keep all your legal rights.',
    ],
    sections: [
      {
        id: 'how',
        heading: '1. How to complain',
        body: `Tell us what happened and what you would like us to do. Include your order or booking number, and photos if they help. ${CONTACT}`,
      },
      {
        id: 'next',
        heading: '2. If we cannot agree',
        body: 'You can get free advice from Citizens Advice at citizensadvice.org.uk. If you paid by card, your card provider may be able to help. You can also go to court.',
      },
    ],
    relatedSlugs: ['returns-refunds', 'warranty', 'data-rights'],
  },
})

export const LEGAL_POLICIES: Record<string, LegalPolicy> = {
  ...buying,
  ...privacy,
  ...website,
  ...safety,
  ...complaints,
}

/** Old addresses that now have a direct replacement. Every other old policy returns 404. */
export const RENAMED_POLICIES: Record<string, string> = {
  'warranty-crash-replacement': 'warranty',
  'pricing-promotions': 'pricing',
  ai: 'automated-assistant',
  'data-protection': 'privacy',
}

export function getLegalPolicy(slug: string): LegalPolicy | null {
  return Object.hasOwn(LEGAL_POLICIES, slug) ? LEGAL_POLICIES[slug] : null
}

export function getPolicyTocItems(policy: LegalPolicy): { id: string; heading: string }[] {
  return policy.sections.map((s) => ({ id: s.id, heading: s.heading }))
}
