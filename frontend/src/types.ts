export type UserRole = 'CUSTOMER' | 'MANAGER';

export interface User {
  id: string;
  username: string;
  full_name: string;
  email: string;
  role: UserRole;
  balance: number;
  created_at: number;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  user: User;
  token: string;
}

export interface Auction {
  id: string;
  title: string;
  description: string;
  category: string;
  start_price: number;
  current_price: number;
  highest_bidder: string;
  start_time: number;
  end_time: number;
  status: 'ACTIVE' | 'ENDED' | 'CANCELLED';
  shard_id: number;
  total_bids: number;
}

export interface Bid {
  id: string;
  auction_id: string;
  bidder: string;
  amount: number;
  timestamp: number;
  shard_id: number;
}

export interface TrendingAuction {
  auction_id: string;
  title: string;
  category: string;
  current_price: number;
  total_bids: number;
  unique_bidders: number;
  recent_bids_1h: number;
  price_growth_pct: number;
  trending_score: number;
  status: string;
}

export interface UserRecommendation {
  bidder: string;
  preferred_categories: string[];
  total_bids_placed: number;
  recommendations: Array<{
    auction_id: string;
    title: string;
    category: string;
    current_price: number;
    match_score: number;
  }>;
}

export interface FraudAlert {
  alert_type: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  auction_id: string;
  bidder: string;
  details: string;
  timestamp: number;
}

export interface WebSocketMessage {
  type: 'NEW_BID' | 'AUCTION_CREATED' | 'AUCTION_ENDED' | 'PONG';
  auction_id?: string;
  bidder?: string;
  amount?: number;
  timestamp?: number;
  current_price?: number;
  updated_auction?: Auction;
  auction?: Auction;
}
