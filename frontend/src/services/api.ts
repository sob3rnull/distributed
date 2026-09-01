import { Auction, Bid, TrendingAuction, UserRecommendation, FraudAlert, User, AuthResponse, UserRole } from '../types';

const API_BASE = '/api';

function authHeaders(): HeadersInit {
  const token = localStorage.getItem('nova_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function safeJsonParse(res: Response) {
  const text = await res.text();
  if (!text) {
    if (!res.ok) {
      throw new Error(`Server returned HTTP ${res.status}. Please check that backend services are running.`);
    }
    return {};
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(text || `Server returned HTTP ${res.status}`);
  }
}

export const api = {
  // Authentication
  async login(username_or_email: string, password: string): Promise<AuthResponse> {
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username_or_email, password }),
      });
      const data = await safeJsonParse(res);
      if (!res.ok) throw new Error(data.detail || data.message || 'Invalid username or password.');
      localStorage.setItem('nova_token', data.token);
      localStorage.setItem('nova_user', JSON.stringify(data.user));
      return data;
    } catch (err: any) {
      if (err.message?.includes('Failed to fetch') || err.message?.includes('NetworkError')) {
        throw new Error('Cannot connect to FastAPI Gateway on port 8000. Ensure start_all.bat is running.');
      }
      throw err;
    }
  },

  async register(data: {
    username: string;
    full_name: string;
    email: string;
    password: string;
    role: UserRole;
  }): Promise<AuthResponse> {
    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await safeJsonParse(res);
      if (!res.ok) throw new Error(result.detail || result.message || 'Registration failed.');
      localStorage.setItem('nova_token', result.token);
      localStorage.setItem('nova_user', JSON.stringify(result.user));
      return result;
    } catch (err: any) {
      if (err.message?.includes('Failed to fetch') || err.message?.includes('NetworkError')) {
        throw new Error('Cannot connect to FastAPI Gateway on port 8000. Ensure start_all.bat is running.');
      }
      throw err;
    }
  },

  async listUsers(): Promise<{ total: number; users: User[] }> {
    try {
      const res = await fetch(`${API_BASE}/auth/users`);
      if (!res.ok) return { total: 0, users: [] };
      return await safeJsonParse(res);
    } catch {
      return { total: 0, users: [] };
    }
  },

  getSavedUser(): User | null {
    try {
      const u = localStorage.getItem('nova_user');
      return u ? JSON.parse(u) : null;
    } catch {
      return null;
    }
  },

  logout() {
    localStorage.removeItem('nova_token');
    localStorage.removeItem('nova_user');
  },

  // Auctions
  async listAuctions(status?: string): Promise<Auction[]> {
    try {
      const url = status ? `${API_BASE}/auctions?status=${status}` : `${API_BASE}/auctions`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch auctions');
      const data = await safeJsonParse(res);
      return data.auctions || [];
    } catch (err) {
      console.warn('listAuctions error:', err);
      return [];
    }
  },

  async getAuction(id: string): Promise<Auction> {
    const res = await fetch(`${API_BASE}/auctions/${id}`);
    if (!res.ok) throw new Error('Failed to fetch auction details');
    return await safeJsonParse(res);
  },

  async createAuction(data: {
    title: string;
    description: string;
    category: string;
    start_price: number;
    duration_seconds: number;
    shard_id?: number;
  }): Promise<Auction> {
    const res = await fetch(`${API_BASE}/auctions`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(data),
    });
    const result = await safeJsonParse(res);
    if (!res.ok) {
      throw new Error(result.detail || 'Failed to create auction');
    }
    return result;
  },

  async placeBid(auctionId: string, bidder: string, amount: number) {
    const res = await fetch(`${API_BASE}/auctions/${auctionId}/bid`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ amount }),
    });
    const data = await safeJsonParse(res);
    if (!res.ok) {
      throw new Error(data.detail || data.message || 'Bid rejected');
    }
    return data;
  },

  async listBids(auctionId: string): Promise<Bid[]> {
    const res = await fetch(`${API_BASE}/auctions/${auctionId}/bids`);
    if (!res.ok) throw new Error('Failed to fetch bids');
    const data = await safeJsonParse(res);
    return data.bids || [];
  },

  // PySpark Analytics
  async getTrending(): Promise<TrendingAuction[]> {
    try {
      const res = await fetch(`${API_BASE}/analytics/trending`);
      if (!res.ok) return [];
      const data = await safeJsonParse(res);
      return data.trending_auctions || [];
    } catch {
      return [];
    }
  },

  async getRecommendations(bidder: string): Promise<UserRecommendation | null> {
    try {
      const res = await fetch(`${API_BASE}/analytics/recommendations/${encodeURIComponent(bidder)}`);
      if (!res.ok) return null;
      return await safeJsonParse(res);
    } catch {
      return null;
    }
  },

  async getFraudAlerts(): Promise<FraudAlert[]> {
    try {
      const res = await fetch(`${API_BASE}/analytics/fraud-alerts`);
      if (!res.ok) return [];
      const data = await safeJsonParse(res);
      return data.alerts || [];
    } catch {
      return [];
    }
  },

  async triggerAnalytics(): Promise<{ status: string; message: string }> {
    const res = await fetch(`${API_BASE}/analytics/trigger`, { method: 'POST' });
    return await safeJsonParse(res);
  },

  async getHealth() {
    try {
      const res = await fetch(`${API_BASE}/health`);
      return res.ok ? await safeJsonParse(res) : { status: 'offline' };
    } catch {
      return { status: 'offline' };
    }
  }
};
