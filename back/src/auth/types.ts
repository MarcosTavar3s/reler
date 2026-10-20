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
