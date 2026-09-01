import React, { useState, useEffect, useRef } from 'react';
import { X, Clock, User as UserIcon, Flame, ArrowUpRight, ShieldCheck, Radio, AlertCircle, Sparkles, LogIn, Shield } from 'lucide-react';
import { Auction, Bid, WebSocketMessage, User } from '../types';
import { api } from '../services/api';
import { auctionWsClient } from '../services/websocket';

interface AuctionDetailModalProps {
  auction: Auction;
  currentUser: User | null;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onClose: () => void;
  onAuctionUpdated: (updatedAuction: Auction) => void;
}

export const AuctionDetailModal: React.FC<AuctionDetailModalProps> = ({
  auction: initialAuction,
  currentUser,
  onOpenAuth,
  onClose,
  onAuctionUpdated,
}) => {
  const [auction, setAuction] = useState<Auction>(initialAuction);
  const [bids, setBids] = useState<Bid[]>([]);
  const [bidAmount, setBidAmount] = useState<number>(
    Math.round((initialAuction.current_price + 10) * 100) / 100
  );
  const [timeLeft, setTimeLeft] = useState<string>('');
  const [isEnded, setIsEnded] = useState<boolean>(initialAuction.status === 'ENDED');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [flashNewBid, setFlashNewBid] = useState<boolean>(false);
  const bidListEndRef = useRef<HTMLDivElement>(null);

  // 1. Fetch initial bids history
  useEffect(() => {
    const loadBids = async () => {
      try {
        const fetchedBids = await api.listBids(auction.id);
        setBids(fetchedBids);
      } catch (err) {
        console.error('Failed to load bids:', err);
      }
    };
    loadBids();
  }, [auction.id]);

  // 2. Connect to WebSocket room for this auction
  useEffect(() => {
    auctionWsClient.connect(auction.id);

    const unsubscribe = auctionWsClient.subscribe((msg: WebSocketMessage) => {
      if (msg.type === 'NEW_BID' && msg.auction_id === auction.id) {
        setFlashNewBid(true);
        setTimeout(() => setFlashNewBid(false), 1200);

        if (msg.updated_auction) {
          setAuction(msg.updated_auction);
          onAuctionUpdated(msg.updated_auction);
          setBidAmount(Math.round((msg.updated_auction.current_price + 10) * 100) / 100);
        }

        setBids((prev) => [
          {
            id: `live-${Date.now()}`,
            auction_id: auction.id,
            bidder: msg.bidder || 'Anonymous',
            amount: msg.amount || 0,
            timestamp: msg.timestamp || Date.now(),
            shard_id: auction.shard_id
          },
          ...prev,
        ]);
      }
    });

    return () => {
      unsubscribe();
      auctionWsClient.disconnect();
    };
  }, [auction.id]);

  // 3. Countdown timer
  useEffect(() => {
    const updateCountdown = () => {
      const now = Date.now();
      const diff = auction.end_time - now;

      if (diff <= 0 || auction.status === 'ENDED') {
        setTimeLeft('AUCTION ENDED');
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

  const handlePlaceBid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onOpenAuth('login');
      return;
    }
    if (isEnded || loading) return;
    setErrorMessage('');

    if (bidAmount <= auction.current_price) {
      setErrorMessage(`Bid must be higher than current price ($${auction.current_price.toFixed(2)})`);
      return;
    }

    setLoading(true);
    try {
      const res = await api.placeBid(auction.id, currentUser.username, bidAmount);
      if (res.updated_auction) {
        setAuction(res.updated_auction);
        onAuctionUpdated(res.updated_auction);
        setBidAmount(Math.round((res.updated_auction.current_price + 10) * 100) / 100);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Bid placement failed.');
    } finally {
      setLoading(false);
    }
  };

  const isLeading = currentUser && auction.highest_bidder === currentUser.username;
  const isManager = currentUser?.role === 'MANAGER';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-4xl max-h-[90vh] glass-card rounded-3xl overflow-hidden border border-slate-700/80 shadow-2xl flex flex-col">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center">
              <Radio className="w-5 h-5 text-indigo-400 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-white">{auction.title}</h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-pink-500/10 text-pink-400 border border-pink-500/20">
                  gRPC Shard {auction.shard_id}
                </span>
              </div>
              <p className="text-xs text-slate-400">Live Auction Room • Connected via WebSockets</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body: Grid Layout */}
        <div className="grid grid-cols-1 md:grid-cols-12 flex-1 overflow-y-auto">
          
          {/* Left Column: Details & Bidding Form (7 cols) */}
          <div className="md:col-span-7 p-6 border-b md:border-b-0 md:border-r border-slate-800 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              {/* Category & Status */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-800 text-indigo-300 border border-indigo-500/20">
                  {auction.category}
                </span>
                <span
                  className={`text-xs font-mono font-bold px-3 py-1 rounded-full flex items-center gap-1.5 ${
                    isEnded
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      : timeLeft.startsWith('00:')
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  {timeLeft}
                </span>
              </div>

              {/* Description */}
              <div>
                <h4 className="text-xs uppercase tracking-wider text-slate-400 font-semibold mb-1">
                  Item Details
                </h4>
                <p className="text-sm text-slate-300 leading-relaxed bg-slate-900/40 p-4 rounded-xl border border-slate-800/80">
                  {auction.description || 'Exclusive item on the distributed auction exchange.'}
                </p>
              </div>

              {/* Current Price Banner */}
              <div
                className={`p-5 rounded-2xl border transition-all duration-300 ${
                  flashNewBid
                    ? 'bg-indigo-500/20 border-indigo-500 shadow-lg shadow-indigo-500/30 scale-[1.02]'
                    : 'bg-slate-900/80 border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                      Current Highest Bid
                    </span>
                    <div className="text-3xl font-extrabold text-white font-mono mt-0.5">
                      ${auction.current_price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-xs text-slate-400 block mb-1">Winning Bidder</span>
                    {auction.highest_bidder ? (
                      <span
                        className={`text-sm font-semibold px-2.5 py-1 rounded-lg ${
                          isLeading
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : 'bg-slate-800 text-slate-200'
                        }`}
                      >
                        {isLeading ? '★ You are winning!' : auction.highest_bidder}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-500 italic">No bids placed</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Bidding Form / Auth Prompt */}
            {!isEnded ? (
              currentUser ? (
                <form onSubmit={handlePlaceBid} className="space-y-3 pt-4 border-t border-slate-800">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <div className="flex items-center gap-1.5">
                      <span>Bidding as</span>
                      <strong className="text-indigo-300">@{currentUser.username}</strong>
                      <span className={`text-[9px] px-1.5 rounded font-mono font-bold ${
                        isManager ? 'bg-purple-500/20 text-purple-300' : 'bg-emerald-500/20 text-emerald-300'
                      }`}>
                        {currentUser.role}
                      </span>
                    </div>
                    <span>Min next bid: ${(auction.current_price + 0.01).toFixed(2)}</span>
                  </div>

                  {errorMessage && (
                    <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-mono font-bold">$</span>
                      <input
                        type="number"
                        step="0.01"
                        min={auction.current_price + 0.01}
                        value={bidAmount}
                        onChange={(e) => setBidAmount(parseFloat(e.target.value) || 0)}
                        className="w-full pl-8 pr-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-lg font-bold focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-600 hover:to-pink-600 text-white font-bold shadow-lg shadow-indigo-500/30 transition-all transform active:scale-95 disabled:opacity-50 flex items-center gap-2"
                    >
                      <ArrowUpRight className="w-5 h-5" />
                      <span>{loading ? 'Submitting...' : 'Place Bid'}</span>
                    </button>
                  </div>

                  {/* Quick Add Presets */}
                  <div className="flex gap-2">
                    {[10, 25, 50, 100].map((inc) => (
                      <button
                        key={inc}
                        type="button"
                        onClick={() => setBidAmount(Math.round((auction.current_price + inc) * 100) / 100)}
                        className="flex-1 py-1 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-all"
                      >
                        +${inc}
                      </button>
                    ))}
                  </div>
                </form>
              ) : (
                <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center justify-between gap-4">
                  <div>
                    <h5 className="text-sm font-bold text-white">Join the Live Auction</h5>
                    <p className="text-xs text-slate-400">Sign in to your Customer or Manager account to place bids.</p>
                  </div>
                  <button
                    onClick={() => onOpenAuth('login')}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-indigo-600/30"
                  >
                    <LogIn className="w-4 h-4" />
                    Sign In
                  </button>
                </div>
              )
            ) : (
              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 text-center text-sm text-slate-400">
                This auction has concluded. {auction.highest_bidder ? `Sold to ${auction.highest_bidder} for $${auction.current_price.toFixed(2)}.` : 'No bids were placed.'}
              </div>
            )}
          </div>

          {/* Right Column: Live Bid Activity Stream (5 cols) */}
          <div className="md:col-span-5 p-6 bg-slate-950/40 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-xs uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-amber-400" />
                  Live Bid Stream ({bids.length})
                </h4>
                <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  Realtime WS
                </span>
              </div>

              {/* Bids List */}
              <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                {bids.length > 0 ? (
                  bids.map((b, i) => (
                    <div
                      key={b.id || i}
                      className={`p-3 rounded-xl border flex items-center justify-between text-xs transition-all ${
                        i === 0
                          ? 'bg-indigo-500/10 border-indigo-500/30 text-white font-medium'
                          : 'bg-slate-900/60 border-slate-800 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center font-bold text-[10px] text-indigo-400">
                          {b.bidder.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-200">{b.bidder}</div>
                          <div className="text-[10px] text-slate-500">
                            {new Date(b.timestamp).toLocaleTimeString()}
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="font-mono font-bold text-white text-sm">
                          ${b.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </div>
                        {i === 0 && (
                          <span className="text-[9px] text-emerald-400 font-semibold uppercase tracking-wider">
                            Latest Bid
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-12 text-xs text-slate-500">
                    No bids recorded yet. Be the first to bid!
                  </div>
                )}
                <div ref={bidListEndRef} />
              </div>
            </div>

            {/* Guarantee Note */}
            <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center gap-2 text-[11px] text-slate-500">
              <ShieldCheck className="w-4 h-4 text-indigo-400 flex-shrink-0" />
              <span>Atomic concurrency verified via MongoDB & gRPC Shard {auction.shard_id}.</span>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
