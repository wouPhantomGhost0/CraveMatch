const assert = require('node:assert/strict');
const test = require('node:test');
const {
  areAllMembersReady,
  areAllVotesSubmitted,
  completeVotingIfEveryoneSubmitted,
  finalizeExpiredVoting,
  getUpdatedVoteCount,
  getUnreadyMembers,
  isDeadlineReached,
} = require('./roomVoting');

test('readiness requires every current member to be ready', () => {
  assert.equal(areAllMembersReady([]), false);
  assert.equal(areAllMembersReady([{ isReady: true }, { isReady: false }]), false);
  assert.equal(areAllMembersReady([{ isReady: true }, { isReady: true }]), true);
  assert.deepEqual(getUnreadyMembers([{ name: 'A', isReady: true }, { name: 'B' }]), [
    { name: 'B' },
  ]);
});

test('vote totals correctly account for first votes and changed choices', () => {
  assert.equal(getUpdatedVoteCount(0, undefined, 'yes'), 1);
  assert.equal(getUpdatedVoteCount(1, 'yes', 'no'), 0);
  assert.equal(getUpdatedVoteCount(0, 'no', 'yes'), 1);
  assert.equal(getUpdatedVoteCount(3, 'yes', 'yes'), 3);
});

test('voting completes only after all current members submit', () => {
  const room = {
    votingStatus: 'voting',
    members: [{ voteStatus: 'submitted' }, { voteStatus: 'pending' }],
  };

  assert.equal(areAllVotesSubmitted(room.members), false);
  assert.equal(completeVotingIfEveryoneSubmitted(room), false);

  room.members[1].voteStatus = 'submitted';
  assert.equal(areAllVotesSubmitted(room.members), true);
  assert.equal(completeVotingIfEveryoneSubmitted(room, new Date('2026-01-01T00:00:00Z')), true);
  assert.equal(room.votingStatus, 'completed');
});

test('deadline finalizes voting and marks only pending members as abstained', () => {
  const room = {
    votingStatus: 'voting',
    deadlineAt: new Date('2026-01-01T00:00:00Z'),
    members: [{ voteStatus: 'submitted' }, { voteStatus: 'pending' }],
  };

  assert.equal(isDeadlineReached(room.deadlineAt, new Date('2025-12-31T23:59:59Z')), false);
  assert.equal(finalizeExpiredVoting(room, new Date('2026-01-01T00:00:00Z')), true);
  assert.deepEqual(room.members.map((member) => member.voteStatus), ['submitted', 'abstained']);
  assert.equal(room.votingStatus, 'completed');
  assert.equal(room.status, 'official');
});

test('deadline does not complete a room before voting starts', () => {
  const room = {
    votingStatus: 'setup',
    deadlineAt: new Date('2026-01-01T00:00:00Z'),
    members: [{ voteStatus: 'pending' }],
  };

  assert.equal(finalizeExpiredVoting(room, new Date('2026-01-02T00:00:00Z')), false);
  assert.equal(room.votingStatus, 'setup');
});
