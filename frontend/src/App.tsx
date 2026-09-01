import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar';
import { SystemHealthBadge } from './components/SystemHealthBadge';
import { AuctionList } from './components/AuctionList';
import { AuctionDetailModal } from './components/AuctionDetailModal';
import { CreateAuctionModal } from './components/CreateAuctionModal';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { ArchitectureView } from './components/ArchitectureView';
import { AuthModal } from './components/AuthModal';
import { LoginPage } from './components/LoginPage';
import { Auction, WebSocketMessage, User } from './types';
import { api } from './services/api';
import { globalWsClient } from './services/websocket';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'auctions' | 'analytics' | 'architecture'>('auctions');
  
  // Current user state (starts with saved user or null to show login page first)
  const [currentUser, setCurrentUser] = useState<User | null>(() => api.getSavedUser());
  const [isGuest, setIsGuest] = useState<boolean>(false);

  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [selectedAuction, setSelectedAuction] = useState<Auction | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState<boolean>(true);

  // Fetch all auctions
  const loadAuctions = useCallback(async () => {
    try {
      const data = await api.listAuctions();
      setAuctions(data);
    } catch (err) {
      console.error('Failed to load auctions:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAuctions();

    // Connect to global WebSocket feed
    globalWsClient.connect();

    const unsubscribe = globalWsClient.subscribe((msg: WebSocketMessage) => {
      if (msg.type === 'NEW_BID' && msg.updated_auction) {
        setAuctions((prev) =>
          prev.map((a) => (a.id === msg.updated_auction?.id ? msg.updated_auction : a))
        );
      } else if (msg.type === 'AUCTION_CREATED' && msg.auction) {
        setAuctions((prev) => [msg.auction!, ...prev]);
      }
    });

    return () => {
      unsubscribe();
      globalWsClient.disconnect();
    };
  }, [loadAuctions]);

  const handleOpenAuth = (mode: 'login' | 'register') => {
    setAuthMode(mode);
    setIsAuthOpen(true);
  };

  const handleLogout = () => {
    api.logout();
    setCurrentUser(null);
    setIsGuest(false);
  };

  const handlePlaceQuickBid = async (auctionId: string, amount: number) => {
    if (!currentUser) {
      handleOpenAuth('login');
      return;
    }
    const res = await api.placeBid(auctionId, currentUser.username, amount);
    if (res.updated_auction) {
      setAuctions((prev) =>
        prev.map((a) => (a.id === res.updated_auction.id ? res.updated_auction : a))
      );
    }
  };

  const handleAuctionUpdated = (updated: Auction) => {
    setAuctions((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
    if (selectedAuction && selectedAuction.id === updated.id) {
      setSelectedAuction(updated);
    }
  };

  const handleOpenRoomById = async (auctionId: string) => {
    try {
      const auction = await api.getAuction(auctionId);
      if (auction) {
        setSelectedAuction(auction);
      }
    } catch (err) {
      console.error('Could not find auction:', err);
    }
  };

  const handleCreateSampleData = async () => {
    setLoading(true);
    const day_ms = 86400 * 1000;
    const samples = [
      {
        title: 'Rolex Daytona 116500LN (Panda Dial)',
        description: 'Iconic stainless steel chronograph with black Cerachrom bezel and white dial.',
        category: 'Watches & Luxury',
        start_price: 18500.0,
        duration_seconds: 259200, // 3 days
        shard_id: 1
      },
      {
        title: 'Apple Vision Pro (1TB Developer Edition)',
        description: 'Spatial computer with M2 + R1 dual chip architecture, pristine condition with travel case.',
        category: 'Electronics',
        start_price: 3200.0,
        duration_seconds: 172800, // 2 days
        shard_id: 2
      },
      {
        title: 'Cyberpunk Neon Cyber-Katana Replica',
        description: 'Full-scale LED illumination Damascus steel forged collector masterpiece.',
        category: 'Art & Collectibles',
        start_price: 450.0,
        duration_seconds: 432000, // 5 days
        shard_id: 1
      },
      {
        title: 'Custom Liquid-Cooled RTX 4090 Gaming Rig',
        description: 'Intel Core i9-14900KS, 64GB DDR5 7200MHz, Custom Hardline Loop, 4TB NVMe.',
        category: 'Gaming & Tech',
        start_price: 4200.0,
        duration_seconds: 86400, // 1 day
        shard_id: 2
      },
      {
        title: '1967 Shelby GT500 Eleanor Diecast 1:18',
        description: 'Numbered limited run serialized diecast model in gunmetal grey with certificate.',
        category: 'Automotive',
        start_price: 280.0,
        duration_seconds: 345600, // 4 days
        shard_id: 1
      }
    ];

    try {
      for (const item of samples) {
        const created = await api.createAuction(item);
        await api.placeBid(created.id, 'bob_trader', item.start_price + 50);
        await api.placeBid(created.id, 'charlie_sniper', item.start_price + 150);
      }
      await api.triggerAnalytics();
      await loadAuctions();
    } catch (err) {
      console.error('Error creating sample data:', err);
    } finally {
      setLoading(false);
    }
  };

  // If user is not logged in and didn't choose guest exploration, show full-screen Login Page first
  if (!currentUser && !isGuest) {
    return (
      <LoginPage
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          loadAuctions();
        }}
        onContinueAsGuest={() => {
          setIsGuest(true);
          loadAuctions();
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#070a14] text-slate-100 selection:bg-indigo-500 selection:text-white">
      {/* Navigation Bar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentUser={currentUser}
        onOpenAuth={handleOpenAuth}
        onLogout={handleLogout}
        onOpenCreate={() => setIsCreateOpen(true)}
      />

      {/* Cluster Health Bar */}
      <SystemHealthBadge />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'auctions' && (
          <AuctionList
            auctions={auctions}
            currentUser={currentUser}
            onOpenAuth={handleOpenAuth}
            onPlaceQuickBid={handlePlaceQuickBid}
            onOpenRoom={(a) => setSelectedAuction(a)}
            onRefresh={loadAuctions}
            onCreateSampleData={handleCreateSampleData}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsDashboard
            currentUser={currentUser}
            onOpenRoomById={handleOpenRoomById}
          />
        )}

        {activeTab === 'architecture' && <ArchitectureView />}
      </main>

      {/* Live Bidding Room Modal */}
      {selectedAuction && (
        <AuctionDetailModal
          auction={selectedAuction}
          currentUser={currentUser}
          onOpenAuth={handleOpenAuth}
          onClose={() => setSelectedAuction(null)}
          onAuctionUpdated={handleAuctionUpdated}
        />
      )}

      {/* Create Auction Modal */}
      {isCreateOpen && (
        <CreateAuctionModal
          currentUser={currentUser}
          onOpenAuth={handleOpenAuth}
          onClose={() => setIsCreateOpen(false)}
          onAuctionCreated={(newAuction) => {
            setAuctions((prev) => [newAuction, ...prev]);
            setSelectedAuction(newAuction);
          }}
        />
      )}

      {/* Login & Sign Up Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        initialMode={authMode}
        onClose={() => setIsAuthOpen(false)}
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          loadAuctions();
        }}
      />

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950/80 py-6 text-center text-xs text-slate-500 font-mono">
        NovaAuction Distributed System • React • FastAPI • MongoDB • gRPC HTTP/2 • PySpark • Docker
      </footer>
    </div>
  );
};

export default App;
