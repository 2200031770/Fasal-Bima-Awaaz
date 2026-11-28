/**
 * PMFBY facts and reporting guidance.
 * Every rule and number below must be verified on the official PMFBY website.
 */

export const PMFBY_RULES = {
  reportingWindowHours: {
    value: 72,
    fact: 'When hail, flooding, or a landslide damages an insured crop, the farmer must report it within 72 hours or the claim can be rejected.',
    note: 'Verify on the official PMFBY website',
  },
  requiredDetails: {
    items: [
      'Farmer name',
      'Survey or plot number of the insured plot',
      'Crop name',
      'Policy or application number',
      'Mobile number',
      'Bank details (bank name and account last 4 digits)',
    ],
    note: 'Verify on the official PMFBY website',
  },
  officialChannels: [
    {
      id: 'app',
      title: 'Crop Insurance App',
      detail: 'Report crop loss inside the official PMFBY Crop Insurance mobile app.',
      note: 'Verify on the official PMFBY website',
    },
    {
      id: 'helpline',
      title: 'Toll-free helpline: 14447',
      phone: '14447',
      detail: 'Call the PMFBY Krishi Rakshak toll-free number 14447.',
      note: 'Verify on the official PMFBY website',
    },
    {
      id: 'bank',
      title: 'Your insured bank branch',
      detail: 'Visit or inform the bank branch through which the crop loan or insurance was taken.',
      note: 'Verify on the official PMFBY website',
    },
    {
      id: 'agriculture-office',
      title: 'Local agriculture office',
      detail: 'Submit written or in-person intimation at your local agriculture or revenue office.',
      note: 'Verify on the official PMFBY website',
    },
  ],
  disclaimer: {
    text: 'This is a guide. It does not file your claim and is not an official insurance app.',
    note: 'Verify on the official PMFBY website',
  },
};

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
];
