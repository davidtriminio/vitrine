/** A themed occasion (graduations, Valentine's, Mother's Day…) that groups products. */
export interface EventSummary {
  id: string;
  name: string;
  slug: string;
  description: string;
  coverImageUrl: string | null;
  /** Also featured on the storefront home page. */
  showOnHome: boolean;
  /** Active products shown for this event. */
  productCount: number;
}
