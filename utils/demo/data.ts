import type { ProspectRow, PropertyGroup } from "../prospect-types";

function dateDaysAgo(daysAgo: number): string {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date.toISOString().slice(0, 10);
}

function dateLastWeek(dayOffset: number): string {
  const date = new Date();
  const daysSinceMonday = date.getDay() === 0 ? 6 : date.getDay() - 1;
  date.setDate(date.getDate() - daysSinceMonday - 7 + dayOffset);
  return date.toISOString().slice(0, 10);
}

export const DEMO_USER = {
  id: "demo-user-1",
  email: "demo@prospecting.local",
};

const demoProspects: ProspectRow[] = [
  {
    id: 1001,
    propalt_property_id: "DEMO-1001",
    brand_id: 1,
    contact_type: "Owner",
    contact_code: "DEMO-CONTACT-1",
    property_code: "PROP-1001",
    branch: "Islington",
    type: "Sales Property",
    status: "Active",
    reapit_address: "14 Example Street, Islington, London",
    propalt_address: "14 Example Street, Islington, London",
    postcode: "N1 7AA",
    district: "Islington",
    registered: "2024-06-12",
    name: "Alex Morgan",
    brand_name: "Lomond Islington",
    recent_reduced_price: 625000,
    first_listed_price: 650000,
    listed_date: dateDaysAgo(12),
    event_date: dateLastWeek(0),
    listing_status: "Sale Reduced",
    last_sold_date: "2018-08-20",
    similarity: 0.96,
    price: 625000,
  },
  {
    id: 1002,
    propalt_property_id: "DEMO-1001",
    brand_id: 1,
    contact_type: "Owner",
    contact_code: "DEMO-CONTACT-2",
    property_code: "PROP-1001",
    branch: "Islington",
    type: "Sales Property",
    status: "Active",
    reapit_address: "14 Example Street, Islington, London",
    propalt_address: "14 Example Street, Islington, London",
    postcode: "N1 7AA",
    district: "Islington",
    registered: "2024-06-12",
    name: "Jamie Morgan",
    brand_name: "Lomond Islington",
    recent_reduced_price: 625000,
    first_listed_price: 650000,
    listed_date: dateDaysAgo(12),
    event_date: dateLastWeek(0),
    listing_status: "Sale Reduced",
    last_sold_date: "2018-08-20",
    similarity: 0.91,
    price: 625000,
  },
  {
    id: 1003,
    propalt_property_id: "DEMO-1002",
    brand_id: 1,
    contact_type: "Landlord",
    contact_code: "DEMO-CONTACT-3",
    property_code: "PROP-1002",
    branch: "Highbury",
    type: "Lettings Property",
    status: "Active",
    reapit_address: "28 Sample Road, Highbury, London",
    propalt_address: "28 Sample Road, Highbury, London",
    postcode: "N5 2AB",
    district: "Highbury",
    registered: "2023-10-04",
    name: "Taylor Reed",
    brand_name: "Lomond Highbury",
    recent_reduced_price: null,
    first_listed_price: 2400,
    listed_date: dateDaysAgo(9),
    event_date: dateLastWeek(1),
    listing_status: "Rent Listed",
    last_sold_date: "2020-05-11",
    similarity: 0.88,
    price: 2400,
  },
  {
    id: 1004,
    propalt_property_id: "DEMO-1003",
    brand_id: 1,
    contact_type: "Owner",
    contact_code: "DEMO-CONTACT-4",
    property_code: "PROP-1003",
    branch: "Canonbury",
    type: "Sales Property",
    status: "Active",
    reapit_address: "6 Demo Gardens, Canonbury, London",
    propalt_address: "6 Demo Gardens, Canonbury, London",
    postcode: "N1 2XZ",
    district: "Canonbury",
    registered: "2022-04-15",
    name: "Jordan Ellis",
    brand_name: "Lomond Canonbury",
    recent_reduced_price: null,
    first_listed_price: 875000,
    listed_date: dateDaysAgo(14),
    event_date: dateLastWeek(2),
    listing_status: "Sale Listed",
    last_sold_date: "2016-09-30",
    similarity: 0.82,
    price: 875000,
  },
  {
    id: 1005,
    propalt_property_id: "DEMO-1004",
    brand_id: 1,
    contact_type: "Applicant",
    contact_code: "DEMO-CONTACT-5",
    property_code: "PROP-1004",
    branch: "Finsbury Park",
    type: "Sales Applicant",
    status: "Active",
    reapit_address: "52 Fictional Avenue, Finsbury Park, London",
    propalt_address: "52 Fictional Avenue, Finsbury Park, London",
    postcode: "N4 3YY",
    district: "Finsbury Park",
    registered: "2024-12-19",
    name: "Casey Patel",
    brand_name: "Lomond Finsbury Park",
    recent_reduced_price: null,
    first_listed_price: 540000,
    listed_date: dateDaysAgo(10),
    event_date: dateLastWeek(3),
    listing_status: "Sale Listed",
    last_sold_date: "2019-01-08",
    similarity: 0.76,
    price: 540000,
  },
];

export const DEMO_PROPERTY_GROUPS: PropertyGroup[] = [
  { ...demoProspects[0], match_count: 2 },
  { ...demoProspects[2], match_count: 1 },
  { ...demoProspects[3], match_count: 1 },
  { ...demoProspects[4], match_count: 1 },
];

export function getDemoMatches(propertyId: string): ProspectRow[] {
  return demoProspects.filter((row) => row.propalt_property_id === propertyId);
}

export const DEMO_OUTCOMES = [
  {
    id: "demo-outcome-1",
    propalt_property_id: "DEMO-2001",
    reason: "Lead Converted",
    address: "9 Placeholder Mews, Islington, London",
    created_at: "2025-02-14T10:00:00.000Z",
    source: "converted" as const,
    lead_status: "Valued",
    valuation_date: "2025-02-10",
    instruction_date: null,
    move_in_date: null,
    fee_type: "percent",
    fee_value: 1.25,
    monthly_rental: null,
  },
  {
    id: "demo-outcome-2",
    propalt_property_id: "DEMO-2002",
    reason: "Don't Want",
    address: "3 Sample Close, Highbury, London",
    created_at: "2025-02-12T10:00:00.000Z",
    source: "excluded" as const,
    lead_status: null,
    valuation_date: null,
    instruction_date: null,
    move_in_date: null,
    fee_type: null,
    fee_value: null,
    monthly_rental: null,
  },
];

export const DEMO_USERS = [
  {
    user_id: DEMO_USER.id,
    email: DEMO_USER.email,
    is_admin: true,
    postcode_areas: ["N1", "N4", "N5"],
    last_sign_in_at: new Date().toISOString(),
  },
  {
    user_id: "demo-user-2",
    email: "sam.taylor@prospecting.local",
    is_admin: false,
    postcode_areas: ["N1", "N5"],
    last_sign_in_at: "2025-02-13T09:30:00.000Z",
  },
];

export const DEMO_USER_STATS = DEMO_USERS.map((user, index) => ({
  ...user,
  views_total: index === 0 ? 24 : 11,
  views_30d: index === 0 ? 12 : 7,
  important_count: index === 0 ? 5 : 2,
}));

export const DEMO_UNCLICKED_PROPERTIES = DEMO_PROPERTY_GROUPS.slice(1).map((row) => ({
  propalt_property_id: row.propalt_property_id ?? "",
  propalt_address: row.propalt_address,
  postcode: row.postcode,
  brand_name: row.brand_name,
  event_date: row.event_date,
  price: row.price,
}));

export const DEMO_LEGACY_PROPERTY = {
  property_id: "DEMO-1001",
  address: "14 Example Street, Islington, London",
  property_type: "Terraced house",
  num_beds: 3,
  last_seen_price: 625000,
  status: "in progress",
  assigned_to: DEMO_USER.id,
  assigned_to_name: "Demo User",
  notes: "Sample record. Changes on this page are not saved to a database.",
  uprn: "000000000001",
  updated_at: "2025-03-01T10:00:00.000Z",
};

export const DEMO_LEGACY_LISTINGS = [
  {
    listing_id: "DEMO-LISTING-1",
    property_id: "DEMO-1001",
    event_date: "2025-03-01T10:00:00.000Z",
    listed_date: "2025-02-14",
    price: 625000,
    brand_name: "Lomond Islington",
    first_listed_price: 650000,
    recent_reduced_price: 625000,
    letting_type: null,
    listing_status: "Sale Reduced",
  },
  {
    listing_id: "DEMO-LISTING-2",
    property_id: "DEMO-1001",
    event_date: "2025-02-14T10:00:00.000Z",
    listed_date: "2025-02-14",
    price: 650000,
    brand_name: "Lomond Islington",
    first_listed_price: 650000,
    recent_reduced_price: null,
    letting_type: null,
    listing_status: "Sale Listed",
  },
];
