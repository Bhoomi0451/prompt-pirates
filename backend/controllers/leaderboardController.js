const User = require('../models/User');
const RatingHistory = require('../models/RatingHistory');
const asyncHandler = require('../utils/asyncHandler');
const { getRatingTier } = require('../services/eloService');

// @desc    Get ELO leaderboard rankings (global, weekly, monthly)
// @route   GET /api/leaderboard
// @access  Public
const getLeaderboard = asyncHandler(async (req, res) => {
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));
  const period = ['global', 'weekly', 'monthly'].includes(req.query.period) ? req.query.period : 'global';

  if (period === 'global') {
    const users = await User.find({ role: { $ne: 'admin' }, status: { $ne: 'suspended' } })
      .select('username profileImage rating highestRating totalBattles wins losses draws createdAt')
      .sort({ rating: -1, wins: -1, createdAt: 1 })
      .limit(limit)
      .lean();

    const leaderboard = users.map((u, idx) => {
      const winPercentage =
        u.totalBattles > 0 ? Number(((u.wins / u.totalBattles) * 100).toFixed(1)) : 0;
      const tier = getRatingTier(u.rating);

      return {
        rank: idx + 1,
        id: u._id,
        username: u.username,
        profileImage: u.profileImage,
        rating: u.rating,
        highestRating: u.highestRating ?? u.rating,
        tier: tier.name,
        tierColor: tier.color,
        totalBattles: u.totalBattles,
        wins: u.wins,
        losses: u.losses,
        draws: u.draws,
        winPercentage,
      };
    });

    return res.status(200).json({
      success: true,
      period,
      count: leaderboard.length,
      leaderboard,
    });
  }

  // Weekly / Monthly leaderboard based on RatingHistory
  const days = period === 'weekly' ? 7 : 30;
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const agg = await RatingHistory.aggregate([
    { $match: { recordedAt: { $gte: since } } },
    {
      $group: {
        _id: '$userId',
        periodDelta: { $sum: '$delta' },
        periodBattles: { $sum: 1 },
        periodWins: { $sum: { $cond: [{ $eq: ['$outcome', 'win'] }, 1, 0] } },
      },
    },
    { $sort: { periodDelta: -1, periodWins: -1 } },
    { $limit: limit },
  ]);

  const userIds = agg.map((a) => a._id);
  const users = await User.find({ _id: { $in: userIds }, status: { $ne: 'suspended' } })
    .select('username profileImage rating highestRating totalBattles wins losses draws')
    .lean();
  const userMap = new Map(users.map((u) => [u._id.toString(), u]));

  const leaderboard = agg
    .map((entry, idx) => {
      const u = userMap.get(entry._id.toString());
      if (!u) return null;
      const tier = getRatingTier(u.rating);
      const winPercentage =
        entry.periodBattles > 0
          ? Number(((entry.periodWins / entry.periodBattles) * 100).toFixed(1))
          : 0;
      return {
        rank: idx + 1,
        id: u._id,
        username: u.username,
        profileImage: u.profileImage,
        rating: u.rating,
        highestRating: u.highestRating ?? u.rating,
        tier: tier.name,
        tierColor: tier.color,
        totalBattles: entry.periodBattles,
        wins: entry.periodWins,
        periodDelta: entry.periodDelta,
        winPercentage,
      };
    })
    .filter(Boolean);

  res.status(200).json({
    success: true,
    period,
    count: leaderboard.length,
    leaderboard,
  });
});

module.exports = { getLeaderboard };
