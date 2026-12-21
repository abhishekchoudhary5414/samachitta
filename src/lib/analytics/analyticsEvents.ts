export type AnalyticsItem = {
  item_id: string;
  item_name?: string;
  item_category?: string;
  price?: number;
  quantity?: number;
};

export type AnalyticsEventMap = {
  page_view: { page_path: string; page_title?: string };
  view_item_list: { item_list_id: string; item_list_name?: string; items: AnalyticsItem[] };
  select_item: { item_list_id?: string; item_list_name?: string; items: AnalyticsItem[] };
  view_item: { currency: string; value: number; items: AnalyticsItem[] };
  begin_checkout: { currency: string; value: number; items: AnalyticsItem[] };
  purchase: { transaction_id: string; currency: string; value: number; items: AnalyticsItem[] };
  sign_up: { method?: string };
  login: { method?: string };
  generate_lead: { lead_type: "contact" | "session" | "newsletter" };
  book_session: { session_type_id?: string };
  resource_download: { resource_id: string; resource_type?: string };
  course_enrollment: { course_id: string; course_slug: string; order_id?: string };
  course_category_view: { category_slug: string; category_name?: string };
  city_landing_page_view: { category_slug: string; country_slug: string; state_slug: string; city_slug: string };
  search_intent_page_view: { category_slug: string; intent_slug: string };
  contact_form_submit: { form_type: "contact" };
  video_engagement: { video_title: string; video_provider?: string; engagement_action: "start" | "progress" | "complete" };
};

export type AnalyticsEventName = keyof AnalyticsEventMap;
export type AnalyticsEventPayload<T extends AnalyticsEventName> = AnalyticsEventMap[T];
