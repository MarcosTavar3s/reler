export interface AuthenticatedUser {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string | null;
  photoURL: string | null;
}

export interface UserProfile extends AuthenticatedUser {
  credits: number;
  reputation?: number;
  completedSwaps?: number;
  preferredLocation?: string;
  role?: string;
  bio?: string;
  phone?: string;
  favoriteGenres?: string[];
}
