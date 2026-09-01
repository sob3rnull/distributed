import React, { useState, useMemo } from 'react';
import { Search, Filter, Sparkles, RefreshCw } from 'lucide-react';
import { Auction, User } from '../types';
import { AuctionCard } from './AuctionCard';

interface AuctionListProps {
  auctions: Auction[];
  currentUser: User | null;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onPlaceQuickBid: (auctionId: string, amount: number) => Promise<void>;
  onOpenRoom: (auction: Auction) => void;
  onRefresh: () => void;
  onCreateSampleData: () => void;
}

const CATEGORIES = [
  'All',
  'Watches & Luxury',
  'Electronics',
  'Art & Collectibles',
  'Gaming & Tech',
  'Automotive'
];

export const AuctionList: React.FC<AuctionListProps> = ({
  auctions,
  currentUser,
  onOpenAuth,
  onPlaceQuickBid,
  onOpenRoom,
  onRefresh,
  onCreateSampleData,
}) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'ENDED'>('ACTIVE');

  const filteredAuctions = useMemo(() => {
    return auctions.filter((a) => {
      const matchesSearch =
        a.title.toLowerCase().includes(search.toLowerCase()) ||
        a.description.toLowerCase().includes(search.toLowerCase());
      const matchesCategory =
        selectedCategory === 'All' || a.category === selectedCategory;
      const matchesStatus =
        statusFilter === 'ALL' || a.status === statusFilter;
      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [auctions, search, selectedCategory, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Top Bar: Controls, Category Pills, Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search items, titles, or keywords..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-900/80 border border-slate-800 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>

        {/* Status Filters & Refresh */}
        <div className="flex items-center gap-2">
          <div className="flex items-center p-1 bg-slate-900/80 rounded-xl border border-slate-800 text-xs">
            <button
              onClick={() => setStatusFilter('ACTIVE')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                statusFilter === 'ACTIVE'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Active ({auctions.filter((a) => a.status === 'ACTIVE').length})
            </button>
            <button
              onClick={() => setStatusFilter('ENDED')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                statusFilter === 'ENDED'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Ended ({auctions.filter((a) => a.status === 'ENDED').length})
            </button>
            <button
              onClick={() => setStatusFilter('ALL')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                statusFilter === 'ALL'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All ({auctions.length})
            </button>
          </div>

          <button
            onClick={onRefresh}
            title="Refresh list"
            className="p-2 rounded-xl bg-slate-900/80 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${
              selectedCategory === cat
                ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-md shadow-indigo-500/20'
                : 'bg-slate-900/60 text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-slate-800'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Auction Cards Grid */}
      {filteredAuctions.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAuctions.map((auction) => (
            <AuctionCard
              key={auction.id}
              auction={auction}
              currentUser={currentUser}
              onOpenAuth={onOpenAuth}
              onPlaceQuickBid={onPlaceQuickBid}
              onOpenRoom={onOpenRoom}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl glass-card p-12 text-center flex flex-col items-center justify-center max-w-lg mx-auto">
          <div className="h-16 w-16 rounded-2xl bg-indigo-500/10 flex items-center justify-center mb-4 border border-indigo-500/20">
            <Sparkles className="w-8 h-8 text-indigo-400" />
          </div>
          <h3 className="text-lg font-bold text-slate-100 mb-2">No auctions found</h3>
          <p className="text-xs text-slate-400 mb-6 max-w-sm">
            There are currently no auctions matching your filter criteria. You can create a new auction or load demo auctions across shards.
          </p>
          <button
            onClick={onCreateSampleData}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white text-sm font-semibold shadow-lg shadow-indigo-500/25 transition-all"
          >
            Generate Demo Auctions
          </button>
        </div>
      )}
    </div>
  );
};
