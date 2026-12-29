export interface CatalogObject {
  id: string;
  title: string;
  category: string;
  description: string;
  /** Legacy social interests; independent from catalog classification. */
  tags: readonly string[];
  themes?: readonly string[];
  genres?: readonly string[];
  image: string;
  action: string;
  /** Optional verified metadata, not inferred from demo illustration or title. */
  formats?: readonly string[];
  price?: number;
  minimumAge?: number;
}

export interface CatalogProposal {
  id: string;
  title: string;
  category: string;
  description: string;
  genres?: readonly string[];
  /** Kept for previously saved proposals. */
  interests?: readonly string[];
  themes?: readonly string[];
  franchises?: readonly string[];
  submittedAt: string;
}
