export interface AuthenticatedUser {
  disabled?: boolean;
  admin?: boolean;
  moderator?: boolean;
  uid: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string | null;
  photoURL: string | null;
}

export interface UserProfile extends AuthenticatedUser {
  credits: number;
  heldCredits?: number;
  completedDonations?: number;
  reputation?: number;
  ratingCount?: number;
  completedSwaps?: number;
  preferredLocation?: string;
  role?: string;
  bio?: string;
  phone?: string;
  favoriteGenres?: string[];
}

export interface PublicUserSummary {
  uid: string;
  displayName: string | null;
  photoURL: string | null;
  reputation: number;
  ratingCount: number;
  completedSwaps: number;
  completedDonations?: number;
  preferredLocation: string;
  role: string;
  bio: string;
  favoriteGenres: string[];
}

export interface PublicReviewSummary {
  id: string;
  swapId: string;
  reviewerId: string;
  targetId: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface PublicUserProfileResponse {
  user: PublicUserSummary;
  reviews: PublicReviewSummary[];
}

export interface UserProfileRepository {
  ensureProfile(user: AuthenticatedUser): Promise<UserProfile>;
  updateProfile?(uid: string, data: Partial<UserProfile>): Promise<UserProfile>;
  getById?(uid: string): Promise<PublicUserSummary | null>;
  getPublicProfileWithReviews?(uid: string): Promise<PublicUserProfileResponse | null>;
  deleteOwnAccount?(uid: string): Promise<void>;
}
