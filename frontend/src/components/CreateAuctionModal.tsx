import React, { useState } from 'react';
import { X, Plus, Sparkles, Layers, Shield, AlertCircle, ArrowRight } from 'lucide-react';
import { api } from '../services/api';
import { Auction, User } from '../types';

interface CreateAuctionModalProps {
  currentUser: User | null;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onClose: () => void;
  onAuctionCreated: (auction: Auction) => void;
}

const CATEGORIES = [
  'Watches & Luxury',
  'Electronics',
  'Art & Collectibles',
  'Gaming & Tech',
  'Automotive'
];

export const CreateAuctionModal: React.FC<CreateAuctionModalProps> = ({
  currentUser,
  onOpenAuth,
  onClose,
  onAuctionCreated,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [startPrice, setStartPrice] = useState<number>(100);
  const [durationSeconds, setDurationSeconds] = useState<number>(300);
  const [shardId, setShardId] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isManager = currentUser?.role === 'MANAGER';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onOpenAuth('login');
      return;
    }
    if (!isManager) {
      setError('Only Manager accounts can publish auctions.');
      return;
    }
    if (!title.trim() || startPrice <= 0) {
      setError('Please provide a valid title and starting price.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const created = await api.createAuction({
        title: title.trim(),
        description: description.trim(),
        category,
        start_price: startPrice,
        duration_seconds: durationSeconds,
        shard_id: shardId > 0 ? shardId : undefined,
      });

      onAuctionCreated(created);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to create auction');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-lg glass-card rounded-3xl overflow-hidden border border-slate-700/80 shadow-2xl">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center">
              <Shield className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Create New Auction</h2>
              <p className="text-xs text-slate-400">Deploy item to distributed gRPC shards</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Manager Authorization Notice if Customer */}
        {!isManager && (
          <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-between gap-3 text-xs text-amber-300">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-amber-400" />
              <span>
                {currentUser
                  ? 'You are currently logged in as a Customer. Managers have official auction publishing rights.'
                  : 'You must be signed in as a Manager to publish auctions.'}
              </span>
            </div>
            <button
              onClick={() => onOpenAuth('login')}
              className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 font-bold whitespace-nowrap text-[11px]"
            >
              Manager Login
            </button>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs">
              {error}
            </div>
          )}

          {/* Title */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Auction Title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. 2024 Apple MacBook Pro M3 Max"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Category & Shard Allocation */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Target gRPC Shard
              </label>
              <select
                value={shardId}
                onChange={(e) => setShardId(parseInt(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                <option value={0}>Auto Partition (Hash)</option>
                <option value={1}>Shard 1 (Port 50051)</option>
                <option value={2}>Shard 2 (Port 50052)</option>
              </select>
            </div>
          </div>

          {/* Start Price & Duration */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Starting Price ($) *
              </label>
              <input
                type="number"
                min="1"
                step="0.01"
                required
                value={startPrice}
                onChange={(e) => setStartPrice(parseFloat(e.target.value) || 0)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white font-mono focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Auction Duration
              </label>
              <select
                value={durationSeconds}
                onChange={(e) => setDurationSeconds(parseInt(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                <option value={60}>1 Minute (Fast Test)</option>
                <option value={300}>5 Minutes</option>
                <option value={600}>10 Minutes</option>
                <option value={3600}>1 Hour</option>
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Description
            </label>
            <textarea
              rows={3}
              placeholder="Provide condition, specifications, and shipping details..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500 resize-none"
            />
          </div>

          {/* Submit */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={loading || !isManager}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-500 via-indigo-600 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-bold text-sm shadow-lg shadow-purple-500/25 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>{loading ? 'Publishing to Distributed Shards...' : 'Publish Auction to gRPC Shards'}</span>
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
