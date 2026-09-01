import React, { useState, useEffect } from 'react';
import { Clock, Tag, Flame, User as UserIcon, ArrowUpRight, Zap, Shield } from 'lucide-react';
import { Auction, User } from '../types';

interface AuctionCardProps {
  auction: Auction;
  currentUser: User | null;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onPlaceQuickBid: (auctionId: string, amount: number) => Promise<void>;
  onOpenRoom: (auction: Auction) => void;
}

export const AuctionCard: React.FC<AuctionCardProps> = ({
  auction,
  currentUser,
  onOpenAuth,
  onPlaceQuickBid,
  onOpenRoom,
}) => {
  const [timeLeft, setTimeLeft] = useState<string>('');
  const [isEnded, setIsEnded] = useState<boolean>(auction.status === 'ENDED');
  const [biddingLoading, setBiddingLoading] = useState<boolean>(false);

  useEffect(() => {
    const updateCountdown = () => {
      const now = Date.now();
      const diff = auction.end_time - now;

      if (diff <= 0 || auction.status === 'ENDED') {
        setTimeLeft('ENDED');
        setIsEnded(true);
      } else {
        const totalSeconds = Math.floor(diff / 1000);
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        setTimeLeft(`${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
        setIsEnded(false);
      }
    };

    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);
    return () => clearInterval(timer);
  }, [auction.end_time, auction.status]);

  const handleQuickBid = async (e: React.MouseEvent, increment: number) => {
    e.stopPropagation();
    if (!currentUser) {
      onOpenAuth('login');
      return;
    }
    if (isEnded || biddingLoading) return;
    setBiddingLoading(true);
    try {
      const newAmount = Math.round((auction.current_price + increment) * 100) / 100;
      await onPlaceQuickBid(auction.id, newAmount);
    } catch (err: any) {
      alert(err.message || 'Bid failed');
    } finally {
      setBiddingLoading(false);
    }
  };

  const isLeading = currentUser && auction.highest_bidder === currentUser.username;

  return (
    <div
      onClick={() => onOpenRoom(auction)}
      className="group relative rounded-2xl glass-card glass-card-hover p-5 cursor-pointer flex flex-col justify-between overflow-hidden"
    >
      {/* Top Background Glow */}
      <div className="absolute -top-24 -right-24 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl group-hover:bg-indigo-500/20 transition-all pointer-events-none" />

      <div>
        {/* Badges Bar */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700/60">
            {auction.category || 'General'}
          </span>

          <div className="flex items-center gap-1.5">
            {/* Shard Indicator */}
            <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-pink-500/10 text-pink-400 border border-pink-500/20">
              Shard {auction.shard_id}
            </span>

            {/* Countdown Badge */}
            <span
              className={`text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 ${
                isEnded
                  ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                  : timeLeft.startsWith('00:')
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse'
                  : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
              }`}
            >
              <Clock className="w-3 h-3" />
              {timeLeft}
            </span>
          </div>
        </div>

        {/* Title & Description */}
        <h3 className="font-bold text-lg text-slate-100 group-hover:text-indigo-400 transition-colors line-clamp-1 mb-1">
          {auction.title}
        </h3>
        <p className="text-xs text-slate-400 line-clamp-2 mb-4 leading-relaxed">
          {auction.description || 'No item description provided.'}
        </p>
      </div>

      {/* Pricing & Bidder Info */}
      <div className="pt-3 border-t border-slate-800/80">
        <div className="flex items-end justify-between mb-3">
          <div>
            <span className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
              Current Bid
            </span>
            <div className="text-2xl font-extrabold text-white tracking-tight font-mono">
              ${auction.current_price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>

          <div className="text-right">
            <span className="text-[11px] text-slate-500 flex items-center justify-end gap-1">
              <Flame className="w-3 h-3 text-amber-400" />
              {auction.total_bids} bids
            </span>
            {auction.highest_bidder ? (
              <div
                className={`text-xs font-medium flex items-center justify-end gap-1 mt-0.5 ${
                  isLeading ? 'text-emerald-400 font-bold' : 'text-slate-300'
                }`}
              >
                <UserIcon className="w-3 h-3" />
                {isLeading ? '★ You are winning!' : auction.highest_bidder}
              </div>
            ) : (
              <span className="text-xs text-slate-500 italic">No bids yet</span>
            )}
          </div>
        </div>

        {/* Quick Bid Actions */}
        {!isEnded ? (
          <div className="grid grid-cols-3 gap-1.5 pt-2">
            <button
              onClick={(e) => handleQuickBid(e, 10)}
              disabled={biddingLoading}
              className="py-1.5 px-2 text-xs font-semibold rounded-lg bg-indigo-500/10 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/20 transition-all flex items-center justify-center gap-0.5"
            >
              <Zap className="w-3 h-3 text-indigo-400" />
              +$10
            </button>
            <button
              onClick={(e) => handleQuickBid(e, 50)}
              disabled={biddingLoading}
              className="py-1.5 px-2 text-xs font-semibold rounded-lg bg-purple-500/10 hover:bg-purple-500/25 text-purple-300 border border-purple-500/20 transition-all flex items-center justify-center gap-0.5"
            >
              <Zap className="w-3 h-3 text-purple-400" />
              +$50
            </button>
            <button
              onClick={(e) => handleQuickBid(e, 100)}
              disabled={biddingLoading}
              className="py-1.5 px-2 text-xs font-semibold rounded-lg bg-pink-500/10 hover:bg-pink-500/25 text-pink-300 border border-pink-500/20 transition-all flex items-center justify-center gap-0.5"
            >
              <Zap className="w-3 h-3 text-pink-400" />
              +$100
            </button>
          </div>
        ) : (
          <div className="w-full py-2 rounded-lg bg-slate-900/60 text-center text-xs font-medium text-slate-500 border border-slate-800">
            Auction Ended • {auction.highest_bidder ? `Won by ${auction.highest_bidder}` : 'No Winner'}
          </div>
        )}
      </div>
    </div>
  );
};
