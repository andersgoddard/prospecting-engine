export type ProspectRow = {
  id: number;
  propalt_property_id: string | null;
  brand_id: number | null;
  contact_type: string | null;
  contact_code: string | null;
  property_code: string | null;
  branch: string | null;
  type: string | null;
  status: string | null;
  reapit_address: string | null;
  propalt_address: string | null;
  postcode: string | null;
  district: string | null;
  registered: string | null;
  name: string | null;
  brand_name: string | null;
  recent_reduced_price: number | null;
  first_listed_price: number | null;
  listed_date: string | null;
  event_date: string | null;
  listing_status: string | null;
  last_sold_date: string | null;
  similarity: number | null;
  price: number | null;
};

export type PropertyGroup = ProspectRow & { match_count: number };
