const User = require('../models/User');
const RatingHistory = require('../models/RatingHistory');
const PlatformSettings = require('../models/PlatformSettings');

function getRatingTier(rating = 1000) {
  if (rating < 1000) return { name: 'Beginner', color: 'slate' };
  if (rating < 1300) return { name: 'Intermediate', color: 'cyan' };
  if (rating < 1600) return { name: 'Advanced', color: 'violet' };
  if (rating < 1900) return { name: 'Expert', color: 'amber' };
  return { name: 'Master', color: 'rose' };
}

function calculateExpectedScore(playerRating, opponentRating) {
  return 1 / (1 + Math.pow(10, (opponentRating - playerRating) / 400));
}

function computeNewElo(oldRating, opponentRating, actualScore, kFactor = 32) {
  const expected = calculateExpectedScore(oldRating, opponentRating);
  const delta = Math.round(kFactor * (actualScore - expected));
  const newRating = Math.max(100, oldRating + delta);
  return {
    newRating,
    delta: newRating - oldRating,
    expectedScore: Number(expected.toFixed(4)),
  };
}

async function applyBattleEloUpdates({ battle, participantResults, finalWinnerId, resultType }) {
  const settings = await PlatformSettings.getGlobal();
  const kFactor = settings.eloKFactor || 32;
  const forfeitPolicy = settings.eloForfeitPolicy || 'standard';

  if (participantResults.length < 2) {
    return [];
  }

  const [r1, r2] = participantResults;
  const u1 = await User.findById(r1.userId);
  const u2 = await User.findById(r2.userId);
  if (!u1 || !u2) return [];

  const old1 = u1.rating ?? 1000;
  const old2 = u2.rating ?? 1000;

  const isDraw = resultType === 'draw';
  const u1Won = finalWinnerId && finalWinnerId.toString() === u1._id.toString();
  const actual1 = isDraw ? 0.5 : u1Won ? 1 : 0;
  const actual2 = isDraw ? 0.5 : u1Won ? 0 : 1;

  let res1 = computeNewElo(old1, old2, actual1, kFactor);
  let res2 = computeNewElo(old2, old1, actual2, kFactor);

  if (resultType === 'forfeit') {
    if (forfeitPolicy === 'no_change') {
      res1 = { newRating: old1, delta: 0, expectedScore: res1.expectedScore };
      res2 = { newRating: old2, delta: 0, expectedScore: res2.expectedScore };
    } else if (forfeitPolicy === 'penalty') {
      if (r1.forfeited) {
        res1 = { newRating: Math.max(100, old1 - kFactor), delta: -kFactor, expectedScore: res1.expectedScore };
      }
      if (r2.forfeited) {
        res2 = { newRating: Math.max(100, old2 - kFactor), delta: -kFactor, expectedScore: res2.expectedScore };
      }
    }
  }

  const pairs = [
    { user: u1, opp: u2, res: res1, actual: actual1, oldRating: old1, forfeited: r1.forfeited },
    { user: u2, opp: u1, res: res2, actual: actual2, oldRating: old2, forfeited: r2.forfeited },
  ];

  const ratingUpdates = [];

  for (const item of pairs) {
    const { user, opp, res, actual, oldRating, forfeited } = item;
    const outcome = forfeited ? 'forfeit' : actual === 1 ? 'win' : actual === 0.5 ? 'draw' : 'loss';

    user.previousRating = oldRating;
    user.rating = res.newRating;
    user.highestRating = Math.max(user.highestRating ?? oldRating, res.newRating);
    user.lastRatingDelta = res.delta;
    user.ratedBattlesCount = (user.ratedBattlesCount || 0) + 1;
    user.totalBattles = (user.totalBattles || 0) + 1;
    if (outcome === 'win') user.wins = (user.wins || 0) + 1;
    else if (outcome === 'draw') user.draws = (user.draws || 0) + 1;
    else user.losses = (user.losses || 0) + 1;

    await user.save();

    await RatingHistory.findOneAndUpdate(
      { userId: user._id, battleId: battle._id },
      {
        $setOnInsert: {
          opponentId: opp._id,
          previousRating: oldRating,
          newRating: res.newRating,
          delta: res.delta,
          expectedScore: res.expectedScore,
          actualScore: actual,
          kFactor,
          outcome,
          recordedAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );

    ratingUpdates.push({
      userId: user._id,
      previousRating: oldRating,
      newRating: res.newRating,
      delta: res.delta,
    });
  }

  return ratingUpdates;
}

module.exports = {
  getRatingTier,
  calculateExpectedScore,
  computeNewElo,
  applyBattleEloUpdates,
};
