/** Terms & Conditions copy — Figma frame 808:47368 */

export const TERMS_EFFECTIVE_DATE = "August 1, 2026";
/** Payment & platform additions (v6 draft clauses) pending counsel final review. */
export const TERMS_LAST_UPDATED = "December 23, 2026";
/** Stable identifier stored with each affirmative Terms acceptance. */
export const TERMS_VERSION = "2026-12-23";

export type TermsTextPart = {
  text: string;
  href?: string;
};

export type TermsBlock =
  | { type: "paragraph"; parts: TermsTextPart[] }
  | { type: "bullets"; items: string[] }
  | { type: "subheading"; text: string };

export type TermsSection = {
  number: number;
  title: string;
  blocks: TermsBlock[];
};

export const TERMS_INTRO: TermsTextPart[][] = [
  [
    {
      text: 'Welcome to Remote Air Service ("Remote Air Service," "RAS," "we," "our," or "us").',
    },
  ],
  [
    {
      text: 'These Terms and Conditions ("Terms") govern access to and use of the Remote Air Service platform, website, mobile applications, services, communications, and related technologies (collectively, the "Platform").',
    },
  ],
  [
    {
      text: "By creating an account, posting a mission, applying for a mission, accepting a mission, accessing the Platform, or otherwise using any Remote Air Service service, you agree to be legally bound by these Terms.",
    },
  ],
  [{ text: "If you do not agree with these Terms, you must not use the Platform." }],
];

export const TERMS_SECTIONS: TermsSection[] = [
  {
    number: 1,
    title: "PLATFORM PURPOSE",
    blocks: [
      {
        type: "paragraph",
        parts: [
          {
            text: 'Remote Air Service is a marketplace that connects businesses, organizations, government agencies, and individuals ("Clients") with qualified drone operators, remote pilots, aerial service providers, and related professionals ("Providers" or "Pilots").',
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Remote Air Service facilitates introductions, communication, project management, payment processing, and dispute resolution but is not a direct employer of Providers and does not directly perform drone services unless expressly stated in writing.",
          },
        ],
      },
    ],
  },
  {
    number: 2,
    title: "ELIGIBILITY",
    blocks: [
      {
        type: "paragraph",
        parts: [{ text: "To use the Platform, users must:" }],
      },
      {
        type: "bullets",
        items: [
          "Be at least eighteen (18) years old.",
          "Have legal authority to enter into binding contracts.",
          "Provide accurate registration information.",
          "Maintain current contact information.",
          "Comply with all applicable laws and regulations.",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Remote Air Service reserves the right to suspend or terminate accounts that provide inaccurate information.",
          },
        ],
      },
    ],
  },
  {
    number: 3,
    title: "ACCOUNT RESPONSIBILITIES",
    blocks: [
      {
        type: "paragraph",
        parts: [{ text: "Users are responsible for:" }],
      },
      {
        type: "bullets",
        items: [
          "Maintaining account security.",
          "Protecting login credentials.",
          "Preventing unauthorized account access.",
          "Immediately reporting suspected security breaches.",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Users are responsible for all activities occurring under their accounts.",
          },
        ],
      },
    ],
  },
  {
    number: 4,
    title: "PRIVACY",
    blocks: [
      {
        type: "paragraph",
        parts: [
          {
            text: "Remote Air Service is committed to protecting user information.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "We maintain administrative, technical, and physical safeguards designed to protect user data and Platform security.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "We do not sell personal information or confidential company information to third parties.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Our collection, use, storage, and protection of information are governed by our ",
          },
          { text: "Privacy Policy", href: "/privacy" },
          { text: ", which is incorporated into these Terms by reference." },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Users agree to review and comply with the ",
          },
          { text: "Privacy Policy", href: "/privacy" },
          { text: "." },
        ],
      },
    ],
  },
  {
    number: 5,
    title: "PLATFORM AVAILABILITY",
    blocks: [
      {
        type: "paragraph",
        parts: [
          {
            text: "While we strive to maintain continuous Platform availability, Remote Air Service does not guarantee uninterrupted access.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [{ text: "We reserve the right to:" }],
      },
      {
        type: "bullets",
        items: [
          "Modify Platform features.",
          "Perform maintenance.",
          "Correct errors.",
          "Upgrade systems.",
          "Restrict access when necessary.",
        ],
      },
      {
        type: "paragraph",
        parts: [{ text: "Temporary outages may occur without notice." }],
      },
    ],
  },
  {
    number: 6,
    title: "COMPLIANCE WITH LAWS AND REGULATIONS",
    blocks: [
      {
        type: "paragraph",
        parts: [
          {
            text: "All Clients and Providers agree to comply with all applicable laws, regulations, ordinances, licensing requirements, and aviation rules applicable to their jurisdiction.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [{ text: "This includes, but is not limited to:" }],
      },
      { type: "subheading", text: "United States" },
      {
        type: "bullets",
        items: [
          "Federal Aviation Administration (FAA) regulations",
          "Part 107 regulations",
          "State laws",
          "Local ordinances",
          "Privacy laws",
          "Property access requirements",
        ],
      },
      { type: "subheading", text: "Canada" },
      {
        type: "bullets",
        items: [
          "Transport Canada regulations",
          "Provincial requirements",
          "Local regulations",
        ],
      },
      { type: "subheading", text: "Western Europe" },
      {
        type: "bullets",
        items: [
          "European Union Aviation Safety Agency (EASA) regulations",
          "National aviation authority requirements",
          "Local municipal requirements",
          "Data privacy regulations",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Providers are solely responsible for obtaining and maintaining any licenses, certifications, waivers, insurance, or approvals necessary to legally perform services.",
          },
        ],
      },
    ],
  },
  {
    number: 7,
    title: "INDEPENDENT CONTRACTOR RELATIONSHIP",
    blocks: [
      {
        type: "paragraph",
        parts: [{ text: "Providers operate as independent contractors." }],
      },
      {
        type: "paragraph",
        parts: [{ text: "Nothing contained in these Terms creates:" }],
      },
      {
        type: "bullets",
        items: [
          "Employment",
          "Partnership",
          "Agency",
          "Joint venture",
          "Franchise relationship between Remote Air Service and any Provider.",
        ],
      },
      {
        type: "paragraph",
        parts: [{ text: "Providers are solely responsible for:" }],
      },
      {
        type: "bullets",
        items: [
          "Taxes",
          "Insurance",
          "Licensing",
          "Equipment",
          "Business expenses",
          "Regulatory compliance",
        ],
      },
      {
        type: "subheading",
        text: "SECTION 7A. PROVIDER BACKGROUND SCREENING",
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Each Pilot must complete a background check. The fee is twenty US dollars ($20.00), paid after the Pilot's membership is paid and an admin has accepted the Pilot's profile.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "The check must be completed within thirty (30) days of profile acceptance. Until a Pilot is cleared, the Pilot cannot take marketplace jobs. If the check is not cleared by day 30, the Pilot's marketplace access is paused.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "The fee is non-refundable whatever the result. The check and fee are repeated when the membership is renewed.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "By paying the fee, the Pilot authorizes Remote Air Service and its service provider to carry out the check and to confirm the Pilot's license with the relevant aviation authority. Counsel may require additional adverse-action disclosures by jurisdiction.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "All Providers, Pilots, and Service Professionals seeking to offer services through Remote Air Service acknowledge and agree that Remote Air Service may also conduct identity verification, credential verification, license verification, and related screening processes before approving or maintaining an account.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "By creating a Provider account, applying for missions, or offering services through the Platform, the Provider expressly authorizes Remote Air Service and its authorized third-party screening partners to perform such reviews as permitted by applicable law.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Remote Air Service reserves the right to request additional documentation at any time, including but not limited to:",
          },
        ],
      },
      {
        type: "bullets",
        items: [
          "Government-issued identification",
          "FAA certificates",
          "Aviation licenses",
          "Insurance documentation",
          "Business registrations",
          "Proof of address",
          "Continuing education records",
          "Other documentation deemed necessary for Platform safety and compliance",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Remote Air Service may deny, suspend, restrict, or terminate any account based upon information obtained during screening processes.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Grounds for denial or removal may include, but are not limited to:",
          },
        ],
      },
      {
        type: "bullets",
        items: [
          "Violent criminal offenses",
          "Sexual offenses",
          "Fraud-related offenses",
          "Theft-related offenses",
          "Financial crimes",
          "Identity theft",
          "Aviation-related violations",
          "Regulatory enforcement actions",
          "Falsification of records",
          "Material misrepresentations made to Remote Air Service",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Remote Air Service is under no obligation to disclose specific screening results or reasons for denial beyond what is required by applicable law. Completion of a screening process does not constitute a guarantee of future conduct, competence, safety, or reliability of any Provider.",
          },
        ],
      },
      {
        type: "subheading",
        text: "SECTION 7B. NO GUARANTEE OF WORK, REVENUE, CLIENTS, OR MISSION VOLUME",
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Remote Air Service provides a technology platform designed to facilitate connections between Clients seeking aerial services and Providers offering such services.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [{ text: "Participation on the Platform does not guarantee:" }],
      },
      {
        type: "bullets",
        items: [
          "Mission opportunities",
          "Project invitations",
          "Client inquiries",
          "Selection for any mission",
          "Mission awards",
          "Contract awards",
          "Geographic coverage",
          "Business opportunities",
          "Revenue",
          "Earnings",
          "Profitability",
          "Frequency of work",
          "Continued availability of the Platform",
          "Availability of Clients in any particular region or market",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Providers acknowledge and agree that mission opportunities may vary significantly based upon numerous factors, including but not limited to:",
          },
        ],
      },
      {
        type: "bullets",
        items: [
          "Geographic location",
          "Market demand",
          "Competition among Providers",
          "Provider qualifications",
          "Provider ratings and reviews",
          "Regulatory requirements",
          "Seasonal factors",
          "Economic conditions",
          "Client preferences",
          "Platform growth and development",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Clients likewise acknowledge that Remote Air Service does not guarantee:",
          },
        ],
      },
      {
        type: "bullets",
        items: [
          "Provider availability",
          "Provider response times",
          "Provider acceptance of missions",
          "Mission completion timeframes",
          "Availability of Providers possessing specialized qualifications or equipment",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Any estimates, projections, marketing materials, promotional materials, onboarding materials, pilot recruitment materials, presentations, communications, or statements regarding potential mission opportunities, earnings, business growth, platform expansion, market demand, or future opportunities are provided for informational purposes only and shall not be interpreted as guarantees, promises, warranties, or contractual commitments. Providers are solely responsible for evaluating whether participation on the Platform is appropriate for their individual business goals, financial circumstances, equipment investments, operational expenses, and professional objectives. Remote Air Service shall not be liable for any losses, expenses, business decisions, equipment purchases, staffing decisions, missed opportunities, lost profits, lost revenue, or other damages arising from a Provider's expectation of receiving future work, missions, contracts, or income through the Platform. By using the Platform, Providers acknowledge that participation is voluntary and that no minimum level of mission opportunities, revenue, earnings, or business activity is guaranteed.",
          },
        ],
      },
    ],
  },
  {
    number: 8,
    title: "PLATFORM-ONLY TRANSACTIONS",
    blocks: [
      {
        type: "paragraph",
        parts: [
          {
            text: "To protect Clients, Providers, project records, reviews, payment security, dispute resolution, and customer support, all project communications, contracts, and payments must remain on the Platform.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [{ text: "Users agree not to:" }],
      },
      {
        type: "bullets",
        items: [
          "Exchange direct payment information.",
          "Accept cash payments.",
          "Send or receive PayPal payments.",
          "Accept bank transfers.",
          "Accept wire transfers.",
          "Process credit card transactions independently.",
          "Circumvent Platform payment systems.",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "This restriction applies to all current and future projects between a Client and Provider, regardless of how many projects have previously been completed together.",
          },
        ],
      },
      {
        type: "subheading",
        text: "SECTION 8A. NON-SOLICITATION AND PLATFORM PROTECTION",
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Clients and Providers acknowledge that Remote Air Service invests substantial resources into marketing, recruitment, screening, technology development, payment processing, dispute resolution, and platform operations. Accordingly, Clients and Providers agree not to circumvent the Platform by directly soliciting, contracting with, hiring, employing, subcontracting, or otherwise conducting business with one another outside the Platform when the relationship originated through Remote Air Service. This restriction applies during active use of the Platform and for a period of twenty-four (24) months following the most recent transaction between the parties conducted through Remote Air Service.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Any attempt to avoid Platform fees or protections through off-platform arrangements may result in:",
          },
        ],
      },
      {
        type: "bullets",
        items: [
          "Immediate account suspension",
          "Permanent account termination",
          "Cancellation of pending transactions",
          "Forfeiture of promotional benefits",
          "Refusal of future Platform services",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Remote Air Service reserves the right to pursue any additional remedies available under applicable law.",
          },
        ],
      },
      {
        type: "subheading",
        text: "SECTION 8B. AFFILIATED ENTITIES, SUCCESSOR ACCOUNTS, AND BUSINESS ENTITY ENFORCEMENT",
      },
      {
        type: "paragraph",
        parts: [
          {
            text: 'Remote Air Service reserves the right to enforce these Terms and Conditions against any individual or entity that participates in, assists with, benefits from, or attempts to circumvent the Platform\'s policies, payment systems, security measures, fee structures, or operational requirements. For purposes of enforcement, "related parties" may include, but are not limited to:',
          },
        ],
      },
      {
        type: "bullets",
        items: [
          "Individual users",
          "Business entities",
          "Parent companies",
          "Subsidiaries",
          "Affiliates",
          "Partners",
          "Officers",
          "Directors",
          "Owners",
          "Shareholders",
          "Employees",
          "Contractors",
          "Agents",
          "Representatives",
          "Successor entities",
          "Newly formed entities established after enforcement actions",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "If Remote Air Service reasonably determines that a user, company, or related party has violated these Terms, including but not limited to off-platform transactions, fraud, payment circumvention, abuse of the Platform, misrepresentation, or other prohibited conduct, Remote Air Service may take enforcement action against any associated account or related party involved in such conduct.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [{ text: "Such actions may include:" }],
      },
      {
        type: "bullets",
        items: [
          "Account suspension",
          "Account restriction",
          "Permanent account termination",
          "Refusal of future services",
          "Cancellation of pending transactions",
          "Removal of reviews or ratings obtained through prohibited conduct",
          "Withholding of payouts pending investigation",
          "Recovery of damages, fees, costs, or losses permitted by applicable law",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Users may not evade enforcement actions by creating new accounts, establishing new business entities, using alternate identities, utilizing affiliated organizations, or directing third parties to conduct activities prohibited under these Terms. Remote Air Service reserves the right to investigate relationships between accounts and entities to protect the integrity of the Platform, its users, and its business operations. Any attempt to evade Platform enforcement measures shall constitute a material breach of these Terms and may result in immediate and permanent removal from the Platform.",
          },
        ],
      },
    ],
  },
  {
    number: 9,
    title: "CIRCUMVENTION PROHIBITED",
    blocks: [
      {
        type: "paragraph",
        parts: [
          {
            text: "Any attempt to avoid Platform fees or remove transactions from the Platform is strictly prohibited.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "If Remote Air Service determines that users are circumventing Platform services, we may:",
          },
        ],
      },
      {
        type: "bullets",
        items: [
          "Suspend accounts",
          "Restrict account functionality",
          "Remove reviews",
          "Cancel projects",
          "Withhold payouts pending investigation",
          "Permanently terminate accounts",
          "Refuse future service",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "These actions may be applied to individual users, companies, related accounts, or affiliated entities at our sole discretion.",
          },
        ],
      },
    ],
  },
  {
    number: 10,
    title: "CUSTOMER SUPPORT LIMITATIONS",
    blocks: [
      {
        type: "paragraph",
        parts: [
          {
            text: "Remote Air Service customer support, project mediation, dispute review, payment protection, and review protections only apply to transactions conducted entirely through the Platform.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "If a Client and Provider choose to conduct business outside the Platform:",
          },
        ],
      },
      {
        type: "bullets",
        items: [
          "Remote Air Service cannot verify the transaction",
          "Remote Air Service cannot guarantee project performance",
          "Remote Air Service cannot provide payment protection",
          "Remote Air Service cannot provide dispute resolution",
          "Remote Air Service cannot provide refunds",
          "Remote Air Service cannot enforce project terms",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "All risks associated with off-platform transactions are assumed entirely by the participating parties.",
          },
        ],
      },
    ],
  },
  {
    number: 11,
    title: "FEES AND COMMISSIONS",
    blocks: [
      {
        type: "subheading",
        text: "SECTION 11A. CLIENT SERVICE FEE (6%)",
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "When a Client books a job, the Client pays the agreed job amount plus a service fee of six percent (6%) of the job amount. The service fee is shown as a separate line at checkout before the Client pays.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "The service fee is non-refundable in all cases, including when a job is cancelled, disputed, or fully refunded. The service fee also applies to any approved change order under these Terms.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "The service fee is separate from RAS's commission. The commission is taken from the Pilot's payment and is not an extra charge to the Client.",
          },
        ],
      },
      {
        type: "subheading",
        text: "SECTION 11B. PLATFORM COMMISSION",
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Remote Air Service's standard commission is fifteen percent (15%) of the job amount (or the per-pilot rate recorded at booking). Provider commission rates may vary by Super Admin override within platform limits.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Commission rates may be changed prospectively with reasonable notice. By using the Platform, users agree to all applicable fees disclosed at the time of transaction.",
          },
        ],
      },
    ],
  },
  {
    number: 12,
    title: "PAYMENTS",
    blocks: [
      {
        type: "paragraph",
        parts: [
          {
            text: "Payments are processed through approved payment providers selected by Remote Air Service (including Stripe). Users authorize Remote Air Service and its payment partners to process transactions, hold funds in escrow, resolve disputes, issue refunds when appropriate, and deduct applicable fees.",
          },
        ],
      },
      {
        type: "subheading",
        text: "SECTION 12A. ESCROW AND PAYMENT RELEASE",
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "A Client's payment is taken when the booking is accepted and is held in escrow until released. Funds are released when the Client approves the delivery, or automatically fourteen (14) days after the Pilot submits the deliverables, whichever happens first, unless a dispute is open.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "If the Client requests revisions, the 14-day period restarts when the Pilot resubmits the deliverables. Opening a dispute pauses release. Funds stay held until the dispute is resolved. On release, RAS keeps its commission (15%, or the rate recorded at booking) and the Pilot receives the rest.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "A Pilot must finish payout setup with Stripe to receive funds. Until then, released funds stay held for the Pilot.",
          },
        ],
      },
      {
        type: "subheading",
        text: "SECTION 12B. BOOKING WINDOW",
      },
      {
        type: "paragraph",
        parts: [
          {
            text: 'A job cannot be booked to end more than twenty-one (21) days after the booking date. If a Client tries to book further ahead, the Platform shows: "Jobs can only be booked up to 21 days in advance. Please choose an earlier date." This limit keeps payments in escrow for a reasonable time and leaves time for planning and contract assignment.',
          },
        ],
      },
      {
        type: "subheading",
        text: "SECTION 12C. CHANGE ORDERS",
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "A price increase of up to twenty percent (20%) above the original agreed price requires a change order. The Pilot proposes the change order and the Client must accept it. It is charged as a separate payment, plus the 6% service fee, and is held and released under the escrow rules above. The commission rate recorded at booking applies to the change order.",
          },
        ],
      },
      {
        type: "subheading",
        text: "SECTION 12D. TAX INFORMATION",
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Clients and Pilots must give accurate tax information. Pilots provide it during Stripe payout setup. Clients provide their legal name and address, and a tax ID where required (for example for business Clients and where VAT applies). RAS and Stripe may use this information for invoices and tax reporting where the law requires.",
          },
        ],
      },
      {
        type: "subheading",
        text: "SECTION 12E. CHARGEBACKS AND PAYMENT DISPUTES",
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Clients agree not to initiate chargebacks, payment reversals, bank disputes, or credit card disputes for missions that have been substantially completed according to the agreed project requirements.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Before initiating any payment dispute, Clients agree to utilize the Platform's dispute resolution process.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "If a chargeback or payment reversal is initiated after Remote Air Service determines that services were substantially completed, Remote Air Service may:",
          },
        ],
      },
      {
        type: "bullets",
        items: [
          "Suspend the Client account",
          "Restrict future Platform access",
          "Recover associated chargeback fees",
          "Offset future account balances",
          "Refer unpaid balances for collection",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Nothing herein limits a user's rights under applicable consumer protection laws.",
          },
        ],
      },
    ],
  },
  {
    number: 13,
    title: "PROJECT ACCEPTANCE AND DELIVERY",
    blocks: [
      {
        type: "paragraph",
        parts: [{ text: "Providers agree to:" }],
      },
      {
        type: "bullets",
        items: [
          "Deliver services professionally.",
          "Meet project requirements.",
          "Maintain communication.",
          "Perform services safely and legally.",
        ],
      },
      {
        type: "paragraph",
        parts: [{ text: "Clients agree to:" }],
      },
      {
        type: "bullets",
        items: [
          "Provide accurate project information.",
          "Grant necessary site access.",
          "Cooperate reasonably with project completion.",
        ],
      },
      {
        type: "paragraph",
        parts: [{ text: "Project completion shall be determined based upon:" }],
      },
      {
        type: "bullets",
        items: [
          "Mission requirements",
          "Deliverables",
          "Communications",
          "Documentation",
          "Applicable industry standards",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "as reviewed by Remote Air Service.",
          },
        ],
      },
      {
        type: "subheading",
        text: "SECTION 13A. WEATHER, AIRSPACE, SAFETY, ACCESS, AND MISSION INTERRUPTIONS",
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Drone operations are inherently dependent upon weather conditions, airspace availability, operational safety considerations, site accessibility, regulatory requirements, and circumstances outside the control of Remote Air Service and its Providers.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Accordingly, Clients acknowledge and agree that a scheduled mission may be delayed, rescheduled, modified, interrupted, suspended, or canceled when necessary due to factors including, but not limited to:",
          },
        ],
      },
      {
        type: "bullets",
        items: [
          "Unsafe weather conditions",
          "High winds",
          "Rain, snow, hail, or ice",
          "Lightning or thunderstorms",
          "Reduced visibility",
          "Smoke, haze, or environmental hazards",
          "Excessive heat or cold affecting equipment performance",
          "Temporary Flight Restrictions (TFRs)",
          "Restricted or prohibited airspace",
          "Military operations",
          "Law enforcement activities",
          "Emergency response operations",
          "Aviation authority directives",
          "GPS interference",
          "Radio frequency interference",
          "Equipment malfunctions",
          "Site safety concerns",
          "Dangerous conditions affecting people or property",
          "Property access denial",
          "Landowner restrictions",
          "Security restrictions",
          "Any circumstance that, in the Provider's reasonable judgment, would create an unsafe, unlawful, or impractical operating environment",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "The Provider serving as Pilot in Command shall have sole authority to determine whether flight operations may be conducted safely and legally.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Neither the Client nor Remote Air Service may require a Provider to conduct a flight that the Provider reasonably believes would violate applicable laws, regulations, safety standards, manufacturer guidance, insurance requirements, or accepted aviation practices.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "If a mission cannot be completed due to circumstances beyond the reasonable control of the Provider, Remote Air Service, or the Client, the parties shall make reasonable efforts to reschedule the mission at a mutually agreeable time.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "In situations where a Provider has already traveled to the mission location, incurred expenses, performed pre-flight planning, obtained authorizations, reserved airspace access, conducted site inspections, or otherwise expended substantial effort in preparation for the mission, the Provider may be entitled to partial compensation, cancellation fees, travel reimbursement, or other compensation as determined under the applicable project terms.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Remote Air Service reserves the right to review mission circumstances and determine appropriate compensation, credits, rescheduling options, or other remedies on a case-by-case basis.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Mission delays, interruptions, or cancellations resulting from weather, airspace restrictions, safety concerns, regulatory requirements, site access limitations, or similar circumstances shall not automatically entitle a Client to a refund.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Where mission performance is prevented by factors outside the control of the parties, Remote Air Service may offer rescheduling, account credits, or alternative accommodations at its sole discretion.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Clients acknowledge that aviation safety, regulatory compliance, and protection of persons and property shall take precedence over project schedules, deadlines, or delivery expectations.",
          },
        ],
      },
      {
        type: "subheading",
        text: "SECTION 13B. CLIENT SITE RESPONSIBILITY, PROPERTY ACCESS, AND OPERATIONAL PERMISSIONS",
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Clients are solely responsible for ensuring that they possess all necessary rights, permissions, authorizations, approvals, and legal authority required to request, authorize, and receive services at the proposed mission location.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "By posting a mission or engaging a Provider through Remote Air Service, the Client represents and warrants that:",
          },
        ],
      },
      {
        type: "bullets",
        items: [
          "The Client has the legal authority to request services at the designated location",
          "Any required property owner permissions have been obtained",
          "Any required tenant permissions have been obtained",
          "Any required site access permissions have been obtained",
          "The requested services do not violate applicable laws, regulations, ordinances, contractual obligations, property restrictions, or governmental requirements",
          "The Client has disclosed any known hazards or restrictions that may affect mission planning or execution",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Clients agree to provide accurate information regarding site conditions, including but not limited to:",
          },
        ],
      },
      {
        type: "bullets",
        items: [
          "Access limitations",
          "Security requirements",
          "Restricted areas",
          "Construction activity",
          "Hazardous conditions",
          "Power lines",
          "Utility infrastructure",
          "Sensitive facilities",
          "Wildlife concerns",
          "Temporary restrictions",
          "Any known condition that could affect safe mission performance",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Providers reserve the right to suspend, postpone, modify, or terminate mission activities if actual site conditions materially differ from those represented by the Client or if previously undisclosed hazards, restrictions, or legal concerns are identified.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Remote Air Service and its Providers shall not be responsible for delays, interruptions, additional expenses, or mission modifications resulting from inaccurate, incomplete, or misleading information provided by a Client.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Clients acknowledge that certain locations may be subject to restrictions imposed by:",
          },
        ],
      },
      {
        type: "bullets",
        items: [
          "Property owners",
          "Homeowners associations",
          "Commercial property managers",
          "Government agencies",
          "Military installations",
          "Airports",
          "Utility operators",
          "Critical infrastructure operators",
          "Public safety agencies",
          "Other entities possessing lawful authority over the location",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "If a mission cannot be completed due to the Client's failure to obtain required permissions, approvals, access rights, or authorizations, the Client may remain responsible for applicable mission fees, travel expenses, scheduling costs, cancellation fees, airspace authorization expenses, and other costs incurred in preparation for the mission.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Clients further agree to defend, indemnify, and hold harmless Remote Air Service, its affiliates, officers, directors, employees, contractors, agents, and Providers from and against any claims, demands, actions, liabilities, damages, fines, penalties, losses, costs, or expenses arising from:",
          },
        ],
      },
      {
        type: "bullets",
        items: [
          "Unauthorized property access requests",
          "Failure to obtain required permissions",
          "Misrepresentations regarding site ownership or authority",
          "Violations of property rights",
          "Violations of contractual access restrictions",
          "Violations of local ordinances or site-specific requirements",
          "Any claim arising from the Client's lack of authority to authorize the requested services",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Nothing in this section shall be interpreted as transferring responsibility for aviation regulatory compliance from the Provider acting as Pilot in Command. Providers remain responsible for conducting flight operations in accordance with applicable aviation laws and safety requirements.",
          },
        ],
      },
    ],
  },
  {
    number: 14,
    title: "REFUND POLICY",
    blocks: [
      {
        type: "subheading",
        text: "14.1. Client Mission Refunds",
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "On a full refund, the Client receives the job amount back, RAS retains no commission, and the Pilot receives no compensation for that job. The 6% service fee is not refunded, except where required by applicable law.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "On a partial payout, RAS's commission applies only to the amount paid to the Pilot, and the remainder is refunded to the Client. The service fee is not refunded, except where required by applicable law.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Missions determined by Remote Air Service to have been completed in accordance with the agreed mission requirements and established standards are not eligible for a refund, except where required by applicable law.",
          },
        ],
      },
      {
        type: "subheading",
        text: "14.2. Pilot Membership and Subscription Refunds",
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Pilot users acknowledge that membership fees provide access to the Remote Air Service platform, its infrastructure, resources, administrative services, and associated membership benefits, regardless of whether the Pilot receives, accepts, or completes any missions.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Pilot users who have maintained membership on the Platform for more than thirty (30) calendar days following initial membership activation are not eligible for a refund of their initial membership fees, except where required by applicable law.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "This policy reflects the services, resources, and administrative expenses associated with establishing and maintaining Pilot accounts, including, but not limited to:",
          },
        ],
      },
      {
        type: "bullets",
        items: [
          "Platform access and utilization;",
          "Account establishment and administration;",
          "Background screening and identity verification;",
          "Professional credential and certification verification;",
          "Creation and issuance of Remote Air Service certificates;",
          "Creation and distribution of customized PDF documents and professional resources;",
          "Personalized Pilot profiles and associated digital assets;",
          "Access to proprietary tools, resources, and membership benefits;",
          "Administrative processing and personnel support;",
          "Access to mission opportunities and the Remote Air Service marketplace;",
          "Platform maintenance, security, and technological infrastructure.",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Pilot users acknowledge that these services and benefits may be provided immediately upon account activation and throughout their membership period.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Refund requests submitted within the initial thirty (30) calendar days may be reviewed on a case-by-case basis and do not constitute an automatic entitlement to a refund, subject to applicable statutory cancellation and refund rights.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Failure to obtain missions, generate revenue, utilize available membership benefits, or actively participate in the Platform does not constitute grounds for a refund.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Voluntary account cancellation, inactivity, or account termination resulting from violations of these Terms and Conditions shall not automatically entitle a Pilot to a refund of membership fees already paid.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Cancellation of future membership renewals does not constitute a refund of previously paid membership fees.",
          },
        ],
      },
      {
        type: "subheading",
        text: "14.3. Chargebacks and Payment Disputes",
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "A chargeback initiated through a bank, credit card issuer, or other financial institution shall be handled in accordance with applicable card network rules, financial institution requirements, and Stripe's dispute resolution procedures.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Remote Air Service reserves the right to contest chargebacks and payment reversals where services have been legitimately provided or where a refund is not authorized under these Terms and Conditions.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "In responding to a payment dispute, Remote Air Service may submit supporting evidence to Stripe, the applicable financial institution, credit card issuer, or other authorized parties, including:",
          },
        ],
      },
      {
        type: "bullets",
        items: [
          "A copy of these Terms and Conditions;",
          "Electronic records demonstrating the user's acceptance of these Terms and Conditions during account creation;",
          "Account creation and membership activation records;",
          "Payment and transaction records;",
          "Platform access and account activity records;",
          "Records of certificates, documents, and customized resources issued;",
          "Records of membership benefits and services provided;",
          "Relevant communications between the user and Remote Air Service;",
          "Mission completion records, where applicable;",
          "Other relevant evidence demonstrating that the transaction was authorized and services were provided.",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Remote Air Service may temporarily hold related funds or restrict account functionality while a payment dispute is under review, where permitted by applicable law and payment processor requirements.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Payment processing fees charged by Stripe are not refunded to the extent those fees are nonrecoverable and their retention is permitted by applicable law.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Nothing in this section prohibits a user from exercising legitimate statutory rights concerning unauthorized transactions, billing errors, or other lawful payment disputes.",
          },
        ],
      },
      {
        type: "subheading",
        text: "14.4. Fraudulent Chargebacks, Outstanding Balances, and Recovery of Funds",
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "The intentional submission of false, misleading, or fraudulent payment disputes for the purpose of obtaining services without payment or recovering legitimately incurred charges may constitute a material violation of these Terms and Conditions.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Where Remote Air Service reasonably determines that a user has engaged in fraudulent payment activity, intentional misrepresentation, or deliberate avoidance of legitimate financial obligations, Remote Air Service reserves the right to pursue available remedies, including, but not limited to:",
          },
        ],
      },
      {
        type: "bullets",
        items: [
          "Temporary or permanent account suspension;",
          "Revocation of membership privileges;",
          "Permanent account termination;",
          "Refusal of future services;",
          "Recovery of outstanding membership fees or mission payments;",
          "Recovery of applicable chargeback fees and administrative costs, where legally recoverable;",
          "Referral of valid outstanding debts to an authorized third-party debt collection agency;",
          "Reporting of eligible delinquent debts to consumer or commercial credit reporting agencies through legally authorized channels;",
          "Civil litigation to recover outstanding balances, damages, and legally recoverable costs;",
          "Referral of suspected fraud, theft of services, or other unlawful conduct to appropriate law enforcement authorities when supported by evidence.",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Users acknowledge that the referral of legitimate outstanding debts for collection may result in adverse credit reporting and may negatively affect their credit standing, where permitted by applicable law.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Remote Air Service reserves the right to cooperate with financial institutions, payment processors, debt collection agencies, regulatory authorities, and law enforcement agencies in connection with suspected fraudulent activity.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "All collection, credit reporting, and enforcement activities shall be conducted in accordance with applicable laws and regulations. A legitimate, good-faith payment dispute shall not, by itself, constitute fraud or theft of services.",
          },
        ],
      },
      {
        type: "subheading",
        text: "14.5. Promotional Credits and Goodwill Accommodations",
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "In some circumstances, Remote Air Service may offer a promotional credit, discount, or goodwill accommodation toward a future mission or membership service.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Such accommodations are discretionary, are not guaranteed, do not constitute an admission of liability, and do not establish future obligations or precedents for subsequent refund requests.",
          },
        ],
      },
      {
        type: "subheading",
        text: "14.6. Applicable Consumer Protection Laws",
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "These refund provisions apply to Clients and Pilots operating within all geographic regions served by Remote Air Service, including the United States, Canada, other supported North American jurisdictions, and Western Europe.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Nothing in this Refund Policy shall be interpreted as restricting or waiving mandatory consumer protection rights, statutory withdrawal periods, cancellation rights, or refund entitlements established under applicable laws.",
          },
        ],
      },
    ],
  },
  {
    number: 15,
    title: "DISPUTE RESOLUTION",
    blocks: [
      {
        type: "paragraph",
        parts: [
          {
            text: "A Client or Pilot may open a dispute. Funds stay held while it is open, and ratings and awards for the job are paused.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "The Client and Pilot have three (3) days to try to agree on an outcome. If they cannot agree, the dispute goes to a vote by Squadron Commanders for forty-eight (48) hours. The vote is advisory. The result is a majority of the votes cast, as long as a minimum number of votes is reached. A Squadron Commander who has a connection to either party does not vote.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "The Super Admin makes the final decision. If the minimum number of votes is not reached, the Super Admin decides without a vote. The Super Admin may award the full refund to the Client, the Pilot's full payout, or a partial or custom split. RAS carries out the decision through Stripe.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "How each commander voted is visible to commanders and admins only, not to the Client or the Pilot. Nothing herein limits rights under applicable consumer protection laws or access to courts where required.",
          },
        ],
      },
    ],
  },
  {
    number: 16,
    title: "PROHIBITED ACTIVITIES",
    blocks: [
      {
        type: "paragraph",
        parts: [{ text: "Users may not:" }],
      },
      {
        type: "bullets",
        items: [
          "Violate laws or regulations.",
          "Provide false information.",
          "Impersonate others.",
          "Circumvent Platform fees.",
          "Harass users.",
          "Upload malicious software.",
          "Interfere with Platform operations.",
          "Infringe intellectual property rights.",
          "Engage in fraud.",
          "Misrepresent qualifications or certifications.",
        ],
      },
    ],
  },
  {
    number: 17,
    title: "INTELLECTUAL PROPERTY",
    blocks: [
      {
        type: "paragraph",
        parts: [
          {
            text: "Remote Air Service retains all rights, title, and interest in:",
          },
        ],
      },
      {
        type: "bullets",
        items: [
          "Platform software",
          "Branding",
          "Logos",
          "Designs",
          "Technology",
          "Content",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Users may not reproduce or distribute Platform materials without written permission.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Providers retain ownership of their pre-existing intellectual property unless otherwise agreed in writing.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Project deliverables transfer according to project-specific agreements.",
          },
        ],
      },
    ],
  },
  {
    number: 18,
    title: "USER CONTENT",
    blocks: [
      {
        type: "paragraph",
        parts: [
          {
            text: "Users grant Remote Air Service a limited license to host, display, process, and store content necessary to operate the Platform.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Users represent that they possess all necessary rights to content submitted to the Platform.",
          },
        ],
      },
      {
        type: "subheading",
        text: "SECTION 18A. REVIEWS AND RATINGS",
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Reviews must be honest. Reviews cannot be bought, sold, or removed in exchange for payment.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "A Pilot may send the Client a free review reconsideration request. The Client decides whether to keep or change the review. No one may pressure the Client or offer anything in return.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Only RAS administrators may remove a review, and only for abuse, fraud, evidence of dealings off the Platform, a violation of these Terms, or a resolved dispute that voids the rating. Pilot ratings give more weight to recent jobs.",
          },
        ],
      },
    ],
  },
  {
    number: 19,
    title: "INSURANCE",
    blocks: [
      {
        type: "paragraph",
        parts: [
          {
            text: "Providers are encouraged and may be required to maintain appropriate insurance coverage.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Remote Air Service may require proof of insurance before permitting participation in certain projects.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Failure to maintain required coverage may result in suspension.",
          },
        ],
      },
      {
        type: "subheading",
        text: "SECTION 19A. FLIGHT OPERATIONS RESPONSIBILITY",
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Providers retain sole responsibility for all flight operations conducted through the Platform.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [{ text: "Providers are solely responsible for:" }],
      },
      {
        type: "bullets",
        items: [
          "Aircraft operation",
          "Airspace compliance",
          "Flight planning",
          "Safety procedures",
          "Visual observers",
          "Equipment maintenance",
          "Mission execution",
          "Aviation regulatory compliance",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Remote Air Service does not direct, supervise, control, or operate any aircraft involved in Provider missions.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "The Provider serving the mission remains the Pilot in Command and bears all responsibilities associated with that role under applicable aviation regulations.",
          },
        ],
      },
    ],
  },
  {
    number: 20,
    title: "DISCLAIMER OF WARRANTIES",
    blocks: [
      {
        type: "paragraph",
        parts: [
          {
            text: 'The Platform is provided on an "AS IS" and "AS AVAILABLE" basis.',
          },
        ],
      },
      {
        type: "paragraph",
        parts: [{ text: "Remote Air Service makes no guarantee regarding:" }],
      },
      {
        type: "bullets",
        items: [
          "Platform availability",
          "Mission volume",
          "Earnings",
          "Business opportunities",
          "Project outcomes",
          "User conduct",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "To the fullest extent permitted by law, all warranties are disclaimed.",
          },
        ],
      },
      {
        type: "subheading",
        text: "SECTION 20A. MARKETPLACE AND TECHNOLOGY PLATFORM DISCLAIMER",
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Remote Air Service is a technology marketplace that facilitates connections between Clients and Providers.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [{ text: "Remote Air Service is not:" }],
      },
      {
        type: "bullets",
        items: [
          "An air carrier",
          "An aviation operator",
          "A drone operator",
          "A flight contractor",
          "A transportation provider",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "unless expressly identified in a separate written agreement.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [{ text: "Remote Air Service does not guarantee:" }],
      },
      {
        type: "bullets",
        items: [
          "Mission availability",
          "Provider availability",
          "Provider qualifications",
          "Mission outcomes",
          "Client conduct",
          "Provider conduct",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Remote Air Service's role is limited to facilitating marketplace transactions and related services.",
          },
        ],
      },
      {
        type: "subheading",
        text: "SECTION 20B. FAA, EASA, AND REGULATORY VERIFICATION RIGHTS",
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Remote Air Service reserves the right to verify, monitor, audit, or request documentation regarding a Provider's qualifications, certifications, licenses, insurance coverage, regulatory compliance, and operational authority at any time.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Failure to provide requested documentation within a reasonable period may result in:",
          },
        ],
      },
      {
        type: "bullets",
        items: [
          "Account suspension",
          "Mission restrictions",
          "Removal from the Platform",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Remote Air Service may report suspected regulatory violations to applicable governmental authorities when required by law or necessary to protect Platform integrity.",
          },
        ],
      },
      {
        type: "subheading",
        text: "SECTION 20C. INSURANCE VERIFICATION REQUIREMENTS",
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Remote Air Service may require Providers to maintain liability insurance and other aviation-related coverage as determined appropriate for Platform participation.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [{ text: "Insurance requirements may vary by:" }],
      },
      {
        type: "bullets",
        items: [
          "Mission type",
          "Equipment used",
          "Jurisdiction",
          "Client requirements",
          "Operational risk factors",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Failure to maintain required insurance may result in account restrictions or termination.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Verification of insurance by Remote Air Service does not create any guarantee regarding coverage, claims handling, or insurer solvency.",
          },
        ],
      },
      {
        type: "subheading",
        text: "SECTION 20D. MEDIA AND MARKETING LICENSE",
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Unless otherwise agreed in writing or restricted by applicable law, Providers and Clients grant Remote Air Service a limited, non-exclusive, worldwide, royalty-free license to display, reproduce, and use project-related photographs, videos, renderings, screenshots, testimonials, reviews, project descriptions, and related materials for:",
          },
        ],
      },
      {
        type: "bullets",
        items: [
          "Marketing",
          "Advertising",
          "Investor presentations",
          "Public relations",
          "Social media promotion",
          "Website content",
          "Business development purposes",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Users may request confidentiality restrictions in writing prior to project commencement.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Remote Air Service reserves the right to approve or deny confidentiality requests based on operational requirements and contractual obligations.",
          },
        ],
      },
      {
        type: "subheading",
        text: "SECTION 20E. CONFIDENTIALITY OF CLIENT INFORMATION",
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Providers agree to protect confidential, proprietary, and sensitive information received from Clients.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Unless authorized by the Client or required by law, Providers shall not disclose:",
          },
        ],
      },
      {
        type: "bullets",
        items: [
          "Trade secrets",
          "Proprietary business information",
          "Security-sensitive information",
          "Internal operational data",
          "Client contact databases",
          "Protected project materials",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Violation of confidentiality obligations may result in immediate account termination and legal action where appropriate.",
          },
        ],
      },
      {
        type: "subheading",
        text: "SECTION 20F. LIMITATION OF PLATFORM VETTING",
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "While Remote Air Service conducts screening and verification processes designed to promote safety and professionalism, no screening process can guarantee future conduct.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [{ text: "Users acknowledge that:" }],
      },
      {
        type: "bullets",
        items: [
          "Background screenings have limitations.",
          "Regulatory records may change.",
          "Insurance coverage may lapse.",
          "Certifications may expire.",
          "Human behavior cannot be predicted.",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Accordingly, Clients remain responsible for exercising reasonable business judgment when selecting Providers, and Providers remain responsible for evaluating Clients and mission opportunities.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Remote Air Service makes no guarantee regarding the future actions, qualifications, performance, or reliability of any Platform user.",
          },
        ],
      },
    ],
  },
  {
    number: 21,
    title: "LIMITATION OF LIABILITY",
    blocks: [
      {
        type: "paragraph",
        parts: [
          {
            text: "To the maximum extent permitted by law, Remote Air Service shall not be liable for:",
          },
        ],
      },
      {
        type: "bullets",
        items: [
          "Lost profits",
          "Lost revenue",
          "Business interruption",
          "Consequential damages",
          "Indirect damages",
          "Special damages",
          "Punitive damages",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "arising from use of the Platform.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Remote Air Service's maximum aggregate liability shall not exceed the total fees paid by the user to Remote Air Service during the twelve (12) months preceding the claim.",
          },
        ],
      },
    ],
  },
  {
    number: 22,
    title: "INDEMNIFICATION",
    blocks: [
      {
        type: "paragraph",
        parts: [
          {
            text: "Users agree to defend, indemnify, and hold harmless Remote Air Service, its officers, directors, employees, contractors, and affiliates from any claims, damages, liabilities, costs, and expenses arising from:",
          },
        ],
      },
      {
        type: "bullets",
        items: [
          "User conduct",
          "Regulatory violations",
          "Project performance",
          "Breach of these Terms",
          "Third-party claims",
        ],
      },
    ],
  },
  {
    number: 23,
    title: "ARBITRATION AGREEMENT",
    blocks: [
      {
        type: "paragraph",
        parts: [
          {
            text: "Any dispute arising out of or relating to these Terms, the Platform, or services provided through the Platform shall be resolved through binding arbitration.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [{ text: "Users waive the right to:" }],
      },
      {
        type: "bullets",
        items: ["Jury trials", "Class actions", "Representative actions"],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Arbitration shall be conducted under the applicable arbitration rules in effect at the time of filing.",
          },
        ],
      },
    ],
  },
  {
    number: 24,
    title: "GOVERNING LAW",
    blocks: [
      {
        type: "paragraph",
        parts: [
          {
            text: "These Terms shall be governed by and interpreted under the laws of the State of Texas, United States, without regard to conflict-of-law principles.",
          },
        ],
      },
    ],
  },
  {
    number: 25,
    title: "VENUE",
    blocks: [
      {
        type: "paragraph",
        parts: [
          {
            text: "If a dispute is determined by a court to be non-arbitrable, exclusive jurisdiction and venue shall lie in the state or federal courts located in Texas.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Users consent to such jurisdiction and venue.",
          },
        ],
      },
    ],
  },
  {
    number: 26,
    title: "FORCE MAJEURE",
    blocks: [
      {
        type: "paragraph",
        parts: [
          {
            text: "Remote Air Service shall not be liable for delays or failures resulting from circumstances beyond its reasonable control, including:",
          },
        ],
      },
      {
        type: "bullets",
        items: [
          "Weather",
          "Natural disasters",
          "Power outages",
          "Internet disruptions",
          "Government actions",
          "Aviation restrictions",
          "Labor disputes",
          "Cybersecurity incidents",
        ],
      },
    ],
  },
  {
    number: 27,
    title: "ACCOUNT TERMINATION",
    blocks: [
      {
        type: "paragraph",
        parts: [
          {
            text: "Remote Air Service may suspend or terminate accounts at any time when:",
          },
        ],
      },
      {
        type: "bullets",
        items: [
          "Terms are violated.",
          "Fraud is suspected.",
          "Platform security is threatened.",
          "Regulatory concerns arise.",
          "Business interests require account removal.",
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Termination decisions are made at Remote Air Service's sole discretion.",
          },
        ],
      },
      {
        type: "subheading",
        text: "SECTION 27A. MEMBERSHIP AND PROFILES",
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Grade time counts only while membership is active. If membership lapses, grade time stops and marketplace privileges pause. A cancelled profile keeps its grade for thirty (30) days and is then permanently deleted if not reactivated.",
          },
        ],
      },
    ],
  },
  {
    number: 28,
    title: "MODIFICATIONS TO TERMS",
    blocks: [
      {
        type: "paragraph",
        parts: [
          {
            text: "Remote Air Service may update these Terms periodically.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Updated Terms become effective upon posting to the Platform.",
          },
        ],
      },
      {
        type: "paragraph",
        parts: [
          {
            text: "Continued use of the Platform constitutes acceptance of revised Terms.",
          },
        ],
      },
    ],
  },
  {
    number: 29,
    title: "SEVERABILITY",
    blocks: [
      {
        type: "paragraph",
        parts: [
          {
            text: "If any provision of these Terms is found unenforceable, the remaining provisions shall remain in full force and effect.",
          },
        ],
      },
    ],
  },
  {
    number: 30,
    title: "ENTIRE AGREEMENT",
    blocks: [
      {
        type: "paragraph",
        parts: [
          {
            text: "These Terms, together with the Privacy Policy and any incorporated policies, constitute the entire agreement between users and Remote Air Service regarding Platform use.",
          },
        ],
      },
    ],
  },
];

export const TERMS_CONTACT = {
  company: "Remote Air Service",
  email: "Support@RemoteAirService.com",
  website: "RemoteAirService.com",
  address: "5900 Balcones Drive, Suite 100, Austin, Texas 78731",
};

export const TERMS_CLOSING =
  "By using Remote Air Service, you acknowledge that you have read, understood, and agree to these Terms and Conditions.";
