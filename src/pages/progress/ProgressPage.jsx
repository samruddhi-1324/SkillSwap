import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { StarRating } from '../../components/common/StarRating';
import { AwardIcon, TrophyIcon } from '../../components/common/Icons';

const REDEEMABLE_PERKS = [
  {
    id: 'perk-1',
    title: 'Priority Matchmaking Boost (7 Days)',
    description: 'Appear at the top of Discovery results for learners.',
    cost: 150,
  },
  {
    id: 'perk-2',
    title: 'Verified Mentor Profile Frame',
    description: 'Highlight your profile card with a verified mentor ring.',
    cost: 300,
  },
  {
    id: 'perk-3',
    title: 'Custom Skill Certificate Theme',
    description: 'Unlock executive navy styling for your completion certificates.',
    cost: 200,
  },
];

export function ProgressPage() {
  const {
    currentUser,
    sessions,
    reviews,
    badges,
    rewardLedger,
    redeemReward,
  } = useApp();
  const [tab, setTab] = useState('overview'); // 'overview' | 'reviews' | 'badges' | 'points'

  const myReviews = reviews.filter(
    (r) => r.targetUserId === currentUser.id && r.moderationStatus === 'Visible'
  );
  const completedCerts = sessions.filter(
    (s) => s.status === 'Completed' && s.certificateId
  );

  const skillProgress = [
    { name: 'Photography', pct: 68, level: 'Beginner → Intermediate' },
    { name: 'Spanish', pct: 45, level: 'Beginner' },
    { name: 'Figma (Teaching)', pct: 92, level: 'Advanced Mentor' },
  ];

  return (
    <div className="stack-lg">
      <div className="page-header-block" style={{ marginBottom: 0 }}>
        <h1 className="page-h1">My progress</h1>
        <p className="page-lead">
          See what you’ve completed, track your skill growth, and redeem reward points.
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid-4">
        <div className="stat-card">
          <div>
            <div className="stat-label">Sessions Completed</div>
            <div className="stat-value">{currentUser.sessionsCompleted}</div>
            <div className="stat-delta">+3 this month</div>
          </div>
          <div className="stat-icon">
            <AwardIcon size={20} />
          </div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Average Rating</div>
            <div className="stat-value">{currentUser.rating} ★</div>
            <div className="stat-delta">{currentUser.reviewCount} peer reviews</div>
          </div>
          <div className="stat-icon">
            <TrophyIcon size={20} />
          </div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Badges Earned</div>
            <div className="stat-value">
              {badges.filter((b) => b.earned).length} / {badges.length}
            </div>
            <div className="stat-delta">1 away from milestone</div>
          </div>
          <div className="stat-icon">
            <AwardIcon size={20} />
          </div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Reward Points</div>
            <div className="stat-value">{currentUser.rewardPoints}</div>
            <div className="stat-delta">Redeemable for perks</div>
          </div>
          <div className="stat-icon">
            <TrophyIcon size={20} />
          </div>
        </div>
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${tab === 'overview' ? 'active' : ''}`}
          onClick={() => setTab('overview')}
        >
          Progress Overview
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'reviews' ? 'active' : ''}`}
          onClick={() => setTab('reviews')}
        >
          Ratings & Reviews ({myReviews.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'badges' ? 'active' : ''}`}
          onClick={() => setTab('badges')}
        >
          Badges ({badges.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'points' ? 'active' : ''}`}
          onClick={() => setTab('points')}
        >
          Reward Points
        </button>
      </div>

      {tab === 'overview' && (
        <div className="grid-2">
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 16 }}>
              Skill Mastery Progress
            </h3>
            <div className="stack-md">
              {skillProgress.map((item) => (
                <div key={item.name}>
                  <div className="flex-between" style={{ marginBottom: 6 }}>
                    <div>
                      <div style={{ fontWeight: 600 }}>{item.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {item.level}
                      </div>
                    </div>
                    <strong style={{ color: 'var(--primary-600)' }}>{item.pct}%</strong>
                  </div>
                  <div
                    style={{
                      height: 8,
                      borderRadius: 999,
                      backgroundColor: 'var(--bg-hover)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${item.pct}%`,
                        height: '100%',
                        backgroundColor: 'var(--primary-600)',
                        borderRadius: 999,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 16 }}>
              Digital Certificates ({completedCerts.length})
            </h3>
            <div className="stack-sm">
              {completedCerts.map((ses) => (
                <div
                  key={ses.id}
                  className="flex-between"
                  style={{
                    padding: 12,
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: 'var(--bg-subtle)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{ses.skill}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {ses.date} • with {ses.partnerName}
                    </div>
                  </div>
                  <span className="badge badge-green">{ses.certificateId}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'reviews' && (
        <div className="stack-md">
          {myReviews.map((rev) => (
            <div key={rev.id} className="card">
              <div className="flex-between">
                <div>
                  <strong>{rev.authorName}</strong>
                  <span style={{ color: 'var(--text-muted)', marginLeft: 8 }}>
                    on {rev.skill}
                  </span>
                </div>
                <div className="flex-center" style={{ gap: 10 }}>
                  <StarRating value={rev.rating} size={15} />
                  <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                    {rev.createdAt}
                  </span>
                </div>
              </div>
              <p style={{ margin: '10px 0 12px', color: 'var(--text-secondary)' }}>
                {rev.comment}
              </p>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {rev.tags.map((tag) => (
                  <span key={tag} className="badge badge-blue">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'badges' && (
        <div className="grid-2">
          {badges.map((bdg) => (
            <div
              key={bdg.id}
              className="card"
              style={{
                opacity: bdg.earned ? 1 : 0.78,
                borderColor: bdg.earned ? 'var(--primary-100)' : 'var(--border-subtle)',
              }}
            >
              <div className="flex-between">
                <div className="flex-center" style={{ gap: 12 }}>
                  <div
                    className="stat-icon"
                    style={{
                      backgroundColor: bdg.earned
                        ? 'var(--primary-50)'
                        : 'var(--bg-hover)',
                      color: bdg.earned ? 'var(--primary-600)' : 'var(--text-light)',
                    }}
                  >
                    <TrophyIcon size={20} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 16 }}>{bdg.title}</h3>
                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                      +{bdg.points} pts
                    </div>
                  </div>
                </div>
                <span className={`badge ${bdg.earned ? 'badge-green' : 'badge-gray'}`}>
                  {bdg.earned ? 'Earned' : 'In Progress'}
                </span>
              </div>
              <p style={{ margin: '12px 0 8px', color: 'var(--text-secondary)' }}>
                {bdg.description}
              </p>
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                {bdg.earned ? `Earned on ${bdg.earnedDate}` : bdg.progressText}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'points' && (
        <div className="grid-2">
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 14 }}>
              Redeem Reward Perks
            </h3>
            <div className="stack-sm">
              {REDEEMABLE_PERKS.map((perk) => (
                <div
                  key={perk.id}
                  className="flex-between"
                  style={{
                    padding: 14,
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{perk.title}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                      {perk.description}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={currentUser.rewardPoints < perk.cost}
                    onClick={() => redeemReward(perk.title, perk.cost)}
                  >
                    {perk.cost} pts
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 14 }}>
              Points History
            </h3>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Activity</th>
                    <th>Date</th>
                    <th>Points</th>
                  </tr>
                </thead>
                <tbody>
                  {rewardLedger.map((entry) => (
                    <tr key={entry.id}>
                      <td>{entry.title}</td>
                      <td>{entry.date}</td>
                      <td>
                        <span
                          className={`badge ${
                            entry.type === 'earned' ? 'badge-green' : 'badge-amber'
                          }`}
                        >
                          {entry.points > 0 ? `+${entry.points}` : entry.points}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
