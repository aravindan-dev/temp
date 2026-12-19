export interface FoodItem {
  id: string;
  name: string;
  description: string;
  longDescription?: string;
  price: number;
  category: string;
  image: string;
  isVeg: boolean;
  isPopular?: boolean;
  stock?: number;
  stallId?: string;
  stallName?: string;
  rating?: number;
  ratingCount?: number;
  parcellable?: boolean;
}

export interface Category {
  id: string;
  name: string;
  emoji: string;
  image: string;
  color: string;
  description?: string;
}

export interface CartItem extends FoodItem {
  quantity: number;
  stallId?: string;
  stallName?: string;
  isParcel?: boolean;
}

export interface User {
  id: number;
  mobileNumber: string;
  name: string;
  isLoggedIn: boolean;
  isSuspended: boolean;
  ritzTokenBalance: number;
  membership?: string;
  email?: string;
  collegeId?: string;
}

export interface ProfileChangeRequest {
  id: number;
  userId: number;
  userMembership?: string;
  currentName?: string;
  currentMobileNumber?: string;
  currentEmail?: string;
  currentCollegeId?: string;
  requestedName: string;
  requestedMobileNumber: string;
  requestedEmail: string;
  requestedCollegeId?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  adminNote?: string;
  createdAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface Stall {
  id: string;
  name: string;
  description: string;
  imageData: string;
  active: boolean;
  temporarilyClosed: boolean;
  products?: FoodItem[];
}
