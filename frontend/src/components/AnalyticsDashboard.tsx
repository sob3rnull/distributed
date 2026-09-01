import React, { useState, useEffect } from 'react';
import { Sparkles, TrendingUp, UserCheck, AlertTriangle, RefreshCw, Flame, ArrowUpRight, ShieldAlert, Cpu } from 'lucide-react';
import { TrendingAuction, UserRecommendation, FraudAlert, Auction, User } from '../types';
import { api } from '../services/api';

interface AnalyticsDashboardProps {
  currentUser: User | null;
  onOpenRoomById: (auctionId: string) => void;
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  currentUser,
  onOpenRoomById,
}) => {
  const [trending, setTrending] = useState<TrendingAuction[]>([]);
  const [recommendation, setRecommendation] = useState<UserRecommendation | null>(null);
  const [fraudAlerts, setFraudAlerts] = useState<FraudAlert[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [triggering, setTriggering] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string>('');

  const username = currentUser?.username || 'alice_collector';

  const loadData = async () => {
    setLoading(true);
    try {
      const [trendData, recoData, fraudData] = await Promise.all([
        api.getTrending(),
        api.getRecommendations(username),
        api.getFraudAlerts(),
      ]);
      setTrending(trendData);
      setRecommendation(recoData);
      setFraudAlerts(fraudData);
    } catch (err) {
      console.error('Error fetching analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [username]);

  const handleTriggerJob = async () => {
    setTriggering(true);
    setStatusMsg('Running PySpark map-reduce & ML pipeline across MongoDB event stream...');
    try {
      await api.triggerAnalytics();
      setTimeout(async () => {
        await loadData();
        setTriggering(false);
        setStatusMsg('Analytics updated successfully!');
        setTimeout(() => setStatusMsg(''), 4000);
      }, 2500);
    } catch (err: any) {
      setTriggering(false);
      setStatusMsg(err.message || 'Trigger failed');
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header with Spark Trigger Banner */}
      <div className="rounded-3xl glass-card p-6 md:p-8 relative overflow-hidden border border-indigo-500/20">
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-indigo-500/10 via-pink-500/10 to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="p-1.5 rounded-lg bg-pink-500/20 text-pink-400">
                <Sparkles className="w-5 h-5" />
              </span>
              <h2 className="text-2xl font-black text-white">PySpark Distributed Analytics</h2>
            </div>
            <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">
              Batch & streaming analytics pipeline built with Apache Spark (PySpark) directly processing MongoDB event logs to compute trending scores, user recommendation matrices, and shill bidding detection.
            </p>
          </div>

          <div className="flex flex-col items-end gap-2">
            <button
              onClick={handleTriggerJob}
              disabled={triggering}
              className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-pink-500 via-purple-600 to-indigo-600 hover:from-pink-600 hover:to-indigo-700 text-white text-sm font-bold shadow-lg shadow-pink-500/25 transition-all transform active:scale-95 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${triggering ? 'animate-spin' : ''}`} />
              <span>{triggering ? 'Computing on Spark Cluster...' : 'Run Spark Analytics Now'}</span>
            </button>
            {statusMsg && (
              <span className="text-xs text-indigo-300 font-mono animate-pulse">{statusMsg}</span>
            )}
          </div>
        </div>
      </div>

      {/* Grid: 3 Main Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* 1. Trending Auctions Leaderboard (Spark Trending) */}
        <div className="lg:col-span-2 rounded-3xl glass-card p-6 border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">Trending Auctions (Spark Score)</h3>
              </div>
              <span className="text-xs text-slate-500 font-mono">Velocity + Price Surge</span>
            </div>

            <div className="space-y-3">
              {trending.length > 0 ? (
                trending.map((item, index) => (
                  <div
                    key={item.auction_id || index}
                    onClick={() => onOpenRoomById(item.auction_id)}
                    className="p-4 rounded-2xl bg-slate-900/60 hover:bg-slate-900 border border-slate-800/80 hover:border-indigo-500/40 transition-all cursor-pointer flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`w-7 h-7 rounded-xl flex items-center justify-center font-extrabold text-xs ${
                        index === 0 ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                        index === 1 ? 'bg-slate-300/20 text-slate-200 border border-slate-300/30' :
                        index === 2 ? 'bg-orange-600/20 text-orange-300 border border-orange-600/30' :
                        'bg-slate-800 text-slate-400'
                      }`}>
                        #{index + 1}
                      </span>
                      <div className="truncate">
                        <h4 className="text-sm font-bold text-slate-200 truncate">{item.title}</h4>
                        <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                          <span className="text-slate-500">{item.category}</span>
                          <span>•</span>
                          <span className="text-amber-400 flex items-center gap-0.5">
                            <Flame className="w-3 h-3" /> {item.total_bids} bids
                          </span>
                          <span>•</span>
                          <span className="text-emerald-400">+{item.price_growth_pct}% growth</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <div className="text-base font-extrabold text-white font-mono">
                        ${item.current_price.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </div>
                      <span className="inline-block text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                        Score: {item.trending_score}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12 text-xs text-slate-500">
                  No trending data calculated yet. Click "Run Spark Analytics Now" to generate.
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 text-[11px] text-slate-500 flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 text-indigo-400" />
            <span>Formula: Total Bids × 2.0 + Recent Velocity × 5.0 + Unique Bidders × 4.0 + Price Growth</span>
          </div>
        </div>

        {/* 2. Personalized AI Recommendations */}
        <div className="rounded-3xl glass-card p-6 border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-indigo-400" />
                <h3 className="text-base font-bold text-white">Recommended for You</h3>
              </div>
              <span className="text-[11px] font-mono text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                @{username}
              </span>
            </div>

            {recommendation && recommendation.preferred_categories?.length > 0 && (
              <div className="mb-4 flex flex-wrap gap-1.5">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block w-full mb-1">
                  Your Category Affinities:
                </span>
                {recommendation.preferred_categories.map((cat) => (
                  <span key={cat} className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                    {cat}
                  </span>
                ))}
              </div>
            )}

            <div className="space-y-2.5">
              {recommendation && recommendation.recommendations?.length > 0 ? (
                recommendation.recommendations.map((rec) => (
                  <div
                    key={rec.auction_id}
                    onClick={() => onOpenRoomById(rec.auction_id)}
                    className="p-3 rounded-2xl bg-slate-900/60 hover:bg-slate-900 border border-slate-800 hover:border-pink-500/40 transition-all cursor-pointer flex items-center justify-between"
                  >
                    <div className="truncate mr-2">
                      <div className="text-xs font-bold text-slate-200 truncate">{rec.title}</div>
                      <div className="text-[10px] text-slate-400 flex items-center gap-1.5">
                        <span>{rec.category}</span>
                        <span>•</span>
                        <span className="text-pink-400">{rec.match_score}% Match</span>
                      </div>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <div className="font-mono text-xs font-bold text-white">
                        ${rec.current_price?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </div>
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 ml-auto mt-0.5" />
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-10 text-xs text-slate-500">
                  Place a few bids under <strong className="text-indigo-400">@{username}</strong> and run the Spark job to generate personalized recommendations!
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 text-[11px] text-slate-500">
            Collaborative filtering based on bidding history & category preferences.
          </div>
        </div>

      </div>

      {/* 3. Fraud / Shill Bidding Anomaly Detection */}
      <div className="rounded-3xl glass-card p-6 border border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-400" />
            <h3 className="text-base font-bold text-white">Shill Bidding & Anomaly Monitor</h3>
          </div>
          <span className="text-xs text-slate-400 font-mono">Real-time Outlier Scanner</span>
        </div>

        {fraudAlerts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {fraudAlerts.map((alert, i) => (
              <div
                key={i}
                className="p-4 rounded-2xl bg-rose-500/5 border border-rose-500/20 flex flex-col justify-between space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">
                    {alert.alert_type}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {new Date(alert.timestamp).toLocaleTimeString()}
                  </span>
                </div>

                <p className="text-xs text-slate-300">{alert.details}</p>

                <div className="text-[11px] text-slate-400 pt-2 border-t border-rose-500/10 flex items-center justify-between">
                  <span>Flagged Bidder: <strong className="text-white">@{alert.bidder}</strong></span>
                  <span className="text-rose-400 font-semibold">{alert.severity} SEVERITY</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800 text-center text-xs text-slate-400">
            ✓ No suspicious bidding patterns or anomalies currently detected by PySpark.
          </div>
        )}
      </div>

    </div>
  );
};
